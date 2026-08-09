/**
 * Phase 2 — Tal-style story prompts for About + Preferences.
 * Candidate birth/lineage/appearance lives in the About & Career card.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ProfilePreferenceMatchTeaser } from './ProfilePreferenceMatchSection';
import { OwnProfileFillCue } from './OwnProfileFillCue';
import { sectionDomId } from './profileViewLayout';
import { PROFILE_SECTION_TITLE_CLASS, PROFILE_SECTION_CARD_CLASS, PROFILE_SHEET_SECTION_CLASS } from './profileTypography';

function PromptCard({
  eyebrow,
  lead,
  children,
  onJump,
  jumpLabel,
  id,
  flush = false,
  'data-story-prompt': dataStoryPrompt,
}) {
  return (
    <article
      id={id}
      data-story-prompt={dataStoryPrompt}
      className={flush ? PROFILE_SHEET_SECTION_CLASS : PROFILE_SECTION_CARD_CLASS}
    >
      {eyebrow ? (
        <p className={`${PROFILE_SECTION_TITLE_CLASS} mb-3`}>
          {eyebrow}
        </p>
      ) : null}
      {lead ? (
        <h3 className={`${PROFILE_SECTION_TITLE_CLASS} mb-3`}>
          {lead}
        </h3>
      ) : null}
      <div className="text-[16px] leading-relaxed text-foreground font-medium">
        {children}
      </div>
      {onJump && jumpLabel ? (
        <button
          type="button"
          onClick={onJump}
          className="mt-4 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
        >
          {jumpLabel}
        </button>
      ) : null}
    </article>
  );
}

/**
 * @param {{
 *   aboutText?: string | null,
 *   emptyBio?: string,
 *   isOwnProfile?: boolean,
 *   onEditAbout?: () => void,
 *   onGenerateAbout?: () => void,
 *   generatingAbout?: boolean,
 * }} props
 */
export function ProfileAboutStoryPrompt({
  aboutText,
  emptyBio,
  isOwnProfile = false,
  onEditAbout = null,
  onGenerateAbout = null,
  generatingAbout = false,
  id,
  flush = false,
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const text = String(aboutText || '').trim();
  const hasBio = Boolean(text);
  const needsClamp = hasBio && (text.length > 140 || text.split(/\n/).length > 3);
  const resolvedEmptyBio = emptyBio ?? t('profileView.story.emptyBio');
  const fadeFrom = flush
    ? 'from-white via-white/85 dark:from-card dark:via-card/85'
    : 'from-[#FDF8F3] via-[#FDF8F3]/85 dark:from-[#1A1A1A] dark:via-[#1A1A1A]/85';
  const generateAction = typeof onGenerateAbout === 'function' ? onGenerateAbout : onEditAbout;

  return (
    <PromptCard
      id={id}
      flush={flush}
      data-story-prompt="about"
      eyebrow={t('profileView.story.aboutMe')}
      lead={null}
    >
      {hasBio ? (
        <>
          <div className="relative">
            <p
              className={`text-[16px] font-medium leading-snug text-foreground whitespace-pre-wrap ${
                !expanded && needsClamp ? 'line-clamp-3' : ''
              }`}
            >
              {text}
            </p>
            {!expanded && needsClamp ? (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t ${fadeFrom} to-transparent`}
              />
            ) : null}
          </div>
          <div className={`relative z-[1] flex flex-wrap items-center gap-x-4 gap-y-2 ${!expanded && needsClamp ? '-mt-1' : 'mt-3'}`}>
            {needsClamp ? (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
              >
                {expanded ? t('profileView.story.showLess') : t('profileView.story.readMore')}
              </button>
            ) : null}
            {isOwnProfile && typeof onGenerateAbout === 'function' ? (
              <button
                type="button"
                onClick={onGenerateAbout}
                disabled={generatingAbout}
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm disabled:opacity-60"
              >
                {generatingAbout
                  ? t('profileView.story.generatingAbout')
                  : t('profileView.story.regenerateAbout')}
              </button>
            ) : null}
          </div>
        </>
      ) : isOwnProfile && generateAction ? (
        <OwnProfileFillCue
          hint={t('profileView.story.addBioHint')}
          onEdit={generateAction}
          actionLabel={
            generatingAbout
              ? t('profileView.story.generatingAbout')
              : t('profileView.story.aiGenerate')
          }
          actionIcon="sparkles"
          disabled={generatingAbout}
        />
      ) : (
        <p className="text-base font-medium text-muted-foreground">{resolvedEmptyBio}</p>
      )}
    </PromptCard>
  );
}

/**
 * @param {{
 *   items?: Array<{ label?: string, value: string }>,
 *   onJumpToPreferences?: () => void,
 * }} props
 */
export function ProfileLookingForStoryPrompt({
  items = [],
  onJumpToPreferences,
}) {
  const { t } = useTranslation();
  const hasItems = Array.isArray(items) && items.length > 0;

  return (
    <PromptCard
      data-story-prompt="looking-for"
      eyebrow={t('profileView.story.partnerPreferences')}
      lead={t('profileView.story.lookingForLead')}
      onJump={onJumpToPreferences}
      jumpLabel={t('profileView.story.seeAllPreferences')}
    >
      {hasItems ? (
        <ul className="flex flex-col gap-3 list-none p-0 m-0">
          {items.map((item) => (
            <li
              key={`${item.label || 'pref'}-${item.value}`}
              className="min-w-0"
            >
              {item.label ? (
                <p className="text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-0.5">
                  {item.label}
                </p>
              ) : null}
              <p className="text-[1.2rem] sm:text-[1.35rem] font-semibold leading-snug text-foreground break-words">
                {item.value}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-base font-medium text-muted-foreground">
          {t('profileView.story.noPartnerPrefs')}
        </p>
      )}
    </PromptCard>
  );
}

/**
 * Compact story stack: About Me only (Career / details / prefs rendered by ProfileViewScreen).
 */
export function ProfileStoryPromptStack({
  aboutText,
  emptyBio,
  isOwnProfile = false,
  onEditAbout = null,
  onGenerateAbout = null,
  generatingAbout = false,
  flush = false,
}) {
  return (
    <div
      data-profile-story-shell="prompts"
      className={flush ? '' : 'flex flex-col gap-3 sm:gap-4'}
    >
      <ProfileAboutStoryPrompt
        id={sectionDomId('about')}
        aboutText={aboutText}
        emptyBio={emptyBio}
        isOwnProfile={isOwnProfile}
        onEditAbout={onEditAbout}
        onGenerateAbout={onGenerateAbout}
        generatingAbout={generatingAbout}
        flush={flush}
      />
    </div>
  );
}

export function ProfileStoryDetailsAndPrefs({
  lookingForItems,
  preferenceMatchSummary = null,
  isOwnProfile = false,
  onJumpToPreferences,
}) {
  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {!isOwnProfile ? (
        <ProfilePreferenceMatchTeaser
          summary={preferenceMatchSummary}
          onJump={onJumpToPreferences}
        />
      ) : (
        <ProfileLookingForStoryPrompt
          items={(lookingForItems || []).slice(0, 3)}
          onJumpToPreferences={onJumpToPreferences}
        />
      )}
    </div>
  );
}
