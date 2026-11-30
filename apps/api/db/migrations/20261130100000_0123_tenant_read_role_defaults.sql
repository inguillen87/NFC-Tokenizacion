-- 20261130100000_0123_tenant_read_role_defaults.sql
-- Tenant administrators reached screens whose API routes require read
-- permissions that no server-owned role profile carried (the legacy presets
-- had them): incidents, digital ownership/tokenization, batches and logistics.
-- This adds those read-only defaults to tenant_owner and tenant_admin, and the
-- operational subset to operations_manager. It adds no write permission and no
-- key-vault access (supplier_orders:read stays out), does not materialize
-- per-user grants, leaves explicit allow/deny rows untouched, and is
-- idempotent; live sessions pick the defaults up on their next request.
--
-- Rollback (manual, only if required):
--   UPDATE public.enterprise_role_profiles
--   SET default_permissions = default_permissions
--     - 'incidents:read' - 'tokenization:read' - 'batches:read' - 'logistics:read',
--     updated_at = now()
--   WHERE code IN ('tenant_owner', 'tenant_admin', 'operations_manager');

DO $tenant_read_role_defaults_preflight$
DECLARE
  v_missing_codes text;
BEGIN
  IF to_regclass('public.enterprise_role_profiles') IS NULL THEN
    RAISE EXCEPTION 'tenant_read_role_defaults_requires_0096'
      USING ERRCODE = '55000';
  END IF;

  SELECT string_agg(expected.code, ',' ORDER BY expected.code)
  INTO v_missing_codes
  FROM (VALUES ('tenant_owner'), ('tenant_admin'), ('operations_manager')) AS expected(code)
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.enterprise_role_profiles profile
    WHERE profile.code = expected.code
      AND jsonb_typeof(profile.default_permissions) = 'array'
  );

  IF v_missing_codes IS NOT NULL THEN
    RAISE EXCEPTION 'tenant_read_role_defaults_profiles_invalid'
      USING ERRCODE = '55000', DETAIL = 'codes=' || v_missing_codes;
  END IF;
END
$tenant_read_role_defaults_preflight$;

WITH desired(code, permission) AS (
  VALUES
    ('tenant_owner', 'incidents:read'), ('tenant_owner', 'tokenization:read'),
    ('tenant_owner', 'batches:read'), ('tenant_owner', 'logistics:read'),
    ('tenant_admin', 'incidents:read'), ('tenant_admin', 'tokenization:read'),
    ('tenant_admin', 'batches:read'), ('tenant_admin', 'logistics:read'),
    ('operations_manager', 'incidents:read'), ('operations_manager', 'batches:read'),
    ('operations_manager', 'logistics:read')
),
missing AS (
  SELECT desired.code, jsonb_agg(desired.permission ORDER BY desired.permission) AS additions
  FROM desired
  JOIN public.enterprise_role_profiles profile ON profile.code = desired.code
  WHERE NOT (profile.default_permissions ? desired.permission)
  GROUP BY desired.code
)
UPDATE public.enterprise_role_profiles profile
SET default_permissions = profile.default_permissions || missing.additions,
    updated_at = now()
FROM missing
WHERE profile.code = missing.code;

DO $tenant_read_role_defaults_postcheck$
DECLARE
  v_missing text;
  v_vault text;
BEGIN
  SELECT string_agg(desired.code || ':' || desired.permission, ',' ORDER BY desired.code, desired.permission)
  INTO v_missing
  FROM (VALUES
    ('tenant_owner', 'incidents:read'), ('tenant_owner', 'tokenization:read'),
    ('tenant_owner', 'batches:read'), ('tenant_owner', 'logistics:read'),
    ('tenant_admin', 'incidents:read'), ('tenant_admin', 'tokenization:read'),
    ('tenant_admin', 'batches:read'), ('tenant_admin', 'logistics:read'),
    ('operations_manager', 'incidents:read'), ('operations_manager', 'batches:read'),
    ('operations_manager', 'logistics:read')
  ) AS desired(code, permission)
  JOIN public.enterprise_role_profiles profile ON profile.code = desired.code
  WHERE NOT (profile.default_permissions ? desired.permission);

  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'tenant_read_role_defaults_not_applied'
      USING ERRCODE = '55000', DETAIL = v_missing;
  END IF;

  SELECT string_agg(profile.code, ',' ORDER BY profile.code)
  INTO v_vault
  FROM public.enterprise_role_profiles profile
  WHERE profile.code IN ('tenant_admin', 'operations_manager')
    AND profile.default_permissions ? 'supplier_orders:read';

  IF v_vault IS NOT NULL THEN
    RAISE EXCEPTION 'tenant_read_role_defaults_unexpected_vault_read'
      USING ERRCODE = '55000', DETAIL = 'codes=' || v_vault;
  END IF;
END
$tenant_read_role_defaults_postcheck$;
