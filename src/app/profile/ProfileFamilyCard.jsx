/**
 * Family Background — warm, scannable people cards.
 * Card collapses to title + Nuclear / living pills.
 * When open: Parents + Siblings always visible; Grandparents / Relatives / Addresses as dropdowns.
 */
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Briefcase,
  ChevronDown,
  MapPin,
  Phone,
} from 'lucide-react';
import { formatPersonName } from '../../config/constants';
import { parseStoredPhone } from '../utils/phoneData';
import { SingleLineFitText } from '../components/SingleLineFitText';
import { OwnProfileFillCue } from './OwnProfileFillCue';
import { profileValueLabel } from './profileValueLabel';
import { sectionDomId } from './profileViewLayout';
import { PROFILE_SECTION_TITLE_CLASS, PROFILE_SECTION_CARD_CLASS, PROFILE_SHEET_SECTION_CLASS } from './profileTypography';

const RELATIVE_GROUP_DEFS = [
  { key: 'KAKA', labelKey: 'kaka', pluralKey: 'kakas' },
  { key: 'MAMA', labelKey: 'mama', pluralKey: 'mamas' },
  { key: 'FUVA', labelKey: 'fuva', pluralKey: 'fuvas' },
  { key: 'MAVSA', labelKey: 'mavsa', pluralKey: 'mavsas' },
  { key: 'CUSTOM', labelKey: 'other', pluralKey: 'others' },
];

const PER_GROUP_VISIBLE = 2;

const FACT_STYLE = {
  occupation: {
    Icon: Briefcase,
    className: 'text-[#6B1428] dark:text-[#E8D5A3]',
  },
  location: {
    Icon: MapPin,
    className: 'text-[#9A7B4F] dark:text-[#C4A35A]',
  },
  mobile: {
    Icon: Phone,
    className: 'text-[#2F6F5E] dark:text-[#7DB8A5]',
  },
};

function cleanText(value) {
  if (value == null || value === '') return null;
  const t = String(value).trim();
  return t || null;
}

/** Family mobiles show national number only — no leading country code (e.g. 91). */
function formatFamilyMobile(value) {
  const raw = cleanText(value);
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (!digits) return raw;
  // India: strip trunk/country prefix when the remainder is a full 10-digit mobile.
  if (digits.startsWith('91') && digits.length === 12) return digits.slice(2);
  if (digits.startsWith('0') && digits.length === 11) return digits.slice(1);
  if (digits.length === 10) return digits;
  const { national } = parseStoredPhone(digits);
  if (national && national.length >= 8) return national;
  return digits;
}

function shortName(displayName) {
  const t = cleanText(displayName);
  if (!t) return null;
  return t.replace(/^(Mr\.|Mrs\.|Ms\.|Miss|Shri\.?|Smt\.?)\s+/i, '').trim() || t;
}

function shortenFact(value, maxLen = 32) {
  const t = cleanText(value);
  if (!t) return null;
  if (t.length <= maxLen) return t;
  const paren = t.indexOf(' (');
  if (paren > 8 && paren <= maxLen) return t.slice(0, paren);
  return `${t.slice(0, Math.max(12, maxLen - 1)).trimEnd()}…`;
}

function buildFacts(occupation, city, mobile, isDeceased) {
  const facts = [];
  if (cleanText(occupation)) {
    facts.push({ kind: 'occupation', value: shortenFact(occupation, 36) });
  }
  if (cleanText(city)) {
    facts.push({ kind: 'location', value: shortenFact(city, 22) });
  }
  if (!isDeceased && cleanText(mobile)) {
    facts.push({ kind: 'mobile', value: formatFamilyMobile(mobile) });
  }
  return facts;
}

function buildPerson(role, name, occupation, city, mobile, isDeceased) {
  const displayName = cleanText(formatPersonName(name, isDeceased));
  if (!displayName && !cleanText(name)) return null;
  return {
    role,
    name: displayName || cleanText(name),
    facts: buildFacts(occupation, city, mobile, isDeceased),
  };
}

function siblingRole(sibling, t) {
  if (sibling?.typeLabel) return sibling.typeLabel;
  const type = String(sibling?.type || '').toUpperCase();
  if (type === 'SISTER') return t('profileView.family.sister');
  if (type === 'BROTHER') return t('profileView.family.brother');
  return t('profileView.family.sibling');
}

function buildSiblingBlock(sibling, t) {
  const kind = siblingRole(sibling, t);
  const isMarried = Boolean(sibling?.isMarried);
  const self = buildPerson(
    kind,
    sibling?.name,
    sibling?.occupation,
    sibling?.city,
    sibling?.mobile,
    sibling?.isDeceased,
  );
  if (!self) return null;

  const spouseRole = kind === t('profileView.family.sister')
    ? t('profileView.family.husband')
    : kind === t('profileView.family.brother')
      ? t('profileView.family.wife')
      : t('profileView.family.spouse');
  const related = {
    spouse: buildPerson(
      spouseRole,
      sibling?.spouseName,
      sibling?.spouseOccupation,
      sibling?.spouseCity,
      sibling?.spouseMobile,
      sibling?.spouseIsDeceased,
    ),
    fatherInLaw: buildPerson(
      t('profileView.family.fatherInLaw'),
      sibling?.filName,
      sibling?.filOccupation,
      sibling?.filCity,
      sibling?.filMobile,
      sibling?.filIsDeceased,
    ),
  };

  return { key: sibling?.id || self.name, kind, isMarried, self, related };
}

function FactRow({ kind, value, className = '' }) {
  if (!value) return null;
  const style = FACT_STYLE[kind] || FACT_STYLE.occupation;
  const Icon = style.Icon;
  return (
    <span className={`inline-flex min-w-0 flex-1 items-center gap-1 text-[13px] font-bold leading-snug ${style.className} ${className}`.trim()}>
      <Icon className="w-3.5 h-3.5 flex-shrink-0 opacity-95" aria-hidden="true" strokeWidth={2.5} />
      <SingleLineFitText
        as="span"
        className="min-w-0 flex-1 text-[13px] font-bold leading-snug"
        minFontPx={9}
        title={value}
      >
        {value}
      </SingleLineFitText>
    </span>
  );
}

function FactList({ facts = [] }) {
  if (!facts.length) return null;
  // One fact per row: occupation → location → phone (under the name).
  const ordered = ['occupation', 'location', 'mobile']
    .map((kind) => facts.find((f) => f.kind === kind))
    .filter(Boolean);
  return (
    <div className="mt-1 min-w-0 space-y-0.5">
      {ordered.map((f) => (
        <FactRow key={`${f.kind}-${f.value}`} kind={f.kind} value={f.value} className="w-full flex-none" />
      ))}
    </div>
  );
}

function StatusPill({ married, t }) {
  if (married) {
    return (
      <span className="inline-flex flex-shrink-0 items-center rounded-full bg-[#6B142812] dark:bg-[#E8D5A325] px-2 py-0.5 text-[11px] font-bold text-[#6B1428] dark:text-[#E8D5A3] leading-none">
        {t('profileView.family.married')}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-shrink-0 items-center rounded-full border border-[#D4C4B0] dark:border-[#5A5A5A] px-2 py-0.5 text-[11px] font-bold text-[#4B5563] dark:text-[#D1D5DB] leading-none">
      {t('profileView.family.unmarried')}
    </span>
  );
}

/** Person card — flat in Tal flush sheet; bordered tile otherwise. */
function PersonCard({ role, name, facts = [], trailing = null, flush = false }) {
  if (!name) return null;
  return (
    <div
      className={
        flush
          ? 'h-full min-w-0 py-1.5'
          : 'h-full min-w-0 rounded-xl border border-[#E8DDD4] dark:border-border bg-white/60 dark:bg-[#141414] px-2.5 py-2'
      }
      data-family-person={role || ''}
    >
      <div className="flex min-h-[16px] items-center justify-between gap-1">
        {role ? (
          <p className="min-w-0 text-[11px] font-bold uppercase tracking-[0.06em] text-[#6B1428] dark:text-[#E8D5A3] leading-none">
            {role}
          </p>
        ) : (
          <span />
        )}
        {trailing}
      </div>
      <SingleLineFitText
        as="p"
        className="mt-1 text-[15px] font-bold leading-snug tracking-tight text-foreground"
        minFontPx={11}
        title={name}
      >
        {name}
      </SingleLineFitText>
      <FactList facts={facts} />
    </div>
  );
}

function SiblingBlock({ block, flush = false, t }) {
  const { kind, isMarried, self, related } = block;
  const { spouse, fatherInLaw } = related;

  // Married: couple left–right, father-in-law full row under.
  if (isMarried && (spouse || fatherInLaw)) {
    return (
      <div className="space-y-1" data-sibling-showcase="married">
        <div className={`grid grid-cols-2 ${flush ? 'gap-3' : 'gap-1'}`}>
          <PersonCard
            role={kind}
            name={self.name}
            facts={self.facts}
            trailing={<StatusPill married t={t} />}
            flush={flush}
          />
          {spouse ? (
            <PersonCard
              role={spouse.role}
              name={spouse.name}
              facts={spouse.facts}
              flush={flush}
            />
          ) : (
            <div className="min-w-0" aria-hidden="true" />
          )}
        </div>
        {fatherInLaw ? (
          <PersonCard
            role={fatherInLaw.role}
            name={fatherInLaw.name}
            facts={fatherInLaw.facts}
            flush={flush}
          />
        ) : null}
      </div>
    );
  }

  return (
    <PersonCard
      role={kind}
      name={self.name}
      facts={self.facts}
      trailing={<StatusPill married={isMarried} t={t} />}
      flush={flush}
    />
  );
}

function ExpandMore({ hiddenCount, expanded, onExpand, onCollapse, singular, plural, t }) {
  if (hiddenCount <= 0) return null;
  const word = hiddenCount === 1 ? singular : plural;
  if (!expanded) {
    return (
      <button
        type="button"
        onClick={onExpand}
        className="mt-1.5 inline-flex items-center text-[13px] font-bold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline"
      >
        {t('profileView.family.moreCount', { count: hiddenCount, word })}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onCollapse}
      className="mt-1.5 inline-flex items-center text-[13px] font-bold text-[#4B5563] dark:text-[#D1D5DB] underline-offset-2 hover:underline"
    >
      {t('profileView.family.showLess')}
    </button>
  );
}

function RelativeGroup({ group, people, flush = false, t }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? people : people.slice(0, PER_GROUP_VISIBLE);
  const hidden = Math.max(0, people.length - PER_GROUP_VISIBLE);
  const showRole = group.key === 'CUSTOM';

  return (
    <div className="mb-1.5 last:mb-0" data-relative-group={group.key}>
      <p className="text-[12px] font-bold text-[#6B1428] dark:text-[#E8D5A3] mb-1.5">
        {people.length > 1 ? `${group.plural} · ${people.length}` : group.label}
      </p>
      <div className={`grid grid-cols-2 ${flush ? 'gap-3' : 'gap-1'}`}>
        {visible.map((p) => (
          <PersonCard
            key={p.key}
            role={showRole ? p.role : group.label}
            name={p.name}
            facts={p.facts}
            flush={flush}
          />
        ))}
      </div>
      <ExpandMore
        hiddenCount={hidden}
        expanded={expanded}
        singular={group.label}
        plural={group.plural}
        onExpand={() => setExpanded(true)}
        onCollapse={() => setExpanded(false)}
        t={t}
      />
    </div>
  );
}

function DisclosurePanel({ id, title, count = null, preview = null, open, onToggle, children }) {
  const countLabel = count != null && count > 0 ? ` · ${count}` : '';
  return (
    <div className="border-t border-[#E8DDD4]/80 dark:border-border" data-family-disclosure={id}>
      <button
        type="button"
        onClick={() => onToggle(id)}
        aria-expanded={open}
        className="w-full min-h-[44px] flex items-center justify-between gap-2 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
      >
        <span className="min-w-0 flex-1">
          <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#6B1428] dark:text-[#E8D5A3]">
            {title}{countLabel}
          </span>
          {!open && preview ? (
            <span className="mt-0.5 block text-[13px] font-semibold leading-snug text-[#374151] dark:text-[#D1D5DB] line-clamp-1">
              {preview}
            </span>
          ) : null}
        </span>
        <ChevronDown
          className={`w-4 h-4 flex-shrink-0 text-[#6B1428] dark:text-[#E8D5A3] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open ? <div className="pb-2">{children}</div> : null}
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-1.5 mb-1.5">
      <span className="h-3.5 w-[3px] rounded-full bg-[#C4A35A] dark:bg-[#E8D5A3]" aria-hidden="true" />
      <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#6B1428] dark:text-[#E8D5A3] leading-none">
        {children}
      </p>
    </div>
  );
}

/**
 * @param {{
 *   profile: object,
 *   siblings?: array,
 *   className?: string,
 *   isOwnProfile?: boolean,
 *   onEditFamily?: () => void,
 * }} props
 */
export function ProfileFamilyCard({
  profile,
  siblings: siblingsProp = null,
  className = '',
  flush = false,
  isOwnProfile = false,
  onEditFamily = null,
}) {
  const { t } = useTranslation();
  const relativeGroupsMeta = useMemo(
    () => RELATIVE_GROUP_DEFS.map((def) => ({
      key: def.key,
      label: t(`profileView.family.${def.labelKey}`),
      plural: t(`profileView.family.${def.pluralKey}`),
    })),
    [t],
  );

  const siblings = useMemo(() => {
    if (Array.isArray(siblingsProp)) return siblingsProp;
    return (profile?.siblings || []).map((s) => ({
      ...s,
      typeLabel: s.type === 'SISTER'
        ? t('profileView.family.sister')
        : s.type === 'BROTHER'
          ? t('profileView.family.brother')
          : s.typeLabel,
    }));
  }, [profile?.siblings, siblingsProp, t]);

  const parents = useMemo(() => ([
    buildPerson(t('profileView.family.father'), profile?.fatherName, profile?.fatherOccupation, profile?.fatherCity, profile?.fatherMobile, profile?.fatherIsDeceased),
    buildPerson(t('profileView.family.mother'), profile?.motherName, profile?.motherOccupation, profile?.motherCity, profile?.motherMobile, profile?.motherIsDeceased),
  ].filter(Boolean)), [profile, t]);

  const grandparents = useMemo(() => ([
    buildPerson(t('profileView.family.paternal'), profile?.paternalGrandName, null, profile?.paternalGrandCity, profile?.paternalGrandMobile, profile?.paternalGrandIsDeceased),
    buildPerson(t('profileView.family.maternal'), profile?.maternalGrandName, null, profile?.maternalGrandCity, profile?.maternalGrandMobile, profile?.maternalGrandIsDeceased),
  ].filter(Boolean)), [profile, t]);

  const siblingBlocks = useMemo(
    () => siblings.map((s) => buildSiblingBlock(s, t)).filter(Boolean),
    [siblings, t],
  );

  const relativeGroups = useMemo(() => {
    const list = Array.isArray(profile?.relatives) ? profile.relatives : [];
    return relativeGroupsMeta.map((group) => {
      const people = list
        .filter((r) => String(r.category || 'CUSTOM').toUpperCase() === group.key)
        .map((r, i) => {
          const p = buildPerson(
            cleanText(r.customRelation) || group.label,
            r.name,
            null,
            r.city,
            r.mobile,
            r.isDeceased,
          );
          return p ? { ...p, key: r.id || `${group.key}-${i}` } : null;
        })
        .filter(Boolean);
      return { group, people };
    }).filter((g) => g.people.length > 0);
  }, [profile?.relatives, relativeGroupsMeta]);

  const addresses = useMemo(() => {
    const list = Array.isArray(profile?.addresses) ? profile.addresses : [];
    return list.map((addr, i) => {
      const line1 = cleanText(addr?.line1);
      const cityPin = [cleanText(addr?.city), cleanText(addr?.pincode)].filter(Boolean).join(', ');
      const legacy = [cleanText(addr?.label), line1, cityPin].filter(Boolean).join(', ');
      const value = line1 && !cleanText(addr?.label) && !cleanText(addr?.city) && !cleanText(addr?.pincode)
        ? line1
        : (legacy || line1);
      if (!value) return null;
      return { key: addr?.id || `addr-${i}`, value };
    }).filter(Boolean);
  }, [profile?.addresses]);

  const familyTypeRaw = cleanText(profile?.familyType);
  const familyType = familyTypeRaw
    ? (profileValueLabel(t, 'familyType', familyTypeRaw) || familyTypeRaw)
    : null;
  // Nuclear defaults to living with parents when unset.
  const livingWithLabel = familyTypeRaw === 'Nuclear'
    ? (profile?.livesWithParents === false
      ? t('profileView.family.notLivingWithParents')
      : t('profileView.family.livingWithParents'))
    : null;
  const relativeCount = relativeGroups.reduce((n, g) => n + g.people.length, 0);

  const grandparentsPreview = grandparents
    .map((p) => [p.role, shortName(p.name)].filter(Boolean).join(' '))
    .join(' · ') || null;

  const relativesPreview = relativeGroups.length
    ? relativeGroups
      .map(({ group, people }) => (
        people.length === 1 ? group.label : `${people.length} ${group.plural}`
      ))
      .join(' · ')
    : null;

  const addressesPreview = addresses.length
    ? addresses.map((a) => a.value).join(' · ')
    : null;

  const [cardOpen, setCardOpen] = useState(true);
  const [openSecondary, setOpenSecondary] = useState(null);
  const toggleSecondary = (id) => {
    setOpenSecondary((prev) => (prev === id ? null : id));
  };

  const hasAny = Boolean(
    familyType
    || parents.length
    || grandparents.length
    || siblingBlocks.length
    || relativeCount
    || addresses.length,
  );

  if (!hasAny && !(isOwnProfile && onEditFamily)) return null;

  const marriedBlocks = siblingBlocks.filter((b) => b.isMarried);
  const unmarriedBlocks = siblingBlocks.filter((b) => !b.isMarried);
  const hasBody = Boolean(
    parents.length
    || siblingBlocks.length
    || grandparents.length
    || relativeCount
    || addresses.length,
  );

  return (
    <section
      id={sectionDomId('family')}
      data-profile-section="family"
      data-profile-story-shell="family"
      data-family-card-open={cardOpen ? 'true' : 'false'}
      className={`${flush ? PROFILE_SHEET_SECTION_CLASS : PROFILE_SECTION_CARD_CLASS} ${className}`.trim()}
    >
      <button
        type="button"
        onClick={() => setCardOpen((v) => !v)}
        aria-expanded={cardOpen}
        className="w-full flex items-start justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
      >
        <div className="min-w-0 flex-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <p className={PROFILE_SECTION_TITLE_CLASS}>
            {t('profileView.family.title')}
          </p>
          {familyType || livingWithLabel ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              {familyType ? (
                <span className="inline-flex items-center rounded-full bg-[#6B1428] dark:bg-[#E8D5A3] px-2.5 py-1 text-[13px] font-bold text-white dark:text-[#1A1418] leading-none">
                  {familyType}
                </span>
              ) : null}
              {livingWithLabel ? (
                <span className="inline-flex items-center rounded-full border border-[#E8DDD4] dark:border-border bg-white/70 dark:bg-[#2A2226] px-2.5 py-1 text-[12px] font-bold text-[#6B1428] dark:text-[#E8D5A3] leading-none">
                  {livingWithLabel}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
        {hasBody ? (
          <ChevronDown
            className={`mt-1.5 w-5 h-5 flex-shrink-0 text-[#6B1428] dark:text-[#E8D5A3] transition-transform ${cardOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        ) : null}
      </button>

      {cardOpen && hasBody ? (
        <div className="mt-3">
          {parents.length ? (
            <div className="pt-3 border-t border-[#E8DDD4]/80 dark:border-border">
              <SectionTitle>{t('profileView.family.parents')}</SectionTitle>
              <div className={`grid grid-cols-2 ${flush ? 'gap-3' : 'gap-1'}`}>
                {parents.map((p) => (
                  <PersonCard
                    key={p.role}
                    role={p.role}
                    name={p.name}
                    facts={p.facts}
                    flush={flush}
                  />
                ))}
              </div>
            </div>
          ) : isOwnProfile && onEditFamily ? (
            <div className="pt-3 border-t border-[#E8DDD4]/80 dark:border-border">
              <OwnProfileFillCue
                label={t('profileView.family.parents')}
                hint={t('profileView.family.addParentsHint')}
                onEdit={onEditFamily}
              />
            </div>
          ) : null}

          {siblingBlocks.length ? (
            <div className="mt-2.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border" data-siblings-showcase="">
              <SectionTitle>{t('profileView.family.siblings')}</SectionTitle>
              <div className="flex flex-col gap-1.5">
                {unmarriedBlocks.length === 1 ? (
                  <SiblingBlock key={unmarriedBlocks[0].key} block={unmarriedBlocks[0]} flush={flush} t={t} />
                ) : unmarriedBlocks.length > 1 ? (
                  <div className={`grid grid-cols-2 ${flush ? 'gap-3' : 'gap-1'}`}>
                    {unmarriedBlocks.map((block) => (
                      <SiblingBlock key={block.key} block={block} flush={flush} t={t} />
                    ))}
                  </div>
                ) : null}
                {marriedBlocks.map((block) => (
                  <SiblingBlock key={block.key} block={block} flush={flush} t={t} />
                ))}
              </div>
            </div>
          ) : null}

          {grandparents.length ? (
            <DisclosurePanel
              id="grandparents"
              title={t('profileView.family.grandparents')}
              count={grandparents.length}
              preview={grandparentsPreview}
              open={openSecondary === 'grandparents'}
              onToggle={toggleSecondary}
            >
              <div className={`grid grid-cols-2 ${flush ? 'gap-3' : 'gap-1'}`}>
                {grandparents.map((p) => (
                  <PersonCard key={p.role} role={p.role} name={p.name} facts={p.facts} flush={flush} />
                ))}
              </div>
            </DisclosurePanel>
          ) : null}

          {relativeCount ? (
            <DisclosurePanel
              id="relatives"
              title={t('profileView.family.relatives')}
              count={relativeCount}
              preview={relativesPreview}
              open={openSecondary === 'relatives'}
              onToggle={toggleSecondary}
            >
              <div className="flex flex-col">
                {relativeGroups.map(({ group, people }) => (
                  <RelativeGroup key={group.key} group={group} people={people} flush={flush} t={t} />
                ))}
              </div>
            </DisclosurePanel>
          ) : null}

          {addresses.length ? (
            <DisclosurePanel
              id="addresses"
              title={t('profileView.family.addresses')}
              count={addresses.length}
              preview={addressesPreview}
              open={openSecondary === 'addresses'}
              onToggle={toggleSecondary}
            >
              <div className="flex flex-col gap-1">
                {addresses.map((a) => (
                  <div
                    key={a.key}
                    className={
                      flush
                        ? 'py-2'
                        : 'rounded-xl border border-[#E8DDD4] dark:border-border bg-white/60 dark:bg-[#141414] px-2.5 py-2'
                    }
                  >
                    <p className="flex items-start gap-1.5 text-[14px] font-bold leading-snug text-[#6B5344] dark:text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden="true" strokeWidth={2.5} />
                      <span className="text-foreground">{a.value}</span>
                    </p>
                  </div>
                ))}
              </div>
            </DisclosurePanel>
          ) : null}
        </div>
      ) : isOwnProfile && onEditFamily ? (
        <div className="mt-3 pt-3 border-t border-[#E8DDD4]/80 dark:border-border">
          <OwnProfileFillCue
            label={t('profileView.family.family')}
            hint={t('profileView.family.addFamilyHint')}
            onEdit={onEditFamily}
          />
        </div>
      ) : null}
    </section>
  );
}
