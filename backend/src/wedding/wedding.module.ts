import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { WeddingController, WeddingPublicController } from './wedding.controller';
import { WeddingService } from './wedding.service';

@Module({
  imports: [PrismaModule],
  controllers: [WeddingController, WeddingPublicController],
  providers: [WeddingService],
  exports: [WeddingService],
})
export class WeddingModule {}
