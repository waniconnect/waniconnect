import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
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
import { ChatGateway } from './chat.gateway';
import { ChatService, UploadedChatFile } from './chat.service';
import { FlagChatMessageDto } from './dto/flag-chat-message.dto';
import { SendChatMessageDto } from './dto/send-chat-message.dto';
import { VerificationAccessGuard } from '../verification/verification-access.guard';
import { MatchingEssentialsGuard } from '../verification/matching-essentials.guard';

@UseGuards(JwtAuthGuard, RolesGuard, VerificationAccessGuard, MatchingEssentialsGuard)
@Roles(Role.CANDIDATE)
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

  @Get('conversations/:conversationId/messages')
  listMessages(
    @Request() req: { user: AuthenticatedUser },
    @Param('conversationId') conversationId: string,
  ) {
    return this.chatService.listMessages(req.user.userId, conversationId);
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

  @Post('messages')
  @UseInterceptors(FilesInterceptor('files', 5))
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

  @Get('attachments/:attachmentId/file')
  async getAttachment(
    @Request() req: { user: AuthenticatedUser },
    @Param('attachmentId') attachmentId: string,
    @Res() res: Response,
  ) {
    const file = await this.chatService.getAttachmentFile(req.user.userId, attachmentId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(file.byteSize));
    res.setHeader('X-Watermark-Policy', file.watermarkRequired ? 'required' : 'optional');
    res.sendFile(file.absolutePath);
  }
}