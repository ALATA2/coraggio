import React from 'react';
import { ActionVerdict, ValuationVerdict } from '../types/market';

export const ActionVerdictBadge: React.FC<{ verdict: ActionVerdict; size?: 'sm' | 'md' | 'lg' }> = ({
  verdict,
  size = 'sm',
}) => {
  const map: Record<ActionVerdict, string> = {
    ACQUISTA: 'badge-buy',
    ACCUMULA: 'badge-accumulate',
    MANTIENI: 'badge-hold',
    RIDUCI: 'badge-reduce',
    EVITA: 'badge-avoid',
  };

  const sizeCls =
    size === 'lg'
      ? 'px-3.5 py-1.5 text-sm font-extrabold tracking-wide'
      : size === 'md'
      ? 'px-2.5 py-1 text-xs font-bold tracking-wide'
      : 'px-2 py-0.5 text-[11px] font-bold tracking-wide';

  return <span className={`inline-flex items-center rounded-full ${sizeCls} ${map[verdict]}`}>{verdict}</span>;
};

export const ValuationBadge: React.FC<{ verdict: ValuationVerdict }> = ({ verdict }) => {
  const cls =
    verdict === 'Sottovalutato'
      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
      : verdict === 'Sopravvalutato'
      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
      : 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30';

  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cls}`}>{verdict}</span>;
};

export const ScorePill: React.FC<{ score: number }> = ({ score }) => {
  const cls =
    score >= 73
      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
      : score >= 58
      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
      : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';

  return (
    <span className={`inline-flex items-center font-mono font-bold tabular-nums px-2 py-0.5 rounded-lg text-xs border ${cls}`}>
      {score}/100
    </span>
  );
};
