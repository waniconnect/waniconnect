import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Heart, ChevronLeft } from 'lucide-react';

const LAST_UPDATED = 'April 18, 2026';
const APP_NAME = 'Wani Connect';
const CONTACT_EMAIL = 'legal@waniconnect.in';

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

export function TermsScreen() {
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
          <h1 className="text-2xl font-bold text-[#1A1A1A] mb-1">Terms of Use</h1>
          <p className="text-xs text-[#9CA3AF]">Last updated: {LAST_UPDATED}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.05)]">

          <Section title="1. Acceptance of Terms">
            <P>By registering or using {APP_NAME}, you agree to be bound by these Terms of Use ("Terms"). If you do not agree, please do not access or use our platform.</P>
            <P>These Terms constitute a legally binding agreement between you and {APP_NAME}. We reserve the right to modify these Terms at any time, and continued use of the platform after changes constitutes acceptance.</P>
          </Section>

          <Section title="2. Eligibility">
            <P>To use {APP_NAME}, you must:</P>
            <ul className="space-y-1.5 mt-1">
              <Li>Be at least 18 years of age (21 for male users, as per Indian matrimonial law requirements).</Li>
              <Li>Be legally eligible for marriage under the laws applicable to you.</Li>
              <Li>Belong to or be creating a profile for someone belonging to the Wani community.</Li>
              <Li>Provide accurate, truthful information during registration.</Li>
              <Li>Not be impersonating another person or creating a false identity.</Li>
            </ul>
          </Section>

          <Section title="3. Account Registration & Profile">
            <P>You are responsible for maintaining the confidentiality of your account credentials. You agree to:</P>
            <ul className="space-y-1.5 mt-1">
              <Li>Provide accurate and up-to-date personal information.</Li>
              <Li>Not share your login credentials with any third party.</Li>
              <Li>Notify us immediately of any unauthorized access or breach of your account.</Li>
              <Li>Ensure all content (photos, text, information) you upload is truthful and does not violate any law.</Li>
            </ul>
            <P className="mt-2">Profiles created on behalf of another person (e.g., by a parent or guardian) must have the knowledge and implied consent of the candidate.</P>
          </Section>

          <Section title="4. Profile Ownership & RBAC">
            <P>When a profile is created by a third party (parent, sibling, relative), two separate user accounts exist:</P>
            <ul className="space-y-1.5 mt-1">
              <Li><strong>Profile Creator:</strong> Manages profile content and settings. Cannot access the candidate's private chats or communications.</Li>
              <Li><strong>Candidate:</strong> Invited via email after profile creation. Sets their own login via email OTP verification. Has exclusive access to personal communications.</Li>
            </ul>
            <P>Ownership can be transferred to the candidate at any time.</P>
          </Section>

          <Section title="5. Prohibited Conduct">
            <P>You agree NOT to:</P>
            <ul className="space-y-1.5 mt-1">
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
            <P>Your personal data is handled in accordance with our <button onClick={() => navigate('/privacy')} className="text-[#6C5CE7] font-semibold hover:underline">Privacy Policy</button>. By using {APP_NAME}, you consent to the collection and use of your data as described therein.</P>
          </Section>

          <Section title="7. Subscription & Payments">
            <P>Certain features of {APP_NAME} require a paid subscription. By subscribing:</P>
            <ul className="space-y-1.5 mt-1">
              <Li>You authorize us to charge the applicable fees to your selected payment method.</Li>
              <Li>Subscriptions are non-refundable unless otherwise required by applicable law.</Li>
              <Li>We reserve the right to change pricing with reasonable prior notice.</Li>
            </ul>
          </Section>

          <Section title="8. Intellectual Property">
            <P>{APP_NAME} and its content, features, and functionality are owned by us and protected by applicable intellectual property laws. You may not copy, reproduce, or distribute any part of the platform without prior written permission.</P>
          </Section>

          <Section title="9. Disclaimers">
            <P>{APP_NAME} is a platform that facilitates introductions between individuals. We do not guarantee compatibility, marriage outcomes, or the accuracy of information provided by users. We strongly recommend users conduct their own due diligence before proceeding with any match.</P>
          </Section>

          <Section title="10. Termination">
            <P>We reserve the right to suspend or terminate your account at any time if you violate these Terms, without prior notice. You may also delete your account at any time from the Settings screen.</P>
          </Section>

          <Section title="11. Governing Law">
            <P>These Terms shall be governed by and construed in accordance with the laws of India. Any disputes shall be subject to the exclusive jurisdiction of courts in Yavatmal, Maharashtra.</P>
          </Section>

          <Section title="12. Contact Us">
            <P>For questions or concerns regarding these Terms, please contact us at: <span className="font-semibold text-[#6C5CE7]">{CONTACT_EMAIL}</span></P>
          </Section>

        </div>

        <p className="text-center text-xs text-[#9CA3AF] mt-6">
          Also read our{' '}
          <button onClick={() => navigate('/privacy')} className="text-[#6C5CE7] hover:underline font-medium">Privacy Policy</button>
        </p>
      </div>
    </div>
  );
}
