/**
 * Seed community CRM demo data:
 * - 3 orgs: VivaahSanskruti, ChaitanyaDeep, Rhunanubandh
 * - Org admin + 3 staff each
 * - Shared network "Maharashtra Partners" (cross-visibility ON)
 * - ~45 referred candidate profiles per org
 *
 * Usage:
 *   cd backend
 *   node scripts/seed-community-crm.cjs
 *   node scripts/seed-community-crm.cjs --replace
 */
require('tsx/cjs');
require('dotenv').config();
const { Role, ProfileFor, CrmReferralStatus } = require('../src/generated/prisma/client');
const bcrypt = require('bcryptjs');
const { createPrismaClient } = require('./lib/create-prisma-client');

let prisma;
let pool;
const REPLACE = process.argv.includes('--replace');
const PROFILES_PER_ORG = 45;
const CANDIDATE_PASSWORD = 'Dummy@12345';
const CM_PASSWORD = 'community';
const STAFF_PASSWORD = 'Staff@12345';

const ORGS = [
  {
    key: 'vivaah',
    groupName: 'VivaahSanskruti',
    slug: 'vivaahsanskruti',
    email: 'cm@waniconnect.com',
    fullName: 'VivaahSanskruti Manager',
    phoneBase: '9101',
    description: 'Vivaah Sanskruti matrimonial community',
  },
  {
    key: 'chaitanya',
    groupName: 'ChaitanyaDeep',
    slug: 'chaitanyadeep',
    email: 'cm.chaitanyadeep@waniconnect.com',
    fullName: 'ChaitanyaDeep Manager',
    phoneBase: '9202',
    description: 'Chaitanya Deep matrimonial community',
  },
  {
    key: 'rhuna',
    groupName: 'Rhunanubandh',
    slug: 'rhunanubandh',
    email: 'cm.rhunanubandh@waniconnect.com',
    fullName: 'Rhunanubandh Manager',
    phoneBase: '9303',
    description: 'Rhunanubandh matrimonial community',
  },
];

const MALE_FIRST = [
  'Aarav', 'Vivaan', 'Aditya', 'Arjun', 'Sai', 'Reyansh', 'Krishna', 'Ishaan',
  'Shaurya', 'Atharv', 'Dhruv', 'Kabir', 'Rudra', 'Ayaan', 'Vihaan', 'Rohan',
  'Yash', 'Dev', 'Om', 'Harsh', 'Nikhil', 'Pranav', 'Rahul', 'Siddharth',
];
const FEMALE_FIRST = [
  'Aadhya', 'Ananya', 'Diya', 'Ira', 'Kiara', 'Myra', 'Pari', 'Saanvi',
  'Aarohi', 'Anika', 'Isha', 'Kavya', 'Meera', 'Nora', 'Prisha', 'Riya',
  'Sara', 'Tara', 'Vanya', 'Neha', 'Pooja', 'Shruti', 'Sneha', 'Priya',
];
const LAST_NAMES = [
  'Wani', 'Deshmukh', 'Patil', 'Joshi', 'Kulkarni', 'Sharma', 'Deshpande',
  'More', 'Jadhav', 'Chavan', 'Pawar', 'Bhosale', 'Gaikwad', 'Kadam',
];
const CITIES = ['Pune', 'Mumbai', 'Nagpur', 'Nashik', 'Kolhapur', 'Thane', 'Aurangabad', 'Solapur'];
const COMMUNITIES = ['Ladshakhiya Wani', 'Lingayat Wani', 'Kathar Wani', 'Vaishya Wani', 'Mitkari Wani'];
const GOTRAS = ['Khaalap', 'Kaashyap', 'Gahilam', 'Gautam', 'Mandav'];
const HEIGHTS_M = ["5'7\"", "5'8\"", "5'9\"", "5'10\"", "5'11\"", "6'0\""];
const HEIGHTS_F = ["5'1\"", "5'2\"", "5'3\"", "5'4\"", "5'5\"", "5'6\""];
const OCCUPATIONS = [
  'Software Engineer', 'Teacher', 'Doctor', 'Chartered Accountant', 'Business Owner',
  'Bank Officer', 'Pharmacist', 'Architect', 'Civil Engineer', 'Marketing Manager',
];
const EDU = ["Bachelor's (Completed)", "Master's (Completed)", 'Professional (CA / CS / MBBS / LLB / B.Ed)'];
const CRM = ['NEW', 'CONTACTED', 'PROFILE_IN_PROGRESS', 'READY_TO_MATCH', 'ON_HOLD'];

function pick(arr, i) {
  return arr[((i % arr.length) + arr.length) % arr.length];
}

function dobFor(gender, i) {
  const minAge = gender === 'Female' ? 19 : 22;
  const age = minAge + (i % 12);
  const year = new Date().getFullYear() - age;
  return new Date(Date.UTC(year, i % 12, 1 + (i % 27)));
}

async function upsertOrg(org, passwordHash) {
  const user = await prisma.user.upsert({
    where: { email: org.email },
    update: {
      role: Role.COMMUNITY_MANAGER,
      fullName: org.fullName,
      passwordHash,
      isActive: true,
      isBanned: false,
    },
    create: {
      role: Role.COMMUNITY_MANAGER,
      fullName: org.fullName,
      email: org.email,
      passwordHash,
      isActive: true,
      isBanned: false,
    },
  });

  // Prefer slug upsert when org already exists under a different owner email
  let cm = await prisma.communityManager.findUnique({ where: { slug: org.slug } });
  if (cm) {
    cm = await prisma.communityManager.update({
      where: { id: cm.id },
      data: {
        groupName: org.groupName,
        description: org.description,
        isActive: true,
        userId: user.id,
      },
    });
  } else {
    const byUser = await prisma.communityManager.findUnique({ where: { userId: user.id } });
    if (byUser) {
      cm = await prisma.communityManager.update({
        where: { id: byUser.id },
        data: {
          groupName: org.groupName,
          slug: org.slug,
          description: org.description,
          isActive: true,
        },
      });
    } else {
      cm = await prisma.communityManager.create({
        data: {
          userId: user.id,
          groupName: org.groupName,
          slug: org.slug,
          description: org.description,
          isActive: true,
        },
      });
    }
  }

  return { user, cm };
}

async function upsertStaff(cm, orgKey, passwordHash) {
  const phonePrefix = orgKey === 'vivaah' ? '9111' : orgKey === 'chaitanya' ? '9222' : '9333';
  const staff = [];
  for (let i = 1; i <= 3; i += 1) {
    const email = `staff${i}.${orgKey}@waniconnect.com`;
    const staffPhone = `${phonePrefix}${String(100000 + i).slice(-6)}`;

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        role: Role.COMMUNITY_MANAGER,
        fullName: `${cm.groupName} Staff ${i}`,
        passwordHash,
        phone: staffPhone,
        isActive: true,
        isBanned: false,
      },
      create: {
        role: Role.COMMUNITY_MANAGER,
        fullName: `${cm.groupName} Staff ${i}`,
        email,
        phone: staffPhone,
        phoneCountryCode: '91',
        passwordHash,
        isActive: true,
        isBanned: false,
      },
    });

    const member = await prisma.communityOrgMember.upsert({
      where: {
        communityManagerId_userId: {
          communityManagerId: cm.id,
          userId: user.id,
        },
      },
      update: { role: 'STAFF', isActive: true },
      create: {
        communityManagerId: cm.id,
        userId: user.id,
        role: 'STAFF',
        isActive: true,
      },
    });
    staff.push({ email, userId: user.id, memberId: member.id });
  }
  return staff;
}

async function ensureNetwork(cms) {
  let network = await prisma.communityNetwork.findFirst({
    where: { name: 'Maharashtra Partners' },
  });
  if (!network) {
    network = await prisma.communityNetwork.create({
      data: {
        name: 'Maharashtra Partners',
        description: 'Shared network for VivaahSanskruti, ChaitanyaDeep, Rhunanubandh',
        isActive: true,
      },
    });
  } else {
    network = await prisma.communityNetwork.update({
      where: { id: network.id },
      data: { isActive: true },
    });
  }

  for (const cm of cms) {
    await prisma.communityNetworkMember.upsert({
      where: {
        networkId_communityManagerId: {
          networkId: network.id,
          communityManagerId: cm.id,
        },
      },
      update: {},
      create: {
        networkId: network.id,
        communityManagerId: cm.id,
      },
    });
  }
  return network;
}

async function deleteSeedProfiles(prefix) {
  const users = await prisma.user.findMany({
    where: { email: { startsWith: prefix, endsWith: '@waniconnect.test' } },
    select: { id: true },
  });
  if (!users.length) return 0;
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
    await prisma.managerProfileNote.deleteMany({ where: { profileId: { in: profileIds } } });
    await prisma.communityAdoptRequest.deleteMany({ where: { profileId: { in: profileIds } } });
    await prisma.communityIntro.deleteMany({
      where: {
        OR: [
          { profileAId: { in: profileIds } },
          { profileBId: { in: profileIds } },
        ],
      },
    });
    await prisma.profile.deleteMany({ where: { id: { in: profileIds } } });
  }
  await prisma.userSettings.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  return users.length;
}

async function seedProfilesForOrg(cm, org, passwordHash, count) {
  const prefix = `cmseed.${org.key}.`;
  let created = 0;
  for (let i = 0; i < count; i += 1) {
    const gender = i % 2 === 0 ? 'Male' : 'Female';
    const first = gender === 'Male' ? pick(MALE_FIRST, i) : pick(FEMALE_FIRST, i);
    const last = pick(LAST_NAMES, i + 3);
    const fullName = `${first} ${last}`;
    const email = `${prefix}${String(i + 1).padStart(3, '0')}@waniconnect.test`;
    const phone = `${org.phoneBase}${String(100000 + i).slice(-6)}`;
    const city = pick(CITIES, i);
    const dob = dobFor(gender, i);
    const crmStatus = pick(CRM, i);

    try {
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            role: Role.CANDIDATE,
            fullName,
            gender,
            dateOfBirth: dob,
            email,
            phone,
            phoneCountryCode: '91',
            phoneVerified: true,
            emailVerified: true,
            passwordHash,
            referredByManagerId: cm.id,
            crmStatus,
            isActive: true,
          },
        });

        await tx.userSettings.create({
          data: { userId: user.id },
        });

        const profile = await tx.profile.create({
          data: {
            createdByUserId: user.id,
            candidateUserId: user.id,
            profileFor: ProfileFor.SELF,
            candidateTitle: gender === 'Male' ? 'Mr.' : 'Ms.',
            candidateFullName: fullName,
            candidateEmail: email,
            candidatePhone: phone,
            candidatePhoneCountryCode: '91',
            candidatePhoneVerified: true,
            candidateGender: gender,
            candidateDateOfBirth: dob,
            isClaimed: true,
            community: pick(COMMUNITIES, i),
            maritalStatus: 'Never Married',
            gotra: pick(GOTRAS, i),
            motherTongue: 'Marathi',
            nativePlace: pick(CITIES, i + 2),
            currentCity: city,
            currentState: 'Maharashtra',
            currentCountry: 'India',
            about: `Demo profile for ${cm.groupName}. Looking for a compatible life partner.`,
            height: gender === 'Male' ? pick(HEIGHTS_M, i) : pick(HEIGHTS_F, i),
            complexion: pick(['Fair', 'Wheatish', 'Olive'], i),
            bloodGroup: pick(['A+', 'B+', 'O+', 'AB+'], i),
            diet: pick(['Vegetarian', 'Eggetarian', 'Non-Veg'], i),
            manglik: pick(['Yes', 'No', 'Do not know'], i),
            occupation: pick(OCCUPATIONS, i),
            employmentStatus: 'Employed',
            annualIncome: pick(['6 LPA', '8 LPA', '10 LPA', '15 LPA', '20 LPA'], i),
            annualIncomeCurrency: 'INR',
            workCity: city,
            workState: 'Maharashtra',
            workCountry: 'India',
            familyType: pick(['Nuclear', 'Joint'], i),
            fatherName: `${pick(MALE_FIRST, i + 5)} ${last}`,
            fatherOccupation: 'Business',
            motherName: `${pick(FEMALE_FIRST, i + 5)} ${last}`,
            motherOccupation: 'Homemaker',
            educations: {
              create: [
                {
                  level: pick(EDU, i),
                  degreeType: pick(['B.E.', 'B.Com', 'MBA', 'B.Sc'], i),
                  fieldOfStudy: pick(['Computer Science', 'Commerce', 'Finance'], i),
                  collegeName: pick(['COEP', 'Fergusson', 'PICT', 'VIT Pune'], i),
                  collegeCity: city,
                  collegeState: 'Maharashtra',
                  collegeCountry: 'India',
                  sortOrder: 0,
                },
              ],
            },
          },
        });

        return profile;
      });
      created += 1;
    } catch (err) {
      if (String(err?.message || '').includes('Unique constraint')) {
        // skip existing
        continue;
      }
      throw err;
    }
  }
  return created;
}

async function main() {
  ({ prisma, pool } = createPrismaClient());
  console.log('Seeding community CRM demo data...');
  const cmHash = await bcrypt.hash(CM_PASSWORD, 10);
  const staffHash = await bcrypt.hash(STAFF_PASSWORD, 10);
  const candidateHash = await bcrypt.hash(CANDIDATE_PASSWORD, 10);

  if (REPLACE) {
    for (const org of ORGS) {
      const n = await deleteSeedProfiles(`cmseed.${org.key}.`);
      console.log(`Replaced ${n} previous cmseed.${org.key}.* users`);
    }
  }

  const cms = [];
  for (const org of ORGS) {
    const { user, cm } = await upsertOrg(org, cmHash);
    const staff = await upsertStaff(cm, org.key, staffHash);
    cms.push(cm);
    console.log(`✓ ${org.groupName}`);
    console.log(`    Admin: ${org.email} / ${CM_PASSWORD}`);
    console.log(`    Join:  /join/${org.slug}`);
    staff.forEach((s, idx) => {
      console.log(`    Staff${idx + 1}: ${s.email} / ${STAFF_PASSWORD}`);
    });
  }

  const network = await ensureNetwork(cms);
  console.log(`✓ Network "${network.name}" linked (${cms.length} orgs) — cross-visibility ON`);

  for (let i = 0; i < ORGS.length; i += 1) {
    const org = ORGS[i];
    const cm = cms[i];
    const created = await seedProfilesForOrg(cm, org, candidateHash, PROFILES_PER_ORG);
    console.log(`✓ ${created} profiles for ${org.groupName} (password ${CANDIDATE_PASSWORD})`);
  }

  console.log('\nDone. Open /community/login with any admin email above.');
  console.log('Network tab should show partner community referrals.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    if (prisma) await prisma.$disconnect();
    if (pool) await pool.end();
  });
