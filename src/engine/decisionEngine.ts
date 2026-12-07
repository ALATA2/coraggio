import {
  ActionVerdict,
  AnomalyAlert,
  CostAndTaxConfig,
  Currency,
  InvestorProfile,
  StockAsset,
  StockDecisionOutput,
  ValuationVerdict,
} from '../types/market';
import { computeCategoryScores, computeCompositeScore, HORIZON_WEIGHTS } from './scoringEngine';

export function convertToEur(amount: number, currency: Currency, costs: CostAndTaxConfig): number {
  if (currency === 'EUR') return amount;
  if (currency === 'USD') return amount / costs.eurUsdRate;
  if (currency === 'DKK') return amount / costs.eurDkkRate;
  return amount;
}

export function formatCurrency(amount: number, currency: Currency | 'EUR' = 'EUR'): string {
  const symbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : 'kr ';
  if (currency === 'DKK') {
    return `${symbol}${amount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${symbol}${amount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function estimateFairValue(stock: StockAsset, fundamentalScore: number): number {
  const f = stock.fundamentals;
  const t = stock.technicals;

  // 1) Stima da multiplo sostenibile (Forward P/E equo basato su crescita, margini e qualità)
  const expectedGrowth = Math.max(3, Math.min(35, f.revenueGrowthPct * 0.7 + (f.guidanceTone === 'Alzata' ? 4 : f.guidanceTone === 'Tagliata' ? -6 : 0)));
  const qualityMultipleBonus = (f.ebitdaMarginPct > 35 ? 4 : f.ebitdaMarginPct > 20 ? 2 : 0) + (f.debtToEquity < 0.4 ? 2 : 0);
  const fairForwardPe = Math.max(8, Math.min(36, 10 + expectedGrowth * 0.72 + qualityMultipleBonus));

  // Implied Forward EPS
  const impliedForwardEps = stock.price / Math.max(5, f.forwardPe);
  const earningsBasedFairValue = impliedForwardEps * fairForwardPe;

  // 2) Stima basata su Target Analisti aggiustata per FCF e qualità
  const analystAnchor = t.analystAvgTarget;

  // 3) Sconto per rischio geopolitico estremo o guidance tagliata
  const geoDiscount = stock.geopolitics.geopoliticalRiskIndex > 70 ? 0.92 : stock.geopolitics.geopoliticalRiskIndex > 55 ? 0.96 : 1.0;
  const qualityFactor = 0.92 + (fundamentalScore / 100) * 0.16;

  // Blend 55% fondamentale-multipli + 45% consenso analisti
  const rawFairValue = (earningsBasedFairValue * 0.55 + analystAnchor * 0.45) * geoDiscount * qualityFactor;
  return Number(rawFairValue.toFixed(2));
}

function detectAnomalies(stock: StockAsset, valuationVerdict: ValuationVerdict): AnomalyAlert[] {
  const alerts: AnomalyAlert[] = [];
  const { fundamentals: f, geopolitics: g, technicals: t, advanced: a } = stock;

  if (t.daysToEarnings <= 14) {
    alerts.push({
      id: `${stock.ticker}-earnings`,
      severity: 'warning',
      category: 'Calendario',
      titleExpert: `Trimestrale imminente tra ${t.daysToEarnings} giorni`,
      titleSimple: `Conti trimestrali in arrivo tra ${t.daysToEarnings} giorni`,
      detailExpert: `Possibile spike di volatilità implicita e gap di apertura post-earnings. Blackout buyback: ${t.buybackBlackoutActive ? 'Attivo' : 'No'}.`,
      detailSimple: `Quando escono i conti trimestrali il prezzo può fare sbalzi bruschi in su o in giù: evita di investire tutto prima della data.`,
    });
  }

  if (t.lockupExpiryDays !== null && t.lockupExpiryDays <= 35) {
    alerts.push({
      id: `${stock.ticker}-lockup`,
      severity: 'critical',
      category: 'Azionariato & Flottante',
      titleExpert: `Finestra Lock-up / Offerta secondaria tra ${t.lockupExpiryDays}gg (Flottante ${t.freeFloatPct}%)`,
      titleSimple: `Grandi soci potrebbero vendere azioni tra ${t.lockupExpiryDays} giorni`,
      detailExpert: `Il flottante ristretto (${t.freeFloatPct}%) amplifica la pressione in vendita in caso di collocamento secondario.`,
      detailSimple: `Sul mercato circolano poche azioni libere: se il socio di maggioranza ne vende una quota, il prezzo può scendere rapidamente.`,
    });
  }

  if (g.geopoliticalRiskIndex >= 70) {
    const criticalRegions = g.supplyChainGeo
      .filter((r) => r.riskLevel === 'Critico' || r.riskLevel === 'Alto')
      .map((r) => `${r.region} (${r.manufacturingPct}% fabbriche)`)
      .join(', ');
    alerts.push({
      id: `${stock.ticker}-geo`,
      severity: 'critical',
      category: 'Geopolitica & Supply Chain',
      titleExpert: `Esposizione Geopolitica Critica (${g.geopoliticalRiskIndex}/100)`,
      titleSimple: `Attenzione: fabbriche o fornitori in aree geografiche a rischio`,
      detailExpert: `Concentrazione elevata in aree sensibili: ${criticalRegions}. Applicato cap automatico al Position Sizing.`,
      detailSimple: `Una parte chiave della produzione dipende da zone con tensioni internazionali (${criticalRegions}): investi una quota più prudente.`,
    });
  }

  if (t.fomoIndex >= 75 || t.gammaSqueezeRisk >= 75) {
    alerts.push({
      id: `${stock.ticker}-fomo`,
      severity: 'critical',
      category: 'Psicologia & Derivati',
      titleExpert: `Allerta Euforia: FOMO ${t.fomoIndex}/100 | Gamma Squeeze ${t.gammaSqueezeRisk}/100`,
      titleSimple: `Rischio “febbre da acquisto” (titolo molto speculativo)`,
      detailExpert: `Deviazione VWAP ${a.vwapDeviationPct > 0 ? '+' : ''}${a.vwapDeviationPct}% e Volatility Skew ${a.volatilitySkew}. Elevato rischio di storno violento su prese di profitto.`,
      detailSimple: `Troppi investitori stanno comprando spinti dall’entusiasmo: il prezzo è tirato e può correggere bruscamente. Non inseguire i rialzi.`,
    });
  }

  if (t.shortSqueezeRisk >= 60) {
    alerts.push({
      id: `${stock.ticker}-short`,
      severity: 'warning',
      category: 'Short Selling',
      titleExpert: `Elevato Short Interest (${t.shortInterestPct}%) — Rischio Short Squeeze (${t.shortSqueezeRisk}/100)`,
      titleSimple: `Molti operatori scommettono sul ribasso (possibili sbalzi forti)`,
      detailExpert: `Days-to-Cover: ${t.daysToCover}gg. Possibili movimenti violenti in entrambe le direzioni.`,
      detailSimple: `Se esce una notizia positiva, chi ha scommesso al ribasso dovrà ricomprare in fretta generando oscillazioni anomale.`,
    });
  }

  if (f.guidanceTone === 'Tagliata' || f.recentCeoChange) {
    alerts.push({
      id: `${stock.ticker}-fund`,
      severity: 'critical',
      category: 'Fondamentali & Governance',
      titleExpert: `${f.guidanceTone === 'Tagliata' ? 'Taglio Guidance Aziendale' : 'Cambio Vertice'} | NLP Risk Diff: ${a.filingRiskDiffScore}`,
      titleSimple: `Campanello d’allarme nei conti o nella guida aziendale`,
      detailExpert: `${f.guidanceNote} ${f.recentCeoChange ? 'Cambio CEO recente aumenta incertezza strategica.' : ''}`,
      detailSimple: `L’azienda stessa ha abbassato le previsioni di guadagno o ha appena cambiato amministratore delegato: prudenza contro le “trappole del prezzo basso”.`,
    });
  }

  if (a.filingRiskDiffScore <= -20 && f.guidanceTone !== 'Tagliata') {
    alerts.push({
      id: `${stock.ticker}-nlp`,
      severity: 'warning',
      category: 'NLP Bilancio',
      titleExpert: `NLP Filing Risk Diff negativo (${a.filingRiskDiffScore})`,
      titleSimple: `Nuovi avvisi di rischio aggiunti nell’ultimo bilancio`,
      detailExpert: `L’analisi testuale delle relazioni finanziarie segnala un aumento dei fattori di rischio citati dal management.`,
      detailSimple: `Confrontando i testi dei bilanci emergono più cautele rispetto all’anno scorso su regolazione, dazi o concorrenza.`,
    });
  }

  if (Math.abs(a.cointegrationPair.zScore) >= 1.35) {
    const isDiscount = a.cointegrationPair.zScore < 0;
    alerts.push({
      id: `${stock.ticker}-coint`,
      severity: 'info',
      category: 'Statistica & Cointegrazione',
      titleExpert: `Divergenza Statistica vs ${a.cointegrationPair.ticker} (Z-Score ${a.cointegrationPair.zScore > 0 ? '+' : ''}${a.cointegrationPair.zScore})`,
      titleSimple: isDiscount
        ? `Disallineamento favorevole rispetto al rivale ${a.cointegrationPair.ticker}`
        : `Titolo molto più caro rispetto al rivale ${a.cointegrationPair.ticker}`,
      detailExpert: a.cointegrationPair.note,
      detailSimple: isDiscount
        ? `Rispetto a un’azienda simile (${a.cointegrationPair.ticker}), questo titolo è rimasto indietro: potrebbe avere spazio di recupero.`
        : `Rispetto a un’azienda simile (${a.cointegrationPair.ticker}), questo titolo ha corso molto di più: margine di sicurezza più ridotto.`,
    });
  }

  if (valuationVerdict === 'Sopravvalutato' && alerts.length === 0) {
    alerts.push({
      id: `${stock.ticker}-val`,
      severity: 'warning',
      category: 'Valutazione',
      titleExpert: `Multipli tirati (Forward P/E ${f.forwardPe}x, PEG ${f.pegRatio}x)`,
      titleSimple: `Azienda buona ma prezzo attuale caro`,
      detailExpert: `Il prezzo incorpora già scenari molto ottimistici; attendere un ritracciamento verso la zona di ingresso.`,
      detailSimple: `Anche un’ottima azienda può diventare un cattivo affare se pagata troppo: meglio aspettare uno sconto o entrare a piccole dosi.`,
    });
  }

  return alerts;
}

export function buildStockDecision(
  stock: StockAsset,
  profile: InvestorProfile,
  costs: CostAndTaxConfig
): StockDecisionOutput {
  const { horizon, totalCapitalEur, riskProfile } = profile;
  const categoryScores = computeCategoryScores(stock, horizon);
  const compositeScore = computeCompositeScore(categoryScores, horizon);
  const weights = HORIZON_WEIGHTS[horizon];

  // 1. Valutazione (Mispricing)
  const fairValue = estimateFairValue(stock, categoryScores.fundamentals);
  const upsidePct = Number((((fairValue - stock.price) / stock.price) * 100).toFixed(1));
  const valuationVerdict: ValuationVerdict =
    upsidePct >= 9 ? 'Sottovalutato' : upsidePct <= -7 ? 'Sopravvalutato' : 'Equo';

  // Target Price calibrato sull'orizzonte temporale
  const horizonMultiplier = horizon === 'short' ? 0.45 : horizon === 'medium' ? 0.85 : 1.15;
  const rawTarget = stock.price + (fairValue - stock.price) * horizonMultiplier + (horizon === 'long' ? stock.price * 0.08 : 0);
  const targetPrice = Number(Math.max(stock.price * 0.82, rawTarget).toFixed(2));

  // 2. Timing, Probabilità Direzionale & Livelli Operativi
  const bullishProbabilityPct = Math.round(
    Math.max(22, Math.min(86, 30 + compositeScore * 0.55 + (upsidePct > 0 ? Math.min(8, upsidePct * 0.25) : Math.max(-10, upsidePct * 0.25))))
  );

  const volDecimal = stock.advanced.annualizedVolatilityPct / 100;
  const horizonVolFactor = horizon === 'short' ? 0.22 : horizon === 'medium' ? 0.42 : 0.62;
  const expectedSwing = Math.max(0.04, volDecimal * horizonVolFactor);

  // Zona di ingresso ottimale tra supporto tecnico / SMA20 e prezzo corrente
  const technicalAnchor = Math.min(stock.price, stock.technicals.sma20);
  const entryPriceMin = Number(Math.max(stock.technicals.supportLevel * 0.99, technicalAnchor * (1 - expectedSwing * 0.28)).toFixed(2));
  const entryPriceMax = Number((valuationVerdict === 'Sopravvalutato' ? technicalAnchor * 0.985 : stock.price * 1.008).toFixed(2));

  // Stop-Loss rigoroso sotto il supporto e calibrato sulla volatilità
  const volStop = stock.price * (1 - Math.max(0.055, Math.min(0.18, expectedSwing * 0.82)));
  const supportStop = stock.technicals.supportLevel * 0.975;
  const stopLoss = Number(Math.min(entryPriceMin * 0.96, Math.max(volStop, supportStop)).toFixed(2));

  // Take-Profit 1 (conservativo) e Take-Profit 2 (esteso)
  const tp1Raw = Math.max(stock.price * (1 + expectedSwing * 0.9), Math.min(stock.technicals.resistanceLevel, targetPrice));
  const takeProfit1 = Number(Math.max(stock.price * 1.05, tp1Raw).toFixed(2));
  const takeProfit2 = Number(Math.max(takeProfit1 * 1.07, Math.max(fairValue, targetPrice * 1.08)).toFixed(2));

  const midEntry = (entryPriceMin + entryPriceMax) / 2;
  const potentialGain = Math.max(0.01, takeProfit1 - midEntry);
  const potentialLoss = Math.max(0.01, midEntry - stopLoss);
  const riskRewardRatio = Number((potentialGain / potentialLoss).toFixed(2));

  // 3. Potenziale Alpha vs Benchmark
  const benchmarkAnnualized = stock.benchmark === 'S&P 500' ? 9.2 : stock.benchmark === 'FTSE MIB' ? 8.1 : 7.8;
  const horizonScale = horizon === 'short' ? 0.25 : horizon === 'medium' ? 0.75 : 1.0;
  const benchmarkExpectedReturnPct = Number((benchmarkAnnualized * horizonScale).toFixed(1));
  const dividendContribution = stock.fundamentals.dividendYieldPct * horizonScale;
  const priceReturnExpected = ((targetPrice - stock.price) / stock.price) * 100;
  const expectedReturnPct = Number((priceReturnExpected + dividendContribution).toFixed(1));
  const expectedAlphaPct = Number((expectedReturnPct - benchmarkExpectedReturnPct).toFixed(1));

  // 4. Risk Management: VaR 95% mensile & Position Sizing
  const monthlyVol = volDecimal / Math.sqrt(12);
  const var95MonthlyPct = Number((1.645 * monthlyVol * 100).toFixed(1));

  // Verdetto Operativo chiaro
  let actionVerdict: ActionVerdict = 'MANTIENI';
  if (compositeScore >= 73 && valuationVerdict !== 'Sopravvalutato' && stock.fundamentals.guidanceTone !== 'Tagliata') {
    actionVerdict = 'ACQUISTA';
  } else if (compositeScore >= 64 && valuationVerdict !== 'Sopravvalutato') {
    actionVerdict = 'ACCUMULA';
  } else if (compositeScore >= 52 && stock.fundamentals.guidanceTone !== 'Tagliata') {
    actionVerdict = 'MANTIENI';
  } else if (compositeScore >= 42) {
    actionVerdict = 'RIDUCI';
  } else {
    actionVerdict = 'EVITA';
  }

  // Position Sizing calibrato su profilo di rischio, volatilità, score e rischio geopolitico
  const riskBudgetByProfile = riskProfile === 'conservativo' ? 0.06 : riskProfile === 'bilanciato' ? 0.1 : 0.14;
  const volAdjustment = Math.min(1.25, Math.max(0.35, 22 / Math.max(12, stock.advanced.annualizedVolatilityPct)));
  const geoCap = stock.geopolitics.geopoliticalRiskIndex >= 70 ? 0.65 : stock.geopolitics.geopoliticalRiskIndex >= 55 ? 0.85 : 1.0;
  const convictionMultiplier =
    actionVerdict === 'ACQUISTA'
      ? 1.0
      : actionVerdict === 'ACCUMULA'
      ? 0.75
      : actionVerdict === 'MANTIENI'
      ? 0.4
      : 0.0;

  const rawAllocPct = riskBudgetByProfile * volAdjustment * geoCap * convictionMultiplier * 100;
  const maxSingleCap = riskProfile === 'conservativo' ? 8 : riskProfile === 'bilanciato' ? 12 : 16;
  const recommendedAllocationPct = Number(Math.min(maxSingleCap, Math.max(0, rawAllocPct)).toFixed(1));
  const recommendedAllocationEur = Math.round((totalCapitalEur * recommendedAllocationPct) / 100);
  const priceInEur = convertToEur(stock.price, stock.currency, costs);
  const recommendedShares = priceInEur > 0 ? Math.floor(recommendedAllocationEur / priceInEur) : 0;
  const var95AmountEur = Math.round((recommendedAllocationEur * var95MonthlyPct) / 100);

  // 5. Alert Anomalie
  const anomalies = detectAnomalies(stock, valuationVerdict);

  // Sintesi operative in Modalità Semplice ed Esperto
  const actionSummarySimple =
    actionVerdict === 'ACQUISTA'
      ? `Opportunità solida (${compositeScore}/100): azienda di qualità a prezzo ragionevole. Valuta ingresso tra ${formatCurrency(entryPriceMin, stock.currency)} e ${formatCurrency(entryPriceMax, stock.currency)} con una quota di circa €${recommendedAllocationEur.toLocaleString('it-IT')} (${recommendedAllocationPct}%).`
      : actionVerdict === 'ACCUMULA'
      ? `Buon titolo (${compositeScore}/100) da inserire gradualmente (es. in 2-3 tranche) approfittando dei ritracciamenti verso ${formatCurrency(entryPriceMin, stock.currency)}.`
      : actionVerdict === 'MANTIENI'
      ? `Titolo ${valuationVerdict === 'Sopravvalutato' ? 'caro rispetto ai fondamentali' : 'in fase di attesa'} (${compositeScore}/100): se lo hai già puoi tenerlo proteggendo i guadagni, ma non è il momento migliore per nuovi acquisti.`
      : actionVerdict === 'RIDUCI'
      ? `Profilo rischio/rendimento sfavorevole (${compositeScore}/100): preferibile alleggerire l’esposizione e spostare capitale su candidati più solidi.`
      : `Sconsigliato (${compositeScore}/100): segnali fondamentali o di rischio troppo deboli. Meglio restare fuori fino a chiara inversione.`;

  const actionSummaryExpert = `Score ${compositeScore}/100 (${horizon.toUpperCase()}) | Fair Value ${formatCurrency(fairValue, stock.currency)} (${upsidePct >= 0 ? '+' : ''}${upsidePct}%) | R/R ${riskRewardRatio}x | Alpha atteso ${expectedAlphaPct >= 0 ? '+' : ''}${expectedAlphaPct}% vs ${stock.benchmark} | Vol ${stock.advanced.annualizedVolatilityPct}% (VaR95 1M -${var95MonthlyPct}%).`;

  return {
    ticker: stock.ticker,
    horizon,
    compositeScore,
    categoryScores,
    weights,
    actionVerdict,
    actionSummarySimple,
    actionSummaryExpert,
    fairValue,
    targetPrice,
    upsidePct,
    valuationVerdict,
    bullishProbabilityPct,
    entryPriceMin,
    entryPriceMax,
    takeProfit1,
    takeProfit2,
    stopLoss,
    riskRewardRatio,
    expectedReturnPct,
    benchmarkExpectedReturnPct,
    expectedAlphaPct,
    annualizedVolatilityPct: stock.advanced.annualizedVolatilityPct,
    var95MonthlyPct,
    var95AmountEur,
    recommendedAllocationPct,
    recommendedAllocationEur,
    recommendedShares,
    anomalies,
  };
}
