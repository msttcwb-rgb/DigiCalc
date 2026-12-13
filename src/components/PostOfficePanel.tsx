import { AlertCircle } from 'lucide-react';
import { CalcValues } from '../types/calculator';
import { formatINR } from '../utils/formatters';

interface PostOfficePanelProps {
  values: CalcValues;
  onChangeValues: (next: CalcValues) => void;
}

const AMOUNT_PRESETS = [
  { label: '₹50K', value: 50000 },
  { label: '₹1L', value: 100000 },
  { label: '₹2L', value: 200000 },
  { label: '₹5L', value: 500000 },
  { label: '₹9L', value: 900000 },
  { label: '₹15L', value: 1500000 },
];

export function PostOfficePanel({
  values,
  onChangeValues,
}: PostOfficePanelProps) {
  const scheme = String(values.scheme || 'MIS (Monthly Income)');
  const accountType = String(values.accountType || 'Single Account (Max ₹9L)');
  const kvpHolderType = String(values.kvpHolderType || 'Single Holder');
  const amount = Number(values.amount) || 0;
  const misRate = Number(values.misRate) || 7.4;
  const kvpRate = Number(values.kvpRate) || 7.5;

  const isMis = scheme.startsWith('MIS');
  const maxMisLimit = accountType.includes('Joint') ? 1500000 : 900000;
  const misOverLimit = isMis && amount > maxMisLimit;

  const misYearlyIncome = (amount * misRate) / 100;
  const misMonthlyIncome = misYearlyIncome / 12;
  const misTotal5Y = misYearlyIncome * 5;
  const misTotalPayout = amount + misTotal5Y;
  const misPrincipalShare =
    misTotalPayout > 0 ? Math.min(100, (amount / misTotalPayout) * 100) : 0;

  const kvpMonths =
    kvpRate === 7.5
      ? 115
      : Math.max(12, Math.round((Math.log(2) / Math.log(1 + kvpRate / 100)) * 12));
  const kvpYears = Math.floor(kvpMonths / 12);
  const kvpRemMonths = kvpMonths % 12;
  const kvpMaturity =
    kvpRate === 7.5
      ? amount * 2
      : amount * Math.pow(1 + kvpRate / 100, kvpMonths / 12);
  const kvpGain = kvpMaturity - amount;
  const kvpPrincipalShare =
    kvpMaturity > 0 ? Math.min(100, (amount / kvpMaturity) * 100) : 50;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 no-print">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Post Office Small Savings — MIS &amp; KVP (FY 2026-27)
            </h2>
            <p className="text-xs text-slate-500">
              পোস্ট অফিসের Monthly Income Scheme (MIS) এবং Kisan Vikas Patra (KVP) ডাবল হওয়ার সময় ও সুদ Single ও Joint অ্যাকাউন্টসহ হিসাব করুন।
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700">
            Govt. Rate: MIS <span className="font-mono text-orange-700">7.4%</span> · KVP{' '}
            <span className="font-mono text-emerald-700">7.5%</span>
          </div>
        </div>

        {/* Dual Tabs: MIS vs KVP */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          {[
            {
              val: 'MIS (Monthly Income)',
              label: 'MIS · Monthly Income (7.4%)',
            },
            {
              val: 'KVP (Kisan Vikas Patra)',
              label: 'KVP · Double Scheme (7.5%)',
            },
          ].map((tab) => (
            <button
              key={tab.val}
              type="button"
              onClick={() => onChangeValues({ ...values, scheme: tab.val })}
              className={`rounded-lg border px-3 py-2.5 text-xs font-bold transition-colors ${
                scheme === tab.val
                  ? 'border-orange-600 bg-orange-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isMis ? (
          <div className="space-y-4">
            {/* Single vs Joint Account Type Toggle */}
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-700">
                Account Type — Single &amp; Joint (একক ও যুগ্ম অ্যাকাউন্ট)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {['Single Account (Max ₹9L)', 'Joint Account (Max ₹15L)'].map(
                  (acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() =>
                        onChangeValues({ ...values, accountType: acc })
                      }
                      className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                        accountType === acc
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {acc}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="po-mis-amount"
                  className="block text-xs font-bold text-slate-700"
                >
                  Deposit Amount (₹)
                </label>
                <input
                  id="po-mis-amount"
                  type="number"
                  min="1000"
                  step="1000"
                  value={values.amount}
                  onChange={(e) =>
                    onChangeValues({
                      ...values,
                      amount:
                        e.target.value === ''
                          ? ''
                          : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {AMOUNT_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        onChangeValues({ ...values, amount: p.value })
                      }
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] font-bold transition-colors ${
                        amount === p.value
                          ? 'border-orange-600 bg-orange-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="po-mis-rate"
                  className="block text-xs font-bold text-slate-700"
                >
                  MIS Interest Rate (% p.a. — Editable)
                </label>
                <input
                  id="po-mis-rate"
                  type="number"
                  min="1"
                  max="20"
                  step="0.1"
                  value={values.misRate}
                  onChange={(e) =>
                    onChangeValues({
                      ...values,
                      misRate:
                        e.target.value === ''
                          ? ''
                          : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
                />
                <p className="text-[11px] text-slate-500">
                  Lock-in / Tenure: 5 Years (60 Months) · Paid Monthly
                </p>
              </div>
            </div>

            {misOverLimit && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Note: {accountType} maximum official POMIS deposit limit is{' '}
                  <strong>{formatINR(maxMisLimit, 0)}</strong>.
                </span>
              </div>
            )}

            {/* Single vs Joint Official Reference Comparison */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-[11px] font-bold text-slate-600">
                  Single Account Max (₹9,00,000)
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-slate-950 tabular-nums">
                  {formatINR((900000 * misRate) / 100 / 12)} / month
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-[11px] font-bold text-slate-600">
                  Joint Account Max (₹15,00,000)
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-slate-950 tabular-nums">
                  {formatINR((1500000 * misRate) / 100 / 12)} / month
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Single vs Joint Holder Type Toggle */}
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-700">
                Certificate Holder Type — Single &amp; Joint (একক ও যুগ্ম)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {['Single Holder', 'Joint Holder (A / B)'].map((holder) => (
                  <button
                    key={holder}
                    type="button"
                    onClick={() =>
                      onChangeValues({ ...values, kvpHolderType: holder })
                    }
                    className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                      kvpHolderType === holder
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {holder}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="po-kvp-amount"
                  className="block text-xs font-bold text-slate-700"
                >
                  KVP Investment Amount (₹)
                </label>
                <input
                  id="po-kvp-amount"
                  type="number"
                  min="1000"
                  step="1000"
                  value={values.amount}
                  onChange={(e) =>
                    onChangeValues({
                      ...values,
                      amount:
                        e.target.value === ''
                          ? ''
                          : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {AMOUNT_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        onChangeValues({ ...values, amount: p.value })
                      }
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] font-bold transition-colors ${
                        amount === p.value
                          ? 'border-orange-600 bg-orange-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="po-kvp-rate"
                  className="block text-xs font-bold text-slate-700"
                >
                  KVP Interest Rate (% p.a. — Editable)
                </label>
                <input
                  id="po-kvp-rate"
                  type="number"
                  min="1"
                  max="20"
                  step="0.1"
                  value={values.kvpRate}
                  onChange={(e) =>
                    onChangeValues({
                      ...values,
                      kvpRate:
                        e.target.value === ''
                          ? ''
                          : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
                />
                <p className="text-[11px] text-slate-500">
                  Min ₹1,000 (No max limit) · Govt. Rate 7.5% doubles in 115 months
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/75 px-3.5 py-2.5 text-xs font-semibold text-emerald-950">
              KVP Doubling Period ({kvpHolderType}) at {kvpRate}% p.a.:{' '}
              <span className="font-mono font-extrabold">
                {kvpYears} বছর {kvpRemMonths} মাস ({kvpMonths} মাস)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Visual Breakdown Bar (Principal vs Interest) */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-800">
            {isMis
              ? 'MIS 5-Year Principal vs Monthly Interest Return'
              : 'KVP Principal vs 100% Doubling Interest Gain'}
          </span>
          <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
            {isMis
              ? `Monthly: ${formatINR(misMonthlyIncome)} · 5Y Total: ${formatINR(misTotalPayout)}`
              : `Maturity: ${formatINR(kvpMaturity)}`}
          </span>
        </div>

        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-slate-900 transition-all duration-300"
            style={{
              width: `${isMis ? misPrincipalShare : kvpPrincipalShare}%`,
            }}
          />
          <div
            className="h-full bg-emerald-600 transition-all duration-300"
            style={{
              width: `${100 - (isMis ? misPrincipalShare : kvpPrincipalShare)}%`,
            }}
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-900" />
            <span className="text-slate-600">Principal Invested:</span>
            <span className="font-mono font-bold text-slate-950 tabular-nums">
              {formatINR(amount, 0)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            <span className="text-slate-600">
              {isMis ? 'Total 5-Year Interest:' : 'Total Doubling Interest:'}
            </span>
            <span className="font-mono font-bold text-emerald-700 tabular-nums">
              {formatINR(isMis ? misTotal5Y : kvpGain)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
