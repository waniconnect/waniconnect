import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ChatAccessGuard } from './chat-access.guard';
import { ChatController } from './chat.controller';
import { ChatCryptoService } from './chat-crypto.service';
import { ChatGateway } from './chat.gateway';
import { ChatRetentionService } from './chat-retention.service';
import { ChatService } from './chat.service';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    NotificationsModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
    }),
  ],
  controllers: [ChatController],
  providers: [ChatGateway, ChatService, ChatCryptoService, ChatAccessGuard, ChatRetentionService],
  exports: [ChatService, ChatCryptoService],
})
export class ChatModule {}
