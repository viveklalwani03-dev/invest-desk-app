// Invest Desk: a portfolio manager's morning screen. Paper and teaching only, not advice. All state stays on this phone.
const FEED = "https://itwpdhbtklqgcmlzpphe.supabase.co/functions/v1/desk-feed";
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("desk." + k)) ?? d } catch { return d } }, set(k, v) { localStorage.setItem("desk." + k, JSON.stringify(v)) } };
const pc = v => v == null ? '<span class="na">n/a</span>' : `<span class="${v >= 0 ? "up" : "dn"}">${v > 0 ? "+" : ""}${(+v).toFixed(1)}%</span>`;
const money = v => v == null ? '<span class="na">n/a</span>' : "$" + Math.round(+v).toLocaleString();
const when = at => new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const NA = '<span class="na">not available yet</span>';
const card = (title, body, foot) => `<section class="card">${title ? `<h3>${title}</h3>` : ""}${body}${foot ? `<div class="n">${foot}</div>` : ""}</section>`;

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

// ---- data: cloud feed (every 5 min) + explained stories (daily) ----
let FEEDDATA = null;
async function loadFeed() { try { const r = await fetch(FEED); if (!r.ok) throw 0; FEEDDATA = await r.json(); $("#stamp").textContent = "updated " + new Date(FEEDDATA.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) } catch { $("#stamp").textContent = FEEDDATA ? "feed stale" : "offline" } if (view !== "lab") render() }
const normTape = d => { if (!d) return null; if (d.items) return d.items; if (!d.groups) return null; const o = []; for (const g of Object.values(d.groups)) { for (const r of g.rows || []) o.push({ symbol: r.symbol, price: r.price, chg_pct: +r.chg === 0 ? null : r.chg }) } return o }; // cloud rows carry 0.00 when the change is unknown
const tapeAll = () => [...(normTape(FEEDDATA?.desk_markets) || []), ...(normTape(FEEDDATA?.desk_rates_fx) || []), ...(normTape(FEEDDATA?.desk_commodities) || [])];
let ST = STORIES, AS = ASOF;
fetch("stories.json?" + Date.now(), { cache: "no-store" }).then(r => r.json()).then(j => { if (j.stories && j.stories.length) { ST = j.stories; AS = j.asof; if (view !== "lab") render() } }).catch(() => { });
const wire = () => { const seen = new Set(); return (FEEDDATA?.desk_headlines?.items || []).filter(i => /^https:\/\//.test(i.u) && !seen.has(i.t) && seen.add(i.t)) };

// ---- themes: every wire headline is sorted and explained at theme level (rules, no AI) ----
const THEMES = [
  { n: "Rates & central banks", rx: /\b(fed|fomc|powell|rates?|yields?|treasur\w*|bonds?|inflation|pce|cpi|central banks?|bank of canada|ecb|boj|hikes?|cuts?)\b/i, src: /Federal Reserve|Bank of Canada/,
    why: "The price of money. Higher yields lower what future profits are worth today, which hits long-duration growth stocks and existing bonds, and they raise the return on cash.", watch: "US 2-year and 10-year yields, Fed and Bank of Canada decisions, inflation prints versus forecast." },
  { n: "Trade & policy", rx: /\b(tariffs?|trade|china|chinese|exports?|export-control\w*|sanctions?|congress|senate|house|trump|bill|regulat\w*|white house|truce|government|guardrails)\b/i,
    why: "Policy changes who can sell what to whom. Tariffs and export controls move costs, margins and supply chains, and hit sectors unevenly (chips, autos, materials).", watch: "Is it a proposal, one chamber's vote, or law? Only enacted rules change cash flows." },
  { n: "AI & tech", rx: /\b(ai|nvidia|chips?|semiconductors?|micron|broadcom|amd|openai|altman|data cent(er|re)s?|tech|apple|microsoft|alphabet|google|amazon|meta|tesla)\b/i,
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
const OTHER = { n: "Personal finance & other", why: "Low signal for a portfolio: personal-finance columns, lifestyle and property stories. Skim only.", watch: "" };
const themeOf = i => THEMES.find(t => (t.src && t.src.test(i.s)) || t.rx.test(i.t)) || OTHER;
const srcs = s => (s.src || []).filter(u => /^https:\/\//.test(u.url)).map(u => `<a href="${esc(u.url)}" rel="noopener" target="_blank">${esc(u.name)}${u.date ? " (" + esc(u.date) + ")" : ""}</a>`).join(" · ");

// ---- BRIEF: the morning note ----
const BOOKN = { A_fundamental: "A · Fundamental", B_active: "B · Active swing", C_options: "C · Options", BENCH_spy: "SPY benchmark" };
const bookName = n => BOOKN[n] || n;
function vBrief() {
  const d = FEEDDATA || {}, b = d.desk_brief, p = d.desk_paper, a = d.desk_alerts;
  const books = p?.books || [], bench = books.find(k => /BENCH/.test(k.name)), A = books.find(k => k.name === "A_fundamental");
  const reg = b?.regime || "n/a", rc = /on|bull|up/i.test(reg) ? "up" : /off|bear|down/i.test(reg) ? "dn" : "mid";
  const tiles = tapeAll().slice(0, 12).map(i => `<div><span class="n">${x(i.name || i.symbol)}</span><b>${esc(i.price)}</b>${pc(i.chg_pct)}</div>`).join("");
  const kpi = A ? `<div class="kpi"><div>Book A today<b>${pc(A.day_pct)}</b></div><div>SPY today<b>${pc(bench?.day_pct ?? p.benchmark_day_pct)}</b></div><div>Book A since start<b>${pc(A.total_pct)}</b></div><div>vs SPY<b>${bench ? pc(A.total_pct - bench.total_pct) : NA}</b></div><div>Max drawdown<b>${pc(A.drawdown_pct)}</b></div></div>` : NA;
  return `<section class="card hero"><div class="n">${new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })} · Toronto</div>
    <h2>Market regime: <span class="pill ${rc}">${x(reg)}</span></h2><p>${esc(b?.why || "")}</p>${kpi}<div class="n">Paper money, simulated. ${esc(p?.asof || "")}</div></section>` +
    card("Tape", tiles ? `<div class="tiles">${tiles}</div>` : NA, "Last daily close (delayed). Tap a name to learn it.") +
    card("Today's stories", ST.slice(0, 4).map(s => `<p class="li" data-v="news"><span class="tag">${esc(s.tag)}</span> ${esc(s.title)}</p>`).join("") + `<button class="btn sm" data-v="news">All news, explained</button>`, `Explained as of ${esc(AS)}`) +
    card("What I'm watching", `<ul>${ST.slice(0, 5).map(s => `<li>${x(s.watch)}</li>`).join("")}</ul>`) +
    card("Calendar & alerts", a?.items?.length ? `<table>${a.items.map(i => `<tr><td>${i.level === "high" ? "⚑ " : ""}${esc(i.title)}</td><td class="n">${esc(when(i.ts))}</td></tr>`).join("")}</table>` : NA, a?.asof) +
    card("On the bench (screen leaders, not owned)", b?.top_ideas?.length ? b.top_ideas.map(s => `<span class="chip">${esc(s)}</span>`).join("") : NA, "Top of the desk's quality/value screen. Research only, not advice.");
}

// ---- NEWS: explained stories + every headline from every source, sorted and explained by theme ----
let TAG = "All";
function vNews() {
  const w = wire(), bySrc = {}; w.forEach(i => (bySrc[i.s] ||= []).push(i));
  const li = ST.filter(s => s.tag === "LinkedIn").length;
  const cov = Object.entries(bySrc).map(([s, it]) => `<span class="chip">${esc(s)} <b>${it.length}</b></span>`).join("") + `<span class="chip">LinkedIn <b>${li}</b></span><span class="chip na">Reuters: blocked</span>`;
  const tags = ["All", ...new Set(ST.map(s => s.tag))], shown = ST.filter(s => TAG === "All" || s.tag === TAG);
  const stories = shown.map(s => `<article class="card"><span class="tag">${esc(s.tag)}</span><h3>${esc(s.title)}</h3>
    <h4>What happened</h4><p>${x(s.what)}</p><h4>Why it matters for a portfolio</h4><p>${x(s.why)}</p><h4>What to watch</h4><p>${x(s.watch)}</p>
    <details><summary>Test yourself</summary><p><b>${esc(s.q.q)}</b></p><p class="why">${x(s.q.a)}</p></details>${s.src ? `<p class="n">Sources: ${srcs(s)}</p>` : ""}</article>`).join("");
  const groups = new Map(); w.forEach(i => { const t = themeOf(i); if (!groups.has(t)) groups.set(t, []); groups.get(t).push(i) });
  const order = [...THEMES, OTHER].filter(t => groups.has(t));
  const row = i => `<p class="hl"><a href="${esc(i.u)}" rel="noopener" target="_blank">${esc(i.t)}</a><br><span class="src">${esc(i.s)}</span> <span class="n">${when(i.at)}</span></p>`;
  const themed = order.map(t => { const it = groups.get(t); return `<section class="card"><h3>${esc(t.n)} <span class="n">${it.length}</span></h3><p class="why"><b>Why it matters:</b> ${x(t.why)}${t.watch ? `<br><b>Watch:</b> ${x(t.watch)}` : ""}</p>${it.slice(0, 5).map(row).join("")}${it.length > 5 ? `<details><summary>${it.length - 5} more</summary>${it.slice(5).map(row).join("")}</details>` : ""}</section>` }).join("");
  return card("Coverage", `<div class="strip">${cov}</div>`, "Headlines refresh every 30 minutes. Explained stories are written each weekday morning from these sources plus LinkedIn. Some links are paywalled.") +
    `<h2 class="sec">Explained <span class="n">as of ${esc(AS)}</span></h2><div class="strip">${tags.map(t => `<button class="btn sm ${t === TAG ? "on" : ""}" data-tag="${esc(t)}">${esc(t)}</button>`).join("")}</div>${stories}` +
    `<h2 class="sec">The wire, sorted by theme <span class="n">${w.length} headlines</span></h2>${themed || card("", NA)}` +
    `<p class="n">Theme notes explain why that kind of news matters; individual wire headlines are not read in full. Not advice.</p>`;
}

// ---- PORTFOLIO: books vs benchmark, weights, risk flags ----
function vBook() {
  const p = FEEDDATA?.desk_paper; if (!p) return card("Portfolio", NA);
  const books = p.books || [], bench = books.find(k => /BENCH/.test(k.name)), pos = p.positions || [];
  const sum = `<table class="tight"><tr class="n"><td>Book</td><td>Equity</td><td>Today</td><td>Total</td><td>vs SPY</td><td>Max DD</td></tr>${books.map(k => `<tr><td>${esc(bookName(k.name))}</td><td>${money(k.equity)}</td><td>${pc(k.day_pct)}</td><td>${pc(k.total_pct)}</td><td>${bench && !/BENCH/.test(k.name) ? pc(k.total_pct - bench.total_pct) : "—"}</td><td>${pc(k.drawdown_pct)}</td></tr>`).join("")}</table>`;
  const detail = books.filter(k => !/BENCH/.test(k.name)).map(k => {
    const hs = pos.filter(h => h.book === k.name), inv = hs.reduce((a, h) => a + (h.value || 0), 0), eq = k.equity || 0;
    if (!hs.length) return card(esc(bookName(k.name)), `<p>All cash: ${money(eq)}. No open positions.</p>`);
    const wt = h => eq ? h.value / eq * 100 : null, big = hs.filter(h => h.symbol !== "SPY").sort((a, b) => b.value - a.value)[0];
    const flags = [];
    hs.forEach(h => { const w = wt(h);
      if (h.symbol !== "SPY" && w > 15) flags.push(`${esc(h.symbol)} is ${w.toFixed(0)}% of the book: above a 15% single-name limit.`);
      if (h.pl_pct != null && h.pl_pct <= -5) flags.push(`${esc(h.symbol)} is ${h.pl_pct.toFixed(1)}% below cost: re-check the thesis.`);
      if (h.stop && h.last) flags.push(`${esc(h.symbol)} is ${((h.last / h.stop - 1) * 100).toFixed(1)}% above its stop (${(+h.stop).toFixed(2)}).`) });
    return card(esc(bookName(k.name)),
      `<div class="kpi"><div>Invested<b>${eq ? (inv / eq * 100).toFixed(0) + "%" : "n/a"}</b></div><div>Cash<b>${money(eq - inv)}</b></div><div>Names<b>${hs.length}</b></div><div>Largest single stock<b>${big ? esc(big.symbol) + " " + wt(big).toFixed(0) + "%" : "—"}</b></div></div>
      <table><tr class="n"><td>Holding · why owned</td><td>Weight</td><td>P/L</td></tr>${hs.sort((a, b) => b.value - a.value).map(h => `<tr><td><b>${esc(h.symbol)}</b> <span class="n">${esc(h.qty)} @ ${esc(h.avg_cost)} → ${h.last ?? "n/a"}</span><div class="n">${x(String(h.why || "").replace(/^[^:]+:\s*/, ""))}</div></td><td>${wt(h) == null ? "n/a" : wt(h).toFixed(1) + "%"}</td><td>${pc(h.pl_pct)}</td></tr>`).join("")}</table>
      ${flags.length ? `<h4>Risk check</h4><ul>${flags.map(f => `<li>${f}</li>`).join("")}</ul>` : `<h4>Risk check</h4><p class="ok">No limit breaches.</p>`}`,
      `Prices: last daily close ${esc(hs[0]?.date || "")}.`);
  }).join("");
  return card("Books vs benchmark", sum, `${esc(p.label || "Paper")} · ${esc(p.asof || "")}`) + detail +
    `<p class="n">Simulated paper trades, not real money and not advice. Negative results are shown as they are.</p>`;
}

// ---- MARKETS ----
function vMkts() {
  const d = FEEDDATA || {}, l = d.desk_learn;
  const tape = (t, raw) => { const it = normTape(raw); return card(t, it && it.length ? `<table>${it.map(i => `<tr><td>${x(i.name || i.symbol)}</td><td>${esc(i.price)}</td><td>${pc(i.chg_pct)}</td></tr>`).join("")}</table>` : NA, raw && (raw.asof || raw.as_of)) };
  return tape("Equities & volatility", d.desk_markets) + tape("Rates & FX", d.desk_rates_fx) + tape("Commodities", d.desk_commodities) +
    card("If you had bought before the move", l?.items ? `<table>${l.items.map(i => i.status ? `<tr><td>${esc(i.symbol)}</td><td class="na">${esc(i.status)}</td></tr>` : `<tr><td>${esc(i.symbol)}<div class="n">${esc(i.event || "")}</div></td><td>${pc(i.ret_pct)}<div class="n">SPY ${pc(i.spy_pct)}</div></td></tr>`).join("")}</table>` : NA, esc(l?.note || ""));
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

// ---- LAB: portfolio game, options payoffs, lessons ----
let LAB = store.get("lab", "build");
const vLab = () => `<div class="seg">${[["build", "Build a portfolio"], ["opt", "Options"], ["learn", "Learn"]].map(([k, n]) => `<button class="btn sm ${k === LAB ? "on" : ""}" data-lab="${k}">${n}</button>`).join("")}</div>` + ({ build: vBuild, opt: vOpt, learn: vLearn }[LAB])();

// ---- shell ----
const V = { brief: vBrief, news: vNews, book: vBook, mkts: vMkts, lab: vLab };
let view = store.get("view2", "brief"); if (!V[view]) view = "brief";
function render() { const y = scrollY; $("#main").innerHTML = V[view](); document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.v === view)); scrollTo(0, y) }
document.addEventListener("click", e => {
  const b = e.target.closest("[data-v],[data-lab],[data-tag],[data-pre],[data-norm],[data-str],[data-ans],[data-qreset]"); if (!b) return;
  if (b.dataset.v) { view = b.dataset.v; store.set("view2", view); render(); scrollTo(0, 0); return }
  else if (b.dataset.lab) { LAB = b.dataset.lab; store.set("lab", LAB) }
  else if (b.dataset.tag) { TAG = b.dataset.tag }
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
document.addEventListener("visibilitychange", () => { if (!document.hidden) loadFeed() }); // refresh when the app is reopened
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
