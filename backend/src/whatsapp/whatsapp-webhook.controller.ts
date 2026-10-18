import {
	BadRequestException,
	Controller,
	ForbiddenException,
	Get,
	HttpCode,
	Logger,
	Post,
	Query,
	Req,
	Res,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AllowDesktop } from '../security/allow-desktop.decorator';
import { WhatsAppWebhookService } from './whatsapp-webhook.service';

type RawBodyRequest = Request & { rawBody?: Buffer };

/**
 * Meta WhatsApp Cloud API webhook (messages + status callbacks).
 * GET  /api/whatsapp/webhook — hub challenge verification
 * POST /api/whatsapp/webhook — delivery/read/failed statuses (file log, no DB)
 */
@AllowDesktop()
@SkipThrottle()
@Controller('whatsapp/webhook')
export class WhatsAppWebhookController {
	private readonly logger = new Logger(WhatsAppWebhookController.name);

	constructor(private readonly webhook: WhatsAppWebhookService) {}

	@Get()
	verify(
		@Query('hub.mode') mode: string | undefined,
		@Query('hub.verify_token') token: string | undefined,
		@Query('hub.challenge') challenge: string | undefined,
		@Res() res: Response,
	) {
		if (mode === 'subscribe') {
			if (token && token === this.webhook.getVerifyToken()) {
				this.logger.log('WhatsApp webhook verified (hub.challenge OK)');
				res.status(200).type('text/plain').send(challenge || '');
				return;
			}
			res.status(403).type('text/plain').send('bad verify token');
			return;
		}
		res.status(200).type('text/plain').send('wani whatsapp webhook');
	}

	@Post()
	@HttpCode(200)
	receive(@Req() req: RawBodyRequest) {
		const signature = String(req.headers['x-hub-signature-256'] || '');
		const raw = req.rawBody;
		if (this.webhook.getAppSecret()) {
			if (!raw || !this.webhook.verifySignature(raw, signature)) {
				throw new ForbiddenException('Invalid WhatsApp webhook signature');
			}
		}

		const body = req.body;
		if (!body || typeof body !== 'object') {
			throw new BadRequestException('Empty webhook body');
		}

		const { statuses, messages } = this.webhook.ingestPayload(body);
		return { ok: true, statuses, messages };
	}
}
