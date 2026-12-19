import { useState, useEffect } from 'react';
import { getActiveSeasonalEvent, getMsUntilNextWibMidnight } from '../utils/seasonalTheme';

/**
 * Automatically resolves and keeps the active SKB/seasonal event in sync
 * across WIB (00:00:01) midnight transitions and tab refocuses.
 * Zero polling, zero network calls, zero Supabase footprint.
 */
export function useActiveSeasonalEvent(explicitEvent) {
  const [autoEvent, setAutoEvent] = useState(() =>
    explicitEvent !== undefined ? explicitEvent : getActiveSeasonalEvent()
  );

  useEffect(() => {
    if (explicitEvent !== undefined) {
      setAutoEvent(explicitEvent);
      return;
    }

    let timerId = null;

    const refresh = () => {
      const next = getActiveSeasonalEvent();
      setAutoEvent((prev) => {
        if (prev?.id === next?.id && prev?.activeDate === next?.activeDate && prev?.isPreview === next?.isPreview) {
          return prev;
        }
        return next;
      });
    };

    const scheduleMidnightSwitch = () => {
      if (timerId) clearTimeout(timerId);
      const delay = Math.min(Math.max(getMsUntilNextWibMidnight(), 1000), 24 * 60 * 60 * 1000 + 2000);
      timerId = setTimeout(() => {
        refresh();
        scheduleMidnightSwitch();
      }, delay);
    };

    refresh();
    scheduleMidnightSwitch();

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refresh();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('popstate', refresh);
    }

    return () => {
      if (timerId) clearTimeout(timerId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('popstate', refresh);
      }
    };
  }, [explicitEvent]);

  return explicitEvent !== undefined ? explicitEvent : autoEvent;
}

/**
 * Lightweight inline SVG seasonal motifs & UI accents for NEXA CBT.
 * 0 KB network / 0 Supabase Storage egress / GPU-composited animations only.
 */

function MotifGlyph({ motifId, accent, secondary, className = 'w-5 h-5' }) {
  switch (motifId) {
    case 'ketupat':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 3L27 16L16 29L5 16L16 3Z" stroke={accent} strokeWidth="1.8" fill={accent} fillOpacity="0.12" />
          <path d="M10.5 9.5L21.5 22.5M21.5 9.5L10.5 22.5" stroke={secondary} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="16" cy="16" r="2.2" fill={secondary} />
        </svg>
      );
    case 'crescent_dome':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M20.5 6.5A9.5 9.5 0 1 0 25.5 22a7.5 7.5 0 1 1-5-15.5Z"
            fill={accent}
            fillOpacity="0.18"
            stroke={accent}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M22.5 9.5L23.4 11.7L25.7 12.1L23.9 13.6L24.4 15.9L22.5 14.7L20.6 15.9L21.1 13.6L19.3 12.1L21.6 11.7L22.5 9.5Z" fill={secondary} />
        </svg>
      );
    case 'merdeka_ribbon':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M5 10C10 7 22 13 27 10V16C22 19 10 13 5 16V10Z" fill={accent} fillOpacity="0.85" />
          <path d="M5 16C10 13 22 19 27 16V22C22 25 10 19 5 22V16Z" fill="currentColor" fillOpacity="0.14" stroke={accent} strokeWidth="1.4" />
          <path d="M5 7V26" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4V8M16 24V28" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" />
          <rect x="8" y="8" width="16" height="16" rx="7" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="1.8" />
          <path d="M16 8V24M12 9.5C13.5 13 13.5 19 12 22.5M20 9.5C18.5 13 18.5 19 20 22.5" stroke={secondary} strokeWidth="1.3" />
        </svg>
      );
    case 'surya':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="5.5" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1.8" />
          <path
            d="M16 3.5V7M16 25V28.5M3.5 16H7M25 16H28.5M7.2 7.2L9.7 9.7M22.3 22.3L24.8 24.8M24.8 7.2L22.3 9.7M9.7 22.3L7.2 24.8"
            stroke={secondary}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'lotus':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 6C19.5 11 19.5 17 16 22C12.5 17 12.5 11 16 6Z" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="1.6" />
          <path d="M16 22C10 21 6.5 17.5 6 12.5C10.5 13 14 16 16 22Z" fill={secondary} fillOpacity="0.14" stroke={accent} strokeWidth="1.5" />
          <path d="M16 22C22 21 25.5 17.5 26 12.5C21.5 13 18 16 16 22Z" fill={secondary} fillOpacity="0.14" stroke={accent} strokeWidth="1.5" />
          <path d="M9 25H23" stroke={secondary} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'pine_star':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 6L23 16H19.5L25 23.5H7L12.5 16H9L16 6Z" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M16 23.5V27.5" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="5.5" r="1.8" fill={secondary} />
        </svg>
      );
    case 'book_rays':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M6 12.5C10 11 13.5 11.8 16 14C18.5 11.8 22 11 26 12.5V24C22 22.6 18.5 23.3 16 25.5C13.5 23.3 10 22.6 6 24V12.5Z" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M16 14V25.5M16 5V8.5M10.5 6.8L12.4 9.2M21.5 6.8L19.6 9.2" stroke={secondary} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'batik_kawung':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <ellipse cx="16" cy="9.5" rx="3.5" ry="5" stroke={accent} strokeWidth="1.6" fill={accent} fillOpacity="0.14" />
          <ellipse cx="16" cy="22.5" rx="3.5" ry="5" stroke={accent} strokeWidth="1.6" fill={accent} fillOpacity="0.14" />
          <ellipse cx="9.5" cy="16" rx="5" ry="3.5" stroke={accent} strokeWidth="1.6" fill={accent} fillOpacity="0.14" />
          <ellipse cx="22.5" cy="16" rx="5" ry="3.5" stroke={accent} strokeWidth="1.6" fill={accent} fillOpacity="0.14" />
          <circle cx="16" cy="16" r="2.2" fill={secondary} />
        </svg>
      );
    case 'star_shield':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4L25 7.5V15.5C25 21.2 21.1 25.6 16 27.5C10.9 25.6 7 21.2 7 15.5V7.5L16 4Z" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M16 10.5L17.4 13.7L20.8 14L18.2 16.2L19 19.5L16 17.7L13 19.5L13.8 16.2L11.2 14L14.6 13.7L16 10.5Z" fill={secondary} />
        </svg>
      );
    case 'dawn_olive':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M7 22H25" stroke={secondary} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M10 22A6 6 0 0 1 22 22" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1.7" />
          <path d="M16 7V11.5M9.5 10.5L12 13M22.5 10.5L20 13" stroke={secondary} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'gear_ribbon':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="5" fill={accent} fillOpacity="0.15" stroke={accent} strokeWidth="1.8" />
          <path d="M16 5V8M16 24V27M5 16H8M24 16H27M8.2 8.2L10.4 10.4M21.6 21.6L23.8 23.8M23.8 8.2L21.6 10.4M10.4 21.6L8.2 23.8" stroke={secondary} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'firework':
    default:
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4V11M16 21V28M4 16H11M21 16H28M7.5 7.5L12 12M20 20L24.5 24.5M24.5 7.5L20 12M12 20L7.5 24.5" stroke={accent} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="16" cy="16" r="2.6" fill={secondary} />
        </svg>
      );
  }
}

/**
 * Subtle geometric orbital ornament layered behind AppSplash emblem.
 */
export function SeasonalSplashOrnament({ event, isDarkMode = false }) {
  if (!event) return null;
  const accent = isDarkMode ? event.accentDark : event.accentLight;
  const secondary = isDarkMode ? event.secondaryDark : event.secondaryLight;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center seasonal-ornament-enter"
    >
      <svg viewBox="0 0 220 220" fill="none" className="w-56 h-56 opacity-45 dark:opacity-35">
        {/* Outer delicate diamond/octagonal geometric halo */}
        <circle cx="110" cy="110" r="98" stroke={accent} strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 7" />
        <path
          d="M110 12L120 22M110 208L100 198M12 110L22 100M208 110L198 120"
          stroke={secondary}
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="38" cy="38" r="3" fill={secondary} fillOpacity="0.55" />
        <circle cx="182" cy="38" r="2.5" fill={accent} fillOpacity="0.55" />
        <circle cx="38" cy="182" r="2.5" fill={accent} fillOpacity="0.55" />
        <circle cx="182" cy="182" r="3" fill={secondary} fillOpacity="0.55" />
      </svg>
    </div>
  );
}

/**
 * Low-opacity geometric backdrop accent for LoginView (desktop editorial panel & mobile header).
 */
export function SeasonalLoginBackdrop({ event, variant = 'desktop' }) {
  if (!event) return null;
  const accent = event.accentDark;
  const secondary = event.secondaryDark;

  if (variant === 'mobile') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute top-2 right-3 opacity-20">
        <MotifGlyph motifId={event.motifId} accent="#ffffff" secondary="#ffffff" className="w-16 h-16" />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Top-right subtle geometric corner filigree */}
      <div className="absolute -top-6 -right-6 w-52 h-52 opacity-[0.14] seasonal-float-gentle">
        <MotifGlyph motifId={event.motifId} accent={accent} secondary={secondary} className="w-full h-full" />
      </div>
      {/* Subtle bottom-right harmonic glow */}
      <div
        className="absolute -bottom-24 right-8 w-72 h-72 rounded-full blur-3xl opacity-15"
        style={{ background: `radial-gradient(circle, ${secondary} 0%, transparent 70%)` }}
      />
    </div>
  );
}

/**
 * Compact thematic event pill for AppSplash & LoginView.
 */
export function SeasonalEventPill({ event, isDarkMode = false, onDarkSurface = false, className = '' }) {
  if (!event) return null;
  const accent = onDarkSurface || isDarkMode ? event.accentDark : event.accentLight;
  const secondary = onDarkSurface || isDarkMode ? event.secondaryDark : event.secondaryLight;

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold border max-w-full ${className}`}
      style={{
        backgroundColor: onDarkSurface ? 'rgba(255, 255, 255, 0.08)' : isDarkMode ? event.surfaceTintDark : event.surfaceTintLight,
        borderColor: onDarkSurface ? 'rgba(255, 255, 255, 0.18)' : isDarkMode ? event.borderDark : event.borderLight,
        color: onDarkSurface ? '#f8fafc' : accent,
      }}
    >
      <MotifGlyph motifId={event.motifId} accent={onDarkSurface ? accent : accent} secondary={secondary} className="w-4 h-4 shrink-0" />
      <span className="truncate">{event.greeting}</span>
    </div>
  );
}

/**
 * Compact, dismissible in-app dashboard greeting banner.
 * Persists dismissal per event in sessionStorage (0 DB / 0 network).
 */
export function SeasonalBanner({ event, isDarkMode = false }) {
  const resolvedEvent = useActiveSeasonalEvent(event);
  const storageKey = resolvedEvent ? `nexa_seasonal_dismissed_${resolvedEvent.id}` : '';
  const [dismissed, setDismissed] = useState(() => {
    if (!storageKey || typeof sessionStorage === 'undefined') return false;
    try {
      return sessionStorage.getItem(storageKey) === '1';
    } catch (_) {
      return false;
    }
  });

  useEffect(() => {
    if (!storageKey || typeof sessionStorage === 'undefined') {
      setDismissed(false);
      return;
    }
    try {
      setDismissed(sessionStorage.getItem(storageKey) === '1');
    } catch (_) {
      setDismissed(false);
    }
  }, [storageKey]);

  if (!resolvedEvent || dismissed) return null;

  const accent = isDarkMode ? resolvedEvent.accentDark : resolvedEvent.accentLight;
  const secondary = isDarkMode ? resolvedEvent.secondaryDark : resolvedEvent.secondaryLight;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      if (typeof sessionStorage !== 'undefined' && storageKey) {
        sessionStorage.setItem(storageKey, '1');
      }
    } catch (_) {}
  };

  return (
    <div
      role="status"
      aria-label={resolvedEvent.greeting}
      className="relative overflow-hidden rounded-2xl border px-3.5 py-3 sm:px-4 sm:py-3.5 flex items-center justify-between gap-3 transition-colors"
      style={{
        backgroundColor: isDarkMode ? resolvedEvent.surfaceTintDark : resolvedEvent.surfaceTintLight,
        borderColor: isDarkMode ? resolvedEvent.borderDark : resolvedEvent.borderLight,
      }}
    >
      {/* Left accent bar */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: accent }}
      />

      <div className="flex items-center gap-3 min-w-0 pl-1.5">
        <div
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 border"
          style={{
            backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.85)',
            borderColor: isDarkMode ? resolvedEvent.borderDark : resolvedEvent.borderLight,
          }}
        >
          <MotifGlyph motifId={resolvedEvent.motifId} accent={accent} secondary={secondary} className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="text-xs sm:text-sm font-extrabold leading-snug"
              style={{ color: accent }}
            >
              {resolvedEvent.greeting}
            </span>
            {resolvedEvent.isPreview && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                Pratinjau
              </span>
            )}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5 line-clamp-2">
            {resolvedEvent.subtitle}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Tutup ucapan hari besar"
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
      >
        <span className="material-symbols-outlined text-[18px]">close</span>
      </button>
    </div>
  );
}
