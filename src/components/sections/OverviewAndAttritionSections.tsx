import React, { useMemo } from 'react';
import {
  Activity,
  Award,
  Clock,
  LogOut,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { DatasetMetadata, FullAnalytics } from '../../types/hr';
import {
  buildGroupedComparisonConfig,
  buildGroupRateBarConfig,
  buildMonthlyTrendLineConfig,
  buildSalaryComparisonConfig,
  buildVoluntaryDoughnutConfig,
} from '../../utils/chartConfigs';
import {
  buildPromoTakeaway,
  buildSalaryTakeaway,
  buildTenureTakeaway,
} from '../../utils/takeaways';
import { ChartCard } from '../ChartCard';
import { KpiCard } from '../KpiCard';

interface SectionProps {
  analytics: FullAnalytics;
  metadata: DatasetMetadata;
}

export const ExecutiveOverviewSection: React.FC<SectionProps> = ({
  analytics,
  metadata,
}) => {
  const { kpis, byDepartment, salaryComparison, story } = analytics;

  const deptChartConfig = useMemo(
    () =>
      buildGroupRateBarConfig(
        byDepartment,
        false,
        kpis.overallAttritionRate,
        'Attrition Rate (%)'
      ),
    [byDepartment, kpis.overallAttritionRate]
  );

  const volDoughnutConfig = useMemo(
    () => buildVoluntaryDoughnutConfig(kpis),
    [kpis]
  );

  const involuntaryShare =
    kpis.totalExits > 0 ? (kpis.involuntaryExits / kpis.totalExits) * 100 : 0;

  const deptTakeaway = useMemo(() => {
    if (byDepartment.length === 0) return undefined;
    const top = byDepartment[0];
    const bottom = byDepartment[byDepartment.length - 1];
    if (byDepartment.length === 1) {
      return `${top.label} records a ${top.attritionRate.toFixed(1)}% attrition rate (${top.exits} exits across ${top.headcount} employees).`;
    }
    const aboveAvgCount = byDepartment.filter(
      (d) => d.attritionRate > kpis.overallAttritionRate
    ).length;
    const spread = top.attritionRate - bottom.attritionRate;
    return `${top.label} (${top.attritionRate.toFixed(1)}%, ${top.exits} exits) leads turnover—${spread.toFixed(1)} pp higher than ${bottom.label} (${bottom.attritionRate.toFixed(1)}%)—with ${aboveAvgCount} of ${byDepartment.length} departments above the ${kpis.overallAttritionRate.toFixed(1)}% average.`;
  }, [byDepartment, kpis.overallAttritionRate]);

  const volTakeaway = useMemo(() => {
    if (kpis.totalExits === 0) return undefined;
    const dominantLabel =
      kpis.voluntaryShareOfExits >= 50 ? 'Voluntary resignations' : 'Involuntary exits';
    const dominantShare =
      kpis.voluntaryShareOfExits >= 50
        ? kpis.voluntaryShareOfExits
        : involuntaryShare;
    return `${dominantLabel} account for ${dominantShare.toFixed(1)}% of all separations (${kpis.voluntaryExits} voluntary vs. ${kpis.involuntaryExits} involuntary), signaling that retention efforts must focus on controllable turnover.`;
  }, [kpis.totalExits, kpis.voluntaryExits, kpis.involuntaryExits, kpis.voluntaryShareOfExits, involuntaryShare]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
            01. Executive Overview
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {metadata.reportingPeriod} · {metadata.fileName} · {kpis.totalHeadcount.toLocaleString()} employees in active scope
          </p>
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          label="Total Headcount"
          value={kpis.totalHeadcount.toLocaleString()}
          detail={`${kpis.totalActive.toLocaleString()} active employees retained`}
          icon={Users}
          tone="navy"
        />
        <KpiCard
          label="Total Exits"
          value={kpis.totalExits.toLocaleString()}
          detail={`${kpis.voluntaryExits} voluntary · ${kpis.involuntaryExits} involuntary`}
          icon={LogOut}
          tone={kpis.totalExits > 0 ? 'crimson' : 'default'}
        />
        <KpiCard
          label="Overall Attrition Rate"
          value={`${kpis.overallAttritionRate.toFixed(1)}%`}
          detail={`${kpis.totalExits} exits out of ${kpis.totalHeadcount} headcount`}
          icon={Activity}
          tone={
            kpis.overallAttritionRate >= 20
              ? 'crimson'
              : kpis.overallAttritionRate >= 12
              ? 'amber'
              : 'teal'
          }
        />
        <KpiCard
          label="Average Tenure of Leavers"
          value={kpis.totalExits > 0 ? `${kpis.avgTenureLeavers.toFixed(1)} yrs` : '—'}
          detail={`Retained staff average: ${kpis.avgTenureStayers.toFixed(1)} yrs`}
          icon={Clock}
          tone="default"
        />
      </div>

      {/* 4 Additional KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          label="Voluntary Exits"
          value={kpis.voluntaryExits.toLocaleString()}
          detail="Employee-initiated separations"
          icon={UserCheck}
          tone="teal"
        />
        <KpiCard
          label="Involuntary Exits"
          value={kpis.involuntaryExits.toLocaleString()}
          detail={`${involuntaryShare.toFixed(1)}% of total separations`}
          icon={ShieldAlert}
          tone="default"
        />
        <KpiCard
          label="Voluntary Share of Exits"
          value={`${kpis.voluntaryShareOfExits.toFixed(1)}%`}
          detail={`${kpis.voluntaryExits} of ${kpis.totalExits} recorded exits`}
          icon={TrendingUp}
          tone="teal"
        />
        <KpiCard
          label="High Performer Exits"
          value={kpis.highPerformerExits.toLocaleString()}
          detail={`Rating 4–5 (${kpis.highPerformerAttritionRate.toFixed(1)}% HP attrition)`}
          icon={Award}
          tone={kpis.highPerformerAttritionRate >= 15 ? 'crimson' : 'amber'}
        />
      </div>

      {/* Primary Executive Visuals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ChartCard
            title="Department-wise Attrition Rate"
            subtitle="Separations as a % of departmental headcount against the organization benchmark"
            config={deptChartConfig}
            heightClass="h-84"
            isEmpty={byDepartment.length === 0}
            rightNote={`${byDepartment.length} departments`}
            takeaway={deptTakeaway}
          />
        </div>
        <div>
          <ChartCard
            title="Voluntary vs. Involuntary Exits"
            subtitle="Share of employee-initiated vs. employer-initiated exits"
            config={volDoughnutConfig}
            heightClass="h-84"
            isEmpty={kpis.totalExits === 0}
            rightNote={`${kpis.totalExits} exits`}
            takeaway={volTakeaway}
          />
        </div>
      </div>

      {/* Concise Executive Narrative + Compensation Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900 font-display mb-2">
            Executive Context Summary
          </h3>
          <p className="text-sm font-semibold text-teal-800 mb-3 leading-snug">
            {story.contextHeadline}
          </p>
          <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
            {story.contextParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 font-display mb-1">
              Compensation Snapshot
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Annual CTC comparison (INR Lakhs)
            </p>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2.5 border-b border-slate-100">
              <span className="text-xs font-medium text-slate-600">Stayed Average CTC</span>
              <span className="text-sm font-bold font-mono tabular-nums text-teal-700">
                {kpis.totalActive > 0 ? `₹${salaryComparison.overallStayedAvg.toFixed(2)}L` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5 border-b border-slate-100">
              <span className="text-xs font-medium text-slate-600">Left Average CTC</span>
              <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                {kpis.totalExits > 0 ? `₹${salaryComparison.overallLeftAvg.toFixed(2)}L` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5 border-b border-slate-100">
              <span className="text-xs font-medium text-slate-600">Stayed Median CTC</span>
              <span className="text-sm font-semibold font-mono tabular-nums text-slate-700">
                {kpis.totalActive > 0 ? `₹${salaryComparison.overallStayedMedian.toFixed(2)}L` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-xs font-medium text-slate-600">Left Median CTC</span>
              <span className="text-sm font-semibold font-mono tabular-nums text-slate-700">
                {kpis.totalExits > 0 ? `₹${salaryComparison.overallLeftMedian.toFixed(2)}L` : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AttritionAnalysisSection: React.FC<{ analytics: FullAnalytics }> = ({
  analytics,
}) => {
  const {
    kpis,
    monthlyExits,
    salaryComparison,
    byTenureBucket,
    byPromotionGapBucket,
  } = analytics;

  const trendConfig = useMemo(
    () => buildMonthlyTrendLineConfig(monthlyExits),
    [monthlyExits]
  );
  const doughnutConfig = useMemo(
    () => buildVoluntaryDoughnutConfig(kpis),
    [kpis]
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

  const trendTakeaway = useMemo(() => {
    if (monthlyExits.length === 0) return undefined;
    const sorted = [...monthlyExits].sort((a, b) => b.total - a.total);
    const peak = sorted[0];
    const totalDated = monthlyExits.reduce((sum, m) => sum + m.total, 0);
    const avgPerMonth = totalDated / monthlyExits.length;
    return `Monthly separations peak in ${peak.label} with ${peak.total} exits (${peak.voluntary} voluntary), averaging ${avgPerMonth.toFixed(1)} exits per month across ${monthlyExits.length} recorded month(s).`;
  }, [monthlyExits]);

  const volTakeaway = useMemo(() => {
    if (kpis.totalExits === 0) return undefined;
    return `Voluntary exits represent ${kpis.voluntaryShareOfExits.toFixed(1)}% (${kpis.voluntaryExits} of ${kpis.totalExits}) of total turnover, confirming most separations are employee-driven.`;
  }, [kpis.totalExits, kpis.voluntaryExits, kpis.voluntaryShareOfExits]);

  const tenureTakeaway = useMemo(
    () => buildTenureTakeaway(byTenureBucket),
    [byTenureBucket]
  );

  const promoTakeaway = useMemo(
    () => buildPromoTakeaway(byPromotionGapBucket),
    [byPromotionGapBucket]
  );

  const salaryTakeaway = useMemo(
    () => buildSalaryTakeaway(salaryComparison),
    [salaryComparison]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
          02. Attrition Analysis
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Exit velocity over time, separation split, compensation gap, tenure cohorts, and promotion intervals
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ChartCard
            title="Monthly Exit Volume Trend"
            subtitle="Total, voluntary, and involuntary separations over time from recorded Exit_Date"
            config={trendConfig}
            heightClass="h-84"
            isEmpty={monthlyExits.length === 0}
            emptyMessage="No Exit_Date records available for the selected filters."
            takeaway={trendTakeaway}
          />
        </div>
        <div>
          <ChartCard
            title="Voluntary vs. Involuntary Split"
            subtitle="Composition of exits by Exit_Type"
            config={doughnutConfig}
            heightClass="h-84"
            isEmpty={kpis.totalExits === 0}
            takeaway={volTakeaway}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Employee Tenure vs. Attrition"
          subtitle="Overall vs. voluntary attrition rates across Tenure_Years cohorts"
          config={tenureConfig}
          heightClass="h-80"
          isEmpty={byTenureBucket.length === 0}
          takeaway={tenureTakeaway}
        />
        <ChartCard
          title="Years Since Promotion vs. Attrition"
          subtitle="Overall vs. voluntary attrition rates by promotion wait duration"
          config={promoConfig}
          heightClass="h-80"
          isEmpty={byPromotionGapBucket.length === 0}
          takeaway={promoTakeaway}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ChartCard
            title="Annual CTC Comparison: Stayed vs. Left"
            subtitle="Mean Annual_CTC_Lakh (₹L) for retained employees vs. leavers by Job_Level"
            config={salaryConfig}
            heightClass="h-84"
            isEmpty={salaryComparison.byJobLevel.length === 0}
            takeaway={salaryTakeaway}
          />
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900 font-display">
              CTC Gap by Job Level
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Stayed minus Left average CTC (₹ Lakh)
            </p>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4">Level</th>
                  <th className="py-3 px-3 text-right">Stayed</th>
                  <th className="py-3 px-3 text-right">Left</th>
                  <th className="py-3 px-4 text-right">Gap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salaryComparison.byJobLevel.map((row) => (
                  <tr key={row.level} className="hover:bg-teal-50/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.level}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.stayedCount > 0 ? `₹${row.stayedAvg.toFixed(1)}L` : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.leftCount > 0 ? `₹${row.leftAvg.toFixed(1)}L` : '—'}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        row.leftCount === 0
                          ? 'text-slate-400'
                          : row.gap > 0
                          ? 'text-amber-700'
                          : 'text-teal-700'
                      }`}
                    >
                      {row.leftCount > 0 && row.stayedCount > 0
                        ? `${row.gap >= 0 ? '+' : ''}₹${row.gap.toFixed(2)}L`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
