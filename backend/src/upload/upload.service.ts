import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import {
	S3Client,
	PutObjectCommand,
	DeleteObjectCommand,
	GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import sharp from 'sharp';
import { PrismaService } from '../prisma/prisma.service';

const ALLOWED_TYPES: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/jpg': 'jpg',
	'image/png': 'png',
};

export type PhotoVariantSize = 'thumb' | 'card' | 'full';

@Injectable()
export class UploadService {
	private readonly logger = new Logger(UploadService.name);
	private readonly s3: S3Client;
	private readonly bucket: string;
	private readonly publicBaseUrl: string;
	private readonly maxFileSizeBytes: number;

	constructor(private readonly prisma: PrismaService) {
		this.s3 = new S3Client({
			region: process.env.AWS_REGION ?? 'ap-south-1',
			requestChecksumCalculation: 'WHEN_REQUIRED',
			responseChecksumValidation: 'WHEN_REQUIRED',
		});
		this.bucket = process.env.S3_BUCKET_NAME ?? '';
		this.publicBaseUrl = process.env.S3_PUBLIC_BASE_URL ?? '';
		this.maxFileSizeBytes = Number(process.env.MAX_FILE_SIZE_MB ?? 5) * 1024 * 1024;
	}

	async getPresignedUploadUrl(
		userId: string,
		contentType: string,
		fileSizeBytes: number,
		folder: 'profile-photos' | 'bug-reports' = 'profile-photos',
	): Promise<{ uploadUrl: string; storageKey: string; publicUrl: string }> {
		const ext = ALLOWED_TYPES[contentType];
		if (!ext) {
			throw new BadRequestException('Only JPG and PNG images are allowed.');
		}
		if (fileSizeBytes > this.maxFileSizeBytes) {
			throw new BadRequestException(`File must be under ${process.env.MAX_FILE_SIZE_MB ?? 5} MB.`);
		}

		const storageKey = `${folder}/${userId}/${crypto.randomUUID()}.${ext}`;

		const command = new PutObjectCommand({
			Bucket: this.bucket,
			Key: storageKey,
			ContentType: contentType,
		});

		const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 300 });
		const publicUrl = `${this.publicBaseUrl}/${storageKey}`;

		return { uploadUrl, storageKey, publicUrl };
	}

	async deleteObject(storageKey: string): Promise<void> {
		await this.s3.send(
			new DeleteObjectCommand({ Bucket: this.bucket, Key: storageKey }),
		);
	}

	/** Best-effort: generate card + thumb variants for every photo on a profile. */
	async ensureVariantsForProfile(profileId: string): Promise<void> {
		const photos = await this.prisma.profilePhoto.findMany({
			where: { profileId },
			select: {
				id: true,
				storageKey: true,
				url: true,
				cardUrl: true,
				thumbUrl: true,
			},
		});
		for (const photo of photos) {
			if (photo.cardUrl && photo.thumbUrl) continue;
			try {
				await this.ensureVariantsForPhoto(photo.id);
			} catch (err) {
				this.logger.warn(
					`Photo variant generation failed for ${photo.id}: ${(err as Error)?.message || err}`,
				);
			}
		}
	}

	async ensureVariantsForPhoto(photoId: string): Promise<{
		cardUrl: string | null;
		thumbUrl: string | null;
	}> {
		const photo = await this.prisma.profilePhoto.findUnique({ where: { id: photoId } });
		if (!photo) throw new BadRequestException('Photo not found');
		if (photo.cardUrl && photo.thumbUrl) {
			return { cardUrl: photo.cardUrl, thumbUrl: photo.thumbUrl };
		}

		const sourceKey = photo.storageKey || this.keyFromPublicUrl(photo.url);
		if (!sourceKey) {
			return { cardUrl: photo.cardUrl, thumbUrl: photo.thumbUrl };
		}

		const original = await this.getObjectBuffer(sourceKey);
		const base = sourceKey.replace(/\.[^.]+$/, '');

		const updates: {
			cardUrl?: string;
			cardStorageKey?: string;
			thumbUrl?: string;
			thumbStorageKey?: string;
		} = {};

		if (!photo.cardUrl) {
			const cardKey = `${base}.card.jpg`;
			const cardBuf = await sharp(original)
				.rotate()
				.resize({ width: 640, height: 800, fit: 'inside', withoutEnlargement: true })
				.jpeg({ quality: 78, mozjpeg: true })
				.toBuffer();
			await this.putPublicObject(cardKey, cardBuf, 'image/jpeg');
			updates.cardStorageKey = cardKey;
			updates.cardUrl = `${this.publicBaseUrl}/${cardKey}`;
		}

		if (!photo.thumbUrl) {
			const thumbKey = `${base}.thumb.jpg`;
			const thumbBuf = await sharp(original)
				.rotate()
				.resize({ width: 240, height: 240, fit: 'cover' })
				.jpeg({ quality: 72, mozjpeg: true })
				.toBuffer();
			await this.putPublicObject(thumbKey, thumbBuf, 'image/jpeg');
			updates.thumbStorageKey = thumbKey;
			updates.thumbUrl = `${this.publicBaseUrl}/${thumbKey}`;
		}

		const updated = await this.prisma.profilePhoto.update({
			where: { id: photoId },
			data: updates,
			select: { cardUrl: true, thumbUrl: true },
		});
		return { cardUrl: updated.cardUrl, thumbUrl: updated.thumbUrl };
	}

	/**
	 * Serve a resized JPEG for cards/avatars. Prefers stored variants; otherwise
	 * generates (and persists) on first request so Discover stays snappy.
	 */
	async getVariantJpeg(photoId: string, size: PhotoVariantSize): Promise<Buffer | null> {
		const photo = await this.prisma.profilePhoto.findUnique({ where: { id: photoId } });
		if (!photo) return null;

		if (size === 'full') {
			const key = photo.storageKey || this.keyFromPublicUrl(photo.url);
			if (!key) return null;
			return this.getObjectBuffer(key);
		}

		if (size === 'card' && photo.cardUrl) {
			const key = photo.cardStorageKey || this.keyFromPublicUrl(photo.cardUrl);
			if (key) return this.getObjectBuffer(key);
		}
		if (size === 'thumb' && photo.thumbUrl) {
			const key = photo.thumbStorageKey || this.keyFromPublicUrl(photo.thumbUrl);
			if (key) return this.getObjectBuffer(key);
		}

		await this.ensureVariantsForPhoto(photoId);
		const refreshed = await this.prisma.profilePhoto.findUnique({ where: { id: photoId } });
		const url = size === 'thumb' ? refreshed?.thumbUrl : refreshed?.cardUrl;
		const key =
			size === 'thumb'
				? refreshed?.thumbStorageKey || this.keyFromPublicUrl(url)
				: refreshed?.cardStorageKey || this.keyFromPublicUrl(url);
		if (!key) return null;
		return this.getObjectBuffer(key);
	}

	private async putPublicObject(key: string, body: Buffer, contentType: string) {
		await this.s3.send(
			new PutObjectCommand({
				Bucket: this.bucket,
				Key: key,
				Body: body,
				ContentType: contentType,
				CacheControl: 'public, max-age=31536000, immutable',
			}),
		);
	}

	private async getObjectBuffer(key: string): Promise<Buffer> {
		const res = await this.s3.send(
			new GetObjectCommand({ Bucket: this.bucket, Key: key }),
		);
		const bytes = await res.Body?.transformToByteArray();
		if (!bytes) throw new BadRequestException('Empty image object');
		return Buffer.from(bytes);
	}

	private keyFromPublicUrl(url?: string | null): string | null {
		const raw = String(url || '').trim();
		if (!raw || !this.publicBaseUrl) return null;
		const base = this.publicBaseUrl.replace(/\/$/, '');
		if (!raw.startsWith(base + '/')) return null;
		return raw.slice(base.length + 1);
	}
}
