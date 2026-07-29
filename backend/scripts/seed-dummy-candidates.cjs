/**
 * Seed fully-filled self-signup candidate profiles (no photos) for local/dev testing.
 *
 * Fills every Profile scalar field + related rows:
 * educations, employments/businesses, income sources, siblings, relatives, addresses.
 *
 * Usage:
 *   cd backend
 *   node scripts/seed-dummy-candidates.cjs --replace
 *
 * Options:
 *   --count=75
 *   --male-ratio=0.5
 *   --password=Dummy@12345
 *   --prefix=dummy
 *   --replace           Delete existing dummy users for this prefix, then re-seed
 *   --force             Allow seeding when dummy users already exist (without deleting)
 */
require('tsx/cjs');
require('dotenv').config();
const { Role, ProfileFor, SiblingType, RelativeCategory } = require('../src/generated/prisma/client');
const bcrypt = require('bcryptjs');
const { createPrismaClient } = require('./lib/create-prisma-client');

let prisma;
let pool;

const MALE_FIRST = [
  'Aarav', 'Vivaan', 'Aditya', 'Arjun', 'Sai', 'Reyansh', 'Krishna', 'Ishaan',
  'Shaurya', 'Atharv', 'Dhruv', 'Kabir', 'Rudra', 'Ayaan', 'Vihaan', 'Rohan',
  'Yash', 'Dev', 'Om', 'Harsh', 'Nikhil', 'Pranav', 'Rahul', 'Siddharth',
  'Aniket', 'Karan', 'Manish', 'Nilesh', 'Sagar', 'Tushar', 'Vivek', 'Amol',
  'Pratik', 'Soham', 'Tejas', 'Gaurav', 'Kunal', 'Akash', 'Ravi', 'Mihir',
];

const FEMALE_FIRST = [
  'Aadhya', 'Ananya', 'Diya', 'Ira', 'Kiara', 'Myra', 'Pari', 'Saanvi',
  'Aarohi', 'Anika', 'Isha', 'Kavya', 'Meera', 'Nora', 'Prisha', 'Riya',
  'Sara', 'Tara', 'Vanya', 'Zara', 'Neha', 'Pooja', 'Shruti', 'Sneha',
  'Priya', 'Kalyani', 'Rutuja', 'Swati', 'Tejal', 'Vaishnavi', 'Ashwini', 'Bhavana',
  'Deepali', 'Gauri', 'Jyoti', 'Komal', 'Lata', 'Madhuri', 'Nisha', 'Ojasvi',
];

const LAST_NAMES = [
  'Wani', 'Deshmukh', 'Patil', 'Joshi', 'Kulkarni', 'Sharma', 'Deshpande',
  'More', 'Jadhav', 'Chavan', 'Pawar', 'Bhosale', 'Gaikwad', 'Kadam',
  'Salunkhe', 'Nikam', 'Sawant', 'Rane', 'Gokhale', 'Pendse', 'Apte',
  'Bhat', 'Naik', 'Shetty', 'Nair', 'Iyer', 'Reddy', 'Mehta',
];

const LOCATIONS = [
  { city: 'Pune', state: 'Maharashtra', country: 'India', lat: 18.5204, lng: 73.8567 },
  { city: 'Mumbai', state: 'Maharashtra', country: 'India', lat: 19.0760, lng: 72.8777 },
  { city: 'Nagpur', state: 'Maharashtra', country: 'India', lat: 21.1458, lng: 79.0882 },
  { city: 'Nashik', state: 'Maharashtra', country: 'India', lat: 19.9975, lng: 73.7898 },
  { city: 'Aurangabad', state: 'Maharashtra', country: 'India', lat: 19.8762, lng: 75.3433 },
  { city: 'Kolhapur', state: 'Maharashtra', country: 'India', lat: 16.7050, lng: 74.2433 },
  { city: 'Thane', state: 'Maharashtra', country: 'India', lat: 19.2183, lng: 72.9781 },
  { city: 'Solapur', state: 'Maharashtra', country: 'India', lat: 17.6599, lng: 75.9064 },
  { city: 'Bengaluru', state: 'Karnataka', country: 'India', lat: 12.9716, lng: 77.5946 },
  { city: 'Hyderabad', state: 'Telangana', country: 'India', lat: 17.3850, lng: 78.4867 },
];

const COMMUNITIES = [
  'Ladshakhiya Wani', 'Lingayat Wani', 'Kathar Wani', 'Kanthahar Wani',
  'Vaishya Wani', 'Mitkari Wani', 'Chitode Wani',
];
const GOTRAS = ['Khaalap', 'Kaashyap', 'Gahilam', 'Gautam', 'Mandav', 'Lokaksha'];
const KULDEVI = [
  'Shri Sulai', 'Shri Annapurna', 'Shri Jogeshwari', 'Shri Ashapuri',
  'Shri Manumata', 'Shri Bhawani', 'Shri Ekvira', 'Shri Laxmi',
];
const MARITAL = ['Never Married', 'Divorced', 'Widowed', 'Separated'];
const MOTHER_TONGUES = ['Marathi', 'Hindi', 'English'];
const RELIGIOUS = ['Very Religious', 'Moderately Religious', 'Not Religious', 'Spiritual but not Religious'];
const MANGLIK = ['Yes', 'No', 'Partial', 'Do not know'];
const KUNDALI = ['Yes', 'No', 'Can arrange'];
const RASHI = [
  'Mesh (Aries)', 'Vrishabh (Taurus)', 'Mithun (Gemini)', 'Kark (Cancer)',
  'Simha (Leo)', 'Kanya (Virgo)', 'Tula (Libra)', 'Vrishchik (Scorpio)',
  'Dhanu (Sagittarius)', 'Makar (Capricorn)', 'Kumbh (Aquarius)', 'Meen (Pisces)',
];
const NAKSHATRA = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu',
  'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta',
  'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha',
  'Uttara Ashadha', 'Shravana', 'Dhanishtha', 'Shatabhisha', 'Purva Bhadrapada',
  'Uttara Bhadrapada', 'Revati',
];
const HEIGHTS_M = ["5'6\"", "5'7\"", "5'8\"", "5'9\"", "5'10\"", "5'11\"", "6'0\"", "6'1\"", "6'2\""];
const HEIGHTS_F = ["5'0\"", "5'1\"", "5'2\"", "5'3\"", "5'4\"", "5'5\"", "5'6\"", "5'7\"", "5'8\""];
const COMPLEXIONS = ['Very Fair', 'Fair', 'Wheatish', 'Olive', 'Dusky'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const DIETS = ['Vegetarian', 'Non-Veg', 'Eggetarian'];
const EXERCISE = ['Never', 'Sometimes', 'Regularly'];
const SMOKING = ['Non-Smoker', 'Occasionally', 'Regular Smoker'];
const DRINKING = ['Non-Drinker', 'Occasionally', 'Regular Drinker'];
const HOBBIES = [
  ['Reading', 'Travelling', 'Music'],
  ['Cooking', 'Fitness / Gym', 'Movies'],
  ['Cricket', 'Photography', 'Hiking / Trekking'],
  ['Yoga / Meditation', 'Gardening', 'Chess'],
  ['Dancing', 'Singing', 'Social Work'],
];
const CUISINES = [
  ['Maharashtrian', 'North Indian', 'Street Food'],
  ['South Indian', 'Italian', 'Chinese'],
  ['Punjabi', 'Gujarati', 'Desserts'],
];
const MUSIC = [
  ['Classical', 'Bollywood', 'Bhajans / Devotional'],
  ['Pop', 'Indie', 'Lo-fi'],
  ['Sufi', 'Ghazal', 'Folk'],
];
const SPORTS = [
  ['Cricket', 'Badminton', 'Gym / Fitness'],
  ['Running', 'Yoga', 'Swimming'],
  ['Football', 'Chess', 'Trekking'],
];
const LANGUAGES = [
  ['Marathi', 'Hindi', 'English'],
  ['Marathi', 'Hindi', 'English', 'Sanskrit'],
  ['Marathi', 'Hindi', 'English', 'Gujarati'],
];
const MOVIES = [
  ['Drama', 'Romance', 'Bollywood'],
  ['Comedy', 'Thriller', 'Web Series'],
  ['Biography', 'Historical', 'Documentary'],
];
const TRAVEL = [
  ['Mountains', 'Hill Stations', 'Heritage Places'],
  ['Beaches', 'Road Trips', 'Nature / Wildlife'],
  ['Pilgrimage Sites', 'Cultural Festivals', 'International Travel'],
];
const EXPECTATIONS = [
  ['Family-Oriented', 'Well educated', 'Caring & Supportive'],
  ['Career-Oriented', 'Modern', 'Open-Minded'],
  ['Traditional', 'Homely', 'Spiritual'],
  ['Graduate', 'Sociable', 'Independent'],
];
const EMPLOYMENT_STATUSES = ['Employed', 'Business Owner', 'Self-Employed', 'Student', 'Not Working'];
const WORK_TYPES = ['Work from Office', 'Hybrid', 'Work from Home / Remote'];
const WEEKDAYS = ['Monday', 'Sunday', 'Saturday'];
const OCCUPATIONS = [
  'Software Engineer', 'Teacher', 'Doctor', 'Chartered Accountant', 'Business Owner',
  'Bank Officer', 'Pharmacist', 'Architect', 'Civil Engineer', 'Nurse',
  'Marketing Manager', 'Government Employee', 'Advocate', 'Designer', 'Data Analyst',
];
const INCOMES = ['4 LPA', '6 LPA', '8 LPA', '10 LPA', '12 LPA', '15 LPA', '18 LPA', '22 LPA', '30 LPA'];
const FAMILY_TYPES = ['Nuclear', 'Joint', 'Extended'];
const NOT_WORKING = ['Looking for Work', 'Taking a Break', 'Homemaker', 'Health Reasons'];
const EDU_LEVELS = ["Bachelor's (Completed)", "Master's (Completed)", 'Professional (CA / CS / MBBS / LLB / B.Ed)'];
const DEGREE_TYPES = ['B.E.', 'B.Tech', 'B.Sc', 'B.Com', 'MBA', 'M.Tech', 'MCA', 'MBBS', 'CA'];
const FIELDS = ['Computer Science', 'Electronics', 'Commerce', 'Mechanical', 'Civil', 'Finance', 'Medicine', 'Arts'];
const COLLEGES = [
  'COEP Technological University', 'VIT Pune', 'PICT', 'Fergusson College',
  'Symbiosis', 'MIT WPU', 'IIT Bombay', 'NIT Nagpur',
];
const UNIVERSITIES = ['Savitribai Phule Pune University', 'Mumbai University', 'Nagpur University', 'Shivaji University'];
const EMPLOYER_TYPES = ['Private Sector', 'Government / PSU', 'MNC', 'NGO / Non-Profit'];
const COMPANIES = [
  'Tata Consultancy Services', 'Infosys', 'Persistent Systems', 'Bajaj Auto',
  'HDFC Bank', 'Wipro', 'Cognizant', 'Tech Mahindra', 'L&T', 'Accenture',
];
const BUSINESS_TYPES = ['Trading / Retail', 'Manufacturing', 'Services', 'Technology / IT', 'Food & Restaurant'];
const BUSINESS_NATURES = ['Wholesale Distribution', 'Software Products', 'Retail Store', 'Consulting', 'Restaurant Chain'];
const INCOME_SOURCES = ['Salary', 'Business', 'Rental', 'Agriculture', 'Investments'];
const ABOUTS = [
  'Simple, family-oriented, and career-focused. Looking for a compatible life partner who values culture and mutual respect.',
  'Enjoy travel, reading, and spending quality time with family. Believes in balance between tradition and modern life.',
  'Passionate about work, fitness, and meaningful conversations. Seeking someone kind, grounded, and growth-minded.',
  'Values honesty, education, and family values. Hopes to build a warm and supportive home together.',
  'Ambitious professionally yet rooted in culture. Loves music, festive gatherings, and weekend getaways.',
];

function parseArgs(argv) {
  const opts = {
    count: 75,
    maleRatio: 0.5,
    password: 'Dummy@12345',
    prefix: 'dummy',
    force: false,
    replace: false,
  };
  for (const arg of argv) {
    if (arg === '--force') opts.force = true;
    else if (arg === '--replace') opts.replace = true;
    else if (arg.startsWith('--count=')) opts.count = Math.max(1, parseInt(arg.slice(8), 10) || 75);
    else if (arg.startsWith('--male-ratio=')) opts.maleRatio = Math.min(1, Math.max(0, Number(arg.slice(13)) || 0.5));
    else if (arg.startsWith('--password=')) opts.password = arg.slice(11);
    else if (arg.startsWith('--prefix=')) opts.prefix = arg.slice(9).replace(/[^a-z0-9]/gi, '') || 'dummy';
  }
  return opts;
}

function pick(arr, i) {
  return arr[((i % arr.length) + arr.length) % arr.length];
}

function randomDob(gender, index) {
  const minAge = gender === 'Female' ? 18 : 21;
  const maxAge = gender === 'Female' ? 32 : 35;
  const age = minAge + (index % (maxAge - minAge + 1));
  const year = new Date().getFullYear() - age;
  const month = (index % 12) + 1;
  const day = (index % 27) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function birthTime(index) {
  const hour24 = 6 + (index % 14);
  const m = String((index * 7) % 60).padStart(2, '0');
  const period = hour24 >= 12 ? 'PM' : 'AM';
  let hour12 = hour24 % 12;
  if (hour12 === 0) hour12 = 12;
  return `${String(hour12).padStart(2, '0')}:${m} ${period}`;
}

/** 10-digit unique phone */
function phoneForIndex(base, index) {
  return `${base}${String(10000000 + index).slice(-8)}`;
}

function emailFilter(prefix) {
  return { startsWith: `${prefix}`, endsWith: '@waniconnect.test' };
}

async function deleteExistingDummyUsers(prefix) {
  const users = await prisma.user.findMany({
    where: { email: emailFilter(prefix) },
    select: { id: true, email: true },
  });
  if (!users.length) {
    console.log('No existing dummy users to replace.');
    return 0;
  }

  const userIds = users.map((u) => u.id);
  const profiles = await prisma.profile.findMany({
    where: {
      OR: [
        { createdByUserId: { in: userIds } },
        { candidateUserId: { in: userIds } },
      ],
    },
    select: { id: true },
  });
  const profileIds = profiles.map((p) => p.id);

  if (profileIds.length) {
    await prisma.profile.deleteMany({ where: { id: { in: profileIds } } });
  }
  await prisma.userSettings.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });

  console.log(`Removed ${users.length} existing dummy users and ${profileIds.length} profiles.`);
  return users.length;
}

function buildProfileScalars({
  i, gender, title, fullName, email, phone, dob, loc, nativeLoc, last, employmentStatus,
}) {
  const isEmployed = employmentStatus === 'Employed' || employmentStatus === 'Self-Employed';
  const isBusiness = employmentStatus === 'Business Owner';
  const isStudent = employmentStatus === 'Student';
  const isNotWorking = employmentStatus === 'Not Working';

  return {
    profileFor: ProfileFor.SELF,
    candidateTitle: title,
    candidateFullName: fullName,
    candidateEmail: email,
    candidatePhone: phone,
    candidatePhoneCountryCode: '91',
    candidatePhoneVerified: true,
    candidateGender: gender,
    candidateDateOfBirth: dob,
    isClaimed: true,

    community: pick(COMMUNITIES, i),
    maritalStatus: i % 12 === 0 ? pick(MARITAL, 1 + (i % 3)) : 'Never Married',
    gotra: pick(GOTRAS, i),
    gotraOther: null,
    kuldevi: pick(KULDEVI, i),
    motherTongue: pick(MOTHER_TONGUES, i),
    motherTongueOther: null,
    religiousPractice: pick(RELIGIOUS, i),
    nativePlace: nativeLoc.city,
    currentCity: loc.city,
    currentCityOther: null,
    currentState: loc.state,
    currentStateOther: null,
    currentCountry: loc.country,
    currentCountryOther: null,
    about: pick(ABOUTS, i),

    birthName: fullName.split(' ')[0],
    birthPlace: nativeLoc.city,
    birthTime: birthTime(i),
    birthLatitude: nativeLoc.lat,
    birthLongitude: nativeLoc.lng,
    birthTimezone: 'Asia/Kolkata',
    manglik: pick(MANGLIK, i),
    kundaliAvailable: pick(KUNDALI, i),
    rashi: pick(RASHI, i),
    nakshatra: pick(NAKSHATRA, i),

    complexion: pick(COMPLEXIONS, i),
    height: gender === 'Male' ? pick(HEIGHTS_M, i) : pick(HEIGHTS_F, i),
    bloodGroup: pick(BLOOD_GROUPS, i),
    disability: 'None',
    disabilityOther: null,
    diet: pick(DIETS, i),
    exercise: pick(EXERCISE, i),
    smoking: i % 7 === 0 ? 'Occasionally' : 'Non-Smoker',
    drinking: i % 5 === 0 ? 'Occasionally' : 'Non-Drinker',

    hobbies: pick(HOBBIES, i),
    favCuisine: pick(CUISINES, i),
    favCuisineOther: null,
    favMusic: pick(MUSIC, i),
    favMusicOther: null,
    favSports: pick(SPORTS, i),
    favSportsOther: null,
    languagesKnown: pick(LANGUAGES, i),
    languagesKnownOther: null,
    favMovies: pick(MOVIES, i),
    favMoviesOther: null,
    favTravel: pick(TRAVEL, i),
    favTravelOther: null,
    expectations: pick(EXPECTATIONS, i),
    expectationsOther: null,

    employmentStatus,
    workType: isEmployed ? pick(WORK_TYPES, i) : null,
    leaveDays: isEmployed ? pick(WEEKDAYS, i) : null,
    leaveDaysCustom: isEmployed && i % 4 === 0 ? ['Saturday', 'Sunday'] : [],
    occupation: isNotWorking ? null : pick(OCCUPATIONS, i),
    annualIncome: isEmployed || isBusiness ? pick(INCOMES, i) : null,
    annualIncomeCurrency: 'INR',
    workCity: isEmployed || isBusiness ? loc.city : null,
    workCityOther: null,
    workState: isEmployed || isBusiness ? loc.state : null,
    workStateOther: null,
    workCountry: isEmployed || isBusiness ? loc.country : null,
    workCountryOther: null,
    studentCourse: isStudent ? pick(['MBA', 'M.Tech', 'CA Final', 'MD'], i) : null,
    expectedYear: isStudent ? pick(['2026', '2027', '2028'], i) : null,
    notWorkingReason: isNotWorking ? pick(NOT_WORKING, i) : null,

    familyType: pick(FAMILY_TYPES, i),

    fatherTitle: 'Mr.',
    fatherName: `${pick(MALE_FIRST, i + 11)} ${last}`,
    fatherOccupation: pick(['Business', 'Retired', 'Farmer', 'Teacher', 'Government Employee'], i),
    fatherMobile: phoneForIndex(97, i + 1000),
    fatherCity: nativeLoc.city,

    motherTitle: 'Mrs.',
    motherName: `${pick(FEMALE_FIRST, i + 13)} ${last}`,
    motherOccupation: pick(['Homemaker', 'Teacher', 'Doctor', 'Business'], i),
    motherMobile: phoneForIndex(96, i + 2000),
    motherCity: nativeLoc.city,

    paternalGrandTitle: 'Shri.',
    paternalGrandName: `${pick(MALE_FIRST, i + 17)} ${last}`,
    paternalGrandOccupation: pick(['Retired', 'Farmer', 'Business'], i),
    paternalGrandMobile: phoneForIndex(95, i + 3000),
    paternalGrandCity: nativeLoc.city,
    paternalGrandIsDeceased: i % 8 === 0,

    paternalGrandmotherTitle: 'Smt.',
    paternalGrandmotherName: `${pick(FEMALE_FIRST, i + 19)} ${last}`,
    paternalGrandmotherOccupation: 'Homemaker',
    paternalGrandmotherMobile: phoneForIndex(94, i + 4000),
    paternalGrandmotherCity: nativeLoc.city,
    paternalGrandmotherIsDeceased: i % 9 === 0,

    maternalGrandTitle: 'Shri.',
    maternalGrandName: `${pick(MALE_FIRST, i + 23)} ${pick(LAST_NAMES, i + 7)}`,
    maternalGrandOccupation: pick(['Retired', 'Business', 'Farmer'], i + 1),
    maternalGrandMobile: phoneForIndex(93, i + 5000),
    maternalGrandCity: pick(LOCATIONS, i + 3).city,
    maternalGrandIsDeceased: i % 10 === 0,

    maternalGrandmotherTitle: 'Smt.',
    maternalGrandmotherName: `${pick(FEMALE_FIRST, i + 29)} ${pick(LAST_NAMES, i + 7)}`,
    maternalGrandmotherOccupation: 'Homemaker',
    maternalGrandmotherMobile: phoneForIndex(92, i + 6000),
    maternalGrandmotherCity: pick(LOCATIONS, i + 3).city,
    maternalGrandmotherIsDeceased: i % 11 === 0,
  };
}

function buildRelatedCreates({ i, gender, last, loc, nativeLoc, employmentStatus }) {
  const isEmployed = employmentStatus === 'Employed' || employmentStatus === 'Self-Employed';
  const isBusiness = employmentStatus === 'Business Owner';

  const educations = {
    create: [
      {
        level: "Bachelor's (Completed)",
        degreeType: pick(DEGREE_TYPES, i),
        fieldOfStudy: pick(FIELDS, i),
        collegeName: pick(COLLEGES, i),
        universityName: pick(UNIVERSITIES, i),
        collegeCity: loc.city,
        collegeState: loc.state,
        collegeCountry: loc.country,
        cgpa: `${(6.5 + (i % 35) / 10).toFixed(1)}`,
        sortOrder: 0,
      },
      ...(i % 3 === 0
        ? [{
            level: "Master's (Completed)",
            degreeType: pick(['MBA', 'M.Tech', 'M.Sc', 'MCA'], i),
            fieldOfStudy: pick(FIELDS, i + 1),
            collegeName: pick(COLLEGES, i + 2),
            universityName: pick(UNIVERSITIES, i + 1),
            collegeCity: pick(LOCATIONS, i + 1).city,
            collegeState: pick(LOCATIONS, i + 1).state,
            collegeCountry: 'India',
            cgpa: `${(7 + (i % 25) / 10).toFixed(1)}`,
            sortOrder: 1,
          }]
        : []),
    ],
  };

  const employments = isEmployed
    ? {
        create: [
          {
            designation: pick(OCCUPATIONS, i),
            employerType: pick(EMPLOYER_TYPES, i),
            companyName: pick(COMPANIES, i),
            companyAddress: `${100 + i}, IT Park Road, ${loc.city}`,
            annualIncome: pick(INCOMES, i),
            annualIncomeCurrency: 'INR',
            workCity: loc.city,
            workState: loc.state,
            workCountry: loc.country,
            isCurrent: true,
            sortOrder: 0,
          },
          ...(i % 4 === 0
            ? [{
                designation: pick(['Junior Engineer', 'Associate', 'Analyst', 'Executive'], i),
                employerType: pick(EMPLOYER_TYPES, i + 1),
                companyName: pick(COMPANIES, i + 3),
                companyAddress: `Old Campus, ${nativeLoc.city}`,
                annualIncome: pick(INCOMES, i + 2),
                annualIncomeCurrency: 'INR',
                workCity: nativeLoc.city,
                workState: nativeLoc.state,
                workCountry: nativeLoc.country,
                isCurrent: false,
                sortOrder: 1,
              }]
            : []),
        ],
      }
    : undefined;

  const businesses = isBusiness
    ? {
        create: [
          {
            businessName: `${last} Enterprises`,
            businessAddress: `Shop ${i}, Market Yard, ${loc.city}`,
            businessType: pick(BUSINESS_TYPES, i),
            businessNature: pick(BUSINESS_NATURES, i),
            annualTurnover: pick(['25 Lakh', '50 Lakh', '1 Cr', '2 Cr', '5 Cr'], i),
            annualTurnoverCurrency: 'INR',
            employeeCount: pick(['Just Me', '2 – 5', '6 – 20', '21 – 50'], i),
            isCurrent: true,
            sortOrder: 0,
          },
        ],
      }
    : undefined;

  const incomeSources = {
    create: [
      {
        source: isBusiness ? 'Business' : isEmployed ? 'Salary' : pick(INCOME_SOURCES, i),
        amount: pick(INCOMES, i),
        amountCurrency: 'INR',
        sortOrder: 0,
      },
      ...(i % 3 === 0
        ? [{
            source: 'Rental',
            amount: pick(['50,000', '1 Lakh', '2 Lakh'], i),
            amountCurrency: 'INR',
            sortOrder: 1,
          }]
        : []),
    ],
  };

  const siblingCount = 1 + (i % 3);
  const siblings = {
    create: Array.from({ length: siblingCount }, (_, s) => {
      const isBrother = (i + s) % 2 === 0;
      const married = (i + s) % 3 === 0;
      const sibName = isBrother
        ? `${pick(MALE_FIRST, i + s + 31)} ${last}`
        : `${pick(FEMALE_FIRST, i + s + 31)} ${last}`;
      return {
        type: isBrother ? SiblingType.BROTHER : SiblingType.SISTER,
        title: isBrother ? 'Mr.' : 'Ms.',
        name: sibName,
        occupation: pick(OCCUPATIONS, i + s),
        city: pick(LOCATIONS, i + s).city,
        education: pick(EDU_LEVELS, i + s),
        mobile: phoneForIndex(91, i * 10 + s),
        isMarried: married,
        ...(married
          ? {
              spouseTitle: isBrother ? 'Mrs.' : 'Mr.',
              spouseName: isBrother
                ? `${pick(FEMALE_FIRST, i + s + 40)} ${pick(LAST_NAMES, i + s)}`
                : `${pick(MALE_FIRST, i + s + 40)} ${pick(LAST_NAMES, i + s)}`,
              spouseOccupation: pick(OCCUPATIONS, i + s + 2),
              spouseCity: pick(LOCATIONS, i + s + 1).city,
              spouseEducation: pick(EDU_LEVELS, i + s + 1),
              spouseMobile: phoneForIndex(90, i * 10 + s + 50),
              filTitle: 'Mr.',
              filName: `${pick(MALE_FIRST, i + s + 50)} ${pick(LAST_NAMES, i + s + 2)}`,
              filOccupation: pick(['Business', 'Retired', 'Farmer'], i + s),
              filCity: pick(LOCATIONS, i + s + 2).city,
              filMobile: phoneForIndex(89, i * 10 + s + 70),
            }
          : {}),
        sortOrder: s,
      };
    }),
  };

  const relatives = {
    create: [
      {
        category: RelativeCategory.KAKA,
        title: 'Mr.',
        name: `${pick(MALE_FIRST, i + 55)} ${last}`,
        occupation: pick(['Business', 'Farmer', 'Teacher'], i),
        city: nativeLoc.city,
        mobile: phoneForIndex(88, i + 8000),
        sortOrder: 0,
      },
      {
        category: RelativeCategory.MAMA,
        title: 'Mr.',
        name: `${pick(MALE_FIRST, i + 60)} ${pick(LAST_NAMES, i + 4)}`,
        occupation: pick(OCCUPATIONS, i + 4),
        city: pick(LOCATIONS, i + 4).city,
        mobile: phoneForIndex(87, i + 8100),
        sortOrder: 0,
      },
      {
        category: RelativeCategory.FUVA,
        title: 'Mr.',
        name: `${pick(MALE_FIRST, i + 65)} ${pick(LAST_NAMES, i + 5)}`,
        occupation: pick(['Business', 'Doctor', 'Engineer'], i),
        city: pick(LOCATIONS, i + 5).city,
        mobile: phoneForIndex(86, i + 8200),
        sortOrder: 0,
      },
      {
        category: RelativeCategory.MAVSA,
        title: 'Mr.',
        name: `${pick(MALE_FIRST, i + 70)} ${pick(LAST_NAMES, i + 6)}`,
        occupation: pick(['Teacher', 'Retired', 'Business'], i + 1),
        city: pick(LOCATIONS, i + 6).city,
        mobile: phoneForIndex(85, i + 8300),
        sortOrder: 0,
      },
      ...(i % 5 === 0
        ? [{
            category: RelativeCategory.CUSTOM,
            customRelation: 'Cousin',
            title: gender === 'Male' ? 'Mr.' : 'Ms.',
            name: `${pick(gender === 'Male' ? MALE_FIRST : FEMALE_FIRST, i + 75)} ${last}`,
            occupation: pick(OCCUPATIONS, i + 7),
            city: loc.city,
            mobile: phoneForIndex(84, i + 8400),
            sortOrder: 0,
          }]
        : []),
    ],
  };

  const addresses = {
    create: [
      {
        label: 'Current',
        line1: `Flat ${100 + i}, Green Valley Residency, Near City Park`,
        city: loc.city,
        state: loc.state,
        pincode: String(400000 + (i % 90000)),
        sortOrder: 0,
      },
      {
        label: 'Native / Permanent',
        line1: `House No. ${i}, Shivaji Nagar`,
        city: nativeLoc.city,
        state: nativeLoc.state,
        pincode: String(410000 + (i % 80000)),
        sortOrder: 1,
      },
    ],
  };

  return {
    educations,
    ...(employments ? { employments } : {}),
    ...(businesses ? { businesses } : {}),
    incomeSources,
    siblings,
    relatives,
    addresses,
  };
}

async function main() {
  ({ prisma, pool } = createPrismaClient());
  const opts = parseArgs(process.argv.slice(2));

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing. Set it in backend/.env first.');
  }

  if (opts.replace) {
    await deleteExistingDummyUsers(opts.prefix);
  } else {
    const existing = await prisma.user.count({
      where: { email: emailFilter(opts.prefix) },
    });
    if (existing > 0 && !opts.force) {
      console.log(`Found ${existing} existing users with prefix "${opts.prefix}" (@waniconnect.test).`);
      console.log('Re-run with --replace to delete them and seed full profiles:');
      console.log('  node scripts/seed-dummy-candidates.cjs --replace --count=75');
      return;
    }
  }

  const passwordHash = await bcrypt.hash(opts.password, 10);
  const maleCount = Math.round(opts.count * opts.maleRatio);
  const femaleCount = opts.count - maleCount;

  console.log(`Seeding ${opts.count} FULL candidates (${maleCount} male, ${femaleCount} female)…`);
  console.log(`Password for all: ${opts.password}`);
  console.log(`Emails: ${opts.prefix}1@waniconnect.test … ${opts.prefix}${opts.count}@waniconnect.test`);

  let created = 0;
  let skipped = 0;

  for (let i = 1; i <= opts.count; i += 1) {
    const gender = i <= maleCount ? 'Male' : 'Female';
    const first = gender === 'Male'
      ? pick(MALE_FIRST, i - 1)
      : pick(FEMALE_FIRST, i - maleCount - 1);
    const last = pick(LAST_NAMES, i + 3);
    const fullName = `${first} ${last}`;
    const title = gender === 'Male' ? 'Mr.' : 'Ms.';
    const email = `${opts.prefix}${i}@waniconnect.test`.toLowerCase();
    const phone = phoneForIndex(98, i);
    const dob = randomDob(gender, i);
    const loc = pick(LOCATIONS, i);
    const nativeLoc = pick(LOCATIONS, i + 2);
    const employmentStatus = pick(EMPLOYMENT_STATUSES, i);

    try {
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            role: Role.CANDIDATE,
            title,
            fullName,
            gender,
            dateOfBirth: dob,
            email,
            phone,
            phoneCountryCode: '91',
            emailVerified: true,
            phoneVerified: true,
            passwordHash,
            isActive: true,
            isBanned: false,
            settings: { create: {} },
          },
        });

        await tx.profile.create({
          data: {
            createdByUserId: user.id,
            candidateUserId: user.id,
            ...buildProfileScalars({
              i, gender, title, fullName, email, phone, dob, loc, nativeLoc, last, employmentStatus,
            }),
            ...buildRelatedCreates({ i, gender, last, loc, nativeLoc, employmentStatus }),
            photos: {
              create: [
                {
                  url: `https://placehold.co/600x800/F8F1E8/6B1428?text=${encodeURIComponent(first)}`,
                  caption: 'Seed placeholder photo',
                  sortOrder: 0,
                  isPrimary: true,
                  watermarkRequired: false,
                },
              ],
            },
          },
        });
      });
      created += 1;
      if (created % 10 === 0 || created === opts.count) {
        process.stdout.write(`  … ${created}/${opts.count}\n`);
      }
    } catch (err) {
      if (err && err.code === 'P2002') {
        skipped += 1;
        console.warn(`  skip duplicate: ${email}`);
      } else {
        throw err;
      }
    }
  }

  console.log(`Done. Created: ${created}, skipped: ${skipped}`);
  console.log('Each profile includes cultural, kundali, lifestyle, career, family, education, relatives, addresses & a placeholder photo.');
  console.log(`Try logging in as ${opts.prefix}1@waniconnect.test / ${opts.password}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    if (prisma) await prisma.$disconnect();
    if (pool) await pool.end();
  });
