import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { ChatAccessGuard } from './chat-access.guard';
import { ChatGateway } from './chat.gateway';
import { ChatService, UploadedChatFile } from './chat.service';
import { FlagChatMessageDto } from './dto/flag-chat-message.dto';
import { SendChatMessageDto } from './dto/send-chat-message.dto';
import { SendFirstMessageDto } from './dto/send-first-message.dto';

@UseGuards(JwtAuthGuard, RolesGuard, ChatAccessGuard)
@Roles(Role.CANDIDATE, Role.CREATOR)
@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly chatGateway: ChatGateway,
  ) {}

  @Get('conversations')
  listConversations(@Request() req: { user: AuthenticatedUser }) {
    return this.chatService.listConversations(req.user.userId);
  }

  @Get('identity-access')
  getIdentityAccess(@Request() req: { user: AuthenticatedUser }) {
    return this.chatService.getChatIdentityAccess(req.user.userId);
  }

  @Get('conversations/:conversationId/messages')
  listMessages(
    @Request() req: { user: AuthenticatedUser },
    @Param('conversationId') conversationId: string,
    @Query('before') before?: string,
    @Query('limit') limit?: string,
  ) {
    return this.chatService.listMessages(req.user.userId, conversationId, {
      before,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('profiles/:profileId/conversation')
  ensureConversation(
    @Request() req: { user: AuthenticatedUser },
    @Param('profileId') profileId: string,
  ) {
    return this.chatService.ensureConversationWithProfile(req.user.userId, profileId);
  }

  @Patch('conversations/:conversationId/read')
  markRead(
    @Request() req: { user: AuthenticatedUser },
    @Param('conversationId') conversationId: string,
  ) {
    return this.chatService.markConversationRead(this.chatGateway.server, req.user.userId, conversationId);
  }

  @Patch('conversations/:conversationId/pin')
  pinConversation(
    @Request() req: { user: AuthenticatedUser },
    @Param('conversationId') conversationId: string,
    @Body() body: { pinned?: boolean },
  ) {
    return this.chatService.setConversationPinned(req.user.userId, conversationId, body?.pinned !== false);
  }

  @Patch('conversations/:conversationId/mute')
  muteConversation(
    @Request() req: { user: AuthenticatedUser },
    @Param('conversationId') conversationId: string,
    @Body() body: { muted?: boolean; mutedUntil?: string | null },
  ) {
    return this.chatService.setConversationMuted(
      req.user.userId,
      conversationId,
      body?.muted !== false,
      body?.mutedUntil,
    );
  }

  @Patch('conversations/:conversationId/hide')
  hideConversation(
    @Request() req: { user: AuthenticatedUser },
    @Param('conversationId') conversationId: string,
    @Body() body: { hidden?: boolean },
  ) {
    return this.chatService.setConversationHidden(req.user.userId, conversationId, body?.hidden !== false);
  }

  @Patch('conversations/:conversationId/delete')
  deleteConversation(
    @Request() req: { user: AuthenticatedUser },
    @Param('conversationId') conversationId: string,
  ) {
    return this.chatService.deleteConversationForMe(req.user.userId, conversationId);
  }

  @Post('messages/first')
  sendFirstMessage(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: SendFirstMessageDto,
  ) {
    return this.chatService.sendFirstMessageWithInterest(
      this.chatGateway.server,
      req.user.userId,
      dto,
    );
  }

  @Post('messages')
  @UseInterceptors(
    FilesInterceptor('files', 5, {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  sendMessage(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: SendChatMessageDto,
    @UploadedFiles() files: Array<UploadedChatFile> = [],
  ) {
    return this.chatService.sendMessageToProfile(
      this.chatGateway.server,
      req.user.userId,
      dto,
      files,
    );
  }

  @Post('messages/:messageId/flag')
  flagMessage(
    @Request() req: { user: AuthenticatedUser },
    @Param('messageId') messageId: string,
    @Body() dto: FlagChatMessageDto,
  ) {
    return this.chatService.flagMessage(req.user.userId, messageId, dto.reason);
  }

  @Post('messages/:messageId/reaction')
  toggleReaction(
    @Request() req: { user: AuthenticatedUser },
    @Param('messageId') messageId: string,
    @Body() body: { reactionKey?: string },
  ) {
    return this.chatService.toggleMessageReaction(
      this.chatGateway.server,
      req.user.userId,
      messageId,
      body?.reactionKey || '',
    );
  }

  @Patch('messages/:messageId/delete-for-me')
  deleteForMe(
    @Request() req: { user: AuthenticatedUser },
    @Param('messageId') messageId: string,
  ) {
    return this.chatService.deleteMessageForMe(req.user.userId, messageId);
  }

  @Patch('messages/:messageId/delete-for-everyone')
  deleteForEveryone(
    @Request() req: { user: AuthenticatedUser },
    @Param('messageId') messageId: string,
  ) {
    return this.chatService.deleteMessageForEveryone(this.chatGateway.server, req.user.userId, messageId);
  }

  @Get('attachments/:attachmentId/file')
  async getAttachment(
    @Request() req: { user: AuthenticatedUser },
    @Param('attachmentId') attachmentId: string,
    @Res() res: Response,
  ) {
    const file = await this.chatService.getAttachmentFile(req.user.userId, attachmentId);
    const safeName = (file.originalFileName || 'attachment').replace(/[\r\n"]/g, '_');
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(file.byteSize));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Watermark-Policy', file.watermarkRequired ? 'required' : 'optional');
    res.send(file.buffer);
  }
}