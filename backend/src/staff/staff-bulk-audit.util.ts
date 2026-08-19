export const STAFF_BULK_SIGNUP_ACTION = 'STAFF_BULK_SIGNUP';

type BulkInput = Record<string, unknown> | null | undefined;
type BulkResultRow = {
  index?: number;
  status?: string;
  creatorUserId?: string;
  candidateUserId?: string;
  profileId?: string;
  error?: string;
};
type BulkOutcome = {
  total?: number;
  created?: number;
  failed?: number;
  results?: BulkResultRow[];
};

function trimText(value: unknown): string | null {
  const text = String(value || '').trim();
  return text || null;
}

/**
 * Audit payload for a staff bulk-signup batch.
 * Never include passwords or invite tokens.
 */
export function summarizeStaffBulkSignup(items: BulkInput[] | unknown, outcome: BulkOutcome | unknown) {
  const sourceItems = Array.isArray(items) ? items : [];
  const results = Array.isArray((outcome as BulkOutcome)?.results)
    ? ((outcome as BulkOutcome).results as BulkResultRow[])
    : [];
  const typedOutcome = (outcome || {}) as BulkOutcome;

  const rows = results.map((row, fallbackIndex) => {
    const index = Number.isInteger(row?.index) ? Number(row.index) : fallbackIndex;
    const input = (sourceItems[index] || {}) as Record<string, unknown>;
    return {
      index,
      status: row?.status === 'created' ? 'created' : 'failed',
      profileFor: trimText(input.profileFor),
      candidateName: trimText(input.name),
      candidateEmail: trimText(input.email),
      candidatePhone: trimText(input.phone),
      creatorName: trimText(input.creatorName),
      creatorEmail: trimText(input.creatorEmail),
      creatorPhone: trimText(input.creatorPhone),
      creatorUserId: trimText(row?.creatorUserId),
      candidateUserId: trimText(row?.candidateUserId),
      profileId: trimText(row?.profileId),
      error: row?.status === 'created' ? null : trimText(row?.error),
    };
  });

  return {
    total: Number(typedOutcome.total) || sourceItems.length,
    created: Number(typedOutcome.created) || rows.filter((row) => row.status === 'created').length,
    failed: Number(typedOutcome.failed) || rows.filter((row) => row.status !== 'created').length,
    rows,
  };
}
