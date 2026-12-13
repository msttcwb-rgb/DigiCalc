import { CalcValues } from '../types/calculator';

interface SdpCalculatorPanelProps {
  values: CalcValues;
  onChangeValues: (next: CalcValues) => void;
}

const TENURE_PRESETS = [12, 24, 36, 48, 60];

export function SdpCalculatorPanel({
  values,
  onChangeValues,
}: SdpCalculatorPanelProps) {
  const monthlyDeposit = values.monthlyDeposit;
  const totalMonths = Number(values.totalMonths) || 0;
  const annualRate = values.annualInterestRate;
  const seniorBonus = String(values.seniorBonus || 'Standard (0%)');
  const compounding = String(values.compounding || 'Quarterly (4 / Year)');

  const extraRate = seniorBonus.includes('+0.50%')
    ? 0.5
    : seniorBonus.includes('+0.25%')
      ? 0.25
      : 0;
  const effectiveRate = (Number(annualRate) || 0) + extraRate;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 no-print">
        <div className="mb-3">
          <h2 className="text-sm font-extrabold text-slate-900">
            SDP (Systematic Deposit Plan) — Banking &amp; Deposit
          </h2>
          <p className="text-xs text-slate-500">
            প্রতি মাসের কিস্তিকে আলাদা Fixed Deposit (FD) ধরে Quarterly বা Yearly কম্পাউন্ড ইন্টারেস্ট হিসাব হয়।
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Monthly Deposit Amount */}
          <div className="space-y-1.5">
            <label
              htmlFor="sdp-monthly"
              className="block text-xs font-bold text-slate-700"
            >
              Monthly Deposit Amount (₹)
            </label>
            <input
              id="sdp-monthly"
              type="number"
              min="100"
              step="500"
              value={monthlyDeposit}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  monthlyDeposit:
                    e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
          </div>

          {/* Number of Deposits / Tenure */}
          <div className="space-y-1.5">
            <label
              htmlFor="sdp-months"
              className="block text-xs font-bold text-slate-700"
            >
              Number of Deposits / Tenure (Months)
            </label>
            <input
              id="sdp-months"
              type="number"
              min="1"
              max="240"
              step="1"
              value={values.totalMonths}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  totalMonths:
                    e.target.value === ''
                      ? ''
                      : Math.min(240, Math.max(1, Math.round(Number(e.target.value)))),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {TENURE_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeValues({ ...values, totalMonths: m })}
                  className={`rounded border px-2 py-0.5 font-mono text-[11px] font-bold transition-colors ${
                    totalMonths === m
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          {/* Interest Rate */}
          <div className="space-y-1.5">
            <label
              htmlFor="sdp-rate"
              className="block text-xs font-bold text-slate-700"
            >
              Interest Rate (% p.a.)
            </label>
            <input
              id="sdp-rate"
              type="number"
              min="0"
              max="30"
              step="0.1"
              value={annualRate}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  annualInterestRate:
                    e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
            <p className="text-[11px] text-slate-500">
              Effective Rate: <span className="font-mono font-bold text-slate-800">{effectiveRate.toFixed(2)}% p.a.</span>
            </p>
          </div>
        </div>

        {/* Senior Citizen Toggle + Compounding Frequency */}
        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200/80 pt-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">
              Senior Citizen Extra Interest Toggle
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { val: 'Standard (0%)', label: 'Standard' },
                { val: 'Senior Citizen (+0.25%)', label: 'Senior +0.25%' },
                { val: 'Senior Citizen (+0.50%)', label: 'Senior +0.50%' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeValues({ ...values, seniorBonus: opt.val })}
                  className={`rounded-lg border px-2 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                    seniorBonus === opt.val
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">
              Compounding Frequency
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { val: 'Quarterly (4 / Year)', label: 'Quarterly (4/yr · India)' },
                { val: 'Yearly (1 / Year)', label: 'Yearly (1/yr)' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeValues({ ...values, compounding: opt.val })}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                    compounding === opt.val
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
