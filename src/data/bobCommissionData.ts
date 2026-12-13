import { BreakdownSection, CalcOutput } from '../types/calculator';
import { formatINR, formatNum } from '../utils/formatters';

export type BobSectionId =
  | 'core'
  | 'extended'
  | 'accounts'
  | 'social'
  | 'branch'
  | 'loans';

export interface BobServiceRow {
  id: string;
  sNo: string;
  section: BobSectionId;
  name: string;
  ruleText: string;
  mode: 'percent_cap' | 'percent_flat' | 'flat';
  ratePct?: number;
  minRs?: number;
  maxRs?: number;
  flatRs?: number;
  defaultCount?: number;
  defaultVolume?: number;
}

export interface BobSheetEntry {
  count: number | '';
  volume: number | '';
}

export interface BobFullSheetState {
  agentName: string;
  koCode: string;
  entries: Record<string, BobSheetEntry>;
  segment: 'Non-SSA' | 'SSA';
  depositBal: number | '';
  depositRatePa: number | '';
  womenBc: boolean;
  agentSharePct: number | '';
  tdsRatePct: number | '';
  customLabel: string;
  customAmount: number | '';
}

export const BOB_SECTIONS_META: {
  id: BobSectionId;
  title: string;
  pageRef: string;
  subtitle: string;
}[] = [
  {
    id: 'core',
    title: '1. Core Banking & AEPS Transactions',
    pageRef: 'Page 1',
    subtitle: '0.40% of txn volume with per-transaction Min ₹1 & Max ₹10 / ₹20 / ₹25 cap.',
  },
  {
    id: 'extended',
    title: '2. Extended High-Value Slabs (AEPS ₹20k–₹49.9k & FDR)',
    pageRef: 'Pages 7–8',
    subtitle: 'Fixed flat payouts for high-value On-Us deposits, transfers, and FDR openings.',
  },
  {
    id: 'accounts',
    title: '3. Account Openings (Instant SB E-KYC, Non-BSBD, RD & FD)',
    pageRef: 'Pages 1 & 8',
    subtitle: 'Slab commission based on initial funding / 1st month average balance.',
  },
  {
    id: 'social',
    title: '4. Social Security & Micro Insurance',
    pageRef: 'Page 2',
    subtitle: 'APY (₹50), PMJJBY quarterly slabs (₹7.50–₹30), and PMSBY (₹1).',
  },
  {
    id: 'branch',
    title: '5. Branch, Card & Customer Services',
    pageRef: 'Page 2',
    subtitle: 'Passbook printing, Debit Card apply/issue, PMJDY OD, seeding & hot-listing.',
  },
  {
    id: 'loans',
    title: '6. Loans, NPA Recovery & Business Leads',
    pageRef: 'Pages 3–6',
    subtitle: 'Gold Loan, BKCC, Retail Home/Auto/Edu, Credit Card, Current A/C, NPA & Agri Vehicles.',
  },
];

export const BOB_FULL_SERVICES: BobServiceRow[] = [
  // Section 1: Core Banking & AEPS
  {
    id: 'aeps-onus-dep-wdl',
    sNo: '1–2',
    section: 'core',
    name: 'AEPS On-Us Cash Deposit / Withdrawal',
    ruleText: '0.40% (Min ₹1, Max ₹25)',
    mode: 'percent_cap',
    ratePct: 0.4,
    minRs: 1,
    maxRs: 25,
    defaultCount: 120,
    defaultVolume: 480000,
  },
  {
    id: 'aeps-offus-wdl',
    sNo: '4–5 / 9',
    section: 'core',
    name: 'AEPS Off-Us / RuPay Card Off-Us Withdrawal',
    ruleText: '0.40% (Min ₹1, Max ₹20)',
    mode: 'percent_cap',
    ratePct: 0.4,
    minRs: 1,
    maxRs: 20,
    defaultCount: 55,
    defaultVolume: 185000,
  },
  {
    id: 'fund-trf-imps-bbps',
    sNo: '3 / 6 / 11 / 22',
    section: 'core',
    name: 'Fund Transfer, IMPS, NEFT & BBPS Bill Pay',
    ruleText: '0.40% (Min ₹1, Max ₹10)',
    mode: 'percent_cap',
    ratePct: 0.4,
    minRs: 1,
    maxRs: 10,
    defaultCount: 35,
    defaultVolume: 85000,
  },
  {
    id: 'shg-card-onus-dep',
    sNo: '7–8 / 10 / 12',
    section: 'core',
    name: 'SHG Dual Auth / Card On-Us / 3rd Party / Non-AEPS Dep',
    ruleText: '0.40% (Min ₹1, Max ₹25)',
    mode: 'percent_cap',
    ratePct: 0.4,
    minRs: 1,
    maxRs: 25,
    defaultCount: 1,
    defaultVolume: 10000,
  },
  {
    id: 'non-aeps-wdl-onus',
    sNo: '13',
    section: 'core',
    name: 'Non-AEPS Cash Withdrawal On-Us',
    ruleText: '0.40% (Min ₹1, Max ₹20)',
    mode: 'percent_cap',
    ratePct: 0.4,
    minRs: 1,
    maxRs: 20,
    defaultCount: 1,
    defaultVolume: 10000,
  },

  // Section 2: Extended High-Value Slabs
  {
    id: 'ext-aeps-dep-30',
    sNo: 'Pg 7',
    section: 'extended',
    name: 'Extended AEPS On-Us Deposit (₹20,010 – ₹30,000)',
    ruleText: 'Flat ₹30 / txn',
    mode: 'flat',
    flatRs: 30,
    defaultCount: 8,
  },
  {
    id: 'ext-aeps-dep-35',
    sNo: 'Pg 7',
    section: 'extended',
    name: 'Extended AEPS On-Us Deposit (₹30,010 – ₹40,000)',
    ruleText: 'Flat ₹35 / txn',
    mode: 'flat',
    flatRs: 35,
  },
  {
    id: 'ext-aeps-dep-40',
    sNo: 'Pg 7',
    section: 'extended',
    name: 'Extended AEPS On-Us Deposit (₹40,010 – ₹49,900)',
    ruleText: 'Flat ₹40 / txn',
    mode: 'flat',
    flatRs: 40,
  },
  {
    id: 'ext-aeps-trf-15',
    sNo: 'Pg 7',
    section: 'extended',
    name: 'Extended AEPS On-Us Transfer (₹20,010 – ₹30,000)',
    ruleText: 'Flat ₹15 / txn',
    mode: 'flat',
    flatRs: 15,
  },
  {
    id: 'ext-aeps-trf-20',
    sNo: 'Pg 7',
    section: 'extended',
    name: 'Extended AEPS On-Us Transfer (₹30,010 – ₹40,000)',
    ruleText: 'Flat ₹20 / txn',
    mode: 'flat',
    flatRs: 20,
  },
  {
    id: 'ext-aeps-trf-25',
    sNo: 'Pg 7',
    section: 'extended',
    name: 'Extended AEPS On-Us Transfer (₹40,010 – ₹49,900)',
    ruleText: 'Flat ₹25 / txn',
    mode: 'flat',
    flatRs: 25,
  },
  {
    id: 'ext-fdr-25',
    sNo: 'Pg 8',
    section: 'extended',
    name: 'Extended FDR Opening (₹1,00,010 – ₹2,50,000)',
    ruleText: 'Flat ₹25 / A/C',
    mode: 'flat',
    flatRs: 25,
  },
  {
    id: 'ext-fdr-30',
    sNo: 'Pg 8',
    section: 'extended',
    name: 'Extended FDR Opening (₹2,50,001 – ₹5,00,000)',
    ruleText: 'Flat ₹30 / A/C',
    mode: 'flat',
    flatRs: 30,
  },

  // Section 3: Account Openings
  {
    id: 'sb-ekyc-0',
    sNo: '15a',
    section: 'accounts',
    name: 'Instant SB E-KYC (Non-Funded)',
    ruleText: 'Flat ₹5 / A/C',
    mode: 'flat',
    flatRs: 5,
  },
  {
    id: 'sb-ekyc-100',
    sNo: '15a',
    section: 'accounts',
    name: 'Instant SB E-KYC (₹10 – ₹100 Bal)',
    ruleText: 'Flat ₹10 / A/C',
    mode: 'flat',
    flatRs: 10,
  },
  {
    id: 'sb-ekyc-500',
    sNo: '15a',
    section: 'accounts',
    name: 'Instant SB E-KYC (₹101 – ₹500 Bal)',
    ruleText: 'Flat ₹15 / A/C',
    mode: 'flat',
    flatRs: 15,
  },
  {
    id: 'sb-ekyc-750',
    sNo: '15a',
    section: 'accounts',
    name: 'Instant SB E-KYC (₹501 – ₹750 Bal)',
    ruleText: 'Flat ₹20 / A/C',
    mode: 'flat',
    flatRs: 20,
  },
  {
    id: 'sb-ekyc-750p',
    sNo: '15a',
    section: 'accounts',
    name: 'Instant SB E-KYC (> ₹750 Bal)',
    ruleText: 'Flat ₹25 / A/C',
    mode: 'flat',
    flatRs: 25,
    defaultCount: 10,
  },
  {
    id: 'non-bsbd-35',
    sNo: 'Pg 8',
    section: 'accounts',
    name: 'Non-BSBD SB A/C (₹2,000 – ₹4,999 Avg Bal)',
    ruleText: 'Flat ₹35 / A/C',
    mode: 'flat',
    flatRs: 35,
  },
  {
    id: 'non-bsbd-50',
    sNo: 'Pg 8',
    section: 'accounts',
    name: 'Non-BSBD SB A/C (₹5,001 – ₹9,999 Avg Bal)',
    ruleText: 'Flat ₹50 / A/C',
    mode: 'flat',
    flatRs: 50,
  },
  {
    id: 'non-bsbd-75',
    sNo: 'Pg 8',
    section: 'accounts',
    name: 'Non-BSBD SB A/C (₹10,000 – ₹19,999 Avg Bal)',
    ruleText: 'Flat ₹75 / A/C',
    mode: 'flat',
    flatRs: 75,
  },
  {
    id: 'non-bsbd-100',
    sNo: 'Pg 8',
    section: 'accounts',
    name: 'Non-BSBD SB A/C (₹20,000+ Avg Bal)',
    ruleText: 'Flat ₹100 / A/C',
    mode: 'flat',
    flatRs: 100,
  },
  {
    id: 'instant-rd',
    sNo: '16',
    section: 'accounts',
    name: 'Instant RD Account Opening (₹50 – ₹10,000)',
    ruleText: 'Flat ₹10 / A/C',
    mode: 'flat',
    flatRs: 10,
    defaultCount: 4,
  },
  {
    id: 'instant-fd',
    sNo: '17',
    section: 'accounts',
    name: 'Instant FD Account Opening (Up to ₹1 Lakh)',
    ruleText: '0.40% (Min ₹1, Max ₹20)',
    mode: 'percent_cap',
    ratePct: 0.4,
    minRs: 1,
    maxRs: 20,
  },

  // Section 4: Social Security & Micro Insurance
  {
    id: 'apy-enrol',
    sNo: '19',
    section: 'social',
    name: 'Atal Pension Yojana (APY)',
    ruleText: 'Flat ₹50 / A/C (annual)',
    mode: 'flat',
    flatRs: 50,
    defaultCount: 4,
  },
  {
    id: 'pmjjby-jun',
    sNo: '18',
    section: 'social',
    name: 'PMJJBY Fresh Online (Jun – Aug)',
    ruleText: 'Flat ₹30 / A/C',
    mode: 'flat',
    flatRs: 30,
    defaultCount: 5,
  },
  {
    id: 'pmjjby-sep',
    sNo: '18',
    section: 'social',
    name: 'PMJJBY Fresh Online (Sep – Nov)',
    ruleText: 'Flat ₹22.50 / A/C',
    mode: 'flat',
    flatRs: 22.5,
  },
  {
    id: 'pmjjby-dec',
    sNo: '18',
    section: 'social',
    name: 'PMJJBY Fresh Online (Dec – Feb)',
    ruleText: 'Flat ₹15 / A/C',
    mode: 'flat',
    flatRs: 15,
  },
  {
    id: 'pmjjby-mar',
    sNo: '18',
    section: 'social',
    name: 'PMJJBY Fresh Online (Mar – May)',
    ruleText: 'Flat ₹7.50 / A/C',
    mode: 'flat',
    flatRs: 7.5,
  },
  {
    id: 'pmsby-enrol',
    sNo: '18',
    section: 'social',
    name: 'PMSBY Micro Insurance Enrolment',
    ruleText: 'Flat ₹1 / A/C',
    mode: 'flat',
    flatRs: 1,
    defaultCount: 15,
  },

  // Section 5: Branch, Card & Customer Services
  {
    id: 'passbook-300',
    sNo: '26',
    section: 'branch',
    name: 'Passbook Printing (≤ 300/month)',
    ruleText: 'Flat ₹5 / day',
    mode: 'flat',
    flatRs: 5,
    defaultCount: 45,
  },
  {
    id: 'passbook-300p',
    sNo: '26',
    section: 'branch',
    name: 'Passbook Printing (> 300/month)',
    ruleText: 'Flat ₹6 / day',
    mode: 'flat',
    flatRs: 6,
  },
  {
    id: 'debit-apply',
    sNo: '25',
    section: 'branch',
    name: 'Apply for Debit Card',
    ruleText: 'Flat ₹10 / card',
    mode: 'flat',
    flatRs: 10,
    defaultCount: 6,
  },
  {
    id: 'debit-issue',
    sNo: '34',
    section: 'branch',
    name: 'Debit Card Issuance',
    ruleText: 'Flat ₹5 / card',
    mode: 'flat',
    flatRs: 5,
  },
  {
    id: 'pmjdy-od',
    sNo: '28',
    section: 'branch',
    name: 'PMJDY Overdraft (OD) Request',
    ruleText: 'Flat ₹25 / req',
    mode: 'flat',
    flatRs: 25,
  },
  {
    id: 'mobile-seed',
    sNo: '21',
    section: 'branch',
    name: 'Mobile Number Seeding',
    ruleText: 'Flat ₹5 / A/C',
    mode: 'flat',
    flatRs: 5,
  },
  {
    id: 'aadhaar-seed',
    sNo: '20',
    section: 'branch',
    name: 'Aadhaar Seeding',
    ruleText: 'Flat ₹3 / A/C',
    mode: 'flat',
    flatRs: 3,
  },
  {
    id: 'cheque-stop',
    sNo: '23–24',
    section: 'branch',
    name: 'Cheque Book Issue / Stop Payment',
    ruleText: 'Flat ₹5 / req',
    mode: 'flat',
    flatRs: 5,
  },
  {
    id: 'sms-alert',
    sNo: '35',
    section: 'branch',
    name: 'SMS Alert Registration',
    ruleText: 'Flat ₹2 / A/C',
    mode: 'flat',
    flatRs: 2,
  },
  {
    id: 'card-hotlist',
    sNo: '40',
    section: 'branch',
    name: 'Debit Card Hot-listing',
    ruleText: 'Flat ₹3 / card',
    mode: 'flat',
    flatRs: 3,
  },

  // Section 6: Loans, NPA Recovery & Leads
  {
    id: 'gold-loan',
    sNo: 'Pg 4',
    section: 'loans',
    name: 'Gold Loan Sourcing',
    ruleText: '0.10% (Min ₹100, Max ₹1,000)',
    mode: 'percent_cap',
    ratePct: 0.1,
    minRs: 100,
    maxRs: 1000,
  },
  {
    id: 'bkcc-loan',
    sNo: 'Pg 4',
    section: 'loans',
    name: 'BKCC Loan Sourcing (50% disb + 50% 1-yr std)',
    ruleText: '0.50% (Min ₹25, Max ₹5,000)',
    mode: 'percent_cap',
    ratePct: 0.5,
    minRs: 25,
    maxRs: 5000,
  },
  {
    id: 'retail-loan',
    sNo: 'Pg 4–5',
    section: 'loans',
    name: 'Retail Loan Lead (Home / Auto / Edu)',
    ruleText: '0.25% Flat of Disbursed Amt',
    mode: 'percent_flat',
    ratePct: 0.25,
  },
  {
    id: 'retail-takeover',
    sNo: 'Pg 4–5',
    section: 'loans',
    name: 'Retail Takeover Loan Lead (+0.05% Extra)',
    ruleText: '0.30% Flat of Disbursed Amt',
    mode: 'percent_flat',
    ratePct: 0.3,
  },
  {
    id: 'credit-card',
    sNo: '42',
    section: 'loans',
    name: 'Credit Card Lead (Full Cycle ≤90 days)',
    ruleText: 'Flat ₹80 (30+30+20)',
    mode: 'flat',
    flatRs: 80,
  },
  {
    id: 'ca-min',
    sNo: 'Pg 5',
    section: 'loans',
    name: 'Current A/C Lead (Min Balance)',
    ruleText: 'Flat ₹50 / A/C',
    mode: 'flat',
    flatRs: 50,
  },
  {
    id: 'ca-2l',
    sNo: 'Pg 5',
    section: 'loans',
    name: 'Current A/C Lead (₹2L QAB + Digital)',
    ruleText: 'Flat ₹200 / A/C',
    mode: 'flat',
    flatRs: 200,
  },
  {
    id: 'ca-5l',
    sNo: 'Pg 5',
    section: 'loans',
    name: 'Current A/C Lead (₹5L QAB + Digital)',
    ruleText: 'Flat ₹500 / A/C',
    mode: 'flat',
    flatRs: 500,
  },
  {
    id: 'npa-std',
    sNo: '41',
    section: 'loans',
    name: 'NPA Recovery — Standard Overdue (Annual)',
    ruleText: '1.00% of Recovered Amt',
    mode: 'percent_flat',
    ratePct: 1,
  },
  {
    id: 'npa-sub',
    sNo: '41',
    section: 'loans',
    name: 'NPA Recovery — NPA Account',
    ruleText: '2.00% of Recovered Amt',
    mode: 'percent_flat',
    ratePct: 2,
  },
  {
    id: 'npa-pwo',
    sNo: '41',
    section: 'loans',
    name: 'NPA Recovery — PWO / TWO Written-Off A/C',
    ruleText: '10.00% of Recovered Amt',
    mode: 'percent_flat',
    ratePct: 10,
  },
  {
    id: 'agri-2w',
    sNo: 'Pg 3',
    section: 'loans',
    name: 'Agri 2-Wheeler Loan Lead (80% / 20% split)',
    ruleText: 'Flat ₹500 / vehicle',
    mode: 'flat',
    flatRs: 500,
  },
  {
    id: 'agri-4w',
    sNo: 'Pg 3',
    section: 'loans',
    name: 'Agri 4-Wheeler Loan Lead (50/10/40% split)',
    ruleText: 'Flat ₹1,500 / vehicle',
    mode: 'flat',
    flatRs: 1500,
  },
  {
    id: 'agri-tractor',
    sNo: 'Pg 3',
    section: 'loans',
    name: 'Agri Tractor Loan Lead (₹1,500–₹5,000 slab)',
    ruleText: 'Flat ₹3,000 / tractor (avg)',
    mode: 'flat',
    flatRs: 3000,
  },
];

export function createSampleBobSheet(): BobFullSheetState {
  const entries: Record<string, BobSheetEntry> = {};
  for (const row of BOB_FULL_SERVICES) {
    entries[row.id] = {
      count: row.defaultCount ?? 0,
      volume: row.defaultVolume ?? 0,
    };
  }
  return {
    agentName: 'Taifur Ali',
    koCode: 'BOB Raiganj · KO1234',
    entries,
    segment: 'Non-SSA',
    depositBal: 3500000,
    depositRatePa: 0.6,
    womenBc: false,
    agentSharePct: 80,
    tdsRatePct: 2,
    customLabel: '',
    customAmount: 0,
  };
}

export function createEmptyBobSheet(): BobFullSheetState {
  const entries: Record<string, BobSheetEntry> = {};
  for (const row of BOB_FULL_SERVICES) {
    entries[row.id] = { count: 0, volume: 0 };
  }
  return {
    agentName: '',
    koCode: '',
    entries,
    segment: 'Non-SSA',
    depositBal: 0,
    depositRatePa: 0.6,
    womenBc: false,
    agentSharePct: 80,
    tdsRatePct: 2,
    customLabel: '',
    customAmount: 0,
  };
}

export function computeBobRowCommission(
  row: BobServiceRow,
  entry?: BobSheetEntry
): {
  count: number;
  volume: number;
  perUnit: number;
  total: number;
} {
  const count = Math.max(0, Number(entry?.count) || 0);
  const volume = Math.max(0, Number(entry?.volume) || 0);

  if (row.mode === 'flat') {
    const perUnit = row.flatRs ?? 0;
    return {
      count,
      volume: 0,
      perUnit,
      total: count * perUnit,
    };
  }

  if (row.mode === 'percent_flat') {
    const rate = row.ratePct ?? 0;
    const total = (volume * rate) / 100;
    const perUnit = count > 0 ? total / count : 0;
    return {
      count,
      volume,
      perUnit,
      total,
    };
  }

  // percent_cap
  if (count <= 0 || volume <= 0) {
    return { count, volume, perUnit: 0, total: 0 };
  }
  const avg = volume / count;
  const raw = (avg * (row.ratePct ?? 0)) / 100;
  const perUnit = Math.min(row.maxRs ?? raw, Math.max(row.minRs ?? 0, raw));
  return {
    count,
    volume,
    perUnit,
    total: perUnit * count,
  };
}

function buildCbcShareMatrixRows(grossPayout: number): string[][] {
  const splits = [
    { pct: 70, label: '70% Agent Share' },
    { pct: 75, label: '75% Agent Share' },
    { pct: 80, label: '80% Agent Share (Most Common)' },
    { pct: 85, label: '85% Agent Share' },
    { pct: 100, label: '100% Direct BC' },
  ];
  return splits.map(({ pct, label }) => {
    const cbcPct = 100 - pct;
    const agentGross = (grossPayout * pct) / 100;
    const tds2 = agentGross * 0.02;
    const net2 = agentGross - tds2;
    const tds5 = agentGross * 0.05;
    const net5 = agentGross - tds5;
    return [
      label,
      `${cbcPct}% CBC`,
      formatINR(agentGross),
      formatINR(tds2),
      formatINR(net2),
      formatINR(tds5),
      formatINR(net5),
    ];
  });
}

export function computeBobFullSheet(sheet: BobFullSheetState): {
  sectionTotals: Record<BobSectionId, number>;
  sectionCounts: Record<BobSectionId, number>;
  serviceCommissionTotal: number;
  totalTxnCount: number;
  totalVolume: number;
  baseDepositMonthly: number;
  womenBonusExtra: number;
  depositMonthlyBonus: number;
  customAmount: number;
  standardGrossTotal: number;
  womenGrossTotal: number;
  grandTotal: number;
  agentSharePct: number;
  cbcRetentionPct: number;
  agentGrossShare: number;
  cbcRetentionAmt: number;
  tdsRatePct: number;
  tdsDeductionAmt: number;
  netBankCredit: number;
  output: CalcOutput;
} {
  const sectionTotals: Record<BobSectionId, number> = {
    core: 0,
    extended: 0,
    accounts: 0,
    social: 0,
    branch: 0,
    loans: 0,
  };
  const sectionCounts: Record<BobSectionId, number> = {
    core: 0,
    extended: 0,
    accounts: 0,
    social: 0,
    branch: 0,
    loans: 0,
  };

  let serviceCommissionTotal = 0;
  let totalTxnCount = 0;
  let totalVolume = 0;

  const activeRowsForPrint: string[][] = [];

  for (const row of BOB_FULL_SERVICES) {
    const res = computeBobRowCommission(row, sheet.entries[row.id]);
    sectionTotals[row.section] += res.total;
    sectionCounts[row.section] += res.count;
    serviceCommissionTotal += res.total;
    totalTxnCount += res.count;
    totalVolume += res.volume;

    if (res.count > 0 || res.volume > 0 || res.total > 0) {
      activeRowsForPrint.push([
        `${row.sNo} · ${row.name}`,
        formatNum(res.count, 0),
        row.mode === 'flat' ? '—' : formatINR(res.volume, 0),
        row.ruleText,
        formatINR(res.total),
      ]);
    }
  }

  const depositBal = Math.max(0, Number(sheet.depositBal) || 0);
  const depositRatePa = Math.max(0, Number(sheet.depositRatePa) || 0);
  const baseDepositMonthly = (depositBal * (depositRatePa / 100)) / 12;
  const womenBonusExtra = baseDepositMonthly * 0.15;
  const depositMonthlyBonus = sheet.womenBc
    ? baseDepositMonthly + womenBonusExtra
    : baseDepositMonthly;

  const customAmount = Number(sheet.customAmount) || 0;
  const standardGrossTotal = serviceCommissionTotal + baseDepositMonthly + customAmount;
  const womenGrossTotal = standardGrossTotal + womenBonusExtra;
  const grandTotal = sheet.womenBc ? womenGrossTotal : standardGrossTotal;

  const agentSharePct = Math.min(100, Math.max(0, Number(sheet.agentSharePct ?? 80) || 0));
  const cbcRetentionPct = Math.max(0, 100 - agentSharePct);
  const tdsRatePct = Math.min(30, Math.max(0, Number(sheet.tdsRatePct ?? 2) || 0));

  const agentGrossShare = (grandTotal * agentSharePct) / 100;
  const cbcRetentionAmt = grandTotal - agentGrossShare;
  const tdsDeductionAmt = (agentGrossShare * tdsRatePct) / 100;
  const netBankCredit = agentGrossShare - tdsDeductionAmt;

  const breakdown: BreakdownSection[] = [];

  if (activeRowsForPrint.length > 0 || baseDepositMonthly > 0) {
    const itemizedRows = [...activeRowsForPrint];
    if (baseDepositMonthly > 0) {
      itemizedRows.push([
        `Pg 9–15 · Deposit Mobilization Bonus (${sheet.segment})`,
        '—',
        `${formatINR(depositBal, 0)} (Avg Bal)`,
        `${formatNum(depositRatePa, 2)}% p.a. ÷ 12 months`,
        formatINR(baseDepositMonthly),
      ]);
    }
    if (customAmount !== 0) {
      itemizedRows.push([
        `Adj · ${sheet.customLabel.trim() || 'Other Branch / Camp Adjustment'}`,
        '1',
        '—',
        'Manual Adjustment',
        formatINR(customAmount),
      ]);
    }
    if (sheet.womenBc && womenBonusExtra > 0) {
      itemizedRows.push([
        'Pg 10 · Women BC Extra Bonus (+15% on Deposit Bonus)',
        '—',
        '—',
        `15% of ${formatINR(baseDepositMonthly)}`,
        `+ ${formatINR(womenBonusExtra)}`,
      ]);
    }

    breakdown.push({
      title: '1. Itemized Gross Commission Statement (Bank of Baroda Payout)',
      headers: ['S.No & Service Description', 'Qty / Count', 'Volume (₹)', 'BOB Official Rule', 'Gross Commission (₹)'],
      rows: itemizedRows,
      footerRow: [
        `TOTAL GROSS PAYOUT (${sheet.womenBc ? 'Women BC Agent' : 'Standard BC'})`,
        formatNum(totalTxnCount, 0),
        formatINR(totalVolume, 0),
        `Net Credit (${formatNum(agentSharePct, 0)}% / ${formatNum(tdsRatePct, 1)}% TDS): ${formatINR(netBankCredit)}`,
        formatINR(grandTotal),
      ],
    });
  }

  breakdown.push({
    title: `2. Net Take-Home Bank Credit — Option A: Standard BC Agent (Gross = ${formatINR(standardGrossTotal)})`,
    headers: [
      'Agent Revenue Share (%)',
      'CBC Retention (%)',
      'Agent Gross Share (₹)',
      'TDS @ 2% (₹)',
      'Net Bank Credit @ 2% TDS',
      'TDS @ 5% (₹)',
      'Net Bank Credit @ 5% TDS',
    ],
    rows: buildCbcShareMatrixRows(standardGrossTotal),
    note: 'Per Note 1 (Page 15) of the BOB circular, BOB credits gross payout to the Corporate BC (CBC) ESCROW account. CBC transfers your agreed share after TDS (2% under Sec 194H/194C with valid PAN, or 5% if applicable).',
  });

  breakdown.push({
    title: `3. Net Take-Home Bank Credit — Option B: Women BC Agent (+15% Deposit Bonus = ${formatINR(womenGrossTotal)})`,
    headers: [
      'Agent Revenue Share (%)',
      'CBC Retention (%)',
      'Agent Gross Share (₹)',
      'TDS @ 2% (₹)',
      'Net Bank Credit @ 2% TDS',
      'TDS @ 5% (₹)',
      'Net Bank Credit @ 5% TDS',
    ],
    rows: buildCbcShareMatrixRows(womenGrossTotal),
    note: `Includes +15% Women BC Deposit Incentive (+${formatINR(womenBonusExtra)}) on top of the Standard BC Gross Payout.`,
  });

  breakdown.push({
    title: '4. Section-Wise Monthly BC Payout Summary',
    headers: ['Section', 'Items / Count', 'Commission (₹)'],
    rows: [
      ...BOB_SECTIONS_META.map((sec) => [
        sec.title,
        formatNum(sectionCounts[sec.id], 0),
        formatINR(sectionTotals[sec.id]),
      ]),
      [
        `7. Deposit Mobilization Bonus (${sheet.segment} @ ${formatNum(depositRatePa, 2)}% p.a.${
          sheet.womenBc ? ' + 15% Women BC' : ''
        })`,
        formatINR(depositBal, 0),
        formatINR(depositMonthlyBonus),
      ],
      ...(customAmount !== 0
        ? [[sheet.customLabel.trim() || 'Custom Adjustment / Bonus', '1', formatINR(customAmount)]]
        : []),
      ['Total Gross Payout (BOB to CBC ESCROW)', `${formatNum(totalTxnCount, 0)} txns`, formatINR(grandTotal)],
      [
        `Agent Gross Share (${formatNum(agentSharePct, 0)}% Agent / ${formatNum(cbcRetentionPct, 0)}% CBC)`,
        `${formatNum(agentSharePct, 0)}%`,
        formatINR(agentGrossShare),
      ],
      [
        `Less: TDS Deduction (${formatNum(tdsRatePct, 1)}% Sec 194H/194C)`,
        `${formatNum(tdsRatePct, 1)}%`,
        `- ${formatINR(tdsDeductionAmt)}`,
      ],
    ],
    footerRow: [
      'NET TAKE-HOME BANK CREDIT (AFTER CBC SHARE & TDS)',
      `${formatNum(agentSharePct, 0)}% · ${formatNum(tdsRatePct, 1)}% TDS`,
      formatINR(netBankCredit),
    ],
  });

  breakdown.push(...BOB_REFERENCE_SECTIONS);

  const agentTag = [
    sheet.agentName.trim() ? `BC/KO: ${sheet.agentName.trim()}` : '',
    sheet.koCode.trim() ? `Code: ${sheet.koCode.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return {
    sectionTotals,
    sectionCounts,
    serviceCommissionTotal,
    totalTxnCount,
    totalVolume,
    baseDepositMonthly,
    womenBonusExtra,
    depositMonthlyBonus,
    customAmount,
    standardGrossTotal,
    womenGrossTotal,
    grandTotal,
    agentSharePct,
    cbcRetentionPct,
    agentGrossShare,
    cbcRetentionAmt,
    tdsRatePct,
    tdsDeductionAmt,
    netBankCredit,
    output: {
      metrics: [
        {
          label: 'Net Take-Home Bank Credit',
          value: formatINR(netBankCredit),
          tone: 'primary',
          subtext: `${formatNum(agentSharePct, 0)}% Share · After ${formatNum(tdsRatePct, 1)}% TDS`,
        },
        {
          label: 'Total Gross Payout (BOB to CBC)',
          value: formatINR(grandTotal),
          tone: 'success',
          subtext: agentTag || `${formatNum(totalTxnCount, 0)} txns · ${formatINR(totalVolume, 0)} vol`,
        },
        {
          label: `Agent Gross Share (${formatNum(agentSharePct, 0)}%)`,
          value: formatINR(agentGrossShare),
          tone: 'default',
          subtext: `CBC Retention (${formatNum(cbcRetentionPct, 0)}%): ${formatINR(cbcRetentionAmt)}`,
        },
        {
          label: `TDS Deduction (${formatNum(tdsRatePct, 1)}%)`,
          value: formatINR(tdsDeductionAmt),
          tone: 'warning',
          subtext: 'Sec 194H / 194C (PAN linked)',
        },
        {
          label: 'Deposit Mobilization Bonus',
          value: formatINR(depositMonthlyBonus),
          tone: depositMonthlyBonus > 0 ? 'default' : 'default',
          subtext: sheet.womenBc
            ? `Includes +15% Women BC (+${formatINR(womenBonusExtra)})`
            : `${sheet.segment} · Women BC optional: +${formatINR(womenBonusExtra)}`,
        },
        {
          label: 'Services Commission (Sec 1–6)',
          value: formatINR(serviceCommissionTotal),
          subtext: `AEPS & Core: ${formatINR(sectionTotals.core + sectionTotals.extended)}`,
        },
      ],
      formula:
        'Net Bank Credit = (Gross BOB Payout × Agent Share %) × (1 − TDS %). Per-txn % slabs enforce official Min/Max caps; Deposit Mobilization Bonus = (Avg Weekly SB Bal × Annual Rate %) ÷ 12 (+15% for Women BC).',
      breakdown,
      highlights: [
        'Deposit Bonus Eligibility (Non-SSA, Pages 9–12): Maintain ≥1,000 SB accounts with 92%–95% funded, transactions on ≥24 active days/month, ≥40 Micro Insurance (Rural) or ≥100 (Metro/Urban/Semi-Urban) with 75% cumulative coverage, plus ≥10 funded PMJDY, 3 APY, or 5 RuPay card txns.',
        'SSA Deposit Bonus Eligibility (Pages 13–15): ≥500 SB accounts, 21 active days/month, ≥25 Micro Insurance enrolments, aggregate balance > ₹12.50 Lakh (capped ₹1 Lakh/account).',
        'Quarterly PMJJBY Check: ₹30/A/C applies to fresh online enrolments during Jun–Aug; other quarters pay ₹22.50 (Sep–Nov), ₹15.00 (Dec–Feb), or ₹7.50 (Mar–May).',
        'CBC ESCROW & TDS (Note 1, Page 15): Bank of Baroda credits gross payout to Corporate BC ESCROW; CBC disburses Agent Share after deducting applicable TDS (typically 2% with valid PAN or 5% per CBC agreement).',
      ],
    },
  };
}

export const BOB_REFERENCE_SECTIONS: BreakdownSection[] = [
  {
    title: 'BOB Reference — Deposit Mobilization Bonus Slabs (Pages 9–15)',
    headers: ['Segment', 'Minimum Criteria', 'Annual Incentive Rate (% p.a., paid monthly)'],
    rows: [
      [
        'Non-SSA',
        '≥1,000 SB A/Cs, 24 active days, 92–95% funded, 75% Micro Ins.',
        'Scen I (≥2%): 0.50%–1.60% | Scen II (≥1%): 0.40%–1.40% | Scen III: 0.30%–1.20%',
      ],
      [
        'SSA',
        '≥500 SB A/Cs, 21 active days, 25 Micro Ins., >₹12.50L bal',
        'Scen I: 0.60%–1.70% | Scen II: 0.50%–1.50% (Cap ₹1L/account)',
      ],
      [
        'Women BC Bonus',
        'Applicable to Women BC Agents',
        '+15% extra over normal Deposit Mobilization Incentive',
      ],
    ],
  },
  {
    title: 'BOB Reference — NIL Commission & Special Payout Rules',
    headers: ['S. No', 'Service / Rule', 'Commission / Disbursement Split'],
    rows: [
      ['29–33 / 36–38', 'Balance Inquiry, Mini Statement, Jeevan Pramaan, Complaints', 'NIL (₹0)'],
      ['Pg 4', 'BKCC Loan Sourcing (0.50%, Min ₹25, Max ₹5,000)', '50% at 1st disbursement + 50% after 1 year standard asset'],
      ['Pg 3', 'Agri 4-Wheeler (₹1,500) & 2-Wheeler (₹500)', '4W: 50% Login / 10% Sanction / 40% Disb | 2W: 80% / 20%'],
      ['42', 'Credit Card Lead (Total ₹80)', '₹30 Login + ₹30 Approval + ₹20 Activation within 90 days'],
    ],
  },
];
