"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  enterpriseRoleCatalogFailureMessage,
  normalizeEnterpriseRoleCode,
  parseEnterpriseRoleCatalog,
  type EnterpriseRoleCatalogEntry,
} from "../lib/enterprise-role-catalog";

/** Spanish names for server role codes; unknown codes keep the server display name. */
export const ROLE_LABEL_ES: Readonly<Record<string, string>> = {
  tenant_owner: "Dueño de la empresa",
  tenant_admin: "Administrador",
  security_analyst: "Analista de seguridad",
  security_operator: "Operador de seguridad",
  operations_manager: "Responsable de operaciones",
  packaging_operator: "Operador de packaging",
  marketing_manager: "Marketing y clientes",
  viewer: "Solo lectura",
  reseller_admin: "Administrador de canal",
  reseller: "Canal de venta",
  api_integration: "Integración por API",
  supplier_operator: "Operador interno nexID",
  super_admin: "Super admin nexID",
};

export function roleLabelEs(code: string, fallback?: string) {
  return ROLE_LABEL_ES[normalizeEnterpriseRoleCode(code)] || fallback || code;
}

/** Plain-language capability areas; the raw code always stays visible on demand. */
const PERMISSION_LABEL: Readonly<Record<string, string>> = {
  "users:manage": "Gestionar el equipo",
  "supplier_order.create": "Pedir etiquetas a fábrica",
  "manifest.import": "Importar manifiestos",
  "packaging_lab.manage": "Packaging Lab",
  "qa.approve": "Aprobar control de calidad",
  "qa.plan.approve": "Aprobar planes de calidad",
  "batch.activate": "Activar lotes",
  "batch.lifecycle": "Estados de lote",
  "batch.revoke": "Revocar lotes",
  "batch.product.configure": "Configurar producto",
  "batch.keys.generate": "Generar claves de fábrica",
  "supplier_pack.export": "Exportar pack de fábrica",
  "batch.tamper.configure": "Configurar sello",
  "tag.tamper.override": "Corregir estado de sello",
  "tags:read": "Ver etiquetas y fichas",
  "ownership.claim_policy.manage": "Reglas de titularidad",
  "risk_rules.write": "Reglas de riesgo",
  "alerts.ack": "Atender alertas",
  "audit.read": "Ver auditoría",
  "events.read_sensitive": "Eventos con detalle sensible",
  "proofs.read": "Ver evidencia",
  "proofs.anchor": "Anclar evidencia",
  "consumers.read_pii": "Datos personales de clientes",
  "consumer_experiences.read_pii": "Experiencias con datos personales",
  "consumer_experiences.moderate": "Moderar experiencias",
  "leads.manage": "Gestionar oportunidades",
  "crm:read": "Ver CRM",
  "campaigns:read": "Ver campañas",
  "campaigns:write": "Crear campañas",
  "rewards:read": "Ver beneficios",
  "rewards:write": "Crear beneficios",
  "rewards:validate": "Validar canjes",
  "marketplace:read": "Ver marketplace",
  "marketplace:write": "Publicar en marketplace",
  "webhooks.manage": "Webhooks",
  "api_keys.read": "Ver claves de API",
  "api_keys.manage": "Gestionar claves de API",
  "reports.export": "Exportar reportes",
  "supplier_request.assign": "Asignar solicitudes",
  "supplier_request.assigned.read": "Ver solicitudes asignadas",
  "supplier_request.assigned.review": "Revisar solicitudes asignadas",
};

const PERMISSION_AREAS: ReadonlyArray<{ key: string; label: string; match: RegExp }> = [
  { key: "team", label: "Equipo", match: /^users:/ },
  { key: "keys", label: "Claves de fábrica", match: /^(batch\.keys|supplier_pack)\./ },
  { key: "production", label: "Producción y lotes", match: /^(supplier_order|manifest|packaging_lab|qa|batch)\.|^supplier_request\./ },
  { key: "tags", label: "Etiquetas y sellos", match: /^(tags:|tag\.|ownership\.)/ },
  { key: "risk", label: "Riesgo y auditoría", match: /^(risk_rules|alerts|audit|events|proofs)\./ },
  { key: "customers", label: "Clientes y datos personales", match: /^(consumers|consumer_experiences|leads)\.|^crm:/ },
  { key: "growth", label: "Campañas y beneficios", match: /^(campaigns|rewards|marketplace):/ },
  { key: "integrations", label: "Integraciones", match: /^(webhooks|api_keys)\./ },
  { key: "reports", label: "Reportes", match: /^reports\./ },
];

export function permissionLabelEs(code: string) {
  return PERMISSION_LABEL[code] || code;
}

export function groupPermissionsByArea(permissions: readonly string[]) {
  const groups = new Map<string, { key: string; label: string; items: string[] }>();
  for (const permission of permissions) {
    const area = PERMISSION_AREAS.find((candidate) => candidate.match.test(permission));
    const key = area?.key || "other";
    const group = groups.get(key) || { key, label: area?.label || "Otros", items: [] };
    group.items.push(permission);
    groups.set(key, group);
  }
  const order = [...PERMISSION_AREAS.map((area) => area.key), "other"];
  return [...groups.values()].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
}

type CatalogState = {
  status: "loading" | "ready" | "failed";
  roles: EnterpriseRoleCatalogEntry[];
  error: string;
};

export function useEnterpriseRoleCatalog() {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<CatalogState>({ status: "loading", roles: [], error: "" });

  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    setState({ status: "loading", roles: [], error: "" });
    void (async () => {
      try {
        const response = await fetch("/api/iam/rbac/roles", {
          cache: "no-store",
          headers: { accept: "application/json" },
          signal: controller.signal,
        });
        const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
        if (!response.ok) {
          throw new Error(enterpriseRoleCatalogFailureMessage(response.status, payload?.reason));
        }
        const roles = parseEnterpriseRoleCatalog(payload);
        if (!roles) throw new Error(enterpriseRoleCatalogFailureMessage(502, "invalid_catalog"));
        if (current) setState({ status: "ready", roles, error: "" });
      } catch (error) {
        if (!current || controller.signal.aborted) return;
        setState({
          status: "failed",
          roles: [],
          error: error instanceof Error ? error.message : enterpriseRoleCatalogFailureMessage(503),
        });
      }
    })();
    return () => {
      current = false;
      controller.abort();
    };
  }, [revision]);

  const byCode = useMemo(
    () => new Map(state.roles.map((role) => [role.code, role])),
    [state.roles],
  );
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  return { ...state, byCode, reload };
}

export function EnterpriseRoleSelect({
  roles,
  value,
  disabled,
  onChange,
  label = "Rol",
}: {
  roles: EnterpriseRoleCatalogEntry[];
  value: string;
  disabled?: boolean;
  onChange: (role: string) => void;
  label?: string;
}) {
  const normalized = normalizeEnterpriseRoleCode(value);
  const known = roles.some((role) => role.code === normalized);
  return (
    <label className="grid gap-1.5 text-xs font-bold text-slate-300">
      {label}
      <select
        suppressHydrationWarning
        className="min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
        value={known ? normalized : ""}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="" disabled>Elegí un rol</option>
        {roles.map((role) => <option key={role.code} value={role.code}>{roleLabelEs(role.code, role.displayName)}</option>)}
      </select>
    </label>
  );
}

export function EnterpriseRolePresetSummary({ role }: { role?: EnterpriseRoleCatalogEntry }) {
  if (!role) {
    return <p className="rounded-xl border border-amber-300/20 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-100">Seleccioná un rol del catálogo autorizado. No se aceptan permisos escritos manualmente.</p>;
  }
  const areas = groupPermissionsByArea(role.defaultPermissions);
  return (
    <div className="rounded-xl border border-cyan-300/20 bg-cyan-500/5 p-3 text-xs" data-testid="enterprise-role-preset">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b className="text-sm text-cyan-100">{roleLabelEs(role.code, role.displayName)}</b>
        <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-300">{role.code === "supplier_operator" ? "Interno · sólo asignadas" : role.tenantBound ? "Dentro de la empresa" : "Global"}</span>
      </div>
      <p className="mt-1.5 leading-5 text-slate-300">{role.description}</p>
      <p className="mt-3 text-[11px] font-bold text-slate-400">Qué puede hacer</p>
      {areas.length ? (
        <ul className="mt-1.5 grid gap-1.5 sm:grid-cols-2" data-testid="enterprise-role-areas">
          {areas.map((area) => (
            <li key={area.key} className="rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-2">
              <p className="flex items-center justify-between gap-2 font-bold text-white">{area.label}<span className="rounded-full bg-cyan-400/15 px-1.5 text-[10px] font-black tabular-nums text-cyan-200">{area.items.length}</span></p>
              <p className="mt-0.5 leading-5 text-slate-400">{area.items.map(permissionLabelEs).join(" · ")}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1.5 text-slate-400">Sin capacidades por defecto: sólo consulta lo que el resto de su perfil habilite.</p>}
      {role.defaultPermissions.length ? (
        <details className="mt-2">
          <summary className="cursor-pointer text-[11px] font-semibold text-slate-500 hover:text-slate-300">Ver códigos técnicos ({role.defaultPermissions.length})</summary>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {role.defaultPermissions.map((permission) => <code key={permission} className="rounded-md border border-white/10 bg-slate-950 px-2 py-1 text-[10px] text-cyan-100">{permission}</code>)}
          </div>
        </details>
      ) : null}
      <p className="mt-2 leading-5 text-slate-500">El servidor vuelve a verificar el rol y los límites de delegación al guardar.</p>
    </div>
  );
}

export function EnterpriseRoleCatalogGate({
  status,
  error,
  onRetry,
}: {
  status: CatalogState["status"];
  error: string;
  onRetry: () => void;
}) {
  if (status === "ready") return null;
  return (
    <div className={`rounded-xl border px-3 py-3 text-xs leading-5 ${status === "failed" ? "border-rose-300/25 bg-rose-500/10 text-rose-100" : "border-cyan-300/20 bg-cyan-500/10 text-cyan-100"}`} role={status === "failed" ? "alert" : "status"}>
      <p>{status === "failed" ? error : "Cargando roles autorizados…"}</p>
      {status === "failed" ? <button type="button" className="mt-2 rounded-lg border border-rose-200/30 px-2.5 py-1 font-black" onClick={onRetry}>Reintentar catálogo</button> : null}
    </div>
  );
}
