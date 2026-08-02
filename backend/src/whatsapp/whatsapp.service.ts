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

export type SendInviteResult = {
	usedDevBypass: boolean;
};

type SendCandidateInviteOptions = {
	toE164: string;
	candidateName: string;
	creatorName: string;
	/** Dynamic URL suffix after `/invite/` — e.g. `slug?t=token`. */
	invitePath: string;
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

	/** Credentials + approved Utility invite template. */
	isInviteConfigured(): boolean {
		return Boolean(
			this.hasCredentials()
				&& process.env.WHATSAPP_INVITE_TEMPLATE_NAME?.trim(),
		);
	}

	private isProduction(): boolean {
		return process.env.NODE_ENV === 'production';
	}

	buildE164(countryCode: string, nationalNumber: string): string {
		const cc = (countryCode || '91').replace(/\D/g, '') || '91';
		const national = nationalNumber.replace(/\D/g, '').replace(/^0+/, '')
			|| nationalNumber.replace(/\D/g, '');
		const parsed = parsePhoneNumberFromString(`+${cc}${national}`);

		if (
			!parsed
			|| !parsed.isValid()
			|| parsed.countryCallingCode !== cc
		) {
			throw new BadRequestException(
				'Enter a valid WhatsApp number for the selected country code.',
			);
		}

		// Meta expects E.164 digits without the leading plus sign.
		return parsed.number.slice(1);
	}

	/**
	 * Sends through Meta whenever credentials and template are configured.
	 * Locally, incomplete WhatsApp config falls back to logging the OTP (dev toast).
	 * A configured Meta API failure is never converted into a successful Dev OTP response.
	 */
	async sendOtp({ toE164, code }: SendOtpOptions): Promise<SendOtpResult> {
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

	/**
	 * Sends the Utility `candidate_profile_invite` template (named body vars + URL button).
	 * Locally, incomplete config logs the invite path instead of calling Meta.
	 */
	async sendCandidateProfileInvite(
		options: SendCandidateInviteOptions,
	): Promise<SendInviteResult> {
		const candidateName = this.sanitizeTemplateText(options.candidateName, 'there');
		const creatorName = this.sanitizeTemplateText(options.creatorName, 'A family member');
		const invitePath = String(options.invitePath || '').trim().replace(/^\//, '');
		if (!invitePath) {
			throw new BadRequestException('Invite link path is required.');
		}

		if (!this.isInviteConfigured()) {
			if (this.isProduction()) {
				throw new InternalServerErrorException(
					'WhatsApp invite is not configured. Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_INVITE_TEMPLATE_NAME.',
				);
			}

			this.logger.warn(
				`[DEV] WhatsApp invite unavailable — to=+${options.toE164} path=${invitePath} candidate=${candidateName} creator=${creatorName}`,
			);
			return { usedDevBypass: true };
		}

		const templateName = process.env.WHATSAPP_INVITE_TEMPLATE_NAME!.trim();
		const language = (
			process.env.WHATSAPP_INVITE_TEMPLATE_LANGUAGE
			|| process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE
			|| 'en'
		).trim();
		const headerImageUrl = process.env.WHATSAPP_INVITE_HEADER_IMAGE_URL?.trim();

		// Meta rejects sends when the approved template has an IMAGE header but
		// the payload omits it (#132012). Include it when configured.
		const components: Record<string, unknown>[] = [];
		if (headerImageUrl) {
			components.push({
				type: 'header',
				parameters: [
					{
						type: 'image',
						image: { link: headerImageUrl },
					},
				],
			});
		}
		components.push(
			{
				type: 'body',
				parameters: [
					{
						type: 'text',
						parameter_name: 'candidate_name',
						text: candidateName,
					},
					{
						type: 'text',
						parameter_name: 'creator_name',
						text: creatorName,
					},
				],
			},
			{
				type: 'button',
				sub_type: 'url',
				index: '0',
				parameters: [{ type: 'text', text: invitePath }],
			},
		);

		await this.postMessage({
			messaging_product: 'whatsapp',
			to: options.toE164,
			type: 'template',
			template: {
				name: templateName,
				language: { code: language },
				components,
			},
		});

		return { usedDevBypass: false };
	}

	private sanitizeTemplateText(value: string | undefined, fallback: string): string {
		const cleaned = String(value || '')
			.replace(/[\r\n\t]+/g, ' ')
			.replace(/\s+/g, ' ')
			.trim()
			.slice(0, 60);
		return cleaned || fallback;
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
			throw new InternalServerErrorException(this.mapWhatsAppApiError(errorText));
		}
	}

	/** Prefer actionable Meta error copy over a generic "number unreachable" message. */
	private mapWhatsAppApiError(errorText: string): string {
		try {
			const parsed = JSON.parse(errorText) as {
				error?: {
					code?: number;
					message?: string;
					error_data?: { details?: string };
				};
			};
			const code = parsed?.error?.code;
			const details = String(parsed?.error?.error_data?.details || '');
			const metaMessage = String(parsed?.error?.message || '');

			if (code === 132012 || /format mismatch|expected IMAGE/i.test(details + metaMessage)) {
				return (
					'WhatsApp invite template mismatch: Meta expects an IMAGE header. '
					+ 'Set WHATSAPP_INVITE_HEADER_IMAGE_URL to a public HTTPS image, '
					+ 'or recreate the template without a media header.'
				);
			}
			if (code === 131026 || /not a valid whatsapp user|undeliverable/i.test(details + metaMessage)) {
				return "We couldn't reach this number on WhatsApp. Confirm it has WhatsApp, then try again.";
			}
			if (metaMessage) {
				return `WhatsApp delivery failed: ${metaMessage}`;
			}
		} catch {
			/* fall through */
		}

		return "We couldn't reach this number on WhatsApp. Confirm it has WhatsApp, then try again.";
	}
}
