import { SECTOR_OUTLOOKS } from '../data/macroContext';
import { CategoryScores, CategoryWeights, StockAsset, TimeHorizon } from '../types/market';

const clamp = (val: number, min = 0, max = 100) => Math.max(min, Math.min(max, val));

export const HORIZON_WEIGHTS: Record<TimeHorizon, CategoryWeights> = {
  short: {
    fundamentals: 0.1,
    sector: 0.08,
    macro: 0.1,
    geopolitics: 0.12,
    technicals: 0.35,
    advanced: 0.25,
  },
  medium: {
    fundamentals: 0.26,
    sector: 0.14,
    macro: 0.12,
    geopolitics: 0.1,
    technicals: 0.2,
    advanced: 0.18,
  },
  long: {
    fundamentals: 0.38,
    sector: 0.2,
    macro: 0.12,
    geopolitics: 0.14,
    technicals: 0.06,
    advanced: 0.1,
  },
};

export const HORIZON_META: Record<
  TimeHorizon,
  { label: string; subtitle: string; weightSummarySimple: string; weightSummaryExpert: string }
> = {
  short: {
    label: 'Breve Termine',
    subtitle: 'Giorni / Settimane',
    weightSummarySimple: 'Priorità a grafico, notizie recenti, umore del mercato e scadenze vicine.',
    weightSummaryExpert: 'Pesi: 35% Tecnica/Microstruttura, 25% NLP/Quant/AltData, 12% Geopolitica, 10% Macro, 10% Fondamentali, 8% Settore.',
  },
  medium: {
    label: 'Medio Termine',
    subtitle: 'Mesi (3–12 mesi)',
    weightSummarySimple: 'Equilibrio tra solidità aziendale, trend di mercato, ciclo economico e dati alternativi.',
    weightSummaryExpert: 'Pesi: 26% Fondamentali, 20% Tecnica, 18% AltData/NLP, 14% Settore, 12% Macro, 10% Geopolitica.',
  },
  long: {
    label: 'Lungo Termine',
    subtitle: 'Anni (2–5+ anni)',
    weightSummarySimple: 'Focus su bilanci solidi, crescita utili, vantaggio competitivo e sicurezza geopolitica.',
    weightSummaryExpert: 'Pesi: 38% Fondamentali, 20% Settore/Moat, 14% Geopolitica/Demografia, 12% Macro, 10% AltData, 6% Tecnica.',
  },
};

// A. Score Fondamentali e Societari (0-100)
function scoreFundamentals(stock: StockAsset): number {
  const f = stock.fundamentals;
  let score = 50;

  // Crescita e sorpresa utili
  score += clamp(f.epsSurprisePct * 1.1, -14, 12);
  score += clamp(f.revenueGrowthPct * 0.45, -12, 14);

  // Guidance aziendale
  if (f.guidanceTone === 'Alzata') score += 9;
  else if (f.guidanceTone === 'Tagliata') score -= 14;

  // Margini operativi e FCF
  score += clamp((f.ebitdaMarginPct - 20) * 0.22, -6, 9);
  score += clamp(f.fcfYieldPct * 1.2, -8, 9);

  // Solidità patrimoniale e redditività
  if (f.debtToEquity < 0.4) score += 6;
  else if (f.debtToEquity > 1.3) score -= 5;
  score += clamp((f.roePct - 15) * 0.15, -5, 7);

  // Valutazione relativa (PEG e Forward P/E)
  if (f.pegRatio <= 1.2) score += 9;
  else if (f.pegRatio <= 1.7) score += 4;
  else if (f.pegRatio >= 3.0) score -= 12;
  else if (f.pegRatio >= 2.2) score -= 6;

  if (f.forwardPe > 60) score -= 10;
  else if (f.forwardPe < 14 && f.guidanceTone !== 'Tagliata') score += 6;

  // Dividendi + Buyback (total shareholder yield)
  const shareholderYield = f.dividendYieldPct + f.buybackYieldPct;
  score += clamp(shareholderYield * 1.1, 0, 8);

  // Governance, insider e innovazione
  score += (f.governanceScore - 75) * 0.15;
  if (f.insiderNetActivity === 'Acquisti netti') score += 5;
  else if (f.insiderNetActivity === 'Vendite nette') score -= 3;
  if (f.recentCeoChange) score -= 5;
  score += (f.patentVelocityScore - 65) * 0.12;
  if (f.litigationRisk === 'Alto') score -= 5;
  else if (f.litigationRisk === 'Basso') score += 2;

  return Math.round(clamp(score, 8, 98));
}

// B. Score Settore e Concorrenza (0-100)
function scoreSector(stock: StockAsset): number {
  const s = stock.sectorData;
  const macroSector = SECTOR_OUTLOOKS.find((o) => o.sector === stock.sector);
  let score = macroSector ? macroSector.macroScore * 0.45 + 28 : 55;

  // Posizionamento competitivo e quote di mercato
  if (s.competitorRank === 1) score += 10;
  else if (s.competitorRank === 2) score += 6;
  else if (s.competitorRank >= 4) score -= 6;

  score += clamp((s.marketSharePct - 20) * 0.18, -5, 10);

  // Pressione supply chain, regolamentazione e disruption
  score -= (s.supplyChainPressure - 35) * 0.22;
  score -= (s.regulatoryRisk - 45) * 0.18;
  score -= (s.disruptionRisk - 30) * 0.25;

  // ESG e forza relativa
  score += (s.esgScore - 70) * 0.15;
  score += clamp(s.sectorRelativeStrength * 0.45, -8, 9);

  if (s.sectorLifecycle === 'Espansione') score += 5;
  else if (s.sectorLifecycle === 'Trasformazione') score -= 3;

  return Math.round(clamp(score, 10, 97));
}

// C. Score Macroeconomico (tassi in calo moderato, inflazione ~2.2%, crescita moderata)
function scoreMacro(stock: StockAsset): number {
  const m = stock.macroSensitivity;
  let score = 58;

  // Nel regime attuale i tassi sono in graduale discesa:
  // aziende con sensibilità negativa (-0.7) beneficiano del taglio tassi; banche (+0.6) perdono un po' di margine ma restano solide
  score += -m.interestRateSensitivity * 14;

  // Capacità di trasferire l'inflazione ai clienti (pricing power)
  score += (m.inflationPassThrough - 65) * 0.38;

  // Elasticità al PIL in contesto espansione moderata: bilanciato è ottimale
  if (m.gdpElasticity >= 0.4 && m.gdpElasticity <= 1.25) score += 6;
  else if (m.gdpElasticity > 1.5) score -= 6;

  // Esposizione valutaria moderata è diversificazione, troppo alta aggiunge varianza
  if (m.fxExposurePct > 75) score -= 3;
  else if (m.fxExposurePct >= 25 && m.fxExposurePct <= 60) score += 4;

  // Bonus incentivi fiscali / spesa pubblica favorevole
  const incentiveLower = m.fiscalIncentiveExposure.toLowerCase();
  if (
    incentiveLower.includes('difesa') ||
    incentiveLower.includes('chips') ||
    incentiveLower.includes('pnrr') ||
    incentiveLower.includes('contratti') ||
    incentiveLower.includes('crediti')
  ) {
    score += 7;
  }
  if (incentiveLower.includes('multe') || incentiveLower.includes('dazi') || incentiveLower.includes('windfall')) {
    score -= 8;
  }

  return Math.round(clamp(score, 15, 95));
}

// D. Score Geopolitica, Supply Chain e Resilienza Crisi (0-100: più alto = più sicuro/resiliente)
function scoreGeopolitics(stock: StockAsset): number {
  const g = stock.geopolitics;
  let score = 100 - g.geopoliticalRiskIndex * 0.72;

  // Penalità extra se fabbriche o ricavi concentrati in aree critiche
  const criticalExposure = g.supplyChainGeo
    .filter((r) => r.riskLevel === 'Critico')
    .reduce((acc, r) => acc + r.manufacturingPct * 0.5 + r.revenuePct * 0.25, 0);
  const highExposure = g.supplyChainGeo
    .filter((r) => r.riskLevel === 'Alto')
    .reduce((acc, r) => acc + r.manufacturingPct * 0.22 + r.revenuePct * 0.15, 0);

  score -= criticalExposure * 0.42;
  score -= highExposure * 0.2;

  // Flight-to-Safety: correlazione positiva protegge nelle crisi
  score += g.flightToSafetyCorrelation * 14;

  // Spread sovrano paese domicilio
  score -= Math.min(10, g.sovereignSpreadBps / 25);

  // Demografia, clima e reputazione
  score += g.demographicTailwind * 0.1;
  score -= (g.climateWeatherRisk - 25) * 0.15;
  score -= (g.reputationalRisk - 25) * 0.15;

  if (g.blackSwanExposure === 'Alta') score -= 7;
  else if (g.blackSwanExposure === 'Bassa') score += 4;

  return Math.round(clamp(score, 12, 95));
}

// E. Score Tecniche, Microstruttura, Calendario e Finanza Comportamentale
function scoreTechnicals(stock: StockAsset, horizon: TimeHorizon): number {
  const t = stock.technicals;
  let score = 50;

  // Trend & Medie Mobili
  if (stock.price > t.sma20) score += 6;
  else score -= 5;
  if (stock.price > t.sma50) score += 7;
  else score -= 6;
  if (stock.price > t.sma200) score += 7;
  else score -= 7;

  if (t.macdHistogram > 0) score += 5;
  else score -= 5;

  // RSI bilanciato (ipercomprato >72 penalizzato nel breve/medio per rischio storno)
  if (t.rsi14 >= 45 && t.rsi14 <= 64) score += 8;
  else if (t.rsi14 > 72) score -= horizon === 'short' ? 11 : 7;
  else if (t.rsi14 < 38) score -= 5;

  // Flussi ETF e consenso analisti
  score += t.etfFlowScore * 0.14;
  if (t.analystConsensus === 'Strong Buy') score += 8;
  else if (t.analystConsensus === 'Buy') score += 4;
  else if (t.analystConsensus === 'Sell') score -= 12;

  // Target price implicito analisti
  const analystUpside = ((t.analystAvgTarget - stock.price) / stock.price) * 100;
  score += clamp(analystUpside * 0.35, -14, 12);

  // Psicologia / FOMO / Herding: euforia estrema è un campanello d'allarme
  if (t.fomoIndex > 80) score -= 12;
  else if (t.fomoIndex > 68) score -= 5;
  else if (t.fomoIndex < 35 && analystUpside > 10) score += 5; // contrarian

  // Eventi calendario / rischi microstruttura
  if (t.daysToEarnings <= 14) score -= horizon === 'short' ? 6 : 2;
  if (t.lockupExpiryDays !== null && t.lockupExpiryDays <= 35) score -= 8;
  if (t.buybackBlackoutActive) score -= 3;
  if (t.marginDeleveragingRisk > 60) score -= 6;

  return Math.round(clamp(score, 12, 95));
}

// F. Score Modulo Avanzato (Alternative Data, NLP e Statistica)
function scoreAdvanced(stock: StockAsset): number {
  const a = stock.advanced;
  let score = 50;

  // Alternative Data
  score += clamp(a.webTrafficGrowthPct * 0.35, -8, 10);
  score += clamp(a.jobPostingsGrowthPct * 0.32, -8, 9);
  score += (a.customerReviewScore - 4.0) * 8;
  score += (a.footTrafficOrSatelliteIndex - 65) * 0.2;

  // NLP News, Bilanci (Risk Diff) e Tono Earnings Call
  score += a.newsSentimentScore * 0.14;
  score += a.filingRiskDiffScore * 0.16;
  score += a.earningsCallToneScore * 0.14;

  // Microstruttura Quantitativa: Order Book, VWAP, Volatility Skew, Regime
  score += a.orderBookImbalance * 14;
  if (a.vwapDeviationPct > 4.0) score -= 8; // troppo esteso sopra VWAP
  else if (a.vwapDeviationPct >= -1.8 && a.vwapDeviationPct <= 1.5) score += 4;

  if (a.volatilitySkew > 1.22) score -= 7; // forte domanda di put protettive
  if (a.regimeState === 'Bassa Volatilità') score += 6;
  else if (a.regimeState === 'Alta Volatilità') score -= 6;
  else if (a.regimeState === 'Crisi') score -= 14;

  // Cointegrazione: Z-score negativo moderato indica sottovalutazione statistica rispetto al peer
  if (a.cointegrationPair.zScore <= -1.0 && a.cointegrationPair.zScore >= -2.0) score += 5;
  else if (a.cointegrationPair.zScore >= 1.8) score -= 6;

  return Math.round(clamp(score, 10, 96));
}

export function computeCategoryScores(stock: StockAsset, horizon: TimeHorizon): CategoryScores {
  return {
    fundamentals: scoreFundamentals(stock),
    sector: scoreSector(stock),
    macro: scoreMacro(stock),
    geopolitics: scoreGeopolitics(stock),
    technicals: scoreTechnicals(stock, horizon),
    advanced: scoreAdvanced(stock),
  };
}

export function computeCompositeScore(scores: CategoryScores, horizon: TimeHorizon): number {
  const w = HORIZON_WEIGHTS[horizon];
  const raw =
    scores.fundamentals * w.fundamentals +
    scores.sector * w.sector +
    scores.macro * w.macro +
    scores.geopolitics * w.geopolitics +
    scores.technicals * w.technicals +
    scores.advanced * w.advanced;
  return Math.round(clamp(raw, 1, 99));
}
