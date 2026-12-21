/**
 * Legal document content.
 *
 * IMPORTANT: THESE ARE TEMPLATES, NOT LEGAL ADVICE. They cover the ground a student
 * discount marketplace normally needs, but they have not been reviewed by a
 * lawyer and they are not a shield on their own. Before public launch, have a
 * Lebanese lawyer review them and replace every {{PLACEHOLDER}} below.
 *
 * Kept as data rather than JSX so the same text can be rendered in-app,
 * exported to a website, or diffed when the version is bumped.
 */

export interface LegalSection {
  heading: string;
  body: string[];
}

export interface LegalDocument {
  id: 'terms' | 'privacy' | 'conduct';
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}

/** Fill these in before launch — they appear throughout the documents. */
export const LEGAL_PLACEHOLDERS = {
  entity: 'STUDEALS',
  contactEmail: 'support@studeals.org',
  address: 'Beirut, Lebanon',
  jurisdiction: 'Lebanon',
} as const;

const E = LEGAL_PLACEHOLDERS.entity;
const MAIL = LEGAL_PLACEHOLDERS.contactEmail;

export const TERMS: LegalDocument = {
  id: 'terms',
  title: 'Terms of Service',
  updated: '24 August 2026',
  intro: `These Terms govern your use of the STUDEALS mobile application operated by ${E} ("we", "us"). By creating an account you agree to them. If you do not agree, do not use the app.`,
  sections: [
    {
      heading: '1. Who can use STUDEALS',
      body: [
        'You must be at least 16 years old and a currently enrolled student at a recognised institution to redeem student offers.',
        'You must provide accurate information during registration and student verification. Accounts created with false information may be suspended without notice.',
        'One account per person. Accounts are personal and may not be shared, sold, or transferred.',
      ],
    },
    {
      heading: '2. Student verification',
      body: [
        'Access to offers requires verification of your student status. You consent to us reviewing the documentation you submit for this purpose.',
        'Verification may be refused or revoked if documentation cannot be confirmed, appears altered, or has expired.',
        'We may re-verify your status periodically. Losing student status ends your entitlement to student-only offers.',
      ],
    },
    {
      heading: '3. Offers and redemption codes',
      body: [
        'Offers are provided by independent third-party businesses, not by us. We are not the seller of any product or service you obtain through an offer.',
        'Each redemption generates a unique, time-limited code for your personal use only. Reselling, sharing, screenshotting for others, or automating code generation is prohibited and may result in permanent suspension.',
        'Offers may be changed, limited, or withdrawn by the business at any time. We do not guarantee that any particular offer will remain available, or that a business will honour a valid code.',
        'Disputes about the goods or services themselves are between you and the business. We will assist where we reasonably can but we are not a party to that transaction.',
      ],
    },
    {
      heading: '4. Ratings and user content',
      body: [
        'You may rate and comment on businesses you have redeemed an offer from. Your rating must reflect a genuine experience.',
        'Do not post content that is false, defamatory, harassing, discriminatory, obscene, or that infringes anyone’s rights. See our Community Guidelines.',
        'You retain ownership of what you write, but grant us a non-exclusive, royalty-free licence to display it within the app.',
        'We may remove content that breaches these Terms, and may suspend accounts that repeatedly do so.',
      ],
    },
    {
      heading: '5. Acceptable use',
      body: [
        'Do not attempt to gain unauthorised access to the app, other users’ accounts, or our systems.',
        'Do not scrape, reverse engineer, or interfere with the normal operation of the service.',
        'Do not use the app for any unlawful purpose or in breach of any applicable regulation.',
      ],
    },
    {
      heading: '6. Availability and changes',
      body: [
        'The app is provided on an "as is" and "as available" basis. We do not warrant uninterrupted or error-free operation.',
        'We may modify, suspend, or discontinue any part of the service. Where a change materially affects you we will give reasonable notice in the app.',
        'We may update these Terms. Continued use after an update constitutes acceptance of the revised Terms; we record the version you accepted.',
      ],
    },
    {
      heading: '7. Limitation of liability',
      body: [
        'To the fullest extent permitted by law, we are not liable for indirect, incidental, or consequential loss arising from your use of the app.',
        'Nothing in these Terms excludes liability that cannot lawfully be excluded, including for death or personal injury caused by negligence, or for fraud.',
        'Our total aggregate liability arising out of the service is limited to the greater of the amount you paid us in the preceding twelve months, or USD 100.',
      ],
    },
    {
      heading: '8. Termination',
      body: [
        'You may delete your account at any time from Settings.',
        'We may suspend or terminate your account for breach of these Terms, fraudulent redemption activity, or where required by law.',
      ],
    },
    {
      heading: '9. Governing law',
      body: [
        `These Terms are governed by the laws of ${LEGAL_PLACEHOLDERS.jurisdiction}, and the courts of ${LEGAL_PLACEHOLDERS.jurisdiction} have exclusive jurisdiction over any dispute.`,
      ],
    },
    {
      heading: '10. Contact',
      body: [`Questions about these Terms: ${MAIL}`, `${E}, ${LEGAL_PLACEHOLDERS.address}`],
    },
  ],
};

export const PRIVACY: LegalDocument = {
  id: 'privacy',
  title: 'Privacy Policy',
  updated: '24 August 2026',
  intro: `This policy explains what personal data ${E} collects through STUDEALS, why we collect it, and what rights you have over it.`,
  sections: [
    {
      heading: '1. Data we collect',
      body: [
        'Account data: your name, email address, university, and profile photo if you upload one.',
        'Verification data: the student document or identifier you submit, and the outcome of its review.',
        'Usage data: offers you view, save, and redeem, categories you select as preferences, and ratings you leave.',
        'Location data: only the coordinates of businesses, which are supplied by us. The app does not track your device location.',
        'Technical data: device push token (if you enable notifications) and basic diagnostic information.',
      ],
    },
    {
      heading: '2. Why we use it',
      body: [
        'To verify that you are a student and are entitled to student-only offers.',
        'To operate redemptions, including generating and validating codes with participating businesses.',
        'To personalise which offers you see, based on the categories you chose and what you have redeemed.',
        'To send you notifications you have opted into, such as new offers in your categories.',
        'To detect and prevent fraudulent or abusive redemption activity.',
      ],
    },
    {
      heading: '3. Legal basis',
      body: [
        'Performance of our contract with you: operating your account, verification, and redemptions.',
        'Legitimate interests: fraud prevention, security, and improving the service.',
        'Consent: push notifications and optional profile information. You may withdraw consent at any time.',
      ],
    },
    {
      heading: '4. Who we share it with',
      body: [
        'Participating businesses receive only what is needed to honour a redemption — typically the code and the fact that it is valid. They do not receive your verification documents.',
        'Service providers who host and operate the app on our behalf, under contract and bound to confidentiality.',
        'Authorities, where we are legally required to disclose.',
        'We do not sell your personal data, and we do not share it with advertisers.',
      ],
    },
    {
      heading: '5. Retention',
      body: [
        'Account and redemption records are retained while your account is active and for a reasonable period afterwards to resolve disputes and meet legal obligations.',
        'Verification documents are retained only as long as needed to confirm eligibility, then deleted.',
      ],
    },
    {
      heading: '6. Your rights',
      body: [
        'You can access, correct, export, or delete your personal data.',
        'You can delete your account from Settings, which removes your profile and disassociates your ratings.',
        `To exercise any of these rights, contact ${MAIL}. We respond within 30 days.`,
      ],
    },
    {
      heading: '7. Security',
      body: [
        'Data is transmitted over encrypted connections and access is restricted to authorised personnel.',
        'No system is perfectly secure. If a breach affects your data we will notify you and the relevant authority as required by law.',
      ],
    },
    {
      heading: '8. Children',
      body: [
        'STUDEALS is not directed at children under 16. If we learn we have collected data from a child under 16 we will delete it.',
      ],
    },
    { heading: '9. Contact', body: [`Privacy questions: ${MAIL}`] },
  ],
};

export const CONDUCT: LegalDocument = {
  id: 'conduct',
  title: 'Community Guidelines',
  updated: '24 August 2026',
  intro:
    'STUDEALS works because students and local businesses trust each other. These rules keep it that way. Breaking them can cost you your account.',
  sections: [
    {
      heading: 'Redeem honestly',
      body: [
        'Use codes yourself. Do not sell, trade, or pass them to non-students.',
        'Do not create multiple accounts to redeem an offer more than its limit allows.',
        'Do not attempt to reuse, alter, or forge a redemption code.',
      ],
    },
    {
      heading: 'Rate fairly',
      body: [
        'Only rate a business you have genuinely visited and redeemed from.',
        'Base your rating on your own experience — not on a competitor’s behalf, and not as retaliation.',
        'No abuse, slurs, threats, or personal attacks against staff or other students.',
      ],
    },
    {
      heading: 'Respect businesses',
      body: [
        'Participating businesses are offering a discount voluntarily. Be courteous to their staff.',
        'Present your code politely and accept that an offer may have conditions attached.',
      ],
    },
    {
      heading: 'Keep it legal',
      body: [
        'No illegal activity, harassment, or attempts to compromise the app or other users.',
        'Do not impersonate another person, a business, or STUDEALS staff.',
      ],
    },
    {
      heading: 'Enforcement',
      body: [
        'We may remove content, revoke verification, or suspend accounts that break these rules.',
        'Serious or repeated breaches — particularly code fraud — lead to permanent removal.',
        `To report a problem or appeal a decision, contact ${MAIL}.`,
      ],
    },
  ],
};

export const LEGAL_DOCUMENTS: Record<LegalDocument['id'], LegalDocument> = {
  terms: TERMS,
  privacy: PRIVACY,
  conduct: CONDUCT,
};
