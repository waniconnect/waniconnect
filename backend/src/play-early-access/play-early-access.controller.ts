import { Body, Controller, Headers, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AllowDesktop } from '../security/allow-desktop.decorator';
import { RequestPlayEarlyAccessDto } from './dto/request-play-early-access.dto';
import { PlayEarlyAccessService } from './play-early-access.service';

@Controller('play-early-access')
export class PlayEarlyAccessController {
  constructor(private readonly playEarlyAccessService: PlayEarlyAccessService) {}

  @AllowDesktop()
  @Post()
  @Throttle({ default: { limit: 8, ttl: 15 * 60 * 1000 } })
  requestAccess(
    @Body() body: RequestPlayEarlyAccessDto,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.playEarlyAccessService.requestAccess(body.email, {
      source: body.source,
      userAgent,
    });
  }
}
