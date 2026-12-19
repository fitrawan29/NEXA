import mammoth from 'mammoth';
import { compressHtmlEmbeddedImages } from './imageHelper.js';

/**
 * Client-side Word (.docx) question parser using mammoth.
 * Zero server/Supabase CPU cost. Automatically compresses embedded images to WebP.
 *
 * Supported .docx convention per question:
 *   1. Pertanyaan soal...
 *   A. Opsi A
 *   B. Opsi B
 *   C. Opsi C
 *   D. Opsi D
 *   E. Opsi E (opsional)
 *   Kunci: A   (atau Kunci: A, C untuk PGK; Kunci: Benar untuk BS; Kunci: teks untuk ISIAN)
 *   Tipe: PG   (opsional — otomatis terdeteksi jika ada opsi A-E / Benar-Salah / tanpa opsi)
 *   Bobot: 1   (opsional — default 1)
 */
export const parseWordSoalFile = async (file) => {
  if (!file) throw new Error('Pilih file Word (.docx) terlebih dahulu.');
  const arrayBuffer = await file.arrayBuffer();

  const { value: rawHtml } = await mammoth.convertToHtml({ arrayBuffer });
  const compressedHtml = await compressHtmlEmbeddedImages(rawHtml || '', 720, 720, 0.72);

  // Parse paragraphs using browser DOMParser
  const doc = new DOMParser().parseFromString(compressedHtml, 'text/html');
  const blocks = Array.from(doc.body.children).map(el => ({
    html: el.innerHTML.trim(),
    text: (el.textContent || '').replace(/\u00a0/g, ' ').trim()
  })).filter(b => b.text || b.html.includes('<img'));

  const parsedQuestions = [];
  let current = null;

  const finalizeCurrent = () => {
    if (!current || !current.pertanyaanParts.length) return;
    const pertanyaan = current.pertanyaanParts.join('<br/>').trim();
    const opsiEntries = ['A', 'B', 'C', 'D', 'E']
      .map(letter => current.opsiMap[letter])
      .filter(v => v !== undefined);

    let tipe = (current.tipe || '').toUpperCase().trim();
    const rawKunci = (current.kunci || '').trim();

    if (!tipe) {
      if (opsiEntries.length >= 2) {
        const multiKeys = rawKunci.split(/[,;]+/).map(s => s.trim().toUpperCase()).filter(Boolean);
        tipe = multiKeys.length > 1 ? 'PGK' : 'PG';
      } else if (/^(benar|salah)$/i.test(rawKunci)) {
        tipe = 'BS';
      } else if (rawKunci) {
        tipe = 'ISIAN';
      } else {
        tipe = 'URAIAN';
      }
    }

    let opsiJson = null;
    let kunciFinal = rawKunci;

    if (tipe === 'PG') {
      const padded = [...opsiEntries];
      while (padded.length < 4) padded.push('');
      opsiJson = JSON.stringify(padded);
      const letterIdx = ['A', 'B', 'C', 'D', 'E'].indexOf(rawKunci.toUpperCase());
      kunciFinal = letterIdx >= 0 && padded[letterIdx] ? padded[letterIdx] : (padded[0] || rawKunci);
    } else if (tipe === 'PGK') {
      const padded = [...opsiEntries];
      while (padded.length < 4) padded.push('');
      opsiJson = JSON.stringify(padded);
      const letters = rawKunci.split(/[,;]+/).map(s => s.trim().toUpperCase()).filter(Boolean);
      const matchedTexts = letters
        .map(lt => {
          const idx = ['A', 'B', 'C', 'D', 'E'].indexOf(lt);
          return idx >= 0 ? padded[idx] : lt;
        })
        .filter(Boolean);
      kunciFinal = JSON.stringify(matchedTexts);
    } else if (tipe === 'BS') {
      opsiJson = JSON.stringify(['Benar', 'Salah']);
      kunciFinal = /^salah$/i.test(rawKunci) ? 'Salah' : 'Benar';
    } else if (tipe === 'URAIAN') {
      opsiJson = null;
      kunciFinal = rawKunci || null;
    }

    parsedQuestions.push({
      tipe_soal: tipe,
      pertanyaan,
      opsi: opsiJson,
      kunci_jawaban: kunciFinal,
      bobot: Number(current.bobot) > 0 ? Number(current.bobot) : 1,
      gambar: null,
      id_narasi: null
    });
  };

  for (const blk of blocks) {
    const t = blk.text;
    const qStart = t.match(/^(\d{1,3})[.)]\s+(.*)$/);
    const optMatch = t.match(/^([A-Ea-e])[.)]\s+(.*)$/);
    const kunciMatch = t.match(/^(?:Kunci|Jawaban|Answer)\s*[:=]\s*(.+)$/i);
    const tipeMatch = t.match(/^(?:Tipe|Jenis)\s*[:=]\s*(.+)$/i);
    const bobotMatch = t.match(/^(?:Bobot|Skor)\s*[:=]\s*(\d+(?:\.\d+)?)$/i);

    if (qStart && !optMatch) {
      finalizeCurrent();
      const cleanedHtml = blk.html.replace(/^\s*\d{1,3}[.)]\s*/, '').trim();
      current = {
        pertanyaanParts: [cleanedHtml || qStart[2]],
        opsiMap: {},
        kunci: '',
        tipe: '',
        bobot: 1
      };
      continue;
    }

    if (!current) {
      current = {
        pertanyaanParts: [blk.html || t],
        opsiMap: {},
        kunci: '',
        tipe: '',
        bobot: 1
      };
      continue;
    }

    if (optMatch) {
      const letter = optMatch[1].toUpperCase();
      current.opsiMap[letter] = optMatch[2].trim();
    } else if (kunciMatch) {
      current.kunci = kunciMatch[1].trim();
    } else if (tipeMatch) {
      current.tipe = tipeMatch[1].trim();
    } else if (bobotMatch) {
      current.bobot = parseFloat(bobotMatch[1]) || 1;
    } else {
      current.pertanyaanParts.push(blk.html || t);
    }
  }

  finalizeCurrent();
  return parsedQuestions;
};
