"use client";

import { AlertCircle, Check, Clipboard, Code2, ListTree, TerminalSquare } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import {
  NEXID_SDK_API_BASE,
  NEXID_SDK_VERIFY_OPTIONAL_FIELDS,
  NEXID_SDK_VERIFY_REQUIRED_FIELDS,
  NEXID_SDK_VERIFY_ROUTE,
  NEXID_SDK_VERIFY_URL,
} from "../../lib/sdk-public-contract";

type Locale = "es-AR" | "pt-BR" | "en";
type SnippetId = "curl" | "node" | "python";
type CopyStatus =
  | { kind: "idle" }
  | { kind: "success" | "error"; snippet: SnippetId };

const snippetIds: SnippetId[] = ["curl", "node", "python"];

export const docsSectionItems: Array<{ id: string; label: Record<Locale, string> }> = [
  { id: "thesis", label: { "es-AR": "Producto", "pt-BR": "Produto", en: "Product" } },
  { id: "carrier-profiles", label: { "es-AR": "Chips", "pt-BR": "Chips", en: "Chips" } },
  { id: "api", label: { "es-AR": "API", "pt-BR": "API", en: "API" } },
  { id: "rollout", label: { "es-AR": "Despliegue", "pt-BR": "Implantação", en: "Rollout" } },
  { id: "trust-layers", label: { "es-AR": "Capas de confianza", "pt-BR": "Camadas de confiança", en: "Trust layers" } },
  { id: "faq", label: { "es-AR": "Preguntas", "pt-BR": "Perguntas", en: "FAQ" } },
  { id: "strategy", label: { "es-AR": "Más lecturas", "pt-BR": "Mais leituras", en: "More reading" } },
  { id: "actions", label: { "es-AR": "Siguientes pasos", "pt-BR": "Próximos passos", en: "Next steps" } },
];

const sdkContractItems = [
  ...NEXID_SDK_VERIFY_REQUIRED_FIELDS,
  ...NEXID_SDK_VERIFY_OPTIONAL_FIELDS.map((field) => `${field}?`),
];

const snippets: Record<SnippetId, string> = {
  curl: `export NEXID_API_BASE="${NEXID_SDK_API_BASE}"
export NEXID_API_KEY="<SERVER_SIDE_API_KEY>"
export NEXID_TENANT_SLUG="mi-marca"
export NEXID_BID="NXD-LOTE-001"
export NEXID_PICC_DATA="<PICC_DATA_HEX>"
export NEXID_ENC="<ENC_HEX>"
export NEXID_CMAC="<CMAC_HEX>"

curl -X POST "$NEXID_API_BASE${NEXID_SDK_VERIFY_ROUTE}" \\
  -H "x-nexid-api-key: $NEXID_API_KEY" \\
  -H "x-nexid-tenant-slug: $NEXID_TENANT_SLUG" \\
  -H "Content-Type: application/json" \\
  --data-binary @- <<JSON
{
  "bid": "$NEXID_BID",
  "picc_data": "$NEXID_PICC_DATA",
  "enc": "$NEXID_ENC",
  "cmac": "$NEXID_CMAC"
}
JSON`,
  node: `const response = await fetch("${NEXID_SDK_VERIFY_URL}", {
  method: "POST",
  headers: {
    "x-nexid-api-key": process.env.NEXID_API_KEY,
    "x-nexid-tenant-slug": process.env.NEXID_TENANT_SLUG,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    bid: tag.bid,
    picc_data: tag.picc_data,
    enc: tag.enc,
    cmac: tag.cmac,
  }),
});

if (!response.ok) throw new Error("nexID verify failed: " + response.status);
const verdict = await response.json();`,
  python: `import os
import requests

response = requests.post(
    "${NEXID_SDK_VERIFY_URL}",
    headers={
        "x-nexid-api-key": os.environ["NEXID_API_KEY"],
        "x-nexid-tenant-slug": os.environ["NEXID_TENANT_SLUG"],
        "Content-Type": "application/json",
    },
    json={
        "bid": tag["bid"],
        "picc_data": tag["picc_data"],
        "enc": tag["enc"],
        "cmac": tag["cmac"],
    },
)

response.raise_for_status()
verdict = response.json()`,
};

const copyByLocale: Record<
  Locale,
  {
    navTitle: string;
    navBody: string;
    consoleEyebrow: string;
    consoleTitle: string;
    consoleBody: string;
    contractTitle: string;
    contractItems: string[];
    copied: string;
    copy: string;
    copyFailed: string;
    navAriaLabel: string;
    tabsAriaLabel: string;
    note: string;
  }
> = {
  "es-AR": {
    navTitle: "Mapa vivo de la doc",
    navBody: "La barra marca la sección visible y acelera una lectura técnica o comercial.",
    consoleEyebrow: "Integración guiada",
    consoleTitle: "Tabs reales para llevar la validación a un piloto",
    consoleBody:
      "Los snippets usan el endpoint canónico y credenciales server-side por tenant. La API key nunca va al navegador y el mismo contrato funciona en backend, POS o ERP.",
    contractTitle: "Contrato mínimo que debe llegar al backend",
    contractItems: sdkContractItems,
    copied: "Copiado",
    copy: "Copiar",
    copyFailed: "No se pudo copiar",
    navAriaLabel: "Secciones de documentación",
    tabsAriaLabel: "Ejemplos de integración",
    note: "La validación productiva finaliza server-side: replay, política de tenant, ownership y garantía no viven en el cliente.",
  },
  "pt-BR": {
    navTitle: "Mapa vivo da doc",
    navBody: "A barra marca a seção visível e acelera leitura técnica ou comercial.",
    consoleEyebrow: "Integração guiada",
    consoleTitle: "Tabs reais para levar validação a um piloto",
    consoleBody:
      "Os snippets usam o endpoint canônico e credenciais server-side por tenant. A API key nunca vai ao navegador e o mesmo contrato funciona no backend, POS ou ERP.",
    contractTitle: "Contrato mínimo que deve chegar ao backend",
    contractItems: sdkContractItems,
    copied: "Copiado",
    copy: "Copiar",
    copyFailed: "Não foi possível copiar",
    navAriaLabel: "Seções da documentação",
    tabsAriaLabel: "Exemplos de integração",
    note: "A validação produtiva termina server-side: replay, política do tenant, ownership e garantia não ficam no cliente.",
  },
  en: {
    navTitle: "Live docs map",
    navBody: "The rail tracks the visible section and speeds up technical or commercial review.",
    consoleEyebrow: "Guided integration",
    consoleTitle: "Real tabs to move validation into a pilot",
    consoleBody:
      "Snippets use the canonical endpoint and tenant-scoped server credentials. The API key never reaches the browser, and the same contract works in a backend, POS or ERP.",
    contractTitle: "Minimum contract received by the backend",
    contractItems: sdkContractItems,
    copied: "Copied",
    copy: "Copy",
    copyFailed: "Copy failed",
    navAriaLabel: "Documentation sections",
    tabsAriaLabel: "Integration examples",
    note: "Production validation is finalized server-side: replay, tenant policy, ownership and warranty do not live in the client.",
  },
};

function highlightedLine(line: string, language: SnippetId) {
  const tokenPattern =
    language === "python"
      ? /(#.*$|"[^"]*"|'[^']*'|\b(?:import|response|headers|json|verdict)\b|\bPOST\b|\bos\b|\brequests\b|\$[A-Z0-9_]+)/g
      : /(\/\/.*$|"[^"]*"|'[^']*'|`[^`]*`|\b(?:const|await|fetch|method|headers|body|Authorization|JSON|stringify|export|curl|POST)\b|\$[A-Z0-9_]+)/g;
  const parts = line.split(tokenPattern).filter(Boolean);

  return parts.map((part, index) => {
    let className = "text-slate-200";
    if (part.startsWith("#") || part.startsWith("//")) className = "text-slate-500";
    else if (part.startsWith('"') || part.startsWith("'") || part.startsWith("`")) className = "text-emerald-300";
    else if (part.startsWith("$")) className = "text-violet-300";
    else if (/^(const|await|fetch|method|headers|body|Authorization|JSON|stringify|export|curl|POST|import|response|json|verdict|os|requests)$/.test(part)) className = "text-cyan-300";

    return (
      <span key={`${part}-${index}`} className={className}>
        {part}
      </span>
    );
  });
}

export function DocsSectionNavigation({ locale }: { locale: Locale }) {
  const copy = copyByLocale[locale] || copyByLocale["es-AR"];
  const [activeSection, setActiveSection] = useState(docsSectionItems[0].id);

  useEffect(() => {
    const sectionNodes = docsSectionItems
      .map((item) => document.getElementById(item.id))
      .filter((node): node is HTMLElement => Boolean(node));

    if (!sectionNodes.length) return;

    let frameId = 0;
    const syncActiveSection = () => {
      const marker = Math.max(112, window.innerHeight * 0.28);
      let nextSection = sectionNodes[0].id;

      for (const node of sectionNodes) {
        if (node.getBoundingClientRect().top <= marker) nextSection = node.id;
        else break;
      }

      const lastSection = sectionNodes[sectionNodes.length - 1];
      if (lastSection.getBoundingClientRect().bottom <= window.innerHeight + 2) {
        nextSection = lastSection.id;
      }

      setActiveSection((current) => (current === nextSection ? current : nextSection));
    };
    const scheduleSync = () => {
      window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(syncActiveSection);
    };

    syncActiveSection();
    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync);
    window.addEventListener("hashchange", scheduleSync);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
      window.removeEventListener("hashchange", scheduleSync);
    };
  }, []);

  const activeItem = docsSectionItems.find((item) => item.id === activeSection) || docsSectionItems[0];
  const onMobileSectionChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const sectionId = event.target.value;
    const section = document.getElementById(sectionId);
    setActiveSection(sectionId);
    window.history.replaceState(null, "", `#${sectionId}`);
    section?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <nav
        className="sticky top-16 z-40 -mx-1 rounded-2xl border border-cyan-300/20 bg-slate-950/95 p-3 shadow-[0_16px_50px_rgba(2,6,23,0.5)] backdrop-blur-xl lg:hidden"
        aria-label={copy.navAriaLabel}
      >
        <label className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3" htmlFor="docs-mobile-section-nav">
          <span className="grid h-9 w-9 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-200" aria-hidden="true">
            <ListTree className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-[10px] font-black uppercase tracking-[0.14em] text-cyan-300">{copy.navTitle}</span>
            <select
              id="docs-mobile-section-nav"
              value={activeItem.id}
              onChange={onMobileSectionChange}
              className="mt-1 min-h-10 w-full rounded-xl border border-white/10 bg-slate-900 px-3 text-sm font-bold text-white outline-hidden focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20"
            >
              {docsSectionItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label[locale]}
                </option>
              ))}
            </select>
          </span>
        </label>
      </nav>

      <aside className="sticky top-20 hidden h-fit rounded-3xl border border-cyan-300/15 bg-slate-950/70 p-4 shadow-[0_18px_80px_rgba(8,47,73,0.24)] backdrop-blur-xl lg:block">
        <div className="mb-4 flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-200">
            <ListTree className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-black text-white">{copy.navTitle}</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">{copy.navBody}</p>
          </div>
        </div>
        <nav className="v3-space-y-1" aria-label={copy.navAriaLabel}>
          {docsSectionItems.map((item) => {
            const isActive = item.id === activeSection;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={isActive ? "location" : undefined}
                onClick={() => setActiveSection(item.id)}
                className={`flex items-center justify-between rounded-2xl px-3 py-2 text-xs font-bold transition ${
                  isActive
                    ? "border border-cyan-300/30 bg-cyan-400/15 text-cyan-100"
                    : "border border-transparent text-slate-400 hover:border-white/10 hover:bg-white/[0.04] hover:text-slate-100"
                }`}
              >
                {item.label[locale]}
                <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-cyan-300" : "bg-slate-700"}`} aria-hidden="true" />
              </a>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

export function DocsIntegrationConsole({ locale }: { locale: Locale }) {
  const copy = copyByLocale[locale] || copyByLocale["es-AR"];
  const [activeSnippet, setActiveSnippet] = useState<SnippetId>("curl");
  const [copyStatus, setCopyStatus] = useState<CopyStatus>({ kind: "idle" });
  const tabRefs = useRef<Record<SnippetId, HTMLButtonElement | null>>({ curl: null, node: null, python: null });
  const copyResetTimer = useRef<number | null>(null);
  const renderedCode = useMemo(() => snippets[activeSnippet].split("\n"), [activeSnippet]);

  useEffect(
    () => () => {
      if (copyResetTimer.current) window.clearTimeout(copyResetTimer.current);
    },
    []
  );

  const activateSnippet = (snippet: SnippetId) => {
    setActiveSnippet(snippet);
    setCopyStatus({ kind: "idle" });
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, snippet: SnippetId) => {
    const currentIndex = snippetIds.indexOf(snippet);
    let nextIndex: number | null = null;

    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % snippetIds.length;
    if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + snippetIds.length) % snippetIds.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = snippetIds.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextSnippet = snippetIds[nextIndex];
    activateSnippet(nextSnippet);
    tabRefs.current[nextSnippet]?.focus();
  };

  const onCopy = async () => {
    if (copyResetTimer.current) window.clearTimeout(copyResetTimer.current);

    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(snippets[activeSnippet]);
      setCopyStatus({ kind: "success", snippet: activeSnippet });
    } catch {
      setCopyStatus({ kind: "error", snippet: activeSnippet });
    }

    copyResetTimer.current = window.setTimeout(() => setCopyStatus({ kind: "idle" }), 1800);
  };

  const statusForActive = copyStatus.kind !== "idle" && copyStatus.snippet === activeSnippet ? copyStatus.kind : "idle";
  const copyButtonLabel = statusForActive === "success" ? copy.copied : statusForActive === "error" ? copy.copyFailed : copy.copy;

  return (
    <section className="docs-integration-console w-full min-w-0">
      <div className="docs-integration-console__panel min-w-0 overflow-hidden rounded-3xl border border-white/10 bg-slate-950/75 shadow-[0_20px_90px_rgba(2,6,23,0.42)]">
        <div className="grid gap-0 lg:grid-cols-[0.72fr_1.28fr]">
          <div className="border-b border-white/10 p-5 sm:p-6 lg:border-b-0 lg:border-r">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-cyan-100">
              <TerminalSquare className="h-3.5 w-3.5" />
              {copy.consoleEyebrow}
            </span>
            <h3 className="mt-4 text-2xl font-black leading-tight text-white">{copy.consoleTitle}</h3>
            <p className="mt-3 text-sm leading-6 text-slate-300">{copy.consoleBody}</p>

            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-400">{copy.contractTitle}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {copy.contractItems.map((item) => (
                  <span key={item} className="rounded-full border border-cyan-300/20 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-bold text-cyan-100">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <div className="docs-code-toolbar flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-3">
              <div className="docs-code-tabs flex rounded-2xl border border-white/10 bg-slate-950 p-1" role="tablist" aria-label={copy.tabsAriaLabel}>
                {snippetIds.map((id) => (
                  <button
                    key={id}
                    type="button"
                    id={`docs-code-tab-${id}`}
                    ref={(node) => {
                      tabRefs.current[id] = node;
                    }}
                    role="tab"
                    aria-selected={activeSnippet === id}
                    aria-controls="docs-code-panel"
                    tabIndex={activeSnippet === id ? 0 : -1}
                    onClick={() => activateSnippet(id)}
                    onKeyDown={(event) => onTabKeyDown(event, id)}
                    className={`rounded-xl px-3 py-2 text-xs font-black uppercase tracking-wider transition ${
                      activeSnippet === id
                        ? "bg-cyan-300 text-slate-950 shadow-[0_0_24px_rgba(103,232,249,0.2)]"
                        : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                    }`}
                  >
                    {id === "node" ? "Node.js" : id}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onCopy}
                aria-describedby="docs-copy-status"
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-3 py-2 text-xs font-black uppercase tracking-wider text-cyan-100 transition hover:bg-cyan-300/20"
              >
                {statusForActive === "success" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : statusForActive === "error" ? (
                  <AlertCircle className="h-3.5 w-3.5" />
                ) : (
                  <Clipboard className="h-3.5 w-3.5" />
                )}
                {copyButtonLabel}
              </button>
              <span id="docs-copy-status" className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                {statusForActive === "success" ? copy.copied : statusForActive === "error" ? copy.copyFailed : ""}
              </span>
            </div>

            <div
              id="docs-code-panel"
              className="docs-code-pane min-w-0 overflow-x-auto bg-slate-950"
              role="tabpanel"
              aria-labelledby={`docs-code-tab-${activeSnippet}`}
              tabIndex={0}
            >
              <pre className="docs-code-pre p-4 text-[11.5px] leading-6 sm:p-5">
                <code className="docs-code-block">
                  {renderedCode.map((line, index) => (
                    <span key={`${activeSnippet}-${index}`} className="docs-code-line">
                      <span className="docs-code-line-number select-none text-right text-slate-600">{index + 1}</span>
                      <span className="docs-code-line-content">{highlightedLine(line, activeSnippet)}</span>
                    </span>
                  ))}
                </code>
              </pre>
            </div>

            <div className="docs-code-note flex items-start gap-3 border-t border-white/10 bg-cyan-950/20 px-4 py-3 text-xs leading-5 text-cyan-100">
              <Code2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
              <p>{copy.note}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
