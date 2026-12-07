import React from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { CategoryScores, CategoryWeights } from '../types/market';
import { useApp } from '../context/AppContext';

interface ScoreRadarChartProps {
  scores: CategoryScores;
  weights: CategoryWeights;
}

export const ScoreRadarChart: React.FC<ScoreRadarChartProps> = ({ scores, weights }) => {
  const { viewMode, theme } = useApp();

  const data = [
    {
      axis: viewMode === 'simple' ? 'A. Bilancio' : 'A. Fondam.',
      score: scores.fundamentals,
      weight: Math.round(weights.fundamentals * 100),
    },
    {
      axis: 'B. Settore',
      score: scores.sector,
      weight: Math.round(weights.sector * 100),
    },
    {
      axis: 'C. Macro',
      score: scores.macro,
      weight: Math.round(weights.macro * 100),
    },
    {
      axis: viewMode === 'simple' ? 'D. Geopolit.' : 'D. Geo/Supply',
      score: scores.geopolitics,
      weight: Math.round(weights.geopolitics * 100),
    },
    {
      axis: viewMode === 'simple' ? 'E. Grafico' : 'E. Tecnica',
      score: scores.technicals,
      weight: Math.round(weights.technicals * 100),
    },
    {
      axis: viewMode === 'simple' ? 'F. News/Dati' : 'F. NLP/Quant',
      score: scores.advanced,
      weight: Math.round(weights.advanced * 100),
    },
  ];

  const gridStroke = theme === 'dark' ? '#334155' : '#cbd5e1';
  const tickColor = theme === 'dark' ? '#cbd5e1' : '#334155';

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="58%" margin={{ top: 8, right: 28, bottom: 8, left: 28 }}>
          <PolarGrid stroke={gridStroke} />
          <PolarAngleAxis dataKey="axis" tick={{ fill: tickColor, fontSize: 11, fontWeight: 600 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
              borderColor: theme === 'dark' ? '#334155' : '#e2e8f0',
              borderRadius: 12,
              fontSize: 12,
            }}
            formatter={(value: number, _name: string, item: { payload?: { weight?: number } }) => [
              `${value}/100 (peso orizzonte: ${item.payload?.weight ?? 0}%)`,
              'Punteggio',
            ]}
          />
          <Radar
            name="Score"
            dataKey="score"
            stroke="#10b981"
            fill="#10b981"
            fillOpacity={0.28}
            strokeWidth={2.2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};
