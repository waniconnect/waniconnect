/**
 * Seed one fully filled female candidate with email, phone, and Aadhaar verification approved.
 *
 * Usage:
 *   cd backend
 *   node scripts/seed-verified-female-candidate.cjs
 *   node scripts/seed-verified-female-candidate.cjs --replace
 */
require('tsx/cjs');
require('dotenv').config();
const crypto = require('crypto');
const {
  Role,
  ProfileFor,
  SiblingType,
  RelativeCategory,
  ProfileVerificationStatus,
  VerificationDocumentStatus,
} = require('../src/generated/prisma/client');
const bcrypt = require('bcryptjs');
const { createPrismaClient } = require('./lib/create-prisma-client.cjs');

const CREDENTIALS = {
  email: 'ananya.deshmukh@waniconnect.test',
  phone: '9876512345',
  phoneCountryCode: '91',
  password: 'Ananya@12345',
  fullName: 'Ananya Deshmukh',
  title: 'Ms.',
};

let prisma;
let pool;

async function removeExisting() {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: CREDENTIALS.email }, { phone: CREDENTIALS.phone }],
    },
    select: { id: true },
  });
  if (!existing) return;

  const profiles = await prisma.profile.findMany({
    where: {
      OR: [
        { createdByUserId: existing.id },
        { candidateUserId: existing.id },
      ],
    },
    select: { id: true },
  });
  const profileIds = profiles.map((p) => p.id);
  if (profileIds.length) {
    await prisma.verificationDocument.deleteMany({ where: { profileId: { in: profileIds } } });
    await prisma.profile.deleteMany({ where: { id: { in: profileIds } } });
  }
  await prisma.userSettings.deleteMany({ where: { userId: existing.id } });
  await prisma.user.deleteMany({ where: { id: existing.id } });
  console.log(`Removed existing user/profile for ${CREDENTIALS.email}`);
}

async function main() {
  ({ prisma, pool } = createPrismaClient());

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing. Set it in backend/.env first.');
  }

  const replace = process.argv.includes('--replace');
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: CREDENTIALS.email }, { phone: CREDENTIALS.phone }],
    },
  });
  if (existing && !replace) {
    console.log(`User already exists (${CREDENTIALS.email}). Re-run with --replace to recreate.`);
    console.log('--- credentials ---');
    console.log(`Email:    ${CREDENTIALS.email}`);
    console.log(`Phone:    +${CREDENTIALS.phoneCountryCode} ${CREDENTIALS.phone}`);
    console.log(`Password: ${CREDENTIALS.password}`);
    return;
  }
  if (existing && replace) {
    await removeExisting();
  }

  const passwordHash = await bcrypt.hash(CREDENTIALS.password, 10);
  const dob = new Date(Date.UTC(1998, 4, 14)); // 14 May 1998
  const now = new Date();
  const storageKey = `masked-aadhaar/seed/${crypto.randomUUID()}.jpg`;

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        role: Role.CANDIDATE,
        title: CREDENTIALS.title,
        fullName: CREDENTIALS.fullName,
        gender: 'Female',
        dateOfBirth: dob,
        email: CREDENTIALS.email,
        phone: CREDENTIALS.phone,
        phoneCountryCode: CREDENTIALS.phoneCountryCode,
        emailVerified: true,
        phoneVerified: true,
        passwordHash,
        isActive: true,
        isBanned: false,
        settings: { create: {} },
      },
    });

    const profile = await tx.profile.create({
      data: {
        createdByUserId: user.id,
        candidateUserId: user.id,
        profileFor: ProfileFor.SELF,
        candidateTitle: CREDENTIALS.title,
        candidateFullName: CREDENTIALS.fullName,
        candidateEmail: CREDENTIALS.email,
        candidatePhone: CREDENTIALS.phone,
        candidatePhoneCountryCode: CREDENTIALS.phoneCountryCode,
        candidatePhoneVerified: true,
        candidateEmailVerified: true,
        candidateGender: 'Female',
        candidateDateOfBirth: dob,
        isClaimed: true,

        community: 'Ladshakhiya Wani',
        maritalStatus: 'Never Married',
        gotra: 'Kaashyap',
        gotraOther: null,
        kuldevi: 'Shri Jogeshwari',
        motherTongue: 'Marathi',
        motherTongueOther: null,
        religiousPractice: 'Moderately Religious',
        nativePlace: 'Kolhapur',
        currentCity: 'Pune',
        currentCityOther: null,
        currentState: 'Maharashtra',
        currentStateOther: null,
        currentCountry: 'India',
        currentCountryOther: null,
        about:
          'Family-oriented software professional who enjoys travel, classical music, and festive gatherings. Looking for a grounded, respectful life partner who values both tradition and growth.',

        birthName: 'Ananya',
        birthPlace: 'Kolhapur',
        birthTime: '09:45 AM',
        birthLatitude: 16.705,
        birthLongitude: 74.2433,
        birthTimezone: 'Asia/Kolkata',
        manglik: 'No',
        kundaliAvailable: 'Yes',
        rashi: 'Vrishabh (Taurus)',
        nakshatra: 'Rohini',

        complexion: 'Fair',
        height: "5'4\"",
        bloodGroup: 'B+',
        disability: 'None',
        disabilityOther: null,
        diet: 'Vegetarian',
        exercise: 'Regularly',
        smoking: 'Non-Smoker',
        drinking: 'Non-Drinker',

        hobbies: ['Reading', 'Travelling', 'Yoga / Meditation', 'Cooking'],
        favCuisine: ['Maharashtrian', 'South Indian', 'Italian'],
        favCuisineOther: null,
        favMusic: ['Classical', 'Bollywood', 'Bhajans / Devotional'],
        favMusicOther: null,
        favSports: ['Badminton', 'Yoga', 'Running'],
        favSportsOther: null,
        languagesKnown: ['Marathi', 'Hindi', 'English'],
        languagesKnownOther: null,
        favMovies: ['Drama', 'Romance', 'Biography'],
        favMoviesOther: null,
        favTravel: ['Mountains', 'Hill Stations', 'Heritage Places'],
        favTravelOther: null,
        expectations: ['Family-Oriented', 'Well educated', 'Caring & Supportive'],
        expectationsOther: null,

        employmentStatus: 'Employed',
        workType: 'Hybrid',
        leaveDays: 'Sunday',
        leaveDaysCustom: ['Saturday', 'Sunday'],
        occupation: 'Software Engineer',
        annualIncome: '12 LPA',
        annualIncomeCurrency: 'INR',
        workCity: 'Pune',
        workCityOther: null,
        workState: 'Maharashtra',
        workStateOther: null,
        workCountry: 'India',
        workCountryOther: null,
        studentCourse: null,
        expectedYear: null,
        notWorkingReason: null,

        familyType: 'Nuclear',

        fatherTitle: 'Mr.',
        fatherName: 'Rajesh Deshmukh',
        fatherOccupation: 'Business',
        fatherMobile: '9876500001',
        fatherCity: 'Kolhapur',

        motherTitle: 'Mrs.',
        motherName: 'Sunita Deshmukh',
        motherOccupation: 'Teacher',
        motherMobile: '9876500002',
        motherCity: 'Kolhapur',

        paternalGrandTitle: 'Shri.',
        paternalGrandName: 'Shankar Deshmukh',
        paternalGrandOccupation: 'Retired',
        paternalGrandMobile: '9876500003',
        paternalGrandCity: 'Kolhapur',
        paternalGrandIsDeceased: false,

        paternalGrandmotherTitle: 'Smt.',
        paternalGrandmotherName: 'Kamal Deshmukh',
        paternalGrandmotherOccupation: 'Homemaker',
        paternalGrandmotherMobile: '9876500004',
        paternalGrandmotherCity: 'Kolhapur',
        paternalGrandmotherIsDeceased: false,

        maternalGrandTitle: 'Shri.',
        maternalGrandName: 'Vasant Patil',
        maternalGrandOccupation: 'Farmer',
        maternalGrandMobile: '9876500005',
        maternalGrandCity: 'Sangli',
        maternalGrandIsDeceased: false,

        maternalGrandmotherTitle: 'Smt.',
        maternalGrandmotherName: 'Lata Patil',
        maternalGrandmotherOccupation: 'Homemaker',
        maternalGrandmotherMobile: '9876500006',
        maternalGrandmotherCity: 'Sangli',
        maternalGrandmotherIsDeceased: false,

        verificationStatus: ProfileVerificationStatus.APPROVED,
        verificationSubmittedAt: now,
        verificationReviewedAt: now,
        verificationDecisionReason: 'Seeded as fully verified Aadhaar profile for local testing.',

        photos: {
          create: [
            {
              url: 'https://placehold.co/600x800/F8F1E8/6B1428?text=Ananya',
              caption: 'Seed placeholder photo',
              sortOrder: 0,
              isPrimary: true,
              watermarkRequired: false,
            },
          ],
        },

        educations: {
          create: [
            {
              level: "Bachelor's (Completed)",
              degreeType: 'B.E.',
              fieldOfStudy: 'Computer Science',
              collegeName: 'COEP Technological University',
              universityName: 'Savitribai Phule Pune University',
              collegeCity: 'Pune',
              collegeState: 'Maharashtra',
              collegeCountry: 'India',
              cgpa: '8.4',
              sortOrder: 0,
            },
            {
              level: "Master's (Completed)",
              degreeType: 'M.Tech',
              fieldOfStudy: 'Computer Science',
              collegeName: 'VIT Pune',
              universityName: 'Savitribai Phule Pune University',
              collegeCity: 'Pune',
              collegeState: 'Maharashtra',
              collegeCountry: 'India',
              cgpa: '8.7',
              sortOrder: 1,
            },
          ],
        },
        employments: {
          create: [
            {
              employerType: 'MNC',
              companyName: 'Persistent Systems',
              companyAddress: 'Plot 9, Rajiv Gandhi Infotech Park, Hinjawadi, Pune',
              designation: 'Software Engineer',
              annualIncome: '12 LPA',
              annualIncomeCurrency: 'INR',
              isCurrent: true,
              workCity: 'Pune',
              workState: 'Maharashtra',
              workCountry: 'India',
              sortOrder: 0,
            },
          ],
        },
        incomeSources: {
          create: [
            {
              source: 'Salary',
              amount: '12 LPA',
              amountCurrency: 'INR',
              sortOrder: 0,
            },
          ],
        },
        siblings: {
          create: [
            {
              type: SiblingType.BROTHER,
              title: 'Mr.',
              name: 'Aditya Deshmukh',
              occupation: 'Chartered Accountant',
              city: 'Mumbai',
              education: "Master's (Completed)",
              mobile: '9876500011',
              isMarried: false,
              sortOrder: 0,
            },
            {
              type: SiblingType.SISTER,
              title: 'Ms.',
              name: 'Isha Deshmukh',
              occupation: 'Doctor',
              city: 'Pune',
              education: 'Professional (CA / CS / MBBS / LLB / B.Ed)',
              mobile: '9876500012',
              isMarried: true,
              spouseTitle: 'Mr.',
              spouseName: 'Rohan Joshi',
              spouseOccupation: 'Software Engineer',
              spouseCity: 'Pune',
              spouseEducation: "Bachelor's (Completed)",
              spouseMobile: '9876500013',
              filTitle: 'Mr.',
              filName: 'Mahesh Joshi',
              filOccupation: 'Business',
              filCity: 'Nashik',
              filMobile: '9876500014',
              sortOrder: 1,
            },
          ],
        },
        relatives: {
          create: [
            {
              category: RelativeCategory.KAKA,
              title: 'Mr.',
              name: 'Suresh Deshmukh',
              occupation: 'Business',
              city: 'Kolhapur',
              mobile: '9876500021',
              sortOrder: 0,
            },
            {
              category: RelativeCategory.MAMA,
              title: 'Mr.',
              name: 'Prakash Patil',
              occupation: 'Teacher',
              city: 'Sangli',
              mobile: '9876500022',
              sortOrder: 0,
            },
            {
              category: RelativeCategory.FUVA,
              title: 'Mr.',
              name: 'Nitin Kulkarni',
              occupation: 'Doctor',
              city: 'Pune',
              mobile: '9876500023',
              sortOrder: 0,
            },
            {
              category: RelativeCategory.MAVSA,
              title: 'Mr.',
              name: 'Dilip Jadhav',
              occupation: 'Retired',
              city: 'Satara',
              mobile: '9876500024',
              sortOrder: 0,
            },
          ],
        },
        addresses: {
          create: [
            {
              label: 'Current',
              line1: 'Flat 402, Green Valley Residency, Baner Road',
              city: 'Pune',
              state: 'Maharashtra',
              pincode: '411045',
              sortOrder: 0,
            },
            {
              label: 'Native / Permanent',
              line1: 'House No. 18, Shivaji Nagar',
              city: 'Kolhapur',
              state: 'Maharashtra',
              pincode: '416001',
              sortOrder: 1,
            },
          ],
        },
        verificationDocuments: {
          create: [
            {
              uploadedByUserId: user.id,
              status: VerificationDocumentStatus.APPROVED,
              storageKey,
              originalFileName: 'masked-aadhaar-ananya.jpg',
              mimeType: 'image/jpeg',
              byteSize: 245760,
              checksumSha256: crypto.createHash('sha256').update(storageKey).digest('hex'),
              submittedAt: now,
              uploadExpiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
              reviewedAt: now,
              decisionReason: 'Seeded Aadhaar verification approved for testing.',
            },
          ],
        },
      },
    });

    return { user, profile };
  });

  console.log('Seeded verified female candidate successfully.');
  console.log(`User id:    ${result.user.id}`);
  console.log(`Profile id: ${result.profile.id}`);
  console.log('Verification: email + phone + Aadhaar (APPROVED)');
  console.log('--- login credentials ---');
  console.log(`Email:    ${CREDENTIALS.email}`);
  console.log(`Phone:    +${CREDENTIALS.phoneCountryCode} ${CREDENTIALS.phone}`);
  console.log(`Password: ${CREDENTIALS.password}`);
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
