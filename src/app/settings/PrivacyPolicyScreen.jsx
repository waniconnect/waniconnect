import { useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';

const LAST_UPDATED = 'July 29, 2026';
const APP_NAME = 'Wani Connect';
const CONTACT_EMAIL = 'privacy@waniconnect.in';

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

export function PrivacyPolicyScreen() {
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
            <h1 className={`font-semibold text-[1.35rem] leading-tight ${textHeading}`}>Privacy Policy</h1>
          </div>
        </div>
      </header>

      <main
        className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-6 sm:py-8"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 2rem)' }}
      >
        <p className={`text-sm ${textMuted} mb-6`}>Last updated: {LAST_UPDATED}</p>

        <div className={`${surfaceCard} rounded-[24px] p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)] dark:shadow-none`}>
          <Section title="1. Introduction">
            <P>
              {APP_NAME} is committed to protecting the privacy and personal data of our users. This Privacy Policy
              explains what data we collect, how we use it, and your rights over it. By using our platform, you agree to
              this policy.
            </P>
            <P>
              We are compliant with the Information Technology Act, 2000, and applicable data protection guidelines in
              India.
            </P>
          </Section>

          <Section title="2. Information We Collect">
            <P>
              <strong className={textHeading}>Account & Profile Information:</strong>
            </P>
            <ul className="space-y-2 mt-1 mb-4">
              <Li>Name, date of birth, gender, email address, phone number.</Li>
              <Li>Profile photo and other uploaded media.</Li>
              <Li>Community and family details (gotra, kuldevi, family background).</Li>
              <Li>Educational, professional, and lifestyle information you provide.</Li>
              <Li>Astrological details (kundali, rashi, nakshatra) — optional.</Li>
            </ul>
            <P>
              <strong className={textHeading}>Usage Information:</strong>
            </P>
            <ul className="space-y-2 mt-1">
              <Li>Device type, browser, IP address, and operating system.</Li>
              <Li>Pages visited, features used, and time spent on the platform.</Li>
              <Li>Communication metadata (who you contacted, when — not the content of encrypted messages).</Li>
            </ul>
          </Section>

          <Section title="3. How We Use Your Data">
            <P>We use your information to:</P>
            <ul className="space-y-2 mt-1">
              <Li>Create, manage, and display your matrimonial profile.</Li>
              <Li>Show you relevant match suggestions based on your preferences.</Li>
              <Li>Enable communication between matched profiles.</Li>
              <Li>Send notifications, OTPs, and important service updates.</Li>
              <Li>Detect and prevent fraud, spam, and abuse.</Li>
              <Li>Comply with legal obligations and enforce our Terms of Use.</Li>
              <Li>Improve our platform through anonymized analytics.</Li>
            </ul>
            <P className="mt-2">
              We do <strong className={textHeading}>not</strong> sell your personal data to third parties for advertising
              or marketing purposes.
            </P>
          </Section>

          <Section title="4. Data Sharing">
            <P>
              Your profile information (name, age, profession, photo, etc.) is visible to other registered members as part
              of normal platform use, subject to your privacy settings. We share data only in these limited cases:
            </P>
            <ul className="space-y-2 mt-1">
              <Li>
                <strong className={textHeading}>With your consent:</strong> When you express interest or initiate contact
                with another member.
              </Li>
              <Li>
                <strong className={textHeading}>Service providers:</strong> Hosting, analytics, email, SMS, and push
                notification partners who process data on our behalf under strict confidentiality agreements.
              </Li>
              <Li>
                <strong className={textHeading}>Legal requirements:</strong> When required by law, court order, or to
                protect the safety of our users.
              </Li>
            </ul>
          </Section>

          <Section title="5. Communication Privacy">
            <P>
              Messages and chats are <strong className={textHeading}>user-level, not profile-level</strong>. This means:
            </P>
            <ul className="space-y-2 mt-1">
              <Li>Only the candidate (the person the profile is for) has access to their chat inbox.</Li>
              <Li>
                Profile creators or family members who registered the profile do NOT have access to the candidate&apos;s
                conversations.
              </Li>
              <Li>We do not read or share message content except in cases of reported abuse investigations.</Li>
            </ul>
          </Section>

          <Section title="6. Data Retention">
            <P>
              We retain your data for as long as your account is active or as needed to provide services. If you delete
              your account:
            </P>
            <ul className="space-y-2 mt-1">
              <Li>Your profile is removed from public view immediately.</Li>
              <Li>Your login is deactivated and contact identifiers may be scrambled to prevent reuse.</Li>
              <Li>
                We may retain certain records for up to 60 days for security, fraud prevention, and legal compliance
                before permanent removal, unless you log back in during that period.
              </Li>
              <Li>Some anonymized aggregate data may be retained for analytics.</Li>
            </ul>
          </Section>

          <Section title="7. Data Security">
            <P>We implement industry-standard security measures including:</P>
            <ul className="space-y-2 mt-1">
              <Li>HTTPS encryption for all data in transit.</Li>
              <Li>Passwords stored as salted hashes — never in plaintext.</Li>
              <Li>OTP-based verification for sensitive actions (login, account recovery).</Li>
              <Li>Role-based access controls (RBAC) limiting data access within our systems.</Li>
              <Li>End-to-end encrypted chat message storage.</Li>
            </ul>
          </Section>

          <Section title="8. Your Rights">
            <P>You have the right to:</P>
            <ul className="space-y-2 mt-1">
              <Li>
                <strong className={textHeading}>Access:</strong> Request a copy of the personal data we hold about you.
              </Li>
              <Li>
                <strong className={textHeading}>Correction:</strong> Update inaccurate or incomplete information at any
                time from your profile.
              </Li>
              <Li>
                <strong className={textHeading}>Deletion:</strong> Request deletion of your account and associated data.
              </Li>
              <Li>
                <strong className={textHeading}>Portability:</strong> Request your profile data in a portable format.
              </Li>
              <Li>
                <strong className={textHeading}>Opt-out:</strong> Unsubscribe from non-essential notifications at any
                time from Settings.
              </Li>
            </ul>
            <P className="mt-2">
              To exercise these rights, contact us at <span className={`font-semibold ${textBrand}`}>{CONTACT_EMAIL}</span>
            </P>
          </Section>

          <Section title="9. Cookies & PWA">
            <P>
              We use essential cookies and local storage to maintain your session, remember your preferences, and support
              installed PWA behavior. We do not use third-party advertising cookies. You can control cookies through your
              browser settings, though disabling them may affect platform functionality.
            </P>
          </Section>

          <Section title="10. Children&apos;s Privacy">
            <P>
              {APP_NAME} is strictly for users aged 18 and above. We do not knowingly collect data from minors. If we
              discover a minor has registered, their account will be immediately terminated and data deleted.
            </P>
          </Section>

          <Section title="11. Changes to This Policy">
            <P>
              We may update this Privacy Policy periodically. When we make significant changes, we will notify you via
              in-app notification or email. Your continued use of the platform after changes constitutes acceptance of the
              updated policy.
            </P>
          </Section>

          <Section title="12. Contact Us">
            <P>
              For privacy-related requests, questions, or concerns, please contact our Data Protection Officer at:{' '}
              <span className={`font-semibold ${textBrand}`}>{CONTACT_EMAIL}</span>
            </P>
          </Section>
        </div>

        <p className={`text-center text-sm ${textMuted} mt-8`}>
          Also read our{' '}
          <button type="button" onClick={() => navigate('/terms')} className={linkClass}>
            Terms of Use
          </button>
        </p>
      </main>
    </div>
  );
}
