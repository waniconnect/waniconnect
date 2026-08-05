import {
  LEGAL_APP_NAME,
  LEGAL_SUPPORT_EMAIL,
  LegalDocShell,
  LegalExternalLink,
  LegalLi,
  LegalP,
  LegalSection,
  legalTextBrand,
} from './legalShared';

/** Acceptable use / community rules — public page for store compliance. */
export function UsagePolicyScreen() {
  return (
    <LegalDocShell
      title="Usage Policy"
      footer={(
        <>
          Also read our{' '}
          <LegalExternalLink route="terms">Consumer Terms</LegalExternalLink>
          {' '}and{' '}
          <LegalExternalLink route="privacy">Privacy Policy</LegalExternalLink>
          .
        </>
      )}
    >
      <LegalSection title="1. Purpose">
        <LegalP>
          This Usage Policy explains acceptable and prohibited use of {LEGAL_APP_NAME}. It forms part of your agreement
          with us together with the Consumer Terms and Privacy Policy. Violations may lead to content removal, feature
          limits, suspension, or permanent ban. Public URL:{' '}
          <LegalExternalLink route="usage">https://waniconnect.com/usage</LegalExternalLink>
        </LegalP>
      </LegalSection>

      <LegalSection title="2. Be truthful and respectful">
        <ul className="space-y-2 mt-1">
          <LegalLi>Use real identity details for yourself or for a candidate you are authorized to represent.</LegalLi>
          <LegalLi>Keep photos and biodata decent, accurate, and owned by you (or shared with permission).</LegalLi>
          <LegalLi>Treat other families and candidates with respect in messages and interests.</LegalLi>
          <LegalLi>Use report and block tools when something feels unsafe or abusive.</LegalLi>
        </ul>
      </LegalSection>

      <LegalSection title="3. Prohibited conduct">
        <LegalP>You must not:</LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>Harass, threaten, stalk, blackmail, or sexually solicit anyone.</LegalLi>
          <LegalLi>Post hate speech, casteist abuse, obscenity, pornography, or violent content.</LegalLi>
          <LegalLi>Share another person&apos;s private data without permission (doxxing).</LegalLi>
          <LegalLi>Impersonate others, create fake profiles, or run multiple accounts to evade limits or bans.</LegalLi>
          <LegalLi>Scrape, harvest, or automate collection of profiles or contact details.</LegalLi>
          <LegalLi>Spam, advertise businesses, recruit for jobs, or solicit money, investments, or crypto.</LegalLi>
          <LegalLi>Demand or facilitate dowry, or coerce anyone regarding marriage decisions.</LegalLi>
          <LegalLi>Use the Service for any illegal activity under Indian law or the law of your location.</LegalLi>
          <LegalLi>Bypass security, rate limits, CAPTCHA, verification, or access controls.</LegalLi>
          <LegalLi>Upload malware or attempt to disrupt the Service.</LegalLi>
          <LegalLi>Upload content that exploits, endangers, or sexualizes minors — zero tolerance; we will remove and may report.</LegalLi>
        </ul>
      </LegalSection>

      <LegalSection title="4. Messaging and interests">
        <LegalP>
          Chat is for genuine matrimonial conversation after appropriate interest/match flows and, where required,
          identity verification. Do not send unsolicited financial requests, explicit media, or pressure for offline
          meetings. Creators must not access candidate-only private chats.
        </LegalP>
      </LegalSection>

      <LegalSection title="5. Verification and documents">
        <LegalP>
          Documents and images submitted for verification must be authentic and relate to the correct person. Mask
          sensitive numbers where we instruct you to. Misuse of Aadhaar or other IDs is prohibited and may be reported to
          authorities where required.
        </LegalP>
      </LegalSection>

      <LegalSection title="6. User-generated content (store compliance)">
        <LegalP>
          Profiles, photos, biodata text, and messages are user-generated. We provide reporting tools and may remove
          content that violates this policy or Google Play / Apple requirements on hate, sexual content, violence,
          impersonation, or illegal activity. Repeated or severe violations can result in permanent removal from the
          Service.
        </LegalP>
      </LegalSection>

      <LegalSection title="7. Paid features">
        <LegalP>
          If you subscribe to a paid plan, do not share subscription benefits in a way that violates store rules or these
          policies, and do not attempt payment fraud or chargeback abuse.
        </LegalP>
      </LegalSection>

      <LegalSection title="8. Enforcement">
        <LegalP>
          We may act on reports, automated signals, or our own review. Actions can include warnings, content removal,
          temporary locks, or termination without refund where allowed by law and store policy. Serious harms may be
          referred to law enforcement.
        </LegalP>
        <LegalP>
          To appeal an enforcement action, email {LEGAL_SUPPORT_EMAIL} with your account details and reason.
        </LegalP>
      </LegalSection>

      <LegalSection title="9. Changes">
        <LegalP>
          We may update this Usage Policy as the product and safety needs evolve. Continued use after updates means you
          accept the revised policy.
        </LegalP>
        <LegalP>
          Contact:{' '}
          <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_SUPPORT_EMAIL}</span>
        </LegalP>
      </LegalSection>
    </LegalDocShell>
  );
}
