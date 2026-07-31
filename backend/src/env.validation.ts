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

	// Prevent accidental key reuse: CHAT_ENCRYPTION_SECRET must differ from JWT_SECRET
	if (process.env.CHAT_ENCRYPTION_SECRET === jwtSecret) {
		process.stderr.write(
			'\nSTARTUP FAILED: CHAT_ENCRYPTION_SECRET must not be the same as JWT_SECRET.\n' +
			'Use a separate randomly generated secret for chat message encryption.\n\n',
		);
		process.exit(1);
	}

	if (process.env.BIODATA_IMPORT_ENABLED === 'true') {
		const biodataRequired = [
			'S3_KYC_BUCKET_NAME',
			'GOOGLE_CLOUD_PROJECT',
			'GOOGLE_VERTEX_LOCATION',
		];
		if (process.env.NODE_ENV === 'production') biodataRequired.push('BIODATA_CLAMAV_HOST');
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
		];
		const missingWa = whatsappRequired.filter((key) => !process.env[key]?.trim());
		if (missingWa.length > 0) {
			process.stderr.write(
				'\nSTARTUP FAILED: WhatsApp OTP is required in production.\n' +
				`Missing: ${missingWa.join(', ')}\n\n`,
			);
			process.exit(1);
		}
	}

	const turnstileSecret = () =>
		process.env.TURNSTILE_SECRET?.trim() || process.env.TURNSTILE_SECRET_KEY?.trim() || '';

	// Bot protection (Spin: TURNSTILE_SECRET; legacy alias TURNSTILE_SECRET_KEY also accepted)
	if (process.env.TURNSTILE_REQUIRED === 'true' && !turnstileSecret()) {
		process.stderr.write(
			'\nSTARTUP FAILED: TURNSTILE_REQUIRED=true but TURNSTILE_SECRET is missing.\n' +
			'Set TURNSTILE_SECRET + TURNSTILE_SITE_KEY from your Cloudflare Turnstile widget.\n\n',
		);
		process.exit(1);
	}

	if (
		process.env.TURNSTILE_REQUIRED === 'true'
		&& turnstileSecret()
		&& !process.env.TURNSTILE_SITE_KEY?.trim()
	) {
		process.stderr.write(
			'\nSTARTUP FAILED: TURNSTILE_REQUIRED=true but TURNSTILE_SITE_KEY is missing.\n' +
			'Set TURNSTILE_SITE_KEY from your Cloudflare Turnstile widget (public site key).\n\n',
		);
		process.exit(1);
	}

	if (
		process.env.NODE_ENV === 'production'
		&& !turnstileSecret()
		&& process.env.TURNSTILE_REQUIRED !== 'false'
	) {
		process.stderr.write(
			'\nWARNING: TURNSTILE_SECRET is unset. Auth/OTP endpoints will not require a CAPTCHA.\n' +
			'For botnet resistance, set TURNSTILE_SITE_KEY + TURNSTILE_SECRET and put Cloudflare in front of the origin.\n' +
			'Set TURNSTILE_REQUIRED=true to fail closed until configured.\n\n',
		);
	}

	if (turnstileSecret() && !process.env.TURNSTILE_SITE_KEY?.trim()) {
		process.stderr.write(
			'\nWARNING: TURNSTILE_SECRET is set but TURNSTILE_SITE_KEY is missing.\n' +
			'Captcha enforcement is disabled until both keys are present.\n\n',
		);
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

	process.stderr.write(
		'\nNOTE: City autocomplete uses PostgreSQL GeoNames tables (geo_cities).\n' +
		'After migrate, run: cd backend && npm run locations:import\n\n',
	);
}
