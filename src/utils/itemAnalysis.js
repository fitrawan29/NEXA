/**
 * Pure client-side Item Analysis calculator (Zero Supabase queries).
 * Reuses already-fetched rekapJawabanData ({ soal_list, jawaban_by_log }) and filteredSiswa.
 */
export function computeClientItemAnalysis(soalList = [], siswaList = [], jawabanByLog = {}) {
  if (!Array.isArray(soalList) || soalList.length === 0) {
    return { items: [], hardestTop3: [], totalPeserta: Array.isArray(siswaList) ? siswaList.length : 0 };
  }

  const totalPeserta = Array.isArray(siswaList) ? siswaList.length : 0;

  const items = soalList.map((q, index) => {
    let benar = 0;
    let salah = 0;
    let kosong = 0;
    const distractorCounts = {};

    for (const s of (siswaList || [])) {
      const logAnswers = (jawabanByLog && jawabanByLog[s.id_log]) || {};
      const ans = logAnswers[q.id_soal];
      const rawVal = ans?.jawaban_user;
      const isEmpty =
        rawVal === undefined ||
        rawVal === null ||
        rawVal === '' ||
        (Array.isArray(rawVal) && rawVal.length === 0) ||
        (typeof rawVal === 'object' && !Array.isArray(rawVal) && Object.keys(rawVal).length === 0);

      if (isEmpty) {
        kosong += 1;
      } else {
        const keyStr = typeof rawVal === 'string' ? rawVal.trim() : JSON.stringify(rawVal);
        if (keyStr) distractorCounts[keyStr] = (distractorCounts[keyStr] || 0) + 1;

        const isCorrect =
          String(q.tipe_soal || '').toUpperCase() === 'URAIAN'
            ? Boolean(ans?.is_correct) || Number(ans?.skor_diperoleh) > 0
            : Boolean(ans?.is_correct);
        if (isCorrect) benar += 1;
        else salah += 1;
      }
    }

    const pctBenar = totalPeserta > 0 ? Math.round((benar / totalPeserta) * 100) : 0;
    const kategori = pctBenar >= 70 ? 'Mudah' : pctBenar >= 35 ? 'Sedang' : 'Sukar';
    const pertanyaanText = String(q.pertanyaan || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const distractorDistribution = Object.entries(distractorCounts)
      .map(([pilihan, jumlah]) => ({
        pilihan,
        jumlah,
        persen: totalPeserta > 0 ? Math.round((jumlah / totalPeserta) * 100) : 0
      }))
      .sort((a, b) => b.jumlah - a.jumlah);

    return {
      id_soal: q.id_soal,
      nomor_soal: q.nomor_soal ?? index + 1,
      tipe_soal: q.tipe_soal || 'PG',
      pertanyaanText,
      totalPeserta,
      benar,
      salah,
      kosong,
      pctBenar,
      kategori,
      distractorDistribution
    };
  });

  const hardestTop3 = totalPeserta > 0
    ? [...items].sort((a, b) => a.pctBenar - b.pctBenar).slice(0, 3)
    : [];

  return { items, hardestTop3, totalPeserta };
}
