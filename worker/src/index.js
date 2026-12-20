/**
 * FurGuard & Care API — Cloudflare Worker (free plan).
 *
 * POST /sponsor  : records a test-mode sponsorship after four checks, cheapest first:
 *                  1. idempotency (same request twice counts once)
 *                  2. rate limit per visitor (hashed IP, never stored in clear)
 *                  3. Cloudflare Turnstile, verified server-side with the secret key
 *                  4. behaviour rules on the session (time to fill, pointer and key activity)
 * GET  /ledger   : public transparency ledger: recent sponsorships, totals, rejected attempts by layer.
 *
 * No money moves: amounts and fees are computed for display, as the competition requires.
 * Secrets: TURNSTILE_SECRET is set in the dashboard (Settings > Variables and Secrets), never in code.
 */

const ALLOWED_ORIGINS = ["https://joaohounkonnou90-beep.github.io", "https://furguard-care.vercel.app", "http://localhost:8766"];
const LIMIT_PER_HOUR = 5;          // accepted or attempted sponsorships per visitor per hour
const MIN_FILL_MS = 1500;          // a human needs more than 1.5 s to pick a pet and an amount
const MAX_ENTRIES = 100;           // entries kept in the public ledger
const LEDGER_KEY = "ledger:v1";

const json = (data, status, origin) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "cache-control": "no-store",
  },
});

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
}

// Whole cents, rounded half up per line, so fees + net always equal the gift.
// Same rule as the donor page (docs/index.html) and scripts/test_fees.mjs.
function fees(gift, mode) {
  const g = Math.round(gift * 100);
  const card = Math.floor((g * 3 + 50) / 100) + 100;                       // Stripe Malaysia, domestic card: 3% + RM 1
  const rec = mode === "monthly" ? Math.floor((g * 7 + 500) / 1000) : 0;   // recurring billing: 0.7%
  return { fees: (card + rec) / 100, net: (g - card - rec) / 100 };
}

async function loadLedger(env) {
  return (await env.LEDGER.get(LEDGER_KEY, "json")) || {
    entries: [], totals: { n: 0, gift: 0, fees: 0, net: 0 },
    rejected: { invalid: 0, rate_limit: 0, turnstile: 0, behaviour: 0 },
  };
}

async function countRejection(env, layer) {
  const l = await loadLedger(env);
  l.rejected[layer] = (l.rejected[layer] || 0) + 1;
  try { await env.LEDGER.put(LEDGER_KEY, JSON.stringify(l)); } catch { /* best effort: the request is still refused */ }
}

async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return { ok: false, why: "server_not_configured" };
  if (!token || token.length > 2048) return { ok: false, why: "missing_token" };
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  form.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  const out = await r.json();
  return { ok: !!out.success, why: (out["error-codes"] || []).join(",") || null };
}

async function sponsor(request, env, origin) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, layer: "invalid", msg: "Body is not JSON." }, 400, origin); }
  const simulate = b.simulate === true;   // demo "bot attack": its rejections are shown to the user, not stored
  const gift = Number(b.gift), mode = b.mode === "monthly" ? "monthly" : b.mode === "once" ? "once" : null;
  const pet = String(b.petName || "").replace(/[^\p{L}\p{N} '\-]/gu, "").slice(0, 40);
  const petId = String(b.petId || "").replace(/[^a-z0-9-]/gi, "").slice(0, 20);
  const s = b.session || {};
  if (!(gift >= 5 && gift <= 5000) || !mode || !pet) {
    if (!simulate) await countRejection(env, "invalid");
    return json({ ok: false, layer: "invalid", msg: "Amount must be RM 5–5,000, with a pet and a mode." }, 400, origin);
  }

  // 1. Idempotency: a double click or a retry returns the first answer
  const idem = String(b.idem || "").replace(/[^a-z0-9-]/gi, "").slice(0, 40);
  if (idem && !simulate) {
    const seen = await env.LEDGER.get("idem:" + idem, "json");
    if (seen) return json({ ...seen, duplicate: true }, 200, origin);
  }

  // 2. Rate limit per visitor (hashed IP + hour)
  const ip = request.headers.get("cf-connecting-ip") || "0.0.0.0";
  const hour = Math.floor(Date.now() / 3600000);
  const rlKey = `rl:${simulate ? "sim" : "real"}:${await sha256(ip + (env.IP_SALT || "furguard"))}:${hour}`;
  const count = Number(await env.LEDGER.get(rlKey)) || 0;
  if (count >= LIMIT_PER_HOUR) {
    if (!simulate) await countRejection(env, "rate_limit");
    return json({ ok: false, layer: "rate_limit", msg: "Too many sponsorships from this connection in one hour." }, 429, origin);
  }
  // KV takes about one write per second per key. A burst that collides on this
  // counter is itself a bot signal, so a failed write counts as a rate-limit hit.
  try { await env.LEDGER.put(rlKey, String(count + 1), { expirationTtl: 3900 }); }
  catch {
    if (!simulate) await countRejection(env, "rate_limit");
    return json({ ok: false, layer: "rate_limit", msg: "Too many sponsorships at once from this connection." }, 429, origin);
  }

  // 3. Turnstile: proves a real browser and a likely human
  const t = await verifyTurnstile(env, b.token, ip);
  if (!t.ok) {
    if (!simulate) await countRejection(env, "turnstile");
    return json({ ok: false, layer: "turnstile", msg: "Human check failed.", detail: t.why }, 403, origin);
  }

  // 4. Behaviour rules on the session
  const fill = Number(s.fillMs) || 0, moves = Number(s.pointerMoves) || 0, keys = Number(s.keys) || 0;
  if (fill < MIN_FILL_MS || (moves === 0 && keys === 0)) {
    if (!simulate) await countRejection(env, "behaviour");
    return json({ ok: false, layer: "behaviour", msg: "This session does not look like a person choosing a pet." }, 403, origin);
  }

  // Accepted: record in the public ledger (no personal data)
  const f = fees(gift, mode);
  const g2 = Math.round(gift * 100) / 100;
  const entry = { t: Date.now(), petId, pet, mode, gift: g2, ...f };
  const l = await loadLedger(env);
  l.entries.unshift(entry);
  l.entries = l.entries.slice(0, MAX_ENTRIES);
  l.totals.n += 1;
  l.totals.gift = +(l.totals.gift + g2).toFixed(2);
  l.totals.fees = +(l.totals.fees + f.fees).toFixed(2);
  l.totals.net = +(l.totals.net + f.net).toFixed(2);
  await env.LEDGER.put(LEDGER_KEY, JSON.stringify(l));
  const res = { ok: true, entry };
  if (idem) await env.LEDGER.put("idem:" + idem, JSON.stringify(res), { expirationTtl: 86400 });
  return json(res, 200, origin);
}

export default {
  async fetch(request, env) {
    const reqOrigin = request.headers.get("origin") || "";
    const origin = ALLOWED_ORIGINS.includes(reqOrigin) ? reqOrigin : ALLOWED_ORIGINS[0];
    const url = new URL(request.url);
    // A 204 response must have no body, or the Response constructor throws.
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "access-control-max-age": "86400",
    } });
    if (url.pathname === "/ledger" && request.method === "GET") {
      const l = await loadLedger(env);
      return json({ ...l, configured: !!env.TURNSTILE_SECRET }, 200, origin);
    }
    if (url.pathname === "/sponsor" && request.method === "POST") {
      if (reqOrigin && !ALLOWED_ORIGINS.includes(reqOrigin)) return json({ ok: false, layer: "invalid", msg: "Origin not allowed." }, 403, origin);
      try { return await sponsor(request, env, origin); }
      catch (e) { return json({ ok: false, layer: "server", msg: "Temporary server error, please try again." }, 503, origin); }
    }
    return json({ name: "FurGuard & Care API", endpoints: ["GET /ledger", "POST /sponsor"] }, 200, origin);
  },
};
