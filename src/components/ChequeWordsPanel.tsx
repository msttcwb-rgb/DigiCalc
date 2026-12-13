import { Check, Copy, Eraser, Lightbulb } from 'lucide-react';
import { useState } from 'react';
import { CalcValues } from '../types/calculator';
import {
  formatChequeWords,
  formatReadableDate,
  numberToIndianWords,
} from '../utils/formatters';

interface ChequeWordsPanelProps {
  values: CalcValues;
  onChangeField: (fieldId: string, value: string | number) => void;
  onNotify: (msg: string) => void;
}

export function ChequeWordsPanel({
  values,
  onChangeField,
  onNotify,
}: ChequeWordsPanelProps) {
  const [copied, setCopied] = useState(false);

  const rawAmount = values.amount;
  const amountNum = rawAmount === '' ? NaN : Number(rawAmount);
  const payee = String(values.payee || '').trim();
  const prefixRupees = String(values.prefixRupees ?? 'yes') !== 'no';
  const suffixOnly = String(values.suffixOnly ?? 'yes') !== 'no';
  const uppercase = String(values.textCase ?? 'UPPERCASE') !== 'Title Case';
  const includePaise = String(values.includePaise ?? 'yes') !== 'no';

  const isInvalid =
    rawAmount === '' ||
    !Number.isFinite(amountNum) ||
    amountNum < 0 ||
    amountNum > 999999999.99;

  let formattedWords = '';
  let formattedNumericBox = '₹ 0 /-';

  if (!isInvalid) {
    try {
      const info = numberToIndianWords(amountNum);
      formattedWords = formatChequeWords(info, {
        prefixRupees,
        suffixOnly,
        uppercase,
        includePaise,
      });
      formattedNumericBox = info.formattedNumericBox;
    } catch {
      formattedWords = '';
    }
  }

  const handleCopyWords = async () => {
    if (!formattedWords) return;
    try {
      await navigator.clipboard.writeText(formattedWords);
      setCopied(true);
      onNotify('Cheque words copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Unable to copy automatically.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Input Section */}
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 no-print">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Cheque Amount in Words
            </h2>
            <p className="text-xs text-slate-500">
              Convert ₹ numbers into Indian Rupees (Lakhs &amp; Crores) for cheques.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeField('amount', '')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear Amount
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="cheque-amount-input"
              className="block text-xs font-bold text-slate-700"
            >
              Enter Amount (₹)
            </label>
            <input
              id="cheque-amount-input"
              type="number"
              min="0"
              max="999999999.99"
              step="0.01"
              inputMode="decimal"
              value={rawAmount}
              placeholder="e.g., 1,25,500.50"
              onChange={(e) =>
                onChangeField(
                  'amount',
                  e.target.value === '' ? '' : Number(e.target.value)
                )
              }
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 font-mono text-base font-bold text-slate-950 tabular-nums outline-none transition-colors ${
                isInvalid
                  ? 'border-red-400 focus:border-red-600 focus:ring-2 focus:ring-red-500/15'
                  : 'border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10'
              }`}
            />
            {isInvalid ? (
              <p role="alert" className="text-xs font-semibold text-red-600">
                Please enter a valid amount up to ₹99,99,99,999.
              </p>
            ) : (
              <p className="text-[11px] text-slate-500">
                e.g., 1,25,500.50 (Supports up to ₹99,99,99,999)
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cheque-payee-input"
              className="block text-xs font-bold text-slate-700"
            >
              Payee / Party Name (Optional)
            </label>
            <input
              id="cheque-payee-input"
              type="text"
              value={payee}
              placeholder="e.g. MSTTC e-MITRA / Self"
              onChange={(e) => onChangeField('payee', e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
            />
            <p className="text-[11px] text-slate-500">
              Optional — appears on the Payee line of the Cheque Leaf preview.
            </p>
          </div>
        </div>

        {/* 4 Formatting Toggles */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-slate-200/80 pt-4 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 transition-colors hover:border-slate-300">
            <span className="text-xs font-semibold text-slate-800">
              Add &ldquo;Only&rdquo; at the end
            </span>
            <input
              type="checkbox"
              checked={suffixOnly}
              onChange={(e) =>
                onChangeField('suffixOnly', e.target.checked ? 'yes' : 'no')
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 transition-colors hover:border-slate-300">
            <span className="text-xs font-semibold text-slate-800">
              Start with &ldquo;Rupees&rdquo;
            </span>
            <input
              type="checkbox"
              checked={prefixRupees}
              onChange={(e) =>
                onChangeField('prefixRupees', e.target.checked ? 'yes' : 'no')
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2">
            <span className="text-xs font-semibold text-slate-800">
              Text Case
            </span>
            <div className="flex items-center gap-1 rounded-md bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => onChangeField('textCase', 'UPPERCASE')}
                className={`rounded px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                  uppercase
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                UPPERCASE
              </button>
              <button
                type="button"
                onClick={() => onChangeField('textCase', 'Title Case')}
                className={`rounded px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                  !uppercase
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Title Case
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 transition-colors hover:border-slate-300">
            <span className="text-xs font-semibold text-slate-800">
              Include Paise in words
            </span>
            <input
              type="checkbox"
              checked={includePaise}
              onChange={(e) =>
                onChangeField('includePaise', e.target.checked ? 'yes' : 'no')
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>
        </div>
      </div>

      {/* Cheque Leaf Preview Box */}
      <div className="rounded-xl border border-slate-300 bg-gradient-to-br from-slate-50 via-white to-sky-50/40 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-3">
            <div className="rounded border border-slate-400 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-slate-700">
              A/C PAYEE ONLY
            </div>
            <span className="text-xs font-bold text-slate-700">
              Cheque Leaf Writing Preview
            </span>
          </div>
          <div className="font-mono text-xs text-slate-600 tabular-nums">
            Date: <span className="font-semibold text-slate-900">{formatReadableDate(new Date())}</span>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {/* Payee Line */}
          <div className="flex flex-wrap items-baseline gap-2 border-b border-dashed border-slate-300 pb-2 text-xs">
            <span className="font-semibold text-slate-500">PAY:</span>
            <span className="font-bold text-slate-900">
              {payee || '______________________________________ (Payee Name)'}
            </span>
          </div>

          {/* Words & Numeric Amount Split */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_240px] lg:items-end">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-600">
                Write on Cheque (Payee Line):
              </div>
              <div className="min-h-[60px] rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-extrabold leading-relaxed tracking-wide text-slate-950">
                {isInvalid
                  ? 'Enter a valid amount above to preview cheque words.'
                  : formattedWords}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-600">
                Numeric Box Preview:
              </div>
              <div className="flex min-h-[60px] items-center justify-end rounded-lg border-2 border-slate-400 bg-white px-4 py-3 font-mono text-lg font-extrabold text-slate-950 tabular-nums">
                {isInvalid ? '₹ 0 /-' : formattedNumericBox}
              </div>
            </div>
          </div>
        </div>

        {/* Copy Words Action */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-200/80 pt-4 no-print">
          <button
            type="button"
            disabled={isInvalid || !formattedWords}
            onClick={handleCopyWords}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied!' : 'Copy Words'}
          </button>
        </div>
      </div>

      {/* Quick Tip Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-950">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <span>
          <strong>Tip:</strong> Always draw a line or write &ldquo;/-&rdquo; after the amount to prevent tampering.
        </span>
      </div>
    </div>
  );
}
