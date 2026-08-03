import { Camera, Pencil } from 'lucide-react';
import { educationSummary, employmentSummary, getSectionMissingLabels } from './editProfileHelpers';
import { PROFILE_SECTION_TITLE_CLASS, PROFILE_SHEET_SECTION_CLASS } from '../profile/profileTypography';
import { ProfilePwaStickyHeader } from '../profile/ProfilePwaStoryChrome';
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

function truncate(text, n = 160) {
  const t = (text || '').trim();
  if (!t) return '';
  return t.length > n ? `${t.slice(0, n).trim()}…` : t;
}

function SheetSection({ title, onEdit, children, missingLabel, onAdd }) {
  return (
    <section className={PROFILE_SHEET_SECTION_CLASS}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <h2 className={`${PROFILE_SECTION_TITLE_CLASS} min-w-0`}>{title}</h2>
        <button
          type="button"
          onClick={onEdit}
          className="min-h-[40px] min-w-[40px] -mr-1 inline-flex items-center justify-center rounded-full text-[#6B7280] hover:bg-black/[0.05] dark:hover:bg-white/10 flex-shrink-0"
          aria-label={`Edit ${title}`}
        >
          <Pencil className="w-4 h-4" />
        </button>
      </div>
      {children}
      {missingLabel ? (
        <button
          type="button"
          onClick={onAdd || onEdit}
          className="mt-3 w-full flex items-center justify-between gap-3 text-left"
        >
          <span className="text-[13px] text-[#6B7280] dark:text-muted-foreground truncate">{missingLabel}</span>
          <span className="text-[13px] font-bold text-[#6B1428] dark:text-[#E8D5A3] flex-shrink-0">Add</span>
        </button>
      ) : null}
    </section>
  );
}

function FactRow({ label, value, onClick }) {
  if (!value) return null;
  return (
    <button type="button" onClick={onClick} className="w-full text-left py-1.5">
      <p className="text-[15px] font-semibold text-foreground leading-snug">{value}</p>
      {label ? <p className="text-[12px] text-[#9CA3AF] dark:text-muted-foreground mt-0.5">{label}</p> : null}
    </button>
  );
}

/**
 * Mobile edit hub — profile-view sheet body + chat-style sticky header.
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
  openLifestyleInterests,
  canAccessLifestyleInterests = true,
  biodataProps,
  verificationBlock,
}) {
  const edu = firstEducation(educations);
  const emp = firstEmployment(employments);
  const location = formatLocation(f);
  const income = f.annualIncome || '';
  const photoUrl = photos?.[0]?.url;
  const firstName = (displayName || '').split(' ')[0] || 'you';
  const workLine = emp
    ? employmentSummary(emp)
    : (f.occupation || f.employmentStatus || '');

  const aboutMissing = !f.about?.trim() ? 'Write your bio' : '';
  const personalMissing = [
    !f.community && 'Community',
    !f.maritalStatus && 'Marital status',
    !(f.birthPlace || f.birthTime) && 'Birth details',
    !f.height && 'Height',
  ].filter(Boolean).slice(0, 2).join(', ');
  const careerMissing = [
    !workLine && 'Occupation',
    !income && 'Income',
  ].filter(Boolean).slice(0, 2).join(', ');
  const eduMissing = !edu
    ? 'Education'
    : [!edu.collegeName && 'College', !edu.degreeType && !edu.level && 'Degree'].filter(Boolean).slice(0, 2).join(', ');
  const familyMissing = getSectionMissingLabels(4, {
    ...sectionGridCtx, f, siblings, noSiblings, sectionDone,
  });

  return (
    <div className="lg:hidden -mx-3 sm:-mx-6 -mt-4 bg-background">
      <ProfilePwaStickyHeader
        fullName="Edit Profile"
        subtitle={null}
        showAvatar={false}
        largeTitle
        avatarUrl={null}
        isOwnProfile
        visible
        onBack={null}
        onPreview={onPreview}
        previewLabel="Preview profile"
      />

      <div className="pt-[calc(3.25rem+env(safe-area-inset-top))]">
        <div className="relative overflow-hidden bg-[#1A0A10]" style={{ aspectRatio: '3/3.85' }}>
          {photoUrl ? (
            <img src={photoUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/50">
              <Camera className="w-14 h-14" />
              <span className="text-sm font-medium">No photo yet</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => openSection(2, 'photos')}
            className="absolute bottom-4 right-4 z-10 min-h-[40px] px-3 rounded-full border border-white/70 text-[12px] font-semibold text-white inline-flex items-center gap-1.5 bg-black/40 backdrop-blur-sm"
          >
            <Camera className="w-3.5 h-3.5" />
            Add Photos
          </button>
        </div>

        <div
          data-profile-story-shell="sheet"
          className="relative z-[1] -mt-10 mx-0 rounded-t-[28px] rounded-b-[28px] bg-white dark:bg-card shadow-[0_-12px_40px_rgba(0,0,0,0.12)] px-5 pt-6 pb-8 flex flex-col divide-y divide-[#E8DDD4]/80 dark:divide-border"
        >
          <div className="pb-5">
            <p className="text-[1.65rem] font-bold text-foreground leading-tight">{displayName}</p>
            {workLine ? (
              <p className="text-[14px] text-[#6B7280] dark:text-muted-foreground mt-1">{workLine}</p>
            ) : null}
          </div>

          <SheetSection
            title="About Me"
            onEdit={() => openSection(1, 'basic')}
            missingLabel={aboutMissing || undefined}
          >
            {f.about?.trim() ? (
              <p className="text-[15px] text-foreground leading-relaxed whitespace-pre-wrap">
                {truncate(f.about, 280)}
              </p>
            ) : (
              <p className="text-[14px] text-[#9CA3AF]">Describe yourself in a few words</p>
            )}
          </SheetSection>

          <SheetSection
            title={`Know ${firstName}`}
            onEdit={() => openSection(1, 'community')}
            missingLabel={personalMissing || undefined}
            onAdd={() => openSection(1, 'community')}
          >
            <div className="space-y-1">
              <FactRow label="Marital status" value={f.maritalStatus} onClick={() => openSection(1, 'community')} />
              <FactRow label="Community" value={[f.community, f.gotra].filter(Boolean).join(' · ')} onClick={() => openSection(1, 'community')} />
              <FactRow
                label="Birth details"
                value={[f.birthName, f.birthPlace, f.birthTime].filter(Boolean).join(' · ')}
                onClick={() => openSection(1, 'kundali')}
              />
              <FactRow label="Blood group" value={f.bloodGroup} onClick={() => openSection(1, 'community')} />
              <FactRow label="Height" value={[f.height, f.complexion].filter(Boolean).join(' · ')} onClick={() => openSection(1, 'community')} />
              <FactRow label="Location" value={location} onClick={() => openSection(1, 'community')} />
            </div>
          </SheetSection>

          <SheetSection
            title="Career"
            onEdit={() => openSection(3, 'work')}
            missingLabel={careerMissing || undefined}
          >
            {workLine || income ? (
              <div className="space-y-1">
                <FactRow label={f.employmentStatus || 'Career'} value={workLine} onClick={() => openSection(3, 'work')} />
                <FactRow label="Annual income" value={income} onClick={() => openSection(3, 'work')} />
              </div>
            ) : (
              <p className="text-[14px] text-[#9CA3AF]">Work and income details</p>
            )}
          </SheetSection>

          <SheetSection
            title="Education"
            onEdit={() => openSection(3, 'education')}
            missingLabel={eduMissing || undefined}
          >
            {edu ? (
              <FactRow
                label={edu.collegeName || 'Education'}
                value={educationSummary(edu)}
                onClick={() => openSection(3, 'education')}
              />
            ) : (
              <p className="text-[14px] text-[#9CA3AF]">Your educational qualification</p>
            )}
          </SheetSection>

          <SheetSection
            title="Family Background"
            onEdit={() => openSection(4, 'overview')}
            missingLabel={familyMissing || undefined}
          >
            {(f.familyType || f.fatherName || f.motherName) ? (
              <FactRow
                label={f.livesWithParents === true ? 'Living with parents' : f.livesWithParents === false ? 'Not living with parents' : 'Family'}
                value={f.familyType || [f.fatherName && `Father: ${f.fatherName}`, f.motherName && `Mother: ${f.motherName}`].filter(Boolean).join(' · ')}
                onClick={() => openSection(4, 'overview')}
              />
            ) : (
              <p className="text-[14px] text-[#9CA3AF]">Parents, siblings and relatives</p>
            )}
          </SheetSection>

          {canAccessLifestyleInterests ? (
          <SheetSection
            title="Lifestyle & Interests"
            onEdit={() => openLifestyleInterests?.('lifestyle')}
            missingLabel={
              (!f.diet || !f.exercise || !hobbies?.length)
                ? [!f.diet && 'Diet', !(f.exercise && f.smoking && f.drinking) && 'Lifestyle', !hobbies?.length && 'Hobbies'].filter(Boolean).slice(0, 2).join(', ')
                : undefined
            }
            onAdd={() => openLifestyleInterests?.(hobbies?.length ? 'lifestyle' : 'hobbies')}
          >
            <div className="space-y-1">
              <FactRow label="Diet" value={f.diet} onClick={() => openLifestyleInterests?.('lifestyle')} />
              <FactRow
                label="Habits"
                value={[f.exercise, f.smoking, f.drinking].filter(Boolean).join(' · ')}
                onClick={() => openLifestyleInterests?.('lifestyle')}
              />
            </div>
            {hobbies?.length > 0 ? (
              <button
                type="button"
                onClick={() => openLifestyleInterests?.('hobbies')}
                className="mt-3 flex flex-wrap gap-1.5"
              >
                {hobbies.slice(0, 6).map((h) => (
                  <span
                    key={h}
                    className="px-2.5 py-1 rounded-full text-[12px] font-medium bg-[#F3F4F6] dark:bg-muted text-foreground"
                  >
                    {h}
                  </span>
                ))}
              </button>
            ) : (
              <p className="text-[14px] text-[#9CA3AF] mt-2">Hobbies and favourites</p>
            )}
          </SheetSection>
          ) : null}

          <SheetSection
            title="Partner Preferences"
            onEdit={openPartnerPreferences}
            missingLabel={partnerDone ? undefined : 'Set partner preferences'}
          >
            <p className="text-[14px] text-[#6B7280] dark:text-muted-foreground">
              {partnerDone ? 'Profile fit & looking for are set — tap to review' : 'Who you\'re looking for'}
            </p>
          </SheetSection>

          <div className="pt-5 space-y-4">
            <div className="flex justify-center">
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
      </div>
    </div>
  );
}
