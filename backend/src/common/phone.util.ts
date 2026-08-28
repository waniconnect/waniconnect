import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

export function normalizeCountryCodeDigits(code?: string | null): string {
	const digits = String(code || '91').replace(/\D/g, '');
	return digits || '91';
}

export function normalizePhoneDigits(value?: string | null): string {
	const digits = String(value || '').replace(/\D/g, '');
	return digits.replace(/^0+/, '') || digits;
}

export type CoercedPhoneParts = {
	countryCode: string;
	national: string;
	iso: string | null;
};

/** Strip pasted E.164 / redundant calling-code prefix before libphonenumber validation. */
export function coercePhoneParts(
	countryCode: string,
	nationalInput: string,
	countryIso?: string | null,
): CoercedPhoneParts {
	const raw = String(nationalInput || '').trim();
	let code = normalizeCountryCodeDigits(countryCode);
	let iso = countryIso?.trim() || null;

	if (raw.startsWith('+')) {
		const parsed = parsePhoneNumberFromString(raw);
		if (parsed?.isValid()) {
			return {
				countryCode: parsed.countryCallingCode,
				national: String(parsed.nationalNumber),
				iso: parsed.country || iso,
			};
		}
	}

	let national = normalizePhoneDigits(raw);
	if (!national) {
	 return { countryCode: code, national: '', iso };
	}

	if (national.startsWith(code) && national.length > code.length + 4) {
		const stripped = national.slice(code.length);
		const parsed = parsePhoneNumberFromString(
			`+${code}${stripped}`,
			(iso || undefined) as Parameters<typeof parsePhoneNumberFromString>[1],
		);
		if (parsed?.isValid() && parsed.countryCallingCode === code) {
			national = String(parsed.nationalNumber);
			iso = parsed.country || iso;
		}
	}

	if (iso) {
		const parsed = parsePhoneNumberFromString(
			national,
			iso as Parameters<typeof parsePhoneNumberFromString>[1],
		);
		if (parsed?.isValid() && parsed.countryCallingCode === code) {
			return {
				countryCode: parsed.countryCallingCode,
				national: String(parsed.nationalNumber),
				iso: parsed.country || iso,
			};
		}
	}

	return { countryCode: code, national, iso };
}

export function buildE164FromParts(
	countryCode: string,
	nationalNumber: string,
	countryIso?: string | null,
): string {
	const { countryCode: code, national, iso } = coercePhoneParts(
		countryCode,
		nationalNumber,
		countryIso,
	);
	if (!code || !national) {
		throw new Error('INVALID_PHONE');
	}

	const parsed = iso
		? parsePhoneNumberFromString(
			national,
			iso as Parameters<typeof parsePhoneNumberFromString>[1],
		)
		: parsePhoneNumberFromString(`+${code}${national}`);

	if (
		!parsed
		|| !parsed.isValid()
		|| parsed.countryCallingCode !== code
	) {
		throw new Error('INVALID_PHONE');
	}

	return parsed.number.slice(1);
}
