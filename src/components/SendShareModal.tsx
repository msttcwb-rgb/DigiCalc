import { Check, Copy, Mail, MessageCircle, Share2, X } from 'lucide-react';
import { useState } from 'react';
import { CalculatorDefinition, CalcOutput, CalcValues } from '../types/calculator';
import { buildSummaryText } from '../utils/exportTools';

interface SendShareModalProps {
  open: boolean;
  onClose: () => void;
  calc: CalculatorDefinition;
  values: CalcValues;
  output: CalcOutput;
}

export function SendShareModal({
  open,
  onClose,
  calc,
  values,
  output,
}: SendShareModalProps) {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const summaryText = buildSummaryText(calc, values, output);
  const encodedText = encodeURIComponent(summaryText);
  const emailSubject = encodeURIComponent(
    `DigiCalc — ${calc.number}. ${calc.name} Statement`
  );
  const mailtoHref = `mailto:${encodeURIComponent(recipientEmail.trim())}?subject=${emailSubject}&body=${encodedText}`;
  const whatsappHref = `https://wa.me/?text=${encodedText}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${calc.number}. ${calc.name}`,
          text: summaryText,
        });
      } catch {
        // User cancelled or share unavailable
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 id="send-modal-title" className="text-base font-bold text-slate-900">
              Send &amp; Share Statement
            </h3>
            <p className="text-xs text-slate-500">
              {calc.number}. {calc.name} · {calc.cat}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <label
              htmlFor="send-email-input"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Recipient Email (Optional, for Email Send)
            </label>
            <input
              id="send-email-input"
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="client@example.com"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" />
              Send via WhatsApp
            </a>

            <a
              href={mailtoHref}
              className="flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <Mail className="h-4 w-4" />
              Send via Email
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="sm:col-span-2 flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied Summary' : 'Copy Full Summary'}
            </button>
          </div>

          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-800 transition-colors hover:bg-orange-100"
            >
              <Share2 className="h-4 w-4" />
              Share via Device Share Sheet
            </button>
          )}

          <div>
            <div className="mb-1 text-xs font-semibold text-slate-600">Preview</div>
            <pre className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-700 whitespace-pre-wrap">
              {summaryText}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
