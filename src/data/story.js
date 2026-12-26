// Text for the scroll stories on the home and Services pages. General guidance, checked Dec 2026;
// the client should approve it before launch. Rules change, so re-check tax and trade points.
import { stages, audiences } from './services.js';

const P = '/photos/story/';
const pics = [['skyline.jpg', '50% 50%'], ['district.jpg', '30% 60%'], ['skyline.jpg', '18% 40%'], ['district.jpg', '80% 45%']];
const pic = (n) => ({ img: P + pics[n % pics.length][0], pos: pics[n % pics.length][1] });
const india = { img: P + 'india-uae.jpg', pos: '50% 60%' };

export const who = [
  { title: 'From incorporation to sustainable growth', text: 'We turn complicated administrative hurdles into streamlined business pathways, and manage the complexity of compliance and structuring so you can focus on your core business.', points: ['Setting up: structure, licence and visas', 'Running: banking, renewals and compliance', 'Growing: financing, certification and hiring'], ...pic(0) },
  { title: audiences[0].title, text: audiences[0].text, points: ['Choose a business activity and legal structure before applying', 'Passports, shareholder details and a trade name are usual first documents', 'Bank accounts have their own checks, so plan for them early'], ...pic(1) },
  { title: audiences[1].title, text: audiences[1].text, points: ['UAE corporate tax is 9% on taxable profit above AED 375,000', 'Licences and visas have renewal dates worth tracking together', 'An ICV certificate can help with government-linked tenders'], ...pic(2) },
  { title: audiences[2].title, text: audiences[2].text, points: ['The India and UAE trade agreement (CEPA) took effect in May 2022', 'A double taxation avoidance agreement exists between the two countries', 'Filings in each country follow that country’s own rules and dates'], ...india },
];

const more = {
  'company-setup': ['Match the licence to what the company will actually do', 'Reserve a trade name and prepare shareholder documents', 'Plan visas, banking and tax registration alongside the licence'],
  'pro-services': ['Entry permits, medical test and Emirates ID steps for staff visas', 'Trade licence and establishment card renewals', 'Document attestation and submissions to government departments'],
  liquidation: ['A shareholders’ resolution and an appointed liquidator', 'A notice period so creditors can raise claims', 'Cancelling visas, closing accounts and tax deregistration before the licence'],
  'bank-account': ['Licence, ownership documents and identification', 'A clear account of activity, customers and source of funds', 'Each bank sets its own requirements and makes its own decision'],
  'project-financing': ['A written plan with costs, revenue and timing', 'Cash flow forecasts a lender can test', 'Financing is decided by the lender and is never guaranteed'],
  'investment-planning': ['Set out goals, time frame and how much risk is acceptable', 'Review how the business is funded: equity, debt and reserves', 'Regulated investment advice needs a licensed provider'],
  icv: ['ICV measures how much of a supplier’s spending stays in the UAE economy', 'Certificates are based on audited financial statements', 'Issued by approved certifying bodies and renewed periodically'],
  'indian-compliance': ['Company law and tax filings for the Indian side', 'Records for payments between related companies', 'Coordinating dates across both countries'],
  'hr-planning': ['Roles, headcount and hiring order', 'Employment contracts, work permits and payroll', 'Emiratisation targets apply to some private sector companies'],
};
const items = stages.flatMap((s) => s.items.map((it) => ({ ...it, area: s })));
const serviceChapter = (it, i) => ({ id: it.id, title: it.name, text: it.text, points: more[it.id] || [], short: it.short, ...(it.id === 'indian-compliance' ? india : pic(i + 1)) });

// Home: an opening screen, then one topic per service area.
export const what = [
  { title: 'Everything a UAE business needs, under one roof', text: 'Essential corporate services brought together under one roof, so you work with one team instead of many.', points: stages.map((s) => s.title), ...pic(3) },
  ...stages.map((s, i) => ({ title: s.title, text: s.intro, links: s.items.map((it) => ({ href: `/services/#${it.id}`, label: it.name })), points: s.items.map((it) => it.text), ...pic(i) })),
];

// Services page: one topic per service, grouped by area.
const labels = ['Formation', 'Finance', 'Compliance', 'Workforce'];
export const serviceGroups = stages.map((s, i) => ({ id: s.id, label: labels[i], chapters: items.map(serviceChapter).filter((c) => s.items.some((x) => x.id === c.id)) }));
