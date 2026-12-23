import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role, WeddingItemKind, WeddingSide } from '../prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import {
  RETIRED_SEED_TITLES,
  STANDARD_PREP,
  TemplateItem,
  VENDOR_CATEGORIES,
  WEDDING_LISTS_VERSION,
  WEDDING_PROGRAMS,
  WeddingSideKey,
} from './wedding-templates';

function checklistSeed(planId: string, programId: string | null, item: TemplateItem, index: number) {
  return {
    planId,
    programId,
    kind: item.kind as WeddingItemKind,
    titleEn: item.titleEn,
    titleMr: item.titleMr,
    sectionEn: item.sectionEn || null,
    sectionMr: item.sectionMr || null,
    quantity: item.quantity || null,
    sortOrder: index + 1,
  };
}

@Injectable()
export class WeddingService {
  constructor(private readonly prisma: PrismaService) {}

  catalog() {
    return {
      programs: WEDDING_PROGRAMS.map((p) => ({
        key: p.key,
        sortOrder: p.sortOrder,
        nameEn: p.nameEn,
        nameMr: p.nameMr,
        hostEn: p.hostEn,
        hostMr: p.hostMr,
        sequenceEn: p.sequenceEn,
        sequenceMr: p.sequenceMr,
        optional: Boolean(p.optional),
      })),
      vendorCategories: VENDOR_CATEGORIES,
    };
  }

  async getPlan(user: AuthenticatedUser) {
    const profile = await this.resolveProfile(user);
    const plan = await this.prisma.weddingPlan.findUnique({
      where: { profileId: profile.id },
      include: this.planInclude(),
    });
    if (!plan) {
      return {
        started: false,
        inferredSide: this.inferSide(profile, user),
        profileId: profile.id,
        catalog: this.catalog(),
      };
    }
    const synced = await this.ensureLists(plan);
    return { started: true, catalog: this.catalog(), plan: this.serializePlan(synced) };
  }

  async startPlan(
    user: AuthenticatedUser,
    body: { side?: WeddingSideKey; weddingDate?: string; city?: string },
  ) {
    const profile = await this.resolveProfile(user);
    const existing = await this.prisma.weddingPlan.findUnique({
      where: { profileId: profile.id },
    });
    if (existing) return this.getPlan(user);

    const side = (body.side || this.inferSide(profile, user) || 'BRIDE') as WeddingSide;
    if (side !== 'GROOM' && side !== 'BRIDE') {
      throw new BadRequestException('Choose boy side or girl side.');
    }

    const plan = await this.prisma.weddingPlan.create({
      data: {
        profileId: profile.id,
        ownerUserId: user.userId,
        side,
        weddingDate: body.weddingDate ? new Date(body.weddingDate) : null,
        city: body.city?.trim() || profile.currentCity || null,
        listsVersion: WEDDING_LISTS_VERSION,
      },
    });

    for (const program of WEDDING_PROGRAMS) {
      const created = await this.prisma.weddingProgram.create({
        data: {
          planId: plan.id,
          key: program.key,
          sortOrder: program.sortOrder,
          hostLabel: side === 'BRIDE' ? program.hostEn : program.hostEn,
        },
      });
      const items = program.items[side] || [];
      if (items.length) {
        await this.prisma.weddingChecklistItem.createMany({
          data: items.map((item, index) => ({
            planId: plan.id,
            programId: created.id,
            kind: item.kind as WeddingItemKind,
            titleEn: item.titleEn,
            titleMr: item.titleMr,
            sectionEn: item.sectionEn || null,
            sectionMr: item.sectionMr || null,
            quantity: item.quantity || null,
            sortOrder: index + 1,
          })),
        });
      }
    }

    await this.prisma.weddingChecklistItem.createMany({
      data: STANDARD_PREP.map((item, index) => ({
        planId: plan.id,
        kind: 'STANDARD',
        titleEn: item.titleEn,
        titleMr: item.titleMr,
        sectionEn: item.sectionEn || null,
        sectionMr: item.sectionMr || null,
        quantity: item.quantity || null,
        sortOrder: index + 1,
      })),
    });

    return this.getPlan(user);
  }

  async updatePlan(
    user: AuthenticatedUser,
    body: { side?: WeddingSideKey; weddingDate?: string | null; city?: string; budgetTotal?: number | null },
  ) {
    const plan = await this.requirePlan(user);
    const nextSide = body.side === 'GROOM' || body.side === 'BRIDE' ? body.side : null;
    await this.prisma.weddingPlan.update({
      where: { id: plan.id },
      data: {
        ...(nextSide ? { side: nextSide } : {}),
        ...(body.weddingDate !== undefined
          ? { weddingDate: body.weddingDate ? new Date(body.weddingDate) : null }
          : {}),
        ...(body.city !== undefined ? { city: body.city?.trim() || null } : {}),
        ...(body.budgetTotal !== undefined ? { budgetTotal: body.budgetTotal } : {}),
      },
    });
    if (nextSide && nextSide !== plan.side) {
      await this.reseedSideItems(plan.id, nextSide);
    }
    return this.getPlan(user);
  }

  async updateProgram(
    user: AuthenticatedUser,
    programKey: string,
    body: {
      eventDate?: string | null;
      eventTime?: string | null;
      venue?: string | null;
      notes?: string | null;
      skipped?: boolean;
      sortOrder?: number;
    },
  ) {
    const plan = await this.requirePlan(user);
    const program = await this.prisma.weddingProgram.findUnique({
      where: { planId_key: { planId: plan.id, key: programKey } },
    });
    if (!program) throw new NotFoundException('Program not found');
    await this.prisma.weddingProgram.update({
      where: { id: program.id },
      data: {
        ...(body.eventDate !== undefined
          ? { eventDate: body.eventDate ? new Date(body.eventDate) : null }
          : {}),
        ...(body.eventTime !== undefined ? { eventTime: body.eventTime } : {}),
        ...(body.venue !== undefined ? { venue: body.venue } : {}),
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
        ...(typeof body.skipped === 'boolean' ? { skipped: body.skipped } : {}),
        ...(typeof body.sortOrder === 'number' ? { sortOrder: body.sortOrder } : {}),
      },
    });
    return this.getPlan(user);
  }

  async updateItem(
    user: AuthenticatedUser,
    itemId: string,
    body: { done?: boolean; hidden?: boolean; titleEn?: string; titleMr?: string; quantity?: string | null },
  ) {
    const plan = await this.requirePlan(user);
    const item = await this.prisma.weddingChecklistItem.findFirst({
      where: { id: itemId, planId: plan.id },
    });
    if (!item) throw new NotFoundException('Item not found');
    await this.prisma.weddingChecklistItem.update({
      where: { id: item.id },
      data: {
        ...(typeof body.done === 'boolean' ? { done: body.done } : {}),
        ...(typeof body.hidden === 'boolean' ? { hidden: body.hidden } : {}),
        ...(body.titleEn !== undefined ? { titleEn: String(body.titleEn).trim() || item.titleEn } : {}),
        ...(body.titleMr !== undefined ? { titleMr: String(body.titleMr).trim() || item.titleMr } : {}),
        ...(body.quantity !== undefined ? { quantity: body.quantity?.trim() || null } : {}),
      },
    });
    return this.getPlan(user);
  }

  async toggleItem(user: AuthenticatedUser, itemId: string, done?: boolean) {
    return this.updateItem(user, itemId, { done: typeof done === 'boolean' ? done : undefined });
  }

  async deleteItem(user: AuthenticatedUser, itemId: string) {
    const plan = await this.requirePlan(user);
    const item = await this.prisma.weddingChecklistItem.findFirst({
      where: { id: itemId, planId: plan.id },
    });
    if (!item) throw new NotFoundException('Item not found');
    await this.prisma.weddingChecklistItem.delete({ where: { id: item.id } });
    return this.getPlan(user);
  }

  async addItem(
    user: AuthenticatedUser,
    body: {
      programKey?: string;
      kind: WeddingItemKind;
      titleEn: string;
      titleMr?: string;
      quantity?: string;
      sectionEn?: string;
      sectionMr?: string;
    },
  ) {
    const plan = await this.requirePlan(user);
    let programId: string | null = null;
    if (body.programKey) {
      const program = await this.prisma.weddingProgram.findUnique({
        where: { planId_key: { planId: plan.id, key: body.programKey } },
      });
      if (!program) throw new NotFoundException('Program not found');
      programId = program.id;
    }
    const titleEn = String(body.titleEn || '').trim();
    if (!titleEn) throw new BadRequestException('Item title is required');
    await this.prisma.weddingChecklistItem.create({
      data: {
        planId: plan.id,
        programId,
        kind: body.kind || 'TASK',
        titleEn,
        titleMr: (body.titleMr || titleEn).trim(),
        sectionEn: body.sectionEn?.trim() || 'Added by family',
        sectionMr: body.sectionMr?.trim() || 'कुटुंबाने जोडले',
        quantity: body.quantity?.trim() || null,
        isCustom: true,
        sortOrder: 999,
      },
    });
    return this.getPlan(user);
  }

  async addGuest(user: AuthenticatedUser, body: { name: string; phone?: string; groupLabel?: string }) {
    const plan = await this.requirePlan(user);
    const name = String(body.name || '').trim();
    if (!name) throw new BadRequestException('Guest name is required');
    await this.prisma.weddingGuest.create({
      data: {
        planId: plan.id,
        name,
        phone: body.phone?.trim() || null,
        groupLabel: body.groupLabel?.trim() || null,
      },
    });
    return this.getPlan(user);
  }

  async toggleGuest(user: AuthenticatedUser, guestId: string) {
    const plan = await this.requirePlan(user);
    const guest = await this.prisma.weddingGuest.findFirst({
      where: { id: guestId, planId: plan.id },
    });
    if (!guest) throw new NotFoundException('Guest not found');
    await this.prisma.weddingGuest.update({
      where: { id: guest.id },
      data: { attending: !guest.attending },
    });
    return this.getPlan(user);
  }

  async addBudgetItem(
    user: AuthenticatedUser,
    body: { category: string; title: string; estimated?: number; actual?: number; paidBy?: string },
  ) {
    const plan = await this.requirePlan(user);
    const title = String(body.title || '').trim();
    if (!title) throw new BadRequestException('Budget title is required');
    await this.prisma.weddingBudgetItem.create({
      data: {
        planId: plan.id,
        category: String(body.category || 'Other').trim(),
        title,
        estimated: Number(body.estimated) || 0,
        actual: Number(body.actual) || 0,
        paidBy: body.paidBy?.trim() || null,
      },
    });
    return this.getPlan(user);
  }

  private planInclude() {
    return {
      programs: {
        orderBy: { sortOrder: 'asc' as const },
        include: { items: { orderBy: { sortOrder: 'asc' as const } } },
      },
      items: { where: { programId: null }, orderBy: { sortOrder: 'asc' as const } },
      guests: { orderBy: { createdAt: 'asc' as const } },
      budgetItems: { orderBy: { createdAt: 'asc' as const } },
    };
  }

  private serializePlan(plan: any) {
    const programMeta = Object.fromEntries(WEDDING_PROGRAMS.map((p) => [p.key, p]));
    const visibleItems = (items: any[]) => items.filter((item) => !item.hidden);
    const programs = plan.programs.map((program: any) => {
      const meta = programMeta[program.key];
      const items = visibleItems(program.items || []);
      return {
        ...program,
        nameEn: meta?.nameEn || program.key,
        nameMr: meta?.nameMr || program.key,
        hostEn: meta?.hostEn,
        hostMr: meta?.hostMr,
        sequenceEn: meta?.sequenceEn || [],
        sequenceMr: meta?.sequenceMr || [],
        optional: Boolean(meta?.optional),
        skipped: Boolean(program.skipped),
        items,
        doneCount: items.filter((i: any) => i.done).length,
        totalCount: items.length,
      };
    });
    const standard = visibleItems(plan.items || []);
    const allItems = [
      ...programs.flatMap((p: any) => p.items),
      ...standard,
    ];
    const nextProgram = programs.find((p: any) => !p.skipped && p.doneCount < p.totalCount) || programs.find((p: any) => !p.skipped) || programs[0] || null;
    return {
      ...plan,
      programs,
      standardItems: standard,
      guests: plan.guests,
      budgetItems: plan.budgetItems,
      progress: {
        done: allItems.filter((i) => i.done).length,
        total: allItems.length,
      },
      nextProgramKey: nextProgram?.key || null,
    };
  }

  private inferSide(profile: { candidateGender?: string | null; profileFor?: string | null }, user: AuthenticatedUser) {
    const gender = String(profile.candidateGender || '').toLowerCase();
    if (gender.startsWith('f')) return 'BRIDE';
    if (gender.startsWith('m')) return 'GROOM';
    const rel = String(profile.profileFor || '').toUpperCase();
    if (rel === 'DAUGHTER' || rel === 'SISTER') return 'BRIDE';
    if (rel === 'SON' || rel === 'BROTHER') return 'GROOM';
    if (user.role === Role.CANDIDATE) return null;
    return null;
  }

  private async resolveProfile(user: AuthenticatedUser) {
    if (user.role !== Role.CANDIDATE && user.role !== Role.CREATOR) {
      throw new ForbiddenException('Wedding planner is for families.');
    }
    const profile = user.role === Role.CANDIDATE
      ? await this.prisma.profile.findFirst({ where: { candidateUserId: user.userId } })
      : await this.prisma.profile.findFirst({
          where: { createdByUserId: user.userId },
          orderBy: { createdAt: 'desc' },
        });
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  private async ensureLists(plan: { id: string; side: WeddingSideKey; listsVersion?: number | null }) {
    if ((plan.listsVersion || 0) >= WEDDING_LISTS_VERSION) {
      return this.prisma.weddingPlan.findUniqueOrThrow({
        where: { id: plan.id },
        include: this.planInclude(),
      });
    }

    const side = plan.side;
    const existingPrograms = await this.prisma.weddingProgram.findMany({ where: { planId: plan.id } });
    const byKey = new Map(existingPrograms.map((program) => [program.key, program]));

    for (const template of WEDDING_PROGRAMS) {
      let program = byKey.get(template.key);
      if (!program) {
        program = await this.prisma.weddingProgram.create({
          data: {
            planId: plan.id,
            key: template.key,
            sortOrder: template.sortOrder,
            hostLabel: template.hostEn,
          },
        });
        byKey.set(template.key, program);
      } else if (program.sortOrder !== template.sortOrder) {
        await this.prisma.weddingProgram.update({
          where: { id: program.id },
          data: { sortOrder: template.sortOrder },
        });
      }

      await this.prisma.weddingChecklistItem.deleteMany({
        where: {
          programId: program.id,
          isCustom: false,
          titleEn: { in: RETIRED_SEED_TITLES },
        },
      });

      const current = await this.prisma.weddingChecklistItem.findMany({
        where: { programId: program.id },
      });
      const present = new Set(current.map((item) => `${item.kind}:${item.titleEn}`));
      const missing = (template.items[side] || []).filter((item) => !present.has(`${item.kind}:${item.titleEn}`));
      if (missing.length) {
        await this.prisma.weddingChecklistItem.createMany({
          data: missing.map((item, index) => checklistSeed(plan.id, program!.id, item, current.length + index)),
        });
      }

      for (const item of current) {
        const match = (template.items[side] || []).find((row) => row.kind === item.kind && row.titleEn === item.titleEn);
        if (!match) continue;
        if (item.sectionEn && item.quantity) continue;
        await this.prisma.weddingChecklistItem.update({
          where: { id: item.id },
          data: {
            sectionEn: item.sectionEn || match.sectionEn || null,
            sectionMr: item.sectionMr || match.sectionMr || null,
            quantity: item.quantity || match.quantity || null,
          },
        });
      }
    }

    const standard = await this.prisma.weddingChecklistItem.findMany({
      where: { planId: plan.id, programId: null },
    });
    const standardPresent = new Set(standard.map((item) => item.titleEn));
    const missingStandard = STANDARD_PREP.filter((item) => !standardPresent.has(item.titleEn));
    if (missingStandard.length) {
      await this.prisma.weddingChecklistItem.createMany({
        data: missingStandard.map((item, index) => checklistSeed(plan.id, null, item, standard.length + index)),
      });
    }

    await this.prisma.weddingPlan.update({
      where: { id: plan.id },
      data: { listsVersion: WEDDING_LISTS_VERSION },
    });

    return this.prisma.weddingPlan.findUniqueOrThrow({
      where: { id: plan.id },
      include: this.planInclude(),
    });
  }

  private async reseedSideItems(planId: string, side: WeddingSideKey) {
    await this.prisma.weddingPlan.update({
      where: { id: planId },
      data: { listsVersion: 0 },
    });
    const programs = await this.prisma.weddingProgram.findMany({ where: { planId } });
    for (const program of programs) {
      await this.prisma.weddingChecklistItem.deleteMany({
        where: { programId: program.id, isCustom: false },
      });
    }
    const plan = await this.prisma.weddingPlan.findUniqueOrThrow({ where: { id: planId } });
    await this.ensureLists({ ...plan, side, listsVersion: 0 });
  }

  private async requirePlan(user: AuthenticatedUser) {
    const profile = await this.resolveProfile(user);
    const plan = await this.prisma.weddingPlan.findUnique({ where: { profileId: profile.id } });
    if (!plan) throw new BadRequestException('Start the wedding plan first.');
    return plan;
  }
}
