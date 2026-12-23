import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, BrandNavLockup, PAGE_HEADER_ROW_CLASS, PAGE_HEADER_SHELL_CLASS } from '../common/navbar';
import {
  enquireVendor,
  getVendor,
  getVendorCategories,
  getVendorShortlist,
  listVendors,
  reviewVendor,
  toggleVendorShortlist,
} from '../../services/vendorService';
import { weddingBtn, weddingCard, weddingGoldBtn, weddingHeading, weddingMuted, weddingPageBg } from './weddingChrome';

function Shell({ children, title }) {
  const navigate = useNavigate();
  return (
    <div className={`wani-app-shell flex overflow-hidden ${weddingPageBg}`}>
      <div className="hidden lg:block"><AppSidebar /></div>
      <div className="flex-1 min-w-0 flex flex-col">
        <header className={PAGE_HEADER_SHELL_CLASS}>
          <div className={PAGE_HEADER_ROW_CLASS}>
            <BrandNavLockup onClick={() => navigate('/home')} />
            <span className={`text-sm font-semibold ${weddingHeading}`}>{title}</span>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto px-4 py-4 pb-24">{children}</main>
        <AppNavbar />
      </div>
    </div>
  );
}

export function WeddingVendorsScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const mr = String(i18n.language || '').startsWith('mr');
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [items, setItems] = useState([]);
  const [shortlist, setShortlist] = useState([]);
  const [gallery, setGallery] = useState(false);

  const load = async () => {
    const [cats, vendors, saved] = await Promise.all([
      getVendorCategories(),
      listVendors({ category: category || undefined, city: city || undefined }),
      getVendorShortlist().catch(() => []),
    ]);
    setCategories(cats || []);
    setItems(vendors || []);
    setShortlist(saved || []);
  };

  useEffect(() => { load().catch(() => {}); }, [category]);

  const catLabel = (key) => {
    const row = categories.find((c) => c.key === key);
    return row ? (mr ? row.mr : row.en) : key;
  };

  return (
    <Shell title={t('wedding.directory')}>
      <button type="button" onClick={() => navigate('/wedding')} className={`text-sm mb-3 ${weddingMuted}`}>{t('wedding.back')}</button>
      <div className="flex gap-2 mb-3">
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder={t('wedding.city')} className="flex-1 rounded-xl border border-[#E8DDD4] px-3 py-2" />
        <button type="button" className={weddingBtn} onClick={load}>{t('wedding.search')}</button>
      </div>
      <div className="flex gap-2 overflow-x-auto mb-4">
        <button type="button" onClick={() => setCategory('')} className={`px-3 py-2 rounded-full text-sm ${!category ? 'bg-[#6B1428] text-white' : 'bg-white border'}`}>{t('wedding.all')}</button>
        {categories.map((c) => (
          <button key={c.key} type="button" onClick={() => setCategory(c.key)} className={`px-3 py-2 rounded-full text-sm whitespace-nowrap ${category === c.key ? 'bg-[#6B1428] text-white' : 'bg-white border'}`}>
            {mr ? c.mr : c.en}
          </button>
        ))}
      </div>
      <div className="flex gap-2 mb-4">
        <button type="button" className={!gallery ? weddingGoldBtn : weddingBtn} onClick={() => setGallery(false)}>{t('wedding.directory')}</button>
        <button type="button" className={gallery ? weddingGoldBtn : weddingBtn} onClick={() => setGallery(true)}>{t('wedding.gallery')}</button>
        <button type="button" className={weddingBtn} onClick={() => navigate('/wedding/real-weddings')}>{t('wedding.realWeddings')}</button>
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
            <button key={v.id} type="button" onClick={() => navigate(`/wedding/vendors/${v.id}`)} className="block text-sm mb-1">{v.brandName}</button>
          ))}
        </div>
      ) : null}
    </Shell>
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
    return <Shell title={t('wedding.directory')}><p className={weddingMuted}>{error || t('wedding.loading')}</p></Shell>;
  }

  return (
    <Shell title={vendor.brandName}>
      <button type="button" onClick={() => navigate('/wedding/vendors')} className={`text-sm mb-3 ${weddingMuted}`}>{t('wedding.back')}</button>
      <h1 className={`text-xl font-semibold ${weddingHeading}`}>{vendor.brandName}</h1>
      <p className={`text-sm ${weddingMuted}`}>{vendor.city} · {vendor.category}{vendor.startingPrice ? ` · ₹${vendor.startingPrice}` : ''}</p>
      {vendor.about ? <p className="mt-3 text-sm">{vendor.about}</p> : null}
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {(vendor.photos || []).map((p) => <img key={p.id} src={p.url} alt="" className="h-24 w-24 object-cover rounded-xl" />)}
      </div>
      <button type="button" className={`${weddingGoldBtn} mt-3`} onClick={() => toggleVendorShortlist(id)}>{t('wedding.shortlist')}</button>
      <div className={`${weddingCard} p-4 mt-4`}>
        <h2 className={`font-semibold ${weddingHeading}`}>{t('wedding.enquire')}</h2>
        <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="mt-2 w-full rounded-xl border px-3 py-2" />
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder={t('wedding.city')} className="mt-2 w-full rounded-xl border px-3 py-2" />
        <input value={guestCount} onChange={(e) => setGuestCount(e.target.value)} placeholder={t('wedding.guestCount')} className="mt-2 w-full rounded-xl border px-3 py-2" />
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('wedding.message')} className="mt-2 w-full rounded-xl border px-3 py-2" />
        <button type="button" className={`${weddingBtn} mt-2`} onClick={send}>{t('wedding.sendEnquiry')}</button>
      </div>
      <div className={`${weddingCard} p-4 mt-4`}>
        <h2 className={`font-semibold ${weddingHeading}`}>{t('wedding.reviews')}</h2>
        {(vendor.reviews || []).map((r) => (
          <p key={r.id} className="text-sm mt-2">{r.rating}★ {r.fromName}: {r.body}{r.reply ? ` — ${r.reply}` : ''}</p>
        ))}
        <div className="mt-3 flex gap-2">
          <input value={rating} onChange={(e) => setRating(e.target.value)} className="w-16 rounded-xl border px-2 py-2" />
          <input value={reviewBody} onChange={(e) => setReviewBody(e.target.value)} className="flex-1 rounded-xl border px-3 py-2" placeholder={t('wedding.review')} />
        </div>
        <button type="button" className={`${weddingBtn} mt-2`} onClick={async () => { await reviewVendor(id, { rating: Number(rating), body: reviewBody }); setVendor(await getVendor(id)); }}>{t('wedding.addReview')}</button>
      </div>
      {error ? <p className="text-sm text-red-700 mt-3">{error}</p> : null}
    </Shell>
  );
}

export function WeddingInboxScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [drafts, setDrafts] = useState({});

  const load = async () => {
    const { getMyVendorEnquiries } = await import('../../services/vendorService');
    setItems(await getMyVendorEnquiries());
  };

  useEffect(() => { load().catch(() => {}); }, []);

  return (
    <Shell title={t('wedding.inbox')}>
      <button type="button" onClick={() => navigate('/wedding')} className={`text-sm mb-3 ${weddingMuted}`}>{t('wedding.back')}</button>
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
                className="flex-1 rounded-xl border px-3 py-2"
                placeholder={t('wedding.reply')}
              />
              <button
                type="button"
                className={weddingBtn}
                onClick={async () => {
                  const { replyVendorEnquiry } = await import('../../services/vendorService');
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
    </Shell>
  );
}

export function WeddingRealWeddingsScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Shell title={t('wedding.realWeddings')}>
      <button type="button" onClick={() => navigate('/wedding/vendors')} className={`text-sm mb-3 ${weddingMuted}`}>{t('wedding.back')}</button>
      <div className={`${weddingCard} p-5`}>
        <h1 className={`text-lg font-semibold ${weddingHeading}`}>{t('wedding.realWeddings')}</h1>
        <p className={`mt-2 text-sm ${weddingMuted}`}>{t('wedding.realWeddingsBody')}</p>
      </div>
    </Shell>
  );
}
