import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  Filter,
  Globe2,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Briefcase,
  Minus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MACRO_INDICATORS, MACRO_SNAPSHOT, SECTOR_OUTLOOKS } from '../data/macroContext';
import { HORIZON_META, HORIZON_WEIGHTS } from '../engine/scoringEngine';
import { formatCurrency } from '../engine/decisionEngine';
import { ActionVerdictBadge, ScorePill, ValuationBadge } from '../components/VerdictBadge';

export const DashboardPage: React.FC = () => {
  const { stocks, decisionsMap, profile, viewMode, portfolioAnalytics } = useApp();

  const rankedStocks = [...stocks]
    .map((stock) => ({ stock, decision: decisionsMap[stock.ticker] }))
    .sort((a, b) => b.decision.compositeScore - a.decision.compositeScore);

  const topOpportunities = rankedStocks.slice(0, 6);
  const favoredSectors = SECTOR_OUTLOOKS.filter((s) => s.cyclePhase === 'Favorito');
  const horizonInfo = HORIZON_META[profile.horizon];
  const weights = HORIZON_WEIGHTS[profile.horizon];

  const weightBars = [
    { label: 'A. Fondamentali', pct: Math.round(weights.fundamentals * 100), color: 'bg-emerald-500' },
    { label: 'B. Settore', pct: Math.round(weights.sector * 100), color: 'bg-teal-500' },
    { label: 'C. Macro', pct: Math.round(weights.macro * 100), color: 'bg-sky-500' },
    { label: 'D. Geopolitica', pct: Math.round(weights.geopolitics * 100), color: 'bg-indigo-500' },
    { label: 'E. Tecnica/Micro', pct: Math.round(weights.technicals * 100), color: 'bg-amber-500' },
    { label: 'F. NLP/Quant', pct: Math.round(weights.advanced * 100), color: 'bg-purple-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner & 3-Step Funnel */}
      <section className="card p-6 bg-gradient-to-br from-white via-white to-emerald-50/60 dark:from-surface-900 dark:via-surface-900 dark:to-emerald-950/25">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              <Compass className="w-3.5 h-3.5" />
              <span>Scenario {MACRO_SNAPSHOT.updatedAt}: {MACRO_SNAPSHOT.globalRegimeLabel}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {viewMode === 'simple'
                ? 'Trasforma i dati di mercato in un piano d’azione chiaro e numerico.'
                : 'Motore Multifattoriale A–F & Decision Support Client-Side'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {viewMode === 'simple'
                ? MACRO_SNAPSHOT.globalRegimeSimple
                : `Scoring dinamico client-side su ${stocks.length} titoli multi-mercato (USA, FTSE MIB, Europa, Asia). VIX ${MACRO_SNAPSHOT.vixCurrent} • Spread BTP-Bund ${MACRO_SNAPSHOT.btpBundSpreadBps} bps • Flight-to-Safety: ${MACRO_SNAPSHOT.flightToSafetySignal}.`}
            </p>
          </div>

          {/* 3-Phase Quick Workflow Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
            <Link
              to="/screener"
              className="group p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-surface-850 hover:border-emerald-500/50 transition"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400">FASE 1</span>
                <Filter className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 transition" />
              </div>
              <div className="font-bold text-sm">Screener</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Top-Down & Bottom-Up</div>
            </Link>

            <Link
              to={`/stock/${topOpportunities[0]?.stock.ticker ?? 'MSFT'}`}
              className="group p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-surface-850 hover:border-sky-500/50 transition"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-mono font-bold text-sky-600 dark:text-sky-400">FASE 2</span>
                <ShieldCheck className="w-4 h-4 text-slate-400 group-hover:text-sky-500 transition" />
              </div>
              <div className="font-bold text-sm">Analisi Titolo</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">5 Output & Piano Numerico</div>
            </Link>

            <Link
              to="/portfolio"
              className="group p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-surface-850 hover:border-indigo-500/50 transition"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400">FASE 3</span>
                <Briefcase className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 transition" />
              </div>
              <div className="font-bold text-sm">Portafoglio</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {portfolioAnalytics.allDisciplineAlerts.length} alert disciplina
              </div>
            </Link>
          </div>
        </div>

        {/* Dynamic Horizon Weight Strip */}
        <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Pesi Attivi — {horizonInfo.label} ({horizonInfo.subtitle}):
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              {viewMode === 'simple' ? horizonInfo.weightSummarySimple : horizonInfo.weightSummaryExpert}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-slate-200 dark:bg-slate-800">
            {weightBars.map((b) => (
              <div
                key={b.label}
                className={`${b.color} h-full transition-all duration-300`}
                style={{ width: `${b.pct}%` }}
                title={`${b.label}: ${b.pct}%`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            {weightBars.map((b) => (
              <span key={b.label} className="inline-flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${b.color}`} />
                {b.label}: <strong className="text-slate-700 dark:text-slate-200 font-mono">{b.pct}%</strong>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Portfolio Discipline Strip (if active alerts) */}
      {portfolioAnalytics.allDisciplineAlerts.length > 0 && (
        <section className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-amber-100">
                Check-up Disciplina Portafoglio: {portfolioAnalytics.allDisciplineAlerts.length} segnali attivi
              </h2>
              <p className="text-xs text-slate-700 dark:text-amber-200/80 mt-0.5">
                {portfolioAnalytics.allDisciplineAlerts
                  .slice(0, 2)
                  .map((a) => `${a.ticker}: ${viewMode === 'simple' ? a.titleSimple : a.titleExpert}`)
                  .join(' • ')}
              </p>
            </div>
          </div>
          <Link
            to="/portfolio"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition shrink-0"
          >
            Apri Portafoglio
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>
      )}

      {/* Macro & Geopolitical Indicators (Cat C & D) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-sky-500" />
            Quadro Macroeconomico & Geopolitico (Categorie C & D)
          </h2>
          <Link to="/screener" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
            Usa nello Screener Top-Down →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {MACRO_INDICATORS.map((ind) => (
            <div key={ind.id} className="card p-4 flex flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {viewMode === 'simple' ? ind.nameSimple : ind.nameExpert}
                  </div>
                  <div className="text-lg font-extrabold font-mono tabular-nums mt-0.5">{ind.value}</div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    ind.impact === 'positivo'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : ind.impact === 'negativo'
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {ind.trend === 'up' ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : ind.trend === 'down' ? (
                    <TrendingDown className="w-3 h-3" />
                  ) : (
                    <Minus className="w-3 h-3" />
                  )}
                  {ind.impact}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {viewMode === 'simple' ? ind.noteSimple : ind.noteExpert}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Top Opportunities Table */}
      <section className="card overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">
              Migliori Opportunità per Orizzonte “{horizonInfo.label}”
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Classifica ricalcolata istantaneamente sul capitale configurato (€{profile.totalCapitalEur.toLocaleString('it-IT')}, profilo {profile.riskProfile}).
            </p>
          </div>
          <Link
            to="/screener"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-emerald-500/50 transition"
          >
            Esplora tutti i {stocks.length} titoli
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-surface-850/70">
                <th className="py-3 px-4 font-semibold">Titolo</th>
                <th className="py-3 px-3 font-semibold">Score</th>
                <th className="py-3 px-3 font-semibold">Verdetto</th>
                <th className="py-3 px-3 font-semibold">Prezzo / Fair Value</th>
                <th className="py-3 px-3 font-semibold">Ingresso Ottimale</th>
                <th className="py-3 px-3 font-semibold">Quota Suggerita</th>
                <th className="py-3 px-3 font-semibold">Alpha Atteso</th>
                <th className="py-3 px-4 text-right font-semibold">Scheda</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
              {topOpportunities.map(({ stock, decision }) => (
                <tr
                  key={stock.ticker}
                  className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <Link to={`/stock/${stock.ticker}`} className="group">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 dark:text-white group-hover:text-emerald-500">
                          {stock.ticker}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                          {stock.region}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                        {stock.name} • {stock.sector}
                      </div>
                    </Link>
                  </td>
                  <td className="py-3.5 px-3">
                    <ScorePill score={decision.compositeScore} />
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex flex-col items-start gap-1">
                      <ActionVerdictBadge verdict={decision.actionVerdict} />
                      <ValuationBadge verdict={decision.valuationVerdict} />
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-mono tabular-nums text-xs">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {formatCurrency(stock.price, stock.currency)}
                    </div>
                    <div className={decision.upsidePct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                      FV {formatCurrency(decision.fairValue, stock.currency)} ({decision.upsidePct >= 0 ? '+' : ''}
                      {decision.upsidePct}%)
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                    {formatCurrency(decision.entryPriceMin, stock.currency)} – {formatCurrency(decision.entryPriceMax, stock.currency)}
                    <div className="text-[11px] text-rose-500">SL: {formatCurrency(decision.stopLoss, stock.currency)}</div>
                  </td>
                  <td className="py-3.5 px-3 font-mono tabular-nums text-xs">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      €{decision.recommendedAllocationEur.toLocaleString('it-IT')}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {decision.recommendedAllocationPct}% cap. (~{decision.recommendedShares} az.)
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-mono tabular-nums text-xs font-bold">
                    <span className={decision.expectedAlphaPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                      {decision.expectedAlphaPct >= 0 ? '+' : ''}
                      {decision.expectedAlphaPct}%
                    </span>
                    <div className="text-[10px] font-normal text-slate-500">vs {stock.benchmark}</div>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      to={`/stock/${stock.ticker}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500 hover:text-white text-xs font-semibold transition"
                    >
                      Analizza
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Favored Sectors Quick Glance */}
      <section className="space-y-3">
        <h2 className="text-base font-bold">Settori Favoriti dal Ciclo Macro Attuale (Top-Down)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {favoredSectors.map((sec) => (
            <Link
              key={sec.sector}
              to={`/screener?mode=topdown&sector=${encodeURIComponent(sec.sector)}`}
              className="card p-4 hover:border-emerald-500/50 transition group"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-bold text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                  {sec.sector}
                </span>
                <ScorePill score={sec.macroScore} />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {viewMode === 'simple' ? sec.driversSimple : sec.driversExpert}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
