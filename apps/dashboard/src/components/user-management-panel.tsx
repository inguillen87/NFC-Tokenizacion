"use client";

import { MobileCollapsible } from "./mobile-collapsible";
import { useEffect, useState } from "react";
import { Button, Card } from "@product/ui";
import { KeyRound, ShieldCheck, UserPlus, Users } from "lucide-react";
import {
  EnterpriseRoleCatalogGate,
  EnterpriseRolePresetSummary,
  EnterpriseRoleSelect,
  groupPermissionsByArea,
  roleLabelEs,
  useEnterpriseRoleCatalog,
} from "./enterprise-role-catalog-control";
import {
  ENTERPRISE_ROLE_PERMISSION_MODE,
  normalizeEnterpriseRoleCode,
  type EnterpriseRoleCatalogEntry,
} from "../lib/enterprise-role-catalog";

type UserRow = {
  id: string;
  email: string;
  label: string;
  role: string;
  tenant_slug?: string | null;
  mfa_enabled: boolean;
  permissions: string[];
  denied_permissions?: string[];
};

type UserEditorState = Record<string, { role: string; tenantSlug: string }>;

function initials(label: string, email: string) {
  const words = (label || email).replace(/@.*/, "").split(/[\s._+-]+/).filter(Boolean);
  return (words.slice(0, 2).map((word) => word[0]).join("") || "?").toUpperCase();
}

const ROLE_TONE: Readonly<Record<string, string>> = {
  tenant_owner: "border-violet-300/30 bg-violet-500/15 text-violet-100",
  tenant_admin: "border-cyan-300/30 bg-cyan-500/15 text-cyan-100",
  operations_manager: "border-emerald-300/30 bg-emerald-500/15 text-emerald-100",
  security_analyst: "border-amber-300/30 bg-amber-500/15 text-amber-100",
  security_operator: "border-amber-300/30 bg-amber-500/15 text-amber-100",
  marketing_manager: "border-sky-300/30 bg-sky-500/15 text-cyan-100",
};

function preferredRole(roles: EnterpriseRoleCatalogEntry[]) {
  return roles.find((role) => role.code === "viewer")?.code || roles[0]?.code || "";
}

export function UserManagementPanel() {
  const catalog = useEnterpriseRoleCatalog();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [status, setStatus] = useState("");
  const [form, setForm] = useState({ email: "", fullName: "", password: "", role: "", tenantSlug: "" });
  const [editors, setEditors] = useState<UserEditorState>({});
  const [onlyTenantSlug, setOnlyTenantSlug] = useState("");
  useEffect(() => {
    if (onlyTenantSlug && !form.tenantSlug) setForm((current) => ({ ...current, tenantSlug: onlyTenantSlug }));
  }, [onlyTenantSlug, form.tenantSlug]);

  async function load() {
    try {
      const res = await fetch("/api/iam/users", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data?.users)) {
        throw new Error(data?.reason || "No se pudo cargar el directorio de usuarios.");
      }
      const nextUsers = data.users as UserRow[];
      setUsers(nextUsers);
      const tenantSlugs = Array.from(new Set(nextUsers.map((user) => user.tenant_slug).filter((slug): slug is string => typeof slug === "string" && slug.length > 0)));
      setOnlyTenantSlug(tenantSlugs.length === 1 ? tenantSlugs[0] : "");
      setEditors(Object.fromEntries(nextUsers.map((user) => [user.id, {
        role: normalizeEnterpriseRoleCode(user.role),
        tenantSlug: user.tenant_slug || "",
      }])));
    } catch (error) {
      setUsers([]);
      setEditors({});
      setStatus(error instanceof Error ? error.message : "No se pudo cargar el directorio de usuarios.");
    }
  }

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if (catalog.status !== "ready") return;
    setForm((current) => catalog.byCode.has(normalizeEnterpriseRoleCode(current.role))
      ? current
      : { ...current, role: preferredRole(catalog.roles) });
  }, [catalog.status, catalog.roles, catalog.byCode]);

  async function createUser() {
    const selectedRole = catalog.byCode.get(normalizeEnterpriseRoleCode(form.role));
    if (catalog.status !== "ready" || !selectedRole) {
      setStatus("La operación quedó bloqueada porque el rol no pertenece al catálogo autorizado.");
      return;
    }
    const res = await fetch("/api/iam/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        role: selectedRole.code,
        tenantSlug: selectedRole.tenantBound ? (form.tenantSlug || null) : null,
        permissions: [],
        permissionMode: ENTERPRISE_ROLE_PERMISSION_MODE,
      }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setStatus(res?.ok ? "Usuario guardado con el preset RBAC autoritativo." : (data?.reason || "No se pudo guardar el usuario."));
    if (res?.ok) {
      setForm({ email: "", fullName: "", password: "", role: preferredRole(catalog.roles), tenantSlug: "" });
      void load();
    }
  }

  async function saveUser(userId: string) {
    const editor = editors[userId];
    const selectedRole = editor && catalog.byCode.get(normalizeEnterpriseRoleCode(editor.role));
    if (catalog.status !== "ready" || !editor || !selectedRole) {
      setStatus("La operación quedó bloqueada porque el rol no pertenece al catálogo autorizado.");
      return;
    }
    const res = await fetch(`/api/iam/users/${userId}/permissions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: selectedRole.code,
        tenantSlug: selectedRole.tenantBound ? (editor.tenantSlug || null) : null,
        permissionMode: ENTERPRISE_ROLE_PERMISSION_MODE,
      }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setStatus(res?.ok ? "Usuario actualizado con el preset RBAC autoritativo." : (data?.reason || "No se pudo actualizar el usuario."));
    if (res?.ok) void load();
  }

  async function issueReset(userId: string) {
    const res = await fetch(`/api/iam/users/${userId}/reset-password`, { method: "POST" });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setStatus(data?.reason || "No se pudo iniciar el restablecimiento.");
      return;
    }
    const deliveryConfirmed = ["sent", "delivered", "queued"].includes(String(data?.deliveryStatus || "").toLowerCase());
    setStatus(deliveryConfirmed
      ? "Restablecimiento solicitado y entrega confirmada por el proveedor."
      : "Restablecimiento creado, pero esta pantalla no confirmó ninguna entrega. Configurá el proveedor antes de depender de este flujo.");
  }

  async function resetMfa(userId: string) {
    const res = await fetch(`/api/iam/users/${userId}/mfa-reset`, { method: "POST" });
    const data = await res.json().catch(() => null);
    setStatus(res.ok ? "MFA legacy revocado y sesiones invalidadas." : (data?.reason || "No se pudo revocar el MFA legacy."));
    if (res.ok) void load();
  }

  const selectedFormRole = catalog.byCode.get(normalizeEnterpriseRoleCode(form.role));
  const roleCounts = users.reduce<Record<string, number>>((counts, user) => {
    const code = normalizeEnterpriseRoleCode(user.role);
    counts[code] = (counts[code] || 0) + 1;
    return counts;
  }, {});
  const adminCount = (roleCounts.tenant_owner || 0) + (roleCounts.tenant_admin || 0);
  const inputClass = "min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm font-normal text-white disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-2 sm:gap-3" data-testid="team-summary">
        {[
          { label: "Personas con acceso", value: users.length, icon: Users, tone: "text-cyan-300" },
          { label: "Administradores", value: adminCount, icon: ShieldCheck, tone: "text-violet-300" },
          { label: "Roles en uso", value: Object.keys(roleCounts).length, icon: KeyRound, tone: "text-emerald-300" },
        ].map((tile) => (
          <Card key={tile.label} className="flex items-center gap-3 p-3 sm:p-4">
            <span className={`grid h-10 w-10 max-sm:hidden place-items-center rounded-xl bg-white/5 ${tile.tone}`}><tile.icon className="h-5 w-5" aria-hidden /></span>
            <div>
              <p className="text-2xl font-black tabular-nums text-white">{tile.value}</p>
              <p className="text-xs text-slate-400">{tile.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)]">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-white">Equipo</h2>
            <p className="text-xs text-slate-400">Cada persona entra con su usuario y ve sólo lo que su rol permite.</p>
          </div>
          <div className="mt-4">
            <EnterpriseRoleCatalogGate status={catalog.status} error={catalog.error} onRetry={catalog.reload} />
          </div>
          <ul className="mt-4 space-y-3">
            {users.map((user) => {
              const editor = editors[user.id] || { role: normalizeEnterpriseRoleCode(user.role), tenantSlug: user.tenant_slug || "" };
              const selectedRole = catalog.byCode.get(normalizeEnterpriseRoleCode(editor.role));
              const currentCode = normalizeEnterpriseRoleCode(user.role);
              const currentRole = catalog.byCode.get(currentCode);
              const areas = currentRole ? groupPermissionsByArea(currentRole.defaultPermissions) : [];
              return (
                <li key={user.id} className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 transition hover:border-cyan-300/25">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-cyan-400/30 to-violet-500/30 text-sm font-black text-white ring-1 ring-white/15">{initials(user.label, user.email)}</span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{user.label}</p>
                        <p className="truncate text-xs text-slate-400">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <span className={`rounded-full border px-2.5 py-1 ${ROLE_TONE[currentCode] || "border-white/15 bg-white/5 text-slate-200"}`}>{roleLabelEs(currentCode, currentRole?.displayName)}</span>
                      <span className="rounded-full border border-white/10 px-2.5 py-1 font-semibold text-slate-400">{currentCode === "supplier_operator" ? "Interno nexID · sólo solicitudes asignadas" : `Empresa: ${user.tenant_slug || "global"}`}</span>
                      <span className={`rounded-full border px-2.5 py-1 font-semibold ${user.mfa_enabled ? "border-amber-300/30 text-amber-200" : "border-white/10 text-slate-400"}`}>{user.mfa_enabled ? "MFA legacy detectado" : "Sin segundo factor"}</span>
                    </div>
                  </div>
                  {areas.length ? (
                    <div className="mt-3 flex flex-wrap gap-1.5" data-phone-rail aria-label="Áreas habilitadas por su rol">
                      {areas.map((area) => <span key={area.key} className="rounded-md bg-white/5 px-2 py-1 text-[11px] text-slate-300">{area.label}</span>)}
                    </div>
                  ) : null}
                  <details className="group mt-3 rounded-xl border border-white/10 bg-slate-900/40">
                    <summary className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs font-bold text-slate-200 hover:text-white">Cambiar rol o acceso<span aria-hidden className="text-slate-500 transition group-open:rotate-90">›</span></summary>
                    <div className="space-y-3 border-t border-white/10 p-3">
                      <div className="grid gap-3 md:grid-cols-3 md:items-end">
                        <EnterpriseRoleSelect
                          roles={catalog.roles}
                          value={editor.role}
                          disabled={catalog.status !== "ready"}
                          onChange={(role) => setEditors((current) => ({ ...current, [user.id]: { ...editor, role } }))}
                        />
                        <label className="grid gap-1.5 text-xs font-bold text-slate-300">
                          Empresa
                          <input
                            suppressHydrationWarning
                            className={inputClass}
                            placeholder={selectedRole?.code === "supplier_operator" ? "Sin empresa · acceso por asignación" : selectedRole?.tenantBound ? "identificador de la empresa" : "Rol global"}
                            value={editor.tenantSlug}
                            disabled={!selectedRole?.tenantBound}
                            onChange={(event) => setEditors((current) => ({ ...current, [user.id]: { ...editor, tenantSlug: event.target.value } }))}
                          />
                        </label>
                        <Button disabled={catalog.status !== "ready" || !selectedRole} className="px-3 py-2 text-sm" onClick={() => saveUser(user.id)}>Guardar cambios</Button>
                      </div>
                      <EnterpriseRolePresetSummary role={selectedRole} />
                      <div className="flex flex-wrap gap-2">
                        <Button className="px-3 py-2 text-xs" onClick={() => issueReset(user.id)}>Restablecer contraseña</Button>
                        {user.mfa_enabled ? <Button className="px-3 py-2 text-xs" onClick={() => resetMfa(user.id)}>Revocar MFA legacy</Button> : null}
                      </div>
                    </div>
                  </details>
                  {(Array.isArray(user.permissions) && user.permissions.length > 0)
                    || (Array.isArray(user.denied_permissions) && user.denied_permissions.length > 0)
                    ? <p className="mt-3 text-xs text-slate-500">Este usuario conserva {user.permissions.length === 1 ? "1 permiso directo" : `${user.permissions.length} permisos directos`} y {(user.denied_permissions?.length || 0) === 1 ? "1 denegación" : `${user.denied_permissions?.length || 0} denegaciones`}. Guardar el rol no elimina esas excepciones. {selectedRole?.code === "supplier_operator" ? "El perfil de operador limita siempre el acceso a lectura y aclaraciones asignadas, aunque existan permisos anteriores más amplios." : ""}</p>
                    : null}
                </li>
              );
            })}
          </ul>
          {catalog.status === "ready" && !users.length ? <p className="mt-4 rounded-xl border border-dashed border-white/15 p-4 text-sm text-slate-400">Todavía no hay personas cargadas. Sumá la primera desde el formulario.</p> : null}
        </Card>

        <Card className="h-fit p-5 sm:p-6 xl:sticky xl:top-6">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-400/15 text-cyan-200"><UserPlus className="h-4 w-4" aria-hidden /></span>
            <h2 className="text-lg font-semibold text-white">Sumar una persona</h2>
          </div>
          <p className="mt-2 text-sm text-slate-400">Elegí su rol: los permisos salen del rol, no se escriben a mano.</p>
          <MobileCollapsible id="team-add-person" label="Cargar sus datos">
          <div className="mt-4 grid gap-3">
            <label htmlFor="managed-user-email" className="grid gap-1.5 text-xs font-bold text-slate-300">
              Correo electrónico
              <input id="managed-user-email" name="email" type="email" autoComplete="username" suppressHydrationWarning className={inputClass} value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
            </label>
            <label htmlFor="managed-user-full-name" className="grid gap-1.5 text-xs font-bold text-slate-300">
              Nombre completo
              <input id="managed-user-full-name" name="fullName" autoComplete="name" suppressHydrationWarning className={inputClass} value={form.fullName} onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))} />
            </label>
            <div className="grid gap-1.5">
              <label htmlFor="managed-user-initial-password" className="grid gap-1.5 text-xs font-bold text-slate-300">
                Contraseña inicial
                <input id="managed-user-initial-password" name="password" type="password" autoComplete="new-password" aria-describedby="managed-user-password-help" suppressHydrationWarning className={inputClass} value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} />
              </label>
              <p id="managed-user-password-help" className="text-xs leading-relaxed text-slate-400">No vence ni exige cambio automático al ingresar. Crear la cuenta no verifica el correo.</p>
            </div>
            <EnterpriseRoleSelect
              roles={catalog.roles}
              value={form.role}
              disabled={catalog.status !== "ready"}
              onChange={(role) => setForm((current) => ({ ...current, role }))}
            />
            <label className="grid gap-1.5 text-xs font-bold text-slate-300">
              Empresa
              <input
                suppressHydrationWarning
                className={inputClass}
                placeholder={selectedFormRole?.code === "supplier_operator" ? "Sin empresa · acceso por asignación" : selectedFormRole?.tenantBound ? "identificador de la empresa" : "Rol global"}
                value={form.tenantSlug}
                disabled={!selectedFormRole?.tenantBound}
                onChange={(event) => setForm((current) => ({ ...current, tenantSlug: event.target.value }))}
              />
            </label>
            <EnterpriseRolePresetSummary role={selectedFormRole} />
            {selectedFormRole?.code === "supplier_operator" ? <p className="text-xs leading-relaxed text-slate-400">Crear este perfil no asigna solicitudes ni envía una invitación. El superadministrador elige después qué solicitudes puede gestionar.</p> : null}
            <Button disabled={catalog.status !== "ready" || !selectedFormRole} className="w-full" onClick={createUser}>Guardar usuario</Button>
            {status ? <p className="text-xs text-cyan-200" aria-live="polite">{status}</p> : null}
          </div>
          </MobileCollapsible>
        </Card>
      </div>
    </div>
  );
}
