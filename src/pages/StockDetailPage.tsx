import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  Building2,
  CheckCircle2,
  Cpu,
  Globe2,
  LineChart,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  Target,
  TrendingUp,
  Layers,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../engine/decisionEngine';
import { ActionVerdictBadge, ScorePill, ValuationBadge } from '../components/VerdictBadge';
import { GlossaryTerm } from '../components/GlossaryTerm';
import { PriceActionChart } from '../components/PriceActionChart';
import { ScoreRadarChart } from '../components/ScoreRadarChart';
import { SupplyChainMap } from '../components/SupplyChainMap';

type CategoryTab = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export const StockDetailPage: React.FC = () => {
  const { ticker } = useParams<{ ticker: string }>();
  const navigate = useNavigate();
  const {
    stocks,
    decisionsMap,
    viewMode,
    profile,
    addPosition,
    refreshLivePrices,
    isRefreshingLive,
  } = useApp();

  const stock = stocks.find((s) => s.ticker.toUpperCase() === (ticker ?? 'MSFT').toUpperCase()) ?? stocks[0];
  const decision = decisionsMap[stock.ticker];

  const [activeTab, setActiveTab] = useState<CategoryTab>('A');
  const [showAddModal, setShowAddModal] = useState(false);
  const [sharesInput, setSharesInput] = useState(String(Math.max(1, decision.recommendedShares)));
  const [buyPriceInput, setBuyPriceInput] = useState(String(stock.price));
  const [thesisInput, setThesisInput] = useState(stock.thesisHighlights[0] ?? '');
  const [addedToast, setAddedToast] = useState<string | null>(null);
  const [liveMsg, setLiveMsg] = useState<string | null>(null);

  const handleOpenAddModal = () => {
    setSharesInput(String(Math.max(1, decision.recommendedShares)));
    setBuyPriceInput(String(stock.price));
    setThesisInput(stock.thesisHighlights[0] ?? '');
    setShowAddModal(true);
  };

  const handleAddToPortfolio = (e: React.FormEvent) => {
    e.preventDefault();
    const shares = Math.max(0.01, parseFloat(sharesInput) || 1);
    const avgBuyPrice = Math.max(0.01, parseFloat(buyPriceInput) || stock.price);
    addPosition({
      ticker: stock.ticker,
      shares,
      avgBuyPrice,
      purchaseDate: new Date().toISOString().slice(0, 10),
      initialThesis: thesisInput.trim() || stock.thesisHighlights[0] || 'Acquisto da scheda decisionale.',
      initialCompositeScore: decision.compositeScore,
      customStopLoss: decision.stopLoss,
      customTakeProfit: decision.takeProfit1,
    });
    setShowAddModal(false);
    setAddedToast(`${stock.ticker} aggiunto al portafoglio (${shares} azioni a ${formatCurrency(avgBuyPrice, stock.currency)}).`);
    setTimeout(() => setAddedToast(null), 5000);
  };

  const handleLiveRefresh = async () => {
    const res = await refreshLivePrices(stock.ticker);
    setLiveMsg(res.message);
    setTimeout(() => setLiveMsg(null), 5000);
  };

  const tabs: { id: CategoryTab; label: string; score: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'A', label: viewMode === 'simple' ? 'A. Bilancio & Azienda' : 'A. Fondamentali', score: decision.categoryScores.fundamentals, icon: Building2 },
    { id: 'B', label: viewMode === 'simple' ? 'B. Settore & Rivali' : 'B. Settore & Moat', score: decision.categoryScores.sector, icon: Layers },
    { id: 'C', label: 'C. Macroeconomia', score: decision.categoryScores.macro, icon: TrendingUp },
    { id: 'D', label: viewMode === 'simple' ? 'D. Geopolitica & Crisi' : 'D. Geopolitica & Supply', score: decision.categoryScores.geopolitics, icon: Globe2 },
    { id: 'E', label: viewMode === 'simple' ? 'E. Grafico & Umore' : 'E. Tecnica & Microstruttura', score: decision.categoryScores.technicals, icon: LineChart },
    { id: 'F', label: viewMode === 'simple' ? 'F. News & Dati Avanzati' : 'F. AltData, NLP & Quant', score: decision.categoryScores.advanced, icon: Cpu },
  ];

  const f = stock.fundamentals;
  const s = stock.sectorData;
  const m = stock.macroSensitivity;
  const g = stock.geopolitics;
  const t = stock.technicals;
  const a = stock.advanced;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Quick Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/screener"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Torna allo Screener
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-slate-500 font-semibold">Cambia Titolo:</label>
          <select
            value={stock.ticker}
            onChange={(e) => navigate(`/stock/${e.target.value}`)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900 text-xs font-semibold"
          >
            {stocks.map((st) => (
              <option key={st.ticker} value={st.ticker}>
                {st.ticker} — {st.name} ({decisionsMap[st.ticker].compositeScore}/100)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleLiveRefresh}
            disabled={isRefreshingLive}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900 text-xs font-semibold hover:border-sky-500/50 transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingLive ? 'animate-spin' : ''}`} />
            Aggiorna Live
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4" />
            Aggiungi al Portafoglio
          </button>
        </div>
      </div>

      {addedToast && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {addedToast}
          </span>
          <Link to="/portfolio" className="underline font-bold">
            Vai al Portafoglio →
          </Link>
        </div>
      )}

      {liveMsg && (
        <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-2.5 text-xs font-medium text-sky-700 dark:text-sky-300">
          {liveMsg}
        </div>
      )}

      {/* Stock Header + Piano d'Azione Numerico */}
      <section className="card p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-2xl font-extrabold">{stock.ticker}</span>
              <span className="text-lg font-bold text-slate-700 dark:text-slate-200">{stock.name}</span>
              <ActionVerdictBadge verdict={decision.actionVerdict} size="lg" />
              <ScorePill score={decision.compositeScore} />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{stock.exchange}</span>
              <span>•</span>
              <span>{stock.sector}</span>
              <span>•</span>
              <span>{stock.country} ({stock.currency})</span>
              <span>•</span>
              <span>Cap: {stock.marketCapB}B</span>
              <span>•</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">{stock.liveDataSource}</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 pt-1 max-w-3xl">{stock.descriptionSimple}</p>
          </div>

          <div className="flex flex-col items-start lg:items-end shrink-0">
            <div className="text-3xl font-extrabold font-mono tabular-nums">
              {formatCurrency(stock.price, stock.currency)}
            </div>
            <div
              className={`text-sm font-mono font-bold ${
                stock.change1dPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
              }`}
            >
              {stock.change1dPct >= 0 ? '+' : ''}
              {stock.change1dPct}% oggi
            </div>
            <div className="text-xs text-slate-500 mt-1">Benchmark: {stock.benchmark}</div>
          </div>
        </div>

        {/* Sintesi Operativa (Semplice vs Esperto) */}
        <div className="p-4 rounded-xl bg-emerald-500/8 border border-emerald-500/25 flex items-start gap-3">
          <Target className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Piano d’Azione Numerico ({viewMode === 'simple' ? 'Spiegazione Semplice' : 'Sintesi Quantitativa'})
            </div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
              {viewMode === 'simple' ? decision.actionSummarySimple : decision.actionSummaryExpert}
            </p>
          </div>
        </div>

        {/* I 4 PILASTRI OPERATIVI: Cosa, Quando Comprare, Quanti Soldi, Quando Vendere */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="card-muted p-4 space-y-1">
            <div className="text-[11px] font-bold uppercase text-slate-500">1. Cosa Fare & Valore</div>
            <div className="flex items-center gap-2">
              <ActionVerdictBadge verdict={decision.actionVerdict} size="md" />
              <ValuationBadge verdict={decision.valuationVerdict} />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 pt-1">
              <GlossaryTerm termKey="fairValue" />:{' '}
              <strong className="font-mono">{formatCurrency(decision.fairValue, stock.currency)}</strong> (
              <span className={decision.upsidePct >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-rose-500 font-bold'}>
                {decision.upsidePct >= 0 ? '+' : ''}
                {decision.upsidePct}%
              </span>
              )
            </div>
            <div className="text-xs text-slate-500">
              Target Orizzonte: <strong className="font-mono text-slate-700 dark:text-slate-200">{formatCurrency(decision.targetPrice, stock.currency)}</strong>
            </div>
          </div>

          <div className="card-muted p-4 space-y-1">
            <div className="text-[11px] font-bold uppercase text-slate-500">2. Quando Comprare (Timing)</div>
            <div className="text-base font-extrabold font-mono text-sky-600 dark:text-sky-400 tabular-nums">
              {formatCurrency(decision.entryPriceMin, stock.currency)} – {formatCurrency(decision.entryPriceMax, stock.currency)}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Probabilità Rialzista: <strong className="font-mono">{decision.bullishProbabilityPct}%</strong>
            </div>
            <div className="text-xs text-slate-500">
              Rapporto Rischio/Rendimento: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{decision.riskRewardRatio}x</strong>
            </div>
          </div>

          <div className="card-muted p-4 space-y-1">
            <div className="text-[11px] font-bold uppercase text-slate-500">
              3. <GlossaryTerm termKey="positionSizing" />
            </div>
            <div className="text-base font-extrabold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
              €{decision.recommendedAllocationEur.toLocaleString('it-IT')} ({decision.recommendedAllocationPct}%)
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Circa <strong className="font-mono">{decision.recommendedShares} azioni</strong> (su €{profile.totalCapitalEur.toLocaleString('it-IT')})
            </div>
            <div className="text-xs text-slate-500">
              <GlossaryTerm termKey="var" />: <strong className="font-mono text-rose-500">-€{decision.var95AmountEur} (-{decision.var95MonthlyPct}%)</strong>
            </div>
          </div>

          <div className="card-muted p-4 space-y-1">
            <div className="text-[11px] font-bold uppercase text-slate-500">4. Quando Vendere (Uscita)</div>
            <div className="text-xs flex justify-between">
              <span className="text-slate-500">
                <GlossaryTerm termKey="takeProfit" customLabel="Take-Profit 1" />:
              </span>
              <strong className="font-mono text-emerald-600 dark:text-emerald-400">{formatCurrency(decision.takeProfit1, stock.currency)}</strong>
            </div>
            <div className="text-xs flex justify-between">
              <span className="text-slate-500">Take-Profit 2 (Esteso):</span>
              <strong className="font-mono text-emerald-600 dark:text-emerald-400">{formatCurrency(decision.takeProfit2, stock.currency)}</strong>
            </div>
            <div className="text-xs flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700">
              <span className="text-slate-500">
                <GlossaryTerm termKey="stopLoss" customLabel="Stop-Loss" />:
              </span>
              <strong className="font-mono text-rose-500">{formatCurrency(decision.stopLoss, stock.currency)}</strong>
            </div>
          </div>
        </div>

        {/* Output #3: Potenziale Alpha & Output #5: Alert Anomalie */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-1">
          {/* Output 3: Alpha */}
          <div className="card-muted p-4 space-y-2">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
              <GlossaryTerm termKey="alpha" /> vs {stock.benchmark}
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl font-extrabold font-mono tabular-nums ${
                  decision.expectedAlphaPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                }`}
              >
                {decision.expectedAlphaPct >= 0 ? '+' : ''}
                {decision.expectedAlphaPct}%
              </span>
              <span className="text-xs text-slate-500">extra-rendimento stimato</span>
            </div>
            <div className="text-xs text-slate-500 space-y-1">
              <div className="flex justify-between">
                <span>Rendimento atteso titolo (incl. div.):</span>
                <strong className="font-mono text-slate-800 dark:text-slate-200">
                  {decision.expectedReturnPct >= 0 ? '+' : ''}
                  {decision.expectedReturnPct}%
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Rendimento atteso {stock.benchmark}:</span>
                <strong className="font-mono text-slate-800 dark:text-slate-200">+{decision.benchmarkExpectedReturnPct}%</strong>
              </div>
              <div className="flex justify-between">
                <span>Volatilità annua attesa:</span>
                <strong className="font-mono text-slate-800 dark:text-slate-200">{decision.annualizedVolatilityPct}%</strong>
              </div>
            </div>
          </div>

          {/* Output 5: Alert Anomalie */}
          <div className="lg:col-span-2 card-muted p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                Alert Anomalie, Inefficienze e Rischi Imminenti ({decision.anomalies.length})
              </div>
            </div>
            {decision.anomalies.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 p-3 rounded-xl">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Nessuna anomalia critica imminente rilevata su calendario, geopolitica o derivati.
              </div>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {decision.anomalies.map((al) => (
                  <div
                    key={al.id}
                    className={`p-2.5 rounded-xl border text-xs ${
                      al.severity === 'critical'
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200'
                        : al.severity === 'warning'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200'
                        : 'bg-sky-500/10 border-sky-500/30 text-sky-900 dark:text-sky-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        {viewMode === 'simple' ? al.titleSimple : al.titleExpert}
                      </span>
                      <span className="text-[10px] font-mono uppercase opacity-75">{al.category}</span>
                    </div>
                    <p className="mt-1 opacity-90 leading-snug">
                      {viewMode === 'simple' ? al.detailSimple : al.detailExpert}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Price Chart + 6-Category Radar */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 card p-5">
          <h2 className="text-sm font-bold mb-3">
            Grafico Prezzo 90 Sedute & Livelli Operativi ({stock.ticker})
          </h2>
          <PriceActionChart stock={stock} decision={decision} />
        </div>

        <div className="card p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold">Profilo Multifattoriale A–F</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Punteggio per singola macro-categoria (0–100) con pesi adattati all’orizzonte selezionato.
            </p>
          </div>
          <ScoreRadarChart scores={decision.categoryScores} weights={decision.weights} />
          <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-bold uppercase text-slate-500">Punti Chiave Tesi</div>
            {stock.thesisHighlights.map((h, i) => (
              <div key={i} className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                <span className="text-emerald-500 font-bold">•</span>
                <span>{h}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Detailed 6 Macro-Categories Inspector (A-F) */}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-surface-850/70 p-2 flex flex-wrap gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition ${
                  active
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`font-mono px-1.5 py-0.5 rounded text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {tab.score}
                </span>
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {/* TAB A: FONDAMENTALI */}
          {activeTab === 'A' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                <MetricBox label="EPS Reale vs Stima" value={`${f.epsActual} vs ${f.epsEstimate}`} sub={`Sorpresa ${f.epsSurprisePct >= 0 ? '+' : ''}${f.epsSurprisePct}%`} positive={f.epsSurprisePct >= 0} />
                <MetricBox label="Crescita Fatturato" value={`${f.revenueGrowthPct >= 0 ? '+' : ''}${f.revenueGrowthPct}%`} sub={`Guidance: ${f.guidanceTone}`} positive={f.revenueGrowthPct > 0} />
                <MetricBox label={<GlossaryTerm termKey="ebitda" />} value={`${f.ebitdaMarginPct}%`} sub={`EBIT: ${f.ebitMarginPct}%`} positive={f.ebitdaMarginPct > 20} />
                <MetricBox label={<GlossaryTerm termKey="fcf" />} value={`${f.fcfBillions}B`} sub={`FCF Yield: ${f.fcfYieldPct}%`} positive={f.fcfYieldPct > 2} />
                <MetricBox label={<GlossaryTerm termKey="debtToEquity" />} value={`${f.debtToEquity}x`} sub={`Cassa: ${f.cashBillions}B | Curr. ${f.currentRatio}x`} positive={f.debtToEquity < 0.8} />
                <MetricBox label={<GlossaryTerm termKey="pe" />} value={`${f.peRatio}x`} sub={`Forward P/E: ${f.forwardPe}x`} positive={f.forwardPe < 28} />
                <MetricBox label={<GlossaryTerm termKey="peg" />} value={`${f.pegRatio}x`} sub={`ROE: ${f.roePct}% | P/B ${f.pbRatio}x`} positive={f.pegRatio <= 1.6} />
                <MetricBox label="Dividendo & Buyback" value={`${f.dividendYieldPct}% Div`} sub={`Buyback ${f.buybackYieldPct}% | Payout ${f.payoutRatioPct}%`} positive={f.dividendYieldPct + f.buybackYieldPct > 2} />
                <MetricBox label="Governance & Insider" value={`${f.governanceScore}/100`} sub={`Insider: ${f.insiderNetActivity}`} positive={f.insiderNetActivity !== 'Vendite nette'} />
                <MetricBox label="R&D & Brevetti" value={`${f.rdToSalesPct}% R&D`} sub={`Brevetti: ${f.patentVelocityScore}/100 | Legale: ${f.litigationRisk}`} positive={f.litigationRisk === 'Basso'} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="card-muted p-3.5">
                  <div className="font-bold text-slate-700 dark:text-slate-200 mb-1">Guidance Management ({f.guidanceTone})</div>
                  <p className="text-slate-600 dark:text-slate-400">{f.guidanceNote}</p>
                </div>
                <div className="card-muted p-3.5">
                  <div className="font-bold text-slate-700 dark:text-slate-200 mb-1">Innovazione & Operazioni Straordinarie</div>
                  <p className="text-slate-600 dark:text-slate-400 mb-1">{f.productPipelineNote}</p>
                  <div className="text-emerald-600 dark:text-emerald-400 font-medium">{f.corporateActions.join(' • ')}</div>
                </div>
                <div className="card-muted p-3.5">
                  <div className="font-bold text-slate-700 dark:text-slate-200 mb-1">CEO & Contenziosi</div>
                  <p className="text-slate-600 dark:text-slate-400">
                    CEO in carica da {f.ceoTenureYears} anni ({f.recentCeoChange ? 'Cambio recente' : 'Stabile'}). {f.litigationNote}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB B: SETTORE & CONCORRENZA */}
          {activeTab === 'B' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <MetricBox label="Posizione & Quota Mercato" value={`#${s.competitorRank} (${s.marketSharePct}%)`} sub={`Ciclo: ${s.sectorLifecycle}`} positive={s.competitorRank <= 2} />
                <MetricBox label="Pressione Supply Chain" value={`${s.supplyChainPressure}/100`} sub="Materie prime, energia, logistica" positive={s.supplyChainPressure < 40} />
                <MetricBox label="Rischio Regolamentazione" value={`${s.regulatoryRisk}/100`} sub={`ESG Score: ${s.esgScore}/100`} positive={s.regulatoryRisk < 50} />
                <MetricBox label="Rischio Disruption Tech" value={`${s.disruptionRisk}/100`} sub={`Forza rel. settore: ${s.sectorRelativeStrength >= 0 ? '+' : ''}${s.sectorRelativeStrength}%`} positive={s.disruptionRisk < 35} />
              </div>
              <div className="card-muted p-4 text-xs">
                <div className="font-bold mb-1.5">Principali Competitor Diretti</div>
                <div className="flex flex-wrap gap-2">
                  {s.mainCompetitors.map((comp) => (
                    <span key={comp} className="px-2.5 py-1 rounded-lg bg-white dark:bg-surface-900 border border-slate-200 dark:border-slate-700 font-semibold">
                      {comp}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB C: MACROECONOMIA */}
          {activeTab === 'C' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <MetricBox
                label="Sensibilità Tassi (Fed/BCE)"
                value={m.interestRateSensitivity > 0 ? `+${m.interestRateSensitivity}` : `${m.interestRateSensitivity}`}
                sub={m.interestRateSensitivity < 0 ? 'Beneficia del taglio tassi' : 'Beneficia di tassi alti'}
                positive={m.interestRateSensitivity <= 0}
              />
              <MetricBox
                label="Difesa da Inflazione (Pricing Power)"
                value={`${m.inflationPassThrough}/100`}
                sub="Capacità di alzare i prezzi ai clienti"
                positive={m.inflationPassThrough >= 75}
              />
              <MetricBox
                label="Esposizione Valutaria (FX)"
                value={`${m.fxExposurePct}% estero`}
                sub={`Valute chiave: ${m.fxPrimaryExposure}`}
                positive={true}
              />
              <MetricBox
                label="Elasticità al PIL"
                value={`${m.gdpElasticity}x`}
                sub={m.gdpElasticity < 0.7 ? 'Difensivo' : m.gdpElasticity > 1.25 ? 'Ciclico' : 'Bilanciato'}
                positive={m.gdpElasticity <= 1.2}
              />
              <div className="sm:col-span-2 lg:col-span-4 card-muted p-3.5">
                <div className="font-bold mb-1">Politica Fiscale, Tassazione & Incentivi Pubblici</div>
                <p className="text-slate-600 dark:text-slate-300">{m.fiscalIncentiveExposure}</p>
              </div>
            </div>
          )}

          {/* TAB D: GEOPOLITICA & SUPPLY CHAIN */}
          {activeTab === 'D' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                <MetricBox label="Rischio Geopolitico" value={`${g.geopoliticalRiskIndex}/100`} sub="Guerre, dazi, sanzioni" positive={g.geopoliticalRiskIndex < 45} />
                <MetricBox label="Spread Sovrano Paese" value={`${g.sovereignSpreadBps} bps`} sub={`Paese: ${stock.country}`} positive={g.sovereignSpreadBps < 100} />
                <MetricBox label={<GlossaryTerm termKey="flightToSafety" />} value={g.flightToSafetyCorrelation >= 0 ? `+${g.flightToSafetyCorrelation}` : `${g.flightToSafetyCorrelation}`} sub="Corr. Oro/USD/Bond" positive={g.flightToSafetyCorrelation >= 0} />
                <MetricBox label="Esposizione Cigni Neri" value={g.blackSwanExposure} sub={`Demografia: ${g.demographicTailwind >= 0 ? '+' : ''}${g.demographicTailwind}`} positive={g.blackSwanExposure === 'Bassa'} />
                <MetricBox label="Rischio Climatico/Meteo" value={`${g.climateWeatherRisk}/100`} sub="Eventi estremi & transizione" positive={g.climateWeatherRisk < 35} />
                <MetricBox label="Rischio Reputazionale" value={`${g.reputationalRisk}/100`} sub="Boicottaggi / crisi media" positive={g.reputationalRisk < 35} />
              </div>

              <SupplyChainMap regions={g.supplyChainGeo} />
            </div>
          )}

          {/* TAB E: TECNICHE, MICROSTRUTTURA, CALENDARIO & PSICOLOGIA */}
          {activeTab === 'E' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                <MetricBox label="Trend & Medie Mobili" value={t.trendLabel} sub={`SMA50: ${t.sma50} | SMA200: ${t.sma200}`} positive={t.trendLabel.includes('Rialzista')} />
                <MetricBox label="Supporto / Resistenza" value={`${t.supportLevel} / ${t.resistanceLevel}`} sub={`RSI(14): ${t.rsi14} | VolRatio ${t.volumeRatio}x`} positive={t.rsi14 >= 42 && t.rsi14 <= 68} />
                <MetricBox label="Analisti & Rating" value={t.analystConsensus} sub={`Target: ${formatCurrency(t.analystAvgTarget, stock.currency)} | Credito ${t.creditRating}`} positive={t.analystConsensus.includes('Buy')} />
                <MetricBox label="Flussi ETF & Flottante" value={`ETF ${t.etfFlowScore >= 0 ? '+' : ''}${t.etfFlowScore}`} sub={`Flottante libero: ${t.freeFloatPct}%`} positive={t.etfFlowScore > 0 && t.freeFloatPct > 40} />
                <MetricBox label={<GlossaryTerm termKey="shortSqueeze" />} value={`${t.shortSqueezeRisk}/100`} sub={`Short Int: ${t.shortInterestPct}% (${t.daysToCover}gg)`} positive={t.shortSqueezeRisk < 50} />
                <MetricBox label={<GlossaryTerm termKey="gammaSqueeze" />} value={`${t.gammaSqueezeRisk}/100`} sub={`Quad. Witching: ${t.quadrupleWitchingImpact}`} positive={t.gammaSqueezeRisk < 55} />
                <MetricBox label={<GlossaryTerm termKey="darkPools" />} value={`${t.darkPoolRatioPct}%`} sub={`Margin Delev.: ${t.marginDeleveragingRisk}/100`} positive={t.marginDeleveragingRisk < 45} />
                <MetricBox label={<GlossaryTerm termKey="lockup" />} value={t.lockupExpiryDays ? `${t.lockupExpiryDays}gg` : 'Nessuno'} sub={`Trimestrale: ${t.daysToEarnings}gg | Blackout: ${t.buybackBlackoutActive ? 'Sì' : 'No'}`} positive={!t.lockupExpiryDays && t.daysToEarnings > 14} />
                <MetricBox label="Calendario & Azionariato" value={`WD: ${t.windowDressingBias}`} sub={`Tax-Loss: ${t.taxLossHarvestingRisk} | OPA: ${t.takeoverOpaRisk}%`} positive={t.taxLossHarvestingRisk !== 'Alto'} />
                <MetricBox label={<GlossaryTerm termKey="fomo" />} value={`FOMO ${t.fomoIndex}/100`} sub={`Herding ${t.herdingScore} | vs 52wH: ${t.anchoringDistanceFrom52wHighPct}%`} positive={t.fomoIndex < 70} />
              </div>

              <div className="card-muted p-3.5 text-xs flex items-start gap-2.5">
                <Brain className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Segnale Finanza Comportamentale (Ancoraggio & Effetto Disposizione): </span>
                  <span className="text-slate-600 dark:text-slate-300">{t.dispositionEffectSignal}</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB F: ALTERNATIVE DATA, NLP & STATISTICA */}
          {activeTab === 'F' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                <MetricBox label="Traffico Web & App" value={`${a.webTrafficGrowthPct >= 0 ? '+' : ''}${a.webTrafficGrowthPct}% Web`} sub={`App trend: ${a.appDownloadTrendPct >= 0 ? '+' : ''}${a.appDownloadTrendPct}%`} positive={a.webTrafficGrowthPct > 0} />
                <MetricBox label="Recensioni & Assunzioni" value={`${a.customerReviewScore} / 5.0 ★`} sub={`Annunci lavoro: ${a.jobPostingsGrowthPct >= 0 ? '+' : ''}${a.jobPostingsGrowthPct}%`} positive={a.customerReviewScore >= 4.2} />
                <MetricBox label="Dati Satellitari / Traffico" value={`${a.footTrafficOrSatelliteIndex}/100`} sub="Proxy logistica & stabilimenti" positive={a.footTrafficOrSatelliteIndex >= 65} />
                <MetricBox label={<GlossaryTerm termKey="nlpRiskDiff" />} value={a.filingRiskDiffScore >= 0 ? `+${a.filingRiskDiffScore}` : `${a.filingRiskDiffScore}`} sub={`Tono Earnings Call: ${a.earningsCallToneScore >= 0 ? '+' : ''}${a.earningsCallToneScore}`} positive={a.filingRiskDiffScore >= 0} />
                <MetricBox label="NLP Breaking News" value={a.newsSentimentScore >= 0 ? `+${a.newsSentimentScore}` : `${a.newsSentimentScore}`} sub="Sentiment aggregato (-100/+100)" positive={a.newsSentimentScore > 40} />
                <MetricBox label={<GlossaryTerm termKey="orderBookImbalance" />} value={a.orderBookImbalance >= 0 ? `+${a.orderBookImbalance}` : `${a.orderBookImbalance}`} sub="Domanda vs Offerta book" positive={a.orderBookImbalance > 0} />
                <MetricBox label={<GlossaryTerm termKey="vwap" />} value={`${a.vwapDeviationPct >= 0 ? '+' : ''}${a.vwapDeviationPct}%`} sub={`Beta mercato: ${a.beta}`} positive={Math.abs(a.vwapDeviationPct) < 3} />
                <MetricBox label={<GlossaryTerm termKey="volatilitySkew" />} value={`${a.volatilitySkew}`} sub={a.volatilitySkew > 1.15 ? 'Put skew (cautela)' : 'Equilibrato/Call'} positive={a.volatilitySkew <= 1.15} />
                <MetricBox label={<GlossaryTerm termKey="regimeSwitching" />} value={a.regimeState} sub={`Volatilità annua: ${a.annualizedVolatilityPct}%`} positive={a.regimeState === 'Bassa Volatilità'} />
                <MetricBox label={<GlossaryTerm termKey="cointegration" />} value={`vs ${a.cointegrationPair.ticker}`} sub={`Z-Score: ${a.cointegrationPair.zScore >= 0 ? '+' : ''}${a.cointegrationPair.zScore}`} positive={a.cointegrationPair.zScore <= 0.5} />
              </div>

              {/* NLP News Feed */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Breaking News & Analisi NLP ({a.recentNews.length} notizie recenti)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {a.recentNews.map((n) => (
                    <div key={n.id} className="card-muted p-3.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-slate-500">
                          {n.source} • {n.date}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            n.sentiment === 'Positivo'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : n.sentiment === 'Negativo'
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                              : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {n.sentiment} • {n.impactTag}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 dark:text-slate-100">{n.title}</div>
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{n.summarySimple}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Modal Aggiungi al Portafoglio */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAddToPortfolio} className="card w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Aggiungi {stock.ticker} al Portafoglio</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-200 text-sm font-bold">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Quantità Azioni</label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={sharesInput}
                  onChange={(e) => setSharesInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-mono"
                />
                <span className="text-[10px] text-slate-500">Suggerite: ~{decision.recommendedShares} az.</span>
              </div>
              <div>
                <label className="block font-semibold mb-1">Prezzo Acquisto ({stock.currency})</label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={buyPriceInput}
                  onChange={(e) => setBuyPriceInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-mono"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold mb-1">Tesi Iniziale (per Check-up Disciplina)</label>
              <textarea
                rows={2}
                value={thesisInput}
                onChange={(e) => setThesisInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-surface-850"
              />
            </div>

            <div className="card-muted p-3 text-xs flex justify-between font-mono">
              <span>SL Auto: {formatCurrency(decision.stopLoss, stock.currency)}</span>
              <span>TP1 Auto: {formatCurrency(decision.takeProfit1, stock.currency)}</span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold"
              >
                Salva Posizione
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const MetricBox: React.FC<{
  label: React.ReactNode;
  value: string;
  sub: string;
  positive: boolean;
}> = ({ label, value, sub, positive }) => (
  <div className="card-muted p-3 space-y-1">
    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</div>
    <div className={`text-sm font-extrabold font-mono tabular-nums ${positive ? 'text-slate-900 dark:text-white' : 'text-amber-600 dark:text-amber-400'}`}>
      {value}
    </div>
    <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">{sub}</div>
  </div>
);
