import React, { useState } from 'react';
import {
  Area,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StockAsset, StockDecisionOutput } from '../types/market';
import { formatCurrency } from '../engine/decisionEngine';
import { useApp } from '../context/AppContext';

interface PriceActionChartProps {
  stock: StockAsset;
  decision: StockDecisionOutput;
}

export const PriceActionChart: React.FC<PriceActionChartProps> = ({ stock, decision }) => {
  const { theme, viewMode } = useApp();
  const [showIndicators, setShowIndicators] = useState(true);
  const [showPlanLines, setShowPlanLines] = useState(true);

  const prices = stock.priceHistory.map((p) => p.price);
  const allVals = showPlanLines
    ? [...prices, decision.stopLoss, decision.takeProfit1, decision.fairValue]
    : prices;
  const minVal = Math.min(...allVals) * 0.96;
  const maxVal = Math.max(...allVals) * 1.04;

  const axisColor = theme === 'dark' ? '#94a3b8' : '#64748b';
  const gridColor = theme === 'dark' ? '#1e293b' : '#e2e8f0';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            Prezzo
          </span>
          {showIndicators && (
            <>
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <span className="w-3 h-0.5 bg-amber-400" /> EMA 20
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <span className="w-3 h-0.5 bg-purple-400" /> VWAP
              </span>
            </>
          )}
          {showPlanLines && (
            <>
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <span className="w-3 h-0.5 bg-emerald-500" /> {viewMode === 'simple' ? 'Obiettivo' : 'TP1'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                <span className="w-3 h-0.5 bg-rose-500" /> Stop-Loss
              </span>
              <span className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
                <span className="w-3 h-0.5 bg-indigo-500" /> Fair Value
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowIndicators((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
              showIndicators
                ? 'bg-sky-500/15 border-sky-500/30 text-sky-600 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            EMA / VWAP
          </button>
          <button
            type="button"
            onClick={() => setShowPlanLines((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
              showPlanLines
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            Livelli Piano
          </button>
        </div>
      </div>

      <div className="w-full h-72 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={stock.priceHistory} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
            <defs>
              <linearGradient id={`priceGrad-${stock.ticker}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: gridColor }}
              minTickGap={22}
            />
            <YAxis
              domain={[minVal, maxVal]}
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={60}
              tickFormatter={(v: number) => v.toFixed(v < 20 ? 2 : 0)}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
                borderColor: theme === 'dark' ? '#334155' : '#e2e8f0',
                borderRadius: 12,
                fontSize: 12,
              }}
              formatter={(value: number, name: string) => [
                formatCurrency(value, stock.currency),
                name === 'price' ? 'Prezzo' : name === 'ema20' ? 'EMA 20' : name === 'vwap' ? 'VWAP' : name,
              ]}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke="#0ea5e9"
              strokeWidth={2.2}
              fill={`url(#priceGrad-${stock.ticker})`}
              isAnimationActive={false}
            />
            {showIndicators && (
              <>
                <Line type="monotone" dataKey="ema20" stroke="#f59e0b" strokeWidth={1.4} dot={false} isAnimationActive={false} />
                <Line
                  type="monotone"
                  dataKey="vwap"
                  stroke="#a855f7"
                  strokeWidth={1.3}
                  strokeDasharray="3 3"
                  dot={false}
                  isAnimationActive={false}
                />
              </>
            )}

            {showPlanLines && (
              <>
                <ReferenceLine
                  y={decision.takeProfit1}
                  stroke="#10b981"
                  strokeDasharray="5 4"
                  label={{
                    value: `TP1 ${formatCurrency(decision.takeProfit1, stock.currency)}`,
                    position: 'insideTopRight',
                    fill: '#10b981',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
                <ReferenceLine
                  y={decision.fairValue}
                  stroke="#6366f1"
                  strokeDasharray="3 3"
                  label={{
                    value: `FV ${formatCurrency(decision.fairValue, stock.currency)}`,
                    position: 'insideTopLeft',
                    fill: '#818cf8',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
                <ReferenceLine
                  y={decision.stopLoss}
                  stroke="#f43f5e"
                  strokeDasharray="5 4"
                  label={{
                    value: `SL ${formatCurrency(decision.stopLoss, stock.currency)}`,
                    position: 'insideBottomRight',
                    fill: '#f43f5e',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
              </>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
