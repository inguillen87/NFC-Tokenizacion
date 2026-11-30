-- 0125: archivos de imagen del producto (foto, etiqueta, tag aplicado) subidos por la empresa.
-- Se guardan en la base para no depender de un almacenamiento externo durante el piloto.
-- Solo JPEG, PNG o WebP (nunca SVG), hasta 3 MiB, deduplicados por empresa y hash.

CREATE TABLE IF NOT EXISTS public.product_media_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  content_type text NOT NULL,
  byte_size integer NOT NULL,
  sha256 text NOT NULL,
  bytes bytea NOT NULL,
  kind text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_media_files_content_type_check CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  CONSTRAINT product_media_files_size_check CHECK (byte_size > 0 AND byte_size <= 3145728 AND byte_size = octet_length(bytes)),
  CONSTRAINT product_media_files_sha256_check CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  CONSTRAINT product_media_files_kind_check CHECK (kind IS NULL OR kind IN ('product', 'label', 'tag', 'gallery'))
);

CREATE UNIQUE INDEX IF NOT EXISTS product_media_files_tenant_sha256_key
  ON public.product_media_files (tenant_id, sha256);

CREATE INDEX IF NOT EXISTS product_media_files_tenant_created_idx
  ON public.product_media_files (tenant_id, created_at DESC);

DO $product_media_files_postcheck$
BEGIN
  IF to_regclass('public.product_media_files') IS NULL THEN
    RAISE EXCEPTION 'product_media_files_missing' USING ERRCODE = '55000';
  END IF;
END
$product_media_files_postcheck$;
