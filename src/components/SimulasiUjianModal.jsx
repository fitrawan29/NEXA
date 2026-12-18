import React, { useState } from 'react';
import Modal from './Modal';

const SAMPLE_QUESTIONS = [
  {
    id: 'sim_1',
    tipe: 'PG',
    label: 'Pilihan Ganda',
    pertanyaan: 'Sebuah sekolah menyelenggarakan ujian berbasis komputer untuk 180 siswa yang dibagi ke dalam 3 sesi sama rata. Berapa jumlah siswa pada setiap sesi?',
    opsi: ['45 siswa', '50 siswa', '60 siswa', '75 siswa'],
    kunci: '60 siswa',
    penjelasan: '180 siswa ÷ 3 sesi = 60 siswa per sesi.'
  },
  {
    id: 'sim_2',
    tipe: 'PGK',
    label: 'Pilihan Ganda Kompleks',
    pertanyaan: 'Pilih SEMUA pernyataan yang benar mengenai tata tertib ujian CBT NEXA:',
    opsi: [
      'Jawaban tersimpan otomatis di perangkat (lokal)',
      'Diperbolehkan berpindah tab browser sesuka hati',
      'Tombol Ragu-ragu dapat digunakan untuk menandai soal',
      'Siswa wajib mencentang pernyataan kejujuran sebelum mengumpulkan'
    ],
    kunci: [
      'Jawaban tersimpan otomatis di perangkat (lokal)',
      'Tombol Ragu-ragu dapat digunakan untuk menandai soal',
      'Siswa wajib mencentang pernyataan kejujuran sebelum mengumpulkan'
    ],
    penjelasan: 'Berpindah tab browser melanggar aturan keamanan 3-strikes; tiga pernyataan lainnya benar.'
  },
  {
    id: 'sim_3',
    tipe: 'JODOH',
    label: 'Menjodohkan',
    pertanyaan: 'Pasangkan tombol navigasi berikut dengan fungsinya di ruang ujian:',
    premis: ['Tombol A- / A / A+', 'Tombol Ragu-ragu', 'Ikon Buku (Sepia)'],
    respon: ['Mengubah ukuran teks soal', 'Menandai soal untuk dicek ulang', 'Mengaktifkan mode baca nyaman mata'],
    kunci: {
      'Tombol A- / A / A+': 'Mengubah ukuran teks soal',
      'Tombol Ragu-ragu': 'Menandai soal untuk dicek ulang',
      'Ikon Buku (Sepia)': 'Mengaktifkan mode baca nyaman mata'
    },
    penjelasan: 'Setiap tombol membantu kenyamanan dan navigasi selama ujian berlangsung.'
  },
  {
    id: 'sim_4',
    tipe: 'ISIAN',
    label: 'Isian Singkat',
    pertanyaan: 'Hasil dari 12 × 5 + 10 adalah ... (tulis angka saja)',
    kunci: '70',
    penjelasan: 'Perkalian dikerjakan lebih dulu: (12 × 5) + 10 = 60 + 10 = 70.'
  },
  {
    id: 'sim_5',
    tipe: 'URAIAN',
    label: 'Uraian',
    pertanyaan: 'Tuliskan 1 alasan mengapa membaca seluruh soal dan memeriksa ulang jawaban sebelum menekan "Kumpulkan Ujian" itu penting.',
    kunci: '',
    penjelasan: 'Soal uraian pada ujian asli akan diperiksa langsung oleh guru mata pelajaran.'
  }
];

export default function SimulasiUjianModal({ isOpen, onClose }) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showResult, setShowResult] = useState(false);

  if (!isOpen) return null;

  const q = SAMPLE_QUESTIONS[idx];
  const currentAns = answers[q.id];

  const handleReset = () => {
    setIdx(0);
    setAnswers({});
    setShowResult(false);
  };

  const evaluateObjective = () => {
    let correct = 0;
    let totalObj = 0;
    SAMPLE_QUESTIONS.forEach((item) => {
      if (item.tipe === 'URAIAN') return;
      totalObj += 1;
      const ans = answers[item.id];
      if (item.tipe === 'PG') {
        if (ans === item.kunci) correct += 1;
      } else if (item.tipe === 'PGK') {
        const arr = Array.isArray(ans) ? [...ans].sort() : [];
        const key = [...item.kunci].sort();
        if (arr.length === key.length && arr.every((v, i) => v === key[i])) correct += 1;
      } else if (item.tipe === 'JODOH') {
        const obj = ans && typeof ans === 'object' ? ans : {};
        const allMatch = item.premis.every((p) => obj[p] === item.kunci[p]);
        if (allMatch) correct += 1;
      } else if (item.tipe === 'ISIAN') {
        if (String(ans || '').trim().toLowerCase() === String(item.kunci).toLowerCase()) correct += 1;
      }
    });
    return { correct, totalObj };
  };

  const { correct, totalObj } = evaluateObjective();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Simulasi AKM Lokal (5 Tipe Soal)"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-200">
          <span className="font-semibold">Mode latihan 100% lokal — tidak memengaruhi nilai asli & tidak memakai kuota jaringan.</span>
          <span className="font-black shrink-0">{idx + 1} / {SAMPLE_QUESTIONS.length}</span>
        </div>

        {!showResult ? (
          <>
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-4">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                  {q.label}
                </span>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Contoh Soal #{idx + 1}</span>
              </div>

              <p className="text-sm sm:text-base font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                {q.pertanyaan}
              </p>

              {q.tipe === 'PG' && (
                <div className="space-y-2">
                  {q.opsi.map((op, i) => {
                    const selected = currentAns === op;
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setAnswers(prev => ({ ...prev, [q.id]: op }))}
                        className={`w-full text-left p-3 rounded-xl border-2 flex items-center gap-3 transition-all min-h-[46px] ${
                          selected
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                          selected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}>
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="text-xs sm:text-sm">{op}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {q.tipe === 'PGK' && (
                <div className="space-y-2">
                  {q.opsi.map((op) => {
                    const arr = Array.isArray(currentAns) ? currentAns : [];
                    const checked = arr.includes(op);
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => {
                          const next = checked ? arr.filter(x => x !== op) : [...arr, op];
                          setAnswers(prev => ({ ...prev, [q.id]: next }));
                        }}
                        className={`w-full text-left p-3 rounded-xl border-2 flex items-center gap-3 transition-all min-h-[46px] ${
                          checked
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px] text-emerald-600 shrink-0">
                          {checked ? 'check_box' : 'check_box_outline_blank'}
                        </span>
                        <span className="text-xs sm:text-sm">{op}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {q.tipe === 'JODOH' && (
                <div className="space-y-2.5">
                  {q.premis.map((p) => {
                    const mapVal = (currentAns && typeof currentAns === 'object') ? currentAns : {};
                    return (
                      <div key={p} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">{p}</span>
                        <select
                          value={mapVal[p] || ''}
                          onChange={(e) => setAnswers(prev => ({ ...prev, [q.id]: { ...mapVal, [p]: e.target.value } }))}
                          className="w-full sm:w-1/2 p-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs sm:text-sm min-h-[44px]"
                        >
                          <option value="">-- Pilih Pasangan --</option>
                          {q.respon.map(r => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}

              {q.tipe === 'ISIAN' && (
                <input
                  type="text"
                  value={currentAns || ''}
                  onChange={(e) => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Ketik jawaban singkat Anda di sini..."
                  className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm min-h-[46px]"
                />
              )}

              {q.tipe === 'URAIAN' && (
                <textarea
                  rows={3}
                  value={currentAns || ''}
                  onChange={(e) => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Tulis jawaban uraian Anda di sini..."
                  className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                />
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => setIdx(i => Math.max(0, i - 1))}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 disabled:opacity-40 min-h-[44px]"
              >
                Sebelumnya
              </button>
              {idx < SAMPLE_QUESTIONS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setIdx(i => i + 1)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold min-h-[44px]"
                >
                  Soal Berikutnya
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowResult(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold min-h-[44px]"
                >
                  Lihat Hasil Simulasi
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Skor Objektif Simulasi</p>
              <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{correct} / {totalObj}</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">Anda sudah siap menghadapi 5 tipe soal AKM di ruang ujian sesungguhnya.</p>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
              {SAMPLE_QUESTIONS.map((item, i) => (
                <div key={item.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                  <p className="font-bold text-slate-800 dark:text-slate-100">#{i + 1} ({item.label})</p>
                  <p className="text-slate-600 dark:text-slate-300">{item.penjelasan}</p>
                </div>
              ))}
            </div>

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold min-h-[44px]"
              >
                Coba Lagi
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold min-h-[44px]"
              >
                Selesai
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
