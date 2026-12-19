/**
 * NEXA CBT Seasonal & SKB 3 Menteri Theme Engine (100% Client-Side)
 *
 * Zero Supabase Footprint Guarantee:
 * - 0 bytes Database storage
 * - 0 KB Supabase Storage / Bandwidth egress
 * - 0 API calls / 0 server CPU & RAM
 * - Deterministic O(1) WIB (Asia/Jakarta) date resolution
 *
 * Covers official SKB 3 Menteri (2026 & 2027) National Holidays & Joint Leave
 * plus major Indonesian National & Education Commemorations.
 *
 * Preview override via URL query param: ?seasonal=<id> or ?seasonal=none
 */

export const SEASONAL_THEMES = {
  tahun_baru: {
    id: 'tahun_baru',
    category: 'skb',
    priority: 20,
    label: 'Tahun Baru Masehi',
    greeting: 'Selamat Tahun Baru',
    subtitle: 'Semangat baru untuk belajar, berkarya, dan berprestasi.',
    motifId: 'firework',
    accentLight: '#1d4ed8',
    accentDark: '#60a5fa',
    secondaryLight: '#b45309',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(29, 78, 216, 0.06)',
    surfaceTintDark: 'rgba(96, 165, 250, 0.10)',
    borderLight: 'rgba(29, 78, 216, 0.22)',
    borderDark: 'rgba(96, 165, 250, 0.28)',
  },
  isra_mikraj: {
    id: 'isra_mikraj',
    category: 'skb',
    priority: 20,
    label: 'Isra Mikraj Nabi Muhammad SAW',
    greeting: 'Memperingati Isra Mikraj Nabi Muhammad SAW',
    subtitle: 'Meneladani keteguhan iman, ilmu, dan akhlak mulia.',
    motifId: 'crescent_dome',
    accentLight: '#0f766e',
    accentDark: '#2dd4bf',
    secondaryLight: '#b45309',
    secondaryDark: '#f59e0b',
    surfaceTintLight: 'rgba(15, 118, 110, 0.06)',
    surfaceTintDark: 'rgba(45, 212, 191, 0.10)',
    borderLight: 'rgba(15, 118, 110, 0.22)',
    borderDark: 'rgba(45, 212, 191, 0.28)',
  },
  imlek: {
    id: 'imlek',
    category: 'skb',
    priority: 20,
    label: 'Tahun Baru Imlek',
    greeting: 'Selamat Tahun Baru Imlek',
    subtitle: 'Semoga membawa kedamaian, kesehatan, dan keberkahan bagi semua.',
    motifId: 'lantern',
    accentLight: '#b91c1c',
    accentDark: '#f87171',
    secondaryLight: '#b45309',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(185, 28, 28, 0.06)',
    surfaceTintDark: 'rgba(248, 113, 113, 0.10)',
    borderLight: 'rgba(185, 28, 28, 0.22)',
    borderDark: 'rgba(248, 113, 113, 0.28)',
  },
  nyepi: {
    id: 'nyepi',
    category: 'skb',
    priority: 20,
    label: 'Hari Suci Nyepi',
    greeting: 'Selamat Hari Suci Nyepi',
    subtitle: 'Dalam hening kita temukan kejernihan pikiran dan harmoni.',
    motifId: 'surya',
    accentLight: '#c2410c',
    accentDark: '#fb923c',
    secondaryLight: '#92400e',
    secondaryDark: '#fcd34d',
    surfaceTintLight: 'rgba(194, 65, 12, 0.06)',
    surfaceTintDark: 'rgba(251, 146, 60, 0.10)',
    borderLight: 'rgba(194, 65, 12, 0.22)',
    borderDark: 'rgba(251, 146, 60, 0.28)',
  },
  idul_fitri: {
    id: 'idul_fitri',
    category: 'skb',
    priority: 22,
    label: 'Hari Raya Idul Fitri',
    greeting: 'Selamat Hari Raya Idul Fitri',
    subtitle: 'Mohon maaf lahir dan batin. Semoga kebahagiaan menyertai keluarga besar sekolah.',
    motifId: 'ketupat',
    accentLight: '#047857',
    accentDark: '#34d399',
    secondaryLight: '#b45309',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(4, 120, 87, 0.07)',
    surfaceTintDark: 'rgba(52, 211, 153, 0.10)',
    borderLight: 'rgba(4, 120, 87, 0.24)',
    borderDark: 'rgba(52, 211, 153, 0.28)',
  },
  paskah: {
    id: 'paskah',
    category: 'skb',
    priority: 20,
    label: 'Wafat & Paskah Yesus Kristus',
    greeting: 'Selamat Hari Raya Paskah',
    subtitle: 'Semoga damai, harapan, dan semangat pembaruan selalu menyertai.',
    motifId: 'dawn_olive',
    accentLight: '#4d7c0f',
    accentDark: '#a3e635',
    secondaryLight: '#a16207',
    secondaryDark: '#facc15',
    surfaceTintLight: 'rgba(77, 124, 15, 0.06)',
    surfaceTintDark: 'rgba(163, 230, 53, 0.09)',
    borderLight: 'rgba(77, 124, 15, 0.22)',
    borderDark: 'rgba(163, 230, 53, 0.26)',
  },
  kartini: {
    id: 'kartini',
    category: 'nasional',
    priority: 10,
    label: 'Hari Kartini',
    greeting: 'Selamat Hari Kartini',
    subtitle: 'Habis gelap terbitlah terang — terus nyalakan semangat belajar.',
    motifId: 'batik_kawung',
    accentLight: '#9a3412',
    accentDark: '#fb923c',
    secondaryLight: '#a16207',
    secondaryDark: '#fcd34d',
    surfaceTintLight: 'rgba(154, 52, 18, 0.06)',
    surfaceTintDark: 'rgba(251, 146, 60, 0.10)',
    borderLight: 'rgba(154, 52, 18, 0.22)',
    borderDark: 'rgba(251, 146, 60, 0.28)',
  },
  hari_buruh: {
    id: 'hari_buruh',
    category: 'skb',
    priority: 20,
    label: 'Hari Buruh Internasional',
    greeting: 'Selamat Hari Buruh Internasional',
    subtitle: 'Menghargai dedikasi dan kerja keras seluruh penggerak pendidikan.',
    motifId: 'gear_ribbon',
    accentLight: '#0369a1',
    accentDark: '#38bdf8',
    secondaryLight: '#b45309',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(3, 105, 161, 0.06)',
    surfaceTintDark: 'rgba(56, 189, 248, 0.10)',
    borderLight: 'rgba(3, 105, 161, 0.22)',
    borderDark: 'rgba(56, 189, 248, 0.28)',
  },
  hardiknas: {
    id: 'hardiknas',
    category: 'nasional',
    priority: 15,
    label: 'Hari Pendidikan Nasional',
    greeting: 'Selamat Hari Pendidikan Nasional',
    subtitle: 'Ing ngarsa sung tulada, ing madya mangun karsa, tut wuri handayani.',
    motifId: 'book_rays',
    accentLight: '#1d4ed8',
    accentDark: '#60a5fa',
    secondaryLight: '#b45309',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(29, 78, 216, 0.06)',
    surfaceTintDark: 'rgba(96, 165, 250, 0.10)',
    borderLight: 'rgba(29, 78, 216, 0.22)',
    borderDark: 'rgba(96, 165, 250, 0.28)',
  },
  kenaikan: {
    id: 'kenaikan',
    category: 'skb',
    priority: 20,
    label: 'Kenaikan Yesus Kristus',
    greeting: 'Memperingati Kenaikan Yesus Kristus',
    subtitle: 'Semoga kedamaian dan kebijaksanaan senantiasa menyertai langkah kita.',
    motifId: 'dawn_olive',
    accentLight: '#0284c7',
    accentDark: '#38bdf8',
    secondaryLight: '#b45309',
    secondaryDark: '#fcd34d',
    surfaceTintLight: 'rgba(2, 132, 199, 0.06)',
    surfaceTintDark: 'rgba(56, 189, 248, 0.10)',
    borderLight: 'rgba(2, 132, 199, 0.22)',
    borderDark: 'rgba(56, 189, 248, 0.28)',
  },
  harkitnas: {
    id: 'harkitnas',
    category: 'nasional',
    priority: 10,
    label: 'Hari Kebangkitan Nasional',
    greeting: 'Selamat Hari Kebangkitan Nasional',
    subtitle: 'Bangkit bersama membangun generasi cerdas dan berintegritas.',
    motifId: 'star_shield',
    accentLight: '#b91c1c',
    accentDark: '#f87171',
    secondaryLight: '#b45309',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(185, 28, 28, 0.06)',
    surfaceTintDark: 'rgba(248, 113, 113, 0.10)',
    borderLight: 'rgba(185, 28, 28, 0.22)',
    borderDark: 'rgba(248, 113, 113, 0.28)',
  },
  idul_adha: {
    id: 'idul_adha',
    category: 'skb',
    priority: 20,
    label: 'Hari Raya Idul Adha',
    greeting: 'Selamat Hari Raya Idul Adha',
    subtitle: 'Menumbuhkan semangat keikhlasan, kepedulian, dan berbagi sesama.',
    motifId: 'crescent_dome',
    accentLight: '#047857',
    accentDark: '#34d399',
    secondaryLight: '#a16207',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(4, 120, 87, 0.07)',
    surfaceTintDark: 'rgba(52, 211, 153, 0.10)',
    borderLight: 'rgba(4, 120, 87, 0.24)',
    borderDark: 'rgba(52, 211, 153, 0.28)',
  },
  waisak: {
    id: 'waisak',
    category: 'skb',
    priority: 20,
    label: 'Hari Raya Waisak',
    greeting: 'Selamat Hari Raya Waisak',
    subtitle: 'Semoga semua makhluk berbahagia dalam kedamaian dan kebijaksanaan.',
    motifId: 'lotus',
    accentLight: '#b45309',
    accentDark: '#fbbf24',
    secondaryLight: '#0f766e',
    secondaryDark: '#2dd4bf',
    surfaceTintLight: 'rgba(180, 83, 9, 0.06)',
    surfaceTintDark: 'rgba(251, 191, 36, 0.10)',
    borderLight: 'rgba(180, 83, 9, 0.22)',
    borderDark: 'rgba(251, 191, 36, 0.28)',
  },
  pancasila: {
    id: 'pancasila',
    category: 'skb',
    priority: 20,
    label: 'Hari Lahir Pancasila',
    greeting: 'Selamat Hari Lahir Pancasila',
    subtitle: 'Gotong royong merawat kebinekaan dan karakter pelajar Indonesia.',
    motifId: 'star_shield',
    accentLight: '#b91c1c',
    accentDark: '#f87171',
    secondaryLight: '#b45309',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(185, 28, 28, 0.06)',
    surfaceTintDark: 'rgba(248, 113, 113, 0.10)',
    borderLight: 'rgba(185, 28, 28, 0.22)',
    borderDark: 'rgba(248, 113, 113, 0.28)',
  },
  tahun_baru_islam: {
    id: 'tahun_baru_islam',
    category: 'skb',
    priority: 20,
    label: 'Tahun Baru Islam 1 Muharam',
    greeting: 'Selamat Tahun Baru Islam 1 Muharam',
    subtitle: 'Menyambut lembaran baru dengan tekad kebaikan dan prestasi.',
    motifId: 'crescent_dome',
    accentLight: '#0e7490',
    accentDark: '#22d3ee',
    secondaryLight: '#b45309',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(14, 116, 144, 0.06)',
    surfaceTintDark: 'rgba(34, 211, 238, 0.10)',
    borderLight: 'rgba(14, 116, 144, 0.22)',
    borderDark: 'rgba(34, 211, 238, 0.28)',
  },
  kemerdekaan: {
    id: 'kemerdekaan',
    category: 'skb',
    priority: 22,
    label: 'HUT Kemerdekaan RI',
    greeting: 'Dirgahayu Republik Indonesia',
    subtitle: 'Merdeka belajar, junjung sportivitas, dan terus melaju untuk Indonesia.',
    motifId: 'merdeka_ribbon',
    accentLight: '#dc2626',
    accentDark: '#f87171',
    secondaryLight: '#b45309',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(220, 38, 38, 0.06)',
    surfaceTintDark: 'rgba(248, 113, 113, 0.10)',
    borderLight: 'rgba(220, 38, 38, 0.24)',
    borderDark: 'rgba(248, 113, 113, 0.28)',
  },
  maulid: {
    id: 'maulid',
    category: 'skb',
    priority: 20,
    label: 'Maulid Nabi Muhammad SAW',
    greeting: 'Memperingati Maulid Nabi Muhammad SAW',
    subtitle: 'Meneladani kejujuran, kasih sayang, dan semangat menuntut ilmu.',
    motifId: 'ketupat',
    accentLight: '#059669',
    accentDark: '#34d399',
    secondaryLight: '#b45309',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(5, 150, 105, 0.06)',
    surfaceTintDark: 'rgba(52, 211, 153, 0.10)',
    borderLight: 'rgba(5, 150, 105, 0.22)',
    borderDark: 'rgba(52, 211, 153, 0.28)',
  },
  batik: {
    id: 'batik',
    category: 'nasional',
    priority: 10,
    label: 'Hari Batik Nasional',
    greeting: 'Selamat Hari Batik Nasional',
    subtitle: 'Bangga merawat warisan budaya Nusantara di ruang pendidikan.',
    motifId: 'batik_kawung',
    accentLight: '#92400e',
    accentDark: '#f59e0b',
    secondaryLight: '#0f766e',
    secondaryDark: '#2dd4bf',
    surfaceTintLight: 'rgba(146, 64, 14, 0.06)',
    surfaceTintDark: 'rgba(245, 158, 11, 0.10)',
    borderLight: 'rgba(146, 64, 14, 0.22)',
    borderDark: 'rgba(245, 158, 11, 0.28)',
  },
  sumpah_pemuda: {
    id: 'sumpah_pemuda',
    category: 'nasional',
    priority: 12,
    label: 'Hari Sumpah Pemuda',
    greeting: 'Selamat Hari Sumpah Pemuda',
    subtitle: 'Satu tanah air, satu bangsa, satu bahasa — bersatu membangun negeri.',
    motifId: 'merdeka_ribbon',
    accentLight: '#b91c1c',
    accentDark: '#f87171',
    secondaryLight: '#1d4ed8',
    secondaryDark: '#60a5fa',
    surfaceTintLight: 'rgba(185, 28, 28, 0.06)',
    surfaceTintDark: 'rgba(248, 113, 113, 0.10)',
    borderLight: 'rgba(185, 28, 28, 0.22)',
    borderDark: 'rgba(248, 113, 113, 0.28)',
  },
  hari_pahlawan: {
    id: 'hari_pahlawan',
    category: 'nasional',
    priority: 12,
    label: 'Hari Pahlawan',
    greeting: 'Selamat Hari Pahlawan',
    subtitle: 'Teruskan perjuangan dengan kejujuran, kerja keras, dan prestasi nyata.',
    motifId: 'star_shield',
    accentLight: '#991b1b',
    accentDark: '#f87171',
    secondaryLight: '#a16207',
    secondaryDark: '#fbbf24',
    surfaceTintLight: 'rgba(153, 27, 27, 0.06)',
    surfaceTintDark: 'rgba(248, 113, 113, 0.10)',
    borderLight: 'rgba(153, 27, 27, 0.22)',
    borderDark: 'rgba(248, 113, 113, 0.28)',
  },
  hari_guru: {
    id: 'hari_guru',
    category: 'nasional',
    priority: 15,
    label: 'Hari Guru Nasional',
    greeting: 'Selamat Hari Guru Nasional',
    subtitle: 'Terima kasih atas dedikasi tanpa henti mencerdaskan generasi bangsa.',
    motifId: 'book_rays',
    accentLight: '#b45309',
    accentDark: '#fbbf24',
    secondaryLight: '#0f766e',
    secondaryDark: '#2dd4bf',
    surfaceTintLight: 'rgba(180, 83, 9, 0.06)',
    surfaceTintDark: 'rgba(251, 191, 36, 0.10)',
    borderLight: 'rgba(180, 83, 9, 0.22)',
    borderDark: 'rgba(251, 191, 36, 0.28)',
  },
  natal: {
    id: 'natal',
    category: 'skb',
    priority: 20,
    label: 'Hari Raya Natal',
    greeting: 'Selamat Hari Raya Natal',
    subtitle: 'Semoga damai dan sukacita Natal membawa kehangatan bagi kita semua.',
    motifId: 'pine_star',
    accentLight: '#15803d',
    accentDark: '#4ade80',
    secondaryLight: '#b91c1c',
    secondaryDark: '#f87171',
    surfaceTintLight: 'rgba(21, 128, 61, 0.06)',
    surfaceTintDark: 'rgba(74, 222, 128, 0.10)',
    borderLight: 'rgba(21, 128, 61, 0.22)',
    borderDark: 'rgba(74, 222, 128, 0.28)',
  },
};

/**
 * Fixed annual windows (MM-DD). Supports year wrap when start > end (e.g. 12-31 .. 01-02).
 */
const FIXED_ANNUAL_WINDOWS = [
  { id: 'tahun_baru', start: '12-31', end: '01-02', peaks: ['01-01'] },
  { id: 'kartini', start: '04-21', end: '04-21', peaks: ['04-21'] },
  { id: 'hari_buruh', start: '05-01', end: '05-01', peaks: ['05-01'] },
  { id: 'hardiknas', start: '05-02', end: '05-02', peaks: ['05-02'] },
  { id: 'harkitnas', start: '05-20', end: '05-20', peaks: ['05-20'] },
  { id: 'pancasila', start: '06-01', end: '06-01', peaks: ['06-01'] },
  { id: 'kemerdekaan', start: '08-10', end: '08-18', peaks: ['08-17'] },
  { id: 'batik', start: '10-02', end: '10-02', peaks: ['10-02'] },
  { id: 'sumpah_pemuda', start: '10-28', end: '10-28', peaks: ['10-28'] },
  { id: 'hari_pahlawan', start: '11-10', end: '11-10', peaks: ['11-10'] },
  { id: 'hari_guru', start: '11-25', end: '11-25', peaks: ['11-25'] },
  { id: 'natal', start: '12-23', end: '12-26', peaks: ['12-25'] },
];

/**
 * Official SKB 3 Menteri Movable Holidays & Joint Leave Windows (2026 & 2027)
 * Verified against SKB 3 Menteri No. 1497/2/5 Tahun 2025 (for 2026)
 * and SKB 3 Menteri No. 1205/3/2 Tahun 2026 (for 2027).
 */
const SKB_MOVABLE_WINDOWS = [
  // ---- 2026 ----
  { id: 'isra_mikraj', start: '2026-01-15', end: '2026-01-17', peaks: ['2026-01-16'] },
  { id: 'imlek', start: '2026-02-15', end: '2026-02-18', peaks: ['2026-02-17'] },
  { id: 'nyepi', start: '2026-03-18', end: '2026-03-19', peaks: ['2026-03-19'] },
  { id: 'idul_fitri', start: '2026-03-20', end: '2026-03-25', peaks: ['2026-03-20', '2026-03-21'] },
  { id: 'paskah', start: '2026-04-03', end: '2026-04-05', peaks: ['2026-04-03', '2026-04-05'] },
  { id: 'kenaikan', start: '2026-05-14', end: '2026-05-15', peaks: ['2026-05-14'] },
  { id: 'idul_adha', start: '2026-05-26', end: '2026-05-28', peaks: ['2026-05-27'] },
  { id: 'waisak', start: '2026-05-30', end: '2026-05-31', peaks: ['2026-05-31'] },
  { id: 'tahun_baru_islam', start: '2026-06-16', end: '2026-06-16', peaks: ['2026-06-16'] },
  { id: 'maulid', start: '2026-08-25', end: '2026-08-25', peaks: ['2026-08-25'] },

  // ---- 2027 ----
  { id: 'isra_mikraj', start: '2027-01-04', end: '2027-01-06', peaks: ['2027-01-05'] },
  { id: 'imlek', start: '2027-02-04', end: '2027-02-07', peaks: ['2027-02-06'] },
  { id: 'nyepi', start: '2027-03-07', end: '2027-03-08', peaks: ['2027-03-08'] },
  { id: 'idul_fitri', start: '2027-03-09', end: '2027-03-15', peaks: ['2027-03-10', '2027-03-11'] },
  { id: 'paskah', start: '2027-03-25', end: '2027-03-28', peaks: ['2027-03-26', '2027-03-28'] },
  { id: 'kenaikan', start: '2027-05-06', end: '2027-05-06', peaks: ['2027-05-06'] },
  { id: 'idul_adha', start: '2027-05-16', end: '2027-05-18', peaks: ['2027-05-17'] },
  { id: 'waisak', start: '2027-05-19', end: '2027-05-20', peaks: ['2027-05-20'] },
  { id: 'tahun_baru_islam', start: '2027-06-06', end: '2027-06-06', peaks: ['2027-06-06'] },
  { id: 'maulid', start: '2027-08-15', end: '2027-08-15', peaks: ['2027-08-15'] },
  { id: 'isra_mikraj', start: '2027-12-26', end: '2027-12-27', peaks: ['2027-12-26'] },
];

/**
 * Formats a Date into 'YYYY-MM-DD' in WIB (Asia/Jakarta, UTC+7) without external libraries.
 *
 * @param {Date|string} [inputDate]
 * @returns {string} 'YYYY-MM-DD'
 */
export function getWibDateString(inputDate) {
  if (typeof inputDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(inputDate.trim())) {
    return inputDate.trim();
  }
  const dateObj = inputDate instanceof Date ? inputDate : new Date();
  if (Number.isNaN(dateObj.getTime())) {
    return getWibDateString(new Date());
  }

  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dateObj);
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return formatted;
    }
  } catch (_) {
    // Fallback below
  }

  // Deterministic UTC+7 fallback
  const wibMs = dateObj.getTime() + 7 * 60 * 60 * 1000;
  const wibDate = new Date(wibMs);
  const y = wibDate.getUTCFullYear();
  const m = String(wibDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(wibDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns milliseconds remaining until the next 00:00:01 WIB (UTC+7) boundary.
 * Used for a single lightweight setTimeout so UI auto-switches at midnight without polling.
 *
 * @param {Date} [nowDate]
 * @returns {number}
 */
export function getMsUntilNextWibMidnight(nowDate = new Date()) {
  const nowMs = nowDate instanceof Date && !Number.isNaN(nowDate.getTime()) ? nowDate.getTime() : Date.now();
  const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const wibTimeOfDayMs = (((nowMs + WIB_OFFSET_MS) % DAY_MS) + DAY_MS) % DAY_MS;
  return DAY_MS - wibTimeOfDayMs + 1000;
}

const COVERED_SKB_YEARS = new Set([2026, 2027]);

function getCalendarMonthDay(dateObj, calendar) {
  try {
    const parts = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
      timeZone: 'Asia/Jakarta',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(dateObj);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    if (Number.isFinite(month) && Number.isFinite(day)) {
      return { month, day };
    }
  } catch (_) {}
  return null;
}

function getEasterUtcDate(year) {
  // Anonymous Gregorian algorithm (Meeus/Jones/Butcher)
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function formatUtcYmd(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getAutoMovableCandidates(ymd) {
  const year = Number(ymd.slice(0, 4));
  if (!Number.isFinite(year) || COVERED_SKB_YEARS.has(year)) return [];

  const noonWib = new Date(`${ymd}T12:00:00+07:00`);
  if (Number.isNaN(noonWib.getTime())) return [];

  const found = [];

  // Native Islamic (Hijri) calendar fallback
  const hijri = getCalendarMonthDay(noonWib, 'islamic-umalqura');
  if (hijri) {
    if (hijri.month === 1 && hijri.day === 1) found.push({ id: 'tahun_baru_islam', isPeak: true });
    if (hijri.month === 3 && hijri.day === 12) found.push({ id: 'maulid', isPeak: true });
    if (hijri.month === 7 && hijri.day === 27) found.push({ id: 'isra_mikraj', isPeak: true });
    if (hijri.month === 10 && (hijri.day === 1 || hijri.day === 2)) found.push({ id: 'idul_fitri', isPeak: true });
    if (hijri.month === 12 && hijri.day === 10) found.push({ id: 'idul_adha', isPeak: true });
  }

  // Native Chinese Lunar calendar fallback (Imlek)
  const chinese = getCalendarMonthDay(noonWib, 'chinese');
  if (chinese && chinese.month === 1 && chinese.day === 1) {
    found.push({ id: 'imlek', isPeak: true });
  }

  // Gregorian Computus fallback (Good Friday, Easter, Ascension Day)
  const easter = getEasterUtcDate(year);
  const DAY_MS = 24 * 60 * 60 * 1000;
  const goodFridayYmd = formatUtcYmd(new Date(easter.getTime() - 2 * DAY_MS));
  const easterYmd = formatUtcYmd(easter);
  const ascensionYmd = formatUtcYmd(new Date(easter.getTime() + 39 * DAY_MS));
  if (ymd === goodFridayYmd || ymd === easterYmd) {
    found.push({ id: 'paskah', isPeak: true });
  }
  if (ymd === ascensionYmd) {
    found.push({ id: 'kenaikan', isPeak: true });
  }

  return found;
}

function isInAnnualWindow(mmdd, start, end) {
  if (start <= end) {
    return mmdd >= start && mmdd <= end;
  }
  // Year wrap (e.g. 12-31 .. 01-02)
  return mmdd >= start || mmdd <= end;
}

/**
 * Parses optional ?seasonal=<id> preview parameter from URL search string.
 *
 * @param {string} [searchOverride]
 * @returns {string|null}
 */
export function getSeasonalQueryOverride(searchOverride) {
  const rawSearch =
    typeof searchOverride === 'string'
      ? searchOverride
      : typeof window !== 'undefined' && window.location
      ? window.location.search
      : '';
  if (!rawSearch) return null;
  try {
    const params = new URLSearchParams(rawSearch);
    const val = params.get('seasonal');
    if (!val) return null;
    return val.trim().toLowerCase();
  } catch (_) {
    return null;
  }
}

/**
 * Resolves the active seasonal / SKB holiday theme for a given date (WIB) or URL preview override.
 * Returns null on normal days so default NEXA UI remains 100% untouched.
 *
 * @param {Object} [options]
 * @param {Date|string} [options.date]
 * @param {string} [options.search]
 * @returns {Object|null}
 */
export function getActiveSeasonalEvent(options = {}) {
  const override = getSeasonalQueryOverride(options.search);
  if (override === 'none' || override === 'off' || override === 'default') {
    return null;
  }
  if (override && SEASONAL_THEMES[override]) {
    return {
      ...SEASONAL_THEMES[override],
      isPreview: true,
    };
  }

  const ymd = getWibDateString(options.date);
  const mmdd = ymd.slice(5); // 'MM-DD'

  const candidates = [];

  for (const w of SKB_MOVABLE_WINDOWS) {
    if (ymd >= w.start && ymd <= w.end) {
      const theme = SEASONAL_THEMES[w.id];
      if (!theme) continue;
      const isPeak = Array.isArray(w.peaks) && w.peaks.includes(ymd);
      candidates.push({
        theme,
        score: theme.priority + (isPeak ? 100 : 0),
      });
    }
  }

  for (const w of FIXED_ANNUAL_WINDOWS) {
    if (isInAnnualWindow(mmdd, w.start, w.end)) {
      const theme = SEASONAL_THEMES[w.id];
      if (!theme) continue;
      const isPeak = Array.isArray(w.peaks) && w.peaks.includes(mmdd);
      candidates.push({
        theme,
        score: theme.priority + (isPeak ? 100 : 0),
      });
    }
  }

  // Automatic multi-year fallback for movable holidays outside explicit SKB 2026-2027 table
  for (const auto of getAutoMovableCandidates(ymd)) {
    const theme = SEASONAL_THEMES[auto.id];
    if (!theme) continue;
    candidates.push({
      theme,
      score: theme.priority + (auto.isPeak ? 100 : 0),
    });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.score - a.score);
  return {
    ...candidates[0].theme,
    activeDate: ymd,
    isPreview: false,
  };
}
