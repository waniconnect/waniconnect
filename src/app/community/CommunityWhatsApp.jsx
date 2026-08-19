import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import toast from 'react-hot-toast';
import {
  Link2,
  Copy,
  MessageCircle,
  QrCode,
  UserPlus,
  Share2,
  Heart,
  X,
} from 'lucide-react';
import { useCommunityLayout } from './communityLayoutContext';
import { getCommunityDashboard, getReferralLink } from '../../services/communityService';
import { referralJoinUrl, whatsappShareUrl } from './communityPartnerUi';

const TOOL_META = {
  invite: { title: 'Invite members', desc: 'Share your community join link on WhatsApp.' },
  profile: { title: 'Share profiles', desc: 'Open a profile and use Share from the profile view.' },
  match: { title: 'Share matches', desc: 'Find suggested matches and request introductions from Matchmaking.' },
};

export function CommunityWhatsAppScreen() {
  const [searchParams] = useSearchParams();
  const tool = searchParams.get('tool') || 'invite';
  const { groupName, refreshCommunityMeta } = useCommunityLayout();
  const [slug, setSlug] = useState('');
  const [stats, setStats] = useState(null);
  const [showQr, setShowQr] = useState(false);
  const [shareText, setShareText] = useState('');

  const joinUrl = useMemo(() => referralJoinUrl(slug), [slug]);
  const qrSrc = joinUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(joinUrl)}`
    : '';

  useEffect(() => {
    getReferralLink().then((d) => setSlug(d.slug || '')).catch(() => {});
    getCommunityDashboard().then(setStats).catch(() => {});
  }, []);

  const communityLabel = groupName || stats?.groupName || 'our community';

  const copyLink = async () => {
    if (!joinUrl) return toast.error('Link not ready');
    try {
      await navigator.clipboard.writeText(joinUrl);
      toast.success('Link copied');
    } catch {
      toast.error('Copy failed');
    }
  };

  const shareInvite = () => {
    if (!joinUrl) return toast.error('Link not ready');
    const text = shareText.trim()
      || `Namaste! Join Wani Connect through ${communityLabel}.\n\nCreate your matrimonial profile:\n${joinUrl}`;
    window.open(whatsappShareUrl(text), '_blank', 'noopener,noreferrer');
  };

  const meta = TOOL_META[tool] || TOOL_META.invite;

  return (
    <div className="w-full space-y-5 text-foreground max-w-2xl">
      <header>
        <h1 className="text-xl font-bold">WhatsApp tools</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Share Wani Connect the way your community already communicates.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {Object.entries(TOOL_META).map(([key, { title }]) => (
          <a
            key={key}
            href={`/community/whatsapp?tool=${key}`}
            className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center ${
              tool === key ? 'bg-primary text-primary-foreground' : 'border border-border text-muted-foreground'
            }`}
          >
            {title}
          </a>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-sm font-semibold">{meta.title}</h2>
          <p className="text-xs text-muted-foreground mt-1">{meta.desc}</p>
        </div>

        {tool === 'invite' && (
          <>
            <div className="rounded-xl border border-border bg-muted/40 px-3 py-2.5 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-primary shrink-0" />
              <p className="text-sm truncate flex-1">{joinUrl || 'Loading…'}</p>
            </div>
            <textarea
              value={shareText}
              onChange={(e) => setShareText(e.target.value)}
              placeholder={`Default invite message for ${communityLabel}…`}
              rows={3}
              className="w-full rounded-xl border border-border bg-transparent px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copyLink} className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2">
                <Copy className="w-4 h-4" /> Copy link
              </button>
              <button type="button" onClick={shareInvite} className="h-10 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold inline-flex items-center gap-2">
                <MessageCircle className="w-4 h-4" /> Share on WhatsApp
              </button>
              <button type="button" onClick={() => setShowQr(true)} className="h-10 px-4 rounded-xl border border-border text-sm font-semibold inline-flex items-center gap-2">
                <QrCode className="w-4 h-4" /> QR code
              </button>
            </div>
          </>
        )}

        {tool === 'profile' && (
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>Open <strong className="text-foreground">Profiles</strong>, pick a member, and share their approved profile link from the profile page.</p>
            <a href="/community/profiles" className="inline-flex items-center gap-2 text-primary font-semibold text-sm">
              <UserPlus className="w-4 h-4" /> Go to profiles
            </a>
          </div>
        )}

        {tool === 'match' && (
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>When you find a suitable match, request an introduction — contact stays private until both sides approve.</p>
            <a href="/community/match" className="inline-flex items-center gap-2 text-primary font-semibold text-sm">
              <Heart className="w-4 h-4" /> Suggested matches
            </a>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-semibold mb-2 inline-flex items-center gap-2">
          <Share2 className="w-4 h-4 text-primary" />
          Quick actions
        </h2>
        <ul className="text-sm space-y-2 text-muted-foreground">
          <li>Invite candidate → share join link</li>
          <li>Share profile → from profile view (network-safe)</li>
          <li>Share match → after reviewing compatibility on Matchmaking</li>
          <li>Community QR → print for events and notice boards</li>
        </ul>
      </section>

      {showQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => setShowQr(false)} role="presentation">
          <div className="bg-card rounded-2xl border p-6 max-w-sm w-full" onClick={(e) => e.stopPropagation()} role="dialog">
            <div className="flex justify-between mb-4">
              <h3 className="font-semibold">Community QR</h3>
              <button type="button" onClick={() => setShowQr(false)}><X className="w-4 h-4" /></button>
            </div>
            {qrSrc && <img src={qrSrc} alt="QR" className="mx-auto w-[220px] h-[220px]" />}
            <p className="text-[11px] text-muted-foreground mt-3 break-all text-center">{joinUrl}</p>
            <button type="button" onClick={copyLink} className="mt-4 w-full h-10 rounded-xl bg-primary text-primary-foreground text-sm font-semibold">Copy link</button>
          </div>
        </div>
      )}
    </div>
  );
}
