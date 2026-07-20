import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { NotificationsModule } from '../notifications/notifications.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ChatController } from './chat.controller';
import { ChatCryptoService } from './chat-crypto.service';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';
import { VerificationModule } from '../verification/verification.module';

@Module({
  imports: [
    PrismaModule,
    NotificationsModule,
    VerificationModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
    }),
  ],
  controllers: [ChatController],
  providers: [ChatGateway, ChatService, ChatCryptoService],
  exports: [ChatService],
})
export class ChatModule {}
