import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { PrismaService } from '../prisma/prisma.service';

/** Default: keep chat ciphertext for 1 year, then hard-delete (DPDP retention). */
const DEFAULT_RETENTION_DAYS = 365;
const BATCH_SIZE = 200;

@Injectable()
export class ChatRetentionService {
	private readonly logger = new Logger(ChatRetentionService.name);
	private readonly s3: S3Client;
	private readonly bucket: string;

	constructor(private readonly prisma: PrismaService) {
		this.s3 = new S3Client({
			region: process.env.AWS_REGION ?? 'ap-south-1',
			requestChecksumCalculation: 'WHEN_REQUIRED',
			responseChecksumValidation: 'WHEN_REQUIRED',
		});
		this.bucket = process.env.S3_BUCKET_NAME ?? '';
	}

	private retentionDays(): number {
		const raw = Number(process.env.CHAT_MESSAGE_RETENTION_DAYS || DEFAULT_RETENTION_DAYS);
		if (!Number.isFinite(raw) || raw < 30) return DEFAULT_RETENTION_DAYS;
		return Math.floor(raw);
	}

	/** Daily ~03:20 UTC — purge messages older than retention window. */
	@Cron('20 3 * * *')
	async purgeExpiredMessages() {
		const days = this.retentionDays();
		const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
		let purged = 0;

		try {
			for (;;) {
				const batch = await this.prisma.chatMessage.findMany({
					where: { sentAt: { lt: cutoff } },
					select: {
						id: true,
						attachments: { select: { storageKey: true } },
					},
					take: BATCH_SIZE,
					orderBy: { sentAt: 'asc' },
				});
				if (batch.length === 0) break;

				if (this.bucket) {
					for (const msg of batch) {
						for (const att of msg.attachments) {
							const key = String(att.storageKey || '').trim();
							if (!key) continue;
							try {
								await this.s3.send(
									new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
								);
							} catch (err) {
								this.logger.warn(
									`Chat attachment delete failed (${key}): ${(err as Error)?.message || err}`,
								);
							}
						}
					}
				}

				const ids = batch.map((m) => m.id);
				const result = await this.prisma.chatMessage.deleteMany({
					where: { id: { in: ids } },
				});
				purged += result.count;
				if (batch.length < BATCH_SIZE) break;
			}

			if (purged > 0) {
				this.logger.log(`Purged ${purged} chat message(s) older than ${days} days`);
			}
		} catch (err) {
			this.logger.warn(`Chat retention cleanup failed: ${(err as Error)?.message || err}`);
		}
	}
}
