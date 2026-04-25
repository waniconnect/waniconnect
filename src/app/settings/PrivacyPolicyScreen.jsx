import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Heart, ChevronLeft } from 'lucide-react';

const LAST_UPDATED = 'April 18, 2026';
const APP_NAME = 'Wani Connect';
const CONTACT_EMAIL = 'privacy@waniconnect.in';

function Section({ title, children }) {
  return (
    <div className="mb-8">
      <h2 className="text-base font-bold text-[#1A1A1A] mb-3">{title}</h2>
      <div className="space-y-2 text-sm text-[#4B5563] leading-relaxed">{children}</div>
    </div>
  );
}

function P({ children }) {
  return <p>{children}</p>;
}

function Li({ children }) {
  return (
    <li className="flex gap-2">
      <span className="text-[#6C5CE7] mt-0.5 flex-shrink-0">•</span>
      <span>{children}</span>
    </li>
  );
}

export function PrivacyPolicyScreen() {
  const navigate = useNavigate();

  useEffect(() => {
    const html = document.documentElement;
    const hadDark = html.classList.contains('dark');
    html.classList.remove('dark');
    const obs = new MutationObserver(() => {
      if (html.classList.contains('dark')) html.classList.remove('dark');
    });
    obs.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => { obs.disconnect(); if (hadDark) html.classList.add('dark'); };
  }, []);

  return (
    <div className="min-h-screen bg-[#F8F9FB]" style={{ colorScheme: 'light' }}>

      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-[#E5E7EB] px-5 py-4 flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-[#6B7280] hover:text-[#1A1A1A] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
        <div className="flex items-center gap-2 ml-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)' }}>
            <Heart className="w-3.5 h-3.5 text-white fill-white" />
          </div>
          <span className="font-bold text-[#1A1A1A] text-sm">{APP_NAME}</span>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-5 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[#1A1A1A] mb-1">Privacy Policy</h1>
          <p className="text-xs text-[#9CA3AF]">Last updated: {LAST_UPDATED}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.05)]">

          <Section title="1. Introduction">
            <P>{APP_NAME} is committed to protecting the privacy and personal data of our users. This Privacy Policy explains what data we collect, how we use it, and your rights over it. By using our platform, you agree to this policy.</P>
            <P>We are compliant with the Information Technology Act, 2000, and applicable data protection guidelines in India.</P>
          </Section>

          <Section title="2. Information We Collect">
            <P><strong>Account & Profile Information:</strong></P>
            <ul className="space-y-1.5 mt-1 mb-3">
              <Li>Name, date of birth, gender, email address, phone number.</Li>
              <Li>Profile photo and other uploaded media.</Li>
              <Li>Community and family details (gotra, kuldevi, family background).</Li>
              <Li>Educational, professional, and lifestyle information you provide.</Li>
              <Li>Astrological details (kundali, rashi, nakshatra) — optional.</Li>
            </ul>
            <P><strong>Usage Information:</strong></P>
            <ul className="space-y-1.5 mt-1 mb-3">
              <Li>Device type, browser, IP address, and operating system.</Li>
              <Li>Pages visited, features used, and time spent on the platform.</Li>
              <Li>Communication logs (who you contacted, when — not the content of messages).</Li>
            </ul>
            <P><strong>Payment Information:</strong></P>
            <ul className="space-y-1.5 mt-1">
              <Li>We do not store card numbers directly. Payments are processed through PCI-DSS compliant third-party gateways.</Li>
              <Li>Transaction IDs and subscription status are stored for account management.</Li>
            </ul>
          </Section>

          <Section title="3. How We Use Your Data">
            <P>We use your information to:</P>
            <ul className="space-y-1.5 mt-1">
              <Li>Create, manage, and display your matrimonial profile.</Li>
              <Li>Show you relevant match suggestions based on your preferences.</Li>
              <Li>Enable communication between matched profiles.</Li>
              <Li>Send notifications, OTPs, and important service updates.</Li>
              <Li>Detect and prevent fraud, spam, and abuse.</Li>
              <Li>Comply with legal obligations and enforce our Terms of Use.</Li>
              <Li>Improve our platform through anonymized analytics.</Li>
            </ul>
            <P className="mt-2">We do <strong>not</strong> sell your personal data to third parties for advertising or marketing purposes.</P>
          </Section>

          <Section title="4. Data Sharing">
            <P>Your profile information (name, age, profession, photo, etc.) is visible to other registered members as part of normal platform use. We share data only in these limited cases:</P>
            <ul className="space-y-1.5 mt-1">
              <Li><strong>With your consent:</strong> When you express interest or initiate contact with another member.</Li>
              <Li><strong>Service providers:</strong> Hosting, analytics, and payment partners who process data on our behalf under strict confidentiality agreements.</Li>
              <Li><strong>Legal requirements:</strong> When required by law, court order, or to protect the safety of our users.</Li>
            </ul>
          </Section>

          <Section title="5. Communication Privacy">
            <P>Messages and chats are <strong>user-level, not profile-level</strong>. This means:</P>
            <ul className="space-y-1.5 mt-1">
              <Li>Only the candidate (the person the profile is for) has access to their chat inbox.</Li>
              <Li>Profile creators or family members who registered the profile do NOT have access to the candidate's conversations.</Li>
              <Li>We do not read or share message content except in cases of reported abuse investigations.</Li>
            </ul>
          </Section>

          <Section title="6. Data Retention">
            <P>We retain your data for as long as your account is active or as needed to provide services. If you delete your account:</P>
            <ul className="space-y-1.5 mt-1">
              <Li>Your profile is removed from public view immediately.</Li>
              <Li>Personal data is permanently deleted within 30 days.</Li>
              <Li>Some anonymized aggregate data may be retained for analytics.</Li>
              <Li>Legal or compliance-required records may be retained for up to 3 years.</Li>
            </ul>
          </Section>

          <Section title="7. Data Security">
            <P>We implement industry-standard security measures including:</P>
            <ul className="space-y-1.5 mt-1">
              <Li>HTTPS encryption for all data in transit.</Li>
              <Li>Passwords stored as salted hashes — never in plaintext.</Li>
              <Li>OTP-based verification for sensitive actions (login, account recovery).</Li>
              <Li>Role-based access controls (RBAC) limiting data access within our systems.</Li>
              <Li>Regular security audits and vulnerability assessments.</Li>
            </ul>
          </Section>

          <Section title="8. Your Rights">
            <P>You have the right to:</P>
            <ul className="space-y-1.5 mt-1">
              <Li><strong>Access:</strong> Request a copy of the personal data we hold about you.</Li>
              <Li><strong>Correction:</strong> Update inaccurate or incomplete information at any time from your profile.</Li>
              <Li><strong>Deletion:</strong> Request deletion of your account and associated data.</Li>
              <Li><strong>Portability:</strong> Request your profile data in a portable format.</Li>
              <Li><strong>Opt-out:</strong> Unsubscribe from non-essential notifications at any time.</Li>
            </ul>
            <P className="mt-2">To exercise these rights, contact us at <span className="font-semibold text-[#6C5CE7]">{CONTACT_EMAIL}</span></P>
          </Section>

          <Section title="9. Cookies">
            <P>We use essential cookies to maintain your session and remember your preferences. We do not use third-party advertising cookies. You can control cookies through your browser settings, though disabling them may affect platform functionality.</P>
          </Section>

          <Section title="10. Children's Privacy">
            <P>{APP_NAME} is strictly for users aged 18 and above. We do not knowingly collect data from minors. If we discover a minor has registered, their account will be immediately terminated and data deleted.</P>
          </Section>

          <Section title="11. Changes to This Policy">
            <P>We may update this Privacy Policy periodically. When we make significant changes, we will notify you via in-app notification or email. Your continued use of the platform after changes constitutes acceptance of the updated policy.</P>
          </Section>

          <Section title="12. Contact Us">
            <P>For privacy-related requests, questions, or concerns, please contact our Data Protection Officer at: <span className="font-semibold text-[#6C5CE7]">{CONTACT_EMAIL}</span></P>
          </Section>

        </div>

        <p className="text-center text-xs text-[#9CA3AF] mt-6">
          Also read our{' '}
          <button onClick={() => navigate('/terms')} className="text-[#6C5CE7] hover:underline font-medium">Terms of Use</button>
        </p>
      </div>
    </div>
  );
}
