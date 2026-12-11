import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Filter, RotateCcw } from 'lucide-react';
import { FilterOptions, FilterState } from '../types/hr';

interface MultiSelectDropdownProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}

const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  label,
  options,
  selected,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const toggleOption = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  const activeCount = selected.length;
  const buttonText =
    activeCount === 0
      ? `${label}: All`
      : activeCount === options.length && options.length > 1
      ? `${label}: All (${options.length})`
      : activeCount === 1
      ? `${label}: ${selected[0]}`
      : `${label}: ${activeCount} selected`;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className={`h-9 px-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
          activeCount > 0
            ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
            : 'bg-slate-50/70 text-slate-700 border-slate-200 hover:border-teal-600/40 hover:bg-white'
        }`}
      >
        <span className="truncate max-w-[165px]">{buttonText}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg z-40 py-2">
          <div className="flex items-center justify-between px-3 pb-2 mb-1 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-800">{label}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChange([...options])}
                className="text-xs text-teal-700 hover:text-teal-800 font-medium cursor-pointer"
              >
                Select All
              </button>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-xs text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto px-1">
            {options.length === 0 ? (
              <p className="px-2.5 py-2 text-xs text-slate-400">No options available</p>
            ) : (
              options.map((opt) => {
                const checked = selected.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleOption(opt)}
                    className="w-full px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span className="truncate">{opt}</span>
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface FilterBarProps {
  options: FilterOptions;
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  filteredCount: number;
  totalCount: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  options,
  filters,
  onChange,
  onReset,
  filteredCount,
  totalCount,
}) => {
  const activeFilterCount =
    filters.departments.length +
    filters.jobLevels.length +
    filters.locations.length +
    filters.workModes.length +
    filters.overtimes.length;

  return (
    <div className="bg-white border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 py-3">
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
            <Filter className="w-3.5 h-3.5 text-teal-700" />
            <span>Filters</span>
          </span>
          <MultiSelectDropdown
            label="Department"
            options={options.departments}
            selected={filters.departments}
            onChange={(departments) => onChange({ ...filters, departments })}
          />
          <MultiSelectDropdown
            label="Job Level"
            options={options.jobLevels}
            selected={filters.jobLevels}
            onChange={(jobLevels) => onChange({ ...filters, jobLevels })}
          />
          <MultiSelectDropdown
            label="Location"
            options={options.locations}
            selected={filters.locations}
            onChange={(locations) => onChange({ ...filters, locations })}
          />
          <MultiSelectDropdown
            label="Work Mode"
            options={options.workModes}
            selected={filters.workModes}
            onChange={(workModes) => onChange({ ...filters, workModes })}
          />
          <MultiSelectDropdown
            label="Overtime"
            options={options.overtimes}
            selected={filters.overtimes}
            onChange={(overtimes) => onChange({ ...filters, overtimes })}
          />

          <button
            type="button"
            disabled={activeFilterCount === 0}
            onClick={onReset}
            className={`h-9 px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              activeFilterCount > 0
                ? 'border-teal-200 bg-teal-50/80 hover:bg-teal-100 text-teal-800 cursor-pointer'
                : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              Reset Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>
        </div>

        <div className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
          Active Scope:{' '}
          <span className="font-semibold text-slate-900">
            {filteredCount.toLocaleString()}
          </span>{' '}
          / {totalCount.toLocaleString()} employees
        </div>
      </div>
    </div>
  );
};
