import React, { useState, useEffect } from 'react';

/**
 * Client-side Printable Exam Documents (0 MB Supabase Storage, 0 Egress).
 * Supports:
 *  - 'daftar_hadir': Daftar Hadir Peserta Ujian
 *  - 'berita_acara': Berita Acara Pelaksanaan Ujian (Fisik)
 *  - 'naskah_soal': Cetak Naskah Soal
 */
const DokumenUjianPrint = ({
  isOpen,
  onClose,
  mode = 'daftar_hadir',
  schoolName = 'SEKOLAH',
  npsn = '',
  jadwal = null,
  pesertaList = [],
  soalList = []
}) => {
  const [docMode, setDocMode] = useState(mode);
  const [ruangLabel, setRuangLabel] = useState('Ruang 01');
  const [pengawasName, setPengawasName] = useState('');
  const [catatanKejadian, setCatatanKejadian] = useState('Pelaksanaan ujian berjalan dengan tertib, aman, dan lancar.');

  useEffect(() => {
    setDocMode(mode);
  }, [mode, isOpen]);

  if (!isOpen) return null;

  const mapelName = jadwal?.nama_mapel || jadwal?.mata_pelajaran?.nama_mapel || '-';
  const kelasLabel = jadwal?.target_kelas || '-';
  const tanggalStr = jadwal?.waktu_mulai
    ? new Date(jadwal.waktu_mulai).toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
    : new Date().toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  const jamStr = jadwal?.waktu_mulai
    ? `${new Date(jadwal.waktu_mulai).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} - ${jadwal?.waktu_selesai ? new Date(jadwal.waktu_selesai).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}`
    : '-';

  const totalTerdaftar = pesertaList.length;
  const totalHadir = pesertaList.filter(p => p.status_ujian === 'SEDANG KERJA' || p.status_ujian === 'SELESAI').length;
  const totalTidakHadir = Math.max(0, totalTerdaftar - totalHadir);

  const printableSoal = (soalList || []).filter(
    s => !['SKEMA_PENILAIAN', 'SKEMA_DEFAULT', 'MAPEL_ALLOC'].includes(String(s.tipe_soal || '').toUpperCase())
  );

  return (
    <div className="fixed inset-0 z-[220] bg-black/70 overflow-y-auto p-3 sm:p-6 print:p-0 print:bg-white print:static">
      <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden print:shadow-none print:rounded-none">
        {/* Toolbar (hidden when printing) */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDocMode('daftar_hadir')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${docMode === 'daftar_hadir' ? 'bg-primary text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
            >
              Daftar Hadir
            </button>
            <button
              type="button"
              onClick={() => setDocMode('berita_acara')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${docMode === 'berita_acara' ? 'bg-primary text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
            >
              Berita Acara
            </button>
            {printableSoal.length > 0 && (
              <button
                type="button"
                onClick={() => setDocMode('naskah_soal')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${docMode === 'naskah_soal' ? 'bg-primary text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
              >
                Naskah Soal ({printableSoal.length})
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">print</span>
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 text-slate-800 hover:bg-slate-300"
            >
              Tutup
            </button>
          </div>
        </div>

        {/* Optional quick inputs for Berita Acara / Ruang (hidden when printing) */}
        {docMode !== 'naskah_soal' && (
          <div className="p-4 bg-slate-50/60 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Ruang / Sesi</label>
              <input
                type="text"
                value={ruangLabel}
                onChange={(e) => setRuangLabel(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Nama Pengawas Ruang</label>
              <input
                type="text"
                value={pengawasName}
                onChange={(e) => setPengawasName(e.target.value)}
                placeholder="Isi nama pengawas..."
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
              />
            </div>
            {docMode === 'berita_acara' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Catatan Kejadian</label>
                <input
                  type="text"
                  value={catatanKejadian}
                  onChange={(e) => setCatatanKejadian(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                />
              </div>
            )}
          </div>
        )}

        {/* Printable Document Body */}
        <div className="p-6 sm:p-10 text-sm leading-relaxed">
          {/* Header KOP */}
          <div className="text-center border-b-2 border-slate-900 pb-3 mb-5">
            <h1 className="text-lg font-extrabold uppercase tracking-wide">{schoolName}</h1>
            {npsn && <p className="text-xs text-slate-600">NPSN: {npsn}</p>}
            <h2 className="text-base font-bold uppercase mt-2">
              {docMode === 'daftar_hadir'
                ? 'DAFTAR HADIR PESERTA UJIAN BERBASIS KOMPUTER (CBT)'
                : docMode === 'berita_acara'
                  ? 'BERITA ACARA PELAKSANAAN UJIAN BERBASIS KOMPUTER (CBT)'
                  : `NASKAH SOAL UJIAN — ${mapelName}`}
            </h2>
          </div>

          {/* Metadata Table */}
          <table className="w-full text-xs mb-5">
            <tbody>
              <tr>
                <td className="py-1 w-36 font-semibold">Mata Pelajaran</td>
                <td className="py-1">: {mapelName}</td>
                <td className="py-1 w-28 font-semibold">Hari / Tanggal</td>
                <td className="py-1">: {tanggalStr}</td>
              </tr>
              <tr>
                <td className="py-1 font-semibold">Kelas / Target</td>
                <td className="py-1">: {kelasLabel}</td>
                <td className="py-1 font-semibold">Waktu / Ruang</td>
                <td className="py-1">: {jamStr} ({ruangLabel})</td>
              </tr>
            </tbody>
          </table>

          {docMode === 'daftar_hadir' && (
            <>
              <table className="w-full border-collapse border border-slate-800 text-xs">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-800 px-2 py-1.5 w-10 text-center">No</th>
                    <th className="border border-slate-800 px-2 py-1.5 w-28">NISN / Username</th>
                    <th className="border border-slate-800 px-2 py-1.5 text-left">Nama Peserta</th>
                    <th className="border border-slate-800 px-2 py-1.5 w-24 text-center">Kelas</th>
                    <th className="border border-slate-800 px-2 py-1.5 w-24 text-center">Status CBT</th>
                    <th className="border border-slate-800 px-2 py-1.5 w-32 text-center">Tanda Tangan</th>
                  </tr>
                </thead>
                <tbody>
                  {pesertaList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="border border-slate-800 px-3 py-6 text-center text-slate-500">
                        Belum ada peserta tercatat pada sesi ini.
                      </td>
                    </tr>
                  ) : (
                    pesertaList.map((p, idx) => (
                      <tr key={p.id_log || p.id_siswa || idx}>
                        <td className="border border-slate-800 px-2 py-2 text-center">{idx + 1}</td>
                        <td className="border border-slate-800 px-2 py-2 font-mono">{p.nisn || p.username || '-'}</td>
                        <td className="border border-slate-800 px-2 py-2 font-semibold">{p.nama_lengkap || '-'}</td>
                        <td className="border border-slate-800 px-2 py-2 text-center">{p.kelas || `${p.angkatan || ''} ${p.kelas_paralel || ''}`.trim() || '-'}</td>
                        <td className="border border-slate-800 px-2 py-2 text-center">{p.status_ujian || '-'}</td>
                        <td className="border border-slate-800 px-2 py-2 text-slate-400 text-[10px]">
                          {idx % 2 === 0 ? `${idx + 1}. .........` : `      ${idx + 1}. .........`}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <div className="mt-8 flex justify-end">
                <div className="w-64 text-center text-xs">
                  <p>Pengawas Ruang,</p>
                  <div className="h-16" />
                  <p className="font-bold underline">{pengawasName || '(........................................)'}</p>
                </div>
              </div>
            </>
          )}

          {docMode === 'berita_acara' && (
            <div className="space-y-4 text-xs sm:text-sm">
              <p>
                Pada hari ini, <strong>{tanggalStr}</strong>, telah diselenggarakan Ujian Berbasis Komputer (CBT) untuk mata pelajaran <strong>{mapelName}</strong> ({kelasLabel}) di <strong>{schoolName}</strong> pada <strong>{ruangLabel}</strong> pukul <strong>{jamStr}</strong>.
              </p>
              <table className="w-full border-collapse border border-slate-800 text-xs">
                <tbody>
                  <tr>
                    <td className="border border-slate-800 px-3 py-2 font-semibold w-64">Jumlah Peserta Tercatat</td>
                    <td className="border border-slate-800 px-3 py-2">{totalTerdaftar} orang</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-800 px-3 py-2 font-semibold">Jumlah Peserta Hadir / Mengerjakan</td>
                    <td className="border border-slate-800 px-3 py-2">{totalHadir} orang</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-800 px-3 py-2 font-semibold">Jumlah Peserta Tidak Hadir</td>
                    <td className="border border-slate-800 px-3 py-2">{totalTidakHadir} orang</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-800 px-3 py-2 font-semibold">Catatan Kejadian Selama Ujian</td>
                    <td className="border border-slate-800 px-3 py-2">{catatanKejadian}</td>
                  </tr>
                </tbody>
              </table>
              <p>Demikian berita acara ini dibuat dengan sesungguhnya untuk dipergunakan sebagaimana mestinya.</p>
              <div className="mt-10 grid grid-cols-2 gap-8 text-center text-xs">
                <div>
                  <p>Proktor / Admin CBT,</p>
                  <div className="h-16" />
                  <p className="font-bold underline">(........................................)</p>
                </div>
                <div>
                  <p>Pengawas Ruang,</p>
                  <div className="h-16" />
                  <p className="font-bold underline">{pengawasName || '(........................................)'}</p>
                </div>
              </div>
            </div>
          )}

          {docMode === 'naskah_soal' && (
            <div className="space-y-5 text-xs sm:text-sm">
              {printableSoal.map((s, idx) => {
                let opsiArr = [];
                try {
                  const parsed = typeof s.opsi === 'string' ? JSON.parse(s.opsi) : s.opsi;
                  if (Array.isArray(parsed)) opsiArr = parsed;
                } catch (_) {}

                return (
                  <div key={s.id_soal || idx} className="pb-3 border-b border-slate-200 break-inside-avoid">
                    <div className="flex gap-2">
                      <span className="font-bold">{idx + 1}.</span>
                      <div className="flex-1">
                        <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: s.pertanyaan || '' }} />
                        {s.gambar && (
                          <img src={s.gambar} alt={`Gambar soal ${idx + 1}`} className="mt-2 max-h-56 object-contain border border-slate-200 rounded" />
                        )}
                        {opsiArr.length > 0 && (
                          <ul className="mt-2 space-y-1">
                            {opsiArr.map((opt, oIdx) => (
                              <li key={oIdx} className="flex gap-2">
                                <span className="font-semibold">{String.fromCharCode(65 + oIdx)}.</span>
                                <span>{opt}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DokumenUjianPrint;
