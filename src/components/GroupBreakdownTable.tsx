import React from 'react';
import { GroupAttritionStat } from '../types/hr';

interface GroupBreakdownTableProps {
  title: string;
  dimensionLabel: string;
  rows: GroupAttritionStat[];
  orgAvgRate?: number;
  showSalaryColumns?: boolean;
  showPromotionColumn?: boolean;
}

export const GroupBreakdownTable: React.FC<GroupBreakdownTableProps> = ({
  title,
  dimensionLabel,
  rows,
  orgAvgRate,
  showSalaryColumns = true,
  showPromotionColumn = true,
}) => {
  const highThreshold = orgAvgRate !== undefined && orgAvgRate > 0 ? orgAvgRate + 4 : 25;
  const moderateThreshold = orgAvgRate !== undefined && orgAvgRate > 0 ? orgAvgRate : 15;
  const colSpan = 8 + (showSalaryColumns ? 2 : 0) + (showPromotionColumn ? 1 : 0);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <h3 className="text-base font-semibold text-slate-900 font-display">{title}</h3>
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          {rows.length} groups
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3.5 px-5 whitespace-nowrap">{dimensionLabel}</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">Headcount</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">Exits</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">Voluntary</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">Involuntary</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">Attrition Rate</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">Leaver Tenure</th>
              {showSalaryColumns && (
                <>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">CTC Stayed</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">CTC Left</th>
                </>
              )}
              {showPromotionColumn && (
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Avg Promo Gap</th>
              )}
              <th className="py-3.5 px-5 text-right whitespace-nowrap">HP Exits</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={colSpan}
                  className="py-8 px-4 text-center text-slate-500 text-sm"
                >
                  No records match the active filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.label} className="hover:bg-teal-50/40 transition-colors">
                  <td className="py-3 px-5 font-semibold text-slate-900 whitespace-nowrap">
                    {row.label}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {row.headcount.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 font-medium">
                    {row.exits.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                    {row.voluntaryExits.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                    {row.involuntaryExits.toLocaleString()}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                      row.attritionRate >= highThreshold
                        ? 'text-red-700'
                        : row.attritionRate > moderateThreshold
                        ? 'text-amber-700'
                        : 'text-teal-700'
                    }`}
                  >
                    {row.attritionRate.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                    {row.exits > 0 ? `${row.avgTenureLeavers.toFixed(1)} yrs` : '—'}
                  </td>
                  {showSalaryColumns && (
                    <>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {row.active > 0 ? `₹${row.avgCtcStayed.toFixed(2)}L` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {row.exits > 0 ? `₹${row.avgCtcLeft.toFixed(2)}L` : '—'}
                      </td>
                    </>
                  )}
                  {showPromotionColumn && (
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      {row.avgYearsSincePromotion.toFixed(1)} yrs
                    </td>
                  )}
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                    {row.highPerformerExits.toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
