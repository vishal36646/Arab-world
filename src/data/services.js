// Service content from the Arab World Bizz brochure (the source of truth), carried over from Option A.
// TODO: confirm wording with the client, especially "Investment planning" and "Project financing",
// which may fall under regulated activities.

export const stages = [
  {
    id: 'formation',
    title: 'Corporate formation and advisory',
    intro: 'Establish and scale your enterprise with expert regulatory backing.',
    items: [
      {
        id: 'company-setup',
        icon: 'building',
        name: 'Business setup advisory',
        short: 'Company setup',
        text: 'End-to-end guidance on company incorporation, legal structures and licensing across the UAE mainland and free zones.',
      },
      {
        id: 'pro-services',
        icon: 'idcard',
        name: 'PRO services',
        short: 'PRO services',
        text: 'Government liaison for visa applications, immigration paperwork and licence renewals.',
      },
      {
        id: 'liquidation',
        icon: 'exit',
        name: 'Company liquidation',
        short: 'Company liquidation',
        text: 'End-to-end liquidation and business exit support.',
      },
    ],
  },
  {
    id: 'finance',
    title: 'Financial and banking solutions',
    intro: 'Strategic financial management to secure liquidity and support corporate growth.',
    items: [
      {
        id: 'bank-account',
        icon: 'bank',
        name: 'Banking solutions',
        short: 'Bank account',
        text: 'Help with corporate bank account opening, documentation compliance and structuring relationships with leading UAE financial institutions.',
      },
      {
        id: 'project-financing',
        icon: 'chart',
        name: 'Project financing',
        short: 'Project financing',
        text: 'Financial structuring and advisory to help businesses secure capital, fund expansion projects and manage cash flow.',
      },
      {
        id: 'investment-planning',
        icon: 'coins',
        name: 'Investment planning',
        short: 'Investment planning',
        text: 'Guidance on asset allocation, capital structuring and wealth management initiatives for your business.',
      },
    ],
  },
  {
    id: 'compliance',
    title: 'Compliance and regulatory services',
    intro: 'Navigate cross-border and local regulatory frameworks with precision.',
    items: [
      {
        id: 'icv',
        icon: 'shield',
        name: 'ICV certification',
        short: 'ICV certification',
        text: 'Support obtaining and renewing the In-Country Value (ICV) certificate, strengthening your eligibility for government and semi-government tenders in the UAE.',
      },
      {
        id: 'indian-compliance',
        icon: 'globe',
        name: 'Indian compliance services',
        short: 'Indian compliance',
        text: 'Regulatory, tax and corporate compliance solutions for businesses managing cross-border operations or expansion involving India.',
      },
    ],
  },
  {
    id: 'workforce',
    title: 'Workforce and human capital',
    intro: 'Build capable teams that drive organisational performance.',
    items: [
      {
        id: 'hr-planning',
        icon: 'users',
        name: 'Human resource planning',
        short: 'HR planning',
        text: 'Workforce structuring, talent acquisition planning, policy formulation and HR framework development tailored to your company’s goals.',
      },
    ],
  },
];

export const allServices = stages.flatMap((s) => s.items.map((i) => ({ ...i, stageId: s.id, stageTitle: s.title })));
export const serviceById = Object.fromEntries(allServices.map((s) => [s.id, s]));

// The estimator also offers a free-text option, as in the original enquiry card.
export const otherService = { id: 'other', icon: 'chat', name: 'Something else', short: 'Something else', text: 'Describe what you need and the team will respond.' };

export const audiences = [
  {
    title: 'International investors',
    text: 'Establishing a first footprint in the region: company formation, licensing and PRO governance tailored to your operating model.',
  },
  {
    title: 'Established enterprises',
    text: 'Expanding your capabilities: banking relationships, financing, compliance and workforce planning under one roof.',
  },
  {
    title: 'Businesses with India links',
    text: 'Cross-border tax and corporate compliance pathways for operations or expansion involving India.',
  },
];

// The six-stage business journey. Every stage points at real services from the lists above.
export const journey = [
  { n: 1, title: 'Business planning', text: 'Shape the legal structure, jurisdiction and licence that fit your operating model.', services: ['company-setup'] },
  { n: 2, title: 'Company establishment', text: 'Incorporation, licensing and PRO governance, handled end to end.', services: ['company-setup', 'pro-services'] },
  { n: 3, title: 'Banking and financial support', text: 'Corporate bank accounts, project financing and investment planning.', services: ['bank-account', 'project-financing', 'investment-planning'] },
  { n: 4, title: 'Compliance and regulatory assistance', text: 'ICV certification and cross-border compliance, including India.', services: ['icv', 'indian-compliance'] },
  { n: 5, title: 'Workforce planning', text: 'Workforce structuring, talent acquisition planning and HR frameworks.', services: ['hr-planning'] },
  { n: 6, title: 'Ongoing business operations', text: 'Visa and licence renewals through PRO services, and exit support when the time comes.', services: ['pro-services', 'liquidation'] },
];
