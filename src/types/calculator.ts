export type FieldType = 'number' | 'text' | 'select' | 'date';

export interface CalcField {
  id: string;
  label: string;
  type: FieldType;
  defaultValue: string | number;
  options?: string[];
  step?: string;
  min?: number;
  max?: number;
  placeholder?: string;
  hint?: string;
}

export type MetricTone = 'default' | 'primary' | 'success' | 'warning' | 'danger';

export interface MetricItem {
  label: string;
  value: string;
  tone?: MetricTone;
  subtext?: string;
}

export interface BreakdownSection {
  title: string;
  headers: string[];
  rows: string[][];
  footerRow?: string[];
  note?: string;
}

export interface CalcOutput {
  metrics: MetricItem[];
  formula: string;
  breakdown?: BreakdownSection[];
  highlights?: string[];
  externalLink?: {
    label: string;
    url: string;
  };
}

export type CalcValues = Record<string, string | number>;

export interface CalculatorDefinition {
  id: string;
  number: string;
  cat: string;
  name: string;
  shortName?: string;
  desc: string;
  fields: CalcField[];
  calc: (values: CalcValues) => CalcOutput;
}

export interface HistoryEntry {
  id: string;
  calcId: string;
  calculator: string;
  category: string;
  values: CalcValues;
  metrics: MetricItem[];
  formula: string;
  breakdown?: BreakdownSection[];
  at: string;
  timestamp: number;
}

export interface BudgetLineItem {
  id: string;
  type: 'income' | 'expense';
  category: 'Needs' | 'Wants' | 'Savings' | 'Income';
  label: string;
  amount: number;
}
