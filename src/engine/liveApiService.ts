import { ApiKeysConfig, StockAsset } from '../types/market';

export interface LiveRefreshResult {
  updatedTickers: string[];
  providerUsed: string;
  errors: string[];
}

/**
 * Connettore opzionale 100% client-side.
 * Le chiavi API vengono lette esclusivamente dal localStorage dell'utente
 * e inviate direttamente dal browser al provider scelto (mai salvate nel codice).
 */
export async function fetchLiveQuoteForStock(
  stock: StockAsset,
  keys: ApiKeysConfig
): Promise<{ price: number; change1dPct: number; source: 'Finnhub Live' | 'Alpha Vantage Live' } | null> {
  // 1) Finnhub (supporta CORS browser-side ed è molto veloce)
  if (keys.finnhubKey.trim()) {
    try {
      const url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(stock.ticker)}&token=${encodeURIComponent(keys.finnhubKey.trim())}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = (await res.json()) as { c?: number; dp?: number };
        if (typeof data.c === 'number' && data.c > 0) {
          return {
            price: Number(data.c.toFixed(2)),
            change1dPct: typeof data.dp === 'number' ? Number(data.dp.toFixed(2)) : stock.change1dPct,
            source: 'Finnhub Live',
          };
        }
      }
    } catch {
      // fallback al provider successivo
    }
  }

  // 2) Alpha Vantage (GLOBAL_QUOTE)
  if (keys.alphaVantageKey.trim()) {
    try {
      const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(stock.ticker)}&apikey=${encodeURIComponent(keys.alphaVantageKey.trim())}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = (await res.json()) as {
          'Global Quote'?: { '05. price'?: string; '10. change percent'?: string };
        };
        const quote = data['Global Quote'];
        const price = quote?.['05. price'] ? parseFloat(quote['05. price']) : NaN;
        const pctStr = quote?.['10. change percent']?.replace('%', '') ?? '';
        const changePct = pctStr ? parseFloat(pctStr) : stock.change1dPct;
        if (!Number.isNaN(price) && price > 0) {
          return {
            price: Number(price.toFixed(2)),
            change1dPct: Number.isNaN(changePct) ? stock.change1dPct : Number(changePct.toFixed(2)),
            source: 'Alpha Vantage Live',
          };
        }
      }
    } catch {
      // fallback al dataset precaricato
    }
  }

  return null;
}

export async function testApiProviderConnection(
  provider: 'finnhub' | 'alphaVantage' | 'newsApi',
  apiKey: string
): Promise<{ ok: boolean; message: string }> {
  const key = apiKey.trim();
  if (!key) {
    return { ok: false, message: 'Inserisci prima una chiave API valida.' };
  }

  try {
    if (provider === 'finnhub') {
      const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=MSFT&token=${encodeURIComponent(key)}`);
      const data = (await res.json()) as { c?: number; error?: string };
      if (res.ok && data.c && data.c > 0) {
        return { ok: true, message: `Connessione Finnhub attiva (MSFT live: $${data.c.toFixed(2)}).` };
      }
      return { ok: false, message: data.error || 'Chiave Finnhub non valida o limite richieste raggiunto.' };
    }

    if (provider === 'alphaVantage') {
      const res = await fetch(
        `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=MSFT&apikey=${encodeURIComponent(key)}`
      );
      const data = (await res.json()) as { 'Global Quote'?: { '05. price'?: string }; Information?: string; Note?: string };
      if (data['Global Quote']?.['05. price']) {
        return {
          ok: true,
          message: `Connessione Alpha Vantage attiva (MSFT live: $${parseFloat(data['Global Quote']['05. price']).toFixed(2)}).`,
        };
      }
      return { ok: false, message: data.Information || data.Note || 'Risposta vuota o chiave non valida.' };
    }

    if (provider === 'newsApi') {
      const res = await fetch(
        `https://newsapi.org/v2/everything?q=stock+market&pageSize=1&language=en&apiKey=${encodeURIComponent(key)}`
      );
      const data = (await res.json()) as { status?: string; message?: string };
      if (res.ok && data.status === 'ok') {
        return { ok: true, message: 'Connessione NewsAPI attiva e pronta per il sentiment NLP.' };
      }
      return {
        ok: false,
        message:
          data.message ||
          'NewsAPI limita le chiamate dirette dal browser nel piano gratuito (CORS): la chiave resta comunque salvata in locale.',
      };
    }
  } catch {
    return {
      ok: false,
      message: 'Errore di rete o restrizione CORS del provider. Il sistema continuerà ad usare il dataset precaricato.',
    };
  }

  return { ok: false, message: 'Provider non riconosciuto.' };
}
