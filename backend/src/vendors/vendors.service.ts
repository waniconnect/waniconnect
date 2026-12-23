import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { NotificationType, Role, VendorListingStatus } from '../prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { UploadService } from '../upload/upload.service';
import { VENDOR_CATEGORIES } from '../wedding/wedding-templates';

@Injectable()
export class VendorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly upload: UploadService,
  ) {}

  categories() {
    return VENDOR_CATEGORIES;
  }

  async listLive(query: { category?: string; city?: string }) {
    const vendors = await this.prisma.vendorProfile.findMany({
      where: {
        status: 'LIVE',
        ...(query.category ? { category: query.category } : {}),
        ...(query.city ? { city: { contains: query.city, mode: 'insensitive' } } : {}),
      },
      include: {
        photos: { orderBy: { sortOrder: 'asc' }, take: 4 },
        reviews: { select: { rating: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return vendors.map((v) => this.card(v));
  }

  async getPublic(id: string, viewer?: AuthenticatedUser) {
    const vendor = await this.prisma.vendorProfile.findUnique({
      where: { id },
      include: {
        photos: { orderBy: { sortOrder: 'asc' } },
        packages: { orderBy: { createdAt: 'asc' } },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: { fromUser: { select: { fullName: true } } },
        },
      },
    });
    if (!vendor || (vendor.status !== 'LIVE' && viewer?.userId !== vendor.userId && viewer?.role !== Role.ADMIN && viewer?.role !== Role.STAFF)) {
      throw new NotFoundException('Vendor not found');
    }
    if (vendor.status === 'LIVE') {
      await this.prisma.vendorProfile.update({
        where: { id: vendor.id },
        data: { viewCount: { increment: 1 } },
      });
    }
    return {
      ...this.card(vendor),
      about: vendor.about,
      contactPhone: vendor.status === 'LIVE' ? vendor.contactPhone : null,
      photos: vendor.photos,
      packages: vendor.packages,
      reviews: vendor.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        body: r.body,
        reply: r.reply,
        fromName: r.fromUser.fullName,
        createdAt: r.createdAt,
      })),
    };
  }

  async myDashboard(user: AuthenticatedUser) {
    const vendor = await this.requireVendor(user);
    const [enquiries, reviews] = await Promise.all([
      this.prisma.vendorEnquiry.findMany({
        where: { vendorId: vendor.id },
        orderBy: { createdAt: 'desc' },
        include: {
          fromUser: { select: { fullName: true, phone: true } },
          messages: { orderBy: { createdAt: 'asc' } },
        },
      }),
      this.prisma.vendorReview.findMany({
        where: { vendorId: vendor.id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return {
      vendor: {
        ...vendor,
        photos: await this.prisma.vendorPhoto.findMany({
          where: { vendorId: vendor.id },
          orderBy: { sortOrder: 'asc' },
        }),
        packages: await this.prisma.vendorPackage.findMany({
          where: { vendorId: vendor.id },
        }),
      },
      analytics: {
        views: vendor.viewCount,
        enquiries: vendor.enquiryCount,
        reviews: reviews.length,
      },
      enquiries,
      reviews,
    };
  }

  async updateMine(user: AuthenticatedUser, body: any) {
    const vendor = await this.requireVendor(user);
    const updated = await this.prisma.vendorProfile.update({
      where: { id: vendor.id },
      data: {
        ...(body.brandName ? { brandName: String(body.brandName).trim() } : {}),
        ...(body.city ? { city: String(body.city).trim() } : {}),
        ...(body.category ? { category: String(body.category).trim() } : {}),
        ...(body.about !== undefined ? { about: String(body.about || '').trim() || null } : {}),
        ...(body.startingPrice !== undefined ? { startingPrice: Number(body.startingPrice) || null } : {}),
        ...(body.contactPhone !== undefined ? { contactPhone: String(body.contactPhone || '').trim() || null } : {}),
      },
    });
    return updated;
  }

  async submitMine(user: AuthenticatedUser) {
    const vendor = await this.requireVendor(user);
    if (!vendor.brandName || !vendor.city || !vendor.category) {
      throw new BadRequestException('Complete brand, city, and category first.');
    }
    return this.prisma.vendorProfile.update({
      where: { id: vendor.id },
      data: { status: 'PENDING', reviewNote: null },
    });
  }

  async presignPhoto(user: AuthenticatedUser, contentType: string, fileSizeBytes: number) {
    await this.requireVendor(user);
    return this.upload.getPresignedUploadUrl(
      user.userId,
      contentType,
      fileSizeBytes,
      'vendor-portfolios',
    );
  }

  async addPhoto(user: AuthenticatedUser, body: { url: string; storageKey?: string }) {
    const vendor = await this.requireVendor(user);
    if (!body.url) throw new BadRequestException('Photo URL is required');
    const count = await this.prisma.vendorPhoto.count({ where: { vendorId: vendor.id } });
    return this.prisma.vendorPhoto.create({
      data: {
        vendorId: vendor.id,
        url: body.url,
        storageKey: body.storageKey || null,
        sortOrder: count + 1,
      },
    });
  }

  async addPackage(user: AuthenticatedUser, body: { name: string; price?: number; description?: string }) {
    const vendor = await this.requireVendor(user);
    if (!body.name?.trim()) throw new BadRequestException('Package name is required');
    return this.prisma.vendorPackage.create({
      data: {
        vendorId: vendor.id,
        name: body.name.trim(),
        price: body.price != null ? Number(body.price) : null,
        description: body.description?.trim() || null,
      },
    });
  }

  async createInvite(user: AuthenticatedUser, body: { phone?: string; category?: string }) {
    if (user.role !== Role.CANDIDATE && user.role !== Role.CREATOR && user.role !== Role.ADMIN && user.role !== Role.STAFF) {
      throw new ForbiddenException('Only families or staff can invite a business.');
    }
    const token = randomBytes(16).toString('hex');
    const invite = await this.prisma.vendorInvite.create({
      data: {
        token,
        createdByUserId: user.userId,
        phone: body.phone?.trim() || null,
        category: body.category?.trim() || null,
        expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    });
    return {
      token: invite.token,
      url: `/business/invite/${invite.token}`,
      expiresAt: invite.expiresAt,
    };
  }

  async getInvite(token: string) {
    const invite = await this.prisma.vendorInvite.findUnique({ where: { token } });
    if (!invite || invite.usedAt || invite.expiresAt < new Date()) {
      throw new NotFoundException('Invite not found');
    }
    return { token: invite.token, phone: invite.phone, category: invite.category, expiresAt: invite.expiresAt };
  }

  async sendEnquiry(
    user: AuthenticatedUser,
    vendorId: string,
    body: { eventDate?: string; city?: string; guestCount?: number; message: string },
  ) {
    if (user.role !== Role.CANDIDATE && user.role !== Role.CREATOR) {
      throw new ForbiddenException('Only families can send enquiries.');
    }
    const vendor = await this.prisma.vendorProfile.findUnique({ where: { id: vendorId } });
    if (!vendor || vendor.status !== 'LIVE') throw new NotFoundException('Vendor not found');
    const message = String(body.message || '').trim();
    if (!message) throw new BadRequestException('Message is required');
    const enquiry = await this.prisma.vendorEnquiry.create({
      data: {
        vendorId,
        fromUserId: user.userId,
        eventDate: body.eventDate ? new Date(body.eventDate) : null,
        city: body.city?.trim() || null,
        guestCount: body.guestCount != null ? Number(body.guestCount) : null,
        message,
        messages: {
          create: { senderUserId: user.userId, body: message },
        },
      },
    });
    await this.prisma.vendorProfile.update({
      where: { id: vendorId },
      data: { enquiryCount: { increment: 1 } },
    });
    await this.notify(vendor.userId, NotificationType.VENDOR_ENQUIRY, 'New wedding enquiry', message);
    return enquiry;
  }

  async myEnquiries(user: AuthenticatedUser) {
    if (user.role === Role.VENDOR) {
      const vendor = await this.requireVendor(user);
      return this.prisma.vendorEnquiry.findMany({
        where: { vendorId: vendor.id },
        orderBy: { updatedAt: 'desc' },
        include: {
          fromUser: { select: { fullName: true } },
          messages: { orderBy: { createdAt: 'asc' } },
          vendor: { select: { brandName: true } },
        },
      });
    }
    return this.prisma.vendorEnquiry.findMany({
      where: { fromUserId: user.userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        vendor: { select: { id: true, brandName: true, category: true, city: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
  }

  async replyEnquiry(user: AuthenticatedUser, enquiryId: string, body: string) {
    const text = String(body || '').trim();
    if (!text) throw new BadRequestException('Reply is required');
    const enquiry = await this.prisma.vendorEnquiry.findUnique({
      where: { id: enquiryId },
      include: { vendor: true },
    });
    if (!enquiry) throw new NotFoundException('Enquiry not found');
    const isVendor = user.role === Role.VENDOR && enquiry.vendor.userId === user.userId;
    const isFamily = enquiry.fromUserId === user.userId;
    if (!isVendor && !isFamily) throw new ForbiddenException('Not allowed');
    await this.prisma.vendorEnquiryMessage.create({
      data: { enquiryId, senderUserId: user.userId, body: text },
    });
    await this.prisma.vendorEnquiry.update({
      where: { id: enquiryId },
      data: { status: isVendor ? 'REPLIED' : enquiry.status },
    });
    const recipient = isVendor ? enquiry.fromUserId : enquiry.vendor.userId;
    await this.notify(
      recipient,
      isVendor ? NotificationType.VENDOR_ENQUIRY_REPLY : NotificationType.VENDOR_ENQUIRY,
      isVendor ? 'Vendor replied' : 'New enquiry message',
      text,
    );
    return this.myEnquiries(user);
  }

  async addReview(
    user: AuthenticatedUser,
    vendorId: string,
    body: { enquiryId?: string; rating: number; body?: string },
  ) {
    const rating = Number(body.rating);
    if (!rating || rating < 1 || rating > 5) throw new BadRequestException('Rating must be 1 to 5');
    const enquiry = body.enquiryId
      ? await this.prisma.vendorEnquiry.findFirst({
          where: { id: body.enquiryId, vendorId, fromUserId: user.userId },
        })
      : await this.prisma.vendorEnquiry.findFirst({
          where: { vendorId, fromUserId: user.userId },
        });
    if (!enquiry) throw new BadRequestException('Review is available after an enquiry.');
    return this.prisma.vendorReview.create({
      data: {
        vendorId,
        fromUserId: user.userId,
        enquiryId: enquiry.id,
        rating,
        body: body.body?.trim() || null,
      },
    });
  }

  async replyReview(user: AuthenticatedUser, reviewId: string, reply: string) {
    const vendor = await this.requireVendor(user);
    const review = await this.prisma.vendorReview.findFirst({
      where: { id: reviewId, vendorId: vendor.id },
    });
    if (!review) throw new NotFoundException('Review not found');
    return this.prisma.vendorReview.update({
      where: { id: review.id },
      data: { reply: String(reply || '').trim() },
    });
  }

  async toggleShortlist(user: AuthenticatedUser, vendorId: string) {
    const existing = await this.prisma.vendorShortlist.findUnique({
      where: { userId_vendorId: { userId: user.userId, vendorId } },
    });
    if (existing) {
      await this.prisma.vendorShortlist.delete({ where: { id: existing.id } });
      return { shortlisted: false };
    }
    await this.prisma.vendorShortlist.create({
      data: { userId: user.userId, vendorId },
    });
    return { shortlisted: true };
  }

  async myShortlist(user: AuthenticatedUser) {
    const rows = await this.prisma.vendorShortlist.findMany({
      where: { userId: user.userId },
    });
    const vendors = await this.prisma.vendorProfile.findMany({
      where: { id: { in: rows.map((r) => r.vendorId) }, status: 'LIVE' },
      include: { photos: { take: 1 }, reviews: { select: { rating: true } } },
    });
    return vendors.map((v) => this.card(v));
  }

  async adminQueue() {
    return this.prisma.vendorProfile.findMany({
      where: { status: { in: ['PENDING', 'DRAFT', 'REJECTED'] } },
      orderBy: { updatedAt: 'desc' },
      include: { user: { select: { phone: true, email: true, fullName: true } } },
    });
  }

  async adminDecide(id: string, status: VendorListingStatus, reviewNote?: string) {
    if (status !== 'LIVE' && status !== 'REJECTED') {
      throw new BadRequestException('Decision must be LIVE or REJECTED');
    }
    const vendor = await this.prisma.vendorProfile.update({
      where: { id },
      data: { status, reviewNote: reviewNote?.trim() || null },
    });
    await this.notify(
      vendor.userId,
      NotificationType.VENDOR_LISTING_REVIEW,
      status === 'LIVE' ? 'Listing approved' : 'Listing needs changes',
      reviewNote || (status === 'LIVE' ? 'Your listing is live.' : 'Please update your listing.'),
    );
    return vendor;
  }

  private card(vendor: any) {
    const ratings = (vendor.reviews || []).map((r: any) => r.rating);
    const avg = ratings.length
      ? Math.round((ratings.reduce((a: number, b: number) => a + b, 0) / ratings.length) * 10) / 10
      : null;
    return {
      id: vendor.id,
      brandName: vendor.brandName,
      city: vendor.city,
      category: vendor.category,
      startingPrice: vendor.startingPrice,
      status: vendor.status,
      coverUrl: vendor.photos?.[0]?.url || null,
      rating: avg,
      reviewCount: ratings.length,
    };
  }

  private async requireVendor(user: AuthenticatedUser) {
    if (user.role !== Role.VENDOR) throw new ForbiddenException('Vendor account required');
    const vendor = await this.prisma.vendorProfile.findUnique({ where: { userId: user.userId } });
    if (!vendor) throw new NotFoundException('Vendor profile not found');
    return vendor;
  }

  private async notify(userId: string, type: NotificationType, title: string, message: string) {
    await this.prisma.notification.create({
      data: { userId, type, title, message },
    }).catch(() => undefined);
  }
}
