import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Download,
  PieChart as PieChartIcon,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../engine/decisionEngine';
import { ScorePill } from '../components/VerdictBadge';

const PIE_COLORS = ['#10b981', '#0ea5e9', '#6366f1', '#f59e0b', '#ec4899', '#14b8a6', '#8b5cf6', '#f97316'];

export const PortfolioPage: React.FC = () => {
  const {
    stocks,
    decisionsMap,
    portfolioAnalytics,
    costs,
    viewMode,
    theme,
    addPosition,
    removePosition,
    exportPortfolioJson,
    importPortfolioJson,
    resetDemoPortfolio,
    clearPortfolio,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);

  // Form nuova posizione
  const [newTicker, setNewTicker] = useState(stocks[0].ticker);
  const [newShares, setNewShares] = useState('10');
  const [newBuyPrice, setNewBuyPrice] = useState(String(stocks[0].price));
  const [newThesis, setNewThesis] = useState('');

  // Simulatore rapido costi & tasse
  const [simCapital, setSimCapital] = useState(5000);
  const [simReturnPct, setSimReturnPct] = useState(18);
  const [simIsForeign, setSimIsForeign] = useState(true);

  const simGrossGain = (simCapital * simReturnPct) / 100;
  const simExitValue = simCapital + simGrossGain;
  const simBrokerFees =
    Math.max(costs.brokerFeeFixedEur, (simCapital * costs.brokerFeePct) / 100) +
    Math.max(costs.brokerFeeFixedEur, (simExitValue * costs.brokerFeePct) / 100);
  const simFxFees = simIsForeign ? ((simCapital + simExitValue) * costs.fxSpreadPct) / 100 : 0;
  const simTaxable = Math.max(0, simGrossGain - simBrokerFees - simFxFees);
  const simTaxes = (simTaxable * costs.capitalGainsTaxPct) / 100;
  const simNetGain = simGrossGain - simBrokerFees - simFxFees - simTaxes;
  const simNetPct = simCapital > 0 ? (simNetGain / simCapital) * 100 : 0;

  const handleSelectNewTicker = (ticker: string) => {
    setNewTicker(ticker);
    const st = stocks.find((s) => s.ticker === ticker);
    if (st) setNewBuyPrice(String(st.price));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const st = stocks.find((s) => s.ticker === newTicker);
    const dec = decisionsMap[newTicker];
    if (!st || !dec) return;
    addPosition({
      ticker: newTicker,
      shares: Math.max(0.01, parseFloat(newShares) || 1),
      avgBuyPrice: Math.max(0.01, parseFloat(newBuyPrice) || st.price),
      purchaseDate: new Date().toISOString().slice(0, 10),
      initialThesis: newThesis.trim() || st.thesisHighlights[0],
      initialCompositeScore: dec.compositeScore,
      customStopLoss: dec.stopLoss,
      customTakeProfit: dec.takeProfit1,
    });
    setNewThesis('');
  };

  const handleExport = () => {
    const content = exportPortfolioJson();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alphacompass-portafoglio-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importPortfolioJson(String(reader.result ?? ''));
      setImportStatus(res);
      setTimeout(() => setImportStatus(null), 5000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const corrColor = (val: number, isDiag: boolean) => {
    if (isDiag) return 'bg-slate-200 dark:bg-slate-800 text-slate-500';
    if (val >= 0.72) return 'bg-rose-500/25 text-rose-700 dark:text-rose-300 font-bold';
    if (val >= 0.45) return 'bg-amber-500/20 text-amber-800 dark:text-amber-300';
    return 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold';
  };

  return (
    <div className="space-y-6">
      {/* Header + Export/Import JSON */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Fase 3 • Gestione, Costi & Disciplina
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight mt-1">Il Tuo Portafoglio & Check-up Disciplina</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Salvato automaticamente nel browser (<code className="font-mono text-xs">localStorage</code>) con backup JSON, calcolo netto fiscale ({costs.capitalGainsTaxPct}%), matrice di correlazione e alert anti-panico/euforia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900 text-xs font-semibold hover:border-emerald-500/50 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Esporta JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900 text-xs font-semibold hover:border-sky-500/50 transition"
          >
            <Upload className="w-3.5 h-3.5" />
            Importa JSON
          </button>
          <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          <button
            type="button"
            onClick={resetDemoPortfolio}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-500"
            title="Ripristina portafoglio demo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Demo
          </button>
          {portfolioAnalytics.positions.length > 0 && (
            <button
              type="button"
              onClick={clearPortfolio}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/30 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
            >
              Svuota
            </button>
          )}
        </div>
      </div>

      {importStatus && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            importStatus.ok
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'
          }`}
        >
          {importStatus.message}
        </div>
      )}

      {/* KPI Summary Strip: Valore, P&L Lordo, Costi+Tasse, P&L Netto, Rischio */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="card p-4">
          <div className="text-xs text-slate-500">Valore Attuale Portafoglio</div>
          <div className="text-xl font-extrabold font-mono tabular-nums mt-1">
            €{portfolioAnalytics.totalCurrentValueEur.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
            Investito: €{portfolioAnalytics.totalInvestedEur.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        <div className="card p-4">
          <div className="text-xs text-slate-500">Guadagno / Perdita Lordo</div>
          <div
            className={`text-xl font-extrabold font-mono tabular-nums mt-1 ${
              portfolioAnalytics.totalGrossPnlEur >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
            }`}
          >
            {portfolioAnalytics.totalGrossPnlEur >= 0 ? '+' : ''}€
            {portfolioAnalytics.totalGrossPnlEur.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Prima di broker, FX e tasse</div>
        </div>

        <div className="card p-4">
          <div className="text-xs text-slate-500">Costi + Tasse Stimate ({costs.capitalGainsTaxPct}%)</div>
          <div className="text-xl font-extrabold font-mono tabular-nums mt-1 text-amber-600 dark:text-amber-400">
            -€{(portfolioAnalytics.totalCostsEur + portfolioAnalytics.totalTaxEur).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
            Broker/FX: €{portfolioAnalytics.totalCostsEur} • Tasse: €{portfolioAnalytics.totalTaxEur}
          </div>
        </div>

        <div className="card p-4 border-emerald-500/30">
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Rendimento NETTO Reale</div>
          <div
            className={`text-xl font-extrabold font-mono tabular-nums mt-1 ${
              portfolioAnalytics.totalNetPnlEur >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
            }`}
          >
            {portfolioAnalytics.totalNetPnlEur >= 0 ? '+' : ''}€
            {portfolioAnalytics.totalNetPnlEur.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 mt-0.5">
            {portfolioAnalytics.totalNetPnlPct >= 0 ? '+' : ''}
            {portfolioAnalytics.totalNetPnlPct}% netto in tasca
          </div>
        </div>

        <div className="card p-4">
          <div className="text-xs text-slate-500">Rischio Portafoglio (Correlato)</div>
          <div className="text-xl font-extrabold font-mono tabular-nums mt-1">
            {portfolioAnalytics.weightedPortfolioVolatilityPct}% vol
          </div>
          <div className="text-[11px] text-rose-500 mt-0.5 font-mono">
            VaR 95% 1M: -€{portfolioAnalytics.portfolioVar95MonthlyEur.toLocaleString('it-IT')}
          </div>
        </div>
      </section>

      {/* CRUSCOTTO DISCIPLINA ANTI-PANICO & ANTI-EUFORIA */}
      <section className="card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-500" />
              Cruscotto Disciplina & Check-up Tesi Iniziale (Anti-Panico / Anti-Euforia)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Segnala automaticamente quando scatta uno Stop-Loss, un Take-Profit o quando i fondamentali del titolo peggiorano rispetto al giorno dell’acquisto.
            </p>
          </div>
          <Link to="/settings" className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline">
            Configura commissioni & tasse →
          </Link>
        </div>

        {portfolioAnalytics.allDisciplineAlerts.length === 0 ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Tutte le posizioni in portafoglio sono all’interno del piano operativo e coerenti con la tesi iniziale.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {portfolioAnalytics.allDisciplineAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  alert.severity === 'critical'
                    ? 'bg-rose-500/10 border-rose-500/35'
                    : alert.severity === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/35'
                    : 'bg-amber-500/10 border-amber-500/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Link to={`/stock/${alert.ticker}`} className="font-mono font-extrabold hover:underline">
                    {alert.ticker} — {alert.name}
                  </Link>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/60 dark:bg-slate-900/70">
                    {alert.type.replace('_', ' ')}
                  </span>
                </div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {viewMode === 'simple' ? alert.titleSimple : alert.titleExpert}
                </div>
                <p className="text-slate-600 dark:text-slate-300">{alert.actionHint}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* POSITIONS TABLE + ADD FORM */}
      <section className="card overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold">Posizioni in Portafoglio ({portfolioAnalytics.positions.length})</h2>
          <span className="text-xs text-slate-500">
            Cambi applicati: EUR/USD {costs.eurUsdRate} • EUR/DKK {costs.eurDkkRate}
          </span>
        </div>

        {portfolioAnalytics.positions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/70 dark:bg-surface-850/70">
                  <th className="py-3 px-4">Titolo & Tesi</th>
                  <th className="py-3 px-3">Q.tà / PMC</th>
                  <th className="py-3 px-3">Valore (€) / Peso</th>
                  <th className="py-3 px-3">Score Oggi vs Iniz.</th>
                  <th className="py-3 px-3">SL / TP Piano</th>
                  <th className="py-3 px-3">Netto (€ / %)</th>
                  <th className="py-3 px-4 text-right">Azioni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
                {portfolioAnalytics.positions.map((item) => (
                  <tr key={item.position.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35">
                    <td className="py-3.5 px-4 max-w-xs">
                      <Link to={`/stock/${item.stock.ticker}`} className="font-mono font-bold text-sm hover:text-emerald-500">
                        {item.stock.ticker}
                      </Link>
                      <span className="ml-1.5 text-slate-500">{item.stock.name}</span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        “{item.position.initialThesis}”
                      </p>
                    </td>
                    <td className="py-3.5 px-3 font-mono tabular-nums">
                      <div className="font-bold">{item.position.shares} az.</div>
                      <div className="text-slate-500">
                        PMC {formatCurrency(item.position.avgBuyPrice, item.stock.currency)} →{' '}
                        <strong className="text-slate-800 dark:text-slate-200">
                          {formatCurrency(item.stock.price, item.stock.currency)}
                        </strong>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono tabular-nums">
                      <div className="font-bold">€{item.currentValueEur.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                      <div className="text-slate-500">{item.weightPct}% portafoglio</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <ScorePill score={item.decision.compositeScore} />
                        <span className="text-[11px] font-mono text-slate-500">
                          (era {item.position.initialCompositeScore})
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono tabular-nums">
                      <div className="text-rose-500">SL: {formatCurrency(item.effectiveStopLoss, item.stock.currency)}</div>
                      <div className="text-emerald-600 dark:text-emerald-400">
                        TP: {formatCurrency(item.effectiveTakeProfit, item.stock.currency)}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono tabular-nums">
                      <div className={`font-extrabold ${item.netPnlEur >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                        {item.netPnlEur >= 0 ? '+' : ''}€{item.netPnlEur.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (
                        {item.netPnlPct >= 0 ? '+' : ''}
                        {item.netPnlPct}%)
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Fee €{(item.brokerFeesEur + item.fxFeesEur).toFixed(1)} • Tax €{item.estimatedTaxEur.toFixed(1)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => removePosition(item.position.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition"
                        title="Rimuovi posizione"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">
            Il portafoglio è vuoto. Aggiungi un titolo qui sotto oppure dallo Screener.
          </div>
        )}

        {/* Quick Add Bar */}
        <form
          onSubmit={handleAdd}
          className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-surface-850/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end text-xs"
        >
          <div>
            <label className="block font-semibold mb-1">Titolo</label>
            <select
              value={newTicker}
              onChange={(e) => handleSelectNewTicker(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900 font-semibold"
            >
              {stocks.map((st) => (
                <option key={st.ticker} value={st.ticker}>
                  {st.ticker} ({st.currency})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Azioni</label>
            <input
              type="number"
              step="any"
              min="0.01"
              required
              value={newShares}
              onChange={(e) => setNewShares(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Prezzo Acquisto</label>
            <input
              type="number"
              step="any"
              min="0.01"
              required
              value={newBuyPrice}
              onChange={(e) => setNewBuyPrice(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900 font-mono"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block font-semibold mb-1">Motivo / Tesi Iniziale</label>
            <input
              type="text"
              placeholder="Es. Dividendo alto e multipli a sconto..."
              value={newThesis}
              onChange={(e) => setNewThesis(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold transition"
          >
            <Plus className="w-4 h-4" />
            Aggiungi
          </button>
        </form>
      </section>

      {/* DIVERSIFICAZIONE & MATRICE DI CORRELAZIONE */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Diversificazione & Avvisi Concentrazione */}
        <div className="card p-5 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-sky-500" />
            Analisi della Diversificazione (Settore, Area, Valuta)
          </h2>

          {portfolioAnalytics.sectorBreakdown.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={portfolioAnalytics.sectorBreakdown}
                      dataKey="valueEur"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {portfolioAnalytics.sectorBreakdown.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
                        borderColor: theme === 'dark' ? '#334155' : '#e2e8f0',
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                      formatter={(val: number) => `€${val.toLocaleString('it-IT')}`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 text-xs">
                <div className="font-bold text-slate-500 uppercase text-[10px]">Esposizione Settori</div>
                {portfolioAnalytics.sectorBreakdown.map((s, i) => (
                  <div key={s.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="truncate">{s.name}</span>
                    </span>
                    <span className="font-mono font-bold">{s.pct}%</span>
                  </div>
                ))}

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                  {portfolioAnalytics.currencyBreakdown.map((c) => (
                    <span key={c.name} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px]">
                      {c.name}: <strong>{c.pct}%</strong>
                    </span>
                  ))}
                  {portfolioAnalytics.regionBreakdown.map((r) => (
                    <span key={r.name} className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-700 dark:text-sky-300 font-mono text-[11px]">
                      {r.name}: <strong>{r.pct}%</strong>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Aggiungi almeno un titolo per visualizzare la ripartizione.</p>
          )}

          {/* Avvisi di concentrazione */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold">Avvisi Concentrazione ({portfolioAnalytics.diversificationWarnings.length})</div>
            {portfolioAnalytics.diversificationWarnings.length === 0 ? (
              <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Buona diversificazione per settore, area geografica e valuta.
              </div>
            ) : (
              portfolioAnalytics.diversificationWarnings.map((w, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                    w.severity === 'critical'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-200'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>{w.dimension} ({w.label}):</strong> {w.messageSimple}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Matrice di Correlazione */}
        <div className="card p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold">Matrice di Correlazione (90 Sedute)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {viewMode === 'simple'
                ? 'Verde (<0.45): i titoli si compensano bene. Rosso (>0.72): si muovono quasi insieme, poca protezione.'
                : 'Coefficiente di Pearson ρ sui rendimenti giornalieri. Usato nel calcolo della varianza di portafoglio.'}
            </p>
          </div>

          {portfolioAnalytics.correlationMatrix.tickers.length >= 2 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-center border-collapse text-xs font-mono">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-slate-400">Ticker</th>
                    {portfolioAnalytics.correlationMatrix.tickers.map((tk) => (
                      <th key={tk} className="p-2 font-bold">
                        {tk}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {portfolioAnalytics.correlationMatrix.tickers.map((rowTk, i) => (
                    <tr key={rowTk}>
                      <td className="p-2 text-left font-bold">{rowTk}</td>
                      {portfolioAnalytics.correlationMatrix.matrix[i].map((val, j) => (
                        <td key={`${rowTk}-${j}`} className="p-1">
                          <div className={`py-2 px-1 rounded-lg tabular-nums ${corrColor(val, i === j)}`}>
                            {val.toFixed(2)}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Servono almeno 2 titoli distinti in portafoglio per calcolare la matrice di correlazione.</p>
          )}
        </div>
      </section>

      {/* CALCOLATORE SIMULATORE REALE COSTI, FX E TASSE */}
      <section className="card p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-500" />
              Simulatore Rendimento Netto Reale (Commissioni + Cambio FX + Tasse {costs.capitalGainsTaxPct}%)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Simula quanto ti resta davvero in tasca dopo i costi del broker (€{costs.brokerFeeFixedEur} / {costs.brokerFeePct}%), spread valuta ({costs.fxSpreadPct}%) e tassazione capital gain.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
          <div className="space-y-3 text-xs">
            <div>
              <label className="flex justify-between font-semibold mb-1">
                <span>Capitale Investito (€)</span>
                <span className="font-mono font-bold">€{simCapital.toLocaleString('it-IT')}</span>
              </label>
              <input
                type="range"
                min={500}
                max={50000}
                step={500}
                value={simCapital}
                onChange={(e) => setSimCapital(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            <div>
              <label className="flex justify-between font-semibold mb-1">
                <span>Rendimento Lordo Ipotizzato</span>
                <span className="font-mono font-bold">{simReturnPct >= 0 ? '+' : ''}{simReturnPct}%</span>
              </label>
              <input
                type="range"
                min={-30}
                max={80}
                step={1}
                value={simReturnPct}
                onChange={(e) => setSimReturnPct(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </div>

            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={simIsForeign}
                onChange={(e) => setSimIsForeign(e.target.checked)}
                className="rounded accent-emerald-500"
              />
              Titolo in valuta estera (applica spread cambio {costs.fxSpreadPct}% in ingresso e uscita)
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
            <div className="card-muted p-3">
              <div className="text-[10px] font-sans text-slate-500">Profitto Lordo</div>
              <div className="text-sm font-bold mt-0.5">€{simGrossGain.toFixed(2)}</div>
            </div>
            <div className="card-muted p-3">
              <div className="text-[10px] font-sans text-slate-500">Broker + FX</div>
              <div className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                -€{(simBrokerFees + simFxFees).toFixed(2)}
              </div>
            </div>
            <div className="card-muted p-3">
              <div className="text-[10px] font-sans text-slate-500">Tasse ({costs.capitalGainsTaxPct}%)</div>
              <div className="text-sm font-bold text-rose-500 mt-0.5">-€{simTaxes.toFixed(2)}</div>
            </div>
            <div className="card-muted p-3 border-emerald-500/40 bg-emerald-500/10">
              <div className="text-[10px] font-sans font-bold text-emerald-700 dark:text-emerald-300">NETTO IN TASCA</div>
              <div className={`text-sm font-extrabold mt-0.5 ${simNetGain >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                €{simNetGain.toFixed(2)} ({simNetPct.toFixed(1)}%)
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
