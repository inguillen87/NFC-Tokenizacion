import fs from 'node:fs/promises';
import path from 'node:path';
import type { AppLocale } from "@product/config";
import { ProductExitLink } from "./product-exit-link";

type Locale = AppLocale;

type PackMeta = { key: string; tag: string; simulates: string; audience: string };

const COPY: Record<Locale, { title: string; subtitle: string; why215: string; why424: string; openLab: string; downloadCsv: string; downloadJson: string; sim: string; forWho: string }> = {
  "es-AR": { title: "Vertical Demo Library", subtitle: "Elegí rubro y probá un demo pack real con CSV + JSON.", why215: "NTAG215 supera QR/email/foto en experiencias low-cost de acceso, campañas y tracking simple.", why424: "NTAG424 DNA TagTamper aporta mensaje dinámico, control de replay y estado de tamper reportado cuando el portador y la integración lo soportan; no autentica por sí solo el producto físico.", openLab: "Abrir Demo Lab", downloadCsv: "Descargar CSV", downloadJson: "Descargar JSON", sim: "Simula", forWho: "Para" },
  "pt-BR": { title: "Vertical Demo Library", subtitle: "Escolha um setor e teste um pack real com CSV + JSON.", why215: "NTAG215 supera QR/e-mail/foto em jornadas low-cost de acesso, campanhas e tracking simples.", why424: "NTAG424 DNA TagTamper oferece mensagem dinâmica, controle de replay e estado de tamper informado quando o portador e a integração permitem; não autentica, por si só, o produto físico.", openLab: "Abrir Demo Lab", downloadCsv: "Baixar CSV", downloadJson: "Baixar JSON", sim: "Simula", forWho: "Para" },
  en: { title: "Vertical Demo Library", subtitle: "Choose a vertical and run a real CSV + JSON demo pack.", why215: "NTAG215 beats QR/email/photo for low-cost access, campaigns and simple tracking.", why424: "NTAG424 DNA TagTamper adds a dynamic message, replay controls and reported tamper state when the carrier and integration support them; it does not authenticate the physical product by itself.", openLab: "Open Demo Lab", downloadCsv: "Download CSV", downloadJson: "Download JSON", sim: "Simulates", forWho: "For" },
};

// Qué simula cada pack y para quién es, en el idioma de la página (antes quedaba en inglés en las tres versiones).
const PACK_META: Record<"wine" | "events" | "cosmetics" | "agro" | "pharma" | "luxury", Record<Locale, Omit<PackMeta, "key" | "tag">>> = {
  wine: {
    en: { simulates: "Bottle passport, reported uncork or tamper events and NFC message evidence.", audience: "wineries, export and premium retail" },
    "es-AR": { simulates: "Pasaporte de botella, eventos de descorche o tamper reportados y evidencia del mensaje NFC.", audience: "bodegas, exportación y retail premium" },
    "pt-BR": { simulates: "Passaporte da garrafa, eventos de abertura ou tamper informados e evidência da mensagem NFC.", audience: "vinícolas, exportação e varejo premium" },
  },
  events: {
    en: { simulates: "Wristband tap, valid/duplicate access and gate control.", audience: "event agencies and venue operators" },
    "es-AR": { simulates: "Toque de pulsera, acceso válido o duplicado y control de ingreso.", audience: "agencias de eventos y operadores de venues" },
    "pt-BR": { simulates: "Toque de pulseira, acesso válido ou duplicado e controle de entrada.", audience: "agências de eventos e operadores de espaços" },
  },
  cosmetics: {
    en: { simulates: "Cap opening, tamper signal and product passport.", audience: "cosmetics brands and distributors" },
    "es-AR": { simulates: "Apertura de tapa, señal de tamper y pasaporte de producto.", audience: "marcas de cosmética y distribuidores" },
    "pt-BR": { simulates: "Abertura da tampa, sinal de tamper e passaporte do produto.", audience: "marcas de cosméticos e distribuidores" },
  },
  agro: {
    en: { simulates: "Reported bag-tear signal, declared lot data and origin traceability.", audience: "agro input companies and cooperatives" },
    "es-AR": { simulates: "Señal reportada de rotura de bolsa, datos de lote declarados y trazabilidad de origen.", audience: "empresas de insumos agro y cooperativas" },
    "pt-BR": { simulates: "Sinal informado de rompimento do saco, dados de lote declarados e rastreabilidade de origem.", audience: "empresas de insumos agro e cooperativas" },
  },
  pharma: {
    en: { simulates: "Reported chain events, batch evidence and anti-replay checks.", audience: "pharma labs and regulated distributors" },
    "es-AR": { simulates: "Eventos de cadena reportados, evidencia de lote y controles anti-replay.", audience: "laboratorios y distribuidores regulados" },
    "pt-BR": { simulates: "Eventos de cadeia informados, evidência de lote e controles anti-replay.", audience: "laboratórios e distribuidores regulados" },
  },
  luxury: {
    en: { simulates: "Luxury tag evidence and a policy-gated ownership story.", audience: "luxury brands and activation partners" },
    "es-AR": { simulates: "Evidencia de etiqueta de lujo y una historia de ownership sujeta a política.", audience: "marcas de lujo y partners de activación" },
    "pt-BR": { simulates: "Evidência de etiqueta de luxo e uma história de ownership sujeita a política.", audience: "marcas de luxo e parceiros de ativação" },
  },
};

function metaByKey(key: string, locale: Locale = "en"): Omit<PackMeta, "key" | "tag"> {
  const family = (["wine", "events", "cosmetics", "agro", "pharma"] as const).find((name) => key.includes(name)) ?? "luxury";
  return PACK_META[family][locale] ?? PACK_META[family].en;
}

async function readPacks(locale: Locale) {
  const base = path.resolve(process.cwd(), 'public', 'demo');

  try {
    const stats = await fs.stat(base);
    if (!stats.isDirectory()) return [] as PackMeta[];
  } catch {
    return [] as PackMeta[];
  }

  const dirs = (await fs.readdir(base, { withFileTypes: true })).filter((d) => d.isDirectory());

  const packs = await Promise.all(
    dirs.map(async (d) => {
      const manifestPath = path.join(base, d.name, 'manifest.csv');
      try {
        const content = await fs.readFile(manifestPath, 'utf8');
        const lines = content.trim().split('\n');
        const headers = lines[0]?.split(',').map((h) => h.trim()) || [];
        const first = (lines[1] || '').split(',').map((v) => v.trim());
        const row = Object.fromEntries(headers.map((h, i) => [h, first[i] || '']));
        const meta = metaByKey(d.name, locale);
        return { key: d.name, tag: String(row.ic_type || 'UNKNOWN'), ...meta };
      } catch {
        return null;
      }
    })
  );

  return packs
    .filter((x): x is PackMeta => Boolean(x))
    .sort((a, b) => a.key.localeCompare(b.key));
}

export async function VerticalDemoLibrary({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const packs = await readPacks(locale);

  return (
    <section className="container-shell py-12 v3-space-y-4">
      <p className="text-xs uppercase tracking-[0.18em] text-cyan-300">{t.title}</p>
      <h2 className="text-2xl font-semibold text-white">{t.subtitle}</h2>
      <p className="text-sm text-slate-300">{t.why215}</p>
      <p className="text-sm text-slate-300">{t.why424}</p>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {packs.map((p) => (
          <article key={p.key} className="rounded-xl border border-white/10 bg-slate-900/70 p-4">
            <p className="text-xs text-cyan-300">{p.tag}</p>
            <h3 className="text-base font-semibold text-white mt-1">{p.key}</h3>
            <p className="mt-2 text-xs text-slate-300"><b>{t.sim}:</b> {p.simulates}</p>
            <p className="mt-1 text-xs text-slate-300"><b>{t.forWho}:</b> {p.audience}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <a className="rounded-md border border-white/10 p-2 text-slate-200" href={`/demo/${p.key}/manifest.csv`} download>{t.downloadCsv}</a>
              <a className="rounded-md border border-white/10 p-2 text-slate-200" href={`/demo/${p.key}/seed.json`} download>{t.downloadJson}</a>
            </div>
            <ProductExitLink kind="demoLab" className="mt-3 inline-block rounded-md border border-cyan-300/40 px-3 py-2 text-xs text-cyan-300">{t.openLab}</ProductExitLink>
          </article>
        ))}
      </div>
    </section>
  );
}
