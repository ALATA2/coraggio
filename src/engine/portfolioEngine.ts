import {
  CostAndTaxConfig,
  PortfolioPosition,
  StockAsset,
  StockDecisionOutput,
} from '../types/market';
import { convertToEur } from './decisionEngine';

export interface EnrichedPosition {
  position: PortfolioPosition;
  stock: StockAsset;
  decision: StockDecisionOutput;
  investedEur: number;
  currentValueEur: number;
  weightPct: number;
  grossPnlEur: number;
  grossPnlPct: number;
  brokerFeesEur: number;
  fxFeesEur: number;
  estimatedTaxEur: number;
  netPnlEur: number;
  netPnlPct: number;
  effectiveStopLoss: number;
  effectiveTakeProfit: number;
  disciplineAlerts: DisciplineAlert[];
}

export interface DisciplineAlert {
  id: string;
  severity: 'critical' | 'warning' | 'success';
  type: 'STOP_LOSS' | 'TAKE_PROFIT' | 'THESIS_DRIFT' | 'EUPHORIA' | 'EARNINGS';
  titleSimple: string;
  titleExpert: string;
  actionHint: string;
}

export interface DiversificationWarning {
  dimension: 'Settore' | 'Paese/Area' | 'Valuta' | 'Singolo Titolo' | 'Correlazione';
  label: string;
  sharePct: number;
  severity: 'warning' | 'critical';
  messageSimple: string;
}

export interface PortfolioAnalytics {
  positions: EnrichedPosition[];
  totalInvestedEur: number;
  totalCurrentValueEur: number;
  totalGrossPnlEur: number;
  totalCostsEur: number;
  totalTaxEur: number;
  totalNetPnlEur: number;
  totalNetPnlPct: number;
  weightedPortfolioVolatilityPct: number;
  portfolioVar95MonthlyEur: number;
  sectorBreakdown: { name: string; valueEur: number; pct: number }[];
  regionBreakdown: { name: string; valueEur: number; pct: number }[];
  currencyBreakdown: { name: string; valueEur: number; pct: number }[];
  correlationMatrix: { tickers: string[]; matrix: number[][] };
  diversificationWarnings: DiversificationWarning[];
  allDisciplineAlerts: (DisciplineAlert & { ticker: string; name: string })[];
}

export function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 5) return 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  if (denX === 0 || denY === 0) return 0;
  return Number((num / Math.sqrt(denX * denY)).toFixed(2));
}

export function analyzePortfolio(
  rawPositions: PortfolioPosition[],
  stocks: StockAsset[],
  decisionsMap: Record<string, StockDecisionOutput>,
  costs: CostAndTaxConfig
): PortfolioAnalytics {
  const stockMap = new Map(stocks.map((s) => [s.ticker, s]));
  const validItems = rawPositions
    .map((p) => ({ position: p, stock: stockMap.get(p.ticker), decision: decisionsMap[p.ticker] }))
    .filter((x): x is { position: PortfolioPosition; stock: StockAsset; decision: StockDecisionOutput } => Boolean(x.stock && x.decision));

  const tempTotals = validItems.map(({ position, stock }) => {
    const investedEur = convertToEur(position.shares * position.avgBuyPrice, stock.currency, costs);
    const currentValueEur = convertToEur(position.shares * stock.price, stock.currency, costs);
    return { investedEur, currentValueEur };
  });

  const totalCurrentValueEur = tempTotals.reduce((a, b) => a + b.currentValueEur, 0);
  const totalInvestedEur = tempTotals.reduce((a, b) => a + b.investedEur, 0);

  const positions: EnrichedPosition[] = validItems.map(({ position, stock, decision }, idx) => {
    const { investedEur, currentValueEur } = tempTotals[idx];
    const weightPct = totalCurrentValueEur > 0 ? Number(((currentValueEur / totalCurrentValueEur) * 100).toFixed(1)) : 0;
    const grossPnlEur = currentValueEur - investedEur;
    const grossPnlPct = investedEur > 0 ? Number(((grossPnlEur / investedEur) * 100).toFixed(2)) : 0;

    // Costi realistici (acquisto + vendita stimata)
    const entryBroker = Math.max(costs.brokerFeeFixedEur, (investedEur * costs.brokerFeePct) / 100);
    const exitBroker = Math.max(costs.brokerFeeFixedEur, (currentValueEur * costs.brokerFeePct) / 100);
    const brokerFeesEur = Number((entryBroker + exitBroker).toFixed(2));

    // Spread cambio valuta per titoli non-EUR (entrata + uscita)
    const fxFeesEur =
      stock.currency === 'EUR'
        ? 0
        : Number((((investedEur + currentValueEur) * costs.fxSpreadPct) / 100).toFixed(2));

    // Plusvalenza imponibile al netto delle commissioni
    const taxableGain = Math.max(0, grossPnlEur - brokerFeesEur - fxFeesEur);
    const estimatedTaxEur = Number(((taxableGain * costs.capitalGainsTaxPct) / 100).toFixed(2));
    const netPnlEur = Number((grossPnlEur - brokerFeesEur - fxFeesEur - estimatedTaxEur).toFixed(2));
    const netPnlPct = investedEur > 0 ? Number(((netPnlEur / investedEur) * 100).toFixed(2)) : 0;

    const effectiveStopLoss = position.customStopLoss ?? decision.stopLoss;
    const effectiveTakeProfit = position.customTakeProfit ?? decision.takeProfit1;

    // Disciplina e check-up anti-panico / anti-euforia
    const disciplineAlerts: DisciplineAlert[] = [];

    if (stock.price <= effectiveStopLoss) {
      disciplineAlerts.push({
        id: `${position.id}-sl`,
        severity: 'critical',
        type: 'STOP_LOSS',
        titleSimple: `Soglia di protezione (Stop-Loss) raggiunta`,
        titleExpert: `Trigger Stop-Loss: ${stock.price} ≤ ${effectiveStopLoss}`,
        actionHint: 'Rispetta il piano iniziale: valuta chiusura o riduzione immediata per proteggere il capitale.',
      });
    } else if (stock.price <= effectiveStopLoss * 1.035) {
      disciplineAlerts.push({
        id: `${position.id}-sl-near`,
        severity: 'warning',
        type: 'STOP_LOSS',
        titleSimple: `Prezzo molto vicino allo Stop-Loss (${effectiveStopLoss})`,
        titleExpert: `Prossimità Stop-Loss (<3.5% margine)`,
        actionHint: 'Evita decisioni emotive: verifica i fondamentali e tieni pronto l’ordine di protezione.',
      });
    }

    if (stock.price >= effectiveTakeProfit) {
      disciplineAlerts.push({
        id: `${position.id}-tp`,
        severity: 'success',
        type: 'TAKE_PROFIT',
        titleSimple: `Obiettivo di guadagno (Take-Profit) raggiunto!`,
        titleExpert: `Target Take-Profit colpito: ${stock.price} ≥ ${effectiveTakeProfit}`,
        actionHint: 'Anti-euforia: valuta di incassare almeno il 30–50% della posizione o alzare lo Stop-Loss a pareggio.',
      });
    }

    const scoreDrop = position.initialCompositeScore - decision.compositeScore;
    if (scoreDrop >= 12 || stock.fundamentals.guidanceTone === 'Tagliata') {
      disciplineAlerts.push({
        id: `${position.id}-thesis`,
        severity: 'critical',
        type: 'THESIS_DRIFT',
        titleSimple: `I motivi iniziali dell’acquisto si sono indeboliti`,
        titleExpert: `Deterioramento Tesi: Score passato da ${position.initialCompositeScore} a ${decision.compositeScore}`,
        actionHint: 'Check-up obbligatorio: oggi ricompreresti questo titolo? Se la risposta è no, non restarci incastrato.',
      });
    }

    if (stock.technicals.fomoIndex >= 78 && grossPnlPct > 12) {
      disciplineAlerts.push({
        id: `${position.id}-euphoria`,
        severity: 'warning',
        type: 'EUPHORIA',
        titleSimple: `Forte euforia sul titolo mentre sei in guadagno (+${grossPnlPct}%)`,
        titleExpert: `FOMO Index ${stock.technicals.fomoIndex}/100 su posizione in profitto`,
        actionHint: 'Ribilancia una piccola quota per mettere al sicuro i profitti prima di eventuali correzioni.',
      });
    }

    if (stock.technicals.daysToEarnings <= 14) {
      disciplineAlerts.push({
        id: `${position.id}-earn`,
        severity: 'warning',
        type: 'EARNINGS',
        titleSimple: `Trimestrale tra ${stock.technicals.daysToEarnings} giorni`,
        titleExpert: `Event Risk: Earnings in ${stock.technicals.daysToEarnings}gg`,
        actionHint: 'Controlla se la dimensione della posizione è coerente con possibili sbalzi del ±6–10%.',
      });
    }

    return {
      position,
      stock,
      decision,
      investedEur,
      currentValueEur,
      weightPct,
      grossPnlEur,
      grossPnlPct,
      brokerFeesEur,
      fxFeesEur,
      estimatedTaxEur,
      netPnlEur,
      netPnlPct,
      effectiveStopLoss,
      effectiveTakeProfit,
      disciplineAlerts,
    };
  });

  // Aggregazioni settore / regione / valuta
  const aggregateBy = (extractor: (e: EnrichedPosition) => string) => {
    const map = new Map<string, number>();
    for (const p of positions) {
      const key = extractor(p);
      map.set(key, (map.get(key) ?? 0) + p.currentValueEur);
    }
    return Array.from(map.entries())
      .map(([name, valueEur]) => ({
        name,
        valueEur: Number(valueEur.toFixed(2)),
        pct: totalCurrentValueEur > 0 ? Number(((valueEur / totalCurrentValueEur) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.valueEur - a.valueEur);
  };

  const sectorBreakdown = aggregateBy((p) => p.stock.sector);
  const regionBreakdown = aggregateBy((p) => p.stock.region);
  const currencyBreakdown = aggregateBy((p) => p.stock.currency);

  // Matrice di correlazione (titoli unici nel portafoglio)
  const uniquePositions = Array.from(new Map(positions.map((p) => [p.stock.ticker, p])).values());
  const tickers = uniquePositions.map((p) => p.stock.ticker);
  const matrix: number[][] = uniquePositions.map((a, i) =>
    uniquePositions.map((b, j) => (i === j ? 1 : pearsonCorrelation(a.stock.returnSeries, b.stock.returnSeries)))
  );

  // Calcolo volatilità di portafoglio tenendo conto della matrice di covarianza/correlazione!
  let portfolioVariance = 0;
  for (let i = 0; i < uniquePositions.length; i++) {
    const wi = uniquePositions[i].weightPct / 100;
    const voli = uniquePositions[i].stock.advanced.annualizedVolatilityPct / 100;
    for (let j = 0; j < uniquePositions.length; j++) {
      const wj = uniquePositions[j].weightPct / 100;
      const volj = uniquePositions[j].stock.advanced.annualizedVolatilityPct / 100;
      portfolioVariance += wi * wj * voli * volj * matrix[i][j];
    }
  }
  const weightedPortfolioVolatilityPct = Number((Math.sqrt(Math.max(0, portfolioVariance)) * 100).toFixed(1));
  const portfolioVar95MonthlyEur = Math.round(
    totalCurrentValueEur * (1.645 * (weightedPortfolioVolatilityPct / 100 / Math.sqrt(12)))
  );

  // Avvisi di diversificazione
  const diversificationWarnings: DiversificationWarning[] = [];

  for (const s of sectorBreakdown) {
    if (s.pct > 35) {
      diversificationWarnings.push({
        dimension: 'Settore',
        label: s.name,
        sharePct: s.pct,
        severity: s.pct > 50 ? 'critical' : 'warning',
        messageSimple: `Il ${s.pct}% del portafoglio è concentrato nel settore "${s.name}". Se questo comparto scende, l’intero portafoglio ne risente.`,
      });
    }
  }

  for (const r of regionBreakdown) {
    if (r.pct > 60) {
      diversificationWarnings.push({
        dimension: 'Paese/Area',
        label: r.name,
        sharePct: r.pct,
        severity: r.pct > 75 ? 'critical' : 'warning',
        messageSimple: `Esposizione geografica elevata (${r.pct}%) sull’area "${r.name}". Valuta titoli di altri mercati per ridurre il rischio Paese.`,
      });
    }
  }

  for (const c of currencyBreakdown) {
    if (c.name !== 'EUR' && c.pct > 55) {
      diversificationWarnings.push({
        dimension: 'Valuta',
        label: c.name,
        sharePct: c.pct,
        severity: c.pct > 70 ? 'critical' : 'warning',
        messageSimple: `Il ${c.pct}% del capitale è in valuta ${c.name}: un rafforzamento dell’Euro ridurrebbe i tuoi rendimenti netti.`,
      });
    }
  }

  for (const p of positions) {
    if (p.weightPct > 25 && positions.length > 1) {
      diversificationWarnings.push({
        dimension: 'Singolo Titolo',
        label: p.stock.ticker,
        sharePct: p.weightPct,
        severity: p.weightPct > 35 ? 'critical' : 'warning',
        messageSimple: `${p.stock.name} pesa il ${p.weightPct}% del portafoglio: una singola cattiva trimestrale avrebbe un impatto eccessivo.`,
      });
    }
  }

  // Controllo coppie altamente correlate (>0.75)
  for (let i = 0; i < tickers.length; i++) {
    for (let j = i + 1; j < tickers.length; j++) {
      if (matrix[i][j] >= 0.72) {
        diversificationWarnings.push({
          dimension: 'Correlazione',
          label: `${tickers[i]} ↔ ${tickers[j]}`,
          sharePct: Math.round(matrix[i][j] * 100),
          severity: 'warning',
          messageSimple: `${tickers[i]} e ${tickers[j]} si muovono quasi insieme (correlazione ${matrix[i][j]}): offrono poca diversificazione reale.`,
        });
      }
    }
  }

  const totalGrossPnlEur = Number((totalCurrentValueEur - totalInvestedEur).toFixed(2));
  const totalCostsEur = Number(positions.reduce((a, p) => a + p.brokerFeesEur + p.fxFeesEur, 0).toFixed(2));
  const totalTaxEur = Number(positions.reduce((a, p) => a + p.estimatedTaxEur, 0).toFixed(2));
  const totalNetPnlEur = Number(positions.reduce((a, p) => a + p.netPnlEur, 0).toFixed(2));
  const totalNetPnlPct = totalInvestedEur > 0 ? Number(((totalNetPnlEur / totalInvestedEur) * 100).toFixed(2)) : 0;

  const allDisciplineAlerts = positions.flatMap((p) =>
    p.disciplineAlerts.map((a) => ({
      ...a,
      ticker: p.stock.ticker,
      name: p.stock.name,
    }))
  );

  return {
    positions,
    totalInvestedEur: Number(totalInvestedEur.toFixed(2)),
    totalCurrentValueEur: Number(totalCurrentValueEur.toFixed(2)),
    totalGrossPnlEur,
    totalCostsEur,
    totalTaxEur,
    totalNetPnlEur,
    totalNetPnlPct,
    weightedPortfolioVolatilityPct,
    portfolioVar95MonthlyEur,
    sectorBreakdown,
    regionBreakdown,
    currencyBreakdown,
    correlationMatrix: { tickers, matrix },
    diversificationWarnings,
    allDisciplineAlerts,
  };
}
