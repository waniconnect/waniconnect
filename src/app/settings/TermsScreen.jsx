import {
  LEGAL_APP_NAME,
  LEGAL_LEGAL_EMAIL,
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
 * Consumer Terms (= Terms of Service for Google Play / App Store listings).
 * Public page at /terms — opened in the system browser from the app.
 */
export function TermsScreen() {
  return (
    <LegalDocShell
      title="Consumer Terms"
      footer={(
        <>
          Also read our{' '}
          <LegalExternalLink route="usage">Usage Policy</LegalExternalLink>
          {' '}and{' '}
          <LegalExternalLink route="privacy">Privacy Policy</LegalExternalLink>
          .
        </>
      )}
    >
      <LegalSection title="1. Agreement">
        <LegalP>
          These Consumer Terms (&quot;Terms&quot;) are a binding agreement between you and {LEGAL_APP_NAME}
          (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;) for use of our website, progressive web app (PWA), and
          mobile applications distributed through the Google Play Store, Apple App Store, or similar platforms
          (together, the &quot;Service&quot;).
        </LegalP>
        <LegalP>
          By creating an account, signing in, tapping Continue, or otherwise using the Service, you agree to these Terms,
          our Usage Policy, and our Privacy Policy. If you do not agree, do not use the Service.
        </LegalP>
        <LegalP>
          These Terms also serve as our Terms of Service / Terms of Use for store listing and consumer-protection
          purposes. Public URL:{' '}
          <LegalExternalLink route="terms">https://waniconnect.com/terms</LegalExternalLink>
        </LegalP>
      </LegalSection>

      <LegalSection title="2. Who may use Wani Connect">
        <LegalP>You may use the Service only if you:</LegalP>
        <ul className="space-y-2 mt-1">
          <LegalLi>Are at least 18 years old (and at least 21 if you are a male matrimony candidate, consistent with applicable Indian marriage-age norms we enforce on the platform).</LegalLi>
          <LegalLi>Are legally competent to enter this agreement under the laws that apply to you.</LegalLi>
          <LegalLi>Are registering for yourself, or creating/managing a profile for a consenting adult candidate (for example as a parent or relative).</LegalLi>
          <LegalLi>Will provide accurate information and will not impersonate anyone.</LegalLi>
        </ul>
        <LegalP>
          The Service is intended for genuine matrimonial introductions within the communities we support. It is not for
          minors, dating of minors, casual dating of children, or any illegal purpose. We comply with Google Play
          policies on user-generated content, impersonation, and prohibited activities.
        </LegalP>
      </LegalSection>

      <LegalSection title="3. Accounts, creators, and candidates">
        <LegalP>
          You are responsible for your login credentials (email, WhatsApp number, password, and one-time codes) and for
          activity on your account. Notify us promptly at {LEGAL_SUPPORT_EMAIL} if you suspect unauthorized access.
        </LegalP>
        <LegalP>
          If you create a profile for someone else (&quot;Creator&quot;), you represent that you have authority and the
          candidate&apos;s knowledge/consent to share their information. Creators manage profile content; private chat with
          matches is reserved for the candidate account after they accept their invite and create their own login.
        </LegalP>
        <LegalP>
          We may require identity or document verification (for example masked Aadhaar uploads) for trust and safety,
          the Verified badge, and related features such as chatting. Providing false documents or misusing verification
          is grounds for suspension.
        </LegalP>
      </LegalSection>

      <LegalSection title="4. The Service is an introduction platform only">
        <LegalP>
          {LEGAL_APP_NAME} helps people discover and communicate for matrimonial purposes. We do not arrange marriages,
          guarantee matches, compatibility, responses, or outcomes. Kundali or similar cultural scores (if shown) are
          informational only and are not medical, legal, or religious rulings.
        </LegalP>
        <LegalP>
          You must perform your own due diligence before meeting anyone or making personal, financial, or family
          decisions. We are not responsible for the conduct of other users offline or online.
        </LegalP>
      </LegalSection>

      <LegalSection title="5. Your content and licence">
        <LegalP>
          You retain ownership of content you submit (photos, biodata, text, and similar). You grant us a worldwide,
          non-exclusive, royalty-free licence to host, store, display, and process that content solely to operate,
          secure, improve, and promote the Service (including showing profiles to relevant users).
        </LegalP>
        <LegalP>
          You confirm you have the rights to submit the content and that it does not violate law or third-party rights.
          We may remove content or restrict accounts that violate these Terms or the Usage Policy.
        </LegalP>
      </LegalSection>

      <LegalSection title="6. Free access and future subscriptions">
        <LegalP>
          Core features may be offered free of charge. We may introduce one or more paid subscription plans for premium
          features (for example enhanced visibility, interest limits, or other tools we describe in-app).
        </LegalP>
        <LegalP>
          If you buy a subscription through the Google Play Store or Apple App Store, payment is processed by that store
          under its terms. Subscription price, billing period, auto-renewal, trial (if any), and cancellation are shown
          at purchase. Manage or cancel renewals in your store account settings. Refunds for store purchases are handled
          under Google Play or Apple&apos;s refund rules, unless mandatory consumer law says otherwise.
        </LegalP>
        <LegalP>
          If we offer web or other non-store billing later, we will show price, taxes (if any), renewal, and cancellation
          clearly before you pay, and process payments through our chosen payment provider.
        </LegalP>
        <LegalP>
          Subscriptions do not guarantee marriage, matches, or responses. Fees are for access to digital features only.
          Unless required by law or store policy, fees are non-refundable once the billing period starts.
        </LegalP>
        <LegalP>
          We may change prices or plans with reasonable notice for future renewals. Continuing after the change means you
          accept the new price for the next period.
        </LegalP>
      </LegalSection>

      <LegalSection title="7. Safety, reporting, and enforcement">
        <LegalP>
          You must follow our Usage Policy. We provide in-app reporting and blocking tools. We may investigate reports,
          remove content, limit features, or suspend or terminate accounts to protect users and the Service, consistent
          with Google Play user-generated content and abuse requirements.
        </LegalP>
        <LegalP>
          We cooperate with lawful requests from courts or authorities when required. We may preserve data needed for
          fraud prevention, security, or legal compliance.
        </LegalP>
      </LegalSection>

      <LegalSection title="8. Privacy">
        <LegalP>
          How we collect and use personal data is described in our{' '}
          <LegalExternalLink route="privacy">Privacy Policy</LegalExternalLink>
          . By using the Service you acknowledge that policy. You may request account deletion as described there and in
          Settings.
        </LegalP>
      </LegalSection>

      <LegalSection title="9. Intellectual property">
        <LegalP>
          The Service, branding, software, and our original materials are owned by us or our licensors. You may not copy,
          scrape, reverse engineer, or exploit the Service except as allowed by these Terms or mandatory law.
        </LegalP>
      </LegalSection>

      <LegalSection title="10. Disclaimers">
        <LegalP>
          THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot;. TO THE MAXIMUM EXTENT PERMITTED BY LAW,
          WE DISCLAIM WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT. We do not
          warrant uninterrupted or error-free operation, or that user information is accurate or safe.
        </LegalP>
      </LegalSection>

      <LegalSection title="11. Limitation of liability">
        <LegalP>
          To the maximum extent permitted by applicable law, {LEGAL_APP_NAME} and its operators, officers, employees, and
          agents are not liable for indirect, incidental, special, consequential, or punitive damages, or for loss of
          profits, data, goodwill, or opportunities, arising from your use of the Service or interactions with other
          users.
        </LegalP>
        <LegalP>
          Our total liability for any claim relating to the Service is limited to the greater of (a) the amount you paid
          us for subscriptions in the 12 months before the claim, or (b) INR 2,000 — except where liability cannot be
          limited under Indian law (for example proven wilful misconduct where such limits are barred).
        </LegalP>
      </LegalSection>

      <LegalSection title="12. Indemnity">
        <LegalP>
          You agree to defend and indemnify {LEGAL_APP_NAME} and its operators against claims, losses, and expenses
          (including reasonable legal fees) arising from your content, your misuse of the Service, your breach of these
          Terms or the Usage Policy, or your violation of law or third-party rights.
        </LegalP>
      </LegalSection>

      <LegalSection title="13. Suspension and termination">
        <LegalP>
          You may delete or pause your account in Settings where available. We may suspend or terminate access if you
          breach these Terms, create risk, or if we discontinue the Service.
        </LegalP>
        <LegalP>
          After deletion, profiles may be hidden promptly; some records may be retained for a limited period for
          security, fraud prevention, dispute handling, and legal compliance, as described in the Privacy Policy.
        </LegalP>
      </LegalSection>

      <LegalSection title="14. App stores">
        <LegalP>
          If you download or access the Service via Google Play or Apple, you also agree to that store&apos;s standard
          terms. Those stores are not responsible for support, warranties, or claims about the Service except as their
          terms require. In-app purchases on those platforms are billed by the store. Google Play and Apple are
          third-party beneficiaries of the store-related provisions of these Terms to the extent required by their
          developer agreements.
        </LegalP>
      </LegalSection>

      <LegalSection title="15. Changes">
        <LegalP>
          We may update these Terms. We will post the new date and, for material changes, provide reasonable notice
          (for example in-app or by email). Continued use after the effective date means you accept the updated Terms.
        </LegalP>
      </LegalSection>

      <LegalSection title="16. Governing law and disputes">
        <LegalP>
          These Terms are governed by the laws of India. Subject to mandatory consumer protections, courts in Yavatmal,
          Maharashtra have exclusive jurisdiction. Nothing here limits non-waivable rights under applicable consumer law.
        </LegalP>
      </LegalSection>

      <LegalSection title="17. Contact">
        <LegalP>
          Questions about these Terms:{' '}
          <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_LEGAL_EMAIL}</span>
          {' '}· Support:{' '}
          <span className={`font-semibold ${legalTextBrand}`}>{LEGAL_SUPPORT_EMAIL}</span>
        </LegalP>
        <LegalP>
          <span className={legalTextHeading}>Also known as:</span> Terms of Service / Terms of Use for store and
          consumer listings.
        </LegalP>
      </LegalSection>
    </LegalDocShell>
  );
}
