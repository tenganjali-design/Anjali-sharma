import { ChartConfiguration, ChartType, Plugin } from 'chart.js';
import {
  ExitReasonStat,
  GroupAttritionStat,
  KpiMetrics,
  MonthlyExitPoint,
  SalaryComparisonSummary,
} from '../types/hr';

const NAVY = '#0F172A';
const SLATE = '#475569';
const TEAL = '#0D9488';
const TEAL_SOFT = '#5EEAD4';
const CRIMSON = '#DC2626';
const AMBER = '#D97706';
const GRID_COLOR = '#E2E8F0';
const TICK_COLOR = '#475569';
const TITLE_COLOR = '#64748B';

const baseFont = {
  family: "'DM Sans', sans-serif",
  size: 11.5,
};

const axisTitleFont = {
  family: "'DM Sans', sans-serif",
  size: 11,
  weight: 600 as const,
};

const tooltipStyle = {
  backgroundColor: '#0F172A',
  titleColor: '#F8FAFC',
  bodyColor: '#E2E8F0',
  padding: 11,
  cornerRadius: 8,
  displayColors: true,
};

// Custom plugin: draws crisp value labels on bars (supports vertical, horizontal, grouped, and stacked)
function createBarLabelsPlugin(
  formatter: (datasetIndex: number, dataIndex: number, value: number) => string,
  options?: { stackedTotal?: boolean; totalFormatter?: (dataIndex: number) => string }
): Plugin {
  return {
    id: 'customBarLabels',
    afterDatasetsDraw(chart) {
      const { ctx, chartArea } = chart;
      if (!chartArea) return;
      const isHorizontal = chart.options.indexAxis === 'y';
      const isNarrowVertical = !isHorizontal && chartArea.width < 430;
      const multiDataset = chart.data.datasets.length > 1;

      ctx.save();
      ctx.font = isNarrowVertical
        ? "600 9.5px 'JetBrains Mono', monospace"
        : "600 10.5px 'JetBrains Mono', monospace";
      ctx.fillStyle = '#334155';

      if (options?.stackedTotal && options.totalFormatter) {
        const lastDatasetIndex = chart.data.datasets.length - 1;
        const meta = chart.getDatasetMeta(lastDatasetIndex);
        meta.data.forEach((bar, idx) => {
          const text = options.totalFormatter!(idx);
          if (!text) return;
          if (isHorizontal) {
            const textWidth = ctx.measureText(text).width;
            const xPos = Math.min(bar.x + 6, chart.width - textWidth - 4);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, Math.max(chartArea.left + 4, xPos), bar.y);
          } else {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(text, bar.x, Math.max(12, bar.y - 5));
          }
        });
        ctx.restore();
        return;
      }

      chart.data.datasets.forEach((dataset, dsIdx) => {
        const meta = chart.getDatasetMeta(dsIdx);
        if (meta.hidden) return;
        meta.data.forEach((bar, idx) => {
          const raw = Number(dataset.data[idx] ?? 0);
          const text = formatter(dsIdx, idx, raw);
          if (!text) return;
          if (isHorizontal) {
            const textWidth = ctx.measureText(text).width;
            const xPos = Math.min(bar.x + 6, chart.width - textWidth - 4);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, Math.max(chartArea.left + 4, xPos), bar.y);
          } else {
            const textWidth = ctx.measureText(text).width;
            const barCount = Math.max(1, dataset.data.length);
            const slotWidth = chartArea.width / (barCount * (multiDataset ? 2 : 1));
            // On ultra-narrow viewports, suppress secondary bar labels if they would collide horizontally
            if (multiDataset && dsIdx > 0 && textWidth > slotWidth * 1.15) {
              return;
            }
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(text, bar.x, Math.max(12, bar.y - 5));
          }
        });
      });

      ctx.restore();
    },
  };
}

// Custom plugin: draws an organizational average dashed benchmark line
function createBenchmarkLinePlugin(
  benchmarkValue: number,
  label: string,
  horizontalChart = false
): Plugin {
  return {
    id: 'benchmarkLine',
    afterDatasetsDraw(chart) {
      if (!Number.isFinite(benchmarkValue) || benchmarkValue <= 0) return;
      const { ctx, chartArea, scales } = chart;
      if (!chartArea) return;

      ctx.save();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);

      ctx.font = "600 10px 'JetBrains Mono', monospace";

      if (horizontalChart) {
        const xScale = scales.x;
        const xPos = xScale.getPixelForValue(benchmarkValue);
        if (xPos >= chartArea.left && xPos <= chartArea.right) {
          ctx.beginPath();
          ctx.moveTo(xPos, chartArea.top);
          ctx.lineTo(xPos, chartArea.bottom);
          ctx.stroke();

          ctx.setLineDash([]);
          const textW = ctx.measureText(label).width;
          const clampedX = Math.max(
            chartArea.left + textW / 2 + 4,
            Math.min(chartArea.right - textW / 2 - 4, xPos)
          );
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.fillRect(clampedX - textW / 2 - 3, chartArea.top - 15, textW + 6, 13);
          ctx.fillStyle = '#334155';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(label, clampedX, chartArea.top - 3);
        }
      } else {
        const yScale = scales.y;
        const yPos = yScale.getPixelForValue(benchmarkValue);
        if (yPos >= chartArea.top && yPos <= chartArea.bottom) {
          ctx.beginPath();
          ctx.moveTo(chartArea.left, yPos);
          ctx.lineTo(chartArea.right, yPos);
          ctx.stroke();

          ctx.setLineDash([]);
          const textW = ctx.measureText(label).width;
          const boxX = chartArea.right - textW - 8;
          const boxY = Math.max(chartArea.top + 2, yPos - 16);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.fillRect(boxX, boxY, textW + 6, 13);
          ctx.fillStyle = '#334155';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          ctx.fillText(label, chartArea.right - 5, boxY + 12);
        }
      }

      ctx.restore();
    },
  };
}

// Custom plugin: draws total exits inside doughnut center
function createDoughnutCenterPlugin(totalExits: number): Plugin<'doughnut'> {
  return {
    id: 'doughnutCenter',
    afterDraw(chart) {
      const { ctx, chartArea } = chart;
      if (!chartArea) return;
      const cx = (chartArea.left + chartArea.right) / 2;
      const cy = (chartArea.top + chartArea.bottom) / 2;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = NAVY;
      ctx.font = "700 22px 'JetBrains Mono', monospace";
      ctx.fillText(totalExits.toLocaleString(), cx, cy - 8);
      ctx.fillStyle = SLATE;
      ctx.font = "500 11px 'DM Sans', sans-serif";
      ctx.fillText('Total Exits', cx, cy + 13);
      ctx.restore();
    },
  };
}

// 1, 3, 4: Single-metric Attrition Rate Bar Chart (Vertical or Horizontal) with Org Avg Benchmark + Legends
export function buildGroupRateBarConfig(
  stats: GroupAttritionStat[],
  horizontal = false,
  orgAvgRate = 0,
  axisLabel = 'Attrition Rate (%)'
): ChartConfiguration<ChartType> {
  const highThreshold = orgAvgRate > 0 ? orgAvgRate + 4 : 25;
  const moderateThreshold = orgAvgRate > 0 ? orgAvgRate : 15;

  const getColor = (rate: number) => {
    if (rate >= highThreshold) return CRIMSON;
    if (rate > moderateThreshold) return AMBER;
    return TEAL;
  };

  const labels = horizontal
    ? stats.map((s) => `${s.label} (n=${s.headcount})`)
    : stats.map((s) => [s.label, `(n=${s.headcount})`]);

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: stats.map((s) => Number(s.attritionRate.toFixed(1))),
          backgroundColor: stats.map((s) => getColor(s.attritionRate)),
          borderRadius: 6,
          maxBarThickness: 42,
        },
      ],
    },
    plugins: [
      createBarLabelsPlugin((_ds, idx, val) => {
        const row = stats[idx];
        return row ? `${val.toFixed(1)}% (${row.exits})` : `${val.toFixed(1)}%`;
      }),
      ...(orgAvgRate > 0
        ? [createBenchmarkLinePlugin(orgAvgRate, `Org Avg: ${orgAvgRate.toFixed(1)}%`, horizontal)]
        : []),
    ],
    options: {
      indexAxis: horizontal ? 'y' : 'x',
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: horizontal ? { right: 54, top: 18 } : { top: 22 },
      },
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: {
            color: TICK_COLOR,
            font: baseFont,
            padding: 14,
            generateLabels: () => [
              {
                text: `High Risk (≥ ${highThreshold.toFixed(1)}%)`,
                fillStyle: CRIMSON,
                strokeStyle: CRIMSON,
                lineWidth: 0,
                hidden: false,
              },
              {
                text: `Above Org Avg (> ${moderateThreshold.toFixed(1)}%)`,
                fillStyle: AMBER,
                strokeStyle: AMBER,
                lineWidth: 0,
                hidden: false,
              },
              {
                text: `At / Below Org Avg (≤ ${moderateThreshold.toFixed(1)}%)`,
                fillStyle: TEAL,
                strokeStyle: TEAL,
                lineWidth: 0,
                hidden: false,
              },
            ],
          },
        },
        tooltip: {
          ...tooltipStyle,
          callbacks: {
            title: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              return stats[idx]?.label ?? '';
            },
            label: (ctx) => {
              const row = stats[ctx.dataIndex];
              const diff = orgAvgRate > 0 ? row.attritionRate - orgAvgRate : 0;
              const diffStr =
                orgAvgRate > 0
                  ? ` (${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pp vs. Org Avg)`
                  : '';
              return ` Attrition Rate: ${row.attritionRate.toFixed(1)}%${diffStr}`;
            },
            afterLabel: (ctx) => {
              const row = stats[ctx.dataIndex];
              return [
                ` Exits: ${row.exits} of ${row.headcount} employees`,
                ` Voluntary: ${row.voluntaryExits} · Involuntary: ${row.involuntaryExits}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grace: horizontal ? '20%' : '0%',
          title: horizontal
            ? { display: true, text: axisLabel, color: TITLE_COLOR, font: axisTitleFont }
            : { display: false },
          grid: { color: horizontal ? GRID_COLOR : 'transparent' },
          ticks: {
            color: TICK_COLOR,
            font: baseFont,
            callback: horizontal ? (v) => `${v}%` : undefined,
          },
        },
        y: {
          beginAtZero: true,
          grace: horizontal ? '0%' : '18%',
          title: horizontal
            ? { display: false }
            : { display: true, text: axisLabel, color: TITLE_COLOR, font: axisTitleFont },
          grid: { color: horizontal ? 'transparent' : GRID_COLOR },
          ticks: {
            color: TICK_COLOR,
            font: baseFont,
            callback: horizontal ? undefined : (v) => `${v}%`,
          },
        },
      },
    },
  };
}

// 2: Voluntary vs Involuntary Exits Doughnut
export function buildVoluntaryDoughnutConfig(
  kpis: KpiMetrics
): ChartConfiguration<'doughnut'> {
  const labels = ['Voluntary Exits', 'Involuntary Exits'];
  const values = [kpis.voluntaryExits, kpis.involuntaryExits];
  const colors = [TEAL, NAVY];

  if (kpis.otherOrBlankTypeExits > 0) {
    labels.push('Unspecified Exit Type');
    values.push(kpis.otherOrBlankTypeExits);
    colors.push('#94A3B8');
  }

  return {
    type: 'doughnut',
    data: {
      labels: labels.map((lbl, idx) => {
        const count = values[idx];
        const share = kpis.totalExits > 0 ? (count / kpis.totalExits) * 100 : 0;
        return `${lbl} — ${count} (${share.toFixed(1)}%)`;
      }),
      datasets: [
        {
          data: values,
          backgroundColor: colors,
          borderWidth: 3,
          borderColor: '#FFFFFF',
          hoverOffset: 8,
        },
      ],
    },
    plugins: [createDoughnutCenterPlugin(kpis.totalExits)],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: TICK_COLOR,
            font: baseFont,
            padding: 16,
            usePointStyle: true,
            pointStyle: 'circle',
          },
        },
        tooltip: {
          ...tooltipStyle,
          callbacks: {
            label: (ctx) => {
              const count = Number(ctx.raw) || 0;
              const share = kpis.totalExits > 0 ? (count / kpis.totalExits) * 100 : 0;
              return ` ${labels[ctx.dataIndex]}: ${count} separations (${share.toFixed(1)}% of total exits)`;
            },
          },
        },
      },
    },
  };
}

// Monthly Exits Trend Line
export function buildMonthlyTrendLineConfig(
  points: MonthlyExitPoint[]
): ChartConfiguration<ChartType> {
  return {
    type: 'line',
    data: {
      labels: points.map((p) => p.label),
      datasets: [
        {
          label: 'Total Exits',
          data: points.map((p) => p.total),
          borderColor: NAVY,
          backgroundColor: 'rgba(15, 23, 42, 0.08)',
          fill: true,
          tension: 0.3,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: NAVY,
        },
        {
          label: 'Voluntary Exits',
          data: points.map((p) => p.voluntary),
          borderColor: TEAL,
          backgroundColor: 'transparent',
          tension: 0.3,
          borderWidth: 2,
          pointRadius: 3.5,
          pointHoverRadius: 5,
          pointBackgroundColor: TEAL,
        },
        {
          label: 'Involuntary Exits',
          data: points.map((p) => p.involuntary),
          borderColor: CRIMSON,
          backgroundColor: 'transparent',
          borderDash: [4, 3],
          tension: 0.3,
          borderWidth: 1.75,
          pointRadius: 3,
          pointBackgroundColor: CRIMSON,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: TICK_COLOR, font: baseFont, padding: 16, usePointStyle: true },
        },
        tooltip: {
          ...tooltipStyle,
          mode: 'index',
          intersect: false,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: TICK_COLOR, font: baseFont },
        },
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Separations (Count)',
            color: TITLE_COLOR,
            font: axisTitleFont,
          },
          grid: { color: GRID_COLOR },
          ticks: { color: TICK_COLOR, font: baseFont, precision: 0 },
        },
      },
    },
  };
}

// 13: Annual CTC Comparison (Stayed vs Left by Job Level)
export function buildSalaryComparisonConfig(
  salary: SalaryComparisonSummary
): ChartConfiguration<ChartType> {
  const levels = salary.byJobLevel;
  return {
    type: 'bar',
    data: {
      labels: levels.map((l) => `${l.level}`),
      datasets: [
        {
          label: 'Retained Avg CTC (₹L)',
          data: levels.map((l) => Number(l.stayedAvg.toFixed(2))),
          backgroundColor: TEAL,
          borderRadius: 6,
        },
        {
          label: 'Leavers Avg CTC (₹L)',
          data: levels.map((l) => Number(l.leftAvg.toFixed(2))),
          backgroundColor: NAVY,
          borderRadius: 6,
        },
      ],
    },
    plugins: [
      createBarLabelsPlugin((_ds, _idx, val) => (val > 0 ? `₹${val.toFixed(1)}L` : '')),
    ],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 20 } },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: TICK_COLOR, font: baseFont, padding: 16, usePointStyle: true },
        },
        tooltip: {
          ...tooltipStyle,
          callbacks: {
            label: (ctx) => {
              const row = levels[ctx.dataIndex];
              const isStayed = ctx.datasetIndex === 0;
              const n = isStayed ? row.stayedCount : row.leftCount;
              return ` ${ctx.dataset.label}: ₹${Number(ctx.raw).toFixed(2)}L (n=${n})`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              const row = levels[idx];
              if (!row || row.leftCount === 0 || row.stayedCount === 0) return '';
              return ` Gap (Stayed - Left): ${row.gap >= 0 ? '+' : ''}₹${row.gap.toFixed(2)}L`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: TICK_COLOR, font: baseFont },
        },
        y: {
          beginAtZero: true,
          grace: '16%',
          title: {
            display: true,
            text: 'Annual CTC (₹ Lakh)',
            color: TITLE_COLOR,
            font: axisTitleFont,
          },
          grid: { color: GRID_COLOR },
          ticks: {
            color: TICK_COLOR,
            font: baseFont,
            callback: (v) => `₹${v}L`,
          },
        },
      },
    },
  };
}

// 12: Exit Reasons Horizontal Stacked Bar Chart
export function buildExitReasonsBarConfig(
  reasons: ExitReasonStat[],
  accentColor = NAVY
): ChartConfiguration<ChartType> {
  const hasUnspecified = reasons.some((r) => r.otherOrBlankCount > 0);
  const datasets = [
    {
      label: 'Voluntary',
      data: reasons.map((r) => r.voluntaryCount),
      backgroundColor: TEAL,
      borderRadius: 4,
    },
    {
      label: 'Involuntary',
      data: reasons.map((r) => r.involuntaryCount),
      backgroundColor: accentColor,
      borderRadius: 4,
    },
  ];

  if (hasUnspecified) {
    datasets.push({
      label: 'Unspecified Exit Type',
      data: reasons.map((r) => r.otherOrBlankCount),
      backgroundColor: '#94A3B8',
      borderRadius: 4,
    });
  }

  return {
    type: 'bar',
    data: {
      labels: reasons.map((r) => r.reason),
      datasets,
    },
    plugins: [
      createBarLabelsPlugin(() => '', {
        stackedTotal: true,
        totalFormatter: (idx) => {
          const row = reasons[idx];
          return row ? `${row.count} (${row.shareOfRecorded.toFixed(1)}%)` : '';
        },
      }),
    ],
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { right: 74 } },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: TICK_COLOR, font: baseFont, padding: 16, usePointStyle: true },
        },
        tooltip: {
          ...tooltipStyle,
          callbacks: {
            afterBody: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              const row = reasons[idx];
              if (!row) return '';
              return [
                `Total: ${row.count} (${row.shareOfRecorded.toFixed(1)}% of recorded exit reasons)`,
                `Most affected department: ${row.topDepartment}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          beginAtZero: true,
          grace: '16%',
          title: {
            display: true,
            text: 'Number of Exits',
            color: TITLE_COLOR,
            font: axisTitleFont,
          },
          grid: { color: GRID_COLOR },
          ticks: { color: TICK_COLOR, font: baseFont, precision: 0 },
        },
        y: {
          stacked: true,
          grid: { display: false },
          ticks: { color: TICK_COLOR, font: baseFont },
        },
      },
    },
  };
}

// 5, 6, 7, 8, 10, 11: Grouped Comparison Bar Chart (Overall Attrition Rate vs Voluntary Attrition Rate)
export function buildGroupedComparisonConfig(
  stats: GroupAttritionStat[],
  labelFormatter: (s: GroupAttritionStat) => string,
  orgAvgRate = 0,
  primaryColorMode: 'overtime' | 'rating' | 'navy' = 'navy'
): ChartConfiguration<ChartType> {
  const getPrimaryColor = (s: GroupAttritionStat) => {
    if (primaryColorMode === 'overtime') {
      return s.label.toLowerCase() === 'yes' ? CRIMSON : TEAL;
    }
    if (primaryColorMode === 'rating') {
      const num = Number(s.label);
      if (num <= 2) return CRIMSON;
      if (num === 3) return AMBER;
      return NAVY;
    }
    return s.attritionRate >= (orgAvgRate > 0 ? orgAvgRate + 4 : 30) ? CRIMSON : NAVY;
  };

  return {
    type: 'bar',
    data: {
      labels: stats.map((s) => `${labelFormatter(s)} (n=${s.headcount})`),
      datasets: [
        {
          label: 'Overall Attrition Rate (%)',
          data: stats.map((s) => Number(s.attritionRate.toFixed(1))),
          backgroundColor: stats.map((s) => getPrimaryColor(s)),
          borderRadius: 6,
          maxBarThickness: 38,
        },
        {
          label: 'Voluntary Attrition Rate (%)',
          data: stats.map((s) => Number(s.voluntaryRate.toFixed(1))),
          backgroundColor: TEAL_SOFT,
          borderColor: TEAL,
          borderWidth: 1,
          borderRadius: 6,
          maxBarThickness: 38,
        },
      ],
    },
    plugins: [
      createBarLabelsPlugin((dsIdx, idx, val) => {
        if (dsIdx === 0) {
          const row = stats[idx];
          return row ? `${val.toFixed(1)}%` : '';
        }
        return `${val.toFixed(1)}%`;
      }),
      ...(orgAvgRate > 0
        ? [createBenchmarkLinePlugin(orgAvgRate, `Org Avg: ${orgAvgRate.toFixed(1)}%`, false)]
        : []),
    ],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 22 } },
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: TICK_COLOR,
            font: baseFont,
            padding: 16,
            usePointStyle: true,
          },
        },
        tooltip: {
          ...tooltipStyle,
          mode: 'index',
          intersect: false,
          callbacks: {
            title: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              return labelFormatter(stats[idx]);
            },
            label: (ctx) => {
              const row = stats[ctx.dataIndex];
              if (ctx.datasetIndex === 0) {
                return ` Overall Attrition: ${row.attritionRate.toFixed(1)}% (${row.exits} / ${row.headcount})`;
              }
              return ` Voluntary Attrition: ${row.voluntaryRate.toFixed(1)}% (${row.voluntaryExits} / ${row.headcount})`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              const row = stats[idx];
              if (!row) return '';
              return ` Involuntary Exits: ${row.involuntaryExits} · Retained: ${row.active}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: TICK_COLOR, font: baseFont },
        },
        y: {
          beginAtZero: true,
          grace: '18%',
          title: {
            display: true,
            text: 'Attrition Rate (% of Cohort)',
            color: TITLE_COLOR,
            font: axisTitleFont,
          },
          grid: { color: GRID_COLOR },
          ticks: {
            color: TICK_COLOR,
            font: baseFont,
            callback: (v) => `${v}%`,
          },
        },
      },
    },
  };
}

// 9: Performance Rating Bar Chart (highlighting High Performers 4-5)
export function buildPerformanceRatingBarConfig(
  stats: GroupAttritionStat[],
  orgAvgRate = 0
): ChartConfiguration<ChartType> {
  return {
    type: 'bar',
    data: {
      labels: stats.map((s) =>
        Number(s.label) >= 4
          ? `Rating ${s.label} · HP (n=${s.headcount})`
          : `Rating ${s.label} (n=${s.headcount})`
      ),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: stats.map((s) => Number(s.attritionRate.toFixed(1))),
          backgroundColor: stats.map((s) => (Number(s.label) >= 4 ? NAVY : TEAL)),
          borderRadius: 6,
          maxBarThickness: 46,
        },
      ],
    },
    plugins: [
      createBarLabelsPlugin((_ds, idx, val) => {
        const row = stats[idx];
        return row ? `${val.toFixed(1)}% (${row.exits})` : '';
      }),
      ...(orgAvgRate > 0
        ? [createBenchmarkLinePlugin(orgAvgRate, `Org Avg: ${orgAvgRate.toFixed(1)}%`, false)]
        : []),
    ],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 22 } },
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: {
            color: TICK_COLOR,
            font: baseFont,
            padding: 16,
            generateLabels: () => [
              {
                text: 'High Performers (Rating 4–5)',
                fillStyle: NAVY,
                strokeStyle: NAVY,
                lineWidth: 0,
                hidden: false,
              },
              {
                text: 'Standard Performance Tiers (Rating 1–3)',
                fillStyle: TEAL,
                strokeStyle: TEAL,
                lineWidth: 0,
                hidden: false,
              },
            ],
          },
        },
        tooltip: {
          ...tooltipStyle,
          callbacks: {
            label: (ctx) => {
              const row = stats[ctx.dataIndex];
              return ` Attrition Rate: ${row.attritionRate.toFixed(1)}% (${row.exits} exits / ${row.headcount} staff)`;
            },
            afterLabel: (ctx) => {
              const row = stats[ctx.dataIndex];
              return ` Voluntary: ${row.voluntaryExits} · Involuntary: ${row.involuntaryExits}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: TICK_COLOR, font: baseFont },
        },
        y: {
          beginAtZero: true,
          grace: '18%',
          title: {
            display: true,
            text: 'Attrition Rate (%)',
            color: TITLE_COLOR,
            font: axisTitleFont,
          },
          grid: { color: GRID_COLOR },
          ticks: {
            color: TICK_COLOR,
            font: baseFont,
            callback: (v) => `${v}%`,
          },
        },
      },
    },
  };
}
