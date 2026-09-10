import {
	BadRequestException,
	Injectable,
	InternalServerErrorException,
	Logger,
} from '@nestjs/common';
import { buildE164FromParts } from '../common/phone.util';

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

type SendCreatorFamilyInviteOptions = {
	toE164: string;
	/** Candidate who is inviting the family manager. */
	candidateName: string;
	/** Relation label, e.g. Mother / Father / Brother. */
	relation: string;
	/** Dynamic URL suffix after `/invite/` — e.g. `slug?t=token&kind=creator`. */
	invitePath: string;
};

type SendCandidateWelcomeOptions = {
	toE164: string;
	firstName: string;
	/** Dynamic URL suffix after site origin — e.g. `home`. */
	appPath?: string;
};

type SendCreatorWelcomeOptions = {
	toE164: string;
	firstName: string;
	candidateName: string;
	/** Dynamic URL suffix after site origin — e.g. `home`. */
	appPath?: string;
};

type SendInterestReceivedOptions = {
	toE164: string;
	firstName: string;
	senderName: string;
	/** Dynamic URL suffix — e.g. `notifications`. */
	appPath?: string;
};

type SendMutualMatchOptions = {
	toE164: string;
	firstName: string;
	matchName: string;
	/** Dynamic URL suffix — e.g. `matches`. */
	appPath?: string;
};

@Injectable()
export class WhatsAppService {
	private readonly logger = new Logger(WhatsAppService.name);
	/** Meta media ids for template IMAGE headers (expire ~30d; refresh sooner). */
	private readonly headerMediaIdCache = new Map<string, { id: string; expiresAt: number }>();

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

	/** Credentials + approved Utility candidate-invite template. */
	isInviteConfigured(): boolean {
		return Boolean(
			this.hasCredentials()
				&& process.env.WHATSAPP_INVITE_TEMPLATE_NAME?.trim(),
		);
	}

	/** Credentials + approved Utility family-manager (creator) invite template. */
	isCreatorInviteConfigured(): boolean {
		return Boolean(
			this.hasCredentials()
				&& process.env.WHATSAPP_CREATOR_INVITE_TEMPLATE_NAME?.trim(),
		);
	}

	/** Credentials + approved Utility candidate welcome template. */
	isCandidateWelcomeConfigured(): boolean {
		return Boolean(
			this.hasCredentials()
				&& process.env.WHATSAPP_WELCOME_CANDIDATE_TEMPLATE_NAME?.trim(),
		);
	}

	/** Credentials + approved Utility creator/parent welcome template. */
	isCreatorWelcomeConfigured(): boolean {
		return Boolean(
			this.hasCredentials()
				&& process.env.WHATSAPP_WELCOME_CREATOR_TEMPLATE_NAME?.trim(),
		);
	}

	/** Credentials + approved Utility interest-received template. */
	isInterestReceivedConfigured(): boolean {
		return Boolean(
			this.hasCredentials()
				&& process.env.WHATSAPP_INTEREST_RECEIVED_TEMPLATE_NAME?.trim(),
		);
	}

	/** Credentials + approved Utility mutual-match template. */
	isMutualMatchConfigured(): boolean {
		return Boolean(
			this.hasCredentials()
				&& process.env.WHATSAPP_MUTUAL_MATCH_TEMPLATE_NAME?.trim(),
		);
	}

	private isProduction(): boolean {
		return process.env.NODE_ENV === 'production';
	}

	buildE164(
		countryCode: string,
		nationalNumber: string,
		countryIso?: string | null,
	): string {
		try {
			// Meta expects E.164 digits without the leading plus sign.
			return buildE164FromParts(countryCode, nationalNumber, countryIso);
		} catch {
			throw new BadRequestException(
				'Enter a valid WhatsApp number for the selected country code.',
			);
		}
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
				`[DEV] WhatsApp OTP unavailable for +${toE164} — using local bypass (code not logged).`,
			);
			return { usedDevBypass: true };
		}

		const templateName = process.env.WHATSAPP_OTP_TEMPLATE_NAME!.trim();
		await this.sendTemplateOtp(toE164, code, templateName);
		return { usedDevBypass: false };
	}

	/**
	 * Candidate claim invite — Utility template `WHATSAPP_INVITE_TEMPLATE_NAME`
	 * (named body vars: candidate_name, creator_name + URL button).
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
					'WhatsApp candidate invite is not configured. Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_INVITE_TEMPLATE_NAME.',
				);
			}

			this.logger.warn(
				`[DEV] WhatsApp candidate invite unavailable — to=+${options.toE164} path=${invitePath} candidate=${candidateName} creator=${creatorName}`,
			);
			return { usedDevBypass: true };
		}

		return this.sendNamedInviteTemplate({
			toE164: options.toE164,
			templateName: process.env.WHATSAPP_INVITE_TEMPLATE_NAME!.trim(),
			language: (
				process.env.WHATSAPP_INVITE_TEMPLATE_LANGUAGE
				|| process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE
				|| 'en'
			).trim(),
			headerImageUrl: process.env.WHATSAPP_INVITE_HEADER_IMAGE_URL?.trim(),
			urlButtonSuffix: invitePath,
			bodyParameters: [
				{ parameter_name: 'candidate_name', text: candidateName },
				{ parameter_name: 'creator_name', text: creatorName },
			],
			kindLabel: 'candidate',
		});
	}

	/**
	 * Family-manager (creator) invite — separate Utility template
	 * `WHATSAPP_CREATOR_INVITE_TEMPLATE_NAME`
	 * (named body vars: candidate_name, relation + URL button).
	 */
	async sendCreatorFamilyInvite(
		options: SendCreatorFamilyInviteOptions,
	): Promise<SendInviteResult> {
		const candidateName = this.sanitizeTemplateText(options.candidateName, 'there');
		const relation = this.sanitizeTemplateText(options.relation, 'Family');
		const invitePath = String(options.invitePath || '').trim().replace(/^\//, '');
		if (!invitePath) {
			throw new BadRequestException('Invite link path is required.');
		}

		if (!this.isCreatorInviteConfigured()) {
			if (this.isProduction()) {
				throw new InternalServerErrorException(
					'WhatsApp family invite is not configured. Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_CREATOR_INVITE_TEMPLATE_NAME.',
				);
			}

			this.logger.warn(
				`[DEV] WhatsApp creator/family invite unavailable — to=+${options.toE164} path=${invitePath} candidate=${candidateName} relation=${relation}`,
			);
			return { usedDevBypass: true };
		}

		return this.sendNamedInviteTemplate({
			toE164: options.toE164,
			templateName: process.env.WHATSAPP_CREATOR_INVITE_TEMPLATE_NAME!.trim(),
			language: (
				process.env.WHATSAPP_CREATOR_INVITE_TEMPLATE_LANGUAGE
				|| process.env.WHATSAPP_INVITE_TEMPLATE_LANGUAGE
				|| process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE
				|| 'en'
			).trim(),
			headerImageUrl: (
				process.env.WHATSAPP_CREATOR_INVITE_HEADER_IMAGE_URL
				|| process.env.WHATSAPP_INVITE_HEADER_IMAGE_URL
			)?.trim(),
			urlButtonSuffix: invitePath,
			bodyParameters: [
				{ parameter_name: 'candidate_name', text: candidateName },
				{ parameter_name: 'relation', text: relation },
			],
			kindLabel: 'creator/family',
		});
	}

	/**
	 * Post-join welcome for candidates — MARKETING template
	 * `welcome_candidate` (named body var: first_name + IMAGE header + dynamic URL button).
	 */
	async sendCandidateWelcome(
		options: SendCandidateWelcomeOptions,
	): Promise<SendInviteResult> {
		const firstName = this.sanitizeTemplateText(options.firstName, 'there');
		const appPath = String(options.appPath || 'home').trim().replace(/^\//, '') || 'home';

		if (!this.isCandidateWelcomeConfigured()) {
			if (this.isProduction()) {
				throw new InternalServerErrorException(
					'WhatsApp candidate welcome is not configured. Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_WELCOME_CANDIDATE_TEMPLATE_NAME.',
				);
			}

			this.logger.warn(
				`[DEV] WhatsApp candidate welcome unavailable — to=+${options.toE164} path=${appPath} firstName=${firstName}`,
			);
			return { usedDevBypass: true };
		}

		const headerImageUrl = this.resolveWelcomeHeaderImageUrl();
		if (!headerImageUrl) {
			throw new InternalServerErrorException(
				'WhatsApp welcome IMAGE header URL is missing. Set WHATSAPP_WELCOME_HEADER_IMAGE_URL '
				+ 'or FRONTEND_BASE_URL (serves /welcome_image.png).',
			);
		}

		return this.sendNamedInviteTemplate({
			toE164: options.toE164,
			templateName: process.env.WHATSAPP_WELCOME_CANDIDATE_TEMPLATE_NAME!.trim(),
			language: (
				process.env.WHATSAPP_WELCOME_CANDIDATE_TEMPLATE_LANGUAGE
				|| process.env.WHATSAPP_WELCOME_TEMPLATE_LANGUAGE
				|| process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE
				|| 'en'
			).trim(),
			headerImageUrl,
			urlButtonSuffix: appPath,
			bodyParameters: [
				{ parameter_name: 'first_name', text: firstName },
			],
			kindLabel: 'candidate welcome',
		});
	}

	/**
	 * Post-join welcome for creators/parents — MARKETING template
	 * `welcome_creator` (named body vars: first_name, candidate_name + IMAGE header + dynamic URL button).
	 */
	async sendCreatorWelcome(
		options: SendCreatorWelcomeOptions,
	): Promise<SendInviteResult> {
		const firstName = this.sanitizeTemplateText(options.firstName, 'there');
		const candidateName = this.sanitizeTemplateText(options.candidateName, 'your family');
		const appPath = String(options.appPath || 'home').trim().replace(/^\//, '') || 'home';

		if (!this.isCreatorWelcomeConfigured()) {
			if (this.isProduction()) {
				throw new InternalServerErrorException(
					'WhatsApp creator welcome is not configured. Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_WELCOME_CREATOR_TEMPLATE_NAME.',
				);
			}

			this.logger.warn(
				`[DEV] WhatsApp creator welcome unavailable — to=+${options.toE164} path=${appPath} firstName=${firstName} candidate=${candidateName}`,
			);
			return { usedDevBypass: true };
		}

		const headerImageUrl = this.resolveWelcomeHeaderImageUrl();
		if (!headerImageUrl) {
			throw new InternalServerErrorException(
				'WhatsApp welcome IMAGE header URL is missing. Set WHATSAPP_WELCOME_HEADER_IMAGE_URL '
				+ 'or FRONTEND_BASE_URL (serves /welcome_image.png).',
			);
		}

		return this.sendNamedInviteTemplate({
			toE164: options.toE164,
			templateName: process.env.WHATSAPP_WELCOME_CREATOR_TEMPLATE_NAME!.trim(),
			language: (
				process.env.WHATSAPP_WELCOME_CREATOR_TEMPLATE_LANGUAGE
				|| process.env.WHATSAPP_WELCOME_TEMPLATE_LANGUAGE
				|| process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE
				|| 'en'
			).trim(),
			headerImageUrl,
			urlButtonSuffix: appPath,
			bodyParameters: [
				{ parameter_name: 'first_name', text: firstName },
				{ parameter_name: 'candidate_name', text: candidateName },
			],
			kindLabel: 'creator welcome',
		});
	}

	/**
	 * Interest received — MARKETING template `interest_received`
	 * (IMAGE header + named body vars + dynamic URL button).
	 */
	async sendInterestReceived(
		options: SendInterestReceivedOptions,
	): Promise<SendInviteResult> {
		const firstName = this.sanitizeTemplateText(options.firstName, 'there');
		const senderName = this.sanitizeTemplateText(options.senderName, 'Someone');
		const appPath = String(options.appPath || 'notifications').trim().replace(/^\//, '')
			|| 'notifications';
		const templateName = (
			process.env.WHATSAPP_INTEREST_RECEIVED_TEMPLATE_NAME || ''
		).trim();

		if (!this.isInterestReceivedConfigured()) {
			if (this.isProduction()) {
				throw new InternalServerErrorException(
					'WhatsApp interest received is not configured. Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_INTEREST_RECEIVED_TEMPLATE_NAME.',
				);
			}

			this.logger.warn(
				`[DEV] WhatsApp interest received unavailable — to=+${options.toE164} path=${appPath} firstName=${firstName} sender=${senderName}`,
			);
			return { usedDevBypass: true };
		}

		const language = (
			process.env.WHATSAPP_INTEREST_RECEIVED_TEMPLATE_LANGUAGE
			|| process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE
			|| 'en'
		).trim();

		if (this.usesPositionalBodyStyle(templateName, 'WHATSAPP_INTEREST_RECEIVED_BODY_STYLE')) {
			// account_interest_update: {{1}} = actor name
			// interest_alert: {{1}} = recipient, {{2}} = actor
			const bodyTexts = /account_interest/i.test(templateName)
				? [senderName]
				: [firstName, senderName];
			return this.sendPositionalBodyTemplate({
				toE164: options.toE164,
				templateName,
				language,
				bodyTexts,
				kindLabel: 'interest received',
			});
		}

		const headerImageUrl = this.resolveInterestReceivedHeaderImageUrl();
		if (!headerImageUrl) {
			throw new InternalServerErrorException(
				'WhatsApp interest-received IMAGE header URL is missing. Set WHATSAPP_INTEREST_RECEIVED_HEADER_IMAGE_URL '
				+ 'or FRONTEND_BASE_URL (serves /interest_received.png).',
			);
		}

		return this.sendNamedInviteTemplate({
			toE164: options.toE164,
			templateName,
			language,
			headerImageUrl,
			urlButtonSuffix: appPath,
			bodyParameters: [
				{ parameter_name: 'first_name', text: firstName },
				{ parameter_name: 'sender_name', text: senderName },
			],
			kindLabel: 'interest received',
		});
	}

	/**
	 * Mutual match — MARKETING template `mutual_match`
	 * (IMAGE header + named body vars + dynamic URL button).
	 */
	async sendMutualMatch(
		options: SendMutualMatchOptions,
	): Promise<SendInviteResult> {
		const firstName = this.sanitizeTemplateText(options.firstName, 'there');
		const matchName = this.sanitizeTemplateText(options.matchName, 'Someone');
		const appPath = String(options.appPath || 'matches').trim().replace(/^\//, '') || 'matches';
		const templateName = (process.env.WHATSAPP_MUTUAL_MATCH_TEMPLATE_NAME || '').trim();

		if (!this.isMutualMatchConfigured()) {
			if (this.isProduction()) {
				throw new InternalServerErrorException(
					'WhatsApp mutual match is not configured. Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_MUTUAL_MATCH_TEMPLATE_NAME.',
				);
			}

			this.logger.warn(
				`[DEV] WhatsApp mutual match unavailable — to=+${options.toE164} path=${appPath} firstName=${firstName} match=${matchName}`,
			);
			return { usedDevBypass: true };
		}

		const language = (
			process.env.WHATSAPP_MUTUAL_MATCH_TEMPLATE_LANGUAGE
			|| process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE
			|| 'en'
		).trim();

		if (this.usesPositionalBodyStyle(templateName, 'WHATSAPP_MUTUAL_MATCH_BODY_STYLE')) {
			// account_match_update: {{1}} = counterpart name
			// match_alert: {{1}} = recipient, {{2}} = counterpart
			const bodyTexts = /account_match|account_mutual/i.test(templateName)
				? [matchName]
				: [firstName, matchName];
			return this.sendPositionalBodyTemplate({
				toE164: options.toE164,
				templateName,
				language,
				bodyTexts,
				kindLabel: 'mutual match',
			});
		}

		const headerImageUrl = this.resolveMutualMatchHeaderImageUrl();
		if (!headerImageUrl) {
			throw new InternalServerErrorException(
				'WhatsApp mutual-match IMAGE header URL is missing. Set WHATSAPP_MUTUAL_MATCH_HEADER_IMAGE_URL '
				+ 'or FRONTEND_BASE_URL (serves /mutual_match.png).',
			);
		}

		return this.sendNamedInviteTemplate({
			toE164: options.toE164,
			templateName,
			language,
			headerImageUrl,
			urlButtonSuffix: appPath,
			bodyParameters: [
				{ parameter_name: 'first_name', text: firstName },
				{ parameter_name: 'match_name', text: matchName },
				{ parameter_name: 'match_name_again', text: matchName },
			],
			kindLabel: 'mutual match',
		});
	}

	/**
	 * Public HTTPS image for welcome IMAGE headers (`public/welcome_image.png`).
	 * Prefer WHATSAPP_WELCOME_HEADER_IMAGE_URL; else FRONTEND_BASE_URL/welcome_image.png.
	 */
	resolveWelcomeHeaderImageUrl(): string | undefined {
		return this.resolvePublicAssetImageUrl(
			'WHATSAPP_WELCOME_HEADER_IMAGE_URL',
			'welcome_image.png',
		);
	}

	/** `public/interest_received.png` */
	resolveInterestReceivedHeaderImageUrl(): string | undefined {
		return this.resolvePublicAssetImageUrl(
			'WHATSAPP_INTEREST_RECEIVED_HEADER_IMAGE_URL',
			'interest_received.png',
		);
	}

	/** `public/mutual_match.png` */
	resolveMutualMatchHeaderImageUrl(): string | undefined {
		return this.resolvePublicAssetImageUrl(
			'WHATSAPP_MUTUAL_MATCH_HEADER_IMAGE_URL',
			'mutual_match.png',
		);
	}

	private resolvePublicAssetImageUrl(
		envKey: string,
		fileName: string,
	): string | undefined {
		const cdn = (process.env.S3_PUBLIC_BASE_URL || '').trim().replace(/\/$/, '');
		const cdnUrl = cdn
			? `${cdn}/profile-photos/system/whatsapp-${fileName}`
			: undefined;

		const explicit = process.env[envKey]?.trim();
		if (explicit) {
			// Prod historically pointed at multi-MB site PNGs; Meta accepts then never delivers.
			// Prefer the small CloudFront system assets used by working invite templates.
			if (cdnUrl && this.isFragileSiteHeaderImageUrl(explicit, fileName)) {
				return cdnUrl;
			}
			return explicit;
		}

		if (cdnUrl) return cdnUrl;

		const base = (
			process.env.FRONTEND_BASE_URL
			|| process.env.FRONTEND_URL
			|| process.env.CLIENT_URL
			|| ''
		)
			.trim()
			.replace(/\/$/, '');
		if (!base) return undefined;
		return `${base}/${fileName}`;
	}

	/** Large/public site PNGs under waniconnect.com — unreliable as WhatsApp IMAGE header links. */
	private isFragileSiteHeaderImageUrl(imageUrl: string, fileName: string): boolean {
		try {
			const parsed = new URL(imageUrl);
			const host = parsed.hostname.toLowerCase();
			const path = parsed.pathname.toLowerCase();
			const isSite = host === 'waniconnect.com'
				|| host.endsWith('.waniconnect.com');
			return isSite && path.endsWith(`/${fileName.toLowerCase()}`);
		} catch {
			return false;
		}
	}

	/** Named-param IMAGE templates vs positional UTILITY text templates. */
	private usesPositionalBodyStyle(templateName: string, envKey: string): boolean {
		const explicit = String(process.env[envKey] || '').trim().toLowerCase();
		if (explicit === 'positional' || explicit === 'named') {
			return explicit === 'positional';
		}
		return /(_alert|account_interest_update|account_match_update|account_mutual_update)$/i.test(templateName)
			|| /^account_(interest|match|mutual)_update$/i.test(templateName);
	}

	private async sendPositionalBodyTemplate(args: {
		toE164: string;
		templateName: string;
		language: string;
		bodyTexts: string[];
		kindLabel: string;
	}): Promise<SendInviteResult> {
		await this.postMessage({
			messaging_product: 'whatsapp',
			to: args.toE164,
			type: 'template',
			template: {
				name: args.templateName,
				language: { code: args.language },
				components: [
					{
						type: 'body',
						parameters: args.bodyTexts.map((text) => ({ type: 'text', text })),
					},
				],
			},
		});
		this.logger.log(
			`WhatsApp ${args.kindLabel} sent to +${args.toE164} via template=${args.templateName}`,
		);
		return { usedDevBypass: false };
	}

	private async sendNamedInviteTemplate(args: {
		toE164: string;
		templateName: string;
		language: string;
		headerImageUrl?: string;
		/**
		 * Dynamic URL button suffix (e.g. invite path or `home`).
		 * Omit / leave empty when the Meta template uses a static URL button
		 * (error #132018 if parameters are sent for a static button).
		 */
		urlButtonSuffix?: string | null;
		bodyParameters: Array<{ parameter_name: string; text: string }>;
		kindLabel: string;
	}): Promise<SendInviteResult> {
		const components: Record<string, unknown>[] = [];
		if (args.headerImageUrl) {
			const image = await this.resolveHeaderImageParam(args.headerImageUrl);
			components.push({
				type: 'header',
				parameters: [
					{
						type: 'image',
						image,
					},
				],
			});
		}
		components.push({
			type: 'body',
			parameters: args.bodyParameters.map((param) => ({
				type: 'text',
				parameter_name: param.parameter_name,
				text: param.text,
			})),
		});

		const urlSuffix = String(args.urlButtonSuffix || '').trim().replace(/^\//, '');
		if (urlSuffix) {
			components.push({
				type: 'button',
				sub_type: 'url',
				index: '0',
				parameters: [{ type: 'text', text: urlSuffix }],
			});
		}

		await this.postMessage({
			messaging_product: 'whatsapp',
			to: args.toE164,
			type: 'template',
			template: {
				name: args.templateName,
				language: { code: args.language },
				components,
			},
		});

		this.logger.log(
			`WhatsApp ${args.kindLabel} sent to +${args.toE164} via template=${args.templateName}`,
		);
		return { usedDevBypass: false };
	}

	/**
	 * IMAGE headers — same path for `candidate_profile_invite` and the four MARKETING templates.
	 * Default `link` (CloudFront HTTPS) matches the proven invite behavior.
	 * Set WHATSAPP_HEADER_IMAGE_MODE=media_id to upload to Meta first.
	 */
	private async resolveHeaderImageParam(
		imageUrl: string,
	): Promise<{ id: string } | { link: string }> {
		const mode = String(process.env.WHATSAPP_HEADER_IMAGE_MODE || 'link')
			.trim()
			.toLowerCase();
		if (mode !== 'media_id') {
			return { link: imageUrl };
		}

		try {
			const cached = this.headerMediaIdCache.get(imageUrl);
			if (cached && cached.expiresAt > Date.now()) {
				return { id: cached.id };
			}
			const id = await this.uploadMediaFromUrl(imageUrl);
			this.headerMediaIdCache.set(imageUrl, {
				id,
				expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
			});
			return { id };
		} catch (err) {
			this.logger.warn(
				`WhatsApp header media upload failed; using link. ${(err as Error)?.message || err}`,
			);
			return { link: imageUrl };
		}
	}

	private async uploadMediaFromUrl(imageUrl: string): Promise<string> {
		const accessToken = process.env.WHATSAPP_ACCESS_TOKEN!.trim();
		const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!.trim();
		const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();

		const imgRes = await fetch(imageUrl);
		if (!imgRes.ok) {
			throw new Error(`Failed to download header image (${imgRes.status})`);
		}
		const contentType = imgRes.headers.get('content-type') || 'image/png';
		const buf = Buffer.from(await imgRes.arrayBuffer());
		if (!buf.length) {
			throw new Error('Header image download returned empty body');
		}

		const form = new FormData();
		form.append('messaging_product', 'whatsapp');
		form.append('type', contentType.split(';')[0].trim() || 'image/png');
		form.append(
			'file',
			new Blob([new Uint8Array(buf)], { type: contentType }),
			'header.png',
		);

		const uploadRes = await fetch(
			`https://graph.facebook.com/${apiVersion}/${phoneNumberId}/media`,
			{
				method: 'POST',
				headers: { Authorization: `Bearer ${accessToken}` },
				body: form,
			},
		);
		const uploadText = await uploadRes.text();
		if (!uploadRes.ok) {
			throw new Error(`Media upload ${uploadRes.status}: ${uploadText}`);
		}
		const parsed = JSON.parse(uploadText || '{}') as { id?: string };
		if (!parsed.id) {
			throw new Error(`Media upload missing id: ${uploadText}`);
		}
		return parsed.id;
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

		const responseText = await response.text();
		if (!response.ok) {
			this.logger.error(`WhatsApp API error (${response.status}): ${responseText}`);
			throw new InternalServerErrorException(this.mapWhatsAppApiError(responseText));
		}

		try {
			const parsed = JSON.parse(responseText || '{}') as {
				messages?: Array<{ id?: string; message_status?: string }>;
			};
			const status = parsed?.messages?.[0]?.message_status;
			const id = parsed?.messages?.[0]?.id;
			if (status || id) {
				this.logger.log(
					`WhatsApp API accepted message_status=${status || 'n/a'} id=${id || 'n/a'}`,
				);
			}
		} catch {
			/* response body optional */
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

			if (code === 132018 || /does not require parameters/i.test(details + metaMessage)) {
				return (
					'WhatsApp template button mismatch: this template uses a static URL button. '
					+ 'Do not send URL button parameters (or recreate the template with a dynamic URL ending in {{1}}).'
				);
			}
			if (code === 131008 || /requires a parameter/i.test(details + metaMessage)) {
				return (
					'WhatsApp template button mismatch: this template uses a dynamic URL button. '
					+ 'Send the URL path suffix (e.g. home, notifications, matches) as button parameter 0.'
				);
			}
			if (code === 132012 || /format mismatch|expected IMAGE/i.test(details + metaMessage)) {
				return (
					'WhatsApp template mismatch: Meta expects an IMAGE header. '
					+ 'Set WHATSAPP_INVITE_HEADER_IMAGE_URL, WHATSAPP_CREATOR_INVITE_HEADER_IMAGE_URL, '
					+ 'WHATSAPP_WELCOME_HEADER_IMAGE_URL, WHATSAPP_INTEREST_RECEIVED_HEADER_IMAGE_URL, '
					+ 'or WHATSAPP_MUTUAL_MATCH_HEADER_IMAGE_URL to a public HTTPS image, '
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
