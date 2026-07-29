import { useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';

const LAST_UPDATED = 'July 29, 2026';
const APP_NAME = 'Wani Connect';
const CONTACT_EMAIL = 'legal@waniconnect.in';

const shellBorder = 'border-[#E8DDD4] dark:border-[#2d3148]';
const surfaceCard = `bg-white dark:bg-[#1c1f2e] border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const textMuted = 'text-[#6B7280] dark:text-[#9CA3AF]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const linkClass = `${textBrand} font-semibold hover:underline`;

function Section({ title, children }) {
  return (
    <section className={`mb-8 last:mb-0 pb-8 last:pb-0 border-b last:border-b-0 ${shellBorder}`}>
      <h2 className={`text-base sm:text-lg font-semibold ${textHeading} mb-3 tracking-tight`}>{title}</h2>
      <div className={`space-y-3 text-[15px] sm:text-base ${textMuted} leading-relaxed`}>{children}</div>
    </section>
  );
}

function P({ children }) {
  return <p>{children}</p>;
}

function Li({ children }) {
  return (
    <li className="flex gap-2.5">
      <span className={`${textBrand} mt-1.5 flex-shrink-0 text-xs`}>●</span>
      <span>{children}</span>
    </li>
  );
}

export function TermsScreen() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[100dvh] bg-[#F7F3EE] dark:bg-[#141726]">
      <header className="sticky top-0 z-10 border-b border-[#E8DDD4] dark:border-[#2d3148] bg-[#F7F3EE]/95 dark:bg-[#141726]/95 backdrop-blur-sm px-4 pt-[max(0.35rem,env(safe-area-inset-top))] pb-3 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className={`flex items-center gap-1.5 min-h-[44px] min-w-[44px] justify-center rounded-full text-sm font-medium ${textBody} hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors`}
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <p className={`text-xs font-semibold uppercase tracking-wider ${textBody}`}>Legal</p>
            <h1 className={`font-semibold text-[1.35rem] leading-tight ${textHeading}`}>Terms of Use</h1>
          </div>
        </div>
      </header>

      <main
        className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-6 sm:py-8"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 2rem)' }}
      >
        <p className={`text-sm ${textMuted} mb-6`}>Last updated: {LAST_UPDATED}</p>

        <div className={`${surfaceCard} rounded-[24px] p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)] dark:shadow-none`}>
          <Section title="1. Acceptance of Terms">
            <P>
              By registering or using {APP_NAME}, you agree to be bound by these Terms of Use (&quot;Terms&quot;). If you do
              not agree, please do not access or use our platform.
            </P>
            <P>
              These Terms constitute a legally binding agreement between you and {APP_NAME}. We reserve the right to
              modify these Terms at any time, and continued use of the platform after changes constitutes acceptance.
            </P>
          </Section>

          <Section title="2. Eligibility">
            <P>To use {APP_NAME}, you must:</P>
            <ul className="space-y-2 mt-1">
              <Li>Be at least 18 years of age (21 for male users, as per Indian matrimonial law requirements).</Li>
              <Li>Be legally eligible for marriage under the laws applicable to you.</Li>
              <Li>Belong to or be creating a profile for someone belonging to the Wani community.</Li>
              <Li>Provide accurate, truthful information during registration.</Li>
              <Li>Not be impersonating another person or creating a false identity.</Li>
            </ul>
          </Section>

          <Section title="3. Account Registration & Profile">
            <P>You are responsible for maintaining the confidentiality of your account credentials. You agree to:</P>
            <ul className="space-y-2 mt-1">
              <Li>Provide accurate and up-to-date personal information.</Li>
              <Li>Not share your login credentials with any third party.</Li>
              <Li>Notify us immediately of any unauthorized access or breach of your account.</Li>
              <Li>
                Ensure all content (photos, text, information) you upload is truthful and does not violate any law.
              </Li>
            </ul>
            <P className="mt-2">
              Profiles created on behalf of another person (e.g., by a parent or guardian) must have the knowledge and
              implied consent of the candidate.
            </P>
          </Section>

          <Section title="4. Profile Ownership & RBAC">
            <P>When a profile is created by a third party (parent, sibling, relative), two separate user accounts exist:</P>
            <ul className="space-y-2 mt-1">
              <Li>
                <strong className={textHeading}>Profile Creator:</strong> Manages profile content and settings. Cannot
                access the candidate&apos;s private chats or communications.
              </Li>
              <Li>
                <strong className={textHeading}>Candidate:</strong> Invited via email after profile creation. Sets their
                own login via email OTP verification. Has exclusive access to personal communications.
              </Li>
            </ul>
            <P>Ownership can be transferred to the candidate at any time.</P>
          </Section>

          <Section title="5. Prohibited Conduct">
            <P>You agree NOT to:</P>
            <ul className="space-y-2 mt-1">
              <Li>Post false, misleading, or fabricated information about yourself or others.</Li>
              <Li>Harass, threaten, or abuse other users through any communication feature.</Li>
              <Li>Use the platform for any commercial solicitation, spam, or advertising.</Li>
              <Li>Upload obscene, defamatory, or sexually explicit content.</Li>
              <Li>Attempt to scrape, harvest, or collect user data by automated means.</Li>
              <Li>Use the platform to facilitate dowry demands or any form of coercion.</Li>
              <Li>Create multiple accounts or impersonate any person or entity.</Li>
            </ul>
          </Section>

          <Section title="6. Privacy & Data">
            <P>
              Your personal data is handled in accordance with our{' '}
              <button type="button" onClick={() => navigate('/privacy')} className={linkClass}>
                Privacy Policy
              </button>
              . By using {APP_NAME}, you consent to the collection and use of your data as described therein.
            </P>
          </Section>

          <Section title="7. Free Service">
            <P>
              {APP_NAME} is currently offered as a free matrimony platform. Core features such as profile creation,
              discovery, matching, and messaging are available without a paid subscription.
            </P>
            <P>
              We may introduce optional paid features in the future. If that happens, we will update these Terms and
              notify users before any charges apply.
            </P>
          </Section>

          <Section title="8. Intellectual Property">
            <P>
              {APP_NAME} and its content, features, and functionality are owned by us and protected by applicable
              intellectual property laws. You may not copy, reproduce, or distribute any part of the platform without
              prior written permission.
            </P>
          </Section>

          <Section title="9. Disclaimers">
            <P>
              {APP_NAME} is a platform that facilitates introductions between individuals. We do not guarantee
              compatibility, marriage outcomes, or the accuracy of information provided by users. We strongly recommend
              users conduct their own due diligence before proceeding with any match.
            </P>
          </Section>

          <Section title="10. Termination">
            <P>
              We reserve the right to suspend or terminate your account at any time if you violate these Terms, without
              prior notice. You may also delete your account at any time from Settings.
            </P>
            <P>
              When you delete your account, your profile is hidden immediately and your login credentials are deactivated.
              Some data may be retained for a limited period for security, fraud prevention, and legal compliance before
              permanent removal.
            </P>
          </Section>

          <Section title="11. Governing Law">
            <P>
              These Terms shall be governed by and construed in accordance with the laws of India. Any disputes shall be
              subject to the exclusive jurisdiction of courts in Yavatmal, Maharashtra.
            </P>
          </Section>

          <Section title="12. Contact Us">
            <P>
              For questions or concerns regarding these Terms, please contact us at:{' '}
              <span className={`font-semibold ${textBrand}`}>{CONTACT_EMAIL}</span>
            </P>
          </Section>
        </div>

        <p className={`text-center text-sm ${textMuted} mt-8`}>
          Also read our{' '}
          <button type="button" onClick={() => navigate('/privacy')} className={linkClass}>
            Privacy Policy
          </button>
        </p>
      </main>
    </div>
  );
}
