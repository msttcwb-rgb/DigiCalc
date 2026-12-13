export function formatINR(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

export function formatNum(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('en-IN', {
    maximumFractionDigits: maxDecimals,
  });
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(n: number): string {
  if (n === 0) return '';
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

export interface IndianNumberBreakdown {
  formattedIndian: string;
  formattedNumericBox: string;
  rupeesWords: string;
  paiseWords: string;
  chequeWords: string;
  crore: number;
  lakh: number;
  thousand: number;
  hundred: number;
  units: number;
  paise: number;
}

export interface ChequeWordOptions {
  prefixRupees?: boolean;
  suffixOnly?: boolean;
  uppercase?: boolean;
  includePaise?: boolean;
}

export function formatChequeWords(
  info: IndianNumberBreakdown,
  options: ChequeWordOptions = {}
): string {
  const {
    prefixRupees = true,
    suffixOnly = true,
    uppercase = true,
    includePaise = true,
  } = options;

  const parts: string[] = [];
  if (prefixRupees) parts.push('Rupees');
  parts.push(info.rupeesWords);
  if (includePaise && info.paise > 0 && info.paiseWords) {
    parts.push(`and ${info.paiseWords}`);
  }
  if (suffixOnly) parts.push('Only');

  const combined = parts.join(' ').replace(/\s+/g, ' ').trim();
  return uppercase ? combined.toUpperCase() : combined;
}

export function numberToIndianWords(amount: number): IndianNumberBreakdown {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('Please enter a valid amount up to ₹99,99,99,999.');
  }
  if (amount > 999999999.99) {
    throw new Error('Please enter a valid amount up to ₹99,99,99,999.');
  }

  const rounded = Math.round(amount * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  const formattedIndian = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: paise > 0 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rounded);

  const formattedNumericBox = `₹ ${formattedIndian} /-`;

  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const remainder = rupees % 1000;
  const hundred = Math.floor(remainder / 100);
  const units = remainder % 100;

  const segments: string[] = [];
  if (crore > 0) {
    const croreAboveHundred = Math.floor(crore / 100);
    const croreBelowHundred = crore % 100;
    const croreParts: string[] = [];
    if (croreAboveHundred > 0) croreParts.push(`${threeDigitsToWords(croreAboveHundred)} Hundred`);
    if (croreBelowHundred > 0) croreParts.push(twoDigitsToWords(croreBelowHundred));
    segments.push(`${croreParts.join(' ')} Crore`);
  }
  if (lakh > 0) segments.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) segments.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (remainder > 0) segments.push(threeDigitsToWords(remainder));

  const rupeesWords = segments.length > 0 ? segments.join(' ') : 'Zero';
  const paiseWords = paise > 0 ? `${twoDigitsToWords(paise)} Paise` : '';

  const chequeWords =
    paise > 0
      ? `Rupees ${rupeesWords} and ${paiseWords} Only`
      : `Rupees ${rupeesWords} Only`;

  return {
    formattedIndian,
    formattedNumericBox,
    rupeesWords,
    paiseWords,
    chequeWords,
    crore,
    lakh,
    thousand,
    hundred,
    units,
    paise,
  };
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(iso: string): Date {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    throw new Error('সঠিক তারিখ (YYYY-MM-DD) নির্বাচন করুন।');
  }
  const [y, m, d] = parts;
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    throw new Error('অকার্যকর তারিখ দেওয়া হয়েছে।');
  }
  return date;
}

export function formatReadableDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function addMonthsCalendar(date: Date, months: number): Date {
  const targetMonth = date.getMonth() + months;
  const targetYear = date.getFullYear() + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const clampedDay = Math.min(date.getDate(), lastDayOfTargetMonth);
  return new Date(targetYear, normalizedMonth, clampedDay);
}

export interface DateDiffResult {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  weeks: number;
  remDays: number;
  totalHours: number;
  totalMinutes: number;
  leapYearsCount: number;
  nextMilestoneDate: string;
  daysToNextMilestone: number;
}

export function computeDateDifference(startStr: string, endStr: string): DateDiffResult {
  const d1 = parseISODate(startStr);
  const d2 = parseISODate(endStr);

  if (d2.getTime() < d1.getTime()) {
    throw new Error('End Date অবশ্যই Start Date / জন্মতারিখের সমান বা পরের তারিখ হতে হবে।');
  }

  let years = d2.getFullYear() - d1.getFullYear();
  let months = d2.getMonth() - d1.getMonth();
  let days = d2.getDate() - d1.getDate();

  if (days < 0) {
    const prevMonthLastDay = new Date(d2.getFullYear(), d2.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const utc1 = Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate());
  const utc2 = Date.UTC(d2.getFullYear(), d2.getMonth(), d2.getDate());
  const totalDays = Math.round((utc2 - utc1) / msPerDay);
  const weeks = Math.floor(totalDays / 7);
  const remDays = totalDays % 7;

  let leapYearsCount = 0;
  for (let yr = d1.getFullYear(); yr <= d2.getFullYear(); yr++) {
    const isLeap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
    if (isLeap) {
      const feb29 = new Date(yr, 1, 29);
      if (feb29 >= d1 && feb29 <= d2) leapYearsCount++;
    }
  }

  // Next anniversary / birthday after d2
  let nextAnniv = new Date(d2.getFullYear(), d1.getMonth(), d1.getDate());
  if (d1.getMonth() === 1 && d1.getDate() === 29) {
    const yr = d2.getFullYear();
    const isLeap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
    if (!isLeap) nextAnniv = new Date(yr, 1, 28);
  }
  if (nextAnniv.getTime() <= d2.getTime()) {
    const nextYr = d2.getFullYear() + 1;
    if (d1.getMonth() === 1 && d1.getDate() === 29) {
      const isLeap = (nextYr % 4 === 0 && nextYr % 100 !== 0) || nextYr % 400 === 0;
      nextAnniv = new Date(nextYr, 1, isLeap ? 29 : 28);
    } else {
      nextAnniv = new Date(nextYr, d1.getMonth(), d1.getDate());
    }
  }
  const utcNext = Date.UTC(nextAnniv.getFullYear(), nextAnniv.getMonth(), nextAnniv.getDate());
  const daysToNextMilestone = Math.round((utcNext - utc2) / msPerDay);

  return {
    years,
    months,
    days,
    totalDays,
    weeks,
    remDays,
    totalHours: totalDays * 24,
    totalMinutes: totalDays * 1440,
    leapYearsCount,
    nextMilestoneDate: formatReadableDate(nextAnniv),
    daysToNextMilestone,
  };
}
