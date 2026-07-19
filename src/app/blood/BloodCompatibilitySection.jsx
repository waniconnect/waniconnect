import { Droplets } from 'lucide-react';
import { computeRhPregnancyAdvisory } from './bloodCompatibility';

/**
 * BloodCompatibilitySection
 *
 * Props:
 *  myBloodGroup   {string|null}  Viewer's own blood group  (e.g. "B+")
 *  myGender       {string|null}  Viewer's gender           ("MALE" | "FEMALE" | …)
 *  theirBloodGroup{string|null}  Profile's blood group
 *  theirGender    {string|null}  Profile's gender
 */
export function BloodCompatibilitySection({
  myBloodGroup,
  myGender,
  theirBloodGroup,
  theirGender,
  embedded = false,
}) {
  const result = computeRhPregnancyAdvisory(
    myBloodGroup,
    myGender,
    theirBloodGroup,
    theirGender,
  );

  const { indicatorColor, badgeBg, badgeText, iconColor } = LEVEL_STYLES[result.level];

  const body = (
    <>
      <p className='text-xs text-[#6B7280] mb-4 leading-relaxed'>
        Checks the common Rh-factor pregnancy consideration. It is not a marriage,
        fertility, or overall health compatibility score.
      </p>

      {/* Blood group chips */}
      <div className='flex items-center gap-3 mb-4'>
        <BloodChip label='You' group={myBloodGroup} />
        <div className='flex-1 h-px bg-[#E5E7EB]' />
        <BloodChip label='Them' group={theirBloodGroup} />
      </div>

      {/* Result row */}
      <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${indicatorColor}`}>
        <span className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${iconColor}`} />
        <div>
          <p className='text-sm font-semibold text-[#1A1A1A]'>{result.label}</p>
          {result.description && (
            <p className='text-xs text-[#6B7280] mt-0.5 leading-relaxed'>{result.description}</p>
          )}
        </div>
      </div>

      {/* Disclaimer */}
      <p className='text-[10px] text-[#9CA3AF] mt-3 leading-relaxed'>
        Informational only. Blood groups entered in a profile are not a substitute for
        laboratory testing, prenatal antibody screening, or medical advice.
      </p>
    </>
  );

  if (embedded) {
    return <div>{body}</div>;
  }

  return (
    <div className='bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
      {/* Header */}
      <div className='flex items-center justify-between mb-4'>
        <div className='flex items-center gap-2'>
          <Droplets className='w-4 h-4 text-[#6B7280]' />
          <h3 className='text-sm font-semibold text-[#1A1A1A]'>Rh Blood Group Advisory</h3>
        </div>
        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${badgeBg} ${badgeText}`}>
          {LEVEL_BADGE[result.level]}
        </span>
      </div>
      {body}
    </div>
  );
}

function BloodChip({ label, group }) {
  return (
    <div className='flex flex-col items-center gap-1'>
      <p className='text-[10px] text-[#9CA3AF] uppercase tracking-widest'>{label}</p>
      {group ? (
        <span className='text-sm font-bold text-[#1A1A1A] bg-[#F3F4F6] rounded-lg px-3 py-1.5 min-w-[48px] text-center'>
          {group}
        </span>
      ) : (
        <span className='text-xs text-[#9CA3AF] bg-[#F3F4F6] rounded-lg px-3 py-1.5 min-w-[48px] text-center'>
          —
        </span>
      )}
    </div>
  );
}

const LEVEL_STYLES = {
  good: {
    indicatorColor: 'bg-[#F0FDF4] border-[#BBF7D0]',
    badgeBg:        'bg-[#DCFCE7]',
    badgeText:      'text-[#16A34A]',
    iconColor:      'bg-[#22C55E]',
  },
  attention: {
    indicatorColor: 'bg-[#FFFBEB] border-[#FDE68A]',
    badgeBg:        'bg-[#FEF9C3]',
    badgeText:      'text-[#CA8A04]',
    iconColor:      'bg-[#F59E0B]',
  },
  unknown: {
    indicatorColor: 'bg-[#F8F9FB] border-[#E5E7EB]',
    badgeBg:        'bg-[#F3F4F6]',
    badgeText:      'text-[#6B7280]',
    iconColor:      'bg-[#D1D5DB]',
  },
};

const LEVEL_BADGE = {
  good:      'CLEAR',
  attention: 'ADVISORY',
  unknown:   'UNKNOWN',
};
