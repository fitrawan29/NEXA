import { useEffect, useState, useCallback, useMemo } from 'react';
import nexaLogo from '../assets/screen_3_logo.png';
import { getActiveSeasonalEvent } from '../utils/seasonalTheme';
import { SeasonalSplashOrnament, SeasonalEventPill } from './SeasonalMotifs';

const ROLE_NODES = [
  { label: 'Siswa', color: '#059669', darkColor: '#10b981', cx: 64, cy: 10 },
  { label: 'Guru', color: '#d97706', darkColor: '#f59e0b', cx: 118, cy: 64 },
  { label: 'Admin', color: '#2563eb', darkColor: '#3b82f6', cx: 64, cy: 118 },
  { label: 'Super Admin', color: '#0e7490', darkColor: '#06b6d4', cx: 10, cy: 64 },
];

const CBT_PILLARS = [
  { icon: 'verified_user', label: 'Ruang Terisolasi' },
  { icon: 'quiz', label: 'Bank Soal AKM' },
  { icon: 'analytics', label: 'Rekap Presisi' },
];

/**
 * Signature Pre-Login Splash Screen for NEXA CBT.
 * Displays an academic orbital emblem representing the 4 NEXA roles,
 * official logo, wordmark, and CBT identity pillars before revealing LoginView.
 */
const AppSplash = ({ onFinish, isDarkMode = false }) => {
  const [exiting, setExiting] = useState(false);
  const seasonalEvent = useMemo(() => getActiveSeasonalEvent(), []);
  const splashAccent = seasonalEvent
    ? isDarkMode
      ? seasonalEvent.accentDark
      : seasonalEvent.accentLight
    : isDarkMode
    ? '#10b981'
    : '#059669';

  const triggerExit = useCallback(() => {
    setExiting((prev) => {
      if (prev) return prev;
      return true;
    });
  }, []);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const holdDuration = prefersReducedMotion ? 550 : 1850;
    const holdTimer = setTimeout(triggerExit, holdDuration);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(holdTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [triggerExit]);

  useEffect(() => {
    if (!exiting) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const finishTimer = setTimeout(() => {
      onFinish?.();
    }, prefersReducedMotion ? 120 : 420);

    return () => clearTimeout(finishTimer);
  }, [exiting, onFinish]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat NEXA CBT"
      onClick={triggerExit}
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center px-6 select-none cursor-pointer bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 transition-all duration-400 ${
        exiting ? 'app-splash-exit pointer-events-none' : ''
      }`}
    >
      {/* Subtle architectural grid matching LoginView */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(110,110,104,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(110,110,104,0.14) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Ambient radial focus glow behind emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-72 h-72 rounded-full blur-3xl opacity-20 dark:opacity-15"
        style={{
          background: `radial-gradient(circle, ${splashAccent} 0%, transparent 70%)`,
        }}
      />

      {/* Main Centered Identity Block */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
        {/* Orbital 4-Role Academic Emblem + Official Logo */}
        <div className="relative w-32 h-32 flex items-center justify-center mb-6">
          <SeasonalSplashOrnament event={seasonalEvent} isDarkMode={isDarkMode} />
          <svg
            viewBox="0 0 128 128"
            fill="none"
            className="absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            {/* Outer subtle static track */}
            <circle
              cx="64"
              cy="64"
              r="54"
              stroke="currentColor"
              strokeOpacity="0.1"
              strokeWidth="1.25"
            />
            {/* Animated precision draw ring */}
            <circle
              cx="64"
              cy="64"
              r="54"
              stroke={splashAccent}
              strokeWidth="1.75"
              strokeLinecap="round"
              transform="rotate(-90 64 64)"
              className="app-splash-ring-draw"
            />
            {/* Inner dashed academic orbit */}
            <circle
              cx="64"
              cy="64"
              r="42"
              stroke="currentColor"
              strokeOpacity="0.16"
              strokeWidth="1"
              strokeDasharray="4 5"
              className="login-orbit-spin"
            />
            {/* 4 Role Ecosystem Nodes (Siswa, Guru, Admin, Super Admin) */}
            {ROLE_NODES.map((node, idx) => (
              <g
                key={node.label}
                className="app-splash-node"
                style={{ animationDelay: `${180 + idx * 90}ms` }}
              >
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r="6"
                  fill={isDarkMode ? '#16181d' : '#ffffff'}
                  stroke={isDarkMode ? node.darkColor : node.color}
                  strokeWidth="2"
                />
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r="2.4"
                  fill={isDarkMode ? node.darkColor : node.color}
                />
              </g>
            ))}
          </svg>

          {/* Logo Container */}
          <div className="app-splash-logo relative w-20 h-20 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg flex items-center justify-center p-3">
            <img
              src={nexaLogo}
              alt="Logo NEXA"
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        {/* Brand Wordmark + CBT Badge */}
        <div className="app-splash-text flex items-center justify-center gap-2.5 mb-2">
          <h1 className="text-3xl sm:text-4xl font-black tracking-[0.16em] text-slate-900 dark:text-slate-100">
            NEXA
          </h1>
          <span className="px-2 py-0.5 rounded-md text-[11px] font-extrabold tracking-widest uppercase bg-primary/10 text-primary border border-primary/25">
            CBT
          </span>
        </div>

        <p
          className="app-splash-text text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 tracking-wide mb-4"
          style={{ animationDelay: '220ms' }}
        >
          The Future of Smart Education
        </p>

        {seasonalEvent && (
          <div className="app-splash-text mb-5 max-w-full" style={{ animationDelay: '280ms' }}>
            <SeasonalEventPill event={seasonalEvent} isDarkMode={isDarkMode} />
          </div>
        )}

        {/* 3 CBT Identity Pillars */}
        <div
          className="app-splash-text flex flex-wrap items-center justify-center gap-2 mb-7"
          style={{ animationDelay: '340ms' }}
        >
          {CBT_PILLARS.map((pillar) => (
            <span
              key={pillar.label}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-xs"
            >
              <span className="material-symbols-outlined text-[14px] text-primary">
                {pillar.icon}
              </span>
              {pillar.label}
            </span>
          ))}
        </div>

        {/* Precision Linear Progress Bar */}
        <div className="w-48 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mb-3">
          <div
            className="h-full rounded-full bg-primary app-splash-progress"
            style={seasonalEvent ? { backgroundColor: splashAccent } : undefined}
          />
        </div>

        <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500">
          Menyiapkan portal ujian · ketuk untuk lewati
        </span>
      </div>
    </div>
  );
};

export default AppSplash;
