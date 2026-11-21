import {
	areParentsCompleteForFamily,
	hasUsableParentMobile,
	isParentDetailsComplete,
} from '../src/profile/profile-family-complete.util';

describe('profile-family-complete.util', () => {
	it('requires a usable mobile for living parents', () => {
		expect(hasUsableParentMobile('9028531758')).toBe(true);
		expect(hasUsableParentMobile('+91 90285 31758')).toBe(true);
		expect(hasUsableParentMobile('12345')).toBe(false);
		expect(isParentDetailsComplete({ name: 'Ram', mobile: '', isDeceased: false })).toBe(false);
		expect(isParentDetailsComplete({ name: 'Ram', mobile: '9028531758', isDeceased: false })).toBe(true);
	});

	it('waives mobile when parent is deceased but still requires name', () => {
		expect(isParentDetailsComplete({ name: '', mobile: '', isDeceased: true })).toBe(false);
		expect(isParentDetailsComplete({ name: 'Ram', mobile: '', isDeceased: true })).toBe(true);
	});

	it('requires both parents for family completion', () => {
		expect(
			areParentsCompleteForFamily({
				fatherName: 'Ram',
				fatherMobile: '9028531758',
				motherName: '',
				motherMobile: '9921323677',
			}),
		).toBe(false);

		expect(
			areParentsCompleteForFamily({
				fatherName: 'Ram',
				fatherMobile: '9028531758',
				motherName: 'Sita',
				motherMobile: '9921323677',
			}),
		).toBe(true);

		expect(
			areParentsCompleteForFamily({
				fatherName: 'Ram',
				fatherIsDeceased: true,
				motherName: 'Sita',
				motherMobile: '9921323677',
			}),
		).toBe(true);
	});
});
