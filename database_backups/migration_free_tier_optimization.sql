-- ==============================================================================
-- MIGRATION P0: NEXA CBT — SUPABASE FREE TIER OPTIMIZATION & SECURITY HARDENING
-- ==============================================================================
-- Tujuan:
-- 1. Menghemat Egress (5 GB/bln) & request rate (NAT 429) lewat konsolidasi SQL RPC
-- 2. Menjaga ukuran DB (<500 MB) & Shared CPU/RAM (500 MB) lewat purge RPC & indeks
-- 3. Mengurangi overhead WAL dengan menonaktifkan REPLICA IDENTITY FULL tak terpakai
-- 4. Pengerasan Auth lewat pgcrypto bcrypt + SECURITY DEFINER RPC (backward-compatible)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. PERFORMA INDEKS TAMBAHAN (Mencegah Seq Scan pada tabel besar)
CREATE INDEX IF NOT EXISTS idx_audit_log_npsn_created ON public.audit_log (npsn, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_archive_created ON public.audit_log_archive (created_at);
CREATE INDEX IF NOT EXISTS idx_log_ujian_status_selesai ON public.log_ujian (status_ujian, waktu_selesai);
CREATE INDEX IF NOT EXISTS idx_log_ujian_waktu_login ON public.log_ujian (waktu_login);
CREATE INDEX IF NOT EXISTS idx_pengumuman_npsn_created ON public.pengumuman (npsn, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mata_pelajaran_npsn ON public.mata_pelajaran (npsn);
CREATE INDEX IF NOT EXISTS idx_guru_npsn ON public.guru (npsn);

-- 2. NONAKTIFKAN REPLICA IDENTITY FULL (Realtime WebSocket tidak dipakai di frontend)
-- Mengurangi penulisan WAL dan beban I/O pada Postgres Free Tier (500 MB RAM)
ALTER TABLE public.log_ujian REPLICA IDENTITY DEFAULT;
ALTER TABLE public.jadwal REPLICA IDENTITY DEFAULT;
ALTER TABLE public.pengumuman REPLICA IDENTITY DEFAULT;
ALTER TABLE public.sekolah REPLICA IDENTITY DEFAULT;
ALTER TABLE public.admin REPLICA IDENTITY DEFAULT;
ALTER TABLE public.absensi_ujian REPLICA IDENTITY DEFAULT;
ALTER TABLE public.pengawas_ruang REPLICA IDENTITY DEFAULT;

-- 3. SINKRONISASI submit_ujian_atomic (FOR UPDATE lock + idempotensi SELESAI)
CREATE OR REPLACE FUNCTION public.submit_ujian_atomic(
    p_id_log VARCHAR,
    p_jawaban_list JSONB,
    p_status_ujian VARCHAR,
    p_nilai_auto NUMERIC
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_status VARCHAR;
    v_is_blocked BOOLEAN;
    v_nilai_auto NUMERIC;
    v_effective_nilai NUMERIC;
BEGIN
    SELECT status_ujian, is_blocked, nilai_auto
      INTO v_status, v_is_blocked, v_nilai_auto
    FROM public.log_ujian
    WHERE id_log = p_id_log
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Log ujian dengan ID % tidak ditemukan.', p_id_log;
    END IF;

    IF v_status = 'SELESAI' THEN
        RETURN jsonb_build_object(
            'success', true,
            'already_submitted', true,
            'nilai_auto', CASE WHEN COALESCE(v_is_blocked, false) THEN 0 ELSE COALESCE(v_nilai_auto, 0) END,
            'message', 'Ujian sudah disubmit sebelumnya'
        );
    END IF;

    v_effective_nilai := CASE WHEN COALESCE(v_is_blocked, false) THEN 0 ELSE COALESCE(p_nilai_auto, 0) END;

    DELETE FROM public.jawaban_siswa WHERE id_log = p_id_log;

    IF p_jawaban_list IS NOT NULL
       AND jsonb_typeof(p_jawaban_list) = 'array'
       AND jsonb_array_length(p_jawaban_list) > 0 THEN
        INSERT INTO public.jawaban_siswa (
            id_jawaban, id_log, id_soal, jawaban_user, is_correct, skor_diperoleh
        )
        SELECT
            COALESCE(elem->>'id_jawaban', 'JWB-' || substr(md5(random()::text), 1, 9)),
            p_id_log,
            elem->>'id_soal',
            COALESCE(NULLIF(elem->>'jawaban_user', 'null'), ''),
            CASE WHEN lower(COALESCE(elem->>'is_correct', 'false')) IN ('true', 't', '1') THEN true ELSE false END,
            COALESCE(NULLIF(elem->>'skor_diperoleh', '')::NUMERIC, 0)
        FROM jsonb_array_elements(p_jawaban_list) AS elem;
    END IF;

    UPDATE public.log_ujian
    SET status_ujian = p_status_ujian,
        nilai_auto = v_effective_nilai,
        waktu_selesai = COALESCE(waktu_selesai, timezone('utc'::text, now()))
    WHERE id_log = p_id_log;

    RETURN jsonb_build_object('success', true, 'message', 'Ujian berhasil disubmit secara atomik');
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Gagal submit jawaban secara atomik: %', SQLERRM;
END;
$$;

-- 4. RPC: get_monitoring_summary (Hemat >95% Egress — COUNT jawaban di Postgres)
CREATE OR REPLACE FUNCTION public.get_monitoring_summary(
    p_id_jadwal VARCHAR,
    p_npsn VARCHAR
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_id_mapel VARCHAR;
    v_total_soal INT := 0;
    v_logs JSONB := '[]'::jsonb;
BEGIN
    SELECT id_mapel INTO v_id_mapel
    FROM public.jadwal
    WHERE id_jadwal = p_id_jadwal AND npsn = p_npsn
    LIMIT 1;

    IF v_id_mapel IS NOT NULL THEN
        SELECT COUNT(*)::INT INTO v_total_soal
        FROM public.soal_ujian
        WHERE id_mapel = v_id_mapel
          AND npsn = p_npsn
          AND COALESCE(tipe_soal, '') NOT IN ('NARASI', 'SKEMA_PENILAIAN', 'SKEMA_DEFAULT', 'MAPEL_ALLOC');
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    INTO v_logs
    FROM (
        SELECT
            l.id_log,
            l.id_jadwal,
            l.id_siswa,
            l.waktu_login,
            l.waktu_selesai,
            l.status_ujian,
            l.pelanggaran,
            l.is_blocked,
            l.nilai_auto,
            l.nilai_uraian,
            l.pelanggaran_detail,
            s.nama_lengkap,
            s.nisn,
            s.username,
            s.angkatan,
            s.kelas_paralel,
            COALESCE(NULLIF(s.kelas, ''), TRIM(COALESCE(s.angkatan, '') || ' ' || COALESCE(s.kelas_paralel, ''))) AS kelas,
            v_total_soal AS total_soal,
            COALESCE(jc.cnt, 0)::INT AS jawaban_count
        FROM public.log_ujian l
        INNER JOIN public.siswa s ON s.id_siswa = l.id_siswa
        LEFT JOIN (
            SELECT id_log, COUNT(*)::INT AS cnt
            FROM public.jawaban_siswa
            GROUP BY id_log
        ) jc ON jc.id_log = l.id_log
        WHERE l.id_jadwal = p_id_jadwal
          AND s.npsn = p_npsn
        ORDER BY l.waktu_login DESC NULLS LAST
    ) t;

    RETURN jsonb_build_object(
        'total_soal', v_total_soal,
        'logs', v_logs
    );
END;
$$;

-- 5. RPC: get_exam_heartbeat (Gabungkan 3 query polling ExamRoom menjadi 1 roundtrip)
CREATE OR REPLACE FUNCTION public.get_exam_heartbeat(
    p_id_log VARCHAR,
    p_session_token TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_log RECORD;
    v_db_token TEXT;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_now_ms BIGINT := (EXTRACT(EPOCH FROM v_now) * 1000)::BIGINT;
    v_db_uuid TEXT;
    v_req_uuid TEXT;
BEGIN
    SELECT
        l.id_log, l.id_jadwal, l.id_siswa, l.waktu_login, l.pelanggaran,
        l.is_blocked, l.status_ujian, l.nilai_auto,
        j.waktu_selesai, j.durasi_menit,
        s.session_token
    INTO v_log
    FROM public.log_ujian l
    LEFT JOIN public.jadwal j ON j.id_jadwal = l.id_jadwal
    LEFT JOIN public.siswa s ON s.id_siswa = l.id_siswa
    WHERE l.id_log = p_id_log
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'error', 'message', 'Log tidak ditemukan');
    END IF;

    IF p_session_token IS NOT NULL AND v_log.session_token IS NOT NULL THEN
        v_db_uuid := split_part(v_log.session_token, '|', 1);
        v_req_uuid := split_part(p_session_token, '|', 1);
        IF v_db_uuid <> '' AND v_req_uuid <> '' AND v_db_uuid <> v_req_uuid THEN
            RETURN jsonb_build_object(
                'status', 'error',
                'session_conflict', true,
                'message', 'Sesi tidak valid atau akun dibuka di perangkat lain.'
            );
        END IF;
        -- Perbarui timestamp sesi agar proteksi multi-login 3 menit tetap aktif selama ujian
        UPDATE public.siswa
        SET session_token = v_db_uuid || '|' || v_now_ms::TEXT
        WHERE id_siswa = v_log.id_siswa;
    END IF;

    RETURN jsonb_build_object(
        'status', 'success',
        'data', jsonb_build_object(
            'id_log', v_log.id_log,
            'id_jadwal', v_log.id_jadwal,
            'id_siswa', v_log.id_siswa,
            'waktu_login', v_log.waktu_login,
            'pelanggaran', COALESCE(v_log.pelanggaran, 0),
            'is_blocked', COALESCE(v_log.is_blocked, false),
            'status_ujian', v_log.status_ujian,
            'nilai_auto', v_log.nilai_auto,
            'waktu_selesai', v_log.waktu_selesai,
            'durasi_menit', v_log.durasi_menit,
            'serverNow', v_now
        )
    );
END;
$$;

-- 6. RPC: check_exam_queue_atomic (Gabungkan 3 query antrean + update menjadi 1 RPC)
CREATE OR REPLACE FUNCTION public.check_exam_queue_atomic(
    p_id_log VARCHAR,
    p_id_jadwal VARCHAR,
    p_max_capacity INT DEFAULT 50
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_log RECORD;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_cutoff TIMESTAMPTZ := v_now - INTERVAL '45 seconds';
    v_active_count INT := 0;
    v_ahead_count INT := 0;
    v_available_slots INT := 0;
BEGIN
    SELECT id_log, id_jadwal, id_siswa, status_ujian, pelanggaran, is_blocked, waktu_login, nilai_auto
    INTO v_log
    FROM public.log_ujian
    WHERE id_log = p_id_log
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'error', 'message', 'Data antrean tidak ditemukan.');
    END IF;

    IF v_log.status_ujian IN ('MEMULAI', 'SEDANG KERJA') THEN
        RETURN jsonb_build_object(
            'status', 'admitted',
            'id_log', v_log.id_log,
            'serverNow', v_now,
            'pelanggaran', COALESCE(v_log.pelanggaran, 0),
            'is_blocked', COALESCE(v_log.is_blocked, false),
            'dataLog', row_to_json(v_log)
        );
    END IF;

    SELECT COUNT(*)::INT INTO v_active_count
    FROM public.log_ujian
    WHERE id_jadwal = p_id_jadwal
      AND status_ujian = 'MEMULAI'
      AND waktu_login > v_cutoff;

    v_available_slots := GREATEST(0, p_max_capacity - v_active_count);

    SELECT COUNT(*)::INT INTO v_ahead_count
    FROM public.log_ujian
    WHERE id_jadwal = p_id_jadwal
      AND status_ujian = 'ANTRE'
      AND waktu_login < COALESCE(v_log.waktu_login, v_now);

    IF v_available_slots > 0 AND v_ahead_count < v_available_slots THEN
        UPDATE public.log_ujian
        SET status_ujian = 'MEMULAI',
            waktu_login = v_now
        WHERE id_log = p_id_log;

        RETURN jsonb_build_object(
            'status', 'admitted',
            'id_log', v_log.id_log,
            'serverNow', v_now,
            'pelanggaran', COALESCE(v_log.pelanggaran, 0),
            'is_blocked', false,
            'dataLog', jsonb_build_object(
                'id_log', v_log.id_log,
                'id_jadwal', v_log.id_jadwal,
                'id_siswa', v_log.id_siswa,
                'status_ujian', 'MEMULAI',
                'pelanggaran', COALESCE(v_log.pelanggaran, 0),
                'is_blocked', false,
                'waktu_login', v_now,
                'nilai_auto', v_log.nilai_auto
            )
        );
    END IF;

    RETURN jsonb_build_object(
        'status', 'queued',
        'position', v_ahead_count + 1,
        'current_count', v_active_count,
        'max_capacity', p_max_capacity,
        'waitSeconds', CASE WHEN v_ahead_count > 15 THEN 9 WHEN v_ahead_count > 5 THEN 6 ELSE 4 END
    );
END;
$$;

-- 7. RPC: get_analytics_summary (Agregasi SQL tanpa download full-table)
CREATE OR REPLACE FUNCTION public.get_analytics_summary()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_stats JSONB := '[]'::jsonb;
    v_concurrent INT := 0;
BEGIN
    SELECT COUNT(*)::INT INTO v_concurrent
    FROM public.log_ujian
    WHERE status_ujian = 'SEDANG KERJA';

    SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    INTO v_stats
    FROM (
        SELECT
            sc.npsn,
            sc.nama_sekolah,
            COALESCE(sw.cnt, 0)::INT AS total_siswa,
            COALESCE(gr.cnt, 0)::INT AS total_guru,
            COALESCE(sl.cnt, 0)::INT AS total_soal
        FROM public.sekolah sc
        LEFT JOIN (SELECT npsn, COUNT(*)::INT AS cnt FROM public.siswa GROUP BY npsn) sw ON sw.npsn = sc.npsn
        LEFT JOIN (SELECT npsn, COUNT(*)::INT AS cnt FROM public.guru GROUP BY npsn) gr ON gr.npsn = sc.npsn
        LEFT JOIN (
            SELECT npsn, COUNT(*)::INT AS cnt
            FROM public.soal_ujian
            WHERE COALESCE(tipe_soal, '') NOT IN ('NARASI', 'SKEMA_PENILAIAN', 'SKEMA_DEFAULT', 'MAPEL_ALLOC')
            GROUP BY npsn
        ) sl ON sl.npsn = sc.npsn
        ORDER BY sc.nama_sekolah ASC
    ) t;

    RETURN jsonb_build_object(
        'stats', v_stats,
        'concurrentUsers', v_concurrent
    );
END;
$$;

-- 8. RPC: purge_old_exam_data_rpc (Perbaikan bug created_at -> waktu_selesai/waktu_login, 0 egress)
CREATE OR REPLACE FUNCTION public.purge_old_exam_data_rpc(
    p_npsn VARCHAR,
    p_older_than_days INT DEFAULT 180
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_cutoff TIMESTAMPTZ := timezone('utc'::text, now()) - (GREATEST(1, p_older_than_days) || ' days')::INTERVAL;
    v_deleted_jawaban INT := 0;
    v_deleted_logs INT := 0;
    v_deleted_audit INT := 0;
BEGIN
    WITH target_logs AS (
        SELECT l.id_log
        FROM public.log_ujian l
        INNER JOIN public.jadwal j ON j.id_jadwal = l.id_jadwal
        WHERE j.npsn = p_npsn
          AND l.status_ujian = 'SELESAI'
          AND COALESCE(l.waktu_selesai, l.waktu_login) < v_cutoff
    ),
    del_jwb AS (
        DELETE FROM public.jawaban_siswa
        WHERE id_log IN (SELECT id_log FROM target_logs)
        RETURNING 1
    )
    SELECT COUNT(*)::INT INTO v_deleted_jawaban FROM del_jwb;

    WITH del_logs AS (
        DELETE FROM public.log_ujian l
        USING public.jadwal j
        WHERE j.id_jadwal = l.id_jadwal
          AND j.npsn = p_npsn
          AND l.status_ujian = 'SELESAI'
          AND COALESCE(l.waktu_selesai, l.waktu_login) < v_cutoff
        RETURNING 1
    )
    SELECT COUNT(*)::INT INTO v_deleted_logs FROM del_logs;

    WITH del_aud AS (
        DELETE FROM public.audit_log
        WHERE npsn = p_npsn
          AND created_at < v_cutoff
        RETURNING 1
    )
    SELECT COUNT(*)::INT INTO v_deleted_audit FROM del_aud;

    RETURN jsonb_build_object(
        'status', 'success',
        'deletedLogs', v_deleted_logs,
        'deletedJawaban', v_deleted_jawaban,
        'deletedAudit', v_deleted_audit,
        'cutoff', v_cutoff
    );
END;
$$;

-- 9. RPC: archive_audit_logs_rpc (Arsip & bersih-bersih log di server, 0 egress)
CREATE OR REPLACE FUNCTION public.archive_audit_logs_rpc(
    p_cutoff TIMESTAMPTZ
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_archived INT := 0;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
BEGIN
    WITH moved AS (
        DELETE FROM public.audit_log
        WHERE created_at < p_cutoff
        RETURNING id_audit, npsn, username, role, action, target, created_at
    ),
    ins AS (
        INSERT INTO public.audit_log_archive (
            id_archive, id_audit, npsn, username, role, action, target, created_at, archived_at
        )
        SELECT
            'ARC-' || upper(substr(md5(random()::text || id_audit::text), 1, 9)),
            id_audit, npsn, username, role, action, target, created_at, v_now
        FROM moved
        RETURNING 1
    )
    SELECT COUNT(*)::INT INTO v_archived FROM ins;

    DELETE FROM public.audit_log_archive
    WHERE created_at < (v_now - INTERVAL '30 days');

    RETURN jsonb_build_object(
        'status', 'success',
        'auditPurged', v_archived,
        'cutoff', p_cutoff
    );
END;
$$;

-- 10. RPC: auth_login_secure (Verifikasi bcrypt + auto-upgrade password plaintext untuk admin/guru/super_admin)
-- Catatan: Password siswa tetap dibiarkan kompatibel agar cetak Kartu Peserta (KartuUjianPrint.jsx) tetap berfungsi.
CREATE OR REPLACE FUNCTION public.auth_login_secure(
    p_role VARCHAR,
    p_username TEXT,
    p_password TEXT,
    p_npsn VARCHAR DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_rec JSONB;
    v_stored_pw TEXT;
    v_pw_ok BOOLEAN := false;
    v_id TEXT;
BEGIN
    IF p_role = 'super_admin' THEN
        SELECT to_jsonb(sa.*), sa.password, sa.username
        INTO v_rec, v_stored_pw, v_id
        FROM public.super_admin sa
        WHERE sa.username = p_username
        LIMIT 1;
    ELSIF p_role = 'admin' THEN
        SELECT to_jsonb(a.*), a.password, a.id_admin
        INTO v_rec, v_stored_pw, v_id
        FROM public.admin a
        WHERE a.username = p_username AND a.npsn = p_npsn
        LIMIT 1;
    ELSIF p_role = 'guru' THEN
        SELECT to_jsonb(g.*), g.password, g.id_guru
        INTO v_rec, v_stored_pw, v_id
        FROM public.guru g
        WHERE (g.username = p_username OR g.nip = p_username) AND g.npsn = p_npsn
        LIMIT 1;
    ELSIF p_role = 'siswa' THEN
        SELECT to_jsonb(s.*), s.password, s.id_siswa
        INTO v_rec, v_stored_pw, v_id
        FROM public.siswa s
        WHERE s.username = p_username AND s.npsn = p_npsn
        LIMIT 1;
    ELSE
        RETURN jsonb_build_object('status', 'error', 'message', 'Role tidak valid.');
    END IF;

    IF v_rec IS NULL OR v_stored_pw IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', 'Username, password, atau NPSN salah.');
    END IF;

    -- Dukung bcrypt ($2a$/$2b$/$2y$) sekaligus plaintext legacy
    IF v_stored_pw LIKE '$2a$%' OR v_stored_pw LIKE '$2b$%' OR v_stored_pw LIKE '$2y$%' THEN
        v_pw_ok := (crypt(p_password, v_stored_pw) = v_stored_pw);
    ELSE
        v_pw_ok := (v_stored_pw = p_password);
        -- Auto-upgrade password plaintext -> bcrypt untuk role staf/admin saat login berhasil
        IF v_pw_ok AND p_role IN ('super_admin', 'admin', 'guru') THEN
            IF p_role = 'super_admin' THEN
                UPDATE public.super_admin SET password = crypt(p_password, gen_salt('bf', 8)) WHERE username = v_id;
            ELSIF p_role = 'admin' THEN
                UPDATE public.admin SET password = crypt(p_password, gen_salt('bf', 8)) WHERE id_admin = v_id;
            ELSIF p_role = 'guru' THEN
                UPDATE public.guru SET password = crypt(p_password, gen_salt('bf', 8)) WHERE id_guru = v_id;
            END IF;
        END IF;
    END IF;

    IF NOT v_pw_ok THEN
        RETURN jsonb_build_object('status', 'error', 'message', 'Username, password, atau NPSN salah.');
    END IF;

    -- Hapus kolom password dari payload response demi keamanan
    v_rec := v_rec - 'password';

    RETURN jsonb_build_object('status', 'success', 'data', v_rec);
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_ujian_atomic(VARCHAR, JSONB, VARCHAR, NUMERIC) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_monitoring_summary(VARCHAR, VARCHAR) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_exam_heartbeat(VARCHAR, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.check_exam_queue_atomic(VARCHAR, VARCHAR, INT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_analytics_summary() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.purge_old_exam_data_rpc(VARCHAR, INT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.archive_audit_logs_rpc(TIMESTAMPTZ) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.auth_login_secure(VARCHAR, TEXT, TEXT, VARCHAR) TO anon, authenticated, service_role;
