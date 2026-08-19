import {
  STAFF_BULK_SIGNUP_ACTION,
  summarizeStaffBulkSignup,
} from '../src/staff/staff-bulk-audit.util';

describe('summarizeStaffBulkSignup', () => {
  it('keeps identifiers and drops secrets', () => {
    const summary = summarizeStaffBulkSignup(
      [
        {
          profileFor: 'Self',
          name: 'Asha',
          email: 'asha@example.com',
          phone: '9876543210',
          password: 'super-secret',
        },
      ],
      {
        total: 1,
        created: 1,
        failed: 0,
        results: [
          {
            index: 0,
            status: 'created',
            candidateUserId: 'u1',
            profileId: 'p1',
            inviteToken: 'must-not-leak',
            inviteUrl: 'https://example.test/invite/secret-token',
          },
        ],
      },
    );

    const serialized = JSON.stringify(summary);
    expect(serialized).not.toContain('super-secret');
    expect(serialized).not.toContain('must-not-leak');
    expect(serialized).not.toContain('https://example.test/invite/secret-token');
    expect(serialized).not.toContain('password');
    expect(serialized).not.toContain('inviteToken');
    expect(serialized).not.toContain('inviteUrl');
    expect(summary).toEqual({
      total: 1,
      created: 1,
      failed: 0,
      rows: [
        {
          index: 0,
          status: 'created',
          profileFor: 'Self',
          candidateName: 'Asha',
          candidateEmail: 'asha@example.com',
          candidatePhone: '9876543210',
          creatorName: null,
          creatorEmail: null,
          creatorPhone: null,
          creatorUserId: null,
          candidateUserId: 'u1',
          profileId: 'p1',
          error: null,
        },
      ],
    });
  });

  it('records failed rows without created IDs', () => {
    const summary = summarizeStaffBulkSignup(
      [{ profileFor: 'Son', creatorName: 'Ravi', password: 'hidden' }],
      {
        total: 1,
        created: 0,
        failed: 1,
        results: [{ index: 0, status: 'failed', error: 'Email already in use' }],
      },
    );

    expect(summary.created).toBe(0);
    expect(summary.failed).toBe(1);
    expect(summary.rows[0].error).toBe('Email already in use');
    expect(JSON.stringify(summary)).not.toContain('hidden');
  });
});

describe('STAFF_BULK_SIGNUP_ACTION', () => {
  it('uses a stable audit action name', () => {
    expect(STAFF_BULK_SIGNUP_ACTION).toBe('STAFF_BULK_SIGNUP');
  });
});
