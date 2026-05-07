import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { validateEnv } from './env.validation';

async function bootstrap() {
	validateEnv();
	const app = await NestFactory.create(AppModule);

	// Lightweight health check — used by Docker/nginx health probes.
	// Must be registered before any global prefix so it stays at /health.
	const httpAdapter = app.getHttpAdapter();
	httpAdapter.get('/health', (_req: unknown, res: { status: (code: number) => { json: (body: object) => void } }) => {
		res.status(200).json({ status: 'ok' });
	});
	app.use(json({ limit: '35mb' }));
	app.use(urlencoded({ extended: true, limit: '35mb' }));
	const configuredOrigins = (process.env.CLIENT_URL || '')
		.split(',')
		.map((origin) => origin.trim())
		.filter(Boolean);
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
			if (!origin || allowedOrigins.size === 0 || allowedOrigins.has(origin)) {
				callback(null, true);
				return;
			}

			const isLanDevOrigin =
				isDev &&
				/^http:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)\d{1,3}\.\d{1,3}:3000$/.test(
					origin,
				);

			if (isLanDevOrigin) {
				callback(null, true);
				return;
			}

			callback(new Error(`Not allowed by CORS: ${origin}`));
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

	const port = Number(process.env.PORT || 4000);
	await app.listen(port, '0.0.0.0');
}

bootstrap();
