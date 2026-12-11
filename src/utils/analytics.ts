import {
  EmployeeRecord,
  ExitReasonStat,
  ExperienceComparisonSummary,
  ExperienceMetricRow,
  FilterOptions,
  FilterState,
  FullAnalytics,
  GroupAttritionStat,
  HighPerformerSummary,
  KpiMetrics,
  MonthlyExitPoint,
  RecommendedAction,
  SalaryComparisonSummary,
  SalaryLevelComparison,
  StoryInsightPoint,
  StoryPayload,
} from '../types/hr';

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((acc, n) => acc + n, 0) / nums.length;
}

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return (part / total) * 100;
}

export function extractFilterOptions(records: EmployeeRecord[]): FilterOptions {
  const uniq = (arr: string[]) => Array.from(new Set(arr)).sort((a, b) => a.localeCompare(b));
  return {
    departments: uniq(records.map((r) => r.Department)),
    jobLevels: uniq(records.map((r) => r.Job_Level)),
    locations: uniq(records.map((r) => r.Location)),
    workModes: uniq(records.map((r) => r.Work_Mode)),
    overtimes: uniq(records.map((r) => r.Overtime)),
  };
}

export function filterEmployees(
  records: EmployeeRecord[],
  filters: FilterState
): EmployeeRecord[] {
  return records.filter((r) => {
    if (filters.departments.length > 0 && !filters.departments.includes(r.Department)) {
      return false;
    }
    if (filters.jobLevels.length > 0 && !filters.jobLevels.includes(r.Job_Level)) {
      return false;
    }
    if (filters.locations.length > 0 && !filters.locations.includes(r.Location)) {
      return false;
    }
    if (filters.workModes.length > 0 && !filters.workModes.includes(r.Work_Mode)) {
      return false;
    }
    if (filters.overtimes.length > 0 && !filters.overtimes.includes(r.Overtime)) {
      return false;
    }
    return true;
  });
}

export function computeKpis(records: EmployeeRecord[]): KpiMetrics {
  const totalHeadcount = records.length;
  const leavers = records.filter((r) => r.isAttrition);
  const stayers = records.filter((r) => !r.isAttrition);
  const totalExits = leavers.length;
  const totalActive = stayers.length;

  const voluntaryExits = leavers.filter((r) => r.exitTypeNormalized === 'Voluntary').length;
  const involuntaryExits = leavers.filter((r) => r.exitTypeNormalized === 'Involuntary').length;
  const otherOrBlankTypeExits = totalExits - voluntaryExits - involuntaryExits;

  const highPerformers = records.filter(
    (r) => r.Performance_Rating === 4 || r.Performance_Rating === 5
  );
  const highPerformerExits = highPerformers.filter((r) => r.isAttrition).length;

  const recordedExitReasonCount = leavers.filter((r) => Boolean(r.exitReasonNormalized)).length;
  const missingExitReasonCount = totalExits - recordedExitReasonCount;

  return {
    totalHeadcount,
    totalActive,
    totalExits,
    overallAttritionRate: pct(totalExits, totalHeadcount),
    avgTenureLeavers: avg(leavers.map((r) => r.Tenure_Years)),
    avgTenureStayers: avg(stayers.map((r) => r.Tenure_Years)),
    voluntaryExits,
    involuntaryExits,
    otherOrBlankTypeExits,
    voluntaryShareOfExits: pct(voluntaryExits, totalExits),
    highPerformerTotal: highPerformers.length,
    highPerformerExits,
    highPerformerAttritionRate: pct(highPerformerExits, highPerformers.length),
    recordedExitReasonCount,
    missingExitReasonCount,
    avgCommuteStayed: avg(stayers.map((r) => r.Commute_Minutes)),
    avgCommuteLeft: avg(leavers.map((r) => r.Commute_Minutes)),
    avgTrainingStayed: avg(stayers.map((r) => r.Training_Hours)),
    avgTrainingLeft: avg(leavers.map((r) => r.Training_Hours)),
  };
}

function buildGroupStats(
  records: EmployeeRecord[],
  getKey: (r: EmployeeRecord) => string,
  sortMode: 'rate_desc' | 'custom_order' = 'rate_desc',
  customOrder?: string[]
): GroupAttritionStat[] {
  const buckets = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const k = getKey(r);
    const list = buckets.get(k);
    if (list) list.push(r);
    else buckets.set(k, [r]);
  }

  const stats: GroupAttritionStat[] = Array.from(buckets.entries()).map(([label, rows]) => {
    const leavers = rows.filter((r) => r.isAttrition);
    const stayers = rows.filter((r) => !r.isAttrition);
    const vol = leavers.filter((r) => r.exitTypeNormalized === 'Voluntary').length;
    const invol = leavers.filter((r) => r.exitTypeNormalized === 'Involuntary').length;
    const hpExits = leavers.filter(
      (r) => r.Performance_Rating === 4 || r.Performance_Rating === 5
    ).length;

    return {
      label,
      headcount: rows.length,
      active: stayers.length,
      exits: leavers.length,
      voluntaryExits: vol,
      involuntaryExits: invol,
      attritionRate: pct(leavers.length, rows.length),
      voluntaryRate: pct(vol, rows.length),
      avgTenureLeavers: avg(leavers.map((r) => r.Tenure_Years)),
      avgCtcStayed: avg(stayers.map((r) => r.Annual_CTC_Lakh)),
      avgCtcLeft: avg(leavers.map((r) => r.Annual_CTC_Lakh)),
      avgYearsSincePromotion: avg(rows.map((r) => r.Years_Since_Promotion)),
      highPerformerExits: hpExits,
    };
  });

  if (sortMode === 'custom_order' && customOrder) {
    const orderIdx = new Map(customOrder.map((val, idx) => [val, idx]));
    stats.sort((a, b) => {
      const ia = orderIdx.get(a.label) ?? Number.MAX_SAFE_INTEGER;
      const ib = orderIdx.get(b.label) ?? Number.MAX_SAFE_INTEGER;
      if (ia !== ib) return ia - ib;
      return a.label.localeCompare(b.label);
    });
  } else {
    stats.sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);
  }

  return stats;
}

function tenureBucketLabel(years: number): string {
  if (years < 1) return '< 1 yr';
  if (years < 2) return '1–2 yrs';
  if (years < 4) return '2–4 yrs';
  if (years < 6) return '4–6 yrs';
  return '6+ yrs';
}

function promotionGapBucketLabel(years: number): string {
  if (years <= 0) return '0 yrs';
  if (years <= 1) return '1 yr';
  if (years <= 2) return '2 yrs';
  if (years <= 4) return '3–4 yrs';
  return '5+ yrs';
}

function trainingBucketLabel(hours: number): string {
  if (hours < 15) return '< 15 hrs';
  if (hours < 25) return '15–24 hrs';
  if (hours < 35) return '25–34 hrs';
  return '35+ hrs';
}

function computeSalaryComparison(records: EmployeeRecord[]): SalaryComparisonSummary {
  const stayers = records.filter((r) => !r.isAttrition);
  const leavers = records.filter((r) => r.isAttrition);

  const levels = Array.from(new Set(records.map((r) => r.Job_Level))).sort((a, b) =>
    a.localeCompare(b)
  );

  const byJobLevel: SalaryLevelComparison[] = levels.map((level) => {
    const lvlRows = records.filter((r) => r.Job_Level === level);
    const lvlStayed = lvlRows.filter((r) => !r.isAttrition);
    const lvlLeft = lvlRows.filter((r) => r.isAttrition);
    const stayedAvg = avg(lvlStayed.map((r) => r.Annual_CTC_Lakh));
    const leftAvg = avg(lvlLeft.map((r) => r.Annual_CTC_Lakh));
    return {
      level,
      stayedAvg,
      leftAvg,
      stayedCount: lvlStayed.length,
      leftCount: lvlLeft.length,
      gap: stayedAvg - leftAvg,
    };
  });

  return {
    overallStayedAvg: avg(stayers.map((r) => r.Annual_CTC_Lakh)),
    overallLeftAvg: avg(leavers.map((r) => r.Annual_CTC_Lakh)),
    overallStayedMedian: median(stayers.map((r) => r.Annual_CTC_Lakh)),
    overallLeftMedian: median(leavers.map((r) => r.Annual_CTC_Lakh)),
    byJobLevel,
  };
}

function computeExitReasons(records: EmployeeRecord[]): ExitReasonStat[] {
  const leaversWithReason = records.filter(
    (r) => r.isAttrition && Boolean(r.exitReasonNormalized)
  );
  const totalRecorded = leaversWithReason.length;
  if (totalRecorded === 0) return [];

  const groups = new Map<string, EmployeeRecord[]>();
  for (const r of leaversWithReason) {
    const reason = r.exitReasonNormalized!;
    const list = groups.get(reason);
    if (list) list.push(r);
    else groups.set(reason, [r]);
  }

  return Array.from(groups.entries())
    .map(([reason, rows]) => {
      const vol = rows.filter((r) => r.exitTypeNormalized === 'Voluntary').length;
      const invol = rows.filter((r) => r.exitTypeNormalized === 'Involuntary').length;
      const otherOrBlank = rows.length - vol - invol;
      const deptCounts = new Map<string, number>();
      for (const r of rows) {
        deptCounts.set(r.Department, (deptCounts.get(r.Department) ?? 0) + 1);
      }
      let topDepartment = '—';
      let topCount = 0;
      for (const [dept, count] of deptCounts.entries()) {
        if (count > topCount) {
          topCount = count;
          topDepartment = dept;
        }
      }
      return {
        reason,
        count: rows.length,
        shareOfRecorded: pct(rows.length, totalRecorded),
        voluntaryCount: vol,
        involuntaryCount: invol,
        otherOrBlankCount: otherOrBlank,
        topDepartment,
      };
    })
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));
}

function computeMonthlyExits(records: EmployeeRecord[]): MonthlyExitPoint[] {
  const leavers = records.filter((r) => r.isAttrition && r.Exit_Date);
  const map = new Map<string, { total: number; voluntary: number; involuntary: number }>();

  for (const r of leavers) {
    const match = /^(\d{4})-(\d{2})/.exec(r.Exit_Date ?? '');
    if (!match) continue;
    const key = `${match[1]}-${match[2]}`;
    const entry = map.get(key) ?? { total: 0, voluntary: 0, involuntary: 0 };
    entry.total += 1;
    if (r.exitTypeNormalized === 'Voluntary') entry.voluntary += 1;
    else if (r.exitTypeNormalized === 'Involuntary') entry.involuntary += 1;
    map.set(key, entry);
  }

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, counts]) => {
      const [y, m] = monthKey.split('-');
      const mIdx = Number(m) - 1;
      const label = `${monthNames[mIdx] ?? m} ${y.slice(2)}`;
      return {
        monthKey,
        label,
        ...counts,
      };
    });
}

function computeHighPerformerSummary(
  records: EmployeeRecord[],
  totalExits: number
): HighPerformerSummary {
  const hpRecords = records.filter(
    (r) => r.Performance_Rating === 4 || r.Performance_Rating === 5
  );
  const hpStayers = hpRecords.filter((r) => !r.isAttrition);
  const hpExits = hpRecords.filter((r) => r.isAttrition);
  const voluntaryExits = hpExits.filter(
    (r) => r.exitTypeNormalized === 'Voluntary'
  ).length;
  const involuntaryExits = hpExits.filter(
    (r) => r.exitTypeNormalized === 'Involuntary'
  ).length;
  const missingReasons = hpExits.filter((r) => !r.exitReasonNormalized).length;

  return {
    totalHighPerformers: hpRecords.length,
    stayedHighPerformers: hpStayers.length,
    exitedHighPerformers: hpExits.length,
    highPerformerAttritionRate: pct(hpExits.length, hpRecords.length),
    shareOfAllExits: pct(hpExits.length, totalExits),
    voluntaryExits,
    involuntaryExits,
    avgTenureLeavers: avg(hpExits.map((r) => r.Tenure_Years)),
    avgTenureStayers: avg(hpStayers.map((r) => r.Tenure_Years)),
    avgCtcStayed: avg(hpStayers.map((r) => r.Annual_CTC_Lakh)),
    avgCtcLeft: avg(hpExits.map((r) => r.Annual_CTC_Lakh)),
    byDepartment: buildGroupStats(hpRecords, (r) => r.Department, 'rate_desc'),
    byJobLevel: buildGroupStats(hpRecords, (r) => r.Job_Level, 'rate_desc'),
    recordedExitReasons: computeExitReasons(hpRecords),
    missingExitReasonCount: missingReasons,
  };
}

function computeExperienceComparison(
  records: EmployeeRecord[],
  byOvertime: GroupAttritionStat[],
  byJobSatisfaction: GroupAttritionStat[],
  byWorkLifeBalance: GroupAttritionStat[],
  byManagerRating: GroupAttritionStat[],
  byTenureBucket: GroupAttritionStat[],
  byPromotionGapBucket: GroupAttritionStat[],
  byTrainingBucket: GroupAttritionStat[]
): ExperienceComparisonSummary {
  const stayers = records.filter((r) => !r.isAttrition);
  const leavers = records.filter((r) => r.isAttrition);

  const buildNumericRow = (
    metricKey: string,
    label: string,
    unit: string,
    getter: (r: EmployeeRecord) => number,
    patternNote: string,
    isValid: (val: number) => boolean = () => true
  ): ExperienceMetricRow => {
    const stayedVals = stayers.map(getter).filter(isValid);
    const leftVals = leavers.map(getter).filter(isValid);
    const stayedMean = avg(stayedVals);
    const leftMean = avg(leftVals);
    return {
      metricKey,
      label,
      unit,
      stayedMean,
      leftMean,
      stayedMedian: median(stayedVals),
      leftMedian: median(leftVals),
      diff: leftVals.length > 0 && stayedVals.length > 0 ? leftMean - stayedMean : 0,
      patternNote,
    };
  };

  const satLow = aggregateRatingBand(byJobSatisfaction, ['1', '2']);
  const satHigh = aggregateRatingBand(byJobSatisfaction, ['3', '4', '5']);
  const wlbLow = aggregateRatingBand(byWorkLifeBalance, ['1', '2']);
  const wlbHigh = aggregateRatingBand(byWorkLifeBalance, ['3', '4', '5']);
  const mgrLow = aggregateRatingBand(byManagerRating, ['1', '2']);
  const mgrHigh = aggregateRatingBand(byManagerRating, ['4', '5']);

  const otYes = byOvertime.find((o) => o.label.toLowerCase() === 'yes');
  const otNo = byOvertime.find((o) => o.label.toLowerCase() === 'no');
  const stayedOtPct = pct(
    stayers.filter((r) => r.Overtime.toLowerCase() === 'yes').length,
    stayers.length
  );
  const leftOtPct = pct(
    leavers.filter((r) => r.Overtime.toLowerCase() === 'yes').length,
    leavers.length
  );

  const topTenure = [...byTenureBucket].sort((a, b) => b.attritionRate - a.attritionRate)[0];
  const topPromo = [...byPromotionGapBucket].sort((a, b) => b.attritionRate - a.attritionRate)[0];
  const topTraining = [...byTrainingBucket].sort((a, b) => b.attritionRate - a.attritionRate)[0];

  const stayedCtcAvg = avg(stayers.map((r) => r.Annual_CTC_Lakh));
  const leftCtcAvg = avg(leavers.map((r) => r.Annual_CTC_Lakh));
  const ctcNote =
    stayers.length > 0 && leavers.length > 0
      ? leftCtcAvg < stayedCtcAvg
        ? `Leavers earn ₹${(stayedCtcAvg - leftCtcAvg).toFixed(2)}L less on average than retained staff`
        : leftCtcAvg > stayedCtcAvg
        ? `Leavers average ₹${(leftCtcAvg - stayedCtcAvg).toFixed(2)}L higher than retained staff`
        : 'Leavers and retained staff share the same average CTC'
      : 'Annual total cost-to-company in INR Lakhs';

  const isValidRating = (v: number) => Number.isFinite(v) && v >= 1 && v <= 5;

  const rows: ExperienceMetricRow[] = [
    buildNumericRow(
      'Job_Satisfaction',
      'Job Satisfaction',
      '/ 5',
      (r) => r.Job_Satisfaction,
      satLow.headcount > 0 && satHigh.headcount > 0
        ? `Ratings 1–2 show ${satLow.rate.toFixed(1)}% attrition vs. ${satHigh.rate.toFixed(1)}% for Ratings 3–5`
        : '1 (Lowest) to 5 (Highest) score',
      isValidRating
    ),
    buildNumericRow(
      'Work_Life_Balance',
      'Work-Life Balance',
      '/ 5',
      (r) => r.Work_Life_Balance,
      wlbLow.headcount > 0 && wlbHigh.headcount > 0
        ? `Ratings 1–2 show ${wlbLow.rate.toFixed(1)}% attrition vs. ${wlbHigh.rate.toFixed(1)}% for Ratings 3–5`
        : '1 (Lowest) to 5 (Highest) score',
      isValidRating
    ),
    buildNumericRow(
      'Manager_Rating',
      'Manager Rating',
      '/ 5',
      (r) => r.Manager_Rating,
      mgrLow.headcount > 0 && mgrHigh.headcount > 0
        ? `Ratings 1–2 show ${mgrLow.rate.toFixed(1)}% attrition vs. ${mgrHigh.rate.toFixed(1)}% for Ratings 4–5`
        : '1 (Lowest) to 5 (Highest) score',
      isValidRating
    ),
    {
      metricKey: 'Overtime',
      label: 'Overtime Exposure (% Yes)',
      unit: '%',
      stayedMean: stayedOtPct,
      leftMean: leftOtPct,
      stayedMedian: stayedOtPct,
      leftMedian: leftOtPct,
      diff: leavers.length > 0 && stayers.length > 0 ? leftOtPct - stayedOtPct : 0,
      isPercentage: true,
      patternNote:
        otYes && otNo
          ? `Overtime = Yes leaves at ${otYes.attritionRate.toFixed(1)}% vs. ${otNo.attritionRate.toFixed(1)}% for Overtime = No`
          : 'Share of cohort logging Overtime = Yes',
    },
    buildNumericRow(
      'Annual_CTC_Lakh',
      'Annual CTC',
      '₹L',
      (r) => r.Annual_CTC_Lakh,
      ctcNote
    ),
    buildNumericRow(
      'Tenure_Years',
      'Tenure',
      'yrs',
      (r) => r.Tenure_Years,
      topTenure
        ? `Highest attrition cohort: ${topTenure.label} (${topTenure.attritionRate.toFixed(1)}%)`
        : 'Years of service with organization'
    ),
    buildNumericRow(
      'Years_Since_Promotion',
      'Years Since Promotion',
      'yrs',
      (r) => r.Years_Since_Promotion,
      topPromo
        ? `Peak bucket: ${topPromo.label} (${topPromo.attritionRate.toFixed(1)}% attrition)`
        : 'Years elapsed since last role promotion'
    ),
    buildNumericRow(
      'Training_Hours',
      'Training Hours',
      'hrs',
      (r) => r.Training_Hours,
      topTraining
        ? `Highest attrition tier: ${topTraining.label} (${topTraining.attritionRate.toFixed(1)}%)`
        : 'Annual completed learning & training hours'
    ),
  ];

  return {
    stayedCount: stayers.length,
    leftCount: leavers.length,
    rows,
  };
}

function aggregateRatingBand(stats: GroupAttritionStat[], labels: string[]) {
  const subset = stats.filter((s) => labels.includes(s.label));
  const headcount = subset.reduce((s, r) => s + r.headcount, 0);
  const exits = subset.reduce((s, r) => s + r.exits, 0);
  return {
    headcount,
    exits,
    rate: pct(exits, headcount),
  };
}

function generateStory(
  kpis: KpiMetrics,
  byDepartment: GroupAttritionStat[],
  byJobLevel: GroupAttritionStat[],
  byLocation: GroupAttritionStat[],
  byOvertime: GroupAttritionStat[],
  byJobSatisfaction: GroupAttritionStat[],
  byWorkLifeBalance: GroupAttritionStat[],
  byManagerRating: GroupAttritionStat[],
  byTenureBucket: GroupAttritionStat[],
  byPromotionGapBucket: GroupAttritionStat[],
  salaryComparison: SalaryComparisonSummary,
  exitReasons: ExitReasonStat[],
  highPerformer: HighPerformerSummary,
  reportingPeriod: string
): StoryPayload {
  if (kpis.totalHeadcount === 0) {
    return {
      contextHeadline: 'No employee records match the current filter selection.',
      contextParagraphs: [
        'Adjust or reset active dashboard filters to restore the workforce narrative and calculations.',
      ],
      insightPoints: [],
      actions: [],
    };
  }

  const fmt1 = (n: number) => n.toFixed(1);
  const topDept = byDepartment[0];
  const lowDept = byDepartment[byDepartment.length - 1];
  const topLevel = byJobLevel[0];
  const lowLevel = byJobLevel[byJobLevel.length - 1];
  const topLoc = byLocation[0];
  const lowLoc = byLocation[byLocation.length - 1];

  const otYes = byOvertime.find((o) => o.label.toLowerCase() === 'yes');
  const otNo = byOvertime.find((o) => o.label.toLowerCase() === 'no');

  const satLow = aggregateRatingBand(byJobSatisfaction, ['1', '2']);
  const satRest = aggregateRatingBand(byJobSatisfaction, ['3', '4', '5']);
  const wlbLow = aggregateRatingBand(byWorkLifeBalance, ['1', '2']);
  const wlbRest = aggregateRatingBand(byWorkLifeBalance, ['3', '4', '5']);
  const mgrLow = aggregateRatingBand(byManagerRating, ['1', '2']);
  const mgrHigh = aggregateRatingBand(byManagerRating, ['4', '5']);

  const topTenure = [...byTenureBucket].sort((a, b) => b.attritionRate - a.attritionRate)[0];
  const topPromo = [...byPromotionGapBucket].sort((a, b) => b.attritionRate - a.attritionRate)[0];
  const promo5Plus = byPromotionGapBucket.find((p) => p.label === '5+ yrs');

  const topReason = exitReasons[0];
  const tiedTopReasons = topReason
    ? exitReasons.filter((r) => r.count === topReason.count)
    : [];
  const nextDistinctReason = exitReasons.find((r) => r.count < (topReason?.count ?? 0));

  const involShare = pct(kpis.involuntaryExits, kpis.totalExits);

  // PART 1: CONTEXT – Headline & Narrative
  const contextHeadline =
    kpis.totalExits === 0
      ? `Full retention observed across ${kpis.totalHeadcount.toLocaleString()} employees during ${reportingPeriod} (0 exits recorded).`
      : kpis.voluntaryShareOfExits >= 60
      ? `Workforce attrition stands at ${fmt1(kpis.overallAttritionRate)}% (${kpis.totalExits.toLocaleString()} of ${kpis.totalHeadcount.toLocaleString()} employees), driven predominantly by voluntary resignations (${fmt1(kpis.voluntaryShareOfExits)}%).`
      : `Workforce attrition stands at ${fmt1(kpis.overallAttritionRate)}% (${kpis.totalExits.toLocaleString()} of ${kpis.totalHeadcount.toLocaleString()} employees), split between ${kpis.voluntaryExits.toLocaleString()} voluntary and ${kpis.involuntaryExits.toLocaleString()} involuntary exits.`;

  const contextParagraphs = [
    `Across the reporting period of ${reportingPeriod}, the selected organizational scope comprises ${kpis.totalHeadcount.toLocaleString()} employees. A total of ${kpis.totalExits.toLocaleString()} employees separated from the organization, producing an overall attrition rate of ${fmt1(kpis.overallAttritionRate)}%, while ${kpis.totalActive.toLocaleString()} employees remained active.`,
    kpis.totalExits > 0
      ? `Separations comprise ${kpis.voluntaryExits.toLocaleString()} voluntary exits (${fmt1(kpis.voluntaryShareOfExits)}% of total exits) and ${kpis.involuntaryExits.toLocaleString()} involuntary exits (${fmt1(involShare)}% of total exits)${kpis.otherOrBlankTypeExits > 0 ? `, with ${kpis.otherOrBlankTypeExits} exit(s) lacking a standard Exit_Type value` : ''}. Leavers averaged ${fmt1(kpis.avgTenureLeavers)} years of tenure compared with ${fmt1(kpis.avgTenureStayers)} years among retained staff.`
      : 'No separations appear in the selected filter combination, indicating 100% workforce retention within this subgroup during the reporting period.',
  ];

  // PART 2: INSIGHT – 3 to 5 Core Findings (every finding carries actual numbers, percentages, comparisons; zero causation claims)
  const insightPoints: StoryInsightPoint[] = [];

  if (topDept) {
    const deptComparison =
      lowDept && lowDept.label !== topDept.label
        ? `vs. ${fmt1(lowDept.attritionRate)}% in ${lowDept.label} (${lowDept.exits}/${lowDept.headcount}) and ${fmt1(kpis.overallAttritionRate)}% org average`
        : `across ${topDept.headcount} employees`;
    const levelClause = topLevel
      ? lowLevel && lowLevel.label !== topLevel.label
        ? `By job level, ${topLevel.label} experiences the highest attrition at ${fmt1(topLevel.attritionRate)}% (${topLevel.exits}/${topLevel.headcount}) compared with ${fmt1(lowLevel.attritionRate)}% in ${lowLevel.label} (${lowLevel.exits}/${lowLevel.headcount}).`
        : `In job levels, ${topLevel.label} shows ${fmt1(topLevel.attritionRate)}% attrition (${topLevel.exits}/${topLevel.headcount}).`
      : '';
    const locClause = topLoc
      ? lowLoc && lowLoc.label !== topLoc.label
        ? `Geographically, ${topLoc.label} records the highest hub attrition at ${fmt1(topLoc.attritionRate)}% (${topLoc.exits}/${topLoc.headcount}) versus ${fmt1(lowLoc.attritionRate)}% in ${lowLoc.label} (${lowLoc.exits}/${lowLoc.headcount}).`
        : `Location scope ${topLoc.label} records ${fmt1(topLoc.attritionRate)}% attrition (${topLoc.exits}/${topLoc.headcount}).`
      : '';

    insightPoints.push({
      title: 'Department, Job Level & Location Hotspots',
      metricHighlight: `${topDept.label}: ${fmt1(topDept.attritionRate)}% (${topDept.exits}/${topDept.headcount})`,
      comparisonNote: deptComparison,
      detail: `${topDept.label} leads departmental turnover at ${fmt1(topDept.attritionRate)}% (${topDept.exits} exits out of ${topDept.headcount} staff) ${deptComparison}. ${levelClause} ${locClause}`.trim(),
    });
  }

  if (otYes && otNo) {
    const otGap = otYes.attritionRate - otNo.attritionRate;
    const otRatio = otNo.attritionRate > 0 ? otYes.attritionRate / otNo.attritionRate : 0;
    const comparisonNote =
      otGap > 0
        ? `+${fmt1(otGap)} pp higher among overtime staff${otRatio > 0 ? ` (${otRatio.toFixed(1)}× rate)` : ''}`
        : otGap < 0
        ? `${fmt1(otGap)} pp vs. non-overtime staff in this slice`
        : 'Identical attrition rate across overtime status';
    const otDetail =
      otGap > 0
        ? `Overtime is strongly associated with elevated turnover: ${otYes.exits} of ${otYes.headcount} employees logging Overtime = Yes exited (${fmt1(otYes.attritionRate)}%), compared with ${otNo.exits} of ${otNo.headcount} among Overtime = No (${fmt1(otNo.attritionRate)}%). While this reflects a clear statistical association rather than proven causation, workload pressure aligns closely with higher exits.`
        : `Within this filtered slice, ${otYes.exits} of ${otYes.headcount} employees logging Overtime = Yes exited (${fmt1(otYes.attritionRate)}%), compared with ${otNo.exits} of ${otNo.headcount} among Overtime = No (${fmt1(otNo.attritionRate)}%).`;

    insightPoints.push({
      title: 'Overtime Workload Association',
      metricHighlight: `${fmt1(otYes.attritionRate)}% vs. ${fmt1(otNo.attritionRate)}%`,
      comparisonNote,
      detail: otDetail,
    });
  } else if (otYes || otNo) {
    const activeOt = otYes ?? otNo!;
    insightPoints.push({
      title: 'Overtime Cohort Snapshot',
      metricHighlight: `${fmt1(activeOt.attritionRate)}% (${activeOt.exits}/${activeOt.headcount})`,
      comparisonNote: `Overtime = ${activeOt.label} filtered view`,
      detail: `Within the selected Overtime = ${activeOt.label} cohort, ${activeOt.exits} of ${activeOt.headcount} employees separated (${fmt1(activeOt.attritionRate)}%). Clear the Overtime filter to compare directly against the opposite overtime group.`,
    });
  }

  if ((satLow.headcount > 0 && satRest.headcount > 0) || (wlbLow.headcount > 0 && wlbRest.headcount > 0)) {
    const satText =
      satLow.headcount > 0 && satRest.headcount > 0
        ? `Job Satisfaction Ratings 1–2 show ${fmt1(satLow.rate)}% attrition (${satLow.exits}/${satLow.headcount}) versus ${fmt1(satRest.rate)}% (${satRest.exits}/${satRest.headcount}) for Ratings 3–5.`
        : '';
    const wlbText =
      wlbLow.headcount > 0 && wlbRest.headcount > 0
        ? `Work-Life Balance Ratings 1–2 exited at ${fmt1(wlbLow.rate)}% (${wlbLow.exits}/${wlbLow.headcount}) compared with ${fmt1(wlbRest.rate)}% (${wlbRest.exits}/${wlbRest.headcount}) for Ratings 3–5.`
        : '';
    const mgrText =
      mgrLow.headcount > 0 && mgrHigh.headcount > 0
        ? `Manager Ratings of 1–2 experienced ${fmt1(mgrLow.rate)}% attrition (${mgrLow.exits}/${mgrLow.headcount}) versus ${fmt1(mgrHigh.rate)}% (${mgrHigh.exits}/${mgrHigh.headcount}) for Ratings 4–5.`
        : '';

    const primaryRate = satLow.headcount > 0 ? satLow.rate : wlbLow.rate;
    const compareRate = satRest.headcount > 0 ? satRest.rate : wlbRest.rate;

    insightPoints.push({
      title: 'Job Satisfaction, Work-Life Balance & Manager Ratings',
      metricHighlight: `${fmt1(primaryRate)}% vs. ${fmt1(compareRate)}%`,
      comparisonNote: `Low scores (1–2) vs. mid/high scores (3–5)`,
      detail: `${satText} ${wlbText} ${mgrText} These patterns indicate observable group associations and do not establish single-factor causation.`.trim(),
    });
  }

  if (highPerformer.totalHighPerformers > 0) {
    const ctcDiff = salaryComparison.overallStayedAvg - salaryComparison.overallLeftAvg;
    const stdHeadcount = kpis.totalHeadcount - highPerformer.totalHighPerformers;
    const stdExits = kpis.totalExits - highPerformer.exitedHighPerformers;
    const stdRate = pct(stdExits, stdHeadcount);
    const ctcClause =
      kpis.totalExits > 0 && kpis.totalActive > 0
        ? ` Across the scope, leavers earned ₹${salaryComparison.overallLeftAvg.toFixed(2)}L average CTC compared with ₹${salaryComparison.overallStayedAvg.toFixed(2)}L among retained employees (a ₹${Math.abs(ctcDiff).toFixed(2)}L gap).`
        : '';

    insightPoints.push({
      title: 'High Performer Retention & Compensation Context',
      metricHighlight: `${highPerformer.exitedHighPerformers} exits (${fmt1(highPerformer.highPerformerAttritionRate)}%)`,
      comparisonNote:
        highPerformer.exitedHighPerformers > 0
          ? `${fmt1(highPerformer.shareOfAllExits)}% of all exits · Avg tenure ${fmt1(highPerformer.avgTenureLeavers)} yrs`
          : `${highPerformer.totalHighPerformers} Rating 4–5 staff · 0 HP exits`,
      detail: `High performers (Performance_Rating 4 or 5) are leaving at ${fmt1(highPerformer.highPerformerAttritionRate)}% (${highPerformer.exitedHighPerformers} of ${highPerformer.totalHighPerformers} employees)${stdHeadcount > 0 ? `—comparable to ${fmt1(stdRate)}% among Ratings 1–3 (${stdExits}/${stdHeadcount})` : ''}${highPerformer.exitedHighPerformers > 0 ? `—and account for ${fmt1(highPerformer.shareOfAllExits)}% of all organizational exits with ${fmt1(highPerformer.avgTenureLeavers)} years average tenure` : ''}.${ctcClause}`,
    });
  }

  if (kpis.totalExits > 0) {
    let reasonDetail = `${kpis.totalExits} exits occurred in this slice, though none carry a recorded Exit_Reason.`;
    let reasonMetric = 'No recorded reasons';
    let reasonCompare = `${kpis.missingExitReasonCount} unrecorded`;

    if (topReason) {
      if (tiedTopReasons.length > 1) {
        const tiedNames = tiedTopReasons.map((r) => `"${r.reason}"`).join(' and ');
        const combinedPct = tiedTopReasons.reduce((s, r) => s + r.shareOfRecorded, 0);
        reasonMetric = `${tiedTopReasons.map((r) => r.reason).join(' & ')} (${fmt1(topReason.shareOfRecorded)}% each)`;
        reasonCompare = `${topReason.count} exits each · ${fmt1(combinedPct)}% combined share`;
        reasonDetail = `Across ${kpis.recordedExitReasonCount} exits with recorded reasons (excluding ${kpis.missingExitReasonCount} blank records), ${tiedNames} are tied as the most frequent drivers (${topReason.count} exits, ${fmt1(topReason.shareOfRecorded)}% each)${nextDistinctReason ? `, closely followed by "${nextDistinctReason.reason}" (${nextDistinctReason.count} exits, ${fmt1(nextDistinctReason.shareOfRecorded)}%)` : ''}.`;
      } else {
        reasonMetric = `${topReason.reason}: ${fmt1(topReason.shareOfRecorded)}% (${topReason.count})`;
        reasonCompare = `${kpis.recordedExitReasonCount} exits with recorded Exit_Reason`;
        reasonDetail = `Across ${kpis.recordedExitReasonCount} exits with recorded reasons, "${topReason.reason}" is the leading driver (${topReason.count} exits, ${fmt1(topReason.shareOfRecorded)}%)${nextDistinctReason ? `, followed by "${nextDistinctReason.reason}" (${nextDistinctReason.count} exits, ${fmt1(nextDistinctReason.shareOfRecorded)}%)` : ''}.`;
      }
    }

    insightPoints.push({
      title: 'Most Frequently Recorded Exit Reasons',
      metricHighlight: reasonMetric,
      comparisonNote: reasonCompare,
      detail: reasonDetail,
    });
  }

  // PART 3: ACTION – Three prioritized HR actions strictly supported by actual findings
  const actions: RecommendedAction[] = [];

  if (kpis.totalExits === 0) {
    actions.push({
      id: 'action-1',
      rank: 1,
      priority: 'Medium',
      title: 'Sustain Retention Pulse & Proactive Stay-Interviews',
      businessProblem: `While zero exits occurred among the ${kpis.totalHeadcount.toLocaleString()} employees in this filtered cohort, proactive monitoring is needed to prevent future voluntary turnover.`,
      identifiedPattern: `0 exits recorded across ${kpis.totalHeadcount.toLocaleString()} employees during ${reportingPeriod}; retained staff average ${fmt1(kpis.avgTenureStayers)} years of tenure.`,
      proposedAction: 'Maintain quarterly manager check-ins, workload reviews, and career development conversations to preserve stability.',
      businessImportance: 'Preventive retention sustains delivery momentum and avoids sudden replacement gaps.',
      kpi: 'Annualized Cohort Attrition Rate & Engagement Pulse Score',
      target: 'Maintain cohort attrition below 10%',
      owner: 'HR Business Partners & Team Managers',
      timeline: 'Next 2 Quarters (6 Months)',
      affectedCohort: `${kpis.totalHeadcount.toLocaleString()} Active Employees in Scope`,
    });
  } else {
    const overtimeGap = otYes && otNo ? otYes.attritionRate - otNo.attritionRate : 0;
    const hasOvertimeSignal =
      (otYes && otNo && overtimeGap > 3) || (otYes && otYes.exits > 0 && !otNo);
    const hasManagerSignal =
      (mgrLow.headcount > 0 && mgrLow.rate > (mgrHigh.rate || kpis.overallAttritionRate)) ||
      exitReasons.some((r) => r.reason.toLowerCase().includes('manager'));
    const hasCompOrHpSignal =
      highPerformer.exitedHighPerformers > 0 ||
      salaryComparison.overallStayedAvg - salaryComparison.overallLeftAvg > 0.5 ||
      exitReasons.some((r) => r.reason.toLowerCase().includes('pay'));
    const hasCareerOrTenureSignal =
      (topPromo && (promo5Plus?.attritionRate ?? 0) > kpis.overallAttritionRate) ||
      (topTenure && topTenure.attritionRate > kpis.overallAttritionRate) ||
      exitReasons.some((r) => r.reason.toLowerCase().includes('career'));

    const candidateActions: Omit<RecommendedAction, 'id' | 'rank'>[] = [];

    if (hasOvertimeSignal || (wlbLow.headcount > 0 && wlbLow.rate > wlbRest.rate)) {
      const targetDeptLabel = topDept?.label ?? 'Priority Teams';
      const deptRate = topDept?.attritionRate ?? kpis.overallAttritionRate;
      const dropMin = Math.max(1, Math.min(4, Math.floor(deptRate * 0.2)));
      const dropMax = Math.max(dropMin + 1, Math.min(6, Math.ceil(deptRate * 0.3)));
      candidateActions.push({
        priority: 'High',
        title: `Workload & Overtime Review in ${targetDeptLabel}`,
        businessProblem: `Elevated voluntary departures and workload strain are concentrated in high-turnover units (${targetDeptLabel}) and among employees logging overtime.`,
        identifiedPattern: `${topDept ? `${topDept.label} shows ${fmt1(topDept.attritionRate)}% attrition (${topDept.exits}/${topDept.headcount})` : 'Concentrated departmental exits'}${otYes && otNo ? `; Overtime = Yes exits at ${fmt1(otYes.attritionRate)}% (${otYes.exits}/${otYes.headcount}) vs. ${fmt1(otNo.attritionRate)}% for Overtime = No` : ''}${wlbLow.headcount > 0 && wlbRest.headcount > 0 ? `; Work-Life Balance ratings 1–2 show ${fmt1(wlbLow.rate)}% attrition vs. ${fmt1(wlbRest.rate)}% for ratings 3–5` : ''}.`,
        proposedAction: `Conduct a shift-capacity and workload audit in ${targetDeptLabel}, cap consecutive overtime weeks through cross-training or relief staffing, and offer compensatory time-off during peak cycles.`,
        businessImportance: `Addressing sustained overtime pressure reduces preventable exits in customer-facing and revenue-critical operations, avoiding recurring hiring and ramp-up delays.`,
        kpi: `Overtime Cohort Attrition Rate & ${targetDeptLabel} Attrition Rate`,
        target: `Reduce ${targetDeptLabel} attrition by ${dropMin}–${dropMax} pp and narrow the overtime vs. non-overtime gap by 35%`,
        owner: 'HR Business Partners & Department Heads',
        timeline: 'Q1–Q2 (6-Month Measurement Window)',
        affectedCohort: `${topDept ? `${topDept.label} (${topDept.headcount} staff)` : 'High-risk teams'}${otYes ? ` · Overtime = Yes (${otYes.headcount} staff)` : ''}`,
      });
    }

    if (hasCompOrHpSignal) {
      const payReason = exitReasons.find((r) => r.reason.toLowerCase().includes('pay'));
      const hasHpExits = highPerformer.exitedHighPerformers > 0;
      const hpTarget = Math.max(
        3,
        Number((highPerformer.highPerformerAttritionRate * 0.72).toFixed(1))
      );
      const overallTarget = Math.max(
        3,
        Number((kpis.overallAttritionRate * 0.75).toFixed(1))
      );
      candidateActions.push({
        priority: 'High',
        title: hasHpExits
          ? 'Compensation Benchmarking & High-Performer Retention Plan'
          : 'Compensation Benchmarking & Pay-Band Review',
        businessProblem: hasHpExits
          ? `Proven High Performers (Ratings 4–5) are leaving while recorded compensation gaps and pay-related exit citations signal market competitiveness risk.`
          : `Observed compensation gaps between retained staff and leavers, alongside pay-related exit citations, indicate market pay competitiveness risk.`,
        identifiedPattern: `${hasHpExits ? `${highPerformer.exitedHighPerformers} High Performers exited (${fmt1(highPerformer.highPerformerAttritionRate)}% rate, ${fmt1(highPerformer.shareOfAllExits)}% of all exits, avg tenure ${fmt1(highPerformer.avgTenureLeavers)} yrs); ` : ''}leavers averaged ₹${salaryComparison.overallLeftAvg.toFixed(2)}L CTC vs. ₹${salaryComparison.overallStayedAvg.toFixed(2)}L for stayers${payReason ? `; "${payReason.reason}" accounts for ${payReason.count} exits (${fmt1(payReason.shareOfRecorded)}% of recorded reasons)` : ''}.`,
        proposedAction: `Run external CTC benchmarking across ${topDept?.label ?? 'high-exit departments'} and ${topLevel?.label ?? 'critical bands'}, align merit budgets toward ${hasHpExits ? 'Rating 4–5 retention adjustments' : 'lagging compensation bands'}, and establish annual career-stay plans for key contributors.`,
        businessImportance: `Targeted compensation alignment protects productivity, mentorship capacity, and succession readiness while preventing avoidable replacement hiring costs.`,
        kpi: hasHpExits
          ? 'High Performer (Rating 4–5) Attrition Rate & Market Pay Compa-Ratio'
          : 'Voluntary Pay-Cited Attrition Rate & Market Pay Compa-Ratio',
        target: hasHpExits
          ? `Lower High Performer attrition from ${fmt1(highPerformer.highPerformerAttritionRate)}% to below ${hpTarget}%`
          : `Bring scoped attrition from ${fmt1(kpis.overallAttritionRate)}% toward ${overallTarget}% and align lagging bands to median`,
        owner: 'Total Rewards, Talent Management & BU Leaders',
        timeline: 'Q2–Q4 (12-Month Compensation & Review Cycle)',
        affectedCohort: hasHpExits
          ? `${highPerformer.totalHighPerformers} High Performers · ${topLevel ? `${topLevel.label} (${topLevel.headcount} staff)` : 'Key bands'}`
          : `${topLevel ? `${topLevel.label} (${topLevel.headcount} staff)` : `${kpis.totalHeadcount} employees in scope`}`,
      });
    }

    if (hasManagerSignal) {
      const mgrReason = exitReasons.find((r) => r.reason.toLowerCase().includes('manager'));
      candidateActions.push({
        priority: candidateActions.length < 2 ? 'High' : 'Medium',
        title: 'Manager Development, Feedback & Stay-Interview Program',
        businessProblem: `Lower manager ratings and satisfaction scores coincide with substantially higher attrition, with manager relationship issues ranking among top cited exit drivers.`,
        identifiedPattern: `${mgrLow.headcount > 0 && mgrHigh.headcount > 0 ? `Manager Ratings 1–2 record ${fmt1(mgrLow.rate)}% attrition (${mgrLow.exits}/${mgrLow.headcount}) vs. ${fmt1(mgrHigh.rate)}% (${mgrHigh.exits}/${mgrHigh.headcount}) for Ratings 4–5` : 'Lower manager scores align with higher turnover'}${satLow.headcount > 0 && satRest.headcount > 0 ? `; Job Satisfaction 1–2 shows ${fmt1(satLow.rate)}% vs. ${fmt1(satRest.rate)}%` : ''}${mgrReason ? `; "${mgrReason.reason}" is cited in ${mgrReason.count} exits (${fmt1(mgrReason.shareOfRecorded)}% of recorded reasons)` : ''}.`,
        proposedAction: `Deliver practical coaching and upward feedback reviews for people managers in elevated-attrition units, standardize structured 1-on-1 feedback cadences, and institute quarterly stay-interviews.`,
        businessImportance: `Strengthening frontline manager capability improves daily employee engagement and retention across all hubs without adding permanent fixed payroll expense.`,
        kpi: 'Low Manager-Rating Share (1–2), Avg Job Satisfaction & Stay-Interview Completion',
        target: `Reach 90%+ stay-interview coverage in target teams and lift average Manager & Satisfaction ratings by +0.4 points`,
        owner: 'Learning & Development & People Operations',
        timeline: 'Q2–Q4 (2 Review Cycles / 9 Months)',
        affectedCohort: `${kpis.totalActive.toLocaleString()} Active Staff across ${byLocation.length} Hub(s)`,
      });
    }

    if (hasCareerOrTenureSignal && candidateActions.length < 3) {
      const careerReason = exitReasons.find((r) => r.reason.toLowerCase().includes('career'));
      const tenureDrop = topTenure
        ? Math.max(1, Math.min(5, Math.round(topTenure.attritionRate * 0.2)))
        : 3;
      candidateActions.push({
        priority: 'Medium',
        title: 'Career Development, Onboarding & Promotion Transparency',
        businessProblem: `Early-tenure hires and employees awaiting role progression over extended periods show elevated separation rates.`,
        identifiedPattern: `${topTenure ? `${topTenure.label} tenure cohort records ${fmt1(topTenure.attritionRate)}% attrition (${topTenure.exits}/${topTenure.headcount})` : 'Tenure-linked exits'}${promo5Plus ? `; 5+ yrs promotion gap shows ${fmt1(promo5Plus.attritionRate)}% (${promo5Plus.exits}/${promo5Plus.headcount})` : ''}${careerReason ? `; "${careerReason.reason}" represents ${careerReason.count} exits (${fmt1(careerReason.shareOfRecorded)}%)` : ''}.`,
        proposedAction: `Publish clear competency and promotion rubrics at 2+ and 5+ year milestones, introduce structured 30/60/90-day onboarding check-ins, and expand targeted upskilling for low-training cohorts.`,
        businessImportance: `Clear internal mobility reduces early attrition waste and retains institutional experience before employees seek advancement externally.`,
        kpi: 'Early-Tenure (<1 yr) Attrition Rate & Internal Mobility / Promotion Rate',
        target: `Reduce peak-tenure attrition by ${tenureDrop} pp and complete documented career plans for 85%+ of staff with 3+ years since promotion`,
        owner: 'Talent Development & HR Business Partners',
        timeline: 'Q2–Q4 (9-Month Rollout)',
        affectedCohort: `${topLevel ? `${topLevel.label} cohort` : 'Early-tenure & mid-tenure employees'}`,
      });
    }

    // Ensure 3 distinct, evidence-grounded actions even on narrow filtered subsets
    if (candidateActions.length < 3) {
      const locDropMin = topLoc ? Math.max(1, Math.min(3, Math.floor(topLoc.attritionRate * 0.15))) : 2;
      const locDropMax = topLoc ? Math.max(locDropMin + 1, Math.min(5, Math.ceil(topLoc.attritionRate * 0.25))) : 4;
      candidateActions.push({
        priority: 'Medium',
        title: `Retention Monitoring & Engagement Initiatives in ${topLoc?.label ?? 'Active Locations'}`,
        businessProblem: `Sustained turnover in ${topLoc?.label ?? 'priority hubs'} (${topLoc ? `${fmt1(topLoc.attritionRate)}%` : fmt1(kpis.overallAttritionRate) + '%'}) requires structured local retention tracking.`,
        identifiedPattern: `${topLoc ? `${topLoc.label} records ${topLoc.exits} exits out of ${topLoc.headcount} staff (${fmt1(topLoc.attritionRate)}%)` : `Overall scope shows ${kpis.totalExits} exits (${fmt1(kpis.overallAttritionRate)}%)`}, with ${fmt1(kpis.voluntaryShareOfExits)}% voluntary.`,
        proposedAction: `Establish monthly hub-level attrition scorecards, review hybrid/commute flexibility options, and run pulse feedback sessions in higher-exit locations.`,
        businessImportance: `Localized retention reviews ensure policies address site-specific friction rather than applying one-size-fits-all measures.`,
        kpi: `${topLoc?.label ?? 'Hub'} Voluntary Attrition Rate & Pulse Participation`,
        target: `Lower voluntary attrition by ${locDropMin}–${locDropMax} percentage points in priority hubs`,
        owner: 'Regional HR Leads & Site Heads',
        timeline: 'Next 2 Quarters (6 Months)',
        affectedCohort: `${topLoc ? `${topLoc.label} (${topLoc.headcount} employees)` : `${kpis.totalHeadcount} employees`}`,
      });
    }

    if (candidateActions.length < 3) {
      candidateActions.push({
        priority: 'Medium',
        title: 'Structured Stay-Interviews & Exit Governance',
        businessProblem: `With ${kpis.totalExits} exits (${fmt1(kpis.overallAttritionRate)}% rate) in the active scope, ongoing exit tracking and proactive stay-interviews are needed to sustain retention.`,
        identifiedPattern: `Scoped exits include ${kpis.voluntaryExits} voluntary and ${kpis.involuntaryExits} involuntary separations across ${byDepartment.length} department(s), with leavers averaging ${fmt1(kpis.avgTenureLeavers)} years tenure.`,
        proposedAction: `Institute quarterly stay-interviews for active employees and standardize structured exit-interview categorization across HR Business Partners.`,
        businessImportance: `Consistent exit intelligence and early feedback loops surface emerging retention risks before voluntary resignations materialize.`,
        kpi: 'Stay-Interview Completion & Exit_Reason Data Completeness',
        target: `Achieve 95%+ exit-reason completeness and quarterly stay-interview coverage across ${kpis.totalActive.toLocaleString()} active staff`,
        owner: 'HR Operations & People Analytics',
        timeline: 'Next 2 Quarters (6 Months)',
        affectedCohort: `${kpis.totalActive.toLocaleString()} Retained Employees in Scope`,
      });
    }

    if (candidateActions.length < 3) {
      candidateActions.push({
        priority: 'Medium',
        title: `Role Progression & Training Access in ${topLevel?.label ?? 'Priority Bands'}`,
        businessProblem: `Ensuring consistent learning access and role growth prevents stagnation across active cohorts.`,
        identifiedPattern: `Active employees completed ${kpis.avgTrainingStayed.toFixed(1)} average training hours vs. ${kpis.avgTrainingLeft.toFixed(1)} hours among leavers in the active slice.`,
        proposedAction: `Set quarterly learning-hour targets and manager-guided development plans for employees in ${topLevel?.label ?? 'key job bands'}.`,
        businessImportance: `Targeted skill development strengthens internal bench depth and employee commitment over time.`,
        kpi: 'Average Annual Training Hours & Internal Retention Rate',
        target: `Ensure 85%+ of staff complete 25+ annual training hours`,
        owner: 'Learning & Development & Department Managers',
        timeline: 'Q2–Q4 (9 Months)',
        affectedCohort: `${topLevel ? `${topLevel.label} (${topLevel.headcount} staff)` : `${kpis.totalHeadcount} staff`}`,
      });
    }

    candidateActions.slice(0, 3).forEach((item, idx) => {
      actions.push({
        id: `action-${idx + 1}`,
        rank: idx + 1,
        ...item,
      });
    });
  }

  return {
    contextHeadline,
    contextParagraphs,
    insightPoints,
    actions,
  };
}

export function computeFullAnalytics(
  records: EmployeeRecord[],
  reportingPeriod: string
): FullAnalytics {
  const kpis = computeKpis(records);
  const byDepartment = buildGroupStats(records, (r) => r.Department, 'rate_desc');
  const byJobLevel = buildGroupStats(records, (r) => r.Job_Level, 'rate_desc');
  const byLocation = buildGroupStats(records, (r) => r.Location, 'rate_desc');
  const byWorkMode = buildGroupStats(records, (r) => r.Work_Mode, 'rate_desc');
  const byOvertime = buildGroupStats(records, (r) => r.Overtime, 'rate_desc');

  const ratingOrder = ['1', '2', '3', '4', '5'];
  const byJobSatisfaction = buildGroupStats(
    records.filter((r) => r.Job_Satisfaction >= 1 && r.Job_Satisfaction <= 5),
    (r) => String(Math.round(r.Job_Satisfaction)),
    'custom_order',
    ratingOrder
  );
  const byWorkLifeBalance = buildGroupStats(
    records.filter((r) => r.Work_Life_Balance >= 1 && r.Work_Life_Balance <= 5),
    (r) => String(Math.round(r.Work_Life_Balance)),
    'custom_order',
    ratingOrder
  );
  const byManagerRating = buildGroupStats(
    records.filter((r) => r.Manager_Rating >= 1 && r.Manager_Rating <= 5),
    (r) => String(Math.round(r.Manager_Rating)),
    'custom_order',
    ratingOrder
  );
  const byPerformanceRating = buildGroupStats(
    records.filter((r) => r.Performance_Rating >= 1 && r.Performance_Rating <= 5),
    (r) => String(Math.round(r.Performance_Rating)),
    'custom_order',
    ratingOrder
  );

  const byTenureBucket = buildGroupStats(
    records,
    (r) => tenureBucketLabel(r.Tenure_Years),
    'custom_order',
    ['< 1 yr', '1–2 yrs', '2–4 yrs', '4–6 yrs', '6+ yrs']
  );

  const byPromotionGapBucket = buildGroupStats(
    records,
    (r) => promotionGapBucketLabel(r.Years_Since_Promotion),
    'custom_order',
    ['0 yrs', '1 yr', '2 yrs', '3–4 yrs', '5+ yrs']
  );

  const byTrainingBucket = buildGroupStats(
    records,
    (r) => trainingBucketLabel(r.Training_Hours),
    'custom_order',
    ['< 15 hrs', '15–24 hrs', '25–34 hrs', '35+ hrs']
  );

  const salaryComparison = computeSalaryComparison(records);
  const experienceComparison = computeExperienceComparison(
    records,
    byOvertime,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    byTenureBucket,
    byPromotionGapBucket,
    byTrainingBucket
  );
  const exitReasons = computeExitReasons(records);
  const monthlyExits = computeMonthlyExits(records);
  const highPerformer = computeHighPerformerSummary(records, kpis.totalExits);

  const story = generateStory(
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    byOvertime,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    byTenureBucket,
    byPromotionGapBucket,
    salaryComparison,
    exitReasons,
    highPerformer,
    reportingPeriod
  );

  return {
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    byWorkMode,
    byOvertime,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    byPerformanceRating,
    byTenureBucket,
    byPromotionGapBucket,
    byTrainingBucket,
    salaryComparison,
    experienceComparison,
    exitReasons,
    monthlyExits,
    highPerformer,
    story,
  };
}
