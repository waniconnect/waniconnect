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
 * Public account-deletion instructions for Google Play / App Store listing requirements.
 * Must remain reachable without login at https://waniconnect.com/delete-account
 */
export function DeleteAccountScreen() {
  return (
    <LegalDocShell
      title="Delete your Wani Connect account"
      footer={(
        <>
          Related:{' '}
          <LegalExternalLink route="privacy">Privacy Policy</LegalExternalLink>
          {' '}·{' '}
          <LegalExternalLink route="terms">Consumer Terms</LegalExternalLink>
        </>
      )}
    >
      <LegalSection title="About this page">
        <LegalP>
          This page explains how users of <strong className={legalTextHeading}>{LEGAL_APP_NAME}</strong> (website,
          PWA, and Google Play app) can request deletion of their account and associated personal data.
        </LegalP>
      </LegalSection>

      <LegalSection title="How to request account deletion">
        <LegalP>
          <strong className={legalTextHeading}>Option A — In the app (recommended)</strong>
        </LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>Open {LEGAL_APP_NAME} on your phone and sign in.</LegalLi>
          <LegalLi>Go to <strong className={legalTextHeading}>Settings</strong>.</LegalLi>
          <LegalLi>
            Open <strong className={legalTextHeading}>Delete account</strong> (under account / manage) and follow the
            on-screen steps to confirm.
          </LegalLi>
        </ul>
        <LegalP>
          <strong className={legalTextHeading}>Option B — Email request</strong>
        </LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>
            Email <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_SUPPORT_EMAIL}</span> or{' '}
            <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_PRIVACY_EMAIL}</span> from the email address
            linked to your account.
          </LegalLi>
          <LegalLi>
            Subject line example: <em>Delete my Wani Connect account</em>.
          </LegalLi>
          <LegalLi>
            Include your registered phone number (if any) so we can verify you own the account.
          </LegalLi>
        </ul>
        <LegalP>
          We process verified deletion requests within a reasonable time (typically within 30 days, sooner when
          possible), consistent with security and legal requirements.
        </LegalP>
      </LegalSection>

      <LegalSection title="What data is deleted">
        <LegalP>When your account deletion is completed, we delete or irreversibly de-identify:</LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>Account login identifiers (email / phone are removed or replaced with non-recoverable placeholders).</LegalLi>
          <LegalLi>Profile and biodata fields, photos, preferences, and related matching visibility.</LegalLi>
          <LegalLi>In-app access tokens (sessions are invalidated).</LegalLi>
          <LegalLi>Push notification subscriptions tied to your device.</LegalLi>
          <LegalLi>
            Chat access for your account; message content is handled under our chat retention and encryption practices
            so it is no longer available to you as an active user.
          </LegalLi>
        </ul>
      </LegalSection>

      <LegalSection title="What may be kept, and for how long">
        <LegalP>
          Limited records may be retained only where required for security, fraud prevention, dispute handling, legal
          compliance, or audit:
        </LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>
            Account-closure / deletion request logs (for example reason codes you optionally provide) for abuse
            prevention and support history.
          </LegalLi>
          <LegalLi>
            Aggregated or anonymized analytics that no longer identify you.
          </LegalLi>
          <LegalLi>
            Records we must keep under applicable law (for example tax or regulatory retention, if any payments
            features apply later).
          </LegalLi>
        </ul>
        <LegalP>
          Retained operational logs are kept only as long as needed for those purposes and then deleted or anonymized.
          They are not used to show your profile to other users after deletion.
        </LegalP>
      </LegalSection>

      <LegalSection title="Delete some data without deleting your whole account">
        <LegalP>Yes. You can:</LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>Edit or remove profile fields and photos in Edit Profile / Settings.</LegalLi>
          <LegalLi>Disable non-essential notifications in Settings → Notifications.</LegalLi>
          <LegalLi>
            Email <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_PRIVACY_EMAIL}</span> to request deletion
            or correction of specific personal data without closing the entire account.
          </LegalLi>
        </ul>
      </LegalSection>

      <LegalSection title="Contact">
        <LegalP>
          {LEGAL_APP_NAME} · Privacy:{' '}
          <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_PRIVACY_EMAIL}</span>
          {' '}· Support:{' '}
          <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_SUPPORT_EMAIL}</span>
        </LegalP>
      </LegalSection>
    </LegalDocShell>
  );
}
