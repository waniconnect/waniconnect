const STORAGE_KEY = 'wani-chat-msg-cache-v2';
const LIST_STORAGE_KEY = 'wani-chat-list-cache-v1';
const MAX_CONVERSATIONS = 32;

export function readMessageCache() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function persistMessageCache(cache) {
  try {
    const keys = Object.keys(cache);
    if (keys.length <= MAX_CONVERSATIONS) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
      return;
    }
    const trimmed = Object.fromEntries(
      keys.slice(-MAX_CONVERSATIONS).map((key) => [key, cache[key]]),
    );
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore quota / private mode errors.
  }
}

export function readConversationCache() {
  try {
    const raw = sessionStorage.getItem(LIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistConversationCache(items) {
  try {
    sessionStorage.setItem(LIST_STORAGE_KEY, JSON.stringify(Array.isArray(items) ? items : []));
  } catch {
    // Ignore quota / private mode errors.
  }
}

export function clearChatCaches() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(LIST_STORAGE_KEY);
  } catch {
    // Ignore private mode errors.
  }
}
