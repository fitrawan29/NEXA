import { fetchAPI } from '../api.js';
import React, { useState, useEffect, useRef } from 'react';
import Loader from '../components/Loader.jsx';
import Modal from '../components/Modal.jsx';
import { safeJSONParse } from '../components/UI.jsx';
import { createNexaBundle, downloadNexaBundle, hashSeed, normalizeTipeSoal } from '../utils/nexaBundle.js';

function mulberry32(a) {
  return function() {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function seededShuffle(array, seed) {
  let rand = mulberry32(seed);
  let currentIndex = array.length, randomIndex;
  while (currentIndex !== 0) {
    randomIndex = Math.floor(rand() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  return array;
}

const ExamRoom = ({ user, jadwal, idLog, dataLog, showMessage, onFinish, isDarkMode, setIsDarkMode }) => {
  const currentUserId = user?.id_siswa || user?.id_user || user?.id;

  const api = (action, p = {}) => {
    if (Array.isArray(p)) return fetchAPI(action, p.map(item => ({ ...item, npsn: user.npsn })));
    return fetchAPI(action, { ...p, npsn: user.npsn });
  };

  const [soal, setSoal] = useState([]);
  const [narasiMap, setNarasiMap] = useState({});
  const [jawabanSiswa, setJawabanSiswa] = useState(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(`nexa_ans_${idLog}`);
        if (!saved) return {};
        return safeJSONParse(saved, {});
      }
    } catch (e) {}
    return {};
  });
  const [raguRagu, setRaguRagu] = useState(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(`nexa_ragu_${idLog}`);
        if (!saved) return {};
        return safeJSONParse(saved, {});
      }
    } catch (e) {}
    return {};
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'unanswered' | 'flagged' | 'answered'

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [networkErrorBanner, setNetworkErrorBanner] = useState(null);
  const [isHonestyPledged, setIsHonestyPledged] = useState(false);
  const initialViolations = (dataLog && dataLog.pelanggaran) || 0;
  const initialBlocked = Boolean((dataLog && dataLog.is_blocked) || initialViolations >= 3);
  const maxStrikes = Number(jadwal?.batas_pelanggaran) || 3;
  const effectiveBlocked = Boolean((dataLog && dataLog.is_blocked) || (maxStrikes ? initialViolations >= maxStrikes : initialViolations >= 3));
  const [violationCount, setViolationCount] = useState(initialViolations);
  const [isBlocked, setIsBlocked] = useState(effectiveBlocked);

  const initialFsTolerance = (() => {
    try {
      const saved = localStorage.getItem(`nexa_fs_tolerance_${idLog}`);
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch (e) {
      return 0;
    }
  })();
  const [fullscreenToleranceCount, setFullscreenToleranceCount] = useState(initialFsTolerance);
  const fullscreenToleranceRef = useRef(initialFsTolerance);
  const [warningModalInfo, setWarningModalInfo] = useState(null);

  const [timeLeft, setTimeLeft] = useState({ total: 1, hours: 0, minutes: 0, seconds: 0 });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false });
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [securityModal, setSecurityModal] = useState({ isOpen: false, title: '', message: '' });
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [blurOverlay, setBlurOverlay] = useState(false);
  const isSubmittingRef = useRef(false);
  const isBlockedRef = useRef(effectiveBlocked);
  const lastViolationTimeRef = useRef(0);
  const lastKeyboardFocusTimeRef = useRef(0);
  const parsedSeedServerNow = dataLog?.serverNow ? new Date(dataLog.serverNow).getTime() : NaN;
  const initialOffsetMs = Number.isFinite(parsedSeedServerNow) ? (parsedSeedServerNow - Date.now()) : 0;
  const serverOffsetMsRef = useRef(initialOffsetMs);

  // Late student duration cap (R4): sisa_waktu = min(durasi_normal, jam_selesai_jadwal - waktu_mulai_siswa)
  const normalDurationMs = (Number(jadwal?.durasi_menit) || 90) * 60 * 1000;
  const scheduleEndMs = jadwal?.waktu_selesai ? new Date(jadwal.waktu_selesai).getTime() : Infinity;
  const studentStartMs = dataLog?.waktu_login
    ? new Date(dataLog.waktu_login).getTime()
    : (Number.isFinite(parsedSeedServerNow) ? parsedSeedServerNow : (Date.now() + initialOffsetMs));
  const initialEffectiveEndMs = Math.min(studentStartMs + normalDurationMs, scheduleEndMs);

  const endMsRef = useRef(Number.isFinite(initialEffectiveEndMs) ? initialEffectiveEndMs : Date.now());
  const perfStartRef = useRef((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now());
  const initialRemainingMsRef = useRef(Math.max(0, endMsRef.current - (Date.now() + initialOffsetMs)));

  const syncServerOffset = (serverNow, resetBaseline = false) => {
    if (!serverNow) return;
    const parsedServerMs = new Date(serverNow).getTime();
    if (Number.isNaN(parsedServerMs)) return;
    serverOffsetMsRef.current = parsedServerMs - Date.now();
    if (resetBaseline) {
      initialRemainingMsRef.current = Math.max(0, endMsRef.current - (Date.now() + serverOffsetMsRef.current));
      perfStartRef.current = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    }
  };
  const hasAlerted5MinRef = useRef(false);
  const hasAlerted1MinRef = useRef(false);

  // 3-tier Question Font Size State (A- / A / A+)
  const [fontSize, setFontSize] = useState(() => {
    try {
      return localStorage.getItem('nexa_exam_font_size') || localStorage.getItem('nexa_exam_font_scale') || 'normal';
    } catch {
      return 'normal';
    }
  });

  const handleSetFontSize = (size) => {
    setFontSize(size);
    try {
      localStorage.setItem('nexa_exam_font_size', size);
      localStorage.setItem('nexa_exam_font_scale', size);
    } catch (e) {}
    if (typeof window !== 'undefined' && window.MathJax && window.MathJax.typesetPromise) {
      setTimeout(() => {
        window.MathJax.typesetPromise().catch(() => {});
      }, 100);
    }
  };

  const getFontClasses = () => {
    switch (fontSize) {
      case 'small':
      case 'sm':
        return {
          stimulus: 'text-xs sm:text-sm',
          question: 'text-xs sm:text-sm md:text-base',
          options: 'text-xs sm:text-sm'
        };
      case 'large':
      case 'lg':
        return {
          stimulus: 'text-base sm:text-lg md:text-xl',
          question: 'text-base sm:text-lg md:text-xl font-medium',
          options: 'text-base sm:text-lg'
        };
      case 'normal':
      case 'base':
      default:
        return {
          stimulus: 'text-sm sm:text-base',
          question: 'text-sm sm:text-base md:text-lg',
          options: 'text-sm sm:text-base'
        };
    }
  };

  const fontClasses = getFontClasses();

  // Reading Theme (Default / Sepia) & Mobile Collapsible Stimulus State
  const [readingTheme, setReadingTheme] = useState(() => {
    try {
      return localStorage.getItem('nexa_exam_reading_theme') || 'default';
    } catch {
      return 'default';
    }
  });
  const toggleSepiaTheme = () => {
    setReadingTheme(prev => {
      const next = prev === 'sepia' ? 'default' : 'sepia';
      try { localStorage.setItem('nexa_exam_reading_theme', next); } catch (e) {}
      return next;
    });
  };
  const [isStimulusExpanded, setIsStimulusExpanded] = useState(true);
  const [autoSubmitNotice, setAutoSubmitNotice] = useState(null);

  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const examContainerRef = useRef(null);
  const windowBlurTimerRef = useRef(null);
  const gracePeriodTimer = useRef(null);

  const cancelGracePeriod = () => {
    if (gracePeriodTimer.current) {
      clearTimeout(gracePeriodTimer.current);
      gracePeriodTimer.current = null;
    }
    if (windowBlurTimerRef.current) {
      clearTimeout(windowBlurTimerRef.current);
      windowBlurTimerRef.current = null;
    }
  };

  const triggerStrike3Kick = () => {
    cancelGracePeriod();
    setIsBlocked(true);
    isBlockedRef.current = true;
    setIsSubmitting(true);
    isSubmittingRef.current = true;

    try {
      localStorage.removeItem(`nexa_ans_${idLog}`);
      localStorage.removeItem(`nexa_ragu_${idLog}`);
      localStorage.removeItem(`nexa_fs_tolerance_${idLog}`);
      localStorage.removeItem(`nexa_soal_cache_${idLog}`);
      if (jadwal?.id_jadwal) {
        localStorage.removeItem(`jawaban_${jadwal.id_jadwal}`);
        localStorage.removeItem(`nexa_ans_${jadwal.id_jadwal}`);
      }
      sessionStorage.removeItem('nexa_active_exam');
      window.dispatchEvent(new Event('storage'));
    } catch (e) {
      console.error('Failed to clear cached answers:', e);
    }

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }

    setSecurityModal({
      isOpen: true,
      title: maxStrikes === 3 ? 'UJIAN DIHENTIKAN! (Pelanggaran ke-3)' : `UJIAN DIHENTIKAN! (Pelanggaran ke-${maxStrikes})`,
      message: maxStrikes === 3 ? 'Anda telah melakukan pelanggaran sebanyak 3 kali. Sesi ujian Anda telah dihentikan secara permanen dan nilai Anda dicatat 0.' : `Anda telah melakukan pelanggaran sebanyak ${maxStrikes} kali. Sesi ujian Anda telah dihentikan secara permanen dan nilai Anda dicatat 0.`
    });

    setTimeout(() => {
      onFinish();
    }, 3000);
  };

  // Initial mount: Check strike/block status
  useEffect(() => {
    window.dispatchEvent(new Event('storage'));
    if (effectiveBlocked || (maxStrikes === 3 && (initialBlocked || initialViolations >= 3))) {
      triggerStrike3Kick();
      return;
    }

    if (idLog) {
      api('get_status_log_ujian', { id_log: idLog }).then((res) => {
        if (res.status === 'success' && res.data) {
          const strikes = res.data.pelanggaran || 0;
          const blocked = Boolean(res.data.is_blocked || (maxStrikes ? strikes >= maxStrikes : strikes >= 3));
          setViolationCount(strikes);
          if (blocked) {
            triggerStrike3Kick();
            return;
          }
          syncServerOffset(res.data.serverNow, true);
        }
      }).catch((err) => console.warn('Sync exam log error:', err));
    }
  }, []);

  // Active exam initialization: runs on mount
  useEffect(() => {
    if (isBlockedRef.current || isSubmittingRef.current) return;

    fetchSoal();
    let wakeLock = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch (err) {}
    };
    requestWakeLock();
    setupAntiCheat();
    if (document.documentElement?.requestFullscreen && !document.fullscreenElement) {
      setBlurOverlay(true);
    }

    // =========================================================================
    // Server Time Guard (Clock Anti-Tampering & Monotonic Countdown)
    // =========================================================================
    const fetchServerOffset = async () => {
      try {
        if (typeof window !== 'undefined' && window.location) {
          const tStart = Date.now();
          const res = await fetch(window.location.href, { method: 'HEAD', cache: 'no-store' });
          const tEnd = Date.now();
          const dateHeader = res.headers && res.headers.get('date');
          if (dateHeader) {
            const serverMs = new Date(dateHeader).getTime();
            const latency = Math.max(0, (tEnd - tStart) / 2);
            return (serverMs + latency) - tEnd;
          }
        }
      } catch (e) {
        console.warn('Server Time Guard: fallback to local clock', e);
      }
      return 0;
    };

    const calculateTimeLeft = () => {
      const elapsedMonotonic = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - perfStartRef.current;
      const diff = Math.max(0, initialRemainingMsRef.current - elapsedMonotonic);
      if (diff <= 0) return { total: 0, hours: 0, minutes: 0, seconds: 0 };
      return {
        total: diff,
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60)
      };
    };

    // Initial render tick
    setTimeLeft(calculateTimeLeft());

    // Sync with server date header and update remaining baseline
    fetchServerOffset().then((offset) => {
      if (offset !== 0) {
        serverOffsetMsRef.current = offset;
        const correctedNow = Date.now() + offset;
        initialRemainingMsRef.current = Math.max(0, endMsRef.current - correctedNow);
        perfStartRef.current = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        setTimeLeft(calculateTimeLeft());
      }
    });

    const timerInterval = setInterval(() => {
      const remaining = calculateTimeLeft();
      setTimeLeft(remaining);

      // <= 5 Minutes Proactive Alert
      if (remaining.total <= 300000 && remaining.total > 60000 && !hasAlerted5MinRef.current) {
        hasAlerted5MinRef.current = true;
        if (showMessage) {
          showMessage('Peringatan Waktu', 'Sisa waktu ujian kurang dari 5 menit! Periksa kembali jawaban Anda.', 'warning');
        }
      }

      // <= 1 Minute Urgent Warning
      if (remaining.total <= 60000 && remaining.total > 0 && !hasAlerted1MinRef.current) {
        hasAlerted1MinRef.current = true;
        if (showMessage) {
          showMessage('Waktu Kritis', 'Sisa waktu ujian kurang dari 1 menit! Ujian akan segera dikumpulkan secara otomatis.', 'error');
        }
      }

      if (remaining.total <= 0 && !isSubmittingRef.current && !isBlockedRef.current) {
        clearInterval(timerInterval);
        showMessage('Waktu Habis!', 'Waktu ujian telah berakhir. Sistem mengumpulkan jawaban otomatis.', 'warning');
        executeSubmitExam(true);
      }
    }, 1000);

    // Live Proctor & Schedule Polling: synchronize time extensions, unblock, and force stop
    const pollInterval = setInterval(async () => {
      if (!idLog) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      // Anti-thundering herd jitter: distribute simultaneous requests across an 8s window
      const jitterMs = Math.floor(Math.random() * 8000);
      if (jitterMs > 0) {
        await new Promise(resolve => setTimeout(resolve, jitterMs));
      }
      try {
        const res = await api('get_status_log_ujian', { id_log: idLog, session_token: user?.session_token });
        if (res.status === 'error' && res.session_conflict) {
          clearInterval(pollInterval);
          clearInterval(timerInterval);
          if (showMessage) {
            showMessage('Konflik Sesi', 'Akun Anda dibuka di perangkat lain atau sesi direset oleh proctor/admin.', 'error');
          }
          if (onFinish) onFinish();
          return;
        }
        if (res.status === 'success' && res.data) {
          setNetworkErrorBanner(null);
          syncServerOffset(res.data.serverNow);
          // 1. Time Extension Check (Teacher extended exam time)
          if (res.data.waktu_selesai) {
            const serverScheduleEndMs = new Date(res.data.waktu_selesai).getTime();
            const studentDuration = (Number(res.data.durasi_menit) || Number(jadwal?.durasi_menit) || 90) * 60 * 1000;
            const updatedEffectiveEndMs = Math.min(studentStartMs + studentDuration, serverScheduleEndMs);
            if (updatedEffectiveEndMs > endMsRef.current + 10000) {
              endMsRef.current = updatedEffectiveEndMs;
              const correctedNow = Date.now() + serverOffsetMsRef.current;
              initialRemainingMsRef.current = Math.max(0, updatedEffectiveEndMs - correctedNow);
              perfStartRef.current = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now());
              const newRemaining = calculateTimeLeft();
              setTimeLeft(newRemaining);
              // Reset alert flags if extended beyond thresholds
              if (newRemaining.total > 300000) {
                hasAlerted5MinRef.current = false;
              }
              if (newRemaining.total > 60000) {
                hasAlerted1MinRef.current = false;
              }
              if (showMessage) {
                showMessage('Waktu Diperpanjang', 'Pengawas telah memperpanjang waktu ujian.', 'info');
              }
            }
          }

          // 2. Live Unblock Check (Teacher clicked Buka Blokir)
          if (isBlockedRef.current && res.data.is_blocked === false && (res.data.pelanggaran || 0) < (maxStrikes || 3)) {
            setIsBlocked(false);
            isBlockedRef.current = false;
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            setViolationCount(res.data.pelanggaran || 0);
            if (showMessage) {
              showMessage('Blokir Dibuka', 'Pengawas telah membuka blokir ujian Anda. Silakan lanjutkan.', 'success');
            }
          }

          // 3. Remote Block Check (Teacher clicked Blokir)
          if (!isBlockedRef.current && (res.data.is_blocked || (maxStrikes ? (res.data.pelanggaran || 0) >= maxStrikes : (res.data.pelanggaran || 0) >= 3))) {
            triggerStrike3Kick();
          }

          // 4. Force Stop Check (Teacher clicked Paksa Selesai)
          if (!isSubmittingRef.current && res.data.status_ujian === 'SELESAI') {
            clearInterval(pollInterval);
            clearInterval(timerInterval);
            if (showMessage) {
              showMessage('Ujian Diakhiri', 'Pengawas telah mengakhiri sesi ujian ini.', 'warning');
            }
            executeSubmitExam(true);
          }
        } else {
          setNetworkErrorBanner('Sinkronisasi server terganggu sementara. Jawaban tetap aman tersimpan lokal.');
        }
      } catch (err) {
        console.warn('Proctor status sync warning:', err);
        setNetworkErrorBanner('Koneksi terganggu sementara. Jawaban tetap aman tersimpan lokal.');
      }
    }, 60000); // Pelonggaran interval 60 detik (anti-429 Kong gateway limit 500 req/menit untuk 415 siswa konkuren)

    const handleOnline = () => {
      setIsOffline(false);
    };
    const handleOffline = () => {
      setIsOffline(true);
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(timerInterval);
      clearInterval(pollInterval);
      cancelGracePeriod();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('selectstart', handleBlockClipboardAndContext);
      document.removeEventListener('contextmenu', handleBlockClipboardAndContext);
      document.removeEventListener('copy', handleBlockClipboardAndContext);
      document.removeEventListener('cut', handleBlockClipboardAndContext);
      document.removeEventListener('paste', handleBlockClipboardAndContext);
      document.removeEventListener('keydown', handleBlockShortcuts);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (wakeLock) wakeLock.release().catch(()=>{});
    };
  }, []);

  useEffect(() => {
    if (window.MathJax) {
      setTimeout(() => {
        window.MathJax.typesetPromise().catch(err => console.error('MathJax error:', err));
      }, 100);
    }
  }, [currentIndex, soal, narasiMap]);

  const fetchSoal = async () => {
    setIsLoading(true);
    setFetchError(null);
    const cacheKey = idLog ? `nexa_soal_cache_${idLog}` : null;
    try {
      // Zero-Egress Local Question Packet Cache: reuse cached packet on refresh within same idLog
      if (cacheKey && typeof localStorage !== 'undefined') {
        const cachedRaw = localStorage.getItem(cacheKey);
        if (cachedRaw) {
          const cached = safeJSONParse(cachedRaw, null);
          if (cached && Array.isArray(cached.soal) && cached.soal.length > 0 && String(cached.id_jadwal) === String(jadwal?.id_jadwal)) {
            setSoal(cached.soal);
            if (cached.narasiMap) setNarasiMap(cached.narasiMap);
            setIsLoading(false);
            // Still verify lightweight log status (strikes & server clock)
            api('get_status_log_ujian', { id_log: idLog, session_token: user?.session_token }).then((statusRes) => {
              if (statusRes?.status === 'success' && statusRes.data) {
                syncServerOffset(statusRes.data.serverNow, true);
                const strikes = statusRes.data.pelanggaran || 0;
                const blocked = Boolean(statusRes.data.is_blocked || (maxStrikes ? strikes >= maxStrikes : strikes >= 3));
                setViolationCount(strikes);
                if (blocked) triggerStrike3Kick();
              }
            }).catch(() => {});
            return;
          }
        }
      }

      const activeNpsn = user?.npsn || jadwal?.npsn;
      const res = await api('get_soal_ujian', { id_jadwal: jadwal.id_jadwal, id_log: idLog, npsn: activeNpsn });
      if (res.status === 'success') {
        syncServerOffset(res.serverNow, true);
        if (res.logStatus) {
          const strikes = res.logStatus.pelanggaran || 0;
          const blocked = Boolean(res.logStatus.is_blocked || (maxStrikes ? strikes >= maxStrikes : strikes >= 3));
          setViolationCount(strikes);
          if (blocked) {
            triggerStrike3Kick();
            return;
          }
        }
        const baseSeed = hashSeed(`${currentUserId || ''}_${jadwal.id_jadwal}`);
        let parsedSoal = (res.data || []).map(s => {
          const normTipe = normalizeTipeSoal(s.tipe_soal);
          let parsedOpsi = null;
          if (s.opsi) {
            parsedOpsi = typeof s.opsi === 'string' ? safeJSONParse(s.opsi, s.opsi) : s.opsi;
          }
          if (normTipe === 'BS' && (!Array.isArray(parsedOpsi) || parsedOpsi.length === 0)) {
            parsedOpsi = ['Benar', 'Salah'];
          }
          if (jadwal.acak_opsi && Array.isArray(parsedOpsi) && (normTipe === 'PG' || normTipe === 'PGK')) {
            parsedOpsi = seededShuffle([...parsedOpsi], hashSeed(`${baseSeed}_${s.id_soal}`));
          }
          return { ...s, tipe_soal: normTipe, opsi: parsedOpsi };
        });

        if (jadwal.acak_soal) {
          seededShuffle(parsedSoal, baseSeed);
        }

        setSoal(parsedSoal);
        if (res.narasiMap) setNarasiMap(res.narasiMap);

        // Save processed packet locally so page reloads cost 0 Egress
        if (cacheKey && parsedSoal.length > 0 && typeof localStorage !== 'undefined') {
          try {
            localStorage.setItem(cacheKey, JSON.stringify({
              id_jadwal: jadwal.id_jadwal,
              soal: parsedSoal,
              narasiMap: res.narasiMap || {},
              cachedAt: Date.now()
            }));
          } catch (e) {}
        }

        // SOP 2: Konfirmasi naskah soal selesai dimuat -> lepaskan slot gerbang masuk bagi siswa berikutnya
        api('konfirmasi_masuk_ujian', { id_log: idLog, id_jadwal: jadwal.id_jadwal }).catch(() => {});
      } else {
        setFetchError(res.message || 'Gagal memuat soal ujian.');
      }
    } catch (err) {
      setFetchError(err?.message || 'Koneksi terputus saat memuat soal ujian.');
    } finally {
      setIsLoading(false);
    }
  };

  const reportViolation = async (reason = 'Meninggalkan halaman ujian') => {
    if (isBlockedRef.current || isSubmittingRef.current) return;

    const activeNpsn = user?.npsn || jadwal?.npsn;
    const effectiveLimit = maxStrikes || 3;
    const res = await api('catat_pelanggaran', { id_log: idLog, alasan: reason, npsn: activeNpsn, batas_pelanggaran: effectiveLimit });
    if (res.status === 'success') {
      const strikes = res.pelanggaran_saat_ini;
      setViolationCount(strikes);

      setWarningModalInfo({
        isTolerance: false,
        title: `Peringatan Keamanan (${strikes}/${effectiveLimit})`,
        reason: reason,
        strikes: strikes,
        maxStrikes: effectiveLimit,
        remainingStrikes: Math.max(0, effectiveLimit - strikes)
      });

      if (res.terblokir || strikes >= effectiveLimit || (effectiveLimit === 3 && strikes >= 3)) {
        triggerStrike3Kick();
      } else if (strikes === 1) {
        showMessage(
          'Peringatan Keamanan (1/3)',
          'Peringatan Keamanan (1/3): Terdeteksi keluar dari layar ujian! Pelanggaran ke-1 dari maksimal 3. Jika mencapai 3 pelanggaran, Anda akan dikeluarkan otomatis dengan nilai 0.',
          'warning'
        );
      } else if (strikes === 2) {
        showMessage(
          'PERINGATAN TERAKHIR (2/3)!',
          'PERINGATAN TERAKHIR (2/3)! Anda kembali meninggalkan halaman ujian. Satu pelanggaran lagi akan langsung menghentikan ujian Anda dan mencatat nilai 0!',
          'error'
        );
      } else {
        showMessage(
          `Peringatan Keamanan (${strikes}/${effectiveLimit})`,
          `Peringatan Keamanan (${strikes}/${effectiveLimit}): ${reason}. Sisa pelanggaran: ${Math.max(0, effectiveLimit - strikes)} kali.`,
          'warning'
        );
      }
    }
  };

  const handleSecurityViolation = (reason = 'Meninggalkan halaman ujian') => {
    if (isSubmittingRef.current || isBlockedRef.current) return;
    const now = Date.now();
    // Enforce 2500ms cooldown deduplication so a single tab switch does NOT trigger both blur and visibility
    if (now - lastViolationTimeRef.current < 2500) {
      return;
    }
    lastViolationTimeRef.current = now;
    reportViolation(reason);
    if (jadwal?.browser_lockdown !== false) {
      setBlurOverlay(true);
    }
    enforceFullscreen();
  };

  const scheduleSecurityViolation = (reason) => {
    if (isSubmittingRef.current || isBlockedRef.current || gracePeriodTimer.current) return;
    gracePeriodTimer.current = setTimeout(() => {
      gracePeriodTimer.current = null;
      handleSecurityViolation(reason);
    }, 3000);
  };

  const triggerViolationImmediate = (reason) => {
    cancelGracePeriod();
    handleSecurityViolation(reason || 'Meninggalkan halaman ujian');
  };

  const handleVisibilityChange = () => {
    if (document.hidden) {
      scheduleSecurityViolation('Terdeteksi keluar dari layar ujian (visibility hidden)');
    } else {
      if (document.documentElement?.requestFullscreen && !document.fullscreenElement) {
        setBlurOverlay(true);
        enforceFullscreen();
      } else {
        cancelGracePeriod();
      }
    }
  };

  const handleFocusIn = (e) => {
    const target = e.target;
    if (target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable ||
      (target.closest && (target.closest('.ql-editor') || target.closest('input') || target.closest('textarea') || target.closest('select')))
    )) {
      lastKeyboardFocusTimeRef.current = Date.now();
    }
  };

  const handleFocusOut = (e) => {
    const target = e?.target;
    if (target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable ||
      (target.closest && (target.closest('.ql-editor') || target.closest('input') || target.closest('textarea') || target.closest('select')))
    )) {
      lastKeyboardFocusTimeRef.current = Date.now();
    }
  };

  const handleFullscreenChange = () => {
    if (!document.fullscreenElement) {
      if (isVirtualKeyboardActive()) {
        return;
      }
      const currentTolerance = fullscreenToleranceRef.current;
      if (currentTolerance < 2) {
        const nextTolerance = currentTolerance + 1;
        fullscreenToleranceRef.current = nextTolerance;
        setFullscreenToleranceCount(nextTolerance);
        try {
          localStorage.setItem(`nexa_fs_tolerance_${idLog}`, String(nextTolerance));
        } catch (e) {}
        setWarningModalInfo({
          isTolerance: true,
          title: `Peringatan Layar Penuh (Toleransi ${nextTolerance}/2)`,
          reason: 'Terdeteksi keluar dari mode layar penuh (fullscreen exit).',
          toleranceCount: nextTolerance,
          maxTolerance: 2,
          remainingTolerance: 2 - nextTolerance
        });
        setBlurOverlay(true);
      } else {
        setBlurOverlay(true);
        scheduleSecurityViolation('Terdeteksi keluar dari mode layar penuh (fullscreen exit)');
      }
    } else if (document.fullscreenElement) {
      cancelGracePeriod();
      setBlurOverlay(false);
    }
  };

  const handleWindowBlur = () => {
    if (isVirtualKeyboardActive()) {
      return;
    }
    scheduleSecurityViolation('Terdeteksi keluar dari layar ujian (window blur)');
  };

  const handleWindowFocus = () => {
    cancelGracePeriod();
    if (document.documentElement?.requestFullscreen && !document.fullscreenElement) {
      if (!isVirtualKeyboardActive()) {
        setBlurOverlay(true);
        enforceFullscreen();
      }
    }
  };

  const isVirtualKeyboardActive = () => {
    const active = document.activeElement;
    if (active) {
      const tagName = (active.tagName || '').toUpperCase();
      if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') return true;
      if (active.isContentEditable) return true;
      if (active.closest && (active.closest('.ql-editor') || active.closest('input') || active.closest('textarea') || active.closest('select'))) return true;
    }
    if (typeof window !== 'undefined' && window.visualViewport) {
      const vvHeight = window.visualViewport.height;
      const winHeight = window.innerHeight;
      if (winHeight > 0 && (winHeight - vvHeight > 100 || vvHeight / winHeight < 0.85)) {
        return true;
      }
    }
    if (Date.now() - lastKeyboardFocusTimeRef.current < 1200) {
      return true;
    }
    return false;
  };

  const handleResize = () => {
    if (isBlockedRef.current || isSubmittingRef.current) return;
    if (isVirtualKeyboardActive()) return;

    const isLandscape = typeof window !== 'undefined' && window.innerWidth > window.innerHeight;
    const screenHeight = isLandscape
      ? Math.min(window.screen.width, window.screen.height)
      : (window.screen && (window.screen.availHeight || window.screen.height)) || window.innerHeight;

    if (screenHeight > 0) {
      const ratio = window.innerHeight / screenHeight;
      if (ratio < 0.70) {
        scheduleSecurityViolation('Terdeteksi pembagian layar (split-screen mode)');
      }
    }
  };

  const handlePageHide = () => {
    scheduleSecurityViolation('Terdeteksi keluar dari layar ujian (pagehide / aplikasi ditutup)');
  };

  const handleBlockClipboardAndContext = (e) => {
    e.preventDefault();
  };

  const handleBlockShortcuts = (e) => {
    const key = (e.key || '').toUpperCase();
    if (
      e.key === 'F12' ||
      (e.ctrlKey && e.shiftKey && ['I', 'J', 'C'].includes(key)) ||
      (e.ctrlKey && ['U', 'P', 'S', 'C', 'V', 'X'].includes(key))
    ) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const setupAntiCheat = () => {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (document.documentElement && document.documentElement.requestFullscreen) {
      document.addEventListener('fullscreenchange', handleFullscreenChange);
    }
    document.addEventListener('selectstart', handleBlockClipboardAndContext);
    document.addEventListener('contextmenu', handleBlockClipboardAndContext);
    document.addEventListener('copy', handleBlockClipboardAndContext);
    document.addEventListener('cut', handleBlockClipboardAndContext);
    document.addEventListener('paste', handleBlockClipboardAndContext);
    document.addEventListener('keydown', handleBlockShortcuts);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('resize', handleResize);
    window.addEventListener('pagehide', handlePageHide);
    enforceFullscreen();
  };

  const returnToExam = () => {
    cancelGracePeriod();
    setBlurOverlay(false);
    setWarningModalInfo(null);
    enforceFullscreen();
  };

  const enforceFullscreen = () => {
    if (!isBlockedRef.current && document.documentElement && document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => { });
    }
  };

  const handleAnswerChange = (soalId, value, tipe, parentKey = null) => {
    if (timeLeft.total <= 0 || isBlockedRef.current || isSubmittingRef.current) return;
    const normTipe = normalizeTipeSoal(tipe);
    setJawabanSiswa(prev => {
      let newAns = prev;
      if (normTipe === 'PGK') {
        let arr = Array.isArray(prev[soalId]) ? [...prev[soalId]] : [];
        if (arr.includes(value)) arr = arr.filter(item => item !== value);
        else arr.push(value);
        newAns = { ...prev, [soalId]: arr };
      } else if (normTipe === 'JODOH' && parentKey) {
        const currentObj = typeof prev[soalId] === 'object' && !Array.isArray(prev[soalId]) ? { ...prev[soalId] } : {};
        currentObj[parentKey] = value;
        newAns = { ...prev, [soalId]: currentObj };
      } else {
        newAns = { ...prev, [soalId]: value };
      }
      // Offline-First: Save answer to localStorage immediately
      try {
        localStorage.setItem(`nexa_ans_${idLog}`, JSON.stringify(newAns));
      } catch (e) {}
      return newAns;
    });
  };

  const toggleRaguRagu = (soalId) => {
    setRaguRagu(prev => {
      const next = { ...prev, [soalId]: !prev[soalId] };
      try {
        localStorage.setItem(`nexa_ragu_${idLog}`, JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const handleEmergencyOfflineExport = () => {
    try {
      const activeNpsn = user?.npsn || jadwal?.npsn || '';
      const nisnVal = user?.nisn || user?.username || '';
      const bundle = createNexaBundle({
        id_log: idLog,
        id_jadwal: jadwal?.id_jadwal,
        id_siswa: currentUserId,
        nisn: nisnVal,
        nama_siswa: user?.nama || user?.nama_lengkap || '',
        npsn: activeNpsn,
        pelanggaran: violationCount || 0,
        jawaban: jawabanSiswa
      });

      downloadNexaBundle(bundle, `NEXA_JAWABAN_${nisnVal || 'SISWA'}_${idLog}.nexa`);
      showMessage(
        'Berkas Unduhan Siap',
        'Berkas jawaban darurat (.nexa) berhasil diunduh. Simpan berkas ini dan serahkan ke proctor/pengawas ruang jika perangkat Anda tidak dapat terhubung kembali ke jaringan.',
        'success'
      );
    } catch (err) {
      console.error('Offline export error:', err);
      showMessage('Gagal Ekspor', 'Terjadi kesalahan saat mengekspor jawaban offline: ' + err.message, 'error');
    }
  };

  const requestSubmit = () => {
    setIsHonestyPledged(false);
    setConfirmModal({ isOpen: true });
  };

  const executeSubmitExam = async (isAuto = false) => {
    setConfirmModal({ isOpen: false });
    setIsHonestyPledged(false);
    cancelGracePeriod();
    if (isSubmittingRef.current) return;

    if (!isAuto && !navigator.onLine) {
      showMessage('Koneksi Terputus', 'Tidak dapat mengirim jawaban saat offline. Hubungkan kembali perangkat Anda ke internet atau gunakan Ekspor Berkas Jawaban (.nexa).', 'error');
      setOfflineModalOpen(true);
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setIsLoading(true);

    // Anti-200 Peak Connections: stagger simultaneous auto-submissions across a 0-12s window
    if (isAuto) {
      const jitterMs = Math.floor(Math.random() * 12000);
      if (jitterMs > 1000) {
        setAutoSubmitNotice(`Waktu habis — menyinkronkan jawaban dalam antrean (${Math.ceil(jitterMs / 1000)} dtk)...`);
        await new Promise(resolve => setTimeout(resolve, jitterMs));
        setAutoSubmitNotice(null);
      }
    }

    const formattedJawaban = Object.keys(jawabanSiswa).map(key => ({
      id_soal: key,
      jawaban: jawabanSiswa[key]
    }));

    const activeNpsn = user?.npsn || jadwal?.npsn;
    const res = await api('submit_ujian', {
      id_log: idLog,
      id_jadwal: jadwal.id_jadwal,
      id_siswa: currentUserId,
      jawaban: formattedJawaban,
      npsn: activeNpsn
    });

    if (document.fullscreenElement) document.exitFullscreen().catch(() => { });

    if (res.status === 'success') {
      try {
        localStorage.removeItem(`nexa_ans_${idLog}`);
        localStorage.removeItem(`nexa_ragu_${idLog}`);
        localStorage.removeItem(`nexa_soal_cache_${idLog}`);
        sessionStorage.removeItem('nexa_active_exam');
      } catch (e) {}
      showMessage('Ujian Selesai', `Terima kasih! Skor pilihan ganda/objektif Anda: ${res.nilai_auto}. Soal uraian dinilai terpisah oleh guru.`, 'success');
      setTimeout(onFinish, 4000);
    } else {
      setNetworkErrorBanner('Pengiriman ke server gagal. Anda dapat mencoba kirim ulang atau mengekspor berkas .nexa.');
      showMessage('Gagal Mengumpulkan', (res.message || 'Koneksi ke server terputus') + '. Jika masalah jaringan berlanjut, Anda dapat mengekspor berkas jawaban offline.', 'error');
      setIsLoading(false);
      setIsSubmitting(false);
      isSubmittingRef.current = false;
      setOfflineModalOpen(true);
    }
  };

  const renderQuestionInput = (s) => {
    const currentAns = jawabanSiswa[s.id_soal] ?? '';
    const normTipe = normalizeTipeSoal(s.tipe_soal);
    const isTimeExpired = timeLeft.total <= 0;

    switch (normTipe) {
      case 'PG':
      case 'BS': {
        const opsiList = (normTipe === 'BS' && (!Array.isArray(s.opsi) || s.opsi.length === 0))
          ? ['Benar', 'Salah']
          : (Array.isArray(s.opsi) ? s.opsi : (normTipe === 'BS' ? ['Benar', 'Salah'] : []));
        return opsiList.map((op, idx) => {
          const isSelected = normTipe === 'BS'
            ? (
                (currentAns !== null && currentAns !== undefined ? String(currentAns) : '').trim().toLowerCase() === String(op || '').trim().toLowerCase() ||
                (['s', 'false', '0', 'salah'].includes((currentAns !== null && currentAns !== undefined ? String(currentAns) : '').trim().toLowerCase()) && ['s', 'false', '0', 'salah'].includes(String(op || '').trim().toLowerCase())) ||
                (['b', 'true', '1', 'benar'].includes((currentAns !== null && currentAns !== undefined ? String(currentAns) : '').trim().toLowerCase()) && ['b', 'true', '1', 'benar'].includes(String(op || '').trim().toLowerCase()))
              )
            : currentAns === op;
          const letter = String.fromCharCode(65 + idx);
          return (
            <label 
              key={idx} 
              className={`relative flex items-start p-4 rounded-2xl cursor-pointer transition-all border-2 min-h-[52px] ${
                isSelected 
                  ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-sm' 
                  : 'border-slate-100 dark:border-slate-700 hover:border-emerald-500/40 bg-white dark:bg-slate-800'
              }`}
            >
              <div className={`flex items-center justify-center w-6 h-6 rounded-full border-2 mt-0.5 shrink-0 transition-colors ${
                isSelected ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300 dark:border-slate-600'
              }`}>
                {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-white"></div>}
              </div>
              <input 
                type="radio" 
                className="sr-only" 
                name={s.id_soal} 
                value={op} 
                checked={isSelected}
                disabled={isTimeExpired}
                onChange={() => handleAnswerChange(s.id_soal, op, normTipe)} 
              />
              <div className="ml-3 flex-1 min-w-0 flex items-start">
                {normTipe === 'PG' && (
                  <span className={`font-bold mr-2 mt-0.5 ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                    {letter}.
                  </span>
                )}
                <div 
                  className={`${fontClasses.options} leading-relaxed overflow-x-auto custom-scrollbar [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg ${
                    isSelected ? 'text-emerald-900 dark:text-emerald-200 font-medium' : 'text-slate-700 dark:text-slate-200'
                  }`} 
                  dangerouslySetInnerHTML={{ __html: op }}
                />
              </div>
            </label>
          );
        });
      }

      case 'PGK':
        return (s.opsi || []).map((op, idx) => {
          const isChecked = Array.isArray(currentAns) && currentAns.includes(op);
          const letter = String.fromCharCode(65 + idx);
          return (
            <label 
              key={idx} 
              className={`relative flex items-start p-4 rounded-2xl cursor-pointer transition-all border-2 min-h-[52px] ${
                isChecked 
                  ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-sm' 
                  : 'border-slate-100 dark:border-slate-700 hover:border-emerald-500/40 bg-white dark:bg-slate-800'
              }`}
            >
              <div className={`flex items-center justify-center w-6 h-6 rounded-lg border-2 mt-0.5 shrink-0 transition-colors ${
                isChecked ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300 dark:border-slate-600'
              }`}>
                {isChecked && <span className="material-symbols-outlined text-white text-[16px] font-bold">check</span>}
              </div>
              <input 
                type="checkbox" 
                className="sr-only" 
                value={op} 
                checked={isChecked}
                disabled={isTimeExpired}
                onChange={() => handleAnswerChange(s.id_soal, op, normTipe)} 
              />
              <div className="ml-3 flex-1 min-w-0 flex items-start">
                <span className={`font-bold mr-2 mt-0.5 ${isChecked ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                  {letter}.
                </span>
                <div 
                  className={`${fontClasses.options} leading-relaxed overflow-x-auto custom-scrollbar [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg ${
                    isChecked ? 'text-emerald-900 dark:text-emerald-200 font-medium' : 'text-slate-700 dark:text-slate-200'
                  }`} 
                  dangerouslySetInnerHTML={{ __html: op }}
                />
              </div>
            </label>
          );
        });

      case 'JODOH': {
        const premis = s.opsi?.premis || [];
        const respon = s.opsi?.respon || [];
        const ansObj = typeof currentAns === 'object' && !Array.isArray(currentAns) ? currentAns : {};
        return (
          <div className="bg-emerald-50/50 dark:bg-slate-800/80 p-4 sm:p-5 rounded-2xl border border-emerald-200/60 dark:border-slate-700 space-y-3">
            <p className="text-emerald-800 dark:text-emerald-300 font-bold text-xs sm:text-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">link</span>
              <span>Pasangkan setiap pernyataan di kolom kiri dengan pilihan respon yang tepat.</span>
            </p>
            <div className="space-y-2.5">
              {premis.map((p, idx) => p && (
                <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <span
                    className={`flex-1 font-medium ${fontClasses.options} text-slate-800 dark:text-slate-200 leading-relaxed overflow-x-auto custom-scrollbar [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg`}
                    dangerouslySetInnerHTML={{ __html: p }}
                  />
                  <span className="material-symbols-outlined text-slate-400 hidden sm:block text-[18px]">arrow_forward</span>
                  <select 
                    value={ansObj[p] || ''} 
                    disabled={isTimeExpired}
                    onChange={(e) => handleAnswerChange(s.id_soal, e.target.value, normTipe, p)} 
                    className="w-full sm:w-1/2 p-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 min-h-[44px]"
                  >
                    <option value="">Pilih Respon...</option>
                    {respon.map((r, i) => r && <option key={i} value={r}>{String(r).replace(/<[^>]+>/g, '')}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'ISIAN':
      case 'ISIAN_SINGKAT':
        return (
          <input
            type="text"
            placeholder="Ketik jawaban singkat Anda di sini..."
            value={currentAns}
            disabled={isTimeExpired}
            onChange={(e) => handleAnswerChange(s.id_soal, e.target.value, normTipe)}
            className={`w-full p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl ${fontClasses.options} text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all`}
          />
        );

      case 'URAIAN':
        return (
          <textarea 
            rows={8} 
            placeholder="Ketik jawaban uraian Anda di sini..." 
            value={currentAns} 
            disabled={isTimeExpired}
            onChange={(e) => handleAnswerChange(s.id_soal, e.target.value, normTipe)} 
            className={`w-full p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl ${fontClasses.options} text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all leading-relaxed`}
          />
        );

      default: 
        return (
          <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-600 dark:text-rose-400 text-xs font-bold">
            <span className="material-symbols-outlined text-[18px]">warning</span>
            <span>Tipe soal tidak didukung.</span>
          </div>
        );
    }
  };

  const securityModalNode = (
    <>
      {securityModal.isOpen && (
        <div 
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 select-none animate-fade-in"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border-2 border-rose-500 animate-scale-in">
            <div className="bg-rose-600 p-5 text-white font-black text-lg flex items-center gap-3">
              <span className="material-symbols-outlined text-2xl animate-pulse">gpp_bad</span>
              <h2 className="text-base sm:text-lg font-black leading-tight tracking-wide">{securityModal.title}</h2>
            </div>
            <div className="p-6 text-slate-700 dark:text-slate-200 text-sm font-medium leading-relaxed space-y-4">
              <p>{securityModal.message}</p>
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300 font-semibold">
                <span className="material-symbols-outlined text-rose-500 animate-spin text-sm">progress_activity</span>
                <span>Mengalihkan keluar dari sesi ujian dalam 3 detik...</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );

  // Keyboard navigation shortcuts (ArrowLeft, ArrowRight, R for ragu-ragu) outside text inputs
  useEffect(() => {
    const handleExamNavKeys = (e) => {
      if (confirmModal.isOpen || isBlocked || isLoading || isSubmitting || soal.length === 0) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'ArrowRight' && currentIndex < soal.length - 1) {
        e.preventDefault();
        setCurrentIndex(prev => Math.min(soal.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault();
        setCurrentIndex(prev => Math.max(0, prev - 1));
      } else if ((e.key === 'r' || e.key === 'R') && soal[currentIndex]?.id_soal) {
        e.preventDefault();
        toggleRaguRagu(soal[currentIndex].id_soal);
      }
    };
    window.addEventListener('keydown', handleExamNavKeys);
    return () => window.removeEventListener('keydown', handleExamNavKeys);
  }, [currentIndex, soal, confirmModal.isOpen, isBlocked, isLoading, isSubmitting]);

  if (isBlocked) {
    return (
      <div className="min-h-[100dvh] bg-rose-600 flex flex-col items-center justify-center p-6 text-center text-white space-y-4">
        <span className="material-symbols-outlined text-[80px]">block</span>
        <h1 className="text-2xl sm:text-3xl font-black">AKUN DIBLOKIR</h1>
        <p className="text-sm sm:text-base max-w-md">Sistem mendeteksi kecurangan. Hubungi proktor / pengawas ujian untuk membuka akses Anda.</p>
        {securityModalNode}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center">
        <Loader text="Menyiapkan Soal dan Enkripsi Sesi..." />
        {securityModalNode}
      </div>
    );
  }

  const currentS = soal[currentIndex];

  const isQuestionAnswered = (s, ans) => {
    if (ans === undefined || ans === null || ans === '') return false;
    const normTipe = normalizeTipeSoal(s.tipe_soal);
    if (normTipe === 'PGK') return Array.isArray(ans) && ans.length > 0;
    if (normTipe === 'JODOH') {
      if (typeof ans !== 'object' || Array.isArray(ans)) return false;
      const activePremis = (s.opsi?.premis || []).filter(Boolean);
      if (activePremis.length > 0) {
        return activePremis.every(p => ans[p] && String(ans[p]).trim() !== '');
      }
      return Object.keys(ans).length > 0 && Object.values(ans).some(v => v !== '');
    }
    return String(ans).trim() !== '';
  };

  const answeredCount = soal.filter(s => isQuestionAnswered(s, jawabanSiswa[s.id_soal])).length;
  
  const flaggedCount = Object.values(raguRagu).filter(Boolean).length;
  const unansweredCount = soal.length - answeredCount;

  // Filtered Question Indices for Palette
  const filteredQuestionIndices = soal.map((s, idx) => {
    const hasAnswered = isQuestionAnswered(s, jawabanSiswa[s.id_soal]);
    const isFlagged = !!raguRagu[s.id_soal];
    return { s, idx, hasAnswered, isFlagged };
  }).filter(({ hasAnswered, isFlagged }) => {
    if (activeFilter === 'answered') return hasAnswered;
    if (activeFilter === 'flagged') return isFlagged;
    if (activeFilter === 'unanswered') return !hasAnswered;
    return true;
  });

  const renderNavGrid = () => (
    <div className="flex flex-col">
      {/* 4 Status Filter Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl mb-4">
        {[
          { id: 'all', label: 'Semua', count: soal.length },
          { id: 'unanswered', label: 'Belum', count: unansweredCount },
          { id: 'flagged', label: 'Ragu', count: flaggedCount },
          { id: 'answered', label: 'Terjawab', count: answeredCount },
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveFilter(tab.id)}
            className={`py-1.5 px-1 rounded-lg text-[11px] font-bold transition-all flex flex-col items-center justify-center min-h-[44px] ${
              activeFilter === tab.id
                ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <span>{tab.label}</span>
            <span className="text-[10px] font-black opacity-80">{tab.count}</span>
          </button>
        ))}
      </div>

      {/* Grid of Number Buttons (min 44px touch targets) */}
      <div className="grid grid-cols-5 gap-2.5 max-h-[50vh] overflow-y-auto custom-scrollbar p-1">
        {filteredQuestionIndices.map(({ s, idx, hasAnswered, isFlagged }) => {
          let btnStyle = "relative w-11 h-11 rounded-xl font-mono text-xs sm:text-sm font-bold flex items-center justify-center cursor-pointer transition-all min-w-[44px] min-h-[44px] ";
          
          if (currentIndex === idx) {
            btnStyle += "bg-emerald-600 text-white ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-slate-900 shadow-sm";
          } else if (isFlagged) {
            btnStyle += "bg-amber-500 text-white hover:bg-amber-600";
          } else if (hasAnswered) {
            btnStyle += "bg-emerald-500 text-white hover:bg-emerald-600";
          } else {
            btnStyle += "border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 bg-white dark:bg-slate-800";
          }

          return (
            <button 
              key={s.id_soal} 
              type="button"
              onClick={() => { setCurrentIndex(idx); setIsDrawerOpen(false); }} 
              className={btnStyle}
            >
              {idx + 1}
              {isFlagged && hasAnswered && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 border-2 border-white dark:border-slate-800 rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderLegend = () => (
    <div className="mt-auto pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
      <div className="flex items-center gap-2">
        <div className="w-3.5 h-3.5 bg-emerald-500 rounded-md"></div>
        <span>Terjawab ({answeredCount})</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-3.5 h-3.5 bg-amber-500 rounded-md"></div>
        <span>Ragu-ragu ({flaggedCount})</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-3.5 h-3.5 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800"></div>
        <span>Belum Dijawab ({unansweredCount})</span>
      </div>
    </div>
  );

  const currentNarasi = currentS?.id_narasi ? narasiMap[currentS.id_narasi] : null;
  const narasiContent = currentNarasi?.pertanyaan || currentNarasi?.konten || '';
  const narasiTitle = currentNarasi?.judul || 'Narasi Soal / Stimulus Bacaan';

  return (
    <div 
      className={`text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900 h-[100dvh] flex flex-col overflow-hidden select-none transition-colors duration-300 ${!isDarkMode && readingTheme === 'sepia' ? 'exam-theme-sepia' : ''}`} 
      ref={examContainerRef} 
      onClick={enforceFullscreen}
    >
      {/* Anti-Cheat Blur Overlay & Interactive Security Warning Modal */}
      {blurOverlay && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[150] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 max-w-md text-center shadow-2xl border border-rose-500/20 animate-fade-in-up">
            <div className="w-16 h-16 bg-rose-50 dark:bg-rose-950/40 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-[36px]">gavel</span>
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
              {!document.fullscreenElement && violationCount === 0 && (!warningModalInfo || (warningModalInfo.isTolerance && warningModalInfo.toleranceCount === 0))
                ? 'Mode Layar Penuh Wajib'
                : warningModalInfo?.title || 'Peringatan Keamanan!'}
            </h2>
            <div className="text-slate-500 dark:text-slate-400 mb-6 text-xs sm:text-sm leading-relaxed space-y-2">
              {warningModalInfo?.isTolerance ? (
                <>
                  <p className="font-semibold text-amber-600 dark:text-amber-400">
                    {warningModalInfo.reason}
                  </p>
                  <p>
                    Anda keluar dari mode layar penuh. Harap segera kembali ke mode layar penuh.
                  </p>
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 text-amber-800 dark:text-amber-300 font-bold text-xs">
                    Kesempatan toleransi tersisa: {warningModalInfo.remainingTolerance} dari {warningModalInfo.maxTolerance} kali.
                  </div>
                </>
              ) : warningModalInfo?.strikes > 0 ? (
                <>
                  <p className="font-semibold text-rose-600 dark:text-rose-400">
                    Alasan: {warningModalInfo.reason}
                  </p>
                  <p>
                    Pelanggaran ke-{warningModalInfo.strikes} dari batas maksimal {warningModalInfo.maxStrikes}.
                  </p>
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 text-rose-800 dark:text-rose-300 font-bold text-xs">
                    Sisa pelanggaran yang ditoleransi: {warningModalInfo.remainingStrikes} kali.
                  </div>
                </>
              ) : (
                <p>
                  {!document.fullscreenElement && violationCount === 0
                    ? 'Ujian ini memerlukan mode layar penuh. Klik tombol di bawah untuk masuk ke mode layar penuh.'
                    : 'Anda terdeteksi keluar dari layar penuh, berganti tab, atau membuka jendela aplikasi lain. Tetap berada di halaman ujian hingga selesai.'}
                </p>
              )}
            </div>
            <button 
              onClick={returnToExam} 
              className="w-full py-3 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors min-h-[44px]"
            >
              {!document.fullscreenElement && violationCount === 0 && !warningModalInfo ? 'Klik untuk Masuk Mode Layar Penuh Ujian' : 'Kembali ke Ujian'}
            </button>
          </div>
        </div>
      )}

      {/* Offline or Network Warning Status Banner (Friendly, No Unfair Violation Penalty) */}
      {(isOffline || networkErrorBanner) && (
        <div className="bg-amber-500 text-white px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2 z-[60] shadow-sm">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">wifi_off</span>
            <span>{isOffline ? 'Koneksi internet terputus. Jawaban aman tersimpan lokal di perangkat.' : networkErrorBanner}</span>
          </div>
          <button
            type="button"
            onClick={handleEmergencyOfflineExport}
            className="px-2.5 py-1 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
            title="Ekspor berkas jawaban darurat (.nexa)"
          >
            <span className="material-symbols-outlined text-[15px]">download_for_offline</span>
            <span>Ekspor Berkas Jawaban (.nexa)</span>
          </button>
        </div>
      )}

      {/* Top HUD Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 z-50 flex items-center justify-between px-4 sm:px-6 shadow-sm transition-colors duration-300">
        {/* Left: Subject & Student Info */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <span className="material-symbols-outlined text-[20px]">school</span>
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 truncate max-w-[130px] sm:max-w-xs">
                {jadwal.nama_mapel || jadwal.nama_ujian}
              </span>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {jadwal.nama_kelas || user.kelas || 'CBT'}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[130px] sm:max-w-xs">
              {user.nama_lengkap}
            </span>
          </div>
        </div>

        {/* Center: Completion Counter & Progress Bar (Desktop) */}
        <div className="hidden md:flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>Kemajuan:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">{answeredCount}</span>
            <span className="text-slate-400">/</span>
            <span>{soal.length}</span>
          </div>
          <div className="w-24 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div 
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${soal.length > 0 ? (answeredCount / soal.length) * 100 : 0}%` }}
            />
          </div>
        </div>

        {/* Right: Calm Timer, Font Size Controls & Action Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border font-mono font-bold text-xs sm:text-sm tracking-wider transition-colors ${
            timeLeft.total < 60000 
              ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800'
              : timeLeft.total < 300000 
              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
          }`}>
            <span className="material-symbols-outlined text-[16px] text-slate-400 dark:text-slate-500">timer</span>
            <span>{String(timeLeft.hours).padStart(2, '0')}:{String(timeLeft.minutes).padStart(2, '0')}:{String(timeLeft.seconds).padStart(2, '0')}</span>
          </div>

          {/* Question Font Size Modifier (A- / A / A+) */}
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 p-0.5">
            <button
              type="button"
              onClick={() => handleSetFontSize('small')}
              className={`px-2 py-1 rounded-lg text-xs font-bold transition-all min-h-[32px] sm:min-h-[36px] flex items-center justify-center ${
                fontSize === 'small' || fontSize === 'sm'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Ukuran teks kecil (A-)"
              aria-label="Ukuran teks kecil"
              aria-pressed={fontSize === 'small' || fontSize === 'sm'}
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => handleSetFontSize('normal')}
              className={`px-2 py-1 rounded-lg text-xs font-bold transition-all min-h-[32px] sm:min-h-[36px] flex items-center justify-center ${
                fontSize === 'normal' || fontSize === 'base'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Ukuran teks normal (A)"
              aria-label="Ukuran teks normal"
              aria-pressed={fontSize === 'normal' || fontSize === 'base'}
            >
              A
            </button>
            <button
              type="button"
              onClick={() => handleSetFontSize('large')}
              className={`px-2 py-1 rounded-lg text-xs font-bold transition-all min-h-[32px] sm:min-h-[36px] flex items-center justify-center ${
                fontSize === 'large' || fontSize === 'lg'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Ukuran teks besar (A+)"
              aria-label="Ukuran teks besar"
              aria-pressed={fontSize === 'large' || fontSize === 'lg'}
            >
              A+
            </button>
          </div>

          {/* Calm local autosave indicator */}
          <span
            className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 text-[11px] font-semibold"
            title="Jawaban disimpan otomatis di perangkat Anda secara lokal"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Tersimpan lokal</span>
          </span>

          {/* Sepia Reading Mode Toggle (active in light mode) */}
          {!isDarkMode && (
            <button
              type="button"
              onClick={toggleSepiaTheme}
              className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors min-w-[44px] min-h-[44px] ${
                readingTheme === 'sepia'
                  ? 'border-amber-400 bg-amber-100/90 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
              title={readingTheme === 'sepia' ? 'Matikan Mode Baca Sepia' : 'Aktifkan Mode Baca Sepia (Nyaman Mata)'}
              aria-pressed={readingTheme === 'sepia'}
            >
              <span className="material-symbols-outlined text-[18px]">menu_book</span>
            </button>
          )}

          {setIsDarkMode && (
            <button
              type="button"
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors min-w-[44px] min-h-[44px]"
              title="Ganti Tema"
            >
              <span className="material-symbols-outlined text-[18px]">{isDarkMode ? 'light_mode' : 'dark_mode'}</span>
            </button>
          )}
        </div>

        {/* Slim Linear Progress Line at bottom border */}
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-slate-100 dark:bg-slate-800">
          <div 
            className="h-full bg-emerald-500 transition-all duration-300 ease-out" 
            style={{ width: `${soal.length > 0 ? (answeredCount / soal.length) * 100 : 0}%` }}
          />
        </div>
      </header>

      <div className="flex flex-1 pt-16 h-full">
        {/* Desktop Right Sidebar Palette */}
        <aside className="hidden lg:flex fixed right-0 top-16 w-80 h-[calc(100vh-64px)] border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex-col p-5 overflow-y-auto custom-scrollbar z-30 transition-colors duration-300">
          <div className="mb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white">Navigasi Soal</h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Pilih nomor soal untuk melompat</p>
            {violationCount > 0 && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-2 font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">warning</span>
                <span>Pelanggaran: {violationCount} / {maxStrikes}</span>
              </p>
            )}
          </div>
          {renderNavGrid()}
          {renderLegend()}
        </aside>

        {/* Mobile Slide-up / Bottom Sheet Drawer */}
        <div className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-300 ${isDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsDrawerOpen(false)} />
          <div className={`absolute bottom-0 w-full bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl p-5 pb-8 transition-transform duration-300 ${isDrawerOpen ? 'translate-y-0' : 'translate-y-full'}`}>
            <div className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-4" />
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-bold text-base text-slate-800 dark:text-white">Navigasi Soal</h2>
              <button onClick={() => setIsDrawerOpen(false)} className="text-slate-500 p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 min-w-[44px] min-h-[44px] flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            {renderNavGrid()}
            {renderLegend()}
          </div>
        </div>

        {/* Main Exam Canvas */}
        <main className="flex-1 lg:mr-80 flex flex-col bg-slate-50 dark:bg-slate-900 relative overflow-y-auto pb-28 pt-4 transition-colors duration-300">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4">
            {autoSubmitNotice && (
              <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs sm:text-sm font-semibold flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                <span>{autoSubmitNotice}</span>
              </div>
            )}
            {currentS ? (
              <div className={currentNarasi ? 'flex flex-col lg:flex-row gap-6 items-start' : 'max-w-4xl mx-auto w-full'}>
                {/* Stimulus / Narasi Soal Panel (Desktop Side-by-Side vs Mobile Collapsible) */}
                {currentNarasi && (
                  <div className="exam-surface-card w-full lg:w-1/2 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 p-5 sm:p-6 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-700/60">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                          <span className="material-symbols-outlined text-[18px]">menu_book</span>
                        </div>
                        <div>
                          <h3 className="font-bold text-sm sm:text-base text-slate-800 dark:text-slate-100">{narasiTitle}</h3>
                          <span className="text-[11px] text-slate-400">Stimulus Teks Literasi</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsStimulusExpanded(prev => !prev)}
                        className="lg:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 min-h-[36px]"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {isStimulusExpanded ? 'expand_less' : 'expand_more'}
                        </span>
                        <span>{isStimulusExpanded ? 'Sembunyikan' : 'Baca Teks'}</span>
                      </button>
                    </div>

                    <div id="narasi-soal" className={`${isStimulusExpanded ? 'block' : 'hidden lg:block'} max-h-[40vh] lg:max-h-[calc(100vh-250px)] overflow-y-auto custom-scrollbar pr-2 text-slate-700 dark:text-slate-200 leading-relaxed max-w-[70ch] ${fontClasses.stimulus} select-none [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-3`}>
                      <div dangerouslySetInnerHTML={{ __html: narasiContent }} />
                    </div>
                  </div>
                )}

                {/* Question Prompt and Options Card */}
                <div className={`exam-surface-card w-full ${currentNarasi ? 'lg:w-1/2' : ''} bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-7 border border-slate-200/80 dark:border-slate-700/80 shadow-sm animate-fade-in-up`}>
                  <div className="flex justify-between items-center pb-4 mb-5 border-b border-slate-100 dark:border-slate-700/60">
                    <div className="flex items-center gap-3">
                      <div className="bg-emerald-600 text-white w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg shadow-sm">
                        {currentIndex + 1}
                      </div>
                      <div>
                        <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                          Soal {currentIndex + 1} dari {soal.length}
                        </span>
                        <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
                          {currentS.tipe_soal} {currentS.bobot ? `• ${currentS.bobot} Poin` : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div 
                    id="pertanyaan-soal"
                    className={`font-medium text-slate-800 dark:text-slate-100 ${fontClasses.question} leading-relaxed mb-6 whitespace-pre-wrap overflow-x-auto custom-scrollbar [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-3 select-none`} 
                    dangerouslySetInnerHTML={{ __html: currentS.pertanyaan }} 
                  />

                  {currentS.gambar && (
                    <div className="my-4 flex justify-center">
                      <img
                        src={currentS.gambar}
                        alt="Gambar Soal"
                        className="max-h-72 sm:max-h-96 w-auto object-contain rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs"
                        loading="lazy"
                      />
                    </div>
                  )}

                  <div className="space-y-3">
                    {renderQuestionInput(currentS)}
                  </div>
                </div>
              </div>
            ) : fetchError ? (
              <div className="text-center py-20 space-y-4 max-w-md mx-auto">
                <p className="text-rose-600 dark:text-rose-400 font-bold text-base">{fetchError}</p>
                <button
                  type="button"
                  onClick={fetchSoal}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm transition-colors min-h-[44px]"
                >
                  Muat Ulang Soal
                </button>
              </div>
            ) : (
              <div className="text-center text-slate-400 py-20 font-bold text-lg">Tidak ada soal yang tersedia.</div>
            )}
          </div>

          {/* Sticky Bottom Navigation Bar */}
          {currentS && (
            <div className="fixed bottom-0 left-0 right-0 lg:right-80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2.5 sm:px-4 py-2 sm:py-3 z-40 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-colors duration-300">
              <div className="max-w-7xl mx-auto flex flex-col gap-2">
                {/* Critical Countdown Warning Banner */}
                {timeLeft.total > 0 && timeLeft.total <= 300000 && (
                  <div className={`py-1.5 px-3 rounded-xl flex items-center justify-center gap-2 text-center text-xs font-bold transition-all shadow-sm ${
                    timeLeft.total <= 60000
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-amber-500 text-slate-950'
                  }`}>
                    <span className="material-symbols-outlined text-[18px]">
                      {timeLeft.total <= 60000 ? 'error' : 'warning'}
                    </span>
                    <span>
                      {timeLeft.total <= 60000
                        ? 'Waktu Kritis: Sisa waktu ujian kurang dari 1 menit! Ujian akan segera dikumpulkan secara otomatis.'
                        : 'Peringatan Waktu: Sisa waktu ujian kurang dari 5 menit! Periksa kembali jawaban Anda.'}
                    </span>
                  </div>
                )}

                {/* Mobile 4-Column Balanced Grid Navigation (< 640px) */}
                <div className="sm:hidden grid grid-cols-4 gap-1.5 w-full">
                  {/* Col 1: Sebelumnya */}
                  <button
                    type="button"
                    onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
                    disabled={currentIndex === 0}
                    className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-600 dark:hover:border-emerald-500 dark:hover:text-emerald-400 flex flex-col items-center justify-center text-[10px] sm:text-xs font-semibold py-1.5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label="Soal Sebelumnya"
                  >
                    <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                    <span>Prev</span>
                  </button>

                  {/* Col 2: Ragu-ragu */}
                  <button
                    type="button"
                    onClick={() => toggleRaguRagu(currentS.id_soal)}
                    className={`relative min-h-[44px] rounded-xl border-2 flex flex-col items-center justify-center text-[10px] sm:text-xs font-semibold py-1.5 transition-colors ${
                      raguRagu[currentS.id_soal]
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:border-amber-400 hover:text-amber-600'
                    }`}
                    aria-label="Tandai Ragu-ragu"
                  >
                    <span className="material-symbols-outlined text-[18px]">help</span>
                    <span>Ragu</span>
                  </button>

                  {/* Col 3: Daftar Soal / Palet */}
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(true)}
                    className="relative min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex flex-col items-center justify-center text-[10px] sm:text-xs font-semibold py-1.5 transition-colors"
                    aria-label="Buka Palet Soal"
                  >
                    <span className="material-symbols-outlined text-[18px]">grid_view</span>
                    <span>Palet</span>
                  </button>

                  {/* Col 4: Lanjut / Selesai */}
                  {currentIndex < soal.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIndex(currentIndex + 1)}
                      className="relative min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white flex flex-col items-center justify-center text-[10px] sm:text-xs font-semibold py-1.5 shadow-sm transition-all"
                      aria-label="Soal Berikutnya"
                    >
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                      <span>Next</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={requestSubmit}
                      className="relative min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white flex flex-col items-center justify-center text-[10px] sm:text-xs font-semibold py-1.5 shadow-sm hover:shadow transition-all"
                      aria-label="Kumpulkan Ujian"
                    >
                      <span className="material-symbols-outlined text-[18px]">check_circle</span>
                      <span>Selesai</span>
                    </button>
                  )}
                </div>

                {/* Desktop Spacious Navigation (>= 640px) */}
                <div className="hidden sm:flex items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-2">
                    <button 
                      type="button"
                      onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))} 
                      disabled={currentIndex === 0} 
                      className="h-11 px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-600 dark:hover:border-emerald-500 dark:hover:text-emerald-400 bg-white dark:bg-slate-800 font-bold text-sm flex items-center gap-1.5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed min-h-[44px]"
                    >
                      <span className="material-symbols-outlined text-[20px]">chevron_left</span>
                      <span>Sebelumnya</span>
                    </button>

                    <button 
                      type="button"
                      onClick={() => setIsDrawerOpen(true)} 
                      className="lg:hidden h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 border border-slate-200 dark:border-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors min-h-[44px]"
                    >
                      <span className="material-symbols-outlined text-[18px]">grid_view</span>
                      <span>Daftar Soal</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      type="button"
                      onClick={() => toggleRaguRagu(currentS.id_soal)} 
                      className={`h-11 px-4 rounded-xl border-2 font-bold text-sm flex items-center gap-1.5 transition-colors min-h-[44px] ${
                        raguRagu[currentS.id_soal] 
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400' 
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 hover:border-amber-400 hover:text-amber-600'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {raguRagu[currentS.id_soal] ? 'check_box' : 'check_box_outline_blank'}
                      </span>
                      <span>Ragu-ragu</span>
                    </button>

                    {currentIndex < soal.length - 1 ? (
                      <button 
                        type="button"
                        onClick={() => setCurrentIndex(currentIndex + 1)} 
                        className="h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-sm flex items-center gap-1.5 shadow-sm transition-all min-h-[44px]"
                      >
                        <span>Lanjut</span>
                        <span className="material-symbols-outlined text-[20px]">chevron_right</span>
                      </button>
                    ) : (
                      <button 
                        type="button"
                        onClick={requestSubmit} 
                        className="h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-sm flex items-center gap-1.5 shadow-sm hover:shadow transition-all min-h-[44px]"
                      >
                        <span className="material-symbols-outlined text-[18px]">task_alt</span>
                        <span>Kumpulkan Ujian</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Safe Submission Review Modal */}
      <Modal
        isOpen={confirmModal.isOpen}
        title="Ikhtisar & Konfirmasi Pengumpulan"
        type="info"
        onClose={() => {
          setIsHonestyPledged(false);
          setConfirmModal({ isOpen: false });
        }}
      >
        <div className="space-y-4 pt-1">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Periksa kembali ringkasan status jawaban Anda sebelum menyelesaikan sesi ujian:
          </p>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-center">
              <span className="block text-xl font-black text-emerald-600 dark:text-emerald-400">{answeredCount}</span>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">Terjawab</span>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-center">
              <span className="block text-xl font-black text-amber-600 dark:text-amber-400">{flaggedCount}</span>
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300">Ragu-ragu</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 text-center">
              <span className={`block text-xl font-black ${unansweredCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'}`}>
                {unansweredCount}
              </span>
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Belum</span>
            </div>
          </div>

          {unansweredCount > 0 || flaggedCount > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-200">
                <span className="material-symbols-outlined text-amber-500 text-[18px] shrink-0 mt-0.5">warning</span>
                <span className="leading-relaxed">
                  Masih ada <strong>{unansweredCount} soal belum dijawab</strong> dan <strong>{flaggedCount} soal ragu-ragu</strong>. Klik nomor di bawah untuk melompat langsung:
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto custom-scrollbar p-1">
                {soal.map((sItem, sIdx) => {
                  const isFlagged = Boolean(raguRagu[sItem.id_soal]);
                  const ansVal = jawabanSiswa[sItem.id_soal];
                  const isUnanswered = ansVal === undefined || ansVal === null || ansVal === '' || (Array.isArray(ansVal) && ansVal.length === 0) || (typeof ansVal === 'object' && !Array.isArray(ansVal) && Object.keys(ansVal).length === 0);
                  if (!isFlagged && !isUnanswered) return null;
                  return (
                    <button
                      key={sItem.id_soal || sIdx}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(sIdx);
                        setConfirmModal({ isOpen: false });
                        setIsHonestyPledged(false);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors min-h-[32px] ${
                        isFlagged
                          ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 hover:bg-amber-200'
                          : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
                      }`}
                      title={isFlagged ? `Soal #${sIdx + 1} (Ragu-ragu)` : `Soal #${sIdx + 1} (Belum dijawab)`}
                    >
                      #{sIdx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-200">
              <span className="material-symbols-outlined text-emerald-500 text-[18px] shrink-0 mt-0.5">check_circle</span>
              <span className="leading-relaxed">Semua {soal.length} soal telah selesai dijawab dengan lengkap!</span>
            </div>
          )}

          {/* Native Honesty Confirmation Checkbox (Requirement R2 / F4) */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/80 mt-2">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                id="checkbox-kejujuran"
                checked={isHonestyPledged}
                onChange={(e) => setIsHonestyPledged(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                Saya menyatakan dengan sungguh-sungguh bahwa saya telah mengerjakan ujian ini secara <strong>jujur, mandiri</strong>, dan tanpa bantuan pihak lain atau kecurangan dalam bentuk apa pun.
              </span>
            </label>
          </div>

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={() => {
                setIsHonestyPledged(false);
                setConfirmModal({ isOpen: false });
              }}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm hover:bg-slate-50 transition-colors min-h-[44px]"
            >
              Periksa Kembali
            </button>
            <button
              type="button"
              disabled={!isHonestyPledged}
              onClick={() => executeSubmitExam(false)}
              className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm shadow-sm transition-all min-h-[44px] ${
                isHonestyPledged
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer active:scale-[0.98]'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
              }`}
            >
              Ya, Kumpulkan
            </button>
          </div>

          {/* Emergency Offline Export Action (.nexa) */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <button
              type="button"
              onClick={handleEmergencyOfflineExport}
              className="w-full py-2 px-3 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px]"
              title="Ekspor berkas jawaban terenkripsi (.nexa) jika internet padam"
            >
              <span className="material-symbols-outlined text-[17px]">download_for_offline</span>
              <span>Ekspor Berkas Jawaban (.nexa)</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Emergency Offline Outage Modal */}
      <Modal
        isOpen={offlineModalOpen}
        title="Mode Darurat: Pengumpulan Offline (.nexa)"
        type="warning"
        onClose={() => setOfflineModalOpen(false)}
      >
        <div className="space-y-4 pt-1">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Koneksi ke server tidak tersedia saat ini. Seluruh jawaban Anda tetap aman tersimpan di perangkat ini. Anda dapat mengunduh berkas jawaban terenkripsi <code>.nexa</code> untuk diserahkan ke proctor/pengawas ruang.
          </p>

          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-200 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-amber-600">info</span>
              <span>Langkah Penyerahan Offline:</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              1. Klik tombol di bawah untuk mengunduh berkas <code>.nexa</code>.<br />
              2. Simpan berkas dan serahkan ke pengawas/proctor ruang ujian.<br />
              3. Pengawas akan mengimpor berkas ke sistem untuk dinilai secara otomatis.
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={handleEmergencyOfflineExport}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors min-h-[44px]"
            >
              <span className="material-symbols-outlined text-[18px]">download_for_offline</span>
              <span>Ekspor Berkas Jawaban (.nexa)</span>
            </button>
            <button
              type="button"
              onClick={() => setOfflineModalOpen(false)}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-50 transition-colors min-h-[40px]"
            >
              Tutup & Coba Lagi Nanti
            </button>
          </div>
        </div>
      </Modal>

      {/* Unclosable Security Danger Modal (Strike 3) */}
      {securityModalNode}
    </div>
  );
};

export default ExamRoom;
