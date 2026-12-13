import { BookOpenCheck, ChevronDown, ChevronUp, Eraser, RotateCcw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import {
  BOB_FULL_SERVICES,
  BOB_SECTIONS_META,
  BobFullSheetState,
  BobSectionId,
  computeBobFullSheet,
  computeBobRowCommission,
  createEmptyBobSheet,
  createSampleBobSheet,
} from '../data/bobCommissionData';
import { formatINR } from '../utils/formatters';

interface BobFullCommissionSheetProps {
  sheet: BobFullSheetState;
  onChange: (next: BobFullSheetState) => void;
  onNotify: (msg: string) => void;
}

export function BobFullCommissionSheet({
  sheet,
  onChange,
  onNotify,
}: BobFullCommissionSheetProps) {
  const [sectionFilter, setSectionFilter] = useState<'all' | BobSectionId>('all');
  const [guideOpen, setGuideOpen] = useState(true);

  const computed = computeBobFullSheet(sheet);

  const updateEntry = (serviceId: string, field: 'count' | 'volume', raw: string) => {
    const parsed = raw === '' ? '' : Math.max(0, Number(raw));
    const existing = sheet.entries[serviceId] || { count: 0, volume: 0 };
    onChange({
      ...sheet,
      entries: {
        ...sheet.entries,
        [serviceId]: {
          ...existing,
          [field]: Number.isNaN(parsed as number) ? 0 : parsed,
        },
      },
    });
  };

  const visibleSections =
    sectionFilter === 'all'
      ? BOB_SECTIONS_META
      : BOB_SECTIONS_META.filter((s) => s.id === sectionFilter);

  return (
    <div className="space-y-5">
      {/* Top Sheet Controls & BC Agent Identity */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Bank of Baroda (BOB) — Full Monthly BC Commission Sheet (Pages 1–16)
            </h2>
            <p className="text-xs text-slate-500">
              সব সার্ভিসের Count ও Volume সরাসরি নিচের টেবিলে বসান — প্রতিটি স্ল্যাব ও মোট মাসিক Payout সাথে সাথে হিসাব হবে।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onChange(createSampleBobSheet());
                onNotify('Loaded sample BOB monthly BC transactions.');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 text-orange-600" />
              Load Sample Month
            </button>
            <button
              type="button"
              onClick={() => {
                onChange({
                  ...createEmptyBobSheet(),
                  agentName: sheet.agentName,
                  koCode: sheet.koCode,
                });
                onNotify('All BOB Commission rows cleared to 0.');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear All (0)
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              BC Agent / KO Name
            </label>
            <input
              type="text"
              value={sheet.agentName}
              onChange={(e) => onChange({ ...sheet, agentName: e.target.value })}
              placeholder="e.g. Taifur Ali"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              KO ID / Branch
            </label>
            <input
              type="text"
              value={sheet.koCode}
              onChange={(e) => onChange({ ...sheet, koCode: e.target.value })}
              placeholder="e.g. BOB Raiganj · KO1234"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              Agent Share % <span className="font-normal text-slate-500">(CBC {computed.cbcRetentionPct}%)</span>
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={sheet.agentSharePct ?? 80}
              onChange={(e) =>
                onChange({
                  ...sheet,
                  agentSharePct:
                    e.target.value === ''
                      ? ''
                      : Math.min(100, Math.max(0, Number(e.target.value))),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900 tabular-nums outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              TDS Rate % <span className="font-normal text-slate-500">(Sec 194H/C)</span>
            </label>
            <input
              type="number"
              min="0"
              max="30"
              step="0.5"
              value={sheet.tdsRatePct ?? 2}
              onChange={(e) =>
                onChange({
                  ...sheet,
                  tdsRatePct:
                    e.target.value === ''
                      ? ''
                      : Math.min(30, Math.max(0, Number(e.target.value))),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900 tabular-nums outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              View Sections
            </label>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value as 'all' | BobSectionId)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-orange-500"
            >
              <option value="all">All Sections (Full Page · 54 Services)</option>
              {BOB_SECTIONS_META.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.title} ({sec.pageRef})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Quick Guide Card: AEPS On-Us vs Off-Us (Simple Bengali Explanation, English Service Table Kept Intact) */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white no-print">
        <button
          type="button"
          onClick={() => setGuideOpen((prev) => !prev)}
          aria-expanded={guideOpen}
          className="flex w-full items-center justify-between gap-3 bg-slate-50/90 px-4 py-3 text-left transition-colors hover:bg-slate-100/80"
        >
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-4 w-4 shrink-0 text-orange-600" />
            <div>
              <div className="text-xs font-extrabold text-slate-900">
                AEPS On-Us ও Off-Us বোঝার সহজ গাইড (গ্রাহকের ব্যাংক অনুযায়ী পার্থক্য)
              </div>
              <div className="text-[11px] text-slate-500">
                ইংরেজি টেবিলের সার্ভিস নাম অপরিবর্তিত রাখা হয়েছে — নিচের গাইড দেখে সহজে এন্ট্রি করুন।
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 whitespace-nowrap">
            {guideOpen ? (
              <>
                Hide Guide <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Show Guide <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </span>
        </button>

        {guideOpen && (
          <div className="space-y-3 border-t border-slate-200 p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                <div className="text-xs font-extrabold text-emerald-950">
                  ১. AEPS On-Us (নিজের ব্যাংকের গ্রাহক)
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-emerald-950/90">
                  <li>
                    <strong>সহজ অর্থ:</strong> আপনার BC পয়েন্ট যে ব্যাংকের (Bank of Baroda), গ্রাহকের অ্যাকাউন্টও যদি সেই একই ব্যাংকের হয় তবে সেটি <strong>On-Us</strong>।
                  </li>
                  <li>
                    <strong>উদাহরণ:</strong> Bank of Baroda-এর গ্রাহক আপনার BOB BC পয়েন্টে আধার দিয়ে টাকা তুললে বা জমা দিলে।
                  </li>
                  <li>
                    <strong>কমিশন সুবিধা:</strong> তুলনামূলক বেশি — ক্যাশ ডিপোজিট ও উইথড্রয়ালে সর্বোচ্চ <strong>₹২৫</strong> (বর্ধিত ₹৪৯,৯০০ পর্যন্ত জমায় সর্বোচ্চ <strong>₹৪০</strong>)।
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                <div className="text-xs font-extrabold text-amber-950">
                  ২. AEPS Off-Us (অন্য ব্যাংকের গ্রাহক)
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-amber-950/90">
                  <li>
                    <strong>সহজ অর্থ:</strong> আপনার BC পয়েন্ট Bank of Baroda-এর, কিন্তু গ্রাহকের অ্যাকাউন্ট অন্য কোনো ব্যাংকের (SBI, PNB, UCO, গ্রামীণ ব্যাংক) হলে সেটি <strong>Off-Us</strong>।
                  </li>
                  <li>
                    <strong>উদাহরণ:</strong> স্টেট ব্যাংক (SBI)-এর কোনো গ্রাহক আপনার BOB পয়েন্ট থেকে আধার দিয়ে টাকা তুললে।
                  </li>
                  <li>
                    <strong>কমিশন ও নিয়ম:</strong> উইথড্রয়ালে সর্বোচ্চ <strong>₹২০</strong> পর্যন্ত। NPCI-এর নিয়ম অনুযায়ী Off-Us ক্যাশ ডিপোজিট (জমা) বর্তমানে বন্ধ আছে।
                  </li>
                </ul>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                    <th className="px-3 py-2">ধরন</th>
                    <th className="px-3 py-2">গ্রাহকের ব্যাংক</th>
                    <th className="px-3 py-2">আপনার BC পয়েন্টের ব্যাংক</th>
                    <th className="px-3 py-2">উদাহরণ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  <tr>
                    <td className="px-3 py-2 font-bold text-emerald-800 whitespace-nowrap">On-Us</td>
                    <td className="px-3 py-2 font-medium text-slate-800">Bank of Baroda</td>
                    <td className="px-3 py-2 text-slate-700">Bank of Baroda</td>
                    <td className="px-3 py-2 text-slate-600">একই ব্যাংক (নিজের ব্যাংক)</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-bold text-amber-800 whitespace-nowrap">Off-Us</td>
                    <td className="px-3 py-2 font-medium text-slate-800">SBI / PNB / অন্য ব্যাংক</td>
                    <td className="px-3 py-2 text-slate-700">Bank of Baroda</td>
                    <td className="px-3 py-2 text-slate-600">আলাদা ব্যাংক (অন্য ব্যাংক)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* All Service Sections — Full-Page Spreadsheet Input */}
      {visibleSections.map((sec) => {
        const rows = BOB_FULL_SERVICES.filter((r) => r.section === sec.id);
        const secSubtotal = computed.sectionTotals[sec.id];
        const secCount = computed.sectionCounts[sec.id];

        return (
          <div
            key={sec.id}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{sec.title}</h3>
                  <span className="text-[11px] font-semibold text-orange-700">
                    {sec.pageRef}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">{sec.subtitle}</p>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-[11px] text-slate-500">
                  {secCount} txns/accts
                </div>
                <div className="font-mono text-sm font-extrabold text-emerald-700">
                  {formatINR(secSubtotal)}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-semibold text-slate-600">
                    <th className="px-3 py-2 w-16">S.No</th>
                    <th className="px-3 py-2 min-w-[210px]">Service &amp; Official Slab</th>
                    <th className="px-3 py-2 w-28">Qty / Count</th>
                    <th className="px-3 py-2 w-40">Total Volume / Amt (₹)</th>
                    <th className="px-3 py-2 w-24 text-right">Per Unit</th>
                    <th className="px-3 py-2 w-28 text-right">Commission (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => {
                    const entry = sheet.entries[row.id] || { count: 0, volume: 0 };
                    const res = computeBobRowCommission(row, entry);
                    const hasValue = res.total > 0 || res.count > 0;

                    return (
                      <tr
                        key={row.id}
                        className={`transition-colors ${
                          hasValue ? 'bg-orange-50/35' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="px-3 py-2 font-mono text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                          {row.sNo}
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-slate-900">{row.name}</div>
                          <div className="text-[11px] text-slate-500">{row.ruleText}</div>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            aria-label={`${row.name} count`}
                            value={entry.count}
                            onChange={(e) => updateEntry(row.id, 'count', e.target.value)}
                            className="w-24 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900 tabular-nums outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
                          />
                        </td>
                        <td className="px-3 py-2">
                          {row.mode === 'flat' ? (
                            <span className="inline-block px-2 text-[11px] text-slate-400">
                              Flat fee (no vol)
                            </span>
                          ) : (
                            <input
                              type="number"
                              min="0"
                              step="any"
                              inputMode="decimal"
                              aria-label={`${row.name} volume`}
                              value={entry.volume}
                              onChange={(e) => updateEntry(row.id, 'volume', e.target.value)}
                              className="w-36 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900 tabular-nums outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
                            />
                          )}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                          {formatINR(res.perUnit)}
                        </td>
                        <td
                          className={`px-3 py-2 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                            res.total > 0 ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {formatINR(res.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      {/* Section 7: Deposit Mobilization Bonus (Pages 9-15) & Custom Adjustment */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                7. Deposit Mobilization Bonus &amp; Branch Adjustment
              </h3>
              <span className="text-[11px] font-semibold text-orange-700">Pages 9–15</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Non-SSA: 0.30%–1.60% p.a. | SSA: 0.50%–1.70% p.a. (paid monthly via CBC ESCROW; Women BC +15% extra).
            </p>
          </div>
          <div className="font-mono text-sm font-extrabold text-amber-700 tabular-nums">
            {formatINR(computed.depositMonthlyBonus + computed.customAmount)}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              BC Segment (Pages 9–15)
            </label>
            <select
              value={sheet.segment}
              onChange={(e) =>
                onChange({ ...sheet, segment: e.target.value as 'Non-SSA' | 'SSA' })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-orange-500"
            >
              <option value="Non-SSA">Non-SSA (≥1,000 A/Cs · 24 active days)</option>
              <option value="SSA">SSA (≥500 A/Cs · 21 active days)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Avg Weekly SB Balance (₹)
            </label>
            <input
              type="number"
              min="0"
              step="1000"
              value={sheet.depositBal}
              onChange={(e) =>
                onChange({
                  ...sheet,
                  depositBal: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-900 tabular-nums outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Deposit Bonus Rate (% p.a.)
            </label>
            <input
              type="number"
              min="0"
              max="3"
              step="0.05"
              value={sheet.depositRatePa}
              onChange={(e) =>
                onChange({
                  ...sheet,
                  depositRatePa:
                    e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-900 tabular-nums outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Women BC Agent (+15% Bonus)
            </label>
            <select
              value={sheet.womenBc ? 'yes' : 'no'}
              onChange={(e) => onChange({ ...sheet, womenBc: e.target.value === 'yes' })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-orange-500"
            >
              <option value="no">Standard BC Agent</option>
              <option value="yes">Women BC (+15% Extra Deposit Bonus)</option>
            </select>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Other Incentive / Adjustment Description (Optional)
            </label>
            <input
              type="text"
              value={sheet.customLabel}
              onChange={(e) => onChange({ ...sheet, customLabel: e.target.value })}
              placeholder="e.g. Special Camp Bonus / TDS / Penalty"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Adjustment Amount (₹ — negative allowed for deduction)
            </label>
            <input
              type="number"
              step="any"
              value={sheet.customAmount}
              onChange={(e) =>
                onChange({
                  ...sheet,
                  customAmount: e.target.value === '' ? '' : Number(e.target.value),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-900 tabular-nums outline-none focus:border-orange-500"
            />
          </div>
        </div>
      </div>

      {/* Sheet Bottom Totals: Gross Payout -> CBC Agent Share -> TDS -> Net Take-Home Bank Credit */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-xs">
          <tbody className="divide-y divide-slate-200">
            <tr className="bg-slate-50 font-bold text-slate-900">
              <td className="px-4 py-2.5">
                TOTAL GROSS PAYOUT FROM BANK OF BARODA (TO CBC ESCROW)
              </td>
              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                {computed.totalTxnCount} txns
              </td>
              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                {formatINR(computed.totalVolume, 0)}
              </td>
              <td className="px-4 py-2.5 text-right font-mono text-sm font-extrabold text-slate-950 tabular-nums whitespace-nowrap">
                {formatINR(computed.grandTotal)}
              </td>
            </tr>
            <tr className="bg-white text-slate-700">
              <td className="px-4 py-2 font-semibold" colSpan={3}>
                Agent Gross Share ({computed.agentSharePct}% Agent Share · {computed.cbcRetentionPct}% CBC Retention)
              </td>
              <td className="px-4 py-2 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                {formatINR(computed.agentGrossShare)}
              </td>
            </tr>
            <tr className="bg-white text-slate-700">
              <td className="px-4 py-2 font-semibold" colSpan={3}>
                Less: TDS Deduction ({computed.tdsRatePct}% under Sec 194H / 194C)
              </td>
              <td className="px-4 py-2 text-right font-mono font-bold text-amber-700 tabular-nums whitespace-nowrap">
                − {formatINR(computed.tdsDeductionAmt)}
              </td>
            </tr>
            <tr className="bg-orange-600 text-white">
              <td className="px-4 py-3 font-extrabold tracking-tight" colSpan={3}>
                NET TAKE-HOME BANK CREDIT (AFTER CBC SHARE &amp; TDS)
              </td>
              <td className="px-4 py-3 text-right font-mono text-base font-extrabold tabular-nums whitespace-nowrap">
                {formatINR(computed.netBankCredit)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Payout Comparison Cards: Standard BC vs Women BC (+15%) + Eligibility Checklist */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div
          className={`rounded-xl border p-4 ${
            !sheet.womenBc
              ? 'border-orange-300 bg-orange-50/70'
              : 'border-slate-200 bg-slate-50/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900">
              Option A: Standard BC Agent
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums">
              Gross: {formatINR(computed.standardGrossTotal)}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
              <div className="text-[11px] text-slate-500">
                {computed.agentSharePct}% Share · 2% TDS
              </div>
              <div className="mt-0.5 font-mono text-sm font-extrabold text-slate-950 tabular-nums">
                {formatINR((computed.standardGrossTotal * computed.agentSharePct) / 100 * 0.98)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
              <div className="text-[11px] text-slate-500">
                {computed.agentSharePct}% Share · 5% TDS
              </div>
              <div className="mt-0.5 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                {formatINR((computed.standardGrossTotal * computed.agentSharePct) / 100 * 0.95)}
              </div>
            </div>
          </div>
        </div>

        <div
          className={`rounded-xl border p-4 ${
            sheet.womenBc
              ? 'border-orange-300 bg-orange-50/70'
              : 'border-slate-200 bg-slate-50/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900">
              Option B: Women BC Agent (+15% Deposit Bonus)
            </span>
            <span className="font-mono text-[11px] font-bold text-emerald-700 tabular-nums">
              Gross: {formatINR(computed.womenGrossTotal)}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
              <div className="text-[11px] text-slate-500">
                {computed.agentSharePct}% Share · 2% TDS
              </div>
              <div className="mt-0.5 font-mono text-sm font-extrabold text-emerald-800 tabular-nums">
                {formatINR((computed.womenGrossTotal * computed.agentSharePct) / 100 * 0.98)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
              <div className="text-[11px] text-slate-500">
                {computed.agentSharePct}% Share · 5% TDS
              </div>
              <div className="mt-0.5 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                {formatINR((computed.womenGrossTotal * computed.agentSharePct) / 100 * 0.95)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Verification Checklist Card (Pages 9-15) */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          BOB Circular Verification Checklist (Pages 9–15)
        </div>
        <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
            <span className="font-bold text-slate-900">Minimum Accounts &amp; Active Days:</span>{' '}
            ≥1,000 SB accounts (92%–95% funded) for Non-SSA (≥500 for SSA) with transactions on ≥24 active days/month.
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
            <span className="font-bold text-slate-900">Insurance &amp; Activity Targets:</span>{' '}
            ≥40 Rural / ≥100 Urban Micro Insurance (75% cumulative), ≥10 funded PMJDY, 3 APY, or 5 RuPay card txns; PMJJBY ₹30 applies Jun–Aug.
          </div>
        </div>
      </div>
    </div>
  );
}
