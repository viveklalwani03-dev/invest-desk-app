// Invest Desk phone app. Paper and teaching only. All state stays on this phone (localStorage).
const FEED = "https://itwpdhbtklqgcmlzpphe.supabase.co/functions/v1/desk-feed";
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("desk." + k)) ?? d } catch { return d } }, set(k, v) { localStorage.setItem("desk." + k, JSON.stringify(v)) } };
const pc = v => v == null ? '<span class="na">n/a</span>' : `<span class="${v >= 0 ? "up" : "dn"}">${v > 0 ? "+" : ""}${(+v).toFixed(1)}%</span>`;

// ---- tappable glossary: every known term in a text opens an explanation ----
const GL = {}; GLOSSARY.forEach(g => [g.k, ...(g.a || [])].forEach(n => GL[n.toLowerCase()] = g));
const RX = new RegExp("(?<![\\w])(" + Object.keys(GL).sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?![\\w])", "gi");
const x = t => esc(t).replace(RX, m => `<span class="t" data-k="${esc(m.toLowerCase())}">${m}</span>`);
function sheet(html) { $("#sheet").innerHTML = `<div class="card">${html}<button class="btn" data-close>Close</button></div>`; $("#sheet").hidden = false }
document.addEventListener("click", e => {
  const t = e.target.closest(".t"), c = e.target.closest("[data-close]");
  if (t) { const g = GL[t.dataset.k]; if (g) sheet(`<h3>${esc(g.k)}</h3><p>${esc(g.p)}</p><p class="why"><b>Why it matters:</b> ${esc(g.w)}</p>${g.l ? `<p class="n">CFA Level III link: ${esc(g.l)}</p>` : ""}`) }
  else if (c || e.target.id === "sheet") $("#sheet").hidden = true;
});

// ---- live feed ----
let FEEDDATA = null;
async function loadFeed() { try { const r = await fetch(FEED); if (!r.ok) throw 0; FEEDDATA = await r.json(); $("#stamp").textContent = "feed " + new Date(FEEDDATA.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) } catch { $("#stamp").textContent = FEEDDATA ? "feed stale" : "feed offline" } if (view === "live" || view === "news") render() }
const normTape = d => { if (!d) return null; if (d.items) return d.items; if (!d.groups) return null; const o = []; for (const g of Object.values(d.groups)) { for (const r of g.rows || []) o.push({ symbol: r.symbol, price: r.price, chg_pct: +r.chg === 0 ? null : r.chg }) } return o }; // cloud rows carry 0.00 when the change is unknown
const find = s => { const it = normTape(FEEDDATA?.desk_markets) || []; return it.find(i => i.symbol === s) };

// ---- NEWS: every story explained ----
// Stories load from stories.json (written daily by /news); content.js is the offline fallback.
let ST = STORIES, AS = ASOF;
fetch("stories.json?" + Date.now(), { cache: "no-store" }).then(r => r.json()).then(j => { if (j.stories && j.stories.length) { ST = j.stories; AS = j.asof; if (view === "news") render() } }).catch(() => { });
const srcs = s => (s.src || []).filter(u => /^https:\/\//.test(u.url)).map(u => `<a href="${esc(u.url)}" rel="noopener" target="_blank">${esc(u.name)}${u.date ? " (" + esc(u.date) + ")" : ""}</a>`).join(" · ");
function vNews() {
  const strip = ["SPY", "QQQ", "^VIX", "^TNX", "CAD=X"].map(s => { const i = find(s); return i ? `<span class="chip t" data-k="${esc(s.toLowerCase())}">${esc(s)} ${esc(i.price)} ${pc(i.chg_pct)}</span>` : "" }).join("");
  const hl = (FEEDDATA?.desk_headlines?.items || []).filter(i => /^https:\/\//.test(i.u));
  const bySrc = {}; hl.forEach(i => (bySrc[i.s] ||= []).push(i)); // feed is newest-first, so each group is too
  const when = at => new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const wire = hl.length ? `<article class="card"><span class="tag">Live wire</span><p class="n">Headlines from ${Object.keys(bySrc).length} sources, updated every 30 min, not explained yet. Tap a source to open it. Some articles are paywalled. Explained stories are below.</p>${Object.entries(bySrc).map(([s, items]) => `<details><summary><b>${esc(s)}</b> <span class="n">${items.length} · latest ${when(items[0].at)}</span></summary>${items.map(i => `<p><a href="${esc(i.u)}" rel="noopener" target="_blank">${esc(i.t)}</a> <span class="n">${when(i.at)}</span></p>`).join("")}</details>`).join("")}</article>` : "";
  return `<p class="n">Tap any dotted word to learn it. Explained stories as of ${esc(AS)}.</p><div class="strip">${strip || '<span class="na">live prices not loaded</span>'}</div>${wire}` +
    ST.map(s => `<article class="card"><span class="tag">${esc(s.tag)}</span><h3>${esc(s.title)}</h3>
    <h4>What happened</h4><p>${x(s.what)}</p><h4>Why it matters</h4><p>${x(s.why)}</p><h4>What to watch</h4><p>${x(s.watch)}</p>
    <details><summary>Test yourself</summary><p><b>${esc(s.q.q)}</b></p><p class="why">${x(s.q.a)}</p></details>${s.src ? `<p class="n">Sources: ${srcs(s)}</p>` : ""}</article>`).join("") +
    `<p class="n">Headlines and snippets only; full articles were not read. Not advice.</p>`;
}

// ---- BUILD: portfolio game ----
const SL = [
  { id: "eq", n: "Global stock ETFs", r: 6.5, v: 15, liq: 1, sh: [-40, -18, -14, -5], d: "Cheap, diversified core." },
  { id: "ai", n: "AI / semis stocks", r: 9, v: 32, liq: 1, sh: [-55, -33, -45, -10], d: "Single-stock satellite. Big upside, big gaps." },
  { id: "bd", n: "Bonds", r: 3.8, v: 6, liq: 1, sh: [5, -13, 3, 2], d: "Ballast. Hurt when rates jump (2022)." },
  { id: "alt", n: "Liquid alts", r: 4.5, v: 8, liq: 1, sh: [8, 10, 1, 0], d: "Managed futures / market neutral. Diversifier." },
  { id: "prv", n: "Private markets", r: 9, v: 14, liq: 0, sh: [-20, -5, -8, -6], d: "Illiquidity premium. Reported values lag." },
  { id: "opt", n: "Options income", r: 6, v: 11, liq: 1, sh: [-30, -14, -11, -5], d: "Covered calls: income, capped upside." },
  { id: "hdg", n: "Tail hedge", r: -3, v: 10, liq: 1, sh: [50, 8, 20, 10], d: "Put insurance. Designed to lose most years." },
  { id: "cash", n: "Cash", r: 3, v: .5, liq: 1, sh: [0, 0, 0, 0], d: "Liquidity and dry powder." }];
const SC = ["2008-style crash", "2022 rate shock", "AI bust", "Private credit run"];
const CR = [[1, .85, .15, .15, .6, .9, -.7, 0], [.85, 1, .05, .1, .5, .8, -.6, 0], [.15, .05, 1, .15, .2, .1, .1, .1], [.15, .1, .15, 1, .15, .15, .1, 0], [.6, .5, .2, .15, 1, .55, -.4, 0], [.9, .8, .1, .15, .55, 1, -.6, 0], [-.7, -.6, .1, .1, -.4, -.6, 1, 0], [0, 0, .1, 0, 0, 0, 0, 1]];
const PRE = { "Balanced": [35, 8, 20, 10, 8, 5, 4, 10], "AI chaser": [10, 60, 0, 0, 0, 20, 0, 10], "Level III style": [38, 5, 20, 12, 8, 4, 3, 10], "Cash pile": [0, 0, 0, 0, 0, 0, 0, 100] };
let W = store.get("w", PRE["Balanced"]), IPS = store.get("ips", { dd: 25, liq: 15 });
function analyse() {
  const tot = W.reduce((a, b) => a + b, 0) || 1, w = W.map(v => v / tot);
  const ret = w.reduce((a, v, i) => a + v * SL[i].r, 0);
  let varr = 0; w.forEach((a, i) => w.forEach((b, j) => varr += a * b * SL[i].v * SL[j].v * CR[i][j]));
  const vol = Math.sqrt(Math.max(varr, 0)), sc = SC.map((_, k) => w.reduce((a, v, i) => a + v * SL[i].sh[k], 0));
  const liq = w.reduce((a, v, i) => a + v * SL[i].liq, 0) * 100, ill = 100 - liq, top = Math.max(...w) * 100;
  return { tot, w, ret, vol, sc, worst: Math.min(...sc), liq, ill, top, sharpe: vol ? (ret - 3) / vol : 0 };
}
function coach(a) {
  const o = [], bad = [];
  if (a.worst < -IPS.dd) bad.push(`Your worst scenario (${a.worst.toFixed(0)}%) breaks your ${IPS.dd}% drawdown limit. The ${x("IPS")} rule: change the portfolio, not the limit. Trim the riskiest sleeve or add bonds, cash or a hedge.`); else o.push(`Your worst scenario (${a.worst.toFixed(0)}%) fits inside your ${IPS.dd}% limit.`);
  if (a.liq < IPS.liq) bad.push(`Only ${a.liq.toFixed(0)}% is sellable quickly but you set aside ${IPS.liq}% for liquidity needs. Add cash or bonds.`);
  if (a.ill > 20) bad.push(`${a.ill.toFixed(0)}% in private markets is a lot of locked money. A ${x("gate")} could trap it exactly when you need it.`);
  const ai = a.w[1] * 100 + a.w[5] * 100 * .8;
  if (ai > 30) bad.push(`About ${ai.toFixed(0)}% rides on the AI theme (stocks plus covered calls, which behave like stocks). That is ${x("concentration")}.`);
  if (a.w[6] > 0 && a.w[6] < .01) o.push("A tail hedge costs a little every year; it is insurance, not a return source.");
  if (!bad.length) o.push("No rule broken. Next test: can you hold this through the worst scenario without selling?");
  return bad.map(t => `<p class="bad">⚠ ${t}</p>`).join("") + o.map(t => `<p class="ok">✓ ${t}</p>`).join("");
}
function vBuild() {
  const a = analyse();
  return `<p class="n">Teaching game with paper money. Numbers are rounded, stylized assumptions, not forecasts or advice.</p>
  <div class="row">${Object.keys(PRE).map(k => `<button class="btn sm" data-pre="${esc(k)}">${esc(k)}</button>`).join("")}</div>
  <section class="card"><h3>Allocation <span class="${Math.abs(a.tot - 100) < .5 ? "up" : "dn"}">${a.tot.toFixed(0)}%</span></h3>${Math.abs(a.tot - 100) < .5 ? "" : '<button class="btn sm" data-norm>Make it 100%</button>'}
  ${SL.map((s, i) => `<label class="sl"><span>${esc(s.n)} <b>${W[i]}%</b></span><input type="range" min="0" max="100" value="${W[i]}" data-w="${i}"><small>${esc(s.d)}</small></label>`).join("")}</section>
  <section class="card"><h3>Your limits (IPS)</h3><label class="sl"><span>Max drawdown I can accept <b>${IPS.dd}%</b></span><input type="range" min="5" max="50" value="${IPS.dd}" data-ips="dd"></label>
  <label class="sl"><span>Cash I may need fast <b>${IPS.liq}%</b></span><input type="range" min="0" max="40" value="${IPS.liq}" data-ips="liq"></label></section>
  <section class="card"><h3>Results</h3><div class="kpi"><div>Expected return<b>${a.ret.toFixed(1)}%</b></div><div>${x("volatility")}<b>${a.vol.toFixed(1)}%</b></div><div>${x("Sharpe ratio")}<b>${a.sharpe.toFixed(2)}</b></div><div>Sellable fast<b>${a.liq.toFixed(0)}%</b></div></div>
  <table>${SC.map((n, k) => `<tr><td>${esc(n)}</td><td>${pc(a.sc[k])}</td></tr>`).join("")}</table></section>
  <section class="card"><h3>Coach</h3>${coach(a)}</section>
  <p class="n">Scenario shocks are stylized for teaching. A private fund's reported loss lags reality. Correlations are assumed and rise in real crashes.</p>`;
}

// ---- OPTIONS lab ----
const STR = {
  cc: { n: "Covered call", legs: [["s", 1, 0], ["c", -1, 1]], t: "Own 100 shares, sell a call. You collect premium and give up gains above the strike.", w: "Income in flat or slow-rising markets. Lags big rallies." },
  pp: { n: "Protective put", legs: [["s", 1, 0], ["p", 1, 1]], t: "Own shares and buy a put. Your loss is capped at the strike, minus the premium.", w: "Insurance before an event. Renewing costs money every time." },
  co: { n: "Collar", legs: [["s", 1, 0], ["p", 1, 1], ["c", -1, 2]], t: "Shares, a bought put, and a sold call. The call pays for the put.", w: "Protect a big winner cheaply, in exchange for capped upside." },
  bcs: { n: "Bull call spread", legs: [["c", 1, 1], ["c", -1, 2]], t: "Buy a call and sell a higher call. Cheaper than a plain call; gains capped.", w: "Defined-risk bullish bet. You can only lose the net premium." },
  csp: { n: "Cash-secured put", legs: [["p", -1, 1]], t: "Sell a put, hold the cash to buy shares if assigned.", w: "Paid to wait for a lower price, but you still own the downside." },
  str: { n: "Long straddle", legs: [["c", 1, 1], ["p", 1, 1]], t: "Buy a call and a put at the same strike. Profit from a big move either way.", w: "Its price is the market's implied move (earnings). Needs a bigger move than priced." }
};
// sensible example strikes/premiums as a share of the stock price: [k1, k2, p1, p2]
const DEF = { cc: [1.05, 1.1, .03, 0], pp: [.95, 1.1, .02, 0], co: [.95, 1.1, .02, .02], bcs: [1, 1.1, .05, .02], csp: [.95, 1.1, .025, 0], str: [1, 1.1, .04, 0] };
let OP = store.get("op", { k: "cc", s: 100, k1: 105, k2: 115, p1: 3, p2: 1 });
function payoff(st, S0, K, P, S) { return st.legs.reduce((tot, [ty, q, ki]) => { const k = K[ki], p = P[ki]; if (ty === "s") return tot + q * (S - S0); const v = ty === "c" ? Math.max(S - k, 0) : Math.max(k - S, 0); return tot + q * (v - p) }, 0) * 100 }
function vOpt() {
  const st = STR[OP.k], K = [0, OP.k1, OP.k2], P = [0, OP.p1, OP.p2], S0 = OP.s, N = 160, pts = [];
  for (let i = 0; i <= N; i++) { const S = S0 * 2 * i / N; pts.push([S, payoff(st, S0, K, P, S)]) }
  const ys = pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), span = (hi - lo) || 1, W_ = 320, H_ = 150;
  const px = S => (S / (S0 * 2)) * W_, py = y => H_ - 10 - ((y - lo) / span) * (H_ - 20);
  const path = pts.map((p, i) => (i ? "L" : "M") + px(p[0]).toFixed(1) + " " + py(p[1]).toFixed(1)).join(" ");
  const be = []; for (let i = 1; i < pts.length; i++) { const [s0, y0] = pts[i - 1], [s1, y1] = pts[i]; if ((y0 < 0) !== (y1 < 0)) be.push(s0 + (s1 - s0) * (0 - y0) / (y1 - y0)) }
  const fm = v => (v < 0 ? "-$" : "$") + Math.abs(v).toLocaleString(undefined, { maximumFractionDigits: 0 });
  const capHi = pts[N][1] > pts[N - 8][1] + 1e-6 ? "Unlimited" : fm(hi), capLo = fm(lo);
  const f = (k, l, mn = 0.01) => `<label class="sl"><span>${l}</span><input type="number" inputmode="decimal" step="any" min="${mn}" value="${OP[k]}" data-op="${k}"></label>`;
  return `<p class="n">Payoff at expiry per 1 contract (100 shares). Premiums are examples: type your broker's real prices. Not advice.</p>
  <div class="row">${Object.entries(STR).map(([k, s]) => `<button class="btn sm ${OP.k === k ? "on" : ""}" data-str="${k}">${esc(s.n)}</button>`).join("")}</div>
  <section class="card"><h3>${esc(st.n)}</h3><p>${x(st.t)}</p><p class="why">${x(st.w)}</p>
  <div class="grid2">${f("s", "Stock price")}${f("k1", "Strike 1")}${["co", "bcs"].includes(OP.k) ? f("k2", "Strike 2") : ""}${f("p1", OP.k === "str" ? "Premium (each leg)" : "Premium 1", 0)}${["co", "bcs"].includes(OP.k) ? f("p2", "Premium 2", 0) : ""}</div>
  <svg viewBox="0 0 ${W_} ${H_}" class="chart"><line x1="0" x2="${W_}" y1="${py(0)}" y2="${py(0)}" stroke="#555" stroke-dasharray="3"/><line x1="${px(S0)}" x2="${px(S0)}" y1="0" y2="${H_}" stroke="#334"/><path d="${path}" fill="none" stroke="#ffb000" stroke-width="2.5"/></svg>
  <div class="kpi"><div>Best case<b>${capHi}</b></div><div>Worst case<b>${capLo}</b></div><div>${x("breakeven")}<b>${be.length ? be.map(b => b.toFixed(1)).join(" / ") : "none"}</b></div></div></section>
  <section class="card"><h3>Before earnings</h3><p>${x("implied volatility")} is high before earnings and collapses after (${x("IV crush")}). A long option can lose even when you call the direction. The ${x("straddle")} price is the ${x("implied move")}: only buy it if you expect a bigger move than that.</p></section>`;
}

// ---- LEARN ----
let Q = store.get("quiz", { i: 0, ok: 0, done: false });
function vLearn() {
  const q = QUIZ[Q.i];
  const quiz = Q.done ? `<p><b>Score: ${Q.ok}/${QUIZ.length}</b></p><button class="btn sm" data-qreset>Retry</button>` :
    `<p><b>${esc(q.q)}</b></p>${q.o.map((o, i) => `<button class="btn opt" data-ans="${i}">${esc(o)}</button>`).join("")}<p class="n">Question ${Q.i + 1} of ${QUIZ.length}</p>`;
  return `<section class="card"><h3>Quiz</h3>${quiz}</section>
  <section class="card"><h3>How an asset manager works</h3><ol><li>Write the ${x("IPS")}: goals, risk limits, horizon, liquidity, taxes.</li><li>Set the ${x("strategic asset allocation")} from the IPS, not from the hot stock.</li><li>Build a ${x("core-satellite")} portfolio.</li><li>Set a ${x("risk budget")} and ${x("position sizing")}.</li><li>Stress test it (try the Build tab).</li><li>${x("rebalancing")} by rule, and write down why you own each thing.</li></ol></section>` +
    GUIDES.map(g => `<section class="card"><h3>${esc(g.n)}</h3><h4>Role</h4><p>${x(g.r)}</p><h4>How it fails</h4><p>${x(g.f)}</p><h4>How to judge it</h4><p>${x(g.j)}</p></section>`).join("") +
    `<section class="card"><h3>Glossary</h3><input class="search" placeholder="Search terms" data-gs>${GLOSSARY.map(g => `<div class="gi" data-t="${esc(g.k.toLowerCase())}"><b class="t" data-k="${esc(g.k.toLowerCase())}">${esc(g.k)}</b></div>`).join("")}</section>`;
}

// ---- LIVE ----
function vLive() {
  const d = FEEDDATA; if (!d) return '<p class="na">Feed not loaded yet. Pull to refresh when online.</p>';
  const sec = (t, body, asof) => `<section class="card"><h3>${t}</h3>${body ?? '<span class="na">not available (not published yet)</span>'}${asof ? `<div class="n">as of ${esc(asof)}</div>` : ""}</section>`;
  const tape = (t, raw) => { const it = normTape(raw); return sec(t, it && it.length ? `<table>${it.map(i => `<tr><td>${x(i.name || i.symbol)}</td><td>${esc(i.price)}</td><td>${pc(i.chg_pct)}</td></tr>`).join("")}</table>` : null, raw && (raw.asof || raw.as_of)) };
  const p = d.desk_paper, b = d.desk_brief, l = d.desk_learn, a = d.desk_alerts;
  return tape("Indices & movers", d.desk_markets) + tape("Rates & FX", d.desk_rates_fx) + tape("Commodities", d.desk_commodities) +
    sec("Paper books (simulated)", p && p.books ? `<table>${p.books.map(b => `<tr><td>${esc(b.name)}</td><td>${esc(b.equity)}</td><td>${pc(b.day_pct)}</td></tr>`).join("")}</table>` : null, p?.asof) +
    sec("Paper holdings: what each book bought and why", p && p.positions ? (p.positions.length ? Object.entries(p.positions.reduce((g, h) => ((g[h.book] ||= []).push(h), g), {})).map(([bk, hs]) =>
      `<h4>${esc(bk)}</h4><table>${hs.map(h => `<tr><td><b>${esc(h.symbol)}</b> <span class="n">${esc(h.qty)} @ ${esc(h.avg_cost)}</span><div class="n">${x(String(h.why || "").replace(/^[^:]+:\s*/, ""))}${h.stop ? ` · stop ${(+h.stop).toFixed(2)}` : ""}${h.target ? ` · target ${(+h.target).toFixed(2)}` : ""}</div></td><td>${h.last ?? '<span class="na">n/a</span>'}<div class="n">${esc(h.date || "")}</div></td><td>${pc(h.pl_pct)}</td></tr>`).join("")}</table>`).join("") +
      `<div class="n">Simulated paper trades, not real money and not advice. Prices are the last daily close.</div>` : '<span class="na">no open paper positions</span>') : null, p?.asof) +
    sec("Regime", b ? `<b>${x(b.regime || "n/a")}</b><div class="n">${esc(b.why || "")}</div>` : null, b?.asof) +
    sec("If bought before the move", l && l.items ? `<table>${l.items.map(i => i.status ? `<tr><td>${esc(i.symbol)}</td><td class="na">${esc(i.status)}</td></tr>` : `<tr><td>${esc(i.symbol)}<div class="n">${esc(i.event || "")}</div></td><td>${pc(i.ret_pct)}<div class="n">SPY ${pc(i.spy_pct)}</div></td></tr>`).join("")}</table><div class="n">${esc(l.note)}</div>` : null, l?.asof) +
    sec("Alerts", a && a.items && a.items.length ? `<table>${a.items.map(i => `<tr><td>${esc(i.title)}</td></tr>`).join("")}</table>` : null, a?.asof);
}

// ---- shell ----
const V = { news: vNews, build: vBuild, opt: vOpt, learn: vLearn, live: vLive };
let view = store.get("view", "news");
function render() { const y = scrollY; $("#main").innerHTML = V[view](); document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.v === view)); scrollTo(0, y) }
document.addEventListener("click", e => {
  const b = e.target.closest("[data-v],[data-pre],[data-norm],[data-str],[data-ans],[data-qreset]"); if (!b) return;
  if (b.dataset.v) { view = b.dataset.v; store.set("view", view); scrollTo(0, 0) }
  else if (b.dataset.pre) { W = [...PRE[b.dataset.pre]]; store.set("w", W) }
  else if (b.dataset.norm) { const t = W.reduce((a, c) => a + c, 0) || 1; W = W.map(v => Math.round(v / t * 100)); store.set("w", W) }
  else if (b.dataset.str) { OP.k = b.dataset.str; const S = OP.s, d = DEF[OP.k]; Object.assign(OP, { k1: +(S * d[0]).toFixed(2), k2: +(S * d[1]).toFixed(2), p1: +(S * d[2]).toFixed(2), p2: +(S * d[3]).toFixed(2) }); store.set("op", OP) }
  else if (b.dataset.ans != null) { const q = QUIZ[Q.i], ok = +b.dataset.ans === q.a; Q.ok += ok ? 1 : 0; sheet(`<h3>${ok ? "Correct" : "Not quite"}</h3><p>${x(q.e)}</p>`); Q.i++; if (Q.i >= QUIZ.length) { Q.done = true } store.set("quiz", Q) }
  else if (b.dataset.qreset != null) { Q = { i: 0, ok: 0, done: false }; store.set("quiz", Q) }
  render();
});
document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.w != null) { W[+t.dataset.w] = +t.value; store.set("w", W); t.closest("label").querySelector("b").textContent = t.value + "%"; clearTimeout(window._d); window._d = setTimeout(render, 250) }
  else if (t.dataset.ips) { IPS[t.dataset.ips] = +t.value; store.set("ips", IPS); clearTimeout(window._d); window._d = setTimeout(render, 250) }
  else if (t.dataset.op) { const v = parseFloat(t.value); if (v >= 0) { OP[t.dataset.op] = v; store.set("op", OP); clearTimeout(window._d); window._d = setTimeout(() => { const el = document.activeElement, k = el && el.dataset.op; render(); if (k) { const n = $(`[data-op="${k}"]`); n && n.focus() } }, 600) } }
  else if (t.dataset.gs != null) { const q = t.value.toLowerCase(); document.querySelectorAll(".gi").forEach(g => g.hidden = !g.dataset.t.includes(q)) }
});
render(); loadFeed(); setInterval(loadFeed, 300000);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
