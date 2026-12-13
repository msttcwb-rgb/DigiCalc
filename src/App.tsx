import {
  BookmarkCheck,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  History,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BobFullCommissionSheet } from './components/BobFullCommissionSheet';
import { BudgetCustomItems } from './components/BudgetCustomItems';
import { ChequeWordsPanel } from './components/ChequeWordsPanel';
import { GoldLoanPanel } from './components/GoldLoanPanel';
import { GstCalculatorPanel } from './components/GstCalculatorPanel';
import { IncomeTaxPanel } from './components/IncomeTaxPanel';
import { PostOfficePanel } from './components/PostOfficePanel';
import { SdpCalculatorPanel } from './components/SdpCalculatorPanel';
import { SendShareModal } from './components/SendShareModal';
import { SwpCalculatorPanel } from './components/SwpCalculatorPanel';
import { WbLandPanel } from './components/WbLandPanel';
import { WbsedclBillPanel } from './components/WbsedclBillPanel';
import {
  BobFullSheetState,
  computeBobFullSheet,
  createSampleBobSheet,
} from './data/bobCommissionData';
import { CALCULATORS, DIRECTORY_GROUPS } from './data/calculators';
import { UNIT_CATEGORIES } from './data/unitConverterData';
import {
  BudgetLineItem,
  CalcField,
  CalcOutput,
  CalcValues,
  CalculatorDefinition,
  HistoryEntry,
} from './types/calculator';
import {
  downloadBobExcelWorkbook,
  downloadGenericExcelWorkbook,
} from './utils/bobExcelExport';
import {
  downloadStatementCSV,
  downloadStatementHTML,
  downloadStatementTXT,
  exportHistoryCSV,
} from './utils/exportTools';
import { formatINR } from './utils/formatters';

const HISTORY_KEY = 'bcaCalcHistoryV2';
const CUSTOM_BUDGET_KEY = 'bcaHouseholdCustomItems';
const BOB_FULL_SHEET_KEY = 'msttcBobFullSheetV2';

function getDefaultValues(calc: CalculatorDefinition): CalcValues {
  const vals: CalcValues = {};
  for (const f of calc.fields) {
    vals[f.id] = f.defaultValue;
  }
  return vals;
}

export default function App() {
  const [activeId, setActiveId] = useState<string>('emi');
  const [searchQuery, setSearchQuery] = useState('');
  const [fieldValuesByCalc, setFieldValuesByCalc] = useState<Record<string, CalcValues>>(() => {
    const initial: Record<string, CalcValues> = {};
    for (const c of CALCULATORS) {
      initial[c.id] = getDefaultValues(c);
    }
    return initial;
  });

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [customBudgetItems, setCustomBudgetItems] = useState<BudgetLineItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_BUDGET_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [bobFullSheet, setBobFullSheet] = useState<BobFullSheetState>(() => {
    try {
      const raw = localStorage.getItem(BOB_FULL_SHEET_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BobFullSheetState;
        if (parsed && parsed.entries) {
          return {
            ...createSampleBobSheet(),
            ...parsed,
            agentSharePct: parsed.agentSharePct ?? 80,
            tdsRatePct: parsed.tdsRatePct ?? 2,
          };
        }
      }
    } catch {
      // Ignore invalid stored state
    }
    return createSampleBobSheet();
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [aboutTab, setAboutTab] = useState<'tools' | 'disclaimer'>('tools');
  const [aboutSearch, setAboutSearch] = useState('');
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const downloadMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_BUDGET_KEY, JSON.stringify(customBudgetItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [customBudgetItems]);

  useEffect(() => {
    try {
      localStorage.setItem(BOB_FULL_SHEET_KEY, JSON.stringify(bobFullSheet));
    } catch {
      // Ignore storage quota errors
    }
  }, [bobFullSheet]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        downloadMenuRef.current &&
        !downloadMenuRef.current.contains(e.target as Node)
      ) {
        setDownloadMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const filteredCalculators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CALCULATORS.filter((c) => {
      return (
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.cat.toLowerCase().includes(q) ||
        c.number.includes(q) ||
        c.desc.toLowerCase().includes(q)
      );
    });
  }, [searchQuery]);

  const groupedDirectory = useMemo(() => {
    const allowedIds = new Set(filteredCalculators.map((c) => c.id));
    const calcById = new Map(CALCULATORS.map((c) => [c.id, c]));
    return DIRECTORY_GROUPS.map((grp) => ({
      ...grp,
      items: grp.ids
        .filter((id) => allowedIds.has(id))
        .map((id) => calcById.get(id)!)
        .filter(Boolean),
    })).filter((grp) => grp.items.length > 0);
  }, [filteredCalculators]);

  const activeCalc = useMemo(
    () => CALCULATORS.find((c) => c.id === activeId) || CALCULATORS[0],
    [activeId]
  );

  const activeValues = fieldValuesByCalc[activeCalc.id] || getDefaultValues(activeCalc);

  // Dynamically resolve options for Multi-Unit Converter (#21)
  const resolvedFields: CalcField[] = useMemo(() => {
    if (activeCalc.id !== 'unit') return activeCalc.fields;
    const catLabel = String(activeValues.category || UNIT_CATEGORIES[0].label);
    const catObj =
      UNIT_CATEGORIES.find((c) => c.label === catLabel || c.id === catLabel) ||
      UNIT_CATEGORIES[0];
    const unitOptions = catObj.units.map((u) => u.label);

    return activeCalc.fields.map((f) => {
      if (f.id === 'fromUnit' || f.id === 'toUnit') {
        return { ...f, options: unitOptions };
      }
      return f;
    });
  }, [activeCalc, activeValues.category]);

  const calculationState = useMemo<{
    output: CalcOutput | null;
    error: string | null;
  }>(() => {
    try {
      if (activeCalc.id === 'num2words') {
        if (activeValues.amount === '' || activeValues.amount === undefined) {
          throw new Error('Please enter a valid amount up to ₹99,99,99,999.');
        }
        const amt = Number(activeValues.amount);
        if (!Number.isFinite(amt) || amt < 0 || amt > 999999999.99) {
          throw new Error('Please enter a valid amount up to ₹99,99,99,999.');
        }
      } else {
        for (const f of resolvedFields) {
          if (f.type === 'number') {
            const val = Number(activeValues[f.id]);
            if (!Number.isFinite(val)) {
              throw new Error(`${f.label} সঠিকভাবে দিন।`);
            }
            if (f.min !== undefined && val < f.min) {
              throw new Error(`${f.label} কমপক্ষে ${f.min} হতে হবে।`);
            }
            if (f.max !== undefined && val > f.max) {
              throw new Error(`${f.label} সর্বোচ্চ ${f.max} হতে পারবে।`);
            }
          }
        }
      }

      const baseOutput = activeCalc.calc(activeValues);

      // Merge custom household line items cleanly into Calculator #25 (#budget)
      if (activeCalc.id === 'budget' && customBudgetItems.length > 0) {
        const extraIncome = customBudgetItems
          .filter((i) => i.type === 'income')
          .reduce((s, i) => s + i.amount, 0);
        const extraNeeds = customBudgetItems
          .filter((i) => i.type === 'expense' && i.category === 'Needs')
          .reduce((s, i) => s + i.amount, 0);
        const extraWants = customBudgetItems
          .filter((i) => i.type === 'expense' && i.category === 'Wants')
          .reduce((s, i) => s + i.amount, 0);
        const extraSavings = customBudgetItems
          .filter((i) => i.type === 'expense' && i.category === 'Savings')
          .reduce((s, i) => s + i.amount, 0);

        const basePrimary = Number(activeValues.salaryIncome) || 0;
        const baseOther = Number(activeValues.otherIncome) || 0;
        const totalIncome = basePrimary + baseOther + extraIncome;

        const baseNeeds =
          (Number(activeValues.housing) || 0) +
          (Number(activeValues.utilities) || 0) +
          (Number(activeValues.groceries) || 0) +
          (Number(activeValues.transport) || 0) +
          (Number(activeValues.education) || 0) +
          (Number(activeValues.medical) || 0) +
          (Number(activeValues.emiInsurance) || 0) +
          extraNeeds;
        const baseWants = (Number(activeValues.lifestyle) || 0) + extraWants;
        const plannedSavings = (Number(activeValues.targetSavings) || 0) + extraSavings;

        const totalExpenses = baseNeeds + baseWants;
        const netSurplus = totalIncome - (totalExpenses + plannedSavings);
        const actualSavingsCapacity = totalIncome - totalExpenses;
        const savingsRate = totalIncome > 0 ? (actualSavingsCapacity / totalIncome) * 100 : 0;
        const pct = (val: number) =>
          totalIncome > 0 ? `${((val / totalIncome) * 100).toFixed(1)}%` : '0.0%';

        const mergedBreakdown = [...(baseOutput.breakdown || [])];
        if (mergedBreakdown[0]) {
          mergedBreakdown[0] = {
            ...mergedBreakdown[0],
            rows: [
              ...mergedBreakdown[0].rows,
              ...customBudgetItems.map((item) => [
                item.label,
                item.type === 'income' ? 'Income (+)' : item.category,
                formatINR(item.amount),
                pct(item.amount),
              ]),
            ],
            footerRow: [
              netSurplus >= 0 ? 'Remaining Surplus' : 'Budget Deficit',
              'Balance',
              formatINR(netSurplus),
              pct(netSurplus),
            ],
          };
        }
        if (mergedBreakdown[1]) {
          mergedBreakdown[1] = {
            ...mergedBreakdown[1],
            rows: [
              ['Essential Needs', formatINR(baseNeeds), pct(baseNeeds), '≤ 50.0%'],
              ['Lifestyle Wants', formatINR(baseWants), pct(baseWants), '≤ 30.0%'],
              ['Savings + Surplus', formatINR(actualSavingsCapacity), `${savingsRate.toFixed(1)}%`, '≥ 20.0%'],
            ],
          };
        }

        return {
          output: {
            ...baseOutput,
            metrics: [
              {
                label: netSurplus >= 0 ? 'Unallocated Cash Surplus' : 'Budget Deficit',
                value: formatINR(Math.abs(netSurplus)),
                tone: netSurplus >= 0 ? 'success' : 'danger',
              },
              { label: 'Total Monthly Income', value: formatINR(totalIncome), tone: 'primary' },
              { label: 'Total Living Expenses', value: formatINR(totalExpenses), tone: 'warning' },
              {
                label: 'Potential Savings Rate',
                value: `${savingsRate.toFixed(1)}% (${formatINR(actualSavingsCapacity)})`,
              },
            ],
            breakdown: mergedBreakdown,
          },
          error: null,
        };
      }

      // Full-Page Bank of Baroda BC Commission Sheet (#11)
      if (activeCalc.id === 'commission') {
        return {
          output: computeBobFullSheet(bobFullSheet).output,
          error: null,
        };
      }

      return { output: baseOutput, error: null };
    } catch (err) {
      return {
        output: null,
        error: err instanceof Error ? err.message : 'Calculation error',
      };
    }
  }, [activeCalc, activeValues, resolvedFields, customBudgetItems, bobFullSheet]);

  const handleFieldChange = (fieldId: string, rawValue: string, fieldType: string) => {
    setFieldValuesByCalc((prev) => {
      const current = { ...(prev[activeCalc.id] || getDefaultValues(activeCalc)) };
      current[fieldId] = fieldType === 'number' ? (rawValue === '' ? '' : Number(rawValue)) : rawValue;

      // Gold Loan auto-rate sync when purity changes
      if (activeCalc.id === 'gold' && fieldId === 'purity') {
        const rates: Record<string, number> = { '24K': 6500, '22K': 6000, '18K': 4500 };
        current.rate = rates[rawValue] ?? current.rate;
      }

      // Multi-Unit Converter: reset fromUnit & toUnit when category changes
      if (activeCalc.id === 'unit' && fieldId === 'category') {
        const catObj =
          UNIT_CATEGORIES.find((c) => c.label === rawValue || c.id === rawValue) ||
          UNIT_CATEGORIES[0];
        current.fromUnit = catObj.units[0]?.label || '';
        current.toUnit = catObj.units[Math.min(1, catObj.units.length - 1)]?.label || '';
      }

      // Loan Eligibility: auto-sync standard LTV, rate & tenure when switching Home Loan vs LAP property types
      if (activeCalc.id === 'loan-eligibility' && fieldId === 'loanType') {
        if (rawValue.includes('Commercial')) {
          current.ltvPct = 55;
          current.rate = 10.5;
          current.years = 12;
        } else if (rawValue.includes('Industrial') || rawValue.includes('Plot')) {
          current.ltvPct = 50;
          current.rate = 11.0;
          current.years = 10;
        } else if (rawValue.startsWith('LAP')) {
          current.ltvPct = 65;
          current.rate = 9.75;
          current.years = 15;
        } else {
          current.ltvPct = 80;
          current.rate = 8.6;
          current.years = 20;
        }
      }

      return { ...prev, [activeCalc.id]: current };
    });
  };

  const handleReset = () => {
    if (activeCalc.id === 'commission') {
      setBobFullSheet(createSampleBobSheet());
      showToast('BOB BC Commission sheet reset to sample values.');
      return;
    }
    setFieldValuesByCalc((prev) => ({
      ...prev,
      [activeCalc.id]: getDefaultValues(activeCalc),
    }));
    showToast(`${activeCalc.name} fields reset.`);
  };

  const handleSaveResult = () => {
    if (!calculationState.output) return;
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      calcId: activeCalc.id,
      calculator: `${activeCalc.number}. ${activeCalc.name}`,
      category: activeCalc.cat,
      values:
        activeCalc.id === 'commission'
          ? { sheetJson: JSON.stringify(bobFullSheet) }
          : { ...activeValues },
      metrics: calculationState.output.metrics,
      formula: calculationState.output.formula,
      breakdown: calculationState.output.breakdown,
      at: new Date().toLocaleString('en-IN'),
      timestamp: Date.now(),
    };
    setHistory((prev) => [entry, ...prev].slice(0, 100));
    showToast('Result saved to calculation history.');
  };

  const handleLoadHistoryEntry = (entry: HistoryEntry) => {
    setActiveId(entry.calcId);
    if (entry.calcId === 'commission' && typeof entry.values.sheetJson === 'string') {
      try {
        const parsed = JSON.parse(entry.values.sheetJson) as BobFullSheetState;
        if (parsed && parsed.entries) {
          setBobFullSheet({
            ...createSampleBobSheet(),
            ...parsed,
            agentSharePct: parsed.agentSharePct ?? 80,
            tdsRatePct: parsed.tdsRatePct ?? 2,
          });
        }
      } catch {
        // Ignore malformed saved sheet
      }
    } else {
      setFieldValuesByCalc((prev) => ({
        ...prev,
        [entry.calcId]: { ...entry.values },
      }));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Loaded "${entry.calculator}" inputs.`);
  };

  const metricToneClass = (tone?: string) => {
    switch (tone) {
      case 'primary':
        return 'bg-orange-50/80 border-orange-200 text-orange-950';
      case 'success':
        return 'bg-emerald-50/80 border-emerald-200 text-emerald-950';
      case 'warning':
        return 'bg-amber-50/80 border-amber-200 text-amber-950';
      case 'danger':
        return 'bg-red-50/80 border-red-200 text-red-950';
      default:
        return 'bg-slate-50/80 border-slate-200 text-slate-900';
    }
  };

  const metricLabelClass = (tone?: string) => {
    switch (tone) {
      case 'primary':
        return 'text-orange-700';
      case 'success':
        return 'text-emerald-700';
      case 'warning':
        return 'text-amber-700';
      case 'danger':
        return 'text-red-700';
      default:
        return 'text-slate-500';
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-900 flex flex-col">
      {/* Top Bar: Clean 3-Zone Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs no-print">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            Digi<span className="text-orange-600">Calc</span>
          </a>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-expanded={sidebarOpen}
              className="inline-flex items-center gap-1.5 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              {sidebarOpen ? (
                <>
                  <PanelLeftClose className="h-4 w-4 text-orange-600" />
                  Hide Menu
                </>
              ) : (
                <>
                  <PanelLeftOpen className="h-4 w-4 text-orange-600" />
                  Show Menu ({CALCULATORS.length})
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setAboutTab('tools');
                setAboutModalOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              <Info className="h-4 w-4 text-slate-500" />
              All {CALCULATORS.length} Tools
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setHistoryModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <History className="h-3.5 w-3.5 text-orange-600" />
              History ({history.length})
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        <div
          className={`grid grid-cols-1 gap-6 items-start ${
            sidebarOpen ? 'lg:grid-cols-[324px_minmax(0,1fr)]' : 'lg:grid-cols-1'
          }`}
        >
          {/* Single Left-Side Collapsible Grouped Calculator Card Menu */}
          {sidebarOpen && (
            <aside className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:sticky lg:top-20 no-print">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 px-1">
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    Calculator Directory ({filteredCalculators.length})
                  </div>
                  <div className="text-[11px] text-slate-500">
                    5 Categories · Banking, Land &amp; Utilities
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
                  title="Hide Calculator Menu"
                >
                  <PanelLeftClose className="h-3.5 w-3.5" />
                  Hide
                </button>
              </div>

              <div className="relative mt-2.5">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search 01–${CALCULATORS.length} tools...`}
                  aria-label="Search calculators"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                />
              </div>

              <nav
                aria-label="Calculator directory"
                className="mt-3 max-h-[70vh] overflow-y-auto space-y-4 pr-1"
              >
                {groupedDirectory.length === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-slate-500">
                    কোনো Calculator পাওয়া যায়নি।
                  </div>
                ) : (
                  groupedDirectory.map((group) => (
                    <div key={group.id} className="space-y-1.5">
                      <div className="flex items-center justify-between px-1 pt-0.5 text-[11px] font-bold text-slate-500">
                        <span>{group.title}</span>
                        <span className="font-mono tabular-nums text-slate-400">
                          {group.items.length}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {group.items.map((calc) => {
                          const isActive = calc.id === activeCalc.id;
                          return (
                            <button
                              key={calc.id}
                              type="button"
                              onClick={() => setActiveId(calc.id)}
                              className={`group flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                                isActive
                                  ? 'border-orange-300 bg-orange-50/75 shadow-xs'
                                  : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/80'
                              }`}
                            >
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums transition-colors ${
                                  isActive
                                    ? 'bg-orange-600 text-white'
                                    : 'bg-slate-100 text-slate-700 group-hover:bg-slate-900 group-hover:text-white'
                                }`}
                              >
                                {calc.number}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div
                                  className={`truncate text-xs font-bold ${
                                    isActive ? 'text-orange-950' : 'text-slate-900'
                                  }`}
                                >
                                  {calc.name}
                                </div>
                                <div className="mt-0.5 truncate text-[11px] text-slate-500">
                                  {calc.cat}
                                </div>
                              </div>

                              <ChevronRight
                                className={`h-4 w-4 shrink-0 transition-transform ${
                                  isActive
                                    ? 'text-orange-600 translate-x-0.5'
                                    : 'text-slate-300 group-hover:text-slate-600'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </nav>
            </aside>
          )}

          {/* Main Calculator & Detailed Breakdown Viewport */}
          <main className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-7 print-sheet">
            {/* Print-Only Formal Letterhead */}
            <div className="hidden print-only mb-5 border-b-2 border-orange-600 pb-3">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-xs font-bold text-orange-600">
                    DIGICALC
                  </div>
                  <div className="text-lg font-extrabold text-slate-900">
                    Powered by MSTTC e-MITRA
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Barai, Uttar Dinajpur, West Bengal
                  </div>
                </div>
                <div className="text-right text-xs text-slate-600">
                  <div>Developer: Taifur Ali (BCA)</div>
                  <div>Printed: {new Date().toLocaleString('en-IN')}</div>
                </div>
              </div>
            </div>

            {/* Calculator Heading */}
            <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="text-xs font-semibold text-orange-600">
                  {activeCalc.cat} · Calculator {activeCalc.number} of {CALCULATORS.length}
                </div>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-[26px] text-balance">
                  {activeCalc.number}. {activeCalc.name}
                </h1>
                <p className="mt-1 text-sm text-slate-600 max-w-2xl leading-relaxed">
                  {activeCalc.desc}
                </p>
              </div>

              {calculationState.output?.externalLink && (
                <a
                  href={calculationState.output.externalLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 no-print"
                >
                  {calculationState.output.externalLink.label}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {/* Form Inputs Grid or Full-Page BOB BC Commission Sheet */}
            <section className="mt-5" aria-label="Calculator inputs">
              {activeCalc.id === 'commission' ? (
                <BobFullCommissionSheet
                  sheet={bobFullSheet}
                  onChange={setBobFullSheet}
                  onNotify={showToast}
                />
              ) : activeCalc.id === 'num2words' ? (
                <ChequeWordsPanel
                  values={activeValues}
                  onChangeField={(fieldId, value) =>
                    setFieldValuesByCalc((prev) => ({
                      ...prev,
                      num2words: {
                        ...(prev.num2words || getDefaultValues(activeCalc)),
                        [fieldId]: value,
                      },
                    }))
                  }
                  onNotify={showToast}
                />
              ) : activeCalc.id === 'gst' ? (
                <GstCalculatorPanel
                  values={activeValues}
                  onChangeValues={(next) =>
                    setFieldValuesByCalc((prev) => ({
                      ...prev,
                      gst: next,
                    }))
                  }
                  onNotify={showToast}
                />
              ) : activeCalc.id === 'gold' ? (
                <GoldLoanPanel
                  values={activeValues}
                  onChangeValues={(next) =>
                    setFieldValuesByCalc((prev) => ({
                      ...prev,
                      gold: next,
                    }))
                  }
                />
              ) : activeCalc.id === 'income-tax' ? (
                <IncomeTaxPanel
                  values={activeValues}
                  onChangeValues={(next) =>
                    setFieldValuesByCalc((prev) => ({
                      ...prev,
                      'income-tax': next,
                    }))
                  }
                />
              ) : activeCalc.id === 'sdp' ? (
                <SdpCalculatorPanel
                  values={activeValues}
                  onChangeValues={(next) =>
                    setFieldValuesByCalc((prev) => ({
                      ...prev,
                      sdp: next,
                    }))
                  }
                />
              ) : activeCalc.id === 'land' ? (
                <WbLandPanel
                  values={activeValues}
                  onChangeValues={(next) =>
                    setFieldValuesByCalc((prev) => ({
                      ...prev,
                      land: next,
                    }))
                  }
                />
              ) : activeCalc.id === 'wbsedcl' ? (
                <WbsedclBillPanel
                  values={activeValues}
                  onChangeValues={(next) =>
                    setFieldValuesByCalc((prev) => ({
                      ...prev,
                      wbsedcl: next,
                    }))
                  }
                />
              ) : activeCalc.id === 'swp' ? (
                <SwpCalculatorPanel
                  values={activeValues}
                  onChangeValues={(next) =>
                    setFieldValuesByCalc((prev) => ({
                      ...prev,
                      swp: next,
                    }))
                  }
                />
              ) : activeCalc.id === 'post-office' ? (
                <PostOfficePanel
                  values={activeValues}
                  onChangeValues={(next) =>
                    setFieldValuesByCalc((prev) => ({
                      ...prev,
                      'post-office': next,
                    }))
                  }
                />
              ) : (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {resolvedFields.map((field) => {
                      const val = activeValues[field.id] ?? field.defaultValue;
                      return (
                        <div key={field.id} className="space-y-1.5">
                          <label
                            htmlFor={`field-${activeCalc.id}-${field.id}`}
                            className="block text-xs font-bold text-slate-700"
                          >
                            {field.label}
                          </label>

                          {field.type === 'select' ? (
                            <select
                              id={`field-${activeCalc.id}-${field.id}`}
                              value={String(val)}
                              onChange={(e) =>
                                handleFieldChange(field.id, e.target.value, 'select')
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                            >
                              {(field.options || []).map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              id={`field-${activeCalc.id}-${field.id}`}
                              type={field.type}
                              value={val}
                              min={field.min}
                              max={field.max}
                              step={field.step || (field.type === 'number' ? 'any' : undefined)}
                              placeholder={field.placeholder}
                              inputMode={field.type === 'number' ? 'decimal' : undefined}
                              onChange={(e) =>
                                handleFieldChange(field.id, e.target.value, field.type)
                              }
                              className={`w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 ${
                                field.type === 'number' ? 'tabular-nums font-mono' : ''
                              }`}
                            />
                          )}

                          {field.hint && (
                            <p className="text-[11px] text-slate-500">{field.hint}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Custom Line Items Addon for Calculator #25 Household Budget */}
                  {activeCalc.id === 'budget' && (
                    <BudgetCustomItems
                      items={customBudgetItems}
                      onAdd={(item) => {
                        setCustomBudgetItems((prev) => [...prev, item]);
                        showToast(`Added "${item.label}" to family budget.`);
                      }}
                      onRemove={(id) =>
                        setCustomBudgetItems((prev) => prev.filter((x) => x.id !== id))
                      }
                    />
                  )}
                </div>
              )}
            </section>

            {/* Validation Error */}
            {calculationState.error && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                {calculationState.error}
              </div>
            )}

            {/* Calculation Summary Metrics */}
            {calculationState.output && (
              <section className="mt-6 border-t border-slate-200 pt-6" aria-live="polite">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    Calculation Result &amp; Summary
                  </h2>
                  <span className="text-xs text-slate-500">
                    Live computed · Tabular precision
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {calculationState.output.metrics.map((metric, idx) => (
                    <div
                      key={`${metric.label}-${idx}`}
                      className={`rounded-xl border p-4 ${metricToneClass(metric.tone)}`}
                    >
                      <div className={`text-xs font-semibold ${metricLabelClass(metric.tone)}`}>
                        {metric.label}
                      </div>
                      <div className="mt-1.5 text-lg font-bold tracking-tight tabular-nums break-words">
                        {metric.value}
                      </div>
                      {metric.subtext && (
                        <div className="mt-1 text-xs text-slate-500">{metric.subtext}</div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  {calculationState.output.formula}
                </div>

                {/* Action Bar: Save, Print, Send, Download, Reset */}
                <div className="mt-5 flex flex-wrap items-center gap-2.5 no-print">
                  <button
                    type="button"
                    onClick={handleSaveResult}
                    className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-orange-700 whitespace-nowrap"
                  >
                    <BookmarkCheck className="h-4 w-4" />
                    Save Result
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Printer className="h-4 w-4" />
                    Print
                  </button>

                  <button
                    type="button"
                    onClick={() => setSendModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Send className="h-4 w-4 text-orange-600" />
                    Send / Share
                  </button>

                  <div className="relative" ref={downloadMenuRef}>
                    <button
                      type="button"
                      onClick={() => setDownloadMenuOpen((o) => !o)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Download className="h-4 w-4 text-emerald-700" />
                      Download
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                    </button>

                    {downloadMenuOpen && (
                      <div className="absolute left-0 mt-1.5 z-20 w-56 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg">
                        <button
                          type="button"
                          onClick={() => {
                            if (activeCalc.id === 'commission') {
                              downloadBobExcelWorkbook(bobFullSheet);
                              showToast('Downloaded 2-Sheet BOB Excel Workbook (.xlsx).');
                            } else {
                              downloadGenericExcelWorkbook(
                                activeCalc,
                                activeValues,
                                calculationState.output!
                              );
                              showToast('Downloaded Excel Workbook (.xlsx).');
                            }
                            setDownloadMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                          Download Excel (.xlsx)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            downloadStatementHTML(
                              activeCalc,
                              activeValues,
                              calculationState.output!
                            );
                            setDownloadMenuOpen(false);
                            showToast('Downloaded Printable HTML Report.');
                          }}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50"
                        >
                          <FileText className="h-3.5 w-3.5 text-orange-600" />
                          Download Report (.html)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            downloadStatementCSV(
                              activeCalc,
                              activeValues,
                              calculationState.output!
                            );
                            setDownloadMenuOpen(false);
                            showToast('Downloaded CSV Statement.');
                          }}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-slate-600" />
                          Download CSV (.csv)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            downloadStatementTXT(
                              activeCalc,
                              activeValues,
                              calculationState.output!
                            );
                            setDownloadMenuOpen(false);
                            showToast('Downloaded Text Receipt (.txt).');
                          }}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50"
                        >
                          <FileText className="h-3.5 w-3.5 text-slate-600" />
                          Download Receipt (.txt)
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                </div>

                {/* Detailed Breakdown Tables */}
                {calculationState.output.breakdown &&
                  calculationState.output.breakdown.length > 0 && (
                    <div className="mt-7 space-y-6 border-t border-slate-200 pt-6">
                      {calculationState.output.breakdown.map((section, sIdx) => (
                        <div key={`${section.title}-${sIdx}`}>
                          <h3 className="mb-2.5 text-sm font-bold text-slate-900">
                            {section.title}
                          </h3>
                          <div className="overflow-x-auto rounded-lg border border-slate-200">
                            <table className="w-full border-collapse text-left text-xs sm:text-sm">
                              <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                                  {section.headers.map((h, hIdx) => (
                                    <th
                                      key={hIdx}
                                      className={`px-3.5 py-2.5 font-semibold ${
                                        hIdx > 0 && hIdx === section.headers.length - 1
                                          ? 'text-right'
                                          : ''
                                      }`}
                                    >
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200 bg-white">
                                {section.rows.map((row, rIdx) => (
                                  <tr
                                    key={rIdx}
                                    className="transition-colors hover:bg-slate-50/70"
                                  >
                                    {row.map((cell, cIdx) => (
                                      <td
                                        key={cIdx}
                                        className={`px-3.5 py-2.5 text-slate-800 ${
                                          cIdx > 0 ? 'tabular-nums font-mono text-xs sm:text-[13px]' : 'font-medium'
                                        } ${
                                          cIdx > 0 && cIdx === row.length - 1
                                            ? 'text-right font-semibold text-slate-900'
                                            : ''
                                        }`}
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                              {section.footerRow && (
                                <tfoot>
                                  <tr className="border-t-2 border-slate-200 bg-orange-50/60 font-bold text-slate-900">
                                    {section.footerRow.map((cell, fIdx) => (
                                      <td
                                        key={fIdx}
                                        className={`px-3.5 py-2.5 ${
                                          fIdx > 0 ? 'tabular-nums font-mono' : ''
                                        } ${
                                          fIdx > 0 && fIdx === section.footerRow!.length - 1
                                            ? 'text-right text-orange-800'
                                            : ''
                                        }`}
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                </tfoot>
                              )}
                            </table>
                          </div>
                          {section.note && (
                            <p className="mt-2 text-xs text-slate-500">{section.note}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                {/* Rules & Highlights */}
                {calculationState.output.highlights &&
                  calculationState.output.highlights.length > 0 && (
                    <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                      <h4 className="mb-2 text-xs font-bold text-amber-900">
                        Key Rules, Compliance &amp; Verification Notes
                      </h4>
                      <ul className="space-y-1.5 text-xs leading-relaxed text-amber-900/90 list-disc pl-4">
                        {calculationState.output.highlights.map((note, idx) => (
                          <li key={idx}>{note}</li>
                        ))}
                      </ul>
                    </div>
                  )}
              </section>
            )}
          </main>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-8 border-t border-slate-200 bg-white no-print">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-5 text-xs text-slate-600 lg:flex-row lg:items-center lg:justify-between sm:px-6">
          <div className="leading-relaxed">
            <span className="font-extrabold text-slate-950">DigiCalc</span>
            {' · '}
            <span className="font-semibold text-slate-800">Powered by MSTTC e-MITRA</span>
            {' · '}
            <span>Developer: Taifur Ali (BCA) · Barai, Uttar Dinajpur, West Bengal</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-slate-500">
              Independent estimation utility · Verify official Bank, IGR WB &amp; WBSEDCL rates.
            </span>
            <button
              type="button"
              onClick={() => {
                setAboutTab('disclaimer');
                setAboutModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-orange-300 hover:bg-orange-50/70 hover:text-orange-800 whitespace-nowrap shrink-0"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-orange-600" />
              Disclaimer &amp; All {CALCULATORS.length} Tools
            </button>
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg no-print"
        >
          {toast}
        </div>
      )}

      {/* History Modal */}
      {historyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-modal-title"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 id="history-modal-title" className="text-base font-bold text-slate-900">
                  Saved Calculation History ({history.length})
                </h2>
                <p className="text-xs text-slate-500">
                  সংরক্ষিত হিসাবগুলো লোড বা CSV-তে ডাউনলোড করুন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close history"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {history.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  এখনও কোনো হিসাব Save করা হয়নি। যেকোনো হিসাবের পর <strong>Save Result</strong> চাপুন।
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {history.slice(0, 30).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {item.calculator}
                          </span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs text-slate-500 font-mono tabular-nums">
                            {item.at}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600 truncate">
                          {item.metrics
                            .slice(0, 3)
                            .map((m) => `${m.label}: ${m.value}`)
                            .join(' · ')}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            handleLoadHistoryEntry(item);
                            setHistoryModalOpen(false);
                          }}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setHistory((prev) => prev.filter((x) => x.id !== item.id))
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label="Delete entry"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {history.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3">
                <button
                  type="button"
                  onClick={() => exportHistoryCSV(history)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear History
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setHistory([]);
                        setConfirmClear(false);
                        showToast('Calculation history cleared.');
                      }}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap"
                    >
                      Confirm Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Disclaimer & All 35 Tools Modal */}
      {aboutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-modal-title"
        >
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="about-modal-title" className="text-base font-extrabold text-slate-950">
                  DigiCalc — Disclaimer &amp; All {CALCULATORS.length} Tools
                </h2>
                <p className="text-xs text-slate-500">
                  Independent estimation utility · Verify official Bank, IGR WB &amp; WBSEDCL rates before transactions.
                </p>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setAboutTab('tools')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      aboutTab === 'tools'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    All {CALCULATORS.length} Tools
                  </button>
                  <button
                    type="button"
                    onClick={() => setAboutTab('disclaimer')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      aboutTab === 'disclaimer'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    Disclaimer &amp; Verification
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setAboutModalOpen(false)}
                  className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  aria-label="Close app overview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {aboutTab === 'tools' ? (
                <div className="space-y-5">
                  {/* Search inside All 35 Tools */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={aboutSearch}
                        onChange={(e) => setAboutSearch(e.target.value)}
                        placeholder={`Filter all ${CALCULATORS.length} calculators by name, category or number...`}
                        aria-label="Filter all tools"
                        className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                      />
                    </div>
                    <div className="text-xs text-slate-500">
                      Click any tool below to open it immediately.
                    </div>
                  </div>

                  {/* Balanced 5-Category Directory: Group 1 full width, Groups 2-5 in 2x2 grid */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {(() => {
                      const q = aboutSearch.trim().toLowerCase();
                      const renderedGroups = DIRECTORY_GROUPS.map((grp, gIdx) => {
                        const items = grp.ids
                          .map((id) => CALCULATORS.find((c) => c.id === id))
                          .filter((c): c is CalculatorDefinition => Boolean(c))
                          .filter(
                            (c) =>
                              !q ||
                              c.name.toLowerCase().includes(q) ||
                              c.cat.toLowerCase().includes(q) ||
                              c.number.includes(q) ||
                              c.desc.toLowerCase().includes(q)
                          );

                        if (items.length === 0) return null;

                        const isLeadGroup = gIdx === 0 && !q;
                        return (
                          <div
                            key={grp.id}
                            className={`rounded-xl border border-slate-200 bg-slate-50/50 p-4 ${
                              isLeadGroup ? 'md:col-span-2' : ''
                            }`}
                          >
                            <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
                              <h3 className="text-xs font-extrabold text-slate-900">{grp.title}</h3>
                              <span className="font-mono text-[11px] font-semibold text-orange-700 tabular-nums">
                                {items.length} tools
                              </span>
                            </div>
                            <div
                              className={`grid grid-cols-1 gap-1.5 ${
                                isLeadGroup ? 'sm:grid-cols-2 lg:grid-cols-3' : ''
                              }`}
                            >
                              {items.map((calc) => {
                                const isCurrent = calc.id === activeCalc.id;
                                return (
                                  <button
                                    key={calc.id}
                                    type="button"
                                    onClick={() => {
                                      setActiveId(calc.id);
                                      setAboutModalOpen(false);
                                      window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                    className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                                      isCurrent
                                        ? 'border-orange-300 bg-orange-50/80 text-orange-950'
                                        : 'border-transparent bg-white/80 text-slate-700 hover:border-slate-200 hover:bg-white hover:text-orange-700'
                                    }`}
                                  >
                                    <span
                                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-[11px] font-bold tabular-nums ${
                                        isCurrent
                                          ? 'bg-orange-600 text-white'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {calc.number}
                                    </span>
                                    <span className="font-semibold truncate">{calc.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      }).filter(Boolean);

                      if (renderedGroups.length === 0) {
                        return (
                          <div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-500">
                            No calculators matched "{aboutSearch}".
                          </div>
                        );
                      }
                      return renderedGroups;
                    })()}
                  </div>

                  {/* Quick Disclaimer Strip */}
                  <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5 text-xs text-amber-950">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <span>
                        <strong>Independent Estimation Utility:</strong> Not affiliated with any Govt.
                        entity, Bank, IGR WB, or WBSEDCL. Always verify official rates before transactions.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAboutTab('disclaimer')}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100/60 whitespace-nowrap shrink-0"
                    >
                      Read Full Disclaimer &amp; Official Links
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Primary Disclaimer Notice */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
                      <ShieldAlert className="h-4 w-4 text-amber-700" />
                      Important Disclaimer &amp; Independent Estimation Notice
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-amber-950/90">
                      <strong>DigiCalc</strong> (Powered by <strong>MSTTC e-MITRA</strong>) is an
                      independent digital calculation utility developed strictly for quick estimation,
                      counter inquiries, and informational planning. It is <strong>not affiliated with,
                      endorsed by, or officially connected to</strong> any Central/State Government body,
                      Reserve Bank of India (RBI), Bank of Baroda or any public/private bank, IGR West
                      Bengal (Directorate of Registration &amp; Stamp Revenue), Income Tax Department,
                      or WBSEDCL.
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-amber-900/90">
                      হিসাবের ফলাফল শুধুমাত্র প্রাথমিক ধারণার জন্য। যেকোনো ব্যাংকিং, লোন, জমির স্ট্যাম্প ডিউটি বা
                      ইলেকট্রিক বিল সংক্রান্ত চূড়ান্ত লেনদেনের আগে সংশ্লিষ্ট সরকারি পোর্টাল বা ব্যাংক শাখা থেকে
                      সর্বশেষ অফিসিয়াল রেট যাচাই করে নিন।
                    </p>
                  </div>

                  {/* Official Verification Portals */}
                  <div>
                    <h3 className="mb-2.5 text-xs font-extrabold text-slate-900">
                      Official Portals to Verify Latest Rates Before Transactions
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {[
                        {
                          title: 'IGR West Bengal (Land & Stamp Duty)',
                          desc: 'Verify official market value, stamp duty & registration fees.',
                          url: 'https://wbregistration.gov.in',
                        },
                        {
                          title: 'WBSEDCL (WB Electricity Tariff)',
                          desc: 'Verify latest domestic/commercial slab tariffs & fixed charges.',
                          url: 'https://www.wbsedcl.in',
                        },
                        {
                          title: 'Reserve Bank of India (Banking & RBI)',
                          desc: 'Check banking guidelines, repo rates & deposit norms.',
                          url: 'https://www.rbi.org.in',
                        },
                        {
                          title: 'Income Tax Department (India)',
                          desc: 'Verify current Assessment Year tax slabs, rebate & deductions.',
                          url: 'https://www.incometax.gov.in',
                        },
                      ].map((portal) => (
                        <a
                          key={portal.url}
                          href={portal.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-orange-300 hover:bg-orange-50/40"
                        >
                          <div>
                            <div className="text-xs font-bold text-slate-900 group-hover:text-orange-700">
                              {portal.title}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500">{portal.desc}</div>
                          </div>
                          <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-orange-600" />
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* Developer & Support Card */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="text-xs font-extrabold text-slate-900">
                      Developer &amp; Support Details
                    </div>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2">
                      <div>
                        <span className="font-semibold text-slate-900">App Name:</span> DigiCalc ({CALCULATORS.length} Calculators)
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900">Powered by:</span> MSTTC e-MITRA
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900">Developer:</span> Taifur Ali (BCA)
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900">Location:</span> Barai, Uttar Dinajpur, West Bengal
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Send / Share Modal */}
      {calculationState.output && (
        <SendShareModal
          open={sendModalOpen}
          onClose={() => setSendModalOpen(false)}
          calc={activeCalc}
          values={activeValues}
          output={calculationState.output}
        />
      )}
    </div>
  );
}
