import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Filter,
  Layers,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SECTOR_OUTLOOKS } from '../data/macroContext';
import { formatCurrency } from '../engine/decisionEngine';
import { MarketRegion, SectorName, ValuationVerdict } from '../types/market';
import { ActionVerdictBadge, ScorePill, ValuationBadge } from '../components/VerdictBadge';

type ScreenerApproach = 'topdown' | 'bottomup';
type SortKey = 'score' | 'upside' | 'alpha' | 'dividend' | 'volatility';

export const ScreenerPage: React.FC = () => {
  const { stocks, decisionsMap, viewMode } = useApp();
  const [searchParams] = useSearchParams();

  const initialMode: ScreenerApproach = searchParams.get('mode') === 'bottomup' ? 'bottomup' : 'topdown';
  const initialSector = searchParams.get('sector') as SectorName | null;

  const [approach, setApproach] = useState<ScreenerApproach>(initialMode);
  const [selectedSectors, setSelectedSectors] = useState<SectorName[]>(
    initialSector
      ? [initialSector]
      : SECTOR_OUTLOOKS.filter((s) => s.cyclePhase === 'Favorito').map((s) => s.sector)
  );

  // Filtri Bottom-Up
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<MarketRegion | 'Tutti'>('Tutti');
  const [valuationFilter, setValuationFilter] = useState<ValuationVerdict | 'Tutti'>('Tutti');
  const [minScore, setMinScore] = useState(50);
  const [minRevGrowth, setMinRevGrowth] = useState(-20);
  const [maxDebtEquity, setMaxDebtEquity] = useState(2.5);
  const [minDivYield, setMinDivYield] = useState(0);
  const [maxGeoRisk, setMaxGeoRisk] = useState(100);
  const [onlyPositiveAlpha, setOnlyPositiveAlpha] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('score');

  const toggleSector = (sec: SectorName) => {
    setSelectedSectors((prev) => (prev.includes(sec) ? prev.filter((s) => s !== sec) : [...prev, sec]));
  };

  const applyPreset = (preset: 'value' | 'income' | 'growth' | 'safe') => {
    setApproach('bottomup');
    setQuery('');
    setRegionFilter('Tutti');
    if (preset === 'value') {
      setValuationFilter('Sottovalutato');
      setMinScore(60);
      setMinRevGrowth(0);
      setMaxDebtEquity(1.5);
      setMinDivYield(0);
      setMaxGeoRisk(75);
      setOnlyPositiveAlpha(true);
      setSortBy('upside');
    } else if (preset === 'income') {
      setValuationFilter('Tutti');
      setMinScore(55);
      setMinRevGrowth(-5);
      setMaxDebtEquity(1.6);
      setMinDivYield(3.0);
      setMaxGeoRisk(65);
      setOnlyPositiveAlpha(false);
      setSortBy('dividend');
    } else if (preset === 'growth') {
      setValuationFilter('Tutti');
      setMinScore(65);
      setMinRevGrowth(12);
      setMaxDebtEquity(1.0);
      setMinDivYield(0);
      setMaxGeoRisk(90);
      setOnlyPositiveAlpha(true);
      setSortBy('alpha');
    } else if (preset === 'safe') {
      setValuationFilter('Tutti');
      setMinScore(65);
      setMinRevGrowth(3);
      setMaxDebtEquity(1.2);
      setMinDivYield(0.5);
      setMaxGeoRisk(40);
      setOnlyPositiveAlpha(false);
      setSortBy('volatility');
    }
  };

  const resetBottomUp = () => {
    setQuery('');
    setRegionFilter('Tutti');
    setValuationFilter('Tutti');
    setMinScore(0);
    setMinRevGrowth(-20);
    setMaxDebtEquity(2.5);
    setMinDivYield(0);
    setMaxGeoRisk(100);
    setOnlyPositiveAlpha(false);
    setSortBy('score');
  };

  const filtered = useMemo(() => {
    const items = stocks
      .map((stock) => ({ stock, decision: decisionsMap[stock.ticker] }))
      .filter(({ stock, decision }) => {
        if (approach === 'topdown') {
          if (selectedSectors.length > 0 && !selectedSectors.includes(stock.sector)) return false;
          if (regionFilter !== 'Tutti' && stock.region !== regionFilter) return false;
          return true;
        }
        // Bottom-Up
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          if (
            !stock.ticker.toLowerCase().includes(q) &&
            !stock.name.toLowerCase().includes(q) &&
            !stock.sector.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        if (regionFilter !== 'Tutti' && stock.region !== regionFilter) return false;
        if (valuationFilter !== 'Tutti' && decision.valuationVerdict !== valuationFilter) return false;
        if (decision.compositeScore < minScore) return false;
        if (stock.fundamentals.revenueGrowthPct < minRevGrowth) return false;
        if (stock.fundamentals.debtToEquity > maxDebtEquity) return false;
        if (stock.fundamentals.dividendYieldPct < minDivYield) return false;
        if (stock.geopolitics.geopoliticalRiskIndex > maxGeoRisk) return false;
        if (onlyPositiveAlpha && decision.expectedAlphaPct <= 0) return false;
        return true;
      });

    items.sort((a, b) => {
      if (sortBy === 'score') return b.decision.compositeScore - a.decision.compositeScore;
      if (sortBy === 'upside') return b.decision.upsidePct - a.decision.upsidePct;
      if (sortBy === 'alpha') return b.decision.expectedAlphaPct - a.decision.expectedAlphaPct;
      if (sortBy === 'dividend') return b.stock.fundamentals.dividendYieldPct - a.stock.fundamentals.dividendYieldPct;
      return a.stock.advanced.annualizedVolatilityPct - b.stock.advanced.annualizedVolatilityPct;
    });

    return items;
  }, [
    stocks,
    decisionsMap,
    approach,
    selectedSectors,
    query,
    regionFilter,
    valuationFilter,
    minScore,
    minRevGrowth,
    maxDebtEquity,
    minDivYield,
    maxGeoRisk,
    onlyPositiveAlpha,
    sortBy,
  ]);

  return (
    <div className="space-y-6">
      {/* Header & Mode Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Fase 1 • Flusso Operativo a Imbuto
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight mt-1">Scrematura & Selezione Titoli</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {viewMode === 'simple'
              ? 'Scegli se partire dai settori più favoriti oggi (Top-Down) oppure cercare direttamente aziende solide “in saldo” (Bottom-Up).'
              : 'Filtra l’universo azionario con metodologia Top-Down (regime macro-geopolitico → settori) o Bottom-Up (multipli, crescita, debito, alpha).'}
          </p>
        </div>

        {/* Toggle Top-Down vs Bottom-Up */}
        <div className="inline-flex p-1 rounded-2xl bg-slate-200/80 dark:bg-slate-800/90 border border-slate-300/60 dark:border-slate-700 self-start">
          <button
            type="button"
            onClick={() => setApproach('topdown')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              approach === 'topdown'
                ? 'bg-white dark:bg-emerald-500 text-slate-900 dark:text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            Approccio Top-Down
          </button>
          <button
            type="button"
            onClick={() => setApproach('bottomup')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              approach === 'bottomup'
                ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Approccio Bottom-Up
          </button>
        </div>
      </div>

      {/* PANEL 1: TOP-DOWN */}
      {approach === 'topdown' && (
        <section className="card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">
                1. Seleziona i Settori in base al Quadro Macro & Geopolitico
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Clicca uno o più settori per filtrare i migliori titoli al loro interno. Di default sono selezionati i settori favoriti.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setSelectedSectors(SECTOR_OUTLOOKS.filter((s) => s.cyclePhase === 'Favorito').map((s) => s.sector))
                }
                className="px-2.5 py-1 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-semibold"
              >
                Solo Favoriti
              </button>
              <button
                type="button"
                onClick={() => setSelectedSectors(SECTOR_OUTLOOKS.map((s) => s.sector))}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold"
              >
                Tutti i Settori
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {SECTOR_OUTLOOKS.map((sec) => {
              const selected = selectedSectors.includes(sec.sector);
              const phaseColor =
                sec.cyclePhase === 'Favorito'
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/12'
                  : sec.cyclePhase === 'Neutrale'
                  ? 'text-amber-600 dark:text-amber-400 bg-amber-500/12'
                  : 'text-rose-600 dark:text-rose-400 bg-rose-500/12';
              return (
                <button
                  key={sec.sector}
                  type="button"
                  onClick={() => toggleSector(sec.sector)}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    selected
                      ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-surface-850/60 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${phaseColor}`}>{sec.cyclePhase}</span>
                    <span className="font-mono text-xs font-bold">{sec.macroScore}/100</span>
                  </div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100 leading-snug">{sec.sector}</div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {viewMode === 'simple' ? sec.driversSimple : sec.driversExpert}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* PANEL 2: BOTTOM-UP */}
      {approach === 'bottomup' && (
        <section className="card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-sky-500" /> Filtri Rapidi:
              </span>
              <button
                type="button"
                onClick={() => applyPreset('value')}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
              >
                Aziende in Saldo (Value)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('income')}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
              >
                Alti Dividendi (&gt;3%)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('growth')}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-500/12 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20"
              >
                Alta Crescita & Alpha
              </button>
              <button
                type="button"
                onClick={() => applyPreset('safe')}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20"
              >
                Difensivi & Basso Rischio Geo
              </button>
            </div>
            <button
              type="button"
              onClick={resetBottomUp}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 underline"
            >
              Azzera filtri
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Cerca Titolo o Settore
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="es. NVDA, UCG, Farmaceutico..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Mercato */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Area Geografica
              </label>
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value as MarketRegion | 'Tutti')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 text-xs"
              >
                <option value="Tutti">Tutti i Mercati</option>
                <option value="Italia">Italia (FTSE MIB)</option>
                <option value="Europa">Europa (EuroStoxx)</option>
                <option value="USA">Stati Uniti (NYSE/NASDAQ)</option>
                <option value="Asia">Asia (ADR)</option>
              </select>
            </div>

            {/* Valutazione */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Verdetto Valutazione
              </label>
              <select
                value={valuationFilter}
                onChange={(e) => setValuationFilter(e.target.value as ValuationVerdict | 'Tutti')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 text-xs"
              >
                <option value="Tutti">Tutte le Valutazioni</option>
                <option value="Sottovalutato">Solo Sottovalutati (“in saldo”)</option>
                <option value="Equo">Prezzo Equo</option>
                <option value="Sopravvalutato">Sopravvalutati</option>
              </select>
            </div>

            {/* Score Minimo */}
            <div>
              <label className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                <span>Score Minimo</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">{minScore}/100</span>
              </label>
              <input
                type="range"
                min={0}
                max={85}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            {/* Crescita Ricavi */}
            <div>
              <label className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                <span>Crescita Ricavi Min.</span>
                <span className="font-mono">{minRevGrowth}%</span>
              </label>
              <input
                type="range"
                min={-20}
                max={35}
                value={minRevGrowth}
                onChange={(e) => setMinRevGrowth(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </div>

            {/* Max Debito/Equity */}
            <div>
              <label className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                <span>Max Debito / Patrimonio</span>
                <span className="font-mono">{maxDebtEquity.toFixed(1)}x</span>
              </label>
              <input
                type="range"
                min={0.2}
                max={2.5}
                step={0.1}
                value={maxDebtEquity}
                onChange={(e) => setMaxDebtEquity(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </div>

            {/* Dividendo Minimo */}
            <div>
              <label className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                <span>Dividendo Minimo</span>
                <span className="font-mono">{minDivYield.toFixed(1)}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={7}
                step={0.5}
                value={minDivYield}
                onChange={(e) => setMinDivYield(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            {/* Max Rischio Geopolitico */}
            <div>
              <label className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                <span>Max Rischio Geopolitico</span>
                <span className="font-mono">{maxGeoRisk}/100</span>
              </label>
              <input
                type="range"
                min={25}
                max={100}
                step={5}
                value={maxGeoRisk}
                onChange={(e) => setMaxGeoRisk(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={onlyPositiveAlpha}
                onChange={(e) => setOnlyPositiveAlpha(e.target.checked)}
                className="rounded accent-emerald-500"
              />
              Mostra solo titoli con Alpha atteso positivo (attesi battere il mercato)
            </label>
          </div>
        </section>
      )}

      {/* Results Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Filter className="w-4 h-4 text-emerald-500" />
          <span>{filtered.length} titoli candidati trovati</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {approach === 'topdown' && (
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value as MarketRegion | 'Tutti')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900"
            >
              <option value="Tutti">Tutte le Aree</option>
              <option value="Italia">Solo Italia</option>
              <option value="Europa">Solo Europa</option>
              <option value="USA">Solo USA</option>
              <option value="Asia">Solo Asia</option>
            </select>
          )}

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-500">Ordina:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="bg-transparent font-semibold focus:outline-none"
            >
              <option value="score">Score Globale</option>
              <option value="upside">Sconto Fair Value</option>
              <option value="alpha">Potenziale Alpha</option>
              <option value="dividend">Dividendo %</option>
              <option value="volatility">Minor Volatilità</option>
            </select>
          </div>
        </div>
      </div>

      {/* Candidate Cards Grid */}
      {filtered.length === 0 ? (
        <div className="card p-10 text-center space-y-2">
          <p className="font-bold text-slate-700 dark:text-slate-200">Nessun titolo corrisponde ai criteri selezionati.</p>
          <p className="text-xs text-slate-500">Prova ad allargare uno dei filtri o selezionare più settori.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(({ stock, decision }) => (
            <Link
              key={stock.ticker}
              to={`/stock/${stock.ticker}`}
              className="card p-5 hover:border-emerald-500/60 hover:shadow-md transition-all flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-base group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                        {stock.ticker}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                        {stock.country}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300">{stock.name}</div>
                    <div className="text-[11px] text-slate-400">{stock.sector}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <ScorePill score={decision.compositeScore} />
                    <ActionVerdictBadge verdict={decision.actionVerdict} />
                  </div>
                </div>

                {/* Key Metrics Row */}
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="card-muted p-2.5">
                    <div className="text-[10px] text-slate-500">Prezzo / FV</div>
                    <div className="font-mono font-bold tabular-nums mt-0.5">
                      {formatCurrency(stock.price, stock.currency)}
                    </div>
                    <div
                      className={`font-mono text-[11px] font-semibold ${
                        decision.upsidePct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {decision.upsidePct >= 0 ? '+' : ''}
                      {decision.upsidePct}% FV
                    </div>
                  </div>

                  <div className="card-muted p-2.5">
                    <div className="text-[10px] text-slate-500">Alpha / Div.</div>
                    <div
                      className={`font-mono font-bold tabular-nums mt-0.5 ${
                        decision.expectedAlphaPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {decision.expectedAlphaPct >= 0 ? '+' : ''}
                      {decision.expectedAlphaPct}% α
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      Div {stock.fundamentals.dividendYieldPct}%
                    </div>
                  </div>

                  <div className="card-muted p-2.5">
                    <div className="text-[10px] text-slate-500">Quota / Vol.</div>
                    <div className="font-mono font-bold tabular-nums mt-0.5">
                      €{decision.recommendedAllocationEur.toLocaleString('it-IT')}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      Vol {stock.advanced.annualizedVolatilityPct}%
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {viewMode === 'simple' ? stock.descriptionSimple : decision.actionSummaryExpert}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <ValuationBadge verdict={decision.valuationVerdict} />
                  {decision.anomalies.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="w-3 h-3" />
                      {decision.anomalies.length} alert
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                  Piano d’azione
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
