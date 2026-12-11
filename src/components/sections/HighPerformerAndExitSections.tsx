import React, { useMemo } from 'react';
import {
  Award,
  Clock,
  IndianRupee,
  LogOut,
  Percent,
  ShieldCheck,
  TrendingUp,
  UserMinus,
} from 'lucide-react';
import { FullAnalytics } from '../../types/hr';
import {
  buildExitReasonsBarConfig,
  buildGroupRateBarConfig,
  buildPerformanceRatingBarConfig,
} from '../../utils/chartConfigs';
import { ChartCard } from '../ChartCard';
import { GroupBreakdownTable } from '../GroupBreakdownTable';
import { KpiCard } from '../KpiCard';

export const HighPerformerSection: React.FC<{ analytics: FullAnalytics }> = ({
  analytics,
}) => {
  const { highPerformer, byPerformanceRating, kpis } = analytics;

  const perfRatingConfig = useMemo(
    () => buildPerformanceRatingBarConfig(byPerformanceRating, kpis.overallAttritionRate),
    [byPerformanceRating, kpis.overallAttritionRate]
  );
  const hpDeptConfig = useMemo(
    () =>
      buildGroupRateBarConfig(
        highPerformer.byDepartment,
        false,
        highPerformer.highPerformerAttritionRate,
        'HP Attrition Rate (%)'
      ),
    [highPerformer.byDepartment, highPerformer.highPerformerAttritionRate]
  );
  const hpLevelConfig = useMemo(
    () =>
      buildGroupRateBarConfig(
        highPerformer.byJobLevel,
        true,
        highPerformer.highPerformerAttritionRate,
        'HP Attrition Rate (%)'
      ),
    [highPerformer.byJobLevel, highPerformer.highPerformerAttritionRate]
  );
  const hpReasonConfig = useMemo(
    () => buildExitReasonsBarConfig(highPerformer.recordedExitReasons, '#0F172A'),
    [highPerformer.recordedExitReasons]
  );

  const hpWorkforceShare =
    kpis.totalHeadcount > 0
      ? (highPerformer.totalHighPerformers / kpis.totalHeadcount) * 100
      : 0;
  const hpRetentionRate =
    highPerformer.totalHighPerformers > 0
      ? (highPerformer.stayedHighPerformers / highPerformer.totalHighPerformers) * 100
      : 0;

  const topHpReason = highPerformer.recordedExitReasons[0];
  const tiedHpReasons = topHpReason
    ? highPerformer.recordedExitReasons.filter((r) => r.count === topHpReason.count)
    : [];
  const topHpReasonLabel =
    tiedHpReasons.length > 1
      ? tiedHpReasons.map((r) => r.reason).join(' / ')
      : topHpReason?.reason ?? 'None Recorded';

  const perfTakeaway = useMemo(() => {
    if (byPerformanceRating.length === 0) return undefined;
    return `High Performers (Ratings 4–5) experience a ${highPerformer.highPerformerAttritionRate.toFixed(1)}% attrition rate (${highPerformer.exitedHighPerformers} exits of ${highPerformer.totalHighPerformers}), accounting for ${highPerformer.shareOfAllExits.toFixed(1)}% of all organizational departures.`;
  }, [
    byPerformanceRating.length,
    highPerformer.highPerformerAttritionRate,
    highPerformer.exitedHighPerformers,
    highPerformer.totalHighPerformers,
    highPerformer.shareOfAllExits,
  ]);

  const hpDeptTakeaway = useMemo(() => {
    if (highPerformer.byDepartment.length === 0) return undefined;
    const top = highPerformer.byDepartment[0];
    const bottom = highPerformer.byDepartment[highPerformer.byDepartment.length - 1];
    if (highPerformer.byDepartment.length === 1) {
      return `${top.label} records a ${top.attritionRate.toFixed(1)}% High Performer attrition rate (${top.exits} HP exits).`;
    }
    return `High Performer turnover is highest in ${top.label} (${top.attritionRate.toFixed(1)}%, ${top.exits} HP exits) compared to ${bottom.label} (${bottom.attritionRate.toFixed(1)}%).`;
  }, [highPerformer.byDepartment]);

  const hpLevelTakeaway = useMemo(() => {
    if (highPerformer.byJobLevel.length === 0) return undefined;
    const top = highPerformer.byJobLevel[0];
    return `${top.label} shows the steepest High Performer attrition at ${top.attritionRate.toFixed(1)}% (${top.exits} exits out of ${top.headcount} Rating 4–5 employees).`;
  }, [highPerformer.byJobLevel]);

  const hpReasonTakeaway = useMemo(() => {
    const reasons = highPerformer.recordedExitReasons;
    if (reasons.length === 0) return undefined;
    const top = reasons[0];
    const tied = reasons.filter((r) => r.count === top.count);
    if (tied.length > 1) {
      return `${tied.map((t) => t.reason).join(' and ')} tie as the top recorded High Performer exit drivers at ${top.count} exits (${top.shareOfRecorded.toFixed(1)}%) each.`;
    }
    return `${top.reason} is the #1 recorded High Performer exit driver (${top.count} exits, ${top.shareOfRecorded.toFixed(1)}% of recorded HP reasons).`;
  }, [highPerformer.recordedExitReasons]);

  const topHpDept = highPerformer.byDepartment[0];
  const topHpLevel = highPerformer.byJobLevel[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
          07. High Performer Attrition Analysis
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Dedicated retention breakdown for top-rated talent defined strictly as Performance_Rating = 4 or 5
        </p>
      </div>

      {/* Primary High Performer KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          label="Total High Performers"
          value={highPerformer.totalHighPerformers.toLocaleString()}
          detail={`${hpWorkforceShare.toFixed(1)}% of active scope headcount`}
          icon={Award}
          tone="navy"
        />
        <KpiCard
          label="High Performers Who Stayed"
          value={highPerformer.stayedHighPerformers.toLocaleString()}
          detail={`${hpRetentionRate.toFixed(1)}% high-performer retention`}
          icon={ShieldCheck}
          tone="teal"
        />
        <KpiCard
          label="High Performers Who Left"
          value={highPerformer.exitedHighPerformers.toLocaleString()}
          detail={`${highPerformer.voluntaryExits} voluntary · ${highPerformer.involuntaryExits} involuntary`}
          icon={UserMinus}
          tone={highPerformer.exitedHighPerformers > 0 ? 'crimson' : 'default'}
        />
        <KpiCard
          label="High Performer Attrition Rate"
          value={`${highPerformer.highPerformerAttritionRate.toFixed(1)}%`}
          detail={`Org average: ${kpis.overallAttritionRate.toFixed(1)}% (${highPerformer.exitedHighPerformers}/${highPerformer.totalHighPerformers})`}
          icon={Percent}
          tone={
            highPerformer.highPerformerAttritionRate >= 15
              ? 'crimson'
              : highPerformer.highPerformerAttritionRate >= 10
              ? 'amber'
              : 'teal'
          }
        />
      </div>

      {/* Tenure, Share of Exits, CTC & Top Exit Reason */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          label="Avg Tenure of HP Leavers"
          value={
            highPerformer.exitedHighPerformers > 0
              ? `${highPerformer.avgTenureLeavers.toFixed(1)} yrs`
              : '—'
          }
          detail={`HP stayers average: ${highPerformer.avgTenureStayers.toFixed(1)} yrs`}
          icon={Clock}
          tone="navy"
        />
        <KpiCard
          label="Share of All Exits"
          value={`${highPerformer.shareOfAllExits.toFixed(1)}%`}
          detail={`${highPerformer.exitedHighPerformers} of ${kpis.totalExits} organizational exits`}
          icon={TrendingUp}
          tone="amber"
        />
        <KpiCard
          label="HP Avg CTC (Stayed vs. Left)"
          value={
            highPerformer.exitedHighPerformers > 0 && highPerformer.stayedHighPerformers > 0
              ? `₹${highPerformer.avgCtcStayed.toFixed(1)}L / ₹${highPerformer.avgCtcLeft.toFixed(1)}L`
              : highPerformer.stayedHighPerformers > 0
              ? `₹${highPerformer.avgCtcStayed.toFixed(1)}L`
              : '—'
          }
          detail="Retained vs. exited Rating 4–5 mean CTC"
          icon={IndianRupee}
          tone="default"
        />
        <KpiCard
          label={tiedHpReasons.length > 1 ? 'Tied #1 HP Exit Reasons' : 'Top Recorded HP Exit Reason'}
          value={topHpReasonLabel}
          detail={
            topHpReason
              ? `${topHpReason.count} exits (${topHpReason.shareOfRecorded.toFixed(1)}%${tiedHpReasons.length > 1 ? ' each' : ' of recorded'})`
              : 'No recorded exit reasons in scope'
          }
          icon={LogOut}
          tone="teal"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Performance Rating vs. Attrition Rate"
          subtitle="All performance tiers (1–5) highlighting High Performers (Ratings 4–5) vs. Org Avg"
          config={perfRatingConfig}
          heightClass="h-80"
          isEmpty={byPerformanceRating.length === 0}
          takeaway={perfTakeaway}
        />
        <ChartCard
          title="High Performer Attrition by Department"
          subtitle="Attrition rate among Rating 4–5 employees per department"
          config={hpDeptConfig}
          heightClass="h-80"
          isEmpty={highPerformer.byDepartment.length === 0}
          takeaway={hpDeptTakeaway}
        />
        <ChartCard
          title="High Performer Attrition by Job Level"
          subtitle="Distribution of Rating 4–5 turnover across hierarchy levels"
          config={hpLevelConfig}
          heightClass="h-80"
          isEmpty={highPerformer.byJobLevel.length === 0}
          takeaway={hpLevelTakeaway}
        />
        <ChartCard
          title="High Performer Recorded Exit Reasons"
          subtitle={
            highPerformer.missingExitReasonCount > 0
              ? `Excludes ${highPerformer.missingExitReasonCount} exit(s) without a recorded Exit_Reason`
              : 'Distribution of recorded Exit_Reason among Rating 4–5 leavers'
          }
          config={hpReasonConfig}
          heightClass="h-80"
          isEmpty={highPerformer.recordedExitReasons.length === 0}
          emptyMessage="No recorded exit reasons found for High Performers in the current filter selection."
          takeaway={hpReasonTakeaway}
        />
      </div>

      {/* Findings vs Interpretations Panel */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 font-display">
            Executive Brief: Actual Findings vs. Possible Business Interpretations
          </h3>
          <span className="text-xs text-slate-500">
            Observed cohort patterns (non-causal) · Evaluated at group/process level only
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="p-6 space-y-3">
            <h4 className="text-sm font-bold text-slate-900 font-display">
              Actual Findings in Current Scope
            </h4>
            {highPerformer.totalHighPerformers === 0 ? (
              <p className="text-sm text-slate-500">
                No High Performer records (Performance_Rating = 4 or 5) match the active filters.
              </p>
            ) : (
              <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed list-disc pl-5">
                <li>
                  Out of <span className="font-semibold text-slate-900">{highPerformer.totalHighPerformers.toLocaleString()}</span> high performers,{' '}
                  <span className="font-semibold text-teal-700">{highPerformer.stayedHighPerformers.toLocaleString()}</span> stayed and{' '}
                  <span className="font-semibold text-red-700">{highPerformer.exitedHighPerformers.toLocaleString()}</span> left—resulting in a{' '}
                  <span className="font-semibold text-slate-900">{highPerformer.highPerformerAttritionRate.toFixed(1)}%</span> attrition rate
                  (versus {kpis.overallAttritionRate.toFixed(1)}% across the selected workforce).
                </li>
                <li>
                  High performer leavers recorded an average tenure of{' '}
                  <span className="font-semibold text-slate-900">
                    {highPerformer.exitedHighPerformers > 0 ? `${highPerformer.avgTenureLeavers.toFixed(1)} years` : '—'}
                  </span>{' '}
                  compared with {highPerformer.avgTenureStayers.toFixed(1)} years among retained high performers, with{' '}
                  {highPerformer.voluntaryExits} voluntary and {highPerformer.involuntaryExits} involuntary exits.
                </li>
                {topHpDept && topHpLevel && (
                  <li>
                    Departmentally, <span className="font-semibold text-slate-900">{topHpDept.label}</span> shows the highest Rating 4–5 attrition rate at{' '}
                    {topHpDept.attritionRate.toFixed(1)}% ({topHpDept.exits} exits), while{' '}
                    <span className="font-semibold text-slate-900">{topHpLevel.label}</span> leads across job levels at{' '}
                    {topHpLevel.attritionRate.toFixed(1)}% ({topHpLevel.exits} exits).
                  </li>
                )}
                {topHpReason && (
                  <li>
                    Among recorded exit reasons, <span className="font-semibold text-slate-900">{topHpReasonLabel}</span> leads at{' '}
                    {topHpReason.count} exits ({topHpReason.shareOfRecorded.toFixed(1)}%
                    {tiedHpReasons.length > 1 ? ' each' : ''}).
                  </li>
                )}
              </ul>
            )}
          </div>

          <div className="p-6 space-y-3 bg-slate-50/40">
            <h4 className="text-sm font-bold text-slate-900 font-display">
              Possible Business Interpretations (Not Proven Causation)
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed list-disc pl-5">
              <li>
                <span className="font-semibold text-slate-900">External Talent Demand & Pay Benchmarking:</span>{' '}
                Strong Rating 4–5 contributors are frequently targeted by competitors; differences between retained and exited CTC or cited pay reasons may indicate market pay gaps in specific roles.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Stretch Workloads & Manager Alignment:</span>{' '}
                High performers often carry heavier delivery responsibilities; elevated exits in high-pressure units may reflect workload strain or misaligned manager expectations rather than performance issues.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Career Progression Velocity:</span>{' '}
                With multi-year average tenure prior to exit, top performers may seek faster scope expansion or promotion clarity when internal advancement slows.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Analytical Guardrail:</span>{' '}
                These patterns describe group-level associations within the provided dataset only. They do not prove direct cause and effect and should inform structural retention programs rather than actions targeting individual employees or demographic groups.
              </li>
            </ul>
          </div>
        </div>
      </div>

      <GroupBreakdownTable
        title="High Performer Distribution by Department"
        dimensionLabel="Department"
        rows={highPerformer.byDepartment}
        orgAvgRate={highPerformer.highPerformerAttritionRate}
      />

      <GroupBreakdownTable
        title="High Performer Distribution by Job Level"
        dimensionLabel="Job Level"
        rows={highPerformer.byJobLevel}
        orgAvgRate={highPerformer.highPerformerAttritionRate}
      />

      {/* High Performer Recorded Exit Reasons Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900 font-display">
            High Performer Recorded Exit Reasons Breakdown
          </h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {highPerformer.recordedExitReasons.reduce((s, r) => s + r.count, 0)} recorded HP exits
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5">Recorded Exit Reason</th>
                <th className="py-3.5 px-4 text-right">HP Exits</th>
                <th className="py-3.5 px-4 text-right">Share of Recorded HP Exits</th>
                <th className="py-3.5 px-4 text-right">Voluntary</th>
                <th className="py-3.5 px-4 text-right">Involuntary</th>
                <th className="py-3.5 px-5">Most Affected Department</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {highPerformer.recordedExitReasons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                    No recorded exit reasons exist for High Performers under the active filters.
                  </td>
                </tr>
              ) : (
                highPerformer.recordedExitReasons.map((r) => (
                  <tr key={r.reason} className="hover:bg-teal-50/40 transition-colors">
                    <td className="py-3 px-5 font-semibold text-slate-900">{r.reason}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {r.count.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-700 font-semibold">
                      {r.shareOfRecorded.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {r.voluntaryCount.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {r.involuntaryCount.toLocaleString()}
                    </td>
                    <td className="py-3 px-5 text-slate-700">{r.topDepartment}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const ExitReasonSection: React.FC<{ analytics: FullAnalytics }> = ({
  analytics,
}) => {
  const { exitReasons, kpis } = analytics;

  const reasonChartConfig = useMemo(
    () => buildExitReasonsBarConfig(exitReasons),
    [exitReasons]
  );

  const topReason = exitReasons[0];
  const secondReason = exitReasons[1];

  const reasonTakeaway = useMemo(() => {
    if (exitReasons.length === 0) return undefined;
    const top = exitReasons[0];
    const tied = exitReasons.filter((r) => r.count === top.count);
    if (tied.length > 1) {
      const combinedShare = tied.reduce((sum, r) => sum + r.shareOfRecorded, 0);
      return `${tied.map((t) => t.reason).join(' and ')} tie as #1 recorded exit drivers (${top.count} exits, ${top.shareOfRecorded.toFixed(1)}% each), jointly driving ${combinedShare.toFixed(1)}% of all recorded separations.`;
    }
    const next = exitReasons[1];
    if (next) {
      return `${top.reason} (${top.count} exits, ${top.shareOfRecorded.toFixed(1)}%) and ${next.reason} (${next.count} exits, ${next.shareOfRecorded.toFixed(1)}%) together represent ${(top.shareOfRecorded + next.shareOfRecorded).toFixed(1)}% of all recorded exit reasons.`;
    }
    return `${top.reason} accounts for ${top.count} exits (${top.shareOfRecorded.toFixed(1)}% of recorded exit reasons).`;
  }, [exitReasons]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
            08. Exit Reason Analysis
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Recorded separation drivers across {kpis.recordedExitReasonCount.toLocaleString()} exits with valid Exit_Reason entries
          </p>
        </div>
        {kpis.missingExitReasonCount > 0 && (
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {kpis.missingExitReasonCount} exit(s) have blank/missing Exit_Reason and are excluded from reason shares
          </span>
        )}
      </div>

      {topReason && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <KpiCard
            label={
              secondReason && secondReason.count === topReason.count
                ? 'Tied #1 Exit Reason'
                : 'Primary Recorded Exit Reason'
            }
            value={topReason.reason}
            detail={`${topReason.count} exits (${topReason.shareOfRecorded.toFixed(1)}% of recorded)`}
            icon={LogOut}
            tone="crimson"
          />
          <KpiCard
            label={
              secondReason && secondReason.count === topReason.count
                ? 'Tied #1 Exit Reason'
                : 'Second Recorded Exit Reason'
            }
            value={secondReason ? secondReason.reason : '—'}
            detail={
              secondReason
                ? `${secondReason.count} exits (${secondReason.shareOfRecorded.toFixed(1)}% of recorded)`
                : 'Single reason recorded'
            }
            icon={Percent}
            tone={secondReason && secondReason.count === topReason.count ? 'crimson' : 'amber'}
          />
          <KpiCard
            label="Reason Completeness"
            value={`${kpis.recordedExitReasonCount} / ${kpis.totalExits}`}
            detail="Exits carrying a recorded Exit_Reason"
            icon={Award}
            tone="teal"
          />
        </div>
      )}

      <ChartCard
        title="Recorded Exit Reasons Distribution"
        subtitle="Horizontal stacked count by Voluntary vs. Involuntary separation type (missing reasons excluded)"
        config={reasonChartConfig}
        heightClass="h-88"
        isEmpty={exitReasons.length === 0}
        emptyMessage="No recorded exit reasons exist in the filtered selection."
        takeaway={reasonTakeaway}
      />

      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900 font-display">
            Exit Reason Breakdown Table
          </h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {kpis.recordedExitReasonCount} recorded exits
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5">Recorded Exit Reason</th>
                <th className="py-3.5 px-4 text-right">Exits</th>
                <th className="py-3.5 px-4 text-right">Share of Recorded</th>
                <th className="py-3.5 px-4 text-right">Voluntary</th>
                <th className="py-3.5 px-4 text-right">Involuntary</th>
                <th className="py-3.5 px-5">Most Affected Department</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {exitReasons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                    No recorded exit reasons match the active filters.
                  </td>
                </tr>
              ) : (
                exitReasons.map((r) => (
                  <tr key={r.reason} className="hover:bg-teal-50/40 transition-colors">
                    <td className="py-3 px-5 font-semibold text-slate-900">
                      {r.reason}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {r.count.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-700 font-semibold">
                      {r.shareOfRecorded.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {r.voluntaryCount.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {r.involuntaryCount.toLocaleString()}
                    </td>
                    <td className="py-3 px-5 text-slate-700">{r.topDepartment}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
