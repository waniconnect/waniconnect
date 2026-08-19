import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { UsernameHandleKind } from '../prisma/client';
import { Role } from '../auth/roles.enum';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { discoverableProfileWhere } from '../search/discoverability.util';
import { getBlockedRelationshipProfileIds } from '../common/profile-block.util';
import {
	USERNAME_LOOKUP_MISS,
	USERNAME_NOT_AVAILABLE,
} from './username.constants';
import { getUsernameValidationError, normalizeUsernameInput } from './username.util';

type ManagedProfile = {
	id: string;
	username: string | null;
	usernameSearchable: boolean;
	createdByUserId: string;
	candidateUserId: string | null;
};

@Injectable()
export class UsernameService {
	constructor(private readonly prisma: PrismaService) {}

	async getMine(actor: AuthenticatedUser) {
		const profile = await this.requireManagedProfile(actor);
		return this.toMinePayload(profile);
	}

	async setMine(actor: AuthenticatedUser, rawUsername: string) {
		const profile = await this.requireManagedProfile(actor);
		this.assertCanEdit(profile, actor);

		const username = normalizeUsernameInput(rawUsername);
		const formatError = getUsernameValidationError(username);
		if (formatError) {
			if (formatError === USERNAME_NOT_AVAILABLE) {
				throw new ConflictException(USERNAME_NOT_AVAILABLE);
			}
			throw new BadRequestException(formatError);
		}

		if (profile.username === username) {
			return this.toMinePayload(profile);
		}

		const taken = await this.prisma.usernameHandle.findUnique({
			where: { username },
			select: { profileId: true, userId: true },
		});
		if (taken && taken.profileId !== profile.id) {
			throw new ConflictException(USERNAME_NOT_AVAILABLE);
		}

		try {
			await this.prisma.$transaction(async (tx) => {
				if (profile.username && profile.username !== username) {
					await tx.usernameHandle.deleteMany({
						where: { profileId: profile.id },
					});
				}

				await tx.usernameHandle.upsert({
					where: { username },
					create: {
						username,
						kind: UsernameHandleKind.PROFILE,
						profileId: profile.id,
					},
					update: {
						kind: UsernameHandleKind.PROFILE,
						profileId: profile.id,
						userId: null,
					},
				});

				await tx.profile.update({
					where: { id: profile.id },
					data: {
						username,
						usernameChangedAt: new Date(),
					},
				});
			});
		} catch (err: unknown) {
			const code = (err as { code?: string })?.code;
			if (code === 'P2002') {
				throw new ConflictException(USERNAME_NOT_AVAILABLE);
			}
			throw err;
		}

		return this.toMinePayload({
			...profile,
			username,
		});
	}

	async setSearchable(actor: AuthenticatedUser, usernameSearchable: boolean) {
		const profile = await this.requireManagedProfile(actor);
		this.assertCanEdit(profile, actor);

		await this.prisma.profile.update({
			where: { id: profile.id },
			data: { usernameSearchable },
		});

		return this.toMinePayload({
			...profile,
			usernameSearchable,
		});
	}

	/**
	 * Exact Discover lookup. Toggle off, unknown, blocked, hidden, or PERSON
	 * handles all return the same NotFound — never 403 "hidden".
	 */
	async lookup(actor: AuthenticatedUser, rawUsername: string) {
		const username = normalizeUsernameInput(rawUsername);
		if (!username || getUsernameValidationError(username)) {
			throw new NotFoundException(USERNAME_LOOKUP_MISS);
		}

		const ownProfile = await this.findManagedProfile(actor);
		const blockedIds = await getBlockedRelationshipProfileIds(this.prisma, actor.userId);
		const excludeIds = [
			...(ownProfile?.id ? [ownProfile.id] : []),
			...blockedIds,
		];

		const profile = await this.prisma.profile.findFirst({
			where: {
				AND: [
					{ username },
					{ usernameSearchable: true },
					{ verificationStatus: { not: 'REJECTED' } },
					discoverableProfileWhere(),
					{
						usernameHandle: {
							is: { kind: UsernameHandleKind.PROFILE },
						},
					},
					...(excludeIds.length > 0 ? [{ id: { notIn: excludeIds } }] : []),
				],
			},
			select: { id: true },
		});

		if (!profile) {
			throw new NotFoundException(USERNAME_LOOKUP_MISS);
		}

		return { profileId: profile.id };
	}

	private toMinePayload(profile: Pick<ManagedProfile, 'id' | 'username' | 'usernameSearchable'>) {
		return {
			profileId: profile.id,
			username: profile.username,
			usernameSearchable: profile.usernameSearchable,
		};
	}

	private async requireManagedProfile(actor: AuthenticatedUser): Promise<ManagedProfile> {
		const profile = await this.findManagedProfile(actor);
		if (!profile) {
			throw new NotFoundException('Profile not found');
		}
		return profile;
	}

	private async findManagedProfile(actor: AuthenticatedUser): Promise<ManagedProfile | null> {
		if (actor.role === Role.CANDIDATE) {
			return this.prisma.profile.findFirst({
				where: { candidateUserId: actor.userId },
				select: {
					id: true,
					username: true,
					usernameSearchable: true,
					createdByUserId: true,
					candidateUserId: true,
				},
			});
		}
		if (actor.role === Role.CREATOR) {
			return this.prisma.profile.findFirst({
				where: { createdByUserId: actor.userId },
				orderBy: { createdAt: 'desc' },
				select: {
					id: true,
					username: true,
					usernameSearchable: true,
					createdByUserId: true,
					candidateUserId: true,
				},
			});
		}
		return null;
	}

	private assertCanEdit(profile: ManagedProfile, actor: AuthenticatedUser): void {
		if (actor.role === Role.CREATOR && profile.createdByUserId === actor.userId) return;
		if (
			actor.role === Role.CANDIDATE &&
			profile.candidateUserId &&
			profile.candidateUserId === actor.userId
		) {
			return;
		}
		throw new ForbiddenException('You are not allowed to edit this profile');
	}
}
