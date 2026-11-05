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
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Role } from '../auth/roles.enum';
import { NotificationsService } from '../notifications/notifications.service';
import {
  CompleteVerificationDocumentDto,
  DecideVerificationDocumentDto,
  PresignVerificationDocumentDto,
} from './dto/verification-document.dto';
import { isSelfieVerificationEnabled } from './aadhaar-feature';
import {
  AADHAAR_BROWSE_LIMIT_CODE,
  aadhaarBrowseCopy,
  getAadhaarBrowseLimit,
  isAadhaarBrowseGateEnabled,
  isAadhaarBrowseUnlocked,
  relationPossessiveLabel,
} from './aadhaar-browse-gate';
import {
  PHOTO_BROWSE_LIMIT_CODE,
  PHOTO_BROWSE_REDIRECT_PATH,
  getPhotoBrowseLimit,
  isPhotoBrowseGateEnabled,
  isPhotoBrowseRole,
  isPhotoBrowseUnlocked,
  photoBrowseCopy,
} from './photo-browse-gate';
import {
  getMatchingEssentialsGaps,
  isMatchingEssentialsGateEnabled,
  matchingEssentialsCopy,
  matchingEssentialsNextRoute,
  MATCHING_FIELD_LABELS,
} from './matching-essentials-gate';

const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const UPLOAD_TTL_MS = 15 * 60 * 1000;
const REVIEW_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);
  private readonly s3: S3Client;
  private readonly bucket: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {
    this.s3 = new S3Client({
      region: process.env.AWS_REGION ?? 'ap-south-1',
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
    this.bucket = process.env.S3_KYC_BUCKET_NAME?.trim() ?? '';
  }

  async presignDocument(actor: AuthenticatedUser, dto: PresignVerificationDocumentDto) {
    this.assertSelfieFeatureEnabled();
    this.assertStorageConfigured();
    const profile = await this.assertCanManageProfile(actor, dto.profileId);
    await this.purgeDueDocuments();

    const ext = EXTENSIONS[dto.contentType];
    if (!ext || dto.fileSizeBytes > MAX_DOCUMENT_BYTES) {
      throw new BadRequestException('Upload a clear selfie as JPG or PNG under 10 MB.');
    }

    const storageKey = `verification-selfie/${profile.id}/${crypto.randomUUID()}.${ext}`;
    const originalFileName = this.sanitizeFileName(dto.originalFileName, ext);
    const uploadExpiresAt = new Date(Date.now() + UPLOAD_TTL_MS);

    const document = await this.prisma.verificationDocument.create({
      data: {
        profileId: profile.id,
        uploadedByUserId: actor.userId,
        storageKey,
        originalFileName,
        mimeType: dto.contentType,
        byteSize: dto.fileSizeBytes,
        uploadExpiresAt,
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
    const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 300 });

    return {
      verificationDocumentId: document.id,
      uploadUrl,
      uploadExpiresAt,
      uploadHeaders: {
        'Content-Type': dto.contentType,
        'x-amz-server-side-encryption': process.env.S3_KYC_KMS_KEY_ID
          ? 'aws:kms'
          : 'AES256',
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
    verificationDocumentId: string,
    file: { buffer: Buffer; mimetype?: string; size?: number; originalname?: string },
  ) {
    this.assertSelfieFeatureEnabled();
    this.assertStorageConfigured();
    const document = await this.prisma.verificationDocument.findUnique({
      where: { id: verificationDocumentId },
      include: {
        profile: {
          select: {
            id: true,
            createdByUserId: true,
            candidateUserId: true,
          },
        },
      },
    });
    if (!document) throw new NotFoundException('Verification upload not found');
    if (
      document.uploadedByUserId !== actor.userId
      || (document.profile.createdByUserId !== actor.userId
        && document.profile.candidateUserId !== actor.userId)
    ) {
      throw new ForbiddenException('You cannot upload to this verification session');
    }
    if (
      document.status !== 'PENDING_UPLOAD'
      || document.uploadExpiresAt <= new Date()
      || !document.storageKey
    ) {
      throw new BadRequestException('This upload session has expired. Please upload again.');
    }

    const buffer = file?.buffer;
    if (!buffer?.length) {
      throw new BadRequestException('Upload a clear selfie as JPG or PNG under 10 MB.');
    }
    if (buffer.length > MAX_DOCUMENT_BYTES) {
      throw new BadRequestException('Upload a clear selfie as JPG or PNG under 10 MB.');
    }

    const mime = String(file.mimetype || document.mimeType || '').toLowerCase();
    if (!EXTENSIONS[mime]) {
      throw new BadRequestException('Upload a clear selfie as JPG or PNG under 10 MB.');
    }

    const ext = EXTENSIONS[mime];
    const updates: { mimeType?: string; byteSize?: number; originalFileName?: string } = {};
    if (mime !== document.mimeType) updates.mimeType = mime;
    if (buffer.length !== document.byteSize) updates.byteSize = buffer.length;
    if (file.originalname) {
      updates.originalFileName = this.sanitizeFileName(file.originalname, ext);
    }
    if (Object.keys(updates).length > 0) {
      await this.prisma.verificationDocument.update({
        where: { id: document.id },
        data: updates,
      });
    }

    try {
      await this.s3.send(new PutObjectCommand({
        Bucket: this.bucket,
        Key: document.storageKey,
        Body: buffer,
        ContentType: mime,
        ServerSideEncryption: process.env.S3_KYC_KMS_KEY_ID ? 'aws:kms' : 'AES256',
        ...(process.env.S3_KYC_KMS_KEY_ID
          ? { SSEKMSKeyId: process.env.S3_KYC_KMS_KEY_ID }
          : {}),
      }));
    } catch (error) {
      throw new ServiceUnavailableException(
        error instanceof Error ? error.message : 'Could not store verification document.',
      );
    }

    return {
      verificationDocumentId: document.id,
      status: 'PENDING_UPLOAD',
      byteSize: buffer.length,
      mimeType: mime,
    };
  }

  async completeDocument(actor: AuthenticatedUser, dto: CompleteVerificationDocumentDto) {
    this.assertSelfieFeatureEnabled();
    this.assertStorageConfigured();
    const document = await this.prisma.verificationDocument.findUnique({
      where: { id: dto.verificationDocumentId },
      include: {
        profile: {
          select: {
            id: true,
            createdByUserId: true,
            candidateUserId: true,
            candidateEmailVerified: true,
            candidatePhoneVerified: true,
          },
        },
      },
    });
    if (!document) throw new NotFoundException('Verification upload not found');
    if (
      document.uploadedByUserId !== actor.userId
      || (document.profile.createdByUserId !== actor.userId
        && document.profile.candidateUserId !== actor.userId)
    ) {
      throw new ForbiddenException('You cannot complete this verification upload');
    }
    if (document.status !== 'PENDING_UPLOAD' || document.uploadExpiresAt <= new Date()) {
      throw new BadRequestException('This upload session has expired. Please upload again.');
    }

    const head = await this.s3.send(new HeadObjectCommand({
      Bucket: this.bucket,
      Key: document.storageKey,
    }));
    const actualSize = Number(head.ContentLength ?? 0);
    const actualType = String(head.ContentType || '').toLowerCase();
    if (
      actualSize < 1
      || actualSize > MAX_DOCUMENT_BYTES
      || actualSize !== document.byteSize
      || actualType !== document.mimeType
    ) {
      await this.rejectInvalidUpload(document.id, document.storageKey);
      throw new BadRequestException('Uploaded file metadata does not match the selected file.');
    }

    const signature = await this.readSignature(document.storageKey);
    if (!this.hasValidSignature(document.mimeType, signature)) {
      await this.rejectInvalidUpload(document.id, document.storageKey);
      throw new BadRequestException('The uploaded file content is not a valid JPG or PNG.');
    }

    const submittedAt = new Date();
    await this.prisma.$transaction([
      this.prisma.verificationDocument.update({
        where: { id: document.id },
        data: {
          status: 'PENDING_REVIEW',
          submittedAt,
          checksumSha256: dto.checksumSha256?.trim() || null,
          byteSize: actualSize,
        },
      }),
      this.prisma.profile.update({
        where: { id: document.profileId },
        data: {
          verificationStatus: 'PENDING_REVIEW',
          verificationSubmittedAt: submittedAt,
          verificationReviewedAt: null,
          verificationReviewedByUserId: null,
          verificationDecisionReason: null,
        },
      }),
    ]);

    return { status: 'PENDING_REVIEW', submittedAt };
  }

  async getMyStatus(actor: AuthenticatedUser) {
    await this.purgeDueDocuments();
    const profile = await this.findManagedProfile(actor);
    if (!profile) {
      return {
        profileId: null,
        verificationStatus: 'DOCUMENT_PENDING',
        document: null,
        browseAccess: await this.getBrowseAccess(actor),
      };
    }

    const document = await this.prisma.verificationDocument.findFirst({
      where: { profileId: profile.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        originalFileName: true,
        mimeType: true,
        byteSize: true,
        submittedAt: true,
        reviewedAt: true,
        decisionReason: true,
        createdAt: true,
      },
    });

    const actorUser = await this.prisma.user.findUnique({
      where: { id: actor.userId },
      select: { emailVerified: true, phoneVerified: true },
    });
    const contactVerified = Boolean(actorUser?.emailVerified && actorUser?.phoneVerified);

    return {
      profileId: profile.id,
      verificationStatus: profile.verificationStatus,
      verificationSubmittedAt: profile.verificationSubmittedAt,
      verificationReviewedAt: profile.verificationReviewedAt,
      verificationDecisionReason: profile.verificationDecisionReason,
      contactVerified,
      document,
      browseAccess: await this.getBrowseAccess(actor),
    };
  }

  async getBrowseAccess(actor: AuthenticatedUser) {
    const enabled = isAadhaarBrowseGateEnabled();
    const limit = getAadhaarBrowseLimit();
    const profile = await this.findManagedProfile(actor);
    const verificationStatus = profile?.verificationStatus || 'DOCUMENT_PENDING';
    // Parents / creators never need selfie verification — browse is always open for them.
    const unlocked =
      actor.role === Role.CREATOR
      || !enabled
      || isAadhaarBrowseUnlocked(verificationStatus);
    const uniqueViewed = enabled && actor.role === Role.CANDIDATE
      ? await this.countUniqueBrowseViews(actor.userId)
      : 0;
    const remaining = unlocked ? null : Math.max(0, limit - uniqueViewed);
    const copy = aadhaarBrowseCopy({
      profileFor: profile?.profileFor,
      profileForOther: profile?.profileForOther,
      verificationStatus,
    });

    const photoAccess = await this.getPhotoBrowseAccess(actor);

    return {
      enabled: enabled && actor.role === Role.CANDIDATE,
      unlocked,
      limit,
      uniqueViewed,
      remaining,
      profileId: profile?.id || null,
      profileFor: profile?.profileFor || null,
      profileForOther: profile?.profileForOther || null,
      relationLabel: relationPossessiveLabel(profile?.profileFor, profile?.profileForOther),
      verificationStatus,
      copy,
      requiresCandidateIdentity: actor.role === Role.CANDIDATE,
      photoAccess,
    };
  }

  /** Hard-block Discover after N unique glances while the managed profile has 0 photos. */
  async getPhotoBrowseAccess(actor: AuthenticatedUser) {
    const limit = getPhotoBrowseLimit();
    const copy = photoBrowseCopy({ limit });
    const base = {
      enabled: false,
      unlocked: true,
      limit,
      uniqueViewed: 0,
      remaining: null as number | null,
      photoCount: 0,
      copy,
      redirectPath: PHOTO_BROWSE_REDIRECT_PATH,
    };

    if (!isPhotoBrowseGateEnabled() || !isPhotoBrowseRole(actor.role)) {
      return base;
    }

    const photoCount = await this.countManagedProfilePhotos(actor);
    const unlocked = isPhotoBrowseUnlocked(photoCount);
    const uniqueViewed = unlocked ? 0 : await this.countUniquePhotoBrowseGlances(actor.userId);
    const remaining = unlocked ? null : Math.max(0, limit - uniqueViewed);

    return {
      enabled: true,
      unlocked,
      limit,
      uniqueViewed,
      remaining,
      photoCount,
      copy,
      redirectPath: PHOTO_BROWSE_REDIRECT_PATH,
    };
  }

  async getMatchingEssentialsAccess(
    actor: AuthenticatedUser,
    surface: 'search' | 'chat' | 'matches' | 'matching' | 'kundali' = 'matching',
  ) {
    const enabled = isMatchingEssentialsGateEnabled();
    if (![Role.CREATOR, Role.CANDIDATE].includes(actor.role)) {
      return {
        enabled: false,
        complete: true,
        missingFields: [] as string[],
        missingLabels: [] as string[],
        nextRoute: '/profile/me/edit',
        profileId: null as string | null,
        profileFor: null as string | null,
        profileForOther: null as string | null,
        relationLabel: 'your',
        copy: matchingEssentialsCopy({ missingFields: [], surface }),
      };
    }

    const profile = await this.prisma.profile.findFirst({
      where: actor.role === Role.CANDIDATE
        ? { candidateUserId: actor.userId }
        : { createdByUserId: actor.userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        profileFor: true,
        profileForOther: true,
        community: true,
        currentCountry: true,
        currentCountryOther: true,
        currentCity: true,
        currentCityOther: true,
        birthName: true,
        birthPlace: true,
        birthLatitude: true,
        birthLongitude: true,
        birthTime: true,
        photos: { select: { id: true }, take: 1 },
      },
    });

    const missingFields = enabled ? getMatchingEssentialsGaps(profile) : [];
    const complete = missingFields.length === 0;
    const copy = matchingEssentialsCopy({
      missingFields,
      profileFor: profile?.profileFor,
      profileForOther: profile?.profileForOther,
      surface,
    });

    return {
      enabled,
      complete: !enabled || complete,
      missingFields,
      missingLabels: missingFields.map((key) => MATCHING_FIELD_LABELS[key] || key),
      nextRoute: matchingEssentialsNextRoute(missingFields),
      profileId: profile?.id || null,
      profileFor: profile?.profileFor || null,
      profileForOther: profile?.profileForOther || null,
      relationLabel: relationPossessiveLabel(profile?.profileFor, profile?.profileForOther),
      copy,
    };
  }

  /**
   * Discover browse gates:
   * 1) Photo hard-block — 0 photos → after N unique glances (candidates + creators)
   * 2) Selfie soft-block — candidates only; creators exempt
   */
  async assertAndRecordBrowseView(
    actor: AuthenticatedUser,
    targetProfileId: string,
    options?: { isOwnProfile?: boolean },
  ) {
    if (options?.isOwnProfile) {
      return this.getBrowseAccess(actor);
    }

    await this.assertPhotoBrowseGate(actor, targetProfileId);

    if (!isAadhaarBrowseGateEnabled()) {
      return this.getBrowseAccess(actor);
    }
    // Parents never need selfie verification to browse.
    if (actor.role === Role.CREATOR) {
      return this.getBrowseAccess(actor);
    }
    if (actor.role !== Role.CANDIDATE) {
      return this.getBrowseAccess(actor);
    }

    const profile = await this.findManagedProfile(actor);
    const verificationStatus = profile?.verificationStatus || 'DOCUMENT_PENDING';
    if (isAadhaarBrowseUnlocked(verificationStatus)) {
      return this.getBrowseAccess(actor);
    }

    const alreadyViewed = await this.prisma.profileVisit.findFirst({
      where: {
        viewerUserId: actor.userId,
        targetProfileId,
      },
      select: { id: true },
    });
    if (alreadyViewed) {
      return this.getBrowseAccess(actor);
    }

    const limit = getAadhaarBrowseLimit();
    const uniqueViewed = await this.countUniqueBrowseViews(actor.userId);
    if (uniqueViewed >= limit) {
      const access = await this.getBrowseAccess(actor);
      throw new ForbiddenException({
        code: AADHAAR_BROWSE_LIMIT_CODE,
        message: access.copy.body,
        title: access.copy.title,
        ...access,
      });
    }

    return this.getBrowseAccess(actor);
  }

  private async assertPhotoBrowseGate(
    actor: AuthenticatedUser,
    targetProfileId: string,
  ): Promise<void> {
    if (!isPhotoBrowseGateEnabled() || !isPhotoBrowseRole(actor.role)) {
      return;
    }

    const photoCount = await this.countManagedProfilePhotos(actor);
    if (isPhotoBrowseUnlocked(photoCount)) {
      return;
    }

    // Only Discover glances while photo-less count — not all-time profile_visits.
    const alreadyViewed = await this.prisma.photoBrowseGlance.findUnique({
      where: {
        viewerUserId_targetProfileId: {
          viewerUserId: actor.userId,
          targetProfileId,
        },
      },
      select: { id: true },
    });
    if (alreadyViewed) {
      return;
    }

    const limit = getPhotoBrowseLimit();
    const uniqueViewed = await this.countUniquePhotoBrowseGlances(actor.userId);
    if (uniqueViewed >= limit) {
      const photoAccess = await this.getPhotoBrowseAccess(actor);
      throw new ForbiddenException({
        code: PHOTO_BROWSE_LIMIT_CODE,
        message: photoAccess.copy.body,
        title: photoAccess.copy.title,
        photoAccess,
        redirectPath: photoAccess.redirectPath,
      });
    }
  }

  private async countManagedProfilePhotos(actor: AuthenticatedUser): Promise<number> {
    const profile =
      actor.role === Role.CANDIDATE
        ? await this.prisma.profile.findUnique({
            where: { candidateUserId: actor.userId },
            select: { _count: { select: { photos: true } } },
          })
        : await this.prisma.profile.findFirst({
            where: { createdByUserId: actor.userId },
            orderBy: { createdAt: 'desc' },
            select: { _count: { select: { photos: true } } },
          });
    return profile?._count?.photos ?? 0;
  }

  /**
   * Discover / glance impressions: enforce soft gate and record a unique visit.
   */
  async recordDiscoverBrowseView(actor: AuthenticatedUser, targetProfileId: string) {
    const id = String(targetProfileId || '').trim();
    if (!id) {
      throw new BadRequestException('profileId is required');
    }

    const target = await this.prisma.profile.findUnique({
      where: { id },
      select: {
        id: true,
        createdByUserId: true,
        candidateUserId: true,
        verificationStatus: true,
      },
    });
    if (!target || target.verificationStatus !== 'APPROVED') {
      throw new NotFoundException('Profile not found');
    }

    const isOwnProfile =
      target.createdByUserId === actor.userId
      || (target.candidateUserId ? target.candidateUserId === actor.userId : false);

    const access = await this.assertAndRecordBrowseView(actor, target.id, { isOwnProfile });
    if (!isOwnProfile) {
      await this.recordProfileVisit(actor.userId, target.id);
      await this.recordPhotoBrowseGlanceIfNeeded(actor, target.id);
      return this.getBrowseAccess(actor);
    }
    return access;
  }

  /**
   * Persist a unique Discover glance for the photo hard-block while the actor has 0 photos.
   * Independent of profile_visits so historical visits never lock someone out on cutover.
   */
  private async recordPhotoBrowseGlanceIfNeeded(
    actor: AuthenticatedUser,
    targetProfileId: string,
  ): Promise<void> {
    if (!isPhotoBrowseGateEnabled() || !isPhotoBrowseRole(actor.role)) {
      return;
    }
    const photoCount = await this.countManagedProfilePhotos(actor);
    if (isPhotoBrowseUnlocked(photoCount)) {
      return;
    }

    try {
      await this.prisma.photoBrowseGlance.upsert({
        where: {
          viewerUserId_targetProfileId: {
            viewerUserId: actor.userId,
            targetProfileId,
          },
        },
        create: {
          viewerUserId: actor.userId,
          targetProfileId,
        },
        update: {},
      });
    } catch (err) {
      this.logger.warn(
        `photo browse glance record skipped: ${String((err as Error)?.message || err)}`,
      );
    }
  }

  async recordProfileVisit(viewerUserId: string, targetProfileId: string) {
    const dedupeWindowStart = new Date(Date.now() - 30 * 60 * 1000);
    const existing = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "profile_visits"
      WHERE "viewerUserId" = ${viewerUserId}
        AND "targetProfileId" = ${targetProfileId}
        AND "viewedAt" >= ${dedupeWindowStart}
      LIMIT 1
    `;
    if (existing.length > 0) return;

    await this.prisma.$executeRaw`
      INSERT INTO "profile_visits" ("id", "viewerUserId", "targetProfileId", "viewedAt")
      VALUES (${`pv_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`}, ${viewerUserId}, ${targetProfileId}, NOW())
    `;
  }

  private async countUniqueBrowseViews(viewerUserId: string): Promise<number> {
    const rows = await this.prisma.$queryRaw<Array<{ count: bigint | number }>>`
      SELECT COUNT(DISTINCT "targetProfileId")::int AS count
      FROM "profile_visits"
      WHERE "viewerUserId" = ${viewerUserId}
    `;
    return Number(rows[0]?.count || 0);
  }

  private async countUniquePhotoBrowseGlances(viewerUserId: string): Promise<number> {
    return this.prisma.photoBrowseGlance.count({
      where: { viewerUserId },
    });
  }

  async listPendingForAdmin(params?: {
    status?: string;
    sort?: 'oldest' | 'newest';
    search?: string;
  }) {
    await this.purgeDueDocuments();
    const status = (params?.status || 'PENDING_REVIEW').toUpperCase();
    const sort = params?.sort === 'newest' ? 'desc' : 'asc';
    const search = params?.search?.trim();

    const where: Record<string, unknown> = {
      status: { not: 'PURGED' },
    };

    if (status === 'ON_HOLD') {
      where.status = 'PENDING_REVIEW';
      where.profile = { verificationStatus: 'ON_HOLD' };
    } else if (status === 'QUEUE' || status === 'PENDING_REVIEW') {
      where.status = 'PENDING_REVIEW';
      where.profile = { verificationStatus: { not: 'ON_HOLD' } };
    } else if (status === 'ALL') {
      where.status = { in: ['PENDING_REVIEW', 'APPROVED', 'REJECTED'] };
    } else if (['APPROVED', 'REJECTED', 'PENDING_UPLOAD', 'EXPIRED'].includes(status)) {
      where.status = status;
    } else {
      where.status = 'PENDING_REVIEW';
      where.profile = { verificationStatus: { not: 'ON_HOLD' } };
    }

    if (search) {
      const searchClause = {
        OR: [
          { originalFileName: { contains: search, mode: 'insensitive' as const } },
          {
            profile: {
              OR: [
                { candidateFullName: { contains: search, mode: 'insensitive' as const } },
                { candidateEmail: { contains: search, mode: 'insensitive' as const } },
                { candidatePhone: { contains: search } },
              ],
            },
          },
        ],
      };
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        searchClause,
      ];
    }

    return this.prisma.verificationDocument.findMany({
      where,
      orderBy: { submittedAt: sort },
      take: 200,
      select: {
        id: true,
        profileId: true,
        status: true,
        originalFileName: true,
        mimeType: true,
        byteSize: true,
        submittedAt: true,
        reviewedAt: true,
        decisionReason: true,
        profile: {
          select: {
            candidateFullName: true,
            candidateEmail: true,
            candidatePhone: true,
            profileFor: true,
            verificationStatus: true,
            verificationDecisionReason: true,
            createdByUser: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
      },
    });
  }

  async getAdminViewUrl(documentId: string, actorUserId: string) {
    this.assertStorageConfigured();
    const document = await this.prisma.verificationDocument.findUnique({
      where: { id: documentId },
    });
    if (!document || document.status === 'PURGED') {
      throw new NotFoundException('Verification document not found');
    }

    const viewUrl = await getSignedUrl(
      this.s3,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: document.storageKey,
        ResponseContentDisposition: 'inline',
        ResponseContentType: document.mimeType,
      }),
      { expiresIn: 120 },
    );

    await this.prisma.adminAuditLog.create({
      data: {
        actorUserId,
        entityType: 'PROFILE_VERIFICATION',
        entityId: document.id,
        action: 'verification_document_viewed',
        metadataJson: { profileId: document.profileId },
      },
    });
    return { viewUrl, expiresInSeconds: 120 };
  }

  async decide(documentId: string, actorUserId: string, dto: DecideVerificationDocumentDto) {
    const document = await this.prisma.verificationDocument.findUnique({
      where: { id: documentId },
      include: { profile: true },
    });
    if (!document || document.status !== 'PENDING_REVIEW') {
      throw new BadRequestException('This verification is no longer pending review');
    }
    if ((dto.decision === 'REJECTED' || dto.decision === 'ON_HOLD') && !dto.reason?.trim()) {
      throw new BadRequestException(
        dto.decision === 'ON_HOLD'
          ? 'A hold reason is required'
          : 'A rejection reason is required',
      );
    }

    const reviewedAt = new Date();
    const reason = dto.reason?.trim() || null;

    if (dto.decision === 'ON_HOLD') {
      await this.prisma.$transaction([
        this.prisma.profile.update({
          where: { id: document.profileId },
          data: {
            verificationStatus: 'ON_HOLD',
            verificationDecisionReason: reason,
          },
        }),
        this.prisma.adminAuditLog.create({
          data: {
            actorUserId,
            entityType: 'PROFILE_VERIFICATION',
            entityId: document.id,
            action: 'profile_verification_on_hold',
            beforeJson: {
              documentStatus: document.status,
              profileStatus: document.profile.verificationStatus,
            },
            afterJson: { profileStatus: 'ON_HOLD' },
            metadataJson: { profileId: document.profileId, reason },
          },
        }),
      ]);
      return {
        status: 'ON_HOLD',
        reviewedAt: null,
        deleteAfter: null,
      };
    }

    const deleteAfter = new Date(reviewedAt.getTime() + REVIEW_RETENTION_MS);
    const profileStatus = dto.decision === 'APPROVED' ? 'APPROVED' : 'REJECTED';

    await this.prisma.$transaction([
      this.prisma.verificationDocument.update({
        where: { id: document.id },
        data: {
          status: dto.decision,
          reviewedAt,
          reviewedByUserId: actorUserId,
          decisionReason: reason,
          deleteAfter,
        },
      }),
      this.prisma.profile.update({
        where: { id: document.profileId },
        data: {
          verificationStatus: profileStatus,
          verificationReviewedAt: reviewedAt,
          verificationReviewedByUserId: actorUserId,
          verificationDecisionReason: reason,
        },
      }),
      this.prisma.adminAuditLog.create({
        data: {
          actorUserId,
          entityType: 'PROFILE_VERIFICATION',
          entityId: document.id,
          action: dto.decision === 'APPROVED'
            ? 'profile_verification_approved'
            : 'profile_verification_rejected',
          beforeJson: { status: document.status },
          afterJson: { status: dto.decision, deleteAfter },
          metadataJson: {
            profileId: document.profileId,
            reason,
          },
        },
      }),
    ]);

    await this.notificationsService.notifyAadhaarDecision({
      candidateUserId: document.profile.candidateUserId,
      approved: dto.decision === 'APPROVED',
      profileId: document.profileId,
    });

    return { status: profileStatus, reviewedAt, deleteAfter };
  }

  async bulkDecide(
    actorUserId: string,
    dto: { ids: string[]; decision: 'APPROVED' | 'REJECTED' | 'ON_HOLD'; reason?: string },
  ) {
    const ids = [...new Set((dto.ids || []).filter(Boolean))];
    if (!ids.length) throw new BadRequestException('At least one document id is required');
    if (ids.length > 50) throw new BadRequestException('Bulk decisions are limited to 50 at a time');

    const results: Array<{ id: string; ok: boolean; error?: string }> = [];
    for (const id of ids) {
      try {
        await this.decide(id, actorUserId, {
          decision: dto.decision,
          reason: dto.reason,
        });
        results.push({ id, ok: true });
      } catch (error: any) {
        results.push({
          id,
          ok: false,
          error: error?.message || 'Failed',
        });
      }
    }
    return {
      total: results.length,
      succeeded: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
      results,
    };
  }

  async purgeDueDocuments() {
    if (!this.bucket) return { purged: 0 };
    const now = new Date();
    const due = await this.prisma.verificationDocument.findMany({
      where: {
        OR: [
          { status: 'PENDING_UPLOAD', uploadExpiresAt: { lte: now } },
          {
            status: { in: ['APPROVED', 'REJECTED', 'EXPIRED'] },
            deleteAfter: { lte: now },
          },
        ],
      },
      select: { id: true, storageKey: true },
      take: 100,
    });

    let purged = 0;
    for (const document of due) {
      try {
        await this.s3.send(new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: document.storageKey,
        }));
        await this.prisma.verificationDocument.update({
          where: { id: document.id },
          data: { status: 'PURGED', purgedAt: now },
        });
        purged += 1;
      } catch {
        // A later scheduled/lazy cleanup pass will retry without losing metadata.
      }
    }
    return { purged };
  }

  async deleteDocumentsForProfiles(profileIds: string[]) {
    if (!this.bucket || profileIds.length === 0) return;
    const documents = await this.prisma.verificationDocument.findMany({
      where: {
        profileId: { in: profileIds },
        status: { not: 'PURGED' },
      },
      select: { storageKey: true },
    });
    for (const document of documents) {
      await this.s3.send(new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: document.storageKey,
      }));
    }
  }

  private async assertCanManageProfile(actor: AuthenticatedUser, profileId: string) {
    const profile = await this.prisma.profile.findFirst({
      where: {
        id: profileId,
        OR: [
          { createdByUserId: actor.userId },
          { candidateUserId: actor.userId },
        ],
      },
      select: { id: true },
    });
    if (!profile) throw new ForbiddenException('You cannot verify this profile');
    return profile;
  }

  private findManagedProfile(actor: AuthenticatedUser) {
    return this.prisma.profile.findFirst({
      where: actor.role === Role.CANDIDATE
        ? { candidateUserId: actor.userId }
        : { createdByUserId: actor.userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        profileFor: true,
        profileForOther: true,
        verificationStatus: true,
        verificationSubmittedAt: true,
        verificationReviewedAt: true,
        verificationDecisionReason: true,
        candidateEmailVerified: true,
        candidatePhoneVerified: true,
        candidateUser: {
          select: { emailVerified: true, phoneVerified: true },
        },
      },
    });
  }

  private assertSelfieFeatureEnabled() {
    if (!isSelfieVerificationEnabled()) {
      throw new BadRequestException(
        'Selfie verification is temporarily disabled. Verified badge uses email, phone, and profile completion.',
      );
    }
  }

  private assertStorageConfigured() {
    if (!this.bucket) {
      throw new ServiceUnavailableException(
        'Private verification-document storage is not configured',
      );
    }
  }

  private sanitizeFileName(fileName: string, fallbackExt: string) {
    const safe = fileName
      .replace(/[^\w.\- ]/g, '_')
      .replace(/\d{4,}/g, 'redacted')
      .trim()
      .slice(0, 140);
    return safe || `verification-selfie.${fallbackExt}`;
  }

  private async readSignature(storageKey: string): Promise<Uint8Array> {
    const response = await this.s3.send(new GetObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
      Range: 'bytes=0-15',
    }));
    if (!response.Body) return new Uint8Array();
    return response.Body.transformToByteArray();
  }

  private hasValidSignature(mimeType: string, bytes: Uint8Array) {
    if (mimeType === 'image/jpeg') {
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    if (mimeType === 'image/png') {
      return bytes[0] === 0x89
        && bytes[1] === 0x50
        && bytes[2] === 0x4e
        && bytes[3] === 0x47;
    }
    return false;
  }

  private async rejectInvalidUpload(documentId: string, storageKey: string) {
    await this.s3.send(new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
    })).catch(() => undefined);
    await this.prisma.verificationDocument.update({
      where: { id: documentId },
      data: {
        status: 'EXPIRED',
        deleteAfter: new Date(),
        purgedAt: new Date(),
      },
    });
  }
}
