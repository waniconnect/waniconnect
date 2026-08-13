import {
  LEGAL_APP_NAME,
  LEGAL_PRIVACY_EMAIL,
  LEGAL_SUPPORT_EMAIL,
  LEGAL_DATA_FIDUCIARY,
  LEGAL_GRIEVANCE_OFFICER_NAME,
  LEGAL_GRIEVANCE_EMAIL,
  LEGAL_GRIEVANCE_SLA,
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
 * Aligned with Google Play User Data expectations, Indian IT rules, and DPDP Act, 2023.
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
          We process personal data as a <strong className={legalTextHeading}>Data Fiduciary</strong> under the Digital
          Personal Data Protection Act, 2023 (DPDP Act), together with the Information Technology Act, 2000, applicable
          Indian rules on sensitive personal data, Google Play User Data policies, and other laws that apply to us.
          The Data Fiduciary for this Service is {LEGAL_DATA_FIDUCIARY}.
        </LegalP>
      </LegalSection>

      <LegalSection title="2. Who this policy covers">
        <LegalP>
          This policy covers candidates using their own profile, creators (for example parents or relatives) who create
          or manage a candidate profile with consent, and visitors who browse public pages such as this policy.
          The Service is for adults only (candidates: women 18+, men 21+).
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
            <strong className={legalTextHeading}>Consent records:</strong> versioned purpose acceptances (for example
            account, matching display, messaging, photos, privacy policy, and terms) with timestamps so we can
            demonstrate lawful processing.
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

      <LegalSection title="4. How we use information (purpose limitation)">
        <ul className="space-y-2 mt-1">
          <LegalLi>Create and secure accounts, verify contacts (email/WhatsApp OTP), and prevent fraud or abuse.</LegalLi>
          <LegalLi>Show profiles, matches, interests, and chat to authorized users under your settings.</LegalLi>
          <LegalLi>Operate invites between creators and candidates and send transactional notices.</LegalLi>
          <LegalLi>Run optional biodata import (including AI-assisted field suggestions via Google Vertex/Gemini) to help you fill profile fields you then confirm.</LegalLi>
          <LegalLi>
            Support optional identity verification when that feature is enabled (otherwise the green Verified badge is
            based on profile completion, verified WhatsApp, and verified email).
          </LegalLi>
          <LegalLi>Process subscriptions and restore purchases when paid plans exist.</LegalLi>
          <LegalLi>Improve reliability, moderate content, enforce our Terms and Usage Policy, and comply with law.</LegalLi>
        </ul>
        <LegalP>
          We do <strong className={legalTextHeading}>not</strong> use your personal data to sell ads to third parties,
          and we do not build advertising profiles for unrelated marketers. Contact details (email / phone) of other
          members are not exposed on Discover or profile view except where you own the profile or staff need them for
          support/moderation.
        </LegalP>
      </LegalSection>

      <LegalSection title="5. Sharing & processors">
        <LegalP>
          Profile information you choose to publish may be visible to other eligible users under your privacy and
          matching settings. We share data only as needed with:
        </LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>Infrastructure providers (hosting in India where configured, email via Resend, WhatsApp Business messaging, AWS S3 file storage, Google Vertex/Gemini for optional biodata assist).</LegalLi>
          <LegalLi>Google Play / Apple and payment processors for subscriptions when you purchase in-app.</LegalLi>
          <LegalLi>Professional advisors or authorities when legally required.</LegalLi>
          <LegalLi>A successor entity if we merge or transfer the business, under continued privacy protections.</LegalLi>
        </ul>
        <LegalP>
          We do <strong className={legalTextHeading}>not sell</strong> your personal data. We do not share personal data
          with third parties for their independent advertising purposes. Some processing may occur outside India
          (for example cloud AI assist); we use contractual and technical safeguards appropriate to the transfer.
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

      <LegalSection title="7. Retention & erasure">
        <LegalP>
          We keep account and profile data while your account is active. When you delete your account in-app, we
          immediately invalidate sessions, hide the profile from matching, scrub contact identifiers, remove photos
          from our storage where feasible, clear push subscriptions, and withdraw active purpose consents. Limited
          security/dispute records (including closure feedback you submit) may be retained typically up to 60 days,
          or longer when required by law, then deleted or anonymized. Masked verification documents are deleted after
          approval as described above.
        </LegalP>
        <LegalP>
          Chat messages are encrypted at rest on our servers (not end-to-end). Message content and attachments are
          retained for up to 365 days (or the window configured for the Service), then permanently deleted. Inbox
          notifications are retained for a shorter window (typically 7 days). You can also delete messages for yourself
          in the chat UI where that control is available.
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

      <LegalSection title="10. Your rights under DPDP & account deletion">
        <ul className="space-y-2 mt-1">
          <LegalLi>
            <strong className={legalTextHeading}>Consent:</strong> before we create an account (or you accept an invite),
            you must tick one unticked checkbox confirming our Privacy Policy, Consumer Terms, and Usage Policy, plus a
            short DPDP notice of what we collect and why. Creators also confirm they are authorised to share the
            candidate’s details.
          </LegalLi>
          <LegalLi>Access and correct profile information in Edit Profile / Settings.</LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Withdraw consent</strong> from Settings → Support → Withdraw privacy
            consent. We hide your profile from matching. For full erasure, use Delete Account.
          </LegalLi>
          <LegalLi>
            <strong className={legalTextHeading}>Erase / delete your account</strong> from Settings where available, via our
            public instructions at{' '}
            <LegalExternalLink route="deleteAccount">https://waniconnect.com/delete-account</LegalExternalLink>
            , or by emailing {LEGAL_SUPPORT_EMAIL} or {LEGAL_PRIVACY_EMAIL}. We process verified deletion
            requests within a reasonable time consistent with law and security needs (typically within 30 days).
          </LegalLi>
          <LegalLi>Adjust notifications, push, photo visibility, and pause account in Settings.</LegalLi>
          <LegalLi>Export your data from Settings (account, profile, activity, consents — without internal database IDs or other members’ profile IDs) or by emailing {LEGAL_PRIVACY_EMAIL}.</LegalLi>
          <LegalLi>Complain to the Data Protection Board of India if you are not satisfied with our response.</LegalLi>
        </ul>
        <LegalP>
          Contact <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_PRIVACY_EMAIL}</span> for privacy requests.
        </LegalP>
      </LegalSection>

      <LegalSection title="11. Grievance Officer">
        <LegalP>
          <strong className={legalTextHeading}>{LEGAL_GRIEVANCE_OFFICER_NAME}</strong>
        </LegalP>
        <LegalP>
          Email: <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_GRIEVANCE_EMAIL}</span>
        </LegalP>
        <LegalP>{LEGAL_GRIEVANCE_SLA}</LegalP>
        <LegalP>
          For legal notices also use <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_SUPPORT_EMAIL}</span> /
          legal@waniconnect.in. This channel covers DPDP grievances and related consumer privacy complaints about
          waniconnect.com.
        </LegalP>
      </LegalSection>

      <LegalSection title="12. Children">
        <LegalP>
          {LEGAL_APP_NAME} is not directed at children. We do not knowingly create matrimony profiles for anyone under
          the applicable minimum age (18 for women candidates; 21 for men). Underage accounts may be removed when
          discovered.
        </LegalP>
      </LegalSection>

      <LegalSection title="13. Cookies & local storage">
        <LegalP>
          We use essential cookies / local storage for authentication, language, theme, and security. We do not run
          third-party advertising trackers on the Service. If we add non-essential analytics later, we will update this
          policy and obtain any required consent.
        </LegalP>
      </LegalSection>

      <LegalSection title="14. International processing">
        <LegalP>
          Primary operations are designed for users in India. Some subprocessors (cloud hosting, email, messaging, AI
          assist) may process data in other regions under appropriate safeguards. See section 5.
        </LegalP>
      </LegalSection>

      <LegalSection title="15. Changes">
        <LegalP>
          We may update this Privacy Policy. The &quot;Last updated&quot; date at the top of this page will change when we do.
          Material changes may be notified in-app or by email where appropriate. Continued use after an update means
          you acknowledge the revised policy.
        </LegalP>
      </LegalSection>
    </LegalDocShell>
  );
}
