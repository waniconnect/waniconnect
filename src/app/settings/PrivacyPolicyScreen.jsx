import { useNavigate } from 'react-router';
import {
  LEGAL_APP_NAME,
  LEGAL_PRIVACY_EMAIL,
  LegalDocShell,
  LegalLi,
  LegalP,
  LegalSection,
  legalLinkClass,
  legalTextBrand,
  legalTextHeading,
} from './legalShared';

export function PrivacyPolicyScreen() {
  const navigate = useNavigate();

  return (
    <LegalDocShell
      title="Privacy Policy"
      footer={(
        <>
          Also read our{' '}
          <button type="button" onClick={() => navigate('/terms')} className={legalLinkClass}>
            Consumer Terms
          </button>
          {' '}and{' '}
          <button type="button" onClick={() => navigate('/usage')} className={legalLinkClass}>
            Usage Policy
          </button>
          .
        </>
      )}
    >
      <LegalSection title="1. Introduction">
        <LegalP>
          {LEGAL_APP_NAME} respects your privacy. This Privacy Policy explains what we collect, why we use it, how we
          share it, and your choices. It applies to our website, PWA, and future app-store apps.
        </LegalP>
        <LegalP>
          We process personal data in line with the Information Technology Act, 2000, applicable Indian rules, and other
          laws that apply to us. By using the Service you acknowledge this policy.
        </LegalP>
      </LegalSection>

      <LegalSection title="2. Information we collect">
        <LegalP>Depending on how you use {LEGAL_APP_NAME}, we may collect:</LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>
            <strong className={legalTextHeading}>Account data:</strong> name, email, WhatsApp/phone, password hashes,
            OTP proofs, role (self, creator, candidate).
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Profile & biodata:</strong> personal, cultural, education, career,
            family, photos, preferences, and imported biodata fields you provide.
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Verification:</strong> documents or images you upload for trust checks
            (for example masked ID uploads).
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Communications:</strong> interest actions, notifications, and encrypted
            chat metadata needed to deliver messaging (message content is handled under our chat security design).
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Device & usage:</strong> IP address, device type, app/PWA version, logs,
            crash diagnostics, and approximate location if you choose to provide city/coordinates for matching.
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Payments (when enabled):</strong> subscription status, plan, and store
            transaction identifiers. Card numbers are processed by Google Play, Apple, or our payment provider — we do
            not store full card PANs.
          </LegalLi>
        </ul>
      </LegalSection>

      <LegalSection title="3. How we use information">
        <ul className="space-y-2 mt-1">
          <LegalLi>Create and secure accounts, verify contacts, and prevent fraud or abuse.</LegalLi>
          <LegalLi>Show profiles, matches, interests, and chat to authorized users.</LegalLi>
          <LegalLi>Operate invites between creators and candidates.</LegalLi>
          <LegalLi>Send transactional messages (OTP, security, service notices) via email or WhatsApp.</LegalLi>
          <LegalLi>Process subscriptions and restore purchases when paid plans exist.</LegalLi>
          <LegalLi>Improve reliability, moderate content, and comply with law.</LegalLi>
          <LegalLi>Enforce our Consumer Terms and Usage Policy.</LegalLi>
        </ul>
      </LegalSection>

      <LegalSection title="4. Sharing">
        <LegalP>
          Profile information you choose to publish may be visible to other eligible users under your privacy settings.
          We share data only as needed with:
        </LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>Infrastructure providers (hosting, email, WhatsApp/business messaging, storage, analytics for product health).</LegalLi>
          <LegalLi>App stores and payment processors for subscriptions.</LegalLi>
          <LegalLi>Professional advisors or authorities when legally required.</LegalLi>
          <LegalLi>A successor entity if we merge or transfer the business, under continued privacy protections.</LegalLi>
        </ul>
        <LegalP>We do not sell your personal data for advertising.</LegalP>
      </LegalSection>

      <LegalSection title="5. Retention">
        <LegalP>
          We keep data while your account is active. After deletion or pause, we hide profiles promptly and retain limited
          records for up to 60 days (or longer if required) for security, fraud prevention, disputes, and legal
          compliance, then delete or anonymize where feasible.
        </LegalP>
      </LegalSection>

      <LegalSection title="6. Security">
        <LegalP>
          We use technical and organizational measures such as encrypted transport, hashed passwords, access controls,
          and chat encryption design. No method is 100% secure; please protect your devices and OTPs.
        </LegalP>
      </LegalSection>

      <LegalSection title="7. Your rights">
        <ul className="space-y-2 mt-1">
          <LegalLi>Access and correct profile information in-app.</LegalLi>
          <LegalLi>Request deletion of your account from Settings or by contacting us.</LegalLi>
          <LegalLi>Opt out of non-essential notifications in Settings.</LegalLi>
          <LegalLi>Request help exporting key profile data where reasonable.</LegalLi>
        </ul>
        <LegalP className="mt-2">
          Contact <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_PRIVACY_EMAIL}</span> for privacy requests.
        </LegalP>
      </LegalSection>

      <LegalSection title="8. Children">
        <LegalP>
          The Service is for adults only (minimum ages in our Consumer Terms). We do not knowingly collect data from
          minors. If we learn a minor registered, we will terminate the account and delete related data as required.
        </LegalP>
      </LegalSection>

      <LegalSection title="9. Cookies & PWA storage">
        <LegalP>
          We use essential cookies/local storage for login sessions, preferences, and PWA behavior. We do not use
          third-party ad cookies. Disabling storage may break sign-in or install features.
        </LegalP>
      </LegalSection>

      <LegalSection title="10. International processing">
        <LegalP>
          Servers or vendors may process data in India or other countries with appropriate safeguards. By using the
          Service you understand such transfers may occur.
        </LegalP>
      </LegalSection>

      <LegalSection title="11. Changes">
        <LegalP>
          We may update this policy and will revise the &quot;Last updated&quot; date. Material changes will be
          communicated in a reasonable way. Continued use means you accept the updated policy.
        </LegalP>
      </LegalSection>

      <LegalSection title="12. Contact">
        <LegalP>
          Privacy / data protection contact:{' '}
          <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_PRIVACY_EMAIL}</span>
        </LegalP>
      </LegalSection>
    </LegalDocShell>
  );
}
