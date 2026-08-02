import {
  Compass,
  Globe2,
  Heart,
  Lock,
  MessageCircle,
  Scale,
  Sparkles,
  Users,
} from 'lucide-react';

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
/** Higher-contrast body copy for parent-age readability */
const textBody = 'text-[#3F2E24] dark:text-[#E8E0D6]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const brandTint = 'bg-[#6B142812] dark:bg-[#E8D5A325]';
const bodyClass = `text-[1.125rem] sm:text-[1.1875rem] ${textBody} leading-[1.75]`;
const titleClass = `text-[1.25rem] sm:text-[1.375rem] font-bold ${textHeading} leading-snug tracking-tight`;

const SECTIONS = [
  {
    id: 'vision',
    icon: Compass,
    title: 'Our vision',
    paragraphs: [
      'Our goal is not simply to build another matrimonial application. Our vision is to create a trusted digital platform that brings together tradition and technology while preserving the values that matter most to our community.',
      'We believe every individual deserves an equal opportunity to find the right life partner. No one\'s visibility, opportunities, or experience should depend on how much they spend. Every member deserves to be treated with equal respect.',
      'That\'s why Wani Connect is designed around fairness, where every profile receives equal importance and every member has the same opportunity to be discovered.',
    ],
  },
  {
    id: 'privacy',
    icon: Lock,
    title: 'Your privacy. Your choice.',
    paragraphs: [
      'Finding a life partner begins with trust. We believe your personal information should always remain under your control.',
      'Your contact details are never something that others should gain access to simply because they paid more. You decide when to connect, who to connect with, and when you\'re comfortable sharing your personal information.',
      'Because meaningful relationships should begin with trust—not transactions.',
    ],
  },
  {
    id: 'whatsapp',
    icon: MessageCircle,
    title: 'Familiar simplicity. Built for matrimony.',
    paragraphs: [
      'Today, many families rely on WhatsApp to share biodatas because it is familiar, simple, and accessible. But WhatsApp was never designed for matrimonial journeys.',
      'Repeated biodatas, outdated information, endless message threads, limited search, privacy concerns, and difficulty managing profiles are challenges almost every family experiences.',
      'Wani Connect is not here to replace WhatsApp. It is here to solve the problems WhatsApp was never built to solve—with the same comfort people already know, plus the privacy, organization, search, communication, and trust a matrimonial platform truly needs.',
    ],
  },
  {
    id: 'families',
    icon: Users,
    title: 'Built for individuals. Designed for families.',
    paragraphs: [
      'Marriage is not just the union of two individuals—it is also the coming together of two families. That\'s why Wani Connect has been thoughtfully designed for both generations.',
      'Young individuals can safely discover profiles, express interest, communicate within the platform, and make informed decisions at their own pace.',
      'Parents can comfortably use the platform in a simple and familiar way, create and manage their son or daughter\'s profile, browse suitable matches, and continue playing an important role in the journey.',
    ],
  },
  {
    id: 'community',
    icon: Globe2,
    title: 'A need for our community today',
    paragraphs: [
      'As our community continues to grow across different cities, states, and countries, finding the right life partner has become increasingly challenging. Information is scattered. Profiles become outdated. Communication becomes difficult.',
      'Families often spend months navigating multiple groups and different sources of information. Wani Connect brings everything together in one trusted place—simpler, more organized, and accessible wherever you are in the world.',
    ],
  },
  {
    id: 'together',
    icon: Heart,
    title: 'Built with the community. Built for the community.',
    paragraphs: [
      'Wani Connect is more than an application. It is a long-term effort to strengthen our community through technology.',
      'Every suggestion, every piece of feedback, and every experience shared by our members helps shape the future of Wani Connect.',
      'Our commitment is simple: keep improving the platform, protect your privacy, treat every member equally, and keep Wani Connect as accessible and affordable as possible—so technology becomes a bridge, not a barrier.',
    ],
  },
];

const HIGHLIGHTS = [
  {
    icon: Scale,
    title: 'Equal discovery',
    body: 'No pay-to-boost visibility. Every profile gets a fair chance to be found.',
  },
  {
    icon: Lock,
    title: 'Private by design',
    body: 'Interests, chat, and contact sharing stay under your control—not behind a paywall.',
  },
  {
    icon: Users,
    title: 'Family-ready access',
    body: 'Parents and candidates can collaborate, with clear roles and shared care for the journey.',
  },
  {
    icon: Sparkles,
    title: 'Made for real matching',
    body: 'Search, filters, Kundali insights, and in-app chat—organized for matrimony, not group chats.',
  },
];

function SectionCard({ icon: Icon, title, paragraphs }) {
  return (
    <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
      <div className="px-5 py-6 sm:px-6 sm:py-7 space-y-4">
        <div className="flex items-start gap-3.5">
          <div className={`w-12 h-12 rounded-2xl ${brandTint} flex items-center justify-center shrink-0`}>
            <Icon className={`w-6 h-6 ${textBrand}`} strokeWidth={2.25} />
          </div>
          <h2 className={`${titleClass} pt-1.5`}>{title}</h2>
        </div>
        <div className="space-y-4">
          {paragraphs.map((text, index) => (
            <p key={index} className={bodyClass}>
              {text}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutUsSection() {
  return (
    <div className="space-y-6">
      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-8 sm:px-6 sm:py-10 space-y-5 text-center">
          <div className="mx-auto w-20 h-20 rounded-full overflow-hidden ring-4 ring-[#6B142820] dark:ring-[#E8D5A320] bg-[#FDF8F3] dark:bg-muted flex items-center justify-center">
            <img
              src="/brand-logo-mark.png"
              alt="Wani Connect"
              className="w-14 h-14 object-contain"
            />
          </div>
          <div className="space-y-3">
            <p className={`text-sm font-semibold uppercase tracking-wider ${textBrand}`}>About us</p>
            <h2 className={`text-[1.75rem] sm:text-[2rem] font-bold ${textHeading} tracking-tight leading-tight`}>
              Wani Connect
            </h2>
            <p className={`${bodyClass} max-w-lg mx-auto`}>
              A modern, secure, and community-focused matrimonial platform built exclusively for our community.
            </p>
          </div>
        </div>
      </section>

      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-6 sm:px-6 sm:py-7 space-y-4">
          <p className={bodyClass}>
            We are not a large corporation, nor are we backed by investors. We are a small team of developers from the community who experienced the challenges families face while searching for the right life partner.
          </p>
          <p className={bodyClass}>
            Like many others, we&apos;ve seen biodatas shared across WhatsApp groups, printed folders, family networks, and personal referrals. These traditional methods have helped build countless beautiful relationships, and we deeply respect the role they have played in our community.
          </p>
          <p className={bodyClass}>
            However, times are changing. Almost every aspect of our lives has embraced technology, yet one of life&apos;s most important journeys still depends on scattered information, repeated efforts, and manual communication.
          </p>
          <p className={`${bodyClass} font-semibold ${textHeading}`}>
            We believed there could be a better way. That belief became Wani Connect.
          </p>
        </div>
      </section>

      <div>
        <p className={`text-base font-semibold ${textHeading} px-1 mb-3`}>
          What makes us different
        </p>
        <div className="space-y-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`${surfaceCard} rounded-[20px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none px-5 py-5 flex items-start gap-4`}
              >
                <div className={`w-12 h-12 rounded-2xl ${brandTint} inline-flex items-center justify-center shrink-0`}>
                  <Icon className={`w-6 h-6 ${textBrand}`} strokeWidth={2.25} />
                </div>
                <div className="min-w-0 space-y-1.5 pt-0.5">
                  <p className={`text-[1.125rem] font-bold ${textHeading}`}>{item.title}</p>
                  <p className={bodyClass}>{item.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {SECTIONS.map((section) => (
        <SectionCard
          key={section.id}
          icon={section.icon}
          title={section.title}
          paragraphs={section.paragraphs}
        />
      ))}

      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-6 sm:px-6 sm:py-7 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-12 h-12 rounded-2xl ${brandTint} flex items-center justify-center shrink-0`}>
              <Heart className={`w-6 h-6 ${textBrand}`} strokeWidth={2.25} />
            </div>
            <h2 className={`${titleClass} pt-1.5`}>A message from us</h2>
          </div>
          <p className={bodyClass}>
            If Wani Connect helps even one person find the right life partner… if it helps bring two families together… if it plays even a small role in creating a happy marriage… then that will always be our greatest achievement.
          </p>
          <p className={`${bodyClass} font-semibold ${textHeading}`}>
            We&apos;re not just building software. We&apos;re building something we hope our entire community can proudly call their own.
          </p>
        </div>
      </section>
    </div>
  );
}
