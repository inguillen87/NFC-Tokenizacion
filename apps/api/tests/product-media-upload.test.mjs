import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { decodeProductMedia, sniffProductMediaType, productMediaKind, PRODUCT_MEDIA_MAX_BYTES, PRODUCT_MEDIA_ID_PATTERN } from "../src/lib/product-media.ts";

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46]);
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const webp = Buffer.concat([Buffer.from("RIFF"), Buffer.from([0, 0, 0, 0]), Buffer.from("WEBPVP8 ")]);

test("product media accepts only JPEG, PNG and WebP by their bytes", () => {
  assert.equal(sniffProductMediaType(jpeg), "image/jpeg");
  assert.equal(sniffProductMediaType(png), "image/png");
  assert.equal(sniffProductMediaType(webp), "image/webp");
  assert.equal(sniffProductMediaType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')), null);
  assert.equal(sniffProductMediaType(Buffer.from("GIF89a")), null);
});

test("product media decoding rejects empty, oversized and disguised uploads", () => {
  assert.deepEqual(decodeProductMedia(""), { ok: false, error: "image_required" });
  assert.equal(decodeProductMedia(`data:image/png;base64,${Buffer.from("<svg/>").toString("base64")}`).ok, false);
  const big = Buffer.alloc(PRODUCT_MEDIA_MAX_BYTES + 10, 0xff);
  big[0] = 0xff; big[1] = 0xd8; big[2] = 0xff;
  assert.deepEqual(decodeProductMedia(big.toString("base64")), { ok: false, error: "image_too_large" });
  const ok = decodeProductMedia(`data:image/jpeg;base64,${jpeg.toString("base64")}`);
  assert.equal(ok.ok, true);
  assert.equal(ok.contentType, "image/jpeg");
  assert.match(ok.sha256, /^[0-9a-f]{64}$/);
});

test("product media kinds and ids are strictly validated", () => {
  assert.equal(productMediaKind("label"), "label");
  assert.equal(productMediaKind("script"), null);
  assert.ok(PRODUCT_MEDIA_ID_PATTERN.test("3f2b8c1e-9a4d-4c2b-8e1f-0a1b2c3d4e5f"));
  assert.ok(!PRODUCT_MEDIA_ID_PATTERN.test("../../etc/passwd"));
});

test("upload and public routes keep permission, tenant scope and safe headers", async () => {
  const upload = await readFile(new URL("../src/app/admin/product-assets/files/route.ts", import.meta.url), "utf8");
  assert.match(upload, /checkAdminPermission\(req, "batch\.product\.configure"\) && checkAdminPermission\(req, "tokenization:write"\)/);
  assert.match(upload, /forcedTenantSlug \|\| /);
  assert.match(upload, /product_media_storage_unavailable/);
  const pub = await readFile(new URL("../src/app/public/product-media/[id]/route.ts", import.meta.url), "utf8");
  assert.match(pub, /PRODUCT_MEDIA_ID_PATTERN\.test/);
  assert.match(pub, /sniffProductMediaType\(bytes\)/);
  assert.match(pub, /"x-content-type-options": "nosniff"/);
  assert.match(pub, /sandbox/);
  const migration = await readFile(new URL("../db/migrations/20261130120000_0125_product_media_files.sql", import.meta.url), "utf8");
  assert.match(migration, /content_type IN \('image\/jpeg', 'image\/png', 'image\/webp'\)/);
  assert.doesNotMatch(migration, /image\/svg/);
});

test("asset saves merge media and manifest instead of replacing them", async () => {
  const route = await readFile(new URL("../src/app/admin/product-assets/route.ts", import.meta.url), "utf8");
  assert.match(route, /'media', COALESCE\(tag_profiles\.locale_data -> 'media', '\{\}'::jsonb\) \|\| COALESCE\(EXCLUDED\.locale_data -> 'media'/);
  assert.match(route, /'manifest', COALESCE\(tag_profiles\.locale_data -> 'manifest'/);
  assert.match(route, /media: compactRecord\(media\), manifest: compactRecord\(manifest\)/);
  assert.match(route, /uids\.length > 500/);
});
