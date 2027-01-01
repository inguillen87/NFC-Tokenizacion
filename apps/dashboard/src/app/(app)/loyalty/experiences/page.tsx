import Link from "next/link";
import { Badge, Card, SectionHeading } from "@product/ui";
import { EnterpriseOpsState } from "../../../../components/enterprise-ops-state";
import { SectionTabs } from "../../../../components/section-tabs";
import { VerifiedExperiencesPanel } from "../../../../components/verified-experiences-panel";
import { requireDashboardSession } from "../../../../lib/session";
import { createAdminPageContext, fetchAdminPage, type AdminPageContext } from "../../../../lib/admin-page-access";
import { dashboardHighImpactPermissionMatches } from "../../../../lib/permission-policy";
import type { VerifiedExperienceItem } from "../../../../components/verified-experiences-panel";
import type { ExperienceAvailability, ExperienceSource } from "../../../../components/verified-experiences-panel";

const clubControls = [
  {
    title: "Quién puede opinar",
    body: "Sólo quien registró a su nombre una unidad del lote (titularidad digital) a partir de una lectura NFC válida. Cada unidad admite un solo titular.",
    status: "Titular verificado",
  },
  {
    title: "Qué puede publicar",
    body: "Estrellas, comentario, fotos opcionales, país aproximado, idioma original y traducción automática.",
    status: "Privacidad",
  },
  {
    title: "Cómo se protege la marca",
    body: "Publicación automática sólo si pasa los filtros de lenguaje, spam y datos personales; lo demás queda en revisión. Derecho de respuesta y bloqueo por riesgo.",
    status: "Marca protegida",
  },
  {
    title: "Qué gana el negocio",
    body: "Prueba social con evidencia, feedback por lote, puntos por opinar (extra con foto) y niveles que premian a quien más aporta.",
    status: "Crecimiento",
  },
];

const eventClubExamples = [
  {
    name: "Club Terroir",
    product: "Vinos premium",
    members: "Membresía configurable",
    signal: "Rating de ejemplo",
    body: "Ejemplo de UX para experiencias, apertura, guarda, reventa y recomendaciones aprobadas.",
  },
  {
    name: "Beauty Passport",
    product: "Cosmética y perfume",
    members: "Membresía configurable",
    signal: "Compra: señal opcional",
    body: "Ejemplo de política: comentarios visibles sólo con evidencia aceptada por tu empresa.",
  },
  {
    name: "VIP Access",
    product: "Eventos y pulseras",
    members: "Membresía configurable",
    signal: "Check-in de ejemplo",
    body: "Ejemplo visual de experiencias con ingreso registrado y beneficios posteriores.",
  },
];

type TopReviewer = {
  rank?: number;
  reviewer?: string;
  published?: number;
  withPhoto?: number;
  averageRating?: number | null;
  country?: string | null;
  lastReviewAt?: string | null;
  reviewPoints?: number;
  level?: { label?: string };
};

type AdminExperiencesPayload = {
  items?: VerifiedExperienceItem[];
  topReviewers?: TopReviewer[] | null;
  moderation?: {
    pending?: number;
    approved?: number;
    needsBrandResponse?: number;
  };
  demoMode?: boolean;
  dataSource?: string;
};

type AdminExperiencesResult = {
  payload: AdminExperiencesPayload | null;
  availability: ExperienceAvailability;
  source: ExperienceSource;
};

async function adminGet(context: AdminPageContext, path: string): Promise<AdminExperiencesResult> {
  let response: Response;
  try {
    response = await fetchAdminPage(context, path);
  } catch {
    return { payload: null, availability: "unreachable", source: "unavailable" };
  }
  if (!response.ok) return { payload: null, availability: "upstream_error", source: "unavailable" };

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { payload: null, availability: "invalid_payload", source: "unavailable" };
  }
  if (!payload || typeof payload !== "object" || !Array.isArray((payload as AdminExperiencesPayload).items)) {
    return { payload: null, availability: "invalid_payload", source: "unavailable" };
  }

  const typedPayload = payload as AdminExperiencesPayload;
  const source: ExperienceSource = typedPayload.demoMode === true || typedPayload.dataSource === "demo"
    ? "demo"
    : typedPayload.dataSource === "production"
      ? "production"
      : "unconfirmed";
  return { payload: typedPayload, availability: "ready", source };
}

function statusCopy(status?: string | null) {
  if (status === "approved") return "Lista para publicar";
  if (status === "needs_brand_response") return "Respuesta de marca";
  if (status === "rejected") return "No publicar";
  if (status === "private") return "Uso privado";
  return "Revisar evidencia";
}

function formatTrustScore(value?: number | string | null) {
  if (value === null || value === undefined || String(value).trim() === "") return "No informado";
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return "No informado";
  return `${Math.max(0, Math.min(100, parsed))}/100`;
}

export default async function ExperiencesPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requireDashboardSession();
  const canReadConsumerExperiencePii = dashboardHighImpactPermissionMatches(
    session.role,
    session.permissions,
    "consumer_experiences.read_pii",
    session.deniedPermissions,
  );
  if (!canReadConsumerExperiencePii) {
    return (
      <main className="space-y-8" data-experiences-availability="access_denied" data-experiences-source="unavailable">
        <SectionHeading
          eyebrow="Fidelización y reseñas"
          title="Experiencias verificadas"
          description="La cola de experiencias contiene identidad y contacto del consumidor, por lo que requiere una capacidad explícita."
        />
        <EnterpriseOpsState
          variant="warning"
          title="Acceso restringido a experiencias con PII"
          description="Tu perfil no tiene permiso para ver datos personales de consumidores. No se consultaron reseñas, emails, teléfonos ni otros datos de personas."
          checklist={[
            "Pedile acceso al administrador de tu empresa.",
            "Una denegación explícita mantiene esta superficie cerrada.",
          ]}
          testId="consumer-experiences-access-denied"
        />
      </main>
    );
  }
  const query = searchParams ? await searchParams : {};
  const adminContext = await createAdminPageContext(session, query.tenant);
  const experiencesResult = await adminGet(adminContext, "/admin/consumer-experiences?limit=50");
  const experiencesRaw = experiencesResult.payload;
  const experiences = Array.isArray(experiencesRaw?.items) ? experiencesRaw.items : [];
  const topReviewers = experiencesResult.availability === "ready" && Array.isArray(experiencesRaw?.topReviewers) ? experiencesRaw.topReviewers.slice(0, 5) : null;
  const pendingCount = experiences.filter((review) => review.moderation_status === "pending").length;
  const pendingReviews = experiencesResult.availability === "ready" && experiences.length
    ? experiences.slice(0, 8).map((review) => ({
        product: String(review.product_name || review.product || "Producto sin nombre reportado"),
        user: [review.city, review.country].filter(Boolean).join(", ") || String(review.tenant_slug || "tenant"),
        score: formatTrustScore(review.trust_score),
        state: statusCopy(review.moderation_status),
      }))
    : experiencesResult.availability === "ready"
      ? [{ product: "Sin experiencias registradas", user: "La fuente confirmó una lista vacía", score: "—", state: "Sin cola pendiente" }]
      : [{ product: "Fuente de experiencias no disponible", user: "No se infieren registros ni ceros", score: "—", state: "Reintentar cuando la API esté disponible" }];

  return (
    <main className="space-y-8" data-experiences-availability={experiencesResult.availability} data-experiences-source={experiencesResult.source}>
      <SectionHeading
        eyebrow="Fidelización y reseñas"
        title="Experiencias verificadas"
        description={experiencesResult.availability === "ready"
          ? "Fuente conectada: experiencias y moderación se muestran sólo desde la respuesta de tu empresa."
          : "La fuente no está disponible; esta vista no reemplaza la falla con reviews ni métricas ficticias."}
      />

      <SectionTabs label="Secciones de experiencias" tabs={[
        { id: "resenas", label: "Reseñas", count: pendingCount || undefined, content: <>
      <VerifiedExperiencesPanel
        mode="loyalty"
        part="list"
        items={experiences}
        moderation={experiencesRaw?.moderation}
        availability={experiencesResult.availability}
        source={experiencesResult.source}
      />
        </> },
        { id: "cola", label: "Cola operativa", content: <>
        <Card className="p-5 sm:p-6">
          <h2 className="text-sm font-black uppercase tracking-[0.16em] text-cyan-200">Cola operativa</h2>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Auditor, tenant admin o marca pueden aprobar, traducir, pedir evidencia o responder desde un mismo lugar.
          </p>
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {pendingReviews.map((review) => (
              <div key={`${review.product}-${review.user}`} className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-black text-white">{review.product}</p>
                    <p className="mt-1 text-xs text-slate-400">{review.user}</p>
                  </div>
                  <span className="rounded-full border border-cyan-300/25 bg-cyan-500/10 px-3 py-1 text-xs font-black text-cyan-100">{review.score}</span>
                </div>
                <p className="mt-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">{review.state}</p>
              </div>
            ))}
          </div>
        </Card>
        </> },
        ...(topReviewers ? [{ id: "opinan", label: "Quiénes opinan", content: <Card className="p-5 sm:p-6" data-testid="top-reviewers">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.16em] text-cyan-200">Quiénes más opinan</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
                Titulares verificados con más opiniones publicadas. El contacto se muestra enmascarado; el ranking es interno y no se publica.
              </p>
            </div>
            <Badge tone="cyan">Sólo uso interno</Badge>
          </div>
          {topReviewers.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-white/10 bg-slate-950/55 p-4 text-sm text-slate-300">
              Todavía no hay opiniones publicadas por titulares verificados. Cuando lleguen, vas a ver acá a quienes más aportan.
            </p>
          ) : (
            <ol className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              {topReviewers.map((reviewer, index) => (
                <li key={`${reviewer.reviewer || "titular"}-${index}`} className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xl font-black text-white">#{reviewer.rank || index + 1}</span>
                    {reviewer.country ? <span className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] font-black text-slate-300">{reviewer.country}</span> : null}
                  </div>
                  <p className="mt-2 truncate text-sm font-bold text-white" title={reviewer.reviewer || "Titular verificado"}>{reviewer.reviewer || "Titular verificado"}</p>
                  <p className="mt-1 text-xs font-semibold text-cyan-200">{reviewer.level?.label || "Titular verificado"}</p>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-400">
                    <div><dt>Opiniones</dt><dd className="text-base font-black text-white">{reviewer.published ?? 0}</dd></div>
                    <div><dt>Con foto</dt><dd className="text-base font-black text-white">{reviewer.withPhoto ?? 0}</dd></div>
                    <div><dt>Promedio</dt><dd className="text-base font-black text-white">{typeof reviewer.averageRating === "number" ? `${reviewer.averageRating.toFixed(1)}/5` : "—"}</dd></div>
                    <div><dt>Puntos ganados</dt><dd className="text-base font-black text-white">{reviewer.reviewPoints ?? 0}</dd></div>
                  </dl>
                </li>
              ))}
            </ol>
          )}
        </Card> }] : []),
        { id: "politica", label: "Política y reglas", content: <>
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-black uppercase tracking-[0.16em] text-cyan-200">Política para marcas premium</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
              La marca decide si publica automáticamente, si modera antes de mostrar o si sólo usa el feedback privado.
              El usuario entiende el beneficio y la empresa evita reviews falsas o destructivas.
            </p>
          </div>
          <Badge tone="green">solo verificadas</Badge>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-4">
          {clubControls.map((item) => (
            <article key={item.title} className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
              <span className="rounded-full border border-cyan-300/25 bg-cyan-500/10 px-2 py-1 text-[11px] font-black uppercase tracking-[0.12em] text-cyan-100">{item.status}</span>
              <h3 className="mt-3 text-base font-black text-white">{item.title}</h3>
              <p className="mt-2 text-xs leading-5 text-slate-400">{item.body}</p>
            </article>
          ))}
        </div>
      </Card>

      <VerifiedExperiencesPanel
        mode="loyalty"
        part="guide"
        items={experiences}
        moderation={experiencesRaw?.moderation}
        availability={experiencesResult.availability}
        source={experiencesResult.source}
      />
        </> },
        { id: "clubes", label: "Clubes de ejemplo", content: <>
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.16em] text-cyan-200">Clubes de ejemplo por vertical</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Fixtures de diseño: no representan miembros, ratings, compras ni check-ins observados.
              </p>
            </div>
            <Link href="/consumer-network/marketplace" className="rounded-xl border border-violet-300/30 bg-violet-500/10 px-3 py-2 text-xs font-bold text-violet-100">
              Ver marketplace
            </Link>
          </div>
          <div className="mt-5 grid gap-3 lg:grid-cols-3">
            {eventClubExamples.map((club) => (
              <article key={club.name} className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-white">{club.name}</h3>
                    <p className="text-xs text-slate-400">{club.product}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="cyan">{club.members}</Badge>
                    <Badge tone="green">{club.signal}</Badge>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-300">{club.body}</p>
              </article>
            ))}
          </div>
        </Card>
        </> },
      ]} />
    </main>
  );
}
