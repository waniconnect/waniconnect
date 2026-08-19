import {
	RESERVED_USERNAMES,
	USERNAME_FORMAT_ERROR,
	USERNAME_MAX_LENGTH,
	USERNAME_MIN_LENGTH,
	USERNAME_NOT_AVAILABLE,
} from './username.constants';

/** Trim, strip a leading @, lowercase. */
export function normalizeUsernameInput(raw: unknown): string {
	return String(raw || '')
		.trim()
		.replace(/^@+/, '')
		.toLowerCase();
}

/**
 * Returns an error message or null if valid.
 * Reserved names use the same copy as a taken handle (checked on Save, not while typing).
 */
export function getUsernameValidationError(normalized: string): string | null {
	if (
		normalized.length < USERNAME_MIN_LENGTH ||
		normalized.length > USERNAME_MAX_LENGTH
	) {
		return USERNAME_FORMAT_ERROR;
	}
	if (!/^[a-z][a-z0-9._]*$/.test(normalized)) {
		return USERNAME_FORMAT_ERROR;
	}
	if (normalized.endsWith('.') || normalized.endsWith('_')) {
		return USERNAME_FORMAT_ERROR;
	}
	if (normalized.includes('..') || normalized.includes('__')) {
		return USERNAME_FORMAT_ERROR;
	}
	if (normalized.includes('~')) {
		return USERNAME_FORMAT_ERROR;
	}
	if (RESERVED_USERNAMES.has(normalized)) {
		return USERNAME_NOT_AVAILABLE;
	}
	return null;
}
