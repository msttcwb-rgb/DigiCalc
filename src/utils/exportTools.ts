import { CalculatorDefinition, CalcOutput, CalcValues, HistoryEntry } from '../types/calculator';

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function buildSummaryText(
  calc: CalculatorDefinition,
  values: CalcValues,
  output: CalcOutput
): string {
  const lines: string[] = [];
  lines.push(`*DigiCalc — ${calc.number}. ${calc.name}*`);
  lines.push(`Category: ${calc.cat}`);
  lines.push(`Date: ${new Date().toLocaleString('en-IN')}`);
  if (calc.fields.length > 0) {
    lines.push('');
    lines.push('--- Inputs ---');
    for (const f of calc.fields) {
      const val = values[f.id];
      if (val !== '' && val !== undefined) {
        lines.push(`${f.label}: ${val}`);
      }
    }
  }
  lines.push('');
  lines.push('--- Calculation Result ---');
  for (const m of output.metrics) {
    lines.push(`${m.label}: ${m.value}${m.subtext ? ` (${m.subtext})` : ''}`);
  }

  if (output.breakdown && output.breakdown.length > 0) {
    for (const sec of output.breakdown) {
      lines.push('');
      lines.push(`--- ${sec.title} ---`);
      lines.push(sec.headers.join(' | '));
      for (const row of sec.rows) {
        lines.push(row.join(' | '));
      }
      if (sec.footerRow) {
        lines.push(`TOTAL: ${sec.footerRow.join(' | ')}`);
      }
    }
  }

  lines.push('');
  lines.push(`Note: ${output.formula}`);
  lines.push('Prepared via DigiCalc · Powered by MSTTC e-MITRA');
  return lines.join('\n');
}

export function downloadStatementTXT(
  calc: CalculatorDefinition,
  values: CalcValues,
  output: CalcOutput
) {
  const text = buildSummaryText(calc, values, output).replace(/\*/g, '');
  const blob = new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' });
  const slug = calc.id.replace(/[^a-z0-9]/gi, '-');
  triggerDownload(blob, `DigiCalc-${calc.number}-${slug}-${Date.now()}.txt`);
}

export function downloadStatementCSV(
  calc: CalculatorDefinition,
  values: CalcValues,
  output: CalcOutput
) {
  const rows: string[][] = [
    ['DigiCalc', `${calc.number}. ${calc.name}`],
    ['Category', calc.cat],
    ['Generated At', new Date().toLocaleString('en-IN')],
    ...(calc.fields.length > 0
      ? [
          [],
          ['INPUT PARAMETERS', 'VALUE'],
          ...calc.fields.map((f) => [f.label, String(values[f.id] ?? '')]),
        ]
      : []),
    [],
    ['SUMMARY METRICS', 'RESULT', 'NOTES'],
    ...output.metrics.map((m) => [m.label, m.value, m.subtext ?? '']),
  ];

  if (output.breakdown) {
    for (const sec of output.breakdown) {
      rows.push([]);
      rows.push([sec.title]);
      rows.push(sec.headers);
      for (const r of sec.rows) rows.push(r);
      if (sec.footerRow) rows.push(sec.footerRow);
    }
  }

  const csv = rows
    .map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n');

  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `DigiCalc-${calc.number}-${calc.id}-${Date.now()}.csv`);
}

export function downloadStatementHTML(
  calc: CalculatorDefinition,
  values: CalcValues,
  output: CalcOutput
) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(calc.number)}. ${escapeHtml(calc.name)} — DigiCalc</title>
<style>
  body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #0f172a; margin: 28px; line-height: 1.5; }
  .head { border-bottom: 2px solid #ea580c; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
  .brand { font-weight: 800; font-size: 13px; color: #ea580c; text-transform: uppercase; letter-spacing: .06em; }
  h1 { margin: 4px 0 0; font-size: 22px; }
  .meta { font-size: 12px; color: #475569; text-align: right; }
  .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-bottom: 20px; }
  .metric { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; background: #f8fafc; }
  .metric span { display: block; font-size: 11px; color: #64748b; }
  .metric strong { display: block; font-size: 17px; margin-top: 3px; }
  h2 { font-size: 14px; margin: 18px 0 8px; color: #1e293b; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px; }
  th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
  th { background: #f1f5f9; font-weight: 700; }
  tfoot td { background: #fff7ed; font-weight: 700; }
  .note { font-size: 12px; color: #475569; background: #f8fafc; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 6px; margin-top: 12px; }
  footer { margin-top: 28px; border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
  @media print { body { margin: 12mm; } }
</style>
</head>
<body>
  <div class="head">
    <div>
      <div class="brand">DigiCalc · ${escapeHtml(calc.cat)}</div>
      <h1>${escapeHtml(calc.number)}. ${escapeHtml(calc.name)}</h1>
    </div>
    <div class="meta">Generated: ${escapeHtml(new Date().toLocaleString('en-IN'))}</div>
  </div>
  <div class="metrics">
    ${output.metrics
      .map(
        (m) =>
          `<div class="metric"><span>${escapeHtml(m.label)}</span><strong>${escapeHtml(m.value)}</strong></div>`
      )
      .join('')}
  </div>
  ${
    calc.fields.length > 0
      ? `<h2>Input Parameters</h2>
  <table>
    <tbody>
      ${calc.fields
        .map(
          (f) =>
            `<tr><th>${escapeHtml(f.label)}</th><td>${escapeHtml(String(values[f.id] ?? ''))}</td></tr>`
        )
        .join('')}
    </tbody>
  </table>`
      : ''
  }
  ${(output.breakdown || [])
    .map(
      (sec) => `
    <h2>${escapeHtml(sec.title)}</h2>
    <table>
      <thead><tr>${sec.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
      <tbody>${sec.rows
        .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody>
      ${
        sec.footerRow
          ? `<tfoot><tr>${sec.footerRow.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr></tfoot>`
          : ''
      }
    </table>
  `
    )
    .join('')}
  <div class="note">${escapeHtml(output.formula)}</div>
  <footer>
    <span>Powered by MSTTC e-MITRA · Developer: Taifur Ali (BCA) · Barai, Uttar Dinajpur, West Bengal</span>
    <span>Independent estimation utility · Verify official rates before transactions.</span>
  </footer>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, `DigiCalc-${calc.number}-${calc.id}-Report.html`);
}

export function exportHistoryCSV(history: HistoryEntry[]) {
  if (history.length === 0) return;
  const rows: string[][] = [
    ['Calculator', 'Category', 'Date', 'Inputs JSON', 'Summary Results'],
    ...history.map((h) => [
      h.calculator,
      h.category,
      h.at,
      JSON.stringify(h.values),
      h.metrics.map((m) => `${m.label}: ${m.value}`).join(' | '),
    ]),
  ];
  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, 'DigiCalc-Calculation-History.csv');
}
