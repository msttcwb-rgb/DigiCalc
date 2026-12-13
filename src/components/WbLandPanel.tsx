import { CalcValues } from '../types/calculator';
import { formatINR, formatNum } from '../utils/formatters';

interface WbLandPanelProps {
  values: CalcValues;
  onChangeValues: (next: CalcValues) => void;
}

const LAND_UNITS = [
  'Shatak / Decimal',
  'Katha',
  'Bigha',
  'Acre',
  'Sq. Ft.',
  'Sq. Meter',
];

const UNIT_FACTORS: Record<string, number> = {
  'Sq. Ft.': 1.0,
  'Shatak / Decimal': 435.6,
  Katha: 720.0,
  Bigha: 14400.0,
  Acre: 43560.0,
  'Sq. Meter': 10.7639,
};

export function WbLandPanel({ values, onChangeValues }: WbLandPanelProps) {
  const measureMode = String(values.measureMode || 'Direct Area');
  const inputValue = values.inputValue;
  const inputUnit = String(values.inputUnit || 'Katha');
  const lengthFt = values.lengthFt;
  const widthFt = values.widthFt;
  const ratePerUnit = values.ratePerUnit;
  const areaType = String(values.areaType || 'Rural / Panchayat Area (5%)');

  const isTape = measureMode === 'Length × Width';
  const unitFactor = UNIT_FACTORS[inputUnit] ?? 1.0;
  const totalSqFt = isTape
    ? (Number(lengthFt) || 0) * (Number(widthFt) || 0)
    : (Number(inputValue) || 0) * unitFactor;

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

  const rateUnitQty = isTape ? totalSqFt / unitFactor : Number(inputValue) || 0;
  const totalValue = Math.round(rateUnitQty * (Number(ratePerUnit) || 0));
  const isUrban = areaType.includes('Urban');
  let stampDutyPct = isUrban ? 6.0 : 5.0;
  if (totalValue > 10000000) stampDutyPct += 1.0;

  const stampDuty = Math.round((totalValue * stampDutyPct) / 100);
  const regFee = Math.round((totalValue * 1.0) / 100);
  const totalGovtCost = stampDuty + regFee;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 no-print">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              পশ্চিমবঙ্গ জমির পরিমাপ ও মূল্যায়ন (WB Land &amp; IGR Valuation)
            </h2>
            <p className="text-xs text-slate-500">
              ১ শতক = 435.6 বর্গফুট · ১ কাঠা = 720 বর্গফুট · ১ বিঘা = 20 কাঠা (14,400 Sq.Ft.) · ১ ছটাক = 45 Sq.Ft.
            </p>
          </div>
        </div>

        {/* Mode Tabs: Direct Area vs Length x Width */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          {['Direct Area', 'Length × Width'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeValues({ ...values, measureMode: mode })}
              className={`rounded-lg border px-3 py-2.5 text-xs font-bold transition-colors ${
                measureMode === mode
                  ? 'border-orange-600 bg-orange-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {mode === 'Direct Area'
                ? 'Direct Area Mode (সরাসরি পরিমাণ)'
                : 'Length × Width Mode (ফিতে দিয়ে মাপ)'}
            </button>
          ))}
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {!isTape ? (
            <div className="space-y-1.5">
              <label
                htmlFor="land-input-val"
                className="block text-xs font-bold text-slate-700"
              >
                Area Value (জমির পরিমাণ)
              </label>
              <input
                id="land-input-val"
                type="number"
                min="0"
                step="any"
                value={inputValue}
                onChange={(e) =>
                  onChangeValues({
                    ...values,
                    inputValue:
                      e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="land-length-ft"
                  className="block text-xs font-bold text-slate-700"
                >
                  Length (দৈর্ঘ্য ft)
                </label>
                <input
                  id="land-length-ft"
                  type="number"
                  min="0"
                  step="any"
                  value={lengthFt}
                  onChange={(e) =>
                    onChangeValues({
                      ...values,
                      lengthFt:
                        e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="land-width-ft"
                  className="block text-xs font-bold text-slate-700"
                >
                  Width (প্রস্থ ft)
                </label>
                <input
                  id="land-width-ft"
                  type="number"
                  min="0"
                  step="any"
                  value={widthFt}
                  onChange={(e) =>
                    onChangeValues({
                      ...values,
                      widthFt:
                        e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
                />
              </div>
            </div>
          )}

          {/* Unit Dropdown (also dictates rate basis) */}
          <div className="space-y-1.5">
            <label
              htmlFor="land-unit-select"
              className="block text-xs font-bold text-slate-700"
            >
              {isTape ? 'Valuation Unit (দরের একক)' : 'Select Unit (জমির একক)'}
            </label>
            <select
              id="land-unit-select"
              value={inputUnit}
              onChange={(e) => onChangeValues({ ...values, inputUnit: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-slate-900"
            >
              {LAND_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          {/* Rate per Selected Unit */}
          <div className="space-y-1.5">
            <label
              htmlFor="land-rate-unit"
              className="block text-xs font-bold text-slate-700"
            >
              Rate per {inputUnit} (₹)
            </label>
            <input
              id="land-rate-unit"
              type="number"
              min="0"
              step="500"
              value={ratePerUnit}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  ratePerUnit:
                    e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900"
            />
          </div>
        </div>

        {/* Property Location Toggle (Rural 5% vs Urban 6%) */}
        <div className="mt-4 border-t border-slate-200/80 pt-4">
          <div className="mb-1.5 text-xs font-bold text-slate-700">
            Property Location — West Bengal Stamp Duty &amp; Registration Fee
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              {
                val: 'Rural / Panchayat Area (5%)',
                title: 'Rural / Panchayat Area (5% Stamp Duty + 1% Reg.)',
              },
              {
                val: 'Urban / Municipality (6%)',
                title: 'Urban / Municipality Area (6% Stamp Duty + 1% Reg.)',
              },
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => onChangeValues({ ...values, areaType: opt.val })}
                className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors text-left ${
                  areaType === opt.val
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Traditional WB Format Banner */}
      <div className="rounded-xl border border-orange-200 bg-orange-50/75 p-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-bold text-orange-800">
              Traditional West Bengal Format (বিঘা · কাঠা · ছটাক)
            </div>
            <div className="mt-0.5 text-lg font-extrabold text-orange-950">
              {formattedBKC}
            </div>
          </div>
          <div className="font-mono text-xs font-bold text-orange-900 tabular-nums">
            মোট ক্ষেত্রফল: {formatNum(totalSqFt, 2)} Sq. Ft.
          </div>
        </div>
      </div>

      {/* Conversion Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'শতক (Shatak)', val: formatNum(shatak, 4) },
          { label: 'কাঠা (Katha)', val: formatNum(katha, 4) },
          { label: 'বিঘা (Bigha)', val: formatNum(bigha, 4) },
          { label: 'একর (Acre)', val: formatNum(acre, 4) },
          { label: 'ছটাক (Chatak)', val: formatNum(chatakTotal, 2) },
          { label: 'বর্গমিটার (Sq.m)', val: formatNum(sqMeter, 2) },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-slate-200 bg-white p-3"
          >
            <div className="text-[11px] font-semibold text-slate-500">
              {item.label}
            </div>
            <div className="mt-1 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
              {item.val}
            </div>
          </div>
        ))}
      </div>

      {/* IGR Valuation Summary Card */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/80 pb-2.5">
          <div className="text-xs font-extrabold text-emerald-950">
            IGR Market Valuation &amp; Govt. Registration Estimate
          </div>
          {totalValue > 10000000 && (
            <span className="rounded border border-amber-300 bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
              +1% Surcharge Applied (&gt; ₹1 Crore)
            </span>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <div className="text-[11px] font-semibold text-emerald-800">
              Total Land Value
            </div>
            <div className="mt-0.5 font-mono text-base font-extrabold text-emerald-950 tabular-nums">
              {formatINR(totalValue, 0)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-emerald-800">
              Stamp Duty ({stampDutyPct}%)
            </div>
            <div className="mt-0.5 font-mono text-base font-extrabold text-slate-900 tabular-nums">
              {formatINR(stampDuty, 0)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-emerald-800">
              Registration Fee (1%)
            </div>
            <div className="mt-0.5 font-mono text-base font-extrabold text-slate-900 tabular-nums">
              {formatINR(regFee, 0)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-emerald-800">
              Total Govt. Cost
            </div>
            <div className="mt-0.5 font-mono text-base font-extrabold text-orange-700 tabular-nums">
              {formatINR(totalGovtCost, 0)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
