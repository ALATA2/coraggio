import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { GLOSSARY } from '../data/glossary';
import { useApp } from '../context/AppContext';

interface GlossaryTermProps {
  termKey: string;
  customLabel?: string;
  className?: string;
}

export const GlossaryTerm: React.FC<GlossaryTermProps> = ({ termKey, customLabel, className = '' }) => {
  const { viewMode } = useApp();
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY[termKey];

  if (!entry) {
    return <span className={className}>{customLabel ?? termKey}</span>;
  }

  const label = customLabel ?? (viewMode === 'simple' ? entry.simpleLabel : entry.expertLabel);

  return (
    <span
      className={`relative inline-flex items-center gap-1 group ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <span className="border-b border-dotted border-slate-400/70 dark:border-slate-500/70 cursor-help">
        {label}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={`Spiegazione: ${entry.expertLabel}`}
        className="text-slate-400 hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="tooltip"
          className="absolute z-50 bottom-full left-0 mb-2 w-72 sm:w-80 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl text-left pointer-events-none"
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{entry.simpleLabel}</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
              {entry.expertLabel}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{entry.shortTooltip}</p>
          {entry.example && (
            <p className="mt-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 rounded-lg px-2 py-1">
              Esempio: {entry.example}
            </p>
          )}
        </div>
      )}
    </span>
  );
};
