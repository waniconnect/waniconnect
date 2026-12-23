import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Check, ChevronRight, Gem } from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, BrandNavLockup, PAGE_HEADER_ROW_CLASS, PAGE_HEADER_SHELL_CLASS } from '../common/navbar';
import {
  addWeddingBudget,
  addWeddingGuest,
  addWeddingItem,
  getWeddingPlan,
  startWeddingPlan,
  toggleWeddingGuest,
  toggleWeddingItem,
  updateWeddingItem,
  updateWeddingPlan,
  updateWeddingProgram,
} from '../../services/weddingService';
import { createVendorInvite } from '../../services/vendorService';
import {
  weddingBtn,
  weddingCard,
  weddingGoldBtn,
  weddingHeading,
  weddingMuted,
  weddingPageBg,
} from './weddingChrome';

function daysUntil(date) {
  if (!date) return null;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(0, 0, 0, 0);
  return Math.round((end - start) / 86400000);
}

export function WeddingPlannerScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { key } = useParams();
  const mr = String(i18n.language || '').startsWith('mr');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [side, setSide] = useState('');
  const [weddingDate, setWeddingDate] = useState('');
  const [city, setCity] = useState('');
  const [tab, setTab] = useState('programs');
  const [customTitle, setCustomTitle] = useState('');
  const [guestName, setGuestName] = useState('');
  const [budgetTitle, setBudgetTitle] = useState('');
  const [budgetEst, setBudgetEst] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const next = await getWeddingPlan();
      setData(next);
      if (next?.inferredSide) setSide(next.inferredSide);
    } catch (err) {
      setError(err?.response?.data?.message || t('wedding.loadError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const plan = data?.plan;
  const program = useMemo(
    () => plan?.programs?.find((p) => p.key === key) || null,
    [plan, key],
  );

  const start = async () => {
    try {
      const next = await startWeddingPlan({
        side: side || undefined,
        weddingDate: weddingDate || undefined,
        city: city || undefined,
      });
      setData(next);
    } catch (err) {
      setError(err?.response?.data?.message || t('wedding.loadError'));
    }
  };

  const tick = async (item) => {
    const next = await toggleWeddingItem(item.id, !item.done);
    setData(next);
  };

  const titleOf = (item) => (mr ? item.titleMr : item.titleEn);
  const nameOf = (p) => (mr ? p.nameMr : p.nameEn);

  return (
    <div className={`wani-app-shell flex overflow-hidden ${weddingPageBg}`}>
      <div className="hidden lg:block"><AppSidebar /></div>
      <div className="flex-1 min-w-0 flex flex-col">
        <header className={PAGE_HEADER_SHELL_CLASS}>
          <div className={PAGE_HEADER_ROW_CLASS}>
            <BrandNavLockup onClick={() => navigate('/home')} />
            <span className={`text-sm font-semibold ${weddingHeading}`}>{t('wedding.tab')}</span>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto px-4 py-4 pb-24">
          {loading ? <p className={weddingMuted}>{t('wedding.loading')}</p> : null}
          {error ? <p className="text-sm text-red-700 mb-3">{error}</p> : null}

          {!loading && data && !data.started ? (
            <div className={`${weddingCard} p-5`}>
              <div className="w-12 h-12 rounded-2xl bg-[#E8D5A3]/50 flex items-center justify-center mb-3">
                <Gem className="w-6 h-6 text-[#6B1428]" />
              </div>
              <h1 className={`text-xl font-semibold ${weddingHeading}`}>{t('wedding.startTitle')}</h1>
              <p className={`mt-2 text-sm ${weddingMuted}`}>{t('wedding.startBody')}</p>
              <label className="block mt-4 text-sm font-medium">{t('wedding.side')}</label>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => setSide('GROOM')} className={`flex-1 rounded-xl border px-3 py-3 text-sm ${side === 'GROOM' ? 'border-[#6B1428] bg-[#F8ECEF]' : 'border-[#E8DDD4]'}`}>{t('wedding.boySide')}</button>
                <button type="button" onClick={() => setSide('BRIDE')} className={`flex-1 rounded-xl border px-3 py-3 text-sm ${side === 'BRIDE' ? 'border-[#6B1428] bg-[#F8ECEF]' : 'border-[#E8DDD4]'}`}>{t('wedding.girlSide')}</button>
              </div>
              <label className="block mt-4 text-sm font-medium">{t('wedding.date')}</label>
              <input type="date" value={weddingDate} onChange={(e) => setWeddingDate(e.target.value)} className="mt-2 w-full rounded-xl border border-[#E8DDD4] px-3 py-3" />
              <label className="block mt-4 text-sm font-medium">{t('wedding.city')}</label>
              <input value={city} onChange={(e) => setCity(e.target.value)} className="mt-2 w-full rounded-xl border border-[#E8DDD4] px-3 py-3" />
              <button type="button" onClick={start} className={`${weddingBtn} w-full mt-5`}>{t('wedding.startCta')}</button>
            </div>
          ) : null}

          {!loading && plan && !program ? (
            <>
              <div className={`${weddingCard} p-4 mb-4`}>
                <p className={`text-xs uppercase tracking-wide ${weddingMuted}`}>{plan.side === 'GROOM' ? t('wedding.boySide') : t('wedding.girlSide')}</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={async () => setData(await updateWeddingPlan({ side: 'GROOM' }))} className={`flex-1 rounded-xl border px-3 py-2 text-xs ${plan.side === 'GROOM' ? 'border-[#6B1428] bg-[#F8ECEF]' : 'border-[#E8DDD4]'}`}>{t('wedding.boySide')}</button>
                  <button type="button" onClick={async () => setData(await updateWeddingPlan({ side: 'BRIDE' }))} className={`flex-1 rounded-xl border px-3 py-2 text-xs ${plan.side === 'BRIDE' ? 'border-[#6B1428] bg-[#F8ECEF]' : 'border-[#E8DDD4]'}`}>{t('wedding.girlSide')}</button>
                </div>
                <h1 className={`text-xl font-semibold ${weddingHeading}`}>{t('wedding.homeTitle')}</h1>
                <p className={`text-sm mt-1 ${weddingMuted}`}>
                  {plan.progress?.done || 0}/{plan.progress?.total || 0} {t('wedding.ticked')}
                  {daysUntil(plan.weddingDate) != null ? ` · ${daysUntil(plan.weddingDate)} ${t('wedding.days')}` : ''}
                </p>
                {plan.nextProgramKey ? (
                  <button type="button" onClick={() => navigate(`/wedding/program/${plan.nextProgramKey}`)} className={`${weddingGoldBtn} mt-3`}>
                    {t('wedding.nextProgram')}
                  </button>
                ) : null}
              </div>
              <div className="flex gap-2 mb-4 overflow-x-auto">
                {['programs', 'prep', 'vendors', 'inbox'].map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (id === 'vendors') navigate('/wedding/vendors');
                      else if (id === 'inbox') navigate('/wedding/inbox');
                      else setTab(id);
                    }}
                    className={`px-3 py-2 rounded-full text-sm whitespace-nowrap ${tab === id ? 'bg-[#6B1428] text-white' : 'bg-white border border-[#E8DDD4]'}`}
                  >
                    {t(`wedding.tabs.${id}`)}
                  </button>
                ))}
              </div>
              {tab === 'programs' ? (
                <div className="space-y-2">
                  {plan.programs.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => navigate(`/wedding/program/${p.key}`)}
                      className={`${weddingCard} w-full p-4 flex items-center gap-3 text-left`}
                    >
                      <span className="w-8 h-8 rounded-full bg-[#F8ECEF] text-[#6B1428] text-xs font-bold flex items-center justify-center">{p.sortOrder}</span>
                      <span className="flex-1 min-w-0">
                        <span className={`block font-semibold ${weddingHeading}`}>{nameOf(p)}</span>
                        <span className={`text-xs ${weddingMuted}`}>{p.skipped ? t('wedding.skipped') : `${p.doneCount}/${p.totalCount}`} · {mr ? p.hostMr : p.hostEn}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#7A5C20]" />
                    </button>
                  ))}
                </div>
              ) : null}
              {tab === 'prep' ? (
                <div className="space-y-4">
                  <div className={`${weddingCard} p-4`}>
                    <h2 className={`font-semibold ${weddingHeading}`}>{t('wedding.standardPrep')}</h2>
                    <div className="mt-3 space-y-2">
                      {(plan.standardItems || []).map((item) => (
                        <button key={item.id} type="button" onClick={() => tick(item)} className="w-full flex items-center gap-3 text-left">
                          <span className={`w-6 h-6 rounded-md border flex items-center justify-center ${item.done ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'border-[#E8DDD4]'}`}>
                            {item.done ? <Check className="w-4 h-4" /> : null}
                          </span>
                          <span className={item.done ? 'line-through text-[#9A8470]' : weddingHeading}>{titleOf(item)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={`${weddingCard} p-4`}>
                    <h2 className={`font-semibold ${weddingHeading}`}>{t('wedding.guests')}</h2>
                    <div className="mt-2 flex gap-2">
                      <input value={guestName} onChange={(e) => setGuestName(e.target.value)} className="flex-1 rounded-xl border border-[#E8DDD4] px-3 py-2" placeholder={t('wedding.guestName')} />
                      <button type="button" className={weddingBtn} onClick={async () => { if (!guestName.trim()) return; setData(await addWeddingGuest({ name: guestName })); setGuestName(''); }}>{t('wedding.add')}</button>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {(plan.guests || []).map((g) => (
                        <li key={g.id}>
                          <button type="button" onClick={async () => setData(await toggleWeddingGuest(g.id))} className="text-sm">
                            {g.attending ? '✓' : '○'} {g.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className={`${weddingCard} p-4`}>
                    <h2 className={`font-semibold ${weddingHeading}`}>{t('wedding.budget')}</h2>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <input value={budgetTitle} onChange={(e) => setBudgetTitle(e.target.value)} className="rounded-xl border border-[#E8DDD4] px-3 py-2" placeholder={t('wedding.budgetItem')} />
                      <input value={budgetEst} onChange={(e) => setBudgetEst(e.target.value)} className="rounded-xl border border-[#E8DDD4] px-3 py-2" placeholder={t('wedding.estimated')} />
                    </div>
                    <button type="button" className={`${weddingBtn} mt-2`} onClick={async () => { if (!budgetTitle.trim()) return; setData(await addWeddingBudget({ category: 'General', title: budgetTitle, estimated: Number(budgetEst) || 0 })); setBudgetTitle(''); setBudgetEst(''); }}>{t('wedding.add')}</button>
                    <ul className="mt-3 space-y-1 text-sm">
                      {(plan.budgetItems || []).map((b) => (
                        <li key={b.id}>{b.title}: ₹{b.estimated}{b.paidBy ? ` · ${b.paidBy}` : ''}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    className={weddingGoldBtn}
                    onClick={async () => {
                      const invite = await createVendorInvite({});
                      const url = `${window.location.origin}${invite.url}`;
                      try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
                      window.prompt(t('wedding.inviteCopied'), url);
                    }}
                  >
                    {t('wedding.inviteBusiness')}
                  </button>
                </div>
              ) : null}
            </>
          ) : null}

          {!loading && plan && program ? (
            <div>
              <button type="button" onClick={() => navigate('/wedding')} className={`text-sm mb-3 ${weddingMuted}`}>{t('wedding.back')}</button>
              <h1 className={`text-xl font-semibold ${weddingHeading}`}>{nameOf(program)}</h1>
              <p className={`text-sm mt-1 ${weddingMuted}`}>{mr ? program.hostMr : program.hostEn}</p>
              {program.optional ? (
                <button type="button" className={`${weddingGoldBtn} mt-3`} onClick={async () => { setData(await updateWeddingProgram(program.key, { skipped: !program.skipped })); navigate('/wedding'); }}>
                  {program.skipped ? t('wedding.unskip') : t('wedding.skip')}
                </button>
              ) : null}
              <ol className="mt-3 list-decimal pl-5 text-sm space-y-1">
                {(mr ? program.sequenceMr : program.sequenceEn).map((step) => <li key={step}>{step}</li>)}
              </ol>
              <div className="mt-4 grid grid-cols-1 gap-2">
                <input type="date" defaultValue={program.eventDate ? String(program.eventDate).slice(0, 10) : ''} onBlur={async (e) => setData(await updateWeddingProgram(program.key, { eventDate: e.target.value || null }))} className="rounded-xl border border-[#E8DDD4] px-3 py-2" />
                <input type="time" defaultValue={program.eventTime || ''} onBlur={async (e) => setData(await updateWeddingProgram(program.key, { eventTime: e.target.value || null }))} className="rounded-xl border border-[#E8DDD4] px-3 py-2" />
                <input defaultValue={program.venue || ''} placeholder={t('wedding.venue')} onBlur={async (e) => setData(await updateWeddingProgram(program.key, { venue: e.target.value }))} className="rounded-xl border border-[#E8DDD4] px-3 py-2" />
                <textarea defaultValue={program.notes || ''} placeholder={t('wedding.notes')} onBlur={async (e) => setData(await updateWeddingProgram(program.key, { notes: e.target.value }))} className="rounded-xl border border-[#E8DDD4] px-3 py-2" />
              </div>
              {['SAMAGRI', 'TASK'].map((kind) => (
                <div key={kind} className={`${weddingCard} p-4 mt-4`}>
                  <h2 className={`font-semibold ${weddingHeading}`}>{kind === 'SAMAGRI' ? t('wedding.samagri') : t('wedding.tasks')}</h2>
                  <div className="mt-3 space-y-2">
                    {program.items.filter((i) => i.kind === kind).map((item) => (
                      <div key={item.id} className="flex items-center gap-2">
                        <button type="button" onClick={() => tick(item)} className="flex flex-1 items-center gap-3 text-left">
                          <span className={`w-6 h-6 rounded-md border flex items-center justify-center ${item.done ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'border-[#E8DDD4]'}`}>
                            {item.done ? <Check className="w-4 h-4" /> : null}
                          </span>
                          <span className={item.done ? 'line-through text-[#9A8470]' : weddingHeading}>{titleOf(item)}</span>
                        </button>
                        <input
                          defaultValue={item.quantity || ''}
                          placeholder={t('wedding.qty')}
                          onBlur={async (e) => setData(await updateWeddingItem(item.id, { quantity: e.target.value }))}
                          className="w-16 rounded-lg border border-[#E8DDD4] px-2 py-1 text-xs"
                        />
                        <button type="button" className={`text-xs ${weddingMuted}`} onClick={async () => {
                          const next = window.prompt(t('wedding.rename'), titleOf(item));
                          if (!next) return;
                          setData(await updateWeddingItem(item.id, mr ? { titleMr: next, titleEn: item.titleEn } : { titleEn: next, titleMr: item.titleMr }));
                        }}>{t('wedding.rename')}</button>
                        <button type="button" className={`text-xs ${weddingMuted}`} onClick={async () => setData(await updateWeddingItem(item.id, { hidden: true }))}>{t('wedding.hide')}</button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <div className="mt-4 flex gap-2">
                <input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} className="flex-1 rounded-xl border border-[#E8DDD4] px-3 py-2" placeholder={t('wedding.addItem')} />
                <button type="button" className={weddingBtn} onClick={async () => { if (!customTitle.trim()) return; setData(await addWeddingItem({ programKey: program.key, kind: 'TASK', titleEn: customTitle, titleMr: customTitle })); setCustomTitle(''); }}>{t('wedding.add')}</button>
              </div>
            </div>
          ) : null}
        </main>
        <AppNavbar />
      </div>
    </div>
  );
}

export function WeddingProgramScreen() {
  return <WeddingPlannerScreen />;
}
