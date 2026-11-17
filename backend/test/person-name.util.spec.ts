import {
	assertPersonNamePair,
	isJunkIdenticalNamePair,
	isValidPersonNamePart,
	resolvePersonNameParts,
} from '../src/common/person-name.util';

describe('person-name.util', () => {
	it('accepts normal English first/last', () => {
		expect(isValidPersonNamePart('Aditi')).toBe(true);
		expect(isValidPersonNamePart('Malpure')).toBe(true);
		expect(
			resolvePersonNameParts({ firstName: 'Aditi', lastName: 'Malpure' }),
		).toEqual({
			firstName: 'Aditi',
			lastName: 'Malpure',
			fullName: 'Aditi Malpure',
		});
	});

	it('rejects single-letter parts', () => {
		expect(isValidPersonNamePart('P')).toBe(false);
		expect(isValidPersonNamePart('W')).toBe(false);
		expect(() =>
			assertPersonNamePair('P', 'Wani'),
		).toThrow(/at least 2 letters/i);
	});

	it('rejects Devanagari and digits', () => {
		expect(isValidPersonNamePart('विशाल')).toBe(false);
		expect(isValidPersonNamePart('Pushpapatkar09')).toBe(false);
	});

	it('rejects junk identical pairs like Yy Yy', () => {
		expect(isJunkIdenticalNamePair('Yy', 'Yy')).toBe(true);
		expect(() =>
			resolvePersonNameParts({ firstName: 'Yy', lastName: 'Yy' }),
		).toThrow(/invalid/i);
	});

	it('accepts hyphenated and apostrophe names', () => {
		expect(isValidPersonNamePart("O'Connor")).toBe(true);
		expect(isValidPersonNamePart('Anne-Marie')).toBe(true);
	});
});
