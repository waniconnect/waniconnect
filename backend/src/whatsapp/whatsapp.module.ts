import { Global, Module } from '@nestjs/common';
import { WhatsAppService } from './whatsapp.service';
import { WhatsAppWebhookController } from './whatsapp-webhook.controller';
import { WhatsAppWebhookService } from './whatsapp-webhook.service';

@Global()
@Module({
	controllers: [WhatsAppWebhookController],
	providers: [WhatsAppService, WhatsAppWebhookService],
	exports: [WhatsAppService, WhatsAppWebhookService],
})
export class WhatsAppModule {}
