import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeClientItemAnalysis } from '../src/utils/itemAnalysis.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, '../src');

const read = (rel) => fs.readFileSync(path.join(srcDir, rel), 'utf8');

// 1. Verify api.js Free-Tier optimizations & purge safety guards
const apiSrc = read('api.js');
const dashSection = apiSrc.slice(
  apiSrc.indexOf("case 'get_admin_dashboard_data':"),
  apiSrc.indexOf("case 'get_siswa':")
);
const headTrueMatches = dashSection.match(/count:\s*'exact',\s*head:\s*true/g) || [];
assert.equal(headTrueMatches.length, 6, `Expected 6 head:true count queries in get_admin_dashboard_data, got ${headTrueMatches.length}`);
assert.ok(!dashSection.includes(".select('*, guru(nama_guru)"), 'get_admin_dashboard_data should use explicit columns instead of select(*)');
assert.ok(apiSrc.includes("case 'purge_old_exam_data':"), 'purge_old_exam_data handler must exist');
assert.ok(apiSrc.includes('olderThanDays < 30'), 'purge_old_exam_data must enforce >= 30 days safety guard');
assert.ok(apiSrc.includes(".eq('status_ujian', 'SELESAI')"), 'purge_old_exam_data must only delete SELESAI logs');

// 2. Verify imageHelper.js WebP compression
const imgSrc = read('utils/imageHelper.js');
assert.ok(imgSrc.includes("image/webp"), 'imageHelper.js must prefer WebP compression');
assert.ok(imgSrc.includes("image/jpeg"), 'imageHelper.js must keep JPEG fallback');

// 3. Verify SiswaView.jsx polling removal + 180s heartbeat + SimulasiUjianModal
const siswaSrc = read('views/SiswaView.jsx');
assert.ok(siswaSrc.includes('}, 180000);'), 'SiswaView heartbeat must be slowed to 180000ms');
assert.ok(!siswaSrc.includes('loadJadwal(false);\n      loadRiwayat();'), 'SiswaView must not auto-poll loadJadwal/loadRiwayat every 60s');
assert.ok(siswaSrc.includes('SimulasiUjianModal'), 'SiswaView must integrate SimulasiUjianModal');

// 4. Verify ExamRoom.jsx local cache, staggered auto-submit, sepia mode, collapsible stimulus, keyboard nav
const examSrc = read('views/ExamRoom.jsx');
assert.ok(examSrc.includes('nexa_soal_cache_${idLog}'), 'ExamRoom must cache question packet per idLog');
assert.ok(examSrc.includes('Math.floor(Math.random() * 12000)'), 'ExamRoom must stagger auto-submit jitter');
assert.ok(examSrc.includes('exam-theme-sepia'), 'ExamRoom must support Sepia reading theme');
assert.ok(examSrc.includes('isStimulusExpanded'), 'ExamRoom must support mobile collapsible stimulus');
assert.ok(examSrc.includes("e.key === 'ArrowRight'"), 'ExamRoom must support keyboard navigation');

// 5. Verify FormSoalModal.jsx Student Preview (Desktop & 360px Mobile)
const formSrc = read('components/FormSoalModal.jsx');
assert.ok(formSrc.includes("w-[360px]"), 'FormSoalModal must include 360px mobile student preview');

// 6. Verify AdminView.jsx Archive-then-Purge guard & concurrent load indicator
const adminSrc = read('views/AdminView.jsx');
assert.ok(adminSrc.includes('hasDownloadedBackup'), 'AdminView must require backup download before purge');
assert.ok(adminSrc.includes("confirmText.trim().toUpperCase() !== 'BERSIHKAN'"), 'AdminView must require BERSIHKAN confirmation');
assert.ok(adminSrc.includes('maxOverlapCount <= 150'), 'AdminView must warn on >150 overlapping concurrent students');

// 7. Unit test pure client-side Item Analysis calculator
const mockSoal = [
  { id_soal: 'q1', nomor_soal: 1, tipe_soal: 'PG', pertanyaan: '<p>Soal Mudah</p>' },
  { id_soal: 'q2', nomor_soal: 2, tipe_soal: 'PG', pertanyaan: '<p>Soal Sedang</p>' },
  { id_soal: 'q3', nomor_soal: 3, tipe_soal: 'URAIAN', pertanyaan: '<p>Soal Sukar</p>' }
];
const mockSiswa = [{ id_log: 'l1' }, { id_log: 'l2' }, { id_log: 'l3' }, { id_log: 'l4' }];
const mockJawaban = {
  l1: { q1: { jawaban_user: 'A', is_correct: true }, q2: { jawaban_user: 'B', is_correct: true }, q3: { jawaban_user: 'x', skor_diperoleh: 0 } },
  l2: { q1: { jawaban_user: 'A', is_correct: true }, q2: { jawaban_user: 'B', is_correct: true }, q3: { jawaban_user: 'y', skor_diperoleh: 5 } },
  l3: { q1: { jawaban_user: 'A', is_correct: true }, q2: { jawaban_user: 'C', is_correct: false }, q3: { jawaban_user: '' } },
  l4: { q1: { jawaban_user: 'A', is_correct: true }, q2: { jawaban_user: '' }, q3: { jawaban_user: 'z', skor_diperoleh: 0 } }
};

const result = computeClientItemAnalysis(mockSoal, mockSiswa, mockJawaban);
assert.equal(result.totalPeserta, 4);
assert.equal(result.items[0].pctBenar, 100);
assert.equal(result.items[0].kategori, 'Mudah');
assert.equal(result.items[1].pctBenar, 50);
assert.equal(result.items[1].kategori, 'Sedang');
assert.equal(result.items[1].kosong, 1);
assert.equal(result.items[2].pctBenar, 25);
assert.equal(result.items[2].kategori, 'Sukar');
assert.equal(result.hardestTop3[0].id_soal, 'q3');

console.log('ALL FREE-TIER ENHANCEMENT & ITEM ANALYSIS CHECKS PASSED (7/7)');
