import {
	getUsernameValidationError,
	normalizeUsernameInput,
} from '../src/username/username.util';
import { USERNAME_FORMAT_ERROR, USERNAME_NOT_AVAILABLE } from '../src/username/username.constants';

describe('normalizeUsernameInput', () => {
	it('trims, strips @, and lowercases', () => {
		expect(normalizeUsernameInput('  @PriyaWani  ')).toBe('priyawani');
	});
});

describe('getUsernameValidationError', () => {
	it('accepts a valid handle', () => {
		expect(getUsernameValidationError('priyawani')).toBeNull();
		expect(getUsernameValidationError('priya.wani')).toBeNull();
		expect(getUsernameValidationError('priya_wani98')).toBeNull();
	});

	it('rejects short, reserved, and invalid format', () => {
		expect(getUsernameValidationError('ab')).toBe(USERNAME_FORMAT_ERROR);
		expect(getUsernameValidationError('1priya')).toBe(USERNAME_FORMAT_ERROR);
		expect(getUsernameValidationError('priya..wani')).toBe(USERNAME_FORMAT_ERROR);
		expect(getUsernameValidationError('priya~wani')).toBe(USERNAME_FORMAT_ERROR);
		expect(getUsernameValidationError('admin')).toBe(USERNAME_NOT_AVAILABLE);
		expect(getUsernameValidationError('waniconnect')).toBe(USERNAME_NOT_AVAILABLE);
	});
});
