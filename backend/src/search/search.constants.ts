export const SEARCH_SORT_VALUES = [
	'compatibility_desc',
	'compatibility_asc',
	'age_asc',
	'age_desc',
	'name_asc',
	'name_desc',
] as const;

export const SEARCH_CITY_VALUES = [
	'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Pune',
	'Kolkata', 'Ahmedabad', 'Jaipur', 'Surat', 'Nagpur', 'Nashik',
] as const;

export const SEARCH_COUNTRY_VALUES = [
	'India', 'United States', 'United Kingdom', 'Canada', 'Australia',
	'United Arab Emirates', 'Singapore', 'Germany', 'New Zealand', 'Ireland',
	'France', 'Netherlands', 'Switzerland', 'Japan', 'Qatar', 'Saudi Arabia',
	'Other',
] as const;

export const MARITAL_STATUS_VALUES = [
	'Never Married',
	'Divorced',
	'Widowed',
	'Separated',
	'Nominal Divorce',
] as const;

export const GOTRA_VALUES = ['Khaalap', 'Kaashyap', 'Gahilam', 'Gautam', 'Mandav', 'Lokaksha'] as const;

export const KULDEVI_VALUES = [
	'Shri Sulai',
	'Shri Annapurna',
	'Shri Jogeshwari',
	'Shri Ashapuri',
	'Shri Manumata',
	'Shri Sarja-Barja',
	'Shri Dhanai Punai',
	'Shri Khambika',
	'Shri Bhawani',
	'Shri Ekvira',
	'Shri Pedkai',
	'Shri Mhalsa',
	'Shri Mathamba',
	'Shri Laxmi',
	'Shri Kanubai',
	'Shri Ranubai',
] as const;

export const MOTHER_TONGUE_VALUES = [
	'Marathi', 'Hindi', 'English', 'Gujarati', 'Punjabi', 'Bengali',
	'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Odia', 'Other',
] as const;

export const MANGLIK_VALUES = ['Yes', 'No', 'Partial', 'Do not know'] as const;

export const COMPLEXION_VALUES = ['Very Fair', 'Fair', 'Wheatish', 'Olive', 'Dusky'] as const;

export const BLOOD_GROUP_VALUES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

export const EDUCATION_LEVEL_VALUES = [
	'10th (SSC)', '12th (HSC)', 'Diploma',
	"Bachelor's (Pursuing)", "Bachelor's (Completed)",
	"Master's (Pursuing)", "Master's (Completed)",
	'PhD (Pursuing)', 'PhD (Completed)',
	'Professional (CA / CS / MBBS / LLB / B.Ed)', 'Other',
] as const;

export const EMPLOYMENT_STATUS_VALUES = ['Employed', 'Business Owner', 'Self-Employed', 'Student', 'Not Working'] as const;

export const WORK_TYPE_VALUES = ['Work from Office', 'Hybrid', 'Work from Home / Remote'] as const;

export const SEARCH_INCOME_RANGE_VALUES = ['Below Rs5L', 'Rs5L-Rs10L', 'Rs10L-Rs20L', 'Rs20L-Rs50L', 'Rs50L+', 'No preference'] as const;

export const DIET_VALUES = ['Vegetarian', 'Non-Veg', 'Eggetarian'] as const;

export const SMOKING_VALUES = ['Non-Smoker', 'Occasionally', 'Regular Smoker'] as const;

export const DRINKING_VALUES = ['Non-Drinker', 'Occasionally', 'Regular Drinker'] as const;

export const EXERCISE_VALUES = ['Never', 'Sometimes', 'Regularly'] as const;

export const PRESET_HOBBY_VALUES = [
	'Reading', 'Cooking', 'Travelling', 'Music', 'Sports', 'Gardening',
	'Fitness / Gym', 'Photography', 'Painting / Art', 'Movies', 'Gaming',
	'Social Work', 'Writing', 'Dancing', 'Yoga / Meditation', 'Hiking / Trekking',
	'Cycling', 'Swimming', 'Baking', 'DIY / Crafts', 'Bird Watching', 'Astronomy',
	'Camping', 'Theatre / Drama', 'Pottery', 'Podcasts / Audiobooks', 'Chess',
	'Calligraphy', 'Volunteering', 'Fashion / Shopping', 'Watching Documentaries',
	'Singing', 'Playing Instruments', 'Blogging', 'Tech / Gadgets', 'Car / Bike Riding',
	'Poetry', 'Board Games', 'Animation / Design', 'Vlogging', 'Cooking Experiments',
	'Interior Decor', 'Community Events', 'Pet Care', 'Collecting', 'Meditation Retreats',
] as const;

export const FAMILY_TYPE_VALUES = ['Nuclear', 'Joint', 'Extended'] as const;

export function normalizeAllowedValue<T extends readonly string[]>(
	value: string | undefined,
	allowed: T,
): T[number] | undefined {
	if (!value) {
		return undefined;
	}

	const normalized = value.trim().toLowerCase();
	return allowed.find((item) => item.toLowerCase() === normalized);
}

export function parseCsvAllowed<T extends readonly string[]>(value: string | undefined, allowed: T): T[number][] {
	if (!value) {
		return [];
	}

	const allowedMap = new Map(allowed.map((item) => [item.toLowerCase(), item] as const));
	const results: T[number][] = [];

	for (const raw of value.split(',')) {
		const normalized = raw.trim().toLowerCase();
		if (!normalized) {
			continue;
		}

		const match = allowedMap.get(normalized);
		if (match && !results.includes(match)) {
			results.push(match);
		}
	}

	return results;
}
