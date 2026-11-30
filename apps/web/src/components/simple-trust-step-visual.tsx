import { DemoLabScene } from "./illustrated-product-scene";

export type SimpleTrustVisualKind = "discover" | "signal" | "aftercare";
export type SimpleTrustIndustry = "bottles" | "perfume" | "agro";

export const SIMPLE_TRUST_DEFAULT_INDUSTRY: SimpleTrustIndustry = "bottles";

type ProductVisualCopy = {
  product: string;
  lot: string;
  actions: readonly [string, string, string];
};

type VisualCopy = {
  sample: string;
  detectedProduct: string;
  validReading: string;
  labelRead: string;
  phoneScreen: string;
  programOptions: string;
  products: Record<SimpleTrustIndustry, ProductVisualCopy>;
};

const VISUAL_COPY: Record<"es-AR" | "en" | "pt-BR", VisualCopy> = {
  "es-AR": {
    sample: "EJEMPLO ILUSTRATIVO",
    detectedProduct: "IDENTIDAD VINCULADA",
    validReading: "PASAPORTE ABIERTO",
    labelRead: "REGISTRO VINCULADO",
    phoneScreen: "EN EL CELULAR",
    programOptions: "INFORMACIÓN Y SERVICIOS",
    products: {
      bottles: {
        product: "Reserva Andina",
        lot: "LOTE RA-2407",
        actions: ["Ver origen y lote", "Cómo disfrutarlo", "Contactar a la bodega"],
      },
      perfume: {
        product: "Estuche Aurora",
        lot: "PARTIDA EA-2047",
        actions: ["Ver materiales", "Cómo reciclar", "Contactar al fabricante"],
      },
      agro: {
        product: "Insumo Horizonte",
        lot: "LOTE IH-2407",
        actions: ["Ver ficha y lote", "Documentación vigente", "Contactar soporte"],
      },
    },
  },
  en: {
    sample: "ILLUSTRATIVE EXAMPLE",
    detectedProduct: "IDENTITY LINKED",
    validReading: "PASSPORT OPEN",
    labelRead: "RECORD LINKED",
    phoneScreen: "ON THE PHONE",
    programOptions: "INFORMATION AND SERVICES",
    products: {
      bottles: {
        product: "Andean Reserve",
        lot: "BATCH RA-2407",
        actions: ["View origin and batch", "Serving guidance", "Contact the winery"],
      },
      perfume: {
        product: "Aurora Case",
        lot: "RUN EA-2047",
        actions: ["View materials", "How to recycle", "Contact manufacturer"],
      },
      agro: {
        product: "Horizon Input",
        lot: "BATCH IH-2407",
        actions: ["View record and batch", "Current documentation", "Contact support"],
      },
    },
  },
  "pt-BR": {
    sample: "EXEMPLO ILUSTRATIVO",
    detectedProduct: "IDENTIDADE VINCULADA",
    validReading: "PASSAPORTE ABERTO",
    labelRead: "REGISTRO VINCULADO",
    phoneScreen: "NO CELULAR",
    programOptions: "INFORMAÇÕES E SERVIÇOS",
    products: {
      bottles: {
        product: "Reserva Andina",
        lot: "LOTE RA-2407",
        actions: ["Ver origem e lote", "Como aproveitar", "Falar com a vinícola"],
      },
      perfume: {
        product: "Estojo Aurora",
        lot: "PARTIDA EA-2047",
        actions: ["Ver materiais", "Como reciclar", "Falar com o fabricante"],
      },
      agro: {
        product: "Insumo Horizonte",
        lot: "LOTE IH-2407",
        actions: ["Ver ficha e lote", "Documentação atual", "Falar com o suporte"],
      },
    },
  },
};

type IndustryVisualMeta = {
  productId: string;
  sceneProfile: string;
  actionKinds: readonly [string, string, string];
};

const INDUSTRY_VISUAL_META: Record<SimpleTrustIndustry, IndustryVisualMeta> = {
  bottles: { productId: "reserva-andina", sceneProfile: "wine", actionKinds: ["origin-and-batch", "serving-guidance", "winery-contact"] },
  perfume: { productId: "estuche-aurora", sceneProfile: "perfume", actionKinds: ["materials", "recycling-guidance", "manufacturer-contact"] },
  agro: { productId: "insumo-horizonte", sceneProfile: "agrochem", actionKinds: ["product-and-batch", "current-documentation", "technical-support"] },
};

const SCENE_STEP: Record<SimpleTrustVisualKind, number> = { discover: 0, signal: 1, aftercare: 2 };

export function resolveSimpleTrustIndustry(industry: string | null | undefined): SimpleTrustIndustry {
  return industry === "perfume" || industry === "agro" || industry === "bottles"
    ? industry
    : SIMPLE_TRUST_DEFAULT_INDUSTRY;
}

export function SimpleTrustStepVisual({
  kind,
  locale,
  industry = SIMPLE_TRUST_DEFAULT_INDUSTRY,
}: {
  kind: SimpleTrustVisualKind;
  locale: string;
  industry?: SimpleTrustIndustry;
  /** @deprecated kept for call-site compatibility; the scene is illustrated, not photographic. */
  imageSizes?: string;
}) {
  const normalizedLocale = locale === "en" || locale === "pt-BR" ? locale : "es-AR";
  const normalizedIndustry = resolveSimpleTrustIndustry(industry);
  const copy = VISUAL_COPY[normalizedLocale];
  const product = copy.products[normalizedIndustry];
  const visualMeta = INDUSTRY_VISUAL_META[normalizedIndustry];
  const accessibleSummary = kind === "discover"
    ? `${copy.sample}: ${product.product}, ${product.lot}.`
    : kind === "signal"
      ? `${copy.phoneScreen}: ${copy.validReading}. ${product.product}, ${product.lot}.`
      : `${copy.phoneScreen}: ${copy.programOptions}: ${product.actions.join(", ")}.`;

  return (
    <>
      <div
        className={`simple-trust-step-visual-shell simple-trust-step-visual-shell--${kind} trust-photo-frame trust-illustrated-frame`}
        data-trust-scene={kind}
        data-trust-phase={kind}
        data-trust-industry={normalizedIndustry}
        data-trust-product={visualMeta.productId}
        aria-hidden="true"
      >
        <TrustCallout kind={kind} copy={copy} product={product} meta={visualMeta} />
        <div className={`simple-trust-flow-visual simple-trust-flow-visual--${kind} trust-photo trust-illustrated`} data-trust-illustration={visualMeta.productId}>
          <DemoLabScene profile={visualMeta.sceneProfile} step={SCENE_STEP[kind]} locale={normalizedLocale} />
        </div>
      </div>
      <span className="sr-only" data-trust-scene-summary={kind}>{accessibleSummary}</span>
    </>
  );
}

function TrustCallout({
  kind,
  copy,
  product,
  meta,
}: {
  kind: SimpleTrustVisualKind;
  copy: VisualCopy;
  product: ProductVisualCopy;
  meta: IndustryVisualMeta;
}) {
  if (kind === "discover") {
    return (
      <div
        className="trust-photo__info-card trust-photo__info-card--discover trust-photo__callout trust-photo__callout--discover trust-visual__card trust-visual__animated"
        data-trust-state="product-discovered"
      >
        <span className="trust-photo__callout-heading">{copy.detectedProduct}</span>
        <em className="trust-photo__demo-label">{copy.sample}</em>
        <strong>{product.product}</strong>
        <small>{product.lot}</small>
        <CheckMark />
      </div>
    );
  }

  if (kind === "signal") {
    return (
      <div
        className="trust-photo__info-card trust-photo__info-card--result trust-photo__phone-ui trust-photo__phone-ui--result trust-photo__callout trust-photo__callout--signal trust-visual__result trust-visual__response-state trust-visual__animated"
        data-trust-state="response-ready"
      >
        <span className="trust-photo__phone-kicker"><i className="trust-visual__phone-live trust-visual__animated" />{copy.phoneScreen}</span>
        <strong><CheckMark />{copy.validReading}</strong>
        <small className="trust-photo__phone-product"><b>{product.product}</b><span>{product.lot}</span></small>
        <span className="trust-photo__meter"><i className="trust-visual__progress trust-visual__animated" /></span>
      </div>
    );
  }

  return (
    <div className="trust-photo__actions trust-photo__phone-ui trust-photo__phone-ui--actions trust-photo__callout trust-photo__callout--aftercare trust-visual__actions-state trust-visual__card trust-visual__animated" data-trust-state="actions-ready">
      <span className="trust-photo__phone-kicker"><i className="trust-visual__phone-live trust-visual__animated" />{copy.phoneScreen}</span>
      <strong className="trust-photo__actions-product">{product.product}</strong>
      <span className="trust-photo__actions-label">{copy.programOptions}</span>
      <div className="trust-photo__action-grid">
        {product.actions.map((action, index) => (
          <span
            key={action}
            className={`trust-photo__action trust-visual__action trust-visual__action--${["one", "two", "three"][index]} trust-visual__animated`}
            data-trust-action={meta.actionKinds[index] ?? "support"}
          >
            <i aria-hidden="true">{index === 0 ? "✓" : index === 1 ? "+" : "↗"}</i>
            <span>{action}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function CheckMark() {
  return (
    <svg className="trust-photo__check" viewBox="0 0 20 20" fill="none" focusable="false">
      <circle cx="10" cy="10" r="8.5" />
      <path className="trust-visual__check trust-visual__animated" pathLength="1" d="m6.3 10.2 2.3 2.4 5-5.4" />
    </svg>
  );
}
