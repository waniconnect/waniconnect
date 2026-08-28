import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { AllowDesktop } from '../security/allow-desktop.decorator';
import { RemovePushSubscriptionDto } from './dto/remove-push-subscription.dto';
import { RegisterNativePushDto } from './dto/register-native-push.dto';
import { SavePushSubscriptionDto } from './dto/save-push-subscription.dto';
import { UnregisterNativePushDto } from './dto/unregister-native-push.dto';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @UseGuards(JwtAuthGuard)
  @Get('unread-count')
  getUnreadCount(@Request() req: { user: AuthenticatedUser }) {
    return this.notificationsService.getUnreadCount(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  getMyNotifications(
    @Request() req: { user: AuthenticatedUser },
    @Query('limit') limit?: string,
  ) {
    return this.notificationsService.getNotifications(
      req.user,
      limit ? Number(limit) : undefined,
    );
  }

  /** Public resized avatar for OS push large-icons (no auth — fetched by Chrome/Android). */
  @AllowDesktop()
  @Get('push-avatar/:profileId')
  @Header('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800')
  async getPushAvatar(
    @Param('profileId') profileId: string,
    @Res() res: Response,
  ) {
    const jpeg = await this.notificationsService.getPushAvatarJpeg(profileId);
    if (!jpeg) {
      throw new NotFoundException('Avatar not found');
    }
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Content-Length', String(jpeg.length));
    res.send(jpeg);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('read-all')
  markAllRead(@Request() req: { user: AuthenticatedUser }) {
    return this.notificationsService.markAllRead(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/read')
  markRead(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
  ) {
    return this.notificationsService.markRead(req.user, id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  deleteNotification(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
  ) {
    return this.notificationsService.deleteNotification(req.user, id);
  }

  @Get('push/public-key')
  getPushPublicKey() {
    return this.notificationsService.getPushPublicKey();
  }

  @UseGuards(JwtAuthGuard)
  @Get('push/status')
  getPushStatus(@Request() req: { user: AuthenticatedUser }) {
    return this.notificationsService.getPushStatus(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Post('push/subscribe')
  savePushSubscription(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: SavePushSubscriptionDto,
  ) {
    return this.notificationsService.savePushSubscription(req.user, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('push/unsubscribe')
  removePushSubscription(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: RemovePushSubscriptionDto,
  ) {
    return this.notificationsService.removePushSubscription(req.user, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('push/fcm/register')
  registerNativePush(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: RegisterNativePushDto,
  ) {
    return this.notificationsService.registerNativePushToken(req.user, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('push/fcm/unregister')
  unregisterNativePush(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: UnregisterNativePushDto,
  ) {
    return this.notificationsService.unregisterNativePushToken(req.user, dto);
  }
}