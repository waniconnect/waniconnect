import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react';
import { CityOnlyAutocomplete } from '../components/CityOnlyAutocomplete';
import { AppDateInput } from '../components/AppDateInput';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  enquireVendor,
  getMyVendorEnquiries,
  getVendor,
  getVendorCategories,
  getVendorShortlist,
  listVendors,
  replyVendorEnquiry,
  reviewVendor,
  toggleVendorShortlist,
} from '../../services/vendorService';
import { WeddingShell } from './WeddingShell';
import {
  weddingBtn,
  weddingCard,
  weddingField,
  weddingGoldBtn,
  weddingHeading,
  weddingMuted,
} from './weddingChrome';

export function WeddingVendorsScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const mr = String(i18n.language || '').startsWith('mr');
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('all');
  const [city, setCity] = useState('');
  const [items, setItems] = useState([]);
  const [shortlist, setShortlist] = useState([]);
  const [gallery, setGallery] = useState(false);

  const load = async () => {
    const [cats, vendors, saved] = await Promise.all([
      getVendorCategories(),
      listVendors({
        category: category && category !== 'all' ? category : undefined,
        city: city || undefined,
      }),
      getVendorShortlist().catch(() => []),
    ]);
    setCategories(cats || []);
    setItems(vendors || []);
    setShortlist(saved || []);
  };

  useEffect(() => { load().catch(() => {}); }, [category, city]);

  const catLabel = (key) => {
    const row = categories.find((c) => c.key === key);
    return row ? (mr ? row.mr : row.en) : key;
  };

  return (
    <WeddingShell>
      <h1 className={`text-xl font-semibold ${weddingHeading}`}>{t('wedding.findBusiness')}</h1>
      <p className={`text-sm mt-1 mb-4 ${weddingMuted}`}>{t('wedding.findHint')}</p>
      <div className="space-y-3 mb-4">
        <CityOnlyAutocomplete value={city} onChange={(next) => setCity(next)} placeholder={t('wedding.cityPlaceholder')} />
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger><SelectValue placeholder={t('wedding.category')} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('wedding.all')}</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.key} value={c.key}>{mr ? c.mr : c.en}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2 mb-4">
        <button type="button" className={!gallery ? weddingGoldBtn : weddingBtn} onClick={() => setGallery(false)}>{t('wedding.directory')}</button>
        <button type="button" className={gallery ? weddingGoldBtn : weddingBtn} onClick={() => setGallery(true)}>{t('wedding.gallery')}</button>
      </div>
      {gallery ? (
        <div className="grid grid-cols-2 gap-2">
          {items.filter((v) => v.coverUrl).map((v) => (
            <button key={v.id} type="button" onClick={() => navigate(`/wedding/vendors/${v.id}`)} className={`${weddingCard} overflow-hidden text-left`}>
              <img src={v.coverUrl} alt="" className="w-full h-28 object-cover" />
              <p className={`p-2 text-sm font-semibold ${weddingHeading}`}>{v.brandName}</p>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((v) => (
            <button key={v.id} type="button" onClick={() => navigate(`/wedding/vendors/${v.id}`)} className={`${weddingCard} w-full p-4 text-left`}>
              <p className={`font-semibold ${weddingHeading}`}>{v.brandName}</p>
              <p className={`text-xs ${weddingMuted}`}>{catLabel(v.category)} · {v.city}{v.startingPrice ? ` · ₹${v.startingPrice}` : ''}{v.rating ? ` · ${v.rating}★` : ''}</p>
            </button>
          ))}
          {!items.length ? <p className={`text-sm ${weddingMuted}`}>{t('wedding.noVendors')}</p> : null}
        </div>
      )}
      {shortlist.length ? (
        <div className="mt-6">
          <h2 className={`font-semibold mb-2 ${weddingHeading}`}>{t('wedding.shortlist')}</h2>
          {shortlist.map((v) => (
            <button key={v.id} type="button" onClick={() => navigate(`/wedding/vendors/${v.id}`)} className={`block text-sm mb-1 ${weddingHeading}`}>{v.brandName}</button>
          ))}
        </div>
      ) : null}
    </WeddingShell>
  );
}

export function WeddingVendorProfileScreen() {
  const { id } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [vendor, setVendor] = useState(null);
  const [message, setMessage] = useState('');
  const [city, setCity] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [rating, setRating] = useState('5');
  const [reviewBody, setReviewBody] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getVendor(id).then(setVendor).catch((err) => setError(err?.response?.data?.message || t('wedding.loadError')));
  }, [id, t]);

  const send = async () => {
    try {
      await enquireVendor(id, {
        message,
        city: city || undefined,
        guestCount: guestCount ? Number(guestCount) : undefined,
        eventDate: eventDate || undefined,
      });
      navigate('/wedding/inbox');
    } catch (err) {
      setError(err?.response?.data?.message || t('wedding.loadError'));
    }
  };

  if (!vendor) {
    return <WeddingShell showModeSwitcher={false}><p className={weddingMuted}>{error || t('wedding.loading')}</p></WeddingShell>;
  }

  return (
    <WeddingShell showModeSwitcher={false}>
      <button type="button" onClick={() => navigate('/wedding/vendors')} className={`inline-flex items-center gap-1 text-sm mb-3 ${weddingMuted}`}>
        <ChevronLeft className="w-4 h-4" /> {t('wedding.back')}
      </button>
      <h1 className={`text-xl font-semibold ${weddingHeading}`}>{vendor.brandName}</h1>
      <p className={`text-sm ${weddingMuted}`}>{vendor.city} · {vendor.category}{vendor.startingPrice ? ` · ₹${vendor.startingPrice}` : ''}</p>
      {vendor.about ? <p className="mt-3 text-sm">{vendor.about}</p> : null}
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {(vendor.photos || []).map((p) => <img key={p.id} src={p.url} alt="" className="h-24 w-24 object-cover rounded-xl" />)}
      </div>
      <button type="button" className={`${weddingGoldBtn} mt-3`} onClick={() => toggleVendorShortlist(id)}>{t('wedding.shortlist')}</button>
      <div className={`${weddingCard} p-4 mt-4 space-y-3`}>
        <h2 className={`font-semibold ${weddingHeading}`}>{t('wedding.enquire')}</h2>
        <AppDateInput value={eventDate} onChange={setEventDate} title={t('wedding.date')} placeholder={t('wedding.pickDate')} />
        <CityOnlyAutocomplete value={city} onChange={(next) => setCity(next)} placeholder={t('wedding.cityPlaceholder')} />
        <input value={guestCount} onChange={(e) => setGuestCount(e.target.value)} placeholder={t('wedding.guestCount')} className={weddingField} />
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('wedding.message')} className={`${weddingField} min-h-[88px] py-3`} />
        <button type="button" className={`${weddingBtn} w-full`} onClick={send}>{t('wedding.sendEnquiry')}</button>
      </div>
      <div className={`${weddingCard} p-4 mt-4`}>
        <h2 className={`font-semibold ${weddingHeading}`}>{t('wedding.reviews')}</h2>
        {(vendor.reviews || []).map((r) => (
          <p key={r.id} className="text-sm mt-2">{r.rating}★ {r.fromName}: {r.body}{r.reply ? ` — ${r.reply}` : ''}</p>
        ))}
        <div className="mt-3 space-y-2">
          <Select value={rating} onValueChange={setRating}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {['5', '4', '3', '2', '1'].map((n) => <SelectItem key={n} value={n}>{n}★</SelectItem>)}
            </SelectContent>
          </Select>
          <input value={reviewBody} onChange={(e) => setReviewBody(e.target.value)} className={weddingField} placeholder={t('wedding.review')} />
        </div>
        <button type="button" className={`${weddingBtn} mt-2`} onClick={async () => { await reviewVendor(id, { rating: Number(rating), body: reviewBody }); setVendor(await getVendor(id)); }}>{t('wedding.addReview')}</button>
      </div>
      {error ? <p className="text-sm text-red-700 mt-3">{error}</p> : null}
    </WeddingShell>
  );
}

export function WeddingInboxScreen() {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [drafts, setDrafts] = useState({});

  const load = async () => setItems(await getMyVendorEnquiries());
  useEffect(() => { load().catch(() => {}); }, []);

  return (
    <WeddingShell>
      <h1 className={`text-xl font-semibold mb-3 ${weddingHeading}`}>{t('wedding.inbox')}</h1>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className={`${weddingCard} p-4`}>
            <p className={`font-semibold ${weddingHeading}`}>{item.vendor?.brandName || t('wedding.inbox')}</p>
            <p className="text-sm mt-1">{item.message}</p>
            {(item.messages || []).map((m) => (
              <p key={m.id} className={`text-xs mt-1 ${weddingMuted}`}>{m.body}</p>
            ))}
            <div className="mt-2 flex gap-2">
              <input
                value={drafts[item.id] || ''}
                onChange={(e) => setDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className={weddingField}
                placeholder={t('wedding.reply')}
              />
              <button
                type="button"
                className={weddingBtn}
                onClick={async () => {
                  await replyVendorEnquiry(item.id, drafts[item.id] || '');
                  await load();
                }}
              >
                {t('wedding.send')}
              </button>
            </div>
          </div>
        ))}
        {!items.length ? <p className={`text-sm ${weddingMuted}`}>{t('wedding.noEnquiries')}</p> : null}
      </div>
    </WeddingShell>
  );
}

export function WeddingRealWeddingsScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <WeddingShell showModeSwitcher={false}>
      <button type="button" onClick={() => navigate('/wedding/vendors')} className={`inline-flex items-center gap-1 text-sm mb-3 ${weddingMuted}`}>
        <ChevronLeft className="w-4 h-4" /> {t('wedding.back')}
      </button>
      <div className={`${weddingCard} p-5`}>
        <h1 className={`text-lg font-semibold ${weddingHeading}`}>{t('wedding.realWeddings')}</h1>
        <p className={`mt-2 text-sm ${weddingMuted}`}>{t('wedding.realWeddingsBody')}</p>
      </div>
    </WeddingShell>
  );
}
