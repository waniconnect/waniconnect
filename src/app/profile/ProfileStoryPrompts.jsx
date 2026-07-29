/**
 * Phase 2 — Tal-style story prompts for About + Candidate details + Preferences.
 */

import { useState } from 'react';
import { ProfileCandidateDetailsCard } from './ProfileCandidateDetailsCard';
import { ProfilePreferenceMatchTeaser } from './ProfilePreferenceMatchSection';
import { sectionDomId } from './profileViewLayout';

function PromptCard({
  eyebrow,
  lead,
  children,
  onJump,
  jumpLabel,
  'data-story-prompt': dataStoryPrompt,
}) {
  return (
    <article
      data-story-prompt={dataStoryPrompt}
      className="rounded-[28px] border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252a3f] p-5 sm:p-6 shadow-[0px_2px_16px_rgba(107,20,40,0.05)]"
    >
      {eyebrow ? (
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-2">
          {eyebrow}
        </p>
      ) : null}
      {lead ? (
        <h3 className="text-[1.65rem] sm:text-[1.85rem] font-semibold leading-[1.15] tracking-tight text-[#1A1A1A] dark:text-[#e8e9f3] mb-3">
          {lead}
        </h3>
      ) : null}
      <div className="text-[1.15rem] sm:text-[1.25rem] leading-relaxed text-[#4A0D1C]/90 dark:text-[#e8e9f3]/90 font-medium">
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
 * }} props
 */
export function ProfileAboutStoryPrompt({
  aboutText,
  emptyBio = 'No introduction has been added yet.',
}) {
  const [expanded, setExpanded] = useState(false);
  const text = String(aboutText || '').trim();
  const hasBio = Boolean(text);
  const needsClamp = hasBio && (text.length > 90 || text.includes('\n'));

  return (
    <PromptCard
      data-story-prompt="about"
      eyebrow="About Me"
      lead={hasBio ? null : 'About me'}
    >
      {hasBio ? (
        <>
          <p
            className={`text-[1.15rem] sm:text-[1.25rem] font-semibold leading-snug tracking-tight text-[#1A1A1A] dark:text-[#e8e9f3] whitespace-pre-wrap ${
              !expanded && needsClamp ? 'line-clamp-2' : ''
            }`}
          >
            {text}
          </p>
          {needsClamp ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-3 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
            >
              {expanded ? 'Show less' : 'Read more ↓'}
            </button>
          ) : null}
        </>
      ) : (
        <p className="text-base font-medium text-[#6B7280] dark:text-[#9CA3AF]">{emptyBio}</p>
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
  const hasItems = Array.isArray(items) && items.length > 0;

  return (
    <PromptCard
      data-story-prompt="looking-for"
      eyebrow="Partner preferences"
      lead="I'm looking for…"
      onJump={onJumpToPreferences}
      jumpLabel="See all preferences"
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
              <p className="text-[1.2rem] sm:text-[1.35rem] font-semibold leading-snug text-[#1A1A1A] dark:text-[#e8e9f3] break-words">
                {item.value}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-base font-medium text-[#6B7280] dark:text-[#9CA3AF]">
          No partner preferences specified yet.
        </p>
      )}
    </PromptCard>
  );
}

/**
 * Compact story stack: About Me → Candidate details → Preferences.
 */
export function ProfileStoryPromptStack({
  aboutText,
  emptyBio,
  lookingForItems,
  preferenceMatchSummary = null,
  isOwnProfile = false,
  birthName,
  dateOfBirth,
  birthTime,
  birthPlace,
  gotra,
  kuldevi,
  bloodGroup,
  height,
  complexion,
  onOpenAstro,
  onJumpToPreferences,
}) {
  return (
    <div
      data-profile-story-shell="prompts"
      className="flex flex-col gap-3 sm:gap-4"
    >
      <ProfileAboutStoryPrompt
        aboutText={aboutText}
        emptyBio={emptyBio}
      />
      <ProfileCandidateDetailsCard
        id={sectionDomId('about')}
        birthName={birthName}
        dateOfBirth={dateOfBirth}
        birthTime={birthTime}
        birthPlace={birthPlace}
        gotra={gotra}
        kuldevi={kuldevi}
        bloodGroup={bloodGroup}
        height={height}
        complexion={complexion}
        showAstroLink={!isOwnProfile}
        onOpenAstro={onOpenAstro}
      />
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
