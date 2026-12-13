import * as XLSX from 'xlsx';
import {
  BOB_FULL_SERVICES,
  BOB_SECTIONS_META,
  BobFullSheetState,
  computeBobFullSheet,
  computeBobRowCommission,
} from '../data/bobCommissionData';
import { CalcOutput, CalcValues, CalculatorDefinition } from '../types/calculator';

const SECTION_LABEL: Record<string, string> = Object.fromEntries(
  BOB_SECTIONS_META.map((s) => [s.id, s.title.replace(/^\d+\.\s*/, '')])
);

function setCell(
  ws: XLSX.WorkSheet,
  r: number,
  c: number,
  cell: XLSX.CellObject
) {
  const addr = XLSX.utils.encode_cell({ r, c });
  ws[addr] = cell;
}

function updateRange(ws: XLSX.WorkSheet, maxR: number, maxC: number) {
  ws['!ref'] = XLSX.utils.encode_range({
    s: { r: 0, c: 0 },
    e: { r: maxR, c: maxC },
  });
}

export function downloadBobExcelWorkbook(sheet: BobFullSheetState) {
  const computed = computeBobFullSheet(sheet);
  const wb = XLSX.utils.book_new();

  // =========================================================
  // SHEET 1: BOB BC Commission Sheet (All 54 Services + Bonus)
  // =========================================================
  const ws1: XLSX.WorkSheet = {};

  // Row 1 (r=0): Title
  setCell(ws1, 0, 0, {
    t: 's',
    v: 'Bank of Baroda (BOB) — Full Monthly BC Commission Statement & Calculator (Pages 1–16)',
  });
  ws1['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }];

  // Row 2 (r=1): Agent metadata + Agent Share % (H2)
  setCell(ws1, 1, 0, { t: 's', v: 'BC Agent / KO Name:' });
  setCell(ws1, 1, 1, { t: 's', v: sheet.agentName || '—' });
  setCell(ws1, 1, 3, { t: 's', v: 'KO ID / Branch:' });
  setCell(ws1, 1, 4, { t: 's', v: sheet.koCode || '—' });
  setCell(ws1, 1, 6, { t: 's', v: 'Agent Share %:' });
  setCell(ws1, 1, 7, { t: 'n', v: computed.agentSharePct / 100, z: '0%' });

  // Row 3 (r=2): Segment + Women BC toggle (E3) + TDS Rate % (H3)
  setCell(ws1, 2, 0, { t: 's', v: 'BC Segment:' });
  setCell(ws1, 2, 1, { t: 's', v: sheet.segment });
  setCell(ws1, 2, 3, { t: 's', v: 'Women BC (+15% Bonus):' });
  setCell(ws1, 2, 4, { t: 's', v: sheet.womenBc ? 'Yes' : 'No' });
  setCell(ws1, 2, 6, { t: 's', v: 'TDS Rate %:' });
  setCell(ws1, 2, 7, { t: 'n', v: computed.tdsRatePct / 100, z: '0.0%' });

  // Row 5 (r=4): Table headers
  const headers = [
    'S.No / Ref',
    'Category',
    'Service Description',
    'BOB Official Slab Rule',
    'Qty / Count',
    'Volume / Amt (₹)',
    'Rate / Cap Info',
    'Gross Commission (₹)',
  ];
  headers.forEach((h, col) => {
    setCell(ws1, 4, col, { t: 's', v: h });
  });

  // Rows 6..59 (r=5..58): 54 Services
  const firstServiceRow1Based = 6;
  BOB_FULL_SERVICES.forEach((row, idx) => {
    const r = 5 + idx;
    const row1 = firstServiceRow1Based + idx;
    const entry = sheet.entries[row.id];
    const res = computeBobRowCommission(row, entry);

    setCell(ws1, r, 0, { t: 's', v: row.sNo });
    setCell(ws1, r, 1, { t: 's', v: SECTION_LABEL[row.section] || row.section });
    setCell(ws1, r, 2, { t: 's', v: row.name });
    setCell(ws1, r, 3, { t: 's', v: row.ruleText });
    setCell(ws1, r, 4, { t: 'n', v: res.count, z: '#,##0' });
    setCell(ws1, r, 5, { t: 'n', v: res.volume, z: '#,##0' });

    if (row.mode === 'flat') {
      const flat = row.flatRs ?? 0;
      setCell(ws1, r, 6, { t: 'n', v: flat, z: '₹#,##0.00' });
      setCell(ws1, r, 7, {
        t: 'n',
        v: res.total,
        f: `E${row1}*${flat}`,
        z: '₹#,##0.00',
      });
    } else if (row.mode === 'percent_flat') {
      const rateDec = (row.ratePct ?? 0) / 100;
      setCell(ws1, r, 6, { t: 'n', v: rateDec, z: '0.00%' });
      setCell(ws1, r, 7, {
        t: 'n',
        v: res.total,
        f: `F${row1}*${rateDec}`,
        z: '₹#,##0.00',
      });
    } else {
      const rateDec = (row.ratePct ?? 0) / 100;
      const minRs = row.minRs ?? 0;
      const maxRs = row.maxRs ?? 999999;
      setCell(ws1, r, 6, { t: 'n', v: rateDec, z: '0.00%' });
      setCell(ws1, r, 7, {
        t: 'n',
        v: res.total,
        f: `IF(OR(E${row1}<=0,F${row1}<=0),0,E${row1}*MIN(${maxRs},MAX(${minRs},(F${row1}/E${row1})*${rateDec})))`,
        z: '₹#,##0.00',
      });
    }
  });

  const lastServiceRow1Based = firstServiceRow1Based + BOB_FULL_SERVICES.length - 1;
  const sec7HeaderR = 5 + BOB_FULL_SERVICES.length + 1;

  // Section 7 header
  setCell(ws1, sec7HeaderR, 0, {
    t: 's',
    v: '7. Deposit Mobilization Bonus & Adjustments (Pages 9–15)',
  });

  const depR = sec7HeaderR + 1;
  const depRow1 = depR + 1;
  const depositBal = Math.max(0, Number(sheet.depositBal) || 0);
  const depositRateDec = Math.max(0, Number(sheet.depositRatePa) || 0) / 100;
  setCell(ws1, depR, 0, { t: 's', v: 'Pg 9–15' });
  setCell(ws1, depR, 1, { t: 's', v: 'Deposit Bonus' });
  setCell(ws1, depR, 2, {
    t: 's',
    v: `Monthly Deposit Mobilization Bonus (${sheet.segment})`,
  });
  setCell(ws1, depR, 3, {
    t: 's',
    v: 'Non-SSA: 0.30%–1.60% p.a. | SSA: 0.50%–1.70% p.a.',
  });
  setCell(ws1, depR, 4, { t: 'n', v: computed.baseDepositMonthly > 0 ? 1 : 0, z: '#,##0' });
  setCell(ws1, depR, 5, { t: 'n', v: depositBal, z: '#,##0' });
  setCell(ws1, depR, 6, { t: 'n', v: depositRateDec, z: '0.00%' });
  setCell(ws1, depR, 7, {
    t: 'n',
    v: computed.baseDepositMonthly,
    f: `(F${depRow1}*G${depRow1})/12`,
    z: '₹#,##0.00',
  });

  const womenR = depR + 1;
  const womenRow1 = womenR + 1;
  const womenBonusApplied = sheet.womenBc ? computed.womenBonusExtra : 0;
  setCell(ws1, womenR, 0, { t: 's', v: 'Pg 10' });
  setCell(ws1, womenR, 1, { t: 's', v: 'Women BC Bonus' });
  setCell(ws1, womenR, 2, {
    t: 's',
    v: 'Women BC Agent Extra Incentive (+15% on Deposit Bonus)',
  });
  setCell(ws1, womenR, 3, { t: 's', v: "Set E3 = 'Yes' to apply +15%" });
  setCell(ws1, womenR, 4, { t: 'n', v: 0, z: '#,##0' });
  setCell(ws1, womenR, 5, { t: 'n', v: 0, z: '#,##0' });
  setCell(ws1, womenR, 6, { t: 'n', v: 0.15, z: '0%' });
  setCell(ws1, womenR, 7, {
    t: 'n',
    v: womenBonusApplied,
    f: `IF(E3="Yes",H${depRow1}*0.15,0)`,
    z: '₹#,##0.00',
  });

  const adjR = womenR + 1;
  const adjRow1 = adjR + 1;
  setCell(ws1, adjR, 0, { t: 's', v: 'Adj' });
  setCell(ws1, adjR, 1, { t: 's', v: 'Adjustment' });
  setCell(ws1, adjR, 2, {
    t: 's',
    v: sheet.customLabel.trim() || 'Other Branch / Camp Incentive or Penalty Adjustment',
  });
  setCell(ws1, adjR, 3, {
    t: 's',
    v: 'Enter positive or negative adjustment in column G',
  });
  setCell(ws1, adjR, 4, { t: 'n', v: computed.customAmount !== 0 ? 1 : 0, z: '#,##0' });
  setCell(ws1, adjR, 5, { t: 'n', v: 0, z: '#,##0' });
  setCell(ws1, adjR, 6, { t: 'n', v: computed.customAmount, z: '₹#,##0.00' });
  setCell(ws1, adjR, 7, {
    t: 'n',
    v: computed.customAmount,
    f: `G${adjRow1}`,
    z: '₹#,##0.00',
  });

  // Summary Rows
  const grossR = adjR + 2;
  const grossRow1 = grossR + 1;
  setCell(ws1, grossR, 2, {
    t: 's',
    v: 'TOTAL GROSS PAYOUT FROM BANK OF BARODA (TO CBC ESCROW)',
  });
  setCell(ws1, grossR, 4, {
    t: 'n',
    v: computed.totalTxnCount,
    f: `SUM(E${firstServiceRow1Based}:E${lastServiceRow1Based})`,
    z: '#,##0',
  });
  setCell(ws1, grossR, 5, {
    t: 'n',
    v: computed.totalVolume,
    f: `SUM(F${firstServiceRow1Based}:F${lastServiceRow1Based})`,
    z: '₹#,##0',
  });
  setCell(ws1, grossR, 7, {
    t: 'n',
    v: computed.grandTotal,
    f: `SUM(H${firstServiceRow1Based}:H${lastServiceRow1Based})+H${depRow1}+H${womenRow1}+H${adjRow1}`,
    z: '₹#,##0.00',
  });

  const agentR = grossR + 1;
  const agentRow1 = agentR + 1;
  setCell(ws1, agentR, 2, {
    t: 's',
    v: 'Agent Gross Share (Based on Cell H2 Share %)',
  });
  setCell(ws1, agentR, 7, {
    t: 'n',
    v: computed.agentGrossShare,
    f: `H${grossRow1}*H2`,
    z: '₹#,##0.00',
  });

  const tdsR = agentR + 1;
  const tdsRow1 = tdsR + 1;
  setCell(ws1, tdsR, 2, {
    t: 's',
    v: 'Less: TDS Deduction (Based on Cell H3 TDS %)',
  });
  setCell(ws1, tdsR, 7, {
    t: 'n',
    v: computed.tdsDeductionAmt,
    f: `H${agentRow1}*H3`,
    z: '₹#,##0.00',
  });

  const netR = tdsR + 1;
  setCell(ws1, netR, 2, {
    t: 's',
    v: 'NET TAKE-HOME BANK CREDIT (AFTER CBC SHARE & TDS)',
  });
  setCell(ws1, netR, 7, {
    t: 'n',
    v: computed.netBankCredit,
    f: `H${agentRow1}-H${tdsRow1}`,
    z: '₹#,##0.00',
  });

  ws1['!cols'] = [
    { wch: 14 },
    { wch: 18 },
    { wch: 46 },
    { wch: 36 },
    { wch: 12 },
    { wch: 18 },
    { wch: 15 },
    { wch: 20 },
  ];
  updateRange(ws1, netR, 7);
  XLSX.utils.book_append_sheet(wb, ws1, 'BOB BC Commission Sheet');

  // =========================================================
  // SHEET 2: CBC Share & TDS Matrix (Standard & Women BC)
  // =========================================================
  const ws2: XLSX.WorkSheet = {};
  const sheet1Ref = "'BOB BC Commission Sheet'";
  const stdGrossFormula = `${sheet1Ref}!H${grossRow1}-${sheet1Ref}!H${womenRow1}`;
  const womenGrossFormula = `${sheet1Ref}!H${grossRow1}-${sheet1Ref}!H${womenRow1}+(${sheet1Ref}!H${depRow1}*0.15)`;

  setCell(ws2, 0, 0, {
    t: 's',
    v: 'Net Take-Home Bank Credit Matrix — CBC Revenue Share & TDS Comparison',
  });
  ws2['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }];

  const writeMatrixBlock = (
    startRow: number,
    title: string,
    grossVal: number,
    grossFormula: string
  ): number => {
    setCell(ws2, startRow, 0, { t: 's', v: title });
    setCell(ws2, startRow, 2, {
      t: 'n',
      v: grossVal,
      f: grossFormula,
      z: '₹#,##0.00',
    });

    const hdrR = startRow + 1;
    const hdrRow1 = startRow + 1; // 1-based row of Gross Payout cell C{hdrRow1}
    const cols = [
      'Agent Revenue Share (%)',
      'CBC Retention (%)',
      'Agent Gross Share (₹)',
      'TDS @ 2% (₹)',
      'Net Bank Credit @ 2% TDS',
      'TDS @ 5% (₹)',
      'Net Bank Credit @ 5% TDS',
    ];
    cols.forEach((h, c) => setCell(ws2, hdrR, c, { t: 's', v: h }));

    const splits = [0.7, 0.75, 0.8, 0.85, 1.0];
    splits.forEach((split, i) => {
      const r = hdrR + 1 + i;
      const r1 = r + 1;
      const agentGross = grossVal * split;
      const tds2 = agentGross * 0.02;
      const net2 = agentGross - tds2;
      const tds5 = agentGross * 0.05;
      const net5 = agentGross - tds5;

      setCell(ws2, r, 0, { t: 'n', v: split, z: '0%' });
      setCell(ws2, r, 1, { t: 'n', v: 1 - split, f: `1-A${r1}`, z: '0%' });
      setCell(ws2, r, 2, {
        t: 'n',
        v: agentGross,
        f: `$C$${hdrRow1}*A${r1}`,
        z: '₹#,##0.00',
      });
      setCell(ws2, r, 3, {
        t: 'n',
        v: tds2,
        f: `C${r1}*0.02`,
        z: '₹#,##0.00',
      });
      setCell(ws2, r, 4, {
        t: 'n',
        v: net2,
        f: `C${r1}-D${r1}`,
        z: '₹#,##0.00',
      });
      setCell(ws2, r, 5, {
        t: 'n',
        v: tds5,
        f: `C${r1}*0.05`,
        z: '₹#,##0.00',
      });
      setCell(ws2, r, 6, {
        t: 'n',
        v: net5,
        f: `C${r1}-F${r1}`,
        z: '₹#,##0.00',
      });
    });

    return hdrR + 1 + splits.length;
  };

  const nextR = writeMatrixBlock(
    2,
    'Option A: Standard BC Agent — Gross BOB Payout:',
    computed.standardGrossTotal,
    stdGrossFormula
  );

  const endR = writeMatrixBlock(
    nextR + 2,
    'Option B: Women BC Agent (+15% Deposit Bonus) — Gross BOB Payout:',
    computed.womenGrossTotal,
    womenGrossFormula
  );

  ws2['!cols'] = [
    { wch: 24 },
    { wch: 18 },
    { wch: 22 },
    { wch: 16 },
    { wch: 24 },
    { wch: 16 },
    { wch: 24 },
  ];
  updateRange(ws2, endR + 1, 6);
  XLSX.utils.book_append_sheet(wb, ws2, 'CBC Share & TDS Matrix');

  const filename = `BOB-BC-Full-Commission-Statement-${Date.now()}.xlsx`;
  XLSX.writeFile(wb, filename);
}

export function downloadGenericExcelWorkbook(
  calc: CalculatorDefinition,
  values: CalcValues,
  output: CalcOutput
) {
  const wb = XLSX.utils.book_new();
  const summaryRows: (string | number)[][] = [
    ['DigiCalc', `${calc.number}. ${calc.name}`],
    ['Category', calc.cat],
    ['Generated At', new Date().toLocaleString('en-IN')],
    [],
  ];

  if (calc.fields.length > 0) {
    summaryRows.push(['INPUT PARAMETERS', 'VALUE']);
    for (const f of calc.fields) {
      summaryRows.push([f.label, String(values[f.id] ?? '')]);
    }
    summaryRows.push([]);
  }

  summaryRows.push(['SUMMARY METRICS', 'RESULT', 'NOTES']);
  for (const m of output.metrics) {
    summaryRows.push([m.label, m.value, m.subtext ?? '']);
  }

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 32 }, { wch: 28 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  if (output.breakdown && output.breakdown.length > 0) {
    output.breakdown.forEach((sec, idx) => {
      const sheetRows: string[][] = [
        [sec.title],
        [],
        sec.headers,
        ...sec.rows,
        ...(sec.footerRow ? [sec.footerRow] : []),
      ];
      const ws = XLSX.utils.aoa_to_sheet(sheetRows);
      const rawName = `${idx + 1}. ${sec.title}`.replace(/[\\/*?:[\]]/g, '').slice(0, 31);
      XLSX.utils.book_append_sheet(wb, ws, rawName || `Breakdown ${idx + 1}`);
    });
  }

  const filename = `DigiCalc-${calc.number}-${calc.id}-${Date.now()}.xlsx`;
  XLSX.writeFile(wb, filename);
}
