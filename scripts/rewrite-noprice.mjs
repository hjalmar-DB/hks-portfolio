/**
 * Post-build pass (runs before hydration "add"):
 *  - applies Islenskur's rewrite list (scripts/rewrite-rows.json) to the static HTML
 *    and the React bundle, matching across React text separators (<!-- -->)
 *  - removes Wobo price mentions and links to the unpublished /verd/ page
 *  - strips price JSON-LD (priceRange, offers, hasOfferCatalog, price FAQ)
 * Idempotent: a second run changes nothing.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const rows = JSON.parse(fs.readFileSync(path.join(root, "scripts/rewrite-rows.json"), "utf8"));
const MARK = "<!-- -->";
const log = [];
const problems = [];

function htmlFiles(dir = root) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "content", ".git", "scripts", "public", "assets"].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...htmlFiles(full));
    else if (e.name.endsWith(".html")) out.push(full);
  }
  return out;
}
function bundleFile() {
  const dir = path.join(root, "assets");
  const js = fs.readdirSync(dir).filter((f) => /^index-.*\.js$/.test(f));
  if (js.length !== 1) throw new Error(`Vænti eins bundle, fann ${js.length}`);
  return path.join(dir, js[0]);
}

/* ---------- text-node aware matching ---------- */
// Build a "plain" view of the source where tags and <!-- --> are masked, and a map
// from plain index -> source index.
function plainView(src, isJs) {
  let plain = "";
  const map = [];
  let i = 0;
  const n = src.length;
  const ent = (at) => (!isJs ? /^&(amp|lt|gt|quot|#39|nbsp|#x27);/.exec(src.slice(at, at + 8)) : null);
  const pushEnt = () => {
    const m = ent(i);
    if (m) {
      const dec = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ", "#x27": "'" }[m[1]];
      plain += dec; map.push(i);
      i += m[0].length;
      return true;
    }
    return false;
  };
  while (i < n) {
    if (isJs && src[i] === "/") {
      // regex literal? previous significant char must be an operator/punctuator
      let k = plain.length - 1;
      while (k >= 0 && /\s/.test(plain[k])) k--;
      const prev = k >= 0 ? plain[k] : "";
      if (prev === "" || "(,=:[!&|?{};+-*%<>~^".includes(prev)) {
        let j = i + 1;
        let cls = false;
        while (j < n) {
          const c = src[j];
          if (c === "\\") { j += 2; continue; }
          if (c === "[") cls = true;
          else if (c === "]") cls = false;
          else if (c === "/" && !cls) break;
          else if (c === "\n") break;
          j++;
        }
        if (j < n && src[j] === "/") {
          j++;
          while (j < n && /[a-z]/.test(src[j])) j++;
          plain += "\u0000"; map.push(i);
          i = j; continue;
        }
      }
    }
    if (!isJs && src.startsWith(MARK, i)) { i += MARK.length; continue; }
    if (!isJs && src[i] === "<") {
      const j = src.indexOf(">", i);
      if (j === -1) { plain += src[i]; map.push(i); i++; continue; }
      plain += "\u0000"; map.push(i); // tag boundary
      // keep quoted attribute values (alt, content, title...) searchable
      const tag = src.slice(i, j + 1);
      const re = /=\s*"([^"]*)"/g;
      let m;
      let first = true;
      while ((m = re.exec(tag))) {
        if (!first) { plain += "\u0000"; map.push(i); }
        first = false;
        const vs = i + m.index + m[0].indexOf('"') + 1;
        let k = vs;
        const ve = vs + m[1].length;
        while (k < ve) {
          const e2 = ent(k);
          if (e2) {
            const dec = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ", "#x27": "'" }[e2[1]];
            plain += dec; map.push(k); k += e2[0].length; continue;
          }
          plain += src[k]; map.push(k); k++;
        }
      }
      plain += "\u0000"; map.push(i);
      i = j + 1; continue;
    }
    if (src[i] === "&" && pushEnt()) continue;
    plain += src[i]; map.push(i); i++;
  }
  map.push(n);
  return { plain, map };
}

function findAll(src, needle, isJs, { wholeText = false } = {}) {
  const { plain, map } = plainView(src, isJs);
  const hits = [];
  let from = 0;
  while (true) {
    const k = plain.indexOf(needle, from);
    if (k === -1) break;
    from = k + 1;
    if (plain.includes("\u0000", k) && plain.indexOf("\u0000", k) < k + needle.length) continue;
    if (wholeText) {
      const before = plain[k - 1];
      const after = plain[k + needle.length];
      if (before !== undefined && before !== "\u0000") continue;
      if (after !== undefined && after !== "\u0000") continue;
    }
    // source range: start at map[k]; end is map[k+len-1] end
    const s = map[k];
    // end: the source index right after the last plain char. If that char was an entity, skip entity.
    let e = map[k + needle.length - 1];
    const ent = /^&(amp|lt|gt|quot|#39|nbsp|#x27);/.exec(src.slice(e, e + 8));
    e = ent ? e + ent[0].length : e + 1;
    hits.push([s, e]);
  }
  return hits;
}

function escHtml(t) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function escJs(t) {
  return t.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

function applyText(src, oldT, newT, isJs, opts = {}) {
  const hits = findAll(src, oldT, isJs, opts);
  if (!hits.length) return { src, n: 0 };
  let out = "";
  let last = 0;
  for (const [s, e] of hits) {
    out += src.slice(last, s) + (newT ? (isJs ? escJs(newT) : escHtml(newT)) : "");
    last = e;
  }
  out += src.slice(last);
  return { src: out, n: hits.length };
}

/* ---------- structural helpers ---------- */
function removeElement(src, re, label, file) {
  let n = 0;
  src = src.replace(re, () => { n++; return ""; });
  if (n) log.push(`${file}: removed ${n} × ${label}`);
  return src;
}
function replaceExact(src, from, to, label, file, { required = false, all = true } = {}) {
  if (src.includes(from)) {
    const n = src.split(from).length - 1;
    src = all ? src.split(from).join(to) : src.replace(from, to);
    log.push(`${file}: ${label} ×${n}`);
  } else if (required && !src.includes(to)) {
    problems.push(`${file}: missing ${label}`);
  }
  return src;
}

export { plainView, findAll, applyText, htmlFiles, bundleFile, rows, log, problems, removeElement, replaceExact };

/* ================= main ================= */
const rel = (f) => path.relative(root, f).split(path.sep).join("/");
const bundle = bundleFile();
const bundleRel = rel(bundle);
const status = new Map(); // row number -> notes

function pageFile(page) {
  if (page === "/") return "index.html";
  if (page.startsWith("(JS")) return null;
  return page.replace(/^\//, "").replace(/\/$/, "") + "/index.html";
}

const files = {};
for (const f of htmlFiles()) files[rel(f)] = fs.readFileSync(f, "utf8");
files[bundleRel] = fs.readFileSync(bundle, "utf8");
const original = { ...files };

const isBlog = (f) => f.startsWith("blogg/");
const htmlList = Object.keys(files).filter((f) => f.endsWith(".html"));

function edit(file, fn, label) {
  if (!(file in files)) return;
  const before = files[file];
  const after = fn(before);
  if (after !== before) {
    files[file] = after;
    log.push(`${file}: ${label}`);
  }
}

function rx(file, re, to, label) {
  edit(file, (s) => s.replace(re, to), label);
}

/* ---- 1. structural: links to /verd/ (every page + bundle) ---- */
for (const f of htmlList) {
  rx(f, /<a href="\/verd\/">Verð<\/a>/g, "", "nav link to /verd/ removed");
  rx(f, /<li><a href="\/verd\/" data-discover="true">[^<]*<\/a><\/li>/g, "", "footer/related link to /verd/ removed");
  rx(f, /<a class="button ghost" href="\/verd\/" data-discover="true">(?:Sjá verð|Sjá öll verð)<\/a>/g, "", "button to /verd/ removed");
  // 404 page: the second button pointed to /verd/; send people to the form instead
  rx(f, /<a class="button ghost" href="\/verd\/" data-discover="true">Verð<\/a>/g,
    '<a class="button ghost" href="/#hafa-samband" data-discover="true">Hafa samband</a>', "404 button to /verd/ -> Hafa samband");
}
{
  const f = bundleRel;
  rx(f, /,\{href:`\/verd\/`,label:`[^`]*`\}/g, "", "bundle link objects to /verd/ removed");
  rx(f, /\{href:`\/verd\/`,label:`[^`]*`\},/g, "", "bundle leading link objects to /verd/ removed");
  rx(f, /,\(0,A\.jsx\)\(Dn,\{className:`button ghost`,to:`\/verd\/`,children:`(?:Sjá verð|Sjá öll verð)`\}\)/g, "", "bundle button to /verd/ removed");
  rx(f, /\(0,A\.jsx\)\(Dn,\{className:`button ghost`,to:`\/verd\/`,children:`Verð`\}\)/g,
    "(0,A.jsx)(Dn,{className:`button ghost`,to:`/#hafa-samband`,children:`Hafa samband`})", "bundle 404 button -> Hafa samband");
}

/* ---- 2. homepage hero price + teaser price card ---- */
for (const f of htmlList) {
  rx(f, /<p class="hero-price">[\s\S]*?<\/p>/g, "", "hero price removed");
  rx(f, /<a class="teaser" href="\/verd\/">[\s\S]*?<\/a>/g, "", "price teaser card removed");
}
{
  const f = bundleRel;
  rx(f, /\(0,A\.jsxs\)\(`p`,\{className:`hero-price`,children:\[[\s\S]*?\]\}\),/g, "", "bundle hero price removed");
  rx(f, /\(0,A\.jsxs\)\(`a`,\{className:`teaser`,href:`\/verd\/`,children:\[[\s\S]*?\]\}\),/g, "", "bundle price teaser removed");
}

/* ---- 3. form budget field ---- */
for (const f of htmlList) {
  rx(f, /<div class="field"><label for="[^"]*-budget">Áætlað kostnaðarbil<\/label><select[^>]*name="budget">[\s\S]*?<\/select><\/div>/g, "", "budget field removed");
}
{
  const f = bundleRel;
  rx(f, /\(0,A\.jsx\)\(gi,\{id:`\$\{e\}-budget`,name:`budget`,label:`Áætlað kostnaðarbil`,placeholder:`Veldu`,options:Br,initial:n\}\),/g, "", "bundle budget field removed");
}

/* ---- 4. FAQ price Q&A (visible + JSON-LD) ---- */
for (const f of htmlList) {
  rx(f, /<div><dt>Hvað kostar vefsíða\?<\/dt><dd>[\s\S]*?<\/dd><\/div>/g, "", "FAQ price Q&A removed");
  rx(f, /\{"@type":"Question","name":"Hvað kostar vefsíða\?","acceptedAnswer":\{"@type":"Answer","text":"(?:[^"\\]|\\.)*"\}\},/g, "", "FAQ JSON-LD price question removed");
}
{
  const f = bundleRel;
  rx(f, /\{q:`Hvað kostar vefsíða\?`,a:`[^`]*`\},/g, "", "bundle FAQ price question removed");
}

/* ---- 5. JSON-LD priceRange, offers, offer catalog ---- */
for (const f of htmlList) {
  rx(f, /"priceRange":"[^"]*",/g, "", "JSON-LD priceRange removed");
  rx(f, /,"offers":\[(?:\{[^{}]*\}(?:,\{[^{}]*\})*)?\]/g, "", "JSON-LD offers removed");
  rx(f, /,"hasOfferCatalog":\{"@type":"OfferCatalog","name":"[^"]*","itemListElement":\[(?:\{[^{}]*\}(?:,\{[^{}]*\})*)?\]\}/g, "", "JSON-LD offer catalog removed");
}
{
  const f = bundleRel;
  rx(f, /priceRange:`[^`]*`,/g, "", "bundle priceRange removed");
  rx(f, /,hasOfferCatalog:\{"@type":`OfferCatalog`,name:`[^`]*`,itemListElement:Vr\(\)\}/g, "", "bundle offer catalog removed");
  rx(f, /,offers:n\.map\(e=>\(\{"@type":`Offer`,name:e\.name,price:String\(e\.price\),priceCurrency:`ISK`,description:`án vsk`\}\)\)/g, "", "bundle Service offers removed");
}

/* ---- 6. CRM page price figures ---- */
for (const f of ["thjonusta/crm/index.html"]) {
  rx(f, /<p class="price-sum">[\s\S]*?<\/p><p class="price-vat">[\s\S]*?<\/p>/g, "", "CRM card prices removed");
  rx(f, /<p>Upphafsverð, án vsk\. Annað kemur fram í tilboðinu\.<\/p>/g, "", "CRM price note removed");
}
{
  const f = bundleRel;
  const from = "function Gr({item:e,monthly:t=!1}){return(0,A.jsxs)(`article`,{className:`price-card`,children:[(0,A.jsx)(`h3`,{children:e.name}),(0,A.jsxs)(`p`,{className:`price-sum`,children:[(0,A.jsxs)(`span`,{className:`sr-only`,children:[t?`Verð án virðisaukaskatts`:`Verð án virðisaukaskatts`,`: `]}),t?``:`frá `,Pr(e.from),t?(0,A.jsx)(`span`,{className:`price-unit`,children:` á mánuði`}):null]}),(0,A.jsxs)(`p`,{className:`price-vat`,children:[Pr(Nr(e.from)),` með vsk`,t?` á mánuði`:``]}),(0,A.jsx)(`ul`,{children:e.points.map(e=>(0,A.jsx)(`li`,{children:e},e))})]})}var Kr=";
  const to = "function Gr({item:e,monthly:t=!1}){return(0,A.jsxs)(`article`,{className:`price-card`,children:[(0,A.jsx)(`h3`,{children:e.name}),(0,A.jsx)(`ul`,{children:e.points.map(e=>(0,A.jsx)(`li`,{children:e},e))})]})}var Kr=";
  rx(f, from, to, "bundle price card figures removed");
  rx(f, /,\(0,A\.jsx\)\(`p`,\{children:`Upphafsverð, án vsk\. Annað kemur fram í tilboðinu\.`\}\)/g, "", "bundle CRM price note removed");
}

/* ---- 6b. CRM heading "Verð" -> "Þrjár leiðir" (row 184) ---- */
rx("thjonusta/crm/index.html", '<h2 id="crm-options">Verð</h2>', '<h2 id="crm-options">Þrjár leiðir</h2>', "CRM heading -> Þrjár leiðir");
rx(bundleRel, "id:`crm-options`,children:`Verð`})", "id:`crm-options`,children:`Þrjár leiðir`})", "bundle CRM heading -> Þrjár leiðir");

/* ---- 6c. card alt text in bundle (rows 7, 9, 11) ---- */
for (const [id, alt] of [
  ["draumabilar", "Skjámynd af vef Draumabíla, bílasölu á Fosshálsi 1."],
  ["kjarnaverk", "Skjámynd af vef Kjarnaverks, byggingarverktaka."],
  ["thruman", "Skjámynd af vefverslun Þrumunnar fyrir rafmótorhjól, varahluti, dekk og aukahluti."],
]) {
  const anchor = `${id}:{category:\``;
  edit(bundleRel, (b) => {
    const i = b.indexOf(anchor);
    if (i < 0) { problems.push(`bundle: cr.${id} missing`); return b; }
    const seg = b.slice(i, i + 40);
    if (b.slice(i, i + 400).includes(",alt:`")) return b;
    const at = i + anchor.length - "category:`".length;
    return b.slice(0, at) + `alt:\`${alt}\`,` + b.slice(at);
  }, `bundle cr.${id} alt added`);
}

/* ---- 7. Reykjavík "Verðin okkar" price paragraphs ---- */
// handled by rows 133/134 (text removal) below; empty <p></p> cleaned afterwards.

/* ---- 8. /verd/ page: unpublished -> redirect stub + route redirect ---- */
const REDIRECT_STUB = `<!doctype html>
<html lang="is">
  <head>
    <meta charset="utf-8">
    <title>Wobo</title>
    <meta name="robots" content="noindex, nofollow">
    <link rel="canonical" href="https://wobo.is/">
    <meta http-equiv="refresh" content="0; url=/">
    <script>location.replace("/")</script>
  </head>
  <body>
    <p>Þessi síða er ekki lengur til. <a href="/">Farðu á forsíðu Wobo</a>.</p>
  </body>
</html>
`;
if ("verd/index.html" in files && files["verd/index.html"] !== REDIRECT_STUB) {
  files["verd/index.html"] = REDIRECT_STUB;
  log.push("verd/index.html: replaced with redirect stub");
}
{
  // blog cost article: generated folder was removed by draft; add a redirect stub so the URL 301/redirects
  const costDir = path.join(root, "blogg/hvad-kostar-vefsida");
  fs.mkdirSync(costDir, { recursive: true });
  const costFile = path.join(costDir, "index.html");
  if (!fs.existsSync(costFile) || fs.readFileSync(costFile, "utf8") !== REDIRECT_STUB) {
    fs.writeFileSync(costFile, REDIRECT_STUB);
    log.push("blogg/hvad-kostar-vefsida/index.html: redirect stub written");
  }
}
{
  const f = bundleRel;
  const i = files[f].indexOf("function Oi(){");
  const j = files[f].indexOf("function ki(", i);
  const redirectOi = 'function Oi(){return(0,u.useEffect)(()=>{window.location.replace("/")},[]),null}';
  if (i >= 0 && j > i && files[f].slice(i, j) !== redirectOi) {
    files[f] = files[f].slice(0, i) + redirectOi + files[f].slice(j);
    log.push("bundle: /verd/ route component replaced with redirect");
  }
}

/* ---- 9. sitemap ---- */
{
  const sm = path.join(root, "sitemap.xml");
  let s = fs.readFileSync(sm, "utf8");
  const s2 = s.split("\n").filter((l) => !l.includes("/verd/") && !l.includes("hvad-kostar-vefsida")).join("\n");
  if (s2 !== s) { fs.writeFileSync(sm, s2); log.push("sitemap.xml: /verd/ removed"); }
}

/* ---- 9b. bundle: price strings that nothing renders any more ---- */
{
  const f = bundleRel;
  // form budget options (field removed)
  edit(f, (b) => b.replace(/Br=\[`Wobo Start, frá 89\.000 kr\.`[\s\S]*?`Veit ekki enn`\];/, "Br=[];"), "bundle budget option strings removed");
  edit(f, (b) => b.replace(/,budget:`(?:[^`]*kr\.[^`]*)`/g, ""), "bundle package budget strings removed");
  edit(f, (b) => b.replace(/n=zr\.find\(e=>e\.id===t\.get\(`pakki`\)\)\?\.budget\?\?``/, 'n=""'), "bundle budget preselect removed");
  // price formatter only used by the removed price cards (change its " kr." suffix, keep the regex literal)
  edit(f, (b) => {
    const k = b.indexOf("function Pr(e){return`${String(Math.round(e)).replace(");
    if (k < 0) return b;
    const end = b.indexOf("var Fr=", k);
    const seg = b.slice(k, end);
    if (!seg.includes(")} kr.`}")) return b;
    return b.slice(0, k) + seg.replace(")} kr.`}", ")}`}") + b.slice(end);
  }, "bundle price formatter kr. removed");
  // /verd/ page meta (route now redirects)
  edit(f, (b) => b.replace(/wi=`Verð \| Vefsíðugerð og CRM-kerfi – Wobo`,Ti=`Verð hjá Wobo í Reykjavík\.[^`]*`/, "wi=`Wobo`,Ti=`Wobo er vefsíðustúdíó í Reykjavík.`"), "bundle /verd/ meta strings removed");
  edit(f, (b) => b.replace(/Di=\[\{name:`Forsíða`,path:`\/`\},\{name:`Verð`,path:`\/verd\/`\}\];/, "Di=[{name:`Forsíða`,path:`/`},{name:`Wobo`,path:`/`}];"), "bundle /verd/ breadcrumb removed");
  edit(f, (b) => b.replace(/(\{name:`Wobo`,path:`\/`\}\])function Oi\(/, "$1;function Oi("), "bundle missing semicolon before Oi repaired");
  // Earlier builds on an already-rewritten tree could add a duplicate thruman cr object; keep only the first.
  edit(f, (b) => {
    const re = /,thruman:\{(?:alt:`[^`]*`,)?category:`/g;
    const starts = [...b.matchAll(re)].map((m) => m.index);
    if (starts.length < 2) return b;
    let out = b;
    for (const st of starts.slice(1).reverse()) {
      const open = out.indexOf("{", st);
      let depth = 0, q = null, end = -1;
      for (let i = open; i < out.length; i++) {
        const c = out[i];
        if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
        if (c === "`" || c === '"' || c === "'") q = c;
        else if (c === "{") depth++;
        else if (c === "}" && --depth === 0) { end = i + 1; break; }
      }
      if (end > 0) out = out.slice(0, st) + out.slice(end);
    }
    return out;
  }, "bundle duplicate thruman cr objects removed");
}



/* ---- 10. Islenskur rows (text) ---- */
const STRUCTURAL = new Set([1, 184, 246, 252, 263, 4, 5, 16, 17, 18, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 35, 51, 63, 75, 83, 96, 97, 105, 116, 117, 125, 140, 148, 158, 159, 167, 180, 181, 185, 186, 187, 188, 189, 190, 191, 194, 195]);
// rows on pages that are unpublished
const UNPUBLISHED = (p) => p === "/verd/" || p === "/blogg/hvad-kostar-vefsida/";

for (let idx = 0; idx < rows.length; idx++) {
  const n = idx + 1;
  const r = rows[idx];
  if (UNPUBLISHED(r.page)) { status.set(n, "unpublished page (redirect stub)"); continue; }
  if (STRUCTURAL.has(n)) { status.set(n, "structural"); continue; }
  const newT = r.remove ? "" : (r.new || "");
  const targets = [];
  const pf = pageFile(r.page);
  if (r.page.startsWith("(JS")) targets.push(bundleRel);
  else {
    if (pf && pf in files) targets.push(pf);
    // also the bundle (React copy) for non-blog pages
    if (!r.page.startsWith("/blogg")) targets.push(bundleRel);
  }
  const notes = [];
  for (const t of [...new Set(targets)]) {
    const isJs = t === bundleRel;
    const res = applyText(files[t], r.old, newT, isJs);
    if (res.n) {
      files[t] = res.src;
      notes.push(`${t}×${res.n}`);
    }
  }
  if (!notes.length) {
    // already applied? check new text presence
    const chk = r.page.startsWith("(JS") ? bundleRel : pf;
    if (chk && chk in files && newT && findAll(files[chk], newT, chk === bundleRel).length) notes.push("already");
    else if (!newT && r.remove) notes.push("gone?");
    else notes.push("NOT FOUND");
  }
  status.set(n, notes.join(", "));
}

/* ---- 10b. empty paragraph strings left in bundle section data ---- */
edit(bundleRel, (b) => b.replace(/paragraphs:\[[^\]]*\]/g, (arr) => arr.replace(/,``(?=\]|,)/g, "").replace(/\[``(?=,|\])/g, "[")), "bundle empty paragraphs removed");

/* ---- 11. cleanup empty paragraphs left by removals ---- */
for (const f of htmlList) {
  rx(f, /<p>\s*<\/p>/g, "", "empty <p> removed");
}

/* ---- write ---- */
for (const f of Object.keys(files)) {
  if (files[f] !== original[f]) fs.writeFileSync(path.join(root, f), files[f]);
}
for (const l of log) console.log("  " + l);
console.log("Rows:");
for (const [n, s] of status) console.log(`  ${n}: ${s}`);
if (problems.length) { for (const p of problems) console.error("PROBLEM " + p); }
