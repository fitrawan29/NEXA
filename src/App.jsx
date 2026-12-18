import { fetchAPI } from './api';
import React, { useState, useEffect, useRef } from 'react';
const AdminView = React.lazy(() => import('./views/AdminView'));
const GuruView = React.lazy(() => import('./views/GuruView'));
const SiswaView = React.lazy(() => import('./views/SiswaView'));
const SuperAdminView = React.lazy(() => import('./views/SuperAdminView'));
import Modal from './components/Modal';
import LoginView from './components/LoginView';
import AppSplash from './components/AppSplash';
import ErrorBoundary from './components/ErrorBoundary';
import { syncThemeColor } from './utils/themeColor';

const SEKOLAH_CACHE_KEY = 'nexa_sekolah_cache_v2';
const SEKOLAH_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const SCHOOL_LOGO_CACHE_PREFIX = 'nexa_school_logo_v1_';
const SCHOOL_LOGO_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const LAST_NPSN_KEY = 'nexa_last_npsn';

    const App = () => {
      const [user, setUser] = useState(() => {
        try {
          if (typeof sessionStorage !== 'undefined') {
            const savedSession = sessionStorage.getItem('nexa_user_session');
            if (savedSession) {
              const parsed = JSON.parse(savedSession);
              const validRoles = ['admin', 'guru', 'siswa', 'super_admin'];
              const hasIdentifier = parsed && (parsed.id_user || parsed.username || parsed.id_siswa || parsed.id || parsed.nisn || parsed.nip || parsed.nama);
              if (parsed && typeof parsed === 'object' && validRoles.includes(parsed.role) && hasIdentifier) {
                return parsed;
              } else {
                sessionStorage.removeItem('nexa_user_session');
              }
            }
          }
        } catch (e) {
          console.error('Failed to restore user session from sessionStorage:', e);
          try { sessionStorage.removeItem('nexa_user_session'); } catch (_) {}
        }
        return null;
      });

      useEffect(() => {
        try {
          if (typeof sessionStorage !== 'undefined') {
            if (user) {
              sessionStorage.setItem('nexa_user_session', JSON.stringify(user));
            } else {
              sessionStorage.removeItem('nexa_user_session');
            }
          }
        } catch (e) {
          console.error('Failed to sync user session to sessionStorage:', e);
        }
      }, [user]);

      const [isRegistering, setIsRegistering] = useState(false);
      const [showLoginSplash, setShowLoginSplash] = useState(() => !user);
      const [loading, setLoading] = useState(false);

      const [npsn, setNpsn] = useState(() => {
        try {
          if (typeof localStorage !== 'undefined') {
            return localStorage.getItem(LAST_NPSN_KEY) || '';
          }
        } catch (e) {}
        return '';
      });
      const [daftarSekolah, setDaftarSekolah] = useState([]);
      const [loadingSekolah, setLoadingSekolah] = useState(false);
      const [selectedSchoolLogo, setSelectedSchoolLogo] = useState('');
      const [username, setUsername] = useState('');
      const [password, setPassword] = useState('');
      const [showPassword, setShowPassword] = useState(false);
      const [loginError, setLoginError] = useState('');
      const [loginSuccess, setLoginSuccess] = useState(false);
      const [isOnline, setIsOnline] = useState(navigator.onLine);
      const [isDarkMode, setIsDarkMode] = useState(() => {
        try {
          const manual = localStorage.getItem('nexa_dark_mode_manual');
          if (manual) {
            const saved = localStorage.getItem('nexa_dark_mode');
            if (saved !== null) return saved === 'true';
          }
          if (typeof window !== 'undefined' && window.matchMedia) {
            return window.matchMedia('(prefers-color-scheme: dark)').matches;
          }
          const saved = localStorage.getItem('nexa_dark_mode');
          if (saved !== null) return saved === 'true';
        } catch (e) {}
        return false;
      });
      const [capsLockActive, setCapsLockActive] = useState(false);
      const [isExamActive, setIsExamActive] = useState(() => {
        try {
          return typeof window !== 'undefined' && (
            !!sessionStorage.getItem('nexa_active_exam') ||
            (window.location && window.location.hash.includes('exam'))
          );
        } catch (e) {
          return false;
        }
      });

      const [loginRole, setLoginRole] = useState('');
      const [registerRole, setRegisterRole] = useState('');
      const [regName, setRegName] = useState('');
      const [regUsername, setRegUsername] = useState('');
      const [regNip, setRegNip] = useState('');
      const [regNisn, setRegNisn] = useState('');
      const [regPassword, setRegPassword] = useState('');

      const usernameInputRef = useRef(null);

      const cleanNpsn = (val) => {
        const s = String(val || '');
        return (s.includes('-') ? s.replace(/^\[?([^-]+).*/, '$1') : s).replace(/[^a-zA-Z0-9]/g, '').trim();
      };

      useEffect(() => {
        const applySekolahList = (list) => {
          setDaftarSekolah(list);
          if (list.length === 1 && list[0]?.npsn) {
            setNpsn((prev) => prev || String(list[0].npsn));
          }
        };

        const fetchSekolah = async () => {
          try {
            if (typeof localStorage !== 'undefined') {
              const raw = localStorage.getItem(SEKOLAH_CACHE_KEY);
              if (raw) {
                const parsed = JSON.parse(raw);
                if (
                  parsed &&
                  Array.isArray(parsed.data) &&
                  parsed.data.length > 0 &&
                  Date.now() - Number(parsed.ts || 0) < SEKOLAH_CACHE_TTL_MS
                ) {
                  applySekolahList(parsed.data);
                  return;
                }
              }
            }
          } catch (_) {}

          setLoadingSekolah(true);
          try {
            const res = await fetchAPI('get_sekolah', { compact: true });
            if (res && res.status === 'success' && Array.isArray(res.data)) {
              applySekolahList(res.data);
              try {
                if (typeof localStorage !== 'undefined' && res.data.length > 0) {
                  localStorage.setItem(
                    SEKOLAH_CACHE_KEY,
                    JSON.stringify({ ts: Date.now(), data: res.data })
                  );
                }
              } catch (_) {}
            } else if (res && res.status === 'error') {
              setLoginError(res.message || 'Gagal memuat daftar sekolah.');
            }
          } catch (err) {
            console.error('Gagal memuat daftar sekolah:', err);
            setLoginError('Gagal terhubung ke server sekolah.');
          } finally {
            setLoadingSekolah(false);
          }
        };
        fetchSekolah();
      }, []);

      useEffect(() => {
        try {
          if (typeof localStorage !== 'undefined' && npsn) {
            localStorage.setItem(LAST_NPSN_KEY, cleanNpsn(npsn));
          }
        } catch (_) {}
      }, [npsn]);

      // Lazy-load logo only for the active school on the login screen with 24h localStorage cache
      useEffect(() => {
        if (user) return;
        const targetNpsn = cleanNpsn(npsn) || (daftarSekolah.length === 1 ? cleanNpsn(daftarSekolah[0]?.npsn) : '');
        if (!targetNpsn) {
          setSelectedSchoolLogo('');
          return;
        }
        const matched = daftarSekolah.find((s) => cleanNpsn(s.npsn) === targetNpsn);
        if (matched && typeof matched.logo_sekolah === 'string' && matched.logo_sekolah.trim()) {
          setSelectedSchoolLogo(matched.logo_sekolah.trim());
          return;
        }

        const cacheKey = SCHOOL_LOGO_CACHE_PREFIX + targetNpsn;
        try {
          if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(cacheKey);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed && Date.now() - Number(parsed.ts || 0) < SCHOOL_LOGO_CACHE_TTL_MS) {
                setSelectedSchoolLogo(typeof parsed.logo === 'string' ? parsed.logo : '');
                return;
              }
            }
          }
        } catch (_) {}

        let cancelled = false;
        fetchAPI('get_logo_sekolah', { npsn: targetNpsn })
          .then((res) => {
            if (cancelled) return;
            const logo = res && res.status === 'success' && typeof res.logo_sekolah === 'string'
              ? res.logo_sekolah.trim()
              : '';
            setSelectedSchoolLogo(logo);
            try {
              if (typeof localStorage !== 'undefined') {
                localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), logo }));
              }
            } catch (_) {}
          })
          .catch(() => {
            if (!cancelled) setSelectedSchoolLogo('');
          });

        return () => {
          cancelled = true;
        };
      }, [user, npsn, daftarSekolah]);

      useEffect(() => {
        if (!user && usernameInputRef.current) {
          usernameInputRef.current.focus();
        }
      }, [user, isRegistering]);

      useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
          window.removeEventListener('online', handleOnline);
          window.removeEventListener('offline', handleOffline);
        };
      }, []);

      const setDarkModeWithPreference = (val) => {
        try {
          localStorage.setItem('nexa_dark_mode_manual', 'true');
        } catch (e) {}
        setIsDarkMode(val);
      };

      useEffect(() => {
        if (isDarkMode) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        try {
          localStorage.setItem('nexa_dark_mode', String(isDarkMode));
        } catch (e) {}
        const activeUnauthRole = isRegistering ? registerRole : loginRole;
        const activeRole = user?.role || activeUnauthRole || 'siswa';
        syncThemeColor({
          isDarkMode,
          isExamActive,
          role: activeRole,
          isLoggedIn: !!user
        });
      }, [isDarkMode, isExamActive, user?.role, user, isRegistering, loginRole, registerRole]);

      // System prefers-color-scheme & cross-tab listener: dynamically update dark mode & status bar
      useEffect(() => {
        if (typeof window === 'undefined') return;

        const handleStorageChange = (e) => {
          if (!e || !e.key || e.key === 'nexa_dark_mode') {
            try {
              const saved = localStorage.getItem('nexa_dark_mode');
              if (saved !== null) {
                setIsDarkMode(saved === 'true');
              }
            } catch (err) {}
          }
        };
        window.addEventListener('storage', handleStorageChange);

        if (!window.matchMedia) {
          return () => window.removeEventListener('storage', handleStorageChange);
        }

        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleMediaChange = (e) => {
          try {
            const manualPref = localStorage.getItem('nexa_dark_mode_manual');
            if (!manualPref) {
              setIsDarkMode(e.matches);
            }
          } catch (err) {
            setIsDarkMode(e.matches);
          }
        };
        if (mediaQuery.addEventListener) {
          mediaQuery.addEventListener('change', handleMediaChange);
          return () => {
            window.removeEventListener('storage', handleStorageChange);
            mediaQuery.removeEventListener('change', handleMediaChange);
          };
        } else if (mediaQuery.addListener) {
          mediaQuery.addListener(handleMediaChange);
          return () => {
            window.removeEventListener('storage', handleStorageChange);
            mediaQuery.removeListener(handleMediaChange);
          };
        }
        return () => window.removeEventListener('storage', handleStorageChange);
      }, []);

      useEffect(() => {
        const activeUnauthRole = isRegistering ? registerRole : loginRole;
        const activeRole = user?.role || activeUnauthRole || 'siswa';
        // Remove existing theme classes
        document.documentElement.classList.remove('theme-siswa', 'theme-guru', 'theme-admin', 'theme-super_admin');
        // Add current theme class
        document.documentElement.classList.add(`theme-${activeRole}`);
      }, [user?.role, isRegistering, loginRole, registerRole]);

      useEffect(() => {
        const checkExamStatus = () => {
          try {
            const hasExam = typeof window !== 'undefined' && (
              !!sessionStorage.getItem('nexa_active_exam') ||
              window.location.hash.includes('exam')
            );
            setIsExamActive(hasExam);
          } catch (err) {}
        };
        checkExamStatus();
        window.addEventListener('storage', checkExamStatus);
        window.addEventListener('nexa-exam-status', checkExamStatus);
        window.addEventListener('hashchange', checkExamStatus);
        window.addEventListener('popstate', checkExamStatus);
        if (typeof document !== 'undefined') {
          document.addEventListener('visibilitychange', checkExamStatus);
        }
        return () => {
          window.removeEventListener('storage', checkExamStatus);
          window.removeEventListener('nexa-exam-status', checkExamStatus);
          window.removeEventListener('hashchange', checkExamStatus);
          window.removeEventListener('popstate', checkExamStatus);
          if (typeof document !== 'undefined') {
            document.removeEventListener('visibilitychange', checkExamStatus);
          }
        };
      }, []);

      const handlePasswordKeyUp = (e) => {
        if (e.getModifierState && e.getModifierState('CapsLock')) {
          setCapsLockActive(true);
        } else {
          setCapsLockActive(false);
        }
      };

      const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'info' });

      const showMessage = (title, message, type) => {
        setModal({ isOpen: true, title, message, type });
      };

      const handleLogin = async (e) => {
        e.preventDefault();
        if (loading || loginSuccess) return;
        setLoading(true);
        setLoginError('');
        const targetNpsn = loginRole === 'super_admin' ? '' : cleanNpsn(npsn);
        const res = await fetchAPI('login', { username: username.trim(), password, npsn: targetNpsn, role: loginRole });
        setLoading(false);

        if (res.status === 'success') {
          setLoginSuccess(true);
          setTimeout(() => {
            setUser(res.data);
            setLoginSuccess(false);
          }, 1000);
        } else {
          setLoginError(res.message || 'Username atau password yang Anda masukkan salah.');
        }
      };

      const handleLogout = async () => {
        if (user?.role === 'siswa') {
          try {
            await fetchAPI('reset_login_siswa', {
              id_siswa: user.id_siswa || user.id_user,
              npsn: user.npsn,
              session_token: user.session_token
            });
          } catch (e) {
            console.error('Failed to reset session:', e);
          }
        }
        try {
          sessionStorage.removeItem('nexa_user_session');
          sessionStorage.removeItem('nexa_active_exam');
          window.dispatchEvent(new Event('storage'));
        } catch (e) {}
        setIsExamActive(false);
        if (typeof window !== 'undefined' && window.location && window.location.hash && window.location.hash.includes('exam')) {
          try {
            window.location.hash = '';
          } catch (e) {}
        }
        setUser(null);
        setLoginRole('');
        setLoginError('');
        setUsername('');
        setPassword('');
      };

      const handleUpdateUser = (fields) => {
        setUser(prev => {
          const next = prev ? ({ ...prev, ...fields }) : prev;
          if (fields && fields.logo_sekolah !== undefined && next?.npsn) {
            const targetNpsn = cleanNpsn(next.npsn);
            setDaftarSekolah(prevList => {
              const updatedList = prevList.map(s =>
                cleanNpsn(s.npsn) === targetNpsn ? { ...s, logo_sekolah: fields.logo_sekolah || null } : s
              );
              try {
                if (typeof localStorage !== 'undefined' && updatedList.length > 0) {
                  localStorage.setItem(
                    SEKOLAH_CACHE_KEY,
                    JSON.stringify({ ts: Date.now(), data: updatedList })
                  );
                }
              } catch (_) {}
              try {
                if (typeof localStorage !== 'undefined') {
                  localStorage.setItem(
                    SCHOOL_LOGO_CACHE_PREFIX + targetNpsn,
                    JSON.stringify({ ts: Date.now(), logo: fields.logo_sekolah || '' })
                  );
                }
              } catch (_) {}
              setSelectedSchoolLogo(fields.logo_sekolah || '');
              return updatedList;
            });
          }
          return next;
        });
      };

      const renderView = () => {
        if (!user) {
          const onLoginSubmit = (e) => {
            e.preventDefault();
            handleLogin(e);
          };

          const onRegisterSubmit = async (e) => {
            e.preventDefault();
            setLoading(true);
            const cleanRegNpsn = cleanNpsn(npsn);
            const payload = {
              role: registerRole,
              nama: regName,
              username: regUsername,
              identitas: registerRole === 'siswa' ? regNisn : regNip,
              password: regPassword,
              npsn: cleanRegNpsn
            };
            const res = await fetchAPI('register', payload);
            setLoading(false);

            if (res.status === 'success') {
              showMessage('Pendaftaran Berhasil', res.message, 'success');
              setRegName('');
              setRegUsername('');
              setRegNisn('');
              setRegNip('');
              setRegPassword('');
              setIsRegistering(false);
            } else {
              showMessage('Pendaftaran Gagal', res.message || 'Terjadi kesalahan saat mendaftar.', 'error');
            }
          };

          const handleLupaPassword = (e) => {
            e.preventDefault();
            showMessage('Lupa Password?', 'Untuk mereset password, silakan hubungi Administrator Sekolah atau Wali Kelas Anda.', 'info');
          };

          const handleSyaratKetentuan = (e) => {
            e.preventDefault();
            showMessage('Syarat & Ketentuan', 'Dengan mendaftar dan menggunakan sistem NEXA CBT, Anda setuju untuk mematuhi tata tertib ujian, tidak melakukan kecurangan, dan menjaga kerahasiaan akun.', 'info');
          };

          return (
            <React.Fragment>
              {showLoginSplash && (
                <AppSplash
                  isDarkMode={isDarkMode}
                  onFinish={() => setShowLoginSplash(false)}
                />
              )}
              <LoginView
              isRegistering={isRegistering}
              setIsRegistering={setIsRegistering}
              loading={loading}
              npsn={npsn}
              setNpsn={setNpsn}
              cleanNpsn={cleanNpsn}
              daftarSekolah={daftarSekolah}
              loadingSekolah={loadingSekolah}
              selectedSchoolLogo={selectedSchoolLogo}
              username={username}
              setUsername={setUsername}
              password={password}
              setPassword={setPassword}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              loginError={loginError}
              setLoginError={setLoginError}
              loginSuccess={loginSuccess}
              isOnline={isOnline}
              isDarkMode={isDarkMode}
              setDarkModeWithPreference={setDarkModeWithPreference}
              capsLockActive={capsLockActive}
              handlePasswordKeyUp={handlePasswordKeyUp}
              loginRole={loginRole}
              setLoginRole={setLoginRole}
              registerRole={registerRole}
              setRegisterRole={setRegisterRole}
              regName={regName}
              setRegName={setRegName}
              regUsername={regUsername}
              setRegUsername={setRegUsername}
              regNip={regNip}
              setRegNip={setRegNip}
              regNisn={regNisn}
              setRegNisn={setRegNisn}
              regPassword={regPassword}
              setRegPassword={setRegPassword}
              usernameInputRef={usernameInputRef}
              onLoginSubmit={onLoginSubmit}
              onRegisterSubmit={onRegisterSubmit}
              handleLupaPassword={handleLupaPassword}
              handleSyaratKetentuan={handleSyaratKetentuan}
            />
            </React.Fragment>
          );

        }

        const suspenseFallback = <div className="h-[100dvh] w-full flex items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-500">Memuat...</div>;
        switch (user.role) {
          case 'super_admin': return <ErrorBoundary><React.Suspense fallback={suspenseFallback}><SuperAdminView user={user} onLogout={handleLogout} showMessage={showMessage} isDarkMode={isDarkMode} setIsDarkMode={setDarkModeWithPreference} /></React.Suspense></ErrorBoundary>;
          case 'admin': return <ErrorBoundary><React.Suspense fallback={suspenseFallback}><AdminView user={user} onLogout={handleLogout} onUpdateUser={handleUpdateUser} showMessage={showMessage} isDarkMode={isDarkMode} setIsDarkMode={setDarkModeWithPreference} /></React.Suspense></ErrorBoundary>;
          case 'guru': return <ErrorBoundary><React.Suspense fallback={suspenseFallback}><GuruView user={user} onLogout={handleLogout} onUpdateUser={handleUpdateUser} showMessage={showMessage} isDarkMode={isDarkMode} setIsDarkMode={setDarkModeWithPreference} /></React.Suspense></ErrorBoundary>;
          case 'siswa': return <ErrorBoundary><React.Suspense fallback={suspenseFallback}><SiswaView user={user} onLogout={handleLogout} onUpdateUser={handleUpdateUser} showMessage={showMessage} isDarkMode={isDarkMode} setIsDarkMode={setDarkModeWithPreference} /></React.Suspense></ErrorBoundary>;
          default: return (
            <div className="p-8 text-center text-red-600 font-bold bg-white dark:bg-slate-900 h-[100dvh] flex flex-col items-center justify-center gap-4">
              <p>Role tidak valid!</p>
              <button onClick={handleLogout} className="px-4 py-2 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors">
                Kembali ke Login
              </button>
            </div>
          );
        }
      };

      return (
        <React.Fragment>
          {renderView()}
          <Modal
            isOpen={modal.isOpen}
            title={modal.title}
            message={modal.message}
            type={modal.type}
            onClose={() => setModal({ ...modal, isOpen: false })}
          />
        </React.Fragment>
      );
    };

    export default App;

