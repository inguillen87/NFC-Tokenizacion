"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Circle, CircleDashed, ArrowRight } from "lucide-react";

type StepState = "done" | "pending" | "unknown";
type Step = { id: string; title: string; detail: string; state: StepState; href: string; cta: string; optional?: boolean };

const REQUIRED_PHOTO_SLOTS = ["product-photo", "front-label", "tag-position"];

async function readJson(path: string, signal: AbortSignal): Promise<unknown | null> {
  try {
    const response = await fetch(path, { cache: "no-store", signal });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function asArray(value: unknown, key?: string): Record<string, unknown>[] | null {
  if (Array.isArray(value)) return value as Record<string, unknown>[];
  if (key && value && typeof value === "object" && Array.isArray((value as Record<string, unknown>)[key])) {
    return (value as Record<string, unknown>)[key] as Record<string, unknown>[];
  }
  return null;
}

function photosComplete(item: Record<string, unknown>) {
  const profile = item.profile as { slots?: Array<{ id?: string; status?: string }> } | undefined;
  const slots = Array.isArray(profile?.slots) ? profile.slots : [];
  return REQUIRED_PHOTO_SLOTS.every((id) => slots.some((slot) => slot.id === id && slot.status === "ready"));
}

export function buildSetupSteps(input: {
  batches: Record<string, unknown>[] | null;
  users: Record<string, unknown>[] | null;
  assets: Record<string, unknown>[] | null;
  keys: Record<string, unknown>[] | null;
  tenantSlug: string;
}): Step[] {
  const teamSize = input.users ? input.users.filter((user) => !input.tenantSlug || user.tenant_slug === input.tenantSlug || !user.tenant_slug).length : null;
  const completeAssets = input.assets ? input.assets.filter(photosComplete).length : null;
  const activeKeys = input.keys ? input.keys.filter((row) => row.status === "active").length : null;
  return [
    {
      id: "batches",
      title: "Registrar un lote",
      detail: input.batches === null ? "No pudimos consultar tus lotes." : input.batches.length ? `${input.batches.length} ${input.batches.length === 1 ? "lote registrado" : "lotes registrados"}.` : "Todavía no hay lotes en tu cuenta.",
      state: input.batches === null ? "unknown" : input.batches.length > 0 ? "done" : "pending",
      href: "/batches",
      cta: "Ver lotes",
    },
    {
      id: "team",
      title: "Sumar a tu equipo",
      detail: teamSize === null ? "No pudimos consultar el equipo con tu perfil." : teamSize > 1 ? `${teamSize} personas con acceso.` : "Sos la única persona con acceso. Invitá a quien opere lotes o atienda clientes.",
      state: teamSize === null ? "unknown" : teamSize > 1 ? "done" : "pending",
      href: "/users",
      cta: "Ir a Equipo",
    },
    {
      id: "photos",
      title: "Cargar fotos del producto",
      detail: completeAssets === null || !input.assets ? "No pudimos consultar las imágenes." : input.assets.length === 0 ? "Todavía no hay tags con ficha de producto." : `${completeAssets} de ${input.assets.length} ${input.assets.length === 1 ? "etiqueta" : "etiquetas"} con foto del producto, de la etiqueta y de dónde va el tag. Es lo que ve el consumidor al escanear.`,
      state: completeAssets === null || !input.assets ? "unknown" : input.assets.length > 0 && completeAssets === input.assets.length ? "done" : "pending",
      href: "/tokenization#fotos",
      cta: "Cargar fotos",
    },
    {
      id: "integration",
      title: "Conectar tus sistemas",
      detail: activeKeys === null ? "No pudimos consultar tus credenciales." : activeKeys > 0 ? `${activeKeys} ${activeKeys === 1 ? "credencial activa" : "credenciales activas"}.` : "Solo si tu ERP, e-commerce o caja necesitan hablar con nexID.",
      state: activeKeys === null ? "unknown" : activeKeys > 0 ? "done" : "pending",
      href: "/api-keys",
      cta: "Ver integraciones",
      optional: true,
    },
  ];
}

export function AccountSetupChecklist({ tenantSlug }: { tenantSlug: string }) {
  const [steps, setSteps] = useState<Step[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const query = tenantSlug ? `tenant=${encodeURIComponent(tenantSlug)}` : "";
    Promise.all([
      readJson(`/api/admin/batches${query ? `?${query}` : ""}`, controller.signal),
      readJson("/api/iam/users", controller.signal),
      readJson(`/api/admin/product-assets${query ? `?${query}` : ""}`, controller.signal),
      readJson(`/api/admin/sdk/api-keys${query ? `?${query}` : ""}`, controller.signal),
    ]).then(([batches, users, assets, keys]) => {
      if (controller.signal.aborted) return;
      setSteps(buildSetupSteps({
        batches: asArray(batches, "rows"),
        users: asArray(users, "users"),
        assets: asArray(assets, "items"),
        keys: asArray(keys, "rows"),
        tenantSlug,
      }));
    });
    return () => controller.abort();
  }, [tenantSlug]);

  const required = steps?.filter((step) => !step.optional) ?? [];
  const doneCount = required.filter((step) => step.state === "done").length;
  const next = steps?.find((step) => step.state === "pending" && !step.optional) ?? steps?.find((step) => step.state === "pending");

  return (
    <section aria-labelledby="account-setup-title" data-testid="account-setup-checklist" className="rounded-2xl border border-white/10 bg-slate-950/55 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-cyan-200">Tu cuenta</p>
          <h2 id="account-setup-title" className="mt-1 text-xl font-black text-white">
            {steps === null ? "Revisando tu configuración…" : next ? `Próximo paso: ${next.title.toLowerCase()}` : "Tu cuenta está lista"}
          </h2>
        </div>
        {steps !== null ? (
          <div className="min-w-[12rem]">
            <p className="text-right text-xs text-slate-400">{doneCount} de {required.length} pasos esenciales</p>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={required.length} aria-valuenow={doneCount} aria-label="Pasos esenciales completados">
              <div className="h-full rounded-full bg-emerald-400" style={{ width: `${required.length ? (doneCount / required.length) * 100 : 0}%` }} />
            </div>
          </div>
        ) : null}
      </div>
      <ol className="mt-4 grid grid-cols-2 gap-2 xl:grid-cols-4">
        {(steps ?? []).map((step) => {
          const Icon = step.state === "done" ? CheckCircle2 : step.state === "pending" ? Circle : CircleDashed;
          const isNext = next?.id === step.id;
          return (
            <li key={step.id} className={`flex flex-col rounded-xl border p-3 ${isNext ? "border-cyan-300/40 bg-cyan-400/10" : "border-white/10 bg-white/[0.02]"}`}>
              <div className="flex items-start gap-2">
                <Icon aria-hidden="true" className={`mt-0.5 h-4 w-4 shrink-0 ${step.state === "done" ? "text-emerald-300" : step.state === "pending" ? "text-cyan-200" : "text-slate-500"}`} />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white">
                    {step.title}
                    {step.optional ? <span className="ml-1 text-xs font-normal text-slate-400">· opcional</span> : null}
                  </p>
                  <p className={`mt-1 text-xs leading-5 text-slate-400 ${step.state === "done" ? "max-sm:line-clamp-2" : ""}`}>{step.detail}</p>
                </div>
              </div>
              <span className="sr-only">{step.state === "done" ? "Completo" : step.state === "pending" ? "Pendiente" : "Sin dato"}</span>
              {step.state !== "done" ? (
                <Link href={step.href} className="mt-3 inline-flex w-fit items-center gap-1 text-xs font-black text-cyan-200 hover:underline">
                  {step.cta} <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </li>
          );
        })}
        {steps === null ? Array.from({ length: 4 }, (_, index) => <li key={index} aria-hidden="true" className="h-24 animate-pulse rounded-xl border border-white/10 bg-white/[0.02] motion-reduce:animate-none" />) : null}
      </ol>
    </section>
  );
}
