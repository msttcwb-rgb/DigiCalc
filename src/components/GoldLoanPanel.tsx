import { Scale } from 'lucide-react';
import { CalcValues } from '../types/calculator';
import { formatINR } from '../utils/formatters';

interface GoldLoanPanelProps {
  values: CalcValues;
  onChangeValues: (next: CalcValues) => void;
}

const BHORI_TO_GRAM = 11.664;
const ANA_TO_GRAM = 0.729;

const KARAT_OPTIONS = [
  { karat: '24K', purity: '99.9%', mult: 24 / 24 },
  { karat: '22K', purity: '91.6%', mult: 22 / 24 },
  { karat: '20K', purity: '83.3%', mult: 20 / 24 },
  { karat: '18K', purity: '75.0%', mult: 18 / 24 },
];

export function GoldLoanPanel({ values, onChangeValues }: GoldLoanPanelProps) {
  const bhori = Math.max(0, Number(values.bhori) || 0);
  const ana = Math.max(0, Number(values.ana) || 0);
  const grams = Math.max(0, Number(values.grams) || 0);
  const deductionGram = Math.max(0, Number(values.deductionGram) || 0);
  const purity = String(values.purity || '22K');
  const rate24k = Math.max(0, Number(values.rate24k) || 0);
  const rate = Math.max(0, Number(values.rate) || 0);
  const ltv = Math.min(90, Math.max(0, Number(values.ltv) || 75));

  const grossGrams = bhori * BHORI_TO_GRAM + ana * ANA_TO_GRAM + grams;
  const netGrams = Math.max(0, grossGrams - deductionGram);

  const totalBhori = Math.floor(netGrams / BHORI_TO_GRAM);
  const remAfterBhori = netGrams % BHORI_TO_GRAM;
  const totalAna = Math.floor(remAfterBhori / ANA_TO_GRAM);
  const remGram = Number((remAfterBhori % ANA_TO_GRAM).toFixed(3));

  const handleKaratSelect = (selectedKarat: string) => {
    const kNum = parseInt(selectedKarat, 10) || 22;
    const autoRate = Number(((rate24k * kNum) / 24).toFixed(2));
    onChangeValues({
      ...values,
      purity: selectedKarat,
      rate: autoRate,
    });
  };

  const handle24kRateChange = (raw: string) => {
    const new24k = raw === '' ? '' : Math.max(0, Number(raw));
    const kNum = parseInt(purity, 10) || 22;
    const autoRate =
      new24k === '' ? '' : Number(((Number(new24k) * kNum) / 24).toFixed(2));
    onChangeValues({
      ...values,
      rate24k: new24k,
      rate: autoRate,
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 no-print">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Gold Loan Calculator (ভরি · আনা · গ্রাম ও ক্যারেট)
            </h2>
            <p className="text-xs text-slate-500">
              ১ ভরি = ১৬ আনা = ১১.৬৬৪ গ্রাম · ১ আনা = ০.৭২৯ গ্রাম (পশ্চিমবঙ্গের প্রচলিত মাপ)
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-mono text-xs font-bold text-amber-900 tabular-nums">
            <Scale className="h-3.5 w-3.5 text-amber-700" />
            {netGrams.toFixed(3)} g ({totalBhori} ভরি {totalAna} আনা {remGram} গ্রাম)
          </div>
        </div>

        {/* Weight Boxes: Bhori, Ana, Gram, Stone Deduction */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <label
              htmlFor="gold-bhori"
              className="block text-xs font-bold text-slate-700"
            >
              Bhori (ভরি)
            </label>
            <input
              id="gold-bhori"
              type="number"
              min="0"
              step="0.5"
              value={values.bhori}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  bhori: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 tabular-nums outline-none focus:border-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="gold-ana"
              className="block text-xs font-bold text-slate-700"
            >
              Ana (আনা — 0–15)
            </label>
            <input
              id="gold-ana"
              type="number"
              min="0"
              step="0.5"
              value={values.ana}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  ana: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 tabular-nums outline-none focus:border-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="gold-grams"
              className="block text-xs font-bold text-slate-700"
            >
              Gram (গ্রাম)
            </label>
            <input
              id="gold-grams"
              type="number"
              min="0"
              step="0.01"
              value={values.grams}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  grams: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 tabular-nums outline-none focus:border-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="gold-deduction"
              className="block text-xs font-bold text-slate-700"
            >
              Stone / Wastage (পাথর বাদ - g)
            </label>
            <input
              id="gold-deduction"
              type="number"
              min="0"
              step="0.01"
              value={values.deductionGram}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  deductionGram:
                    e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 tabular-nums outline-none focus:border-slate-900"
            />
          </div>
        </div>

        {/* Karat Buttons */}
        <div className="mt-4">
          <div className="mb-1.5 text-xs font-bold text-slate-700">
            Select Purity / Karat (ক্যারেট সিলেক্ট করুন — 24K রেট থেকে অটো-হিসাব হবে)
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {KARAT_OPTIONS.map((k) => {
              const active = purity === k.karat;
              return (
                <button
                  key={k.karat}
                  type="button"
                  onClick={() => handleKaratSelect(k.karat)}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-extrabold">
                    {k.karat} ({k.purity})
                  </div>
                  <div
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-orange-100' : 'text-slate-500'
                    }`}
                  >
                    {formatINR((rate24k * k.mult))}/g
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rates & Editable Loan LTV % */}
        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200/80 pt-4 sm:grid-cols-3">
          <div className="space-y-1">
            <label
              htmlFor="gold-rate-24k"
              className="block text-xs font-bold text-slate-700"
            >
              Today&apos;s 24K Rate (₹ / Gram)
            </label>
            <input
              id="gold-rate-24k"
              type="number"
              min="0"
              step="10"
              value={values.rate24k}
              onChange={(e) => handle24kRateChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 tabular-nums outline-none focus:border-slate-900"
            />
            <p className="text-[11px] text-slate-500">
              ২৪ ক্যারেট রেট দিলে {purity} রেট অটো বসবে
            </p>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="gold-rate-applied"
              className="block text-xs font-bold text-slate-700"
            >
              Applied {purity} Rate (₹ / Gram · Editable)
            </label>
            <input
              id="gold-rate-applied"
              type="number"
              min="0"
              step="1"
              value={values.rate}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  rate: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 tabular-nums outline-none focus:border-slate-900"
            />
            <p className="text-[11px] text-slate-500">
              চাইলে নিজের বাজার দর এখানে এডিট করুন
            </p>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label
                htmlFor="gold-ltv-input"
                className="block text-xs font-bold text-slate-700"
              >
                Loan LTV % (Editable)
              </label>
              <div className="flex items-center gap-1">
                {[75, 80, 85].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChangeValues({ ...values, ltv: preset })}
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      ltv === preset
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="50"
                max="85"
                step="1"
                aria-label="Loan LTV slider"
                value={ltv}
                onChange={(e) =>
                  onChangeValues({ ...values, ltv: Number(e.target.value) })
                }
                className="flex-1 accent-orange-600"
              />
              <input
                id="gold-ltv-input"
                type="number"
                min="10"
                max="90"
                step="1"
                value={values.ltv}
                onChange={(e) =>
                  onChangeValues({
                    ...values,
                    ltv:
                      e.target.value === ''
                        ? ''
                        : Math.min(90, Math.max(0, Number(e.target.value))),
                  })
                }
                className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-sm font-bold text-slate-900 tabular-nums outline-none focus:border-slate-900"
              />
            </div>
            <p className="text-[11px] text-slate-500">
              RBI: ≤₹2.5L (85%), ₹2.5–5L (80%), &gt;₹5L (75%)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
