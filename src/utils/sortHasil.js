export const SORT_HASIL_OPTIONS = [
  { value: 'nilai_desc', label: 'Nilai Tertinggi' },
  { value: 'nilai_asc', label: 'Nilai Terendah' },
  { value: 'nama_asc', label: 'Nama Siswa (A - Z)' },
  { value: 'nama_desc', label: 'Nama Siswa (Z - A)' },
  { value: 'kelas_asc', label: 'Kelas & Paralel (A - Z)' },
  { value: 'nisn_asc', label: 'NISN (Terkecil - Terbesar)' },
  { value: 'pg_desc', label: 'Nilai PG Tertinggi' },
  { value: 'uraian_desc', label: 'Nilai Uraian Tertinggi' }
];

const compareText = (a, b) =>
  String(a || '').localeCompare(String(b || ''), 'id', { numeric: true, sensitivity: 'base' });

const numVal = (v) => {
  if (v === null || v === undefined || v === '') return -Infinity;
  const n = Number(v);
  return Number.isFinite(n) ? n : -Infinity;
};

/**
 * Mengurutkan daftar hasil pengerjaan siswa secara imutabel.
 */
export function sortHasilSiswaList(list, sortBy = 'nilai_desc') {
  if (!Array.isArray(list)) return [];
  const copy = [...list];

  copy.sort((a, b) => {
    switch (sortBy) {
      case 'nilai_asc': {
        const diff = (Number(a.total_nilai) || 0) - (Number(b.total_nilai) || 0);
        return diff !== 0 ? diff : compareText(a.nama_lengkap, b.nama_lengkap);
      }
      case 'nama_asc': {
        const diff = compareText(a.nama_lengkap, b.nama_lengkap);
        return diff !== 0 ? diff : (Number(b.total_nilai) || 0) - (Number(a.total_nilai) || 0);
      }
      case 'nama_desc': {
        const diff = compareText(b.nama_lengkap, a.nama_lengkap);
        return diff !== 0 ? diff : (Number(b.total_nilai) || 0) - (Number(a.total_nilai) || 0);
      }
      case 'kelas_asc': {
        const kelasA = `${a.angkatan || a.kelas || ''} ${a.kelas_paralel || ''}`.trim();
        const kelasB = `${b.angkatan || b.kelas || ''} ${b.kelas_paralel || ''}`.trim();
        const diff = compareText(kelasA, kelasB);
        return diff !== 0 ? diff : compareText(a.nama_lengkap, b.nama_lengkap);
      }
      case 'nisn_asc': {
        const diff = compareText(a.nisn, b.nisn);
        return diff !== 0 ? diff : compareText(a.nama_lengkap, b.nama_lengkap);
      }
      case 'pg_desc': {
        const diff = (Number(b.nilai_auto) || 0) - (Number(a.nilai_auto) || 0);
        return diff !== 0 ? diff : compareText(a.nama_lengkap, b.nama_lengkap);
      }
      case 'uraian_desc': {
        const diff = numVal(b.nilai_uraian) - numVal(a.nilai_uraian);
        if (diff !== 0 && Number.isFinite(diff)) return diff;
        if (numVal(b.nilai_uraian) !== numVal(a.nilai_uraian)) {
          return numVal(b.nilai_uraian) > numVal(a.nilai_uraian) ? 1 : -1;
        }
        return compareText(a.nama_lengkap, b.nama_lengkap);
      }
      case 'nilai_desc':
      default: {
        const diff = (Number(b.total_nilai) || 0) - (Number(a.total_nilai) || 0);
        return diff !== 0 ? diff : compareText(a.nama_lengkap, b.nama_lengkap);
      }
    }
  });

  return copy;
}
