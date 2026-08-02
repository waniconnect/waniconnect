import { BadRequestException, Injectable } from '@nestjs/common';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const ALLOWED_TYPES: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/jpg':  'jpg',
	'image/png':  'png',
};

@Injectable()
export class UploadService {
	private readonly s3: S3Client;
	private readonly bucket: string;
	private readonly publicBaseUrl: string;
	private readonly maxFileSizeBytes: number;

	constructor() {
		this.s3 = new S3Client({
			region: process.env.AWS_REGION ?? 'ap-south-1',
			// Disable automatic checksum injection — the browser cannot compute
			// or send the CRC32 header that the SDK signs into presigned URLs by default.
			requestChecksumCalculation: 'WHEN_REQUIRED',
			responseChecksumValidation: 'WHEN_REQUIRED',
		});
		this.bucket       = process.env.S3_BUCKET_NAME     ?? '';
		this.publicBaseUrl = process.env.S3_PUBLIC_BASE_URL ?? '';
		this.maxFileSizeBytes = Number(process.env.MAX_FILE_SIZE_MB ?? 5) * 1024 * 1024;
	}

	/**
	 * Generate a presigned S3 PUT URL so the browser can upload directly.
	 * Returns the storageKey and the CloudFront public URL to store in the DB.
	 */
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
			Bucket:      this.bucket,
			Key:         storageKey,
			ContentType: contentType,
			// Do NOT include ContentLength here — it gets added to X-Amz-SignedHeaders,
			// and browsers cannot manually set Content-Length on a fetch PUT, causing 403.
			// Size is already validated above before this point.
		});

		const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 300 });
		const publicUrl = `${this.publicBaseUrl}/${storageKey}`;

		return { uploadUrl, storageKey, publicUrl };
	}

	/** Delete an object from S3. */
	async deleteObject(storageKey: string): Promise<void> {
		await this.s3.send(
			new DeleteObjectCommand({ Bucket: this.bucket, Key: storageKey }),
		);
	}
}
