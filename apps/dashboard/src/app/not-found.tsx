import Link from "next/link";
import { ArrowLeft, LayoutDashboard, ScanLine } from "lucide-react";

export const metadata = { title: "Pantalla no disponible · nexID" };

/** Branded 404 for the business console: clear next steps, no dead end. */
export default function NotFound() {
  return (
    <main className="relative grid min-h-[100dvh] place-items-center overflow-hidden bg-slate-950 px-6 py-16 text-slate-100">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_30%,rgba(34,211,238,.18),transparent_70%),radial-gradient(40%_40%_at_80%_80%,rgba(99,102,241,.16),transparent_70%)]" />
      <section className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900/70 p-8 text-center shadow-[0_30px_80px_-30px_rgba(8,47,73,.8)] backdrop-blur">
        <span aria-hidden className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-lg font-black text-slate-950 shadow-lg">NI</span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">Error 404</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white">No encontramos esta pantalla</h1>
        <p className="mt-3 text-sm leading-6 text-slate-300">Puede que el enlace esté incompleto, que la sección haya cambiado de lugar o que tu cuenta no tenga permiso para verla. Si la necesitás, pedile acceso al administrador de tu empresa. Tus datos no se modificaron.</p>
        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <Link href="/" prefetch={false} className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-3 text-sm font-black text-slate-950 transition hover:-translate-y-0.5 hover:bg-cyan-200 motion-reduce:transform-none">
            <LayoutDashboard aria-hidden className="h-4 w-4" /> Ir al centro de control
          </Link>
          <Link href="/events" prefetch={false} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-400/40 px-4 py-3 text-sm font-bold text-slate-200 transition hover:-translate-y-0.5 hover:border-cyan-300/50 motion-reduce:transform-none">
            <ScanLine aria-hidden className="h-4 w-4" /> Ver lecturas
          </Link>
        </div>
        <Link href="/login" prefetch={false} className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-200">
          <ArrowLeft aria-hidden className="h-3.5 w-3.5" /> Volver a iniciar sesión
        </Link>
      </section>
    </main>
  );
}
