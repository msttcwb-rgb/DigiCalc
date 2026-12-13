import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { BudgetLineItem } from '../types/calculator';
import { formatINR } from '../utils/formatters';

interface BudgetCustomItemsProps {
  items: BudgetLineItem[];
  onAdd: (item: BudgetLineItem) => void;
  onRemove: (id: string) => void;
}

export function BudgetCustomItems({ items, onAdd, onRemove }: BudgetCustomItemsProps) {
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState<'Needs' | 'Wants' | 'Savings' | 'Income'>('Needs');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = Number(amount);
    if (!label.trim() || !Number.isFinite(numAmt) || numAmt <= 0) return;

    onAdd({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      category: type === 'income' ? 'Income' : category,
      label: label.trim(),
      amount: numAmt,
    });
    setLabel('');
    setAmount('');
  };

  const extraIncome = items
    .filter((i) => i.type === 'income')
    .reduce((s, i) => s + i.amount, 0);
  const extraExpense = items
    .filter((i) => i.type === 'expense')
    .reduce((s, i) => s + i.amount, 0);

  return (
    <div className="mt-6 border-t border-slate-200 pt-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Custom Family Income &amp; Expense Entries
          </h3>
          <p className="text-xs text-slate-500">
            অতিরিক্ত কোনো আয় বা খরচ যোগ করুন — নিচের বিবরণ ও Print/Download শীটে স্বয়ংক্রিয়ভাবে যুক্ত হবে।
          </p>
        </div>
        {items.length > 0 && (
          <div className="text-xs text-slate-600 tabular-nums">
            Extra Income: <strong className="text-emerald-700">{formatINR(extraIncome)}</strong>
            {' · '}
            Extra Outflow: <strong className="text-orange-700">{formatINR(extraExpense)}</strong>
          </div>
        )}
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 no-print">
        <div className="sm:col-span-4">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Item name (e.g. Tuition Fee / Bonus)"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-orange-500"
          />
        </div>
        <div className="sm:col-span-2">
          <select
            value={type}
            onChange={(e) => {
              const nextType = e.target.value as 'expense' | 'income';
              setType(nextType);
              setCategory(nextType === 'income' ? 'Income' : 'Needs');
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-orange-500"
          >
            <option value="expense">Expense (-)</option>
            <option value="income">Income (+)</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <select
            value={type === 'income' ? 'Income' : category}
            disabled={type === 'income'}
            onChange={(e) =>
              setCategory(e.target.value as 'Needs' | 'Wants' | 'Savings' | 'Income')
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-orange-500 disabled:bg-slate-50 disabled:text-slate-400"
          >
            {type === 'income' ? (
              <option value="Income">Income</option>
            ) : (
              <>
                <option value="Needs">Needs</option>
                <option value="Wants">Wants</option>
                <option value="Savings">Savings</option>
              </>
            )}
          </select>
        </div>
        <div className="sm:col-span-2">
          <input
            type="number"
            min="1"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount ₹"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums outline-none focus:border-orange-500"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Entry
          </button>
        </div>
      </form>

      {items.length > 0 && (
        <div className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/60">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 px-3.5 py-2 text-sm"
            >
              <div className="min-w-0">
                <span className="font-medium text-slate-900">{item.label}</span>
                <span className="ml-2 text-xs text-slate-500">
                  {item.type === 'income' ? 'Income (+)' : `${item.category} (-)`}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`font-mono text-sm font-semibold tabular-nums ${
                    item.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                  }`}
                >
                  {item.type === 'income' ? '+' : '-'} {formatINR(item.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  className="rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 no-print"
                  aria-label={`Remove ${item.label}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
