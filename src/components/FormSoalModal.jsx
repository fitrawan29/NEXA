import ReactQuill from 'react-quill';
import React, { useState, useEffect, useRef } from 'react';
import { compressImageFile, compressHtmlEmbeddedImages } from '../utils/imageHelper.js';
import { safeJSONParse } from './UI';
import { normalizeTipeSoal } from '../utils/nexaBundle.js';
import { fetchAPI } from '../api.js';

    const FormSoalModal = ({
      isOpen,
      data,
      narasiList = [],
      npsn = '',
      schoolName = '',
      className = '',
      subjectName = '',
      subMapelList = [],
      isTerpadu = false,
      gasWebhookUrl = '',
      onClose,
      onSave
    }) => {
      const modules = {
        toolbar: [
          [{ 'header': [1, 2, false] }],
          ['bold', 'italic', 'underline', 'strike', 'blockquote'],
          [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
          ['link', 'formula'],
          ['clean']
        ],
      };
      const stripHtml = (html) => String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      const savedDraft = !data ? safeJSONParse(localStorage.getItem('formSoalDraft'), {}) : {};
      const [tipe, setTipe] = useState(data ? normalizeTipeSoal(data.tipe_soal) : (savedDraft.tipe || 'PG'));
      const [subMapel, setSubMapel] = useState(data ? (data.sub_mapel || '') : (savedDraft.subMapel || ''));
      const [pertanyaan, setPertanyaan] = useState(data ? data.pertanyaan : (savedDraft.pertanyaan || ''));
      const [idNarasi, setIdNarasi] = useState(data && data.id_narasi ? data.id_narasi : (savedDraft.idNarasi || ''));
      const [gambar, setGambar] = useState(data ? data.gambar : null);
      const [bobot, setBobot] = useState(data ? data.bobot : (savedDraft.bobot || 1));
      const [pembahasan, setPembahasan] = useState(data ? (data.pembahasan || '') : (savedDraft.pembahasan || ''));
      const [uploadingDrive, setUploadingDrive] = useState(false);
      const [driveStatus, setDriveStatus] = useState(null);
      const [previewMode, setPreviewMode] = useState('edit'); // 'edit' | 'desktop' | 'mobile'

      const isMountedRef = useRef(true);
      const uploadControllerRef = useRef(null);

      // Safe prop string conversion to guard against array/number/null inputs
      const normSchool = typeof schoolName === 'string' ? schoolName : (schoolName != null ? String(schoolName) : '');
      const normClass = typeof className === 'string' ? className : (Array.isArray(className) ? className.join(', ') : (className != null ? String(className) : ''));
      const normSubject = typeof subjectName === 'string' ? subjectName : (subjectName != null ? String(subjectName) : '');

      useEffect(() => {
        isMountedRef.current = true;
        return () => {
          isMountedRef.current = false;
          if (uploadControllerRef.current) {
            try { uploadControllerRef.current.abort(); } catch (_) {}
          }
        };
      }, []);
      
      const rawOpsiPG = data && (data.tipe_soal==='PG' || data.tipe_soal==='PGK') ? safeJSONParse(data.opsi, ["","","","",""]) : (savedDraft.opsiPG || ['','','','','']);
      const initialOpsiPG = Array.isArray(rawOpsiPG)
        ? (rawOpsiPG.length < 5 ? [...rawOpsiPG, ...Array(5 - rawOpsiPG.length).fill('')] : rawOpsiPG)
        : ['','','','',''];
      const [opsiPG, setOpsiPG] = useState(initialOpsiPG);
      const [kunciPG, setKunciPG] = useState(() => {
        if (data && data.tipe_soal === 'PG') {
          const textIdx = initialOpsiPG.indexOf(data.kunci_jawaban);
          const letterIdx = ['A','B','C','D','E'].indexOf(String(data.kunci_jawaban || '').trim().toUpperCase());
          const idx = textIdx >= 0 ? textIdx : letterIdx;
          return idx >= 0 ? String(idx) : '';
        }
        return savedDraft.kunciPG !== undefined ? String(savedDraft.kunciPG) : '';
      });
      const [kunciPGK, setKunciPGK] = useState(() => {
        if (data && data.tipe_soal === 'PGK') {
          const arr = safeJSONParse(data.kunci_jawaban, []);
          return Array.isArray(arr)
            ? arr.map(val => {
                const textIdx = initialOpsiPG.indexOf(val);
                const letterIdx = ['A','B','C','D','E'].indexOf(String(val || '').trim().toUpperCase());
                return textIdx >= 0 ? textIdx : letterIdx;
              }).filter(i => i >= 0)
            : [];
        }
        return Array.isArray(savedDraft.kunciPGK) ? savedDraft.kunciPGK : [];
      });
      const [kunciBS, setKunciBS] = useState(data && normalizeTipeSoal(data.tipe_soal)==='BS' ? data.kunci_jawaban : (savedDraft.kunciBS || 'Benar'));
      
      const defaultPremis = [''];
      const defaultRespon = [''];
      const [premis, setPremis] = useState(data && data.tipe_soal==='JODOH' && data.opsi ? safeJSONParse(data.opsi, {}).premis || defaultPremis : (savedDraft.premis || defaultPremis));
      const [respon, setRespon] = useState(data && data.tipe_soal==='JODOH' && data.opsi ? safeJSONParse(data.opsi, {}).respon || defaultRespon : (savedDraft.respon || defaultRespon));
      const [kunciJodoh, setKunciJodoh] = useState(data && data.tipe_soal==='JODOH' ? safeJSONParse(data.kunci_jawaban, {}) : (savedDraft.kunciJodoh || {}));
      
      const [kunciIsian, setKunciIsian] = useState(data && data.tipe_soal==='ISIAN' ? data.kunci_jawaban : (savedDraft.kunciIsian || ''));
      
      // Auto-save logic
      React.useEffect(() => {
        if (isOpen && !data) {
          const draft = { tipe, pertanyaan, idNarasi, bobot, opsiPG, kunciPG, kunciPGK, kunciBS, premis, respon, kunciJodoh, kunciIsian };
          localStorage.setItem('formSoalDraft', JSON.stringify(draft));
        }
      }, [isOpen, tipe, pertanyaan, idNarasi, bobot, opsiPG, kunciPG, kunciPGK, kunciBS, premis, respon, kunciJodoh, kunciIsian, data]);

      if (!isOpen) return null;

      const handleImageUpload = async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        // Reset file input value to allow re-selection
        e.target.value = '';

        try {
          // Layer 1: Native Canvas Compression (max 800x800, quality 0.85)
          let localCompressedUrl = null;
          try {
            localCompressedUrl = await compressImageFile(file, 800, 800, 0.85);
          } catch (compErr) {
            console.warn('Canvas compression fallback to FileReader:', compErr);
            localCompressedUrl = await new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = (upload) => resolve(upload.target.result);
              reader.readAsDataURL(file);
            });
          }

          // Instantly set local preview so UI is responsive
          setGambar(localCompressedUrl);

          // Layer 2: Drive Hierarchical Upload via GAS Webhook
          let storedWebhook = '';
          try {
            if (typeof window !== 'undefined') {
              storedWebhook = window.localStorage.getItem('nexa_gas_drive_webhook') || '';
            }
          } catch (_) {}

          let targetWebhook = (
            gasWebhookUrl || 
            storedWebhook || 
            (typeof window !== 'undefined' ? window.localStorage.getItem('nexa_gas_drive_webhook') : '') || 
            ''
          ).trim();

          if (!targetWebhook && npsn) {
            try {
              const webhookRes = await fetchAPI('get_gas_drive_webhook', { npsn });
              const remoteUrl = (webhookRes?.gas_drive_webhook || '').trim();
              if (remoteUrl) {
                targetWebhook = remoteUrl;
                try {
                  if (typeof window !== 'undefined') {
                    window.localStorage.setItem('nexa_gas_drive_webhook', remoteUrl);
                  }
                } catch (_) {}
              }
            } catch (_) {}
          }

          const safeSchool = (normSchool || schoolName || 'Umum').trim() || 'Umum';
          const safeClass = (normClass || className || 'Semua Kelas').trim() || 'Semua Kelas';
          const safeSubject = (normSubject || subjectName || 'Umum').trim() || 'Umum';

          if (!targetWebhook) {
            setDriveStatus({
              type: 'fallback',
              message: 'Tersimpan lokal (Webhook Google Drive belum disetel)'
            });
            return;
          }

          setUploadingDrive(true);
          setDriveStatus({
            type: 'loading',
            message: `Mengunggah ke Google Drive: NEXA > ${safeSchool} > ${safeClass} > ${safeSubject}...`
          });

          const base64Data = localCompressedUrl.includes(';base64,')
            ? localCompressedUrl.split(';base64,')[1]
            : localCompressedUrl;
          const mimeType = file.type || (localCompressedUrl.includes('image/png') ? 'image/png' : 'image/jpeg');
          const safeFileName = `soal_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

          const drivePayload = {
            action: 'upload_soal_image',
            rootFolder: 'NEXA',
            schoolName: safeSchool,
            className: safeClass,
            subjectName: safeSubject,
            sekolah: safeSchool,
            kelas: safeClass,
            mapel: safeSubject,
            folderPath: 'NEXA/' + safeSchool + '/' + safeClass + '/' + safeSubject,
            hierarchy: ['NEXA', safeSchool, safeClass, safeSubject],
            fileName: safeFileName,
            mimeType: mimeType,
            base64Data: base64Data
          };

          if (uploadControllerRef.current) {
            try { uploadControllerRef.current.abort(); } catch (_) {}
          }
          const controller = new AbortController();
          uploadControllerRef.current = controller;
          const timeoutId = setTimeout(() => controller.abort(), 8000);

          try {
            const resp = await fetch(targetWebhook, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify(drivePayload),
              signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (resp.ok) {
              const resData = await resp.json();
              const finalUrl = resData?.fileUrl || resData?.url || resData?.drive_url;
              if (resData && (resData.status === 'success' || resData.success === true || finalUrl) && finalUrl) {
                if (isMountedRef.current) {
                  setGambar(finalUrl);
                  setDriveStatus({
                    type: 'success',
                    message: `Tersimpan di Google Drive: NEXA > ${safeSchool} > ${safeClass} > ${safeSubject}`
                  });
                }
                return;
              }
            }

            // Webhook did not return success status
            if (isMountedRef.current) {
              setDriveStatus({
                type: 'fallback',
                message: 'Tersimpan lokal (Drive webhook tidak merespons sukses)'
              });
            }
          } catch (netErr) {
            clearTimeout(timeoutId);
            console.warn('Google Drive question upload fallback to local:', netErr);
            if (isMountedRef.current) {
              setDriveStatus({
                type: 'fallback',
                message: 'Tersimpan lokal (Google Drive offline/timeout)'
              });
            }
          } finally {
            if (isMountedRef.current) {
              setUploadingDrive(false);
            }
          }
        } catch (err) {
          console.error('Image upload failed:', err);
          alert('Gagal memproses gambar: ' + (err.message || 'Error'));
        }
      };

      const handleSave = async () => {
        const sanitizedPertanyaan = await compressHtmlEmbeddedImages(pertanyaan);
        let payload = {
          id_soal: data ? data.id_soal : null,
          tipe_soal: tipe,
          pertanyaan: sanitizedPertanyaan,
          id_narasi: idNarasi,
          gambar: gambar,
          bobot: bobot,
          sub_mapel: subMapel || null,
          pembahasan: pembahasan?.trim() ? pembahasan.trim() : null
        };

        if (tipe === 'PG') {
          if (kunciPG === '' || isNaN(parseInt(kunciPG, 10))) return alert('Pilih kunci jawaban PG.');
          payload.opsi = JSON.stringify(opsiPG);
          payload.kunci_jawaban = opsiPG[parseInt(kunciPG, 10)];
        } else if (tipe === 'PGK') {
          if (kunciPGK.length < 2) return alert('Pilih minimal 2 kunci jawaban untuk PGK.');
          payload.opsi = JSON.stringify(opsiPG);
          payload.kunci_jawaban = JSON.stringify(kunciPGK.map(idx => opsiPG[idx]));
        } else if (tipe === 'BS') {
          payload.opsi = JSON.stringify(['Benar', 'Salah']);
          payload.kunci_jawaban = kunciBS;
        } else if (tipe === 'JODOH') {
          payload.opsi = JSON.stringify({ premis, respon });
          payload.kunci_jawaban = JSON.stringify(kunciJodoh);
        } else if (tipe === 'ISIAN') {
          payload.opsi = null;
          payload.kunci_jawaban = kunciIsian;
        } else if (tipe === 'URAIAN') {
          payload.opsi = null;
          payload.kunci_jawaban = null;
        }

        const res = await onSave(payload);
        if (!data && res !== false) localStorage.removeItem('formSoalDraft');
      };

      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-3xl max-h-[95vh] flex flex-col shadow-2xl">
            <div className="p-5 sm:p-6 border-b dark:border-slate-700 flex flex-wrap justify-between items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-bold">{data ? 'Edit Soal' : 'Tambah Soal'}</h2>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
                  {[
                    { id: 'edit', label: 'Editor', icon: 'edit' },
                    { id: 'desktop', label: 'Desktop', icon: 'desktop_windows' },
                    { id: 'mobile', label: 'HP 360px', icon: 'smartphone' }
                  ].map(mode => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPreviewMode(mode.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                        previewMode === mode.id
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">{mode.icon}</span>
                      <span className="hidden sm:inline">{mode.label}</span>
                    </button>
                  ))}
                </div>
                <button onClick={onClose} className="text-slate-500 hover:text-slate-800 p-1"><span className="material-symbols-outlined">close</span></button>
              </div>
            </div>
            {previewMode !== 'edit' ? (
              <div className="p-6 overflow-y-auto flex-1 bg-slate-100/80 dark:bg-slate-900/70 flex justify-center">
                <div className={`${previewMode === 'mobile' ? 'w-[360px] max-w-full' : 'w-full max-w-2xl'} bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4 h-fit`}>
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold">Pratinjau Siswa • {tipe}</span>
                    <span className="text-xs font-bold text-slate-400">{bobot || 1} Poin</span>
                  </div>
                  {gambar && (
                    <img src={gambar} alt="Lampiran soal" className="max-h-64 rounded-xl border border-slate-200 dark:border-slate-700 object-contain mx-auto" />
                  )}
                  <div
                    className="prose prose-sm dark:prose-invert max-w-none leading-relaxed text-slate-800 dark:text-slate-100"
                    dangerouslySetInnerHTML={{ __html: pertanyaan || '<p class="text-slate-400 italic">Belum ada teks pertanyaan...</p>' }}
                  />
                  {(tipe === 'PG' || tipe === 'PGK') && (
                    <div className="space-y-2 pt-2">
                      {opsiPG.filter(Boolean).map((op, i) => (
                        <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2.5 text-sm">
                          <span className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="leading-snug">{op}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {tipe === 'BS' && (
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      {['Benar', 'Salah'].map(v => (
                        <div key={v} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-center text-sm font-semibold">{v}</div>
                      ))}
                    </div>
                  )}
                  {tipe === 'JODOH' && (
                    <div className="space-y-2 pt-2">
                      {premis.filter(Boolean).map((p, i) => (
                        <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 text-sm">
                          <span className="font-semibold flex-1">{p}</span>
                          <span className="text-slate-400">&rarr;</span>
                          <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs text-slate-500 dark:text-slate-300">Pilih pasangan...</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {tipe === 'ISIAN' && (
                    <div className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-xs text-slate-400">Kolom jawaban isian singkat siswa...</div>
                  )}
                  {tipe === 'URAIAN' && (
                    <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-xs text-slate-400 min-h-[84px]">Area teks jawaban uraian siswa...</div>
                  )}
                </div>
              </div>
            ) : (
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1">Tipe Soal</label>
                <select value={tipe} onChange={(e) => setTipe(e.target.value)} disabled={!!data} className="w-full p-2 border rounded bg-white dark:bg-slate-900">
                  <option value="PG">Pilihan Ganda (PG)</option>
                  <option value="PGK">Pilihan Ganda Kompleks (PGK)</option>
                  <option value="BS">Benar / Salah (BS)</option>
                  <option value="JODOH">Menjodohkan</option>
                  <option value="ISIAN">Isian Singkat</option>
                  <option value="URAIAN">Uraian</option>
                </select>
              </div>
              {(isTerpadu || (subMapelList && subMapelList.length > 0) || /ipa|ips|terpadu/i.test(normSubject)) && (
                <div>
                  <label className="block text-sm font-bold mb-1">
                    Bidang Kajian / Sub-Mata Pelajaran <span className="text-xs font-normal text-slate-500">(Kolaborasi Tim Terpadu)</span>
                  </label>
                  <select 
                    value={subMapel} 
                    onChange={(e) => setSubMapel(e.target.value)} 
                    className="w-full p-2 border rounded bg-white dark:bg-slate-900"
                  >
                    <option value="">-- Pilih Bidang Kajian (Opsional) --</option>
                    {(subMapelList && subMapelList.length > 0 ? subMapelList : (/ipa/i.test(normSubject) ? ['Biologi', 'Fisika', 'Kimia'] : ['Sosiologi', 'Ekonomi', 'Geografi', 'Sejarah'])).map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500 mt-1">Pilih bidang ilmu agar butir soal otomatis terkategori dan terhitung di buku nilai masing-masing guru.</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-bold mb-1">Pilih Narasi / Stimulus Bersama (Opsional)</label>
                <select value={idNarasi} onChange={(e) => setIdNarasi(e.target.value)} className="w-full p-2 border rounded bg-white dark:bg-slate-900">
                  <option value="">-- Tanpa Narasi Bersama --</option>
                  {narasiList.map(n => (
                    <option key={n.id_soal} value={n.id_soal}>ID: {n.id_soal} - {stripHtml(n.pertanyaan).substring(0, 50)}...</option>
                  ))}
                </select>
                <p className="text-xs text-slate-500 mt-1">Gunakan ini jika soal ini merujuk pada bacaan/stimulus yang sama dengan soal lain.</p>
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Pertanyaan / Instruksi Spesifik</label>
                <div className="bg-white dark:bg-slate-900 border rounded text-slate-800 dark:text-white">
                  <ReactQuill theme="snow" value={pertanyaan} onChange={setPertanyaan} modules={modules} className="h-32 mb-12" />
                </div>
                <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800 rounded-lg">
                  <h4 className="text-xs font-bold text-blue-800 dark:text-blue-300 mb-1 flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">functions</span> Tips Menulis Rumus</h4>
                  <p className="text-xs text-blue-600 dark:text-blue-400">Gunakan tombol <strong>fx</strong> di toolbar untuk menulis rumus (KaTeX), atau ketik langsung dengan mengapit rumus menggunakan <code>$$...$$</code> untuk baris baru atau <code>\(...\)</code> untuk rumus menyatu dengan teks (MathJax).</p>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-bold">Gambar Soal (Opsional)</label>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    Hierarki: NEXA &gt; {(normSchool || schoolName || '').trim() || 'Umum'} &gt; {(normClass || className || '').trim() || 'Semua Kelas'} &gt; {(normSubject || subjectName || '').trim() || 'Umum'}
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploadingDrive}
                  className="w-full p-2 border rounded bg-white dark:bg-slate-900 disabled:opacity-50 text-xs sm:text-sm"
                />

                {/* Status indicator */}
                {uploadingDrive && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 font-medium">
                    <span className="material-symbols-outlined text-sm animate-spin">progress_activity</span>
                    <span>Mengunggah gambar ke Google Drive...</span>
                  </div>
                )}
                {!uploadingDrive && driveStatus && (
                  <div className={`mt-2 flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-lg border ${
                    driveStatus.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                  }`}>
                    <span className="material-symbols-outlined text-sm">
                      {driveStatus.type === 'success' ? 'cloud_done' : 'save'}
                    </span>
                    <span>{driveStatus.message}</span>
                  </div>
                )}

                {/* Image Preview & Remove button */}
                {gambar && (
                  <div className="mt-3 relative inline-block border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-xs bg-slate-50 dark:bg-slate-900">
                    <img src={gambar} alt="Preview Soal" className="max-h-40 w-auto object-contain block" />
                    <button
                      type="button"
                      onClick={() => {
                        if (uploadControllerRef.current) {
                          try { uploadControllerRef.current.abort(); } catch (_) {}
                          uploadControllerRef.current = null;
                        }
                        setGambar(null);
                        setDriveStatus(null);
                        setUploadingDrive(false);
                      }}
                      className="absolute top-1.5 right-1.5 px-2 py-1 rounded-md bg-red-600/90 hover:bg-red-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-md transition-all"
                      title="Hapus Gambar"
                    >
                      <span className="material-symbols-outlined text-[13px]">delete</span>
                      <span>Hapus</span>
                    </button>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Bobot Nilai</label>
                <input type="number" value={bobot} onChange={(e) => setBobot(e.target.value)} className="w-full p-2 border rounded bg-white dark:bg-slate-900" min="1" />
              </div>

              {/* PG / PGK */}
              {(tipe === 'PG' || tipe === 'PGK') && (
                <div className="space-y-2">
                  <label className="block text-sm font-bold mb-1">Opsi Jawaban & Kunci</label>
                  {opsiPG.map((o, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      {tipe === 'PG' ? (
                        <input type="radio" name="kunciPG" value={idx} checked={String(kunciPG) === String(idx)} onChange={() => setKunciPG(String(idx))} />
                      ) : (
                        <input type="checkbox" checked={kunciPGK.includes(idx)} onChange={(e) => {
                          if (e.target.checked) setKunciPGK(prev => prev.includes(idx) ? prev : [...prev, idx]);
                          else setKunciPGK(kunciPGK.filter(i => i !== idx));
                        }} />
                      )}
                      <input type="text" value={o} onChange={(e) => { const newOpsi = [...opsiPG]; newOpsi[idx] = e.target.value; setOpsiPG(newOpsi); }} className="flex-1 p-2 border rounded bg-white dark:bg-slate-900" placeholder={`Opsi ${String.fromCharCode(65+idx)}`} />
                    </div>
                  ))}
                </div>
              )}

              {/* BS */}
              {tipe === 'BS' && (
                <div>
                  <label className="block text-sm font-bold mb-1">Kunci Jawaban</label>
                  <select value={kunciBS} onChange={(e) => setKunciBS(e.target.value)} className="w-full p-2 border rounded bg-white dark:bg-slate-900">
                    <option value="Benar">Benar</option>
                    <option value="Salah">Salah</option>
                  </select>
                </div>
              )}

              {/* JODOH */}
              {tipe === 'JODOH' && (
                <div>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="block text-sm font-bold mb-1">Premis (Bagian A)</label>
                      {premis.map((p, idx) => (
                        <input key={idx} type="text" value={p} onChange={(e) => {
                          const newVal = e.target.value;
                          const oldVal = premis[idx];
                          const newP = [...premis];
                          newP[idx] = newVal;
                          setPremis(newP);
                          if (oldVal !== newVal && kunciJodoh[oldVal] !== undefined) {
                            setKunciJodoh(prev => {
                              const next = { ...prev };
                              const mapped = next[oldVal];
                              delete next[oldVal];
                              if (newVal) next[newVal] = mapped;
                              return next;
                            });
                          }
                        }} className="w-full p-2 border rounded mb-2 bg-white dark:bg-slate-900" />
                      ))}
                      <button onClick={() => setPremis([...premis, ''])} className="text-sm text-primary">+ Tambah Premis</button>
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-bold mb-1">Respon (Bagian B)</label>
                      {respon.map((r, idx) => (
                        <input key={idx} type="text" value={r} onChange={(e) => { const newR = [...respon]; newR[idx] = e.target.value; setRespon(newR); }} className="w-full p-2 border rounded mb-2 bg-white dark:bg-slate-900" />
                      ))}
                      <button onClick={() => setRespon([...respon, ''])} className="text-sm text-primary">+ Tambah Respon</button>
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="block text-sm font-bold mb-1">Kunci Pasangan</label>
                    {premis.map((p, idx) => p && (
                      <div key={idx} className="flex gap-2 items-center mb-2">
                        <span className="flex-1">{p}</span>
                        <span>&rarr;</span>
                        <select value={kunciJodoh[p] || ''} onChange={(e) => setKunciJodoh({...kunciJodoh, [p]: e.target.value})} className="flex-1 p-2 border rounded bg-white dark:bg-slate-900">
                          <option value="">Pilih Respon...</option>
                          {respon.map((r, i) => r && <option key={i} value={r}>{r}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ISIAN */}
              {tipe === 'ISIAN' && (
                <div>
                  <label className="block text-sm font-bold mb-1">Kunci Jawaban Isian</label>
                  <input type="text" value={kunciIsian} onChange={(e) => setKunciIsian(e.target.value)} className="w-full p-2 border rounded bg-white dark:bg-slate-900" />
                </div>
              )}

              {/* PEMBAHASAN (OPSIONAL) */}
              <div>
                <label className="block text-sm font-bold mb-1">Pembahasan Soal (Opsional)</label>
                <textarea
                  rows={2}
                  value={pembahasan}
                  onChange={(e) => setPembahasan(e.target.value)}
                  placeholder="Tuliskan ringkasan pembahasan atau alasan kunci jawaban..."
                  className="w-full p-2.5 border rounded-lg bg-white dark:bg-slate-900 dark:border-slate-700 text-xs sm:text-sm"
                />
              </div>

            </div>
            )}
            <div className="p-6 border-t dark:border-slate-700 flex justify-end gap-4">
              <button onClick={onClose} className="px-6 py-2 rounded-lg font-bold bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">Batal</button>
              <button onClick={handleSave} className="px-6 py-2 rounded-lg font-bold bg-primary hover:bg-primary-600 text-on-primary transition-colors">Simpan Soal</button>
            </div>
          </div>
        </div>
      );
    };

export default FormSoalModal;

