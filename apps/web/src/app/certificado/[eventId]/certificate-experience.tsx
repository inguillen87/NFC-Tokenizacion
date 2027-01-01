"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { AlertTriangle, Check, Copy, ExternalLink, Hourglass, Minus, Share2, ShieldAlert, ShieldCheck, Store, WalletCards } from "lucide-react";
import type { ProductAssetProfile } from "../../../lib/product-asset-bank";
import { certificateRosette, certificateSteps, certificateVerdict, fmtDate, resultLabel, type Certificate, type StepState } from "./certificate-model";
import styles from "./certificate-experience.module.css";

const TABS = [["prueba", "La prueba"], ["historia", "Historia"], ["producto", "Producto"]] as const;
const STEP_ICON: Record<StepState, typeof Check> = { ok: Check, wait: Hourglass, bad: AlertTriangle, none: Minus };

export function CertificateExperience({ cert, assets, eventId, permanentUrl, walletHref, marketplaceHref }: {
  cert: Certificate;
  assets: ProductAssetProfile;
  eventId: string;
  permanentUrl: string;
  walletHref: string | null;
  marketplaceHref: string | null;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("prueba");
  const [shared, setShared] = useState("");
  const card = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const product = cert.product || {}, tap = cert.tap || {}, token = cert.tokenization || {};
  const verdict = certificateVerdict(cert);
  const steps = certificateSteps(cert);
  const factors = cert.trust?.factors || [];
  const confirmedEvidenceCount = factors.filter((factor) => factor.ok === true).length;
  const explorerHref = walletHref || verdict.tone === "good" ? token.explorerUrl || null : null;
  const rosette = certificateRosette(`${token.tokenId || ""}:${eventId}`);
  const brand = product.brand || cert.tenant?.name || "Marca registrada";
  const events = (cert.timeline || []).slice(-5).reverse();
  const gallery = [assets.labelImageUrl, ...assets.galleryUrls].filter((url): url is string => Boolean(url)).slice(0, 4);
  const facts = ([["Marca", brand], ["Lote", product.batch], ["Añada", product.vintage], ["Varietal", product.varietal], ["Código", product.sku], ["Etiqueta", cert.identity?.uidMasked], ["Origen", cert.origin?.label], ["Veces leída", tap.scans]] as Array<[string, string | number | null | undefined]>).filter(([, value]) => value !== null && value !== undefined && value !== "");

  const tilt = (x: number, y: number) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => { card.current?.style.setProperty("--tx", x.toFixed(3)); card.current?.style.setProperty("--ty", y.toFixed(3)); });
  };
  const follow = (event: PointerEvent<HTMLElement>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    tilt((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5);
  };
  const share = async (copyOnly: boolean) => {
    try {
      if (!copyOnly && typeof navigator.share === "function") { await navigator.share({ title: `Certificado de ${product.name || "producto"}`, url: permanentUrl }); return; }
      await navigator.clipboard.writeText(permanentUrl);
      setShared("Enlace copiado");
    } catch (error) {
      if ((error as Error)?.name !== "AbortError") setShared("No pudimos copiarlo: usá el enlace de la barra del navegador.");
    }
  };
  const arrows = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = TABS.findIndex(([id]) => id === tab);
    const next = event.key === "ArrowRight" ? at + 1 : event.key === "ArrowLeft" ? at - 1 : null;
    if (next === null) return;
    event.preventDefault();
    const id = TABS[(next + TABS.length) % TABS.length][0];
    setTab(id);
    document.getElementById(`cert-tab-${id}`)?.focus();
  };

  return (
    <main className={styles.page} data-tone={verdict.tone}>
      <div className={styles.shell}>
        <section className={styles.cardZone} aria-label="Certificado" onPointerMove={follow} onPointerLeave={() => tilt(0, 0)}>
          <div ref={card} className={styles.card}>
            <svg className={styles.rosette} viewBox="-110 -110 220 220" aria-hidden="true">
              <defs><path id="cert-rosette" d={rosette.path} /></defs>
              {Array.from({ length: rosette.copies }, (_, index) => <use key={index} href="#cert-rosette" transform={`rotate(${(index * rosette.step).toFixed(2)})`} />)}
            </svg>
            <span className={styles.foil} aria-hidden="true" />
            <div className={styles.cardTop}><b>nexID</b><span>Certificado digital</span></div>
            <div className={styles.photo}>{assets.primaryImageUrl ? <img src={assets.primaryImageUrl} alt={assets.productName} /> : <ShieldCheck aria-hidden="true" />}</div>
            <div className={styles.cardName}><strong>{product.name || "Producto conectado"}</strong><span>{[brand, product.vintage].filter(Boolean).join(" · ")}</span></div>
            <div className={styles.cardFoot}><span><small>{token.tokenId ? "Certificado" : "Lectura"}</small><b>{token.tokenId ? `N.º ${token.tokenId}` : `N.º ${tap.eventId || eventId}`}</b></span><i data-ok={verdict.tone === "good" || undefined} aria-hidden="true">{verdict.tone === "good" ? <ShieldCheck /> : <ShieldAlert />}</i></div>
          </div>
        </section>

        <section className={styles.proof}>
          <div className={styles.verdict}>
            <span className={styles.pill}>{verdict.tone === "good" ? <ShieldCheck aria-hidden="true" /> : <ShieldAlert aria-hidden="true" />}{verdict.title}</span>
            <h1>{product.name || "Producto conectado"}</h1>
            <p>{verdict.text}</p>
          </div>

          <div className={styles.actions}>
            {explorerHref ? <a className={styles.primary} href={explorerHref} target="_blank" rel="noopener noreferrer">Ver en Polygonscan <ExternalLink aria-hidden="true" /></a> : null}
            {walletHref ? <Link className={explorerHref ? styles.button : styles.primary} href={walletHref}><WalletCards aria-hidden="true" /> <span className={styles.long}>Abrir mi billetera</span><span className={styles.short}>Billetera</span></Link> : null}
            {marketplaceHref ? <Link className={styles.button} href={marketplaceHref}><Store aria-hidden="true" /> <span className={styles.long}>Catálogo de la marca</span><span className={styles.short}>Catálogo</span></Link> : null}
            <button type="button" className={styles.button} onClick={() => void share(false)}><Share2 aria-hidden="true" /> Compartir</button>
          </div>

          <div className={styles.tabs} role="tablist" aria-label="Detalle del certificado" onKeyDown={arrows}>
            {TABS.map(([id, label]) => <button key={id} id={`cert-tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls={`cert-panel-${id}`} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{label}</button>)}
          </div>

          <div id="cert-panel-prueba" role="tabpanel" aria-labelledby="cert-tab-prueba" hidden={tab !== "prueba"} className={styles.panel}>
            <ol className={styles.steps}>{steps.map(({ title, text, state }) => { const Icon = STEP_ICON[state]; return <li key={title} data-state={state}><i aria-hidden="true"><Icon /></i><div><strong>{title}</strong><span>{text}</span></div></li>; })}</ol>
            {factors.length ? <details className={styles.more}><summary>{confirmedEvidenceCount} de {factors.length} comprobaciones</summary><ul>{factors.map((factor) => <li key={factor.label} data-ok={factor.ok || undefined}>{factor.ok ? <Check aria-hidden="true" /> : <Minus aria-hidden="true" />}<span>{factor.label}</span><b>{factor.ok ? "Sí" : "Todavía no"}</b></li>)}</ul></details> : null}
          </div>

          <div id="cert-panel-historia" role="tabpanel" aria-labelledby="cert-tab-historia" hidden={tab !== "historia"} className={styles.panel}>
            <ol className={styles.timeline}>
              {events.map((item) => <li key={item.eventId}><time dateTime={item.at || undefined}>{fmtDate(item.at)}</time><div><strong>{resultLabel(item.result)}</strong><span>{[item.city, item.country].filter(Boolean).join(", ") || "Lugar no informado"}</span></div></li>)}
              <li><time>Al principio</time><div><strong>{cert.origin?.label || "Origen registrado por la marca"}</strong><span>{brand} cargó el lote y los datos del producto.</span></div></li>
            </ol>
          </div>

          <div id="cert-panel-producto" role="tabpanel" aria-labelledby="cert-tab-producto" hidden={tab !== "producto"} className={styles.panel}>
            <dl className={styles.facts}>{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
            {gallery.length ? <div className={styles.gallery}>{gallery.map((url) => <img key={url} src={url} alt={`Foto de ${assets.productName}`} loading="lazy" />)}</div> : null}
            <details className={styles.more}><summary>Fotos y documentos que cargó la marca</summary><ul>{assets.slots.map((slot) => <li key={slot.id} data-ok={slot.status === "ready" || undefined}>{slot.status === "ready" ? <Check aria-hidden="true" /> : <Minus aria-hidden="true" />}<span>{slot.label}</span><b>{slot.status === "ready" ? "Cargado" : slot.status === "demo" ? "De muestra" : "Falta"}</b></li>)}</ul></details>
          </div>

          <div className={styles.foot}>
            <button type="button" onClick={() => void share(true)}><Copy aria-hidden="true" /> Copiar enlace</button>
            <p role="status">{shared || "Valida la lectura de la etiqueta. No garantiza el contenido ni quién tiene el producto."}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
