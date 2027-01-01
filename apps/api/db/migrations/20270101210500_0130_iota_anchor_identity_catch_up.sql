-- 20270101210500_0130_iota_anchor_identity_catch_up.sql
-- 0124 added the IOTA V2 columns and tables to production, but not the unique
-- indexes and format checks that 0051/0056 define on evidence_anchors. Without
-- them "ON CONFLICT DO NOTHING" has nothing to conflict with, and the same
-- evidence could be reserved twice. This adds exactly what 0051/0056 define.
--
-- Additive and idempotent. It stops, without changing anything, if existing
-- rows would break a rule. It does NOT enable IOTA: ledger_providers is left
-- untouched and switching the provider on stays a separate owner decision.
--
-- Rollback (manual, only if required): drop the four indexes and the two
-- constraints named below.

DO $iota_anchor_identity_preflight$
DECLARE v_missing text;
BEGIN
  SELECT string_agg(c, ',' ORDER BY c) INTO v_missing
  FROM unnest(ARRAY['proof_id', 'idempotency_key', 'tx_hash', 'memo_hash', 'provider', 'status', 'next_attempt_at', 'updated_at']) AS c
  WHERE NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'evidence_anchors' AND column_name = c
  );
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'iota_anchor_identity_requires_0124' USING ERRCODE = '55000', DETAIL = v_missing;
  END IF;
  IF to_regtype('public.evidence_anchor_status') IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM pg_enum WHERE enumtypid = to_regtype('public.evidence_anchor_status') AND enumlabel = 'reconciling'
  ) THEN
    RAISE EXCEPTION 'iota_anchor_identity_requires_0129' USING ERRCODE = '55000';
  END IF;
  IF EXISTS (SELECT 1 FROM public.evidence_anchors WHERE provider = 'iota' AND proof_id IS NOT NULL GROUP BY lower(proof_id) HAVING count(*) > 1)
    OR EXISTS (SELECT 1 FROM public.evidence_anchors WHERE idempotency_key IS NOT NULL GROUP BY lower(idempotency_key) HAVING count(*) > 1)
    OR EXISTS (SELECT 1 FROM public.evidence_anchors WHERE tx_hash IS NOT NULL GROUP BY lower(tx_hash) HAVING count(*) > 1)
  THEN
    RAISE EXCEPTION 'iota_anchor_identity_duplicates_found' USING ERRCODE = '23505';
  END IF;
END
$iota_anchor_identity_preflight$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_evidence_anchors_iota_proof_id
  ON public.evidence_anchors (lower(proof_id))
  WHERE provider = 'iota' AND proof_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_evidence_anchors_idempotency_key
  ON public.evidence_anchors (lower(idempotency_key))
  WHERE idempotency_key IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_evidence_anchors_tx_hash
  ON public.evidence_anchors (lower(tx_hash))
  WHERE tx_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_evidence_anchors_reconciliation
  ON public.evidence_anchors (status, next_attempt_at, updated_at)
  WHERE provider = 'iota' AND status IN ('pending', 'submitted', 'reconciling');

DO $iota_anchor_identity_checks$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'evidence_anchors_iota_v2_proof_id_format' AND conrelid = 'public.evidence_anchors'::regclass
  ) THEN
    ALTER TABLE public.evidence_anchors ADD CONSTRAINT evidence_anchors_iota_v2_proof_id_format
      CHECK (proof_id IS NULL OR proof_id ~ '^0x[0-9a-fA-F]{64}$');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'evidence_anchors_iota_v2_memo_hash_format' AND conrelid = 'public.evidence_anchors'::regclass
  ) THEN
    ALTER TABLE public.evidence_anchors ADD CONSTRAINT evidence_anchors_iota_v2_memo_hash_format
      CHECK (memo_hash IS NULL OR memo_hash ~ '^sha256:[0-9a-fA-F]{64}$');
  END IF;
END
$iota_anchor_identity_checks$;

DO $iota_anchor_identity_postcheck$
DECLARE v_missing text;
BEGIN
  SELECT string_agg(i, ',' ORDER BY i) INTO v_missing
  FROM unnest(ARRAY[
    'uq_evidence_anchors_iota_proof_id', 'uq_evidence_anchors_idempotency_key',
    'uq_evidence_anchors_tx_hash', 'idx_evidence_anchors_reconciliation'
  ]) AS i
  WHERE to_regclass('public.' || i) IS NULL;
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'iota_anchor_identity_indexes_missing' USING ERRCODE = '55000', DETAIL = v_missing;
  END IF;
END
$iota_anchor_identity_postcheck$;
