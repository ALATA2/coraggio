export type TimeHorizon = 'short' | 'medium' | 'long';
export type ViewMode = 'simple' | 'expert';
export type RiskProfile = 'conservativo' | 'bilanciato' | 'dinamico';
export type Currency = 'EUR' | 'USD' | 'DKK';
export type MarketRegion = 'Italia' | 'Europa' | 'USA' | 'Asia';

export type SectorName =
  | 'Semiconduttori & AI'
  | 'Software & Cloud'
  | 'Tecnologia Consumer'
  | 'Farmaceutico & Biotech'
  | 'Finanza & Banche'
  | 'Energia'
  | 'Utilities & Rinnovabili'
  | 'Lusso & Automotive'
  | 'Difesa & Aerospazio'
  | 'Beni di Consumo';

// A. Variabili Dirette (Fondamentali e Societarie)
export interface FundamentalsData {
  epsActual: number;
  epsEstimate: number;
  epsSurprisePct: number;
  revenueGrowthPct: number;
  revenueSurprisePct: number;
  guidanceTone: 'Alzata' | 'Confermata' | 'Tagliata';
  guidanceNote: string;
  ebitdaMarginPct: number;
  ebitMarginPct: number;
  fcfYieldPct: number;
  fcfBillions: number;
  debtToEquity: number;
  currentRatio: number;
  cashBillions: number;
  roePct: number;
  peRatio: number;
  forwardPe: number;
  pegRatio: number;
  pbRatio: number;
  dividendYieldPct: number;
  payoutRatioPct: number;
  buybackYieldPct: number;
  corporateActions: string[];
  governanceScore: number; // 0-100
  insiderNetActivity: 'Acquisti netti' | 'Neutrale' | 'Vendite nette';
  ceoTenureYears: number;
  recentCeoChange: boolean;
  rdToSalesPct: number;
  patentVelocityScore: number; // 0-100
  productPipelineNote: string;
  litigationRisk: 'Basso' | 'Medio' | 'Alto';
  litigationNote: string;
}

// B. Variabili di Settore e Concorrenza
export interface SectorCompetitionData {
  marketSharePct: number;
  competitorRank: number;
  mainCompetitors: string[];
  supplyChainPressure: number; // 0-100 (più alto = più pressione sui costi)
  regulatoryRisk: number; // 0-100
  esgScore: number; // 0-100
  sectorLifecycle: 'Espansione' | 'Crescita' | 'Maturità' | 'Trasformazione';
  disruptionRisk: number; // 0-100
  sectorRelativeStrength: number; // -20 to +20 vs mercato
}

// C. Variabili Indirette Macroeconomiche (sensibilità specifica del titolo)
export interface MacroSensitivityData {
  interestRateSensitivity: number; // -1 (soffre tassi alti) a +1 (beneficia di tassi alti)
  inflationPassThrough: number; // 0-100 (capacità di scaricare l'inflazione sui prezzi)
  fxExposurePct: number; // % ricavi in valuta estera
  fxPrimaryExposure: string;
  fiscalIncentiveExposure: string;
  gdpElasticity: number; // 0.3 (difensivo) a 2.0 (ciclico)
}

// D. Variabili Geopolitiche, Esterne e di Crisi
export interface SupplyChainRegionExposure {
  region: string;
  revenuePct: number;
  manufacturingPct: number;
  supplierPct: number;
  riskLevel: 'Basso' | 'Medio' | 'Alto' | 'Critico';
  riskFactor: string;
}

export interface GeopoliticalData {
  geopoliticalRiskIndex: number; // 0-100 (più alto = più rischio)
  supplyChainGeo: SupplyChainRegionExposure[];
  sovereignSpreadBps: number; // spread paese di domicilio
  flightToSafetyCorrelation: number; // -1 a +1 (positivo = bene rifugio)
  blackSwanExposure: 'Bassa' | 'Media' | 'Alta';
  demographicTailwind: number; // -100 a +100
  climateWeatherRisk: number; // 0-100
  reputationalRisk: number; // 0-100
}

// E. Variabili Tecniche, Microstruttura, Calendario e Psicologia
export interface TechnicalMicrostructureData {
  supportLevel: number;
  resistanceLevel: number;
  sma20: number;
  sma50: number;
  sma200: number;
  rsi14: number;
  macdHistogram: number;
  avgVolumeM: number;
  volumeRatio: number; // volume attuale / media 20gg
  freeFloatPct: number;
  trendLabel: 'Rialzista Forte' | 'Rialzista' | 'Laterale' | 'Ribassista';
  vixSensitivity: number;
  socialSentiment: number; // -100 a +100
  analystConsensus: 'Strong Buy' | 'Buy' | 'Hold' | 'Sell';
  analystAvgTarget: number;
  creditRating: string;
  etfFlowScore: number; // -100 a +100
  shortInterestPct: number;
  daysToCover: number;
  shortSqueezeRisk: number; // 0-100
  quadrupleWitchingImpact: 'Basso' | 'Medio' | 'Alto';
  gammaSqueezeRisk: number; // 0-100
  marginDeleveragingRisk: number; // 0-100
  darkPoolRatioPct: number;
  daysToEarnings: number;
  lockupExpiryDays: number | null;
  buybackBlackoutActive: boolean;
  windowDressingBias: 'Positivo' | 'Neutrale' | 'Negativo';
  taxLossHarvestingRisk: 'Basso' | 'Medio' | 'Alto';
  activistInvestorPresent: boolean;
  takeoverOpaRisk: number; // 0-100
  fomoIndex: number; // 0-100
  herdingScore: number; // 0-100
  anchoringDistanceFrom52wHighPct: number; // es. -8.5 significa 8.5% sotto i massimi
  dispositionEffectSignal: string;
}

// F. Modulo Avanzato (Dati Alternativi, NLP e Statistica)
export interface StockNewsItem {
  id: string;
  title: string;
  source: string;
  date: string;
  sentiment: 'Positivo' | 'Neutrale' | 'Negativo';
  impactTag: string;
  summarySimple: string;
}

export interface AlternativeQuantData {
  webTrafficGrowthPct: number;
  appDownloadTrendPct: number;
  customerReviewScore: number; // 1.0 - 5.0
  jobPostingsGrowthPct: number;
  footTrafficOrSatelliteIndex: number; // 0-100
  newsSentimentScore: number; // -100 a +100
  filingRiskDiffScore: number; // -100 (molti nuovi rischi nel bilancio) a +100 (riduzione rischi)
  earningsCallToneScore: number; // -100 a +100
  recentNews: StockNewsItem[];
  orderBookImbalance: number; // -1 (pressione vendita) a +1 (pressione acquisto)
  vwapDeviationPct: number; // % distanza dal VWAP
  beta: number;
  cointegrationPair: {
    ticker: string;
    zScore: number;
    note: string;
  };
  volatilitySkew: number; // >1.15 put skew elevato (paura), <0.95 call skew (euforia)
  regimeState: 'Bassa Volatilità' | 'Transizione' | 'Alta Volatilità' | 'Crisi';
  annualizedVolatilityPct: number;
}

export interface PricePoint {
  date: string;
  price: number;
  ema20: number;
  ema50: number;
  vwap: number;
  volume: number;
}

export interface StockAsset {
  ticker: string;
  name: string;
  exchange: string;
  benchmark: 'S&P 500' | 'FTSE MIB' | 'EURO STOXX 50';
  country: string;
  region: MarketRegion;
  sector: SectorName;
  currency: Currency;
  price: number;
  change1dPct: number;
  marketCapB: number;
  descriptionSimple: string;
  thesisHighlights: string[];
  fundamentals: FundamentalsData;
  sectorData: SectorCompetitionData;
  macroSensitivity: MacroSensitivityData;
  geopolitics: GeopoliticalData;
  technicals: TechnicalMicrostructureData;
  advanced: AlternativeQuantData;
  priceHistory: PricePoint[];
  returnSeries: number[]; // rendimenti giornalieri per matrice correlazione
  liveDataSource?: 'Dataset Precaricato' | 'Alpha Vantage Live' | 'Finnhub Live';
}

export interface CategoryWeights {
  fundamentals: number; // A
  sector: number; // B
  macro: number; // C
  geopolitics: number; // D
  technicals: number; // E
  advanced: number; // F
}

export interface CategoryScores {
  fundamentals: number; // 0-100
  sector: number; // 0-100
  macro: number; // 0-100
  geopolitics: number; // 0-100 (sicurezza geopolitica: più alto = meno rischio)
  technicals: number; // 0-100
  advanced: number; // 0-100
}

export type ActionVerdict = 'ACQUISTA' | 'ACCUMULA' | 'MANTIENI' | 'RIDUCI' | 'EVITA';
export type ValuationVerdict = 'Sottovalutato' | 'Equo' | 'Sopravvalutato';

export interface AnomalyAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  category: string;
  titleExpert: string;
  titleSimple: string;
  detailExpert: string;
  detailSimple: string;
}

export interface StockDecisionOutput {
  ticker: string;
  horizon: TimeHorizon;
  compositeScore: number; // 0-100
  categoryScores: CategoryScores;
  weights: CategoryWeights;
  actionVerdict: ActionVerdict;
  actionSummarySimple: string;
  actionSummaryExpert: string;
  // 1. Valutazione (Mispricing)
  fairValue: number;
  targetPrice: number;
  upsidePct: number;
  valuationVerdict: ValuationVerdict;
  // 2. Timing e Probabilità Direzionale
  bullishProbabilityPct: number;
  entryPriceMin: number;
  entryPriceMax: number;
  takeProfit1: number;
  takeProfit2: number;
  stopLoss: number;
  riskRewardRatio: number;
  // 3. Potenziale Alpha
  expectedReturnPct: number;
  benchmarkExpectedReturnPct: number;
  expectedAlphaPct: number;
  // 4. Risk Management & Position Sizing
  annualizedVolatilityPct: number;
  var95MonthlyPct: number;
  var95AmountEur: number;
  recommendedAllocationPct: number;
  recommendedAllocationEur: number;
  recommendedShares: number;
  // 5. Alert Anomalie
  anomalies: AnomalyAlert[];
}

export interface PortfolioPosition {
  id: string;
  ticker: string;
  shares: number;
  avgBuyPrice: number; // nella valuta del titolo
  purchaseDate: string;
  initialThesis: string;
  initialCompositeScore: number;
  customStopLoss?: number;
  customTakeProfit?: number;
}

export interface CostAndTaxConfig {
  brokerFeeFixedEur: number;
  brokerFeePct: number;
  fxSpreadPct: number;
  capitalGainsTaxPct: number; // default 26% Italia
  eurUsdRate: number;
  eurDkkRate: number;
}

export interface ApiKeysConfig {
  alphaVantageKey: string;
  finnhubKey: string;
  newsApiKey: string;
}

export interface InvestorProfile {
  totalCapitalEur: number;
  riskProfile: RiskProfile;
  horizon: TimeHorizon;
}

export interface MacroIndicator {
  id: string;
  nameExpert: string;
  nameSimple: string;
  value: string;
  trend: 'up' | 'down' | 'flat';
  impact: 'positivo' | 'neutrale' | 'negativo';
  noteSimple: string;
  noteExpert: string;
}

export interface SectorMacroOutlook {
  sector: SectorName;
  cyclePhase: 'Favorito' | 'Neutrale' | 'Sotto Pressione';
  macroScore: number; // 0-100
  driversSimple: string;
  driversExpert: string;
  keyRisks: string;
}
