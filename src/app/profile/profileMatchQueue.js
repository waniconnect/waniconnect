/**
 * Phase 6 — PWA next-match queue.
 * Prefer Home/Search `location.state.matchQueue`; fall back to similar profiles
 * so pull-up / Next match still appears when the viewer opened a deep link.
 */

export function normalizeMatchQueue(list, {
  idKeys = ['id', 'profileId'],
  nameKeys = ['name', 'fullName'],
} = {}) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    let id = '';
    for (const key of idKeys) {
      if (item[key]) {
        id = String(item[key]);
        break;
      }
    }
    if (!id || seen.has(id)) continue;
    seen.add(id);
    let name = '';
    for (const key of nameKeys) {
      if (item[key]) {
        name = String(item[key]);
        break;
      }
    }
    out.push({ id, name });
  }
  return out;
}

export function resolveNextMatch(queue, currentProfileId) {
  if (!Array.isArray(queue) || queue.length < 2 || !currentProfileId) return null;
  const current = String(currentProfileId);
  const idx = queue.findIndex((entry) => String(entry?.id) === current);
  if (idx === -1) return null;
  if (idx >= queue.length - 1) return null;
  return queue[idx + 1] || null;
}

export function resolvePreviousMatch(queue, currentProfileId) {
  if (!Array.isArray(queue) || queue.length < 2 || !currentProfileId) return null;
  const current = String(currentProfileId);
  const idx = queue.findIndex((entry) => String(entry?.id) === current);
  if (idx <= 0) return null;
  return queue[idx - 1] || null;
}

function packQueueResult(queue, source, currentId) {
  return {
    queue,
    source,
    next: resolveNextMatch(queue, currentId),
    previous: resolvePreviousMatch(queue, currentId),
  };
}

/**
 * Nav queue wins when it still has a next entry; otherwise build from similars.
 */
export function resolveEffectiveMatchQueue({
  navQueue,
  navSource,
  currentId,
  currentName,
  similarProfiles = [],
} = {}) {
  const fromNav = normalizeMatchQueue(navQueue);
  if (resolveNextMatch(fromNav, currentId) || resolvePreviousMatch(fromNav, currentId)) {
    return packQueueResult(fromNav, navSource || 'nav', currentId);
  }

  const fromSimilar = normalizeMatchQueue([
    { id: currentId, name: currentName },
    ...similarProfiles,
  ]);
  if (resolveNextMatch(fromSimilar, currentId) || resolvePreviousMatch(fromSimilar, currentId)) {
    return packQueueResult(fromSimilar, 'similar', currentId);
  }

  return packQueueResult(
    fromNav.length > 1 ? fromNav : fromSimilar,
    fromNav.length > 1 ? (navSource || 'nav') : 'similar',
    currentId,
  );
}

export function buildProfileNavState({
  profileId,
  matchQueue,
  matchQueueSource,
  preserve = null,
} = {}) {
  const next = {
    ...(preserve && typeof preserve === 'object' ? preserve : {}),
    profileId,
  };
  const queue = normalizeMatchQueue(matchQueue);
  if (queue.length > 1) {
    next.matchQueue = queue;
    if (matchQueueSource) next.matchQueueSource = matchQueueSource;
  } else {
    delete next.matchQueue;
    delete next.matchQueueSource;
  }
  return next;
}
