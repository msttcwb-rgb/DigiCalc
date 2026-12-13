import { AlertCircle } from 'lucide-react';
import { CalcValues } from '../types/calculator';

interface WbsedclBillPanelProps {
  values: CalcValues;
  onChangeValues: (next: CalcValues) => void;
}

export function WbsedclBillPanel({
  values,
  onChangeValues,
}: WbsedclBillPanelProps) {
  const cycle = String(values.cycle || 'Quarterly (3 Months)');
  const category = String(values.category || 'Rural A(DM-R)');
  const units = values.units;
  const loadKva = values.loadKva;
  const mvcaRate = values.mvcaRate;
  const applySubsidy = String(values.applySubsidy || 'yes') !== 'no';
  const applyRebate = String(values.applyRebate || 'yes') !== 'no';

  const isQuarterly = cycle.startsWith('Quarterly');
  const maxSubsidyUnits = isQuarterly ? 900 : 300;
  const numericUnits = Number(units) || 0;
  const overSubsidyLimit = numericUnits > maxSubsidyUnits;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 no-print">
        <div className="mb-3">
          <h2 className="text-sm font-extrabold text-slate-900">
            WBSEDCL Domestic Electricity Bill (WBERC 2025-26 Tariff)
          </h2>
          <p className="text-xs text-slate-500">
            Quarterly (3 Months) বা Monthly (Smart Meter) বিল, Rural/Urban স্ল্যাব, Govt. ভর্তুকি ও 2% অনলাইন রিবেট হিসাব করুন।
          </p>
        </div>

        {/* Cycle + Area Category Selectors */}
        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">
              Billing Cycle (বিলের ধরন)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {['Quarterly (3 Months)', 'Monthly (Smart Meter)'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChangeValues({ ...values, cycle: c })}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors ${
                    cycle === c
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">
              Consumer Area Type (এলাকা)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {['Rural A(DM-R)', 'Urban A(DM-U)'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChangeValues({ ...values, category: cat })}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors ${
                    category === cat
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {cat === 'Rural A(DM-R)'
                    ? 'Rural — A(DM-R)'
                    : 'Urban — A(DM-U)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Numeric Inputs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label
              htmlFor="wbsedcl-units"
              className="block text-xs font-bold text-slate-700"
            >
              Total Units Consumed (kWh)
            </label>
            <input
              id="wbsedcl-units"
              type="number"
              min="0"
              step="1"
              value={units}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  units:
                    e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="wbsedcl-kva"
              className="block text-xs font-bold text-slate-700"
            >
              Sanctioned Load (kVA)
            </label>
            <input
              id="wbsedcl-kva"
              type="number"
              min="0.2"
              step="0.1"
              value={loadKva}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  loadKva:
                    e.target.value === '' ? '' : Math.max(0.2, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
            <p className="text-[11px] text-slate-500">
              Fixed Charge: ₹30 / kVA / month
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="wbsedcl-mvca"
              className="block text-xs font-bold text-slate-700"
            >
              MVCA Rate (₹ / Unit)
            </label>
            <input
              id="wbsedcl-mvca"
              type="number"
              min="0"
              step="0.01"
              value={mvcaRate}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  mvcaRate:
                    e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
            <p className="text-[11px] text-slate-500">
              Current WBERC avg: ₹0.23/unit
            </p>
          </div>
        </div>

        {/* Toggles */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-4 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50">
            <div>
              <div>Apply Govt. Subsidy</div>
              <div className="text-[11px] font-normal text-slate-500">
                Valid only if ≤ {maxSubsidyUnits} units ({cycle})
              </div>
            </div>
            <input
              type="checkbox"
              checked={applySubsidy}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  applySubsidy: e.target.checked ? 'yes' : 'no',
                })
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50">
            <div>
              <div>2% Timely / Online Rebate</div>
              <div className="text-[11px] font-normal text-slate-500">
                2% discount on slab energy charge
              </div>
            </div>
            <input
              type="checkbox"
              checked={applyRebate}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  applyRebate: e.target.checked ? 'yes' : 'no',
                })
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>
        </div>

        {overSubsidyLimit && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>{numericUnits} units</strong> exceeds the {maxSubsidyUnits}-unit limit ({cycle}). Government subsidy is disabled and 10% Electricity Duty applies automatically.
            </span>
          </div>
        )}
      </div>

      {/* Disclaimer */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600">
        Note: This is an approximate estimate based on WBERC tariff slabs. Actual WBSEDCL bills may vary slightly due to arrears, LPSC, or slab adjustments.
      </div>
    </div>
  );
}
