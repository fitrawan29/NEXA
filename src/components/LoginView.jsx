import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import nexaLogo from '../assets/screen_3_logo.png';
import { getActiveSeasonalEvent } from '../utils/seasonalTheme';
import { SeasonalLoginBackdrop, SeasonalEventPill } from './SeasonalMotifs';

const LOGIN_ROLES = [
  {
    val: 'siswa',
    label: 'Siswa',
    shortLabel: 'Siswa',
    icon: 'school',
    desc: 'Ikuti ujian & lihat hasil',
    splashTitle: 'Portal Siswa',
    splashSub: 'Ruang ujian aman & terpantau',
    accent: '#059669',
    accentSoft: 'rgba(5, 150, 105, 0.12)',
  },
  {
    val: 'guru',
    label: 'Guru',
    shortLabel: 'Guru',
    icon: 'local_library',
    desc: 'Kelola soal & koreksi nilai',
    splashTitle: 'Portal Guru',
    splashSub: 'Bank soal, analisis & penilaian',
    accent: '#d97706',
    accentSoft: 'rgba(217, 119, 6, 0.12)',
  },
  {
    val: 'admin',
    label: 'Admin',
    shortLabel: 'Admin',
    icon: 'admin_panel_settings',
    desc: 'Atur jadwal & peserta ujian',
    splashTitle: 'Portal Admin',
    splashSub: 'Manajemen jadwal & proktor sekolah',
    accent: '#2563eb',
    accentSoft: 'rgba(37, 99, 235, 0.12)',
  },
  {
    val: 'super_admin',
    label: 'S-Admin',
    shortLabel: 'S-Admin',
    icon: 'shield_person',
    desc: 'Kelola instansi sekolah',
    splashTitle: 'Portal Super Admin',
    splashSub: 'Kendali penuh multi-instansi',
    accent: '#0e7490',
    accentSoft: 'rgba(14, 116, 144, 0.12)',
  },
];

const REGISTER_ROLES = [
  { val: 'siswa', label: 'Daftar Siswa', icon: 'school', desc: 'Akun peserta ujian sekolah' },
  { val: 'guru', label: 'Daftar Guru', icon: 'local_library', desc: 'Akun pengajar & pembuat soal' },
];

function getSchoolMonogram(name) {
  if (!name || typeof name !== 'string') return 'NX';
  const words = name
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'NX';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  const skip = new Set(['NEGERI', 'SWASTA', 'ISLAM', 'TERPADU', 'DI', 'DAN']);
  const significant = words.filter((w) => !skip.has(w.toUpperCase()));
  const pick = significant.length >= 2 ? significant : words;
  return (pick[0][0] + pick[pick.length - 1][0]).toUpperCase();
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Bespoke character-based inline SVG vectors for each role's splash animation:
 * - siswa: Seorang Siswa (student with collar, tie & exam book)
 * - guru: Seorang Guru (teacher with glasses, formal collar & teaching board/pointer)
 * - admin: Seorang Teknisi (technician with headset, polo collar & gear/wrench badge)
 * - super_admin: Seorang Manager (executive manager with suit, tie & leadership star/chart)
 * 0 KB network / 0 Supabase Storage egress; GPU-composited stroke-dashoffset.
 */
function RoleSplashVector({ role, accent }) {
  if (role === 'siswa') {
    // Seorang Siswa: karakter pelajar berseragam, dasi sekolah & buku ujian
    return (
      <svg viewBox="0 0 100 100" className="w-24 h-24" fill="none" aria-hidden="true">
        <circle cx="50" cy="50" r="44" stroke={accent} strokeOpacity="0.2" strokeWidth="1.5" strokeDasharray="4 4" />
        {/* Topi / rambut pelajar */}
        <path
          d="M34 34C34 24.5 41 19 50 19C59 19 66 24.5 66 34"
          fill={accent}
          fillOpacity="0.14"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinecap="round"
          className="role-splash-stroke"
        />
        <path
          d="M35 31C41 28 49 27.5 55 30C59 31.5 63 31.5 65 30.5"
          stroke={accent}
          strokeWidth="2.2"
          strokeLinecap="round"
          className="role-splash-stroke"
        />
        {/* Wajah */}
        <circle
          cx="50"
          cy="37"
          r="12"
          stroke={accent}
          strokeWidth="2.4"
          className="role-splash-stroke"
        />
        <circle cx="46" cy="36.5" r="1.4" fill={accent} />
        <circle cx="54" cy="36.5" r="1.4" fill={accent} />
        <path d="M46.5 41.5C48 43.2 52 43.2 53.5 41.5" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        {/* Bahu & seragam sekolah */}
        <path
          d="M24 80C25.5 63 35.5 55 50 55C64.5 55 74.5 63 76 80"
          fill={accent}
          fillOpacity="0.1"
          stroke={accent}
          strokeWidth="2.5"
          strokeLinecap="round"
          className="role-splash-stroke"
        />
        {/* Kerah & dasi siswa */}
        <path
          d="M42 56L50 64L58 56"
          stroke={accent}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="role-splash-stroke"
        />
        <path
          d="M50 64L48 75L50 78L52 75L50 64Z"
          fill={accent}
          fillOpacity="0.3"
          stroke={accent}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Buku / lembar ujian kecil di sisi kanan */}
        <rect
          x="63"
          y="61"
          width="17"
          height="19"
          rx="3"
          fill={accent}
          fillOpacity="0.18"
          stroke={accent}
          strokeWidth="2.2"
          className="role-splash-stroke"
        />
        <path d="M67 67H76M67 72H74" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (role === 'guru') {
    // Seorang Guru: karakter pendidik berkacamata dengan buku ajar & papan tulis
    return (
      <svg viewBox="0 0 100 100" className="w-24 h-24" fill="none" aria-hidden="true">
        <circle cx="50" cy="50" r="44" stroke={accent} strokeOpacity="0.2" strokeWidth="1.5" strokeDasharray="4 4" />
        {/* Papan tulis kecil di latar kanan atas */}
        <rect
          x="61"
          y="20"
          width="21"
          height="15"
          rx="2.5"
          fill={accent}
          fillOpacity="0.14"
          stroke={accent}
          strokeWidth="2"
          className="role-splash-stroke"
        />
        <path d="M65 25.5H77M65 30H73" stroke={accent} strokeWidth="1.7" strokeLinecap="round" />
        {/* Kepala & rambut guru */}
        <path
          d="M32 33C32.5 23 39 19 47 19C55 19 61 23.5 61.5 33"
          fill={accent}
          fillOpacity="0.14"
          stroke={accent}
          strokeWidth="2.3"
          strokeLinecap="round"
          className="role-splash-stroke"
        />
        <circle cx="47" cy="37" r="12" stroke={accent} strokeWidth="2.4" className="role-splash-stroke" />
        {/* Kacamata pendidik */}
        <rect x="38.5" y="33.5" width="7" height="5.5" rx="2" stroke={accent} strokeWidth="1.9" />
        <rect x="48.5" y="33.5" width="7" height="5.5" rx="2" stroke={accent} strokeWidth="1.9" />
        <path d="M45.5 36.2H48.5" stroke={accent} strokeWidth="1.8" />
        <path d="M43.5 42.5C45.2 44 48.8 44 50.5 42.5" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
        {/* Bahu & busana rapi guru */}
        <path
          d="M21 80C22.5 63.5 32.5 55.5 47 55.5C61.5 55.5 71 63.5 72.5 80"
          fill={accent}
          fillOpacity="0.1"
          stroke={accent}
          strokeWidth="2.5"
          strokeLinecap="round"
          className="role-splash-stroke"
        />
        {/* Kerah & buku terbuka */}
        <path
          d="M39 56.5L47 64.5L55 56.5"
          stroke={accent}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Pointer mengajar ke arah papan */}
        <path d="M64 60L75 39" stroke={accent} strokeWidth="2.2" strokeLinecap="round" className="role-splash-stroke" />
        <circle cx="75.5" cy="38.5" r="2" fill={accent} />
      </svg>
    );
  }

  if (role === 'admin') {
    // Seorang Teknisi: karakter teknisi ber-headset, topi/helm ringan & ikon roda gigi / kunci
    return (
      <svg viewBox="0 0 100 100" className="w-24 h-24" fill="none" aria-hidden="true">
        <circle cx="50" cy="50" r="44" stroke={accent} strokeOpacity="0.2" strokeWidth="1.5" strokeDasharray="4 4" />
        {/* Band headset teknisi */}
        <path
          d="M32 37V33C32 23 39.5 18 49 18C58.5 18 66 23 66 33V37"
          stroke={accent}
          strokeWidth="2.5"
          strokeLinecap="round"
          className="role-splash-stroke"
        />
        <rect x="29" y="34" width="5" height="9" rx="2.2" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="1.8" />
        <rect x="64" y="34" width="5" height="9" rx="2.2" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="1.8" />
        {/* Mic headset */}
        <path d="M65 42C63 46.5 58 47.5 54 47" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        {/* Kepala teknisi */}
        <circle cx="49" cy="37" r="11.5" stroke={accent} strokeWidth="2.4" className="role-splash-stroke" />
        <circle cx="45" cy="36.5" r="1.4" fill={accent} />
        <circle cx="53" cy="36.5" r="1.4" fill={accent} />
        <path d="M46 41.5C47.5 42.8 50.5 42.8 52 41.5" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
        {/* Bahu & seragam kerja teknisi */}
        <path
          d="M22 80C23.5 63.5 34 55.5 49 55.5C63.5 55.5 73 63.5 74.5 80"
          fill={accent}
          fillOpacity="0.1"
          stroke={accent}
          strokeWidth="2.5"
          strokeLinecap="round"
          className="role-splash-stroke"
        />
        {/* Kerah & badge teknisi */}
        <path d="M42 56L49 63L56 56" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Roda gigi (gear) teknis di kanan bawah */}
        <g transform="translate(72, 69)">
          <circle r="8.5" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2" />
          <circle r="3.2" stroke={accent} strokeWidth="1.9" />
          <path
            d="M0 -11V-8.5M0 8.5V11M-11 0H-8.5M8.5 0H11M-7.8 -7.8L-6 -6M6 6L7.8 7.8M7.8 -7.8L6 -6M-6 6L-7.8 7.8"
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    );
  }

  // super_admin -> Seorang Manager: karakter eksekutif berjas, dasi & lencana bintang/grafik
  return (
    <svg viewBox="0 0 100 100" className="w-24 h-24" fill="none" aria-hidden="true">
      <circle cx="50" cy="50" r="44" stroke={accent} strokeOpacity="0.2" strokeWidth="1.5" strokeDasharray="4 4" />
      {/* Rambut rapi eksekutif */}
      <path
        d="M36 33C36 23.5 41.5 18.5 49.5 18.5C57.5 18.5 63 23.5 63 33"
        fill={accent}
        fillOpacity="0.16"
        stroke={accent}
        strokeWidth="2.3"
        strokeLinecap="round"
        className="role-splash-stroke"
      />
      <path d="M37 29.5C43 26 52 26.5 61.5 29" stroke={accent} strokeWidth="2" strokeLinecap="round" />
      {/* Kepala */}
      <circle cx="49.5" cy="36.5" r="11.5" stroke={accent} strokeWidth="2.4" className="role-splash-stroke" />
      <circle cx="45.5" cy="36" r="1.4" fill={accent} />
      <circle cx="53.5" cy="36" r="1.4" fill={accent} />
      <path d="M46 41C47.8 42.5 51.2 42.5 53 41" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
      {/* Jas eksekutif (blazer & kerah lapel) */}
      <path
        d="M22 80C23.5 63 34 55 49.5 55C65 55 75.5 63 77 80"
        fill={accent}
        fillOpacity="0.12"
        stroke={accent}
        strokeWidth="2.5"
        strokeLinecap="round"
        className="role-splash-stroke"
      />
      {/* Lapel jas */}
      <path
        d="M38.5 56.5L44.5 72L49.5 65L54.5 72L60.5 56.5"
        stroke={accent}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="role-splash-stroke"
      />
      {/* Dasi eksekutif */}
      <path
        d="M49.5 57L47.5 64L49.5 76L51.5 64L49.5 57Z"
        fill={accent}
        fillOpacity="0.35"
        stroke={accent}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Lencana bintang kepemimpinan (manager) di kanan atas */}
      <path
        d="M74 22L76 26.5L81 27L77.2 30.2L78.3 35L74 32.5L69.7 35L70.8 30.2L67 27L72 26.5L74 22Z"
        fill={accent}
        fillOpacity="0.25"
        stroke={accent}
        strokeWidth="1.8"
        strokeLinejoin="round"
        className="role-splash-stroke"
      />
    </svg>
  );
}

/**
 * Animated Role-Switch Splash Overlay.
 * Non-blocking (pointer-events-none), auto-clears after 560ms, skipped under reduced-motion.
 */
function RoleSwitchSplash({ splash }) {
  if (!splash) return null;
  const meta = LOGIN_ROLES.find((r) => r.val === splash.role) || LOGIN_ROLES[0];

  return (
    <div
      key={splash.id}
      aria-live="polite"
      className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-4"
    >
      <div className="role-splash-backdrop absolute inset-0 bg-slate-950/35 dark:bg-slate-950/55 backdrop-blur-[3px]" />
      <div className="role-splash-card relative flex flex-col items-center text-center px-7 py-6 rounded-3xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-700/80 shadow-2xl max-w-[270px] w-full">
        <div className="relative flex items-center justify-center mb-3">
          <span
            className="role-splash-ring absolute w-28 h-28 rounded-full border-2"
            style={{ borderColor: meta.accent }}
          />
          <div
            className="w-28 h-28 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: meta.accentSoft }}
          >
            <RoleSplashVector role={meta.val} accent={meta.accent} />
          </div>
        </div>
        <span
          className="text-[11px] font-extrabold uppercase tracking-[0.16em]"
          style={{ color: meta.accent }}
        >
          Mode Akses
        </span>
        <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5 leading-tight">
          {meta.splashTitle}
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {meta.splashSub}
        </div>
      </div>
    </div>
  );
}

/**
 * Bespoke Inline Animated CBT Architecture Vector Scene (Laptop & Desktop showcase).
 * Pure inline SVG + CSS stroke-dashoffset: 0 KB network, 0 Supabase Storage egress.
 */
function LoginVectorScene({ activeRole }) {
  const accent = useMemo(() => {
    const found = LOGIN_ROLES.find((r) => r.val === activeRole);
    return found ? found.accent : '#10b981';
  }, [activeRole]);

  return (
    <div className="relative w-full max-w-lg mt-8 select-none" aria-hidden="true">
      <div className="relative rounded-2xl border border-white/10 bg-slate-950/55 backdrop-blur-sm p-4 xl:p-5 overflow-hidden">
        <svg viewBox="0 0 460 156" className="w-full h-auto block" fill="none">
          <defs>
            <linearGradient id="nexaLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.15" />
              <stop offset="50%" stopColor={accent} stopOpacity="0.85" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.15" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal guide rails */}
          <line x1="16" y1="78" x2="444" y2="78" stroke="white" strokeOpacity="0.06" strokeDasharray="3 5" />

          {/* Animated flow paths from Central Hub (x=96, y=78) to 3 parallel CBT lanes */}
          <path d="M126 78 C178 78, 190 34, 258 34" stroke="white" strokeOpacity="0.12" strokeWidth="1.5" />
          <path d="M126 78 C178 78, 190 34, 258 34" stroke={accent} strokeWidth="2" className="login-vector-flow" />

          <path d="M126 78 L258 78" stroke="white" strokeOpacity="0.12" strokeWidth="1.5" />
          <path d="M126 78 L258 78" stroke={accent} strokeWidth="2" className="login-vector-flow" />

          <path d="M126 78 C178 78, 190 122, 258 122" stroke="white" strokeOpacity="0.12" strokeWidth="1.5" />
          <path d="M126 78 C178 78, 190 122, 258 122" stroke={accent} strokeWidth="2" className="login-vector-flow" />

          {/* Central Institutional Hub */}
          <g transform="translate(80, 78)">
            <circle r="44" stroke={accent} strokeOpacity="0.22" strokeWidth="1.2" strokeDasharray="5 5" className="login-orbit-spin" />
            <circle r="32" fill="#0d0e11" stroke={accent} strokeOpacity="0.65" strokeWidth="1.8" />
            <circle r="22" fill={accent} fillOpacity="0.14" />
            <path
              d="M-9 2 L-3 8 L10 -6"
              stroke={accent}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Lane 1: Sesi Terisolasi */}
          <g className="login-float-slow">
            <rect x="258" y="16" width="184" height="36" rx="10" fill="#0d0e11" stroke="white" strokeOpacity="0.12" />
            <circle cx="276" cy="34" r="5" fill={accent} fillOpacity="0.25" stroke={accent} strokeWidth="1.5" />
            <text x="290" y="32" fill="#f8f8f6" fontSize="11" fontWeight="700" fontFamily="Nunito, sans-serif">
              Sesi Terisolasi
            </text>
            <text x="290" y="44" fill="#9a9a94" fontSize="9" fontWeight="600" fontFamily="Nunito, sans-serif">
              Token unik per perangkat
            </text>
          </g>

          {/* Lane 2: Bank Soal & AKM */}
          <g>
            <rect x="258" y="60" width="184" height="36" rx="10" fill="#0d0e11" stroke={accent} strokeOpacity="0.38" />
            <circle cx="276" cy="78" r="5" fill={accent} />
            <text x="290" y="76" fill="#f8f8f6" fontSize="11" fontWeight="700" fontFamily="Nunito, sans-serif">
              Distribusi Soal Cepat
            </text>
            <text x="290" y="88" fill="#9a9a94" fontSize="9" fontWeight="600" fontFamily="Nunito, sans-serif">
              Ringan &amp; hemat bandwidth
            </text>
          </g>

          {/* Lane 3: Penilaian & Rekap */}
          <g className="login-float-slow" style={{ animationDelay: '1.2s' }}>
            <rect x="258" y="104" width="184" height="36" rx="10" fill="#0d0e11" stroke="white" strokeOpacity="0.12" />
            <circle cx="276" cy="122" r="5" fill={accent} fillOpacity="0.25" stroke={accent} strokeWidth="1.5" />
            <text x="290" y="120" fill="#f8f8f6" fontSize="11" fontWeight="700" fontFamily="Nunito, sans-serif">
              Koreksi &amp; Rekap Nilai
            </text>
            <text x="290" y="132" fill="#9a9a94" fontSize="9" fontWeight="600" fontFamily="Nunito, sans-serif">
              Terstruktur untuk sekolah
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}

/**
 * Compact Animated Vector Backdrop for Mobile & Tablet Header (0 KB network).
 */
function LoginHeaderVectorBackdrop() {
  return (
    <svg
      viewBox="0 0 420 180"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-25 dark:opacity-20"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="368" cy="24" r="78" stroke="white" strokeWidth="1.2" strokeDasharray="5 6" className="login-orbit-spin" />
      <circle cx="368" cy="24" r="46" stroke="white" strokeOpacity="0.6" strokeWidth="1.2" />
      <path d="M-10 132 Q 110 78, 224 120 T 430 92" stroke="white" strokeWidth="1.6" className="login-vector-flow" />
      <path d="M-10 156 Q 130 112, 260 144 T 430 124" stroke="white" strokeOpacity="0.55" strokeWidth="1.2" className="login-vector-flow" />
      <circle cx="72" cy="36" r="3" fill="white" fillOpacity="0.7" />
      <circle cx="224" cy="120" r="3.5" fill="white" fillOpacity="0.85" />
    </svg>
  );
}

const LoginView = ({
  isRegistering,
  setIsRegistering,
  loading,
  npsn,
  setNpsn,
  cleanNpsn,
  daftarSekolah,
  loadingSekolah,
  selectedSchoolLogo = '',
  username,
  setUsername,
  password,
  setPassword,
  showPassword,
  setShowPassword,
  loginError,
  setLoginError,
  loginSuccess,
  isOnline,
  isDarkMode,
  setDarkModeWithPreference,
  capsLockActive,
  handlePasswordKeyUp,
  loginRole,
  setLoginRole,
  registerRole,
  setRegisterRole,
  regName,
  setRegName,
  regUsername,
  setRegUsername,
  regNip,
  setRegNip,
  regNisn,
  setRegNisn,
  regPassword,
  setRegPassword,
  usernameInputRef,
  onLoginSubmit,
  onRegisterSubmit,
  handleLupaPassword,
  handleSyaratKetentuan,
}) => {
  const [logoLoadError, setLogoLoadError] = useState(false);
  const [roleSplash, setRoleSplash] = useState(null);
  const splashTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (splashTimerRef.current) clearTimeout(splashTimerRef.current);
    };
  }, []);

  const handleSelectRole = useCallback(
    (nextRole) => {
      const isSwitchingToRole = Boolean(nextRole) && nextRole !== loginRole;
      setLoginRole(nextRole);
      setLoginError('');

      if (isSwitchingToRole && !prefersReducedMotion()) {
        if (splashTimerRef.current) clearTimeout(splashTimerRef.current);
        const splashId = Date.now();
        setRoleSplash({ role: nextRole, id: splashId });
        splashTimerRef.current = setTimeout(() => {
          setRoleSplash((curr) => (curr && curr.id === splashId ? null : curr));
        }, 1350);
      }
    },
    [loginRole, setLoginRole, setLoginError]
  );

  // Zero-cost school identity resolver: selected school -> single school -> optional build-time env -> fallback
  const schoolIdentity = useMemo(() => {
    const envName = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SCHOOL_NAME) || '';
    const envNpsn = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SCHOOL_NPSN) || '';
    const envSubtitle = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SCHOOL_SUBTITLE) || '';
    const envLogo = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SCHOOL_LOGO_URL) || '';

    const normalizedSelected = cleanNpsn(npsn);
    const matched =
      (normalizedSelected && daftarSekolah.find((s) => cleanNpsn(s.npsn) === normalizedSelected)) ||
      (daftarSekolah.length === 1 ? daftarSekolah[0] : null);

    const name = matched?.nama_sekolah || envName.trim() || 'NEXA CBT';
    const resolvedNpsn = matched?.npsn || envNpsn.trim() || '';
    const hasSchool = Boolean(matched?.nama_sekolah || envName.trim());
    const dbLogo =
      (typeof selectedSchoolLogo === 'string' && selectedSchoolLogo.trim()) ||
      (typeof matched?.logo_sekolah === 'string' ? matched.logo_sekolah.trim() : '');
    const subtitle =
      envSubtitle.trim() ||
      (hasSchool ? 'Portal Ujian Berbasis Komputer' : 'Platform Ujian Sekolah Terpadu');

    return {
      name,
      npsn: resolvedNpsn,
      subtitle,
      logoUrl: dbLogo || envLogo.trim(),
      hasSchool,
      monogram: getSchoolMonogram(name),
      totalSchools: daftarSekolah.length,
    };
  }, [npsn, daftarSekolah, cleanNpsn, selectedSchoolLogo]);

  useEffect(() => {
    setLogoLoadError(false);
  }, [schoolIdentity.logoUrl]);

  const activeRoleMeta = LOGIN_ROLES.find((r) => r.val === loginRole);
  const seasonalEvent = useMemo(() => getActiveSeasonalEvent(), []);

  const renderSchoolSelect = (nameAttr) => (
    <div className="flex flex-col gap-1.5 min-w-0">
      <label htmlFor={`select-${nameAttr}`} className="text-xs font-bold text-slate-700 dark:text-slate-300">
        Sekolah (NPSN)
      </label>
      <div className="relative">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-[18px] pointer-events-none">
          account_balance
        </span>
        <select
          id={`select-${nameAttr}`}
          required
          name={nameAttr}
          value={cleanNpsn(npsn)}
          onChange={(e) => setNpsn(e.target.value)}
          className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 pl-10 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary appearance-none cursor-pointer truncate text-ellipsis transition-colors"
        >
          <option value="">
            {loadingSekolah
              ? '-- Memuat Daftar Sekolah... --'
              : daftarSekolah.length === 0
              ? '-- Belum Ada Sekolah Terdaftar --'
              : '-- Pilih Sekolah --'}
          </option>
          {daftarSekolah.map((s) => (
            <option key={s.npsn} value={s.npsn}>
              [{s.npsn}-{s.nama_sekolah}]
            </option>
          ))}
        </select>
        <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none text-[18px]">
          expand_more
        </span>
      </div>
    </div>
  );

  const renderLoginFields = () => (
    <div key={loginRole} className="flex flex-col gap-3.5 animate-role-in">
      {loginError && (
        <div
          key={loginError}
          role="alert"
          className="login-error-shake bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border border-rose-200/80 dark:border-rose-900"
        >
          <span className="material-symbols-outlined text-[16px] shrink-0">error</span>
          <span className="min-w-0 break-words">{loginError}</span>
        </div>
      )}

      {loginRole !== 'super_admin' && renderSchoolSelect('npsn')}

      <div className="flex flex-col gap-1.5 min-w-0">
        <label htmlFor="login-username" className="text-xs font-bold text-slate-700 dark:text-slate-300">
          Username
        </label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-[18px] pointer-events-none">
            person
          </span>
          <input
            id="login-username"
            ref={usernameInputRef}
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 pl-10 pr-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
            placeholder={
              loginRole === 'guru'
                ? 'Username / NIP'
                : loginRole === 'admin' || loginRole === 'super_admin'
                ? 'Username'
                : 'Username / NISN'
            }
            type="text"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5 min-w-0">
        <label
          htmlFor="login-password"
          className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between gap-2"
        >
          <span>Password</span>
          {capsLockActive && (
            <span className="text-rose-500 dark:text-rose-400 text-[11px] flex items-center gap-1 shrink-0">
              <span className="material-symbols-outlined text-[13px]">keyboard_capslock</span> Caps Lock
            </span>
          )}
        </label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-[18px] pointer-events-none">
            lock
          </span>
          <input
            id="login-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyUp={handlePasswordKeyUp}
            autoComplete="current-password"
            className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 pl-10 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
            placeholder="Masukkan Password"
            type={showPassword ? 'text' : 'password'}
          />
          <button
            type="button"
            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-lg flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">
              {showPassword ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        </div>
      </div>

      <div className="flex justify-end items-center">
        <button
          type="button"
          onClick={handleLupaPassword}
          className="min-h-[36px] text-xs font-bold text-primary hover:underline px-1"
        >
          Lupa Password?
        </button>
      </div>

      <button
        disabled={loading || loginSuccess}
        className={`w-full min-h-[46px] rounded-xl font-bold text-white transition-all shadow-sm flex justify-center items-center gap-2 text-sm hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.985] disabled:opacity-80 disabled:hover:translate-y-0 ${
          loginSuccess ? 'bg-emerald-600' : 'bg-primary hover:bg-primary/90 hover:shadow-md'
        }`}
        type="submit"
      >
        {loading ? (
          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : loginSuccess ? (
          <>
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
              <path
                d="M5 13l4 4L19 7"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="login-check-draw"
              />
            </svg>
            Berhasil Masuk
          </>
        ) : (
          <>
            Masuk {activeRoleMeta ? `sebagai ${activeRoleMeta.label}` : ''}
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </>
        )}
      </button>
    </div>
  );

  const renderRegisterForm = () => (
    <form onSubmit={onRegisterSubmit} className="flex flex-col gap-3.5">
      {!registerRole ? (
        <div className="flex flex-col gap-3 animate-role-grid">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Pilih tipe akun untuk mendaftar:
          </p>
          <div className="grid grid-cols-2 gap-3">
            {REGISTER_ROLES.map((r) => (
              <button
                type="button"
                key={r.val}
                onClick={() => setRegisterRole(r.val)}
                className="flex flex-col items-center justify-center min-h-[100px] p-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl hover:border-primary/60 hover:bg-primary/5 hover:-translate-y-0.5 active:scale-[0.98] transition-all gap-2 group"
              >
                <span className="material-symbols-outlined text-3xl text-slate-400 dark:text-slate-500 group-hover:text-primary transition-colors">
                  {r.icon}
                </span>
                <span className="font-bold text-sm text-slate-700 dark:text-slate-200 group-hover:text-primary">
                  {r.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 animate-role-in">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-primary font-bold text-sm">
              <span className="material-symbols-outlined text-[20px]">
                {registerRole === 'siswa' ? 'school' : 'local_library'}
              </span>
              <span className="capitalize">Daftar {registerRole}</span>
            </div>
            <button
              type="button"
              onClick={() => setRegisterRole('')}
              className="min-h-[36px] text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-[14px]">arrow_back</span> Ganti
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="reg-name" className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Nama Lengkap
            </label>
            <input
              id="reg-name"
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder="Nama Lengkap"
              type="text"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="reg-username" className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Username
            </label>
            <input
              id="reg-username"
              required
              value={regUsername}
              onChange={(e) => setRegUsername(e.target.value)}
              className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder="Username Unik"
              type="text"
            />
          </div>

          {registerRole === 'siswa' && (
            <div className="flex flex-col gap-1">
              <label htmlFor="reg-nisn" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                NISN
              </label>
              <input
                id="reg-nisn"
                required
                value={regNisn}
                onChange={(e) => setRegNisn(e.target.value)}
                className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder="NISN Valid"
                type="text"
              />
            </div>
          )}

          {registerRole === 'guru' && (
            <div className="flex flex-col gap-1">
              <label htmlFor="reg-nip" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                NIP (Opsional)
              </label>
              <input
                id="reg-nip"
                value={regNip}
                onChange={(e) => setRegNip(e.target.value)}
                className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder="Ketik '-' jika tidak ada"
                type="text"
              />
            </div>
          )}

          {renderSchoolSelect('reg_npsn')}

          <div className="flex flex-col gap-1">
            <label htmlFor="reg-password" className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                required
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 pl-3.5 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder="Password kuat"
                type={showPassword ? 'text' : 'password'}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            disabled={loading}
            className="w-full min-h-[46px] rounded-xl font-bold text-white bg-primary hover:bg-primary/90 hover:-translate-y-[1px] active:scale-[0.985] transition-all shadow-sm mt-1 flex justify-center items-center gap-2 text-sm disabled:opacity-80"
            type="submit"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                Daftar <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </>
            )}
          </button>
        </div>
      )}

      <p className="text-center text-xs font-semibold text-slate-500 dark:text-slate-400 mt-3">
        Sudah punya akun?{' '}
        <button
          type="button"
          onClick={() => {
            setIsRegistering(false);
            setLoginError('');
          }}
          className="text-primary font-bold hover:underline"
        >
          Masuk disini
        </button>
      </p>
    </form>
  );

  const renderRoleSelector = () => (
    <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5 sm:gap-3 animate-role-grid">
      {LOGIN_ROLES.map((r) => (
        <button
          type="button"
          key={r.val}
          onClick={() => handleSelectRole(r.val)}
          className="w-full min-h-[92px] sm:min-h-[82px] lg:min-h-[68px] flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-between p-3.5 sm:p-4 lg:p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/55 hover:border-primary hover:bg-primary/5 dark:hover:bg-primary/10 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] transition-all group text-center sm:text-left gap-2 sm:gap-3"
        >
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3.5 min-w-0">
            <div className="w-11 h-11 sm:w-10 sm:h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover:text-primary group-hover:border-primary/40 transition-colors shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[24px] sm:text-[22px]">{r.icon}</span>
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm text-slate-800 dark:text-white group-hover:text-primary transition-colors leading-tight">
                {r.label}
              </div>
              <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {r.desc}
              </div>
            </div>
          </div>
          <span className="hidden sm:inline-flex material-symbols-outlined text-[18px] text-slate-300 dark:text-slate-600 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0">
            chevron_right
          </span>
        </button>
      ))}
    </div>
  );

  const renderSegmentedRoleSwitcher = () => (
    <div className="flex flex-col gap-2.5">
      <div
        role="tablist"
        aria-label="Pilih peran login"
        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70"
      >
        {LOGIN_ROLES.map((r) => {
          const active = loginRole === r.val;
          return (
            <button
              key={r.val}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectRole(r.val)}
              className={`min-h-[44px] py-2 px-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all truncate ${
                active
                  ? 'bg-white dark:bg-slate-900 text-primary shadow-sm ring-1 ring-slate-200/70 dark:ring-slate-700'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {r.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Mobile/Tablet quick back to role overview */}
      <div className="flex lg:hidden items-center justify-between pt-0.5">
        <div className="flex items-center gap-1.5 text-primary font-bold text-xs">
          <span className="material-symbols-outlined text-[17px]">
            {activeRoleMeta?.icon || 'person'}
          </span>
          <span>{activeRoleMeta?.splashTitle || activeRoleMeta?.label}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoginRole('');
            setLoginError('');
          }}
          className="min-h-[44px] text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 px-3 py-1 rounded-lg flex items-center gap-1 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[14px]">arrow_back</span> Semua Peran
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden flex flex-col lg:grid lg:grid-cols-12 bg-slate-100 dark:bg-slate-950 lg:bg-white lg:dark:bg-slate-950 selection:bg-primary/30 selection:text-primary">
      {/* Role-Switch Vector Splash Overlay */}
      <RoleSwitchSplash splash={roleSplash} />

      {/* ========================================================================
          LEFT PANEL (Laptop >=1024px: 6 cols | Desktop >=1280px: 7 cols)
          Editorial Institutional Showcase + Animated CBT Vector Scene
         ======================================================================== */}
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative bg-slate-900 dark:bg-slate-950 text-white flex-col justify-between p-8 xl:p-14 overflow-hidden border-r border-slate-800/80">
        {/* Architectural grid (0 KB network overhead) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-24 w-96 h-96 rounded-full bg-primary/20 blur-3xl transition-colors duration-500"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-primary/10 blur-3xl transition-colors duration-500"
        />
        <SeasonalLoginBackdrop event={seasonalEvent} variant="desktop" />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between gap-4 login-enter-up">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl p-1.5 flex items-center justify-center shadow-sm">
              <img alt="NEXA Logo" src={nexaLogo} className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white leading-none">NEXA CBT</div>
              <div className="text-[11px] font-medium text-slate-400 mt-0.5">Computer Based Test</div>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border ${
              isOnline
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/25'
            }`}
          >
            <span className="relative flex h-2 w-2">
              {isOnline && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isOnline ? 'bg-emerald-400' : 'bg-rose-400'
                }`}
              />
            </span>
            {isOnline ? 'Sistem Online' : 'Koneksi Offline'}
          </div>
        </div>

        {/* Centerpiece: School Identity + Animated CBT Network Vector */}
        <div
          className="relative z-10 my-auto py-6 xl:py-10 max-w-xl login-enter-up"
          style={{ animationDelay: '70ms' }}
        >
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-primary-300 mb-4">
            <span className="w-6 h-[2px] bg-primary rounded-full transition-colors duration-300" />
            {schoolIdentity.hasSchool ? 'Identitas Satuan Pendidikan' : 'Portal Ujian Terpadu'}
          </div>

          {seasonalEvent && (
            <div className="mb-4">
              <SeasonalEventPill event={seasonalEvent} onDarkSurface />
            </div>
          )}

          <div className="flex items-start gap-4 xl:gap-5">
            <div className="shrink-0">
              {schoolIdentity.logoUrl && !logoLoadError ? (
                <div className="w-14 h-14 xl:w-16 xl:h-16 rounded-2xl bg-white p-2 shadow-lg flex items-center justify-center">
                  <img
                    src={schoolIdentity.logoUrl}
                    alt={`Logo ${schoolIdentity.name}`}
                    onError={() => setLogoLoadError(true)}
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="w-14 h-14 xl:w-16 xl:h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shadow-lg">
                  {schoolIdentity.hasSchool ? (
                    <span className="text-lg xl:text-xl font-black tracking-tight text-white">
                      {schoolIdentity.monogram}
                    </span>
                  ) : (
                    <span className="material-symbols-outlined text-3xl text-primary-300">
                      account_balance
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="min-w-0">
              <h1 className="text-2xl xl:text-4xl font-extrabold tracking-tight text-white leading-[1.15]">
                {schoolIdentity.name}
              </h1>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed max-w-md">
                {schoolIdentity.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-3.5">
                {schoolIdentity.npsn && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 border border-white/15 text-xs font-bold text-slate-100">
                    <span className="material-symbols-outlined text-[15px] text-primary-300">badge</span>
                    NPSN {schoolIdentity.npsn}
                  </span>
                )}
                {schoolIdentity.totalSchools > 1 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-semibold text-slate-300">
                    <span className="material-symbols-outlined text-[15px] text-slate-400">domain</span>
                    {schoolIdentity.totalSchools} Sekolah Terhubung
                  </span>
                )}
              </div>
            </div>
          </div>

          <LoginVectorScene activeRole={loginRole} />
        </div>

        {/* Bottom Institutional Spec Strip & Copyright */}
        <div
          className="relative z-10 flex flex-col gap-4 login-enter-up"
          style={{ animationDelay: '140ms' }}
        >
          <div className="grid grid-cols-3 gap-3 xl:gap-4 pt-5 border-t border-white/10">
            <div className="flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary-300 mt-0.5 shrink-0">
                verified_user
              </span>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">Sesi Terisolasi</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Aman per perangkat</div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary-300 mt-0.5 shrink-0">
                groups
              </span>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">Multi-Peran</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Siswa, Guru &amp; Admin</div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary-300 mt-0.5 shrink-0">
                bolt
              </span>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">Hemat Kuota</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Siap ujian serentak</div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>NEXA CBT v1.0.0 &copy; 2026</span>
            <button
              type="button"
              onClick={handleSyaratKetentuan}
              className="hover:text-white underline underline-offset-2 transition-colors"
            >
              Syarat &amp; Ketentuan
            </button>
          </div>
        </div>
      </aside>

      {/* ========================================================================
          MOBILE (<640px) & TABLET (640px-1023px) HEADER
          Adaptive animated vector banner with safe-area support
         ======================================================================== */}
      <header className="lg:hidden relative overflow-hidden bg-primary dark:bg-slate-900 text-white px-4 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-12 sm:pb-14 rounded-b-[28px] sm:rounded-b-[36px] shadow-sm dark:border-b dark:border-slate-800 transition-colors duration-300">
        <LoginHeaderVectorBackdrop />
        <SeasonalLoginBackdrop event={seasonalEvent} variant="mobile" />

        <div className="relative z-10 w-full max-w-md sm:max-w-xl md:max-w-2xl mx-auto">
          {/* Top Utility Strip */}
          <div className="flex items-center justify-between gap-2 mb-4 sm:mb-5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 bg-white rounded-xl p-1 flex items-center justify-center shadow-sm shrink-0">
                <img alt="NEXA Logo" src={nexaLogo} className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs sm:text-sm font-extrabold tracking-wide uppercase leading-none">
                  NEXA CBT
                </span>
                <span className="hidden sm:block text-[11px] text-white/80 font-medium mt-0.5">
                  Computer Based Test
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold ${
                  isOnline ? 'bg-white/15 text-white' : 'bg-rose-500/90 text-white'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-300' : 'bg-white'}`} />
                {isOnline ? 'Online' : 'Offline'}
              </span>
              <button
                type="button"
                aria-label={isDarkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                onClick={() => setDarkModeWithPreference(!isDarkMode)}
                className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 flex items-center justify-center text-white transition-all"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {isDarkMode ? 'light_mode' : 'dark_mode'}
                </span>
              </button>
            </div>
          </div>

          {/* School Identity Banner */}
          {seasonalEvent && (
            <div className="mb-2.5">
              <SeasonalEventPill event={seasonalEvent} onDarkSurface className="text-[11px] py-1 px-2.5" />
            </div>
          )}
          <div className="flex items-center gap-3.5 sm:gap-4 bg-white/12 dark:bg-slate-800/80 border border-white/15 dark:border-slate-700/80 rounded-2xl p-3 sm:p-4 backdrop-blur-xs">
            {schoolIdentity.logoUrl && !logoLoadError ? (
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center shadow-sm">
                <img
                  src={schoolIdentity.logoUrl}
                  alt={`Logo ${schoolIdentity.name}`}
                  onError={() => setLogoLoadError(true)}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl bg-white/20 dark:bg-primary/20 border border-white/20 dark:border-primary/30 shrink-0 flex items-center justify-center">
                {schoolIdentity.hasSchool ? (
                  <span className="text-sm sm:text-base font-black tracking-tight text-white">
                    {schoolIdentity.monogram}
                  </span>
                ) : (
                  <span className="material-symbols-outlined text-2xl sm:text-3xl text-white">
                    account_balance
                  </span>
                )}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-xl font-extrabold leading-tight truncate text-white">
                {schoolIdentity.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                {schoolIdentity.npsn ? (
                  <span className="text-[11px] font-bold text-white/95 bg-black/15 dark:bg-slate-900/60 px-2 py-0.5 rounded-md">
                    NPSN {schoolIdentity.npsn}
                  </span>
                ) : null}
                <span className="text-[11px] sm:text-xs font-medium text-white/85 truncate">
                  {schoolIdentity.subtitle}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ========================================================================
          AUTH WORKSPACE
          Mobile: elevated sheet | Tablet: editorial card | Laptop/Desktop: right panel
         ======================================================================== */}
      <main className="flex-1 lg:col-span-6 xl:col-span-5 flex flex-col justify-between px-3.5 sm:px-6 lg:px-10 xl:px-14 -mt-7 sm:-mt-8 lg:mt-0 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:py-10 xl:py-14 lg:bg-white lg:dark:bg-slate-900 min-w-0">
        {/* Desktop/Laptop Top Utility Bar */}
        <div className="hidden lg:flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {isRegistering ? 'Pendaftaran Akun' : 'Autentikasi Portal'}
          </span>
          <button
            type="button"
            aria-label={isDarkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            onClick={() => setDarkModeWithPreference(!isDarkMode)}
            className="w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 flex items-center justify-center transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isDarkMode ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>

        {/* Auth Card / Form Container */}
        <div className="w-full max-w-md sm:max-w-xl md:max-w-2xl lg:max-w-sm xl:max-w-md mx-auto lg:my-auto relative z-10">
          <div className="bg-white dark:bg-slate-900 lg:bg-transparent lg:dark:bg-transparent rounded-3xl lg:rounded-none shadow-lg lg:shadow-none border border-slate-200/80 dark:border-slate-800 lg:border-0 p-5 sm:p-7 lg:p-0 login-enter-up">
            <div className="mb-5 sm:mb-6">
              <h2 className="font-extrabold text-lg sm:text-2xl tracking-tight text-slate-900 dark:text-white">
                {isRegistering
                  ? 'Buat Akun Baru'
                  : !loginRole
                  ? 'Selamat Datang'
                  : `Masuk ${activeRoleMeta?.label || ''}`}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {isRegistering
                  ? 'Lengkapi data untuk bergabung dengan portal sekolah.'
                  : !loginRole
                  ? 'Pilih peran akses Anda untuk masuk ke sistem.'
                  : `Masuk sebagai ${activeRoleMeta?.label || loginRole} menggunakan kredensial terdaftar.`}
              </p>
            </div>

            {!isRegistering ? (
              <form onSubmit={onLoginSubmit} className="flex flex-col gap-4">
                {!loginRole ? (
                  renderRoleSelector()
                ) : (
                  <>
                    {renderSegmentedRoleSwitcher()}
                    {renderLoginFields()}
                  </>
                )}
              </form>
            ) : (
              renderRegisterForm()
            )}
          </div>
        </div>

        {/* Bottom Help / Footer */}
        <footer className="mt-6 lg:mt-0 text-center">
          <p className="hidden lg:block text-xs text-slate-400 dark:text-slate-500">
            Kendala akses? Hubungi Administrator Sekolah Anda.
          </p>
          <p className="lg:hidden text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            NEXA CBT v1.0.0 &copy; 2026 &middot;{' '}
            <button
              type="button"
              onClick={handleSyaratKetentuan}
              className="hover:text-primary underline underline-offset-2 py-1"
            >
              Syarat &amp; Ketentuan
            </button>
          </p>
        </footer>
      </main>
    </div>
  );
};

export default LoginView;
