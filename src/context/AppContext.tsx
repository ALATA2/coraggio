import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_STOCKS } from '../data/stocksDataset';
import { buildStockDecision } from '../engine/decisionEngine';
import { fetchLiveQuoteForStock } from '../engine/liveApiService';
import { analyzePortfolio, PortfolioAnalytics } from '../engine/portfolioEngine';
import {
  ApiKeysConfig,
  CostAndTaxConfig,
  InvestorProfile,
  PortfolioPosition,
  RiskProfile,
  StockAsset,
  StockDecisionOutput,
  TimeHorizon,
  ViewMode,
} from '../types/market';

const STORAGE_KEYS = {
  theme: 'alphacompass_theme_v1',
  viewMode: 'alphacompass_viewmode_v1',
  profile: 'alphacompass_profile_v1',
  costs: 'alphacompass_costs_v1',
  portfolio: 'alphacompass_portfolio_v1',
  apiKeys: 'alphacompass_apikeys_v1',
};

const DEFAULT_PROFILE: InvestorProfile = {
  totalCapitalEur: 25000,
  riskProfile: 'bilanciato',
  horizon: 'medium',
};

const DEFAULT_COSTS: CostAndTaxConfig = {
  brokerFeeFixedEur: 5,
  brokerFeePct: 0.15,
  fxSpreadPct: 0.25,
  capitalGainsTaxPct: 26, // Aliquota standard Italia plusvalenze azionarie
  eurUsdRate: 1.08,
  eurDkkRate: 7.46,
};

const DEFAULT_API_KEYS: ApiKeysConfig = {
  alphaVantageKey: '',
  finnhubKey: '',
  newsApiKey: '',
};

// Portafoglio iniziale dimostrativo (modificabile, esportabile o azzerabile dall'utente)
const DEFAULT_PORTFOLIO: PortfolioPosition[] = [
  {
    id: 'pos-msft',
    ticker: 'MSFT',
    shares: 12,
    avgBuyPrice: 410.0,
    purchaseDate: '2026-06-18',
    initialThesis: 'Core cloud AI e ricavi ricorrenti ad alta visibilità con bilancio AAA.',
    initialCompositeScore: 76,
    customStopLoss: 392.0,
    customTakeProfit: 485.0,
  },
  {
    id: 'pos-ucg',
    ticker: 'UCG.MI',
    shares: 115,
    avgBuyPrice: 36.4,
    purchaseDate: '2026-05-10',
    initialThesis: 'Banca europea a forte sconto (P/E ~7x) con dividendo e buyback >10%.',
    initialCompositeScore: 74,
    customStopLoss: 36.2,
    customTakeProfit: 45.0,
  },
  {
    id: 'pos-ldo',
    ticker: 'LDO.MI',
    shares: 150,
    avgBuyPrice: 22.8,
    purchaseDate: '2026-04-22',
    initialThesis: 'Super-ciclo difesa europea e crescita backlog ordini pluriennale.',
    initialCompositeScore: 75,
    customStopLoss: 23.5,
    customTakeProfit: 27.0, // Obiettivo raggiunto -> dimostra alert Take-Profit anti-euforia!
  },
  {
    id: 'pos-nvda',
    ticker: 'NVDA',
    shares: 30,
    avgBuyPrice: 122.0,
    purchaseDate: '2026-07-04',
    initialThesis: 'Leadership chip data center AI con crescita utili eccezionale.',
    initialCompositeScore: 74,
    customStopLoss: 126.0,
    customTakeProfit: 162.0,
  },
  {
    id: 'pos-stlam',
    ticker: 'STLAM.MI',
    shares: 160,
    avgBuyPrice: 16.4,
    purchaseDate: '2026-03-14',
    initialThesis: 'Multiplo basso e alto dividendo storico (tesi deteriorata dopo taglio guidance).',
    initialCompositeScore: 64,
    customStopLoss: 13.0, // Sotto Stop-Loss -> dimostra alert Disciplina & Tesi Compromessa!
    customTakeProfit: 19.5,
  },
];

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function safeLoadArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

interface AppContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;
  profile: InvestorProfile;
  setHorizon: (h: TimeHorizon) => void;
  setRiskProfile: (r: RiskProfile) => void;
  setTotalCapitalEur: (cap: number) => void;
  costs: CostAndTaxConfig;
  setCosts: (c: CostAndTaxConfig) => void;
  apiKeys: ApiKeysConfig;
  setApiKeys: (k: ApiKeysConfig) => void;
  stocks: StockAsset[];
  decisionsMap: Record<string, StockDecisionOutput>;
  portfolio: PortfolioPosition[];
  portfolioAnalytics: PortfolioAnalytics;
  addPosition: (pos: Omit<PortfolioPosition, 'id'>) => void;
  updatePosition: (pos: PortfolioPosition) => void;
  removePosition: (id: string) => void;
  importPortfolioJson: (jsonText: string) => { ok: boolean; message: string };
  exportPortfolioJson: () => string;
  resetDemoPortfolio: () => void;
  clearPortfolio: () => void;
  refreshLivePrices: (ticker?: string) => Promise<{ updated: number; message: string }>;
  isRefreshingLive: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    return saved === 'light' ? 'light' : 'dark';
  });

  const [viewMode, setViewModeState] = useState<ViewMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.viewMode);
    return saved === 'expert' ? 'expert' : 'simple';
  });

  const [profile, setProfile] = useState<InvestorProfile>(() => safeLoad(STORAGE_KEYS.profile, DEFAULT_PROFILE));
  const [costs, setCostsState] = useState<CostAndTaxConfig>(() => safeLoad(STORAGE_KEYS.costs, DEFAULT_COSTS));
  const [apiKeys, setApiKeysState] = useState<ApiKeysConfig>(() => safeLoad(STORAGE_KEYS.apiKeys, DEFAULT_API_KEYS));
  const [portfolio, setPortfolio] = useState<PortfolioPosition[]>(() =>
    safeLoadArray(STORAGE_KEYS.portfolio, DEFAULT_PORTFOLIO)
  );
  const [stocks, setStocks] = useState<StockAsset[]>(INITIAL_STOCKS);
  const [isRefreshingLive, setIsRefreshingLive] = useState(false);

  // Sync tema HTML class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.viewMode, viewMode);
  }, [viewMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.costs, JSON.stringify(costs));
  }, [costs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.apiKeys, JSON.stringify(apiKeys));
  }, [apiKeys]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.portfolio, JSON.stringify(portfolio));
  }, [portfolio]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const setViewMode = (m: ViewMode) => setViewModeState(m);
  const setHorizon = (horizon: TimeHorizon) => setProfile((p) => ({ ...p, horizon }));
  const setRiskProfile = (riskProfile: RiskProfile) => setProfile((p) => ({ ...p, riskProfile }));
  const setTotalCapitalEur = (totalCapitalEur: number) =>
    setProfile((p) => ({ ...p, totalCapitalEur: Math.max(500, totalCapitalEur) }));
  const setCosts = (c: CostAndTaxConfig) => setCostsState(c);
  const setApiKeys = (k: ApiKeysConfig) => setApiKeysState(k);

  // Calcolo in tempo reale di tutte le decisioni in base a orizzonte, profilo e costi
  const decisionsMap = useMemo(() => {
    const map: Record<string, StockDecisionOutput> = {};
    for (const stock of stocks) {
      map[stock.ticker] = buildStockDecision(stock, profile, costs);
    }
    return map;
  }, [stocks, profile, costs]);

  // Analisi portafoglio completa (correlazione, diversificazione, costi netti, disciplina)
  const portfolioAnalytics = useMemo(
    () => analyzePortfolio(portfolio, stocks, decisionsMap, costs),
    [portfolio, stocks, decisionsMap, costs]
  );

  const addPosition = (pos: Omit<PortfolioPosition, 'id'>) => {
    const newItem: PortfolioPosition = {
      ...pos,
      id: `pos-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setPortfolio((prev) => [...prev, newItem]);
  };

  const updatePosition = (updated: PortfolioPosition) => {
    setPortfolio((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const removePosition = (id: string) => {
    setPortfolio((prev) => prev.filter((p) => p.id !== id));
  };

  const exportPortfolioJson = () => {
    return JSON.stringify(
      {
        app: 'AlphaCompass',
        exportedAt: new Date().toISOString(),
        profile,
        costs,
        portfolio,
      },
      null,
      2
    );
  };

  const importPortfolioJson = (jsonText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      const list = Array.isArray(parsed) ? parsed : parsed.portfolio;
      if (!Array.isArray(list)) {
        return { ok: false, message: 'Formato JSON non valido: atteso un array "portfolio".' };
      }
      const validTickers = new Set(stocks.map((s) => s.ticker));
      const sanitized: PortfolioPosition[] = list
        .filter((item: Partial<PortfolioPosition>) => item && typeof item.ticker === 'string' && validTickers.has(item.ticker))
        .map((item: Partial<PortfolioPosition>, idx: number) => ({
          id: item.id || `imp-${Date.now()}-${idx}`,
          ticker: item.ticker as string,
          shares: Math.max(0.01, Number(item.shares) || 1),
          avgBuyPrice: Math.max(0.01, Number(item.avgBuyPrice) || 10),
          purchaseDate: item.purchaseDate || new Date().toISOString().slice(0, 10),
          initialThesis: item.initialThesis || 'Posizione importata da backup JSON.',
          initialCompositeScore: Number(item.initialCompositeScore) || 65,
          customStopLoss: item.customStopLoss ? Number(item.customStopLoss) : undefined,
          customTakeProfit: item.customTakeProfit ? Number(item.customTakeProfit) : undefined,
        }));

      if (sanitized.length === 0) {
        return { ok: false, message: 'Nessun titolo riconosciuto nel file JSON.' };
      }
      setPortfolio(sanitized);
      if (parsed.profile) setProfile((prev) => ({ ...prev, ...parsed.profile }));
      if (parsed.costs) setCostsState((prev) => ({ ...prev, ...parsed.costs }));
      return { ok: true, message: `Importate con successo ${sanitized.length} posizioni.` };
    } catch {
      return { ok: false, message: 'Errore di lettura JSON: verifica che il file sia integro.' };
    }
  };

  const resetDemoPortfolio = () => setPortfolio(DEFAULT_PORTFOLIO);
  const clearPortfolio = () => setPortfolio([]);

  const refreshLivePrices = async (ticker?: string): Promise<{ updated: number; message: string }> => {
    if (!apiKeys.finnhubKey.trim() && !apiKeys.alphaVantageKey.trim()) {
      return {
        updated: 0,
        message: 'Nessuna chiave API configurata. Vai in Impostazioni API per collegare Finnhub o Alpha Vantage.',
      };
    }
    setIsRefreshingLive(true);
    try {
      const targets = ticker ? stocks.filter((s) => s.ticker === ticker) : stocks.slice(0, 6);
      let updatedCount = 0;
      const updates = new Map<string, { price: number; change1dPct: number; source: 'Finnhub Live' | 'Alpha Vantage Live' }>();

      for (const stock of targets) {
        const res = await fetchLiveQuoteForStock(stock, apiKeys);
        if (res) {
          updates.set(stock.ticker, res);
          updatedCount++;
        }
      }

      if (updatedCount > 0) {
        setStocks((prev) =>
          prev.map((s) => {
            const u = updates.get(s.ticker);
            if (!u) return s;
            const nextHistory = [...s.priceHistory];
            if (nextHistory.length > 0) {
              nextHistory[nextHistory.length - 1] = {
                ...nextHistory[nextHistory.length - 1],
                price: u.price,
              };
            }
            return {
              ...s,
              price: u.price,
              change1dPct: u.change1dPct,
              liveDataSource: u.source,
              priceHistory: nextHistory,
            };
          })
        );
        return { updated: updatedCount, message: `Aggiornati ${updatedCount} titoli con prezzi live.` };
      }

      return {
        updated: 0,
        message: 'Nessun prezzo aggiornato (verifica limiti API o supporto mercato per il ticker). Dataset precaricato attivo.',
      };
    } finally {
      setIsRefreshingLive(false);
    }
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        viewMode,
        setViewMode,
        profile,
        setHorizon,
        setRiskProfile,
        setTotalCapitalEur,
        costs,
        setCosts,
        apiKeys,
        setApiKeys,
        stocks,
        decisionsMap,
        portfolio,
        portfolioAnalytics,
        addPosition,
        updatePosition,
        removePosition,
        importPortfolioJson,
        exportPortfolioJson,
        resetDemoPortfolio,
        clearPortfolio,
        refreshLivePrices,
        isRefreshingLive,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve essere usato dentro AppProvider');
  return ctx;
}
