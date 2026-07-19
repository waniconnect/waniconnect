import {
	BadRequestException,
	Injectable,
	InternalServerErrorException,
	Logger,
} from '@nestjs/common';
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

type SendOtpOptions = {
	toE164: string;
	code: string;
};

export type SendOtpResult = {
	/** True when Meta WhatsApp delivery was skipped and the code is only for local/dev use. */
	usedDevBypass: boolean;
};

@Injectable()
export class WhatsAppService {
	private readonly logger = new Logger(WhatsAppService.name);

	/** Token + Phone Number ID — enough for Graph API calls (incl. test text). */
	hasCredentials(): boolean {
		return Boolean(
			process.env.WHATSAPP_ACCESS_TOKEN?.trim()
				&& process.env.WHATSAPP_PHONE_NUMBER_ID?.trim(),
		);
	}

	/** Fully production-ready: credentials + approved Authentication template. */
	isConfigured(): boolean {
		return Boolean(
			this.hasCredentials()
				&& process.env.WHATSAPP_OTP_TEMPLATE_NAME?.trim(),
		);
	}

	/** Force local OTP (toast) even if credentials exist — useful until Meta WABA is verified. */
	private forceDevOtp(): boolean {
		const flag = (process.env.WHATSAPP_FORCE_DEV_OTP || '').trim().toLowerCase();
		return flag === '1' || flag === 'true' || flag === 'yes';
	}

	private isProduction(): boolean {
		return process.env.NODE_ENV === 'production';
	}

	buildE164(countryCode: string, nationalNumber: string): string {
		const cc = (countryCode || '91').replace(/\D/g, '') || '91';
		const national = nationalNumber.replace(/\D/g, '');
		const parsed = parsePhoneNumberFromString(`+${cc}${national}`);

		if (
			!parsed
			|| !parsed.isValid()
			|| parsed.countryCallingCode !== cc
		) {
			throw new BadRequestException(
				'Enter a valid phone number for the selected country code.',
			);
		}

		// Meta expects E.164 digits without the leading plus sign.
		return parsed.number.slice(1);
	}

	/**
	 * Sends through Meta whenever the production credentials and template are configured.
	 * Dev bypass is explicit, or available locally while configuration is incomplete.
	 * A configured Meta API failure is never converted into a successful Dev OTP response.
	 */
	async sendOtp({ toE164, code }: SendOtpOptions): Promise<SendOtpResult> {
		if (this.forceDevOtp()) {
			if (this.isProduction()) {
				throw new InternalServerErrorException(
					'WhatsApp Dev OTP bypass cannot be used in production.',
				);
			}

			this.logger.warn(
				`[DEV] WhatsApp OTP explicitly bypassed — code for +${toE164}: ${code}`,
			);
			return { usedDevBypass: true };
		}

		if (!this.isConfigured()) {
			if (this.isProduction()) {
				throw new InternalServerErrorException(
					'WhatsApp OTP is not configured. Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_OTP_TEMPLATE_NAME.',
				);
			}

			this.logger.warn(
				`[DEV] WhatsApp OTP unavailable — code for +${toE164}: ${code}`,
			);
			return { usedDevBypass: true };
		}

		const templateName = process.env.WHATSAPP_OTP_TEMPLATE_NAME!.trim();
		await this.sendTemplateOtp(toE164, code, templateName);
		return { usedDevBypass: false };
	}

	private async sendTemplateOtp(
		toE164: string,
		code: string,
		templateName: string,
	): Promise<void> {
		const language = (process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE || 'en').trim();

		await this.postMessage({
			messaging_product: 'whatsapp',
			to: toE164,
			type: 'template',
			template: {
				name: templateName,
				language: { code: language },
				components: [
					{
						type: 'body',
						parameters: [{ type: 'text', text: code }],
					},
					{
						type: 'button',
						sub_type: 'url',
						index: '0',
						parameters: [{ type: 'text', text: code }],
					},
				],
			},
		});
	}

	private async postMessage(body: Record<string, unknown>): Promise<void> {
		const accessToken = process.env.WHATSAPP_ACCESS_TOKEN!.trim();
		const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!.trim();
		const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();
		const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;

		const response = await fetch(url, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${accessToken}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(body),
		});

		if (!response.ok) {
			const errorText = await response.text();
			this.logger.error(`WhatsApp API error (${response.status}): ${errorText}`);
			throw new InternalServerErrorException(
				'Failed to send WhatsApp OTP. Check token, phone number ID, template name/language, and Meta template approval status.',
			);
		}
	}
}
