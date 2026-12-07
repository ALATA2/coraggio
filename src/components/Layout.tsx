import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  Compass,
  Filter,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Moon,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TimeHorizon } from '../types/market';
import { DisclaimerBanner } from './DisclaimerBanner';

const NAV_ITEMS = [
  { to: '/', label: 'Panoramica', icon: LayoutDashboard },
  { to: '/screener', label: 'Fase 1 • Screener', icon: Filter },
  { to: '/stock/MSFT', label: 'Fase 2 • Analisi Titolo', icon: Activity, matchPrefix: '/stock' },
  { to: '/portfolio', label: 'Fase 3 • Portafoglio', icon: Briefcase },
  { to: '/settings', label: 'Impostazioni & API', icon: Settings },
];

const HORIZONS: { id: TimeHorizon; label: string; short: string }[] = [
  { id: 'short', label: 'Breve (gg/sett)', short: 'Breve' },
  { id: 'medium', label: 'Medio (mesi)', short: 'Medio' },
  { id: 'long', label: 'Lungo (anni)', short: 'Lungo' },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme, toggleTheme, viewMode, setViewMode, profile, setHorizon, portfolioAnalytics } = useApp();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const criticalAlertsCount = portfolioAnalytics.allDisciplineAlerts.filter((a) => a.severity === 'critical').length;

  const isActive = (to: string, matchPrefix?: string) => {
    if (matchPrefix) return location.pathname.startsWith(matchPrefix);
    return location.pathname === to;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-surface-950 text-slate-900 dark:text-slate-100">
      {/* Topbar Sticky */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 dark:border-slate-800/90 bg-white/85 dark:bg-surface-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-sky-600 flex items-center justify-center shadow-md shadow-emerald-500/20">
                <Compass className="w-5 h-5 text-white" />
              </div>
              <div className="leading-tight">
                <span className="font-extrabold tracking-tight text-base block">AlphaCompass</span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Decision Engine 100% Client
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to, item.matchPrefix);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.to === '/portfolio' && criticalAlertsCount > 0 && (
                    <span
                      title={`${criticalAlertsCount} alert critici attivi in portafoglio`}
                      className="ml-0.5 px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-bold"
                    >
                      {criticalAlertsCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Controls: Modalità Semplice/Esperto + Tema */}
          <div className="flex items-center gap-2">
            {/* Prominent Toggle Semplice / Esperto */}
            <div
              className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700"
              role="group"
              aria-label="Modalità di lettura"
            >
              <button
                type="button"
                onClick={() => setViewMode('simple')}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  viewMode === 'simple'
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Semplice</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('expert')}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  viewMode === 'expert'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Esperto</span>
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Cambia tema chiaro o scuro"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Apri menu"
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Sub-bar globale: Orizzonte Temporale Dinamico */}
        <div className="border-t border-slate-200/70 dark:border-slate-800/70 bg-slate-50/90 dark:bg-surface-900/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-500 dark:text-slate-400">Orizzonte Scoring:</span>
              <div className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                {HORIZONS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setHorizon(h.id)}
                    className={`px-2.5 py-1 rounded-md font-semibold transition ${
                      profile.horizon === h.id
                        ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="hidden sm:inline">{h.label}</span>
                    <span className="sm:hidden">{h.short}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="hidden md:flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              <span>
                Capitale: <strong className="text-slate-800 dark:text-slate-200">€{profile.totalCapitalEur.toLocaleString('it-IT')}</strong>
              </span>
              <span>
                Profilo: <strong className="capitalize text-slate-800 dark:text-slate-200">{profile.riskProfile}</strong>
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">● Motore A–F Attivo</span>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to, item.matchPrefix);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.to === '/portfolio' && criticalAlertsCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-xs font-bold">
                      {criticalAlertsCount} alert
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</main>

      <DisclaimerBanner />
    </div>
  );
};
