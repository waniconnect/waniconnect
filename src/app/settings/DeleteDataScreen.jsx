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
 * Public data-deletion instructions (without requiring full account deletion)
 * for Google Play Data safety / store listing requirements.
 * https://waniconnect.com/delete-data
 */
export function DeleteDataScreen() {
  return (
    <LegalDocShell
      title="Request deletion of your Wani Connect data"
      footer={(
        <>
          Related:{' '}
          <LegalExternalLink route="deleteAccount">Delete account</LegalExternalLink>
          {' '}·{' '}
          <LegalExternalLink route="privacy">Privacy Policy</LegalExternalLink>
        </>
      )}
    >
      <LegalSection title="About this page">
        <LegalP>
          This page explains how users of <strong className={legalTextHeading}>{LEGAL_APP_NAME}</strong> (website,
          PWA, and Google Play app) can request deletion of some or all personal data{' '}
          <strong className={legalTextHeading}>without deleting their entire account</strong>.
        </LegalP>
        <LegalP>
          If you want to close the account completely, use{' '}
          <LegalExternalLink route="deleteAccount">https://waniconnect.com/delete-account</LegalExternalLink>
          {' '}instead.
        </LegalP>
      </LegalSection>

      <LegalSection title="How to request data deletion (keep your account)">
        <LegalP>
          <strong className={legalTextHeading}>Option A — In the app</strong>
        </LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>Open {LEGAL_APP_NAME} and sign in.</LegalLi>
          <LegalLi>
            Go to <strong className={legalTextHeading}>Edit Profile</strong> to remove or correct profile fields,
            photos, biodata details, and preferences you no longer want stored.
          </LegalLi>
          <LegalLi>
            Go to <strong className={legalTextHeading}>Settings → Notifications</strong> to turn off non-essential
            alerts.
          </LegalLi>
        </ul>
        <LegalP>
          <strong className={legalTextHeading}>Option B — Email request</strong>
        </LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>
            Email <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_PRIVACY_EMAIL}</span> (or{' '}
            <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_SUPPORT_EMAIL}</span>) from your registered
            email address.
          </LegalLi>
          <LegalLi>
            Subject example: <em>Delete specific Wani Connect data (keep my account)</em>.
          </LegalLi>
          <LegalLi>
            List the data you want deleted (for example: photos, chat history, verification documents, phone number,
            or “all personal data except what is needed to keep my login”).
          </LegalLi>
          <LegalLi>Include your registered phone number if you use phone login, so we can verify ownership.</LegalLi>
        </ul>
        <LegalP>
          We process verified data-deletion requests within a reasonable time (typically within 30 days), consistent
          with security and legal requirements.
        </LegalP>
      </LegalSection>

      <LegalSection title="Types of data you can ask us to delete">
        <ul className="space-y-2 mt-1">
          <LegalLi>Profile photos and gallery images.</LegalLi>
          <LegalLi>Biodata / profile fields (personal, family, career, preferences, kundali details you provided).</LegalLi>
          <LegalLi>Uploaded verification documents (where still held pending review).</LegalLi>
          <LegalLi>Chat content accessibility tied to your account, where technically feasible.</LegalLi>
          <LegalLi>Push notification tokens / marketing-style notification preferences.</LegalLi>
          <LegalLi>Other personal data you identify in your email request.</LegalLi>
        </ul>
      </LegalSection>

      <LegalSection title="What may be kept, and for how long">
        <LegalP>
          Even after a partial data deletion, we may keep limited information needed to operate your remaining
          account and to meet legal/security obligations:
        </LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>
            Account credentials required to keep you signed in (for example email or phone used for login), until you
            delete the whole account.
          </LegalLi>
          <LegalLi>
            Security, fraud-prevention, and support logs for a limited period, then deleted or anonymized.
          </LegalLi>
          <LegalLi>
            Records we must retain under applicable law.
          </LegalLi>
          <LegalLi>
            Aggregated or anonymized analytics that no longer identify you.
          </LegalLi>
        </ul>
        <LegalP>
          Retained items are not used to display a public profile beyond what remains in your active account settings.
        </LegalP>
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
