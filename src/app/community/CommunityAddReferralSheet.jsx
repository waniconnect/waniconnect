import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { X, UserPlus, MessageCircle } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import {
  PROFILE_FOR_OPTIONS,
  CREATOR_RELATION_OPTIONS,
  GENDER_OPTIONS,
  COMMUNITY_OPTIONS,
} from '../../config/constants';
import { createManualReferral } from '../../services/communityService';

const INPUT_CLASS =
  'w-full h-11 rounded-xl border border-border bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-primary/25';

function whatsappShareUrl(text, phone) {
  const encoded = encodeURIComponent(text);
  if (phone) {
    const digits = String(phone).replace(/\D/g, '');
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

const INITIAL = {
  profileFor: 'Self',
  profileForOther: '',
  name: '',
  gender: '',
  email: '',
  phone: '',
  phoneCountryCode: '91',
  dob: '',
  password: '',
  community: '',
  creatorName: '',
  creatorPhone: '',
  creatorPhoneCountryCode: '91',
  creatorEmail: '',
  creatorGender: '',
  creatorRelation: '',
  sendWhatsAppInvite: true,
};

export function CommunityAddReferralSheet({
  open,
  onClose,
  groupName = '',
  onCreated,
}) {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL);
  const [submitting, setSubmitting] = useState(false);

  const isSelf = form.profileFor === 'Self';

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setForm(INITIAL);
      setSubmitting(false);
    }
  }, [open]);

  const canSubmit = useMemo(() => {
    if (!form.gender || form.password.length < 8) return false;
    if (isSelf) {
      return Boolean(form.name.trim() && form.phone.trim());
    }
    return Boolean(
      form.creatorName.trim()
      && form.creatorPhone.trim()
      && form.creatorEmail.trim()
      && form.creatorRelation.trim()
      && form.name.trim()
      && (form.profileFor !== 'Other' || form.profileForOther.trim()),
    );
  }, [form, isSelf]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const offerWhatsApp = (result) => {
    if (!form.sendWhatsAppInvite) return;
    const community = groupName || 'your community';
    if (result.flow === 'self') {
      const text = `Namaste ${form.name.trim()}! Your WaniConnect profile was created by ${community}. Log in to complete your biodata:\n${result.loginUrl || `${window.location.origin}/login`}`;
      window.open(whatsappShareUrl(text, form.phone), '_blank', 'noopener,noreferrer');
      return;
    }
    if (result.inviteUrl && form.phone) {
      const text = `Namaste ${form.name.trim()}! ${community} started your matrimonial profile on WaniConnect. Complete your biodata here:\n${result.inviteUrl}`;
      window.open(whatsappShareUrl(text, form.phone), '_blank', 'noopener,noreferrer');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit || submitting) return;

    setSubmitting(true);
    try {
      const payload = {
        profileFor: form.profileFor,
        profileForOther: form.profileForOther || undefined,
        name: form.name.trim(),
        gender: form.gender,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        phoneCountryCode: form.phoneCountryCode || '91',
        dob: form.dob || undefined,
        password: form.password,
        community: form.community || undefined,
        sendWhatsAppInvite: form.sendWhatsAppInvite,
      };

      if (!isSelf) {
        Object.assign(payload, {
          creatorName: form.creatorName.trim(),
          creatorPhone: form.creatorPhone.trim(),
          creatorPhoneCountryCode: form.creatorPhoneCountryCode || '91',
          creatorEmail: form.creatorEmail.trim(),
          creatorGender: form.creatorGender || undefined,
          creatorRelation: form.creatorRelation,
        });
      }

      const result = await createManualReferral(payload);
      toast.success('Referral added to your community');
      offerWhatsApp(result);
      onCreated?.(result);
      onClose?.();
      if (result.profileId) {
        navigate(`/community/profile/${result.profileId}`);
      }
    } catch (err) {
      const message = err?.response?.data?.message;
      toast.error(Array.isArray(message) ? message[0] : message || 'Could not add referral');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
      <button
        type="button"
        className="absolute inset-0"
        onClick={onClose}
        aria-label="Close"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-referral-title"
        className="relative w-full sm:max-w-lg max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-[28px] sm:rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-4 sm:px-5 pt-4 pb-3 border-b border-border">
          <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-muted sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="add-referral-title" className="text-base font-semibold text-foreground inline-flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-primary" />
                Add referral
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Create a profile mapped to {groupName || 'your community'}.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl hover:bg-muted inline-flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Profile for</label>
            <Select value={form.profileFor} onValueChange={(v) => setField('profileFor', v)}>
              <SelectTrigger className={INPUT_CLASS}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROFILE_FOR_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {form.profileFor === 'Other' && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Relation details</label>
              <input
                className={INPUT_CLASS}
                value={form.profileForOther}
                onChange={(e) => setField('profileForOther', e.target.value)}
                placeholder="e.g. Cousin"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              {isSelf ? 'Full name' : 'Candidate name'}
            </label>
            <input
              className={INPUT_CLASS}
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="First and last name"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Gender</label>
              <Select value={form.gender || undefined} onValueChange={(v) => setField('gender', v)}>
                <SelectTrigger className={INPUT_CLASS}>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {GENDER_OPTIONS.map((g) => (
                    <SelectItem key={g} value={g}>{g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Date of birth</label>
              <input
                type="date"
                className={INPUT_CLASS}
                value={form.dob}
                onChange={(e) => setField('dob', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-[72px_1fr] gap-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Code</label>
              <input
                className={INPUT_CLASS}
                value={form.phoneCountryCode}
                onChange={(e) => setField('phoneCountryCode', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {isSelf ? 'WhatsApp number' : 'Candidate WhatsApp (optional)'}
              </label>
              <input
                className={INPUT_CLASS}
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
                placeholder="10-digit mobile"
                required={isSelf}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Email (optional)</label>
            <input
              type="email"
              className={INPUT_CLASS}
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
          </div>

          {!isSelf && (
            <div className="rounded-xl border border-border p-3 space-y-3 bg-muted/20">
              <p className="text-xs font-semibold text-foreground">Creator account</p>
              <input
                className={INPUT_CLASS}
                value={form.creatorName}
                onChange={(e) => setField('creatorName', e.target.value)}
                placeholder="Creator full name"
                required
              />
              <div className="grid grid-cols-[72px_1fr] gap-2">
                <input
                  className={INPUT_CLASS}
                  value={form.creatorPhoneCountryCode}
                  onChange={(e) => setField('creatorPhoneCountryCode', e.target.value)}
                />
                <input
                  className={INPUT_CLASS}
                  value={form.creatorPhone}
                  onChange={(e) => setField('creatorPhone', e.target.value)}
                  placeholder="Creator WhatsApp"
                  required
                />
              </div>
              <input
                type="email"
                className={INPUT_CLASS}
                value={form.creatorEmail}
                onChange={(e) => setField('creatorEmail', e.target.value)}
                placeholder="Creator email"
                required
              />
              <Select value={form.creatorRelation || undefined} onValueChange={(v) => setField('creatorRelation', v)}>
                <SelectTrigger className={INPUT_CLASS}>
                  <SelectValue placeholder="Relation to candidate" />
                </SelectTrigger>
                <SelectContent>
                  {CREATOR_RELATION_OPTIONS.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Community (optional)</label>
            <Select
              value={form.community || '__none__'}
              onValueChange={(v) => setField('community', v === '__none__' ? '' : v)}
            >
              <SelectTrigger className={INPUT_CLASS}>
                <SelectValue placeholder="Auto from profile later" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Not set yet</SelectItem>
                {COMMUNITY_OPTIONS.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Temporary password</label>
            <input
              type="password"
              className={INPUT_CLASS}
              value={form.password}
              onChange={(e) => setField('password', e.target.value)}
              minLength={8}
              placeholder="Min. 8 characters"
              required
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={form.sendWhatsAppInvite}
              onChange={(e) => setField('sendWhatsAppInvite', e.target.checked)}
              className="rounded border-border"
            />
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            Send WhatsApp invite after creating
          </label>
        </form>

        <div className="shrink-0 px-4 sm:px-5 py-3 border-t border-border flex gap-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl border border-border text-sm font-semibold text-muted-foreground"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit || submitting}
            onClick={handleSubmit}
            className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? 'Creating…' : 'Add referral'}
          </button>
        </div>
      </div>
    </div>
  );
}
