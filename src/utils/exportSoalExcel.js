import * as XLSX from 'xlsx';

const stripHtmlPlain = (html) => String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Exports a mapel's Bank Soal list to an .xlsx file completely client-side (0 server/egress cost).
 */
export const exportBankSoalToExcel = (soalList = [], mapelName = 'Bank_Soal') => {
  const realQuestions = (soalList || []).filter(
    s => !['SKEMA_PENILAIAN', 'SKEMA_DEFAULT', 'MAPEL_ALLOC'].includes(String(s.tipe_soal || '').toUpperCase())
  );

  const rows = realQuestions.map((s, idx) => {
    let opsiArr = [];
    try {
      const parsed = typeof s.opsi === 'string' ? JSON.parse(s.opsi) : s.opsi;
      if (Array.isArray(parsed)) opsiArr = parsed;
    } catch (_) {}

    return {
      No: idx + 1,
      ID_Soal: s.id_soal || '',
      Tipe_Soal: s.tipe_soal || 'PG',
      Sub_Mapel: s.sub_mapel || '',
      Pertanyaan: stripHtmlPlain(s.pertanyaan),
      Opsi_A: opsiArr[0] || '',
      Opsi_B: opsiArr[1] || '',
      Opsi_C: opsiArr[2] || '',
      Opsi_D: opsiArr[3] || '',
      Opsi_E: opsiArr[4] || '',
      Kunci_Jawaban: s.kunci_jawaban ?? '',
      Bobot: Number(s.bobot) || 1,
      Pembahasan: stripHtmlPlain(s.pembahasan || '')
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{
    No: 1, ID_Soal: '', Tipe_Soal: 'PG', Sub_Mapel: '', Pertanyaan: '',
    Opsi_A: '', Opsi_B: '', Opsi_C: '', Opsi_D: '', Opsi_E: '',
    Kunci_Jawaban: '', Bobot: 1, Pembahasan: ''
  }]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Bank Soal');
  const safeName = String(mapelName || 'Bank_Soal').replace(/[^a-zA-Z0-9_-]+/g, '_');
  XLSX.writeFile(wb, `Bank_Soal_${safeName}.xlsx`);
};
