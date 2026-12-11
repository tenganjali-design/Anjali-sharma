import React from 'react';

interface KpiCardProps {
  label: string;
  value: string;
  detail: string;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: 'default' | 'teal' | 'amber' | 'crimson' | 'navy';
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'default',
}) => {
  const valueToneClass =
    tone === 'teal'
      ? 'text-teal-700'
      : tone === 'amber'
      ? 'text-amber-700'
      : tone === 'crimson'
      ? 'text-red-700'
      : 'text-slate-900';

  const iconWrapClass =
    tone === 'teal'
      ? 'bg-teal-50 text-teal-700 border-teal-100'
      : tone === 'amber'
      ? 'bg-amber-50 text-amber-700 border-amber-100'
      : tone === 'crimson'
      ? 'bg-red-50 text-red-700 border-red-100'
      : tone === 'navy'
      ? 'bg-slate-900 text-teal-400 border-slate-800'
      : 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-slate-500 leading-snug">{label}</p>
        {Icon && (
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${iconWrapClass}`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div>
        <p
          className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight ${valueToneClass}`}
        >
          {value}
        </p>
        <p className="text-xs text-slate-500 mt-1.5 tabular-nums leading-relaxed">
          {detail}
        </p>
      </div>
    </div>
  );
};
