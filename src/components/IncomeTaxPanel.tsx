import { ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { CalcValues } from '../types/calculator';
import { formatINR } from '../utils/formatters';

interface IncomeTaxPanelProps {
  values: CalcValues;
  onChangeValues: (next: CalcValues) => void;
}

export function IncomeTaxPanel({ values, onChangeValues }: IncomeTaxPanelProps) {
  const [deductionsOpen, setDeductionsOpen] = useState(true);

  const fy = String(values.fy || 'FY 2026-27');
  const taxpayer = String(values.taxpayerType || 'Salaried');
  const ageGroup = String(values.ageGroup || 'Below 60 Years');
  const gross = Math.max(0, Number(values.grossIncome) || 0);
  const ded80C = Math.max(0, Number(values.deduction80C) || 0);
  const ded80D = Math.max(0, Number(values.deduction80D) || 0);
  const otherDed = Math.max(0, Number(values.otherDeductions) || 0);

  const isSalaried = taxpayer === 'Salaried';

  // Quick live comparison values for side-by-side cards
  const newTaxable = Math.max(0, gross - (isSalaried ? 75000 : 0));
  let newBase = 0;
  if (newTaxable > 400000) {
    if (newTaxable > 2400000) newBase += (newTaxable - 2400000) * 0.3;
    if (newTaxable > 2000000) newBase += (Math.min(newTaxable, 2400000) - 2000000) * 0.25;
    if (newTaxable > 1600000) newBase += (Math.min(newTaxable, 2000000) - 1600000) * 0.2;
    if (newTaxable > 1200000) newBase += (Math.min(newTaxable, 1600000) - 1200000) * 0.15;
    if (newTaxable > 800000) newBase += (Math.min(newTaxable, 1200000) - 800000) * 0.1;
    if (newTaxable > 400000) newBase += (Math.min(newTaxable, 800000) - 400000) * 0.05;
  }
  if (newTaxable <= 1200000) {
    newBase = 0;
  } else if (newBase > newTaxable - 1200000) {
    newBase = newTaxable - 1200000;
  }
  const newCess = newBase * 0.04;
  const newTotal = Math.round(newBase + newCess);

  const oldTaxable = Math.max(
    0,
    gross - ((isSalaried ? 50000 : 0) + Math.min(ded80C, 150000) + ded80D + otherDed)
  );
  const basicExempt = ageGroup.includes('80+')
    ? 500000
    : ageGroup.includes('60')
      ? 300000
      : 250000;
  let oldBase = 0;
  if (oldTaxable > basicExempt) {
    if (basicExempt < 500000) {
      oldBase += Math.max(0, Math.min(oldTaxable, 500000) - basicExempt) * 0.05;
    }
    oldBase += Math.max(0, Math.min(oldTaxable, 1000000) - 500000) * 0.2;
    oldBase += Math.max(0, oldTaxable - 1000000) * 0.3;
  }
  if (oldTaxable <= 500000) oldBase = 0;
  const oldCess = oldBase * 0.04;
  const oldTotal = Math.round(oldBase + oldCess);

  const isNewBetter = newTotal <= oldTotal;
  const taxSaved = Math.abs(newTotal - oldTotal);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 no-print">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Financial Year */}
          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">
              Financial Year
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {['FY 2026-27', 'FY 2025-26'].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onChangeValues({ ...values, fy: item })}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                    fy === item
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Employment Type */}
          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">
              Employment Type
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { val: 'Salaried', label: 'Salaried' },
                { val: 'Self-Employed / Business', label: 'Business' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeValues({ ...values, taxpayerType: opt.val })}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                    taxpayer === opt.val
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Age Category */}
          <div>
            <label
              htmlFor="tax-age-select"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Age Category
            </label>
            <select
              id="tax-age-select"
              value={ageGroup}
              onChange={(e) => onChangeValues({ ...values, ageGroup: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-slate-900"
            >
              <option value="Below 60 Years">Below 60 Years</option>
              <option value="Senior Citizen (60–79)">60 – 79 (Senior Citizen)</option>
              <option value="Super Senior (80+)">80+ (Super Senior)</option>
            </select>
          </div>
        </div>

        {/* Gross Annual Income */}
        <div className="mt-4">
          <label
            htmlFor="tax-gross-income"
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            Gross Annual Income / বার্ষিক মোট আয় (₹)
          </label>
          <input
            id="tax-gross-income"
            type="number"
            min="0"
            step="10000"
            value={values.grossIncome}
            onChange={(e) =>
              onChangeValues({
                ...values,
                grossIncome:
                  e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
              })
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-base font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            {isSalaried
              ? 'Salaried: ₹75,000 Standard Deduction (New Regime) ও ₹50,000 (Old Regime) স্বয়ংক্রিয়ভাবে বাদ যাবে।'
              : 'Self-Employed / Business: Standard Deduction প্রযোজ্য নয়।'}
          </p>
        </div>

        {/* Collapsible Old Regime Deductions */}
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setDeductionsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-100"
          >
            <span>Old Regime Deductions (80C, 80D, HRA / Home Loan)</span>
            {deductionsOpen ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </button>

          {deductionsOpen && (
            <div className="grid grid-cols-1 gap-3 border-t border-slate-200 p-3.5 sm:grid-cols-3">
              <div className="space-y-1">
                <label
                  htmlFor="tax-80c"
                  className="block text-[11px] font-bold text-slate-700"
                >
                  Section 80C (Max ₹1,50,000)
                </label>
                <input
                  id="tax-80c"
                  type="number"
                  min="0"
                  step="5000"
                  value={values.deduction80C}
                  onChange={(e) =>
                    onChangeValues({
                      ...values,
                      deduction80C:
                        e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900 tabular-nums outline-none focus:border-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="tax-80d"
                  className="block text-[11px] font-bold text-slate-700"
                >
                  Section 80D (Mediclaim ₹)
                </label>
                <input
                  id="tax-80d"
                  type="number"
                  min="0"
                  step="1000"
                  value={values.deduction80D}
                  onChange={(e) =>
                    onChangeValues({
                      ...values,
                      deduction80D:
                        e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900 tabular-nums outline-none focus:border-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="tax-other-ded"
                  className="block text-[11px] font-bold text-slate-700"
                >
                  HRA / Home Loan / Other (₹)
                </label>
                <input
                  id="tax-other-ded"
                  type="number"
                  min="0"
                  step="5000"
                  value={values.otherDeductions}
                  onChange={(e) =>
                    onChangeValues({
                      ...values,
                      otherDeductions:
                        e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900 tabular-nums outline-none focus:border-slate-900"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Comparison Banner + Side-by-Side Regime Cards */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs font-extrabold text-emerald-950">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>
            {taxSaved === 0
              ? `Both regimes have the exact same tax (${formatINR(newTotal, 0)}) for ${fy}.`
              : `${isNewBetter ? 'New Tax Regime' : 'Old Tax Regime'} saves you ${formatINR(taxSaved, 0)} in ${fy}!`}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            className={`rounded-xl border p-4 ${
              isNewBetter
                ? 'border-emerald-300 bg-emerald-50/40'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-900">
                New Tax Regime (Default)
              </span>
              {isNewBetter && (
                <span className="text-[11px] font-bold text-emerald-700">
                  Recommended
                </span>
              )}
            </div>
            <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Taxable Income (করযোগ্য আয়)</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(newTaxable, 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Income Tax + 4% Cess</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(Math.round(newBase), 0)} + {formatINR(Math.round(newCess), 0)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-extrabold text-slate-950">
                <span>Total Tax Payable</span>
                <span className="font-mono tabular-nums">{formatINR(newTotal, 0)}</span>
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              !isNewBetter
                ? 'border-emerald-300 bg-emerald-50/40'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-900">
                Old Tax Regime
              </span>
              {!isNewBetter && (
                <span className="text-[11px] font-bold text-emerald-700">
                  Recommended
                </span>
              )}
            </div>
            <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Taxable Income (করযোগ্য আয়)</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(oldTaxable, 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Income Tax + 4% Cess</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(Math.round(oldBase), 0)} + {formatINR(Math.round(oldCess), 0)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-extrabold text-slate-950">
                <span>Total Tax Payable</span>
                <span className="font-mono tabular-nums">{formatINR(oldTotal, 0)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
