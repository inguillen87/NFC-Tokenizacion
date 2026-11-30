import { Boxes, DatabaseZap, Fingerprint, ShieldCheck } from "lucide-react";
import { SectionHeading } from "@product/ui";
import { ProductAssetBankPanel } from "../../../components/product-asset-bank-panel";
import { ProductPhotoUploader } from "../../../components/product-photo-uploader";
import { TokenizationQueuePanel } from "../../../components/tokenization-queue-panel";
import { dashboardHighImpactPermissionMatches, dashboardPermissionMatches, isDashboardHighImpactCapability } from "../../../lib/permission-policy";
import { requireDashboardSession } from "../../../lib/session";

export default async function TokenizationPage() {
  const session = await requireDashboardSession("tokenization:read");
  const canWrite = session.role === "super-admin" || dashboardPermissionMatches(session.permissions, "tokenization:write");
  // Fotos y ficha del producto: "Editar producto" (batch.product.configure) o, como antes, tokenization:write.
  const canEditProduct = isDashboardHighImpactCapability("batch.product.configure")
    ? dashboardHighImpactPermissionMatches(session.role, session.permissions, "batch.product.configure", session.deniedPermissions)
    : dashboardPermissionMatches(session.permissions, "batch.product.configure", session.deniedPermissions);
  const canWriteAssets = canWrite || session.role === "super-admin" || canEditProduct;

  return (
    <main className="space-y-6">
      <SectionHeading
        eyebrow="Gemelo digital"
        title="Certificados digitales de tus productos"
        description="Del tap NFC validado al certificado digital. Mirá qué está en cola, qué quedó confirmado y qué es solo una simulación. Una transferencia no figura como hecha hasta tener recibo y dueño verificados en la red."
      />

      <section className="grid gap-3 lg:grid-cols-3" aria-label="Capas de confianza">
        <LayerSummary
          icon={Fingerprint}
          eyebrow="1. Fuente de verdad"
          title="nexID valida el mensaje NFC"
          body="Se evalúan el UID, el lote declarado, la política, la frescura del tap, el canal y el TT reportado. El resultado valida el mensaje y la política aplicable; no prueba por sí solo el contenido, el origen ni la custodia física."
          tone="cyan"
        />
        <LayerSummary
          icon={ShieldCheck}
          eyebrow="2. Evidencia sin datos sensibles"
          title="IOTA guarda la huella de cada hito"
          body="nexID publica la huella (hash) de cada hito y su recibo sin exponer clientes, rutas, documentos ni claves NFC."
          tone="emerald"
        />
        <LayerSummary
          icon={Boxes}
          eyebrow="3. Certificado opcional"
          title="Polygon registra el certificado"
          body="El certificado (NFT) se emite solo si la política comercial lo pide y hay recibo confirmado en la red Amoy. Las transferencias quedan como solicitud hasta tener recibo final y dueño verificado. Una simulación no crea certificado."
          tone="violet"
        />
      </section>

      <TokenizationQueuePanel canWrite={canWrite} tenantSlug={session.tenantSlug || ""} technicalView={session.role === "super-admin"} />

      <section className="border-t border-white/10 pt-6">
        <div className="mb-4 flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-cyan-300/20 bg-cyan-500/10 text-cyan-100">
            <DatabaseZap className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-cyan-200">Fotos y ficha del producto</p>
            <h2 className="mt-1 text-xl font-black text-white">Imágenes y datos del certificado</h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-400">La imagen, la etiqueta, el modelo 3D y la galería son de tu empresa y de cada tag. No son la prueba criptográfica, pero hacen legible el certificado, la billetera y el marketplace.</p>
          </div>
        </div>
        <ProductPhotoUploader tenantSlug={session.tenantSlug || ""} canWrite={canWriteAssets} />
        <details className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
          <summary className="cursor-pointer text-sm font-bold text-slate-200">Carga avanzada por enlace (un tag por vez, modelo 3D y galería)</summary>
          <div className="mt-4">
            <ProductAssetBankPanel canWrite={canWriteAssets} tenantSlug={session.tenantSlug || ""} technicalView={session.role === "super-admin"} />
          </div>
        </details>
      </section>
    </main>
  );
}

function LayerSummary({
  icon: Icon,
  eyebrow,
  title,
  body,
  tone,
}: {
  icon: typeof Fingerprint;
  eyebrow: string;
  title: string;
  body: string;
  tone: "cyan" | "emerald" | "violet";
}) {
  const toneClass = tone === "emerald"
    ? "border-emerald-300/20 bg-emerald-500/[0.07] text-emerald-100"
    : tone === "violet"
      ? "border-violet-300/20 bg-violet-500/[0.07] text-violet-100"
      : "border-cyan-300/20 bg-cyan-500/[0.07] text-cyan-100";

  return (
    <article className={`min-w-0 rounded-lg border p-4 ${toneClass}`}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] opacity-75">{eyebrow}</p>
          <h2 className="mt-1 text-base font-black text-white">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-300">{body}</p>
        </div>
      </div>
    </article>
  );
}
