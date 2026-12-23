import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronLeft, ChevronRight, Gem } from 'lucide-react';
import { AppDateInput } from '../components/AppDateInput';
import { AppTimeInput } from '../components/AppTimeInput';
import { CityOnlyAutocomplete } from '../components/CityOnlyAutocomplete';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  addWeddingBudget,
  addWeddingGuest,
  addWeddingItem,
  deleteWeddingItem,
  getWeddingPlan,
  startWeddingPlan,
  toggleWeddingGuest,
  toggleWeddingItem,
  updateWeddingItem,
  updateWeddingPlan,
  updateWeddingProgram,
} from '../../services/weddingService';
import { createVendorInvite } from '../../services/vendorService';
import { WeddingShell } from './WeddingShell';
import { WeddingChecklistCard, WeddingProgress } from './WeddingChecklist';
import { WeddingItemSheet } from './WeddingItemSheet';
import {
  weddingBtn,
  weddingCard,
  weddingField,
  weddingGoldBtn,
  weddingHeading,
  weddingMuted,
  weddingWell,
} from './weddingChrome';

function daysUntil(date) {
  if (!date) return null;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(0, 0, 0, 0);
  return Math.round((end - start) / 86400000);
}

function toIso(value) {
  if (!value) return '';
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
}

function useWeddingPlanState() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await getWeddingPlan());
    } catch (err) {
      setError(err?.response?.data?.message || t('wedding.loadError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  return { data, setData, loading, error, setError, t };
}

function useChecklistEditor(setData, mr) {
  const [editing, setEditing] = useState(null);

  const saveEdit = async ({ title, quantity }) => {
    if (!editing) return;
    setData(await updateWeddingItem(editing.id, {
      ...(mr ? { titleMr: title, titleEn: editing.titleEn || title } : { titleEn: title, titleMr: editing.titleMr || title }),
      quantity: quantity || null,
    }));
  };

  const removeItem = async (item = editing) => {
    if (!item) return;
    setData(await deleteWeddingItem(item.id));
    setEditing(null);
  };

  return { editing, setEditing, saveEdit, removeItem };
}

function StartPlanCard({ data, setData, setError }) {
  const { t } = useTranslation();
  const [side, setSide] = useState(data?.inferredSide || '');
  const [weddingDate, setWeddingDate] = useState('');
  const [city, setCity] = useState('');

  const start = async () => {
    try {
      setData(await startWeddingPlan({
        side: side || undefined,
        weddingDate: weddingDate || undefined,
        city: city || undefined,
      }));
    } catch (err) {
      setError(err?.response?.data?.message || t('wedding.loadError'));
    }
  };

  return (
    <div className={`${weddingCard} p-5`}>
      <div className={`w-12 h-12 rounded-2xl ${weddingWell} flex items-center justify-center mb-3`}>
        <Gem className="w-6 h-6 text-[#6B1428]" />
      </div>
      <h1 className={`text-xl font-semibold ${weddingHeading}`}>{t('wedding.startTitle')}</h1>
      <p className={`mt-2 text-sm ${weddingMuted}`}>{t('wedding.startBody')}</p>
      <label className={`block mt-4 text-sm font-medium ${weddingHeading}`}>{t('wedding.side')}</label>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {['GROOM', 'BRIDE'].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setSide(value)}
            className={`min-h-[48px] rounded-2xl border px-3 text-sm font-semibold ${
              side === value ? 'border-[#6B1428] bg-[#F8ECEF] text-[#6B1428]' : 'border-[#E8DDD4] bg-white'
            }`}
          >
            {value === 'GROOM' ? t('wedding.boySide') : t('wedding.girlSide')}
          </button>
        ))}
      </div>
      <label className={`block mt-4 text-sm font-medium ${weddingHeading}`}>{t('wedding.date')}</label>
      <div className="mt-2">
        <AppDateInput value={weddingDate} onChange={setWeddingDate} title={t('wedding.date')} placeholder={t('wedding.pickDate')} saveLabel={t('wedding.saveDate')} />
      </div>
      <label className={`block mt-4 text-sm font-medium ${weddingHeading}`}>{t('wedding.city')}</label>
      <div className="mt-2">
        <CityOnlyAutocomplete value={city} onChange={(next) => setCity(next)} placeholder={t('wedding.cityPlaceholder')} />
      </div>
      <button type="button" onClick={start} className={`${weddingBtn} w-full mt-5`}>{t('wedding.startCta')}</button>
    </div>
  );
}

export function WeddingPlannerScreen() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const mr = String(i18n.language || '').startsWith('mr');
  const { data, setData, loading, error, setError } = useWeddingPlanState();
  const [guestName, setGuestName] = useState('');
  const [budgetTitle, setBudgetTitle] = useState('');
  const [budgetEst, setBudgetEst] = useState('');
  const [prepOpen, setPrepOpen] = useState(true);
  const [inviteUrl, setInviteUrl] = useState('');
  const plan = data?.plan;
  const titleOf = (item) => (mr ? item.titleMr : item.titleEn);
  const nameOf = (p) => (mr ? p.nameMr : p.nameEn);
  const editor = useChecklistEditor(setData, mr);

  return (
    <WeddingShell>
      {loading ? <p className={weddingMuted}>{t('wedding.loading')}</p> : null}
      {error ? <p className="text-sm text-red-700 mb-3">{error}</p> : null}
      {!loading && data && !data.started ? <StartPlanCard data={data} setData={setData} setError={setError} /> : null}
      {!loading && plan ? (
        <div className="space-y-4">
          <div className={`${weddingCard} p-4`}>
            <p className={`text-xs uppercase tracking-wide ${weddingMuted}`}>
              {plan.side === 'GROOM' ? t('wedding.boySide') : t('wedding.girlSide')}
            </p>
            <h1 className={`mt-1 text-xl font-semibold ${weddingHeading}`}>{t('wedding.homeTitle')}</h1>
            <p className={`text-sm mt-1 ${weddingMuted}`}>
              {plan.city || t('wedding.city')}
              {plan.weddingDate ? ` · ${toIso(plan.weddingDate)}` : ''}
              {daysUntil(plan.weddingDate) != null ? ` · ${daysUntil(plan.weddingDate)} ${t('wedding.days')}` : ''}
            </p>
            <div className="mt-3">
              <WeddingProgress
                done={plan.progress?.done || 0}
                total={plan.progress?.total || 0}
                label={t('wedding.ticked')}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Select
                value={plan.side}
                onValueChange={async (side) => setData(await updateWeddingPlan({ side }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="GROOM">{t('wedding.boySide')}</SelectItem>
                  <SelectItem value="BRIDE">{t('wedding.girlSide')}</SelectItem>
                </SelectContent>
              </Select>
              <AppDateInput
                value={toIso(plan.weddingDate)}
                onChange={async (weddingDate) => setData(await updateWeddingPlan({ weddingDate }))}
                title={t('wedding.date')}
                placeholder={t('wedding.pickDate')}
                saveLabel={t('wedding.saveDate')}
              />
            </div>
            {plan.nextProgramKey ? (
              <button type="button" onClick={() => navigate(`/wedding/program/${plan.nextProgramKey}`)} className={`${weddingGoldBtn} mt-3 w-full`}>
                {t('wedding.nextProgram')}
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => navigate('/wedding/plan')}
            className={`${weddingCard} w-full p-4 flex items-center gap-3 text-left`}
          >
            <span className="flex-1">
              <span className={`block font-semibold ${weddingHeading}`}>{t('wedding.programs')}</span>
              <span className={`text-xs ${weddingMuted}`}>{plan.programs?.length || 0} {t('wedding.programCount')}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#7A5C20]" />
          </button>

          {(plan.programs || []).slice(0, 3).map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => navigate(`/wedding/program/${p.key}`)}
              className={`${weddingCard} w-full p-4 text-left`}
            >
              <div className="flex items-center gap-3">
                <span className={`w-8 h-8 rounded-full ${weddingWell} text-[#6B1428] text-xs font-bold flex items-center justify-center`}>{p.sortOrder}</span>
                <span className="flex-1 min-w-0">
                  <span className={`block font-semibold ${weddingHeading}`}>{nameOf(p)}</span>
                  <span className={`text-xs ${weddingMuted}`}>{p.skipped ? t('wedding.skipped') : `${p.doneCount}/${p.totalCount}`}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#7A5C20]" />
              </div>
            </button>
          ))}

          <div className={`${weddingCard} overflow-hidden`}>
            <button type="button" onClick={() => setPrepOpen((v) => !v)} className="w-full p-4 flex items-center justify-between text-left">
              <span>
                <span className={`block font-semibold ${weddingHeading}`}>{t('wedding.standardPrep')}</span>
                <span className={`text-xs ${weddingMuted}`}>{t('wedding.prepHint')}</span>
              </span>
              <ChevronDown className={`w-4 h-4 text-[#7A5C20] transition ${prepOpen ? 'rotate-180' : ''}`} />
            </button>
            {prepOpen ? (
              <div className="px-4 pb-4">
                <WeddingChecklistCard
                  title=""
                  items={plan.standardItems || []}
                  titleOf={titleOf}
                  mr={mr}
                  onToggle={async (item) => setData(await toggleWeddingItem(item.id, !item.done))}
                  onEdit={editor.setEditing}
                  onDelete={editor.removeItem}
                  onAdd={async (title, quantity) => setData(await addWeddingItem({
                    kind: 'STANDARD',
                    titleEn: title,
                    titleMr: title,
                    quantity: quantity || undefined,
                  }))}
                  addPlaceholder={t('wedding.addItem')}
                  qtyPlaceholder={t('wedding.qtyPlaceholder')}
                  addLabel={t('wedding.add')}
                  editLabel={t('wedding.edit')}
                  deleteLabel={t('wedding.delete')}
                  qtyLabel={t('wedding.qty')}
                  doneLabel={t('wedding.done')}
                />
              </div>
            ) : null}
          </div>

          <div className={`${weddingCard} p-4`}>
            <h2 className={`font-semibold ${weddingHeading}`}>{t('wedding.guests')}</h2>
            <div className="mt-3 flex gap-2">
              <input value={guestName} onChange={(e) => setGuestName(e.target.value)} className={weddingField} placeholder={t('wedding.guestName')} />
              <button type="button" className={weddingBtn} onClick={async () => { if (!guestName.trim()) return; setData(await addWeddingGuest({ name: guestName })); setGuestName(''); }}>{t('wedding.add')}</button>
            </div>
            <ul className="mt-3 space-y-2">
              {(plan.guests || []).map((g) => (
                <li key={g.id}>
                  <button type="button" onClick={async () => setData(await toggleWeddingGuest(g.id))} className="flex items-center gap-3 text-left">
                    <span className={`w-7 h-7 rounded-md border-2 flex items-center justify-center text-xs ${g.attending ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'border-[#6B1428]/35 bg-white'}`}>
                      {g.attending ? '✓' : ''}
                    </span>
                    <span className={`text-sm ${weddingHeading}`}>{g.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className={`${weddingCard} p-4`}>
            <h2 className={`font-semibold ${weddingHeading}`}>{t('wedding.budget')}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <input value={budgetTitle} onChange={(e) => setBudgetTitle(e.target.value)} className={weddingField} placeholder={t('wedding.budgetItem')} />
              <input value={budgetEst} onChange={(e) => setBudgetEst(e.target.value)} className={weddingField} placeholder={t('wedding.estimated')} />
            </div>
            <button type="button" className={`${weddingBtn} mt-2`} onClick={async () => { if (!budgetTitle.trim()) return; setData(await addWeddingBudget({ category: 'General', title: budgetTitle, estimated: Number(budgetEst) || 0 })); setBudgetTitle(''); setBudgetEst(''); }}>{t('wedding.add')}</button>
            <ul className="mt-3 space-y-1 text-sm">
              {(plan.budgetItems || []).map((b) => (
                <li key={b.id} className={weddingHeading}>{b.title}: ₹{b.estimated}</li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            className={`${weddingGoldBtn} w-full`}
            onClick={async () => {
              const invite = await createVendorInvite({});
              const url = `${window.location.origin}${invite.url}`;
              try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
              setInviteUrl(url);
            }}
          >
            {t('wedding.inviteBusiness')}
          </button>
          {inviteUrl ? (
            <div className={`${weddingCard} p-4`}>
              <p className={`text-sm font-semibold ${weddingHeading}`}>{t('wedding.inviteTitle')}</p>
              <p className={`mt-2 text-xs break-all ${weddingMuted}`}>{inviteUrl}</p>
              <button
                type="button"
                className={`${weddingBtn} mt-3`}
                onClick={async () => {
                  try { await navigator.clipboard.writeText(inviteUrl); } catch { /* ignore */ }
                }}
              >
                {t('wedding.copyLink')}
              </button>
            </div>
          ) : null}
          <WeddingItemSheet
            open={Boolean(editor.editing)}
            title={t('wedding.editItem')}
            nameLabel={t('wedding.itemName')}
            qtyLabel={t('wedding.qty')}
            saveLabel={t('wedding.save')}
            cancelLabel={t('wedding.cancel')}
            deleteLabel={t('wedding.delete')}
            initialName={editor.editing ? titleOf(editor.editing) : ''}
            initialQty={editor.editing?.quantity || ''}
            showDelete
            onClose={() => editor.setEditing(null)}
            onSave={editor.saveEdit}
            onDelete={() => editor.removeItem()}
          />
        </div>
      ) : null}
    </WeddingShell>
  );
}

export function WeddingPlanScreen() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const mr = String(i18n.language || '').startsWith('mr');
  const { data, loading, error } = useWeddingPlanState();
  const plan = data?.plan;
  const nameOf = (p) => (mr ? p.nameMr : p.nameEn);

  return (
    <WeddingShell>
      {loading ? <p className={weddingMuted}>{t('wedding.loading')}</p> : null}
      {error ? <p className="text-sm text-red-700 mb-3">{error}</p> : null}
      {!loading && data && !data.started ? (
        <button type="button" className={weddingBtn} onClick={() => navigate('/wedding')}>{t('wedding.startCta')}</button>
      ) : null}
      {plan ? (
        <div className="space-y-2">
          <h1 className={`text-xl font-semibold mb-3 ${weddingHeading}`}>{t('wedding.programs')}</h1>
          {plan.programs.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => navigate(`/wedding/program/${p.key}`)}
              className={`${weddingCard} w-full p-4 text-left`}
            >
              <div className="flex items-center gap-3">
                <span className={`w-8 h-8 rounded-full ${weddingWell} text-[#6B1428] text-xs font-bold flex items-center justify-center`}>{p.sortOrder}</span>
                <span className="flex-1 min-w-0">
                  <span className={`block font-semibold ${weddingHeading}`}>{nameOf(p)}</span>
                  <span className={`text-xs ${weddingMuted}`}>
                    {p.skipped ? t('wedding.skipped') : `${p.doneCount}/${p.totalCount}`} · {mr ? p.hostMr : p.hostEn}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#7A5C20]" />
              </div>
              <div className="mt-3">
                <WeddingProgress done={p.doneCount} total={p.totalCount} label="" />
              </div>
            </button>
          ))}
        </div>
      ) : null}
    </WeddingShell>
  );
}

export function WeddingProgramScreen() {
  const { key } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const mr = String(i18n.language || '').startsWith('mr');
  const { data, setData, loading, error } = useWeddingPlanState();
  const plan = data?.plan;
  const program = useMemo(() => plan?.programs?.find((p) => p.key === key) || null, [plan, key]);
  const titleOf = (item) => (mr ? item.titleMr : item.titleEn);
  const editor = useChecklistEditor(setData, mr);

  return (
    <WeddingShell showModeSwitcher={false}>
      <button type="button" onClick={() => navigate('/wedding/plan')} className={`inline-flex items-center gap-1 text-sm mb-3 ${weddingMuted}`}>
        <ChevronLeft className="w-4 h-4" /> {t('wedding.back')}
      </button>
      {loading ? <p className={weddingMuted}>{t('wedding.loading')}</p> : null}
      {error ? <p className="text-sm text-red-700 mb-3">{error}</p> : null}
      {program ? (
        <div className="space-y-4">
          <div>
            <h1 className={`text-xl font-semibold ${weddingHeading}`}>{mr ? program.nameMr : program.nameEn}</h1>
            <p className={`text-sm mt-1 ${weddingMuted}`}>{mr ? program.hostMr : program.hostEn}</p>
          </div>
          {program.optional ? (
            <button
              type="button"
              className={`${weddingGoldBtn} w-full`}
              onClick={async () => {
                setData(await updateWeddingProgram(program.key, { skipped: !program.skipped }));
                navigate('/wedding/plan');
              }}
            >
              {program.skipped ? t('wedding.unskip') : t('wedding.skip')}
            </button>
          ) : null}
          <ol className={`${weddingCard} p-4 list-decimal pl-8 text-sm space-y-1 ${weddingHeading}`}>
            {(mr ? program.sequenceMr : program.sequenceEn).map((step) => <li key={step}>{step}</li>)}
          </ol>
          <div className="space-y-3">
            <AppDateInput
              value={toIso(program.eventDate)}
              onChange={async (eventDate) => setData(await updateWeddingProgram(program.key, { eventDate: eventDate || null }))}
              title={t('wedding.programDate')}
              placeholder={t('wedding.pickDate')}
              saveLabel={t('wedding.saveDate')}
            />
            <AppTimeInput
              value={program.eventTime || ''}
              onChange={async (eventTime) => setData(await updateWeddingProgram(program.key, { eventTime }))}
              placeholder={t('wedding.pickTime')}
            />
            <input
              defaultValue={program.venue || ''}
              placeholder={t('wedding.venue')}
              onBlur={async (e) => setData(await updateWeddingProgram(program.key, { venue: e.target.value }))}
              className={weddingField}
            />
            <textarea
              defaultValue={program.notes || ''}
              placeholder={t('wedding.notes')}
              onBlur={async (e) => setData(await updateWeddingProgram(program.key, { notes: e.target.value }))}
              className={`${weddingField} min-h-[88px] py-3`}
            />
          </div>
          {['SAMAGRI', 'TASK'].map((kind) => (
            <WeddingChecklistCard
              key={kind}
              title={kind === 'SAMAGRI' ? t('wedding.samagri') : t('wedding.tasks')}
              items={program.items.filter((item) => item.kind === kind)}
              titleOf={titleOf}
              mr={mr}
              onToggle={async (item) => setData(await toggleWeddingItem(item.id, !item.done))}
              onEdit={editor.setEditing}
              onDelete={editor.removeItem}
              addPlaceholder={t('wedding.addItem')}
              qtyPlaceholder={t('wedding.qtyPlaceholder')}
              addLabel={t('wedding.add')}
              onAdd={async (title, quantity) => setData(await addWeddingItem({
                programKey: program.key,
                kind,
                titleEn: title,
                titleMr: title,
                quantity: quantity || undefined,
                sectionEn: kind === 'SAMAGRI' ? 'Added by family' : 'Prep',
                sectionMr: kind === 'SAMAGRI' ? 'कुटुंबाने जोडले' : 'तयारी',
              }))}
              editLabel={t('wedding.edit')}
              deleteLabel={t('wedding.delete')}
              qtyLabel={t('wedding.qty')}
              doneLabel={t('wedding.done')}
            />
          ))}
          <WeddingItemSheet
            open={Boolean(editor.editing)}
            title={t('wedding.editItem')}
            nameLabel={t('wedding.itemName')}
            qtyLabel={t('wedding.qty')}
            saveLabel={t('wedding.save')}
            cancelLabel={t('wedding.cancel')}
            deleteLabel={t('wedding.delete')}
            initialName={editor.editing ? titleOf(editor.editing) : ''}
            initialQty={editor.editing?.quantity || ''}
            showDelete
            onClose={() => editor.setEditing(null)}
            onSave={editor.saveEdit}
            onDelete={() => editor.removeItem()}
          />
        </div>
      ) : null}
    </WeddingShell>
  );
}
