-- ==============================================================================
-- MIGRATION: Tambah kolom logo_sekolah pada tabel public.sekolah
-- Memindahkan pengaturan logo sekolah halaman login ke Akun Admin Sekolah.
-- ==============================================================================

ALTER TABLE public.sekolah
ADD COLUMN IF NOT EXISTS logo_sekolah TEXT;
