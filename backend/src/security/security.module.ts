import { Global, Module } from '@nestjs/common';
import { TurnstileService } from './turnstile.service';
import { MobileDeviceGuard } from './mobile-device.guard';

@Global()
@Module({
	providers: [TurnstileService, MobileDeviceGuard],
	exports: [TurnstileService, MobileDeviceGuard],
})
export class SecurityModule {}
