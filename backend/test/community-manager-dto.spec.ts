import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
	AddTeamMemberDto,
	AssignReferralDto,
	BulkCrmStatusDto,
	RespondDecisionDto,
} from '../src/community-manager/dto/community-actions.dto';
import { ReferralListQueryDto } from '../src/community-manager/dto/referral-list-query.dto';

describe('community-manager DTO contracts', () => {
	it('rejects invalid team member payloads', async () => {
		const dto = plainToInstance(AddTeamMemberDto, {
			fullName: 'A',
			email: 'invalid',
			password: 'short',
			role: 'OWNER',
		});
		const errors = await validate(dto);
		expect(errors.length).toBeGreaterThan(0);
	});

	it('accepts valid team member payload', async () => {
		const dto = plainToInstance(AddTeamMemberDto, {
			fullName: 'Community Staff',
			email: 'staff@example.com',
			password: 'Password123',
			role: 'STAFF',
		});
		const errors = await validate(dto);
		expect(errors).toHaveLength(0);
	});

	it('enforces referral list query bounds', async () => {
		const dto = plainToInstance(ReferralListQueryDto, { page: 1, limit: 101 });
		const errors = await validate(dto);
		expect(errors.length).toBeGreaterThan(0);
	});

	it('enforces bulk CRM payload shape', async () => {
		const invalid = plainToInstance(BulkCrmStatusDto, { userIds: [], crmStatus: 'INVALID' });
		const invalidErrors = await validate(invalid);
		expect(invalidErrors.length).toBeGreaterThan(0);

		const valid = plainToInstance(BulkCrmStatusDto, {
			userIds: ['u1', 'u2'],
			crmStatus: 'CONTACTED',
		});
		const validErrors = await validate(valid);
		expect(validErrors).toHaveLength(0);
	});

	it('validates assignment due date and boolean decisions', async () => {
		const badAssign = plainToInstance(AssignReferralDto, {
			referredUserId: 'u1',
			assigneeUserId: 'u2',
			dueAt: 'not-a-date',
		});
		const badAssignErrors = await validate(badAssign);
		expect(badAssignErrors.length).toBeGreaterThan(0);

		const decision = plainToInstance(RespondDecisionDto, { approve: true });
		const decisionErrors = await validate(decision);
		expect(decisionErrors).toHaveLength(0);
	});
});
