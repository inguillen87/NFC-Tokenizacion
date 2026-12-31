import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@product/ui";
import { getWebI18n } from "../../lib/locale";
import { buildPublicPageMetadata } from "../../lib/public-page-metadata";
import { MarketingPageIntro } from "../../components/marketing-page-intro";
import { PublicSiteHeader } from "../../components/public-site-header";
import { ArrowRight, Briefcase, Building2, Landmark, Rocket, ShieldCheck, UserRound } from "lucide-react";

type AudienceCard = {
  audience: string;
  icon: "brands" | "reseller" | "government" | "customer";
  hook: string;
  sell: string[];
  // Lo que la persona NO va a tener que atravesar (se muestra como una tranquilidad, no como advertencia).
  avoid: string;
  cta: string;
};

type AudienceCopy = {
  eyebrow: string;
  title: string;
  description: string;
  jumpTitle: string;
  cards: AudienceCard[];
  investorTitle: string;
  investorBullets: string[];
  investorNote: string;
  buyerFlowTitle: string;
  buyerFlow: string[];
  intentTitle: string;
  intentCards: Array<{ title: string; body: string; href: string; kind: "internal" | "product" | "lead" }>;
  assistantCta: string;
  demoCta: string;
  lens: string;
  exploreCta: string;
};

const iconByAudience = {
  brands: Building2,
  reseller: Briefcase,
  government: Landmark,
  customer: UserRound,
} as const;

const copyByLocale: Record<"es-AR" | "pt-BR" | "en", AudienceCopy> = {
  "es-AR": {
    eyebrow: "Por audiencia",
    title: "Una misma plataforma, contada según quién decide",
    description: "nexID es una plataforma modular. Te mostramos primero lo que más pesa para tu rol.",
    jumpTitle: "Elegí tu rol",
    cards: [
      {
        audience: "Empresas / marcas",
        icon: "brands",
        hook: "Lo primero: ingresos protegidos, postventa y control de canal.",
        sell: ["Señales de riesgo y control de canal.", "Passport por unidad para postventa y CRM.", "Ownership digital, garantía y activaciones bajo política."],
        avoid: "Sin jerga cripto ni tokenización financiera para empezar.",
        cta: "Abrir docs de producto",
      },
      {
        audience: "Reseller / integrador",
        icon: "reseller",
        hook: "Lo primero: margen recurrente, setup cobrable y guías por rubro.",
        sell: ["Modelo white-label y multi-tenant.", "Márgenes en setup + hardware + SaaS recurrente.", "Guías por rubro (vino, eventos, cosmética, documentos)."],
        avoid: "Con soporte operativo y comercial: no vendés solo.",
        cta: "Ver programa reseller",
      },
      {
        audience: "Gobierno / sector público",
        icon: "government",
        hook: "Lo primero: auditabilidad, eventos de custodia reportados y evidencia digital.",
        sell: ["Mensajes y documentos digitales verificables.", "Control de contratistas, accesos y presencia declarada por evento.", "Registro auditable y arquitectura DPP-ready."],
        avoid: "No es un proyecto cripto: primero va el registro auditable.",
        cta: "Ver stack verificable",
      },
      {
        audience: "Cliente final",
        icon: "customer",
        hook: "Lo primero: una experiencia simple. Tocar, ver el resultado, recibir el beneficio.",
        sell: ["Resultado simple del mensaje: válido, alertado o bloqueado.", "Beneficios sujetos a identidad, compra y política.", "Tap simple con límites de evidencia visibles."],
        avoid: "Sin apps ni pasos de más.",
        cta: "Abrir demo",
      },
    ],
    investorTitle: "Para inversores: cómo crece la plataforma, por fases",
    investorBullets: [
      "Fase 1: Verify (mensaje NFC/SUN + anti-replay + TT reportado) como puerta de entrada.",
      "Fase 2: Passport (lote, origen y eventos declarados + cumplimiento).",
      "Fase 3: Rights (ownership digital, garantías, vouchers y transferencias bajo política).",
      "Fase 4: Registry/Market como expansión selectiva.",
    ],
    investorNote: "Primero medimos Verify + Passport en un piloto y confirmamos el caso económico. La visión más larga viene después.",
    buyerFlowTitle: "Cómo es una primera conversación con nosotros",
    buyerFlow: [
      "1. Empezamos por el problema de negocio que más te duele.",
      "2. Tratamos el NFC o el QR como lo que es: el medio, no el producto.",
      "3. Cerramos con la operación real: lotes, despliegue, analítica y modelo de ingresos.",
    ],
    intentTitle: "Elegí la conversación que querés tener",
    intentCards: [
      { title: "Evaluar para empresa", body: "Ir directo a una conversación comercial sobre rollout, operación y perfiles de chip.", href: "/?contact=sales&intent=company_rollout#contact-modal", kind: "lead" },
      { title: "Explorar demo", body: "Pedir una demo guiada del flujo y de los límites de la validación digital.", href: "/?contact=demo&intent=demo_lab&vertical=events#contact-modal", kind: "lead" },
      { title: "Ver el resumen para inversores", body: "La plataforma, sus ventajas y cómo se expande.", href: "/?contact=quote&intent=investor_snapshot#contact-modal", kind: "lead" },
    ],
    assistantCta: "Abrir BotIA comercial",
    demoCta: "Agendar demo",
    lens: "según tu rol",
    exploreCta: "Explorar",
  },
  "pt-BR": {
    eyebrow: "Por audiência",
    title: "Uma mesma plataforma, contada conforme quem decide",
    description: "nexID é uma plataforma modular. Mostramos primeiro o que mais pesa para o seu papel.",
    jumpTitle: "Escolha o seu papel",
    cards: [
      { audience: "Empresas / marcas", icon: "brands", hook: "Primeiro: receita mensurável, pós-venda e controle de canal.", sell: ["Sinais de risco e controle de canal.", "Passport por unidade para pós-venda.", "Ownership digital, garantia e ativações por política."], avoid: "Sem jargão cripto para começar.", cta: "Abrir docs de produto" },
      { audience: "Revendedor / integrador", icon: "reseller", hook: "Primeiro: margem recorrente, setup cobrável e guias por vertical.", sell: ["White-label multi-tenant.", "Margem em setup + hardware + SaaS.", "Guias por vertical."], avoid: "Com suporte de operação e comercial: você não vende sozinho.", cta: "Ver programa reseller" },
      { audience: "Governo", icon: "government", hook: "Primeiro: auditabilidade, eventos de custódia reportados e evidência digital.", sell: ["Mensagens e documentos digitais verificáveis.", "Acesso e presença declarada por evento.", "Registro auditável DPP-ready."], avoid: "Não é um projeto cripto: primeiro vem o registro auditável.", cta: "Ver stack verificável" },
      { audience: "Cliente final", icon: "customer", hook: "Primeiro: uma experiência simples. Tocar, ler o resultado e solicitar o benefício.", sell: ["Resultado simples da mensagem.", "Benefícios sujeitos a identidade, compra e política.", "Tap simples com limites de evidência visíveis."], avoid: "Sem apps nem passos a mais.", cta: "Abrir demo" },
    ],
    investorTitle: "Para investidores: como a plataforma cresce, por fases",
    investorBullets: ["Fase 1: Verify (mensagem NFC/SUN, anti-replay e TT reportado).", "Fase 2: Passport (dados e eventos declarados).", "Fase 3: Rights (direitos digitais por política).", "Fase 4: Registry/Market seletivo."],
    investorNote: "Primeiro medimos Verify + Passport em um piloto e confirmamos o caso econômico. A visão mais longa vem depois.",
    buyerFlowTitle: "Como é uma primeira conversa conosco",
    buyerFlow: [
      "1. Começamos pelo problema de negócio mais urgente para você.",
      "2. Tratamos o NFC ou o QR como o que é: o meio, não o produto.",
      "3. Fechamos com a operação real: lotes, rollout, analytics e modelo de receita.",
    ],
    intentTitle: "Escolha a conversa que você quer ter",
    intentCards: [
      { title: "Avaliar para empresa", body: "Ir direto para uma conversa comercial sobre rollout, operação e perfis de chip.", href: "/?contact=sales&intent=company_rollout#contact-modal", kind: "lead" },
      { title: "Explorar demo", body: "Pedir uma demo guiada do fluxo e dos limites da validação digital.", href: "/?contact=demo&intent=demo_lab&vertical=events#contact-modal", kind: "lead" },
      { title: "Ver o resumo para investidores", body: "A plataforma, suas vantagens e como se expande.", href: "/?contact=quote&intent=investor_snapshot#contact-modal", kind: "lead" },
    ],
    assistantCta: "Abrir BotIA comercial",
    demoCta: "Agendar demo",
    lens: "conforme o seu papel",
    exploreCta: "Explorar",
  },
  en: {
    eyebrow: "By audience",
    title: "One platform, explained by who decides",
    description: "nexID is modular. We show first what matters most for your role.",
    jumpTitle: "Choose your role",
    cards: [
      { audience: "Brands / enterprises", icon: "brands", hook: "First: measurable revenue, after-sales and channel control.", sell: ["Risk signals and channel controls.", "Unit passport for after-sales and CRM.", "Digital ownership, warranty and activation under policy."], avoid: "No crypto-financial language to get started.", cta: "Open product docs" },
      { audience: "Reseller / integrator", icon: "reseller", hook: "First: recurring margin, billable setup and vertical playbooks.", sell: ["White-label multi-tenant operations.", "Margin mix: setup + hardware + recurring SaaS.", "Vertical playbooks for faster go-to-market."], avoid: "With operations and sales support: you do not sell alone.", cta: "View reseller program" },
      { audience: "Government", icon: "government", hook: "First: auditability, reported custody events and digital evidence.", sell: ["Verifiable digital messages and documents.", "Contractor, access and event-declared presence controls.", "Auditable registry and DPP-ready architecture."], avoid: "Not a crypto project: the auditable record comes first.", cta: "View verifiable stack" },
      { audience: "End customer", icon: "customer", hook: "First: a simple experience. Tap, read the result, request the benefit.", sell: ["Simple tag-message status.", "Benefits subject to identity, purchase and policy.", "Low-friction tap with visible evidence limits."], avoid: "No apps or extra steps.", cta: "Open demo" },
    ],
    investorTitle: "For investors: how the platform grows, phase by phase",
    investorBullets: ["Phase 1: Verify (NFC/SUN message, replay controls and reported TT).", "Phase 2: Passport (declared data and events).", "Phase 3: Rights (policy-governed digital rights).", "Phase 4: Selective Registry/Market expansion."],
    investorNote: "We first measure Verify + Passport in a pilot and confirm the economic case. The longer vision comes after.",
    buyerFlowTitle: "What a first conversation with us looks like",
    buyerFlow: [
      "1. We start from the business problem that hurts you most.",
      "2. We treat NFC or QR as what it is: the carrier, not the product.",
      "3. We close with real operations: batches, rollout, analytics and revenue model.",
    ],
    intentTitle: "Choose the conversation you want to have",
    intentCards: [
      { title: "Evaluate for a company", body: "Jump straight into a commercial conversation about rollout, operations and chip profiles.", href: "/?contact=sales&intent=company_rollout#contact-modal", kind: "lead" },
      { title: "Explore the demo", body: "Request a guided demo of the flow and the boundaries of digital validation.", href: "/?contact=demo&intent=demo_lab&vertical=events#contact-modal", kind: "lead" },
      { title: "Open the investor summary", body: "The platform, its advantages and how it expands.", href: "/?contact=quote&intent=investor_snapshot#contact-modal", kind: "lead" },
    ],
    assistantCta: "Open sales assistant",
    demoCta: "Book demo",
    lens: "by role",
    exploreCta: "Explore",
  },
};

function resolveHref(audience: AudienceCard["icon"]) {
  if (audience === "brands") return "/?contact=sales&intent=brands&vertical=wine&volume=50000#contact-modal";
  if (audience === "reseller") return "/?contact=reseller&intent=reseller_program&vertical=events&volume=25000#contact-modal";
  if (audience === "government") return "/?contact=sales&intent=government_stack&vertical=pharma&volume=10000#contact-modal";
  return "/?contact=demo&intent=customer_demo&vertical=cosmetics&volume=10000#contact-modal";
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getWebI18n();
  return buildPublicPageMetadata("audiences", locale);
}

export default async function AudiencesPage() {
  const { locale } = await getWebI18n();
  const copy = copyByLocale[locale];

  return (
    <>
      <PublicSiteHeader />
      <main id="main-content" tabIndex={-1} data-nav-inert className="knowledge-page-surface container-shell v3-space-y-8 pb-16 pt-8 md:py-16">
      <MarketingPageIntro
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
        cta={{
          label: copy.demoCta,
          href: "/?contact=demo&intent=demo_lab&vertical=events#contact-modal",
        }}
      />

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-white">{copy.intentTitle}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {copy.intentCards.map((card) => {
            const content = (
              <>
                <p className="text-sm font-semibold text-white">{card.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-300">{card.body}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm text-cyan-200">{copy.exploreCta}<ArrowRight className="h-4 w-4" /></span>
              </>
            );

            return (
              <Link key={card.title} href={card.href} className="rounded-2xl border border-white/10 bg-white/5 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300/25 hover:shadow-[0_18px_50px_rgba(14,165,233,0.08)]">
                {content}
              </Link>
            );
          })}
        </div>
      </Card>

      <div className="v3-space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{copy.jumpTitle}</p>
        <div className="flex flex-wrap gap-2">
          {copy.cards.map((card) => {
            const Icon = iconByAudience[card.icon];
            return (
              <a key={card.audience} href={`#${card.icon}`} className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-100 transition-transform duration-200 hover:-translate-y-0.5">
                <Icon className="h-3.5 w-3.5" />
                {card.audience}
              </a>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {copy.cards.map((card) => {
          const Icon = iconByAudience[card.icon];
          return (
            <div key={card.audience} id={card.icon} className="scroll-mt-28">
              <Card className="h-full p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_50px_rgba(14,165,233,0.08)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-white">
                      <Icon className="h-5 w-5 text-cyan-300" />
                      {card.audience}
                    </h3>
                    <p className="mt-2 text-sm text-cyan-100">{card.hook}</p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[11px] uppercase tracking-[0.14em] text-slate-300">
                    {copy.lens}
                  </span>
                </div>

                <ul className="mt-4 v3-space-y-2 text-sm text-slate-300">
                  {card.sell.map((item) => <li key={item}>• {item}</li>)}
                </ul>

                <p className="mt-4 rounded-lg border border-emerald-300/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">✓ {card.avoid}</p>

                <Link
                  href={resolveHref(card.icon)}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg border border-cyan-300/30 bg-cyan-500/10 px-4 py-2 text-sm text-cyan-100 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {card.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Card>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-6">
          <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-white">
            <Rocket className="h-5 w-5 text-emerald-300" />
            {copy.investorTitle}
          </h2>
          <ul className="mt-4 v3-space-y-2 text-sm text-emerald-200">
            {copy.investorBullets.map((item) => <li key={item}>• {item}</li>)}
          </ul>
          <p className="mt-4 rounded-xl border border-emerald-300/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">{copy.investorNote}</p>
        </Card>

        <Card className="p-6">
          <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-white">
            <ShieldCheck className="h-5 w-5 text-cyan-300" />
            {copy.buyerFlowTitle}
          </h2>
          <div className="mt-4 grid gap-3">
            {copy.buyerFlow.map((item) => (
              <div key={item} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
                {item}
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/?assistant=open" className="inline-flex items-center gap-2 rounded-lg border border-cyan-300/35 bg-cyan-500/15 px-4 py-2 text-sm text-cyan-100 transition-transform duration-200 hover:-translate-y-0.5">
              {copy.assistantCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/?contact=demo&intent=demo_lab&vertical=events#contact-modal" className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/35 bg-emerald-500/15 px-4 py-2 text-sm text-emerald-100 transition-transform duration-200 hover:-translate-y-0.5">
              {copy.demoCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>
      </div>
      </main>
    </>
  );
}
