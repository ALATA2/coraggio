# AlphaCompass — Piattaforma di Analisi Azionaria Multifattoriale & Decision Engine

**AlphaCompass** è un'applicazione web **100% Frontend (client-side)** costruita con **React + Vite + TypeScript + TailwindCSS + Recharts**, pronta per il deploy gratuito su **GitHub Pages**.

Trasforma variabili **fondamentali (A), di settore (B), macroeconomiche (C), geopolitiche e di supply chain (D), tecniche/microstruttura/comportamentali (E) e dati alternativi/NLP/quantitativi (F)** in un **piano d'azione chiaro e numerico** leggibile sia in **Modalità Semplice** (con tooltip glossario in italiano chiaro) sia in **Modalità Esperto**:
- **Cosa comprare / evitare** (Verdetto + Fair Value vs Prezzo)
- **Quando comprare** (Zona di ingresso ottimale e probabilità direzionale)
- **Quanti soldi allocare** (Position Sizing aggiustato per volatilità, rischio geopolitico e profilo utente + VaR 95%)
- **Quando vendere** (Take-Profit 1/2 e Stop-Loss tecnico)

---

## Architettura del Progetto

```text
Investimenti/
├── .github/workflows/deploy.yml   # CI/CD automatico su GitHub Pages a ogni push su main
├── .gitignore                     # Esclude node_modules, dist, .env e file di sistema
├── LICENSE                        # Licenza MIT
├── vite.config.ts                 # Configurazione Vite con base: './' per GitHub Pages
└── src/
    ├── types/market.ts            # Modelli TypeScript completi per le 6 macro-categorie A–F
    ├── data/
    │   ├── glossary.ts            # Dizionario Semplice/Esperto con tooltip interattivi
    │   ├── macroContext.ts        # Quadro macroeconomico (Fed, BCE, inflazione, FX) e outlook settori
    │   └── stocksDataset.ts       # 18 titoli multi-mercato (Italia/FTSE MIB, Europa, USA, Asia) precaricati
    ├── engine/
    │   ├── scoringEngine.ts       # Scoring 0–100 su 6 categorie A–F con pesi dinamici (Breve/Medio/Lungo)
    │   ├── decisionEngine.ts      # 5 output decisionali: Mispricing, Timing, Alpha, Risk/Sizing, Anomalie
    │   ├── portfolioEngine.ts     # Correlazione Pearson, concentrazione, netto costi/FX/tasse 26%, disciplina
    │   └── liveApiService.ts      # Connettore opzionale client-side (Finnhub, Alpha Vantage, NewsAPI)
    ├── context/AppContext.tsx     # Stato globale con persistenza in localStorage
    ├── components/                # Layout, GlossaryTerm, PriceActionChart, ScoreRadarChart, SupplyChainMap
    └── pages/                     # Dashboard, Screener (Top-Down/Bottom-Up), StockDetail, Portfolio, Settings
```

---

## Funzionalità Principali

1. **Motore Multifattoriale A–F Client-Side**
   - Ricalcola istantaneamente i punteggi al cambio di **Orizzonte Temporale** (*Breve*, *Medio*, *Lungo*), modificando i pesi delle 6 categorie.
2. **Fase 1 — Screener a Doppia Modalità**
   - **Top-Down:** parte dallo scenario macro/geopolitico, evidenzia i settori favoriti e filtra i migliori titoli al loro interno.
   - **Bottom-Up:** filtri personalizzabili su valutazione (*Sottovalutato*), crescita ricavi, debito/equity, dividend yield, rischio geopolitico e Alpha positivo + preset rapidi.
3. **Fase 2 — Scheda Titolo & 5 Output Decisionali**
   - Valutazione (*Fair Value*, *Target Price*, *Mispricing*), Timing & Livelli (*Ingresso, TP1/TP2, SL, R/R*), Potenziale Alpha vs Benchmark, Risk Management (*Volatilità, VaR 95%, Position Sizing € e azioni*), Alert Anomalie (*trimestrali imminenti, scadenze lock-up, FOMO/Gamma Squeeze, rischi geopolitici, cointegrazione*).
   - Grafico interattivo 90 sedute con **EMA 20, VWAP e linee del Piano Operativo** + Radar A–F + Scheda ispezionabile di tutte le variabili A–F inclusa la **Supply Chain Map**.
4. **Fase 3 — Portafoglio, Costi Reali & Disciplina**
   - Persistenza automatica in `localStorage` + **Export/Import JSON**.
   - **Cruscotto Disciplina** anti-panico e anti-euforia (alert su Stop-Loss, Take-Profit e deterioramento della tesi iniziale).
   - **Calcolatore Rendimento Netto Reale:** commissioni broker, spread cambio FX e imposta sulle plusvalenze (configurabile, default **26%** Italia).
   - **Matrice di Correlazione** a 90 sedute e avvisi automatici di concentrazione per settore, area geografica, valuta e singolo titolo.
5. **Sicurezza API & Dati Precaricati**
   - Funziona al 100% offline/appena aperta grazie a 18 titoli precaricati realistici.
   - Nella pagina **Impostazioni & API** è possibile salvare opzionalmente le proprie chiavi (Finnhub, Alpha Vantage, NewsAPI) **esclusivamente nel `localStorage` del browser**, mai nel codice sorgente.

---

## Avvio in Locale

Prerequisito: **Node.js 20+** (o 22 LTS).

```bash
# 1. Installa le dipendenze
npm install

# 2. Avvia il server di sviluppo locale
npm run dev

# 3. Build di produzione (verifica TypeScript + bundle in dist/)
npm run build
```

---

## Guida Passo-Passo: Deploy Gratuito su GitHub Pages

Il repository è già predisposto con:
- `vite.config.ts` configurato con `base: './'`
- `HashRouter` per evitare errori 404 al refresh delle pagine
- Workflow GitHub Actions automatico in `.github/workflows/deploy.yml`

### Passaggi per pubblicarlo online:
1. Crea un nuovo repository pubblico su GitHub (es. `alphacompass`).
2. Inizializza Git nella cartella del progetto e fai il push sul branch `main`:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: AlphaCompass Equity Decision Suite"
   git branch -M main
   git remote add origin https://github.com/<TUO-USERNAME>/<TUO-REPO>.git
   git push -u origin main
   ```
3. Apri il repository su GitHub e vai su **Settings → Pages**.
4. Nella sezione **Build and deployment → Source**, seleziona **GitHub Actions**.
5. Ad ogni push sul branch `main`, la GitHub Action eseguirà automaticamente `npm ci`, `npm run build` e pubblicherà la cartella `dist/` su `https://<TUO-USERNAME>.github.io/<TUO-REPO>/`.

---

## Disclaimer Finanziario

> **Avviso Importante:** AlphaCompass è uno strumento software esclusivamente **educativo, informativo e di supporto all'analisi quantitativa**. Le stime di Fair Value, i punteggi multifattoriali, i livelli operativi (Ingresso, Take-Profit, Stop-Loss) e le simulazioni fiscali/di portafoglio **non costituiscono consulenza finanziaria personalizzata**, sollecitazione al pubblico risparmio o raccomandazione di acquisto/vendita di strumenti finanziari. Investire sui mercati azionari comporta il rischio di perdita parziale o totale del capitale investito. Ogni decisione operativa resta sotto la piena responsabilità dell'utente.

## Licenza

Distribuito sotto licenza **MIT**. Vedi il file [LICENSE](./LICENSE).
