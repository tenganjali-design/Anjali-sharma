import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import {
  DatasetMetadata,
  EmployeeRecord,
  FilterState,
  FullAnalytics,
  REQUIRED_COLUMNS,
} from '../types/hr';

function buildExportRows(records: EmployeeRecord[]) {
  return records.map((r) => {
    const obj: Record<string, string | number> = {};
    for (const col of REQUIRED_COLUMNS) {
      const val = r[col];
      obj[col] = val === null || val === undefined ? '' : val;
    }
    return obj;
  });
}

function formatFilterSummary(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.departments.length) parts.push(`Dept: ${filters.departments.join(', ')}`);
  if (filters.jobLevels.length) parts.push(`Level: ${filters.jobLevels.join(', ')}`);
  if (filters.locations.length) parts.push(`Location: ${filters.locations.join(', ')}`);
  if (filters.workModes.length) parts.push(`Work Mode: ${filters.workModes.join(', ')}`);
  if (filters.overtimes.length) parts.push(`Overtime: ${filters.overtimes.join(', ')}`);
  return parts.length > 0 ? parts.join(' | ') : 'All Employees (No Active Filters)';
}

function escapeCsvCell(val: string | number): string {
  const str = String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function pdfSafe(text: string): string {
  return text
    .replace(/₹/g, 'INR ')
    .replace(/[–—−]/g, '-')
    .replace(/×/g, 'x')
    .replace(/•/g, '-')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportFilteredCsv(records: EmployeeRecord[]) {
  if (records.length === 0) return;
  const rows = buildExportRows(records);
  const headers = [...REQUIRED_COLUMNS];
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsvCell(row[h] ?? '')).join(','));
  }
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, 'AttritionLens_Filtered_Employee_Data.csv');
}

export function exportFilteredExcel(records: EmployeeRecord[], metadata: DatasetMetadata) {
  if (records.length === 0) return;
  const rows = buildExportRows(records);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows, { header: [...REQUIRED_COLUMNS] });
  XLSX.utils.book_append_sheet(wb, ws, 'Employee_Data');

  if (metadata.dataDictionary.length > 0) {
    const dictWs = XLSX.utils.json_to_sheet(metadata.dataDictionary);
    XLSX.utils.book_append_sheet(wb, dictWs, 'Data_Dictionary');
  }

  if (metadata.notes.length > 0) {
    const notesRows = metadata.notes.map((line) => [line]);
    const notesWs = XLSX.utils.aoa_to_sheet([['Notes'], ...notesRows]);
    XLSX.utils.book_append_sheet(wb, notesWs, 'Notes');
  }

  XLSX.writeFile(wb, 'AttritionLens_Filtered_Employee_Data.xlsx');
}

export function exportKpiSummaryReport(
  analytics: FullAnalytics,
  metadata: DatasetMetadata,
  filters: FilterState
) {
  const { kpis, highPerformer, experienceComparison } = analytics;
  if (kpis.totalHeadcount === 0) return;

  const lines: string[] = [];
  const pushRow = (cells: (string | number)[]) => {
    lines.push(cells.map(escapeCsvCell).join(','));
  };

  pushRow(['AttritionLens - HR Attrition KPI Summary Report']);
  pushRow(['Source File', metadata.fileName]);
  pushRow(['Reporting Period', metadata.reportingPeriod]);
  pushRow(['Active Filter Scope', formatFilterSummary(filters)]);
  pushRow(['Generated At', new Date().toLocaleString()]);
  pushRow([]);

  pushRow(['SECTION 1: EXECUTIVE KPIs', 'Value']);
  pushRow(['Total Headcount', kpis.totalHeadcount]);
  pushRow(['Active Employees (Stayed)', kpis.totalActive]);
  pushRow(['Total Exits (Attrition = Yes)', kpis.totalExits]);
  pushRow(['Overall Attrition Rate (%)', `${kpis.overallAttritionRate.toFixed(2)}%`]);
  pushRow([
    'Average Tenure of Leavers (Years)',
    kpis.totalExits > 0 ? kpis.avgTenureLeavers.toFixed(2) : 'N/A',
  ]);
  pushRow([
    'Average Tenure of Retained Staff (Years)',
    kpis.totalActive > 0 ? kpis.avgTenureStayers.toFixed(2) : 'N/A',
  ]);
  pushRow(['Voluntary Exits', kpis.voluntaryExits]);
  pushRow(['Involuntary Exits', kpis.involuntaryExits]);
  if (kpis.otherOrBlankTypeExits > 0) {
    pushRow(['Unspecified / Blank Exit_Type Exits', kpis.otherOrBlankTypeExits]);
  }
  pushRow(['Voluntary Share of Exits (%)', `${kpis.voluntaryShareOfExits.toFixed(2)}%`]);
  pushRow(['High Performers (Rating 4-5) Total', kpis.highPerformerTotal]);
  pushRow(['High Performer Exits', kpis.highPerformerExits]);
  pushRow(['High Performer Attrition Rate (%)', `${kpis.highPerformerAttritionRate.toFixed(2)}%`]);
  pushRow([
    'Avg Annual CTC Stayed (Lakh)',
    kpis.totalActive > 0 ? analytics.salaryComparison.overallStayedAvg.toFixed(2) : 'N/A',
  ]);
  pushRow([
    'Avg Annual CTC Left (Lakh)',
    kpis.totalExits > 0 ? analytics.salaryComparison.overallLeftAvg.toFixed(2) : 'N/A',
  ]);
  pushRow([]);

  pushRow([
    'SECTION 2: DEPARTMENT BREAKDOWN',
    'Headcount',
    'Exits',
    'Voluntary',
    'Involuntary',
    'Attrition Rate (%)',
    'HP Exits',
  ]);
  for (const d of analytics.byDepartment) {
    pushRow([
      d.label,
      d.headcount,
      d.exits,
      d.voluntaryExits,
      d.involuntaryExits,
      `${d.attritionRate.toFixed(2)}%`,
      d.highPerformerExits,
    ]);
  }
  pushRow([]);

  pushRow(['SECTION 3: JOB LEVEL BREAKDOWN', 'Headcount', 'Exits', 'Attrition Rate (%)']);
  for (const j of analytics.byJobLevel) {
    pushRow([j.label, j.headcount, j.exits, `${j.attritionRate.toFixed(2)}%`]);
  }
  pushRow([]);

  pushRow(['SECTION 4: LOCATION BREAKDOWN', 'Headcount', 'Exits', 'Attrition Rate (%)']);
  for (const l of analytics.byLocation) {
    pushRow([l.label, l.headcount, l.exits, `${l.attritionRate.toFixed(2)}%`]);
  }
  pushRow([]);

  pushRow(['SECTION 5: HIGH PERFORMER ANALYSIS (PERFORMANCE RATING 4 OR 5)', 'Value']);
  pushRow(['Total High Performers', highPerformer.totalHighPerformers]);
  pushRow(['High Performers Stayed', highPerformer.stayedHighPerformers]);
  pushRow(['High Performers Left', highPerformer.exitedHighPerformers]);
  pushRow(['High Performer Attrition Rate (%)', `${highPerformer.highPerformerAttritionRate.toFixed(2)}%`]);
  pushRow(['Share of All Organizational Exits (%)', `${highPerformer.shareOfAllExits.toFixed(2)}%`]);
  pushRow(['HP Voluntary Exits', highPerformer.voluntaryExits]);
  pushRow(['HP Involuntary Exits', highPerformer.involuntaryExits]);
  pushRow([
    'HP Avg Tenure of Leavers (Years)',
    highPerformer.exitedHighPerformers > 0 ? highPerformer.avgTenureLeavers.toFixed(2) : 'N/A',
  ]);
  pushRow([
    'HP Avg Tenure of Stayers (Years)',
    highPerformer.stayedHighPerformers > 0 ? highPerformer.avgTenureStayers.toFixed(2) : 'N/A',
  ]);
  pushRow([]);

  pushRow([
    'SECTION 6: EMPLOYEE EXPERIENCE COMPARISON (STAYED VS LEFT)',
    'Unit',
    'Stayed Mean',
    'Left Mean',
    'Difference (Left - Stayed)',
    'Stayed Median',
    'Left Median',
    'Pattern Note',
  ]);
  for (const row of experienceComparison.rows) {
    const decimals = row.isPercentage ? 1 : 2;
    pushRow([
      row.label,
      row.unit,
      row.stayedMean.toFixed(decimals),
      row.leftMean.toFixed(decimals),
      row.diff.toFixed(decimals),
      row.stayedMedian.toFixed(decimals),
      row.leftMedian.toFixed(decimals),
      row.patternNote,
    ]);
  }
  pushRow([]);

  pushRow([
    'SECTION 7: RECORDED EXIT REASONS',
    'Exits',
    'Share of Recorded (%)',
    'Voluntary',
    'Involuntary',
    'Top Department',
  ]);
  for (const r of analytics.exitReasons) {
    pushRow([
      r.reason,
      r.count,
      `${r.shareOfRecorded.toFixed(2)}%`,
      r.voluntaryCount,
      r.involuntaryCount,
      r.topDepartment,
    ]);
  }
  if (kpis.missingExitReasonCount > 0) {
    pushRow(['Unrecorded / Blank Exit Reasons (Excluded Above)', kpis.missingExitReasonCount]);
  }

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, 'AttritionLens_KPI_Summary_Report.csv');
}

export function exportStoryPdf(
  analytics: FullAnalytics,
  metadata: DatasetMetadata,
  filters: FilterState
) {
  if (analytics.kpis.totalHeadcount === 0) return;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const filterScopeLines = doc.splitTextToSize(
    pdfSafe(`Filter Scope: ${formatFilterSummary(filters)}`),
    maxWidth
  );
  const bannerHeight = Math.max(88, 72 + filterScopeLines.length * 12 + 8);

  // Top Executive Navy Banner
  doc.setFillColor(15, 23, 42); // #0F172A
  doc.rect(0, 0, pageWidth, bannerHeight, 'F');
  doc.setFillColor(13, 148, 136); // #0D9488 teal accent bar
  doc.rect(0, bannerHeight, pageWidth, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(pdfSafe('AttritionLens - Executive HR Attrition Story'), margin, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    pdfSafe(`Reporting Period: ${metadata.reportingPeriod}  |  Source: ${metadata.fileName}`),
    margin,
    55
  );
  doc.text(filterScopeLines, margin, 70);

  y = bannerHeight + 28;

  // KPI Strip
  const { kpis } = analytics;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('01. Key Workforce Metrics', margin, y);
  y += 14;

  const kpiCards = [
    ['Total Headcount', kpis.totalHeadcount.toLocaleString()],
    ['Total Exits', kpis.totalExits.toLocaleString()],
    ['Attrition Rate', `${kpis.overallAttritionRate.toFixed(1)}%`],
    ['Avg Leaver Tenure', kpis.totalExits > 0 ? `${kpis.avgTenureLeavers.toFixed(1)} yrs` : 'N/A'],
    ['Voluntary Exits', `${kpis.voluntaryExits} (${kpis.voluntaryShareOfExits.toFixed(1)}%)`],
    ['Involuntary Exits', kpis.involuntaryExits.toLocaleString()],
    ['High Perf. Exits', `${kpis.highPerformerExits} (${kpis.highPerformerAttritionRate.toFixed(1)}%)`],
    [
      'CTC Stayed / Left',
      pdfSafe(
        `INR ${analytics.salaryComparison.overallStayedAvg.toFixed(1)}L / ${
          kpis.totalExits > 0
            ? `INR ${analytics.salaryComparison.overallLeftAvg.toFixed(1)}L`
            : 'N/A'
        }`
      ),
    ],
  ];

  const colW = (maxWidth - 18) / 4;
  kpiCards.forEach(([label, val], idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const bx = margin + col * (colW + 6);
    const by = y + row * 48;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(bx, by, colW, 40, 4, 4, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(pdfSafe(label), bx + 8, by + 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfSafe(val), bx + 8, by + 30);
  });

  y += 116;

  // Context Section
  ensureSpace(100);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(13, 148, 136);
  doc.text('02. CONTEXT - What Happened?', margin, y);
  y += 16;

  const headlineLines = doc.splitTextToSize(pdfSafe(analytics.story.contextHeadline), maxWidth);
  ensureSpace(headlineLines.length * 14 + 8);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(headlineLines, margin, y);
  y += headlineLines.length * 14 + 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  for (const para of analytics.story.contextParagraphs) {
    const lines = doc.splitTextToSize(pdfSafe(para), maxWidth);
    ensureSpace(lines.length * 14 + 8);
    doc.text(lines, margin, y);
    y += lines.length * 14 + 8;
  }

  y += 6;

  // Insight Section
  ensureSpace(60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(13, 148, 136);
  doc.text('03. INSIGHT - Why Does It Matter?', margin, y);
  y += 16;

  for (const item of analytics.story.insightPoints) {
    const titleLines = doc.splitTextToSize(
      pdfSafe(`- ${item.title} (${item.metricHighlight})`),
      maxWidth
    );
    const detailLines = doc.splitTextToSize(pdfSafe(item.detail), maxWidth - 10);
    ensureSpace(titleLines.length * 13.5 + detailLines.length * 13.5 + 18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(titleLines, margin, y);
    y += titleLines.length * 13.5 + 2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(detailLines, margin + 10, y);
    y += detailLines.length * 13.5 + 8;
  }

  y += 6;

  // Action Section
  ensureSpace(70);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(13, 148, 136);
  doc.text('04. ACTION - What Should HR Do Next?', margin, y);
  y += 16;

  analytics.story.actions.forEach((act) => {
    const problemLines = doc.splitTextToSize(pdfSafe(`Problem: ${act.businessProblem}`), maxWidth - 16);
    const patternLines = doc.splitTextToSize(pdfSafe(`Evidence: ${act.identifiedPattern}`), maxWidth - 16);
    const actionLines = doc.splitTextToSize(pdfSafe(`Intervention: ${act.proposedAction}`), maxWidth - 16);
    const impLines = doc.splitTextToSize(pdfSafe(`Why It Matters: ${act.businessImportance}`), maxWidth - 16);
    const kpiLines = doc.splitTextToSize(
      pdfSafe(`KPI & Target (${act.timeline}): ${act.kpi} - ${act.target}`),
      maxWidth - 16
    );
    const boxH =
      28 +
      (problemLines.length + patternLines.length + actionLines.length + impLines.length + kpiLines.length) *
        12.5 +
      28;

    ensureSpace(boxH + 10);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, maxWidth, boxH, 5, 5, 'FD');

    let cy = y + 18;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      pdfSafe(`Priority ${act.rank}: ${act.title}  [${act.priority} Priority]`),
      margin + 10,
      cy
    );
    cy += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);

    doc.text(problemLines, margin + 10, cy);
    cy += problemLines.length * 12.5 + 4;

    doc.text(patternLines, margin + 10, cy);
    cy += patternLines.length * 12.5 + 4;

    doc.text(actionLines, margin + 10, cy);
    cy += actionLines.length * 12.5 + 4;

    doc.text(impLines, margin + 10, cy);
    cy += impLines.length * 12.5 + 4;

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 118, 110);
    doc.text(kpiLines, margin + 10, cy);

    y += boxH + 12;
  });

  // Department Summary Table at end
  ensureSpace(120);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(13, 148, 136);
  doc.text('05. Department Attrition Snapshot', margin, y);
  y += 16;

  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y, maxWidth, 20, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Department', margin + 8, y + 13);
  doc.text('Headcount', margin + 210, y + 13);
  doc.text('Exits', margin + 280, y + 13);
  doc.text('Vol / Invol', margin + 335, y + 13);
  doc.text('Attrition %', margin + 430, y + 13);
  y += 20;

  analytics.byDepartment.forEach((d, idx) => {
    ensureSpace(20);
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, maxWidth, 18, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text(pdfSafe(d.label), margin + 8, y + 12);
    doc.text(String(d.headcount), margin + 210, y + 12);
    doc.text(String(d.exits), margin + 280, y + 12);
    doc.text(`${d.voluntaryExits} / ${d.involuntaryExits}`, margin + 335, y + 12);
    doc.setFont('helvetica', 'bold');
    doc.text(`${d.attritionRate.toFixed(1)}%`, margin + 430, y + 12);
    y += 18;
  });

  doc.save('AttritionLens_Business_Story_Report.pdf');
}
