import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, RefreshCw, ShieldCheck, Sliders, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { testApiProviderConnection } from '../engine/liveApiService';
import { RiskProfile, TimeHorizon } from '../types/market';

export const SettingsPage: React.FC = () => {
  const {
    profile,
    setHorizon,
    setRiskProfile,
    setTotalCapitalEur,
    costs,
    setCosts,
    apiKeys,
    setApiKeys,
    refreshLivePrices,
    isRefreshingLive,
  } = useApp();

  const [showKeys, setShowKeys] = useState(false);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [liveRefreshNotice, setLiveRefreshNotice] = useState<string | null>(null);

  const handleTest = async (provider: 'finnhub' | 'alphaVantage' | 'newsApi', key: string) => {
    setTestingProvider(provider);
    const res = await testApiProviderConnection(provider, key);
    setTestResults((prev) => ({ ...prev, [provider]: res }));
    setTestingProvider(null);
  };

  const handleRefreshAll = async () => {
    const res = await refreshLivePrices();
    setLiveRefreshNotice(res.message);
    setTimeout(() => setLiveRefreshNotice(null), 6000);
  };

  const flashSaved = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
          Configurazione Locale & Sicurezza
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight mt-1">Impostazioni Profilo, Costi & Chiavi API</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Tutti i parametri e le chiavi API vengono salvati esclusivamente nel <code className="font-mono text-xs">localStorage</code> del tuo browser. Nessun dato viene mai inviato a backend esterni proprietari.
        </p>
      </div>

      {savedNotice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Preferenze salvate automaticamente in locale.
        </div>
      )}

      {/* 1. Profilo Investitore */}
      <section className="card p-5 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Wallet className="w-4 h-4 text-emerald-500" />
          Profilo Investitore & Position Sizing
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Capitale Totale Allocabile (€)</label>
            <input
              type="number"
              min={500}
              step={500}
              value={profile.totalCapitalEur}
              onChange={(e) => {
                setTotalCapitalEur(Number(e.target.value));
                flashSaved();
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-mono font-bold"
            />
            <span className="text-[11px] text-slate-500">Usato per calcolare € e azioni consigliate per titolo.</span>
          </div>

          <div>
            <label className="block font-semibold mb-1">Profilo di Rischio</label>
            <select
              value={profile.riskProfile}
              onChange={(e) => {
                setRiskProfile(e.target.value as RiskProfile);
                flashSaved();
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-semibold"
            >
              <option value="conservativo">Conservativo (max 8% per titolo)</option>
              <option value="bilanciato">Bilanciato (max 12% per titolo)</option>
              <option value="dinamico">Dinamico (max 16% per titolo)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold mb-1">Orizzonte Temporale Predefinito</label>
            <select
              value={profile.horizon}
              onChange={(e) => {
                setHorizon(e.target.value as TimeHorizon);
                flashSaved();
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-semibold"
            >
              <option value="short">Breve Termine (giorni / settimane)</option>
              <option value="medium">Medio Termine (mesi)</option>
              <option value="long">Lungo Termine (anni)</option>
            </select>
          </div>
        </div>
      </section>

      {/* 2. Costi Broker, Cambio & Tassazione */}
      <section className="card p-5 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Sliders className="w-4 h-4 text-sky-500" />
          Parametri Broker, Cambio Valuta & Tasse
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Commissione Fissa Minima (€)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={costs.brokerFeeFixedEur}
              onChange={(e) => setCosts({ ...costs, brokerFeeFixedEur: Math.max(0, Number(e.target.value)) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Commissione Variabile Broker (%)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={costs.brokerFeePct}
              onChange={(e) => setCosts({ ...costs, brokerFeePct: Math.max(0, Number(e.target.value)) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Spread Cambio Valuta FX (%)</label>
            <input
              type="number"
              step="0.05"
              min="0"
              value={costs.fxSpreadPct}
              onChange={(e) => setCosts({ ...costs, fxSpreadPct: Math.max(0, Number(e.target.value)) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Tassazione Plusvalenze (%)</label>
            <input
              type="number"
              step="1"
              min="0"
              max="50"
              value={costs.capitalGainsTaxPct}
              onChange={(e) => setCosts({ ...costs, capitalGainsTaxPct: Math.max(0, Number(e.target.value)) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-mono font-bold"
            />
            <span className="text-[11px] text-slate-500">Default Italia: 26% su azioni.</span>
          </div>
          <div>
            <label className="block font-semibold mb-1">Cambio EUR / USD</label>
            <input
              type="number"
              step="0.01"
              min="0.5"
              value={costs.eurUsdRate}
              onChange={(e) => setCosts({ ...costs, eurUsdRate: Math.max(0.5, Number(e.target.value)) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Cambio EUR / DKK</label>
            <input
              type="number"
              step="0.01"
              min="1"
              value={costs.eurDkkRate}
              onChange={(e) => setCosts({ ...costs, eurDkkRate: Math.max(1, Number(e.target.value)) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-surface-850 font-mono"
            />
          </div>
        </div>
      </section>

      {/* 3. Impostazioni API Opzionali (solo localStorage) */}
      <section className="card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-500" />
              Connettori API Live Opzionali (Solo localStorage)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              L’app funziona al 100% anche senza chiavi grazie al dataset precaricato. Puoi inserire chiavi personali gratuite per aggiornare i prezzi in tempo reale.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowKeys((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            {showKeys ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showKeys ? 'Nascondi' : 'Mostra Chiavi'}
          </button>
        </div>

        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Sicurezza GitHub Pages:</strong> nessuna chiave è mai inserita nel codice sorgente o nel repository Git. Le chiavi inserite qui restano isolate esclusivamente nel tuo browser.
          </span>
        </div>

        <div className="space-y-3 text-xs">
          {/* Finnhub */}
          <div className="card-muted p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold">Finnhub API Key (Consigliata — quotazioni real-time CORS friendly)</label>
              <a
                href="https://finnhub.io/"
                target="_blank"
                rel="noreferrer"
                className="text-sky-600 dark:text-sky-400 hover:underline"
              >
                Ottieni chiave gratuita ↗
              </a>
            </div>
            <div className="flex gap-2">
              <input
                type={showKeys ? 'text' : 'password'}
                placeholder="Inserisci chiave Finnhub..."
                value={apiKeys.finnhubKey}
                onChange={(e) => setApiKeys({ ...apiKeys, finnhubKey: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900 font-mono"
              />
              <button
                type="button"
                disabled={testingProvider === 'finnhub'}
                onClick={() => handleTest('finnhub', apiKeys.finnhubKey)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-semibold hover:bg-emerald-600 transition"
              >
                {testingProvider === 'finnhub' ? 'Test...' : 'Testa'}
              </button>
            </div>
            {testResults.finnhub && (
              <p className={testResults.finnhub.ok ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-rose-500'}>
                {testResults.finnhub.message}
              </p>
            )}
          </div>

          {/* Alpha Vantage */}
          <div className="card-muted p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold">Alpha Vantage API Key (Quotazioni & Fondamentali)</label>
              <a
                href="https://www.alphavantage.co/support/#api-key"
                target="_blank"
                rel="noreferrer"
                className="text-sky-600 dark:text-sky-400 hover:underline"
              >
                Ottieni chiave gratuita ↗
              </a>
            </div>
            <div className="flex gap-2">
              <input
                type={showKeys ? 'text' : 'password'}
                placeholder="Inserisci chiave Alpha Vantage..."
                value={apiKeys.alphaVantageKey}
                onChange={(e) => setApiKeys({ ...apiKeys, alphaVantageKey: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900 font-mono"
              />
              <button
                type="button"
                disabled={testingProvider === 'alphaVantage'}
                onClick={() => handleTest('alphaVantage', apiKeys.alphaVantageKey)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-semibold hover:bg-emerald-600 transition"
              >
                {testingProvider === 'alphaVantage' ? 'Test...' : 'Testa'}
              </button>
            </div>
            {testResults.alphaVantage && (
              <p className={testResults.alphaVantage.ok ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-rose-500'}>
                {testResults.alphaVantage.message}
              </p>
            )}
          </div>

          {/* NewsAPI */}
          <div className="card-muted p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold">NewsAPI Key (Feed Breaking News per modulo NLP)</label>
              <a
                href="https://newsapi.org/"
                target="_blank"
                rel="noreferrer"
                className="text-sky-600 dark:text-sky-400 hover:underline"
              >
                Ottieni chiave gratuita ↗
              </a>
            </div>
            <div className="flex gap-2">
              <input
                type={showKeys ? 'text' : 'password'}
                placeholder="Inserisci chiave NewsAPI..."
                value={apiKeys.newsApiKey}
                onChange={(e) => setApiKeys({ ...apiKeys, newsApiKey: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-900 font-mono"
              />
              <button
                type="button"
                disabled={testingProvider === 'newsApi'}
                onClick={() => handleTest('newsApi', apiKeys.newsApiKey)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-semibold hover:bg-emerald-600 transition"
              >
                {testingProvider === 'newsApi' ? 'Test...' : 'Testa'}
              </button>
            </div>
            {testResults.newsApi && (
              <p className={testResults.newsApi.ok ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-amber-600 dark:text-amber-400'}>
                {testResults.newsApi.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isRefreshingLive}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshingLive ? 'animate-spin' : ''}`} />
            Aggiorna Quotazioni Live Ora
          </button>

          {liveRefreshNotice && <span className="text-xs font-medium text-sky-600 dark:text-sky-400">{liveRefreshNotice}</span>}
        </div>
      </section>
    </div>
  );
};
