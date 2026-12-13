import { CalculatorDefinition, CalcValues } from '../types/calculator';
import {
  computeDateDifference,
  formatChequeWords,
  formatINR,
  formatNum,
  getTodayISO,
  numberToIndianWords,
} from '../utils/formatters';
import { convertUnitValue, UNIT_CATEGORIES } from './unitConverterData';
import { computeBobFullSheet, createSampleBobSheet } from './bobCommissionData';

const APY_TABLE: Record<number, number[]> = {
  18: [42, 84, 126, 168, 210],
  19: [46, 92, 138, 183, 228],
  20: [50, 100, 150, 198, 248],
  21: [54, 108, 162, 215, 269],
  22: [59, 117, 177, 234, 292],
  23: [64, 127, 192, 254, 318],
  24: [70, 139, 208, 277, 346],
  25: [76, 151, 226, 301, 376],
  26: [82, 164, 246, 327, 409],
  27: [90, 178, 268, 356, 446],
  28: [97, 194, 292, 388, 485],
  29: [106, 212, 318, 423, 529],
  30: [116, 231, 347, 462, 577],
  31: [126, 252, 379, 504, 630],
  32: [138, 276, 414, 551, 689],
  33: [151, 302, 453, 602, 752],
  34: [165, 330, 495, 659, 824],
  35: [181, 362, 543, 722, 902],
  36: [198, 396, 594, 792, 990],
  37: [218, 436, 654, 870, 1087],
  38: [240, 480, 720, 957, 1196],
  39: [264, 528, 792, 1054, 1318],
  40: [291, 582, 873, 1164, 1454],
};

function num(v: CalcValues, key: string): number {
  const n = Number(v[key]);
  return Number.isFinite(n) ? n : 0;
}

function str(v: CalcValues, key: string): string {
  return String(v[key] ?? '');
}

export const DIRECTORY_GROUPS: {
  id: string;
  title: string;
  ids: string[];
}[] = [
  {
    id: 'banking-loans',
    title: 'Banking & Loans',
    ids: [
      'emi',
      'personal-loan',
      'home-loan',
      'car-loan',
      'bike-loan',
      'loan-eligibility',
      'overdraft',
      'gold',
      'fd',
      'rd',
      'sdp',
      'interest',
      'simple-interest',
      'compound-interest',
      'num2words',
    ],
  },
  {
    id: 'govt-schemes',
    title: 'Government Schemes & Investments',
    ids: ['sip', 'swp', 'post-office', 'ppf', 'nps', 'apy', 'ssy'],
  },
  {
    id: 'wb-land-utilities',
    title: 'West Bengal Land & Utilities',
    ids: ['land', 'wbsedcl', 'water'],
  },
  {
    id: 'bc-tax-business',
    title: 'BC Agent, Tax & Business',
    ids: ['commission', 'denom', 'income-tax', 'gst', 'profit', 'discount'],
  },
  {
    id: 'personal-daily',
    title: 'Personal Finance & Daily Utilities',
    ids: ['salary', 'budget', 'fuel', 'age', 'percent', 'unit'],
  },
];

const RAW_CALCULATORS: CalculatorDefinition[] = [
  {
    id: 'emi',
    number: '01',
    cat: 'Banking & Loan',
    name: 'Loan EMI Calculator',
    desc: 'Reducing-balance EMI, মোট সুদ ও মোট পরিশোধ এবং মাসভিত্তিক Amortization বিবরণ হিসাব করুন।',
    fields: [
      { id: 'principal', label: 'Loan Amount (₹)', type: 'number', defaultValue: 100000, min: 0 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 10, min: 0, step: '0.1' },
      { id: 'months', label: 'Tenure (Months)', type: 'number', defaultValue: 12, min: 1, step: '1' },
    ],
    calc: (v) => {
      const p = num(v, 'principal');
      const annualRate = num(v, 'rate');
      const n = Math.round(num(v, 'months'));
      if (n <= 0) throw new Error('Tenure অবশ্যই ১ মাস বা তার বেশি হতে হবে।');
      const r = annualRate / 1200;
      const emi =
        r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalRepayment = emi * n;
      const totalInterest = totalRepayment - p;

      // Build yearly or monthly summary breakdown
      let balance = p;
      const rows: string[][] = [];
      const yearlyMode = n > 24;
      let yrPrincipal = 0;
      let yrInterest = 0;

      for (let m = 1; m <= n; m++) {
        const interestM = balance * r;
        const principalM = Math.min(balance, emi - interestM);
        balance = Math.max(0, balance - principalM);
        yrPrincipal += principalM;
        yrInterest += interestM;

        if (!yearlyMode) {
          rows.push([
            `Month ${m}`,
            formatINR(emi),
            formatINR(principalM),
            formatINR(interestM),
            formatINR(balance),
          ]);
        } else if (m % 12 === 0 || m === n) {
          const yr = Math.ceil(m / 12);
          rows.push([
            `Year ${yr}`,
            formatINR(yrPrincipal + yrInterest),
            formatINR(yrPrincipal),
            formatINR(yrInterest),
            formatINR(balance),
          ]);
          yrPrincipal = 0;
          yrInterest = 0;
        }
      }

      return {
        metrics: [
          { label: 'Monthly EMI', value: formatINR(emi), tone: 'primary' },
          { label: 'Total Interest', value: formatINR(totalInterest), tone: 'warning' },
          { label: 'Total Repayment', value: formatINR(totalRepayment) },
        ],
        formula: 'EMI = P × r × (1+r)^n ÷ ((1+r)^n − 1); monthly reducing balance.',
        breakdown: [
          {
            title: yearlyMode ? 'Year-wise Repayment Schedule' : 'Month-wise Repayment Schedule',
            headers: ['Period', 'Total Paid', 'Principal', 'Interest', 'Closing Balance'],
            rows,
            footerRow: ['Total', formatINR(totalRepayment), formatINR(p), formatINR(totalInterest), formatINR(0)],
          },
        ],
      };
    },
  },
  {
    id: 'fd',
    number: '02',
    cat: 'Banking & Deposit',
    name: 'Fixed Deposit (FD)',
    desc: 'Quarterly compounding ধরে FD maturity estimate এবং বছরভিত্তিক বিবরণ দেখুন।',
    fields: [
      { id: 'principal', label: 'Deposit Amount (₹)', type: 'number', defaultValue: 100000, min: 0 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 7, min: 0, step: '0.1' },
      { id: 'years', label: 'Tenure (Years)', type: 'number', defaultValue: 3, min: 0.25, step: '0.25' },
      { id: 'frequency', label: 'Compounding / Year', type: 'number', defaultValue: 4, min: 1, step: '1' },
    ],
    calc: (v) => {
      const p = num(v, 'principal');
      const rate = num(v, 'rate');
      const years = num(v, 'years');
      const freq = num(v, 'frequency');
      if (freq <= 0) throw new Error('Compounding frequency ১ বা বেশি দিন।');

      const maturity = p * Math.pow(1 + rate / 100 / freq, freq * years);
      const interest = maturity - p;

      const wholeYears = Math.max(1, Math.ceil(years));
      const rows: string[][] = [];
      let prevBal = p;
      for (let y = 1; y <= wholeYears; y++) {
        const t = Math.min(y, years);
        const bal = p * Math.pow(1 + rate / 100 / freq, freq * t);
        const yrInt = bal - prevBal;
        rows.push([
          t < y ? `Year ${y} (${t.toFixed(2)} yr)` : `Year ${y}`,
          formatINR(prevBal),
          formatINR(yrInt),
          formatINR(bal),
        ]);
        prevBal = bal;
      }

      return {
        metrics: [
          { label: 'Maturity Value', value: formatINR(maturity), tone: 'primary' },
          { label: 'Interest Earned', value: formatINR(interest), tone: 'success' },
          { label: 'Principal', value: formatINR(p) },
        ],
        formula: 'A = P(1 + r/m)^(m×t). Actual bank payout may differ by product and day-count rules.',
        breakdown: [
          {
            title: 'Compounding Growth Breakdown',
            headers: ['Period', 'Opening Balance', 'Interest Added', 'Closing Balance'],
            rows,
            footerRow: ['Final Maturity', formatINR(p), formatINR(interest), formatINR(maturity)],
          },
        ],
      };
    },
  },
  {
    id: 'rd',
    number: '03',
    cat: 'Banking & Deposit',
    name: 'Recurring Deposit (RD)',
    desc: 'মাসের শেষে জমা এবং quarterly compounding-এর আনুমানিক হিসাব ও বিবরণ।',
    fields: [
      { id: 'monthly', label: 'Monthly Deposit (₹)', type: 'number', defaultValue: 1000, min: 0 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 6.5, min: 0, step: '0.1' },
      { id: 'months', label: 'Tenure (Months)', type: 'number', defaultValue: 12, min: 1, step: '1' },
    ],
    calc: (v) => {
      const monthly = num(v, 'monthly');
      const rate = num(v, 'rate');
      const months = Math.round(num(v, 'months'));
      if (months <= 0) throw new Error('Tenure কমপক্ষে ১ মাস হতে হবে।');

      const i = rate / 400;
      let maturity = 0;
      const rows: string[][] = [];
      for (let k = 0; k < months; k++) {
        const q = (months - 1 - k) / 3;
        const val = monthly * Math.pow(1 + i, Math.max(0, q));
        maturity += val;
        if (months <= 24 || (k + 1) % 3 === 0 || k === months - 1) {
          rows.push([
            `Installment #${k + 1}`,
            formatINR(monthly),
            `${Math.max(0, q).toFixed(2)} qtrs`,
            formatINR(val - monthly),
            formatINR(val),
          ]);
        }
      }
      const totalDeposit = monthly * months;
      return {
        metrics: [
          { label: 'Maturity Value (Approx.)', value: formatINR(maturity), tone: 'primary' },
          { label: 'Total Deposit', value: formatINR(totalDeposit) },
          { label: 'Estimated Interest', value: formatINR(maturity - totalDeposit), tone: 'success' },
        ],
        formula:
          'Estimate using quarterly rate and completed-quarter compounding approximation; bank RD rules and dates can change exact maturity.',
        breakdown: [
          {
            title: 'Installment-wise Maturity Contribution',
            headers: ['Installment', 'Deposit', 'Compounding Quarters', 'Est. Interest', 'Maturity Portion'],
            rows,
            footerRow: ['Total', formatINR(totalDeposit), '—', formatINR(maturity - totalDeposit), formatINR(maturity)],
          },
        ],
      };
    },
  },
  {
    id: 'gold',
    number: '04',
    cat: 'Loan & Gold',
    name: 'Gold Loan — Bhori / Ana / Gram',
    desc: 'পশ্চিমবঙ্গের ভরি (11.664g), আনা (0.729g) ও গ্রামে ওজন, পাথর/খাদ বাদ, 24K/22K/20K/18K অটো-রেট ও LTV লোন হিসাব করুন।',
    fields: [
      { id: 'bhori', label: 'Bhori (ভরি)', type: 'number', defaultValue: 1, min: 0, step: '0.1' },
      { id: 'ana', label: 'Ana (আনা — 0–15)', type: 'number', defaultValue: 8, min: 0, step: '0.1' },
      { id: 'grams', label: 'Gram (গ্রাম)', type: 'number', defaultValue: 2, min: 0, step: '0.01' },
      { id: 'deductionGram', label: 'Stone / Wastage Deduction (পাথর বাদ - গ্রাম)', type: 'number', defaultValue: 0, min: 0, step: '0.01' },
      { id: 'purity', label: 'Purity / Karat', type: 'select', defaultValue: '22K', options: ['24K', '22K', '20K', '18K'] },
      { id: 'rate24k', label: '24K Gold Rate per Gram (₹)', type: 'number', defaultValue: 8000, min: 0 },
      { id: 'rate', label: 'Selected Karat Rate per Gram (₹)', type: 'number', defaultValue: 7333.33, min: 0, step: '0.01' },
      { id: 'ltv', label: 'Loan LTV (%)', type: 'number', defaultValue: 75, min: 10, max: 90, step: '1' },
    ],
    calc: (v) => {
      const bhori = num(v, 'bhori');
      const ana = num(v, 'ana');
      const grams = num(v, 'grams');
      const deductionGram = num(v, 'deductionGram');
      const purity = str(v, 'purity') || '22K';
      const rate24k = num(v, 'rate24k');
      const rate = num(v, 'rate');
      const ltv = Math.min(95, Math.max(0, num(v, 'ltv') || 75));

      const BHORI_TO_GRAM = 11.664;
      const ANA_TO_GRAM = 0.729; // 11.664 / 16
      const bhoriTotalG = bhori * BHORI_TO_GRAM;
      const anaTotalG = ana * ANA_TO_GRAM;
      const grossGrams = bhoriTotalG + anaTotalG + grams;
      const netGrams = Math.max(0, grossGrams - deductionGram);

      const totalBhori = Math.floor(netGrams / BHORI_TO_GRAM);
      const remAfterBhori = netGrams % BHORI_TO_GRAM;
      const totalAna = Math.floor(remAfterBhori / ANA_TO_GRAM);
      const remGram = Number((remAfterBhori % ANA_TO_GRAM).toFixed(3));
      const formattedBhoriAna = `${totalBhori} ভরি ${totalAna} আনা ${remGram} গ্রাম`;

      const karatNum = parseInt(purity, 10) || 22;
      const autoKaratRate = (rate24k * karatNum) / 24;
      const appliedRate = rate > 0 ? rate : autoKaratRate;

      const value = netGrams * appliedRate;
      const loan = (value * ltv) / 100;
      const margin = value - loan;

      return {
        metrics: [
          { label: 'Eligible Loan Amount', value: formatINR(Math.round(loan), 0), tone: 'primary', subtext: `At ${ltv.toFixed(0)}% LTV` },
          { label: 'Total Gold Value', value: formatINR(Math.round(value), 0), tone: 'success', subtext: `Rate: ${formatINR(appliedRate)}/g (${purity})` },
          { label: 'Total Net Weight', value: `${netGrams.toFixed(3)} g`, subtext: formattedBhoriAna },
          { label: 'Customer Margin', value: formatINR(Math.round(margin), 0) },
          { label: 'Applied Rate / Gram', value: formatINR(appliedRate) },
          { label: 'Gross Weight (Before Stone)', value: `${grossGrams.toFixed(3)} g` },
        ],
        formula:
          'Net Weight (g) = (Bhori × 11.664) + (Ana × 0.729) + Gram − Stone Deduction. Karat Rate = 24K Rate × (Karat / 24). Eligible Loan = Gold Value × LTV %.',
        breakdown: [
          {
            title: 'Weight & Valuation Breakdown (West Bengal Standard)',
            headers: ['Component', 'Input Qty', 'Equivalent Grams', 'Estimated Value'],
            rows: [
              ['Bhori / ভরি (11.664 g)', formatNum(bhori, 2), `${bhoriTotalG.toFixed(3)} g`, formatINR(bhoriTotalG * appliedRate)],
              ['Ana / আনা (0.729 g)', formatNum(ana, 2), `${anaTotalG.toFixed(3)} g`, formatINR(anaTotalG * appliedRate)],
              ['Gram / গ্রাম (Direct)', formatNum(grams, 3), `${grams.toFixed(3)} g`, formatINR(grams * appliedRate)],
              ...(deductionGram > 0
                ? [['(-) Stone / Wastage Deduction', formatNum(deductionGram, 3), `- ${deductionGram.toFixed(3)} g`, `- ${formatINR(deductionGram * appliedRate)}`]]
                : []),
            ],
            footerRow: [`Total Net Gold (${purity})`, formattedBhoriAna, `${netGrams.toFixed(3)} g`, formatINR(Math.round(value), 0)],
          },
        ],
        highlights: [
          'RBI Gold Loan LTV Guidelines: Up to 85% LTV for loans ≤ ₹2.5 Lakh, up to 80% for ₹2.5–₹5 Lakh, and up to 75% for loans above ₹5 Lakh.',
          '1 ভরি (Bhori) = 16 আনা (Ana) = 11.664 গ্রাম; 1 আনা = 0.729 গ্রাম।',
        ],
      };
    },
  },
  {
    id: 'gst',
    number: '05',
    cat: 'Tax & Business',
    name: 'GST Calculator',
    desc: 'দোকানদার ও ব্যবসার জন্য Add/Remove GST (Exclusive/Inclusive), 0.25%–28% স্ল্যাব ও Intra-State (CGST+SGST) / Inter-State (IGST) হিসাব।',
    fields: [
      { id: 'amount', label: 'Amount (₹)', type: 'number', defaultValue: 10000, min: 0 },
      { id: 'rate', label: 'GST Rate (%)', type: 'number', defaultValue: 18, min: 0, max: 100, step: '0.25' },
      { id: 'mode', label: 'GST Mode', type: 'select', defaultValue: 'Add GST', options: ['Add GST', 'Remove GST'] },
      { id: 'split', label: 'Transaction Type', type: 'select', defaultValue: 'CGST + SGST', options: ['CGST + SGST', 'IGST'] },
    ],
    calc: (v) => {
      const amount = num(v, 'amount');
      const rate = num(v, 'rate');
      const mode = str(v, 'mode');
      const split = str(v, 'split');

      let base: number;
      let tax: number;
      let total: number;
      if (mode === 'Add GST') {
        base = amount;
        tax = (base * rate) / 100;
        total = base + tax;
      } else {
        total = amount;
        base = (total * 100) / (100 + rate);
        tax = total - base;
      }
      const isInterState = split === 'IGST';
      const cgst = isInterState ? 0 : tax / 2;
      const sgst = isInterState ? 0 : tax / 2;
      const igst = isInterState ? tax : 0;

      return {
        metrics: [
          { label: 'Total / Gross Amount', value: formatINR(total), tone: 'primary', subtext: mode === 'Add GST' ? 'Exclusive (+ GST)' : 'Inclusive (- GST)' },
          { label: 'Net / Base Amount', value: formatINR(base), tone: 'success' },
          { label: `Total GST (${rate}%)`, value: formatINR(tax), tone: 'warning' },
          ...(isInterState
            ? [{ label: `IGST (${rate}%)`, value: formatINR(igst), subtext: 'Inter-State Supply' }]
            : [
                { label: `CGST (${(rate / 2).toFixed(2).replace(/\.00$/, '')}%)`, value: formatINR(cgst), subtext: 'Central GST' },
                { label: `SGST (${(rate / 2).toFixed(2).replace(/\.00$/, '')}%)`, value: formatINR(sgst), subtext: 'State GST (WB)' },
              ]),
        ],
        formula:
          mode === 'Add GST'
            ? 'Add GST: GST = (Base × Rate) ÷ 100; Total = Base + GST. Intra-State splits GST 50/50 into CGST & SGST.'
            : 'Remove GST: Base = (Total × 100) ÷ (100 + Rate); GST = Total − Base.',
        breakdown: [
          {
            title: `Invoice Tax Breakdown (${isInterState ? 'Inter-State · IGST' : 'Intra-State · CGST + SGST'})`,
            headers: ['Particulars', 'Rate', 'Amount (₹)'],
            rows: [
              ['Net / Base Amount (Taxable Value)', '—', formatINR(base)],
              ...(isInterState
                ? [['Integrated GST (IGST)', `${rate}%`, formatINR(igst)]]
                : [
                    ['Central GST (CGST)', `${(rate / 2).toFixed(2).replace(/\.00$/, '')}%`, formatINR(cgst)],
                    ['State GST (SGST)', `${(rate / 2).toFixed(2).replace(/\.00$/, '')}%`, formatINR(sgst)],
                  ]),
            ],
            footerRow: ['Total / Gross Bill Amount', `${rate}% GST`, formatINR(total)],
          },
        ],
      };
    },
  },
  {
    id: 'sip',
    number: '06',
    cat: 'Investment',
    name: 'SIP Calculator',
    desc: 'মাসিক SIP investment-এর estimated future value ও বছরভিত্তিক wealth growth দেখুন।',
    fields: [
      { id: 'monthly', label: 'Monthly SIP (₹)', type: 'number', defaultValue: 2000, min: 0 },
      { id: 'rate', label: 'Expected Annual Return (%)', type: 'number', defaultValue: 12, min: 0, step: '0.5' },
      { id: 'years', label: 'Investment Period (Years)', type: 'number', defaultValue: 10, min: 1, step: '1' },
    ],
    calc: (v) => {
      const monthly = num(v, 'monthly');
      const rate = num(v, 'rate');
      const years = Math.round(num(v, 'years'));
      if (years <= 0) throw new Error('Investment Period কমপক্ষে ১ বছর দিন।');

      const n = years * 12;
      const r = Math.pow(1 + rate / 100, 1 / 12) - 1;
      const fv = r === 0 ? monthly * n : monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
      const invested = monthly * n;

      const rows: string[][] = [];
      for (let y = 1; y <= years; y++) {
        const m = y * 12;
        const val = r === 0 ? monthly * m : monthly * ((Math.pow(1 + r, m) - 1) / r) * (1 + r);
        const inv = monthly * m;
        rows.push([`Year ${y}`, formatINR(inv), formatINR(val - inv), formatINR(val)]);
      }

      return {
        metrics: [
          { label: 'Estimated Future Value', value: formatINR(fv), tone: 'primary' },
          { label: 'Invested Amount', value: formatINR(invested) },
          { label: 'Estimated Gain', value: formatINR(fv - invested), tone: 'success' },
        ],
        formula:
          'Assumes SIP with constant effective monthly return derived from annual return. Market returns are not guaranteed.',
        breakdown: [
          {
            title: 'Year-by-Year SIP Wealth Projection',
            headers: ['Year', 'Total Invested', 'Estimated Gain', 'Projected Value'],
            rows,
            footerRow: [`End of Year ${years}`, formatINR(invested), formatINR(fv - invested), formatINR(fv)],
          },
        ],
      };
    },
  },
  {
    id: 'nps',
    number: '07',
    cat: 'Pension & Government',
    name: 'NPS Retirement Calculator',
    desc: 'Monthly NPS contribution থেকে estimated corpus, lump sum, annuity ও monthly pension হিসাব করুন।',
    fields: [
      { id: 'monthly', label: 'Monthly Contribution (₹)', type: 'number', defaultValue: 3000, min: 0 },
      { id: 'rate', label: 'Expected Annual Return (%)', type: 'number', defaultValue: 10, min: 0, step: '0.5' },
      { id: 'years', label: 'Investment Period (Years)', type: 'number', defaultValue: 25, min: 1, step: '1' },
      { id: 'annuity', label: 'Annuity Purchase (%)', type: 'number', defaultValue: 40, min: 0, max: 100 },
      { id: 'annuityRate', label: 'Expected Annuity Rate (%)', type: 'number', defaultValue: 6, min: 0, step: '0.5' },
    ],
    calc: (v) => {
      const monthly = num(v, 'monthly');
      const rate = num(v, 'rate');
      const years = num(v, 'years');
      const annuity = num(v, 'annuity');
      const annuityRate = num(v, 'annuityRate');
      if (annuity > 100) throw new Error('Annuity percentage ১০০-এর বেশি হতে পারে না।');

      const n = Math.round(years * 12);
      const r = Math.pow(1 + rate / 100, 1 / 12) - 1;
      const corpus = r === 0 ? monthly * n : monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
      const annuityValue = (corpus * annuity) / 100;
      const lump = corpus - annuityValue;
      const pension = (annuityValue * (annuityRate / 100)) / 12;
      const totalContributed = monthly * n;

      return {
        metrics: [
          { label: 'Estimated NPS Corpus', value: formatINR(corpus), tone: 'primary' },
          { label: 'Estimated Monthly Pension', value: formatINR(pension), tone: 'success' },
          { label: 'Lump Sum Withdrawal', value: formatINR(lump) },
          { label: 'Annuity Purchase Value', value: formatINR(annuityValue) },
          { label: 'Total Invested', value: formatINR(totalContributed) },
        ],
        formula:
          'Pension = Annuity Purchase Value × Annuity Rate ÷ 12. NPS exit/tax rules depend on current PFRDA guidelines.',
        breakdown: [
          {
            title: 'NPS Corpus & Pension Allocation',
            headers: ['Component', 'Share / Rate', 'Amount (₹)'],
            rows: [
              ['Total Principal Contributed', `${years} years (${n} months)`, formatINR(totalContributed)],
              ['Wealth Gain Generated', `${rate}% p.a. assumed`, formatINR(corpus - totalContributed)],
              ['Tax-Free / Lump Sum Portion', `${100 - annuity}% of corpus`, formatINR(lump)],
              ['Annuity Corpus Allocation', `${annuity}% of corpus`, formatINR(annuityValue)],
              ['Monthly Pension Payout', `${annuityRate}% p.a. annuity`, `${formatINR(pension)} / mo`],
            ],
          },
        ],
      };
    },
  },
  {
    id: 'apy',
    number: '08',
    cat: 'Pension & Government',
    name: 'Atal Pension Yojana (APY)',
    desc: 'বয়স ও নির্বাচিত guaranteed pension অনুযায়ী APY-এর মাসিক/ত্রৈমাসিক/অর্ধবার্ষিক contribution দেখুন।',
    fields: [
      { id: 'age', label: 'Entry Age (18 – 40 Years)', type: 'number', defaultValue: 25, min: 18, max: 40, step: '1' },
      {
        id: 'pension',
        label: 'Guaranteed Monthly Pension (₹)',
        type: 'select',
        defaultValue: '5000',
        options: ['1000', '2000', '3000', '4000', '5000'],
      },
      {
        id: 'frequency',
        label: 'Contribution Frequency',
        type: 'select',
        defaultValue: 'Monthly',
        options: ['Monthly', 'Quarterly', 'Half-yearly'],
      },
    ],
    calc: (v) => {
      const age = Math.round(num(v, 'age'));
      const pension = Number(v.pension);
      const freq = str(v, 'frequency');

      if (age < 18 || age > 40) throw new Error('APY-তে যোগদানের বয়স ১৮ থেকে ৪০ বছরের মধ্যে হতে হবে।');
      const idx = [1000, 2000, 3000, 4000, 5000].indexOf(pension);
      if (idx < 0) throw new Error('পেনশন ₹1,000, ₹2,000, ₹3,000, ₹4,000 বা ₹5,000 নির্বাচন করুন।');

      const monthly = APY_TABLE[age][idx];
      const factor = freq === 'Quarterly' ? 3 : freq === 'Half-yearly' ? 6 : 1;
      const periodYears = 60 - age;
      const totalEstimatedContribution = monthly * 12 * periodYears;
      const corpusReturned = [170000, 340000, 510000, 680000, 850000][idx];

      return {
        metrics: [
          {
            label: `${freq} Contribution`,
            value: formatINR(monthly * factor),
            tone: 'primary',
          },
          { label: 'Monthly Equivalent', value: formatINR(monthly) },
          { label: 'Guaranteed Pension (Age 60+)', value: `${formatINR(pension)} / mo`, tone: 'success' },
          { label: 'Contribution Period', value: `${periodYears} years` },
          { label: 'Indicative Corpus to Nominee', value: formatINR(corpusReturned) },
        ],
        formula:
          'Uses the official PFRDA APY contribution chart for entry ages 18–40 and pension slabs ₹1,000–₹5,000.',
        breakdown: [
          {
            title: `All APY Pension Slabs for Age ${age}`,
            headers: ['Monthly Pension', 'Monthly Debit', 'Quarterly Debit', 'Half-Yearly Debit', 'Nominee Corpus'],
            rows: [1000, 2000, 3000, 4000, 5000].map((pAmt, i) => [
              formatINR(pAmt),
              formatINR(APY_TABLE[age][i]),
              formatINR(APY_TABLE[age][i] * 3),
              formatINR(APY_TABLE[age][i] * 6),
              formatINR([170000, 340000, 510000, 680000, 850000][i]),
            ]),
            note: `Total estimated contribution over ${periodYears} years for ₹${pension} pension: ${formatINR(totalEstimatedContribution)}.`,
          },
        ],
      };
    },
  },
  {
    id: 'ssy',
    number: '09',
    cat: 'Pension & Government',
    name: 'Sukanya Samriddhi Yojana (SSY)',
    desc: 'বার্ষিক জমা, সুদের হার ও মেয়াদ দিয়ে SSY maturity এবং ২১ বছরের বিবরণ হিসাব করুন।',
    fields: [
      { id: 'annual', label: 'Annual Deposit (₹)', type: 'number', defaultValue: 50000, min: 250, max: 150000 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 8.2, min: 0, step: '0.1' },
      { id: 'years', label: 'Deposit Years (Max 15)', type: 'number', defaultValue: 15, min: 1, max: 15, step: '1' },
      { id: 'age', label: 'Girl Child Age (0 – 10)', type: 'number', defaultValue: 1, min: 0, max: 10, step: '1' },
    ],
    calc: (v) => {
      const annual = num(v, 'annual');
      const rate = num(v, 'rate');
      const years = Math.round(num(v, 'years'));
      const age = Math.round(num(v, 'age'));

      if (years > 15 || years < 1) throw new Error('SSY-তে নিয়মিত deposit period ১ থেকে ১৫ বছর।');
      if (age < 0 || age > 10) throw new Error('SSY account opening age সাধারণত ১০ বছর বা তার কম হতে হয়।');
      if (annual > 150000) throw new Error('এক অর্থবছরে SSY deposit সর্বোচ্চ ₹1,50,000।');

      let balance = 0;
      const rows: string[][] = [];
      for (let y = 1; y <= 21; y++) {
        const deposit = y <= years ? annual : 0;
        const opening = balance;
        balance += deposit;
        const interest = (balance * rate) / 100;
        balance += interest;
        rows.push([
          `Year ${y} (Age ${age + y})`,
          formatINR(opening),
          formatINR(deposit),
          formatINR(interest),
          formatINR(balance),
        ]);
      }
      const totalDeposits = annual * years;

      return {
        metrics: [
          { label: 'Maturity After 21 Years', value: formatINR(balance), tone: 'primary' },
          { label: 'Total Deposits', value: formatINR(totalDeposits) },
          { label: 'Estimated Interest', value: formatINR(balance - totalDeposits), tone: 'success' },
          { label: 'Maturity Child Age', value: `${age + 21} years` },
        ],
        formula:
          'Annual-compounding estimate across 21-year maturity term (15 years max deposit + 6 years compounding).',
        breakdown: [
          {
            title: '21-Year SSY Account Growth Schedule',
            headers: ['Year', 'Opening Balance', 'Deposit', 'Interest', 'Closing Balance'],
            rows,
            footerRow: ['Maturity (21 Yrs)', '—', formatINR(totalDeposits), formatINR(balance - totalDeposits), formatINR(balance)],
          },
        ],
      };
    },
  },
  {
    id: 'interest',
    number: '10',
    cat: 'Banking & Deposit',
    name: 'Simple / Compound Interest',
    desc: 'Simple Interest অথবা annual compound interest এবং তুলনামূলক বিবরণ হিসাব করুন।',
    fields: [
      { id: 'principal', label: 'Principal (₹)', type: 'number', defaultValue: 10000, min: 0 },
      { id: 'rate', label: 'Annual Rate (%)', type: 'number', defaultValue: 8, min: 0, step: '0.1' },
      { id: 'years', label: 'Time (Years)', type: 'number', defaultValue: 2, min: 0, step: '0.5' },
      { id: 'type', label: 'Interest Type', type: 'select', defaultValue: 'Simple Interest', options: ['Simple Interest', 'Compound Interest'] },
    ],
    calc: (v) => {
      const p = num(v, 'principal');
      const r = num(v, 'rate');
      const t = num(v, 'years');
      const type = str(v, 'type');

      const si = (p * r * t) / 100;
      const ci = p * (Math.pow(1 + r / 100, t) - 1);
      const selectedInterest = type === 'Simple Interest' ? si : ci;

      return {
        metrics: [
          { label: 'Interest Earned', value: formatINR(selectedInterest), tone: 'primary' },
          { label: 'Maturity Amount', value: formatINR(p + selectedInterest), tone: 'success' },
          { label: 'Principal', value: formatINR(p) },
        ],
        formula: 'SI = P×R×T/100; CI maturity = P×(1+R/100)^T.',
        breakdown: [
          {
            title: 'Simple vs. Compound Comparison',
            headers: ['Method', 'Principal', 'Interest', 'Total Maturity'],
            rows: [
              ['Simple Interest', formatINR(p), formatINR(si), formatINR(p + si)],
              ['Compound Interest (Annual)', formatINR(p), formatINR(ci), formatINR(p + ci)],
            ],
            note: `Difference (CI − SI): ${formatINR(ci - si)}`,
          },
        ],
      };
    },
  },
  {
    id: 'commission',
    number: '11',
    cat: 'BC Agent',
    name: 'BC Agent Commission (Bank of Baroda)',
    desc: 'Full-Page Bank of Baroda (BOB) BC Commission Sheet (Pages 1–16): সব 54টি সার্ভিস, Deposit Bonus ও Women BC (+15%) এক পেজে ফিলাপ করুন।',
    fields: [],
    calc: () => computeBobFullSheet(createSampleBobSheet()).output,
  },
  {
    id: 'denom',
    number: '12',
    cat: 'Cash & Accounting',
    name: 'Cash Denomination Calculator',
    desc: 'নোট ও কয়েনের সংখ্যা দিয়ে মোট নগদ, নোট/কয়েন হিসাব ও কথায় পরিমাণ দেখুন।',
    fields: [
      { id: 'n500', label: '₹500 Notes', type: 'number', defaultValue: 10, min: 0, step: '1' },
      { id: 'n200', label: '₹200 Notes', type: 'number', defaultValue: 5, min: 0, step: '1' },
      { id: 'n100', label: '₹100 Notes', type: 'number', defaultValue: 12, min: 0, step: '1' },
      { id: 'n50', label: '₹50 Notes', type: 'number', defaultValue: 4, min: 0, step: '1' },
      { id: 'n20', label: '₹20 Notes', type: 'number', defaultValue: 5, min: 0, step: '1' },
      { id: 'n10', label: '₹10 Notes', type: 'number', defaultValue: 10, min: 0, step: '1' },
      { id: 'c10', label: '₹10 Coins', type: 'number', defaultValue: 0, min: 0, step: '1' },
      { id: 'c5', label: '₹5 Coins', type: 'number', defaultValue: 4, min: 0, step: '1' },
      { id: 'c2', label: '₹2 Coins', type: 'number', defaultValue: 5, min: 0, step: '1' },
      { id: 'c1', label: '₹1 Coins', type: 'number', defaultValue: 10, min: 0, step: '1' },
    ],
    calc: (v) => {
      const denoms = [
        { label: '₹500 Note', val: 500, qty: Math.round(num(v, 'n500')), isCoin: false },
        { label: '₹200 Note', val: 200, qty: Math.round(num(v, 'n200')), isCoin: false },
        { label: '₹100 Note', val: 100, qty: Math.round(num(v, 'n100')), isCoin: false },
        { label: '₹50 Note', val: 50, qty: Math.round(num(v, 'n50')), isCoin: false },
        { label: '₹20 Note', val: 20, qty: Math.round(num(v, 'n20')), isCoin: false },
        { label: '₹10 Note', val: 10, qty: Math.round(num(v, 'n10')), isCoin: false },
        { label: '₹10 Coin', val: 10, qty: Math.round(num(v, 'c10')), isCoin: true },
        { label: '₹5 Coin', val: 5, qty: Math.round(num(v, 'c5')), isCoin: true },
        { label: '₹2 Coin', val: 2, qty: Math.round(num(v, 'c2')), isCoin: true },
        { label: '₹1 Coin', val: 1, qty: Math.round(num(v, 'c1')), isCoin: true },
      ];

      const totalCash = denoms.reduce((s, d) => s + d.val * d.qty, 0);
      const totalNotes = denoms.filter((d) => !d.isCoin).reduce((s, d) => s + d.qty, 0);
      const totalCoins = denoms.filter((d) => d.isCoin).reduce((s, d) => s + d.qty, 0);
      const words = numberToIndianWords(totalCash);

      return {
        metrics: [
          { label: 'Total Cash', value: formatINR(totalCash, 0), tone: 'primary' },
          { label: 'Total Notes', value: String(totalNotes) },
          { label: 'Total Coins', value: String(totalCoins) },
        ],
        formula: `In Words: ${words.chequeWords}`,
        breakdown: [
          {
            title: 'Denomination Tally Sheet',
            headers: ['Denomination', 'Count', 'Subtotal (₹)'],
            rows: denoms
              .filter((d) => d.qty > 0)
              .map((d) => [d.label, String(d.qty), formatINR(d.val * d.qty, 0)]),
            footerRow: ['Grand Total', `${totalNotes + totalCoins} pcs`, formatINR(totalCash, 0)],
          },
        ],
      };
    },
  },
  {
    id: 'percent',
    number: '13',
    cat: 'General Utility',
    name: 'Percentage Calculator',
    desc: 'কোনো সংখ্যার নির্দিষ্ট শতাংশ এবং যোগ/বিয়োগ মান বের করুন।',
    fields: [
      { id: 'amount', label: 'Base Amount', type: 'number', defaultValue: 1000, min: 0 },
      { id: 'rate', label: 'Percentage (%)', type: 'number', defaultValue: 15, min: 0, step: '0.1' },
    ],
    calc: (v) => {
      const amount = num(v, 'amount');
      const rate = num(v, 'rate');
      const x = (amount * rate) / 100;
      return {
        metrics: [
          { label: 'Percentage Value', value: formatNum(x), tone: 'primary' },
          { label: 'Base Amount', value: formatNum(amount) },
          { label: 'Amount + Percentage', value: formatNum(amount + x), tone: 'success' },
          { label: 'Amount − Percentage', value: formatNum(amount - x) },
        ],
        formula: 'Percentage value = base amount × percentage ÷ 100.',
        breakdown: [
          {
            title: 'Percentage Calculation Summary',
            headers: ['Operation', 'Result'],
            rows: [
              [`${rate}% of ${formatNum(amount)}`, formatNum(x)],
              [`${formatNum(amount)} + ${rate}%`, formatNum(amount + x)],
              [`${formatNum(amount)} − ${rate}%`, formatNum(amount - x)],
            ],
          },
        ],
      };
    },
  },
  {
    id: 'profit',
    number: '14',
    cat: 'Business & Accounting',
    name: 'Profit & Loss Calculator',
    desc: 'ক্রয়মূল্য, বিক্রয়মূল্য ও quantity থেকে লাভ বা ক্ষতি এবং মার্জিন % হিসাব করুন।',
    fields: [
      { id: 'cost', label: 'Cost Price / Unit (₹)', type: 'number', defaultValue: 80, min: 0 },
      { id: 'sell', label: 'Selling Price / Unit (₹)', type: 'number', defaultValue: 100, min: 0 },
      { id: 'qty', label: 'Quantity', type: 'number', defaultValue: 10, min: 1, step: '1' },
    ],
    calc: (v) => {
      const costUnit = num(v, 'cost');
      const sellUnit = num(v, 'sell');
      const qty = num(v, 'qty');
      const cost = costUnit * qty;
      const sell = sellUnit * qty;
      const d = sell - cost;
      const pct = cost ? (d / cost) * 100 : 0;
      const isProfit = d >= 0;

      return {
        metrics: [
          {
            label: isProfit ? 'Net Profit' : 'Net Loss',
            value: formatINR(Math.abs(d)),
            tone: isProfit ? 'success' : 'danger',
          },
          { label: 'Markup / Margin (%)', value: `${pct.toFixed(2)}%`, tone: 'primary' },
          { label: 'Total Cost', value: formatINR(cost) },
          { label: 'Total Sales', value: formatINR(sell) },
        ],
        formula: 'Profit/Loss = Total Sales − Total Cost; percentage is calculated on Cost Price.',
        breakdown: [
          {
            title: 'Unit & Total P&L Summary',
            headers: ['Metric', 'Per Unit', `Total (${qty} Units)`],
            rows: [
              ['Cost Price', formatINR(costUnit), formatINR(cost)],
              ['Selling Price', formatINR(sellUnit), formatINR(sell)],
              [isProfit ? 'Profit' : 'Loss', formatINR(Math.abs(sellUnit - costUnit)), formatINR(Math.abs(d))],
            ],
          },
        ],
      };
    },
  },
  {
    id: 'overdraft',
    number: '15',
    cat: 'Banking & Loan',
    name: 'Overdraft Interest Calculator',
    desc: 'ব্যবহৃত OD balance-এর দিনভিত্তিক simple interest এবং দৈনিক সুদ হিসাব করুন।',
    fields: [
      { id: 'amount', label: 'Average Utilised Amount (₹)', type: 'number', defaultValue: 100000, min: 0 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 12, min: 0, step: '0.1' },
      { id: 'days', label: 'Number of Days', type: 'number', defaultValue: 30, min: 1, step: '1' },
    ],
    calc: (v) => {
      const amount = num(v, 'amount');
      const rate = num(v, 'rate');
      const days = num(v, 'days');
      const dailyInterest = (amount * rate) / 100 / 365;
      const interest = dailyInterest * days;

      return {
        metrics: [
          { label: 'Estimated Interest', value: formatINR(interest), tone: 'primary' },
          { label: 'Daily Interest Cost', value: formatINR(dailyInterest) },
          { label: 'Total Payable (Principal + Int.)', value: formatINR(amount + interest) },
        ],
        formula: 'Interest = Utilised Amount × Annual Rate × Days ÷ 365. Bank day-count conventions may vary.',
        breakdown: [
          {
            title: 'Overdraft Interest Details',
            headers: ['Detail', 'Value'],
            rows: [
              ['Average Utilised OD Balance', formatINR(amount)],
              ['Annual Interest Rate', `${rate}%`],
              ['Days Utilised', `${days} days`],
              ['Interest Per Day', formatINR(dailyInterest)],
              ['Total Estimated OD Interest', formatINR(interest)],
            ],
          },
        ],
      };
    },
  },
  {
    id: 'discount',
    number: '16',
    cat: 'Business & Accounting',
    name: 'Discount Calculator',
    desc: 'মূল্য ও discount percentage থেকে ছাড় ও payable amount বের করুন।',
    fields: [
      { id: 'amount', label: 'Marked Price (₹)', type: 'number', defaultValue: 1000, min: 0 },
      { id: 'rate', label: 'Discount (%)', type: 'number', defaultValue: 10, min: 0, max: 100, step: '0.5' },
    ],
    calc: (v) => {
      const amount = num(v, 'amount');
      const rate = num(v, 'rate');
      const d = (amount * rate) / 100;
      const payable = amount - d;
      return {
        metrics: [
          { label: 'Payable Amount', value: formatINR(payable), tone: 'primary' },
          { label: 'Discount Saved', value: formatINR(d), tone: 'success' },
          { label: 'Marked Price', value: formatINR(amount) },
        ],
        formula: 'Discount = Marked Price × Discount Rate ÷ 100.',
        breakdown: [
          {
            title: 'Discount Bill Summary',
            headers: ['Particulars', 'Amount (₹)'],
            rows: [
              ['Marked / MRP Price', formatINR(amount)],
              [`Discount (${rate.toFixed(2)}%)`, `- ${formatINR(d)}`],
            ],
            footerRow: ['Net Payable Price', formatINR(payable)],
          },
        ],
      };
    },
  },
  {
    id: 'land',
    number: '17',
    cat: 'West Bengal Land',
    name: 'WB Land Measurement & Valuation',
    desc: 'Direct Area ও Length × Width মোডে শতক, কাঠা, বিঘা, একর, ছটাক ও বর্গফুট পরিমাপ এবং WB Stamp Duty (5%/6%) + 1% Registration Fee হিসাব করুন।',
    fields: [
      { id: 'measureMode', label: 'Measurement Mode', type: 'select', defaultValue: 'Direct Area', options: ['Direct Area', 'Length × Width'] },
      { id: 'inputValue', label: 'Area Value (Direct Mode)', type: 'number', defaultValue: 10, min: 0, step: 'any' },
      {
        id: 'inputUnit',
        label: 'Land Unit (একক)',
        type: 'select',
        defaultValue: 'Katha',
        options: ['Shatak / Decimal', 'Katha', 'Bigha', 'Acre', 'Sq. Ft.', 'Sq. Meter'],
      },
      { id: 'lengthFt', label: 'Length in Feet (দৈর্ঘ্য)', type: 'number', defaultValue: 80, min: 0, step: 'any' },
      { id: 'widthFt', label: 'Width in Feet (প্রস্থ)', type: 'number', defaultValue: 90, min: 0, step: 'any' },
      { id: 'ratePerUnit', label: 'Rate per Selected Unit (₹)', type: 'number', defaultValue: 150000, min: 0, step: '100' },
      {
        id: 'areaType',
        label: 'Property Location (Stamp Duty)',
        type: 'select',
        defaultValue: 'Rural / Panchayat Area (5%)',
        options: ['Rural / Panchayat Area (5%)', 'Urban / Municipality (6%)'],
      },
    ],
    calc: (v) => {
      const measureMode = str(v, 'measureMode') || 'Direct Area';
      const inputValue = num(v, 'inputValue');
      const inputUnit = str(v, 'inputUnit') || 'Katha';
      const lengthFt = num(v, 'lengthFt');
      const widthFt = num(v, 'widthFt');
      const ratePerUnit = num(v, 'ratePerUnit');
      const areaType = str(v, 'areaType') || 'Rural / Panchayat Area (5%)';

      const factors: Record<string, number> = {
        'Sq. Ft.': 1.0,
        'Shatak / Decimal': 435.6,
        Katha: 720.0,
        Bigha: 14400.0,
        Acre: 43560.0,
        'Sq. Meter': 10.7639,
      };

      const unitFactor = factors[inputUnit] ?? 1.0;
      const isTape = measureMode === 'Length × Width';
      const totalSqFt = isTape ? lengthFt * widthFt : inputValue * unitFactor;

      const shatak = totalSqFt / 435.6;
      const katha = totalSqFt / 720.0;
      const bigha = totalSqFt / 14400.0;
      const acre = totalSqFt / 43560.0;
      const sqMeter = totalSqFt / 10.7639;
      const chatakTotal = totalSqFt / 45.0;

      const fullBigha = Math.floor(totalSqFt / 14400);
      const remAfterBigha = totalSqFt % 14400;
      const fullKatha = Math.floor(remAfterBigha / 720);
      const remAfterKatha = remAfterBigha % 720;
      const chatak = remAfterKatha / 45.0;
      const formattedBKC = `${fullBigha} বিঘা ${fullKatha} কাঠা ${chatak.toFixed(2)} ছটাক`;

      const rateUnitQty = isTape ? totalSqFt / unitFactor : inputValue;
      const totalValue = Math.round(rateUnitQty * ratePerUnit);

      const isUrban = areaType.includes('Urban');
      let stampDutyPct = isUrban ? 6.0 : 5.0;
      if (totalValue > 10000000) stampDutyPct += 1.0;

      const stampDuty = Math.round((totalValue * stampDutyPct) / 100);
      const regFee = Math.round((totalValue * 1.0) / 100);
      const totalGovtFee = stampDuty + regFee;

      return {
        metrics: [
          {
            label: 'Total Market Value',
            value: formatINR(totalValue, 0),
            tone: 'success',
            subtext: `${formatNum(rateUnitQty, 3)} ${inputUnit} × ${formatINR(ratePerUnit, 0)}`,
          },
          {
            label: 'Traditional WB Format',
            value: formattedBKC,
            tone: 'primary',
            subtext: `${formatNum(totalSqFt, 2)} Sq. Ft.`,
          },
          {
            label: `Est. Stamp Duty (${stampDutyPct}%)`,
            value: formatINR(stampDuty, 0),
            tone: 'warning',
            subtext: isUrban ? 'Urban / Municipality' : 'Rural / Panchayat',
          },
          {
            label: 'Registration Fee (1%)',
            value: formatINR(regFee, 0),
          },
          {
            label: 'Total Govt. Reg. Cost',
            value: formatINR(totalGovtFee, 0),
            subtext: `Stamp Duty + 1% Reg. Fee`,
          },
          {
            label: 'Shatak / Katha / Bigha',
            value: `${formatNum(shatak, 2)} শ · ${formatNum(katha, 2)} কা`,
            subtext: `${formatNum(bigha, 4)} বিঘা`,
          },
        ],
        formula:
          'WB Standard: 1 Shatak = 435.6 Sq.Ft | 1 Katha = 720 Sq.Ft | 1 Bigha = 20 Katha = 14,400 Sq.Ft | 1 Acre = 100 Shatak = 43,560 Sq.Ft | 1 Chatak = 45 Sq.Ft. Stamp Duty: 5% Rural / 6% Urban (+1% above ₹1 Cr) + 1% Reg Fee.',
        externalLink: {
          label: 'Check Official WB Govt. Market Value (IGR Portal)',
          url: 'https://wbregistration.gov.in/(S(s15uxopefmnm1hi3iqusxgxk))/MV/MV_Land.aspx?type=L',
        },
        breakdown: [
          {
            title: 'Converted Area Across All West Bengal Units',
            headers: ['Land Unit (একক)', 'Equivalent Area'],
            rows: [
              ['Traditional Bigha-Katha-Chatak', formattedBKC],
              ['Shatak / Decimal (শতক)', `${formatNum(shatak, 4)} Shatak`],
              ['Katha (কাঠা)', `${formatNum(katha, 4)} Katha`],
              ['Bigha (বিঘা)', `${formatNum(bigha, 4)} Bigha`],
              ['Acre (একর)', `${formatNum(acre, 4)} Acre`],
              ['Chatak (ছটাক)', `${formatNum(chatakTotal, 2)} Chatak`],
              ['Square Feet (বর্গফুট)', `${formatNum(totalSqFt, 2)} Sq. Ft.`],
              ['Square Meter (বর্গমিটার)', `${formatNum(sqMeter, 2)} Sq. m`],
            ],
          },
          {
            title: 'WB IGR Valuation & Registration Estimate',
            headers: ['Cost Component', 'Rate / Rule', 'Estimated Amount (₹)'],
            rows: [
              ['Total Land Market Value', `${formatINR(ratePerUnit, 0)} / ${inputUnit}`, formatINR(totalValue, 0)],
              ['Estimated Stamp Duty', `${stampDutyPct}% (${isUrban ? 'Urban' : 'Rural'}${totalValue > 10000000 ? ' + 1% >₹1Cr' : ''})`, formatINR(stampDuty, 0)],
              ['Registration Fee', '1.0% (All Areas)', formatINR(regFee, 0)],
            ],
            footerRow: ['Total Govt. Registration Cost', `${stampDutyPct + 1}% Total`, formatINR(totalGovtFee, 0)],
          },
        ],
        highlights: [
          'If property market value exceeds ₹1 Crore, an additional 1% Stamp Duty surcharge applies in West Bengal.',
          'Verify official Mouza circle rates, Plot (Dag) & Khatian ROR at wbregistration.gov.in and banglarbhumi.gov.in before executing deeds.',
        ],
      };
    },
  },
  {
    id: 'num2words',
    number: '18',
    cat: 'Banking & Utility',
    name: 'Number to Words (INR) — Cheque Amount in Words',
    desc: 'Convert ₹ numbers into Indian Rupees (Lakhs & Crores) for error-free cheque writing and printing.',
    fields: [
      { id: 'amount', label: 'Enter Amount (₹)', type: 'number', defaultValue: 125500.5, min: 0, max: 999999999.99, step: '0.01', placeholder: 'e.g., 1,25,500.50' },
      { id: 'payee', label: 'Payee / Party Name (Optional)', type: 'text', defaultValue: '', placeholder: 'e.g. MSTTC e-MITRA' },
      { id: 'prefixRupees', label: 'Start with "Rupees"', type: 'select', options: ['yes', 'no'], defaultValue: 'yes' },
      { id: 'suffixOnly', label: 'Add "Only" at the end', type: 'select', options: ['yes', 'no'], defaultValue: 'yes' },
      { id: 'textCase', label: 'Text Case', type: 'select', options: ['UPPERCASE', 'Title Case'], defaultValue: 'UPPERCASE' },
      { id: 'includePaise', label: 'Include Paise in words', type: 'select', options: ['yes', 'no'], defaultValue: 'yes' },
    ],
    calc: (v) => {
      const amount = num(v, 'amount');
      const payee = str(v, 'payee').trim();
      const prefixRupees = str(v, 'prefixRupees') !== 'no';
      const suffixOnly = str(v, 'suffixOnly') !== 'no';
      const uppercase = str(v, 'textCase') !== 'Title Case';
      const includePaise = str(v, 'includePaise') !== 'no';

      const info = numberToIndianWords(amount);
      const formattedWords = formatChequeWords(info, {
        prefixRupees,
        suffixOnly,
        uppercase,
        includePaise,
      });

      const rows: string[][] = [
        ['Crore (কোটি)', String(info.crore), info.crore ? `${info.crore} × 1,00,00,000` : '0'],
        ['Lakh (লক্ষ)', String(info.lakh), info.lakh ? `${info.lakh} × 1,00,000` : '0'],
        ['Thousand (হাজার)', String(info.thousand), info.thousand ? `${info.thousand} × 1,000` : '0'],
        ['Hundred (শত)', String(info.hundred), info.hundred ? `${info.hundred} × 100` : '0'],
        ['Tens & Units', String(info.units), String(info.units)],
        ['Paise (পয়সা)', String(info.paise), info.paise ? `${info.paise} / 100` : '0'],
      ];

      return {
        metrics: [
          { label: 'Write on Cheque (Payee Line)', value: formattedWords, tone: 'primary' },
          { label: 'Numeric Box Preview', value: info.formattedNumericBox, tone: 'success' },
          { label: 'Rupees Base Words', value: uppercase ? info.rupeesWords.toUpperCase() : info.rupeesWords },
        ],
        formula: 'Indian Numbering System (1,00,00,000 = 1 Crore | 1,00,000 = 1 Lakh | 1,000 = 1 Thousand).',
        breakdown: [
          {
            title: 'Indian Place-Value Breakdown & Cheque Summary',
            headers: ['Place Value', 'Count', 'Numeric Weight'],
            rows,
            note: payee ? `Payee: ${payee} · Numeric Box: ${info.formattedNumericBox}` : `Numeric Box: ${info.formattedNumericBox}`,
          },
        ],
        highlights: [
          'Always draw a line or write "/-" after the amount to prevent tampering.',
          'Use UPPERCASE format on bank cheques for clearer legibility and fraud prevention.',
        ],
      };
    },
  },
  {
    id: 'sdp',
    number: '11',
    cat: 'Banking & Deposit',
    name: 'SDP (Systematic Deposit Plan)',
    desc: 'প্রতি মাসের কিস্তিকে আলাদা Fixed Deposit (FD) ধরে Quarterly বা Yearly কম্পাউন্ড ইন্টারেস্ট এবং Senior Citizen (+0.25% / +0.50%) সহ ম্যাচিউরিটি হিসাব করুন।',
    fields: [
      { id: 'monthlyDeposit', label: 'Monthly Deposit Amount (₹)', type: 'number', defaultValue: 5000, min: 100 },
      { id: 'totalMonths', label: 'Number of Deposits / Tenure (Months)', type: 'number', defaultValue: 24, min: 1, max: 240, step: '1' },
      { id: 'annualInterestRate', label: 'Interest Rate (% p.a.)', type: 'number', defaultValue: 7.5, min: 0, max: 30, step: '0.1' },
      {
        id: 'seniorBonus',
        label: 'Senior Citizen Extra Rate',
        type: 'select',
        defaultValue: 'Standard (0%)',
        options: ['Standard (0%)', 'Senior Citizen (+0.25%)', 'Senior Citizen (+0.50%)'],
      },
      {
        id: 'compounding',
        label: 'Compounding Frequency',
        type: 'select',
        defaultValue: 'Quarterly (4 / Year)',
        options: ['Quarterly (4 / Year)', 'Yearly (1 / Year)'],
      },
    ],
    calc: (v) => {
      const monthlyDeposit = num(v, 'monthlyDeposit');
      const totalMonths = Math.round(num(v, 'totalMonths'));
      if (totalMonths <= 0) throw new Error('Number of Deposits কমপক্ষে ১ মাস হতে হবে।');
      const baseRate = num(v, 'annualInterestRate');
      const seniorBonus = str(v, 'seniorBonus');
      const compounding = str(v, 'compounding');

      const extraRate = seniorBonus.includes('+0.50%')
        ? 0.5
        : seniorBonus.includes('+0.25%')
          ? 0.25
          : 0;
      const effectiveRate = baseRate + extraRate;
      const rateDecimal = effectiveRate / 100;
      const compoundingPerYear = compounding.includes('Yearly') ? 1 : 4;

      let totalMaturity = 0;
      const scheduleRows: string[][] = [];

      for (let i = 0; i < totalMonths; i++) {
        const remainingMonths = totalMonths - i;
        const timeInYears = remainingMonths / 12;
        const installmentMaturity =
          monthlyDeposit *
          Math.pow(1 + rateDecimal / compoundingPerYear, compoundingPerYear * timeInYears);
        const installmentInterest = installmentMaturity - monthlyDeposit;
        totalMaturity += installmentMaturity;

        if (totalMonths <= 60 || i < 12 || i === totalMonths - 1) {
          scheduleRows.push([
            `Deposit #${i + 1}`,
            `${remainingMonths} months`,
            formatINR(monthlyDeposit),
            formatINR(installmentInterest),
            formatINR(installmentMaturity),
          ]);
        }
      }

      const totalDeposited = monthlyDeposit * totalMonths;
      const totalInterest = totalMaturity - totalDeposited;

      return {
        metrics: [
          {
            label: 'Total Maturity Value',
            value: formatINR(totalMaturity),
            tone: 'primary',
            subtext: `${totalMonths} monthly FD installments`,
          },
          {
            label: 'Total Amount Deposited',
            value: formatINR(totalDeposited),
            tone: 'success',
            subtext: `${formatINR(monthlyDeposit, 0)} × ${totalMonths} months`,
          },
          {
            label: 'Total Interest Earned',
            value: formatINR(totalInterest),
            tone: 'warning',
            subtext: `Effective: ${effectiveRate.toFixed(2)}% p.a.`,
          },
          {
            label: 'Compounding & Category',
            value: compoundingPerYear === 4 ? 'Quarterly' : 'Yearly',
            subtext: extraRate > 0 ? `Includes +${extraRate.toFixed(2)}% Senior Citizen` : 'Standard Depositor',
          },
        ],
        formula:
          'SDP treats each monthly deposit as an individual FD: Maturity = Σ [Monthly Deposit × (1 + r/n)^(n × remainingMonths/12)], where n = 4 (Quarterly) or 1 (Yearly).',
        breakdown: [
          {
            title: 'Monthly FD Installment Maturity Schedule',
            headers: ['Installment', 'Remaining Tenure', 'Principal (₹)', 'Interest (₹)', 'Maturity Value (₹)'],
            rows: scheduleRows,
            footerRow: [
              `Total (${totalMonths} Deposits)`,
              `${(totalMonths / 12).toFixed(1)} yrs`,
              formatINR(totalDeposited),
              formatINR(totalInterest),
              formatINR(totalMaturity),
            ],
            note:
              totalMonths > 60
                ? 'Showing first 12 installments and final installment for brevity.'
                : undefined,
          },
        ],
        highlights: [
          'Unlike a traditional RD, each monthly SDP contribution books a separate Fixed Deposit earning interest for its exact remaining tenure.',
          'Quarterly compounding (4/year) is standard across Indian NBFCs and banks such as Bajaj Finance and scheduled commercial banks.',
        ],
      };
    },
  },
  {
    id: 'age',
    number: '20',
    cat: 'General Utility',
    name: 'Age & Date Difference',
    desc: 'জন্মতারিখ থেকে বয়স বা দুটি তারিখের মধ্যে বছর, মাস, দিন, সপ্তাহ এবং পরবর্তী জন্মদিনের হিসাব বের করুন।',
    fields: [
      { id: 'startDate', label: 'Start Date / Date of Birth', type: 'date', defaultValue: '1995-05-15' },
      { id: 'endDate', label: 'End Date / Reference Date', type: 'date', defaultValue: getTodayISO() },
      { id: 'label', label: 'Person / Event Name (Optional)', type: 'text', defaultValue: '', placeholder: 'e.g. Candidate Age Check' },
    ],
    calc: (v) => {
      const startStr = str(v, 'startDate');
      const endStr = str(v, 'endDate');
      const label = str(v, 'label').trim();
      const diff = computeDateDifference(startStr, endStr);

      return {
        metrics: [
          {
            label: 'Exact Age / Duration',
            value: `${diff.years} Yrs, ${diff.months} Mos, ${diff.days} Days`,
            tone: 'primary',
          },
          { label: 'Total Calendar Days', value: `${formatNum(diff.totalDays, 0)} days`, tone: 'success' },
          { label: 'Next Anniversary / Birthday', value: `${diff.nextMilestoneDate} (${diff.daysToNextMilestone}d)` },
        ],
        formula: 'Exact calendar calculation accounting for varying month lengths (28–31 days) and leap years.',
        breakdown: [
          {
            title: label ? `Date & Age Summary — ${label}` : 'Complete Time Breakdown',
            headers: ['Unit / Milestone', 'Calculated Value'],
            rows: [
              ['Years / Months / Days', `${diff.years} Years, ${diff.months} Months, ${diff.days} Days`],
              ['Total Months (Approx.)', `${diff.years * 12 + diff.months} Months, ${diff.days} Days`],
              ['Total Weeks & Days', `${formatNum(diff.weeks, 0)} Weeks, ${diff.remDays} Days`],
              ['Total Days', `${formatNum(diff.totalDays, 0)} Days`],
              ['Total Hours', `${formatNum(diff.totalHours, 0)} Hours`],
              ['Total Minutes', `${formatNum(diff.totalMinutes, 0)} Minutes`],
              ['Leap Days Crossed (Feb 29)', `${diff.leapYearsCount}`],
              ['Next Birthday / Anniversary', `${diff.nextMilestoneDate} (in ${diff.daysToNextMilestone} days)`],
            ],
          },
        ],
      };
    },
  },
  {
    id: 'unit',
    number: '21',
    cat: 'General Utility',
    name: 'Multi-Unit Converter',
    desc: 'দৈর্ঘ্য, ওজন, ক্ষেত্রফল, আয়তন, তাপমাত্রা ও ডিজিটাল স্টোরেজ একসাথে সব এককে রূপান্তর করুন।',
    fields: [
      {
        id: 'category',
        label: 'Measurement Category',
        type: 'select',
        defaultValue: 'Length (দৈর্ঘ্য)',
        options: UNIT_CATEGORIES.map((c) => c.label),
      },
      { id: 'value', label: 'Input Value', type: 'number', defaultValue: 1, step: 'any' },
      {
        id: 'fromUnit',
        label: 'From Unit',
        type: 'select',
        defaultValue: 'Metre (m)',
        options: UNIT_CATEGORIES[0].units.map((u) => u.label),
      },
      {
        id: 'toUnit',
        label: 'To Unit',
        type: 'select',
        defaultValue: 'Foot (ft)',
        options: UNIT_CATEGORIES[0].units.map((u) => u.label),
      },
    ],
    calc: (v) => {
      const catLabel = str(v, 'category');
      const value = num(v, 'value');
      const fromUnit = str(v, 'fromUnit');
      const toUnit = str(v, 'toUnit');

      const res = convertUnitValue(catLabel, value, fromUnit, toUnit);
      const formattedOut =
        Math.abs(res.converted) >= 1000 || res.converted === 0
          ? formatNum(res.converted, 4)
          : res.converted.toPrecision(6).replace(/\.?0+$/, '');

      return {
        metrics: [
          { label: `Converted (${toUnit})`, value: formattedOut, tone: 'primary' },
          { label: `Input (${fromUnit})`, value: formatNum(value, 4) },
          { label: 'Category', value: res.category.id },
        ],
        formula: `Converts ${fromUnit} to ${toUnit} and simultaneously computes all equivalent units in ${res.category.id}.`,
        breakdown: [
          {
            title: `All Equivalent ${res.category.id} Units`,
            headers: ['Target Unit', 'Equivalent Value'],
            rows: res.allConversions.map((item) => [
              item.unit,
              Math.abs(item.value) >= 1000 || item.value === 0
                ? formatNum(item.value, 4)
                : Number(item.value.toPrecision(6)).toString(),
            ]),
          },
        ],
      };
    },
  },
  {
    id: 'wbsedcl',
    number: '22',
    cat: 'Bills & Utilities',
    name: 'WBSEDCL Electricity Bill',
    desc: 'WBERC 2025-26 অনুযায়ী Quarterly ও Monthly (Smart Meter) স্ল্যাব, Rural/Urban রেট, সরকারি ভর্তুকি (≤300u/mo), MVCA, Fixed Charge ও 2% অনলাইন রিবেট হিসাব করুন।',
    fields: [
      {
        id: 'cycle',
        label: 'Billing Cycle',
        type: 'select',
        defaultValue: 'Quarterly (3 Months)',
        options: ['Quarterly (3 Months)', 'Monthly (Smart Meter)'],
      },
      {
        id: 'category',
        label: 'Area Type',
        type: 'select',
        defaultValue: 'Rural A(DM-R)',
        options: ['Rural A(DM-R)', 'Urban A(DM-U)'],
      },
      { id: 'units', label: 'Total Units Consumed (kWh)', type: 'number', defaultValue: 250, min: 0, step: '1' },
      { id: 'loadKva', label: 'Sanctioned Load (kVA)', type: 'number', defaultValue: 1, min: 0.2, step: '0.1' },
      { id: 'mvcaRate', label: 'MVCA Rate (₹ / Unit)', type: 'number', defaultValue: 0.23, min: 0, step: '0.01' },
      { id: 'applySubsidy', label: 'Govt. Subsidy (≤300 u/mo)', type: 'select', defaultValue: 'yes', options: ['yes', 'no'] },
      { id: 'applyRebate', label: 'Timely Online Rebate (2%)', type: 'select', defaultValue: 'yes', options: ['yes', 'no'] },
    ],
    calc: (v) => {
      const cycle = str(v, 'cycle') || 'Quarterly (3 Months)';
      const category = str(v, 'category') || 'Rural A(DM-R)';
      const units = num(v, 'units');
      const loadKva = num(v, 'loadKva') || 1;
      const mvcaRate = num(v, 'mvcaRate');
      const applySubsidy = str(v, 'applySubsidy') !== 'no';
      const applyRebate = str(v, 'applyRebate') !== 'no';

      const isQuarterly = cycle.startsWith('Quarterly');
      const months = isQuarterly ? 3 : 1;
      const divisor = isQuarterly ? 1 : 3;
      const isRural = category.includes('Rural');

      const slabCaps = [102 / divisor, 78 / divisor, 120 / divisor, 300 / divisor, 300 / divisor];
      const rates = isRural
        ? [5.0, 6.24, 6.89, 7.44, 7.61, 9.22]
        : [5.04, 6.33, 7.12, 7.52, 7.69, 9.22];
      const subsidies = isRural
        ? [0.9, 0.9, 0.74, 0.79, 0.8, 0.0]
        : [0.89, 0.96, 0.74, 0.79, 0.8, 0.0];

      const maxSubsidyUnits = 300 * months;
      const subsidyEligible = applySubsidy && units <= maxSubsidyUnits;

      let rem = units;
      let energyCharge = 0;
      let govtSubsidy = 0;
      const slabRows: string[][] = [];
      let prevLimit = 0;

      for (let i = 0; i < slabCaps.length; i++) {
        if (rem <= 0) break;
        const cap = slabCaps[i];
        const used = Math.min(rem, cap);
        const amt = used * rates[i];
        const sub = subsidyEligible ? used * subsidies[i] : 0;
        energyCharge += amt;
        govtSubsidy += sub;
        slabRows.push([
          `Slab ${i + 1} (${Math.round(prevLimit + 1)}–${Math.round(prevLimit + cap)} u)`,
          formatNum(used, 0),
          `₹${rates[i].toFixed(2)}`,
          formatINR(amt),
          subsidyEligible ? `- ${formatINR(sub)}` : '₹0.00',
        ]);
        prevLimit += cap;
        rem -= used;
      }

      if (rem > 0) {
        const amt = rem * rates[5];
        energyCharge += amt;
        slabRows.push([
          `Slab 6 (Above ${Math.round(prevLimit)} u)`,
          formatNum(rem, 0),
          `₹${rates[5].toFixed(2)}`,
          formatINR(amt),
          '₹0.00',
        ]);
      }

      const fixedCharge = 30 * loadKva * months;
      const meterRent = 10 * months;
      const mvcaCharge = units * mvcaRate;
      const duty = units > maxSubsidyUnits ? (energyCharge + mvcaCharge) * 0.1 : 0;
      const grossBill = energyCharge + fixedCharge + meterRent + mvcaCharge + duty - govtSubsidy;
      const rebate = applyRebate ? energyCharge * 0.02 : 0;
      const netPayable = Math.max(0, Math.round(grossBill - rebate));

      return {
        metrics: [
          {
            label: 'Net Payable Bill',
            value: formatINR(netPayable, 0),
            tone: 'primary',
            subtext: `${cycle} · ${isRural ? 'Rural A(DM-R)' : 'Urban A(DM-U)'}`,
          },
          { label: 'Energy Charge (Slabs)', value: formatINR(energyCharge) },
          {
            label: 'Govt. Subsidy',
            value: `- ${formatINR(govtSubsidy)}`,
            tone: 'success',
            subtext: subsidyEligible ? `Eligible (≤${maxSubsidyUnits} u)` : 'Not Applicable (> limit)',
          },
          { label: 'Fixed + Meter Rent', value: formatINR(fixedCharge + meterRent), subtext: `₹${fixedCharge} + ₹${meterRent}` },
          { label: `MVCA (₹${mvcaRate.toFixed(2)}/u)`, value: formatINR(mvcaCharge) },
          {
            label: 'Duty & Online Rebate',
            value: `+${formatINR(duty)} / -${formatINR(rebate)}`,
            tone: duty > 0 ? 'warning' : 'default',
          },
        ],
        formula:
          'WBERC 2025-26 Domestic Tariff: Quarterly slabs (102/78/120/300/300) or Monthly (1/3rd). Fixed ₹30/kVA/mo + Meter ₹10/mo + MVCA − Govt Subsidy (if ≤300 u/mo) + 10% Duty (>300 u/mo) − 2% Timely Rebate.',
        breakdown: [
          {
            title: `Slab-wise Energy & Subsidy Breakdown (${cycle})`,
            headers: ['Tariff Slab', 'Units (kWh)', 'Rate / Unit', 'Energy Charge', 'Govt. Subsidy'],
            rows: slabRows.length > 0 ? slabRows : [['No Units Consumed', '0', '₹0.00', formatINR(0), formatINR(0)]],
            footerRow: ['Total Slab Energy', `${formatNum(units, 0)} kWh`, '—', formatINR(energyCharge), `- ${formatINR(govtSubsidy)}`],
          },
          {
            title: 'Complete WBSEDCL Bill Summary',
            headers: ['Bill Component', 'Calculation Basis', 'Amount (₹)'],
            rows: [
              ['Energy Charge', `${formatNum(units, 0)} kWh across slabs`, formatINR(energyCharge)],
              ['Fixed / Demand Charge', `${loadKva} kVA × ₹30 × ${months} mo`, formatINR(fixedCharge)],
              ['Meter Rent', `₹10 × ${months} mo`, formatINR(meterRent)],
              ['MVCA Charge', `${formatNum(units, 0)} u × ₹${mvcaRate.toFixed(2)}`, formatINR(mvcaCharge)],
              ['Govt. Subsidy', subsidyEligible ? `Applied (≤${maxSubsidyUnits} u)` : 'Nil (>300 u/mo or off)', `- ${formatINR(govtSubsidy)}`],
              ['Electricity Duty (10%)', units > maxSubsidyUnits ? `10% on Energy + MVCA` : 'Nil (≤300 u/mo)', formatINR(duty)],
              ['Timely / Online Rebate (2%)', applyRebate ? '2% on Energy Charge' : 'Not Applied', `- ${formatINR(rebate)}`],
            ],
            footerRow: ['Estimated Net Payable Bill', category, formatINR(netPayable, 0)],
          },
        ],
        highlights: [
          'This is an approximate estimate based on WBERC tariff slabs. Actual WBSEDCL bills may vary due to arrears, LPSC, or slab adjustments.',
          'Subsidy Rule: If total consumption exceeds 300 units/month (900 units/quarter), Govt. subsidy is withdrawn and 10% Electricity Duty applies.',
        ],
      };
    },
  },
  {
    id: 'water',
    number: '23',
    cat: 'Bills & Utilities',
    name: 'Water Bill Calculator',
    desc: 'Municipal / Society-র পানির বিল (Kilolitre / Litre), Fixed Meter Charge ও Sewerage charge হিসাব করুন।',
    fields: [
      {
        id: 'type',
        label: 'Connection Type',
        type: 'select',
        defaultValue: 'Domestic Municipal',
        options: ['Domestic Municipal', 'Commercial / Shop', 'Apartment / Society'],
      },
      { id: 'kl', label: 'Water Consumed (Kilolitres / KL)', type: 'number', defaultValue: 22, min: 0, step: '0.5', hint: '1 KL = 1,000 Litres' },
      { id: 'fixedCharge', label: 'Fixed Monthly Meter Charge (₹)', type: 'number', defaultValue: 75, min: 0 },
      { id: 'seweragePct', label: 'Sewerage / Maintenance Charge (%)', type: 'number', defaultValue: 20, min: 0, max: 100 },
      { id: 'lateFee', label: 'Arrears / Late Fee (₹)', type: 'number', defaultValue: 0, min: 0 },
    ],
    calc: (v) => {
      const type = str(v, 'type');
      const kl = num(v, 'kl');
      const fixedCharge = num(v, 'fixedCharge');
      const seweragePct = num(v, 'seweragePct');
      const lateFee = num(v, 'lateFee');

      const slabs =
        type === 'Domestic Municipal'
          ? [
              { limit: 10, rate: 5, label: '0 – 10 KL (Basic Slab)' },
              { limit: 15, rate: 10, label: '10 – 25 KL (Mid Slab)' },
              { limit: 25, rate: 18, label: '25 – 50 KL (High Slab)' },
              { limit: Infinity, rate: 28, label: 'Above 50 KL' },
            ]
          : type === 'Commercial / Shop'
          ? [
              { limit: 15, rate: 20, label: '0 – 15 KL (Commercial Base)' },
              { limit: 35, rate: 35, label: '15 – 50 KL (Commercial Mid)' },
              { limit: Infinity, rate: 50, label: 'Above 50 KL' },
            ]
          : [
              { limit: 20, rate: 12, label: '0 – 20 KL (Society Base)' },
              { limit: Infinity, rate: 22, label: 'Above 20 KL' },
            ];

      let rem = kl;
      let usageCharge = 0;
      const slabRows: string[][] = [];
      for (const s of slabs) {
        if (rem <= 0) break;
        const used = Math.min(rem, s.limit);
        const amt = used * s.rate;
        usageCharge += amt;
        slabRows.push([s.label, `${formatNum(used, 2)} KL`, `₹${s.rate}/KL`, formatINR(amt)]);
        rem -= used;
      }

      const sewerageCharge = (usageCharge * seweragePct) / 100;
      const totalBill = usageCharge + fixedCharge + sewerageCharge + lateFee;
      const totalLitres = kl * 1000;

      return {
        metrics: [
          { label: 'Total Water Bill Payable', value: formatINR(totalBill), tone: 'primary' },
          { label: 'Water Usage Charge', value: formatINR(usageCharge) },
          { label: 'Total Volume Used', value: `${formatNum(totalLitres, 0)} Litres` },
          { label: 'Sewerage & Fixed Charges', value: formatINR(sewerageCharge + fixedCharge) },
        ],
        formula: 'Total Bill = Slab Usage Charge + Fixed Meter Charge + Sewerage/Maintenance % + Late Fee (1 KL = 1,000 Litres).',
        breakdown: [
          {
            title: 'Water Usage Slab Breakdown',
            headers: ['Usage Slab', 'Volume (KL)', 'Rate / KL', 'Amount (₹)'],
            rows: slabRows.length > 0 ? slabRows : [['0 KL Used', '0 KL', '₹0/KL', formatINR(0)]],
            footerRow: ['Total Consumption Charge', `${formatNum(kl, 2)} KL (${formatNum(totalLitres, 0)} L)`, '—', formatINR(usageCharge)],
          },
          {
            title: 'Itemised Water Bill Summary',
            headers: ['Particulars', 'Details', 'Amount (₹)'],
            rows: [
              ['Water Consumption Charge', `${formatNum(kl, 2)} KL`, formatINR(usageCharge)],
              ['Fixed Meter / Service Charge', type, formatINR(fixedCharge)],
              ['Sewerage / Maintenance', `${seweragePct}% of usage`, formatINR(sewerageCharge)],
              ['Arrears / Late Fee', 'Optional', formatINR(lateFee)],
            ],
            footerRow: ['Net Water Bill Payable', '—', formatINR(totalBill)],
          },
        ],
      };
    },
  },
  {
    id: 'fuel',
    number: '24',
    cat: 'Travel & Expense',
    name: 'Fuel & Travel Expense',
    desc: 'দূরত্ব, মাইলেজ, জ্বালানির দাম, টোল-পার্কিং এবং যাত্রী সংখ্যা দিয়ে ভ্রমণের মোট ও জনপ্রতি খরচ হিসাব করুন।',
    fields: [
      { id: 'route', label: 'Trip Route / Purpose', type: 'text', defaultValue: 'Raiganj – Siliguri Field Trip' },
      { id: 'distance', label: 'One-Way Distance (km)', type: 'number', defaultValue: 165, min: 0, step: '0.5' },
      { id: 'tripType', label: 'Trip Type', type: 'select', defaultValue: 'Round Trip (2×)', options: ['One Way (1×)', 'Round Trip (2×)'] },
      { id: 'fuelType', label: 'Fuel / Energy Type', type: 'select', defaultValue: 'Petrol', options: ['Petrol', 'Diesel', 'CNG (kg)', 'Electric (kWh)'] },
      { id: 'mileage', label: 'Vehicle Mileage (km / unit)', type: 'number', defaultValue: 18, min: 0.1, step: '0.5' },
      { id: 'fuelPrice', label: 'Fuel Price (₹ / Litre or Unit)', type: 'number', defaultValue: 106, min: 0, step: '0.1' },
      { id: 'toll', label: 'Toll & Parking (₹)', type: 'number', defaultValue: 240, min: 0 },
      { id: 'other', label: 'Driver / Food / Misc (₹)', type: 'number', defaultValue: 300, min: 0 },
      { id: 'passengers', label: 'Passengers (Split Count)', type: 'number', defaultValue: 2, min: 1, step: '1' },
    ],
    calc: (v) => {
      const route = str(v, 'route').trim() || 'Travel Trip';
      const dist = num(v, 'distance');
      const isRound = str(v, 'tripType').startsWith('Round');
      const fuelType = str(v, 'fuelType');
      const mileage = num(v, 'mileage');
      const fuelPrice = num(v, 'fuelPrice');
      const toll = num(v, 'toll');
      const other = num(v, 'other');
      const passengers = Math.max(1, Math.round(num(v, 'passengers')));

      if (mileage <= 0) throw new Error('Vehicle Mileage অবশ্যই শূন্যের বেশি হতে হবে।');

      const totalDist = isRound ? dist * 2 : dist;
      const fuelNeeded = totalDist / mileage;
      const fuelCost = fuelNeeded * fuelPrice;
      const totalExpense = fuelCost + toll + other;
      const costPerKm = totalDist > 0 ? totalExpense / totalDist : 0;
      const perPerson = totalExpense / passengers;

      const unitName = fuelType.includes('CNG') ? 'kg' : fuelType.includes('Electric') ? 'kWh' : 'L';

      return {
        metrics: [
          { label: 'Total Travel Expense', value: formatINR(totalExpense), tone: 'primary' },
          { label: `Fuel Cost (${fuelNeeded.toFixed(2)} ${unitName})`, value: formatINR(fuelCost), tone: 'warning' },
          { label: `Cost / Person (${passengers})`, value: formatINR(perPerson), tone: 'success' },
          { label: 'Total Distance', value: `${formatNum(totalDist, 1)} km` },
          { label: 'Total Cost / km', value: `${formatINR(costPerKm)} / km` },
        ],
        formula: `Total Distance = ${isRound ? '2 × ' : ''}${dist} km; Fuel = Distance ÷ Mileage; Split across ${passengers} passenger(s).`,
        breakdown: [
          {
            title: `Travel Expense Sheet — ${route}`,
            headers: ['Expense Head', 'Calculation Basis', 'Amount (₹)'],
            rows: [
              [`${fuelType} Cost`, `${fuelNeeded.toFixed(2)} ${unitName} @ ₹${fuelPrice}/${unitName}`, formatINR(fuelCost)],
              ['Toll & Parking', 'Trip tolls & parking fees', formatINR(toll)],
              ['Driver / Food / Misc', 'Additional trip allowance', formatINR(other)],
            ],
            footerRow: [`Grand Total (${formatNum(totalDist, 1)} km)`, `${formatINR(perPerson)} / person`, formatINR(totalExpense)],
          },
        ],
      };
    },
  },
  {
    id: 'budget',
    number: '25',
    cat: 'Personal Finance',
    name: 'Household Budget Calculator',
    desc: 'পরিবারের মাসিক আয়, সংসারের সব খরচ, সঞ্চয় এবং 50/30/20 Needs-Wants-Savings বিশ্লেষণ তৈরি করুন।',
    fields: [
      { id: 'monthLabel', label: 'Budget Month / Family Name', type: 'text', defaultValue: 'Monthly Family Budget' },
      { id: 'salaryIncome', label: 'Primary Monthly Income (₹)', type: 'number', defaultValue: 35000, min: 0 },
      { id: 'otherIncome', label: 'Secondary / Business Income (₹)', type: 'number', defaultValue: 8000, min: 0 },
      { id: 'housing', label: 'House Rent / Home EMI (₹)', type: 'number', defaultValue: 7500, min: 0 },
      { id: 'utilities', label: 'Electricity, Water, Gas & Internet (₹)', type: 'number', defaultValue: 2800, min: 0 },
      { id: 'groceries', label: 'Groceries, Ration & Milk (₹)', type: 'number', defaultValue: 9500, min: 0 },
      { id: 'transport', label: 'Transport & Fuel (₹)', type: 'number', defaultValue: 3000, min: 0 },
      { id: 'education', label: 'Education & Tuition (₹)', type: 'number', defaultValue: 3500, min: 0 },
      { id: 'medical', label: 'Medical & Healthcare (₹)', type: 'number', defaultValue: 2000, min: 0 },
      { id: 'emiInsurance', label: 'Other EMIs & Insurance (₹)', type: 'number', defaultValue: 2500, min: 0 },
      { id: 'lifestyle', label: 'Shopping, Dining & Misc (₹)', type: 'number', defaultValue: 3200, min: 0 },
      { id: 'targetSavings', label: 'Planned Savings / SIP / RD (₹)', type: 'number', defaultValue: 6000, min: 0 },
    ],
    calc: (v) => {
      const monthLabel = str(v, 'monthLabel').trim() || 'Monthly Family Budget';
      const primaryInc = num(v, 'salaryIncome');
      const otherInc = num(v, 'otherIncome');
      const totalIncome = primaryInc + otherInc;

      const housing = num(v, 'housing');
      const utilities = num(v, 'utilities');
      const groceries = num(v, 'groceries');
      const transport = num(v, 'transport');
      const education = num(v, 'education');
      const medical = num(v, 'medical');
      const emiInsurance = num(v, 'emiInsurance');
      const lifestyle = num(v, 'lifestyle');
      const targetSavings = num(v, 'targetSavings');

      const needsTotal = housing + utilities + groceries + transport + education + medical + emiInsurance;
      const wantsTotal = lifestyle;
      const totalExpenses = needsTotal + wantsTotal;
      const totalOutflowWithSavings = totalExpenses + targetSavings;
      const netSurplus = totalIncome - totalOutflowWithSavings;
      const actualSavingsCapacity = totalIncome - totalExpenses;
      const savingsRate = totalIncome > 0 ? (actualSavingsCapacity / totalIncome) * 100 : 0;

      const pct = (val: number) => (totalIncome > 0 ? `${((val / totalIncome) * 100).toFixed(1)}%` : '0.0%');

      return {
        metrics: [
          {
            label: netSurplus >= 0 ? 'Unallocated Cash Surplus' : 'Budget Deficit',
            value: formatINR(Math.abs(netSurplus)),
            tone: netSurplus >= 0 ? 'success' : 'danger',
          },
          { label: 'Total Monthly Income', value: formatINR(totalIncome), tone: 'primary' },
          { label: 'Total Living Expenses', value: formatINR(totalExpenses), tone: 'warning' },
          { label: 'Potential Savings Rate', value: `${savingsRate.toFixed(1)}% (${formatINR(actualSavingsCapacity)})` },
        ],
        formula:
          '50/30/20 Benchmark: Aim for ≤50% Needs, ≤30% Wants, and ≥20% Savings & Debt Reduction.',
        breakdown: [
          {
            title: `${monthLabel} — Itemised Expense & Income Sheet`,
            headers: ['Category / Head', 'Group', 'Amount (₹)', '% of Income'],
            rows: [
              ['Primary Monthly Income', 'Income (+)', formatINR(primaryInc), pct(primaryInc)],
              ['Secondary / Business Income', 'Income (+)', formatINR(otherInc), pct(otherInc)],
              ['House Rent / Home EMI', 'Needs', formatINR(housing), pct(housing)],
              ['Electricity, Water, Gas & Net', 'Needs', formatINR(utilities), pct(utilities)],
              ['Groceries, Ration & Milk', 'Needs', formatINR(groceries), pct(groceries)],
              ['Transport & Fuel', 'Needs', formatINR(transport), pct(transport)],
              ['Education & Tuition', 'Needs', formatINR(education), pct(education)],
              ['Medical & Healthcare', 'Needs', formatINR(medical), pct(medical)],
              ['Other EMIs & Insurance', 'Needs', formatINR(emiInsurance), pct(emiInsurance)],
              ['Shopping, Dining & Misc', 'Wants', formatINR(lifestyle), pct(lifestyle)],
              ['Planned Savings / SIP / RD', 'Savings', formatINR(targetSavings), pct(targetSavings)],
            ],
            footerRow: [
              netSurplus >= 0 ? 'Remaining Surplus' : 'Budget Deficit',
              'Balance',
              formatINR(netSurplus),
              pct(netSurplus),
            ],
          },
          {
            title: '50 / 30 / 20 Budget Rule Check',
            headers: ['Bucket', 'Your Actual', '% of Income', 'Recommended Benchmark'],
            rows: [
              ['Essential Needs', formatINR(needsTotal), pct(needsTotal), '≤ 50.0%'],
              ['Lifestyle Wants', formatINR(wantsTotal), pct(wantsTotal), '≤ 30.0%'],
              ['Savings + Surplus', formatINR(actualSavingsCapacity), `${savingsRate.toFixed(1)}%`, '≥ 20.0%'],
            ],
          },
        ],
      };
    },
  },
  {
    id: 'personal-loan',
    number: '26',
    cat: 'Banking & Loan',
    name: 'Personal Loan Calculator',
    desc: 'Personal Loan EMI, সুদ, Processing Fee + 18% GST এবং Net Disbursed Amount হিসাব করুন।',
    fields: [
      { id: 'principal', label: 'Loan Amount (₹)', type: 'number', defaultValue: 300000, min: 1000 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 13.5, min: 0, step: '0.1' },
      { id: 'months', label: 'Tenure (Months)', type: 'number', defaultValue: 36, min: 1, step: '1' },
      { id: 'procFeePct', label: 'Processing Fee (%)', type: 'number', defaultValue: 1.5, min: 0, max: 10, step: '0.1' },
    ],
    calc: (v) => {
      const p = num(v, 'principal');
      const annualRate = num(v, 'rate');
      const n = Math.round(num(v, 'months'));
      const procPct = num(v, 'procFeePct');
      if (n <= 0) throw new Error('Tenure অবশ্যই ১ মাস বা তার বেশি হতে হবে।');

      const r = annualRate / 1200;
      const emi = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalRepay = emi * n;
      const totalInterest = totalRepay - p;
      const procFee = (p * procPct) / 100;
      const procGst = procFee * 0.18;
      const totalFee = procFee + procGst;
      const netDisbursed = Math.max(0, p - totalFee);

      let bal = p;
      const rows: string[][] = [];
      const yearly = n > 24;
      let yrP = 0;
      let yrI = 0;
      for (let m = 1; m <= n; m++) {
        const iM = bal * r;
        const pM = Math.min(bal, emi - iM);
        bal = Math.max(0, bal - pM);
        yrP += pM;
        yrI += iM;
        if (!yearly) {
          rows.push([`Month ${m}`, formatINR(emi), formatINR(pM), formatINR(iM), formatINR(bal)]);
        } else if (m % 12 === 0 || m === n) {
          rows.push([`Year ${Math.ceil(m / 12)}`, formatINR(yrP + yrI), formatINR(yrP), formatINR(yrI), formatINR(bal)]);
          yrP = 0;
          yrI = 0;
        }
      }

      return {
        metrics: [
          { label: 'Monthly EMI', value: formatINR(emi), tone: 'primary' },
          { label: 'Total Interest', value: formatINR(totalInterest), tone: 'warning' },
          { label: 'Net Disbursed (After Fee + GST)', value: formatINR(netDisbursed), tone: 'success' },
          { label: 'Processing Fee + 18% GST', value: formatINR(totalFee) },
          { label: 'Total Repayment (P + I)', value: formatINR(totalRepay) },
        ],
        formula: 'Reducing-balance EMI with upfront Processing Fee + 18% GST deducted from disbursement.',
        breakdown: [
          {
            title: yearly ? 'Year-wise Repayment Schedule' : 'Month-wise Repayment Schedule',
            headers: ['Period', 'Total Paid', 'Principal', 'Interest', 'Closing Balance'],
            rows,
            footerRow: ['Total', formatINR(totalRepay), formatINR(p), formatINR(totalInterest), formatINR(0)],
          },
        ],
      };
    },
  },
  {
    id: 'home-loan',
    number: '27',
    cat: 'Banking & Loan',
    name: 'Home Loan Calculator',
    desc: 'বাড়ি/ফ্ল্যাটের দাম, Down Payment, LTV % এবং দীর্ঘমেয়াদী Home Loan EMI ও Amortization Schedule দেখুন।',
    fields: [
      { id: 'propertyPrice', label: 'Property / Home Value (₹)', type: 'number', defaultValue: 4000000, min: 0 },
      { id: 'downPayment', label: 'Down Payment (₹)', type: 'number', defaultValue: 800000, min: 0 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 8.6, min: 0, step: '0.05' },
      { id: 'years', label: 'Loan Tenure (Years)', type: 'number', defaultValue: 20, min: 1, max: 35, step: '1' },
      { id: 'procFee', label: 'Processing / Legal Fee (₹)', type: 'number', defaultValue: 10000, min: 0 },
    ],
    calc: (v) => {
      const price = num(v, 'propertyPrice');
      const down = num(v, 'downPayment');
      const annualRate = num(v, 'rate');
      const years = Math.round(num(v, 'years'));
      const procFee = num(v, 'procFee');

      const loanAmt = Math.max(0, price - down);
      if (loanAmt <= 0) throw new Error('Property Value অবশ্যই Down Payment-এর চেয়ে বেশি হতে হবে।');
      const n = years * 12;
      const r = annualRate / 1200;
      const emi = r === 0 ? loanAmt / n : (loanAmt * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalRepay = emi * n;
      const totalInterest = totalRepay - loanAmt;
      const ltv = price > 0 ? (loanAmt / price) * 100 : 0;

      let bal = loanAmt;
      const rows: string[][] = [];
      let yrP = 0;
      let yrI = 0;
      for (let m = 1; m <= n; m++) {
        const iM = bal * r;
        const pM = Math.min(bal, emi - iM);
        bal = Math.max(0, bal - pM);
        yrP += pM;
        yrI += iM;
        if (m % 12 === 0 || m === n) {
          rows.push([`Year ${Math.ceil(m / 12)}`, formatINR(yrP + yrI), formatINR(yrP), formatINR(yrI), formatINR(bal)]);
          yrP = 0;
          yrI = 0;
        }
      }

      return {
        metrics: [
          { label: 'Monthly Home Loan EMI', value: formatINR(emi), tone: 'primary' },
          { label: 'Sanctioned Loan Amount', value: formatINR(loanAmt), subtext: `LTV: ${ltv.toFixed(1)}%` },
          { label: 'Total Interest Payable', value: formatINR(totalInterest), tone: 'warning' },
          { label: 'Total Outlay (Down + Loan + Int + Fee)', value: formatINR(down + totalRepay + procFee) },
        ],
        formula: 'Loan Amount = Property Value − Down Payment; EMI calculated on monthly reducing balance.',
        breakdown: [
          {
            title: 'Year-wise Home Loan Amortization Schedule',
            headers: ['Year', 'Annual EMI Paid', 'Principal Repaid', 'Interest Paid', 'Closing Balance'],
            rows,
            footerRow: [`${years} Years Total`, formatINR(totalRepay), formatINR(loanAmt), formatINR(totalInterest), formatINR(0)],
          },
        ],
      };
    },
  },
  {
    id: 'car-loan',
    number: '28',
    cat: 'Banking & Loan',
    name: 'Car Loan Calculator',
    desc: 'গাড়ির On-Road দাম, Down Payment, সুদের হার ও মেয়াদ দিয়ে Car Loan EMI ও মোট খরচ হিসাব করুন।',
    fields: [
      { id: 'carPrice', label: 'On-Road Car Price (₹)', type: 'number', defaultValue: 950000, min: 0 },
      { id: 'downPayment', label: 'Down Payment (₹)', type: 'number', defaultValue: 200000, min: 0 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 9.2, min: 0, step: '0.1' },
      { id: 'years', label: 'Tenure (Years)', type: 'number', defaultValue: 5, min: 1, max: 10, step: '1' },
      { id: 'procFee', label: 'Processing / Doc Fee (₹)', type: 'number', defaultValue: 5000, min: 0 },
    ],
    calc: (v) => {
      const price = num(v, 'carPrice');
      const down = num(v, 'downPayment');
      const annualRate = num(v, 'rate');
      const years = Math.round(num(v, 'years'));
      const procFee = num(v, 'procFee');

      const loanAmt = Math.max(0, price - down);
      if (loanAmt <= 0) throw new Error('Car Price অবশ্যই Down Payment-এর চেয়ে বেশি হতে হবে।');
      const n = years * 12;
      const r = annualRate / 1200;
      const emi = r === 0 ? loanAmt / n : (loanAmt * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalRepay = emi * n;
      const totalInterest = totalRepay - loanAmt;

      let bal = loanAmt;
      const rows: string[][] = [];
      let yrP = 0;
      let yrI = 0;
      for (let m = 1; m <= n; m++) {
        const iM = bal * r;
        const pM = Math.min(bal, emi - iM);
        bal = Math.max(0, bal - pM);
        yrP += pM;
        yrI += iM;
        if (m % 12 === 0 || m === n) {
          rows.push([`Year ${Math.ceil(m / 12)}`, formatINR(yrP + yrI), formatINR(yrP), formatINR(yrI), formatINR(bal)]);
          yrP = 0;
          yrI = 0;
        }
      }

      return {
        metrics: [
          { label: 'Monthly Car EMI', value: formatINR(emi), tone: 'primary' },
          { label: 'Loan Amount', value: formatINR(loanAmt) },
          { label: 'Total Interest', value: formatINR(totalInterest), tone: 'warning' },
          { label: 'Total Car Cost (incl. Down & Int.)', value: formatINR(down + totalRepay + procFee) },
        ],
        formula: 'Loan Amount = On-Road Price − Down Payment; monthly reducing-balance auto loan EMI.',
        breakdown: [
          {
            title: 'Year-wise Car Loan Repayment',
            headers: ['Year', 'Annual EMI', 'Principal', 'Interest', 'Closing Balance'],
            rows,
            footerRow: ['Total', formatINR(totalRepay), formatINR(loanAmt), formatINR(totalInterest), formatINR(0)],
          },
        ],
      };
    },
  },
  {
    id: 'bike-loan',
    number: '29',
    cat: 'Banking & Loan',
    name: 'Bike Loan Calculator',
    desc: 'বাইক বা স্কুটারের On-Road মূল্য, Down Payment ও মাসিক কিস্তি হিসাব করুন।',
    fields: [
      { id: 'bikePrice', label: 'On-Road Bike Price (₹)', type: 'number', defaultValue: 135000, min: 0 },
      { id: 'downPayment', label: 'Down Payment (₹)', type: 'number', defaultValue: 35000, min: 0 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 12.5, min: 0, step: '0.1' },
      { id: 'months', label: 'Tenure (Months)', type: 'number', defaultValue: 24, min: 3, max: 60, step: '1' },
      { id: 'procFee', label: 'Documentation / Hypothecation Fee (₹)', type: 'number', defaultValue: 2000, min: 0 },
    ],
    calc: (v) => {
      const price = num(v, 'bikePrice');
      const down = num(v, 'downPayment');
      const annualRate = num(v, 'rate');
      const n = Math.round(num(v, 'months'));
      const procFee = num(v, 'procFee');

      const loanAmt = Math.max(0, price - down);
      if (loanAmt <= 0) throw new Error('Bike Price অবশ্যই Down Payment-এর চেয়ে বেশি হতে হবে।');
      const r = annualRate / 1200;
      const emi = r === 0 ? loanAmt / n : (loanAmt * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalRepay = emi * n;
      const totalInterest = totalRepay - loanAmt;

      let bal = loanAmt;
      const rows: string[][] = [];
      for (let m = 1; m <= n; m++) {
        const iM = bal * r;
        const pM = Math.min(bal, emi - iM);
        bal = Math.max(0, bal - pM);
        if (n <= 24 || m % 3 === 0 || m === n) {
          rows.push([`Month ${m}`, formatINR(emi), formatINR(pM), formatINR(iM), formatINR(bal)]);
        }
      }

      return {
        metrics: [
          { label: 'Monthly Bike EMI', value: formatINR(emi), tone: 'primary' },
          { label: 'Loan Amount', value: formatINR(loanAmt) },
          { label: 'Total Interest', value: formatINR(totalInterest), tone: 'warning' },
          { label: 'Total Cost Paid', value: formatINR(down + totalRepay + procFee) },
        ],
        formula: 'Two-Wheeler Reducing Balance EMI = (Price − Down Payment) × r × (1+r)^n ÷ ((1+r)^n − 1).',
        breakdown: [
          {
            title: 'Bike Loan Repayment Schedule',
            headers: ['Period', 'EMI', 'Principal', 'Interest', 'Closing Balance'],
            rows,
            footerRow: [`${n} Months`, formatINR(totalRepay), formatINR(loanAmt), formatINR(totalInterest), formatINR(0)],
          },
        ],
      };
    },
  },
  {
    id: 'ppf',
    number: '30',
    cat: 'Pension & Government',
    name: 'Public Provident Fund (PPF)',
    desc: '১৫ বছর (বা বর্ধিত ২০/২৫/৩০ বছর) মেয়াদে করমুক্ত PPF maturity ও বছরভিত্তিক পাসবুক হিসাব দেখুন।',
    fields: [
      { id: 'annualDeposit', label: 'Annual PPF Deposit (₹500 – ₹1,50,000)', type: 'number', defaultValue: 100000, min: 500, max: 150000 },
      { id: 'rate', label: 'PPF Interest Rate (%)', type: 'number', defaultValue: 7.1, min: 0, step: '0.1' },
      {
        id: 'years',
        label: 'Account Duration (Years)',
        type: 'select',
        defaultValue: '15 Years (Standard)',
        options: ['15 Years (Standard)', '20 Years (+1 Block)', '25 Years (+2 Blocks)', '30 Years (+3 Blocks)'],
      },
    ],
    calc: (v) => {
      const annual = num(v, 'annualDeposit');
      const rate = num(v, 'rate');
      const years = parseInt(str(v, 'years'), 10) || 15;
      if (annual < 500 || annual > 150000) {
        throw new Error('PPF-তে বার্ষিক জমা ₹500 থেকে ₹1,50,000-এর মধ্যে হতে হবে।');
      }

      let bal = 0;
      const rows: string[][] = [];
      for (let y = 1; y <= years; y++) {
        const open = bal;
        bal += annual;
        const interest = (bal * rate) / 100;
        bal += interest;
        rows.push([`Year ${y}`, formatINR(open), formatINR(annual), formatINR(interest), formatINR(bal)]);
      }
      const totalInvested = annual * years;
      const totalInterest = bal - totalInvested;

      return {
        metrics: [
          { label: `Tax-Free Maturity (${years} Yrs)`, value: formatINR(bal), tone: 'primary' },
          { label: 'Total Invested', value: formatINR(totalInvested) },
          { label: 'Total Interest Earned', value: formatINR(totalInterest), tone: 'success' },
        ],
        formula:
          'Assumes deposit is made before the 5th of April each financial year; interest compounds annually (EEE Tax-Exempt).',
        breakdown: [
          {
            title: 'Year-by-Year PPF Passbook Schedule',
            headers: ['Year', 'Opening Balance', 'Annual Deposit', 'Interest Credited', 'Closing Balance'],
            rows,
            footerRow: [`End of Year ${years}`, '—', formatINR(totalInvested), formatINR(totalInterest), formatINR(bal)],
          },
        ],
      };
    },
  },
  {
    id: 'simple-interest',
    number: '31',
    cat: 'Banking & Deposit',
    name: 'Simple Interest Calculator',
    desc: 'বছর, মাস বা দিনের হিসেবে সরল সুদ (Simple Interest) এবং মোট পরিশোধ হিসাব করুন।',
    fields: [
      { id: 'principal', label: 'Principal Amount (₹)', type: 'number', defaultValue: 50000, min: 0 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 9, min: 0, step: '0.1' },
      { id: 'duration', label: 'Time Period', type: 'number', defaultValue: 2, min: 0, step: 'any' },
      { id: 'unit', label: 'Duration Unit', type: 'select', defaultValue: 'Years', options: ['Years', 'Months', 'Days'] },
    ],
    calc: (v) => {
      const p = num(v, 'principal');
      const r = num(v, 'rate');
      const dur = num(v, 'duration');
      const unit = str(v, 'unit');

      const years = unit === 'Months' ? dur / 12 : unit === 'Days' ? dur / 365 : dur;
      const interest = (p * r * years) / 100;
      const total = p + interest;
      const monthlyRateAmt = (p * r) / 100 / 12;

      return {
        metrics: [
          { label: 'Simple Interest', value: formatINR(interest), tone: 'primary' },
          { label: 'Total Maturity / Payable', value: formatINR(total), tone: 'success' },
          { label: 'Monthly Interest Equivalent', value: `${formatINR(monthlyRateAmt)} / mo` },
        ],
        formula: `SI = (P × R × T) ÷ 100, where T = ${years.toFixed(4)} years (${dur} ${unit}).`,
        breakdown: [
          {
            title: 'Simple Interest Breakdown',
            headers: ['Particulars', 'Value'],
            rows: [
              ['Principal Amount', formatINR(p)],
              ['Annual Interest Rate', `${r}% p.a.`],
              ['Converted Tenure', `${years.toFixed(4)} Years (${dur} ${unit})`],
              ['Monthly Interest', formatINR(monthlyRateAmt)],
              ['Total Simple Interest', formatINR(interest)],
            ],
            footerRow: ['Total Amount (Principal + SI)', formatINR(total)],
          },
        ],
      };
    },
  },
  {
    id: 'compound-interest',
    number: '32',
    cat: 'Banking & Deposit',
    name: 'Compound Interest Calculator',
    desc: 'Yearly, Half-Yearly, Quarterly বা Monthly চক্রবৃদ্ধি সুদ এবং Effective Annual Yield হিসাব করুন।',
    fields: [
      { id: 'principal', label: 'Principal Amount (₹)', type: 'number', defaultValue: 100000, min: 0 },
      { id: 'rate', label: 'Annual Interest Rate (%)', type: 'number', defaultValue: 8.5, min: 0, step: '0.1' },
      { id: 'years', label: 'Time Period (Years)', type: 'number', defaultValue: 5, min: 0.25, step: '0.25' },
      {
        id: 'compounding',
        label: 'Compounding Frequency',
        type: 'select',
        defaultValue: 'Quarterly (4× / yr)',
        options: ['Yearly (1× / yr)', 'Half-Yearly (2× / yr)', 'Quarterly (4× / yr)', 'Monthly (12× / yr)'],
      },
    ],
    calc: (v) => {
      const p = num(v, 'principal');
      const r = num(v, 'rate');
      const years = num(v, 'years');
      const comp = str(v, 'compounding');

      const n = comp.includes('12') ? 12 : comp.includes('4') ? 4 : comp.includes('2') ? 2 : 1;
      const amount = p * Math.pow(1 + r / 100 / n, n * years);
      const interest = amount - p;
      const effectiveYield = (Math.pow(1 + r / 100 / n, n) - 1) * 100;

      const wholeYears = Math.max(1, Math.ceil(years));
      const rows: string[][] = [];
      let prev = p;
      for (let y = 1; y <= wholeYears; y++) {
        const t = Math.min(y, years);
        const bal = p * Math.pow(1 + r / 100 / n, n * t);
        rows.push([
          t < y ? `Year ${y} (${t.toFixed(2)} yr)` : `Year ${y}`,
          formatINR(prev),
          formatINR(bal - prev),
          formatINR(bal),
        ]);
        prev = bal;
      }

      return {
        metrics: [
          { label: 'Maturity Amount', value: formatINR(amount), tone: 'primary' },
          { label: 'Compound Interest Earned', value: formatINR(interest), tone: 'success' },
          { label: 'Effective Annual Yield', value: `${effectiveYield.toFixed(2)}% p.a.` },
        ],
        formula: `A = P × (1 + r/n)^(n×t) with n = ${n} compounding periods/year.`,
        breakdown: [
          {
            title: 'Year-by-Year Compound Growth',
            headers: ['Year', 'Opening Balance', 'Interest Added', 'Closing Balance'],
            rows,
            footerRow: ['Final Maturity', formatINR(p), formatINR(interest), formatINR(amount)],
          },
        ],
      };
    },
  },
  {
    id: 'income-tax',
    number: '33',
    cat: 'Tax & Business',
    name: 'Income Tax Calculator (India)',
    desc: 'FY 2025-26 ও FY 2026-27 অনুযায়ী New Tax Regime (₹12L Rebate) বনাম Old Tax Regime (80C/80D/HRA) তুলনা ও Slab হিসাব করুন।',
    fields: [
      {
        id: 'fy',
        label: 'Financial Year',
        type: 'select',
        defaultValue: 'FY 2026-27',
        options: ['FY 2026-27', 'FY 2025-26'],
      },
      {
        id: 'taxpayerType',
        label: 'Employment Type',
        type: 'select',
        defaultValue: 'Salaried',
        options: ['Salaried', 'Self-Employed / Business'],
      },
      {
        id: 'ageGroup',
        label: 'Age Category',
        type: 'select',
        defaultValue: 'Below 60 Years',
        options: ['Below 60 Years', 'Senior Citizen (60–79)', 'Super Senior (80+)'],
      },
      { id: 'grossIncome', label: 'Gross Annual Income (₹)', type: 'number', defaultValue: 1500000, min: 0 },
      { id: 'deduction80C', label: 'Section 80C (Max ₹1,50,000)', type: 'number', defaultValue: 150000, min: 0 },
      { id: 'deduction80D', label: 'Section 80D (Mediclaim ₹)', type: 'number', defaultValue: 25000, min: 0 },
      { id: 'otherDeductions', label: 'HRA / Home Loan Interest / Other (₹)', type: 'number', defaultValue: 0, min: 0 },
    ],
    calc: (v) => {
      const fy = str(v, 'fy') || 'FY 2026-27';
      const taxpayer = str(v, 'taxpayerType');
      const ageGroup = str(v, 'ageGroup');
      const gross = num(v, 'grossIncome');
      const raw80C = num(v, 'deduction80C');
      const ded80D = num(v, 'deduction80D');
      const otherDed = num(v, 'otherDeductions');

      const isSalaried = taxpayer === 'Salaried';
      const stdDedNew = isSalaried ? 75000 : 0;
      const taxableNew = Math.max(0, gross - stdDedNew);

      // New Regime (FY 2025-26 & 2026-27)
      const newSlabs = [
        { min: 0, max: 400000, rate: 0, label: '₹0 – ₹4,00,000' },
        { min: 400000, max: 800000, rate: 0.05, label: '₹4,00,001 – ₹8,00,000' },
        { min: 800000, max: 1200000, rate: 0.1, label: '₹8,00,001 – ₹12,00,000' },
        { min: 1200000, max: 1600000, rate: 0.15, label: '₹12,00,001 – ₹16,00,000' },
        { min: 1600000, max: 2000000, rate: 0.2, label: '₹16,00,001 – ₹20,00,000' },
        { min: 2000000, max: 2400000, rate: 0.25, label: '₹20,00,001 – ₹24,00,000' },
        { min: 2400000, max: Infinity, rate: 0.3, label: 'Above ₹24,00,000' },
      ];

      let rawTaxNew = 0;
      const newSlabRows: string[][] = [];
      for (const s of newSlabs) {
        const taxableInSlab = Math.max(0, Math.min(taxableNew, s.max) - s.min);
        const taxInSlab = taxableInSlab * s.rate;
        rawTaxNew += taxInSlab;
        if (taxableInSlab > 0 || s.min === 0) {
          newSlabRows.push([s.label, `${(s.rate * 100).toFixed(0)}%`, formatINR(taxableInSlab), formatINR(taxInSlab)]);
        }
      }

      let rebateNew = 0;
      let baseTaxNew = rawTaxNew;
      if (taxableNew <= 1200000) {
        rebateNew = rawTaxNew;
        baseTaxNew = 0;
      } else {
        const excessOver12L = taxableNew - 1200000;
        if (rawTaxNew > excessOver12L) {
          rebateNew = rawTaxNew - excessOver12L;
          baseTaxNew = excessOver12L;
        }
      }
      const cessNew = baseTaxNew * 0.04;
      const totalTaxNew = Math.round(baseTaxNew + cessNew);

      // Old Regime
      const stdDedOld = isSalaried ? 50000 : 0;
      const capped80C = Math.min(raw80C, 150000);
      const totalOldDed = stdDedOld + capped80C + ded80D + otherDed;
      const taxableOld = Math.max(0, gross - totalOldDed);

      const basicExemptionOld = ageGroup.includes('80+')
        ? 500000
        : ageGroup.includes('60')
          ? 300000
          : 250000;
      let rawTaxOld = 0;
      if (taxableOld > basicExemptionOld) {
        if (basicExemptionOld < 500000) {
          rawTaxOld += Math.max(0, Math.min(taxableOld, 500000) - basicExemptionOld) * 0.05;
        }
        rawTaxOld += Math.max(0, Math.min(taxableOld, 1000000) - 500000) * 0.2;
        rawTaxOld += Math.max(0, taxableOld - 1000000) * 0.3;
      }
      const rebateOld = taxableOld <= 500000 ? Math.min(rawTaxOld, 12500) : 0;
      const baseTaxOld = Math.max(0, rawTaxOld - rebateOld);
      const cessOld = baseTaxOld * 0.04;
      const totalTaxOld = Math.round(baseTaxOld + cessOld);

      const diff = Math.abs(totalTaxOld - totalTaxNew);
      const isNewBetter = totalTaxNew <= totalTaxOld;
      const better = isNewBetter
        ? `New Tax Regime (Saves ${formatINR(diff, 0)})`
        : `Old Tax Regime (Saves ${formatINR(diff, 0)})`;

      return {
        metrics: [
          { label: `Recommended (${fy})`, value: better, tone: 'success' },
          {
            label: 'New Regime Total Tax',
            value: formatINR(totalTaxNew, 0),
            tone: 'primary',
            subtext: `Taxable: ${formatINR(taxableNew, 0)} · Cess: ${formatINR(Math.round(cessNew), 0)}`,
          },
          {
            label: 'Old Regime Total Tax',
            value: formatINR(totalTaxOld, 0),
            tone: 'warning',
            subtext: `Taxable: ${formatINR(taxableOld, 0)} · Cess: ${formatINR(Math.round(cessOld), 0)}`,
          },
        ],
        formula: `${fy}: Includes Standard Deduction (₹75k New / ₹50k Old), Sec 87A Rebate (₹12L limit in New Regime with Marginal Relief; ₹5L in Old), and 4% Health & Education Cess.`,
        breakdown: [
          {
            title: `New Regime vs. Old Regime Comparison (${fy})`,
            headers: ['Particulars', 'New Tax Regime (Default)', 'Old Tax Regime'],
            rows: [
              ['Gross Annual Income', formatINR(gross, 0), formatINR(gross, 0)],
              ['Standard Deduction', formatINR(stdDedNew, 0), formatINR(stdDedOld, 0)],
              ['Section 80C (Capped ₹1.5L)', '₹0 (Not Applicable)', formatINR(capped80C, 0)],
              ['Section 80D + HRA / Home Loan', '₹0 (Not Applicable)', formatINR(ded80D + otherDed, 0)],
              ['Net Taxable Income', formatINR(taxableNew, 0), formatINR(taxableOld, 0)],
              ['Slab Tax (Before Sec 87A)', formatINR(Math.round(rawTaxNew), 0), formatINR(Math.round(rawTaxOld), 0)],
              ['Sec 87A Rebate / Marginal Relief', `- ${formatINR(Math.round(rebateNew), 0)}`, `- ${formatINR(Math.round(rebateOld), 0)}`],
              ['Base Income Tax (After Rebate)', formatINR(Math.round(baseTaxNew), 0), formatINR(Math.round(baseTaxOld), 0)],
              ['Health & Education Cess (4%)', formatINR(Math.round(cessNew), 0), formatINR(Math.round(cessOld), 0)],
            ],
            footerRow: ['Total Tax Payable', formatINR(totalTaxNew, 0), formatINR(totalTaxOld, 0)],
          },
          {
            title: `New Tax Regime Slab Breakdown (${fy})`,
            headers: ['Income Slab', 'Rate', 'Income in Slab', 'Tax (₹)'],
            rows: newSlabRows,
            footerRow: ['Total Slab Tax (Before 87A & Cess)', '—', formatINR(taxableNew, 0), formatINR(Math.round(rawTaxNew), 0)],
          },
        ],
        highlights: [
          'New Regime Sec 87A Rebate: Zero tax up to ₹12,00,000 net taxable income (₹12.75 Lakh gross for Salaried with ₹75,000 Standard Deduction), plus Marginal Relief just above ₹12L.',
          'Old Regime Extra Deductions: 80C capped at ₹1,50,000; 80D Mediclaim, HRA, and Home Loan Interest apply only under Old Regime.',
          'Surcharge for taxable income above ₹50 Lakh is not included in this base comparison.',
        ],
      };
    },
  },
  {
    id: 'salary',
    number: '34',
    cat: 'Personal Finance',
    name: 'Salary Calculator (CTC to In-Hand)',
    desc: 'Annual CTC থেকে মাসিক ও বাৎসরিক In-Hand Salary, Basic, HRA, PF, WB Professional Tax এবং TDS হিসাব করুন।',
    fields: [
      { id: 'ctc', label: 'Annual Cost to Company (CTC ₹)', type: 'number', defaultValue: 720000, min: 0 },
      { id: 'basicPct', label: 'Basic Salary (% of CTC)', type: 'number', defaultValue: 40, min: 10, max: 80, step: '1' },
      { id: 'hraPct', label: 'HRA (% of Basic)', type: 'number', defaultValue: 40, min: 0, max: 60, step: '1' },
      { id: 'pfPct', label: 'Employee & Employer PF (% of Basic)', type: 'number', defaultValue: 12, min: 0, max: 20, step: '1' },
      { id: 'ptMode', label: 'Professional Tax (Monthly)', type: 'select', defaultValue: 'West Bengal Slab (Auto)', options: ['West Bengal Slab (Auto)', '₹200 / Month (Standard)', '₹0 (Exempt)'] },
      { id: 'annualBonus', label: 'Annual Performance Bonus included in CTC (₹)', type: 'number', defaultValue: 0, min: 0 },
    ],
    calc: (v) => {
      const ctc = num(v, 'ctc');
      const basicPct = num(v, 'basicPct');
      const hraPct = num(v, 'hraPct');
      const pfPct = num(v, 'pfPct');
      const ptMode = str(v, 'ptMode');
      const annualBonus = num(v, 'annualBonus');

      const fixedCtc = Math.max(0, ctc - annualBonus);
      const basicAnnual = (fixedCtc * basicPct) / 100;
      const employerPfAnnual = (basicAnnual * pfPct) / 100;
      const employeePfAnnual = (basicAnnual * pfPct) / 100;
      const hraAnnual = (basicAnnual * hraPct) / 100;
      const grossAnnual = Math.max(0, ctc - employerPfAnnual);
      const specialAnnual = Math.max(0, grossAnnual - basicAnnual - hraAnnual - annualBonus);

      const monthlyGross = grossAnnual / 12;

      let monthlyPt = 0;
      if (ptMode === 'West Bengal Slab (Auto)') {
        if (monthlyGross > 40000) monthlyPt = 200;
        else if (monthlyGross > 25000) monthlyPt = 150;
        else if (monthlyGross > 15000) monthlyPt = 130;
        else if (monthlyGross > 10000) monthlyPt = 110;
        else monthlyPt = 0;
      } else if (ptMode.includes('200')) {
        monthlyPt = 200;
      }

      // Estimate New Regime TDS on Gross Salary (₹75k standard deduction, ₹12L 87A rebate)
      const taxable = Math.max(0, grossAnnual - 75000);
      let rawTax = 0;
      const slabs = [
        [400000, 800000, 0.05],
        [800000, 1200000, 0.1],
        [1200000, 1600000, 0.15],
        [1600000, 2000000, 0.2],
        [2000000, 2400000, 0.25],
        [2400000, Infinity, 0.3],
      ];
      for (const [lo, hi, rate] of slabs) {
        rawTax += Math.max(0, Math.min(taxable, hi) - lo) * rate;
      }
      if (taxable <= 1200000) rawTax = 0;
      else if (rawTax > taxable - 1200000) rawTax = taxable - 1200000;
      const annualTds = rawTax * 1.04;

      const totalAnnualDeductions = employeePfAnnual + monthlyPt * 12 + annualTds;
      const annualInHand = Math.max(0, grossAnnual - totalAnnualDeductions);
      const monthlyInHand = annualInHand / 12;

      return {
        metrics: [
          { label: 'Monthly In-Hand Salary', value: formatINR(monthlyInHand), tone: 'primary' },
          { label: 'Annual Take-Home', value: formatINR(annualInHand), tone: 'success' },
          { label: 'Monthly Gross Salary', value: formatINR(monthlyGross) },
          { label: 'Monthly Deductions (PF + PT + TDS)', value: formatINR(totalAnnualDeductions / 12), tone: 'warning' },
        ],
        formula:
          'Gross Salary = CTC − Employer PF; Net In-Hand = Gross − Employee PF − Professional Tax − Est. Income Tax TDS (New Regime).',
        breakdown: [
          {
            title: 'Monthly & Annual Salary Slip Breakdown',
            headers: ['Salary Component', 'Monthly (₹)', 'Annual (₹)'],
            rows: [
              ['Basic Salary', formatINR(basicAnnual / 12), formatINR(basicAnnual)],
              ['House Rent Allowance (HRA)', formatINR(hraAnnual / 12), formatINR(hraAnnual)],
              ['Special & Other Allowances', formatINR(specialAnnual / 12), formatINR(specialAnnual)],
              ...(annualBonus > 0 ? [['Annual Bonus / Variable', formatINR(annualBonus / 12), formatINR(annualBonus)]] : []),
              ['Gross Salary (Earnings)', formatINR(monthlyGross), formatINR(grossAnnual)],
              ['Employer PF Contribution (In CTC)', formatINR(employerPfAnnual / 12), formatINR(employerPfAnnual)],
              ['(-) Employee PF Deduction', `- ${formatINR(employeePfAnnual / 12)}`, `- ${formatINR(employeePfAnnual)}`],
              ['(-) Professional Tax (PT)', `- ${formatINR(monthlyPt)}`, `- ${formatINR(monthlyPt * 12)}`],
              ['(-) Est. Income Tax TDS (New Regime)', `- ${formatINR(annualTds / 12)}`, `- ${formatINR(annualTds)}`],
            ],
            footerRow: ['Net In-Hand Take-Home Salary', formatINR(monthlyInHand), formatINR(annualInHand)],
          },
        ],
      };
    },
  },
  {
    id: 'loan-eligibility',
    number: '35',
    cat: 'Banking & Loan',
    name: 'Loan Eligibility (Home Loan & LAP)',
    desc: 'ব্যাঙ্ক/NBFC-এর নিয়ম অনুযায়ী FOIR (50%–65%), Co-Applicant ইনকাম এবং Property Type (Residential / Commercial / Plot) LTV Ratio দিয়ে চূড়ান্ত লোন যোগ্যতা হিসাব করুন।',
    fields: [
      {
        id: 'loanType',
        label: 'Loan & Property Type (লোনের ধরন ও সম্পত্তি)',
        type: 'select',
        defaultValue: 'Home Loan — Residential (75%–90% LTV)',
        options: [
          'Home Loan — Residential (75%–90% LTV)',
          'LAP — Residential Property (60%–70% LTV)',
          'LAP — Commercial / Shop (50%–65% LTV)',
          'LAP — Industrial / Plot (40%–55% LTV)',
        ],
      },
      {
        id: 'monthlyIncome',
        label: 'Applicant Monthly Net Income (₹)',
        type: 'number',
        defaultValue: 60000,
        min: 0,
        hint: 'Self-employed: last 2 audited ITR years average/12.',
      },
      {
        id: 'coApplicantIncome',
        label: 'Co-Applicant Monthly Net Income (Optional ₹)',
        type: 'number',
        defaultValue: 0,
        min: 0,
        hint: 'Adding a steady-income co-applicant raises eligible loan.',
      },
      {
        id: 'existingEmi',
        label: 'Existing Monthly EMIs (চলমান EMI ₹)',
        type: 'number',
        defaultValue: 0,
        min: 0,
      },
      {
        id: 'foirPct',
        label: 'Bank FOIR Ratio (%)',
        type: 'number',
        defaultValue: 50,
        min: 10,
        max: 75,
        step: '1',
        hint: 'Typical lender benchmark: 50% to 65% of net monthly income.',
      },
      {
        id: 'propertyValue',
        label: 'Assessed Property Value (সম্পত্তির বাজারমূল্য ₹)',
        type: 'number',
        defaultValue: 4000000,
        min: 0,
      },
      {
        id: 'ltvPct',
        label: 'Property LTV Ratio (%)',
        type: 'number',
        defaultValue: 80,
        min: 10,
        max: 90,
        step: '1',
        hint: 'Home Loan: 75%–90% | LAP Residential: 60%–70% | Commercial: 50%–65%',
      },
      {
        id: 'rate',
        label: 'Interest Rate (% p.a.)',
        type: 'number',
        defaultValue: 8.6,
        min: 0,
        step: '0.05',
      },
      {
        id: 'years',
        label: 'Loan Tenure (Years)',
        type: 'number',
        defaultValue: 20,
        min: 1,
        max: 30,
        step: '1',
        hint: 'Home Loan up to 30 yrs; LAP typically up to 15 yrs.',
      },
      {
        id: 'cibil',
        label: 'Credit Score (CIBIL Band)',
        type: 'select',
        defaultValue: '750+ (Strong Profile)',
        options: [
          '750+ (Strong Profile)',
          '700–749 (Standard Approval)',
          '650–699 (Conservative Terms)',
          'Below 650 (High Risk / Lower LTV)',
        ],
      },
    ],
    calc: (v) => {
      const loanType = str(v, 'loanType');
      const applicantIncome = num(v, 'monthlyIncome');
      const coAppIncome = num(v, 'coApplicantIncome');
      const totalIncome = applicantIncome + coAppIncome;
      const existingEmi = num(v, 'existingEmi');
      const foirPct = num(v, 'foirPct');
      const propertyValue = num(v, 'propertyValue');
      const ltvPct = num(v, 'ltvPct');
      const annualRate = num(v, 'rate');
      const years = Math.round(num(v, 'years'));
      const cibil = str(v, 'cibil');

      if (years <= 0) throw new Error('Loan Tenure কমপক্ষে ১ বছর হতে হবে।');

      // 1. Income & FOIR Criterion
      const grossRepayCapacity = (totalIncome * foirPct) / 100;
      const maxAffordableEmi = Math.max(0, grossRepayCapacity - existingEmi);

      const n = years * 12;
      const r = annualRate / 1200;

      const incomeEligibleLoan =
        maxAffordableEmi <= 0
          ? 0
          : r === 0
          ? maxAffordableEmi * n
          : (maxAffordableEmi * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n));

      // 2. Property Value & LTV Criterion
      const propertyEligibleLoan = (propertyValue * ltvPct) / 100;

      // 3. Final Sanctioned Eligibility (Lower of the two)
      const finalSanctionedLoan = Math.min(incomeEligibleLoan, propertyEligibleLoan);
      const limitingFactor =
        maxAffordableEmi <= 0
          ? 'Existing EMIs exceed FOIR limit'
          : propertyEligibleLoan <= incomeEligibleLoan
          ? `LTV Cap (${ltvPct}%) is Lower — Property-Limited`
          : `FOIR Cap (${foirPct}%) is Lower — Income-Limited`;

      // Actual EMI on final sanctioned loan
      const finalEmi =
        finalSanctionedLoan <= 0
          ? 0
          : r === 0
          ? finalSanctionedLoan / n
          : (finalSanctionedLoan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

      const totalRepayment = finalEmi * n;
      const totalInterest = Math.max(0, totalRepayment - finalSanctionedLoan);
      const marginRequired = Math.max(0, propertyValue - finalSanctionedLoan);
      const remainingIncome = Math.max(0, totalIncome - existingEmi - finalEmi);
      const effectiveFoirUsed =
        totalIncome > 0 ? ((existingEmi + finalEmi) / totalIncome) * 100 : 0;

      return {
        metrics: [
          {
            label: 'Final Eligible Sanction (Lower of Two)',
            value: formatINR(finalSanctionedLoan, 0),
            tone: finalSanctionedLoan > 0 ? 'primary' : 'danger',
            subtext: limitingFactor,
          },
          {
            label: '1. FOIR Income-Based Limit',
            value: formatINR(incomeEligibleLoan, 0),
            tone: 'success',
            subtext: `Max EMI: ${formatINR(maxAffordableEmi, 0)} / mo`,
          },
          {
            label: '2. Property LTV Limit',
            value: formatINR(propertyEligibleLoan, 0),
            subtext: `${ltvPct}% of ${formatINR(propertyValue, 0)}`,
          },
          {
            label: 'Estimated EMI on Final Loan',
            value: `${formatINR(finalEmi, 0)} / mo`,
            tone: 'warning',
            subtext: `Actual FOIR used: ${effectiveFoirUsed.toFixed(1)}%`,
          },
          {
            label: 'Margin / Unfunded Property Equity',
            value: formatINR(marginRequired, 0),
          },
        ],
        formula:
          'Final Sanction = Min(FOIR-Based Loan Limit, Property LTV Loan Limit). Credit score: ' + cibil + '.',
        breakdown: [
          {
            title: 'Bank / NBFC Sanction Rule Comparison (FOIR vs. LTV)',
            headers: ['Criteria', 'Calculation Rule', 'Max Eligible Loan (₹)'],
            rows: [
              [
                '1. Income & Repayment Capacity (FOIR)',
                `(${formatINR(totalIncome, 0)} × ${foirPct}%) − ${formatINR(existingEmi, 0)} = ${formatINR(maxAffordableEmi, 0)}/mo @ ${annualRate}% for ${years} yrs`,
                formatINR(incomeEligibleLoan, 0),
              ],
              [
                '2. Property Valuation (LTV Ratio)',
                `${loanType}: ${ltvPct}% of ${formatINR(propertyValue, 0)}`,
                formatINR(propertyEligibleLoan, 0),
              ],
            ],
            footerRow: ['Final Eligible Loan (Lower of Two)', limitingFactor, formatINR(finalSanctionedLoan, 0)],
          },
          {
            title: 'Household Income, Cashflow & Repayment Details',
            headers: ['Parameter', 'Amount / Details'],
            rows: [
              ['Applicant Net Monthly Income', formatINR(applicantIncome, 0)],
              ['Co-Applicant Net Monthly Income', formatINR(coAppIncome, 0)],
              ['Combined Monthly Net Income', formatINR(totalIncome, 0)],
              [`FOIR Allowed Total EMI (${foirPct}%)`, formatINR(grossRepayCapacity, 0)],
              ['Existing Monthly EMIs', formatINR(existingEmi, 0)],
              ['Available Monthly EMI for New Loan', formatINR(maxAffordableEmi, 0)],
              ['Actual EMI for Sanctioned Loan', `${formatINR(finalEmi, 0)} (${effectiveFoirUsed.toFixed(1)}% FOIR)`],
              ['Net Surplus Income After All EMIs', formatINR(remainingIncome, 0)],
              ['Total Interest Over Tenure', formatINR(totalInterest, 0)],
              ['Total Repayment (Principal + Interest)', formatINR(totalRepayment, 0)],
            ],
          },
          {
            title: 'Typical Indian Lender LTV & Tenure Benchmarks',
            headers: ['Loan / Property Type', 'Typical LTV Range', 'Typical Max Tenure'],
            rows: [
              ['Home Loan (Residential Purchase)', '75% – 90% (RBI Slab-Based)', 'Up to 30 Years'],
              ['LAP — Residential Property', '60% – 70% (e.g. SBI 65% ≤ ₹1 Cr, 60% ₹1–5 Cr)', 'Up to 15 Years'],
              ['LAP — Commercial / Shop Property', '50% – 65%', 'Up to 12–15 Years'],
              ['LAP — Industrial / Plot (If Eligible)', '40% – 55%', 'Up to 10–12 Years'],
            ],
          },
        ],
        highlights: [
          'FOIR Benchmark (50%–65%): Most banks/NBFCs cap total EMIs (existing + new) at 50%–65% of net monthly income. Self-employed income is typically averaged over the last 2 audited ITR years.',
          'LTV Benchmark: Residential LAP typically allows 60%–70% LTV (SBI caps at 65% up to ₹1 Cr and 60% for ₹1–5 Cr), while commercial/industrial/plot LTVs are lower (50%–65% or less).',
          'Credit & Legal Conditions: Final sanction requires an acceptable CIBIL score (650–750+ preferred), clear title deed / LSR, approved building plan, and independent technical valuation.',
        ],
      };
    },
  },
  {
    id: 'swp',
    number: '36',
    cat: 'Govt. Schemes & Investment',
    name: 'SWP Calculator (Systematic Withdrawal)',
    desc: 'এককালীন টাকা জমা রেখে প্রতি মাসে পেনশন বা খরচ তোলার পর মেয়াদ শেষে কত ব্যালেন্স থাকবে ও ফান্ড কতদিন চলবে তা হিসাব করুন।',
    fields: [
      { id: 'totalInvestment', label: 'Total Investment (₹)', type: 'number', defaultValue: 1000000, min: 1000, step: '10000' },
      { id: 'monthlyWithdrawal', label: 'Monthly Withdrawal (₹)', type: 'number', defaultValue: 8000, min: 100, step: '500' },
      { id: 'annualReturn', label: 'Expected Return Rate (% p.a.)', type: 'number', defaultValue: 8.5, min: 0, max: 30, step: '0.5' },
      { id: 'tenureYears', label: 'Time Period (Years)', type: 'number', defaultValue: 10, min: 1, max: 50, step: '1' },
    ],
    calc: (v) => {
      const totalInvestment = num(v, 'totalInvestment');
      const monthlyWithdrawal = num(v, 'monthlyWithdrawal');
      const annualReturn = num(v, 'annualReturn');
      const tenureYears = Math.round(num(v, 'tenureYears'));
      if (tenureYears <= 0) throw new Error('Time Period কমপক্ষে ১ বছর দিন।');

      const totalMonths = tenureYears * 12;
      const monthlyRate = Math.pow(1 + annualReturn / 100, 1 / 12) - 1;

      let currentBalance = totalInvestment;
      let totalWithdrawn = 0;
      let monthsLasted = 0;
      let isDepletedEarly = false;

      const yearlyRows: string[][] = [];
      let withdrawnInYear = 0;

      for (let month = 1; month <= totalMonths; month++) {
        const monthlyInterest = currentBalance * monthlyRate;
        currentBalance += monthlyInterest;

        if (currentBalance >= monthlyWithdrawal) {
          currentBalance -= monthlyWithdrawal;
          totalWithdrawn += monthlyWithdrawal;
          withdrawnInYear += monthlyWithdrawal;
          monthsLasted = month;
        } else {
          totalWithdrawn += currentBalance;
          withdrawnInYear += currentBalance;
          currentBalance = 0;
          monthsLasted = month;
          isDepletedEarly = true;
          yearlyRows.push([
            `Year ${Math.ceil(month / 12)} (M${month})`,
            formatINR(Math.round(withdrawnInYear), 0),
            '₹0 (Depleted)',
          ]);
          break;
        }

        if (month % 12 === 0) {
          yearlyRows.push([
            `Year ${month / 12}`,
            formatINR(Math.round(withdrawnInYear), 0),
            formatINR(Math.round(currentBalance), 0),
          ]);
          withdrawnInYear = 0;
        }
      }

      const finalBalance = Math.round(currentBalance);
      const totalWithdrawnRounded = Math.round(totalWithdrawn);
      const totalGain = Math.round(totalWithdrawn + currentBalance - totalInvestment);

      return {
        metrics: [
          {
            label: 'Final Balance Remaining',
            value: formatINR(finalBalance, 0),
            tone: isDepletedEarly ? 'danger' : 'primary',
            subtext: isDepletedEarly
              ? `Depleted in ${monthsLasted} months (${(monthsLasted / 12).toFixed(1)} yrs)`
              : `After ${tenureYears} years`,
          },
          {
            label: 'Total Withdrawn (Payout)',
            value: formatINR(totalWithdrawnRounded, 0),
            tone: 'success',
            subtext: `${monthsLasted} months paid`,
          },
          { label: 'Total Investment', value: formatINR(Math.round(totalInvestment), 0) },
          { label: 'Total Return / Gain', value: formatINR(totalGain, 0), tone: 'warning' },
        ],
        formula:
          'SWP compounds remaining corpus monthly at effective rate (1 + r)^(1/12) − 1 before deducting each monthly withdrawal.',
        breakdown: [
          {
            title: 'Year-by-Year SWP Withdrawal & Balance Schedule',
            headers: ['Year', 'Withdrawn in Year (₹)', 'Year-End Balance (₹)'],
            rows: yearlyRows,
            footerRow: [
              `Total (${tenureYears} Years)`,
              formatINR(totalWithdrawnRounded, 0),
              formatINR(finalBalance, 0),
            ],
          },
        ],
        highlights: [
          isDepletedEarly
            ? `⚠️ সতর্কতা: এই হারে টাকা তুললে আপনার ফান্ড ${monthsLasted} মাস (${(monthsLasted / 12).toFixed(1)} বছর) পর শেষ হয়ে যাবে।`
            : `Your fund sustains all ${tenureYears} years of withdrawals with ${formatINR(finalBalance, 0)} remaining.`,
        ],
      };
    },
  },
  {
    id: 'post-office',
    number: '37',
    cat: 'Govt. Schemes & Investment',
    name: 'Post Office MIS & KVP Calculator',
    desc: 'Post Office Monthly Income Scheme (MIS @ 7.4%) এবং Kisan Vikas Patra (KVP @ 7.5% ডাবল) সরকারি নিয়ম অনুযায়ী Single ও Joint অ্যাকাউন্টসহ হিসাব করুন।',
    fields: [
      {
        id: 'scheme',
        label: 'Scheme Selection',
        type: 'select',
        defaultValue: 'MIS (Monthly Income)',
        options: ['MIS (Monthly Income)', 'KVP (Kisan Vikas Patra)'],
      },
      {
        id: 'accountType',
        label: 'MIS Account Type',
        type: 'select',
        defaultValue: 'Single Account (Max ₹9L)',
        options: ['Single Account (Max ₹9L)', 'Joint Account (Max ₹15L)'],
      },
      {
        id: 'kvpHolderType',
        label: 'KVP Holder Type',
        type: 'select',
        defaultValue: 'Single Holder',
        options: ['Single Holder', 'Joint Holder (A / B)'],
      },
      { id: 'amount', label: 'Investment / Deposit Amount (₹)', type: 'number', defaultValue: 500000, min: 1000, step: '1000' },
      { id: 'misRate', label: 'MIS Interest Rate (% p.a.)', type: 'number', defaultValue: 7.4, min: 1, max: 20, step: '0.1' },
      { id: 'kvpRate', label: 'KVP Interest Rate (% p.a.)', type: 'number', defaultValue: 7.5, min: 1, max: 20, step: '0.1' },
    ],
    calc: (v) => {
      const scheme = str(v, 'scheme') || 'MIS (Monthly Income)';
      const accountType = str(v, 'accountType') || 'Single Account (Max ₹9L)';
      const kvpHolderType = str(v, 'kvpHolderType') || 'Single Holder';
      const amount = num(v, 'amount');
      const misRate = num(v, 'misRate') || 7.4;
      const kvpRate = num(v, 'kvpRate') || 7.5;

      if (scheme.startsWith('MIS')) {
        const yearlyIncome = (amount * misRate) / 100;
        const monthlyIncome = yearlyIncome / 12;
        const totalInterest5Y = yearlyIncome * 5;
        const maxLimit = accountType.includes('Joint') ? 1500000 : 900000;
        const overLimit = amount > maxLimit;

        const yearRows: string[][] = [1, 2, 3, 4, 5].map((yr) => [
          `Year ${yr} (${yr * 12} mo)`,
          formatINR(monthlyIncome),
          formatINR(yearlyIncome),
          formatINR(yearlyIncome * yr),
        ]);

        return {
          metrics: [
            { label: 'Monthly Income (MIS)', value: formatINR(monthlyIncome), tone: 'primary', subtext: `${misRate}% p.a. paid monthly` },
            { label: 'Yearly Interest Income', value: formatINR(yearlyIncome), tone: 'success' },
            { label: 'Total Interest (5 Years)', value: formatINR(totalInterest5Y), tone: 'warning' },
            { label: 'Principal Returned (5th Yr)', value: formatINR(amount, 0), subtext: overLimit ? `Exceeds ${formatINR(maxLimit, 0)} limit` : accountType },
          ],
          formula: 'Post Office MIS (5 Years / 60 Months): Monthly Income = (Deposit × Rate %) ÷ (100 × 12). Principal is returned at maturity.',
          breakdown: [
            {
              title: 'Post Office MIS Summary (FY 2026-27)',
              headers: ['Particulars', 'Details / Rate', 'Amount (₹)'],
              rows: [
                ['Deposit Amount', accountType, formatINR(amount, 0)],
                ['Monthly Payout', `${misRate}% p.a. ÷ 12`, formatINR(monthlyIncome)],
                ['Annual Interest Payout', `${misRate}% p.a.`, formatINR(yearlyIncome)],
                ['Total Interest Over 5 Years', '60 Months', formatINR(totalInterest5Y)],
                ['Principal Returned at Maturity', 'After 5 Years', formatINR(amount, 0)],
              ],
              footerRow: ['Total Payout (Interest + Principal)', '5 Years', formatINR(amount + totalInterest5Y)],
            },
            {
              title: '5-Year Annual MIS Interest Payout Schedule',
              headers: ['Year', 'Monthly Income (₹)', 'Yearly Interest (₹)', 'Cumulative Interest (₹)'],
              rows: yearRows,
              footerRow: ['5-Year Total', formatINR(monthlyIncome), formatINR(totalInterest5Y), formatINR(totalInterest5Y)],
            },
          ],
          highlights: [
            'POMIS Limit: Minimum ₹1,000; Maximum ₹9,00,000 for Single Account (₹5,550/mo @ 7.4%) and ₹15,00,000 for Joint Account (₹9,250/mo @ 7.4%).',
          ],
        };
      }

      // KVP
      const months =
        kvpRate === 7.5
          ? 115
          : Math.max(12, Math.round((Math.log(2) / Math.log(1 + kvpRate / 100)) * 12));
      const timeInYears = months / 12;
      const maturityVal =
        kvpRate === 7.5
          ? amount * 2
          : amount * Math.pow(1 + kvpRate / 100, timeInYears);
      const totalGain = maturityVal - amount;
      const years = Math.floor(months / 12);
      const remMonths = months % 12;
      const tenureLabel = `${years} বছর ${remMonths} মাস (${months} মাস)`;

      const fullYears = Math.floor(months / 12);
      const kvpRows: string[][] = [];
      for (let yr = 1; yr <= fullYears; yr++) {
        const valAtYear = amount * Math.pow(1 + kvpRate / 100, yr);
        kvpRows.push([
          `Year ${yr}`,
          `${yr * 12} months`,
          formatINR(valAtYear - amount),
          formatINR(valAtYear),
        ]);
      }
      if (remMonths > 0) {
        kvpRows.push([
          `Maturity (${years}y ${remMonths}m)`,
          `${months} months`,
          formatINR(totalGain),
          formatINR(maturityVal),
        ]);
      }

      return {
        metrics: [
          { label: 'KVP Maturity Amount (Double)', value: formatINR(maturityVal), tone: 'primary', subtext: `${kvpHolderType} · ${kvpRate}% p.a.` },
          { label: 'Total Interest / Profit', value: formatINR(totalGain), tone: 'success' },
          { label: 'Doubling Tenure', value: tenureLabel, tone: 'warning' },
          { label: 'Invested Principal', value: formatINR(amount, 0), subtext: 'Min ₹1,000 (No max limit)' },
        ],
        formula: 'Kisan Vikas Patra (KVP): Maturity = P × (1 + r/100)^(Months/12). At 7.5% p.a., money doubles in 115 months (9 years 7 months).',
        breakdown: [
          {
            title: 'Kisan Vikas Patra (KVP) Maturity Summary (FY 2026-27)',
            headers: ['Particulars', 'Rule / Rate', 'Value'],
            rows: [
              ['Certificate Type', 'Post Office KVP', kvpHolderType],
              ['Invested Amount', 'Min ₹1,000 (No Upper Limit)', formatINR(amount, 0)],
              ['Interest Rate', 'Compounded Annually', `${kvpRate}% p.a.`],
              ['Doubling Period', 'Govt. KVP Schedule', tenureLabel],
              ['Total Interest Earned', 'Maturity − Principal', formatINR(totalGain)],
            ],
            footerRow: ['Final Maturity Value', '100% Double', formatINR(maturityVal)],
          },
          {
            title: 'Year-by-Year KVP Compounding Growth Schedule',
            headers: ['Year', 'Elapsed Months', 'Accrued Interest (₹)', 'Projected Value (₹)'],
            rows: kvpRows,
            footerRow: [`Maturity (${months} mo)`, `${months} months`, formatINR(totalGain), formatINR(maturityVal)],
          },
        ],
        highlights: [
          'KVP Investment Limit: Minimum ₹1,000 (in multiples of ₹100) with no maximum investment limit; available in Single or Joint (Type A / B) certificates.',
        ],
      };
    },
  },
];

const rawById = new Map(RAW_CALCULATORS.map((c) => [c.id, c]));
const orderedIds = DIRECTORY_GROUPS.flatMap((g) => g.ids);
const orderedSet = new Set(orderedIds);
const orderedCalculators: CalculatorDefinition[] = [
  ...orderedIds.map((id) => rawById.get(id)).filter((c): c is CalculatorDefinition => Boolean(c)),
  ...RAW_CALCULATORS.filter((c) => !orderedSet.has(c.id)),
];

export const CALCULATORS: CalculatorDefinition[] = orderedCalculators.map((calc, idx) => ({
  ...calc,
  number: String(idx + 1).padStart(2, '0'),
}));



