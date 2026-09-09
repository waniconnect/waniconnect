/**
 * Validates required environment variables before the application boots.
 * Any missing variable causes an immediate process exit with a clear error message.
 * This prevents the server from starting in a silently broken / insecure state.
 */

type EnvSpec = {
	key: string;
	description: string;
};

const REQUIRED_ENV_VARS: EnvSpec[] = [
	{ key: 'DATABASE_URL',           description: 'PostgreSQL connection string' },
	{ key: 'JWT_SECRET',             description: 'Secret used to sign/verify JWTs — must be strong and unique' },
	{ key: 'ZEPTOMAIL_TOKEN',        description: 'ZeptoMail Send Mail Token for transactional email delivery' },
	{ key: 'AWS_ACCESS_KEY_ID',      description: 'AWS IAM access key for S3 operations' },
	{ key: 'AWS_SECRET_ACCESS_KEY',  description: 'AWS IAM secret key for S3 operations' },
	{ key: 'S3_BUCKET_NAME',         description: 'S3 bucket name for media storage' },
	{ key: 'S3_PUBLIC_BASE_URL',     description: 'Public CDN/S3 base URL for serving media (e.g. CloudFront)' },
	{ key: 'CHAT_ENCRYPTION_SECRET', description: 'Secret used to encrypt chat messages at rest — must differ from JWT_SECRET' },
];

export function validateEnv(): void {
	const missing: string[] = [];

	for (const { key } of REQUIRED_ENV_VARS) {
		const value = process.env[key];
		if (!value || value.trim() === '') {
			missing.push(key);
		}
	}

	if (missing.length > 0) {
		const lines = missing.map((key) => {
			const spec = REQUIRED_ENV_VARS.find((s) => s.key === key)!;
			return `  • ${key.padEnd(25)} — ${spec.description}`;
		});

		process.stderr.write(
			[
				'',
				'============================================================',
				'  STARTUP FAILED: Missing required environment variables',
				'============================================================',
				...lines,
				'',
				'  Set these variables in your .env file (backend/.env) or',
				'  in the deployment environment before starting the server.',
				'============================================================',
				'',
			].join('\n'),
		);

		process.exit(1);
	}

	// Guard against the placeholder value that ships in the example .env
	const jwtSecret = process.env.JWT_SECRET!;
	if (jwtSecret === 'change-this-to-a-strong-secret') {
		process.stderr.write(
			'\nSTARTUP FAILED: JWT_SECRET is still set to the default placeholder.\n' +
			'Replace it with a securely generated random value before running the server.\n\n',
		);
		process.exit(1);
	}

	if (jwtSecret.trim().length < 32) {
		process.stderr.write(
			'\nSTARTUP FAILED: JWT_SECRET must be at least 32 characters.\n' +
			'Generate one with: openssl rand -base64 32\n\n',
		);
		process.exit(1);
	}

	// Prevent accidental key reuse: CHAT_ENCRYPTION_SECRET must differ from JWT_SECRET
	if (process.env.CHAT_ENCRYPTION_SECRET === jwtSecret) {
		process.stderr.write(
			'\nSTARTUP FAILED: CHAT_ENCRYPTION_SECRET must not be the same as JWT_SECRET.\n' +
			'Use a separate randomly generated secret for chat message encryption.\n\n',
		);
		process.exit(1);
	}

	const chatSecret = process.env.CHAT_ENCRYPTION_SECRET!;
	if (chatSecret.trim().length < 32) {
		process.stderr.write(
			'\nSTARTUP FAILED: CHAT_ENCRYPTION_SECRET must be at least 32 characters.\n' +
			'Generate one with: openssl rand -base64 32\n\n',
		);
		process.exit(1);
	}

	const otpPepper = process.env.OTP_PEPPER?.trim();
	if (process.env.NODE_ENV === 'production') {
		if (!otpPepper) {
			process.stderr.write(
				'\nSTARTUP FAILED: OTP_PEPPER is required in production (do not reuse JWT_SECRET).\n' +
				'Generate one with: openssl rand -base64 32\n\n',
			);
			process.exit(1);
		}
		if (otpPepper.length < 32) {
			process.stderr.write(
				'\nSTARTUP FAILED: OTP_PEPPER must be at least 32 characters.\n' +
				'Generate one with: openssl rand -base64 32\n\n',
			);
			process.exit(1);
		}
		if (otpPepper === jwtSecret || otpPepper === chatSecret) {
			process.stderr.write(
				'\nSTARTUP FAILED: OTP_PEPPER must differ from JWT_SECRET and CHAT_ENCRYPTION_SECRET.\n\n',
			);
			process.exit(1);
		}
	} else if (otpPepper && (otpPepper === jwtSecret || otpPepper === chatSecret)) {
		process.stderr.write(
			'\nWARNING: OTP_PEPPER matches JWT_SECRET or CHAT_ENCRYPTION_SECRET. Use a distinct pepper.\n\n',
		);
	}

	const previousChatSecret = process.env.CHAT_ENCRYPTION_SECRET_PREVIOUS?.trim();
	const previousChatVersion = process.env.CHAT_ENCRYPTION_KEY_VERSION_PREVIOUS?.trim();
	if ((previousChatSecret && !previousChatVersion) || (!previousChatSecret && previousChatVersion)) {
		process.stderr.write(
			'\nSTARTUP FAILED: Set both CHAT_ENCRYPTION_SECRET_PREVIOUS and CHAT_ENCRYPTION_KEY_VERSION_PREVIOUS for rotation.\n\n',
		);
		process.exit(1);
	}
	if (previousChatSecret && previousChatSecret.trim().length < 32) {
		process.stderr.write(
			'\nSTARTUP FAILED: CHAT_ENCRYPTION_SECRET_PREVIOUS must be at least 32 characters.\n\n',
		);
		process.exit(1);
	}

	if (['true', '1', 'yes', 'on'].includes(String(process.env.BIODATA_IMPORT_ENABLED || '').trim().toLowerCase())) {
		const biodataRequired = [
			'S3_KYC_BUCKET_NAME',
			'GOOGLE_CLOUD_PROJECT',
			'GOOGLE_VERTEX_LOCATION',
			'GOOGLE_SERVICE_ACCOUNT_JSON_BASE64',
		];
		const missingBiodata = biodataRequired.filter((key) => !process.env[key]?.trim());
		if (missingBiodata.length > 0) {
			process.stderr.write(
				'\nSTARTUP FAILED: Biodata import is enabled but not fully configured.\n' +
				`Missing: ${missingBiodata.join(', ')}\n\n`,
			);
			process.exit(1);
		}
	}

	// In production, WhatsApp OTP must be fully configured (no silent Dev OTP fallback).
	if (process.env.NODE_ENV === 'production') {
		if (!process.env.S3_KYC_BUCKET_NAME?.trim()) {
			process.stderr.write(
				'\nSTARTUP FAILED: S3_KYC_BUCKET_NAME is required in production for private verification-document storage.\n\n',
			);
			process.exit(1);
		}

		const whatsappRequired = [
			'WHATSAPP_ACCESS_TOKEN',
			'WHATSAPP_PHONE_NUMBER_ID',
			'WHATSAPP_OTP_TEMPLATE_NAME',
			'WHATSAPP_INVITE_TEMPLATE_NAME',
			'WHATSAPP_CREATOR_INVITE_TEMPLATE_NAME',
			'WHATSAPP_WELCOME_CANDIDATE_TEMPLATE_NAME',
			'WHATSAPP_WELCOME_CREATOR_TEMPLATE_NAME',
			'WHATSAPP_INTEREST_RECEIVED_TEMPLATE_NAME',
			'WHATSAPP_MUTUAL_MATCH_TEMPLATE_NAME',
		];
		const missingWa = whatsappRequired.filter((key) => !process.env[key]?.trim());
		if (missingWa.length > 0) {
			process.stderr.write(
				'\nSTARTUP FAILED: WhatsApp OTP, invite, welcome, interest, and match templates are required in production.\n' +
				`Missing: ${missingWa.join(', ')}\n\n`,
			);
			process.exit(1);
		}

		const corsAllowlist = [process.env.ALLOWED_ORIGINS, process.env.CLIENT_URL]
			.flatMap((value) => (value || '').split(','))
			.map((origin) => origin.trim())
			.filter(Boolean);
		if (corsAllowlist.length === 0) {
			process.stderr.write(
				'\nSTARTUP FAILED: Set ALLOWED_ORIGINS and/or CLIENT_URL in production (CORS must not be open).\n\n',
			);
			process.exit(1);
		}
	}

	if (!process.env.LOGO_DEV_SECRET_KEY?.trim()) {
		process.stderr.write(
			'\nWARNING: LOGO_DEV_SECRET_KEY is unset. Company search (/companies/search) will return no results.\n' +
			'Set LOGO_DEV_SECRET_KEY (+ LOGO_DEV_PUBLISHABLE_KEY for CDN logos) from logo.dev.\n\n',
		);
	} else if (!process.env.LOGO_DEV_PUBLISHABLE_KEY?.trim()) {
		process.stderr.write(
			'\nWARNING: LOGO_DEV_PUBLISHABLE_KEY is unset. Company logos may lack a valid CDN token.\n\n',
		);
	} else {
		const secret = process.env.LOGO_DEV_SECRET_KEY.trim();
		const publishable = process.env.LOGO_DEV_PUBLISHABLE_KEY.trim();
		if (secret.startsWith('pk_') || publishable.startsWith('sk_')) {
			process.stderr.write(
				'\nWARNING: Logo.dev keys look swapped.\n' +
				'LOGO_DEV_SECRET_KEY must start with sk_ (search API).\n' +
				'LOGO_DEV_PUBLISHABLE_KEY must start with pk_ (img.logo.dev token).\n' +
				'Company search will 401 until this is fixed.\n\n',
			);
		}
	}

	const authCookieMode = String(process.env.AUTH_COOKIE_MODE || 'cookie')
		.trim()
		.toLowerCase();
	const allowedAuthCookieModes = new Set(['off', 'false', '0', 'dual', 'cookie']);
	if (authCookieMode && !allowedAuthCookieModes.has(authCookieMode)) {
		process.stderr.write(
			'\nSTARTUP FAILED: AUTH_COOKIE_MODE must be off | dual | cookie.\n' +
			`Got: ${process.env.AUTH_COOKIE_MODE}\n\n`,
		);
		process.exit(1);
	}

	process.stderr.write(
		'\nNOTE: City autocomplete uses PostgreSQL GeoNames tables (geo_cities).\n' +
		'After first migrate, run: cd backend && npm run locations:import\n' +
		'(Safe to re-run: skips when catalog already ready; use locations:import:force to rebuild.)\n' +
		'Until then, a bundled major-city fallback (Pune, Mumbai, …) is used.\n\n',
	);
}
