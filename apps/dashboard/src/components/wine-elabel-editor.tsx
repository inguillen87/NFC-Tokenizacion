"use client";
import { useMemo, useRef, useState } from "react";
import { ExternalLink, Copy, Check, Languages, FlaskConical, Wine, Download, Sparkles, Globe2 } from "lucide-react";
import { completeTranslations, ELABEL_LANGUAGES as LANGS, marketLanguages, type ElabelLanguage as Lang } from "../lib/wine-elabel-languages";
import { marketSummary } from "../lib/markets";

const NUTRIENTS = [
  ["energyKcal", "Energía (kcal)", "kcal"],
  ["energyKj", "Energía (kJ)", "kJ"],
  ["fat", "Grasas", "g"],
  ["saturates", "de las cuales saturadas", "g"],
  ["carbohydrate", "Hidratos de carbono", "g"],
  ["sugars", "de los cuales azúcares", "g"],
  ["protein", "Proteínas", "g"],
  ["salt", "Sal", "g"],
] as const;
type NutrientKey = (typeof NUTRIENTS)[number][0];
const ALLERGEN_HINTS = ["sulfitos", "huevo", "leche"];

export type WineElabelEditorInitial = {
  elabel: Record<string, any> | null;
  product: { name: string | null; alcohol: string | null; bottle: string | null };
  publicPath: string;
  qrSvg?: string | null;
  /** Países donde se vende el lote: dicen qué idiomas hacen falta. */
  markets?: string[];
};

const lines = (value: string) => value.split(/\n|;/).map((item) => item.trim()).filter(Boolean);
const csv = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);
const num = (value: string) => (value.trim() === "" ? null : Number(value.replace(",", ".")));

export function WineElabelEditor({ bid, initial, publicOrigin }: { bid: string; initial: WineElabelEditorInitial; publicOrigin: string }) {
  const e = initial.elabel || {};
  const [productName, setProductName] = useState<string>(e.productName || "");
  const [ingredients, setIngredients] = useState<string>((e.ingredients || []).join("\n"));
  const [allergens, setAllergens] = useState<string>((e.allergens || []).join(", "));
  const [nutrition, setNutrition] = useState<Record<NutrientKey, string>>(
    Object.fromEntries(NUTRIENTS.map(([key]) => [key, e.nutrition?.[key] != null ? String(e.nutrition[key]) : ""])) as Record<NutrientKey, string>,
  );
  const [negligible, setNegligible] = useState<boolean>(e.negligibleFatProteinSalt === true);
  const [alcohol, setAlcohol] = useState<string>(e.alcoholPct != null ? String(e.alcoholPct) : (initial.product.alcohol || "").replace("%", ""));
  const [volume, setVolume] = useState<string>(e.netVolume || initial.product.bottle || "");
  const [translations, setTranslations] = useState<Record<Lang, { ingredients: string; allergens: string }>>(
    Object.fromEntries(LANGS.map(([code]) => [code, { ingredients: (e.translations?.[code]?.ingredients || []).join("\n"), allergens: (e.translations?.[code]?.allergens || []).join(", ") }])) as Record<Lang, { ingredients: string; allergens: string }>,
  );
  const [published, setPublished] = useState<boolean>(e.published === true);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const busy = useRef(false);
  const publicUrl = `${publicOrigin}${initial.publicPath}`;
  const qrSrc = useMemo(() => (initial.qrSvg && initial.qrSvg.trim().startsWith("<svg") ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(initial.qrSvg)}` : null), [initial.qrSvg]);

  const kcal = num(nutrition.energyKcal);
  const kjHint = kcal !== null && Number.isFinite(kcal) && !nutrition.energyKj ? Math.round(kcal * 4.184) : null;
  const ingredientList = useMemo(() => lines(ingredients), [ingredients]);
  const allergenList = useMemo(() => csv(allergens).map((a) => a.toLowerCase()), [allergens]);
  const ready = ingredientList.length > 0 && (nutrition.energyKcal.trim() !== "" || nutrition.energyKj.trim() !== "") && Boolean(productName.trim() || initial.product.name);
  const [suggestion, setSuggestion] = useState<string>("");
  const markets = initial.markets ?? [];
  const languages = useMemo(() => marketLanguages(markets, LANGS.filter(([code]) => lines(translations[code].ingredients).length).map(([code]) => code)), [markets, translations]);
  const [openLanguages, setOpenLanguages] = useState(languages.missing.length > 0);
  function suggestTranslations() {
    const result = completeTranslations(ingredientList, csv(allergens), translations);
    setTranslations(result.translations); setOpenLanguages(true);
    const names = result.completed.map((code) => LANGS.find(([item]) => item === code)![1].toLowerCase());
    setSuggestion(!ingredientList.length ? "Cargá primero los ingredientes en castellano."
      : [names.length ? `Completamos ${names.length === 1 ? names[0] : `${names.length} idiomas`}. Revisalos antes de publicar.` : "No quedaba ningún idioma para completar.", result.unknown.length ? `No tenemos traducción segura para: ${result.unknown.join(", ")}. Escribilo a mano en los idiomas vacíos.` : ""].filter(Boolean).join(" "));
  }
  const translatedCount = LANGS.filter(([code]) => lines(translations[code].ingredients).length).length;

  async function submit(publish: boolean) {
    if (busy.current) return;
    if (publish && !ready) { setMessage({ tone: "error", text: "Para publicar faltan ingredientes, la energía o el nombre del vino." }); return; }
    if (publish && !confirmed) { setMessage({ tone: "error", text: "Confirmá que la bodega declara estos datos antes de publicar." }); return; }
    busy.current = true; setPending(true); setMessage(null);
    const body = {
      published: publish,
      productName: productName.trim() || undefined,
      defaultLocale: "es",
      ingredients: ingredientList,
      allergens: csv(allergens),
      nutrition: Object.fromEntries(NUTRIENTS.map(([key]) => [key, num(nutrition[key])])),
      negligibleFatProteinSalt: negligible,
      alcoholPct: num(alcohol),
      netVolume: volume.trim() || undefined,
      translations: Object.fromEntries(LANGS.map(([code]) => [code, { ingredients: lines(translations[code].ingredients), allergens: csv(translations[code].allergens) }])),
    };
    try {
      const response = await fetch(`/api/admin/batches/${encodeURIComponent(bid)}/e-label`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true) {
        const reason = result?.reason === "wine_elabel_incomplete" ? "Faltan datos obligatorios para publicar." : response.status === 403 ? "Tu usuario no tiene permiso para configurar este lote." : "No se confirmó el guardado. Revisá la conexión y volvé a intentar.";
        throw new Error(reason);
      }
      setPublished(publish); setConfirmed(false);
      setMessage({ tone: "ok", text: publish ? "Etiqueta publicada. El QR del lote ya puede apuntar a esta dirección." : "Borrador guardado. La etiqueta pública no cambia hasta que publiques." });
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof Error && error.name !== "TimeoutError" ? error.message : "La conexión se interrumpió. Consultá el estado antes de repetir." });
    } finally { busy.current = false; setPending(false); }
  }

  async function copyUrl() {
    try { await navigator.clipboard.writeText(publicUrl); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* el enlace sigue visible para copiar a mano */ }
  }

  const field = "w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-rose-300/60 focus:ring-2 focus:ring-rose-300/20 disabled:opacity-60";
  const card = "rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-[0_20px_60px_-40px_rgba(244,63,94,.5)]";
  const label = "text-[11px] font-black uppercase tracking-[0.16em] text-slate-400";

  return (
    <section className="mx-auto mt-6 max-w-6xl space-y-5" data-testid="wine-elabel-editor">
      <header className={`${card} flex flex-wrap items-start justify-between gap-4 bg-gradient-to-br from-rose-950/60 to-slate-900/70`}>
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-rose-200"><Wine className="h-4 w-4" aria-hidden="true" /> Etiqueta electrónica · Unión Europea</p>
          <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl">Ingredientes e información nutricional</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">Para vinos que se venden en la UE: la lista de ingredientes y la declaración nutricional pueden mostrarse con un QR en la etiqueta. Esta página pública no registra visitas ni muestra publicidad.</p>
        </div>
        <span className={`rounded-full px-3 py-1.5 text-xs font-black ${published ? "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-300/30" : "bg-slate-400/10 text-slate-300 ring-1 ring-white/10"}`} data-testid="wine-elabel-status">{published ? "Publicada" : "Sin publicar"}</span>
      </header>

      <div className={`${card} flex flex-wrap items-center gap-x-4 gap-y-2 !py-4`} data-testid="wine-elabel-markets">
        <Globe2 className="h-5 w-5 shrink-0 text-rose-200" aria-hidden="true" />
        <p className="min-w-0 flex-1 basis-72 text-sm leading-relaxed text-slate-300">
          {!markets.length ? <><strong className="text-white">¿En qué países se vende este lote?</strong> Con ese dato te decimos qué idiomas le faltan a la etiqueta.</>
            : languages.missing.length ? <><strong className="text-white">{languages.missing.length === 1 ? `Falta el ${languages.missing[0].name}` : `Faltan ${languages.missing.length} idiomas: ${languages.missing.map((item) => item.name).join(", ")}`}.</strong> El lote se vende en {marketSummary(markets)}.</>
              : languages.inUnion && !languages.unsupported.length ? <><strong className="text-white">Están los idiomas de tus mercados.</strong> El lote se vende en {marketSummary(markets)}.</>
                : languages.inUnion ? <><strong className="text-white">El lote se vende en {marketSummary(markets)}.</strong></>
                  : <><strong className="text-white">Este lote no se vende en la Unión Europea.</strong> Podés dejar la etiqueta lista igual.</>}
          {languages.unsupported.length ? <> La etiqueta todavía no está disponible en {languages.unsupported.map((item) => item.name).join(", ")}: para esos países imprimí los datos en el envase.</> : null}
        </p>
        {!markets.length ? <a href={`/batches/${encodeURIComponent(bid)}?${new URLSearchParams({ tenant: initial.publicPath.split("/")[2] ?? "" })}#batch-market`} className="inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-bold text-rose-100 ring-1 ring-rose-300/40 transition hover:bg-rose-400/15">Elegir países</a>
          : languages.missing.length ? <button type="button" onClick={suggestTranslations} disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-rose-100 ring-1 ring-rose-300/40 transition hover:bg-rose-400/15 disabled:opacity-50 motion-safe:active:scale-[.97]"><Sparkles className="h-4 w-4" aria-hidden="true" />Completar</button> : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-5">
          <div className={card}>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="sm:col-span-3 space-y-1.5"><span className={label}>Nombre del vino</span><input className={field} value={productName} onChange={(ev) => setProductName(ev.target.value)} placeholder={initial.product.name || "Ej.: Gran Reserva Malbec"} disabled={pending} /></label>
              <label className="space-y-1.5"><span className={label}>Alcohol (% vol)</span><input className={field} inputMode="decimal" value={alcohol} onChange={(ev) => setAlcohol(ev.target.value)} placeholder="13,5" disabled={pending} /></label>
              <label className="space-y-1.5 sm:col-span-2"><span className={label}>Contenido</span><input className={field} value={volume} onChange={(ev) => setVolume(ev.target.value)} placeholder="750 ml" disabled={pending} /></label>
            </div>
          </div>

          <div className={card}>
            <label className="block space-y-1.5"><span className={label}>Ingredientes · uno por línea, de mayor a menor cantidad</span>
              <textarea className={`${field} min-h-[8rem] leading-relaxed`} value={ingredients} onChange={(ev) => setIngredients(ev.target.value)} placeholder={"Uvas\nconservante: sulfitos\nregulador de acidez: ácido tartárico"} disabled={pending} />
            </label>
            <label className="mt-4 block space-y-1.5"><span className={label}>Alérgenos · separados por coma</span>
              <input className={field} value={allergens} onChange={(ev) => setAllergens(ev.target.value)} placeholder="sulfitos" disabled={pending} />
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ALLERGEN_HINTS.map((hint) => {
                const on = allergenList.includes(hint);
                return <button key={hint} type="button" disabled={pending} aria-pressed={on} onClick={() => setAllergens(on ? csv(allergens).filter((a) => a.toLowerCase() !== hint).join(", ") : [...csv(allergens), hint].join(", "))}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition motion-safe:active:scale-95 ${on ? "bg-rose-400/20 text-rose-100 ring-1 ring-rose-300/40" : "bg-white/5 text-slate-300 ring-1 ring-white/10 hover:bg-white/10"}`}>{on ? "✓ " : "+ "}{hint}</button>;
              })}
            </div>
          </div>

          <div className={card}>
            <div className="flex items-center justify-between"><p className={`${label} inline-flex items-center gap-2`}><FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> Información nutricional · por 100 ml</p></div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {NUTRIENTS.map(([key, name, unit]) => (
                <label key={key} className={`space-y-1 ${key === "saturates" || key === "sugars" ? "sm:pl-4" : ""}`}>
                  <span className="text-xs font-semibold text-slate-300">{name}</span>
                  <div className="relative"><input className={`${field} pr-12 tabular-nums`} inputMode="decimal" value={nutrition[key]} onChange={(ev) => setNutrition({ ...nutrition, [key]: ev.target.value })} placeholder={key === "energyKj" && kjHint ? `${kjHint} (calculado)` : "0"} disabled={pending || (negligible && ["fat", "saturates", "protein", "salt"].includes(key))} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">{unit}</span></div>
                </label>
              ))}
            </div>
            <label className="mt-4 flex items-start gap-2 text-sm text-slate-300"><input type="checkbox" className="mt-1" checked={negligible} onChange={(ev) => setNegligible(ev.target.checked)} disabled={pending} />Grasas, grasas saturadas, proteínas y sal en cantidades insignificantes (se muestra la leyenda en lugar de esas filas).</label>
          </div>

          <details className={card} open={openLanguages} onToggle={(ev) => setOpenLanguages(ev.currentTarget.open)}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-black text-white"><span className="inline-flex items-center gap-2"><Languages className="h-4 w-4 text-rose-200" aria-hidden="true" /> Traducciones de ingredientes</span><span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-slate-300">{translatedCount} de {LANGS.length}</span></summary>
            <p className="mt-2 text-xs text-slate-400">La página elige el idioma del navegador del comprador. Sin traducción, muestra el castellano y lo avisa.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" onClick={suggestTranslations} disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-400/15 px-4 text-sm font-bold text-rose-100 ring-1 ring-rose-300/40 transition hover:bg-rose-400/25 disabled:opacity-50 motion-safe:active:scale-[.97]"><Sparkles className="h-4 w-4" aria-hidden="true" />Completar idiomas vacíos</button>
              <p role="status" className="min-w-0 flex-1 basis-56 text-xs leading-relaxed text-slate-300">{suggestion || "Usa los términos habituales de las etiquetas de vino. No cambia lo que ya escribiste."}</p>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {LANGS.map(([code, name]) => (
                <fieldset key={code} className="space-y-2 rounded-2xl border border-white/10 p-3">
                  <legend className="px-1 text-xs font-black uppercase tracking-wider text-slate-300">{name}</legend>
                  <textarea className={`${field} min-h-[6.5rem]`} value={translations[code].ingredients} onChange={(ev) => setTranslations({ ...translations, [code]: { ...translations[code], ingredients: ev.target.value } })} placeholder="Un ingrediente por línea" disabled={pending} />
                  <input className={field} value={translations[code].allergens} onChange={(ev) => setTranslations({ ...translations, [code]: { ...translations[code], allergens: ev.target.value } })} placeholder="Alérgenos" disabled={pending} />
                </fieldset>
              ))}
            </div>
          </details>
        </div>

        {/* div y no aside: el tema claro les pone fondo blanco a los aside y tapaba las esquinas. */}
        <div className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <div className="overflow-hidden rounded-3xl bg-[#f6f3ee] text-[#1d1a17] shadow-xl ring-1 ring-black/10" aria-label="Vista previa">
            <div className="bg-gradient-to-br from-[#5b1a2b] to-[#3a0f1b] px-5 py-5 text-[#ffffff]">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">Vista previa</p>
              <p className="mt-1 text-xl font-black">{productName.trim() || initial.product.name || "Nombre del vino"}</p>
              <p className="mt-1 text-xs text-white/70">{[alcohol && `${alcohol}% vol`, volume].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="space-y-4 bg-white px-5 py-5 text-sm">
              <div><p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#5b1a2b]">Ingredientes</p>
                <p className="mt-1 leading-relaxed">{ingredientList.length ? ingredientList.map((item, i) => <span key={i}>{allergenList.some((a) => item.toLowerCase().includes(a)) ? <strong className="uppercase">{item}</strong> : item}{i < ingredientList.length - 1 ? ", " : "."}</span>) : <span className="text-[#8a8077]">Sin ingredientes cargados.</span>}</p></div>
              <div><p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#5b1a2b]">Por 100 ml</p>
                <p className="mt-1 font-bold tabular-nums">{nutrition.energyKj || kjHint || "—"} kJ / {nutrition.energyKcal || "—"} kcal</p></div>
            </div>
          </div>

          <div className={card}>
            <p className={label}>QR para la etiqueta</p>
            {qrSrc ? <div className="mt-3 flex items-center gap-4"><img src={qrSrc} alt={`QR de la etiqueta electrónica del lote ${bid}`} className="h-28 w-28 rounded-xl bg-white p-1.5" data-testid="wine-elabel-qr" /><p className="text-xs leading-relaxed text-slate-400">Imprimilo junto a las demás menciones obligatorias de la etiqueta y probá la lectura con un celular antes de imprimir.</p></div> : null}
            <p className="mt-2 break-all rounded-xl bg-slate-950/60 px-3 py-2 font-mono text-xs text-slate-200" data-testid="wine-elabel-public-url">{publicUrl}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => void copyUrl()} className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10 motion-safe:active:scale-95">{copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}{copied ? "Copiado" : "Copiar"}</button>
              {qrSrc ? <a href={qrSrc} download={`etiqueta-electronica-${bid}.svg`} className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10"><Download className="h-3.5 w-3.5" aria-hidden="true" />Descargar QR (SVG)</a> : null}
              <a href={published ? publicUrl : `${publicOrigin}/e/ejemplo`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10"><ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />{published ? "Ver etiqueta pública" : "Ver ejemplo"}</a>
            </div>
          </div>

          <div className={card}>
            <label className="flex items-start gap-2 text-sm text-slate-300"><input type="checkbox" className="mt-1" checked={confirmed} onChange={(ev) => setConfirmed(ev.target.checked)} disabled={pending} />Confirmo que la bodega declara estos datos para el vino del lote {bid}.</label>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={() => void submit(false)} disabled={pending} className="rounded-xl bg-white/5 px-4 py-2.5 text-sm font-black text-white ring-1 ring-white/15 transition hover:bg-white/10 disabled:opacity-50 motion-safe:active:scale-[.98]">Guardar borrador</button>
              <button type="button" onClick={() => void submit(true)} disabled={pending || !ready} className="rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-black text-white shadow-lg shadow-rose-900/40 transition hover:bg-rose-400 disabled:opacity-50 motion-safe:active:scale-[.98]" data-testid="wine-elabel-publish">{pending ? "Guardando…" : published ? "Actualizar publicación" : "Publicar"}</button>
            </div>
            {published ? <button type="button" onClick={() => void submit(false)} disabled={pending} className="mt-2 w-full text-xs font-semibold text-slate-400 underline-offset-4 hover:text-slate-200 hover:underline">Despublicar (vuelve a borrador)</button> : null}
            <p role="status" aria-live="polite" className={`mt-3 text-sm ${message?.tone === "error" ? "text-rose-200" : "text-emerald-200"}`}>{message?.text || ""}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
