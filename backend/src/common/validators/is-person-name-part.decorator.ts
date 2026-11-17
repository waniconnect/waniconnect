import {
	registerDecorator,
	ValidationArguments,
	ValidationOptions,
} from 'class-validator';
import {
	isJunkIdenticalNamePair,
	isValidPersonNamePart,
	PERSON_NAME_PART_MESSAGE,
	PERSON_NAME_PAIR_MESSAGE,
} from '../person-name.util';

/** Validates a single first/last name part (English, ≥2 letters). */
export function IsPersonNamePart(validationOptions?: ValidationOptions) {
	return (object: object, propertyName: string) => {
		registerDecorator({
			name: 'isPersonNamePart',
			target: object.constructor,
			propertyName,
			options: {
				message: PERSON_NAME_PART_MESSAGE,
				...validationOptions,
			},
			validator: {
				validate(value: unknown) {
					if (value === undefined || value === null || value === '') {
						return true; // presence handled by @ValidateIf
					}
					return isValidPersonNamePart(value);
				},
			},
		});
	};
}

/** When both first+last are present, reject junk identical pairs like Yy/Yy. */
export function IsPersonNamePairWith(
	otherProperty: string,
	validationOptions?: ValidationOptions,
) {
	return (object: object, propertyName: string) => {
		registerDecorator({
			name: 'isPersonNamePairWith',
			target: object.constructor,
			propertyName,
			constraints: [otherProperty],
			options: {
				message: PERSON_NAME_PAIR_MESSAGE,
				...validationOptions,
			},
			validator: {
				validate(value: unknown, args: ValidationArguments) {
					const other = (args.object as Record<string, unknown>)[
						args.constraints[0]
					];
					const first = String(value ?? '').trim();
					const last = String(other ?? '').trim();
					if (!first || !last) return true;
					return !isJunkIdenticalNamePair(first, last);
				},
			},
		});
	};
}
