import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuthContext } from '../../context/AuthContext';
import {
  sendPhoneOtp,
  sendWhatsAppLoginOtp,
  signupVendorAccount,
  verifyPhoneOtp,
  verifyWhatsAppLoginOtp,
} from '../../services/authService';
import {
  addVendorPackage,
  addVendorPhoto,
  getVendorCategories,
  getVendorDashboard,
  getVendorInvite,
  presignVendorPhoto,
  replyVendorEnquiry,
  replyVendorReview,
  submitVendorListing,
  updateVendorProfile,
} from '../../services/vendorService';
import { LegalConsentNote } from '../settings/legalShared';
import { weddingBtn, weddingCard, weddingGoldBtn, weddingHeading, weddingMuted, weddingPageBg } from '../wedding/weddingChrome';

function BusinessShell({ children, title }) {
  const { t } = useTranslation();
  const { user, logout } = useAuthContext();
  const navigate = useNavigate();
  return (
    <div className={`min-h-[100dvh] ${weddingPageBg}`}>
      <header className="px-4 py-3 border-b border-[#E8DDD4] flex items-center justify-between">
        <Link to="/business" className={`font-semibold ${weddingHeading}`}>{title || t('business.appName')}</Link>
        {user?.role === 'VENDOR' ? (
          <button type="button" className="text-sm" onClick={() => { logout(); navigate('/business/login'); }}>{t('business.logout')}</button>
        ) : (
          <Link to="/business/login" className="text-sm">{t('business.login')}</Link>
        )}
      </header>
      <main className="max-w-lg mx-auto px-4 py-6">{children}</main>
    </div>
  );
}

export function BusinessHomeScreen() {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuthContext();
  if (isAuthenticated && user?.role === 'VENDOR') return <Navigate to="/business/dashboard" replace />;
  if (isAuthenticated && (user?.role === 'CANDIDATE' || user?.role === 'CREATOR')) {
    return <Navigate to="/home" replace />;
  }
  return (
    <BusinessShell>
      <h1 className={`text-2xl font-semibold ${weddingHeading}`}>{t('business.appName')}</h1>
      <p className={`mt-2 text-sm ${weddingMuted}`}>{t('business.homeBody')}</p>
      <div className="mt-6 flex flex-col gap-3">
        <Link to="/business/signup" className={`${weddingBtn} text-center leading-[44px]`}>{t('business.signup')}</Link>
        <Link to="/business/login" className={`${weddingGoldBtn} text-center leading-[44px]`}>{t('business.login')}</Link>
        <Link to="/login" className="text-center text-sm">{t('business.familyLogin')}</Link>
      </div>
    </BusinessShell>
  );
}

export function BusinessLoginScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login: authLogin, isAuthenticated, user } = useAuthContext();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated && user?.role === 'VENDOR') return <Navigate to="/business/dashboard" replace />;
  if (isAuthenticated && user?.role && user.role !== 'VENDOR') return <Navigate to="/login" replace />;

  const send = async () => {
    setError('');
    try {
      await sendWhatsAppLoginOtp(phone, '91');
      setSent(true);
    } catch (err) {
      setError(err?.response?.data?.message || t('business.error'));
    }
  };

  const verify = async () => {
    setError('');
    try {
      const result = await verifyWhatsAppLoginOtp(phone, '91', code);
      if (result.user?.role !== 'VENDOR') {
        setError(t('business.notVendor'));
        return;
      }
      authLogin(result.accessToken, result.user, result.profileId ?? null);
      navigate('/business/dashboard', { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || t('business.error'));
    }
  };

  return (
    <BusinessShell title={t('business.login')}>
      <h1 className={`text-xl font-semibold ${weddingHeading}`}>{t('business.login')}</h1>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('business.phone')} className="mt-4 w-full rounded-xl border px-3 py-3" />
      {sent ? <input value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('business.otp')} className="mt-3 w-full rounded-xl border px-3 py-3" /> : null}
      <button type="button" className={`${weddingBtn} w-full mt-4`} onClick={sent ? verify : send}>
        {sent ? t('business.verify') : t('business.sendOtp')}
      </button>
      {error ? <p className="text-sm text-red-700 mt-3">{error}</p> : null}
    </BusinessShell>
  );
}

export function BusinessSignupScreen() {
  const { t, i18n } = useTranslation();
  const { token } = useParams();
  const navigate = useNavigate();
  const { login: authLogin } = useAuthContext();
  const mr = String(i18n.language || '').startsWith('mr');
  const [categories, setCategories] = useState([]);
  const [brandName, setBrandName] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('photographers');
  const [phone, setPhone] = useState('');
  const [contactName, setContactName] = useState('');
  const [code, setCode] = useState('');
  const [phoneProof, setPhoneProof] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getVendorCategories().then(setCategories).catch(() => {});
    if (token) {
      getVendorInvite(token).then((invite) => {
        if (invite.phone) setPhone(String(invite.phone).replace(/\D/g, '').slice(-10));
        if (invite.category) setCategory(invite.category);
      }).catch(() => setError(t('business.inviteInvalid')));
    }
  }, [token, t]);

  const send = async () => {
    setError('');
    try {
      await sendPhoneOtp(phone, '91');
    } catch (err) {
      setError(err?.response?.data?.message || t('business.error'));
    }
  };

  const verify = async () => {
    setError('');
    try {
      const result = await verifyPhoneOtp(phone, '91', code);
      setPhoneProof(result.signupProof || '');
    } catch (err) {
      setError(err?.response?.data?.message || t('business.error'));
    }
  };

  const submit = async () => {
    setError('');
    try {
      const result = await signupVendorAccount({
        brandName,
        city,
        category,
        phone,
        phoneCountryCode: '91',
        contactName,
        phoneProof,
        inviteToken: token || undefined,
        legalConsentAccepted: consent,
      });
      authLogin(result.accessToken, result.user, null);
      navigate('/business/dashboard', { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || t('business.error'));
    }
  };

  return (
    <BusinessShell title={t('business.signup')}>
      <h1 className={`text-xl font-semibold ${weddingHeading}`}>{t('business.signup')}</h1>
      <input value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder={t('business.brand')} className="mt-4 w-full rounded-xl border px-3 py-3" />
      <input value={city} onChange={(e) => setCity(e.target.value)} placeholder={t('wedding.city')} className="mt-3 w-full rounded-xl border px-3 py-3" />
      <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-3 w-full rounded-xl border px-3 py-3">
        {categories.map((c) => <option key={c.key} value={c.key}>{mr ? c.mr : c.en}</option>)}
      </select>
      <input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder={t('business.contactName')} className="mt-3 w-full rounded-xl border px-3 py-3" />
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('business.phone')} className="mt-3 w-full rounded-xl border px-3 py-3" />
      <div className="mt-3 flex gap-2">
        <button type="button" className={weddingGoldBtn} onClick={send}>{t('business.sendOtp')}</button>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('business.otp')} className="flex-1 rounded-xl border px-3 py-2" />
        <button type="button" className={weddingBtn} onClick={verify}>{t('business.verify')}</button>
      </div>
      {phoneProof ? <p className={`mt-2 text-xs ${weddingMuted}`}>{t('business.phoneVerified')}</p> : null}
      <label className="mt-4 flex items-start gap-2 text-sm">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>{t('business.consent')}</span>
      </label>
      <LegalConsentNote className="mt-2" />
      <button type="button" className={`${weddingBtn} w-full mt-4`} onClick={submit} disabled={!phoneProof || !consent}>{t('business.create')}</button>
      {error ? <p className="text-sm text-red-700 mt-3">{error}</p> : null}
    </BusinessShell>
  );
}

export function BusinessDashboardScreen() {
  const { t } = useTranslation();
  const { user } = useAuthContext();
  const [data, setData] = useState(null);
  const [about, setAbout] = useState('');
  const [price, setPrice] = useState('');
  const [pkgName, setPkgName] = useState('');
  const [pkgPrice, setPkgPrice] = useState('');
  const [reply, setReply] = useState({});
  const [error, setError] = useState('');

  const load = async () => {
    const next = await getVendorDashboard();
    setData(next);
    setAbout(next.vendor?.about || '');
    setPrice(next.vendor?.startingPrice != null ? String(next.vendor.startingPrice) : '');
  };

  useEffect(() => {
    if (user?.role === 'VENDOR') load().catch((err) => setError(err?.response?.data?.message || t('business.error')));
  }, [user, t]);

  if (user?.role !== 'VENDOR') return <Navigate to="/business/login" replace />;

  const vendor = data?.vendor;

  const upload = async (file) => {
    const presign = await presignVendorPhoto(file.type, file.size);
    await fetch(presign.uploadUrl || presign.url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
    await addVendorPhoto({ url: presign.publicUrl || presign.fileUrl || presign.url, storageKey: presign.storageKey || presign.key });
    await load();
  };

  return (
    <BusinessShell title={t('business.dashboard')}>
      {error ? <p className="text-sm text-red-700 mb-3">{error}</p> : null}
      {!data ? <p className={weddingMuted}>{t('wedding.loading')}</p> : (
        <>
          <h1 className={`text-xl font-semibold ${weddingHeading}`}>{vendor.brandName}</h1>
          <p className={`text-sm ${weddingMuted}`}>{vendor.status} · {vendor.city}</p>
          <p className={`text-sm mt-2 ${weddingMuted}`}>
            {t('business.views')}: {data.analytics?.views || 0} · {t('business.enquiries')}: {data.analytics?.enquiries || 0}
          </p>
          <textarea value={about} onChange={(e) => setAbout(e.target.value)} className="mt-4 w-full rounded-xl border px-3 py-2" placeholder={t('business.about')} />
          <input value={price} onChange={(e) => setPrice(e.target.value)} className="mt-2 w-full rounded-xl border px-3 py-2" placeholder={t('business.startingPrice')} />
          <button type="button" className={`${weddingBtn} mt-2`} onClick={async () => { await updateVendorProfile({ about, startingPrice: Number(price) || null }); await load(); }}>{t('business.save')}</button>
          <div className="mt-4">
            <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <div className="mt-2 flex gap-2 overflow-x-auto">
              {(vendor.photos || []).map((p) => <img key={p.id} src={p.url} alt="" className="h-16 w-16 object-cover rounded-lg" />)}
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <input value={pkgName} onChange={(e) => setPkgName(e.target.value)} placeholder={t('business.package')} className="flex-1 rounded-xl border px-3 py-2" />
            <input value={pkgPrice} onChange={(e) => setPkgPrice(e.target.value)} placeholder="₹" className="w-20 rounded-xl border px-3 py-2" />
            <button type="button" className={weddingBtn} onClick={async () => { await addVendorPackage({ name: pkgName, price: Number(pkgPrice) || null }); setPkgName(''); setPkgPrice(''); await load(); }}>{t('wedding.add')}</button>
          </div>
          <button type="button" className={`${weddingGoldBtn} mt-4 w-full`} onClick={async () => { await submitVendorListing(); await load(); }}>{t('business.submit')}</button>
          <h2 className={`mt-6 font-semibold ${weddingHeading}`}>{t('wedding.inbox')}</h2>
          {(data.enquiries || []).map((item) => (
            <div key={item.id} className={`${weddingCard} p-3 mt-2`}>
              <p className="text-sm font-medium">{item.fromUser?.fullName}</p>
              <p className="text-sm">{item.message}</p>
              <div className="mt-2 flex gap-2">
                <input value={reply[item.id] || ''} onChange={(e) => setReply((prev) => ({ ...prev, [item.id]: e.target.value }))} className="flex-1 rounded-xl border px-3 py-2" />
                <button type="button" className={weddingBtn} onClick={async () => { await replyVendorEnquiry(item.id, reply[item.id] || ''); await load(); }}>{t('wedding.send')}</button>
              </div>
            </div>
          ))}
          <h2 className={`mt-6 font-semibold ${weddingHeading}`}>{t('wedding.reviews')}</h2>
          {(data.reviews || []).map((r) => (
            <div key={r.id} className={`${weddingCard} p-3 mt-2`}>
              <p className="text-sm">{r.rating}★ {r.body}</p>
              <div className="mt-2 flex gap-2">
                <input defaultValue={r.reply || ''} id={`rev-${r.id}`} className="flex-1 rounded-xl border px-3 py-2" />
                <button type="button" className={weddingBtn} onClick={async () => { const el = document.getElementById(`rev-${r.id}`); await replyVendorReview(r.id, el?.value || ''); await load(); }}>{t('wedding.reply')}</button>
              </div>
            </div>
          ))}
        </>
      )}
    </BusinessShell>
  );
}
