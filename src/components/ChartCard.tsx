import React, { useEffect, useRef } from 'react';
import {
  Chart,
  ChartConfiguration,
  registerables,
} from 'chart.js';

Chart.register(...registerables);

interface ChartCardProps {
  title: string;
  subtitle?: string;
  takeaway?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  config: ChartConfiguration<any>;
  heightClass?: string;
  emptyMessage?: string;
  isEmpty?: boolean;
  rightNote?: string;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  takeaway,
  config,
  heightClass = 'h-76',
  emptyMessage = 'No records match the current filters.',
  isEmpty = false,
  rightNote,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (isEmpty || !canvasRef.current) {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
      return;
    }

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart(canvasRef.current, config);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [config, isEmpty]);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-shadow duration-200 flex flex-col">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900 font-display leading-snug">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">{subtitle}</p>
          )}
        </div>
        {rightNote && (
          <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0 pt-0.5">
            {rightNote}
          </span>
        )}
      </div>

      {isEmpty ? (
        <div
          className={`${heightClass} flex items-center justify-center border border-dashed border-slate-200 rounded-xl bg-slate-50/70 px-4 text-center`}
        >
          <p className="text-sm text-slate-500">{emptyMessage}</p>
        </div>
      ) : (
        <div className={`relative w-full ${heightClass}`}>
          <canvas ref={canvasRef} />
        </div>
      )}

      {takeaway && !isEmpty && (
        <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
          <span className="font-semibold text-slate-900">Key Takeaway: </span>
          <span>{takeaway}</span>
        </div>
      )}
    </div>
  );
};
