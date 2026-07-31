/**
 * Phase 0 — Profile View field inventory (no-drop contract).
 *
 * RULE: Redesign may rearrange, restyle, progressive-disclose, or duplicate for
 * glance vs detail — but MUST NOT remove any field currently rendered here.
 *
 * Coverage test: `profileViewFieldInventory.test.js` scans listed source files
 * for each item's `tokens`. If a redesign moves a field, update `tokens` /
 * `files` to match the new location — never delete the inventory entry.
 */

export const PROFILE_VIEW_NO_DROP_RULE =
  'Do not remove any field listed in PROFILE_VIEW_FIELD_INVENTORY. Presentation may change; presence may not.';

/** Source files that together render the Profile View dossier. */
export const PROFILE_VIEW_INVENTORY_FILES = [
  'ProfileViewScreen.jsx',
  'ProfilePhotoHero.jsx',
  'ProfileBottomSheet.jsx',
  'ProfilePwaStoryChrome.jsx',
  'ProfileDossierTabBar.jsx',
  'ProfileCompatibilityHub.jsx',
  'ProfileCandidateDetailsCard.jsx',
  'ProfileFamilyCard.jsx',
  'ProfileCareerEducationCard.jsx',
  'ProfilePreferenceMatchSection.jsx',
  'ProfileStoryPrompts.jsx',
  'ProfileGlanceStrip.jsx',
  'ProfileInsightCards.jsx',
  'ProfileTrustShare.jsx',
  'ProfileNextMatchBar.jsx',
  'profileViewLayout.js',
  'profileMatchQueue.js',
  'profileViewPwaQa.js',
  'profileTrustCopy.js',
  '../components/FamilyDetailsDisplay.jsx',
  '../kundali/KundaliMilanSection.jsx',
  '../blood/BloodCompatibilitySection.jsx',
  'compatibility.js',
];

/**
 * @typedef {'identity'|'stats'|'badges'|'compatibility'|'kundaliMilan'|'health'|'about'|'career'|'kundali'|'lifestyle'|'family'|'preferences'|'similar'|'actions'} InventorySection
 *
 * @typedef {{
 *   id: string,
 *   section: InventorySection,
 *   label: string,
 *   notes?: string,
 *   sources?: string[],
 *   tokens: string[],
 *   files?: string[],
 * }} InventoryField
 */

/** @type {InventoryField[]} */
export const PROFILE_VIEW_FIELD_INVENTORY = [
  // â”€â”€ Identity / hero â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  {
    id: 'identity.title',
    section: 'identity',
    label: 'Candidate title',
    sources: ['candidateTitle'],
    tokens: ['candidateTitle', 'derived.title'],
  },
  {
    id: 'identity.fullName',
    section: 'identity',
    label: 'Full name',
    sources: ['candidateFirstName', 'candidateLastName', 'candidateFullName'],
    tokens: ['candidateFirstName', 'candidateLastName', 'candidateFullName', 'derived.fullName', 'derived.firstName', 'derived.lastName'],
  },
  {
    id: 'identity.age',
    section: 'identity',
    label: 'Age (from DOB)',
    sources: ['candidateDateOfBirth'],
    tokens: ['candidateDateOfBirth', 'derived.age'],
  },
  {
    id: 'identity.gender',
    section: 'identity',
    label: 'Gender',
    sources: ['candidateGender'],
    tokens: ['candidateGender'],
  },
  {
    id: 'identity.location',
    section: 'identity',
    label: 'Current location',
    sources: [
      'currentCity', 'currentCityOther',
      'currentState', 'currentStateOther',
      'currentCountry', 'currentCountryOther',
    ],
    tokens: ['currentCity', 'derived.location'],
  },
  {
    id: 'identity.photos',
    section: 'identity',
    label: 'Photos gallery',
    sources: ['photos[].url'],
    tokens: ['ProfilePhotoHero', 'derived.photos', 'photoIndex'],
  },
  {
    id: 'identity.photoVisibility',
    section: 'identity',
    label: 'Photo visibility gate',
    sources: ['candidateUser.settings.photoVisibility', 'createdByUser.settings.photoVisibility'],
    tokens: ['photoVisibility', 'canShowPhotos', 'PhotoVisibilityPlaceholder', 'canShowProfilePhotos'],
    files: ['ProfileViewScreen.jsx', 'ProfilePhotoHero.jsx'],
  },

  {
    id: 'shell.mobileBack',
    section: 'identity',
    label: 'Mobile back chevron',
    tokens: ["profileView.goBack", 'safe-area-inset-top'],
  },
  {
    id: 'shell.bottomSheet',
    section: 'identity',
    label: 'Profile bottom sheet host',
    tokens: ['ProfileBottomSheet'],
  },
  {
    id: 'shell.expandAll',
    section: 'identity',
    label: 'Section deep-link / jump helpers (glance cells)',
    tokens: ['jumpToSection', 'sectionDomId', 'normalizeSectionHash'],
    files: ['ProfileViewScreen.jsx', 'profileViewLayout.js'],
  },
  {
    id: 'shell.nextMatch',
    section: 'identity',
    label: 'PWA end-of-scroll next profile pull-up',
    tokens: ['ProfileNextMatchBar', 'matchQueue', 'resolveNextMatch', 'Pull up for', 'onRewind', 'RotateCcw'],
    files: ['ProfileViewScreen.jsx', 'ProfileNextMatchBar.jsx', 'ProfilePhotoHero.jsx', 'profileMatchQueue.js'],
  },
  {
    id: 'shell.chips',
    section: 'identity',
    label: 'Unified ProfileChip system',
    tokens: ['ProfileChip', 'ProfileChipRow'],
  },
  {
    id: 'shell.trustCallouts',
    section: 'identity',
    label: 'Trust callouts (fields still shown)',
    tokens: ['ProfileTrustCallout', 'TRUST_FAMILY_CONTACT_PLAIN', 'TRUST_INCOME_PLAIN', 'TRUST_COMPATIBILITY_PLAIN'],
    files: ['ProfileViewScreen.jsx', 'ProfileCompatibilityHub.jsx', 'profileTrustCopy.js'],
  },
  {
    id: 'shell.familyManagerBanner',
    section: 'identity',
    label: 'Family manager viewing banner',
    tokens: ['Viewing as family manager', 'showFamilyManagerBanner'],
  },
  {
    id: 'shell.ownPreview',
    section: 'identity',
    label: 'Own-profile preview banner',
    tokens: ['profileView.ownPreview', 'profileView.ownPreviewHint', 'isOwnProfile'],
  },
  {
    id: 'identity.compactStatRow',
    section: 'identity',
    label: 'Compact stat row (match / verified / presence)',
    tokens: ['ProfileCompactIdentityHeader', 'formatCompactPresenceLabel', 'buildCompactTrustMetaLine'],
    files: ['ProfileCompactIdentityHeader.jsx', 'ProfileViewScreen.jsx', 'profileViewModel.js'],
  },
  {
    id: 'shell.interestArm',
    section: 'identity',
    label: 'Interest arm confirm/cancel copy',
    tokens: ['profileView.armConfirmSend', 'profileView.armCancel', 'profileView.armHintSend', 'interestArm'],
  },
  {
    id: 'shell.moreMenu',
    section: 'identity',
    label: 'PWA action sheet (hide/block/report)',
    tokens: ['ProfilePwaActionSheet', 'profileView.more', 'profileView.blockProfile', 'profileView.reportProfile', 'onOpenMore', 'ProfilePhotoLightbox', 'PROFILE_PWA_SCROLL_BOTTOM'],
    files: ['ProfileViewScreen.jsx', 'ProfilePwaActionSheet.jsx', 'ProfilePwaStoryChrome.jsx', 'ProfilePhotoLightbox.jsx', 'profilePwaChrome.js'],
  },
  {
    id: 'shell.reducedMotion',
    section: 'identity',
    label: 'Prefers-reduced-motion for expands/arm/scroll',
    tokens: ['usePrefersReducedMotion', 'reducedMotion'],
    files: ['ProfileViewScreen.jsx', 'ProfileBottomSheet.jsx', 'usePrefersReducedMotion.js'],
  },
  {
    id: 'shell.photoTransitions',
    section: 'identity',
    label: 'Photo hero crossfade transitions',
    tokens: ['AnimatePresence', 'usePrefersReducedMotion', 'PhotoVisibilityPlaceholder'],
    files: ['ProfilePhotoHero.jsx'],
  },
  {
    id: 'shell.likeFeedback',
    section: 'identity',
    label: 'Like spring feedback + undo toast',
    tokens: ['setLiked', 'liked', 'profileView.undo', 'notifyWithUndo'],
  },
  {
    id: 'shell.themeColor',
    section: 'identity',
    label: 'PWA theme-color while on Profile View',
    tokens: ['THEME_COLOR_LIGHT', 'theme-color'],
  },
  {
    id: 'shell.deepLinks',
    section: 'identity',
    label: 'Refresh-safe profile deep links',
    tokens: ['buildProfilePath', 'extractProfileIdFromSlugParam'],
    files: ['ProfileViewScreen.jsx', 'profileNavPath.js'],
  },
  {
    id: 'shell.datingCard',
    section: 'identity',
    label: 'Tal-style full-bleed photo + sheet (compact/PWA)',
    tokens: ['datingCard', 'photo-hero', 'useIsCompact'],
    files: ['ProfileViewScreen.jsx', 'ProfilePhotoHero.jsx'],
  },
  {
    id: 'shell.compactFabBar',
    section: 'identity',
    label: 'Circular floating action bar (compact)',
    tokens: ['compactMoreRef', 'armInterestConfirm', 'Handshake'],
    files: ['ProfileViewScreen.jsx', 'ProfilePwaStoryChrome.jsx'],
  },
  {
    id: 'shell.pwaStoryChrome',
    section: 'identity',
    label: 'PWA story shell chrome (Phase 1) — sticky after scroll',
    tokens: ['ProfilePwaStickyHeader', 'ProfilePwaFabBar', 'stickyHeaderVisible', 'data-profile-story-shell'],
    files: ['ProfileViewScreen.jsx', 'ProfilePwaStoryChrome.jsx'],
  },
  {
    id: 'shell.storyPrompts',
    section: 'identity',
    label: 'PWA About + Looking-for story prompts (Phase 2)',
    tokens: ['ProfileStoryPromptStack', 'data-story-prompt', "I'm looking for"],
    files: ['ProfileViewScreen.jsx', 'ProfileStoryPrompts.jsx'],
  },
  {
    id: 'shell.glanceStrip',
    section: 'stats',
    label: 'Glance strip (Phase 3)',
    tokens: ['ProfileGlanceStrip', 'data-profile-story-shell="glance"'],
    files: ['ProfileViewScreen.jsx', 'ProfileGlanceStrip.jsx'],
  },
  {
    id: 'shell.careerTimeline',
    section: 'career',
    label: 'About & Career card (inline)',
    tokens: ['ProfileCareerEducationCard', 'data-profile-story-shell="about-career"', 'About ', 'Show'],
    files: ['ProfileViewScreen.jsx', 'ProfileCareerEducationCard.jsx', 'ProfileCandidateDetailsCard.jsx'],
  },
  {
    id: 'shell.insightCards',
    section: 'compatibility',
    label: 'Compact insight cards (Phase 4)',
    tokens: ['ProfileInsightCardRow', 'data-profile-story-shell="insight-cards"'],
    files: ['ProfileViewScreen.jsx', 'ProfileInsightCards.jsx'],
  },
  {
    id: 'shell.verificationBadge',
    section: 'badges',
    label: 'Verification badge + bottom sheet',
    tokens: ['VerificationBadgeButton', 'verificationSheetOpen', 'Verification details'],
    files: ['ProfileViewScreen.jsx', 'ProfileBottomSheet.jsx'],
  },
  {
    id: 'shell.shareEntry',
    section: 'identity',
    label: 'Share via on-photo + scrolled sticky only',
    tokens: ['onShare', 'handleShareProfile', 'Share profile'],
    files: ['ProfileViewScreen.jsx', 'ProfilePhotoHero.jsx', 'ProfilePwaStoryChrome.jsx'],
  },
  {
    id: 'shell.pwaQaGate',
    section: 'identity',
    label: 'PWA QA scroll map + checklist (Phase 7)',
    tokens: ['PROFILE_PWA_SCROLL_MAP', 'PROFILE_PWA_QA_CHECKLIST', 'qa.no-field-missing'],
    files: ['profileViewPwaQa.js'],
  },
  {
    id: 'stats.age',
    section: 'stats',
    label: 'Age (stats strip)',
    sources: ['candidateDateOfBirth'],
    tokens: ["'Age'", 'derived.age', 'ageLabel'],
    files: ['ProfileViewScreen.jsx', 'ProfileGlanceStrip.jsx'],
  },
  {
    id: 'stats.height',
    section: 'stats',
    label: 'Height',
    sources: ['height'],
    tokens: [">Height</p>", 'profile.height'],
    files: ['ProfileViewScreen.jsx', 'ProfileGlanceStrip.jsx'],
  },
  {
    id: 'stats.diet',
    section: 'career',
    label: 'Diet',
    sources: ['diet'],
    tokens: ["label: 'Diet'", 'Diet', 'profile.diet'],
    files: ['ProfileCandidateDetailsCard.jsx', 'ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'stats.complexion',
    section: 'career',
    label: 'Complexion',
    sources: ['complexion'],
    tokens: ['Complexion', 'profile.complexion', 'complexion'],
    files: ['ProfileCandidateDetailsCard.jsx', 'ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'stats.bloodGroup',
    section: 'stats',
    label: 'Blood group',
    sources: ['bloodGroup'],
    tokens: ['Blood Group', 'profile.bloodGroup', 'Blood group'],
    files: ['ProfileViewScreen.jsx', 'ProfileCandidateDetailsCard.jsx', 'ProfileCompatibilityHub.jsx'],
  },

  // â”€â”€ Badges / meta â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  {
    id: 'badges.verified',
    section: 'badges',
    label: 'Verified / Not Verified',
    sources: ['phoneVerified', 'emailVerified', 'profileCompletion'],
    tokens: ['derived?.verified', 'Verified', 'Verification pending', 'unmetVerificationChecks', 'verificationMeaning'],
  },
  {
    id: 'badges.profileManagement',
    section: 'badges',
    label: 'Self-managed / Managed by relation',
    sources: ['profileFor', 'creatorRelation', 'createdByUser'],
    tokens: ['profileManagement', 'Managed by'],
  },
  {
    id: 'badges.managedByCommunity',
    section: 'badges',
    label: 'Managed by community group',
    sources: ['referredByManager.groupName'],
    tokens: ['managedByCommunity', 'Managed by'],
  },
  {
    id: 'badges.presence',
    section: 'badges',
    label: 'Live Now / Last seen',
    sources: ['showOnlineStatus', 'lastSeenAt'],
    tokens: ['canRenderPresenceBadge', 'formatPresenceLabel', 'presenceLabel'],
  },
  {
    id: 'badges.quickFact.education',
    section: 'badges',
    label: 'Quick fact: primary education',
    sources: ['educations[0]'],
    tokens: ['educationPrimary', 'GraduationCap'],
  },
  {
    id: 'badges.quickFact.occupation',
    section: 'badges',
    label: 'Quick fact: occupation / designation',
    sources: ['occupation', 'workCity*', 'designation'],
    tokens: ['occupationPrimary', 'profile.designation', 'Briefcase'],
  },
  {
    id: 'badges.quickFact.maritalStatus',
    section: 'badges',
    label: 'Quick fact: marital status',
    sources: ['maritalStatus'],
    tokens: ['profile.maritalStatus'],
  },

  // â”€â”€ Match Compatibility â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  {
    id: 'compatibility.overall',
    section: 'compatibility',
    label: 'Overall match %',
    tokens: ['computeCompatibility', 'Match Compatibility'],
    files: ['ProfileViewScreen.jsx', 'compatibility.js'],
  },
  {
    id: 'compatibility.dimensions.preferences',
    section: 'compatibility',
    label: 'Dimension: Partner Preferences',
    tokens: ["label: 'Partner Preferences'"],
    files: ['compatibility.js'],
  },
  {
    id: 'compatibility.dimensions.lifestyle',
    section: 'compatibility',
    label: 'Dimension: Lifestyle & Habits',
    tokens: ["label: 'Lifestyle & Habits'"],
    files: ['compatibility.js'],
  },
  {
    id: 'compatibility.dimensions.education',
    section: 'compatibility',
    label: 'Dimension: Education',
    tokens: ["key: 'education', label: 'Education'"],
    files: ['compatibility.js'],
  },
  {
    id: 'compatibility.dimensions.age',
    section: 'compatibility',
    label: 'Dimension: Age',
    tokens: ["key: 'age', label: 'Age'"],
    files: ['compatibility.js'],
  },
  {
    id: 'compatibility.dimensions.location',
    section: 'compatibility',
    label: 'Dimension: Location',
    tokens: ["key: 'location', label: 'Location'"],
    files: ['compatibility.js'],
  },
  {
    id: 'compatibility.disclaimer',
    section: 'compatibility',
    label: 'Indicative-only disclaimer',
    tokens: ['Indicative only'],
    files: ['ProfileCompatibilityHub.jsx'],
  },

  // â”€â”€ Kundali Milan (embedded) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  {
    id: 'kundaliMilan.persons',
    section: 'kundaliMilan',
    label: 'Boy / Girl birth cards',
    tokens: ["label='Boy'", "label='Girl'", 'firstName', 'dateOfBirth', 'timeOfBirth', 'placeOfBirth'],
    files: ['../kundali/KundaliMilanSection.jsx'],
  },
  {
    id: 'kundaliMilan.gunaRows',
    section: 'kundaliMilan',
    label: 'Guna Milan table rows',
    tokens: ['gunaMilanRows', 'Obtained Point', 'Maximum Point', 'Area Of Life'],
    files: ['../kundali/KundaliMilanSection.jsx'],
  },
  {
    id: 'kundaliMilan.total',
    section: 'kundaliMilan',
    label: 'Total Guna Milan score',
    tokens: ['Guna Milan score', 'kundali?.total'],
    files: ['../kundali/KundaliMilanSection.jsx', 'ProfileViewScreen.jsx'],
  },
  {
    id: 'kundaliMilan.mangal',
    section: 'kundaliMilan',
    label: 'Mangal Dosha (boy/girl)',
    tokens: ['Mangal Dosha', 'hasMangalDosha', 'housesTriggered'],
    files: ['../kundali/KundaliMilanSection.jsx'],
  },
  {
    id: 'kundaliMilan.metadata',
    section: 'kundaliMilan',
    label: 'Computed-at / cache badge',
    tokens: ['Computed on', 'fromCache'],
    files: ['../kundali/KundaliMilanSection.jsx'],
  },

  // â”€â”€ Rh health â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  {
    id: 'health.rhAdvisory',
    section: 'health',
    label: 'Rh Blood Group Advisory',
    tokens: ['View advisory', 'BloodCompatibilitySection', 'computeRhPregnancyAdvisory', 'ProfileCompatibilityHub', 'TRUST_RH_PLAIN'],
    files: ['ProfileViewScreen.jsx', 'ProfileCompatibilityHub.jsx', '../blood/BloodCompatibilitySection.jsx', 'profileTrustCopy.js'],
  },
  {
    id: 'health.bloodChips',
    section: 'health',
    label: 'You / Them blood group chips',
    tokens: ["label='You'", "label='Them'", 'myBloodGroup', 'theirBloodGroup'],
    files: ['../blood/BloodCompatibilitySection.jsx'],
  },
  {
    id: 'health.disclaimer',
    section: 'health',
    label: 'Medical disclaimer',
    tokens: ['Informational only', 'laboratory testing'],
    files: ['../blood/BloodCompatibilitySection.jsx'],
  },

  // â”€â”€ About â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  {
    id: 'about.bio',
    section: 'about',
    label: 'About Me',
    sources: ['about'],
    tokens: ['About Me', 'profile.about'],
    files: ['ProfileViewScreen.jsx', 'ProfileStoryPrompts.jsx'],
  },
  {
    id: 'about.hobbies',
    section: 'about',
    label: 'Interests and Hobbies',
    sources: ['hobbies'],
    tokens: ['Interests and Hobbies', 'derived.hobbies'],
  },
  {
    id: 'about.familyType',
    section: 'family',
    label: 'Family Type',
    sources: ['familyType'],
    tokens: ['Family Type', 'profile.familyType'],
  },

  // Career & Education (inline card — jobs/businesses merged; income on glance)
  {
    id: 'career.employmentStatus',
    section: 'career',
    label: 'Employment Status',
    sources: ['employmentStatus'],
    tokens: ['profile.employmentStatus'],
    files: ['ProfileViewScreen.jsx'],
  },
  {
    id: 'career.employerType',
    section: 'career',
    label: 'Sector (employer type)',
    sources: ['employerType'],
    tokens: ['sectorHeader', 'employerType', 'SectorEyebrow', 'uppercase', 'sector'],
    files: ['ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'career.annualIncome',
    section: 'career',
    label: 'Annual Income / LPA',
    sources: ['annualIncome', 'annualIncomeCurrency', 'employments[].annualIncome', 'businesses[].annualTurnover'],
    tokens: ['LpaPill', 'formatPackageDisplay', 'packageParts', 'incomePrimary', 'annualIncomeCurrency', 'profile.annualIncome'],
    files: ['ProfileCareerEducationCard.jsx', 'ProfileViewScreen.jsx', 'ProfileGlanceStrip.jsx'],
  },
  {
    id: 'career.workLocation',
    section: 'career',
    label: 'Work Location',
    sources: ['workCity*', 'workState*', 'workCountry*'],
    tokens: ['workCity'],
    files: ['ProfileCareerEducationCard.jsx'],
    note: 'Stored on profile/employment; not shown on career card (elder-friendly).',
  },
  {
    id: 'career.workType',
    section: 'career',
    label: 'Work Type',
    sources: ['workType'],
    tokens: ['workType', 'formatWorkTypeLabel', 'WorkRhythmChips'],
    files: ['ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'career.weeklyOff',
    section: 'career',
    label: 'Weekly Off',
    sources: ['leaveDays', 'leaveDaysCustom'],
    tokens: ['leaveDays', 'formatWeeklyOffLabel', 'WorkRhythmChips', 'Holiday'],
    files: ['ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'career.companyAddress',
    section: 'career',
    label: 'Company / Business Address',
    sources: ['employments[].companyAddress', 'businesses[].businessAddress'],
    tokens: ['companyAddress', 'businessAddress', 'address'],
    files: ['ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'career.employments',
    section: 'career',
    label: 'Employment History entries',
    sources: [
      'employments[].designation',
      'employments[].companyName',
      'employments[].employerType',
      'employments[].companyAddress',
      'employments[].annualIncome',
      'employments[].workCity*',
      'employments[].isCurrent',
    ],
    tokens: [
      'employments',
      'designation',
      'companyName',
      'employerType',
      'companyAddress',
      'isCurrent',
      "kind: 'job'",
    ],
    files: ['ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'career.businesses',
    section: 'career',
    label: 'Business entries',
    sources: [
      'businesses[].businessName',
      'businesses[].businessType',
      'businesses[].businessTypeOther',
      'businesses[].businessNature',
      'businesses[].businessAddress',
      'businesses[].annualTurnover',
      'businesses[].isCurrent',
    ],
    tokens: [
      'businesses',
      'businessName',
      'businessType',
      'businessNature',
      'businessAddress',
      "kind: 'business'",
    ],
    files: ['ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'career.studentStatus',
    section: 'career',
    label: 'Student status',
    sources: ['employmentStatus', 'studentCourse', 'expectedYear'],
    tokens: ['Student', 'studentCourse', 'expectedYear', 'EmploymentStatusBlock'],
    files: ['ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'career.notWorkingStatus',
    section: 'career',
    label: 'Not Working status',
    sources: ['employmentStatus', 'notWorkingReason'],
    tokens: ['Not working', 'notWorkingReason', 'EmploymentStatusBlock'],
    files: ['ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'career.incomeSources',
    section: 'career',
    label: 'Income Sources',
    sources: [
      'incomeSources[].source',
      'incomeSources[].sourceOther',
      'incomeSources[].amount',
      'incomeSources[].amountCurrency',
    ],
    tokens: ['incomeSources', 'Other income', 'LpaPill'],
    files: ['ProfileCareerEducationCard.jsx'],
  },
  {
    id: 'career.educations',
    section: 'career',
    label: 'Education History entries',
    sources: [
      'educations[].degreeType',
      'educations[].degreeTypeOther',
      'educations[].fieldOfStudy',
      'educations[].level',
      'educations[].collegeName',
      'educations[].collegeCity*',
    ],
    tokens: [
      'Education',
      'educations',
      'degreeType',
      'fieldOfStudy',
      'collegeName',
      'institution',
    ],
    files: ['ProfileCareerEducationCard.jsx'],
  },

  // Candidate details groups (ProfileCandidateDetailsCard) — birth / lineage / physical
  {
    id: 'about.birth.dob',
    section: 'about',
    label: 'Date of Birth',
    sources: ['candidateDateOfBirth'],
    tokens: ['Date of Birth', 'candidateDateOfBirth'],
    files: ['ProfileCandidateDetailsCard.jsx', 'ProfileCareerEducationCard.jsx', 'ProfileViewScreen.jsx'],
  },
  {
    id: 'about.birth.name',
    section: 'about',
    label: 'Birth Name',
    sources: ['birthName'],
    tokens: ['Birth Name', 'profile.birthName'],
    files: ['ProfileCandidateDetailsCard.jsx', 'ProfileCareerEducationCard.jsx', 'ProfileViewScreen.jsx'],
  },
  {
    id: 'about.birth.time',
    section: 'about',
    label: 'Time of Birth',
    sources: ['birthTime'],
    tokens: ['Time of Birth', 'profile.birthTime'],
    files: ['ProfileCandidateDetailsCard.jsx', 'ProfileCareerEducationCard.jsx', 'ProfileViewScreen.jsx'],
  },
  {
    id: 'about.birth.place',
    section: 'about',
    label: 'Place of Birth',
    sources: ['birthPlace'],
    tokens: ['Place of Birth', 'profile.birthPlace'],
    files: ['ProfileCandidateDetailsCard.jsx', 'ProfileCareerEducationCard.jsx', 'ProfileViewScreen.jsx'],
  },
  {
    id: 'about.lineage.gotra',
    section: 'about',
    label: 'Gotra',
    sources: ['gotra', 'gotraOther'],
    tokens: ['Gotra & Kuldevi', "label=\"Gotra\"", 'Gotra', 'profile.gotra'],
    files: ['ProfileCandidateDetailsCard.jsx', 'ProfileCareerEducationCard.jsx', 'ProfileViewScreen.jsx'],
  },
  {
    id: 'about.lineage.kuldevi',
    section: 'about',
    label: 'Kuldevi',
    sources: ['kuldevi'],
    tokens: ["label=\"Kuldevi\"", 'Kuldevi', 'profile.kuldevi'],
    files: ['ProfileCandidateDetailsCard.jsx', 'ProfileCareerEducationCard.jsx', 'ProfileViewScreen.jsx'],
  },

  // â”€â”€ Lifestyle â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  {
    id: 'lifestyle.exercise',
    section: 'lifestyle',
    label: 'Exercise',
    sources: ['exercise'],
    tokens: ["label: 'Exercise'", 'profile.exercise'],
  },
  {
    id: 'lifestyle.smoking',
    section: 'lifestyle',
    label: 'Smoking',
    sources: ['smoking'],
    tokens: ["label: 'Smoking'", 'profile.smoking'],
  },
  {
    id: 'lifestyle.drinking',
    section: 'lifestyle',
    label: 'Drinking',
    sources: ['drinking'],
    tokens: ["label: 'Drinking'", 'profile.drinking'],
  },
  {
    id: 'lifestyle.favCuisine',
    section: 'lifestyle',
    label: 'Favourite Cuisine',
    sources: ['favCuisine', 'favCuisineOther'],
    tokens: ["label='Favourite Cuisine'", 'derived.favCuisine'],
  },
  {
    id: 'lifestyle.favMusic',
    section: 'lifestyle',
    label: 'Favourite Music',
    sources: ['favMusic', 'favMusicOther'],
    tokens: ["label='Favourite Music'", 'derived.favMusic'],
  },
  {
    id: 'lifestyle.favSports',
    section: 'lifestyle',
    label: 'Favourite Sports',
    sources: ['favSports', 'favSportsOther'],
    tokens: ["label='Favourite Sports'", 'derived.favSports'],
  },
  {
    id: 'lifestyle.favMovies',
    section: 'lifestyle',
    label: 'Favourite Movies',
    sources: ['favMovies', 'favMoviesOther'],
    tokens: ["label='Favourite Movies'", 'derived.favMovies'],
  },
  {
    id: 'lifestyle.favTravel',
    section: 'lifestyle',
    label: 'Travel Preferences',
    sources: ['favTravel', 'favTravelOther'],
    tokens: ["label='Travel Preferences'", 'derived.favTravel'],
  },

  // â”€â”€ Family â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  {
    id: 'family.father',
    section: 'family',
    label: 'Father (name, occupation, city, mobile)',
    sources: ['fatherTitle', 'fatherName', 'fatherIsDeceased', 'fatherOccupation', 'fatherCity', 'fatherMobile'],
    tokens: [
      'Father',
      'fatherTitle',
      'fatherName',
      'fatherIsDeceased',
      'fatherOccupation',
      'fatherCity',
      'fatherMobile',
    ],
    files: ['ProfileFamilyCard.jsx', 'ProfileViewScreen.jsx'],
  },
  {
    id: 'family.mother',
    section: 'family',
    label: 'Mother (name, occupation, city, mobile)',
    sources: ['motherTitle', 'motherName', 'motherIsDeceased', 'motherOccupation', 'motherCity', 'motherMobile'],
    tokens: [
      'Mother',
      'motherTitle',
      'motherName',
      'motherIsDeceased',
      'motherOccupation',
      'motherCity',
      'motherMobile',
    ],
    files: ['ProfileFamilyCard.jsx', 'ProfileViewScreen.jsx'],
  },
  {
    id: 'family.paternalGrand',
    section: 'family',
    label: 'Paternal Grandfather',
    sources: [
      'paternalGrandTitle', 'paternalGrandName', 'paternalGrandIsDeceased',
      'paternalGrandOccupation', 'paternalGrandCity', 'paternalGrandMobile',
    ],
    tokens: [
      'Paternal Grandfather',
      'paternalGrandTitle',
      'paternalGrandName',
      'paternalGrandOccupation',
      'paternalGrandCity',
      'paternalGrandMobile',
    ],
  },
  {
    id: 'family.maternalGrand',
    section: 'family',
    label: 'Maternal Grandfather',
    sources: [
      'maternalGrandTitle', 'maternalGrandName', 'maternalGrandIsDeceased',
      'maternalGrandOccupation', 'maternalGrandCity', 'maternalGrandMobile',
    ],
    tokens: [
      'Maternal Grandfather',
      'maternalGrandTitle',
      'maternalGrandName',
      'maternalGrandOccupation',
      'maternalGrandCity',
      'maternalGrandMobile',
    ],
  },
  {
    id: 'family.siblings',
    section: 'family',
    label: 'Siblings (+ spouse + father-in-law)',
    sources: [
      'siblings[].type', 'siblings[].title', 'siblings[].name', 'siblings[].isDeceased',
      'siblings[].occupation', 'siblings[].city', 'siblings[].mobile', 'siblings[].education',
      'siblings[].isMarried',
      'siblings[].spouse*', 'siblings[].fil*',
    ],
    tokens: ['Siblings', 'ProfileFamilyCard', 'derived.siblings'],
    files: ['ProfileViewScreen.jsx', '../components/FamilyDetailsDisplay.jsx'],
  },
  {
    id: 'family.siblings.personFields',
    section: 'family',
    label: 'Sibling card fields (Name/Occupation/City/Mobile/Education)',
    tokens: [
      'label="Name"',
      'label="Occupation"',
      'label="City"',
      'label="Education"',
      'spouseTitle',
      'filTitle',
      'Married',
      'Unmarried',
    ],
    files: ['../components/FamilyDetailsDisplay.jsx'],
  },
  {
    id: 'family.relatives',
    section: 'family',
    label: 'Extended Family (Kaka/Mama/Fuva/Mavsa/Custom)',
    sources: [
      'relatives[].category', 'relatives[].customRelation',
      'relatives[].title', 'relatives[].name', 'relatives[].isDeceased',
      'relatives[].occupation', 'relatives[].city', 'relatives[].mobile',
    ],
    tokens: ['Relatives', 'ProfileFamilyCard', 'profile.relatives', 'KAKA', 'MAMA', 'FUVA', 'MAVSA'],
    files: ['ProfileViewScreen.jsx', '../components/FamilyDetailsDisplay.jsx'],
  },
  {
    id: 'family.addresses',
    section: 'family',
    label: 'Addresses',
    sources: ['addresses[].label', 'addresses[].line1', 'addresses[].city', 'addresses[].state', 'addresses[].pincode'],
    tokens: ['Addresses', 'profile.addresses', 'addr.label', 'addr.line1', 'addr.city', 'addr.pincode'],
  },

  // â”€â”€ Partner preferences â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  {
    id: 'preferences.lookingFor',
    section: 'preferences',
    label: 'Looking For / expectations',
    sources: ['expectations', 'expectationsOther'],
    tokens: ["I'm looking for", 'buildLookingForItems', 'expectationsOther', 'profile.expectations', 'Partner preferences'],
    files: ['ProfileViewScreen.jsx', 'ProfileStoryPrompts.jsx'],
  },
];

/**
 * Fields present on the profile model / completion helpers but NOT rendered
 * as dedicated UI rows today. Tracked so Phase 3+ does not confuse "schema
 * exists" with "must keep on screen". Adding them to the UI later is fine;
 * inventing that they were already shown is not.
 */
export const PROFILE_VIEW_NOT_CURRENTLY_RENDERED = [
  { id: 'schema.community', note: 'Used in completion scoring only; no dedicated About/stats row.' },
  { id: 'schema.otherInfo', note: 'Not shown on ProfileViewScreen.' },
  { id: 'schema.property', note: 'Not shown on ProfileViewScreen.' },
  { id: 'schema.manglik', note: 'Not shown on Candidate Details; not collected in signup.' },
  { id: 'schema.rashi', note: 'Not shown on Candidate Details; Kundali glance fallback only when present.' },
  { id: 'schema.nakshatra', note: 'Not shown on Candidate Details; not collected in signup.' },
  { id: 'schema.kundaliAvailable', note: 'Not collected in signup; hidden from Candidate Details.' },
  { id: 'shell.similarRail', note: 'Similar profiles rail removed from PWA story; queue still uses similar for next-match fallback.' },
  { id: 'shell.dossierNav', note: 'Pills: About Career Lifestyle Family Compatibility; hub consolidates prefs/Milan/Rh/match.' },
  { id: 'shell.preferenceGlance', note: 'Preferences + Blood Group on second glance row; also Compatibility hub.' },
];

export function listInventoryBySection() {
  return PROFILE_VIEW_FIELD_INVENTORY.reduce((acc, field) => {
    if (!acc[field.section]) acc[field.section] = [];
    acc[field.section].push(field);
    return acc;
  }, {});
}

export function inventoryFieldCount() {
  return PROFILE_VIEW_FIELD_INVENTORY.length;
}
