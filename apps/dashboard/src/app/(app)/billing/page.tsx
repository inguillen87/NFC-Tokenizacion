import { pricingPlans, productUrls } from "@product/config";
import { Badge, Card, SectionHeading } from "@product/ui";

type PlanCopy = { description: string; note: string; features: string[]; limits?: string[] };

// Copy del panel en castellano. La lista compartida de planes (precios, slugs) sigue siendo la fuente de verdad.
const PLAN_COPY_ES: Record<string, PlanCopy> = {
  basic: {
    description: "Tags de marketing, eventos, fidelización y seguimiento básico del producto.",
    note: "Precio del software. Setup, tags, grabado y servicios se cotizan aparte.",
    features: ["Registro de escaneos", "Panel básico", "Experiencias al escanear (tap a web)"],
    limits: ["Sin protección criptográfica contra copias"],
  },
  secure: {
    description: "Verificación criptográfica de cada escaneo, alertas de copia o reutilización, estado de apertura (TT) y lotes seguros.",
    note: "Precio del software. Setup, tags 424, grabado y servicios se cotizan aparte.",
    features: [
      "Validación criptográfica de cada escaneo (SUN)",
      "Solo tags registrados en tu lote",
      "Alertas de copia y duplicados",
      "Claves propias por lote",
      "Seguimiento de apertura (TT) reportada",
    ],
  },
  enterprise: {
    description: "Reventa, marca propia, APIs, gobierno de accesos y capa de identidad digital.",
    note: "Implementación, SLA y despliegue se definen tras una revisión técnica, según alcance y contrato.",
    features: [
      "Panel para revendedores",
      "Marca propia (white label)",
      "Credenciales de API",
      "Webhooks",
      "Certificados digitales",
      "SLA y soporte tras la revisión técnica",
    ],
  },
};

export default function BillingPage() {
  return (
    <main className="space-y-8">
      <SectionHeading eyebrow="Plan" title="Planes de suscripción" description="Precios de referencia del software por mes. Setup, tags, grabado, puesta en marcha y comisiones de red se cotizan según el alcance." />
      <section role="note" className="rounded-xl border border-amber-300/20 bg-amber-400/10 p-4 text-sm leading-6 text-amber-50">
        <strong className="block text-amber-100">Una suscripción no es el costo total de un piloto.</strong>
        <span className="text-slate-200">La propuesta comercial separa implementación, tags, fábrica, logística, servicios y uso de redes públicas.</span>
        <a className="mt-2 block w-fit font-black text-cyan-200 underline underline-offset-4" href={`${productUrls.web}/pricing`} target="_blank" rel="noreferrer">Ver precios y calculadora pública</a>
      </section>
      <div className="grid gap-6 xl:grid-cols-3">
        {pricingPlans.map((p) => {
          const copy = PLAN_COPY_ES[p.slug];
          const features = copy?.features ?? p.features;
          return (
            <Card key={p.slug} className="flex h-full flex-col p-6">
              <Badge tone={p.slug === "enterprise" ? "amber" : "cyan"}>{p.badge}</Badge>
              <h3 className="mt-3 text-xl font-black text-white">{p.name}</h3>
              <p className="mt-2 text-lg font-black text-cyan-100">{p.monthlyLabel}</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">{copy?.description ?? p.description}</p>
              <ul className="mt-4 space-y-2 text-sm text-slate-300">
                {features.map((feature) => <li key={feature} className="flex gap-2"><span aria-hidden="true" className="text-emerald-300">✓</span><span>{feature}</span></li>)}
                {(copy?.limits ?? []).map((limit) => <li key={limit} className="flex gap-2 text-slate-400"><span aria-hidden="true" className="text-amber-300">–</span><span>{limit}</span></li>)}
              </ul>
              <p className="mt-auto pt-4 text-xs leading-5 text-slate-400">{copy?.note ?? p.unitExample}</p>
            </Card>
          );
        })}
      </div>
    </main>
  );
}
