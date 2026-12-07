export interface GlossaryEntry {
  key: string;
  expertLabel: string;
  simpleLabel: string;
  shortTooltip: string;
  example?: string;
}

export const GLOSSARY: Record<string, GlossaryEntry> = {
  ebitda: {
    key: 'ebitda',
    expertLabel: 'EBITDA Margin',
    simpleLabel: 'Margine Operativo Lordo',
    shortTooltip:
      'Indica quanta percentuale del fatturato resta all’azienda prima di tasse, interessi e ammortamenti. Più è alto, più il business è redditizio.',
    example: 'Un margine del 30% significa 30€ di utile operativo lordo ogni 100€ venduti.',
  },
  ebit: {
    key: 'ebit',
    expertLabel: 'EBIT Margin',
    simpleLabel: 'Profitto Operativo Netto',
    shortTooltip:
      'Guadagno generato dall’attività principale dopo aver sottratto anche il logoramento di macchinari e impianti.',
  },
  fcf: {
    key: 'fcf',
    expertLabel: 'Free Cash Flow (FCF)',
    simpleLabel: 'Cassa Libera Generata',
    shortTooltip:
      'I soldi veri che restano in cassa a fine anno dopo tutti gli investimenti necessari. Serve per pagare dividendi, ridurre debiti o crescere.',
  },
  pe: {
    key: 'pe',
    expertLabel: 'P/E Ratio',
    simpleLabel: 'Anni di Utili nel Prezzo',
    shortTooltip:
      'Rapporto tra prezzo del titolo e utile per azione. Indica quanti anni di utili attuali stai pagando oggi per comprare l’azienda.',
  },
  peg: {
    key: 'peg',
    expertLabel: 'PEG Ratio',
    simpleLabel: 'Prezzo rispetto alla Crescita',
    shortTooltip:
      'Confronta il P/E con la velocità di crescita degli utili. Sotto 1.0–1.5 spesso indica che la crescita si paga a un prezzo ragionevole.',
  },
  debtToEquity: {
    key: 'debtToEquity',
    expertLabel: 'Debt / Equity',
    simpleLabel: 'Peso dei Debiti sul Capitale',
    shortTooltip:
      'Confronta i debiti dell’azienda con il suo patrimonio proprio. Valori bassi indicano maggiore solidità in caso di crisi o tassi alti.',
  },
  fairValue: {
    key: 'fairValue',
    expertLabel: 'Fair Value (Mispricing)',
    simpleLabel: 'Valore Reale Stimato',
    shortTooltip:
      'Prezzo teorico che il titolo dovrebbe valere in base ai suoi utili, flussi di cassa e prospettive. Se il prezzo di mercato è inferiore, è “in saldo”.',
  },
  alpha: {
    key: 'alpha',
    expertLabel: 'Potenziale Alpha',
    simpleLabel: 'Extra-Guadagno vs Mercato',
    shortTooltip:
      'Quanto ci si aspetta che il titolo renda in più (o in meno) rispetto all’indice di riferimento (es. S&P 500 o FTSE MIB).',
  },
  var: {
    key: 'var',
    expertLabel: 'VaR 95% (Mensile)',
    simpleLabel: 'Perdita Massima Stimata (1 mese)',
    shortTooltip:
      'Value at Risk: stima la perdita massima attesa in un mese nel 95% degli scenari normali di mercato. Nel 5% dei casi estremi può essere superata.',
  },
  positionSizing: {
    key: 'positionSizing',
    expertLabel: 'Position Sizing (Vol-Adjusted)',
    simpleLabel: 'Quanto Investire su Questo Titolo',
    shortTooltip:
      'Quota ottimale del capitale da destinare al titolo calibrata sulla sua volatilità e sul tuo profilo di rischio, per evitare perdite eccessive.',
  },
  stopLoss: {
    key: 'stopLoss',
    expertLabel: 'Stop-Loss Tecnico',
    simpleLabel: 'Soglia di Protezione (Esci se scende)',
    shortTooltip:
      'Livello di prezzo al quale vendere per limitare le perdite se lo scenario previsto viene invalidato.',
  },
  takeProfit: {
    key: 'takeProfit',
    expertLabel: 'Take-Profit',
    simpleLabel: 'Obiettivo di Guadagno',
    shortTooltip:
      'Livello di prezzo al quale incassare in tutto o in parte il profitto raggiunto secondo il piano iniziale.',
  },
  shortSqueeze: {
    key: 'shortSqueeze',
    expertLabel: 'Short Squeeze Risk',
    simpleLabel: 'Rischio Rimbalzo da Vendite allo Scoperto',
    shortTooltip:
      'Quando molti operatori scommettono sul ribasso ma il titolo sale, sono costretti a ricomprarlo in fretta causando rialzi improvvisi e violenti.',
  },
  gammaSqueeze: {
    key: 'gammaSqueeze',
    expertLabel: 'Gamma Squeeze',
    simpleLabel: 'Accelerazione da Opzioni',
    shortTooltip:
      'Fenomeno tecnico legato al mercato delle opzioni: i market maker devono comprare azioni sul mercato per coprirsi, amplificando i movimenti di prezzo.',
  },
  darkPools: {
    key: 'darkPools',
    expertLabel: 'Dark Pool Activity',
    simpleLabel: 'Scambi Privati Istituzionali',
    shortTooltip:
      'Percentuale di scambi eseguita fuori dalla borsa pubblica da grandi fondi e banche. Valori insoliti segnalano accumulo o distribuzione istituzionale.',
  },
  vwap: {
    key: 'vwap',
    expertLabel: 'Deviazione VWAP',
    simpleLabel: 'Distanza dal Prezzo Medio Ponderato',
    shortTooltip:
      'Confronta il prezzo attuale con il prezzo medio pagato dagli investitori ponderato per i volumi (VWAP). Aiuta a capire se si sta comprando “caro” nel breve.',
  },
  orderBookImbalance: {
    key: 'orderBookImbalance',
    expertLabel: 'Order Book Imbalance',
    simpleLabel: 'Equilibrio Compratori / Venditori',
    shortTooltip:
      'Misura se nel book degli ordini prevale la domanda in acquisto (+1) o la pressione in vendita (-1).',
  },
  volatilitySkew: {
    key: 'volatilitySkew',
    expertLabel: 'Volatility Skew',
    simpleLabel: 'Indice di Paura sulle Opzioni',
    shortTooltip:
      'Rapporto tra il costo delle opzioni di protezione (Put) e quelle rialziste (Call). Sopra 1.15 indica che gli istituzionali si stanno assicurando contro ribassi.',
  },
  regimeSwitching: {
    key: 'regimeSwitching',
    expertLabel: 'Regime Switching',
    simpleLabel: 'Fase di Volatilità del Titolo',
    shortTooltip:
      'Rileva se il titolo è in una fase tranquilla di bassa volatilità oppure sta entrando in una fase turbolenta con oscillazioni ampie.',
  },
  cointegration: {
    key: 'cointegration',
    expertLabel: 'Cointegrazione (Pairs)',
    simpleLabel: 'Confronto Statistico con Titolo Simile',
    shortTooltip:
      'Verifica se il titolo si è momentaneamente disallineato rispetto a un rivale storicamente legato. Uno Z-Score negativo può indicare un recupero probabile.',
  },
  fomo: {
    key: 'fomo',
    expertLabel: 'Indice FOMO & Herding',
    simpleLabel: 'Rischio Euforia / Effetto Gregge',
    shortTooltip:
      'Misura quanto il titolo sia guidato dalla paura di restare fuori (FOMO) e dal comportamento imitativo della massa, spesso segnale di prudenza.',
  },
  flightToSafety: {
    key: 'flightToSafety',
    expertLabel: 'Flight-to-Safety',
    simpleLabel: 'Comportamento nei Momenti di Panico',
    shortTooltip:
      'Indica se durante crisi geopolitiche o finanziarie il titolo tende a proteggere il capitale come oro/titoli di Stato oppure a subire vendite.',
  },
  nlpRiskDiff: {
    key: 'nlpRiskDiff',
    expertLabel: 'NLP Filing Risk Diff',
    simpleLabel: 'Analisi Testuale Rischi di Bilancio',
    shortTooltip:
      'Confronto automatico del linguaggio nelle relazioni finanziarie ufficiali: rileva se il management ha aggiunto nuovi avvisi di rischio rispetto all’anno scorso.',
  },
  lockup: {
    key: 'lockup',
    expertLabel: 'Scadenza Lock-up / Blackout',
    simpleLabel: 'Finestra Vincoli Soci e Buyback',
    shortTooltip:
      'Periodi in cui i soci fondatori possono finalmente vendere azioni (lock-up) o l’azienda non può riacquistare propri titoli (blackout pre-trimestrale).',
  },
};
