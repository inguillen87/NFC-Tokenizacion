import type { Metadata } from "next";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { productUrls } from "@product/config";
import { resolveProductAssetProfile, type ProductAssetProfile } from "../../../lib/product-asset-bank";
import { CertificateExperience } from "./certificate-experience";
import type { Certificate } from "./certificate-model";
import styles from "./certificate-experience.module.css";

export const dynamic = "force-dynamic";

type CertificatePayload = { ok?: boolean; certificate?: Certificate & { assets?: ProductAssetProfile } };

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? String(value[0] || "").trim() : String(value || "").trim();
}

async function fetchCertificate(eventId: string, shareToken: string): Promise<CertificatePayload | null> {
  const query = shareToken ? `?share=${encodeURIComponent(shareToken)}` : "";
  const res = await fetch(`${productUrls.api}/public/certificates/${encodeURIComponent(eventId)}${query}`, { cache: "no-store" }).catch(() => null);
  if (!res || !res.ok) return null;
  return res.json().catch(() => null);
}

export async function generateMetadata({ params }: { params: Promise<{ eventId: string }> }): Promise<Metadata> {
  const { eventId } = await params;
  return {
    title: `Certificado nexID #${eventId}`,
    description: "Certificado digital del producto: la lectura de su etiqueta, su historia y su registro en la red.",
  };
}

export default async function PublicCertificatePage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  const shareToken = firstParam(query.share);
  const payload = await fetchCertificate(eventId, shareToken);
  const cert = payload?.certificate;
  const ownHref = `/certificado/${encodeURIComponent(eventId)}${shareToken ? `?share=${encodeURIComponent(shareToken)}` : ""}`;

  if (!cert) {
    return (
      <main className={styles.page} data-tone="warn">
        <section className={styles.missing}>
          <h1>No pudimos abrir el certificado #{eventId}</h1>
          <p>El enlace puede haber vencido o el servicio no respondió. Esto no confirma ni descarta la autenticidad de la etiqueta.</p>
          <div className={styles.actions}>
            <a className={styles.primary} href={ownHref}><RefreshCw aria-hidden="true" /> Probar de nuevo</a>
            <Link className={styles.button} href="/me/products">Mis productos</Link>
            <Link className={styles.button} href="/me/wallet">Mi billetera</Link>
          </div>
          <p>¿Tenés el producto a mano? Acercá el teléfono a la etiqueta y abrí el enlace que aparece: vas a tener una lectura nueva.</p>
        </section>
      </main>
    );
  }

  const product = cert.product || {}, tenant = cert.tenant || {}, tap = cert.tap || {};
  const assetProfile = cert.assets || resolveProductAssetProfile({
    tenantSlug: tenant.slug,
    brandName: product.brand || tenant.name,
    productName: product.name,
    bid: product.batch,
    vertical: product.vertical,
    imageUrl: product.imageUrl,
    sku: product.sku,
  });
  const tenantSlug = String(tenant.slug || "");
  // La validación del mensaje habilita los accesos; nunca se deduce de un campo de autenticidad.
  const nfcMessageValidated = cert.verification?.nfcMessageValidated === true
    || cert.verification?.tagMessageValidated === true;
  const actionEligible = nfcMessageValidated && cert.verification?.actionEligible === true && cert.ownership?.actionEligible !== false;
  const reading = encodeURIComponent(String(tap.eventId || eventId));
  const walletHref = actionEligible
    ? cert.links?.walletUrl || (tenantSlug ? `/me/wallet?tenant=${encodeURIComponent(tenantSlug)}&eventId=${reading}` : `/me/wallet?eventId=${reading}`)
    : null;
  const marketplaceHref = actionEligible
    ? cert.links?.marketplaceUrl || (tenantSlug ? `/me/marketplace?tenant=${encodeURIComponent(tenantSlug)}` : "/me/marketplace")
    : null;
  const permanentUrl = cert.links?.certificateUrl || cert.publicUrl || `https://nexid.lat${ownHref}`;

  return <CertificateExperience cert={cert} assets={assetProfile} eventId={eventId} permanentUrl={permanentUrl} walletHref={walletHref} marketplaceHref={marketplaceHref} />;
}
