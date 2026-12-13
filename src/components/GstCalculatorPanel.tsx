import { Check, Copy, Eraser, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { CalcValues } from '../types/calculator';
import { formatINR } from '../utils/formatters';

interface GstCalculatorPanelProps {
  values: CalcValues;
  onChangeValues: (next: CalcValues) => void;
  onNotify: (msg: string) => void;
}

const GST_SLABS: { rate: number; label: string }[] = [
  { rate: 0.25, label: '0.25%' },
  { rate: 3, label: '3% (সোনা/গয়না)' },
  { rate: 5, label: '5%' },
  { rate: 12, label: '12%' },
  { rate: 18, label: '18%' },
  { rate: 28, label: '28%' },
];

export function GstCalculatorPanel({
  values,
  onChangeValues,
  onNotify,
}: GstCalculatorPanelProps) {
  const [copied, setCopied] = useState(false);

  const rawAmount = values.amount;
  const amount = Math.max(0, Number(rawAmount) || 0);
  const rawRate = values.rate;
  const gstRate = Math.max(0, Number(rawRate) || 0);
  const mode = String(values.mode || 'Add GST');
  const split = String(values.split || 'CGST + SGST');
  const isInclusive = mode === 'Remove GST';
  const isInterState = split === 'IGST';

  let baseAmount = 0;
  let gstAmount = 0;
  let totalAmount = 0;

  if (isInclusive) {
    totalAmount = amount;
    baseAmount = (amount * 100) / (100 + gstRate);
    gstAmount = totalAmount - baseAmount;
  } else {
    baseAmount = amount;
    gstAmount = (amount * gstRate) / 100;
    totalAmount = baseAmount + gstAmount;
  }

  const cgst = isInterState ? 0 : gstAmount / 2;
  const sgst = isInterState ? 0 : gstAmount / 2;
  const igst = isInterState ? gstAmount : 0;
  const halfRateLabel = (gstRate / 2).toFixed(2).replace(/\.00$/, '');

  const handleCopySummary = async () => {
    const lines = [
      `GST Bill Summary (${isInclusive ? 'Remove GST / Inclusive' : 'Add GST / Exclusive'})`,
      `Net / Base Amount: ${formatINR(baseAmount)}`,
      `Total GST (${gstRate}%): ${formatINR(gstAmount)}`,
      ...(isInterState
        ? [`IGST (${gstRate}%): ${formatINR(igst)}`]
        : [
            `CGST (${halfRateLabel}%): ${formatINR(cgst)}`,
            `SGST (${halfRateLabel}%): ${formatINR(sgst)}`,
          ]),
      `Total / Gross Bill: ${formatINR(totalAmount)}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      onNotify('GST bill summary copied to clipboard.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Unable to copy automatically.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 no-print">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              GST Calculator (দোকানদার ও ব্যবসার জন্য)
            </h2>
            <p className="text-xs text-slate-500">
              Add GST (+ GST) বা Remove GST (- GST), স্ল্যাব ও Intra-State / Inter-State সহজে সিলেক্ট করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeValues({ ...values, amount: 0 })}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear Amount
          </button>
        </div>

        {/* Amount + Custom Rate */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="gst-amount-input"
              className="block text-xs font-bold text-slate-700"
            >
              Amount / টাকার পরিমাণ (₹)
            </label>
            <input
              id="gst-amount-input"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={rawAmount}
              placeholder="e.g., 10000"
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  amount: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-base font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="gst-custom-rate"
              className="block text-xs font-bold text-slate-700"
            >
              Custom GST Rate / ট্যাক্সের হার (%)
            </label>
            <input
              id="gst-custom-rate"
              type="number"
              min="0"
              max="100"
              step="0.25"
              inputMode="decimal"
              value={rawRate}
              onChange={(e) =>
                onChangeValues({
                  ...values,
                  rate: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-base font-bold text-slate-950 tabular-nums outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
            />
          </div>
        </div>

        {/* Quick Slab Buttons */}
        <div className="mt-4">
          <div className="mb-1.5 text-xs font-bold text-slate-700">
            GST Slab / জনপ্রিয় ট্যাক্স স্ল্যাব
          </div>
          <div className="flex flex-wrap gap-2">
            {GST_SLABS.map((slab) => {
              const active = gstRate === slab.rate;
              return (
                <button
                  key={slab.rate}
                  type="button"
                  onClick={() => onChangeValues({ ...values, rate: slab.rate })}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {slab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* GST Mode + Transaction Type Toggles */}
        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200/80 pt-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">
              GST Mode (হিসাবের ধরন)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeValues({ ...values, mode: 'Add GST' })}
                className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                  !isInclusive
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                + Add GST (Exclusive)
              </button>
              <button
                type="button"
                onClick={() => onChangeValues({ ...values, mode: 'Remove GST' })}
                className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                  isInclusive
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                − Remove GST (Inclusive)
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">
              Transaction Type (লেনদেনের ধরন)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeValues({ ...values, split: 'CGST + SGST' })}
                className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                  !isInterState
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                Intra-State (WB · CGST+SGST)
              </button>
              <button
                type="button"
                onClick={() => onChangeValues({ ...values, split: 'IGST' })}
                className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                  isInterState
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                Inter-State (Outside · IGST)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Reverse GST Quick Example & Copy Summary */}
      <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 sm:flex-row sm:items-center sm:justify-between no-print">
        <div className="flex items-start gap-2 text-xs text-amber-950">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            <strong>Reverse GST উদাহরণ:</strong> কাস্টমার ₹1,180 দিলে (18% GST সহ), আসল দাম ₹1,000 এবং ট্যাক্স ₹180 (₹90 CGST + ₹90 SGST)।
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              onChangeValues({
                amount: 1180,
                rate: 18,
                mode: 'Remove GST',
                split: 'CGST + SGST',
              })
            }
            className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100/70 whitespace-nowrap"
          >
            Try ₹1,180 Reverse
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied!' : 'Copy Bill Summary'}
          </button>
        </div>
      </div>
    </div>
  );
}
