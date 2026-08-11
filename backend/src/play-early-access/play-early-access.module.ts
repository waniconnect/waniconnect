import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PlayEarlyAccessController } from './play-early-access.controller';
import { PlayEarlyAccessService } from './play-early-access.service';

@Module({
  imports: [PrismaModule],
  controllers: [PlayEarlyAccessController],
  providers: [PlayEarlyAccessService],
  exports: [PlayEarlyAccessService],
})
export class PlayEarlyAccessModule {}
