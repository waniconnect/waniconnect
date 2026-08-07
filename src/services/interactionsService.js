import api from './api';

/** Fired after INTEREST / SHORTLIST / SKIP / etc. so Matches can refresh without remount. */
export const INTERACTIONS_CHANGED_EVENT = 'wani:interactions-changed';

export function notifyInteractionsChanged(detail = {}) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(INTERACTIONS_CHANGED_EVENT, { detail }));
  } catch {
    // ignore
  }
}

export async function getProfileInteractionStatus(profileId) {
  const res = await api.get(`/interactions/profile/${profileId}`);
  return res.data;
}

export async function setProfileInteraction(profileId, type, active) {
  const res = await api.patch(`/interactions/profile/${profileId}`, { type, active });
  notifyInteractionsChanged({ profileId, type, active, result: res.data });
  return res.data;
}

export async function getPendingInterests() {
  const res = await api.get('/interactions/pending');
  return res.data;
}

export async function getMyMatches() {
  const res = await api.get('/interactions/matches');
  return res.data;
}
