import { AlertTriangle } from 'lucide-react';
import { CalcValues } from '../types/calculator';
import { formatINR } from '../utils/formatters';

interface SwpCalculatorPanelProps {
  values: CalcValues;
  onChangeValues: (next: CalcValues) => void;
}

export function SwpCalculatorPanel({
  values,
  onChangeValues,
}: SwpCalculatorPanelProps) {
  const totalInvestment = Number(values.totalInvestment) || 0;
  const monthlyWithdrawal = Number(values.monthlyWithdrawal) || 0;
  const annualReturn = Number(values.annualReturn) || 0;
  const tenureYears = Math.max(1, Math.round(Number(values.tenureYears) || 1));

  const totalMonths = tenureYears * 12;
  const monthlyRate = Math.pow(1 + annualReturn / 100, 1 / 12) - 1;

  let currentBalance = totalInvestment;
  let totalWithdrawn = 0;
  let monthsLasted = 0;
  let isDepletedEarly = false;

  for (let month = 1; month <= totalMonths; month++) {
    const monthlyInterest = currentBalance * monthlyRate;
    currentBalance += monthlyInterest;

    if (currentBalance >= monthlyWithdrawal) {
      currentBalance -= monthlyWithdrawal;
      totalWithdrawn += monthlyWithdrawal;
      monthsLasted = month;
    } else {
      totalWithdrawn += currentBalance;
      currentBalance = 0;
      monthsLasted = month;
      isDepletedEarly = true;
      break;
    }
  }

  const finalBalance = Math.round(currentBalance);
  const totalWithdrawnRounded = Math.round(totalWithdrawn);
  const totalValueSum = totalWithdrawnRounded + finalBalance;
  const withdrawnSharePct =
    totalValueSum > 0 ? Math.min(100, (totalWithdrawnRounded / totalValueSum) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 no-print">
        <div className="mb-3">
          <h2 className="text-sm font-extrabold text-slate-900">
            SWP Calculator (Systematic Withdrawal Plan)
          </h2>
          <p className="text-xs text-slate-500">
            এককালীন মূলধন থেকে প্রতি মাসে নির্দিষ্ট টাকা তোলার পর অবশিষ্ট ফান্ড কত বছর থাকবে তা হিসাব করুন।
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label
              htmlFor="swp-investment"
              className="block text-xs font-bold text-slate-700"
            >
              Total Investment (₹)
            </label>
            <input
              id="swp-investment"
              type="number"
              min="1000"
              step="10000"
              value={values.totalInvestment}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  totalInvestment:
                    e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="swp-withdrawal"
              className="block text-xs font-bold text-slate-700"
            >
              Monthly Withdrawal (₹)
            </label>
            <input
              id="swp-withdrawal"
              type="number"
              min="100"
              step="500"
              value={values.monthlyWithdrawal}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  monthlyWithdrawal:
                    e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="swp-return"
              className="block text-xs font-bold text-slate-700"
            >
              Expected Return (% p.a.)
            </label>
            <input
              id="swp-return"
              type="number"
              min="0"
              max="30"
              step="0.5"
              value={values.annualReturn}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  annualReturn:
                    e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="swp-years"
              className="block text-xs font-bold text-slate-700"
            >
              Time Period (Years)
            </label>
            <input
              id="swp-years"
              type="number"
              min="1"
              max="50"
              step="1"
              value={values.tenureYears}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  tenureYears:
                    e.target.value === ''
                      ? ''
                      : Math.min(50, Math.max(1, Math.round(Number(e.target.value)))),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
          </div>
        </div>
      </div>

      {/* Early Depletion Red Warning Banner */}
      {isDepletedEarly && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-4 text-xs font-semibold text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            ⚠️ সতর্কতা: এই হারে টাকা তুললে আপনার ফান্ড{' '}
            <span className="font-mono font-extrabold">
              {monthsLasted} মাস ({(monthsLasted / 12).toFixed(1)} বছর)
            </span>{' '}
            পর শেষ হয়ে যাবে।
          </div>
        </div>
      )}

      {/* Visual Comparison Bar: Total Withdrawn vs Final Balance */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-800">
            SWP Payout vs Remaining Corpus Comparison
          </span>
          <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
            Withdrawn {withdrawnSharePct.toFixed(1)}% · Balance {(100 - withdrawnSharePct).toFixed(1)}%
          </span>
        </div>

        <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100 flex">
          <div
            className="h-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${withdrawnSharePct}%` }}
            title={`Total Withdrawn: ${formatINR(totalWithdrawnRounded, 0)}`}
          />
          <div
            className="h-full bg-orange-500 transition-all duration-300"
            style={{ width: `${100 - withdrawnSharePct}%` }}
            title={`Final Balance: ${formatINR(finalBalance, 0)}`}
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            <span className="text-slate-600">Total Withdrawn:</span>
            <span className="font-mono font-bold text-slate-950 tabular-nums">
              {formatINR(totalWithdrawnRounded, 0)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-orange-500" />
            <span className="text-slate-600">Final Balance Remaining:</span>
            <span className="font-mono font-bold text-slate-950 tabular-nums">
              {formatINR(finalBalance, 0)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
