export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { publicWineElabel, WineElabelError } from "../../../lib/wine-elabel";

// Sin registro de visitas, sin cookies y sin datos de quien consulta.
const headers = { "cache-control": "public, max-age=300, s-maxage=300", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };

export async function GET(req: Request) {
  try {
    const q = new URL(req.url).searchParams;
    return Response.json(await publicWineElabel(q.get("tenant") || "", q.get("bid") || ""), { headers });
  } catch (error) {
    const status = error instanceof WineElabelError ? error.status : 503;
    const reason = error instanceof WineElabelError ? error.reason : "wine_elabel_unavailable";
    return Response.json({ ok: false, reason }, { status, headers: { ...headers, "cache-control": "no-store" } });
  }
}
