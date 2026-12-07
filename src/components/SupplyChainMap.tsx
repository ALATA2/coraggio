import React from 'react';
import { Globe2 } from 'lucide-react';
import { SupplyChainRegionExposure } from '../types/market';

interface SupplyChainMapProps {
  regions: SupplyChainRegionExposure[];
}

export const SupplyChainMap: React.FC<SupplyChainMapProps> = ({ regions }) => {
  const badgeStyle = (lvl: SupplyChainRegionExposure['riskLevel']) => {
    if (lvl === 'Critico') return 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border-rose-500/40';
    if (lvl === 'Alto') return 'bg-orange-500/20 text-orange-600 dark:text-orange-300 border-orange-500/40';
    if (lvl === 'Medio') return 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40';
    return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
        <Globe2 className="w-4 h-4 text-sky-500" />
        Supply Chain Mapping (Ricavi • Fabbriche • Fornitori vs Aree di Rischio)
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {regions.map((r) => (
          <div key={r.region} className="card-muted p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">{r.region}</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${badgeStyle(r.riskLevel)}`}>
                Rischio {r.riskLevel}
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300 mb-0.5">
                  <span>Ricavi</span>
                  <span className="font-mono font-semibold tabular-nums">{r.revenuePct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-sky-500" style={{ width: `${r.revenuePct}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300 mb-0.5">
                  <span>Fabbriche / Operazioni</span>
                  <span className="font-mono font-semibold tabular-nums">{r.manufacturingPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      r.riskLevel === 'Critico'
                        ? 'bg-rose-500'
                        : r.riskLevel === 'Alto'
                        ? 'bg-orange-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${r.manufacturingPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300 mb-0.5">
                  <span>Fornitori Critici</span>
                  <span className="font-mono font-semibold tabular-nums">{r.supplierPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-indigo-500" style={{ width: `${r.supplierPct}%` }} />
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug pt-1 border-t border-slate-200/70 dark:border-slate-800">
              {r.riskFactor}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
