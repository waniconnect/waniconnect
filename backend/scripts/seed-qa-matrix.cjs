/**
 * QA matrix seed — Phase 1 plan + Phase 2 DB write.
 *
 * Cohort: 66 profiles (~33M/33F), buckets for fill/verify/roles/community.
 * Password for all logins: Test@12345
 *
 * Usage:
 *   cd backend
 *   node scripts/seed-qa-matrix.cjs                  # dry plan + CSV
 *   node scripts/seed-qa-matrix.cjs --check-db
 *   node scripts/seed-qa-matrix.cjs --execute --replace
 */
require('tsx/cjs');
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const {
  Role,
  ProfileFor,
  SiblingType,
  RelativeCategory,
  ProfileVerificationStatus,
  VerificationDocumentStatus,
  CrmReferralStatus,
} = require('../src/generated/prisma/client');
const { createPrismaClient } = require('./lib/create-prisma-client.cjs');

const CRM_STATUSES = [
  CrmReferralStatus.NEW,
  CrmReferralStatus.CONTACTED,
  CrmReferralStatus.PROFILE_IN_PROGRESS,
  CrmReferralStatus.READY_TO_MATCH,
  CrmReferralStatus.ON_HOLD,
];

const PASSWORD = 'Test@12345';
const PREFIX = 'qa';
const PHONE_BASE = 9800100000;
const CM_EMAIL = 'cm@waniconnect.com';
const CM_SLUG = 'vivaahsanskruti';
const CM_GROUP = 'VivaahSanskruti';

let prisma;
let pool;

const MALE_FIRST = [
  'Aarav', 'Vivaan', 'Aditya', 'Arjun', 'Sai', 'Reyansh', 'Krishna', 'Ishaan',
  'Shaurya', 'Atharv', 'Dhruv', 'Kabir', 'Rudra', 'Ayaan', 'Vihaan', 'Rohan',
  'Yash', 'Dev', 'Om', 'Harsh', 'Nikhil', 'Pranav', 'Rahul', 'Siddharth',
  'Aniket', 'Karan', 'Manish', 'Nilesh', 'Sagar', 'Tushar', 'Vivek', 'Amol', 'Pratik',
];
const FEMALE_FIRST = [
  'Aadhya', 'Ananya', 'Diya', 'Ira', 'Kiara', 'Myra', 'Pari', 'Saanvi',
  'Aarohi', 'Anika', 'Isha', 'Kavya', 'Meera', 'Nora', 'Prisha', 'Riya',
  'Sara', 'Tara', 'Vanya', 'Zara', 'Neha', 'Pooja', 'Shruti', 'Sneha',
  'Priya', 'Kalyani', 'Rutuja', 'Swati', 'Tejal', 'Vaishnavi', 'Ashwini', 'Bhavana', 'Gauri',
];
const LAST_NAMES = [
  'Wani', 'Deshmukh', 'Patil', 'Joshi', 'Kulkarni', 'Sharma', 'Deshpande',
  'More', 'Jadhav', 'Chavan', 'Pawar', 'Bhosale', 'Gaikwad', 'Kadam',
  'Salunkhe', 'Nikam', 'Sawant', 'Rane', 'Gokhale', 'Pendse',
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
const KULDEVI = ['Shri Sulai', 'Shri Annapurna', 'Shri Jogeshwari', 'Shri Ashapuri'];
const RASHI = [
  'Mesh (Aries)', 'Vrishabh (Taurus)', 'Mithun (Gemini)', 'Kark (Cancer)',
  'Simha (Leo)', 'Kanya (Virgo)', 'Tula (Libra)', 'Vrishchik (Scorpio)',
];
const NAKSHATRA = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Pushya', 'Hasta'];
const HEIGHTS_M = ["5'6\"", "5'7\"", "5'8\"", "5'9\"", "5'10\"", "5'11\"", "6'0\""];
const HEIGHTS_F = ["5'0\"", "5'1\"", "5'2\"", "5'3\"", "5'4\"", "5'5\"", "5'6\""];
const EMPLOYMENT = ['Employed', 'Self-Employed', 'Business Owner', 'Student', 'Not Working'];
const OCCUPATIONS = ['Software Engineer', 'Doctor', 'Teacher', 'CA', 'Manager', 'Analyst'];
const INCOMES = ['6 LPA', '8 LPA', '10 LPA', '12 LPA', '15 LPA', '20 LPA'];

/**
 * EditProfile UI ↔ seed coverage (Phase 1 reference)
 */
const FIELD_MAP = {
  signupAccount: {
    ui: 'Signup Account',
    fields: ['role', 'profileFor', 'candidateFullName', 'gender', 'DOB', 'email', 'phone', 'password', 'verified flags'],
  },
  editStep1AboutYou: {
    ui: 'EditProfile step 1 — About You',
    tabs: ['basic', 'community', 'kundali', 'physical', 'interests'],
  },
  editStep2Career: { ui: 'EditProfile step 2 — Career', tabs: ['employment', 'education', 'income'] },
  editStep3Family: { ui: 'EditProfile step 3 — Family', tabs: ['parents', 'grandparents', 'siblings', 'relatives'] },
  editStep4Photos: { ui: 'EditProfile step 4 — Photos', tabs: ['gallery ≥1'] },
  verification: {
    ui: 'Verification',
    fields: ['emailVerified', 'phoneVerified', 'Profile.verificationStatus', 'VerificationDocument'],
  },
  roles: {
    candidateOnly: 'CANDIDATE; createdBy=candidate; claimed',
    creatorOnly: 'CREATOR; candidateUserId null; unclaimed',
    linkedBoth: 'Creator + Candidate users; one Profile; claimed',
  },
  community: { org: CM_GROUP, link: 'User.referredByManagerId → CommunityManager' },
};

const COHORT_PLAN = {
  password: PASSWORD,
  prefix: PREFIX,
  totalProfiles: 66,
  male: 33,
  female: 33,
  buckets: {
    fullVerified: { count: 10, fill: 'full', verify: 'full' },
    partial: { count: 10, fill: 'partial', verify: 'partial' },
    communityVivaah: { count: 10, fill: 'mixed', verify: 'mixed' },
    creatorOnly: { count: 10, fill: 'fullish', verify: 'none' },
    candidateOnly: { count: 10, fill: 'mixed', verify: 'mixed' },
    linkedBoth: { count: 10, fill: 'full', verify: 'fullish' },
    freeMix: { count: 6, fill: 'mixed', verify: 'mixed' },
  },
};

function pick(arr, i) {
  return arr[Math.abs(i) % arr.length];
}

function randomDob(gender, i) {
  const year = gender === 'Male' ? 1990 + (i % 10) : 1992 + (i % 10);
  const month = (i % 12) + 1;
  const day = (i % 27) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function resolveFill(fill, i) {
  if (fill === 'mixed') return i % 3 === 0 ? 'full' : i % 3 === 1 ? 'fullish' : 'partial';
  return fill;
}

function resolveVerify(verify, i) {
  if (verify === 'mixed') return i % 3 === 0 ? 'full' : i % 3 === 1 ? 'fullish' : 'partial';
  return verify;
}

function photoCount(i) {
  // ≥1 always; ~40% get 2–4
  if (i % 5 === 0) return 4;
  if (i % 5 === 1) return 3;
  if (i % 5 === 2) return 2;
  return 1;
}

function buildPhotos(first, i) {
  const n = photoCount(i);
  const colors = ['F8F1E8', 'E8F0F8', 'F1E8F8', 'E8F8F1'];
  return {
    create: Array.from({ length: n }, (_, p) => ({
      url: `https://placehold.co/600x800/${pick(colors, i + p)}/6B1428?text=${encodeURIComponent(first)}${n > 1 ? `+${p + 1}` : ''}`,
      caption: p === 0 ? 'Primary seed photo' : `Extra seed photo ${p + 1}`,
      sortOrder: p,
      isPrimary: p === 0,
      watermarkRequired: false,
    })),
  };
}

function buildPartialScalars({ gender, fullName, first, last, email, phone, dob, loc, i }) {
  return {
    profileFor: ProfileFor.SELF,
    candidateFirstName: first,
    candidateLastName: last,
    candidateFullName: fullName,
    candidateEmail: email,
    candidatePhone: phone,
    candidatePhoneCountryCode: '91',
    candidateGender: gender,
    candidateDateOfBirth: dob,
    community: pick(COMMUNITIES, i),
    currentCity: loc.city,
    currentState: loc.state,
    currentCountry: loc.country,
    about: `${first} is exploring matches on WaniConnect (partial profile).`,
    motherTongue: 'Marathi',
  };
}

function buildFullScalars({ gender, fullName, first, last, email, phone, dob, loc, nativeLoc, i, employmentStatus }) {
  const isEmployed = employmentStatus === 'Employed' || employmentStatus === 'Self-Employed';
  const isBusiness = employmentStatus === 'Business Owner';
  const isStudent = employmentStatus === 'Student';
  const isNotWorking = employmentStatus === 'Not Working';

  return {
    ...buildPartialScalars({ gender, fullName, first, last, email, phone, dob, loc, i }),
    maritalStatus: i % 12 === 0 ? 'Divorced' : 'Never Married',
    gotra: pick(GOTRAS, i),
    kuldevi: pick(KULDEVI, i),
    religiousPractice: pick(['Very Religious', 'Moderately Religious', 'Spiritual but not Religious'], i),
    nativePlace: nativeLoc.city,
    about: `${fullName} enjoys family time, travel, and building a grounded life in ${loc.city}.`,
    birthName: first,
    birthPlace: nativeLoc.city,
    birthTime: `${String(8 + (i % 10)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`,
    birthLatitude: nativeLoc.lat,
    birthLongitude: nativeLoc.lng,
    birthTimezone: 'Asia/Kolkata',
    manglik: pick(['Yes', 'No', 'Partial', 'Do not know'], i),
    kundaliAvailable: pick(['Yes', 'No', 'Can arrange'], i),
    rashi: pick(RASHI, i),
    nakshatra: pick(NAKSHATRA, i),
    height: gender === 'Male' ? pick(HEIGHTS_M, i) : pick(HEIGHTS_F, i),
    bloodGroup: pick(['A+', 'B+', 'O+', 'AB+', 'A-'], i),
    disability: 'None',
    diet: pick(['Vegetarian', 'Non-Veg', 'Eggetarian'], i),
    exercise: pick(['Never', 'Sometimes', 'Regularly'], i),
    smoking: 'Non-Smoker',
    drinking: i % 5 === 0 ? 'Occasionally' : 'Non-Drinker',
    hobbies: pick([['Reading', 'Music'], ['Travel', 'Fitness / Gym'], ['Cooking', 'Movies']], i),
    favCuisine: [pick(['Maharashtrian', 'North Indian', 'South Indian'], i)],
    favMusic: [pick(['Classical', 'Bollywood', 'Devotional'], i)],
    favSports: [pick(['Cricket', 'Badminton', 'None'], i)],
    languagesKnown: ['Marathi', 'Hindi', 'English'],
    favMovies: [pick(['Drama', 'Comedy', 'Family'], i)],
    favTravel: [pick(['Hills', 'Beaches', 'Temples'], i)],
    expectations: ['Looking for a respectful, family-oriented partner.'],
    employmentStatus,
    workType: isEmployed ? 'Full-time' : null,
    occupation: isNotWorking ? null : pick(OCCUPATIONS, i),
    annualIncome: isEmployed || isBusiness ? pick(INCOMES, i) : null,
    annualIncomeCurrency: 'INR',
    workCity: isEmployed || isBusiness ? loc.city : null,
    workState: isEmployed || isBusiness ? loc.state : null,
    workCountry: isEmployed || isBusiness ? loc.country : null,
    studentCourse: isStudent ? 'MBA' : null,
    expectedYear: isStudent ? '2027' : null,
    notWorkingReason: isNotWorking ? 'Preparing for next role' : null,
    familyType: pick(['Nuclear', 'Joint'], i),
    fatherName: `${pick(MALE_FIRST, i + 11)} ${last}`,
    fatherOccupation: pick(['Business', 'Retired', 'Teacher'], i),
    fatherMobile: String(PHONE_BASE + 9000 + i),
    fatherCity: nativeLoc.city,
    motherName: `${pick(FEMALE_FIRST, i + 13)} ${last}`,
    motherOccupation: pick(['Homemaker', 'Teacher', 'Doctor'], i),
    motherMobile: String(PHONE_BASE + 9100 + i),
    motherCity: nativeLoc.city,
    paternalGrandName: `${pick(MALE_FIRST, i + 17)} ${last}`,
    paternalGrandOccupation: 'Retired',
    paternalGrandCity: nativeLoc.city,
    paternalGrandIsDeceased: i % 8 === 0,
    paternalGrandmotherName: `${pick(FEMALE_FIRST, i + 19)} ${last}`,
    paternalGrandmotherOccupation: 'Homemaker',
    paternalGrandmotherCity: nativeLoc.city,
    paternalGrandmotherIsDeceased: i % 9 === 0,
    maternalGrandName: `${pick(MALE_FIRST, i + 23)} ${pick(LAST_NAMES, i + 7)}`,
    maternalGrandOccupation: 'Retired',
    maternalGrandCity: pick(LOCATIONS, i + 3).city,
    maternalGrandIsDeceased: false,
    maternalGrandmotherName: `${pick(FEMALE_FIRST, i + 29)} ${pick(LAST_NAMES, i + 7)}`,
    maternalGrandmotherOccupation: 'Homemaker',
    maternalGrandmotherCity: pick(LOCATIONS, i + 3).city,
    maternalGrandmotherIsDeceased: false,
  };
}

function buildRelatedCreates({ i, gender, last, loc, nativeLoc, employmentStatus, fill }) {
  if (fill === 'partial') return {};

  const isEmployed = employmentStatus === 'Employed' || employmentStatus === 'Self-Employed';
  const isBusiness = employmentStatus === 'Business Owner';
  const related = {
    educations: {
      create: [
        {
          level: "Bachelor's (Completed)",
          degreeType: pick(['B.E / B.Tech', 'B.Sc', 'B.Com', 'B.A'], i),
          fieldOfStudy: pick(['Computer Science', 'Commerce', 'Arts', 'Engineering'], i),
          collegeName: pick(['COEP', 'Fergusson', 'Symbiosis', 'MIT'], i),
          universityName: 'Savitribai Phule Pune University',
          collegeCity: loc.city,
          collegeState: loc.state,
          collegeCountry: loc.country,
          cgpa: `${(6.5 + (i % 30) / 10).toFixed(1)}`,
          sortOrder: 0,
        },
      ],
    },
    addresses: {
      create: [
        {
          label: 'Current',
          line1: `Flat ${100 + i}, Green Valley, Near City Park`,
          city: loc.city,
          state: loc.state,
          pincode: String(400000 + (i % 90000)),
          sortOrder: 0,
        },
        ...(fill === 'full'
          ? [{
              label: 'Native / Permanent',
              line1: `House No. ${i}, Shivaji Nagar`,
              city: nativeLoc.city,
              state: nativeLoc.state,
              pincode: String(410000 + (i % 80000)),
              sortOrder: 1,
            }]
          : []),
      ],
    },
  };

  if (isEmployed) {
    related.employments = {
      create: [{
        designation: pick(OCCUPATIONS, i),
        employerType: 'Private',
        companyName: pick(['TCS', 'Infosys', 'Persistent', 'Wipro'], i),
        companyAddress: `IT Park, ${loc.city}`,
        annualIncome: pick(INCOMES, i),
        annualIncomeCurrency: 'INR',
        workCity: loc.city,
        workState: loc.state,
        workCountry: loc.country,
        isCurrent: true,
        sortOrder: 0,
      }],
    };
  }
  if (isBusiness) {
    related.businesses = {
      create: [{
        businessName: `${last} Enterprises`,
        businessType: 'Trading',
        businessAddress: `Main Road, ${loc.city}`,
        annualTurnover: pick(INCOMES, i),
        annualTurnoverCurrency: 'INR',
        isCurrent: true,
        sortOrder: 0,
      }],
    };
  }
  if (isEmployed || isBusiness) {
    related.incomeSources = {
      create: [{
        source: isBusiness ? 'Business' : 'Salary',
        amount: pick(INCOMES, i),
        amountCurrency: 'INR',
        sortOrder: 0,
      }],
    };
  }

  if (fill === 'full') {
    related.siblings = {
      create: [{
        type: i % 2 ? SiblingType.SISTER : SiblingType.BROTHER,
        name: `${pick(i % 2 ? FEMALE_FIRST : MALE_FIRST, i + 40)} ${last}`,
        occupation: pick(OCCUPATIONS, i + 1),
        city: loc.city,
        education: "Bachelor's (Completed)",
        mobile: String(PHONE_BASE + 9200 + i),
        isMarried: false,
        sortOrder: 0,
      }],
    };
    related.relatives = {
      create: [
        {
          category: RelativeCategory.KAKA,
          name: `${pick(MALE_FIRST, i + 50)} ${last}`,
          occupation: 'Business',
          city: nativeLoc.city,
          mobile: String(PHONE_BASE + 9300 + i),
          sortOrder: 0,
        },
        {
          category: RelativeCategory.MAMA,
          name: `${pick(MALE_FIRST, i + 55)} ${pick(LAST_NAMES, i + 2)}`,
          occupation: 'Teacher',
          city: pick(LOCATIONS, i + 1).city,
          mobile: String(PHONE_BASE + 9400 + i),
          sortOrder: 0,
        },
      ],
    };
  }

  return related;
}

function verificationFields(verify, uploaderUserId, profileKey) {
  const now = new Date();
  if (verify === 'none') {
    return {
      profile: {
        verificationStatus: ProfileVerificationStatus.DOCUMENT_PENDING,
        candidateEmailVerified: false,
        candidatePhoneVerified: false,
      },
      userFlags: { emailVerified: false, phoneVerified: false },
      docs: null,
    };
  }
  if (verify === 'partial') {
    return {
      profile: {
        verificationStatus: ProfileVerificationStatus.DOCUMENT_PENDING,
        candidateEmailVerified: false,
        candidatePhoneVerified: true,
      },
      userFlags: { emailVerified: false, phoneVerified: true },
      docs: null,
    };
  }
  if (verify === 'fullish') {
    return {
      profile: {
        verificationStatus: ProfileVerificationStatus.PENDING_REVIEW,
        verificationSubmittedAt: now,
        candidateEmailVerified: true,
        candidatePhoneVerified: true,
      },
      userFlags: { emailVerified: true, phoneVerified: true, emailVerifiedAt: now },
      docs: {
        create: [{
          uploadedByUserId: uploaderUserId,
          status: VerificationDocumentStatus.PENDING_REVIEW,
          storageKey: `seed/qa-aadhaar/${profileKey}-pending.jpg`,
          originalFileName: `${profileKey}-aadhaar.jpg`,
          mimeType: 'image/jpeg',
          byteSize: 120000,
          checksumSha256: crypto.createHash('sha256').update(profileKey).digest('hex'),
          submittedAt: now,
          uploadExpiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        }],
      },
    };
  }
  // full
  const storageKey = `seed/qa-aadhaar/${profileKey}-approved.jpg`;
  return {
    profile: {
      verificationStatus: ProfileVerificationStatus.APPROVED,
      verificationSubmittedAt: now,
      verificationReviewedAt: now,
      candidateEmailVerified: true,
      candidatePhoneVerified: true,
    },
    userFlags: { emailVerified: true, phoneVerified: true, emailVerifiedAt: now },
    docs: {
      create: [{
        uploadedByUserId: uploaderUserId,
        status: VerificationDocumentStatus.APPROVED,
        storageKey,
        originalFileName: `${profileKey}-aadhaar.jpg`,
        mimeType: 'image/jpeg',
        byteSize: 180000,
        checksumSha256: crypto.createHash('sha256').update(storageKey).digest('hex'),
        submittedAt: now,
        uploadExpiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        reviewedAt: now,
        decisionReason: 'QA matrix seed — Aadhaar approved for local testing.',
      }],
    },
  };
}

function buildSlots() {
  return [
    ...Array.from({ length: 10 }, (_, i) => ({
      bucket: 'fullVerified', role: 'candidate', gender: i % 2 ? 'Female' : 'Male',
      fill: 'full', verify: 'full', community: false,
    })),
    ...Array.from({ length: 10 }, (_, i) => ({
      bucket: 'partial', role: i < 5 ? 'candidate' : 'creator', gender: i % 2 ? 'Female' : 'Male',
      fill: 'partial', verify: 'partial', community: false,
      profileFor: i >= 5 ? (i % 2 ? 'DAUGHTER' : 'SON') : null,
    })),
    ...Array.from({ length: 10 }, (_, i) => ({
      bucket: 'communityVivaah', role: i < 7 ? 'candidate' : 'linkedBoth',
      gender: i % 2 ? 'Female' : 'Male', fill: 'mixed', verify: 'mixed', community: true,
    })),
    ...Array.from({ length: 10 }, (_, i) => ({
      bucket: 'creatorOnly', role: 'creator', gender: i % 2 ? 'Female' : 'Male',
      fill: 'fullish', verify: 'none', community: false,
      profileFor: i % 2 ? 'DAUGHTER' : 'SON',
    })),
    ...Array.from({ length: 10 }, (_, i) => ({
      bucket: 'candidateOnly', role: 'candidate', gender: i % 2 ? 'Female' : 'Male',
      fill: 'mixed', verify: 'mixed', community: false,
    })),
    ...Array.from({ length: 10 }, (_, i) => ({
      bucket: 'linkedBoth', role: 'linkedBoth', gender: i % 2 ? 'Female' : 'Male',
      fill: 'full', verify: 'fullish', community: false,
    })),
    ...Array.from({ length: 6 }, (_, i) => ({
      bucket: 'freeMix', role: i < 3 ? 'candidate' : 'creator', gender: i % 2 ? 'Female' : 'Male',
      fill: 'mixed', verify: 'mixed', community: false,
      profileFor: i >= 3 ? (i % 2 ? 'DAUGHTER' : 'SON') : null,
    })),
  ];
}

function buildCredentialSheetRows() {
  const rows = [];
  let phoneSeq = 1;
  let emailSeq = 1;
  const nextPhone = () => String(PHONE_BASE + phoneSeq++);
  const nextEmail = (tag) => `${PREFIX}.${tag}${emailSeq++}@waniconnect.test`;

  const slots = buildSlots();
  let profileIndex = 0;
  for (const slot of slots) {
    profileIndex += 1;
    const id = `${PREFIX}-${String(profileIndex).padStart(2, '0')}`;
    const fill = resolveFill(slot.fill, profileIndex);
    const verify = resolveVerify(slot.verify, profileIndex);

    if (slot.role === 'linkedBoth') {
      rows.push({
        profileId: id, bucket: slot.bucket, loginRole: 'CREATOR',
        email: nextEmail('creator'), phone: `+91 ${nextPhone()}`, password: PASSWORD,
        gender: slot.gender, fill, verify, community: slot.community ? CM_GROUP : '',
        notes: `Manages ${id}; candidate also linked`,
      });
      rows.push({
        profileId: id, bucket: slot.bucket, loginRole: 'CANDIDATE',
        email: nextEmail('candidate'), phone: `+91 ${nextPhone()}`, password: PASSWORD,
        gender: slot.gender, fill, verify, community: slot.community ? CM_GROUP : '',
        notes: `Claims ${id}; creator also linked`,
      });
      continue;
    }

    rows.push({
      profileId: id, bucket: slot.bucket,
      loginRole: slot.role === 'creator' ? 'CREATOR' : 'CANDIDATE',
      email: nextEmail(slot.role === 'creator' ? 'creator' : 'candidate'),
      phone: `+91 ${nextPhone()}`, password: PASSWORD,
      gender: slot.gender, fill, verify, community: slot.community ? CM_GROUP : '',
      notes: slot.profileFor ? `profileFor=${slot.profileFor}` : '',
    });
  }
  return rows;
}

function printPlan(rows) {
  console.log('\n=== QA MATRIX SEED — PLAN ===\n');
  console.log('FIELD_MAP keys:', Object.keys(FIELD_MAP).join(', '));
  const profiles = [...new Set(rows.map((r) => r.profileId))];
  const byBucket = {};
  for (const r of rows) {
    byBucket[r.bucket] = byBucket[r.bucket] || new Set();
    byBucket[r.bucket].add(r.profileId);
  }
  console.log(`Planned profiles: ${profiles.length}`);
  for (const [k, set] of Object.entries(byBucket)) console.log(`  ${k}: ${set.size}`);
  console.log(`Login credentials: ${rows.length}`);
  console.log(`Password: ${PASSWORD}`);
  console.table(rows.slice(0, 8));
}

function writeCredentialSheet(rows, filename) {
  const outDir = path.join(__dirname, '..', 'biodata-qa', 'reports');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, filename);
  const header = [
    'profileId', 'bucket', 'loginRole', 'email', 'phone', 'password',
    'gender', 'fill', 'verify', 'community', 'notes', 'dbProfileId', 'dbUserId',
  ];
  const lines = [
    header.join(','),
    ...rows.map((r) => header.map((h) => {
      const v = String(r[h] ?? '');
      return v.includes(',') ? `"${v}"` : v;
    }).join(',')),
  ];
  fs.writeFileSync(outPath, `${lines.join('\n')}\n`, 'utf8');
  return outPath;
}

async function ensureVivaahCm() {
  const passwordHash = await bcrypt.hash('community', 10);
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { email: CM_EMAIL },
      update: {
        role: Role.COMMUNITY_MANAGER,
        fullName: 'VivaahSanskruti Manager',
        passwordHash,
        isActive: true,
        isBanned: false,
      },
      create: {
        role: Role.COMMUNITY_MANAGER,
        fullName: 'VivaahSanskruti Manager',
        email: CM_EMAIL,
        passwordHash,
        isActive: true,
        isBanned: false,
      },
    });
    const cm = await tx.communityManager.upsert({
      where: { userId: user.id },
      update: { groupName: CM_GROUP, slug: CM_SLUG, isActive: true },
      create: {
        userId: user.id,
        groupName: CM_GROUP,
        slug: CM_SLUG,
        description: 'Wani community matrimonial group (QA seed)',
        isActive: true,
      },
    });
    return cm;
  });
}

async function deleteExistingQaUsers() {
  const users = await prisma.user.findMany({
    where: { email: { startsWith: `${PREFIX}.`, endsWith: '@waniconnect.test' } },
    select: { id: true },
  });
  if (!users.length) {
    console.log('No existing qa.* users to replace.');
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
    await prisma.verificationDocument.deleteMany({ where: { profileId: { in: profileIds } } });
    await prisma.profile.deleteMany({ where: { id: { in: profileIds } } });
  }
  await prisma.communityOrgMember.deleteMany({ where: { userId: { in: userIds } } }).catch(() => {});
  await prisma.userSettings.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  console.log(`Removed ${users.length} qa users and ${profileIds.length} profiles.`);
  return users.length;
}

async function createUser(tx, {
  role, fullName, gender, dob, email, phone, passwordHash, flags, referredByManagerId, crmStatus,
}) {
  return tx.user.create({
    data: {
      role,
      fullName,
      gender,
      dateOfBirth: dob,
      email,
      phone,
      phoneCountryCode: '91',
      passwordHash,
      isActive: true,
      isBanned: false,
      emailVerified: !!flags.emailVerified,
      phoneVerified: !!flags.phoneVerified,
      emailVerifiedAt: flags.emailVerifiedAt || null,
      referredByManagerId: referredByManagerId || null,
      ...(referredByManagerId && crmStatus ? { crmStatus } : {}),
      settings: { create: {} },
    },
  });
}

async function seedOne({ slot, profileIndex, passwordHash, cmId, phoneSeq, emailSeq }) {
  const planId = `${PREFIX}-${String(profileIndex).padStart(2, '0')}`;
  const fill = resolveFill(slot.fill, profileIndex);
  const verify = resolveVerify(slot.verify, profileIndex);
  const gender = slot.gender;
  const first = gender === 'Male' ? pick(MALE_FIRST, profileIndex) : pick(FEMALE_FIRST, profileIndex);
  const last = pick(LAST_NAMES, profileIndex + 3);
  const fullName = `${first} ${last}`;
  const dob = randomDob(gender, profileIndex);
  const loc = pick(LOCATIONS, profileIndex);
  const nativeLoc = pick(LOCATIONS, profileIndex + 2);
  const employmentStatus = pick(EMPLOYMENT, profileIndex);
  const communityId = slot.community ? cmId : null;
  const crmStatus = communityId ? pick(CRM_STATUSES, profileIndex) : null;

  let nextPhone = phoneSeq;
  let nextEmail = emailSeq;
  const takePhone = () => String(PHONE_BASE + nextPhone++);
  const takeEmail = (tag) => `${PREFIX}.${tag}${nextEmail++}@waniconnect.test`;

  const credentials = [];

  const result = await prisma.$transaction(async (tx) => {
    let creatorUser = null;
    let candidateUser = null;
    let uploaderId = null;

    if (slot.role === 'linkedBoth') {
      const creatorEmail = takeEmail('creator');
      const creatorPhone = takePhone();
      const candidateEmail = takeEmail('candidate');
      const candidatePhone = takePhone();

      // Placeholder verify flags — applied after we know verify mode via update
      const vStub = verificationFields(verify, 'pending', planId);
      creatorUser = await createUser(tx, {
        role: Role.CREATOR,
        fullName: `${first} Parent`,
        gender: gender === 'Male' ? 'Female' : 'Male',
        dob: new Date(Date.UTC(1965, 5, 10)),
        email: creatorEmail,
        phone: creatorPhone,
        passwordHash,
        flags: { emailVerified: true, phoneVerified: true },
        referredByManagerId: communityId,
        crmStatus,
      });
      candidateUser = await createUser(tx, {
        role: Role.CANDIDATE,
        fullName,
        gender,
        dob,
        email: candidateEmail,
        phone: candidatePhone,
        passwordHash,
        flags: vStub.userFlags,
        referredByManagerId: communityId,
        crmStatus,
      });
      uploaderId = candidateUser.id;

      const v = verificationFields(verify, uploaderId, planId);
      await tx.user.update({
        where: { id: candidateUser.id },
        data: {
          emailVerified: v.userFlags.emailVerified,
          phoneVerified: v.userFlags.phoneVerified,
          emailVerifiedAt: v.userFlags.emailVerifiedAt || null,
        },
      });

      const scalars = fill === 'partial'
        ? buildPartialScalars({
          gender, fullName, first, last, email: candidateEmail, phone: candidatePhone, dob, loc, i: profileIndex,
        })
        : buildFullScalars({
          gender, fullName, first, last, email: candidateEmail, phone: candidatePhone, dob, loc, nativeLoc,
          i: profileIndex, employmentStatus,
        });

      const profile = await tx.profile.create({
        data: {
          createdByUserId: creatorUser.id,
          candidateUserId: candidateUser.id,
          isClaimed: true,
          ...scalars,
          ...v.profile,
          ...buildRelatedCreates({
            i: profileIndex, gender, last, loc, nativeLoc, employmentStatus, fill,
          }),
          photos: buildPhotos(first, profileIndex),
          ...(v.docs ? { verificationDocuments: v.docs } : {}),
        },
      });

      credentials.push({
        profileId: planId, bucket: slot.bucket, loginRole: 'CREATOR',
        email: creatorEmail, phone: `+91 ${creatorPhone}`, password: PASSWORD,
        gender, fill, verify, community: slot.community ? CM_GROUP : '',
        notes: `Manages ${planId}`, dbProfileId: profile.id, dbUserId: creatorUser.id,
      });
      credentials.push({
        profileId: planId, bucket: slot.bucket, loginRole: 'CANDIDATE',
        email: candidateEmail, phone: `+91 ${candidatePhone}`, password: PASSWORD,
        gender, fill, verify, community: slot.community ? CM_GROUP : '',
        notes: `Claims ${planId}`, dbProfileId: profile.id, dbUserId: candidateUser.id,
      });
      return { profile, credentials, nextPhone, nextEmail };
    }

    if (slot.role === 'creator') {
      const email = takeEmail('creator');
      const phone = takePhone();
      const candidateContactPhone = takePhone(); // profile contact only, not a login
      const candidateContactEmail = takeEmail('profile');

      creatorUser = await createUser(tx, {
        role: Role.CREATOR,
        fullName: `${last} Family`,
        gender: gender === 'Male' ? 'Female' : 'Male',
        dob: new Date(Date.UTC(1968, 2, 15)),
        email,
        phone,
        passwordHash,
        flags: { emailVerified: true, phoneVerified: true },
        referredByManagerId: communityId,
        crmStatus,
      });
      uploaderId = creatorUser.id;
      const v = verificationFields(verify, uploaderId, planId);
      const profileFor = slot.profileFor === 'DAUGHTER' ? ProfileFor.DAUGHTER
        : slot.profileFor === 'SON' ? ProfileFor.SON
          : gender === 'Female' ? ProfileFor.DAUGHTER : ProfileFor.SON;

      const scalars = fill === 'partial'
        ? buildPartialScalars({
          gender, fullName, first, last, email: candidateContactEmail, phone: candidateContactPhone, dob, loc, i: profileIndex,
        })
        : buildFullScalars({
          gender, fullName, first, last, email: candidateContactEmail, phone: candidateContactPhone, dob, loc, nativeLoc,
          i: profileIndex, employmentStatus,
        });

      const profile = await tx.profile.create({
        data: {
          createdByUserId: creatorUser.id,
          candidateUserId: null,
          isClaimed: false,
          profileFor,
          ...scalars,
          profileFor, // override SELF from builders
          ...v.profile,
          ...buildRelatedCreates({
            i: profileIndex, gender, last, loc, nativeLoc, employmentStatus, fill,
          }),
          photos: buildPhotos(first, profileIndex),
          ...(v.docs ? { verificationDocuments: v.docs } : {}),
        },
      });

      credentials.push({
        profileId: planId, bucket: slot.bucket, loginRole: 'CREATOR',
        email, phone: `+91 ${phone}`, password: PASSWORD,
        gender, fill, verify, community: slot.community ? CM_GROUP : '',
        notes: `profileFor=${profileFor}; unclaimed`, dbProfileId: profile.id, dbUserId: creatorUser.id,
      });
      return { profile, credentials, nextPhone, nextEmail };
    }

    // candidate
    const email = takeEmail('candidate');
    const phone = takePhone();
    const vStub = verificationFields(verify, 'pending', planId);
    candidateUser = await createUser(tx, {
      role: Role.CANDIDATE,
      fullName,
      gender,
      dob,
      email,
      phone,
      passwordHash,
      flags: vStub.userFlags,
      referredByManagerId: communityId,
      crmStatus,
    });
    uploaderId = candidateUser.id;
    const v = verificationFields(verify, uploaderId, planId);
    await tx.user.update({
      where: { id: candidateUser.id },
      data: {
        emailVerified: v.userFlags.emailVerified,
        phoneVerified: v.userFlags.phoneVerified,
        emailVerifiedAt: v.userFlags.emailVerifiedAt || null,
      },
    });

    const scalars = fill === 'partial'
      ? buildPartialScalars({
        gender, fullName, first, last, email, phone, dob, loc, i: profileIndex,
      })
      : buildFullScalars({
        gender, fullName, first, last, email, phone, dob, loc, nativeLoc,
        i: profileIndex, employmentStatus,
      });

    const profile = await tx.profile.create({
      data: {
        createdByUserId: candidateUser.id,
        candidateUserId: candidateUser.id,
        isClaimed: true,
        ...scalars,
        ...v.profile,
        ...buildRelatedCreates({
          i: profileIndex, gender, last, loc, nativeLoc, employmentStatus, fill,
        }),
        photos: buildPhotos(first, profileIndex),
        ...(v.docs ? { verificationDocuments: v.docs } : {}),
      },
    });

    credentials.push({
      profileId: planId, bucket: slot.bucket, loginRole: 'CANDIDATE',
      email, phone: `+91 ${phone}`, password: PASSWORD,
      gender, fill, verify, community: slot.community ? CM_GROUP : '',
      notes: '', dbProfileId: profile.id, dbUserId: candidateUser.id,
    });
    return { profile, credentials, nextPhone, nextEmail };
  });

  return result;
}

/**
 * Phase 3: ensure CM, set CRM pipeline statuses on community referrals,
 * rebuild credentials from DB, print final sheet. Does not wipe data.
 */
async function runPhase3() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing. Set it in backend/.env first.');
  }
  ({ prisma, pool } = createPrismaClient());

  try {
    console.log('\n=== QA MATRIX — PHASE 3 (roles + VivaahSanskruti + credentials) ===\n');

    const cm = await ensureVivaahCm();
    console.log(`CM: ${cm.groupName} (${cm.slug}) id=${cm.id}`);
    console.log(`CM login: ${CM_EMAIL} / community`);

    const referred = await prisma.user.findMany({
      where: {
        email: { startsWith: `${PREFIX}.`, endsWith: '@waniconnect.test' },
        referredByManagerId: cm.id,
      },
      select: { id: true, email: true, role: true, crmStatus: true },
      orderBy: { email: 'asc' },
    });

    if (!referred.length) {
      console.error('No qa.* users referred to VivaahSanskruti. Run Phase 2 first:');
      console.error('  node scripts/seed-qa-matrix.cjs --execute --replace');
      process.exit(1);
    }

    let updatedCrm = 0;
    for (let i = 0; i < referred.length; i += 1) {
      const status = pick(CRM_STATUSES, i);
      await prisma.user.update({
        where: { id: referred[i].id },
        data: { crmStatus: status },
      });
      updatedCrm += 1;
    }
    console.log(`CRM statuses set on ${updatedCrm} referred users (NEW→READY_TO_MATCH mix).`);

    const qaUsers = await prisma.user.findMany({
      where: { email: { startsWith: `${PREFIX}.`, endsWith: '@waniconnect.test' } },
      select: {
        id: true, email: true, phone: true, role: true, gender: true,
        referredByManagerId: true, crmStatus: true,
        emailVerified: true, phoneVerified: true,
      },
      orderBy: { email: 'asc' },
    });

    const profiles = await prisma.profile.findMany({
      where: {
        OR: [
          { createdByUserId: { in: qaUsers.map((u) => u.id) } },
          { candidateUserId: { in: qaUsers.map((u) => u.id) } },
        ],
      },
      select: {
        id: true,
        createdByUserId: true,
        candidateUserId: true,
        candidateGender: true,
        isClaimed: true,
        verificationStatus: true,
        candidateFullName: true,
        _count: { select: { photos: true } },
      },
    });

    const byRole = {};
    for (const u of qaUsers) byRole[u.role] = (byRole[u.role] || 0) + 1;
    const linked = profiles.filter((p) => p.candidateUserId && p.createdByUserId !== p.candidateUserId).length;
    const creatorOnly = profiles.filter((p) => !p.candidateUserId).length;
    const self = profiles.filter((p) => p.candidateUserId && p.createdByUserId === p.candidateUserId).length;
    const noPhoto = profiles.filter((p) => p._count.photos < 1).length;
    const byCrm = {};
    for (const u of referred) {
      const fresh = await prisma.user.findUnique({ where: { id: u.id }, select: { crmStatus: true } });
      const s = fresh.crmStatus;
      byCrm[s] = (byCrm[s] || 0) + 1;
    }

    console.log('\nVerification:');
    console.log(`  qa users: ${qaUsers.length}  (${JSON.stringify(byRole)})`);
    console.log(`  profiles: ${profiles.length}  (self=${self}, creatorOnly=${creatorOnly}, linkedBoth=${linked})`);
    console.log(`  referred to ${CM_GROUP}: ${referred.length}`);
    console.log(`  CRM mix: ${JSON.stringify(byCrm)}`);
    console.log(`  profiles missing photos: ${noPhoto}`);

    // Rebuild credentials from existing CSV plan ids if present; else from emails.
    let planRows = [];
    const existingCsv = path.join(__dirname, '..', 'biodata-qa', 'reports', 'qa-matrix-credentials.csv');
    if (fs.existsSync(existingCsv)) {
      const lines = fs.readFileSync(existingCsv, 'utf8').trim().split(/\r?\n/);
      const header = lines[0].split(',');
      planRows = lines.slice(1).map((line) => {
        const cols = line.split(',');
        const row = {};
        header.forEach((h, idx) => { row[h] = cols[idx]; });
        return row;
      });
    }

    const creds = planRows.length
      ? planRows.map((r) => {
        const user = qaUsers.find((u) => u.email === r.email);
        return {
          ...r,
          password: PASSWORD,
          phone: user ? `+91 ${user.phone}` : r.phone,
          community: user?.referredByManagerId === cm.id ? CM_GROUP : (r.community || ''),
          notes: [
            r.notes || '',
            user?.referredByManagerId === cm.id ? `crm=${user.crmStatus}` : '',
          ].filter(Boolean).join('; '),
          dbUserId: user?.id || r.dbUserId || '',
          dbProfileId: r.dbProfileId || '',
        };
      })
      : qaUsers.map((u) => ({
        profileId: '',
        bucket: u.referredByManagerId === cm.id ? 'communityVivaah' : '',
        loginRole: u.role,
        email: u.email,
        phone: `+91 ${u.phone}`,
        password: PASSWORD,
        gender: u.gender || '',
        fill: '',
        verify: '',
        community: u.referredByManagerId === cm.id ? CM_GROUP : '',
        notes: u.referredByManagerId === cm.id ? `crm=${u.crmStatus}` : '',
        dbUserId: u.id,
        dbProfileId: '',
      }));

    const csvPath = writeCredentialSheet(creds, 'qa-matrix-credentials.csv');
    console.log(`\nCredentials CSV: ${csvPath}`);
    console.log(`Shared password: ${PASSWORD}`);
    console.log('\nAll logins:');
    console.table(creds.map((r) => ({
      profile: r.profileId,
      bucket: r.bucket,
      role: r.loginRole,
      email: r.email,
      phone: r.phone,
      fill: r.fill,
      verify: r.verify,
      community: r.community || '—',
      notes: r.notes || '',
    })));
    console.log('\nPhase 3 complete.');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

async function executeSeed(replace) {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing. Set it in backend/.env first.');
  }
  ({ prisma, pool } = createPrismaClient());

  try {
    const existing = await prisma.user.count({
      where: { email: { startsWith: `${PREFIX}.`, endsWith: '@waniconnect.test' } },
    });
    if (existing > 0 && !replace) {
      console.log(`Found ${existing} existing qa.* users. Re-run with --replace:`);
      console.log('  node scripts/seed-qa-matrix.cjs --execute --replace');
      return;
    }
    if (replace) await deleteExistingQaUsers();

    console.log('Ensuring VivaahSanskruti community manager…');
    const cm = await ensureVivaahCm();
    console.log(`CM ready: ${cm.groupName} (${cm.slug}) id=${cm.id}`);

    const passwordHash = await bcrypt.hash(PASSWORD, 10);
    const slots = buildSlots();
    let phoneSeq = 1;
    let emailSeq = 1;
    const allCreds = [];
    let created = 0;

    console.log(`\nSeeding ${slots.length} profiles…`);
    for (let i = 0; i < slots.length; i += 1) {
      const profileIndex = i + 1;
      const { credentials, nextPhone, nextEmail } = await seedOne({
        slot: slots[i],
        profileIndex,
        passwordHash,
        cmId: cm.id,
        phoneSeq,
        emailSeq,
      });
      phoneSeq = nextPhone;
      emailSeq = nextEmail;
      allCreds.push(...credentials);
      created += 1;
      if (created % 10 === 0 || created === slots.length) {
        console.log(`  … ${created}/${slots.length}`);
      }
    }

    const csvPath = writeCredentialSheet(allCreds, 'qa-matrix-credentials.csv');
    console.log('\n=== QA MATRIX SEED — PHASE 2 COMPLETE ===\n');
    console.log(`Profiles created: ${created}`);
    console.log(`Login rows: ${allCreds.length}`);
    console.log(`Shared password: ${PASSWORD}`);
    console.log(`CM login: ${CM_EMAIL} / community`);
    console.log(`Credentials CSV: ${csvPath}`);
    console.log('\nAll credentials:');
    console.table(allCreds.map((r) => ({
      profile: r.profileId,
      bucket: r.bucket,
      role: r.loginRole,
      email: r.email,
      phone: r.phone,
      fill: r.fill,
      verify: r.verify,
      community: r.community || '—',
    })));
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

async function main() {
  const execute = process.argv.includes('--execute');
  const replace = process.argv.includes('--replace');
  const phase3 = process.argv.includes('--phase3');

  if (phase3) {
    await runPhase3();
    return;
  }

  if (execute) {
    await executeSeed(replace);
    // Phase 2 seed already includes roles + CM referral; finish CRM statuses + sheet.
    await runPhase3();
    return;
  }

  const rows = buildCredentialSheetRows();
  printPlan(rows);
  const csvPath = writeCredentialSheet(rows, 'qa-matrix-credentials-phase1-plan.csv');
  console.log(`\nCredential sheet (plan): ${csvPath}`);
  console.log('Phase 2: node scripts/seed-qa-matrix.cjs --execute --replace');
  console.log('Phase 3: node scripts/seed-qa-matrix.cjs --phase3');

  if (process.argv.includes('--check-db')) {
    ({ prisma, pool } = createPrismaClient());
    try {
      const n = await prisma.user.count();
      console.log(`DB reachable. Current user count: ${n}`);
    } finally {
      await prisma.$disconnect();
      await pool.end();
    }
  }
}

main().catch(async (err) => {
  console.error(err);
  if (prisma) await prisma.$disconnect().catch(() => {});
  if (pool) await pool.end().catch(() => {});
  process.exit(1);
});
