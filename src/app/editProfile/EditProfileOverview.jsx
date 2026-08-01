import {
  Briefcase,
  GraduationCap,
  Heart,
  Home,
  MapPin,
  Ruler,
  Sparkles,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { educationSummary, employmentSummary, getSectionMissingLabels } from './editProfileHelpers';
import { EditProfileHero, OverviewSectionCard } from './editProfileChrome';
import { BiodataImportButton } from '../components/biodata-import/BiodataImportDialog';

function firstEducation(educations) {
  return (educations || []).find((e) => e.level || e.degreeType || e.collegeName) || null;
}

function firstEmployment(employments) {
  return (employments || []).find((e) => e.designation || e.companyName) || null;
}

function formatLocation(f) {
  const city = f.currentCity === 'Other' ? f.currentCityOther : f.currentCity;
  const bits = [city, f.currentState, f.currentCountry].filter(Boolean);
  return bits.join(', ') || '';
}

function truncate(text, n = 140) {
  const t = (text || '').trim();
  if (!t) return '';
  return t.length > n ? `${t.slice(0, n).trim()}…` : t;
}

/**
 * Mobile edit hub — section order mirrors ProfileView dossier:
 * About Me → Personal (Know) → Career → Education → Lifestyle → Family → Preferences
 */
export function EditProfileOverview({
  displayName,
  photos,
  f,
  hobbies,
  educations,
  employments,
  siblings,
  incomeSources,
  noSiblings,
  sectionDone,
  sectionGridCtx,
  partnerDone,
  onBack,
  onPreview,
  openSection,
  openPartnerPreferences,
  biodataProps,
  verificationBlock,
}) {
  const edu = firstEducation(educations);
  const emp = firstEmployment(employments);
  const location = formatLocation(f);
  const income = f.annualIncome || (incomeSources?.[0]?.amount ? String(incomeSources[0].amount) : '');

  const personalMissing = [
    !f.maritalStatus && 'Marital status',
    !f.community && 'Community',
    !f.height && 'Height',
    !location && 'Location',
  ].filter(Boolean).slice(0, 2).join(', ');

  const aboutMissing = !f.about?.trim() ? 'Bio' : '';

  const eduMissing = !edu
    ? 'Education'
    : [!edu.collegeName && 'College', !edu.degreeType && !edu.level && 'Degree'].filter(Boolean).slice(0, 2).join(', ');

  const careerMissing = [
    !f.employmentStatus && 'Work status',
    !emp?.designation && !f.occupation && 'Occupation',
    !emp?.companyName && 'Organisation',
    !income && 'Income',
  ].filter(Boolean).slice(0, 2).join(', ');

  const lifestyleMissing = [
    !f.diet && 'Diet',
    !f.smoking && 'Smoking',
    !f.drinking && 'Drinking',
    !(hobbies?.length) && 'Hobbies',
  ].filter(Boolean).slice(0, 2).join(', ');

  const familyMissing = getSectionMissingLabels(4, {
    ...sectionGridCtx,
    f,
    siblings,
    noSiblings,
    sectionDone,
  });

  return (
    <div className="lg:hidden -mx-3 sm:-mx-6 -mt-4">
      <EditProfileHero
        displayName={displayName}
        photoUrl={photos?.[0]?.url}
        onBack={onBack}
        onAddPhotos={() => openSection(2, 'photos')}
        onPreview={onPreview}
      />

      <div className="bg-background px-3 sm:px-4 space-y-3 pt-3 pb-6">
        {/* 1. About Me — same as profile dossier */}
        <OverviewSectionCard
          title="About Me"
          subtitle="Describe yourself in a few words"
          onEdit={() => openSection(1, 'basic')}
          rows={f.about?.trim() ? [{
            id: 'bio',
            icon: <User className="w-4 h-4" />,
            primary: truncate(f.about, 160),
          }] : []}
          missingLabel={aboutMissing || undefined}
          onAddMissing={() => openSection(1, 'basic')}
        />

        {/* 2. Personal — Know {name} personal / community fields */}
        <OverviewSectionCard
          title="Personal"
          subtitle="Community, appearance and basics"
          onEdit={() => openSection(1, 'community')}
          rows={[
            f.maritalStatus && {
              id: 'marital',
              icon: <Heart className="w-4 h-4" />,
              primary: f.maritalStatus,
              secondary: 'Marital status',
              onClick: () => openSection(1, 'basic'),
            },
            f.community && {
              id: 'community',
              icon: <Users className="w-4 h-4" />,
              primary: [f.community, f.gotra].filter(Boolean).join(' · '),
              secondary: 'Community',
            },
            f.height && {
              id: 'height',
              icon: <Ruler className="w-4 h-4" />,
              primary: f.height,
              secondary: [f.complexion, f.bloodGroup].filter(Boolean).join(' · ') || 'Height',
              onClick: () => openSection(2, 'physical'),
            },
            location && {
              id: 'location',
              icon: <MapPin className="w-4 h-4" />,
              primary: location,
              secondary: 'Current city',
            },
          ].filter(Boolean)}
          missingLabel={personalMissing || undefined}
          onAddMissing={() => openSection(personalMissing.includes('Height') ? 2 : 1, personalMissing.includes('Height') ? 'physical' : 'community')}
        />

        {/* 3. Career — profile Know section */}
        <OverviewSectionCard
          title="Career"
          subtitle="Work and income"
          onEdit={() => openSection(3, 'work')}
          rows={[
            (emp || f.occupation || f.employmentStatus) && {
              id: 'career',
              icon: <Briefcase className="w-4 h-4" />,
              primary: emp ? employmentSummary(emp) : (f.occupation || f.employmentStatus),
              secondary: f.employmentStatus || 'Career',
            },
            income && {
              id: 'income',
              icon: <Wallet className="w-4 h-4" />,
              primary: income,
              secondary: 'Annual income',
              onClick: () => openSection(3, 'income'),
            },
          ].filter(Boolean)}
          missingLabel={careerMissing || undefined}
          onAddMissing={() => openSection(3, 'work')}
        />

        {/* 4. Education */}
        <OverviewSectionCard
          title="Education"
          subtitle="Your educational qualification"
          onEdit={() => openSection(3, 'education')}
          rows={edu ? [{
            id: 'edu',
            icon: <GraduationCap className="w-4 h-4" />,
            primary: educationSummary(edu),
            secondary: edu.collegeName || 'Education',
          }] : []}
          missingLabel={eduMissing || undefined}
          onAddMissing={() => openSection(3, 'education')}
        />

        {/* 5. Lifestyle — editable habits (diet also on profile Know) */}
        <OverviewSectionCard
          title="Lifestyle"
          subtitle="Diet, habits and hobbies"
          onEdit={() => openSection(2, 'lifestyle')}
          rows={[
            f.diet && {
              id: 'diet',
              icon: <Heart className="w-4 h-4" />,
              primary: f.diet,
              secondary: [f.smoking, f.drinking].filter(Boolean).join(' · ') || 'Lifestyle',
            },
            hobbies?.length > 0 && {
              id: 'hobbies',
              icon: <Users className="w-4 h-4" />,
              primary: hobbies.slice(0, 4).join(', '),
              secondary: 'Hobbies',
              onClick: () => openSection(1, 'interests'),
            },
          ].filter(Boolean)}
          missingLabel={lifestyleMissing || undefined}
        />

        {/* 6. Family */}
        <OverviewSectionCard
          title="Family Background"
          subtitle="Parents, siblings and relatives"
          onEdit={() => openSection(4, 'overview')}
          rows={[
            (f.familyType || f.fatherName || f.motherName) && {
              id: 'family',
              icon: <Home className="w-4 h-4" />,
              primary: f.familyType
                || [f.fatherName && 'Father', f.motherName && 'Mother'].filter(Boolean).join(' · '),
              secondary: f.livesWithParents === true
                ? 'Living with parents'
                : f.livesWithParents === false
                  ? 'Not living with parents'
                  : 'Family',
            },
          ].filter(Boolean)}
          missingLabel={familyMissing || undefined}
          onAddMissing={() => openSection(4, 'overview')}
        />

        {/* 7. Preferences — profile Prefs tab */}
        <OverviewSectionCard
          title="Preferences"
          subtitle="Who you're looking for"
          onEdit={openPartnerPreferences}
          rows={partnerDone ? [{
            id: 'prefs',
            icon: <Sparkles className="w-4 h-4" />,
            primary: 'Partner preferences set',
            secondary: 'Tap to review or update',
          }] : []}
          missingLabel={partnerDone ? undefined : 'Age, height, expectations'}
          onAddMissing={openPartnerPreferences}
        />

        <div className="flex items-center justify-center pt-1">
          <BiodataImportButton
            {...biodataProps}
            compact
            label="Have a biodata PDF? Import instead →"
            className="border-0 bg-transparent shadow-none text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3] hover:underline px-2 min-h-0"
          />
        </div>

        {verificationBlock}
      </div>
    </div>
  );
}
