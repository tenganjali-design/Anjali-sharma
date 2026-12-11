import React, { useMemo } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  Building2,
  Clock,
  Flame,
  IndianRupee,
  Layers,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { FullAnalytics } from '../../types/hr';
import {
  buildGroupedComparisonConfig,
  buildGroupRateBarConfig,
  buildSalaryComparisonConfig,
} from '../../utils/chartConfigs';
import {
  buildOvertimeTakeaway,
  buildPromoTakeaway,
  buildSalaryTakeaway,
  buildTenureTakeaway,
} from '../../utils/takeaways';
import { ChartCard } from '../ChartCard';
import { GroupBreakdownTable } from '../GroupBreakdownTable';
import { KpiCard } from '../KpiCard';

export const DepartmentAnalysisSection: React.FC<{ analytics: FullAnalytics }> = ({
  analytics,
}) => {
  const { byDepartment, kpis } = analytics;
  const chartConfig = useMemo(
    () =>
      buildGroupRateBarConfig(
        byDepartment,
        false,
        kpis.overallAttritionRate,
        'Attrition Rate (%)'
      ),
    [byDepartment, kpis.overallAttritionRate]
  );

  const highest = byDepartment[0];
  const lowest = byDepartment[byDepartment.length - 1];

  const deptTakeaway = useMemo(() => {
    if (!highest) return undefined;
    if (!lowest || byDepartment.length === 1) {
      return `${highest.label} posts a ${highest.attritionRate.toFixed(1)}% attrition rate (${highest.exits} exits across ${highest.headcount} employees).`;
    }
    const spread = highest.attritionRate - lowest.attritionRate;
    return `${highest.label} (${highest.attritionRate.toFixed(1)}%, ${highest.exits} exits) runs ${(highest.attritionRate - kpis.overallAttritionRate).toFixed(1)} pp above the ${kpis.overallAttritionRate.toFixed(1)}% org average and ${spread.toFixed(1)} pp above ${lowest.label} (${lowest.attritionRate.toFixed(1)}%).`;
  }, [byDepartment.length, highest, lowest, kpis.overallAttritionRate]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
          03. Department Analysis
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Department-level attrition rates, voluntary vs. involuntary mix, compensation, and high performer exits
        </p>
      </div>

      {highest && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <KpiCard
            label="Highest Attrition Department"
            value={highest.label}
            detail={`${highest.attritionRate.toFixed(1)}% (${highest.exits} of ${highest.headcount} staff)`}
            icon={Building2}
            tone="crimson"
          />
          <KpiCard
            label="Lowest Attrition Department"
            value={lowest ? lowest.label : '—'}
            detail={
              lowest
                ? `${lowest.attritionRate.toFixed(1)}% (${lowest.exits} of ${lowest.headcount} staff)`
                : '—'
            }
            icon={ShieldCheck}
            tone="teal"
          />
          <KpiCard
            label="Spread Across Departments"
            value={
              lowest
                ? `${(highest.attritionRate - lowest.attritionRate).toFixed(1)} pp`
                : '0.0 pp'
            }
            detail="Percentage-point gap between highest and lowest"
            icon={ArrowUpDown}
          />
        </div>
      )}

      <ChartCard
        title="Department-wise Attrition Rate"
        subtitle="Sorted from highest to lowest attrition rate relative to the organizational average"
        config={chartConfig}
        heightClass="h-84"
        isEmpty={byDepartment.length === 0}
        takeaway={deptTakeaway}
      />

      <GroupBreakdownTable
        title="Department Breakdown"
        dimensionLabel="Department"
        rows={byDepartment}
        orgAvgRate={kpis.overallAttritionRate}
      />
    </div>
  );
};

export const JobLevelAnalysisSection: React.FC<{ analytics: FullAnalytics }> = ({
  analytics,
}) => {
  const { byJobLevel, kpis } = analytics;
  const chartConfig = useMemo(
    () =>
      buildGroupRateBarConfig(
        byJobLevel,
        true,
        kpis.overallAttritionRate,
        'Attrition Rate (%)'
      ),
    [byJobLevel, kpis.overallAttritionRate]
  );

  const topBand = byJobLevel[0];
  const lowBand = byJobLevel[byJobLevel.length - 1];

  const jobLevelTakeaway = useMemo(() => {
    if (!topBand) return undefined;
    if (!lowBand || byJobLevel.length === 1) {
      return `${topBand.label} records a ${topBand.attritionRate.toFixed(1)}% attrition rate (${topBand.exits} exits out of ${topBand.headcount}).`;
    }
    const gap = topBand.attritionRate - lowBand.attritionRate;
    return `Turnover is highest in ${topBand.label} (${topBand.attritionRate.toFixed(1)}%, ${topBand.exits} exits) and declines to ${lowBand.attritionRate.toFixed(1)}% in ${lowBand.label}—a ${gap.toFixed(1)} pp hierarchy spread.`;
  }, [byJobLevel.length, topBand, lowBand]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
          04. Job Level Analysis
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Attrition distribution across hierarchy bands and promotion wait times
        </p>
      </div>

      {topBand && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <KpiCard
            label="Highest Attrition Band"
            value={topBand.label}
            detail={`${topBand.attritionRate.toFixed(1)}% (${topBand.exits} of ${topBand.headcount} staff)`}
            icon={Layers}
            tone="crimson"
          />
          <KpiCard
            label="Lowest Attrition Band"
            value={lowBand ? lowBand.label : '—'}
            detail={
              lowBand
                ? `${lowBand.attritionRate.toFixed(1)}% (${lowBand.exits} of ${lowBand.headcount} staff)`
                : '—'
            }
            icon={ShieldCheck}
            tone="teal"
          />
          <KpiCard
            label="Job Levels in Scope"
            value={String(byJobLevel.length)}
            detail="Hierarchy bands represented in filtered cohort"
            icon={Building2}
            tone="navy"
          />
        </div>
      )}

      <ChartCard
        title="Job-Level Attrition Rate"
        subtitle="Horizontal comparison across Job_Level bands vs. organizational benchmark"
        config={chartConfig}
        heightClass="h-84"
        isEmpty={byJobLevel.length === 0}
        takeaway={jobLevelTakeaway}
      />

      <GroupBreakdownTable
        title="Job Level Breakdown"
        dimensionLabel="Job Level"
        rows={byJobLevel}
        orgAvgRate={kpis.overallAttritionRate}
      />
    </div>
  );
};

export const LocationAnalysisSection: React.FC<{ analytics: FullAnalytics }> = ({
  analytics,
}) => {
  const { byLocation, byWorkMode, kpis } = analytics;

  const locationConfig = useMemo(
    () =>
      buildGroupRateBarConfig(
        byLocation,
        false,
        kpis.overallAttritionRate,
        'Attrition Rate (%)'
      ),
    [byLocation, kpis.overallAttritionRate]
  );
  const workModeConfig = useMemo(
    () =>
      buildGroupRateBarConfig(
        byWorkMode,
        false,
        kpis.overallAttritionRate,
        'Attrition Rate (%)'
      ),
    [byWorkMode, kpis.overallAttritionRate]
  );

  const locationTakeaway = useMemo(() => {
    if (byLocation.length === 0) return undefined;
    const top = byLocation[0];
    const bottom = byLocation[byLocation.length - 1];
    if (byLocation.length === 1) {
      return `${top.label} reports a ${top.attritionRate.toFixed(1)}% attrition rate (${top.exits} exits out of ${top.headcount} employees).`;
    }
    return `${top.label} (${top.attritionRate.toFixed(1)}%, ${top.exits} exits) and ${byLocation[1]?.label ?? top.label} lead regional attrition, standing ${(top.attritionRate - bottom.attritionRate).toFixed(1)} pp above ${bottom.label} (${bottom.attritionRate.toFixed(1)}%).`;
  }, [byLocation]);

  const workModeTakeaway = useMemo(() => {
    if (byWorkMode.length === 0) return undefined;
    const top = byWorkMode[0];
    const bottom = byWorkMode[byWorkMode.length - 1];
    if (byWorkMode.length === 1) {
      return `${top.label} staff exhibit a ${top.attritionRate.toFixed(1)}% attrition rate (${top.exits} exits).`;
    }
    return `${top.label} arrangements show the highest attrition at ${top.attritionRate.toFixed(1)}% (${top.exits} exits), compared to ${bottom.attritionRate.toFixed(1)}% for ${bottom.label} employees.`;
  }, [byWorkMode]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
          05. Location & Work Mode Analysis
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Geographic turnover concentration, work mode patterns, and commute duration comparison
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <KpiCard
          label="Avg Commute (Retained)"
          value={`${kpis.avgCommuteStayed.toFixed(0)} min`}
          detail="Mean Commute_Minutes among active staff"
          icon={Clock}
          tone="teal"
        />
        <KpiCard
          label="Avg Commute (Leavers)"
          value={kpis.totalExits > 0 ? `${kpis.avgCommuteLeft.toFixed(0)} min` : '—'}
          detail="Mean Commute_Minutes among exited staff"
          icon={Clock}
          tone={
            kpis.avgCommuteLeft - kpis.avgCommuteStayed >= 5 ? 'amber' : 'default'
          }
        />
        <KpiCard
          label="Locations in Scope"
          value={String(byLocation.length)}
          detail={`${byWorkMode.length} work mode arrangement(s)`}
          icon={MapPin}
          tone="navy"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Location-wise Attrition Rate"
          subtitle="Attrition rate across office hubs vs. organizational average"
          config={locationConfig}
          heightClass="h-80"
          isEmpty={byLocation.length === 0}
          takeaway={locationTakeaway}
        />
        <ChartCard
          title="Work Mode vs. Attrition Rate"
          subtitle="Comparison across Office, Hybrid, and Remote arrangements"
          config={workModeConfig}
          heightClass="h-80"
          isEmpty={byWorkMode.length === 0}
          takeaway={workModeTakeaway}
        />
      </div>

      <GroupBreakdownTable
        title="Location Breakdown"
        dimensionLabel="Location"
        rows={byLocation}
        orgAvgRate={kpis.overallAttritionRate}
      />
    </div>
  );
};

export const EmployeeExperienceSection: React.FC<{ analytics: FullAnalytics }> = ({
  analytics,
}) => {
  const {
    byOvertime,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    byTenureBucket,
    byPromotionGapBucket,
    byTrainingBucket,
    salaryComparison,
    experienceComparison,
    kpis,
  } = analytics;

  const overtimeConfig = useMemo(
    () =>
      buildGroupedComparisonConfig(
        byOvertime,
        (s) => `Overtime: ${s.label}`,
        kpis.overallAttritionRate,
        'overtime'
      ),
    [byOvertime, kpis.overallAttritionRate]
  );
  const satConfig = useMemo(
    () =>
      buildGroupedComparisonConfig(
        byJobSatisfaction,
        (s) => `Rating ${s.label}`,
        kpis.overallAttritionRate,
        'rating'
      ),
    [byJobSatisfaction, kpis.overallAttritionRate]
  );
  const wlbConfig = useMemo(
    () =>
      buildGroupedComparisonConfig(
        byWorkLifeBalance,
        (s) => `Rating ${s.label}`,
        kpis.overallAttritionRate,
        'rating'
      ),
    [byWorkLifeBalance, kpis.overallAttritionRate]
  );
  const mgrConfig = useMemo(
    () =>
      buildGroupedComparisonConfig(
        byManagerRating,
        (s) => `Rating ${s.label}`,
        kpis.overallAttritionRate,
        'rating'
      ),
    [byManagerRating, kpis.overallAttritionRate]
  );
  const salaryConfig = useMemo(
    () => buildSalaryComparisonConfig(salaryComparison),
    [salaryComparison]
  );
  const tenureConfig = useMemo(
    () =>
      buildGroupedComparisonConfig(
        byTenureBucket,
        (s) => s.label,
        kpis.overallAttritionRate,
        'navy'
      ),
    [byTenureBucket, kpis.overallAttritionRate]
  );
  const promoConfig = useMemo(
    () =>
      buildGroupedComparisonConfig(
        byPromotionGapBucket,
        (s) => s.label,
        kpis.overallAttritionRate,
        'navy'
      ),
    [byPromotionGapBucket, kpis.overallAttritionRate]
  );
  const trainingConfig = useMemo(
    () =>
      buildGroupedComparisonConfig(
        byTrainingBucket,
        (s) => s.label,
        kpis.overallAttritionRate,
        'navy'
      ),
    [byTrainingBucket, kpis.overallAttritionRate]
  );

  const otYes = byOvertime.find((o) => o.label.toLowerCase() === 'yes');
  const otNo = byOvertime.find((o) => o.label.toLowerCase() === 'no');

  const computeBandRates = (stats: typeof byJobSatisfaction) => {
    const low = stats.filter((s) => Number(s.label) <= 2);
    const high = stats.filter((s) => Number(s.label) >= 3);
    const lowHead = low.reduce((sum, s) => sum + s.headcount, 0);
    const lowExits = low.reduce((sum, s) => sum + s.exits, 0);
    const highHead = high.reduce((sum, s) => sum + s.headcount, 0);
    const highExits = high.reduce((sum, s) => sum + s.exits, 0);
    return {
      lowRate: lowHead > 0 ? (lowExits / lowHead) * 100 : null,
      highRate: highHead > 0 ? (highExits / highHead) * 100 : null,
    };
  };

  const overtimeTakeaway = useMemo(
    () => buildOvertimeTakeaway(byOvertime),
    [byOvertime]
  );

  const satTakeaway = useMemo(() => {
    if (byJobSatisfaction.length === 0) return undefined;
    const { lowRate, highRate } = computeBandRates(byJobSatisfaction);
    if (lowRate !== null && highRate !== null) {
      return `Low job satisfaction (Ratings 1–2) shows ${lowRate.toFixed(1)}% attrition vs. ${highRate.toFixed(1)}% across Ratings 3–5—a ${(lowRate - highRate).toFixed(1)} pp retention difference.`;
    }
    const top = [...byJobSatisfaction].sort((a, b) => b.attritionRate - a.attritionRate)[0];
    return `Satisfaction Rating ${top.label} shows ${top.attritionRate.toFixed(1)}% attrition (${top.exits} exits out of ${top.headcount}).`;
  }, [byJobSatisfaction]);

  const wlbTakeaway = useMemo(() => {
    if (byWorkLifeBalance.length === 0) return undefined;
    const { lowRate, highRate } = computeBandRates(byWorkLifeBalance);
    if (lowRate !== null && highRate !== null) {
      return `Employees rating Work-Life Balance 1–2 leave at ${lowRate.toFixed(1)}% compared to ${highRate.toFixed(1)}% for Ratings 3–5.`;
    }
    const top = [...byWorkLifeBalance].sort((a, b) => b.attritionRate - a.attritionRate)[0];
    return `WLB Rating ${top.label} shows ${top.attritionRate.toFixed(1)}% attrition (${top.exits} exits out of ${top.headcount}).`;
  }, [byWorkLifeBalance]);

  const mgrTakeaway = useMemo(() => {
    if (byManagerRating.length === 0) return undefined;
    const { lowRate, highRate } = computeBandRates(byManagerRating);
    if (lowRate !== null && highRate !== null) {
      return `Manager Ratings 1–2 coincide with ${lowRate.toFixed(1)}% attrition vs. ${highRate.toFixed(1)}% for Ratings 3–5.`;
    }
    const top = [...byManagerRating].sort((a, b) => b.attritionRate - a.attritionRate)[0];
    return `Manager Rating ${top.label} records ${top.attritionRate.toFixed(1)}% attrition (${top.exits} exits out of ${top.headcount}).`;
  }, [byManagerRating]);

  const salaryTakeaway = useMemo(
    () => buildSalaryTakeaway(salaryComparison),
    [salaryComparison]
  );

  const tenureTakeaway = useMemo(
    () => buildTenureTakeaway(byTenureBucket),
    [byTenureBucket]
  );

  const promoTakeaway = useMemo(
    () => buildPromoTakeaway(byPromotionGapBucket),
    [byPromotionGapBucket]
  );

  const trainingTakeaway = useMemo(() => {
    if (byTrainingBucket.length === 0) return undefined;
    const sorted = [...byTrainingBucket].sort((a, b) => b.attritionRate - a.attritionRate);
    const peak = sorted[0];
    const lowest = sorted[sorted.length - 1];
    if (byTrainingBucket.length === 1) {
      return `Employees with ${peak.label} of annual training record ${peak.attritionRate.toFixed(1)}% attrition (${peak.exits} exits).`;
    }
    return `Employees completing ${peak.label} record ${peak.attritionRate.toFixed(1)}% attrition vs. ${lowest.attritionRate.toFixed(1)}% among those with ${lowest.label} of training.`;
  }, [byTrainingBucket]);

  const formatMetricVal = (val: number, unit: string, isPct?: boolean, hasData = true) => {
    if (!hasData) return '—';
    if (isPct) return `${val.toFixed(1)}%`;
    if (unit === '₹L') return `₹${val.toFixed(2)}L`;
    if (unit === '/ 5') return `${val.toFixed(2)} / 5`;
    if (unit === 'hrs') return `${val.toFixed(1)} hrs`;
    return `${val.toFixed(2)} ${unit}`;
  };

  const formatDiffVal = (diff: number, unit: string, isPct?: boolean, hasBoth = true) => {
    if (!hasBoth) return '—';
    const sign = diff > 0 ? '+' : diff < 0 ? '−' : '';
    const absVal = Math.abs(diff);
    if (isPct) return `${sign}${absVal.toFixed(1)} pp`;
    if (unit === '₹L') return `${sign}₹${absVal.toFixed(2)}L`;
    if (unit === '/ 5') return `${sign}${absVal.toFixed(2)}`;
    if (unit === 'hrs') return `${sign}${absVal.toFixed(1)} hrs`;
    return `${sign}${absVal.toFixed(2)} ${unit}`;
  };

  const otRow = experienceComparison.rows.find((r) => r.metricKey === 'Overtime');
  const ctcRow = experienceComparison.rows.find((r) => r.metricKey === 'Annual_CTC_Lakh');
  const satRow = experienceComparison.rows.find((r) => r.metricKey === 'Job_Satisfaction');
  const wlbRow = experienceComparison.rows.find((r) => r.metricKey === 'Work_Life_Balance');
  const mgrRow = experienceComparison.rows.find((r) => r.metricKey === 'Manager_Rating');
  const trainRow = experienceComparison.rows.find((r) => r.metricKey === 'Training_Hours');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
          06. Employee Experience Analysis
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Stayed vs. Left comparison across Job Satisfaction, Work-Life Balance, Manager Rating, Overtime, Annual CTC, Tenure, Promotion Gap, and Training Hours
        </p>
      </div>

      {/* 4 Experience Contrast KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          label="Overtime Attrition Gap"
          value={
            otYes && otNo
              ? `${(otYes.attritionRate - otNo.attritionRate).toFixed(1)} pp`
              : otYes
              ? `${otYes.attritionRate.toFixed(1)}%`
              : '—'
          }
          detail={
            otYes && otNo
              ? `OT Yes: ${otYes.attritionRate.toFixed(1)}% vs. OT No: ${otNo.attritionRate.toFixed(1)}%`
              : 'Filtered overtime scope'
          }
          icon={Flame}
          tone="crimson"
        />
        <KpiCard
          label="Overtime Share (Left vs. Stayed)"
          value={
            otRow && experienceComparison.leftCount > 0
              ? `${otRow.leftMean.toFixed(1)}% / ${otRow.stayedMean.toFixed(1)}%`
              : '—'
          }
          detail="Share of leavers vs. stayers working overtime"
          icon={ShieldCheck}
          tone="amber"
        />
        <KpiCard
          label="Mean Annual CTC (Stayed vs. Left)"
          value={
            experienceComparison.leftCount > 0 && experienceComparison.stayedCount > 0
              ? `₹${salaryComparison.overallStayedAvg.toFixed(1)}L / ₹${salaryComparison.overallLeftAvg.toFixed(1)}L`
              : `₹${salaryComparison.overallStayedAvg.toFixed(1)}L`
          }
          detail={`Median: ₹${salaryComparison.overallStayedMedian.toFixed(1)}L stayed vs. ₹${salaryComparison.overallLeftMedian.toFixed(1)}L left`}
          icon={IndianRupee}
          tone="navy"
        />
        <KpiCard
          label="Training Hours (Stayed vs. Left)"
          value={
            experienceComparison.leftCount > 0
              ? `${kpis.avgTrainingStayed.toFixed(1)} / ${kpis.avgTrainingLeft.toFixed(1)} hrs`
              : `${kpis.avgTrainingStayed.toFixed(1)} hrs`
          }
          detail="Mean annual completed Training_Hours"
          icon={BookOpen}
          tone="teal"
        />
      </div>

      {/* 8-Factor Statistical Summary Table: Stayed vs. Left */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 font-display">
              Statistical Summary: Employees Who Stayed vs. Employees Who Left
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Mean, median, and group differences across all eight employee experience and workplace factors
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Stayed n={experienceComparison.stayedCount.toLocaleString()} · Left n={experienceComparison.leftCount.toLocaleString()}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5 whitespace-nowrap">Experience Factor</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Stayed (Mean)</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Left (Mean)</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Stayed (Median)</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Left (Median)</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Left − Stayed</th>
                <th className="py-3.5 px-5 whitespace-nowrap">Observed Cohort Pattern</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {experienceComparison.rows.map((row) => {
                const hasStayed = experienceComparison.stayedCount > 0;
                const hasLeft = experienceComparison.leftCount > 0;
                const hasBoth = hasStayed && hasLeft;
                const isRiskIncrease =
                  (row.metricKey === 'Overtime' && row.diff > 0) ||
                  (row.metricKey !== 'Overtime' && row.diff < -0.1);
                return (
                  <tr key={row.metricKey} className="hover:bg-teal-50/40 transition-colors">
                    <td className="py-3 px-5 font-semibold text-slate-900 whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-700 font-medium whitespace-nowrap">
                      {formatMetricVal(row.stayedMean, row.unit, row.isPercentage, hasStayed)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 font-semibold whitespace-nowrap">
                      {formatMetricVal(row.leftMean, row.unit, row.isPercentage, hasLeft)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {row.isPercentage
                        ? '—'
                        : formatMetricVal(row.stayedMedian, row.unit, false, hasStayed)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {row.isPercentage
                        ? '—'
                        : formatMetricVal(row.leftMedian, row.unit, false, hasLeft)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        !hasBoth
                          ? 'text-slate-400'
                          : isRiskIncrease
                          ? 'text-red-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {formatDiffVal(row.diff, row.unit, row.isPercentage, hasBoth)}
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-600 min-w-[260px]">
                      {row.patternNote}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 8 Interactive Charts Covering All 8 Experience Factors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Overtime vs. Attrition"
          subtitle="Grouped comparison of overall and voluntary attrition rates by Overtime status"
          config={overtimeConfig}
          heightClass="h-80"
          isEmpty={byOvertime.length === 0}
          takeaway={overtimeTakeaway}
        />
        <ChartCard
          title="Job Satisfaction vs. Attrition"
          subtitle="Overall vs. voluntary attrition by Job_Satisfaction (1 = Lowest, 5 = Highest)"
          config={satConfig}
          heightClass="h-80"
          isEmpty={byJobSatisfaction.length === 0}
          takeaway={satTakeaway}
        />
        <ChartCard
          title="Work-Life Balance vs. Attrition"
          subtitle="Overall vs. voluntary attrition by Work_Life_Balance rating (1–5)"
          config={wlbConfig}
          heightClass="h-80"
          isEmpty={byWorkLifeBalance.length === 0}
          takeaway={wlbTakeaway}
        />
        <ChartCard
          title="Manager Rating vs. Attrition"
          subtitle="Overall vs. voluntary attrition by Manager_Rating score (1–5)"
          config={mgrConfig}
          heightClass="h-80"
          isEmpty={byManagerRating.length === 0}
          takeaway={mgrTakeaway}
        />
        <ChartCard
          title="Annual CTC Comparison: Stayed vs. Left"
          subtitle="Mean Annual_CTC_Lakh (₹L) for retained staff vs. leavers across Job_Level bands"
          config={salaryConfig}
          heightClass="h-80"
          isEmpty={salaryComparison.byJobLevel.length === 0}
          takeaway={salaryTakeaway}
        />
        <ChartCard
          title="Employee Tenure vs. Attrition"
          subtitle="Overall vs. voluntary attrition across Tenure_Years cohorts"
          config={tenureConfig}
          heightClass="h-80"
          isEmpty={byTenureBucket.length === 0}
          takeaway={tenureTakeaway}
        />
        <ChartCard
          title="Years Since Promotion vs. Attrition"
          subtitle="Overall vs. voluntary attrition by Years_Since_Promotion interval"
          config={promoConfig}
          heightClass="h-80"
          isEmpty={byPromotionGapBucket.length === 0}
          takeaway={promoTakeaway}
        />
        <ChartCard
          title="Training Hours vs. Attrition"
          subtitle="Overall vs. voluntary attrition across annual Training_Hours cohorts"
          config={trainingConfig}
          heightClass="h-80"
          isEmpty={byTrainingBucket.length === 0}
          takeaway={trainingTakeaway}
        />
      </div>

      {/* Findings vs Possible Interpretations Panel */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 font-display">
            Experience Insights: Actual Findings vs. Possible Business Interpretations
          </h3>
          <span className="text-xs text-slate-500">
            Observed group associations only · Does not imply causation
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="p-6 space-y-3">
            <h4 className="text-sm font-bold text-slate-900 font-display">
              Actual Findings (Stayed vs. Left)
            </h4>
            {experienceComparison.leftCount === 0 || experienceComparison.stayedCount === 0 ? (
              <p className="text-sm text-slate-500">
                Both retained and exited employee records are required in the active filter scope to compare Stayed vs. Left metrics.
              </p>
            ) : (
              <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed list-disc pl-5">
                {otRow && (
                  <li>
                    <span className="font-semibold text-slate-900">Workload & Overtime:</span>{' '}
                    {otRow.leftMean.toFixed(1)}% of employees who left logged Overtime = Yes compared with{' '}
                    {otRow.stayedMean.toFixed(1)}% of retained employees
                    {otYes && otNo
                      ? ` (${otYes.attritionRate.toFixed(1)}% vs. ${otNo.attritionRate.toFixed(1)}% attrition rate).`
                      : '.'}
                  </li>
                )}
                {satRow && wlbRow && mgrRow && (
                  <li>
                    <span className="font-semibold text-slate-900">Engagement & Manager Scores:</span>{' '}
                    Leavers averaged lower scores across Job Satisfaction ({satRow.leftMean.toFixed(2)} vs.{' '}
                    {satRow.stayedMean.toFixed(2)}), Work-Life Balance ({wlbRow.leftMean.toFixed(2)} vs.{' '}
                    {wlbRow.stayedMean.toFixed(2)}), and Manager Rating ({mgrRow.leftMean.toFixed(2)} vs.{' '}
                    {mgrRow.stayedMean.toFixed(2)}).
                  </li>
                )}
                {ctcRow && trainRow && (
                  <li>
                    <span className="font-semibold text-slate-900">Compensation & Learning Hours:</span>{' '}
                    Employees who left averaged ₹{ctcRow.leftMean.toFixed(2)}L CTC vs. ₹{ctcRow.stayedMean.toFixed(2)}L among stayers, and completed{' '}
                    {trainRow.leftMean.toFixed(1)} training hours vs. {trainRow.stayedMean.toFixed(1)} hours for retained employees.
                  </li>
                )}
                <li>
                  <span className="font-semibold text-slate-900">Tenure & Promotion Intervals:</span>{' '}
                  Leavers averaged {kpis.avgTenureLeavers.toFixed(1)} years of tenure vs. {kpis.avgTenureStayers.toFixed(1)} years for stayers, with{' '}
                  {byTenureBucket[0] ? `peak attrition in ${[...byTenureBucket].sort((a, b) => b.attritionRate - a.attritionRate)[0].label}` : 'varying cohort rates'}{' '}
                  and {byPromotionGapBucket[0] ? `highest promotion-gap attrition at ${[...byPromotionGapBucket].sort((a, b) => b.attritionRate - a.attritionRate)[0].label}` : 'distinct promotion bands'}.
                </li>
              </ul>
            )}
          </div>

          <div className="p-6 space-y-3 bg-slate-50/40">
            <h4 className="text-sm font-bold text-slate-900 font-display">
              Possible Business Interpretations (Non-Causal)
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed list-disc pl-5">
              <li>
                <span className="font-semibold text-slate-900">Burnout & Schedule Strain:</span>{' '}
                The overlap between overtime exposure and lower Work-Life Balance scores among leavers suggests sustained capacity pressure may contribute to voluntary exits in specific teams.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Day-to-Day Manager & Role Experience:</span>{' '}
                Lower Manager Rating and Job Satisfaction averages among leavers indicate that coaching frontline managers and clarifying role expectations may reduce preventable attrition.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Pay Competitiveness, Onboarding & Upskilling:</span>{' '}
                Lower average CTC, elevated early-tenure (&lt;1 yr) exits, and higher attrition in low-training (&lt;15 hrs) bands highlight opportunities to strengthen entry pay bands, onboarding, and learning access.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Ethical & Analytical Boundaries:</span>{' '}
                Observed differences show correlation, not proof of causation (for instance, entry-level roles carry both lower CTC and higher market mobility). Recommendations address workplace systems and policies only—never demographic attributes or individual employees.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
