import { GroupAttritionStat, SalaryComparisonSummary } from '../types/hr';

export function buildTenureTakeaway(byTenureBucket: GroupAttritionStat[]): string | undefined {
  if (byTenureBucket.length === 0) return undefined;
  const sorted = [...byTenureBucket].sort((a, b) => b.attritionRate - a.attritionRate);
  const peak = sorted[0];
  const lowest = sorted[sorted.length - 1];
  if (byTenureBucket.length === 1 || peak.attritionRate === lowest.attritionRate) {
    return `${peak.label} employees record a ${peak.attritionRate.toFixed(1)}% attrition rate (${peak.exits} exits out of ${peak.headcount}).`;
  }
  return `Attrition peaks in the ${peak.label} cohort at ${peak.attritionRate.toFixed(1)}% (${peak.voluntaryRate.toFixed(1)}% voluntary), compared to ${lowest.attritionRate.toFixed(1)}% in the ${lowest.label} cohort.`;
}

export function buildPromoTakeaway(byPromotionGapBucket: GroupAttritionStat[]): string | undefined {
  if (byPromotionGapBucket.length === 0) return undefined;
  const sorted = [...byPromotionGapBucket].sort((a, b) => b.attritionRate - a.attritionRate);
  const peak = sorted[0];
  const lowest = sorted[sorted.length - 1];
  if (byPromotionGapBucket.length === 1 || peak.attritionRate === lowest.attritionRate) {
    return `The ${peak.label} promotion-gap band records ${peak.attritionRate.toFixed(1)}% attrition (${peak.exits} exits).`;
  }
  return `Highest turnover appears in the ${peak.label} since-promotion band (${peak.attritionRate.toFixed(1)}%, ${peak.voluntaryRate.toFixed(1)}% voluntary) versus ${lowest.attritionRate.toFixed(1)}% in the ${lowest.label} band.`;
}

export function buildSalaryTakeaway(salaryComparison: SalaryComparisonSummary): string {
  const validLevels = salaryComparison.byJobLevel.filter(
    (l) => l.stayedCount > 0 && l.leftCount > 0
  );
  if (validLevels.length === 0) {
    const totalLeft = salaryComparison.byJobLevel.reduce((s, l) => s + l.leftCount, 0);
    if (totalLeft === 0) {
      return `Retained staff average ₹${salaryComparison.overallStayedAvg.toFixed(2)}L annual CTC (no exits in the selected filter scope).`;
    }
    return `Retained staff average ₹${salaryComparison.overallStayedAvg.toFixed(2)}L compared to ₹${salaryComparison.overallLeftAvg.toFixed(2)}L among leavers.`;
  }
  const maxGapRow = [...validLevels].sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))[0];
  const overallDiff = salaryComparison.overallStayedAvg - salaryComparison.overallLeftAvg;
  return `Retained staff earn ₹${salaryComparison.overallStayedAvg.toFixed(2)}L on average vs. ₹${salaryComparison.overallLeftAvg.toFixed(2)}L for leavers (${overallDiff >= 0 ? '+' : ''}₹${overallDiff.toFixed(2)}L overall gap); ${maxGapRow.level} shows the widest band spread (${maxGapRow.gap >= 0 ? '+' : ''}₹${maxGapRow.gap.toFixed(2)}L).`;
}

export function buildOvertimeTakeaway(byOvertime: GroupAttritionStat[]): string | undefined {
  const otYes = byOvertime.find((o) => o.label.toLowerCase() === 'yes');
  const otNo = byOvertime.find((o) => o.label.toLowerCase() === 'no');

  if (otYes && otNo) {
    const gap = otYes.attritionRate - otNo.attritionRate;
    if (gap > 0) {
      const ratioPart =
        otNo.attritionRate > 0
          ? ` (${(otYes.attritionRate / otNo.attritionRate).toFixed(1)}× higher)`
          : '';
      return `Employees working overtime record ${otYes.attritionRate.toFixed(1)}% attrition (${otYes.voluntaryRate.toFixed(1)}% voluntary) vs. ${otNo.attritionRate.toFixed(1)}% without overtime—a +${gap.toFixed(1)} pp gap${ratioPart}.`;
    }
    if (gap < 0) {
      return `In this filtered slice, Overtime = Yes records ${otYes.attritionRate.toFixed(1)}% attrition vs. ${otNo.attritionRate.toFixed(1)}% for Overtime = No (${gap.toFixed(1)} pp difference).`;
    }
    return `Overtime = Yes and Overtime = No both record ${otYes.attritionRate.toFixed(1)}% attrition in this filtered slice.`;
  }

  const only = otYes ?? otNo ?? byOvertime[0];
  return only
    ? `The Overtime = ${only.label} cohort records ${only.attritionRate.toFixed(1)}% attrition (${only.exits} exits out of ${only.headcount}).`
    : undefined;
}
