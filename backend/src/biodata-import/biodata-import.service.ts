import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createHash } from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import {
  ApplyBiodataImportDto,
  CompleteBiodataImportDto,
  PresignBiodataImportDto,
} from './dto/biodata-import.dto';
import {
  BiodataExtractionDraft,
  BiodataFieldDescriptor,
  resolveBiodataField,
} from './biodata-field-catalog';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { GeminiBiodataService, BiodataVisionMimeType } from './gemini-biodata.service';
import { fillMissingSiblingOccupations } from './biodata-normalization';
import { hasGoogleCredentials } from './google-credentials';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PDF_PAGES = 5;
const MAX_IMAGE_PIXELS = 40_000_000;
const UPLOAD_TTL_MS = 15 * 60 * 1000;
const REVIEW_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_RETRIES = 3;
/** Max OCR/upload attempts per profile (each presign counts). */
const MAX_IMPORT_UPLOADS_PER_PROFILE = 2;
/** After one successful Apply, further imports are blocked. */
const MAX_IMPORT_APPLIES_PER_PROFILE = 1;
const COLLECTION_ROOTS = new Set([
  'educations',
  'employments',
  'businesses',
  'incomeSources',
  'siblings',
  'relatives',
  'addresses',
]);

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'application/pdf': 'pdf',
};

function isTruthyEnv(value: string | undefined): boolean {
  const normalized = String(value || '').trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'on';
}

@Injectable()
export class BiodataImportService {
  private readonly logger = new Logger(BiodataImportService.name);
  private readonly s3: S3Client;
  private readonly bucket: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly gemini: GeminiBiodataService,
  ) {
    this.s3 = new S3Client({
      region: process.env.AWS_REGION ?? 'ap-south-1',
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
    this.bucket = process.env.S3_KYC_BUCKET_NAME?.trim() ?? '';
  }

  async getAvailability(actor?: AuthenticatedUser, profileId?: string) {
    const enabled = isTruthyEnv(process.env.BIODATA_IMPORT_ENABLED);
    const hasBucket = Boolean(this.bucket);
    const geminiConfigured = this.gemini.isConfigured();
    const reasons: string[] = [];
    if (!enabled) reasons.push('BIODATA_IMPORT_ENABLED');
    if (!hasBucket) reasons.push('S3_KYC_BUCKET_NAME');
    if (!geminiConfigured) {
      if (!process.env.GOOGLE_CLOUD_PROJECT?.trim()) reasons.push('GOOGLE_CLOUD_PROJECT');
      if (!process.env.GOOGLE_VERTEX_LOCATION?.trim()) reasons.push('GOOGLE_VERTEX_LOCATION');
      if (!hasGoogleCredentials()) reasons.push('GOOGLE_SERVICE_ACCOUNT_JSON_BASE64');
    }

    const available = enabled && hasBucket && geminiConfigured;
    if (!available) {
      this.logger.warn(
        `Biodata import unavailable. Missing/invalid: ${reasons.join(', ') || 'unknown'}`,
      );
    }

    const response: Record<string, unknown> = {
      available,
      reasons,
      acceptedTypes: Object.keys(EXTENSIONS),
      maxBytes: MAX_BYTES,
      maxPdfPages: MAX_PDF_PAGES,
    };
    if (actor && profileId) {
      const profile = await this.assertCanManageProfile(actor, profileId);
      const policy = await this.getProfileImportPolicy(profile.id);
      response.policy = policy;
      response.available = available && policy.canImport;
      response.reasons = [...reasons, ...policy.reasons];
    }
    return response;
  }

  async presign(actor: AuthenticatedUser, dto: PresignBiodataImportDto) {
    this.assertConfigured();
    const profile = await this.assertCanManageProfile(actor, dto.profileId);
    const policy = await this.getProfileImportPolicy(profile.id);
    if (!policy.canImport) {
      throw new BadRequestException(policy.message || 'Biodata import limit reached for this profile.');
    }
    const extension = EXTENSIONS[dto.contentType];
    if (!extension || dto.fileSizeBytes < 1 || dto.fileSizeBytes > MAX_BYTES) {
      throw new BadRequestException('Upload a PDF, JPG, or PNG file under 10 MB.');
    }

    await this.purgeExpired();
    const activeCount = await this.prisma.biodataImport.count({
      where: {
        profileId: profile.id,
        status: { in: ['PENDING_UPLOAD', 'UPLOADED', 'PROCESSING', 'READY_FOR_REVIEW'] },
      },
    });
    if (activeCount >= 3) {
      throw new BadRequestException('Finish or cancel an existing biodata import first.');
    }

    const now = Date.now();
    const storageKey = `biodata-imports/${profile.id}/${crypto.randomUUID()}.${extension}`;
    const uploadExpiresAt = new Date(now + UPLOAD_TTL_MS);
    const record = await this.prisma.biodataImport.create({
      data: {
        profileId: profile.id,
        uploadedByUserId: actor.userId,
        storageKey,
        originalFileName: this.sanitizeFileName(dto.originalFileName, extension),
        mimeType: dto.contentType,
        byteSize: dto.fileSizeBytes,
        uploadExpiresAt,
        expiresAt: new Date(now + REVIEW_TTL_MS),
        events: {
          create: {
            actorUserId: actor.userId,
            action: 'UPLOAD_CREATED',
            details: { mimeType: dto.contentType, byteSize: dto.fileSizeBytes },
          },
        },
      },
      select: { id: true },
    });

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
      ContentType: dto.contentType,
      ServerSideEncryption: process.env.S3_KYC_KMS_KEY_ID ? 'aws:kms' : 'AES256',
      ...(process.env.S3_KYC_KMS_KEY_ID
        ? { SSEKMSKeyId: process.env.S3_KYC_KMS_KEY_ID }
        : {}),
    });

    return {
      biodataImportId: record.id,
      uploadUrl: await getSignedUrl(this.s3, command, { expiresIn: 300 }),
      uploadExpiresAt,
      uploadHeaders: {
        'Content-Type': dto.contentType,
        'x-amz-server-side-encryption': process.env.S3_KYC_KMS_KEY_ID ? 'aws:kms' : 'AES256',
        ...(process.env.S3_KYC_KMS_KEY_ID
          ? { 'x-amz-server-side-encryption-aws-kms-key-id': process.env.S3_KYC_KMS_KEY_ID }
          : {}),
      },
    };
  }

  /**
   * Phone / PWA-safe path: browser sends the file to Nest, Nest writes to S3.
   * Avoids browser→S3 CORS failures that show up as "Failed to fetch" on LAN.
   */
  async uploadViaServer(
    actor: AuthenticatedUser,
    importId: string,
    file: { buffer: Buffer; mimetype?: string; size?: number; originalname?: string },
  ) {
    this.assertConfigured();
    const record = await this.getOwnedImport(actor, importId);
    if (
      record.status !== 'PENDING_UPLOAD'
      || record.uploadExpiresAt <= new Date()
      || !record.storageKey
    ) {
      throw new BadRequestException('This biodata upload session has expired.');
    }

    const buffer = file?.buffer;
    if (!buffer?.length) {
      throw new BadRequestException('Upload a PDF, JPG, or PNG file under 10 MB.');
    }
    if (buffer.length > MAX_BYTES) {
      throw new BadRequestException('Upload a PDF, JPG, or PNG file under 10 MB.');
    }

    const mime = String(file.mimetype || record.mimeType || '').toLowerCase();
    if (!EXTENSIONS[mime]) {
      throw new BadRequestException('Upload a PDF, JPG, or PNG file under 10 MB.');
    }
    if (mime !== record.mimeType) {
      await this.prisma.biodataImport.update({
        where: { id: record.id },
        data: {
          mimeType: mime,
          byteSize: buffer.length,
          originalFileName: this.sanitizeFileName(
            file.originalname || record.originalFileName,
            EXTENSIONS[mime],
          ),
        },
      });
    } else if (buffer.length !== record.byteSize) {
      await this.prisma.biodataImport.update({
        where: { id: record.id },
        data: { byteSize: buffer.length },
      });
    }

    try {
      await this.s3.send(new PutObjectCommand({
        Bucket: this.bucket,
        Key: record.storageKey,
        Body: buffer,
        ContentType: mime,
        ServerSideEncryption: process.env.S3_KYC_KMS_KEY_ID ? 'aws:kms' : 'AES256',
        ...(process.env.S3_KYC_KMS_KEY_ID
          ? { SSEKMSKeyId: process.env.S3_KYC_KMS_KEY_ID }
          : {}),
      }));
    } catch (error) {
      throw new ServiceUnavailableException(
        error instanceof Error ? error.message : 'Could not store biodata file.',
      );
    }

    return {
      id: record.id,
      status: 'PENDING_UPLOAD',
      byteSize: buffer.length,
      mimeType: mime,
    };
  }

  async complete(
    actor: AuthenticatedUser,
    importId: string,
    dto: CompleteBiodataImportDto,
  ) {
    this.assertConfigured();
    const record = await this.getOwnedImport(actor, importId);
    if (
      record.status !== 'PENDING_UPLOAD'
      || record.uploadExpiresAt <= new Date()
      || !record.storageKey
    ) {
      throw new BadRequestException('This biodata upload session has expired.');
    }

    try {
      const head = await this.s3.send(new HeadObjectCommand({
        Bucket: this.bucket,
        Key: record.storageKey,
      }));
      const actualSize = Number(head.ContentLength ?? 0);
      const actualType = String(head.ContentType || '').toLowerCase();
      if (
        actualSize < 1
        || actualSize > MAX_BYTES
        || actualSize !== record.byteSize
        || actualType !== record.mimeType
      ) {
        throw new Error('UPLOAD_METADATA_MISMATCH');
      }

      const buffer = await this.download(record.storageKey);
      const checksum = createHash('sha256').update(buffer).digest('hex');
      if (dto.checksumSha256 && dto.checksumSha256.toLowerCase() !== checksum) {
        throw new Error('UPLOAD_CHECKSUM_MISMATCH');
      }
      const pageCount = await this.validateFile(buffer, record.mimeType);

      await this.prisma.biodataImport.update({
        where: { id: record.id },
        data: {
          status: 'UPLOADED',
          checksumSha256: checksum,
          pageCount,
          nextRetryAt: new Date(),
          events: {
            create: {
              actorUserId: actor.userId,
              action: 'UPLOAD_VALIDATED',
              details: { pageCount },
            },
          },
        },
      });
      return { id: record.id, status: 'UPLOADED' };
    } catch (error) {
      await this.failAndDelete(
        record.id,
        record.storageKey,
        'INVALID_UPLOAD',
        false,
        'PENDING_UPLOAD',
      );
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException(this.fileValidationMessage(error));
    }
  }

  async getStatus(actor: AuthenticatedUser, importId: string) {
    const record = await this.getOwnedImport(actor, importId);
    const draft = this.asDraft(record.proposedData);
    const currentProfile = draft
      ? await this.prisma.profile.findUnique({
          where: { id: record.profileId },
          include: this.profileCollectionsInclude(),
        })
      : null;
    const proposals = (draft?.proposals || [])
      .map((proposal) => {
        const descriptor = resolveBiodataField(proposal.path);
        if (!descriptor) return null;
        const candidateDigits = String(currentProfile?.candidatePhone || '').replace(/\D/g, '').slice(-10);
        const proposedDigits = descriptor.type === 'phone'
          ? String(proposal.value || '').replace(/\D/g, '').slice(-10)
          : '';
        const warning = candidateDigits.length === 10 && proposedDigits === candidateDigits
          ? 'This matches the candidate mobile number and cannot be assigned to a family member.'
          : proposal.warning || (proposal.path === 'birthPlace'
            ? 'Select the detected place from suggestions to confirm its coordinates.'
            : null);
        return {
          ...proposal,
          warning,
          label: descriptor.label,
          section: descriptor.section,
          group: descriptor.group,
          control: descriptor.control,
          valueType: descriptor.type,
          options: descriptor.options || [],
          otherPath: descriptor.otherPath || null,
          currentValue: currentProfile
            ? this.readPathValue(currentProfile as unknown as Record<string, unknown>, proposal.path)
            : null,
          selectedByDefault: proposal.path !== 'birthPlace'
            && proposal.confidence >= 0.8
            && !warning,
        };
      })
      .filter((proposal): proposal is NonNullable<typeof proposal> => proposal != null);

    return {
      id: record.id,
      profileId: record.profileId,
      status: record.status,
      originalFileName: record.originalFileName,
      detectedLanguages: record.detectedLanguages,
      error: record.status === 'FAILED'
        ? { code: record.errorCode, message: record.errorMessage }
        : null,
      proposals,
      // UI product rule: biodata import review is family-only for users.
      // Catalog sections: 1 = Personal, 2 = Career & Education, 3 = Family.
      reviewSections: [
        { id: 3, key: 'family', label: 'Family' },
      ].map((section) => ({
        ...section,
        groups: Object.entries(
          proposals
            .filter((proposal) => proposal.section === section.id)
            .reduce<Record<string, typeof proposals>>((groups, proposal) => {
              (groups[proposal.group] ||= []).push(proposal);
              return groups;
            }, {}),
        ).map(([label, fields]) => ({ label, fields })),
      })),
      existingRows: currentProfile
        ? Object.fromEntries(
            [...COLLECTION_ROOTS].map((root) => [
              root,
              (currentProfile as unknown as Record<string, unknown>)[root] || [],
            ]),
          )
        : {},
      expiresAt: record.expiresAt,
    };
  }

  /**
   * Returns Gemini stage-1 bilingual vision JSON only (chat-style mr/en tree).
   * Mapping proposals live on GET /biodata-imports/:id — keep them separate.
   * Requires Authorization: Bearer <token>. In local CRA, use
   * http://localhost:3000/api/... (proxied) or http://localhost:4000/api/...
   */
  async getGeminiDocument(actor: AuthenticatedUser, importId: string) {
    const record = await this.getOwnedImport(actor, importId);
    const draft = this.asDraft(record.proposedData);
    const document = draft?.geminiDocument ?? null;
    return {
      id: record.id,
      profileId: record.profileId,
      status: record.status,
      originalFileName: record.originalFileName,
      available: Boolean(document),
      geminiDocument: document,
    };
  }

  async getLatest(actor: AuthenticatedUser, profileId: string) {
    await this.assertCanManageProfile(actor, profileId);
    const latest = await this.prisma.biodataImport.findFirst({
      where: {
        profileId,
        status: { in: ['PENDING_UPLOAD', 'UPLOADED', 'PROCESSING', 'READY_FOR_REVIEW', 'FAILED'] },
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    return latest ? this.getStatus(actor, latest.id) : null;
  }

  async cancel(actor: AuthenticatedUser, importId: string) {
    const record = await this.getOwnedImport(actor, importId);
    if (record.status === 'CANCELLED') {
      return { status: 'CANCELLED' };
    }
    if (['APPLIED', 'PURGED'].includes(record.status)) {
      throw new BadRequestException('This import can no longer be cancelled.');
    }
    if (record.status === 'APPLYING') {
      throw new BadRequestException('This import is currently being applied and cannot be discarded.');
    }
    if (record.storageKey) await this.deleteSource(record.storageKey);
    const cancelled = await this.prisma.biodataImport.updateMany({
      where: {
        id: record.id,
        status: {
          in: ['PENDING_UPLOAD', 'UPLOADED', 'PROCESSING', 'READY_FOR_REVIEW', 'FAILED'],
        },
      },
      data: {
        status: 'CANCELLED',
        storageKey: null,
        sourceDeletedAt: new Date(),
        proposedData: Prisma.JsonNull,
      },
    });
    if (cancelled.count !== 1) {
      // DELETE is idempotent. A second request can arrive before the UI's
      // disabled state renders, so treat an already-cancelled record as success.
      const current = await this.prisma.biodataImport.findUnique({
        where: { id: record.id },
        select: { status: true },
      });
      if (current?.status === 'CANCELLED') {
        return { status: 'CANCELLED' };
      }
      if (current?.status === 'APPLYING') {
        throw new BadRequestException('This import is currently being applied and cannot be discarded.');
      }
      throw new BadRequestException('This import can no longer be cancelled.');
    }
    await this.prisma.biodataImportEvent.create({
      data: {
        biodataImportId: record.id,
        actorUserId: actor.userId,
        action: 'CANCELLED',
      },
    });
    return { status: 'CANCELLED' };
  }

  async apply(actor: AuthenticatedUser, importId: string, dto: ApplyBiodataImportDto) {
    const record = await this.getOwnedImport(actor, importId);
    if (record.status !== 'READY_FOR_REVIEW') {
      throw new BadRequestException('This biodata import is not ready to apply.');
    }
    const draft = this.asDraft(record.proposedData);
    if (!draft) throw new BadRequestException('The extraction draft has expired.');

    const selected = new Set(dto.selectedPaths.filter((path) => !/^addresses\[\d+]\.label$/.test(path)));
    const extractedByPath = new Map(draft.proposals.map((proposal) => [proposal.path, proposal]));
    const proposals = [...selected].map((path) => {
      const descriptor = resolveBiodataField(path);
      const edited = dto.values?.[path];
      const extracted = extractedByPath.get(path);
      if (!descriptor || (edited === undefined && !extracted)) {
        throw new BadRequestException(`Unsupported or missing field: ${path}`);
      }
      if (
        edited !== undefined
        && (
          !['string', 'number', 'boolean'].includes(typeof edited)
          || String(edited).length > 4000
        )
      ) {
        throw new BadRequestException(`Invalid edited value for ${path}`);
      }
      return {
        path,
        value: edited === undefined ? extracted!.value : String(edited),
        confidence: extracted?.confidence ?? 1,
        sourceText: extracted?.sourceText ?? 'Entered during biodata review',
        warning: extracted?.warning ?? null,
      };
    });

    const scalarData: Record<string, unknown> = {};
    const collectionRows = new Map<string, Map<number, Record<string, unknown>>>();
    for (const proposal of proposals) {
      const descriptor = resolveBiodataField(proposal.path);
      if (!descriptor) throw new BadRequestException(`Unsupported field: ${proposal.path}`);
      if (/^addresses\[\d+]\.label$/.test(proposal.path)) {
        // Address label is intentionally not imported anymore.
        continue;
      }
      let parsed: unknown;
      try {
        parsed = this.parseValue(proposal.value, descriptor);
      } catch (error) {
        const message = error instanceof BadRequestException
          ? String(error.getResponse() instanceof Object
            ? (error.getResponse() as { message?: string }).message
            : error.message)
          : `Invalid value for ${descriptor.label}`;
        throw new BadRequestException({
          message,
          field: proposal.path,
          section: descriptor.section,
        });
      }
      const match = proposal.path.match(/^([a-zA-Z]+)\[(\d+)]\.(.+)$/);
      if (!match) {
        scalarData[proposal.path] = parsed;
        continue;
      }
      const [, root, rawIndex, childField] = match;
      if (!COLLECTION_ROOTS.has(root)) {
        throw new BadRequestException(`Unsupported repeated field: ${proposal.path}`);
      }
      const rows = collectionRows.get(root) ?? new Map<number, Record<string, unknown>>();
      const index = Number(rawIndex);
      rows.set(index, { ...(rows.get(index) || {}), [childField]: parsed });
      collectionRows.set(root, rows);
    }
    for (const [index, education] of collectionRows.get('educations') || []) {
      if (!String(education.level || '').trim()) {
        throw new BadRequestException({
          message: `Choose a qualification level for Education ${index + 1}.`,
          field: `educations[${index}].level`,
          section: 3,
        });
      }
    }
    this.validateFamilyRows(collectionRows);
    this.enforceDeceasedTitles(scalarData, collectionRows);

    const appliedAt = new Date();
    await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.biodataImport.updateMany({
        where: { id: record.id, status: 'READY_FOR_REVIEW' },
        data: { status: 'APPLYING' },
      });
      if (claimed.count !== 1) throw new BadRequestException('This import is already being applied.');

      const current = await tx.profile.findUnique({
        where: { id: record.profileId },
        include: this.profileCollectionsInclude(),
      });
      if (!current) throw new NotFoundException('Profile not found');
      this.validateFamilyPhones(
        scalarData,
        collectionRows,
        String(current.candidatePhone || ''),
      );

      const profileData = this.mergeListScalars(current as unknown as Record<string, unknown>, scalarData);
      if (
        typeof profileData.birthPlace === 'string'
        && profileData.birthPlace.trim() !== String(current.birthPlace || '').trim()
      ) {
        const location = dto.locations?.birthPlace as Record<string, unknown> | undefined;
        const latitude = Number(location?.latitude);
        const longitude = Number(location?.longitude);
        const placeValue = profileData.birthPlace.trim().toLowerCase();
        const locationCity = String(location?.city || '').trim().toLowerCase();
        const locationLabel = String(location?.label || '').trim().toLowerCase();
        const placeMatchesLocation = Boolean(
          location
          && (
            placeValue === locationCity
            || placeValue === locationLabel
            || (locationLabel && locationLabel.startsWith(`${placeValue},`))
          ),
        );
        if (
          !location
          || !placeMatchesLocation
          || !Number.isFinite(latitude)
          || !Number.isFinite(longitude)
          || latitude < -90
          || latitude > 90
          || longitude < -180
          || longitude > 180
        ) {
          throw new BadRequestException({
            message: 'Select Birth place from the city suggestions before applying.',
            field: 'birthPlace',
            section: 1,
          });
        }
        profileData.birthLatitude = latitude;
        profileData.birthLongitude = longitude;
        profileData.birthTimezone = null;
      }
      if (Object.keys(profileData).length > 0) {
        await tx.profile.update({ where: { id: record.profileId }, data: profileData as never });
      }
      await this.createMergedCollections(tx as never, current as never, collectionRows);

      await tx.biodataImport.update({
        where: { id: record.id },
        data: {
          status: 'APPLIED',
          appliedAt,
          proposedData: Prisma.JsonNull,
          detectedLanguages: [],
          events: {
            create: {
              actorUserId: actor.userId,
              action: 'APPLIED',
              details: {
                selectedFieldCount: proposals.length,
                affectedSections: [...new Set(proposals.map((item) => resolveBiodataField(item.path)!.section))],
              },
            },
          },
        },
      });
    });

    return {
      status: 'APPLIED',
      appliedFieldCount: proposals.length,
      affectedSections: [...new Set(proposals.map((item) => resolveBiodataField(item.path)!.section))],
      sectionCounts: proposals.reduce<Record<number, number>>((counts, item) => {
        const section = resolveBiodataField(item.path)!.section;
        counts[section] = (counts[section] || 0) + 1;
        return counts;
      }, {}),
    };
  }

  async processNext(): Promise<boolean> {
    const availability = await this.getAvailability();
    if (!availability.available) return false;
    const now = new Date();
    const candidate = await this.prisma.biodataImport.findFirst({
      where: {
        status: 'UPLOADED',
        OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
      },
      orderBy: { createdAt: 'asc' },
    });
    if (!candidate || !candidate.storageKey) return false;

    const claimed = await this.prisma.biodataImport.updateMany({
      where: { id: candidate.id, status: 'UPLOADED' },
      data: { status: 'PROCESSING', leaseExpiresAt: new Date(Date.now() + 5 * 60 * 1000) },
    });
    if (claimed.count !== 1) return true;

    const processingStartedAt = Date.now();
    const strategy = 'GEMINI_VISION';
    try {
      const buffer = await this.download(candidate.storageKey);
      const mimeType = candidate.mimeType as BiodataVisionMimeType;
      if (
        mimeType !== 'image/jpeg'
        && mimeType !== 'image/png'
        && mimeType !== 'application/pdf'
      ) {
        throw new Error('UNSUPPORTED_MIME');
      }
      const draft = await this.gemini.extractProfileDraftFromImage(buffer, mimeType);
      if (draft.proposals.length === 0) throw new Error('NO_SUPPORTED_FIELDS');
      const processingMs = Date.now() - processingStartedAt;

      const ready = await this.prisma.biodataImport.updateMany({
        where: { id: candidate.id, status: 'PROCESSING' },
        data: {
          status: 'READY_FOR_REVIEW',
          proposedData: draft as never,
          detectedLanguages: draft.detectedLanguages,
          processedAt: new Date(),
          leaseExpiresAt: null,
          nextRetryAt: null,
          expiresAt: new Date(Date.now() + REVIEW_TTL_MS),
          errorCode: null,
          errorMessage: null,
        },
      });
      if (ready.count !== 1) {
        try {
          await this.deleteSource(candidate.storageKey);
        } catch {
          // The cancelling or purge path will retry deletion.
        }
        return true;
      }
      await this.prisma.biodataImportEvent.create({
        data: {
          biodataImportId: candidate.id,
          action: 'EXTRACTION_READY',
          details: {
            proposalCount: draft.proposals.length,
            detectedLanguages: draft.detectedLanguages,
            strategy,
            processingMs,
          },
        },
      });
      try {
        await this.deleteSource(candidate.storageKey);
        await this.prisma.biodataImport.update({
          where: { id: candidate.id },
          data: { storageKey: null, sourceDeletedAt: new Date() },
        });
      } catch {
        // Maintenance retries source deletion without discarding the review draft.
      }
    } catch (error) {
      const retryCount = candidate.retryCount + 1;
      if (retryCount < MAX_RETRIES) {
        const retry = await this.prisma.biodataImport.updateMany({
          where: { id: candidate.id, status: 'PROCESSING' },
          data: {
            status: 'UPLOADED',
            retryCount,
            nextRetryAt: new Date(Date.now() + retryCount * 30_000),
            leaseExpiresAt: null,
            errorCode: this.errorCode(error),
            errorMessage: 'Document processing failed temporarily. Retrying.',
          },
        });
        if (retry.count === 1) {
          await this.prisma.biodataImportEvent.create({
            data: {
              biodataImportId: candidate.id,
              action: 'PROCESSING_RETRY',
              details: {
                retryCount,
                code: this.errorCode(error),
                message: this.errorDetail(error),
                strategy,
                processingMs: Date.now() - processingStartedAt,
              },
            },
          });
        }
      } else {
        await this.failAndDelete(
          candidate.id,
          candidate.storageKey,
          this.errorCode(error),
          true,
          'PROCESSING',
        );
      }
    }
    return true;
  }

  async recoverLeasesAndPurge() {
    const now = new Date();
    await this.prisma.biodataImport.updateMany({
      where: { status: 'PROCESSING', leaseExpiresAt: { lte: now } },
      data: { status: 'UPLOADED', leaseExpiresAt: null, nextRetryAt: now },
    });
    const undeletedReady = await this.prisma.biodataImport.findMany({
      where: { status: 'READY_FOR_REVIEW', storageKey: { not: null } },
      select: { id: true, storageKey: true },
      take: 100,
    });
    for (const record of undeletedReady) {
      if (!record.storageKey) continue;
      try {
        await this.deleteSource(record.storageKey);
        await this.prisma.biodataImport.update({
          where: { id: record.id },
          data: { storageKey: null, sourceDeletedAt: new Date() },
        });
      } catch {
        // Retry on the next maintenance pass.
      }
    }
    await this.purgeExpired();
  }

  async purgeExpired() {
    const expired = await this.prisma.biodataImport.findMany({
      where: {
        status: { notIn: ['PURGED', 'APPLIED'] },
        OR: [
          { expiresAt: { lte: new Date() } },
          { status: 'PENDING_UPLOAD', uploadExpiresAt: { lte: new Date() } },
        ],
      },
      select: { id: true, storageKey: true },
      take: 100,
    });
    for (const record of expired) {
      if (record.storageKey) await this.deleteSource(record.storageKey);
      const purged = await this.prisma.biodataImport.updateMany({
        where: {
          id: record.id,
          status: {
            in: ['PENDING_UPLOAD', 'UPLOADED', 'PROCESSING', 'READY_FOR_REVIEW', 'FAILED', 'CANCELLED'],
          },
        },
        data: {
          status: 'PURGED',
          storageKey: null,
          sourceDeletedAt: new Date(),
          proposedData: Prisma.JsonNull,
          detectedLanguages: [],
        },
      });
      if (purged.count === 1) {
        await this.prisma.biodataImportEvent.create({
          data: {
            biodataImportId: record.id,
            action: 'PURGED',
            details: { reason: 'EXPIRED' },
          },
        });
      }
    }
  }

  private async getOwnedImport(actor: AuthenticatedUser, importId: string) {
    const record = await this.prisma.biodataImport.findUnique({
      where: { id: importId },
      include: {
        profile: {
          select: { createdByUserId: true, candidateUserId: true },
        },
      },
    });
    if (!record) throw new NotFoundException('Biodata import not found');
    if (
      record.uploadedByUserId !== actor.userId
      || (
        record.profile.createdByUserId !== actor.userId
        && record.profile.candidateUserId !== actor.userId
      )
    ) {
      throw new ForbiddenException('You cannot access this biodata import');
    }
    return record;
  }

  private async assertCanManageProfile(actor: AuthenticatedUser, profileId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { id: profileId },
      select: { id: true, createdByUserId: true, candidateUserId: true },
    });
    if (!profile) throw new NotFoundException('Profile not found');
    if (profile.createdByUserId !== actor.userId && profile.candidateUserId !== actor.userId) {
      throw new ForbiddenException('You cannot import biodata for this profile');
    }
    return profile;
  }

  private assertConfigured() {
    const enabled = isTruthyEnv(process.env.BIODATA_IMPORT_ENABLED);
    const hasBucket = Boolean(this.bucket);
    const geminiConfigured = this.gemini.isConfigured();
    if (!(enabled && hasBucket && geminiConfigured)) {
      throw new ServiceUnavailableException('Biodata import is not configured');
    }
  }

  private async getProfileImportPolicy(profileId: string) {
    const [totalUploads, appliedCount] = await Promise.all([
      this.prisma.biodataImport.count({ where: { profileId } }),
      this.prisma.biodataImport.count({ where: { profileId, status: 'APPLIED' } }),
    ]);
    const remainingUploads = Math.max(0, MAX_IMPORT_UPLOADS_PER_PROFILE - totalUploads);
    const canUploadMore = totalUploads < MAX_IMPORT_UPLOADS_PER_PROFILE;
    const canApplyMore = appliedCount < MAX_IMPORT_APPLIES_PER_PROFILE;
    const reasons: string[] = [];
    if (!canUploadMore) reasons.push('UPLOAD_LIMIT_REACHED');
    if (!canApplyMore) reasons.push('APPLY_LIMIT_REACHED');
    return {
      canImport: canUploadMore && canApplyMore,
      totalUploads,
      remainingUploads,
      appliedCount,
      maxUploads: MAX_IMPORT_UPLOADS_PER_PROFILE,
      maxApplies: MAX_IMPORT_APPLIES_PER_PROFILE,
      reasons,
      message: !canUploadMore
        ? `You can upload biodata up to ${MAX_IMPORT_UPLOADS_PER_PROFILE} times for this profile.`
        : (!canApplyMore
          ? 'Biodata import has already been applied for this profile and cannot be used again.'
          : ''),
    };
  }

  private async download(storageKey: string): Promise<Buffer> {
    const response = await this.s3.send(new GetObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
    }));
    if (!response.Body) throw new Error('SOURCE_MISSING');
    const bytes = await response.Body.transformToByteArray();
    if (bytes.byteLength > MAX_BYTES) throw new Error('SOURCE_TOO_LARGE');
    return Buffer.from(bytes);
  }

  private async deleteSource(storageKey: string) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: storageKey }));
  }

  private async validateFile(buffer: Buffer, mimeType: string): Promise<number> {
    if (!this.hasValidSignature(buffer, mimeType)) throw new Error('INVALID_FILE_SIGNATURE');
    if (mimeType === 'application/pdf') {
      let pdf: PDFDocument;
      try {
        pdf = await PDFDocument.load(buffer, {
          ignoreEncryption: false,
          updateMetadata: false,
        });
      } catch {
        throw new Error('INVALID_OR_ENCRYPTED_PDF');
      }
      const pageCount = pdf.getPageCount();
      if (pageCount < 1 || pageCount > MAX_PDF_PAGES) throw new Error('PDF_PAGE_LIMIT');
      return pageCount;
    }
    const dimensions = mimeType === 'image/png'
      ? this.pngDimensions(buffer)
      : this.jpegDimensions(buffer);
    if (!dimensions || dimensions.width * dimensions.height > MAX_IMAGE_PIXELS) {
      throw new Error('IMAGE_DIMENSION_LIMIT');
    }
    return 1;
  }

  private hasValidSignature(buffer: Buffer, mimeType: string): boolean {
    if (mimeType === 'application/pdf') return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    if (mimeType === 'image/png') {
      return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    }
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[buffer.length - 2] === 0xff && buffer[buffer.length - 1] === 0xd9;
  }

  private pngDimensions(buffer: Buffer) {
    if (buffer.length < 24) return null;
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }

  private jpegDimensions(buffer: Buffer) {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) return null;
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
      }
      if (length < 2) return null;
      offset += 2 + length;
    }
    return null;
  }

  private sanitizeFileName(name: string, extension: string): string {
    const clean = name.replace(/[^a-zA-Z0-9._ -]/g, '_').trim().slice(0, 150);
    return clean || `biodata.${extension}`;
  }

  private fileValidationMessage(error: unknown): string {
    const code = this.errorCode(error);
    if (code === 'PDF_PAGE_LIMIT') return `PDF biodata can contain at most ${MAX_PDF_PAGES} pages.`;
    if (code === 'INVALID_OR_ENCRYPTED_PDF') return 'Encrypted or malformed PDFs cannot be processed.';
    if (code === 'IMAGE_DIMENSION_LIMIT') return 'The image dimensions are invalid or too large.';
    if (code === 'UPLOAD_CHECKSUM_MISMATCH') return 'The uploaded file checksum does not match.';
    return 'The uploaded file is not a valid PDF, JPG, or PNG biodata.';
  }

  private errorCode(error: unknown): string {
    if (error instanceof Error && /^[A-Z0-9_]+$/.test(error.message)) return error.message;
    const message = error instanceof Error ? error.message : String(error || '');
    if (/NOT_FOUND|was not found/i.test(message) && /models\//i.test(message)) {
      return 'GEMINI_MODEL_NOT_FOUND';
    }
    const candidate = error as { code?: string; status?: number | string };
    if (candidate?.status === 404 || candidate?.status === 'NOT_FOUND') return 'GEMINI_MODEL_NOT_FOUND';
    return String(candidate?.code || 'PROVIDER_ERROR').slice(0, 80);
  }

  private errorDetail(error: unknown): string {
    const message = error instanceof Error ? error.message : String(error || '');
    return message.replace(/\s+/g, ' ').trim().slice(0, 500);
  }

  private async failAndDelete(
    id: string,
    storageKey: string | null,
    code: string,
    processingFailure: boolean,
    expectedStatus: 'PENDING_UPLOAD' | 'PROCESSING',
  ) {
    let deleted = !storageKey;
    if (storageKey) {
      try {
        await this.deleteSource(storageKey);
        deleted = true;
      } catch {
        // Keep the key so maintenance can retry deletion.
      }
    }
    const failed = await this.prisma.biodataImport.updateMany({
      where: { id, status: expectedStatus },
      data: {
        status: 'FAILED',
        storageKey: deleted ? null : undefined,
        sourceDeletedAt: deleted ? new Date() : undefined,
        leaseExpiresAt: null,
        errorCode: code,
        errorMessage: code === 'GEMINI_MODEL_NOT_FOUND'
          ? 'Biodata AI model is misconfigured. Ask an admin to set GOOGLE_GEMINI_MODEL to a valid Vertex model (e.g. gemini-2.5-flash).'
          : processingFailure
            ? 'We could not read this biodata. Try a clearer image or PDF.'
          : 'The uploaded biodata file was invalid.',
      },
    });
    if (failed.count === 1) {
      await this.prisma.biodataImportEvent.create({
        data: { biodataImportId: id, action: 'FAILED', details: { code } },
      });
    }
  }

  private asDraft(value: unknown): BiodataExtractionDraft | null {
    if (!value || typeof value !== 'object') return null;
    const draft = value as BiodataExtractionDraft;
    if (!Array.isArray(draft.proposals)) return null;
    return {
      ...draft,
      proposals: fillMissingSiblingOccupations(draft.proposals),
    };
  }

  /**
   * Coerce select values to a catalog option (trim / case insensitive).
   */
  private canonicalizeOptionValue(
    value: string,
    options: readonly string[],
    _optionSet?: BiodataFieldDescriptor['optionSet'],
  ): string | null {
    const clean = value.trim();
    if (!clean) return null;
    if (options.includes(clean)) return clean;
    if (options.includes(value)) return value;

    const byTrim = options.find((option) => option.trim() === clean);
    if (byTrim) return byTrim;

    const byInsensitive = options.find(
      (option) => option.trim().toLowerCase() === clean.toLowerCase(),
    );
    return byInsensitive || null;
  }

  private parseValue(value: string, descriptor: BiodataFieldDescriptor): unknown {
    const clean = value.trim();
    if (descriptor.type === 'boolean') {
      if (/^(true|yes|y|1|deceased|late)$/i.test(clean)) return true;
      if (/^(false|no|n|0|living|alive)$/i.test(clean)) return false;
      throw new BadRequestException(`Invalid extracted boolean value: ${clean}`);
    }
    if (descriptor.type === 'date') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
        throw new BadRequestException(`Invalid extracted date: ${clean}`);
      }
      const date = new Date(`${clean}T00:00:00.000Z`);
      if (
        Number.isNaN(date.getTime())
        || date.toISOString().slice(0, 10) !== clean
        || date > new Date()
      ) {
        throw new BadRequestException(`Invalid extracted date: ${clean}`);
      }
      return date;
    }
    if (descriptor.type === 'phone') {
      const asciiPhone = clean.replace(/[०-९]/g, (digit) => String('०१२३४५६७८९'.indexOf(digit)));
      const phone = parsePhoneNumberFromString(asciiPhone, 'IN');
      if (!phone?.isValid()) throw new BadRequestException(`Invalid phone number for ${descriptor.label}`);
      return phone.number;
    }
    if (descriptor.type === 'list') {
      const values = [...new Set(clean.split(/[,;|]/).map((item) => item.trim()).filter(Boolean))];
      if (descriptor.options?.length) {
        const canonical = values.map((item) => this.canonicalizeOptionValue(
          item,
          descriptor.options!,
          descriptor.optionSet,
        ));
        if (canonical.some((item) => !item)) {
          throw new BadRequestException(`Choose supported values for ${descriptor.label}`);
        }
        return [...new Set(canonical as string[])];
      }
      return values;
    }
    if (descriptor.options?.length) {
      const canonical = this.canonicalizeOptionValue(clean, descriptor.options, descriptor.optionSet);
      if (!canonical) {
        throw new BadRequestException(`Choose a supported value for ${descriptor.label}`);
      }
      return canonical;
    }
    return clean.slice(0, 1_000);
  }

  private enforceDeceasedTitles(
    scalarData: Record<string, unknown>,
    collections: Map<string, Map<number, Record<string, unknown>>>,
  ) {
    const isLateTitle = (v: unknown) => /^late\.?$/i.test(String(v || '').trim());

    for (const prefix of ['father', 'mother', 'paternalGrand', 'maternalGrand']) {
      if (scalarData[`${prefix}IsDeceased`] === true || isLateTitle(scalarData[`${prefix}Title`])) {
        scalarData[`${prefix}IsDeceased`] = true;
        scalarData[`${prefix}Mobile`] = null;
      }
      // Honorific titles removed — never persist
      delete scalarData[`${prefix}Title`];
    }
    for (const rows of collections.values()) {
      for (const row of rows.values()) {
        if (row.isDeceased === true || isLateTitle(row.title)) {
          row.isDeceased = true;
          row.mobile = null;
        }
        if (row.spouseIsDeceased === true || isLateTitle(row.spouseTitle)) {
          row.spouseIsDeceased = true;
          row.spouseMobile = null;
        }
        if (row.filIsDeceased === true || isLateTitle(row.filTitle)) {
          row.filIsDeceased = true;
          row.filMobile = null;
        }
        delete row.title;
        delete row.spouseTitle;
        delete row.filTitle;
      }
    }
  }

  private validateFamilyRows(
    collections: Map<string, Map<number, Record<string, unknown>>>,
  ) {
    for (const [index, sibling] of collections.get('siblings') || []) {
      if (!String(sibling.name || '').trim()) {
        throw new BadRequestException({
          message: `Confirm the name for Sibling ${index + 1} before importing that row.`,
          field: `siblings[${index}].name`,
          section: 3,
        });
      }
      if (!['BROTHER', 'SISTER'].includes(String(sibling.type || '').toUpperCase())) {
        throw new BadRequestException({
          message: `Choose Brother or Sister for Sibling ${index + 1}.`,
          field: `siblings[${index}].type`,
          section: 3,
        });
      }
      const hasMarriageDetails = Object.entries(sibling).some(([field, value]) => (
        (field.startsWith('spouse') || field.startsWith('fil'))
        && value !== '' && value !== null && value !== undefined
      ));
      if (hasMarriageDetails && sibling.isMarried !== true) {
        throw new BadRequestException({
          message: `Confirm that Sibling ${index + 1} is married before importing spouse or in-law details.`,
          field: `siblings[${index}].isMarried`,
          section: 3,
        });
      }
    }

    for (const [index, relative] of collections.get('relatives') || []) {
      if (!String(relative.name || '').trim()) {
        throw new BadRequestException({
          message: `Confirm the name for Relative ${index + 1} before importing that row.`,
          field: `relatives[${index}].name`,
          section: 3,
        });
      }
      const category = String(relative.category || '').toUpperCase();
      if (!['KAKA', 'MAMA', 'FUVA', 'MAVSA', 'CUSTOM'].includes(category)) {
        throw new BadRequestException({
          message: `Choose Kaka, Mama, Fuva, Mavsa, or Other for Relative ${index + 1}.`,
          field: `relatives[${index}].category`,
          section: 3,
        });
      }
      if (category === 'CUSTOM' && !String(relative.customRelation || '').trim()) {
        throw new BadRequestException({
          message: `Describe the relationship for Other Relative ${index + 1}.`,
          field: `relatives[${index}].customRelation`,
          section: 3,
        });
      }
    }
  }

  private validateFamilyPhones(
    scalarData: Record<string, unknown>,
    collections: Map<string, Map<number, Record<string, unknown>>>,
    candidatePhone: string,
  ) {
    const phones: Array<{ path: string; value: string }> = [];
    for (const [field, value] of Object.entries(scalarData)) {
      if (/Mobile$/.test(field) && value) phones.push({ path: field, value: String(value) });
    }
    for (const root of ['siblings', 'relatives']) {
      for (const [index, row] of collections.get(root) || []) {
        for (const field of ['mobile', 'spouseMobile', 'filMobile']) {
          if (row[field]) phones.push({ path: `${root}[${index}].${field}`, value: String(row[field]) });
        }
      }
    }

    const digits = (value: string) => value.replace(/\D/g, '');
    const comparable = (value: string) => digits(value).slice(-10);
    const candidate = comparable(candidatePhone);
    const seen = new Map<string, string>();
    for (const phone of phones) {
      const normalized = comparable(phone.value);
      if (!normalized) continue;
      if (candidate.length === 10 && normalized === candidate) {
        throw new BadRequestException({
          message: 'The candidate mobile number cannot be imported as a family member’s mobile.',
          field: phone.path,
          section: 3,
        });
      }
      const prior = seen.get(normalized);
      if (prior) {
        throw new BadRequestException({
          message: 'The same mobile number was assigned to more than one family member. Confirm the correct owner.',
          field: phone.path,
          section: 3,
        });
      }
      seen.set(normalized, phone.path);
    }
  }

  private mergeListScalars(
    current: Record<string, unknown>,
    scalarData: Record<string, unknown>,
  ): Record<string, unknown> {
    const result = { ...scalarData };
    for (const [key, value] of Object.entries(result)) {
      if (!Array.isArray(value)) continue;
      const existing = Array.isArray(current[key]) ? current[key] as unknown[] : [];
      result[key] = [...new Set([...existing, ...value].map((item) => String(item).trim()).filter(Boolean))];
    }
    return result;
  }

  private async createMergedCollections(
    tx: {
      profileEducation: { createMany(args: unknown): Promise<unknown>; update(args: unknown): Promise<unknown> };
      profileEmployment: { createMany(args: unknown): Promise<unknown>; update(args: unknown): Promise<unknown> };
      profileBusiness: { createMany(args: unknown): Promise<unknown>; update(args: unknown): Promise<unknown> };
      profileIncomeSource: { createMany(args: unknown): Promise<unknown>; update(args: unknown): Promise<unknown> };
      profileSibling: { createMany(args: unknown): Promise<unknown>; update(args: unknown): Promise<unknown> };
      profileRelative: { createMany(args: unknown): Promise<unknown>; update(args: unknown): Promise<unknown> };
      profileAddress: { createMany(args: unknown): Promise<unknown>; update(args: unknown): Promise<unknown> };
    },
    current: Record<string, unknown>,
    collectionRows: Map<string, Map<number, Record<string, unknown>>>,
  ) {
    const profileId = String(current.id);
    for (const [root, rowsMap] of collectionRows) {
      const incoming = [...rowsMap.entries()]
        .sort(([a], [b]) => a - b)
        .map(([, row]) => row)
        .filter((row) => Object.values(row).some((value) => value !== '' && value !== null));
      if (incoming.length === 0) continue;
      const existing = Array.isArray(current[root]) ? current[root] as Record<string, unknown>[] : [];
      const deduped: Record<string, unknown>[] = [];
      for (const row of incoming) {
        const match = existing.find((item) => this.sameCollectionRow(root, item, row));
        if (!match?.id) {
          const pending = deduped.find((item) => this.sameCollectionRow(root, item, row));
          if (pending) {
            Object.assign(
              pending,
              Object.fromEntries(
                Object.entries(row).filter(([, value]) => value !== '' && value !== null && value !== undefined),
              ),
            );
            continue;
          }
          deduped.push(row);
          continue;
        }
        const data = Object.fromEntries(
          Object.entries(row).filter(([, value]) => value !== '' && value !== null && value !== undefined),
        );
        if (root === 'educations') await tx.profileEducation.update({ where: { id: match.id }, data });
        if (root === 'employments') await tx.profileEmployment.update({ where: { id: match.id }, data });
        if (root === 'businesses') await tx.profileBusiness.update({ where: { id: match.id }, data });
        if (root === 'incomeSources') await tx.profileIncomeSource.update({ where: { id: match.id }, data });
        if (root === 'siblings') await tx.profileSibling.update({ where: { id: match.id }, data });
        if (root === 'relatives') await tx.profileRelative.update({ where: { id: match.id }, data });
        if (root === 'addresses') await tx.profileAddress.update({ where: { id: match.id }, data });
      }
      if (deduped.length === 0) continue;
      const rows: Record<string, unknown>[] = deduped.map((row, index) => ({
        ...row,
        profileId,
        sortOrder: existing.length + index,
      }));

      if (root === 'educations') await tx.profileEducation.createMany({ data: rows });
      if (root === 'employments') await tx.profileEmployment.createMany({ data: rows });
      if (root === 'businesses') await tx.profileBusiness.createMany({ data: rows });
      if (root === 'incomeSources') await tx.profileIncomeSource.createMany({ data: rows });
      if (root === 'siblings') {
        await tx.profileSibling.createMany({
          data: rows.map((row) => ({
            ...row,
            type: String(row.type || 'BROTHER').toUpperCase() === 'SISTER' ? 'SISTER' : 'BROTHER',
          })),
        });
      }
      if (root === 'relatives') {
        await tx.profileRelative.createMany({
          data: rows.map((row) => {
            const category = String(row.category).toUpperCase();
            return {
              ...row,
              category,
            };
          }),
        });
      }
      if (root === 'addresses') await tx.profileAddress.createMany({ data: rows });
    }
  }

  private sameCollectionRow(
    root: string,
    existing: Record<string, unknown>,
    incoming: Record<string, unknown>,
  ): boolean {
    const keys: Record<string, string[]> = {
      educations: ['degreeType', 'fieldOfStudy', 'collegeName'],
      employments: ['designation', 'companyName'],
      businesses: ['businessName', 'businessType'],
      incomeSources: ['source', 'sourceOther'],
      siblings: ['name', 'type'],
      relatives: ['name', 'category'],
      addresses: ['line1', 'city', 'pincode'],
    };
    const fields = root === 'relatives' && String(incoming.category || '').toUpperCase() === 'CUSTOM'
      ? ['name', 'category', 'customRelation']
      : (keys[root] || []);
    const populated = fields.filter((key) => incoming[key]);
    return populated.length > 0 && populated.every(
      (key) => String(existing[key] || '').trim().toLowerCase()
        === String(incoming[key] || '').trim().toLowerCase(),
    );
  }

  private readPathValue(root: Record<string, unknown>, path: string): unknown {
    const segments = path.replace(/\[(\d+)]/g, '.$1').split('.');
    let value: unknown = root;
    for (const segment of segments) {
      if (value == null || typeof value !== 'object') return null;
      value = (value as Record<string, unknown>)[segment];
    }
    return value ?? null;
  }

  private profileCollectionsInclude() {
    return {
      educations: { orderBy: { sortOrder: 'asc' as const } },
      employments: { orderBy: { sortOrder: 'asc' as const } },
      businesses: { orderBy: { sortOrder: 'asc' as const } },
      incomeSources: { orderBy: { sortOrder: 'asc' as const } },
      siblings: { orderBy: { sortOrder: 'asc' as const } },
      relatives: { orderBy: { sortOrder: 'asc' as const } },
      addresses: { orderBy: { sortOrder: 'asc' as const } },
    };
  }
}