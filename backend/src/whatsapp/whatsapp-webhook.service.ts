import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

export type WhatsAppStatusRow = {
	at: string;
	wamid: string;
	status: string;
	recipient_id: string;
	timestamp?: string;
	conversation_id?: string;
	conversation_origin?: string;
	pricing_model?: string;
	category?: string;
	errors?: unknown;
	phone_number_id?: string;
	display_phone_number?: string;
};

@Injectable()
export class WhatsAppWebhookService implements OnModuleInit {
	private readonly logger = new Logger(WhatsAppWebhookService.name);
	private logDir = '';
	private eventsPath = '';
	private statusesPath = '';

	onModuleInit() {
		this.logDir = (
			process.env.WHATSAPP_WEBHOOK_LOG_DIR ||
			path.join(process.cwd(), 'data', 'whatsapp-webhooks')
		).trim();
		fs.mkdirSync(this.logDir, { recursive: true });
		this.eventsPath = path.join(this.logDir, 'events.jsonl');
		this.statusesPath = path.join(this.logDir, 'statuses.jsonl');
		this.logger.log(
			`WhatsApp webhook file log ready: ${this.logDir} (no DB)`,
		);
	}

	getVerifyToken(): string {
		return (
			process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN ||
			process.env.VERIFY_TOKEN ||
			'wani_wa_verify_2026'
		).trim();
	}

	getAppSecret(): string {
		return (process.env.WHATSAPP_APP_SECRET || process.env.META_APP_SECRET || '').trim();
	}

	verifySignature(rawBody: Buffer | string, signatureHeader?: string): boolean {
		const secret = this.getAppSecret();
		if (!secret) {
			// Optional: allow without HMAC when secret not configured.
			return true;
		}
		if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
			return false;
		}
		const expected = signatureHeader.slice('sha256='.length);
		const raw = typeof rawBody === 'string' ? Buffer.from(rawBody) : rawBody;
		const digest = crypto.createHmac('sha256', secret).update(raw).digest('hex');
		try {
			return crypto.timingSafeEqual(
				Buffer.from(digest, 'utf8'),
				Buffer.from(expected, 'utf8'),
			);
		} catch {
			return false;
		}
	}

	appendRawEvent(payload: unknown): void {
		const line = JSON.stringify({ at: new Date().toISOString(), payload });
		fs.appendFileSync(this.eventsPath, `${line}\n`, 'utf8');
	}

	ingestPayload(payload: any): { statuses: number; messages: number } {
		this.appendRawEvent(payload);
		let statuses = 0;
		let messages = 0;

		const entries = Array.isArray(payload?.entry) ? payload.entry : [];
		for (const entry of entries) {
			const changes = Array.isArray(entry?.changes) ? entry.changes : [];
			for (const change of changes) {
				const value = change?.value || {};
				const metadata = value.metadata || {};
				const phoneNumberId = metadata.phone_number_id
					? String(metadata.phone_number_id)
					: undefined;
				const displayPhone = metadata.display_phone_number
					? String(metadata.display_phone_number)
					: undefined;

				const statusList = Array.isArray(value.statuses) ? value.statuses : [];
				for (const st of statusList) {
					const row: WhatsAppStatusRow = {
						at: new Date().toISOString(),
						wamid: String(st.id || ''),
						status: String(st.status || ''),
						recipient_id: String(st.recipient_id || ''),
						timestamp: st.timestamp ? String(st.timestamp) : undefined,
						conversation_id: st.conversation?.id
							? String(st.conversation.id)
							: undefined,
						conversation_origin: st.conversation?.origin?.type
							? String(st.conversation.origin.type)
							: undefined,
						pricing_model: st.pricing?.pricing_model
							? String(st.pricing.pricing_model)
							: undefined,
						category: st.pricing?.category
							? String(st.pricing.category)
							: undefined,
						errors: st.errors || undefined,
						phone_number_id: phoneNumberId,
						display_phone_number: displayPhone,
					};
					fs.appendFileSync(this.statusesPath, `${JSON.stringify(row)}\n`, 'utf8');
					statuses += 1;
					this.logger.log(
						`WA status ${row.status} recipient=${row.recipient_id} wamid=${row.wamid.slice(0, 24)}…`,
					);
				}

				const msgList = Array.isArray(value.messages) ? value.messages : [];
				messages += msgList.length;
			}
		}

		return { statuses, messages };
	}

	getLogPaths() {
		return {
			dir: this.logDir,
			events: this.eventsPath,
			statuses: this.statusesPath,
		};
	}
}
