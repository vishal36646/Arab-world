// ─────────────────────────────────────────────────────────────────────────────
// Local, rules-based estimation engine for the cost estimator.
//
// IMPORTANT: every figure in this file is a SYNTHETIC DEMONSTRATION FIGURE.
// None of them are government fees, bank charges or Arab World Bizz quotations.
// To use real pricing later, edit the numbers in the `compute` functions below,
// or replace this file's `estimate()` with a call to a real service.
//
// The engine has no network access and needs no API key.
// ─────────────────────────────────────────────────────────────────────────────

import { allServices, serviceById, otherService } from './services.js';

export const DISCLAIMER =
  'Illustrative estimate for demonstration purposes only. Actual costs depend on the business requirements, applicable regulations and final service scope. Contact our team for a confirmed quotation.';
export const DEMO_LABEL = 'DEMO ESTIMATE — NOT AN OFFICIAL QUOTATION';

// ── Small helpers ────────────────────────────────────────────────────────────
const r100 = (n) => Math.round(n / 100) * 100;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo));
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const scale = ([lo, hi], k) => [lo * k, hi * k];
const add = ([a, b], [c, d]) => [a + c, b + d];
const times = ([lo, hi], n) => [lo * n, hi * n];

export const fmtAED = (n) => 'AED ' + Math.round(n).toLocaleString('en-US');
export const fmtRange = (lo, hi) => (lo === hi ? fmtAED(lo) : `${fmtAED(lo)} – ${fmtAED(hi)}`);

const L = (group, label, range, note) => ({ group, label, lo: r100(range[0]), hi: r100(range[1]), note });

const opt = (value, label, hint) => ({ value, label, hint });

// ── Question schemas ─────────────────────────────────────────────────────────
// type: 'choice' (one option), 'multi' (several), 'number', 'text'
const Q = {
  'company-setup': [
    { id: 'structure', type: 'choice', label: 'What type of business are you planning to establish?', options: [opt('single', 'Single-owner company'), opt('multi', 'Company with several shareholders'), opt('branch', 'Branch of an existing company')], default: 'single' },
    { id: 'activity', type: 'choice', label: 'What type of business activity are you planning?', options: [opt('commercial', 'Trading / commercial'), opt('professional', 'Professional services / consulting'), opt('tech', 'Technology / e-commerce'), opt('hospitality', 'Hospitality / food and beverage'), opt('holding', 'Holding / investment'), opt('other', 'Something else')], default: 'professional' },
    { id: 'jurisdiction', type: 'choice', label: 'What is your preferred business jurisdiction?', options: [opt('mainland', 'Dubai mainland'), opt('freezone', 'A UAE free zone'), opt('unsure', 'Not sure yet, advise me')], default: 'unsure' },
    { id: 'shareholders', type: 'number', label: 'How many shareholders will the company have?', min: 1, max: 10, default: 1, unit: 'shareholders' },
    { id: 'visas', type: 'number', label: 'How many employee or investor visas might be required?', min: 0, max: 15, default: 2, unit: 'visas' },
    { id: 'office', type: 'choice', label: 'Do you require office space?', options: [opt('none', 'No office needed'), opt('flexi', 'Flexi-desk or shared space'), opt('dedicated', 'A dedicated office')], default: 'flexi' },
    { id: 'existing', type: 'choice', label: 'Do you already have an established company?', options: [opt('no', 'No, this is my first'), opt('yes', 'Yes, I already have one')], default: 'no' },
  ],
  'pro-services': [
    { id: 'types', type: 'multi', label: 'What type of PRO support do you require?', options: [opt('visa', 'Visa and Emirates ID processing'), opt('licence', 'Licence renewal'), opt('documents', 'Document processing'), opt('labour', 'Labour and immigration paperwork')], default: ['visa'] },
    { id: 'visas', type: 'number', label: 'How many visa applications are expected?', min: 0, max: 100, default: 3, unit: 'applications', showIf: (a) => (a.types || []).includes('visa') },
    { id: 'docs', type: 'number', label: 'How many document processing requests are expected?', min: 0, max: 200, default: 5, unit: 'requests', showIf: (a) => (a.types || []).includes('documents') },
    { id: 'frequency', type: 'choice', label: 'Is this a one-time requirement or ongoing support?', options: [opt('one', 'One-time'), opt('ongoing', 'Ongoing support')], default: 'one' },
    { id: 'employees', type: 'number', label: 'How many employees does your company currently have?', min: 0, max: 500, default: 5, unit: 'employees' },
  ],
  'bank-account': [
    { id: 'status', type: 'choice', label: 'Is this a new company or an established business?', options: [opt('new', 'New company'), opt('established', 'Established business')], default: 'new' },
    { id: 'type', type: 'choice', label: 'What type of bank account are you seeking?', options: [opt('current', 'Standard business current account'), opt('multi', 'Multi-currency account'), opt('trade', 'Account with trade services')], default: 'current' },
    { id: 'volume', type: 'choice', label: 'What is the approximate expected monthly transaction volume?', options: [opt('lt100', 'Under AED 100,000'), opt('100-500', 'AED 100,000 – 500,000'), opt('500-2000', 'AED 500,000 – 2 million'), opt('gt2000', 'Over AED 2 million')], default: 'lt100' },
    { id: 'docs', type: 'choice', label: 'Do you require assistance with documentation and application preparation?', options: [opt('yes', 'Yes'), opt('no', 'No, we can prepare it ourselves')], default: 'yes' },
  ],
  'project-financing': [
    { id: 'amount', type: 'choice', label: 'What is the approximate funding requirement?', options: [opt('lt1m', 'Under AED 1 million'), opt('1-5m', 'AED 1 – 5 million'), opt('5-20m', 'AED 5 – 20 million'), opt('gt20m', 'Over AED 20 million')], default: '1-5m' },
    { id: 'purpose', type: 'choice', label: 'What is the purpose of the financing?', options: [opt('expansion', 'Business expansion'), opt('working', 'Working capital'), opt('equipment', 'Equipment or assets'), opt('project', 'A specific project'), opt('other', 'Something else')], default: 'expansion' },
    { id: 'stage', type: 'choice', label: 'Is the business established or a new venture?', options: [opt('established', 'Established business'), opt('new', 'New venture')], default: 'established' },
    { id: 'timeline', type: 'choice', label: 'What is the expected funding timeline?', options: [opt('lt1', 'Under 1 month'), opt('1-3', '1 – 3 months'), opt('3-6', '3 – 6 months'), opt('flex', 'Flexible')], default: '1-3' },
    { id: 'statements', type: 'choice', label: 'Are financial statements available?', options: [opt('audited', 'Yes, audited statements'), opt('management', 'Yes, management accounts only'), opt('none', 'Not yet')], default: 'management' },
  ],
  'investment-planning': [
    { id: 'goal', type: 'choice', label: 'What would you like guidance on?', options: [opt('structure', 'Capital structuring'), opt('allocation', 'Asset allocation'), opt('wealth', 'Wealth management initiatives')], default: 'structure' },
    { id: 'amount', type: 'choice', label: 'What is the approximate amount under consideration?', options: [opt('lt1m', 'Under AED 1 million'), opt('1-5m', 'AED 1 – 5 million'), opt('5-25m', 'AED 5 – 25 million'), opt('gt25m', 'Over AED 25 million')], default: '1-5m' },
    { id: 'horizon', type: 'choice', label: 'What is your planning horizon?', options: [opt('short', 'Under 2 years'), opt('medium', '2 – 5 years'), opt('long', 'Over 5 years')], default: 'medium' },
    { id: 'advisors', type: 'choice', label: 'Do you already work with other advisers?', options: [opt('no', 'No'), opt('yes', 'Yes')], default: 'no' },
  ],
  icv: [
    { id: 'industry', type: 'choice', label: 'What industry does the business operate in?', options: [opt('manufacturing', 'Manufacturing'), opt('services', 'Services'), opt('trading', 'Trading'), opt('construction', 'Construction and contracting'), opt('other', 'Something else')], default: 'services' },
    { id: 'turnover', type: 'choice', label: 'What is the approximate annual turnover?', options: [opt('lt5', 'Under AED 5 million'), opt('5-25', 'AED 5 – 25 million'), opt('25-100', 'AED 25 – 100 million'), opt('gt100', 'Over AED 100 million')], default: '5-25' },
    { id: 'employees', type: 'number', label: 'How many employees are based in the UAE?', min: 0, max: 2000, default: 20, unit: 'employees' },
    { id: 'records', type: 'choice', label: 'Does the business already maintain relevant financial records?', options: [opt('yes', 'Yes, complete'), opt('partial', 'Partly'), opt('no', 'Not yet')], default: 'yes' },
    { id: 'existing', type: 'choice', label: 'Is an ICV certification already available?', options: [opt('none', 'No certificate yet'), opt('renew', 'Yes, but it needs renewal'), opt('valid', 'Yes, currently valid')], default: 'none' },
  ],
  'indian-compliance': [
    { id: 'who', type: 'choice', label: 'Is the requirement related to an individual or a company?', options: [opt('individual', 'An individual'), opt('company', 'A company')], default: 'company' },
    { id: 'types', type: 'multi', label: 'What type of compliance assistance is needed?', options: [opt('tax', 'Tax'), opt('corporate', 'Corporate compliance'), opt('regulatory', 'Regulatory')], default: ['tax'] },
    { id: 'registered', type: 'choice', label: 'Is the business already registered in India?', options: [opt('yes', 'Yes'), opt('no', 'No'), opt('unsure', 'Not sure')], default: 'yes' },
    { id: 'period', type: 'choice', label: 'What is the relevant reporting period?', options: [opt('1', 'A single year'), opt('2-3', 'Two to three years'), opt('4plus', 'Four years or more')], default: '1' },
    { id: 'frequency', type: 'choice', label: 'Is ongoing or one-time assistance required?', options: [opt('one', 'One-time'), opt('ongoing', 'Ongoing')], default: 'one' },
  ],
  'hr-planning': [
    { id: 'employees', type: 'number', label: 'How many employees does the company have?', min: 0, max: 2000, default: 25, unit: 'employees' },
    { id: 'expected', type: 'number', label: 'How many employees are expected over the next year?', min: 0, max: 5000, default: 40, unit: 'employees' },
    { id: 'needs', type: 'multi', label: 'Which workforce support do you require?', options: [opt('structure', 'Workforce structuring'), opt('talent', 'Talent acquisition planning'), opt('policy', 'Policy formulation and HR framework')], default: ['structure'] },
    { id: 'term', type: 'choice', label: 'Is the requirement temporary or ongoing?', options: [opt('temp', 'Temporary / project based'), opt('ongoing', 'Ongoing')], default: 'temp' },
  ],
  liquidation: [
    { id: 'jurisdiction', type: 'choice', label: 'Where is the company registered?', options: [opt('mainland', 'Dubai mainland'), opt('freezone', 'A UAE free zone'), opt('unsure', 'Not sure')], default: 'mainland' },
    { id: 'staff', type: 'number', label: 'How many staff visas will need cancelling?', min: 0, max: 100, default: 2, unit: 'visas' },
    { id: 'licence', type: 'choice', label: 'What is the current licence status?', options: [opt('active', 'Active'), opt('expired', 'Expired')], default: 'active' },
    { id: 'liabilities', type: 'choice', label: 'Are there outstanding liabilities?', options: [opt('none', 'No'), opt('some', 'Yes, some'), opt('unknown', 'Not sure')], default: 'none' },
    { id: 'bank', type: 'choice', label: 'Are company bank accounts to be closed?', options: [opt('yes', 'Yes'), opt('no', 'No')], default: 'yes' },
  ],
  other: [
    { id: 'details', type: 'text', label: 'Describe what you need', help: 'Tell us about your business and what you would like help with.', placeholder: 'For example: we are a UK company planning to open a regional office…', required: true },
  ],
};

// ── Pricing rules (SYNTHETIC) ────────────────────────────────────────────────
const COMPUTE = {
  'company-setup'(a) {
    const lines = [];
    const sh = clamp(num(a.shareholders, 1), 1, 10);
    const visas = clamp(num(a.visas, 0), 0, 15);
    let inc = { mainland: [5500, 9500], freezone: [4500, 8500], unsure: [4500, 9500] }[a.jurisdiction] || [4500, 9500];
    if (a.structure === 'branch') inc = add(inc, [1000, 2500]);
    if (sh > 1) inc = add(inc, times([400, 800], sh - 1));
    lines.push(L('Incorporation', 'Incorporation and registration', inc, 'Varies by jurisdiction and structure'));
    const lic = { commercial: [4000, 8000], professional: [3500, 7000], tech: [3500, 7500], hospitality: [6000, 12000], holding: [4000, 8500], other: [4000, 10000] }[a.activity] || [4000, 9000];
    lines.push(L('Licence', 'Licence-related expenses', lic, 'Depends on the activity and any approvals it needs'));
    if (visas > 0) {
      lines.push(L('Visas', `Visa-related expenses (${visas} ${visas === 1 ? 'visa' : 'visas'})`, add(times([3200, 4800], visas), [1500, 2800]), 'Includes an establishment card allowance'));
    }
    if (a.office === 'flexi') lines.push(L('Office', 'Flexi-desk or shared office', [3000, 7000], 'Annual allowance'));
    if (a.office === 'dedicated') {
      const o = { mainland: [18000, 45000], freezone: [12000, 35000], unsure: [12000, 45000] }[a.jurisdiction] || [12000, 45000];
      lines.push(L('Office', 'Dedicated office space', o, 'Strongly location dependent'));
    }
    lines.push(L('Professional fees', 'Arab World Bizz professional service fees', add(add([4500, 8500], times([300, 600], Math.max(0, sh - 1))), visas > 0 ? [500, 1200] : [0, 0]), 'Advisory, preparation and coordination'));
    lines.push(L('Other', 'Other applicable costs', add([800, 2500], a.jurisdiction === 'mainland' ? [1000, 3000] : [0, 0]), 'Documents, typing, translation and approvals'));
    return {
      lines,
      assumptions: [
        'Figures assume a standard application with no regulated-activity approvals.',
        a.existing === 'yes' ? 'You already own a company, so a group structure review may also be useful.' : 'First-time establishment with no existing UAE entity.',
        'Authority charges and licence fees are placeholders, not published government fees.',
      ],
      extras: ['Annual licence and visa renewals', 'Approvals for regulated activities, if applicable', 'Any minimum capital or bank deposit requirements'],
    };
  },

  'pro-services'(a) {
    const lines = [];
    const types = a.types || [];
    const visas = clamp(num(a.visas, 0), 0, 100);
    const docs = clamp(num(a.docs, 0), 0, 200);
    const emp = clamp(num(a.employees, 0), 0, 500);
    if (types.includes('visa') && visas > 0) {
      lines.push(L('Service fees', `Visa and Emirates ID handling (${visas})`, times([350, 650], visas), 'Per application'));
      lines.push(L('Authority charges', 'Visa-related authority charges (placeholder)', times([1800, 3200], visas), 'Placeholder, not a government fee schedule'));
    }
    if (types.includes('licence')) {
      lines.push(L('Service fees', 'Licence renewal handling', [1200, 2600], 'Per renewal'));
      lines.push(L('Authority charges', 'Licence renewal charges (placeholder)', [2500, 6000], 'Placeholder, not a government fee schedule'));
    }
    if (types.includes('documents') && docs > 0) lines.push(L('Service fees', `Document processing (${docs})`, times([120, 300], docs), 'Per request'));
    if (types.includes('labour')) lines.push(L('Service fees', 'Labour and immigration paperwork', add([800, 1800], times([15, 35], emp)), 'Scales with headcount'));
    if (a.frequency === 'ongoing') lines.push(L('Ongoing support', 'Ongoing PRO support (12 months)', times(add([1500, 3200], times([10, 25], emp)), 12), 'Monthly retainer shown for a full year'));
    return {
      lines,
      assumptions: [
        a.frequency === 'ongoing' ? 'Ongoing support is shown as a 12-month figure.' : 'One-time requirement.',
        'Authority charges are placeholders and will differ from actual government fees.',
      ],
      extras: ['Urgent or priority processing charges', 'Medical, insurance and typing centre costs'],
    };
  },

  'bank-account'(a) {
    const lines = [];
    const k = { current: 1, multi: 1.2, trade: 1.5 }[a.type] || 1;
    lines.push(L('Account opening', 'Account opening assistance', scale(a.status === 'new' ? [3500, 7000] : [2500, 5000], k), a.status === 'new' ? 'New companies usually need more preparation' : 'Established track record helps'));
    const rev = { lt100: [0, 0], '100-500': [1000, 2500], '500-2000': [2000, 4500], gt2000: [3500, 7500] }[a.volume] || [0, 0];
    if (rev[1] > 0) lines.push(L('Compliance', 'Banking profile and compliance review', rev, 'Higher volumes attract closer review'));
    if (a.docs === 'yes') lines.push(L('Documentation', 'Documentation and application preparation', [1500, 3500], 'Preparation and quality check'));
    lines.push(L('Professional fees', 'Follow-up and liaison', [500, 1500], 'Coordination with the bank'));
    return {
      lines,
      assumptions: ['Approval is decided by the bank and is never guaranteed.', 'Figures cover our assistance only, not the bank’s own charges.'],
      extras: ['Bank account fees and minimum balance requirements', 'Additional documents a bank may request'],
    };
  },

  'project-financing'(a) {
    const lines = [];
    const adv = { lt1m: [8000, 15000], '1-5m': [15000, 35000], '5-20m': [35000, 80000], gt20m: [80000, 180000] }[a.amount] || [15000, 35000];
    lines.push(L('Advisory', 'Financing structuring and advisory', adv, 'Scales with the size of the requirement'));
    if (a.stage === 'new') lines.push(L('Preparation', 'Business plan and projections', [6000, 12000], 'New ventures need a funding case'));
    const fs = { audited: [0, 0], management: [1500, 4000], none: [5000, 15000] }[a.statements] || [0, 0];
    if (fs[1] > 0) lines.push(L('Preparation', 'Financial statements preparation', fs, 'Lenders normally expect clear statements'));
    lines.push(L('Application', 'Lender liaison and application pack', [3000, 8000], 'Pack preparation and follow-up'));
    if (a.timeline === 'lt1') lines.push(L('Advisory', 'Fast-track handling', scale(adv, 0.2), 'Short timelines need priority handling'));
    return {
      lines,
      assumptions: ['Financing approval is not guaranteed and depends on the lender.', 'Figures cover advisory fees only, not the cost of the financing itself.'],
      extras: ['Interest, lender fees and valuation or insurance costs', 'Security and guarantee arrangements'],
    };
  },

  'investment-planning'(a) {
    const lines = [];
    const adv = { lt1m: [6000, 12000], '1-5m': [10000, 22000], '5-25m': [18000, 40000], gt25m: [35000, 80000] }[a.amount] || [10000, 22000];
    lines.push(L('Advisory', 'Planning workshops and guidance', adv, 'Guidance only'));
    lines.push(L('Reporting', 'Review pack and summary report', [2500, 6000], 'Written summary of the discussion'));
    return {
      lines,
      assumptions: [
        'This is planning guidance only. It is not a regulated investment recommendation and no returns are projected.',
        a.advisors === 'yes' ? 'You already work with other advisers, so this would be a second opinion.' : 'No existing advisers.',
        'The exact scope of what can be offered is confirmed by the team.',
      ],
      extras: ['Fees of any third-party platform, manager or custodian'],
    };
  },

  icv(a) {
    const lines = [];
    const turn = { lt5: [5000, 9000], '5-25': [7000, 13000], '25-100': [10000, 18000], gt100: [15000, 30000] }[a.turnover] || [7000, 13000];
    const kInd = a.industry === 'manufacturing' ? 1.15 : 1;
    const kEx = { none: 1, renew: 0.85, valid: 0.6 }[a.existing] ?? 1;
    lines.push(L('Assessment', a.existing === 'valid' ? 'ICV health check' : 'Assessment and file preparation', scale(turn, kInd * kEx), 'Scales with turnover and complexity'));
    const rec = { yes: [0, 0], partial: [1500, 5000], no: [4000, 12000] }[a.records] || [0, 0];
    if (rec[1] > 0) lines.push(L('Records', 'Financial records clean-up', rec, 'Needed before the file can be submitted'));
    const emp = clamp(num(a.employees, 0), 0, 2000);
    if (emp > 0) lines.push(L('Data', 'Workforce data compilation', times([8, 20], emp), 'Per employee'));
    lines.push(L('Certification', 'Certification and audit allowance (placeholder)', { lt5: [2500, 4500], '5-25': [3000, 5500], '25-100': [3500, 6500], gt100: [4500, 9000] }[a.turnover] || [3000, 5500], 'Placeholder, not a published fee'));
    return {
      lines,
      assumptions: ['Eligibility and the final score are decided by the certifying body.', a.existing === 'renew' ? 'A renewal is assumed to be simpler than a first application.' : 'Standard application assumed.'],
      extras: ['Auditor attestation costs, if required', 'Renewal costs when the certificate expires'],
    };
  },

  'indian-compliance'(a) {
    const lines = [];
    const types = (a.types || []).length || 1;
    const periods = { 1: 1, '2-3': 3, '4plus': 5 }[a.period] || 1;
    const base = a.who === 'individual' ? [1800, 4500] : [5500, 14000];
    const per = scale(base, 1 + 0.35 * (types - 1));
    lines.push(L('Compliance', `Compliance support (${periods} ${periods === 1 ? 'period' : 'periods'})`, times(per, periods), 'Per reporting period'));
    if (a.registered === 'no') lines.push(L('Registration', a.who === 'individual' ? 'Registration support' : 'Indian registration support', a.who === 'individual' ? [2000, 5000] : [8000, 20000], 'Applies when not yet registered'));
    if (a.registered === 'unsure') lines.push(L('Registration', 'Registration status review', [1000, 2500], 'To confirm where you stand'));
    if (a.frequency === 'ongoing') lines.push(L('Ongoing support', 'Ongoing compliance support (12 months)', a.who === 'individual' ? [3000, 8000] : [9000, 24000], 'Annual retainer'));
    return {
      lines,
      assumptions: ['Charges levied in India and exchange rates are not included.', 'Scope follows the types of assistance you selected.'],
      extras: ['Fees payable to Indian authorities or professionals', 'Currency conversion and remittance costs'],
    };
  },

  'hr-planning'(a) {
    const lines = [];
    const needs = a.needs || [];
    const emp = clamp(num(a.employees, 0), 0, 2000);
    const exp = clamp(num(a.expected, 0), 0, 5000);
    const size = Math.max(emp, exp);
    if (needs.includes('structure')) lines.push(L('Structuring', 'Workforce structuring', add([5000, 10000], times([8, 18], Math.min(size, 500))), 'Scales with team size'));
    if (needs.includes('talent')) lines.push(L('Talent', 'Talent acquisition planning', add([4000, 9000], times([60, 140], Math.min(Math.max(exp - emp, 0), 100))), 'Scales with planned growth'));
    if (needs.includes('policy')) lines.push(L('Policy', 'Policy formulation and HR framework', add([6000, 14000], times([5, 12], Math.min(emp, 500))), 'Policies and framework documents'));
    if (a.term === 'ongoing') lines.push(L('Ongoing support', 'Ongoing HR advisory (12 months)', [12000, 30000], 'Annual retainer'));
    return {
      lines,
      assumptions: [exp > emp ? `Planned growth from ${emp} to ${exp} employees is factored in.` : 'No significant headcount growth assumed.', a.term === 'ongoing' ? 'Ongoing support is shown for 12 months.' : 'Project-based engagement.'],
      extras: ['Recruitment agency or job board costs', 'Employment-related government charges'],
    };
  },

  liquidation(a) {
    const lines = [];
    const k = a.jurisdiction === 'mainland' ? 1.15 : 1;
    lines.push(L('Service fees', 'Liquidation service fee', scale([6000, 13000], k), 'End-to-end coordination'));
    const staff = clamp(num(a.staff, 0), 0, 100);
    if (staff > 0) lines.push(L('Staff', `Visa cancellations (${staff})`, times([400, 900], staff), 'Per visa'));
    lines.push(L('Authority', 'Authority clearances and de-registration (placeholder)', [2500, 7000], 'Placeholder, not a published fee'));
    if (a.jurisdiction !== 'freezone') lines.push(L('Audit', 'Liquidation report allowance (placeholder)', [3000, 8000], 'Where an auditor’s report is needed'));
    if (a.licence === 'expired') lines.push(L('Regularisation', 'Licence regularisation', [2000, 8000], 'Expired licences usually need regularising first'));
    if (a.liabilities === 'some') lines.push(L('Liabilities', 'Settlement coordination', [3000, 9000], 'Dealing with known outstanding items'));
    if (a.liabilities === 'unknown') lines.push(L('Liabilities', 'Liability discovery and review', [3000, 12000], 'Establishing what is outstanding'));
    if (a.bank === 'yes') lines.push(L('Bank', 'Bank account closure support', [800, 2000], 'Closing accounts and obtaining letters'));
    return {
      lines,
      assumptions: ['Outstanding fines or liabilities are not included in the figures.', 'Authority charges are placeholders, not published government fees.'],
      extras: ['Any unpaid fines, dues or liabilities', 'Lease or contract termination costs'],
    };
  },

  other() {
    return { lines: [], assumptions: ['Your request needs a manual review, so no automated figure is shown.'], extras: [] };
  },
};

// ── Public API ───────────────────────────────────────────────────────────────
export const estimatorServices = [...allServices, otherService];
export const estimatorServiceIds = estimatorServices.map((s) => s.id);
export const estimatorServiceById = (id) => estimatorServices.find((s) => s.id === id);

export const questionsFor = (serviceId) => Q[serviceId] || [];

export function defaultsFor(serviceId) {
  const out = {};
  for (const q of questionsFor(serviceId)) {
    if (q.type === 'multi') out[q.id] = [...(q.default || [])];
    else if (q.default !== undefined) out[q.id] = q.default;
    else out[q.id] = q.type === 'text' ? '' : null;
  }
  return out;
}

/** Questions that apply given the current answers (respects showIf). */
export const visibleQuestions = (serviceId, answers) => questionsFor(serviceId).filter((q) => !q.showIf || q.showIf(answers || {}));

/** Returns a list of problems (empty when all required answers are present). */
export function validate(serviceId, answers) {
  const problems = [];
  for (const q of visibleQuestions(serviceId, answers)) {
    const v = answers[q.id];
    if (q.type === 'multi' && (!v || v.length === 0)) problems.push({ id: q.id, message: 'Choose at least one option.' });
    if (q.type === 'choice' && !v) problems.push({ id: q.id, message: 'Choose one option.' });
    if (q.type === 'text' && q.required && !String(v || '').trim()) problems.push({ id: q.id, message: 'Please describe your requirement.' });
    if (q.type === 'number' && (v === null || v === '' || !Number.isFinite(Number(v)))) problems.push({ id: q.id, message: 'Enter a number.' });
  }
  return problems;
}

/** Estimate for one service. */
export function estimateService(serviceId, answers) {
  const compute = COMPUTE[serviceId] || COMPUTE.other;
  const out = compute(answers || {});
  const lo = out.lines.reduce((s, l) => s + l.lo, 0);
  const hi = out.lines.reduce((s, l) => s + l.hi, 0);
  return { id: serviceId, name: estimatorServiceById(serviceId)?.short || serviceId, lines: out.lines, assumptions: out.assumptions, extras: out.extras, lo, hi, custom: serviceId === 'other' };
}

/** Estimate for a whole selection: { services: [...], total: {lo, hi}, groups: [...] }. */
export function estimateAll(selected, allAnswers) {
  const services = selected.map((id) => estimateService(id, allAnswers[id] || defaultsFor(id)));
  const lo = services.reduce((s, x) => s + x.lo, 0);
  const hi = services.reduce((s, x) => s + x.hi, 0);
  const groupMap = new Map();
  for (const s of services) for (const l of s.lines) {
    const g = groupMap.get(l.group) || { name: l.group, lo: 0, hi: 0 };
    g.lo += l.lo; g.hi += l.hi; groupMap.set(l.group, g);
  }
  return { services, total: { lo, hi }, groups: [...groupMap.values()].sort((a, b) => b.hi + b.lo - (a.hi + a.lo)), hasCustom: services.some((s) => s.custom) };
}

// ── Plain-English summary of the answers ────────────────────────────────────
export function describeAnswers(serviceId, answers) {
  return visibleQuestions(serviceId, answers).map((q) => {
    const v = answers[q.id];
    let text;
    if (q.type === 'choice') text = q.options.find((o) => o.value === v)?.label || '—';
    else if (q.type === 'multi') text = (v || []).map((x) => q.options.find((o) => o.value === x)?.label || x).join(', ') || '—';
    else if (q.type === 'number') text = `${v} ${Number(v) === 1 ? (q.unit || '').replace(/s$/, '') : q.unit || ''}`.trim();
    else text = String(v || '—');
    return { id: q.id, label: q.label, value: text };
  });
}

// ── Recommendations ─────────────────────────────────────────────────────────
export function recommendations(serviceId, a) {
  const r = [];
  switch (serviceId) {
    case 'company-setup':
      if (a.jurisdiction === 'unsure') r.push('Ask for a mainland versus free zone comparison for your activity before choosing.');
      if (num(a.visas) >= 6) r.push('Plan your visa quota and office space together, since they are often linked.');
      if (a.office === 'none' && a.jurisdiction === 'mainland') r.push('Check whether your chosen jurisdiction allows operation without office space.');
      r.push('Prepare passport copies and a short business description to speed up the application.');
      break;
    case 'pro-services':
      if (a.frequency === 'one' && num(a.visas) > 10) r.push('At this volume, a short ongoing arrangement may be easier to manage than separate one-off requests.');
      r.push('Keep a calendar of visa and licence expiry dates so renewals are never rushed.');
      break;
    case 'bank-account':
      if (a.status === 'new') r.push('Prepare a clear business profile and source-of-funds explanation before you apply.');
      if (a.volume === 'gt2000') r.push('Prepare supporting contracts and invoices, since higher volumes are reviewed more closely.');
      r.push('Do not rely on approval timelines. Banks make their own decisions.');
      break;
    case 'project-financing':
      if (a.statements === 'none') r.push('Prepare financial statements first. Lenders normally expect them.');
      if (a.stage === 'new') r.push('Build a short business plan with realistic projections to support the funding case.');
      if (a.timeline === 'lt1') r.push('A very short timeline narrows your options. Start early where possible.');
      r.push('Compare more than one lender before committing.');
      break;
    case 'investment-planning':
      r.push('Treat the outcome as planning guidance and confirm any product decisions with a suitably licensed provider.');
      break;
    case 'icv':
      if (a.records === 'no' || a.records === 'partial') r.push('Complete your financial records first. It is the most common reason for delay.');
      if (a.existing === 'renew') r.push('Start the renewal early so there is no gap in tender eligibility.');
      r.push('Gather workforce and spending data by category before the assessment starts.');
      break;
    case 'indian-compliance':
      if (a.registered !== 'yes') r.push('Confirm your registration status first, because it decides which filings apply.');
      if (a.period !== '1') r.push('Collect records for every period in scope so we can plan the order of filings.');
      r.push('Keep documents for India and the UAE separate and clearly dated.');
      break;
    case 'hr-planning':
      if (num(a.expected) > num(a.employees) * 1.5) r.push('With significant planned growth, define roles and reporting lines before you start hiring.');
      r.push('Write down the policies you already follow informally. They are a good starting point for the framework.');
      break;
    case 'liquidation':
      if (a.liabilities !== 'none') r.push('Settle or clarify outstanding liabilities early, because they can hold up final de-registration.');
      if (a.licence === 'expired') r.push('Regularise the licence status first, as it is usually required before closing.');
      r.push('Keep all company records until the process is formally complete.');
      break;
    default:
      r.push('Our team will read your description and come back with the right next step.');
  }
  return r;
}

// ── Recommended package (illustrative) ──────────────────────────────────────
export function recommendPackage(selected) {
  const has = (...ids) => ids.some((i) => selected.includes(i));
  if (has('company-setup') && has('bank-account', 'pro-services', 'hr-planning')) {
    return { name: 'Launch package', blurb: 'Company setup coordinated with banking, PRO and workforce planning by one team.' };
  }
  if (has('company-setup')) return { name: 'Company setup', blurb: 'A focused engagement covering structure, licence and registration.' };
  if (has('icv', 'indian-compliance')) return { name: 'Compliance care', blurb: 'Structured support for certification and cross-border compliance.' };
  if (has('project-financing', 'investment-planning')) return { name: 'Growth advisory', blurb: 'Financing and capital planning prepared and presented properly.' };
  if (has('hr-planning')) return { name: 'Workforce planning', blurb: 'A practical framework for the team you have and the team you are building.' };
  if (has('liquidation')) return { name: 'Managed exit', blurb: 'A step-by-step closure handled from first filing to final clearance.' };
  if (has('pro-services', 'bank-account')) return { name: 'Operations support', blurb: 'Day-to-day government and banking processes taken off your desk.' };
  return { name: 'Tailored scope', blurb: 'A scope shaped around what you describe.' };
}

// ── AI-style analysis (templated, uses the answers and the computed numbers) ─
export function analyse(selected, allAnswers, result) {
  const paras = [];
  const mid = (x) => (x.lo + x.hi) / 2;
  const total = (result.total.lo + result.total.hi) / 2;

  for (const s of result.services) {
    const a = allAnswers[s.id] || {};
    if (s.custom) { paras.push('Your request needs a manual review. The team will respond with a tailored scope rather than an automated figure.'); continue; }
    const top = [...s.lines].sort((x, y) => mid(y) - mid(x))[0];
    const share = Math.round((mid(top) / Math.max(1, mid(s))) * 100);
    let lead = '';
    switch (s.id) {
      case 'company-setup': lead = `For a ${a.structure === 'multi' ? 'multi-shareholder' : a.structure === 'branch' ? 'branch' : 'single-owner'} setup with ${num(a.visas)} ${num(a.visas) === 1 ? 'visa' : 'visas'} in ${a.jurisdiction === 'mainland' ? 'the Dubai mainland' : a.jurisdiction === 'freezone' ? 'a free zone' : 'a jurisdiction still to be chosen'}`; break;
      case 'pro-services': lead = `For ${(a.types || []).length} type${(a.types || []).length === 1 ? '' : 's'} of PRO support (${a.frequency === 'ongoing' ? 'ongoing' : 'one-time'})`; break;
      case 'bank-account': lead = `For a ${a.status === 'new' ? 'new' : 'established'} business with ${a.volume === 'gt2000' ? 'high' : a.volume === 'lt100' ? 'modest' : 'moderate'} expected volumes`; break;
      case 'project-financing': lead = `For a ${a.stage === 'new' ? 'new venture' : 'established business'} seeking funding for ${String(a.purpose || 'growth').replace('working', 'working capital')}`; break;
      case 'investment-planning': lead = 'For a planning-guidance engagement'; break;
      case 'icv': lead = `For ${a.industry || 'your'} business with ${num(a.employees)} UAE-based employees`; break;
      case 'indian-compliance': lead = `For ${a.who === 'individual' ? 'an individual' : 'a company'} needing ${(a.types || []).join(' and ') || 'compliance'} support`; break;
      case 'hr-planning': lead = `For a team of ${num(a.employees)} growing towards ${num(a.expected)}`; break;
      case 'liquidation': lead = `For closing a ${a.jurisdiction === 'freezone' ? 'free zone' : 'mainland'} company with ${num(a.staff)} staff visa${num(a.staff) === 1 ? '' : 's'}`; break;
      default: lead = `For ${s.name}`;
    }
    if (s.lines.length === 1) paras.push(`${lead}, the estimate is built from a single component: “${top.label.toLowerCase()}”.`);
    else paras.push(`${lead}, the largest cost driver is “${top.label.toLowerCase()}”, about ${share}% of the estimated range for ${s.name.toLowerCase()}.`);
  }

  if (result.services.length > 1) {
    const g = result.groups[0];
    if (g) paras.push(`Across your selection, “${g.name.toLowerCase()}” is the biggest category at roughly ${Math.round(((g.lo + g.hi) / 2 / Math.max(1, total)) * 100)}% of the total.`);
    paras.push('Handling these together with one team usually avoids repeated paperwork and conflicting timelines.');
  }
  paras.push('Treat every figure as an illustration. A confirmed quotation will depend on your documents, applicable regulations and the final scope.');
  return paras;
}

// ── Plain-text export ───────────────────────────────────────────────────────
export function toPlainText(selected, allAnswers, result, contact = {}) {
  const out = [];
  out.push('ARAB WORLD BIZZ — ' + DEMO_LABEL, '');
  out.push(DISCLAIMER, '');
  out.push(`Estimated total range: ${result.hasCustom && result.total.hi === 0 ? 'to be confirmed' : fmtRange(result.total.lo, result.total.hi)}`, '');
  for (const s of result.services) {
    out.push(`== ${estimatorServiceById(s.id)?.name || s.name} ==`);
    for (const d of describeAnswers(s.id, allAnswers[s.id] || {})) out.push(`  ${d.label} ${d.value}`);
    if (s.lines.length) {
      out.push('  Cost breakdown:');
      for (const l of s.lines) out.push(`   - ${l.label}: ${fmtRange(l.lo, l.hi)}`);
      out.push(`  Subtotal: ${fmtRange(s.lo, s.hi)}`);
    }
    for (const a of s.assumptions) out.push(`  Assumption: ${a}`);
    for (const e of s.extras) out.push(`  Not included: ${e}`);
    out.push('');
  }
  if (contact.name) out.push('Contact: ' + [contact.name, contact.email, contact.phone, contact.company].filter(Boolean).join(' | '), '');
  out.push('Generated by the Arab World Bizz demonstration estimator.');
  return out.join('\n');
}

export { serviceById };
