"use client";
import { useEffect, useState } from "react";
import { useSunLocale } from "./sun-locale-provider";

const copy = {
  "es-AR": {
    none: "Sin telemetría IoT asociada a este lote: no inferimos temperatura, humedad ni golpes sin evidencia.",
    withJourney: (n: number) => `Esta lectura no trae mediciones propias. La historia publicada del lote sí incluye ${n} ${n === 1 ? "sensor" : "sensores"}.`,
    open: "Ver la historia del lote",
  },
  en: {
    none: "No IoT telemetry is associated with this batch: we do not infer temperature, humidity or impacts without evidence.",
    withJourney: (n: number) => `This reading carries no measurements of its own. The published batch history does include ${n} ${n === 1 ? "sensor" : "sensors"}.`,
    open: "See the batch history",
  },
  "pt-BR": {
    none: "Nenhuma telemetria IoT associada a este lote: não inferimos temperatura, umidade nem impactos sem evidência.",
    withJourney: (n: number) => `Esta leitura não traz medições próprias. A história publicada do lote inclui ${n} ${n === 1 ? "sensor" : "sensores"}.`,
    open: "Ver a história do lote",
  },
} as const;

/**
 * Evita que el pasaporte se contradiga: si la lectura no trae sensores pero la empresa publicó
 * la historia del lote con sensores, se dice eso y se enlaza, en vez de afirmar que no hay telemetría.
 */
export function JourneyTelemetryNote({ tenant, bid, enabled }: { tenant: string; bid: string; enabled: boolean }) {
  const { locale } = useSunLocale();
  const [journey, setJourney] = useState<{ path: string; sensors: number } | null>(null);
  useEffect(() => {
    setJourney(null);
    if (!enabled || !tenant || !bid) return;
    const controller = new AbortController();
    fetch("/api/journey?" + new URLSearchParams({ tenant, bid }), { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => {
        const sensors = Number(b?.sensors) || 0;
        if (b?.ok && b.published && sensors > 0 && typeof b.path === "string" && b.path.startsWith("/historia/")) setJourney({ path: b.path, sensors });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [tenant, bid, enabled]);
  const c = copy[locale] ?? copy["es-AR"];
  const lang = locale === "en" ? "en" : locale === "pt-BR" ? "pt" : "es";
  return (
    <p role="status" data-testid="journey-telemetry-note" data-sun-server-evidence="true" className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
      {journey ? (
        <>
          {c.withJourney(journey.sensors)}{" "}
          <a href={`${journey.path}?lang=${lang}`} className="font-bold text-cyan-700 underline underline-offset-2 dark:text-cyan-300">{c.open} →</a>
        </>
      ) : c.none}
    </p>
  );
}
