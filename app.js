// Invest Desk 2.0: a portfolio manager's phone desk. Paper simulation and teaching only, not advice.
// Everything personal (read, saved, settings) stays on this phone in localStorage. The feed is public, read-only, desk_* rows.
const FEED = "https://itwpdhbtklqgcmlzpphe.supabase.co/functions/v1/desk-feed", VERSION = "2.0 · Dec 24, 2026", TZ = "America/Toronto";
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("desk." + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem("desk." + k, JSON.stringify(v)) } catch { } } };
const num = v => v != null && v !== "" && isFinite(v);
const pc = (v, dp = 1) => !num(v) ? '<span class="na">n/a</span>' : `<span class="${v > 0 ? "up" : v < 0 ? "dn" : ""}">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(dp)}%</span>`;
const pp = v => !num(v) ? '<span class="na">n/a</span>' : `<span class="${v > 0 ? "up" : v < 0 ? "dn" : ""}">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)} pts</span>`;
const money = (v, dp = 0) => !num(v) ? '<span class="na">n/a</span>' : (v < 0 ? "−$" : "$") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });
const fx = (v, dp = 2) => !num(v) ? "n/a" : (+v).toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });
const when = at => { const d = new Date(at); return isNaN(d) ? "" : d.toLocaleString("en-CA", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) };
const day = at => { const s = String(at ?? ""), d = new Date(s.length === 10 ? s + "T12:00:00" : s.replace(" ", "T")); /* Safari rejects "YYYY-MM-DD HH:MM" */ return isNaN(d) ? esc(at) : d.toLocaleDateString("en-CA", { timeZone: TZ, weekday: "short", month: "short", day: "numeric" }) };
const ago = at => { const s = (Date.now() - new Date(at)) / 1000; if (!isFinite(s)) return ""; if (s < 0) return when(at); if (s < 90) return "just now"; if (s < 3600) return Math.round(s / 60) + "m ago"; if (s < 86400) return Math.round(s / 3600) + "h ago"; return Math.round(s / 86400) + "d ago" };
const NA = '<span class="na">Not available yet.</span>';
const card = (title, body, foot, cls = "") => `<section class="card ${cls}">${title ? `<h3>${title}</h3>` : ""}${body}${foot ? `<p class="n">${foot}</p>` : ""}</section>`;
const sec = (t, right = "") => `<h2 class="sec"><span>${t}</span><span class="n">${right}</span></h2>`;

// ---- glossary: known terms become tappable explanations ----
const GL = {}; GLOSSARY.forEach(g => [g.k, ...(g.a || [])].forEach(n => GL[n.toLowerCase()] = g));
const RX = new RegExp("(?<![\\w])(" + Object.keys(GL).sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?![\\w])", "gi");
const x = t => esc(t).replace(RX, m => `<span class="t" role="button" tabindex="0" data-k="${esc(m.toLowerCase())}">${m}</span>`);
let lastFocus = null;
function sheet(html) { lastFocus = document.activeElement; const s = $("#sheet"); s.innerHTML = `<div class="card">${html}<button class="btn" style="width:100%;margin-top:12px" data-close>Close</button></div>`; s.hidden = false; s.querySelector("[data-close]").focus() }
const closeSheet = () => { $("#sheet").hidden = true; lastFocus && lastFocus.focus && lastFocus.focus() };

// ---- data: cached feed (opens instantly, works offline) + daily explained stories ----
let FEEDDATA = store.get("feed", null), FROM_CACHE = !!FEEDDATA, FETCHED = store.get("fetched", 0), LOADING = false;
let ST = STORIES, AS = ASOF;
async function loadFeed(manual) {
  if (LOADING) return; LOADING = true; stamp("refreshing");
  try {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
    const r = await fetch(FEED, { signal: ctl.signal, cache: "no-store" }); clearTimeout(to);
    if (!r.ok) throw new Error(r.status);
    FEEDDATA = await r.json(); FROM_CACHE = false; FETCHED = Date.now(); store.set("feed", FEEDDATA); store.set("fetched", FETCHED);
  } catch { FROM_CACHE = !!FEEDDATA; if (manual) toast(FEEDDATA ? "Offline: showing saved data" : "Can't reach the feed. Check your connection.") }
  LOADING = false; stamp(); render(true);
}
function loadStories() { return fetch("stories.json?" + Date.now(), { cache: "no-store" }).then(r => r.json()).then(j => { if (j.stories?.length) { ST = j.stories; AS = j.asof; store.set("stories", j); render(true) } }).catch(() => { const j = store.get("stories"); if (j?.stories?.length) { ST = j.stories; AS = j.asof } }) }
function stamp(s) {
  const dot = $("#sdot"), el = $("#stamp"); if (!el) return;
  if (s) { el.textContent = s; return }
  const age = FETCHED ? (Date.now() - FETCHED) / 60000 : Infinity;
  dot.className = "dot " + (!FEEDDATA ? "bad" : FROM_CACHE || age > 30 ? "warn" : "ok");
  el.textContent = !FEEDDATA ? "offline" : FROM_CACHE ? "saved " + ago(FETCHED) : ago(FETCHED);
}
let toastT; function toast(t) { let el = $("#toast"); if (!el) { el = document.createElement("div"); el.id = "toast"; el.setAttribute("role", "status"); el.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(70px + env(safe-area-inset-bottom));background:var(--t);color:var(--bg);padding:8px 14px;border-radius:99px;font-size:13px;z-index:20;max-width:90vw"; document.body.append(el) } el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 2600) }

// ---- derived data ----
const D = () => FEEDDATA || {};
const BOOKN = { A_fundamental: "A · Fundamental", B_active: "B · Active swing", C_options: "C · Options", BENCH_spy: "SPY benchmark" };
const BOOKD = { A_fundamental: "Top-ranked quality and value stocks, held for months.", B_active: "Short-term pullback trades with a stop and a target.", C_options: "Defined-risk option strategies.", BENCH_spy: "Buy-and-hold S&P 500 to judge the others." };
const bookName = n => BOOKN[n] || n, isBench = n => /BENCH/.test(n);
const books = () => [...(D().desk_paper?.books || [])].sort((a, b) => isBench(a.name) - isBench(b.name) || a.name.localeCompare(b.name)), positions = () => D().desk_paper?.positions || [];
const bench = () => books().find(b => isBench(b.name));
const curve = n => D().desk_paper?.curve?.[n] || [];
const startEq = n => curve(n)[0]?.[1] || 25000;
const NM = { "^STOXX50E": "Euro Stoxx 50", "^FTSE": "FTSE 100", "^N225": "Nikkei 225", "^GDAXI": "DAX", "^HSI": "Hang Seng", "^GSPTSE": "TSX", "CAD=X": "USD/CAD", "BTC-USD": "Bitcoin" };
const YLD = /^\^(IRX|FVX|TNX|TYX)$/; // Treasury yields: show the level in % and the move in basis points, not a % of a %
const isY = i => YLD.test(i.symbol), nameOf = i => (i.name && i.name !== i.symbol ? i.name : NM[i.symbol] || i.symbol);
const chg = i => isY(i) ? (!num(i.chg_pct) ? '<span class="na">n/a</span>' : (() => { const bp = i.price * i.chg_pct / (100 + i.chg_pct) * 100; return `<span class="${bp > .05 ? "dn" : bp < -.05 ? "up" : ""}">${bp > 0 ? "+" : bp < 0 ? "−" : ""}${Math.abs(bp).toFixed(1)} bp</span>` })()) : pc(i.chg_pct, 2);
const lvl = i => isY(i) ? fx(i.price) + "%" : fx(i.price, i.price > 999 ? 0 : 2);
const tidy = t => String(t || "").replace(/\b(A_fundamental|B_active|C_options|BENCH_spy)\b/g, m => "Book " + bookName(m));
const normTape = d => { if (!d) return []; if (d.items) return d.items; const o = []; for (const g of Object.values(d.groups || {})) for (const r of g.rows || []) o.push({ symbol: r.symbol, price: r.price, chg_pct: +r.chg === 0 ? null : r.chg }); return o };
const tape = () => normTape(D().desk_tape || D().desk_markets), rates = () => normTape(D().desk_rates_fx), comm = () => normTape(D().desk_commodities);
const wire = () => { const seen = new Set(); return (D().desk_headlines?.items || []).filter(i => /^https:\/\//.test(i.u) && i.t && !seen.has(i.t) && seen.add(i.t)) };

// which held companies a text names (ticker in capitals, or a company name)
const ALIAS = { SMCI: "Super Micro|Supermicro", SNDK: "SanDisk|Sandisk", VRT: "Vertiv", MU: "Micron", RDDT: "Reddit", NU: "Nubank|Nu Holdings", B: "Barrick", FIX: "Comfort Systems", LLY: "Eli Lilly|Lilly", NVDA: "Nvidia|NVIDIA", AVGO: "Broadcom" };
let HOLDRX = null, HOLDKEY = "";
function holdMatchers() {
  const ps = positions().filter(p => p.symbol !== "SPY"), key = ps.map(p => p.symbol).join();
  if (key === HOLDKEY) return HOLDRX; HOLDKEY = key;
  HOLDRX = ps.map(p => { const parts = [p.symbol.length >= 2 ? "\\$?" + p.symbol : null, ALIAS[p.symbol]].filter(Boolean); return parts.length ? { sym: p.symbol, rx: new RegExp("(?<![\\w])(" + parts.join("|") + ")(?![\\w])") } : null }).filter(Boolean);
  return HOLDRX;
}
const namesHeld = text => [...new Set(holdMatchers().filter(m => m.rx.test(text || "")).map(m => m.sym))];
const whoHolds = sym => [...new Set(positions().filter(p => p.symbol === sym).map(p => bookName(p.book).split(" · ")[0]))];
const heldNote = syms => syms.length ? `Names ${syms.map(s => `<b>${esc(s)}</b>`).join(", ")}, held in Book ${[...new Set(syms.flatMap(whoHolds))].join(" & ")}.` : "";

// ---- risk engine: the same rules the desk would apply, shown as flags ----
const LIMITS = { single: 15, loss: -5, stopNear: 5, ddBook: -10, earnDays: 7 };
function flagsFor(bookN) {
  const out = [], b = books().find(k => k.name === bookN); if (!b || isBench(bookN)) return out;
  const eq = b.equity || 0, today = new Date(new Date().toLocaleString("en-US", { timeZone: TZ }));
  if (num(b.drawdown_pct) && b.drawdown_pct <= LIMITS.ddBook) out.push({ sev: "hi", sym: "", t: `Book drawdown ${b.drawdown_pct.toFixed(1)}% breaches the ${LIMITS.ddBook}% limit: cut risk before adding.` });
  for (const h of positions().filter(p => p.book === bookN)) {
    const w = eq && h.value ? h.value / eq * 100 : null;
    if (h.symbol !== "SPY" && w > LIMITS.single) out.push({ sev: "hi", sym: h.symbol, t: `${h.symbol} is ${w.toFixed(0)}% of the book, above the ${LIMITS.single}% single-stock limit. Trim to size.` });
    if (num(h.pl_pct) && h.pl_pct <= LIMITS.loss) out.push({ sev: "md", sym: h.symbol, t: `${h.symbol} is ${Math.abs(h.pl_pct).toFixed(1)}% below cost. Re-check the reason it was bought.` });
    if (h.stop && h.last) { const d = (h.last / h.stop - 1) * 100; if (d < LIMITS.stopNear) out.push({ sev: d < 2 ? "hi" : "md", sym: h.symbol, t: `${h.symbol} is ${d.toFixed(1)}% above its stop (${fx(h.stop)}). A small drop exits the trade.` }) }
  }
  for (const e of D().desk_paper?.earnings || []) {
    if (!positions().some(p => p.book === bookN && p.symbol === e.symbol)) continue;
    const dd = Math.round((new Date(e.date + "T12:00:00") - today) / 864e5);
    if (dd >= 0 && dd <= LIMITS.earnDays) out.push({ sev: "md", sym: e.symbol, t: `${e.symbol} reports earnings ${dd === 0 ? "today" : "in " + dd + " day" + (dd > 1 ? "s" : "")} (${day(e.date)}). Expect a big move either way; decide sizing before, not after.` });
  }
  return out;
}
const allFlags = () => books().filter(b => !isBench(b.name)).flatMap(b => flagsFor(b.name).map(f => ({ ...f, book: b.name })));
const flagHtml = fs => fs.map(f => `<div class="flag"><b class="sev ${f.sev}">${f.sev === "hi" ? "ACT" : f.sev === "md" ? "REVIEW" : "NOTE"}</b><div>${esc(f.t)}${f.book ? `<div class="n">${esc(bookName(f.book))}</div>` : ""}</div></div>`).join("");

// ---- market clock (Toronto / NYSE hours; holidays come from the data date) ----
function session() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const m = +p.hour * 60 + +p.minute, wk = /Sat|Sun/.test(p.weekday);
  if (wk) return { k: "closed", n: "Weekend recap" };
  if (m < 570) return { k: "pre", n: "Pre-market brief" };
  if (m < 960) return { k: "open", n: "Market open · figures are last close" };
  return { k: "post", n: "End-of-day recap" };
}

// ---- tiny SVG line chart: cumulative % from the first point ----
function lineChart(series, h = 150) {
  series = series.filter(s => s.pts.length > 1); if (!series.length) return `<p class="n">The chart appears after two trading days of history.</p>`;
  const W = 340, H = h, L = 38, R = 8, T = 10, B = 20;
  const norm = series.map(s => ({ ...s, v: s.pts.map(p => (p[1] / s.pts[0][1] - 1) * 100) }));
  const all = norm.flatMap(s => s.v).concat(0); let lo = Math.min(...all), hi = Math.max(...all); if (hi - lo < .5) { hi += .25; lo -= .25 }
  const n = Math.max(...norm.map(s => s.v.length)), X = i => L + (W - L - R) * i / Math.max(n - 1, 1), Y = v => T + (H - T - B) * (hi - v) / (hi - lo);
  const lab = v => (v > 0 ? "+" : "") + v.toFixed(1) + "%", dates = series[0].pts;
  const paths = norm.map(s => `<path d="${s.v.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(" ")}" fill="none" style="stroke:${s.c}" stroke-width="${s.w || 2.2}" ${s.dash ? 'stroke-dasharray="4 3"' : ""} stroke-linejoin="round"/>`).join("");
  const last = norm.map(s => `<circle cx="${X(s.v.length - 1)}" cy="${Y(s.v.at(-1))}" r="3" style="fill:${s.c}"/>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(norm.map(s => s.n + " " + lab(s.v.at(-1))).join(", "))}">
    <line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" style="stroke:var(--l)" stroke-dasharray="3 3"/>
    <text x="4" y="${Y(hi) + 4}" font-size="10" style="fill:var(--m)">${lab(hi)}</text><text x="4" y="${Y(lo) + 4}" font-size="10" style="fill:var(--m)">${lab(lo)}</text>
    <text x="${L}" y="${H - 5}" font-size="10" style="fill:var(--m)">${esc(day(dates[0][0]))}</text><text x="${W - R}" y="${H - 5}" font-size="10" text-anchor="end" style="fill:var(--m)">${esc(day(dates.at(-1)[0]))}</text>
    ${paths}${last}</svg><div class="legend">${norm.map(s => `<span><i style="background:${s.c}"></i>${esc(s.n)} ${lab(s.v.at(-1))}</span>`).join("")}</div>`;
}
const bookVsSpy = n => lineChart([{ n: bookName(n).split(" · ")[0] === "SPY benchmark" ? "SPY" : "Book " + bookName(n).split(" · ")[0], c: "var(--a)", pts: curve(n), w: 2.6 }, ...(isBench(n) ? [] : [{ n: "SPY", c: "var(--m)", pts: curve("BENCH_spy"), dash: 1 }])]);

// ---- stories: read / saved state stays on the phone ----
const sid = s => (s.title || s.t || "").slice(0, 80);
let READ = new Set(store.get("read", [])), SAVED = store.get("saved", {}), OPEN = new Set();
const srcLinks = s => (s.src || []).filter(u => /^https:\/\//.test(u.url)).map(u => `<a class="chip" href="${esc(u.url)}" rel="noopener" target="_blank">${esc(u.name)}${u.date ? ` <span class="n">${esc(u.date.replace(/, \d{4}$/, ""))}</span>` : ""}</a>`).join("");
function storyCard(s, compact) {
  const id = sid(s), open = OPEN.has(id), held = namesHeld(`${s.title} ${s.what} ${s.why}`);
  const first = String(s.what || "").split(/(?<=\.)\s/)[0];
  return `<article class="card story ${READ.has(id) && !open ? "read" : ""}"><div class="row"><span class="tag">${esc(s.tag)}</span>${held.length ? `&nbsp;<span class="tag own">You hold ${esc(held.join(", "))}</span>` : ""}<span class="sp"></span><span class="n">${(s.src || []).length} source${(s.src || []).length === 1 ? "" : "s"}</span></div>
    <h3 data-open="${esc(id)}">${esc(s.title)}</h3>${open ? `<h4>What happened</h4><p>${x(s.what)}</p><h4>Why it matters for a portfolio</h4><p>${x(s.why)}</p>${held.length ? `<p class="why">${heldNote(held)}</p>` : ""}<h4>What to watch</h4><p>${x(s.watch)}</p>
    ${s.q ? `<details><summary>Test yourself</summary><p><b>${esc(s.q.q)}</b></p><p class="why">${x(s.q.a)}</p></details>` : ""}<h4>Sources</h4><div>${srcLinks(s) || '<span class="na">Not listed</span>'}</div>` : `<p class="n">${esc(first)}</p>`}
    <div class="acts"><button class="btn sm ${open ? "on" : ""}" data-open="${esc(id)}">${open ? "Show less" : "Walk me through it"}</button><button class="btn sm" data-save="${esc(id)}" aria-pressed="${!!SAVED[id]}">${SAVED[id] ? "★ Saved" : "☆ Save"}</button>${compact ? "" : `<button class="btn sm" data-read="${esc(id)}">${READ.has(id) ? "Mark unread" : "Mark read"}</button>`}</div></article>`;
}

// ---- themes: wire headlines sorted and explained by kind (rules, not AI) ----
const THEMES = [
  { n: "Rates & central banks", rx: /\b(fed|fomc|powell|rates?|yields?|treasur\w*|bonds?|inflation|pce|cpi|central banks?|bank of canada|ecb|boj|rate (hikes?|cuts?))\b/i, src: /Federal Reserve|Bank of Canada/,
    why: "The price of money. Higher yields lower what future profits are worth today, which hits long-duration growth stocks and existing bonds, and they raise the return on cash.", watch: "US 2-year and 10-year yields, Fed and Bank of Canada decisions, inflation prints versus forecast." },
  { n: "Trade & policy", rx: /\b(tariffs?|trade|china|chinese|exports?|export-control\w*|sanctions?|congress|senate|house|trump|bill|regulat\w*|white house|truce|government|guardrails)\b/i,
    why: "Policy changes who can sell what to whom. Tariffs and export controls move costs, margins and supply chains, and hit sectors unevenly (chips, autos, materials).", watch: "Is it a proposal, one chamber's vote, or law? Only enacted rules change cash flows." },
  { n: "AI & tech", rx: /\b(ai|nvidia|chips?|semiconductors?|micron|broadcom|amd|openai|altman|data cent(er|re)s?|tech|apple|microsoft|alphabet|google|amazon|meta|tesla|spacex)\b/i,
    why: "AI spending is the market's biggest earnings driver and its biggest concentration risk: a handful of mega-caps make up a large share of index returns.", watch: "Hyperscaler capex guidance, chip demand, and whether valuations still assume perfection." },
  { n: "Energy & commodities", rx: /\b(oil|crude|opec|gas|gold|silver|copper|commodit\w*|rare[- ]earths?|lithium|solar|energy|brent|wti)\b/i,
    why: "Commodities feed inflation and margins. Higher oil helps producers and hurts transport and consumers; gold tends to rise when real yields fall or fear rises.", watch: "Oil versus inflation expectations; gold versus real yields." },
  { n: "Economy", rx: /\b(gdp|jobs|payrolls?|unemployment|consumers?|retail|recession|econom\w*|housing|home sales|spending|wages|confidence|holiday|travel|storms?)\b/i,
    why: "Growth and the consumer drive earnings. Strong data supports profits but can keep rates higher for longer; weak data does the reverse.", watch: "The next jobs, inflation and GDP releases against consensus." },
  { n: "Canada", rx: /\b(canada|canadian|tsx|loonie|ottawa|toronto)\b/i,
    why: "Your home market and currency. Bank of Canada policy, oil and the loonie drive TSX banks and energy, and change what US assets are worth in CAD.", watch: "USD/CAD, the Bank of Canada, oil." },
  { n: "Companies & deals", rx: /\b(mergers?|acqui\w*|takeovers?|bids?|deals?|earnings|profits?|revenue|ipo|stake|buybacks?|ceo|shares?|stocks?)\b/i,
    why: "Company news moves single stocks. Judge it against what was expected, not in isolation, and ask whether it changes long-run cash flows.", watch: "Guidance and margins, not just the headline beat or miss." },
  { n: "Markets", rx: /\b(s&p|dow|nasdaq|markets?|rally|sell-?off|wall street|futures|volatility|vix)\b/i,
    why: "The market's overall risk mood. Breadth (how many stocks join a move) and volatility tell you how sturdy a rally is.", watch: "Broad gains or a few leaders? Is the VIX rising with prices?" }];
const OTHER = { n: "Personal finance & lifestyle", why: "Low signal for a portfolio: advice columns, lifestyle and property stories. Skim only.", watch: "" };
const themeOf = i => THEMES.find(t => (t.src && t.src.test(i.s)) || t.rx.test(i.t)) || OTHER;
let SEEN = store.get("seen", 0);
const hlRow = i => { const held = namesHeld(i.t), k = "w:" + i.u; return `<div class="row-item"><a href="${esc(i.u)}" rel="noopener" target="_blank">${i.at > SEEN ? '<span class="dot warn" aria-label="new"></span> ' : ""}${esc(i.t)}</a>
  <div class="row n"><span class="src">${esc(i.s)}</span>&nbsp;${esc(ago(i.at))}${held.length ? `&nbsp;<span class="tag own">${esc(held.join(", "))}</span>` : ""}<span class="sp"></span><button class="btn link" data-wsave="${esc(i.u)}" aria-label="Save headline">${SAVED[k] ? "★" : "☆"}</button></div></div>` };

// ======================= TODAY =======================
function vToday() {
  const d = D(), b = d.desk_brief, p = d.desk_paper, ss = session();
  if (!p) return card("", `<p>Connecting to the desk…</p>${FEEDDATA ? "" : '<p class="n">If this persists, check your connection and tap refresh.</p>'}`);
  const A = books().find(k => k.name === "A_fundamental"), sp = bench(), flags = allFlags(), act = flags.filter(f => f.sev !== "lo");
  const reg = b?.regime || "n/a", rc = /on|bull|up/i.test(reg) ? "up" : /off|bear|down/i.test(reg) ? "dn" : "mid";
  const headline = act.length ? `${act.length} item${act.length > 1 ? "s" : ""} to review` : "Nothing needs action today";
  const hero = `<section class="card hero ${act.length ? "" : "calm"}"><div class="eyebrow">${esc(ss.n)} · ${esc(new Date().toLocaleDateString("en-CA", { timeZone: TZ, weekday: "long", month: "long", day: "numeric" }))}</div>
    <h2>${headline}</h2>${act.length ? flagHtml(act.slice(0, 4)) + (act.length > 4 ? `<button class="btn link" data-v="book">See all ${act.length} in Portfolio</button>` : "")
      : `<p>No position breaks a risk limit, no holding reports earnings within ${LIMITS.earnDays} days, and no stop is close. The items below are context.</p>`}
    <p class="n">Market regime <span class="pill ${rc}">${x(reg)}</span> ${esc(b?.why || "")}</p></section>`;
  const perf = A ? card("Book A vs the S&P 500", `<div class="kpi"><div>Today<b>${pc(A.day_pct, 2)}</b></div><div>SPY today<b>${pc(sp?.day_pct ?? p.benchmark_day_pct, 2)}</b></div><div>Since start<b>${pc(A.total_pct, 2)}</b></div><div>vs SPY<b>${sp ? pp(A.total_pct - sp.total_pct) : NA}</b></div></div>${bookVsSpy("A_fundamental")}`,
    `Paper money (simulated). Closes as of ${esc(p.asof || "")}. Max drawdown ${A.drawdown_pct?.toFixed(2) ?? "n/a"}%.`) : "";
  // what matters to your books: explained stories first, then wire headlines that name a holding
  const rel = [...ST.map(s => ({ s, held: namesHeld(`${s.title} ${s.what} ${s.why}`) })).filter(r => r.held.length).map(r => `<div class="row-item"><span class="tag">${esc(r.s.tag)}</span> <a href="#" data-goto="${esc(sid(r.s))}">${esc(r.s.title)}</a><div class="n">${heldNote(r.held)}</div></div>`),
    ...wire().filter(i => namesHeld(i.t).length).slice(0, 4).map(i => `<div class="row-item"><a href="${esc(i.u)}" rel="noopener" target="_blank">${esc(i.t)}</a><div class="n"><span class="src">${esc(i.s)}</span> ${esc(ago(i.at))} · ${heldNote(namesHeld(i.t))}</div></div>`)].slice(0, 6);
  const tiles = [...tape(), ...rates(), ...comm()].slice(0, 15).map(i => `<div class="${(isY(i) ? -1 : 1) * i.chg_pct > 0 ? "u" : (isY(i) ? -1 : 1) * i.chg_pct < 0 ? "d" : ""}"><span class="n">${x(nameOf(i))}</span><b>${esc(lvl(i))}</b>${chg(i)}</div>`).join("");
  const earn = (p.earnings || []).slice(0, 6).map(e => `<tr><td><b>${esc(e.symbol)}</b> <span class="n">${esc(whoHolds(e.symbol).map(z => "Book " + z).join(", "))}</span></td><td>${esc(day(e.date))}</td><td class="r n">EPS est. ${esc(fx(e.eps_avg))}</td></tr>`).join("");
  const alerts = (d.desk_alerts?.items || []).map(i => `<tr><td>${i.level === "high" ? "⚑ " : ""}${esc(tidy(i.title))}</td><td class="r n">${esc(when(i.ts))}</td></tr>`).join("");
  return hero + perf +
    sec("Matters to your books", rel.length + " item" + (rel.length === 1 ? "" : "s")) + card("", rel.length ? rel.join("") : `<p>No story or headline today names a company the books hold.</p>`, "Matched on the tickers and company names in the paper books.") +
    sec("The tape", "last close · delayed") + card("", tiles ? `<div class="tiles">${tiles}</div>` : NA, "Tap a name to learn what it is.") +
    sec("Today's explained stories", "as of " + esc(AS)) + ST.slice(0, 3).map(s => storyCard(s, true)).join("") + `<button class="btn" style="width:100%" data-v="news">All news, from every source</button>` +
    sec("Coming up") + card("Earnings for what the books hold", earn ? `<table>${earn}</table>` : `<p class="na">No held company has a confirmed date in the next weeks.</p>`, "Consensus EPS from Yahoo Finance, delayed.") +
    (alerts ? card("Desk alerts", `<table>${alerts}</table>`) : "") +
    card("On the bench: screen leaders, not owned", b?.top_ideas?.length ? b.top_ideas.map(s => `<span class="chip">${esc(s)}</span>`).join("") : NA, "Top of the desk's quality and value screen. Research only, not advice.") + foot();
}

// ======================= NEWS =======================
let NEWSV = store.get("newsv", "explained"), TAG = "All", Q = "";
function vNews() {
  const w = wire(), bySrc = {}; w.forEach(i => (bySrc[i.s] ||= []).push(i));
  const li = ST.filter(s => s.tag === "LinkedIn").length, q = Q.toLowerCase(), hit = t => !q || String(t).toLowerCase().includes(q);
  const cov = Object.entries(bySrc).sort((a, b) => b[1].length - a[1].length).map(([s, it]) => `<span class="chip">${esc(s)} <b>${it.length}</b> <span class="n">${esc(ago(Math.max(...it.map(i => i.at))))}</span></span>`).join("") + `<span class="chip">LinkedIn <b>${li}</b></span><span class="chip na">Reuters: no public feed</span>`;
  const seg = `<div class="strip" role="tablist">${[["explained", "Explained"], ["wire", `Wire · ${w.length}`], ["saved", `Saved · ${Object.keys(SAVED).length}`]].map(([k, n]) => `<button class="btn sm ${k === NEWSV ? "on" : ""}" role="tab" aria-selected="${k === NEWSV}" data-newsv="${k}">${n}</button>`).join("")}</div>
    <input class="search" type="search" placeholder="Search news, tickers, topics" value="${esc(Q)}" data-q aria-label="Search news">`;
  let body = "";
  if (NEWSV === "explained") {
    const tags = ["All", ...new Set(ST.map(s => s.tag))], shown = ST.filter(s => (TAG === "All" || s.tag === TAG) && hit(s.title + s.what + s.why + s.tag)), unread = ST.filter(s => !READ.has(sid(s))).length;
    body = sec("Explained by the desk", `as of ${esc(AS)} · ${unread} unread`) + `<div class="strip">${tags.map(t => `<button class="btn sm ${t === TAG ? "on" : ""}" data-tag="${esc(t)}">${esc(t)}</button>`).join("")}</div>` +
      (shown.map(s => storyCard(s)).join("") || card("", `<p class="na">No story matches.</p>`)) + `<p class="n">Written each weekday morning from all the sources below plus LinkedIn. Each story lists every outlet that carried it. Figures quoted from a source are that source's, not verified by the desk.</p>`;
  } else if (NEWSV === "wire") {
    const ws = w.filter(i => hit(i.t + " " + i.s)), mine = ws.filter(i => namesHeld(i.t).length), groups = new Map();
    ws.forEach(i => { const t = themeOf(i); if (!groups.has(t)) groups.set(t, []); groups.get(t).push(i) });
    body = (mine.length ? card(`Names you hold <span class="n">${mine.length}</span>`, mine.map(hlRow).join("")) : "") +
      [...THEMES, OTHER].filter(t => groups.has(t)).map(t => { const it = groups.get(t); return `<section class="card"><h3>${esc(t.n)} <span class="n">${it.length}</span></h3><p class="why"><b>Why it matters:</b> ${x(t.why)}${t.watch ? `<br><b>Watch:</b> ${x(t.watch)}` : ""}</p>${it.slice(0, 5).map(hlRow).join("")}${it.length > 5 ? `<details><summary>${it.length - 5} more</summary>${it.slice(5).map(hlRow).join("")}</details>` : ""}</section>` }).join("") +
      (ws.length ? "" : card("", `<p class="na">No headline matches.</p>`)) + `<p class="n">Sorted by keyword rules; a headline can land under the wrong theme. Headlines are not read in full. Some links are paywalled.</p>`;
  } else {
    const items = Object.entries(SAVED).sort((a, b) => b[1].at - a[1].at);
    body = items.length ? card("Saved", items.map(([k, v]) => `<div class="row-item">${v.u ? `<a href="${esc(v.u)}" rel="noopener" target="_blank">${esc(v.t)}</a>` : `<a href="#" data-goto="${esc(k)}">${esc(v.t)}</a>`}<div class="row n">${esc(v.s || "Explained story")} · saved ${esc(ago(v.at))}<span class="sp"></span><button class="btn link" data-unsave="${esc(k)}">Remove</button></div></div>`).join(""), "Saved on this phone only.") : card("", `<p>Nothing saved yet. Tap ☆ on a story or headline to keep it here.</p>`);
  }
  return card("Coverage", `<div class="strip">${cov}</div>`, `Headlines refresh every 30 minutes, ${esc(ago(D().desk_headlines?.updated_at))}.`) + seg + body + foot();
}

// ======================= PORTFOLIO =======================
let BOOK = store.get("book", "A_fundamental");
function vBook() {
  const p = D().desk_paper; if (!p) return card("Portfolio", NA);
  const bs = books(), sp = bench(); if (!bs.find(k => k.name === BOOK)) BOOK = bs[0]?.name;
  const k = bs.find(z => z.name === BOOK) || {}, hs = positions().filter(h => h.book === BOOK).sort((a, b) => (b.value || 0) - (a.value || 0));
  const eq = k.equity || 0, inv = hs.reduce((a, h) => a + (h.value || 0), 0), start = startEq(BOOK);
  const wt = h => eq && h.value ? h.value / eq * 100 : null;
  const ex = hs.filter(h => h.symbol !== "SPY" && h.value), exv = ex.reduce((a, h) => a + h.value, 0);
  const beta = inv ? hs.reduce((a, h) => a + (h.value || 0) * (h.symbol === "SPY" ? 1 : num(h.beta) ? h.beta : 1), 0) / eq : null;
  const ey = exv ? ex.filter(h => h.fpe > 0).reduce((a, h) => a + h.value / exv / h.fpe, 0) : 0, fpe = ey ? 1 / ey : null;
  const top5 = eq ? hs.filter(h => h.symbol !== "SPY").slice(0, 5).reduce((a, h) => a + (wt(h) || 0), 0) : null;
  const seg = `<div class="strip">${bs.map(z => `<button class="btn sm ${z.name === BOOK ? "on" : ""}" data-book="${esc(z.name)}">${esc(bookName(z.name))}</button>`).join("")}</div>`;
  const sum = `<table class="tight"><tr><th>Book</th><th class="r">Equity</th><th class="r">Today</th><th class="r">Total</th><th class="r">vs SPY</th><th class="r">Max DD</th></tr>${bs.map(z => `<tr><td>${isBench(z.name) ? "SPY" : "Book " + esc(bookName(z.name).split(" · ")[0])}</td><td class="r">${money(z.equity)}</td><td class="r">${pc(z.day_pct, 2)}</td><td class="r">${pc(z.total_pct, 2)}</td><td class="r">${sp && !isBench(z.name) ? pp(z.total_pct - sp.total_pct).replace(" pts", "") : "—"}</td><td class="r">${pc(z.drawdown_pct, 2)}</td></tr>`).join("")}</table>`;
  const kpi = `<div class="kpi"><div>Equity<b>${money(eq)}</b></div><div>Today<b>${money(k.day_pl)}</b>${pc(k.day_pct, 2)}</div><div>Since start<b>${pc(k.total_pct, 2)}</b></div><div>vs SPY<b>${sp && !isBench(BOOK) ? pp(k.total_pct - sp.total_pct) : "—"}</b></div>
    <div>Invested<b>${eq ? (inv / eq * 100).toFixed(0) + "%" : "n/a"}</b></div><div>Cash<b>${money(eq - inv)}</b></div><div>Holdings<b>${hs.length}</b></div><div>${x("Beta")} (est.)<b>${num(beta) ? beta.toFixed(2) : "n/a"}</b></div>
    <div>Fwd ${x("P/E")}<b>${num(fpe) ? fpe.toFixed(1) + "×" : "n/a"}</b></div><div>Top 5 weight<b>${num(top5) ? top5.toFixed(0) + "%" : "n/a"}</b></div><div>${x("Max drawdown")}<b>${pc(k.drawdown_pct, 2)}</b></div></div>`;
  const flags = flagsFor(BOOK);
  const hold = hs.length ? hs.map(h => { const w = wt(h), c = num(h.last) ? (h.last - h.avg_cost) * h.qty / start * 100 : null, up = num(h.analyst_target) && num(h.last) ? (h.analyst_target / h.last - 1) * 100 : null, e = (p.earnings || []).find(z => z.symbol === h.symbol);
    return `<details class="row-item"><summary style="color:var(--t);font-weight:400"><span class="row" style="display:inline-flex;width:calc(100% - 18px)"><b>${esc(h.symbol)}</b>&nbsp;<span class="n" style="max-width:46%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(h.name || "")}</span><span class="sp"></span>${pc(h.pl_pct)}</span>
      <div class="bar" style="width:calc(100% - 18px)" title="weight"><i style="width:${Math.min(w || 0, 100)}%"></i></div><span class="n">${num(w) ? w.toFixed(1) + "% of book" : "weight n/a"} · ${money(h.value)} · contributed ${pp(c)}</span></summary>
      <table class="tight"><tr><td>Shares · cost → last</td><td class="r">${esc(h.qty)} · ${fx(h.avg_cost)} → ${fx(h.last)}</td></tr>
      <tr><td>Analyst mean target</td><td class="r">${num(h.analyst_target) ? fx(h.analyst_target) + " (" + pc(up) + ")" : "n/a"}</td></tr>
      <tr><td>${x("P/E")} trailing · forward</td><td class="r">${num(h.pe) ? h.pe + "×" : "n/a"} · ${num(h.fpe) ? h.fpe + "×" : "n/a"}</td></tr><tr><td>${x("Beta")}</td><td class="r">${num(h.beta) ? h.beta : "n/a"}</td></tr>
      ${h.stop || h.target ? `<tr><td>Stop · target</td><td class="r">${h.stop ? fx(h.stop) : "—"} · ${h.target ? fx(h.target) : "—"}</td></tr>` : ""}${e ? `<tr><td>Next earnings</td><td class="r">${esc(day(e.date))}</td></tr>` : ""}
      <tr><td>Opened</td><td class="r">${esc(day(h.opened))}</td></tr></table><p class="why"><b>Why it's owned:</b> ${x(String(h.why || "Not recorded").replace(/^[^:]+:\s*/, ""))}</p></details>` }).join("")
    : `<p>All cash: ${money(eq)}. No open positions.</p>`;
  const attr = hs.filter(h => num(h.last)).map(h => ({ s: h.symbol, c: (h.last - h.avg_cost) * h.qty / start * 100 })).sort((a, b) => b.c - a.c);
  const mx = Math.max(...attr.map(a => Math.abs(a.c)), .01);
  const attrH = attr.length ? attr.map(a => `<div class="row" style="gap:8px;margin:4px 0"><span style="width:46px"><b>${esc(a.s)}</b></span><span class="sp"><span class="bar" style="margin:0"><i style="width:${Math.abs(a.c) / mx * 100}%;background:${a.c >= 0 ? "var(--g)" : "var(--r)"}"></i></span></span><span style="width:76px;text-align:right">${pp(a.c)}</span></div>`).join("") : "";
  const tr = (p.trades || []).filter(t => t.book === BOOK).map(t => `<tr><td>${esc(day(t.date))}</td><td><b>${t.qty > 0 ? "Buy" : "Sell"} ${esc(t.symbol)}</b><div class="n">${esc(Math.abs(t.qty))} @ ${fx(t.price)} · ${esc(t.reason)}</div></td><td class="r">${t.qty < 0 && num(t.realized) ? money(t.realized, 2) : ""}</td></tr>`).join("");
  return card("All books vs the benchmark", sum, `vs SPY in percentage points. ${esc(p.label || "Paper")} · ${esc(p.asof || "")}`) + seg +
    card(esc(bookName(BOOK)), `<p class="n">${esc(BOOKD[BOOK] || "")}</p>${kpi}${bookVsSpy(BOOK)}`, `Beta and forward P/E are value-weighted estimates from Yahoo Finance fundamentals (SPY counted as beta 1.0). Started with ${money(start)}.`) +
    (isBench(BOOK) ? "" : card("Risk check", flags.length ? flagHtml(flags) : `<p class="ok">✓ No limit breaches.</p>`, `Limits: one stock ≤ ${LIMITS.single}% of the book, review at ${Math.abs(LIMITS.loss)}% below cost, stop within ${LIMITS.stopNear}%, book drawdown ${LIMITS.ddBook}%, earnings within ${LIMITS.earnDays} days.`)) +
    card(`Holdings <span class="n">${hs.length}</span>`, hold, (hs.length ? `Last daily close ${esc(day(hs[0].date))}. Tap a holding for cost, valuation and the reason it's owned.` : "")) +
    (attrH ? card("Attribution: who made the return", attrH, `Each holding's profit or loss in points of the book's starting ${money(start)}. Open positions only; realised trades are in the blotter.`) : "") +
    card("Trade blotter", tr ? `<table class="tight">${tr}</table>` : `<p class="na">No trades yet in this book.</p>`, "Simulated fills, including costs. Realised P/L shown on sells.") +
    `<p class="n">Simulated paper trades, not real money and not advice. Negative results are shown as they are.</p>` + foot();
}

// ======================= MARKETS =======================
function vMkts() {
  const d = D(), l = d.desk_learn;
  const tbl = (t, items, raw) => card(t, items.length ? `<table><tr><th>Market</th><th class="r">Last</th><th class="r">Change</th></tr>${items.map(i => `<tr><td>${x(nameOf(i))}<div class="n">${esc(i.symbol)}</div></td><td class="r">${esc(lvl(i))}</td><td class="r">${chg(i)}</td></tr>`).join("")}</table>` : NA, raw ? `${esc(raw.quality || "delayed")} · ${esc(raw.asof || when(raw.as_of || raw.updated_at))}` : "");
  const breadth = tape().filter(i => num(i.chg_pct) && i.symbol !== "^VIX"), upn = breadth.filter(i => i.chg_pct > 0).length;
  return card("Breadth", breadth.length ? `<p><b>${upn} of ${breadth.length}</b> major markets rose in the last session.</p><div class="bar"><i style="width:${upn / breadth.length * 100}%;background:var(--g)"></i></div><p class="n">${x("breadth")}: a rally is sturdier when most markets join it.</p>` : NA) +
    tbl("Equities & volatility", tape(), d.desk_tape || d.desk_markets) + tbl("Rates & currencies", rates(), d.desk_rates_fx) + tbl("Commodities", comm(), d.desk_commodities) +
    card("If you had bought before the move", l?.items ? `<table>${l.items.map(i => i.status ? `<tr><td>${esc(i.symbol)}</td><td class="r na">${esc(i.status)}</td></tr>` : `<tr><td><b>${esc(i.symbol)}</b><div class="n">bought ${esc(day(i.event || ""))} at ${fx(i.entry)}</div></td><td class="r">${pc(i.ret_pct)}<div class="n">SPY ${pc(i.spy_pct)}</div></td></tr>`).join("")}</table>` : NA, esc(l?.note || "")) + foot();
}

// ======================= MORE: lab, settings, about =======================
let MORE = store.get("more", "menu"), THEME = store.get("theme", "auto");
const MENU = [["build", "Build a portfolio", "Allocate, stress-test and get coached against your own limits."], ["opt", "Options payoff lab", "See the payoff, worst case and breakeven of six strategies."], ["learn", "Learn & glossary", "Quiz, how an asset manager works, every term explained."],
  ["settings", "Settings", "Theme, saved items, welcome screen."], ["sources", "Data sources & freshness", "Where every number comes from and how old it is."], ["about", "About & disclosures", "What this app is, and what it is not."]];
function vMore() {
  if (MORE === "menu") return card("", MENU.map(([k, n, d]) => `<button class="row-item btn link" style="display:block;width:100%;text-align:left;color:var(--t)" data-more="${k}"><b>${esc(n)}</b> <span style="float:right;color:var(--m)">›</span><div class="n">${esc(d)}</div></button>`).join("")) + foot();
  const back = `<button class="btn link" data-more="menu">‹ More</button>`;
  const lab = { build: () => vBuild(), opt: () => vOpt(), learn: () => vLearn() };
  if (lab[MORE]) return back + `<h2>${esc(MENU.find(m => m[0] === MORE)[1])}</h2>` + lab[MORE]();
  if (MORE === "settings") return back + `<h2>Settings</h2>` + card("Appearance", `<div class="strip">${[["auto", "Match phone"], ["dark", "Dark"], ["light", "Light"]].map(([k, n]) => `<button class="btn sm ${THEME === k ? "on" : ""}" data-thm="${k}">${n}</button>`).join("")}</div>`) +
    card("Your data on this phone", `<p>${READ.size} ${READ.size === 1 ? "story" : "stories"} marked read · ${Object.keys(SAVED).length} saved ${Object.keys(SAVED).length === 1 ? "item" : "items"}.</p><button class="btn sm" data-act="clear">Clear read & saved</button><button class="btn sm" data-act="welcome">Show the welcome screen</button>`, "Nothing you do in the app leaves this phone. There is no account and no tracking.");
  if (MORE === "sources") { const d = D(), rows = [["Headlines (8 outlets)", d.desk_headlines, "RSS, every 30 min"], ["Paper books & holdings", d.desk_paper, "Desk SQLite, after each close"], ["Market tape", d.desk_tape || d.desk_markets, "Yahoo Finance, delayed"], ["Rates & currencies", d.desk_rates_fx, "Yahoo Finance, delayed"], ["Commodities", d.desk_commodities, "Yahoo Finance, delayed"], ["Regime & screen", d.desk_brief, "Desk rules"], ["Alerts", d.desk_alerts, "Desk rules"]];
    return back + `<h2>Data sources & freshness</h2>` + card("", `<table class="tight"><tr><th>Data</th><th>Source</th><th class="r">Updated</th></tr>${rows.map(([n, r, s]) => `<tr><td>${esc(n)}</td><td class="n">${esc(r?.quality || s)}</td><td class="r">${r?.updated_at ? esc(ago(r.updated_at)) : '<span class="na">missing</span>'}</td></tr>`).join("")}<tr><td>Explained stories</td><td class="n">Desk, weekday mornings</td><td class="r">${esc(AS)}</td></tr><tr><td>This phone fetched</td><td class="n">Supabase feed</td><td class="r">${FETCHED ? esc(ago(FETCHED)) : "never"}</td></tr></table>`,
      "News: CNBC, CNBC Markets, MarketWatch, WSJ Markets, Bloomberg, Financial Times, Federal Reserve, Bank of Canada, plus LinkedIn posts chosen by the desk. Reuters has no public feed. Prices are delayed end-of-day closes, never real-time.") }
  return back + `<h2>About Invest Desk</h2>` + card("What it is", `<p>A research and teaching desk for one investor. Every weekday it explains the market news from every major outlet, runs four <b>simulated</b> paper portfolios against the S&P 500, checks them against risk limits, and shows the results, good or bad.</p>`) +
    card("Disclosures", `<ul><li><b>Not investment advice.</b> Nothing here is a recommendation to buy or sell any security.</li><li><b>Paper money only.</b> The books are simulations; no real orders are placed and no brokerage account is connected.</li><li><b>Delayed data.</b> Prices are end-of-day or delayed and may be wrong or missing; missing data is shown as "n/a", never estimated.</li><li><b>Hindsight is not a forecast.</b> Past and simulated results do not predict future returns.</li><li>News is summarised from third-party outlets, which own their content. Links may be paywalled.</li></ul>`) +
    card("Privacy", `<p>No account, no ads, no tracking. Read and saved items live only in this phone's storage. The app downloads one public, read-only data feed.</p>`) + card("Version", `<p>${esc(VERSION)}</p>`) + foot();
}
const foot = () => `<p class="foot">Simulation and teaching only · not investment advice · delayed data<br>Invest Desk ${esc(VERSION)}</p>`;

// ======================= shell =======================
const V = { today: vToday, news: vNews, book: vBook, mkts: vMkts, more: vMore };
let view = store.get("view3", "today"); if (!V[view]) view = "today";
function render(keep) {
  const y = scrollY; let html;
  try { html = V[view]() } catch (e) { console.error(e); html = card("Something went wrong", `<p>This screen couldn't be drawn from the current data. Other tabs still work.</p><p class="n">${esc(e.message)}</p>`) }
  $("#main").innerHTML = html;
  document.querySelectorAll("nav button").forEach(b => b.dataset.v === view ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  if (FROM_CACHE && FEEDDATA) $("#main").insertAdjacentHTML("afterbegin", `<div class="banner" role="status">Offline: showing data saved ${esc(ago(FETCHED))}.</div>`);
  keep ? scrollTo(0, y) : scrollTo(0, 0);
}
function go(v) { view = v; store.set("view3", v); if (v === "news") { setTimeout(() => { SEEN = Math.max(SEEN, ...wire().map(i => i.at)); store.set("seen", SEEN) }, 4000) } render() }
function applyTheme() { document.body.dataset.theme = THEME; }
function statusSheet() { const age = FETCHED ? ago(FETCHED) : "never"; sheet(`<h3>Data status</h3><p><span class="dot ${!FEEDDATA ? "bad" : FROM_CACHE ? "warn" : "ok"}"></span> ${!FEEDDATA ? "No data yet." : FROM_CACHE ? "Offline. Showing data saved " + esc(age) + "." : "Live feed, fetched " + esc(age) + "."}</p><p class="n">Prices are end-of-day closes (delayed). Headlines refresh every 30 minutes; the app checks every 5 minutes while open.</p><button class="btn sm" data-more-go="sources">Full source list</button>`) }
function welcome() { sheet(`<div class="eyebrow">Welcome</div><h2>Your portfolio desk, in your pocket</h2><ul><li><b>Today</b> tells you if anything needs action, then what matters to your books.</li><li><b>News</b> explains the market's stories from every major outlet, with sources.</li><li><b>Portfolio</b> shows four paper books against the S&P 500, with risk checks.</li></ul><p class="why">Simulated paper money and teaching only. Not investment advice. Prices are delayed.</p><button class="btn pri" data-act="onb">I understand. Open the desk</button>`) }

document.addEventListener("click", e => {
  const t = e.target.closest(".t"); if (t) { const g = GL[t.dataset.k]; if (g) sheet(`<h3>${esc(g.k)}</h3><p>${esc(g.p)}</p><p class="why"><b>Why it matters:</b> ${esc(g.w)}</p>${g.l ? `<p class="n">CFA Level III link: ${esc(g.l)}</p>` : ""}`); return }
  if (e.target.closest("[data-close]") || e.target.id === "sheet") { closeSheet(); return }
  if (e.target.closest("#status")) { statusSheet(); return }
  const b = e.target.closest("[data-v],[data-act],[data-open],[data-save],[data-wsave],[data-unsave],[data-read],[data-goto],[data-newsv],[data-tag],[data-book],[data-more],[data-more-go],[data-thm],[data-pre],[data-norm],[data-str],[data-ans],[data-qreset]"); if (!b) return;
  const ds = b.dataset;
  if (ds.v) return go(ds.v);
  if (ds.act === "refresh") return loadFeed(true);
  if (ds.act === "onb") { store.set("onb", 1); closeSheet(); return }
  if (ds.act === "welcome") return welcome();
  if (ds.act === "clear") { READ = new Set(); SAVED = {}; store.set("read", []); store.set("saved", {}); toast("Cleared"); return render(true) }
  if (ds.goto) { e.preventDefault(); OPEN.add(ds.goto); NEWSV = "explained"; TAG = "All"; Q = ""; go("news"); setTimeout(() => { const h = [...document.querySelectorAll("h3[data-open]")].find(z => z.dataset.open === ds.goto); h && h.scrollIntoView({ block: "start" }) }, 30); return }
  if (ds.moreGo) { closeSheet(); MORE = ds.moreGo; store.set("more", MORE); return go("more") }
  if (ds.open != null) { const id = ds.open; OPEN.has(id) ? OPEN.delete(id) : (OPEN.add(id), READ.add(id), store.set("read", [...READ])) }
  else if (ds.save != null) { const id = ds.save; SAVED[id] ? delete SAVED[id] : SAVED[id] = { t: id, at: Date.now() }; store.set("saved", SAVED); toast(SAVED[id] ? "Saved" : "Removed") }
  else if (ds.wsave != null) { const k = "w:" + ds.wsave, i = wire().find(z => z.u === ds.wsave); SAVED[k] ? delete SAVED[k] : i && (SAVED[k] = { t: i.t, u: i.u, s: i.s, at: Date.now() }); store.set("saved", SAVED); toast(SAVED[k] ? "Saved" : "Removed") }
  else if (ds.unsave != null) { delete SAVED[ds.unsave]; store.set("saved", SAVED) }
  else if (ds.read != null) { READ.has(ds.read) ? READ.delete(ds.read) : READ.add(ds.read); store.set("read", [...READ]) }
  else if (ds.newsv) { NEWSV = ds.newsv; store.set("newsv", NEWSV) }
  else if (ds.tag) { TAG = ds.tag }
  else if (ds.book) { BOOK = ds.book; store.set("book", BOOK) }
  else if (ds.more) { MORE = ds.more; store.set("more", MORE); return render() }
  else if (ds.thm) { THEME = ds.thm; store.set("theme", THEME); applyTheme() }
  else if (ds.pre) { W = [...PRE[ds.pre]]; store.set("w", W) }
  else if (ds.norm != null) { const s = W.reduce((a, c) => a + c, 0) || 1; W = W.map(v => Math.round(v / s * 100)); store.set("w", W) }
  else if (ds.str) { OP.k = ds.str; const S = OP.s, d = DEF[OP.k]; Object.assign(OP, { k1: +(S * d[0]).toFixed(2), k2: +(S * d[1]).toFixed(2), p1: +(S * d[2]).toFixed(2), p2: +(S * d[3]).toFixed(2) }); store.set("op", OP) }
  else if (ds.ans != null) { const q = QUIZ[QZ.i], ok = +ds.ans === q.a; QZ.ok += ok ? 1 : 0; sheet(`<h3>${ok ? "Correct" : "Not quite"}</h3><p>${x(q.e)}</p>`); QZ.i++; if (QZ.i >= QUIZ.length) QZ.done = true; store.set("quiz", QZ) }
  else if (ds.qreset != null) { QZ = { i: 0, ok: 0, done: false }; store.set("quiz", QZ) }
  render(true);
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#sheet").hidden) closeSheet(); if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("t")) { e.preventDefault(); e.target.click() } });
let qT; document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.q != null) { Q = t.value; clearTimeout(qT); qT = setTimeout(() => { const pos = t.selectionStart; render(true); const n = $("[data-q]"); if (n) { n.focus(); n.setSelectionRange(pos, pos) } }, 250) }
  else if (t.dataset.w != null) { W[+t.dataset.w] = +t.value; store.set("w", W); t.closest("label").querySelector("b").textContent = t.value + "%"; clearTimeout(window._d); window._d = setTimeout(() => render(true), 250) }
  else if (t.dataset.ips) { IPS[t.dataset.ips] = +t.value; store.set("ips", IPS); clearTimeout(window._d); window._d = setTimeout(() => render(true), 250) }
  else if (t.dataset.op) { const v = parseFloat(t.value); if (v >= 0) { OP[t.dataset.op] = v; store.set("op", OP); clearTimeout(window._d); window._d = setTimeout(() => { const k = document.activeElement?.dataset?.op; render(true); if (k) { const n = $(`[data-op="${k}"]`); n && n.focus() } }, 600) } }
  else if (t.dataset.gs != null) { const q = t.value.toLowerCase(); document.querySelectorAll(".gi").forEach(g => g.hidden = !g.dataset.t.includes(q)) }
});
// pull down at the top to refresh
let y0 = null; addEventListener("touchstart", e => { y0 = scrollY <= 0 && $("#sheet").hidden ? e.touches[0].clientY : null }, { passive: true });
addEventListener("touchmove", e => { if (y0 == null) return; const dy = e.touches[0].clientY - y0; $("#ptr").style.height = dy > 20 ? Math.min(dy - 20, 44) + "px" : "0"; $("#ptr").textContent = dy > 90 ? "Release to refresh" : "Pull to refresh" }, { passive: true });
addEventListener("touchend", e => { if (y0 == null) return; const dy = (e.changedTouches[0]?.clientY || 0) - y0; $("#ptr").style.height = "0"; y0 = null; if (dy > 90) loadFeed(true) });

document.addEventListener("DOMContentLoaded", () => {
  applyTheme(); stamp(); render(); loadStories(); loadFeed();
  if (!store.get("onb")) welcome();
  setInterval(() => { if (!document.hidden) loadFeed() }, 300000); setInterval(stamp, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - FETCHED > 60000) loadFeed() });
  addEventListener("online", () => loadFeed());
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
});
