"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, ImagePlus, Loader2, UploadCloud } from "lucide-react";

type SlotKey = "product" | "label" | "tag";
type AssetRow = {
  uidHex?: string | null;
  bid?: string | null;
  profile?: {
    productName?: string | null;
    skuLabel?: string | null;
    primaryImageUrl?: string | null;
    labelImageUrl?: string | null;
    galleryUrls?: string[] | null;
  } | null;
};
type ProductGroup = {
  key: string;
  bid: string;
  name: string;
  sku: string;
  uids: string[];
  current: Record<SlotKey, string | null>;
};
type Pending = { url: string; preview: string };

const SLOTS: { key: SlotKey; label: string; hint: string }[] = [
  { key: "product", label: "Foto del producto", hint: "La botella o el envase completo" },
  { key: "label", label: "Etiqueta", hint: "Frente de la etiqueta, bien de cerca" },
  { key: "tag", label: "Tag aplicado", hint: "Dónde va el tag o el precinto" },
];

const MAX_SIDE = 1600;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

/** Achica en el navegador y convierte a JPEG antes de subir: fotos de celular de 8 MB quedan en ~300 KB. */
async function compressImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo procesar la imagen en este navegador.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}

function groupProducts(rows: AssetRow[]): ProductGroup[] {
  const groups = new Map<string, ProductGroup>();
  for (const row of rows) {
    const uid = String(row.uidHex || "").trim();
    const bid = String(row.bid || "").trim();
    if (!uid || !bid) continue;
    const name = String(row.profile?.productName || "Producto sin nombre").trim();
    const sku = String(row.profile?.skuLabel || "").trim();
    const key = `${bid}|${name}|${sku}`;
    const group = groups.get(key) ?? {
      key, bid, name, sku, uids: [],
      current: {
        product: row.profile?.primaryImageUrl || null,
        label: row.profile?.labelImageUrl || null,
        tag: row.profile?.galleryUrls?.[0] || null,
      },
    };
    group.uids.push(uid);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export function ProductPhotoUploader({ tenantSlug, canWrite }: { tenantSlug: string; canWrite: boolean }) {
  const [groups, setGroups] = useState<ProductGroup[] | null>(null);
  const [selectedKey, setSelectedKey] = useState("");
  const [pending, setPending] = useState<Partial<Record<SlotKey, Pending>>>({});
  const [busySlot, setBusySlot] = useState<SlotKey | null>(null);
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const inputs = useRef<Partial<Record<SlotKey, HTMLInputElement | null>>>({});

  const load = useCallback(async () => {
    const query = tenantSlug ? `?tenant=${encodeURIComponent(tenantSlug)}&limit=100` : "?limit=100";
    try {
      const response = await fetch(`/api/admin/product-assets${query}`, { cache: "no-store" });
      const data = await response.json().catch(() => null);
      const rows = Array.isArray(data?.items) ? (data.items as AssetRow[]) : [];
      const next = groupProducts(rows);
      setGroups(next);
      setSelectedKey((current) => (current && next.some((group) => group.key === current) ? current : next[0]?.key || ""));
    } catch {
      setGroups([]);
      setMessage({ tone: "error", text: "No pudimos consultar tus productos." });
    }
  }, [tenantSlug]);

  useEffect(() => { void load(); }, [load]);

  const selected = useMemo(() => groups?.find((group) => group.key === selectedKey) ?? null, [groups, selectedKey]);
  useEffect(() => { setPending({}); setMessage(null); }, [selectedKey]);

  async function handleFile(slot: SlotKey, file: File | undefined) {
    if (!file || !canWrite) return;
    if (!ACCEPTED.includes(file.type)) {
      setMessage({ tone: "error", text: "Usá una foto JPG, PNG o WebP." });
      return;
    }
    setBusySlot(slot);
    setMessage(null);
    try {
      const dataBase64 = await compressImage(file);
      const response = await fetch("/api/admin/product-assets/files", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tenantSlug, kind: slot, dataBase64 }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.url) {
        const reason = data?.error === "product_media_storage_unavailable"
          ? "La carga de fotos todavía no está habilitada en tu cuenta."
          : data?.error === "image_too_large" ? "La foto es demasiado grande, aun achicada."
          : response.status === 403 ? "Tu perfil no tiene permiso para editar productos."
          : "No se pudo subir la foto. Probá de nuevo.";
        throw new Error(reason);
      }
      setPending((current) => ({ ...current, [slot]: { url: String(data.url), preview: `data:image/jpeg;base64,${dataBase64}` } }));
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof Error ? error.message : "No se pudo subir la foto." });
    } finally {
      setBusySlot(null);
    }
  }

  async function apply() {
    if (!selected || !canWrite) return;
    const payload: Record<string, unknown> = { tenantSlug, bid: selected.bid, uidHexes: selected.uids, assetSource: "tenant_upload" };
    if (pending.product) payload.imageUrl = pending.product.url;
    if (pending.label) payload.labelImageUrl = pending.label.url;
    if (pending.tag) payload.galleryUrls = [pending.tag.url];
    setApplying(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/product-assets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) throw new Error(response.status === 403 ? "Tu perfil no tiene permiso para editar productos." : "No se pudieron aplicar las fotos.");
      setMessage({ tone: "ok", text: `Listo: ${data.applied} ${data.applied === 1 ? "tag actualizado" : "tags actualizados"}. Ya se ven al escanear.` });
      setPending({});
      await load();
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof Error ? error.message : "No se pudieron aplicar las fotos." });
    } finally {
      setApplying(false);
    }
  }

  const pendingCount = Object.keys(pending).length;

  return (
    <section id="fotos" aria-labelledby="photo-uploader-title" data-testid="product-photo-uploader" className="rounded-2xl border border-white/10 bg-slate-950/55 p-5">
      <div className="flex flex-col gap-1">
        <p className="text-[11px] font-black uppercase tracking-[0.16em] text-cyan-200">Fotos del producto</p>
        <h2 id="photo-uploader-title" className="text-xl font-black text-white">Arrastrá las fotos y aplicalas a todo el producto</h2>
        <p className="text-sm text-slate-400">Elegí un producto, soltá las fotos y aplicalas de una vez a todos sus tags. Es lo que ve el consumidor al escanear.</p>
      </div>

      {groups === null ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl border border-white/10 bg-white/[0.02] motion-reduce:animate-none" aria-hidden="true" />
      ) : groups.length === 0 ? (
        <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm text-slate-400">Todavía no hay tags con ficha de producto en tu cuenta.</p>
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(260px,0.8fr)_2fr]">
          <div role="listbox" aria-label="Productos" className="flex max-h-[26rem] flex-col gap-1.5 overflow-y-auto pr-1">
            {groups.map((group) => {
              const complete = Boolean(group.current.product && group.current.label && group.current.tag);
              const active = group.key === selectedKey;
              return (
                <button
                  key={group.key}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => setSelectedKey(group.key)}
                  className={`flex items-center gap-3 rounded-xl border p-2 text-left transition ${active ? "border-cyan-300/50 bg-cyan-400/10" : "border-white/10 bg-white/[0.02] hover:border-white/20"}`}
                >
                  <span className="grid h-12 w-10 shrink-0 place-items-center overflow-hidden rounded-md border border-white/10 bg-slate-900">
                    {group.current.product ? <img src={group.current.product} alt="" className="h-full w-full object-cover" /> : <ImagePlus aria-hidden="true" className="h-4 w-4 text-slate-500" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-white">{group.name}</span>
                    <span className="block truncate text-xs text-slate-400">{group.uids.length} {group.uids.length === 1 ? "tag" : "tags"} · {group.sku || group.bid}</span>
                  </span>
                  {complete ? <CheckCircle2 aria-label="Fotos completas" className="h-4 w-4 shrink-0 text-emerald-300" /> : null}
                </button>
              );
            })}
          </div>

          {selected ? (
            <div className="min-w-0">
              <div className="grid gap-3 sm:grid-cols-3">
                {SLOTS.map((slot) => {
                  const next = pending[slot.key];
                  const shown = next?.preview || selected.current[slot.key];
                  const busy = busySlot === slot.key;
                  return (
                    <div key={slot.key}>
                      <p className="mb-1.5 text-xs font-bold text-slate-200">{slot.label}</p>
                      <button
                        type="button"
                        disabled={!canWrite || busy}
                        onClick={() => inputs.current[slot.key]?.click()}
                        onDragOver={(event) => { if (canWrite) event.preventDefault(); }}
                        onDrop={(event) => { event.preventDefault(); void handleFile(slot.key, event.dataTransfer.files?.[0]); }}
                        aria-label={`${slot.label}: elegir o soltar una foto`}
                        className={`group relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition ${next ? "border-emerald-300/60" : "border-white/15 hover:border-cyan-300/50"} bg-slate-900/60 disabled:cursor-not-allowed`}
                      >
                        {shown ? <img src={shown} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
                        <span className={`relative flex flex-col items-center gap-1.5 rounded-lg px-3 py-2 text-center text-xs ${shown ? "bg-black/60 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : "text-slate-400"}`}>
                          {busy ? <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" /> : <UploadCloud aria-hidden="true" className="h-5 w-5" />}
                          {busy ? "Subiendo…" : shown ? "Reemplazar" : slot.hint}
                        </span>
                        {next ? <span className="absolute left-2 top-2 rounded-full bg-emerald-400/90 px-2 py-0.5 text-[11px] font-black text-slate-950">Nueva</span> : null}
                      </button>
                      <input
                        ref={(element) => { inputs.current[slot.key] = element; }}
                        type="file"
                        accept={ACCEPTED.join(",")}
                        className="sr-only"
                        tabIndex={-1}
                        aria-label={`${slot.label}: archivo de imagen`}
                        onChange={(event) => { void handleFile(slot.key, event.target.files?.[0]); event.target.value = ""; }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p role="status" aria-live="polite" className={`text-sm ${message?.tone === "error" ? "text-rose-200" : message ? "text-emerald-200" : "text-slate-400"}`}>
                  {message?.text || (canWrite ? (pendingCount ? `${pendingCount} ${pendingCount === 1 ? "foto lista" : "fotos listas"} para aplicar.` : "Las fotos se achican automáticamente antes de subir.") : "Tu perfil puede ver las fotos, pero no cambiarlas.")}
                </p>
                <button
                  type="button"
                  disabled={!canWrite || !pendingCount || applying}
                  onClick={() => void apply()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-black text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {applying ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
                  Aplicar a {selected.uids.length} {selected.uids.length === 1 ? "tag" : "tags"}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
