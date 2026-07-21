import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFilterPresetDto } from './dto/create-filter-preset.dto';
import { UpdateFilterPresetDto } from './dto/update-filter-preset.dto';
import {
  fingerprintSearchFilters,
  isSearchFiltersEmpty,
  MAX_FILTER_PRESETS,
  sanitizeSearchFilters,
} from './filter-presets.util';

@Injectable()
export class FilterPresetsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(actor: AuthenticatedUser) {
    const rows = await this.prisma.searchFilterPreset.findMany({
      where: { userId: actor.userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        filters: true,
        fingerprint: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        filters: sanitizeSearchFilters(row.filters),
        fingerprint: row.fingerprint,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
      max: MAX_FILTER_PRESETS,
    };
  }

  async create(actor: AuthenticatedUser, dto: CreateFilterPresetDto) {
    const filters = sanitizeSearchFilters(dto.filters);
    if (isSearchFiltersEmpty(filters)) {
      throw new BadRequestException('Cannot save empty filters.');
    }

    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('Name is required.');
    }

    const fingerprint = fingerprintSearchFilters(filters);
    const existing = await this.prisma.searchFilterPreset.findUnique({
      where: {
        userId_fingerprint: {
          userId: actor.userId,
          fingerprint,
        },
      },
      select: { id: true, name: true },
    });
    if (existing) {
      throw new ConflictException(`Already saved as "${existing.name}".`);
    }

    const count = await this.prisma.searchFilterPreset.count({
      where: { userId: actor.userId },
    });
    if (count >= MAX_FILTER_PRESETS) {
      throw new BadRequestException(
        `You can save up to ${MAX_FILTER_PRESETS} filter sets. Delete one to save another.`,
      );
    }

    try {
      const created = await this.prisma.searchFilterPreset.create({
        data: {
          userId: actor.userId,
          name,
          filters: filters as unknown as Prisma.InputJsonValue,
          fingerprint,
        },
        select: {
          id: true,
          name: true,
          filters: true,
          fingerprint: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return {
        id: created.id,
        name: created.name,
        filters: sanitizeSearchFilters(created.filters),
        fingerprint: created.fingerprint,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      };
    } catch (err: unknown) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictException('This filter set is already saved.');
      }
      throw err;
    }
  }

  async rename(actor: AuthenticatedUser, id: string, dto: UpdateFilterPresetDto) {
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('Name is required.');
    }

    const existing = await this.prisma.searchFilterPreset.findFirst({
      where: { id, userId: actor.userId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Saved filter not found.');
    }

    const updated = await this.prisma.searchFilterPreset.update({
      where: { id },
      data: { name },
      select: {
        id: true,
        name: true,
        filters: true,
        fingerprint: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      filters: sanitizeSearchFilters(updated.filters),
      fingerprint: updated.fingerprint,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  async remove(actor: AuthenticatedUser, id: string) {
    const existing = await this.prisma.searchFilterPreset.findFirst({
      where: { id, userId: actor.userId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Saved filter not found.');
    }

    await this.prisma.searchFilterPreset.delete({ where: { id } });
    return { ok: true };
  }
}
