import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	NotFoundException,
} from '@nestjs/common';
import { Role } from '../src/auth/roles.enum';
import { USERNAME_LOOKUP_MISS, USERNAME_NOT_AVAILABLE } from '../src/username/username.constants';
import { UsernameService } from '../src/username/username.service';

const CANDIDATE = { userId: 'user-c', role: Role.CANDIDATE };
const CREATOR = { userId: 'user-cr', role: Role.CREATOR };

const OWN_PROFILE = {
	id: 'profile-own',
	username: null as string | null,
	usernameSearchable: true,
	createdByUserId: 'user-cr',
	candidateUserId: 'user-c',
};

function makePrisma(overrides: {
	managedProfile?: typeof OWN_PROFILE | null;
	takenHandle?: { profileId: string | null; userId: string | null } | null;
	lookupProfile?: { id: string } | null;
	blockedIds?: string[];
} = {}) {
	const managedProfile = overrides.managedProfile === undefined
		? OWN_PROFILE
		: overrides.managedProfile;
	const tx = {
		usernameHandle: {
			deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
			upsert: jest.fn().mockResolvedValue({}),
		},
		profile: {
			update: jest.fn().mockResolvedValue({}),
		},
	};
	return {
		profile: {
			findFirst: jest.fn(async (args: { where?: { username?: string } } = {}) => {
				if (args?.where && 'username' in (args.where as object)) {
					return overrides.lookupProfile ?? null;
				}
				const andList = (args?.where as { AND?: Array<{ username?: string }> } | undefined)?.AND;
				if (andList?.some((part) => part && 'username' in part)) {
					return overrides.lookupProfile ?? null;
				}
				return managedProfile;
			}),
			findMany: jest.fn().mockResolvedValue(managedProfile ? [{ id: managedProfile.id }] : []),
			update: jest.fn().mockResolvedValue({}),
		},
		usernameHandle: {
			findUnique: jest.fn().mockResolvedValue(overrides.takenHandle ?? null),
		},
		profileBlock: {
			findMany: jest.fn().mockResolvedValue(
				(overrides.blockedIds || []).map((blockedProfileId) => ({ blockedProfileId })),
			),
		},
		$transaction: jest.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
	} as any;
}

describe('UsernameService', () => {
	it('returns 409 when another profile already has the username', async () => {
		const prisma = makePrisma({
			takenHandle: { profileId: 'profile-other', userId: null },
		});
		const service = new UsernameService(prisma);

		await expect(service.setMine(CANDIDATE, 'priyawani')).rejects.toEqual(
			expect.objectContaining({
				message: USERNAME_NOT_AVAILABLE,
			}),
		);
		await expect(service.setMine(CANDIDATE, 'priyawani')).rejects.toBeInstanceOf(ConflictException);
		expect(prisma.$transaction).not.toHaveBeenCalled();
	});

	it('rejects invalid format on save without hitting uniqueness', async () => {
		const prisma = makePrisma();
		const service = new UsernameService(prisma);

		await expect(service.setMine(CANDIDATE, 'ab')).rejects.toBeInstanceOf(BadRequestException);
		expect(prisma.usernameHandle.findUnique).not.toHaveBeenCalled();
	});

	it('saves a unique username on the managed profile', async () => {
		const prisma = makePrisma();
		const service = new UsernameService(prisma);

		const result = await service.setMine(CANDIDATE, '@PriyaWani');
		expect(result).toEqual({
			profileId: 'profile-own',
			username: 'priyawani',
			usernameSearchable: true,
		});
		expect(prisma.$transaction).toHaveBeenCalled();
	});

	it('returns the same generic miss when lookup finds nothing (toggle off / unknown)', async () => {
		const prisma = makePrisma({ lookupProfile: null });
		const service = new UsernameService(prisma);

		await expect(service.lookup(CREATOR, 'priyawani')).rejects.toBeInstanceOf(NotFoundException);
		await expect(service.lookup(CREATOR, 'priyawani')).rejects.toHaveProperty(
			'message',
			USERNAME_LOOKUP_MISS,
		);
	});

	it('returns profileId when lookup hits a searchable profile', async () => {
		const prisma = makePrisma({
			managedProfile: { ...OWN_PROFILE, id: 'viewer-profile' },
			lookupProfile: { id: 'profile-target' },
		});
		const service = new UsernameService(prisma);

		await expect(service.lookup(CREATOR, 'priyawani')).resolves.toEqual({
			profileId: 'profile-target',
		});
	});

	it('forbids save when the loaded profile is not owned by the actor', async () => {
		const prisma = makePrisma({
			managedProfile: {
				...OWN_PROFILE,
				createdByUserId: 'someone-else',
				candidateUserId: 'also-else',
			},
		});
		const service = new UsernameService(prisma);

		await expect(service.setMine(CREATOR, 'priyawani')).rejects.toBeInstanceOf(ForbiddenException);
	});

	it('updates the searchable toggle on the managed profile', async () => {
		const prisma = makePrisma();
		const service = new UsernameService(prisma);

		const result = await service.setSearchable(CANDIDATE, false);
		expect(prisma.profile.update).toHaveBeenCalledWith({
			where: { id: 'profile-own' },
			data: { usernameSearchable: false },
		});
		expect(result.usernameSearchable).toBe(false);
	});
});
