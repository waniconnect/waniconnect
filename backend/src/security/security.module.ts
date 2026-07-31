import { Global, Module } from '@nestjs/common';
import { MobileDeviceGuard } from './mobile-device.guard';

@Global()
@Module({
	providers: [MobileDeviceGuard],
	exports: [MobileDeviceGuard],
})
export class SecurityModule {}
