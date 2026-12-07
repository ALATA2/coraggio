import React from 'react';
import { ShieldAlert } from 'lucide-react';

export const DisclaimerBanner: React.FC = () => {
  return (
    <footer className="mt-10 border-t border-slate-200 dark:border-slate-800/90 bg-slate-100/70 dark:bg-surface-900/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
        <p className="leading-relaxed">
          <strong className="text-slate-800 dark:text-slate-200">Disclaimer Educativo e Analitico:</strong>{' '}
          AlphaCompass è uno strumento software client-side a scopo esclusivamente educativo, informativo e di supporto
          all’analisi quantitativa. I punteggi, i livelli operativi (Ingresso, Take-Profit, Stop-Loss) e le simulazioni
          non costituiscono in alcun modo consulenza finanziaria personalizzata, raccomandazione di investimento o
          sollecitazione al pubblico risparmio. Gli investimenti azionari comportano il rischio di perdita del capitale.
        </p>
      </div>
    </footer>
  );
};
