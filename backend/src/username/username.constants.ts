export const USERNAME_MIN_LENGTH = 5;
export const USERNAME_MAX_LENGTH = 20;

/** Generic miss for lookup — never distinguish hidden vs unknown. */
export const USERNAME_LOOKUP_MISS = 'Could not find that profile';

/** Shown on Save when the handle is reserved or already mapped to another profile. */
export const USERNAME_NOT_AVAILABLE = 'This username is not available';

export const USERNAME_FORMAT_ERROR =
	'Use 5–20 characters: start with a letter, then letters, numbers, dots, or underscores.';

/**
 * Handles that must never be claimable as a biodata username.
 * Keep lowercase. Lookup still treats these as a generic miss if somehow stored.
 */
export const RESERVED_USERNAMES = new Set([
	'admin',
	'support',
	'staff',
	'help',
	'about',
	'login',
	'signup',
	'settings',
	'search',
	'discover',
	'profile',
	'username',
	'wani',
	'waniconnect',
	'wani-connect',
	'official',
	'moderator',
	'security',
	'privacy',
	'contact',
	'root',
	'api',
]);
