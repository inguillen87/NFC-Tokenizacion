-- 20261130090000_0122_tag_read_role_defaults.sql
-- Tenant administrators could not open the Tags inventory or a tag passport:
-- the dashboard destination requires tags:read, but no server-owned role
-- profile carried it (0096/0099 only seeded dotted enterprise capabilities and
-- the commercial grants). This adds the read-only tags:read default to the
-- tenant roles that operate tags day to day. It does not add tags:write,
-- does not materialize per-user grants and leaves explicit allow/deny rows
-- untouched; live sessions pick the default up on their next request.
--
-- Rollback (manual, only if required):
--   UPDATE public.enterprise_role_profiles
--   SET default_permissions = default_permissions - 'tags:read', updated_at = now()
--   WHERE code IN ('tenant_owner', 'tenant_admin', 'operations_manager');

DO $tag_read_role_defaults_preflight$
DECLARE
  v_missing_codes text;
BEGIN
  IF to_regclass('public.enterprise_role_profiles') IS NULL THEN
    RAISE EXCEPTION 'tag_read_role_defaults_requires_0096'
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
    RAISE EXCEPTION 'tag_read_role_defaults_profiles_invalid'
      USING ERRCODE = '55000', DETAIL = 'codes=' || v_missing_codes;
  END IF;
END
$tag_read_role_defaults_preflight$;

UPDATE public.enterprise_role_profiles
SET default_permissions = default_permissions || '["tags:read"]'::jsonb,
    updated_at = now()
WHERE code IN ('tenant_owner', 'tenant_admin', 'operations_manager')
  AND NOT (default_permissions ? 'tags:read');

DO $tag_read_role_defaults_postcheck$
DECLARE
  v_missing_codes text;
  v_write_codes text;
BEGIN
  SELECT string_agg(profile.code, ',' ORDER BY profile.code)
  INTO v_missing_codes
  FROM public.enterprise_role_profiles profile
  WHERE profile.code IN ('tenant_owner', 'tenant_admin', 'operations_manager')
    AND NOT (profile.default_permissions ? 'tags:read');

  IF v_missing_codes IS NOT NULL THEN
    RAISE EXCEPTION 'tag_read_role_defaults_not_applied'
      USING ERRCODE = '55000', DETAIL = 'codes=' || v_missing_codes;
  END IF;

  SELECT string_agg(profile.code, ',' ORDER BY profile.code)
  INTO v_write_codes
  FROM public.enterprise_role_profiles profile
  WHERE profile.default_permissions ? 'tags:write';

  IF v_write_codes IS NOT NULL THEN
    RAISE EXCEPTION 'tag_read_role_defaults_unexpected_tag_write'
      USING ERRCODE = '55000', DETAIL = 'codes=' || v_write_codes;
  END IF;
END
$tag_read_role_defaults_postcheck$;
