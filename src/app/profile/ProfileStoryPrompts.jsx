/**
 * Phase 2 — Tal-style story prompts for existing About + Looking-for fields.
 * Presentation only; full CollapsibleSection content stays in the dossier.
 */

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
 *   onJumpToAbout?: () => void,
 * }} props
 */
export function ProfileAboutStoryPrompt({
  aboutText,
  emptyBio = 'No introduction has been added yet.',
  onJumpToAbout,
}) {
  const text = String(aboutText || '').trim();
  const hasBio = Boolean(text);

  return (
    <PromptCard
      data-story-prompt="about"
      eyebrow="About Me"
      lead={hasBio ? null : 'About me'}
      onJump={onJumpToAbout}
      jumpLabel="See full About"
    >
      {hasBio ? (
        <p className="text-[1.35rem] sm:text-[1.55rem] font-semibold leading-snug tracking-tight text-[#1A1A1A] dark:text-[#e8e9f3] whitespace-pre-wrap">
          {text}
        </p>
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
 * Compact story stack: About + Looking-for prompts.
 */
export function ProfileStoryPromptStack({
  aboutText,
  emptyBio,
  lookingForItems,
  onJumpToAbout,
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
        onJumpToAbout={onJumpToAbout}
      />
      <ProfileLookingForStoryPrompt
        items={lookingForItems}
        onJumpToPreferences={onJumpToPreferences}
      />
    </div>
  );
}
