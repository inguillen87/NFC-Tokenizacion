-- 20270101210000_0129_iota_anchor_status_catch_up.sql
-- Production was bootstrapped with the evidence_anchor_status enum but never
-- received 0050, so the IOTA worker cannot mark a receipt as 'reconciling'.
-- PostgreSQL only lets a new enum value be used after the transaction that adds
-- it commits, so this stays alone; the indexes that use it are in 0130.
--
-- Additive and idempotent: no row is read or changed. Databases whose status
-- column is plain text have no enum and are left as they are.
DO $iota_anchor_status$
BEGIN
  IF to_regtype('public.evidence_anchor_status') IS NOT NULL THEN
    ALTER TYPE public.evidence_anchor_status ADD VALUE IF NOT EXISTS 'reconciling';
  END IF;
END
$iota_anchor_status$;
