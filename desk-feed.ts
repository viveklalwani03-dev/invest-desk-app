import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Public, read-only feed for the Invest Desk web app. GET only, desk_* rows only, never writes.
// Paper-trading and market data only: real holdings are never published to widget_feed.
const KEYS = ["desk_markets", "desk_tape", "desk_rates_fx", "desk_commodities", "desk_paper", "desk_brief", "desk_alerts", "desk_learn", "desk_headlines"];
const BASE = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: { ...H, "Access-Control-Allow-Methods": "GET" } });
  if (req.method !== "GET") return new Response(JSON.stringify({ error: "read only" }), { status: 405, headers: H });
  const r = await fetch(`${BASE}/rest/v1/widget_feed?select=key,payload,updated_at&key=in.(${KEYS.join(",")})`, {
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` },
  });
  if (!r.ok) return new Response(JSON.stringify({ error: "feed unavailable" }), { status: 502, headers: H });
  const out: Record<string, unknown> = { at: new Date().toISOString() };
  for (const row of await r.json()) out[row.key] = { ...(row.payload ?? {}), updated_at: row.updated_at };
  return new Response(JSON.stringify(out), { headers: { ...H, "Cache-Control": "public, max-age=60" } });
});
