import { OfferBoard } from "../../../../components/offer-board";
import { tenantDisplayName } from "../../../../lib/tenant-display-name";
import { requireDashboardSession } from "../../../../lib/session";
import { offerTypeLabelEs, offerVisibilityLabelEs, statusLabelEs } from "../../../../lib/status-label";
import {
  createAdminPageContext,
  fetchAdminPage,
  type AdminPageContext,
} from "../../../../lib/admin-page-access";

type MarketplaceOffer = {
  id: string;
  title: string;
  description?: string;
  status?: string;
  type?: string;
  visibility?: string;
  tenant_slug?: string;
  product_title?: string;
};

async function getOffers(context: AdminPageContext): Promise<MarketplaceOffer[] | null> {
  try {
    const response = await fetchAdminPage(context, "consumer-network/offers");
    if (!response.ok) return null;
    const data = await response.json();
    return Array.isArray(data.items) ? data.items : null;
  } catch {
    return null;
  }
}

const PRESETS: MarketplaceOffer[] = [
  {
    id: "off-1",
    title: "Malbec con 220 puntos de club",
    description: "Beneficio para clientes con evento NFC elegible y contacto autorizado.",
    status: "active",
    type: "points_boost",
    visibility: "verified_tappers",
    tenant_slug: "demobodega",
    product_title: "Gran Reserva Malbec 2022",
  },
  {
    id: "off-2",
    title: "Carrito asistido por asesor Balmec",
    description: "Solicitud comercial para cerrar compra con MercadoPago, Stripe, transferencia o wallet.",
    status: "active",
    type: "assisted_checkout",
    visibility: "tenant_members_only",
    tenant_slug: "demobodega",
    product_title: "Caja selección Bodega Balmec",
  },
];

export default async function TenantOffersPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const query = searchParams ? await searchParams : {};
  const session = await requireDashboardSession("marketplace:read");
  const adminContext = await createAdminPageContext(session, query.tenant);
  const tenantScope = adminContext.tenantSlug;

  const fetchedOffers = await getOffers(adminContext);
  const rawOffers = fetchedOffers?.length ? fetchedOffers : session.isDemo ? PRESETS : [];
  const offers = tenantScope
    ? rawOffers.filter((offer) => String(offer.tenant_slug || "").toLowerCase() === tenantScope.toLowerCase())
    : rawOffers;

  const company = tenantScope ? tenantDisplayName(tenantScope) : "Tu marca";

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Ofertas y lanzamientos</h1>
          <p className="mt-1 text-sm text-slate-400">Qué promociones tenés, a quién le aparecen y cómo se leen.</p>
        </div>
        <p className="text-xs text-slate-400">Empresa: <b className="text-white">{tenantScope ? company : "todas (acceso global)"}</b> · Las ofertas nuevas se cargan por API o con aprobación de nexID.</p>
      </header>

      {fetchedOffers === null && !session.isDemo ? (
        <p role="status" className="rounded-xl border border-amber-300/25 bg-amber-500/10 p-4 text-sm text-amber-100">No pudimos consultar tus ofertas. Esto no significa que no haya: recargá la página en unos segundos.</p>
      ) : (
        <OfferBoard
          company={company}
          catalogHref={`https://nexid.lat/me/marketplace${tenantScope ? `?tenant=${encodeURIComponent(tenantScope)}` : ""}`}
          offers={offers.map((offer, index) => ({
            id: `${offer.id}-${index}`,
            title: offer.title.replace(/\(resale\)/gi, "(reventa)"),
            description: offer.description || "",
            product: offer.product_title || "Sin producto asociado",
            audience: offerVisibilityLabelEs(offer.visibility),
            audienceCode: offer.visibility || "global_network",
            kind: offerTypeLabelEs(offer.type),
            kindCode: offer.type || "discount",
            status: offer.status || "active",
            statusLabel: statusLabelEs(offer.status || "active"),
          }))}
        />
      )}
    </div>
  );
}
