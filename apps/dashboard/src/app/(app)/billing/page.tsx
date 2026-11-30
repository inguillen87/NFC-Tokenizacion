import { pricingPlans, productUrls } from "@product/config";
import { Badge, Card, SectionHeading } from "@product/ui";

export default function BillingPage() {
  return (
    <main className="space-y-8">
      <SectionHeading eyebrow="Plan" title="Planes de suscripción" description="Referencias recurrentes de software. Setup, hardware, encoding, rollout y gas se cotizan por alcance." />
      <section role="note" className="rounded-xl border border-amber-300/20 bg-amber-400/10 p-4 text-sm leading-6 text-amber-50">
        <strong className="block text-amber-100">Una suscripción no es el costo total de un piloto.</strong>
        <span>Estos valores ordenan la recurrencia de plataforma; la propuesta comercial debe separar implementación, tags, fábrica, logística, servicios y uso de redes públicas.</span>
        <a className="mt-2 block w-fit font-black text-cyan-200 underline underline-offset-4" href={`${productUrls.web}/pricing`} target="_blank" rel="noreferrer">Abrir pricing y calculadora pública</a>
      </section>
      <div className="grid gap-6 xl:grid-cols-3">
        {pricingPlans.map((p) => (
          <Card key={p.slug} className="flex h-full flex-col p-6">
            <Badge tone={p.slug === "enterprise" ? "amber" : "cyan"}>{p.badge}</Badge>
            <h3 className="mt-3 text-xl font-black text-white">{p.name}</h3>
            <p className="mt-2 text-lg font-black text-cyan-100">{p.monthlyLabel}</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">{p.description}</p>
            <p className="mt-3 rounded-lg border border-white/10 bg-slate-950/45 p-3 text-xs leading-5 text-slate-400">{p.unitExample}</p>
            <ul className="mt-4 space-y-2 text-sm text-slate-300">
              {p.features.map((feature) => <li key={feature} className="flex gap-2"><span aria-hidden="true" className="text-emerald-300">✓</span><span>{feature}</span></li>)}
            </ul>
          </Card>
        ))}
      </div>
    </main>
  );
}
