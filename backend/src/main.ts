import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { json, urlencoded } from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { validateEnv } from './env.validation';

function normalizeOrigin(origin: string): string {
	return origin.trim().replace(/\/$/, '');
}

function isHostLocalOrIp(hostname: string): boolean {
	return hostname === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
}

function expandOriginVariants(origin: string): string[] {
	const normalized = normalizeOrigin(origin);
	try {
		const parsed = new URL(normalized);
		const host = parsed.hostname;
		if (isHostLocalOrIp(host)) {
			return [normalized];
		}

		const variants = new Set<string>([normalized]);
		const altHost = host.startsWith('www.') ? host.slice(4) : `www.${host}`;
		if (altHost && altHost !== host) {
			const alt = `${parsed.protocol}//${altHost}${parsed.port ? `:${parsed.port}` : ''}`;
			variants.add(alt);
		}

		return Array.from(variants);
	} catch {
		return [normalized];
	}
}

function parseConfiguredOrigins(...values: Array<string | undefined>): string[] {
	const configured = values
		.flatMap((value) => (value || '').split(','))
		.map((origin) => origin.trim())
		.filter(Boolean);

	return Array.from(new Set(configured.flatMap((origin) => expandOriginVariants(origin))));
}

async function bootstrap() {
	validateEnv();
	const app = await NestFactory.create(AppModule);
	// Trust X-Forwarded-For from nginx/load balancers so ThrottlerGuard keys by client IP.
	const trustProxyEnv = process.env.TRUST_PROXY_HOPS;
	if (process.env.NODE_ENV === 'production' || trustProxyEnv) {
		const trustProxyHops = Math.max(1, Number(trustProxyEnv || 1));
		app.getHttpAdapter().getInstance().set('trust proxy', trustProxyHops);
	}

	// Lightweight health check — used by Docker/nginx health probes.
	// Must be registered before any global prefix so it stays at /health.
	const httpAdapter = app.getHttpAdapter();
	httpAdapter.get('/health', (_req: unknown, res: { status: (code: number) => { json: (body: object) => void } }) => {
		res.status(200).json({ status: 'ok' });
	});

	// API security headers. CSP for the SPA is set at nginx (HTML documents).
	// CORP cross-origin keeps public photo/media responses usable from the web origin.
	app.use(
		helmet({
			contentSecurityPolicy: false,
			crossOriginEmbedderPolicy: false,
			crossOriginResourcePolicy: { policy: 'cross-origin' },
			referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
			// HSTS is also set on the TLS edge; keep here when Nest is reached directly.
			hsts:
				process.env.NODE_ENV === 'production'
					? { maxAge: 15552000, includeSubDomains: true }
					: false,
		}),
	);

	app.use(cookieParser());
	// Capture raw body for WhatsApp webhook HMAC (X-Hub-Signature-256) when configured.
	app.use(
		json({
			limit: '5mb',
			verify: (req: { originalUrl?: string; url?: string; rawBody?: Buffer }, _res, buf) => {
				const url = `${req.originalUrl || ''} ${req.url || ''}`;
				if (url.includes('/whatsapp/webhook')) {
					req.rawBody = Buffer.from(buf);
				}
			},
		}),
	);
	app.use(urlencoded({ extended: true, limit: '5mb' }));
	const configuredOrigins = parseConfiguredOrigins(
		process.env.ALLOWED_ORIGINS,
		process.env.CLIENT_URL,
	);
	const isDev = process.env.NODE_ENV !== 'production';
	const allowedOrigins = new Set([
		...configuredOrigins,
		...(isDev ? ['http://localhost:3000', 'http://127.0.0.1:3000'] : []),
	]);

	app.enableCors({
		origin: (
			origin: string | undefined,
			callback: (err: Error | null, allow?: boolean) => void,
		) => {
			if (isDev) {
				callback(null, true);
				return;
			}

			const normalizedOrigin = origin ? normalizeOrigin(origin) : origin;
			// Non-browser clients may omit Origin; browsers always send it.
			if (!normalizedOrigin) {
				callback(null, true);
				return;
			}
			if (allowedOrigins.size === 0 || !allowedOrigins.has(normalizedOrigin)) {
				callback(new Error(`Not allowed by CORS: ${origin}`));
				return;
			}

			callback(null, true);
		},
		credentials: true,
	});

	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			transform: true,
			forbidNonWhitelisted: true,
		}),
	);

	// Match frontend axios baseURL `/api` and production nginx `/api/*` routing.
	app.setGlobalPrefix('api');

	const port = Number(process.env.PORT || 4000);
	await app.listen(port, '0.0.0.0');
}

bootstrap();
