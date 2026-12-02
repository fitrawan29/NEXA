import { useState, useEffect, useMemo } from 'react';
import nexaLogo from '../assets/screen_3_logo.png';

const LOGIN_ROLES = [
  { val: 'siswa', label: 'Siswa', shortLabel: 'Siswa', icon: 'school', desc: 'Ikuti ujian & lihat hasil' },
  { val: 'guru', label: 'Guru', shortLabel: 'Guru', icon: 'local_library', desc: 'Kelola soal & koreksi nilai' },
  { val: 'admin', label: 'Admin', shortLabel: 'Admin', icon: 'admin_panel_settings', desc: 'Atur jadwal & peserta ujian' },
  { val: 'super_admin', label: 'S-Admin', shortLabel: 'S-Admin', icon: 'shield_person', desc: 'Kelola instansi sekolah' },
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

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(min-width: 1024px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return isDesktop;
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
  const isDesktop = useIsDesktop();
  const [logoLoadError, setLogoLoadError] = useState(false);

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
    const dbLogo = typeof matched?.logo_sekolah === 'string' ? matched.logo_sekolah.trim() : '';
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
  }, [npsn, daftarSekolah, cleanNpsn]);

  useEffect(() => {
    setLogoLoadError(false);
  }, [schoolIdentity.logoUrl]);

  const activeRoleMeta = LOGIN_ROLES.find((r) => r.val === loginRole);

  const renderSchoolSelect = (nameAttr) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Sekolah (NPSN)</label>
      <div className="relative">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-[18px] pointer-events-none">
          account_balance
        </span>
        <select
          required
          name={nameAttr}
          value={cleanNpsn(npsn)}
          onChange={(e) => setNpsn(e.target.value)}
          className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 pl-10 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary appearance-none cursor-pointer truncate transition-colors"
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
    <div className="flex flex-col gap-3.5 animate-role-in">
      {loginError && (
        <div
          role="alert"
          className="bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border border-rose-200/80 dark:border-rose-900"
        >
          <span className="material-symbols-outlined text-[16px] shrink-0">error</span>
          <span>{loginError}</span>
        </div>
      )}

      {loginRole !== 'super_admin' && renderSchoolSelect('npsn')}

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Username</label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-[18px] pointer-events-none">
            person
          </span>
          <input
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

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
          <span>Password</span>
          {capsLockActive && (
            <span className="text-rose-500 dark:text-rose-400 text-[11px] flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px]">keyboard_capslock</span> Caps Lock
            </span>
          )}
        </label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-[18px] pointer-events-none">
            lock
          </span>
          <input
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyUp={handlePasswordKeyUp}
            autoComplete="current-password"
            className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 pl-10 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
            placeholder="Masukkan Password"
            type={showPassword ? 'text' : 'password'}
          />
          <button
            type="button"
            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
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
          className="text-xs font-bold text-primary hover:underline py-1"
        >
          Lupa Password?
        </button>
      </div>

      <button
        disabled={loading || loginSuccess}
        className={`w-full min-h-[46px] rounded-xl font-bold text-white transition-all shadow-sm flex justify-center items-center gap-2 text-sm active:scale-[0.99] disabled:opacity-80 ${
          loginSuccess ? 'bg-emerald-600' : 'bg-primary hover:bg-primary/90 hover:shadow-md'
        }`}
        type="submit"
      >
        {loading ? (
          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : loginSuccess ? (
          <>
            <span className="material-symbols-outlined text-[18px]">check_circle</span> Berhasil Masuk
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
                className="flex flex-col items-center justify-center min-h-[96px] p-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl hover:border-primary/60 hover:bg-primary/5 active:scale-[0.98] transition-all gap-2 group"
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
              className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-[14px]">arrow_back</span> Ganti
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Nama Lengkap</label>
            <input
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder="Nama Lengkap"
              type="text"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Username</label>
            <input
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
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">NISN</label>
              <input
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
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">NIP (Opsional)</label>
              <input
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
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Password</label>
            <div className="relative">
              <input
                required
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl py-2.5 pl-3.5 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder="Password kuat"
                type={showPassword ? 'text' : 'password'}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            disabled={loading}
            className="w-full min-h-[46px] rounded-xl font-bold text-white bg-primary hover:bg-primary/90 transition-all shadow-sm mt-1 flex justify-center items-center gap-2 text-sm disabled:opacity-80"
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

  // ============================================================================
  // DESKTOP MODE (>= 1024px): Editorial Split-Screen Institutional Portal
  // ============================================================================
  if (isDesktop) {
    return (
      <div className="min-h-[100dvh] w-full grid grid-cols-12 bg-white dark:bg-slate-950 selection:bg-primary/30 selection:text-primary">
        {/* LEFT PANEL: Institutional School Identity Canvas */}
        <aside className="col-span-7 relative bg-slate-900 dark:bg-slate-950 text-white flex flex-col justify-between p-10 xl:p-14 overflow-hidden border-r border-slate-800/80">
          {/* Lightweight pure-CSS architectural grid (0 KB network overhead) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-primary/20 blur-3xl"
          />

          {/* Top Brand Row */}
          <div className="relative z-10 flex items-center justify-between gap-4">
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

          {/* Centerpiece: School Identity Showcase */}
          <div className="relative z-10 my-auto py-10 max-w-xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-primary-300 mb-5">
              <span className="w-6 h-[2px] bg-primary rounded-full" />
              {schoolIdentity.hasSchool ? 'Identitas Satuan Pendidikan' : 'Portal Ujian Terpadu'}
            </div>

            <div className="flex items-start gap-5">
              {/* School Crest / Logo */}
              <div className="shrink-0">
                {schoolIdentity.logoUrl && !logoLoadError ? (
                  <div className="w-16 h-16 rounded-2xl bg-white p-2 shadow-lg flex items-center justify-center">
                    <img
                      src={schoolIdentity.logoUrl}
                      alt={`Logo ${schoolIdentity.name}`}
                      onError={() => setLogoLoadError(true)}
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shadow-lg">
                    {schoolIdentity.hasSchool ? (
                      <span className="text-xl font-black tracking-tight text-white">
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
                <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-[1.15]">
                  {schoolIdentity.name}
                </h1>
                <p className="text-sm text-slate-300 mt-2.5 leading-relaxed max-w-md">
                  {schoolIdentity.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 mt-4">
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
          </div>

          {/* Bottom Institutional Spec Strip & Copyright */}
          <div className="relative z-10 flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10">
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-primary-300 mt-0.5">
                  verified_user
                </span>
                <div>
                  <div className="text-xs font-bold text-white">Sesi Terisolasi</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Keamanan akun per perangkat</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-primary-300 mt-0.5">groups</span>
                <div>
                  <div className="text-xs font-bold text-white">Multi-Peran</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Siswa, Guru, Admin & S-Admin</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-primary-300 mt-0.5">bolt</span>
                <div>
                  <div className="text-xs font-bold text-white">Ringan & Cepat</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Hemat kuota & siap ujian massal</div>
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

        {/* RIGHT PANEL: Clean Focused Auth Workspace */}
        <main className="col-span-5 bg-white dark:bg-slate-900 flex flex-col justify-between p-10 xl:p-14">
          {/* Top Utility Bar */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {isRegistering ? 'Pendaftaran Akun' : 'Autentikasi Portal'}
            </span>
            <button
              type="button"
              aria-label={isDarkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              onClick={() => setDarkModeWithPreference(!isDarkMode)}
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">
                {isDarkMode ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>

          {/* Center Form Block */}
          <div className="w-full max-w-sm mx-auto my-auto py-8">
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {isRegistering ? 'Buat Akun Baru' : 'Selamat Datang'}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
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
                  /* Desktop Vertical Role List with Descriptions */
                  <div className="flex flex-col gap-2.5 animate-role-grid">
                    {LOGIN_ROLES.map((r) => (
                      <button
                        type="button"
                        key={r.val}
                        onClick={() => {
                          setLoginRole(r.val);
                          setLoginError('');
                        }}
                        className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 hover:border-primary hover:bg-primary/5 dark:hover:bg-primary/10 active:scale-[0.99] transition-all group text-left"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover:text-primary group-hover:border-primary/40 transition-colors">
                            <span className="material-symbols-outlined text-[22px]">{r.icon}</span>
                          </div>
                          <div>
                            <div className="font-bold text-sm text-slate-800 dark:text-white group-hover:text-primary transition-colors">
                              {r.label}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">{r.desc}</div>
                          </div>
                        </div>
                        <span className="material-symbols-outlined text-[18px] text-slate-300 dark:text-slate-600 group-hover:text-primary group-hover:translate-x-0.5 transition-all">
                          chevron_right
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    {/* Desktop 1-Click Segmented Role Switcher */}
                    <div
                      role="tablist"
                      aria-label="Pilih peran login"
                      className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60"
                    >
                      {LOGIN_ROLES.map((r) => {
                        const active = loginRole === r.val;
                        return (
                          <button
                            key={r.val}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => {
                              setLoginRole(r.val);
                              setLoginError('');
                            }}
                            className={`py-2 px-1 rounded-lg text-xs font-bold transition-all ${
                              active
                                ? 'bg-white dark:bg-slate-900 text-primary shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                          >
                            {r.shortLabel}
                          </button>
                        );
                      })}
                    </div>

                    {renderLoginFields()}
                  </>
                )}
              </form>
            ) : (
              renderRegisterForm()
            )}
          </div>

          {/* Bottom Help Strip */}
          <div className="text-center text-xs text-slate-400 dark:text-slate-500">
            Kendala akses? Hubungi Administrator Sekolah Anda.
          </div>
        </main>
      </div>
    );
  }

  // ============================================================================
  // MOBILE MODE (< 1024px): Native App-First Compact Sheet Experience
  // ============================================================================
  return (
    <div className="min-h-[100dvh] w-full flex flex-col bg-slate-100 dark:bg-slate-950 selection:bg-primary/30 selection:text-primary">
      {/* Compact Institutional Top Header */}
      <header className="bg-primary dark:bg-slate-900 text-white px-4 pt-4 pb-11 rounded-b-[28px] shadow-sm dark:border-b dark:border-slate-800 transition-colors duration-300">
        {/* Top Utility Strip */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-white rounded-lg p-1 flex items-center justify-center shadow-sm">
              <img alt="NEXA Logo" src={nexaLogo} className="w-full h-full object-contain" />
            </div>
            <span className="text-xs font-extrabold tracking-wide uppercase">NEXA CBT</span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                isOnline ? 'bg-white/15 text-white' : 'bg-rose-500/90 text-white'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-300' : 'bg-white'}`}
              />
              {isOnline ? 'Online' : 'Offline'}
            </span>
            <button
              type="button"
              aria-label={isDarkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              onClick={() => setDarkModeWithPreference(!isDarkMode)}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
            >
              <span className="material-symbols-outlined text-[19px]">
                {isDarkMode ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>
        </div>

        {/* Compact School Identity Banner */}
        <div className="flex items-center gap-3.5 bg-white/12 dark:bg-slate-800/80 border border-white/15 dark:border-slate-700/80 rounded-2xl p-3">
          {schoolIdentity.logoUrl && !logoLoadError ? (
            <div className="w-11 h-11 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center shadow-sm">
              <img
                src={schoolIdentity.logoUrl}
                alt={`Logo ${schoolIdentity.name}`}
                onError={() => setLogoLoadError(true)}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-11 h-11 rounded-xl bg-white/20 dark:bg-primary/20 border border-white/20 dark:border-primary/30 shrink-0 flex items-center justify-center">
              {schoolIdentity.hasSchool ? (
                <span className="text-sm font-black tracking-tight text-white">
                  {schoolIdentity.monogram}
                </span>
              ) : (
                <span className="material-symbols-outlined text-2xl text-white">account_balance</span>
              )}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h1 className="text-base font-extrabold leading-tight truncate text-white">
              {schoolIdentity.name}
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              {schoolIdentity.npsn ? (
                <span className="text-[11px] font-bold text-white/90 bg-black/15 dark:bg-slate-900/60 px-2 py-0.5 rounded-md">
                  NPSN {schoolIdentity.npsn}
                </span>
              ) : (
                <span className="text-[11px] font-medium text-white/85 truncate">
                  {schoolIdentity.subtitle}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Mobile Auth Sheet */}
      <main className="flex-1 px-4 -mt-6 pb-6 flex flex-col justify-between max-w-md w-full mx-auto">
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-lg border border-slate-200/80 dark:border-slate-800 p-5 animate-fade-in-up">
          {!isRegistering ? (
            <>
              <div className="mb-4">
                <h2 className="font-extrabold text-lg text-slate-900 dark:text-white">
                  {!loginRole ? 'Pilih Akses Masuk' : `Masuk ${activeRoleMeta?.label || ''}`}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {!loginRole
                    ? 'Ketuk peran akun Anda untuk melanjutkan'
                    : 'Masukkan identitas sekolah dan kredensial Anda'}
                </p>
              </div>

              <form onSubmit={onLoginSubmit} className="flex flex-col gap-3.5">
                {!loginRole ? (
                  /* Mobile 2x2 Thumb-Friendly Role Grid */
                  <div className="grid grid-cols-2 gap-3 animate-role-grid">
                    {LOGIN_ROLES.map((r) => (
                      <button
                        type="button"
                        key={r.val}
                        onClick={() => {
                          setLoginRole(r.val);
                          setLoginError('');
                        }}
                        className="flex flex-col items-center justify-center min-h-[88px] p-3.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-2xl hover:border-primary/50 hover:bg-primary/5 active:scale-95 transition-all gap-1.5 group"
                      >
                        <span className="material-symbols-outlined text-[26px] text-slate-400 dark:text-slate-400 group-hover:text-primary transition-colors">
                          {r.icon}
                        </span>
                        <span className="font-bold text-sm text-slate-800 dark:text-slate-100 group-hover:text-primary">
                          {r.label}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2 text-primary font-bold text-sm">
                        <span className="material-symbols-outlined text-[20px]">
                          {activeRoleMeta?.icon || 'person'}
                        </span>
                        <span>{activeRoleMeta?.label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginRole('');
                          setLoginError('');
                        }}
                        className="min-h-[36px] text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg flex items-center gap-1 active:scale-95 transition-transform"
                      >
                        <span className="material-symbols-outlined text-[14px]">arrow_back</span> Ganti
                      </button>
                    </div>

                    {renderLoginFields()}
                  </>
                )}
              </form>
            </>
          ) : (
            <>
              <div className="mb-4">
                <h2 className="font-extrabold text-lg text-slate-900 dark:text-white">Buat Akun Baru</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Bergabung dengan platform ujian sekolah
                </p>
              </div>
              {renderRegisterForm()}
            </>
          )}
        </div>

        {/* Compact Mobile Footer */}
        <footer className="mt-6 text-center">
          <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
            NEXA CBT v1.0.0 &copy; 2026 &middot;{' '}
            <button
              type="button"
              onClick={handleSyaratKetentuan}
              className="hover:text-primary underline underline-offset-2"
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
