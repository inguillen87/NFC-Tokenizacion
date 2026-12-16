-- Premios por botella (o bidón): campañas por lote y reclamos únicos por unidad.
-- Modo 'batch_all': toda unidad del lote trae el premio. Modo 'golden': solo algunas, sin azar visible
-- para el comprador hasta el tap, con compromiso criptográfico publicado (sha256 del secreto) para auditar.
CREATE TABLE IF NOT EXISTS unit_prize_campaigns (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('batch_all', 'golden')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'ended')),
  prize_kind text NOT NULL CHECK (prize_kind IN ('tasting', 'event', 'discount', 'gift', 'points')),
  prize_title text NOT NULL,
  prize_description text,
  points_value integer CHECK (points_value IS NULL OR points_value BETWEEN 1 AND 100000),
  win_rate_bps integer CHECK (win_rate_bps IS NULL OR win_rate_bps BETWEEN 1 AND 10000),
  winners_total integer CHECK (winners_total IS NULL OR winners_total BETWEEN 1 AND 1000000),
  winners_remaining integer CHECK (winners_remaining IS NULL OR winners_remaining >= 0),
  draw_secret text NOT NULL,
  draw_commitment text NOT NULL,
  legal_terms_url text,
  free_entry_channel text,
  redeem_until timestamptz,
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (mode <> 'golden' OR (win_rate_bps IS NOT NULL AND winners_total IS NOT NULL AND legal_terms_url IS NOT NULL AND free_entry_channel IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_unit_prize_campaigns_batch ON unit_prize_campaigns(batch_id, status);
CREATE INDEX IF NOT EXISTS idx_unit_prize_campaigns_tenant ON unit_prize_campaigns(tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS unit_prize_claims (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  campaign_id uuid NOT NULL REFERENCES unit_prize_campaigns(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  uid_hex text NOT NULL,
  event_id uuid,
  outcome text NOT NULL CHECK (outcome IN ('won', 'no_prize')),
  redemption_code text UNIQUE,
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'redeemed', 'void')),
  redeemed_at timestamptz,
  redeemed_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, uid_hex),
  CHECK (outcome = 'won' OR redemption_code IS NULL)
);
CREATE INDEX IF NOT EXISTS idx_unit_prize_claims_campaign ON unit_prize_claims(campaign_id, outcome, status);
