-- ==============================================================================
-- MIGRATION P1: NEXA CBT — FITUR OPERASIONAL INTI (FREE-TIER SAFE)
-- ==============================================================================
-- 1. KKM Dinamis per mata pelajaran (mata_pelajaran.kkm)
-- 2. Remedial & Susulan via peserta_khusus JSONB pada jadwal (0 tabel baru)
-- 3. Kolom siap P2: jadwal.izinkan_review & soal_ujian.pembahasan
-- 4. RPC: perpanjang_waktu_ujian, paksa_selesai_ujian, promote_kelas_massal
-- ==============================================================================

ALTER TABLE public.mata_pelajaran ADD COLUMN IF NOT EXISTS kkm INT DEFAULT 75;
ALTER TABLE public.jadwal ADD COLUMN IF NOT EXISTS peserta_khusus JSONB DEFAULT NULL;
ALTER TABLE public.jadwal ADD COLUMN IF NOT EXISTS izinkan_review BOOLEAN DEFAULT false;
ALTER TABLE public.soal_ujian ADD COLUMN IF NOT EXISTS pembahasan TEXT DEFAULT NULL;

-- RPC 1: Perpanjang waktu ujian pada jadwal (otomatis terbaca siswa pada heartbeat berikutnya)
CREATE OR REPLACE FUNCTION public.perpanjang_waktu_ujian(
    p_id_jadwal VARCHAR,
    p_npsn VARCHAR,
    p_extra_minutes INT DEFAULT 10
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_minutes INT := GREATEST(1, LEAST(180, COALESCE(p_extra_minutes, 10)));
    v_new_selesai TIMESTAMPTZ;
    v_new_durasi INT;
BEGIN
    UPDATE public.jadwal
    SET waktu_selesai = COALESCE(waktu_selesai, timezone('utc'::text, now())) + (v_minutes || ' minutes')::INTERVAL,
        durasi_menit = COALESCE(durasi_menit, 60) + v_minutes
    WHERE id_jadwal = p_id_jadwal
      AND npsn = p_npsn
    RETURNING waktu_selesai, durasi_menit INTO v_new_selesai, v_new_durasi;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'error', 'message', 'Jadwal ujian tidak ditemukan.');
    END IF;

    RETURN jsonb_build_object(
        'status', 'success',
        'message', 'Waktu ujian berhasil diperpanjang +' || v_minutes || ' menit.',
        'waktu_selesai', v_new_selesai,
        'durasi_menit', v_new_durasi
    );
END;
$$;

-- RPC 2: Paksa selesai sesi ujian peserta tertentu
CREATE OR REPLACE FUNCTION public.paksa_selesai_ujian(
    p_id_log VARCHAR,
    p_npsn VARCHAR
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_updated INT := 0;
BEGIN
    UPDATE public.log_ujian l
    SET status_ujian = 'SELESAI',
        waktu_selesai = COALESCE(l.waktu_selesai, timezone('utc'::text, now()))
    FROM public.jadwal j
    WHERE l.id_jadwal = j.id_jadwal
      AND l.id_log = p_id_log
      AND j.npsn = p_npsn
      AND l.status_ujian <> 'SELESAI';

    GET DIAGNOSTICS v_updated = ROW_COUNT;

    IF v_updated = 0 THEN
        RETURN jsonb_build_object('status', 'error', 'message', 'Sesi tidak ditemukan atau sudah selesai.');
    END IF;

    RETURN jsonb_build_object('status', 'success', 'message', 'Sesi peserta berhasil dipaksa selesai.');
END;
$$;

-- RPC 3: Kenaikan kelas massal & kelulusan/arsip alumni (1 transaksi, 0 egress)
CREATE OR REPLACE FUNCTION public.promote_kelas_massal(
    p_npsn VARCHAR,
    p_from_angkatan VARCHAR,
    p_to_angkatan VARCHAR,
    p_archive_lulus BOOLEAN DEFAULT false
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_count INT := 0;
    v_target_angkatan VARCHAR := CASE WHEN p_archive_lulus THEN 'ALUMNI' ELSE TRIM(p_to_angkatan) END;
BEGIN
    IF TRIM(COALESCE(p_from_angkatan, '')) = '' THEN
        RETURN jsonb_build_object('status', 'error', 'message', 'Tingkat asal wajib dipilih.');
    END IF;
    IF NOT p_archive_lulus AND TRIM(COALESCE(v_target_angkatan, '')) = '' THEN
        RETURN jsonb_build_object('status', 'error', 'message', 'Tingkat tujuan wajib diisi.');
    END IF;

    UPDATE public.siswa
    SET angkatan = v_target_angkatan,
        kelas = TRIM(v_target_angkatan || ' ' || COALESCE(kelas_paralel, ''))
    WHERE npsn = p_npsn
      AND UPPER(TRIM(COALESCE(angkatan, ''))) = UPPER(TRIM(p_from_angkatan));

    GET DIAGNOSTICS v_count = ROW_COUNT;

    RETURN jsonb_build_object(
        'status', 'success',
        'updatedCount', v_count,
        'message', CASE
            WHEN p_archive_lulus THEN v_count || ' siswa tingkat ' || p_from_angkatan || ' berhasil diarsipkan sebagai ALUMNI.'
            ELSE v_count || ' siswa berhasil dinaikkan dari ' || p_from_angkatan || ' ke ' || v_target_angkatan || '.'
        END
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.perpanjang_waktu_ujian(VARCHAR, VARCHAR, INT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.paksa_selesai_ujian(VARCHAR, VARCHAR) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.promote_kelas_massal(VARCHAR, VARCHAR, VARCHAR, BOOLEAN) TO anon, authenticated, service_role;
