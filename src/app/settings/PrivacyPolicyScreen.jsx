import {
  LEGAL_APP_NAME,
  LEGAL_PRIVACY_EMAIL,
  LEGAL_SUPPORT_EMAIL,
  LegalDocShell,
  LegalExternalLink,
  LegalLi,
  LegalP,
  LegalSection,
  legalTextBrand,
  legalTextHeading,
} from './legalShared';

/**
 * Privacy Policy — public page for website, PWA, and Google Play / App Store listings.
 * Written to align with Google Play User Data / Data safety expectations and Indian IT rules.
 */
export function PrivacyPolicyScreen() {
  return (
    <LegalDocShell
      title="Privacy Policy"
      footer={(
        <>
          Also read our{' '}
          <LegalExternalLink route="terms">Consumer Terms</LegalExternalLink>
          {' '}and{' '}
          <LegalExternalLink route="usage">Usage Policy</LegalExternalLink>
          .
        </>
      )}
    >
      <LegalSection title="1. Introduction">
        <LegalP>
          {LEGAL_APP_NAME} (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;) operates a matrimonial introduction
          platform for families and candidates. This Privacy Policy explains what personal data we collect, why we use
          it, how we share it, how long we keep it, and the choices available to you.
        </LegalP>
        <LegalP>
          It applies to our website at waniconnect.com, our progressive web app (PWA), and our Android application
          distributed through Google Play (and any future Apple App Store build). By creating an account or using the
          Service, you acknowledge this policy.
        </LegalP>
        <LegalP>
          We process personal data in line with the Information Technology Act, 2000, applicable Indian rules (including
          rules on sensitive personal data), Google Play User Data policies, and other laws that apply to us.
        </LegalP>
      </LegalSection>

      <LegalSection title="2. Who this policy covers">
        <LegalP>
          This policy covers candidates using their own profile, creators (for example parents or relatives) who create
          or manage a candidate profile with consent, and visitors who browse public pages such as this policy.
        </LegalP>
      </LegalSection>

      <LegalSection title="3. Information we collect">
        <LegalP>Depending on how you use {LEGAL_APP_NAME}, we may collect:</LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>
            <strong className={legalTextHeading}>Account & contact:</strong> name, email, WhatsApp/phone number,
            password hashes, OTP verification proofs, and role (self, creator, or candidate).
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Profile & biodata:</strong> personal and cultural details, education,
            career, family information, photos, partner preferences, birth/kundali-related details you choose to
            provide, and fields imported from a biodata file you upload for review.
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Identity verification:</strong> documents or images you upload for
            trust checks (for example a masked Aadhaar). We ask you to mask sensitive digits before upload. After admin
            approval, verification files are deleted; they are used only to keep genuine profiles on the Service.
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Communications:</strong> interest actions, notifications, push
            subscription keys, and chat metadata needed to deliver messaging. Message content is stored using our
            server-side chat encryption design described in our product documentation.
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Device & diagnostics:</strong> IP address, device/app type, approximate
            logs for security and reliability, crash diagnostics, and city or coordinates you choose to provide for
            matching (not continuous GPS tracking).
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Permissions (when you grant them):</strong> camera or photo library
            access to upload profile or verification images; notification permission for alerts; and network access to
            operate the Service. We do not require access to your contacts list or SMS inbox for matching.
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Payments (when enabled):</strong> subscription status, plan, and store
            transaction identifiers. Card numbers and Google Play / Apple billing details are processed by the store or
            payment provider — we do not store full card PANs.
          </LegalLi>
        </ul>
      </LegalSection>

      <LegalSection title="4. How we use information">
        <ul className="space-y-2 mt-1">
          <LegalLi>Create and secure accounts, verify contacts (email/WhatsApp OTP), and prevent fraud or abuse.</LegalLi>
          <LegalLi>Show profiles, matches, interests, and chat to authorized users under your settings.</LegalLi>
          <LegalLi>Operate invites between creators and candidates and send transactional notices.</LegalLi>
          <LegalLi>Run optional biodata import to help you fill profile fields you then confirm.</LegalLi>
          <LegalLi>Process verification documents for the Verified badge and related trust features (including chat unlock where applicable).</LegalLi>
          <LegalLi>Process subscriptions and restore purchases when paid plans exist.</LegalLi>
          <LegalLi>Improve reliability, moderate content, enforce our Terms and Usage Policy, and comply with law.</LegalLi>
        </ul>
        <LegalP>
          We do <strong className={legalTextHeading}>not</strong> use your personal data to sell ads to third parties,
          and we do not build advertising profiles for unrelated marketers.
        </LegalP>
      </LegalSection>

      <LegalSection title="5. Sharing">
        <LegalP>
          Profile information you choose to publish may be visible to other eligible users under your privacy and
          matching settings. We share data only as needed with:
        </LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>Infrastructure providers (hosting, email, WhatsApp Business messaging, file storage, product analytics for reliability).</LegalLi>
          <LegalLi>Google Play / Apple and payment processors for subscriptions when you purchase in-app.</LegalLi>
          <LegalLi>Professional advisors or authorities when legally required.</LegalLi>
          <LegalLi>A successor entity if we merge or transfer the business, under continued privacy protections.</LegalLi>
        </ul>
        <LegalP>
          We do <strong className={legalTextHeading}>not sell</strong> your personal data. We do not share personal data
          with third parties for their independent advertising purposes.
        </LegalP>
      </LegalSection>

      <LegalSection title="6. Data safety summary (for store listings)">
        <LegalP>
          For Google Play Data safety disclosures, the Service may collect account info, personal info, photos and
          videos you upload, messages/chat-related data, app activity, and device or diagnostic data — as described
          above — to provide app functionality, account management, fraud prevention, and communications. Sensitive
          verification documents are limited-purpose and deleted after approval where feasible.
        </LegalP>
      </LegalSection>

      <LegalSection title="7. Retention">
        <LegalP>
          We keep account and profile data while your account is active. After you delete or we close an account, we
          hide profiles promptly and retain limited records only as needed for security, fraud prevention, disputes,
          and legal compliance (typically up to 60 days, or longer when required by law), then delete or anonymize
          where feasible. Masked verification documents are deleted after approval as described above.
        </LegalP>
      </LegalSection>

      <LegalSection title="8. Security">
        <LegalP>
          We use technical and organizational measures such as encrypted transport (HTTPS), hashed passwords, access
          controls, and chat encryption at rest on our servers. No method is 100% secure; please protect your devices
          and one-time codes.
        </LegalP>
      </LegalSection>

      <LegalSection title="9. Push notifications">
        <LegalP>
          If you enable browser or app push notifications, we store a push subscription endpoint and encryption keys
          for your device so we can deliver alerts when the app is closed or in the background (for example interests,
          messages, and verification updates you chose to receive). Push uses industry-standard Web Push (VAPID). You
          can disable push anytime in Settings → Notifications, or revoke permission in your browser or OS settings.
          We do not use push for third-party advertising.
        </LegalP>
      </LegalSection>

      <LegalSection title="10. Your rights & account deletion">
        <ul className="space-y-2 mt-1">
          <LegalLi>Access and correct profile information in Edit Profile / Settings.</LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Delete your account</strong> from Settings where available, via our
            public instructions at{' '}
            <LegalExternalLink route="deleteAccount">https://waniconnect.com/delete-account</LegalExternalLink>
            , or by emailing {LEGAL_SUPPORT_EMAIL} or {LEGAL_PRIVACY_EMAIL}. We will process verified deletion
            requests within a reasonable time consistent with law and security needs.
          </LegalLi>
          <LegalLi>Opt out of non-essential notifications in Settings → Notifications.</LegalLi>
          <LegalLi>Request help exporting key profile data where reasonable.</LegalLi>
        </ul>
        <LegalP>
          Contact <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_PRIVACY_EMAIL}</span> for privacy requests.
        </LegalP>
      </LegalSection>

      <LegalSection title="11. Children">
        <LegalP>
          The Service is for adults only. Minimum ages follow our Consumer Terms (generally 18+, and platform rules for
          male candidates aligned with applicable Indian marriage-age norms). We do not knowingly collect personal data
          from children. If we learn a minor registered, we will terminate the account and delete related data as
          required. The Service is not directed at children under 13 (or the age defined by applicable child-protection
          rules).
        </LegalP>
      </LegalSection>

      <LegalSection title="12. Cookies, local storage & PWA">
        <LegalP>
          We use essential cookies and local/session storage for login sessions, preferences, language, and PWA
          behavior. We do not use third-party advertising cookies. Disabling storage may break sign-in or install
          features.
        </LegalP>
      </LegalSection>

      <LegalSection title="13. International processing">
        <LegalP>
          Servers or vendors may process data in India or other countries with appropriate safeguards. By using the
          Service you understand such transfers may occur.
        </LegalP>
      </LegalSection>

      <LegalSection title="14. Changes">
        <LegalP>
          We may update this policy and will revise the &quot;Last updated&quot; date. Material changes will be
          communicated in a reasonable way (for example in-app notice or email). Continued use after the effective date
          means you accept the updated policy.
        </LegalP>
      </LegalSection>

      <LegalSection title="15. Contact">
        <LegalP>
          Privacy / data protection:{' '}
          <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_PRIVACY_EMAIL}</span>
          {' '}· Support:{' '}
          <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_SUPPORT_EMAIL}</span>
        </LegalP>
        <LegalP>
          Operator of the Service: {LEGAL_APP_NAME}, India. Public policy URL:{' '}
          <LegalExternalLink route="privacy">https://waniconnect.com/privacy</LegalExternalLink>
        </LegalP>
      </LegalSection>
    </LegalDocShell>
  );
}
