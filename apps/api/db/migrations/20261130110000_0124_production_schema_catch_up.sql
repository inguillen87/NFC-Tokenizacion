-- 20261130110000_0124_production_schema_catch_up.sql
-- The production database was bootstrapped before several migrations whose
-- columns and tables the application reads (tags.product_id, batches.sku,
-- evidence anchor columns, loyalty experiences, ...), so some screens failed
-- with missing-column errors. This catch-up only ADDS what the migration chain
-- defines and production lacks: two enum types, the missing columns and six
-- tables with their constraints and indexes. Nothing is dropped, renamed or
-- rewritten; existing rows keep their values. Columns are added nullable
-- unless the chain gives them a default (the default fills existing rows).
-- Every step is guarded, so the migration is idempotent and harmless on a
-- schema that is already current.
--
-- Rollback (manual, only if required): drop the six new tables and the two
-- enum types, then drop the added columns listed in the postcheck.

DO $catch_up_preflight$
DECLARE v_missing text;
BEGIN
  SELECT string_agg(t, ',' ORDER BY t) INTO v_missing
  FROM unnest(ARRAY['audit_logs', 'batches', 'consumer_auth_challenges', 'evidence_anchors', 'leads', 'offline_scan_events', 'order_requests', 'product_passports', 'tags', 'tickets', 'webhook_endpoints', 'evidence_events', 'loyalty_members', 'loyalty_programs', 'rewards', 'consumers', 'tenants']) AS t
  WHERE to_regclass('public.' || t) IS NULL;
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'schema_catch_up_base_tables_missing' USING ERRCODE = '55000', DETAIL = v_missing;
  END IF;
END
$catch_up_preflight$;

DO $catch_up_types$
BEGIN
  IF to_regtype('public.booking_status') IS NULL THEN
    CREATE TYPE public.booking_status AS ENUM ('requested', 'confirmed', 'checked_in', 'cancelled', 'no_show');
  END IF;
  IF to_regtype('public.experience_status') IS NULL THEN
    CREATE TYPE public.experience_status AS ENUM ('draft', 'active', 'sold_out', 'cancelled', 'archived');
  END IF;
END
$catch_up_types$;

ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS after_json jsonb,
  ADD COLUMN IF NOT EXISTS before_json jsonb,
  ADD COLUMN IF NOT EXISTS entity_id text,
  ADD COLUMN IF NOT EXISTS entity_type text;

ALTER TABLE public.batches
  ADD COLUMN IF NOT EXISTS activated_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS chip_model text,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS quantity_active integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quantity_expected integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quantity_imported integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS revoked_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS sku text;

ALTER TABLE public.consumer_auth_challenges
  ADD COLUMN IF NOT EXISTS channel text,
  ADD COLUMN IF NOT EXISTS consumer_id uuid,
  ADD COLUMN IF NOT EXISTS purpose text;

ALTER TABLE public.evidence_anchors
  ADD COLUMN IF NOT EXISTS attempt_count integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS block_hash text,
  ADD COLUMN IF NOT EXISTS block_number bigint,
  ADD COLUMN IF NOT EXISTS canonicalization_version text,
  ADD COLUMN IF NOT EXISTS chain_id bigint,
  ADD COLUMN IF NOT EXISTS confirmations integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS confirmed_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS contract_address text,
  ADD COLUMN IF NOT EXISTS contract_version text,
  ADD COLUMN IF NOT EXISTS error_code text,
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS last_checked_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS memo_hash text,
  ADD COLUMN IF NOT EXISTS memo_json jsonb DEFAULT '{}'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS merkle_algorithm text,
  ADD COLUMN IF NOT EXISTS next_attempt_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS proof_id text,
  ADD COLUMN IF NOT EXISTS public_resource_id text,
  ADD COLUMN IF NOT EXISTS publisher_address text,
  ADD COLUMN IF NOT EXISTS submitted_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS tenant_id_hash text,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS interest text,
  ADD COLUMN IF NOT EXISTS role text,
  ADD COLUMN IF NOT EXISTS transcript text,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.offline_scan_events
  ADD COLUMN IF NOT EXISTS client_event_id text,
  ADD COLUMN IF NOT EXISTS local_verdict text,
  ADD COLUMN IF NOT EXISTS metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS observed_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS payload_hash text,
  ADD COLUMN IF NOT EXISTS reason text,
  ADD COLUMN IF NOT EXISTS server_verdict text DEFAULT 'SYNC_PENDING'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS sun_payload_hash text,
  ADD COLUMN IF NOT EXISTS sync_status text DEFAULT 'received'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS uid_hash text;

ALTER TABLE public.order_requests
  ADD COLUMN IF NOT EXISTS chip_model text,
  ADD COLUMN IF NOT EXISTS reseller_id uuid;

ALTER TABLE public.product_passports
  ADD COLUMN IF NOT EXISTS alcohol text,
  ADD COLUMN IF NOT EXISTS barrel_aging text,
  ADD COLUMN IF NOT EXISTS harvest text,
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS product_type text,
  ADD COLUMN IF NOT EXISTS quality_score text,
  ADD COLUMN IF NOT EXISTS varietal text;

ALTER TABLE public.tags
  ADD COLUMN IF NOT EXISTS last_city text,
  ADD COLUMN IF NOT EXISTS last_country text,
  ADD COLUMN IF NOT EXISTS last_lat double precision,
  ADD COLUMN IF NOT EXISTS last_lng double precision,
  ADD COLUMN IF NOT EXISTS product_id text,
  ADD COLUMN IF NOT EXISTS risk_score integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.tickets
  ADD COLUMN IF NOT EXISTS lead_id uuid;

ALTER TABLE public.webhook_endpoints
  ADD COLUMN IF NOT EXISTS secret_ct text;

CREATE TABLE IF NOT EXISTS public.experiences (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    tenant_id uuid NOT NULL,
    program_id uuid NOT NULL,
    title text NOT NULL,
    description text,
    vertical text,
    type text NOT NULL,
    location_name text,
    address text,
    city text,
    province text,
    country text,
    lat double precision,
    lng double precision,
    capacity integer,
    starts_at timestamp with time zone NOT NULL,
    ends_at timestamp with time zone,
    booking_policy_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    reward_id uuid,
    status public.experience_status DEFAULT 'draft'::public.experience_status NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.experience_bookings (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    tenant_id uuid NOT NULL,
    program_id uuid NOT NULL,
    experience_id uuid NOT NULL,
    member_id uuid NOT NULL,
    status public.booking_status DEFAULT 'requested'::public.booking_status NOT NULL,
    check_in_tap_event_id bigint,
    booking_code text,
    guests_count integer DEFAULT 1,
    metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.nexid_network_profiles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    consumer_id uuid NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    discoverability text DEFAULT 'private'::text NOT NULL,
    allow_cross_brand_recommendations boolean DEFAULT false NOT NULL,
    allow_partner_offers boolean DEFAULT false NOT NULL,
    profile_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.evidence_anchor_attempts (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    anchor_id uuid NOT NULL,
    attempt_no integer NOT NULL,
    chain_id bigint NOT NULL,
    contract_address text NOT NULL,
    signer_address text,
    nonce bigint,
    tx_hash text,
    status text DEFAULT 'pending'::text NOT NULL,
    receipt_status text,
    block_number bigint,
    block_hash text,
    error_code text,
    error_detail_sanitized text,
    submitted_at timestamp with time zone,
    checked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT evidence_anchor_attempts_attempt_no_check CHECK ((attempt_no > 0)),
    CONSTRAINT evidence_anchor_attempts_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'submitted'::text, 'confirmed'::text, 'reconciling'::text, 'failed'::text])))
);

CREATE TABLE IF NOT EXISTS public.evidence_anchor_members (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    anchor_id uuid NOT NULL,
    event_id uuid,
    event_hash text NOT NULL,
    leaf_index integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT evidence_anchor_members_leaf_index_check CHECK ((leaf_index >= 0))
);

CREATE TABLE IF NOT EXISTS public.iota_executor_publications (
    proof_id text NOT NULL,
    request_id text,
    status text NOT NULL,
    payload_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    response_json jsonb,
    tx_hash text,
    nonce bigint,
    block_number bigint,
    block_hash text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    protocol_version smallint DEFAULT 1 NOT NULL,
    payload_hash text,
    lease_token uuid,
    raw_transaction text,
    signer_address text,
    chain_id bigint,
    signed_at timestamp with time zone,
    broadcast_at timestamp with time zone,
    submitted_at timestamp with time zone,
    CONSTRAINT iota_executor_publications_payload_hash_check CHECK (((payload_hash IS NULL) OR (payload_hash ~ '^sha256:[0-9a-f]{64}$'::text))),
    CONSTRAINT iota_executor_publications_protocol_v2_required_check CHECK (((protocol_version = 1) OR ((request_id IS NOT NULL) AND (payload_hash IS NOT NULL) AND (lease_token IS NOT NULL) AND ((status = ANY (ARRAY['reserved'::text, 'failed'::text])) OR ((status = 'confirmed'::text) AND (response_json IS NOT NULL)) OR ((status = ANY (ARRAY['signed'::text, 'broadcast'::text, 'submitted'::text])) AND (raw_transaction IS NOT NULL) AND (tx_hash IS NOT NULL) AND (signer_address IS NOT NULL) AND (chain_id IS NOT NULL) AND (nonce IS NOT NULL) AND (signed_at IS NOT NULL)))))),
    CONSTRAINT iota_executor_publications_protocol_version_check CHECK ((protocol_version = ANY (ARRAY[1, 2]))),
    CONSTRAINT iota_executor_publications_raw_transaction_check CHECK (((raw_transaction IS NULL) OR (raw_transaction ~ '^0x([0-9a-f]{2})+$'::text))),
    CONSTRAINT iota_executor_publications_status_check CHECK ((status = ANY (ARRAY['reserved'::text, 'signed'::text, 'broadcast'::text, 'submitted'::text, 'confirmed'::text, 'failed'::text]))),
    CONSTRAINT iota_executor_publications_tx_hash_check CHECK (((tx_hash IS NULL) OR (tx_hash ~ '^0x[0-9a-f]{64}$'::text)))
);

DO $c_evidence_anchor_attempts_anchor_id_attempt_no_key$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'evidence_anchor_attempts_anchor_id_attempt_no_key' AND conrelid = 'public.evidence_anchor_attempts'::regclass) THEN
    ALTER TABLE ONLY public.evidence_anchor_attempts ADD CONSTRAINT evidence_anchor_attempts_anchor_id_attempt_no_key UNIQUE (anchor_id, attempt_no);
  END IF;
END
$c_evidence_anchor_attempts_anchor_id_attempt_no_key$;

DO $c_evidence_anchor_attempts_pkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'evidence_anchor_attempts_pkey' AND conrelid = 'public.evidence_anchor_attempts'::regclass) THEN
    ALTER TABLE ONLY public.evidence_anchor_attempts ADD CONSTRAINT evidence_anchor_attempts_pkey PRIMARY KEY (id);
  END IF;
END
$c_evidence_anchor_attempts_pkey$;

DO $c_evidence_anchor_members_anchor_id_event_hash_key$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'evidence_anchor_members_anchor_id_event_hash_key' AND conrelid = 'public.evidence_anchor_members'::regclass) THEN
    ALTER TABLE ONLY public.evidence_anchor_members ADD CONSTRAINT evidence_anchor_members_anchor_id_event_hash_key UNIQUE (anchor_id, event_hash);
  END IF;
END
$c_evidence_anchor_members_anchor_id_event_hash_key$;

DO $c_evidence_anchor_members_anchor_id_leaf_index_key$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'evidence_anchor_members_anchor_id_leaf_index_key' AND conrelid = 'public.evidence_anchor_members'::regclass) THEN
    ALTER TABLE ONLY public.evidence_anchor_members ADD CONSTRAINT evidence_anchor_members_anchor_id_leaf_index_key UNIQUE (anchor_id, leaf_index);
  END IF;
END
$c_evidence_anchor_members_anchor_id_leaf_index_key$;

DO $c_evidence_anchor_members_pkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'evidence_anchor_members_pkey' AND conrelid = 'public.evidence_anchor_members'::regclass) THEN
    ALTER TABLE ONLY public.evidence_anchor_members ADD CONSTRAINT evidence_anchor_members_pkey PRIMARY KEY (id);
  END IF;
END
$c_evidence_anchor_members_pkey$;

DO $c_experience_bookings_booking_code_key$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experience_bookings_booking_code_key' AND conrelid = 'public.experience_bookings'::regclass) THEN
    ALTER TABLE ONLY public.experience_bookings ADD CONSTRAINT experience_bookings_booking_code_key UNIQUE (booking_code);
  END IF;
END
$c_experience_bookings_booking_code_key$;

DO $c_experience_bookings_experience_id_member_id_key$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experience_bookings_experience_id_member_id_key' AND conrelid = 'public.experience_bookings'::regclass) THEN
    ALTER TABLE ONLY public.experience_bookings ADD CONSTRAINT experience_bookings_experience_id_member_id_key UNIQUE (experience_id, member_id);
  END IF;
END
$c_experience_bookings_experience_id_member_id_key$;

DO $c_experience_bookings_pkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experience_bookings_pkey' AND conrelid = 'public.experience_bookings'::regclass) THEN
    ALTER TABLE ONLY public.experience_bookings ADD CONSTRAINT experience_bookings_pkey PRIMARY KEY (id);
  END IF;
END
$c_experience_bookings_pkey$;

DO $c_experiences_pkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experiences_pkey' AND conrelid = 'public.experiences'::regclass) THEN
    ALTER TABLE ONLY public.experiences ADD CONSTRAINT experiences_pkey PRIMARY KEY (id);
  END IF;
END
$c_experiences_pkey$;

DO $c_iota_executor_publications_pkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'iota_executor_publications_pkey' AND conrelid = 'public.iota_executor_publications'::regclass) THEN
    ALTER TABLE ONLY public.iota_executor_publications ADD CONSTRAINT iota_executor_publications_pkey PRIMARY KEY (proof_id);
  END IF;
END
$c_iota_executor_publications_pkey$;

DO $c_nexid_network_profiles_consumer_id_key$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'nexid_network_profiles_consumer_id_key' AND conrelid = 'public.nexid_network_profiles'::regclass) THEN
    ALTER TABLE ONLY public.nexid_network_profiles ADD CONSTRAINT nexid_network_profiles_consumer_id_key UNIQUE (consumer_id);
  END IF;
END
$c_nexid_network_profiles_consumer_id_key$;

DO $c_nexid_network_profiles_pkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'nexid_network_profiles_pkey' AND conrelid = 'public.nexid_network_profiles'::regclass) THEN
    ALTER TABLE ONLY public.nexid_network_profiles ADD CONSTRAINT nexid_network_profiles_pkey PRIMARY KEY (id);
  END IF;
END
$c_nexid_network_profiles_pkey$;

DO $c_evidence_anchor_attempts_anchor_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'evidence_anchor_attempts_anchor_id_fkey' AND conrelid = 'public.evidence_anchor_attempts'::regclass) THEN
    ALTER TABLE ONLY public.evidence_anchor_attempts ADD CONSTRAINT evidence_anchor_attempts_anchor_id_fkey FOREIGN KEY (anchor_id) REFERENCES public.evidence_anchors(id) ON DELETE CASCADE;
  END IF;
END
$c_evidence_anchor_attempts_anchor_id_fkey$;

DO $c_evidence_anchor_members_anchor_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'evidence_anchor_members_anchor_id_fkey' AND conrelid = 'public.evidence_anchor_members'::regclass) THEN
    ALTER TABLE ONLY public.evidence_anchor_members ADD CONSTRAINT evidence_anchor_members_anchor_id_fkey FOREIGN KEY (anchor_id) REFERENCES public.evidence_anchors(id) ON DELETE CASCADE;
  END IF;
END
$c_evidence_anchor_members_anchor_id_fkey$;

DO $c_evidence_anchor_members_event_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'evidence_anchor_members_event_id_fkey' AND conrelid = 'public.evidence_anchor_members'::regclass) THEN
    ALTER TABLE ONLY public.evidence_anchor_members ADD CONSTRAINT evidence_anchor_members_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.evidence_events(id) ON DELETE RESTRICT;
  END IF;
END
$c_evidence_anchor_members_event_id_fkey$;

DO $c_experience_bookings_experience_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experience_bookings_experience_id_fkey' AND conrelid = 'public.experience_bookings'::regclass) THEN
    ALTER TABLE ONLY public.experience_bookings ADD CONSTRAINT experience_bookings_experience_id_fkey FOREIGN KEY (experience_id) REFERENCES public.experiences(id) ON DELETE CASCADE;
  END IF;
END
$c_experience_bookings_experience_id_fkey$;

DO $c_experience_bookings_member_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experience_bookings_member_id_fkey' AND conrelid = 'public.experience_bookings'::regclass) THEN
    ALTER TABLE ONLY public.experience_bookings ADD CONSTRAINT experience_bookings_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.loyalty_members(id) ON DELETE CASCADE;
  END IF;
END
$c_experience_bookings_member_id_fkey$;

DO $c_experience_bookings_program_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experience_bookings_program_id_fkey' AND conrelid = 'public.experience_bookings'::regclass) THEN
    ALTER TABLE ONLY public.experience_bookings ADD CONSTRAINT experience_bookings_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.loyalty_programs(id) ON DELETE CASCADE;
  END IF;
END
$c_experience_bookings_program_id_fkey$;

DO $c_experience_bookings_tenant_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experience_bookings_tenant_id_fkey' AND conrelid = 'public.experience_bookings'::regclass) THEN
    ALTER TABLE ONLY public.experience_bookings ADD CONSTRAINT experience_bookings_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON DELETE CASCADE;
  END IF;
END
$c_experience_bookings_tenant_id_fkey$;

DO $c_experiences_program_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experiences_program_id_fkey' AND conrelid = 'public.experiences'::regclass) THEN
    ALTER TABLE ONLY public.experiences ADD CONSTRAINT experiences_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.loyalty_programs(id) ON DELETE CASCADE;
  END IF;
END
$c_experiences_program_id_fkey$;

DO $c_experiences_reward_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experiences_reward_id_fkey' AND conrelid = 'public.experiences'::regclass) THEN
    ALTER TABLE ONLY public.experiences ADD CONSTRAINT experiences_reward_id_fkey FOREIGN KEY (reward_id) REFERENCES public.rewards(id) ON DELETE SET NULL;
  END IF;
END
$c_experiences_reward_id_fkey$;

DO $c_experiences_tenant_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'experiences_tenant_id_fkey' AND conrelid = 'public.experiences'::regclass) THEN
    ALTER TABLE ONLY public.experiences ADD CONSTRAINT experiences_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON DELETE CASCADE;
  END IF;
END
$c_experiences_tenant_id_fkey$;

DO $c_nexid_network_profiles_consumer_id_fkey$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'nexid_network_profiles_consumer_id_fkey' AND conrelid = 'public.nexid_network_profiles'::regclass) THEN
    ALTER TABLE ONLY public.nexid_network_profiles ADD CONSTRAINT nexid_network_profiles_consumer_id_fkey FOREIGN KEY (consumer_id) REFERENCES public.consumers(id) ON DELETE CASCADE;
  END IF;
END
$c_nexid_network_profiles_consumer_id_fkey$;

CREATE INDEX IF NOT EXISTS idx_evidence_anchor_members_event ON public.evidence_anchor_members USING btree (event_id, anchor_id) WHERE (event_id IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_iota_executor_publications_lease ON public.iota_executor_publications USING btree (status, updated_at) WHERE (status = ANY (ARRAY['reserved'::text, 'signed'::text, 'broadcast'::text, 'submitted'::text]));

CREATE INDEX IF NOT EXISTS idx_iota_executor_publications_status_updated ON public.iota_executor_publications USING btree (status, updated_at);

CREATE UNIQUE INDEX IF NOT EXISTS uq_evidence_anchor_attempts_signer_nonce ON public.evidence_anchor_attempts USING btree (chain_id, lower(signer_address), nonce) WHERE ((signer_address IS NOT NULL) AND (nonce IS NOT NULL));

CREATE UNIQUE INDEX IF NOT EXISTS uq_evidence_anchor_attempts_tx_hash ON public.evidence_anchor_attempts USING btree (lower(tx_hash)) WHERE (tx_hash IS NOT NULL);

CREATE UNIQUE INDEX IF NOT EXISTS uq_iota_executor_publications_request ON public.iota_executor_publications USING btree (request_id) WHERE (request_id IS NOT NULL);

CREATE UNIQUE INDEX IF NOT EXISTS uq_iota_executor_publications_signer_nonce ON public.iota_executor_publications USING btree (chain_id, lower(signer_address), nonce) WHERE ((chain_id IS NOT NULL) AND (signer_address IS NOT NULL) AND (nonce IS NOT NULL) AND (status = ANY (ARRAY['signed'::text, 'broadcast'::text, 'submitted'::text])));

CREATE UNIQUE INDEX IF NOT EXISTS uq_iota_executor_publications_tx_hash ON public.iota_executor_publications USING btree (lower(tx_hash)) WHERE (tx_hash IS NOT NULL);

DO $catch_up_postcheck$
DECLARE v_missing text;
BEGIN
  SELECT string_agg(v.t || '.' || v.c, ',' ORDER BY v.t, v.c) INTO v_missing
  FROM (VALUES ('audit_logs', 'after_json'), ('audit_logs', 'before_json'), ('audit_logs', 'entity_id'), ('audit_logs', 'entity_type'), ('batches', 'activated_at'), ('batches', 'chip_model'), ('batches', 'name'), ('batches', 'notes'), ('batches', 'quantity_active'), ('batches', 'quantity_expected'), ('batches', 'quantity_imported'), ('batches', 'revoked_at'), ('batches', 'sku'), ('consumer_auth_challenges', 'channel'), ('consumer_auth_challenges', 'consumer_id'), ('consumer_auth_challenges', 'purpose'), ('evidence_anchors', 'attempt_count'), ('evidence_anchors', 'block_hash'), ('evidence_anchors', 'block_number'), ('evidence_anchors', 'canonicalization_version'), ('evidence_anchors', 'chain_id'), ('evidence_anchors', 'confirmations'), ('evidence_anchors', 'confirmed_at'), ('evidence_anchors', 'contract_address'), ('evidence_anchors', 'contract_version'), ('evidence_anchors', 'error_code'), ('evidence_anchors', 'idempotency_key'), ('evidence_anchors', 'last_checked_at'), ('evidence_anchors', 'memo_hash'), ('evidence_anchors', 'memo_json'), ('evidence_anchors', 'merkle_algorithm'), ('evidence_anchors', 'next_attempt_at'), ('evidence_anchors', 'proof_id'), ('evidence_anchors', 'public_resource_id'), ('evidence_anchors', 'publisher_address'), ('evidence_anchors', 'submitted_at'), ('evidence_anchors', 'tenant_id_hash'), ('evidence_anchors', 'updated_at'), ('leads', 'interest'), ('leads', 'role'), ('leads', 'transcript'), ('leads', 'updated_at'), ('offline_scan_events', 'client_event_id'), ('offline_scan_events', 'local_verdict'), ('offline_scan_events', 'metadata_json'), ('offline_scan_events', 'observed_at'), ('offline_scan_events', 'payload_hash'), ('offline_scan_events', 'reason'), ('offline_scan_events', 'server_verdict'), ('offline_scan_events', 'sun_payload_hash'), ('offline_scan_events', 'sync_status'), ('offline_scan_events', 'uid_hash'), ('order_requests', 'chip_model'), ('order_requests', 'reseller_id'), ('product_passports', 'alcohol'), ('product_passports', 'barrel_aging'), ('product_passports', 'harvest'), ('product_passports', 'image_url'), ('product_passports', 'product_type'), ('product_passports', 'quality_score'), ('product_passports', 'varietal'), ('tags', 'last_city'), ('tags', 'last_country'), ('tags', 'last_lat'), ('tags', 'last_lng'), ('tags', 'product_id'), ('tags', 'risk_score'), ('tags', 'updated_at'), ('tickets', 'lead_id'), ('webhook_endpoints', 'secret_ct')) AS v(t, c)
  WHERE NOT EXISTS (
    SELECT 1 FROM information_schema.columns ic
    WHERE ic.table_schema = 'public' AND ic.table_name = v.t AND ic.column_name = v.c
  );
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'schema_catch_up_columns_missing' USING ERRCODE = '55000', DETAIL = v_missing;
  END IF;
  SELECT string_agg(t, ',' ORDER BY t) INTO v_missing
  FROM unnest(ARRAY['experiences', 'experience_bookings', 'nexid_network_profiles', 'evidence_anchor_attempts', 'evidence_anchor_members', 'iota_executor_publications']) AS t
  WHERE to_regclass('public.' || t) IS NULL;
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'schema_catch_up_tables_missing' USING ERRCODE = '55000', DETAIL = v_missing;
  END IF;
END
$catch_up_postcheck$;
