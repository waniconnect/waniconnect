import {
  interestSenderKindFromRole,
  pickLatestInterestForProfile,
} from '../src/interactions/interaction-identity.util';

describe('interestSenderKindFromRole', () => {
  it('maps CREATOR to family and everyone else to candidate', () => {
    expect(interestSenderKindFromRole('CREATOR')).toBe('family');
    expect(interestSenderKindFromRole('CANDIDATE')).toBe('candidate');
    expect(interestSenderKindFromRole(null)).toBe('candidate');
  });
});

describe('pickLatestInterestForProfile', () => {
  const t1 = new Date('2026-01-01T10:00:00Z');
  const t2 = new Date('2026-01-02T10:00:00Z');

  it('picks the most recent interest from candidate or creator users', () => {
    const profile = { candidateUserId: 'cand-1', createdByUserId: 'cre-1' };
    const latest = pickLatestInterestForProfile(
      [
        { actorUserId: 'cre-1', updatedAt: t1 },
        { actorUserId: 'cand-1', updatedAt: t2 },
        { actorUserId: 'other', updatedAt: t2 },
      ],
      profile,
    );
    expect(latest?.actorUserId).toBe('cand-1');
  });

  it('returns null when no related actors sent interest', () => {
    expect(
      pickLatestInterestForProfile(
        [{ actorUserId: 'other', updatedAt: t1 }],
        { candidateUserId: 'cand-1', createdByUserId: 'cre-1' },
      ),
    ).toBeNull();
  });
});
