import { ELABEL_COPY, ELABEL_LOCALES, NUTRIENTS, formatAmount, highlightAllergens, textsFor, type ElabelLocale, type WineElabel } from "../lib/wine-elabel";

// Etiqueta electrónica: legible como una etiqueta impresa, sin seguimiento ni elementos de venta.
export function WineElabelView({ label, locale, basePath, sample = false }: { label: WineElabel; locale: ElabelLocale; basePath: string; sample?: boolean }) {
  const copy = ELABEL_COPY[locale];
  const { texts, translated } = textsFor(label, locale);
  const n = label.nutrition;
  const value = (key: (typeof NUTRIENTS)[number]) =>
    key === "energy" ? `${formatAmount(n.energyKj, locale, "kJ")} / ${formatAmount(n.energyKcal, locale, "kcal")}` : formatAmount(n[key], locale);
  const negligibleHidden = label.negligibleFatProteinSalt ? new Set(["fat", "saturates", "protein", "salt"]) : new Set<string>();
  const facts = [
    label.vintage ? [copy.vintage, label.vintage] : null,
    label.alcoholPct !== null ? [copy.alcohol, `${formatAmount(label.alcoholPct, locale, "% vol")}`] : null,
    label.netVolume ? [copy.volume, label.netVolume] : null,
  ].filter(Boolean) as string[][];

  // La etiqueta tiene colores propios y no cambia con el tema del sitio. Se usa text-[#ffffff] en lugar de
  // text-white porque el tema claro reasigna .text-white a un color oscuro y dejaba el título ilegible sobre el bordó.
  return (
    <main lang={locale} className="min-h-screen bg-[#f6f3ee] px-4 py-8 text-[#1d1a17] sm:py-12">
      <div className="mx-auto max-w-xl">
        <nav aria-label={copy.language} className="mb-6 flex flex-wrap justify-center gap-1.5">
          {ELABEL_LOCALES.map((code) => (
            <a key={code} href={`${basePath}?lang=${code}`} hrefLang={code} lang={code} aria-current={code === locale ? "true" : undefined}
              className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${code === locale ? "bg-[#5b1a2b] text-[#ffffff]" : "bg-white text-[#5b1a2b] ring-1 ring-[#5b1a2b]/20 hover:ring-[#5b1a2b]/50"}`}>
              {code}
            </a>
          ))}
        </nav>

        <article className="overflow-hidden rounded-3xl bg-white shadow-[0_20px_60px_-30px_rgba(91,26,43,.45)] ring-1 ring-black/5">
          <header className="border-b border-black/5 bg-gradient-to-br from-[#5b1a2b] to-[#3a0f1b] px-6 py-7 text-[#ffffff]">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/70">{copy.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-black leading-tight">{label.productName}</h1>
            {label.producer ? <p className="mt-1 text-sm text-white/80">{label.producer}</p> : null}
            {facts.length ? (
              <dl className="mt-5 flex flex-wrap gap-2">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex-1 rounded-xl bg-white/10 px-3 py-2" style={{ flexBasis: "auto" }}>
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-white/60">{k}</dt>
                    <dd className="whitespace-nowrap text-sm font-black">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </header>

          {sample ? <p role="note" className="bg-amber-100 px-6 py-3 text-sm font-semibold text-amber-900">{copy.sample}</p> : null}

          <section aria-labelledby="ingredients" className="px-6 py-6">
            <h2 id="ingredients" className="text-xs font-black uppercase tracking-[0.18em] text-[#5b1a2b]">{copy.ingredients}</h2>
            <p className="mt-3 text-lg leading-relaxed">
              {texts.ingredients.map((item, i) => (
                <span key={i}>
                  {highlightAllergens(item, texts.allergens).map((part, j) => part.allergen ? <strong key={j} className="font-black uppercase">{part.text}</strong> : <span key={j}>{part.text}</span>)}
                  {i < texts.ingredients.length - 1 ? ", " : "."}
                </span>
              ))}
            </p>
            {!translated ? <p className="mt-2 text-xs text-[#6b625a]">{copy.translationMissing}</p> : null}
            {texts.allergens.length ? (
              <p className="mt-4 text-sm"><span className="font-bold">{copy.allergens}:</span> {texts.allergens.join(", ")}</p>
            ) : null}
          </section>

          <section aria-labelledby="nutrition" className="border-t border-black/5 px-6 py-6">
            <div className="flex flex-wrap items-baseline justify-between gap-1.5">
              <h2 id="nutrition" className="text-xs font-black uppercase tracking-[0.18em] text-[#5b1a2b]">{copy.nutrition}</h2>
              <span className="whitespace-nowrap text-xs font-semibold text-[#6b625a]">{copy.per100}</span>
            </div>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {NUTRIENTS.filter((key) => !negligibleHidden.has(key)).map((key) => {
                  const sub = key === "saturates" || key === "sugars";
                  return (
                    <tr key={key} className="border-b border-black/5 last:border-0">
                      <th scope="row" className={`py-2.5 text-left font-semibold ${sub ? "pl-4 font-normal text-[#6b625a]" : ""}`}>{copy.rows[key]}</th>
                      <td className="py-2.5 text-right font-bold tabular-nums">{value(key)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {label.negligibleFatProteinSalt ? <p className="mt-3 text-xs text-[#6b625a]">{copy.negligible}</p> : null}
          </section>
        </article>

        <footer className="mt-6 space-y-1 text-center text-xs text-[#6b625a]">
          <p>{copy.declared}</p>
          <p>{copy.privacy}</p>
          <p className="pt-2 font-semibold tracking-wide text-[#6b625a]">nexID</p>
        </footer>
      </div>
    </main>
  );
}

export function WineElabelUnavailable({ locale }: { locale: ElabelLocale }) {
  const copy = ELABEL_COPY[locale];
  return (
    <main lang={locale} className="grid min-h-screen place-items-center bg-[#f6f3ee] px-4 text-[#1d1a17]">
      <div className="max-w-sm rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5">
        <h1 className="text-xl font-black">{copy.notFoundTitle}</h1>
        <p className="mt-2 text-sm text-[#6b625a]">{copy.notFoundBody}</p>
      </div>
    </main>
  );
}
