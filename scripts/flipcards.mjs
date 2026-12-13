/**
 * Homepage flip-cards for "Traustir samstarfsaðilar.", idempotent.
 * Run before scripts/build.mjs. Patches the React bundle and index.html
 * so hydration sees the same markup, and links flip-cards.css on every page
 * (client navigation can land on / from another document).
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const MARK = "/*WOBO_FLIPCARD*/";
const CSS_HREF = "/assets/flip-cards.css";
const CSS_TAG = `<link rel="stylesheet" href="${CSS_HREF}">`;
const COMPONENT = fs.readFileSync(new URL("./wobo-flip-card.inc.js", import.meta.url), "utf8").trim() + "\n";

const LIST_FROM =
  "(0,A.jsx)(`ol`,{className:`work-list`,children:r.map(e=>{let t=cr[e.id],n=vi(e.id).shots.find(e=>e.device===`desktop`),r=e.status===`soon`;return(0,A.jsxs)(`li`,{className:`work-card`,children:[(0,A.jsx)(Dn,{className:`work-shot`,to:`/verkefni/${e.id}/`,children:n?(0,A.jsx)(`img`,{src:n.src,width:n.width,height:n.height,alt:`Skjámynd af ${e.name}. ${t?.summary??`Verkefni hjá Wobo.`}`,loading:`lazy`,decoding:`async`}):(0,A.jsx)(`span`,{className:`work-empty`,children:e.name})}),(0,A.jsxs)(`div`,{className:`work-copy`,children:[(0,A.jsx)(`h3`,{children:(0,A.jsx)(Dn,{to:`/verkefni/${e.id}/`,children:e.name})}),(0,A.jsx)(`p`,{className:`meta`,children:t?.category}),r&&(0,A.jsx)(`p`,{className:`status-pill`,children:`Í vinnslu`}),t?.summary&&(0,A.jsx)(`p`,{children:t.summary}),(0,A.jsx)(Dn,{className:`text-link`,to:`/verkefni/${e.id}/`,children:`Skoða verkefni`})]})]},e.id)})})";

const LIST_TO =
  "(0,A.jsx)(`ol`,{className:`work-list flip-grid`,children:r.map(e=>{let t=cr[e.id],n=vi(e.id).shots.find(e=>e.device===`desktop`),r=e.status===`soon`;return(0,A.jsx)(WOBOFlipCard,{site:e,copy:t,shot:n,soon:r},e.id)})})";

const PROJECTS = [
  {
    id: "draumabilar",
    domain: "draumabilar.is",
    name: "Draumabílar",
    category: "Vefþróun · Bílasala",
    summary:
      "Vefsíða fyrir Draumabíla, bílasölu á Fosshálsi 1. Þú getur leitað að bílum, reiknað afborganir og stofnað aðgang til að fylgjast með bílnum þínum.",
    alt: "Skjámynd af vef Draumabíla, bílasölu á Fosshálsi 1.",
    src: "/assets/hero-Draum27b.webp",
    width: 1400,
    height: 875,
    mobileSrc: "/assets/mobile-Draum27b.webp",
    tech: ["HTML, CSS og JavaScript", "Node.js", "JSON-viðmót fyrir bíla", "Render", "Cloudflare"],
    colors: ["#0C3C5C", "#5DB6D0", "#f4f7fa", "#22272b"],
    fonts: "Montserrat",
  },
  {
    id: "kjarnaverk",
    domain: "kjarnaverk.is",
    name: "Kjarnaverk",
    category: "Vefsíðuhönnun · Vefþróun",
    summary: "Vefsíða fyrir Kjarnaverk ehf., byggingarverktaka. Þar sérðu þjónustuna í fimm flokkum, verkin og getur beðið um tilboð.",
    alt: "Skjámynd af vef Kjarnaverks, byggingarverktaka.",
    src: "/assets/hero-Kjarn27.webp",
    width: 1400,
    height: 875,
    mobileSrc: "/assets/mobile-Kjarn27.webp",
    tech: ["HTML, CSS og JavaScript", "Cloudflare"],
    colors: ["#16163A", "#25265D", "#F05A2B", "#F6F3EC"],
    fonts: "Montserrat, Schibsted Grotesk",
  },
  {
    id: "thruman",
    domain: "thruman.is",
    name: "Þruman",
    category: "Vefverslun · Shopify",
    summary:
      "Vefverslun á Shopify fyrir rafmótorhjól, varahluti, dekk og aukahluti. Við smíðuðum þemað og vörulistinn er á íslensku.",
    alt: "Skjámynd af vefverslun Þrumunnar fyrir rafmótorhjól, varahluti, dekk og aukahluti.",
    src: "/assets/hero-Thruman28.webp",
    width: 1400,
    height: 875,
    mobileSrc: "/assets/mobile-Thruman28.webp",
    tech: ["Shopify", "Liquid", "HTML, CSS og JavaScript", "Cloudflare"],
    colors: ["#0A0B0F", "#E8202A", "#FFFFFF", "#F0B429"],
    fonts: "Montserrat",
  },
  {
    id: "jarnverk",
    domain: "jarnverk.is",
    name: "Járnverk",
    category: "Vefsíðuhönnun · Vefþróun",
    summary: "Vefsíða fyrir Járn verktakar ehf. í Reykjavík. Þar sérðu þjónustuna og tækin og getur beðið um tilboð.",
    alt: "Skjámynd af vef Járnverks, Járn verktaka ehf.",
    src: "/assets/hero-Jarn29.webp",
    width: 1400,
    height: 875,
    mobileSrc: "/assets/hero-Jarn29.webp",
    tech: ["HTML, CSS og JavaScript", "Cloudflare"],
    colors: ["#111416", "#1D2125", "#F5DF23", "#F4F4F4"],
    fonts: "Barlow Condensed, Barlow",
  },
];

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

function esc(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function cardHtml(p) {
  const altOf = { draumabilar: "vef Draumabíla", kjarnaverk: "vef Kjarnaverks", thruman: "vefverslun Þrumunnar", jarnverk: "vef Járnverks" };
  const alt = p.alt || `Skjámynd af ${altOf[p.id] || p.name}. ${p.summary}`;
  const backId = `project-card-back-${p.id}`;
  const swatches = p.colors
    .map(
      (c) =>
        `<li><span class="swatch" style="background: ${hexToRgb(c)};" aria-hidden="true"></span><span class="meta">${esc(c)}</span></li>`,
    )
    .join("");
  const tech = esc(p.tech.join(" · "));
  return `<li class="project-card"><div class="project-card-scene"><div class="project-card-inner"><div class="project-card-face project-card-front"><button type="button" class="project-card-toggle" aria-expanded="false" aria-controls="${backId}"><span class="project-card-media"><span class="project-card-chrome" aria-hidden="true"><span class="project-card-dots"><i></i><i></i><i></i></span><span class="project-card-url">${esc(p.domain)}</span></span><span class="project-card-shot"><picture><source media="(max-width: 699px)" srcset="${p.mobileSrc}" width="390" height="844"><img src="${p.src}" width="${p.width}" height="${p.height}" alt="${esc(alt)}" loading="lazy" decoding="async"></picture></span></span><span class="project-card-caption"><span class="project-card-name">${esc(p.name)}</span><span class="project-card-desc">${esc(p.summary)}</span><span class="project-card-hint" aria-hidden="true">Smelltu til að sjá meira</span></span></button></div><div class="project-card-face project-card-back" id="${backId}" inert=""><div class="project-card-back-body"><h3>${esc(p.name)}</h3><p class="meta">${esc(p.category)}</p>${p.soon ? '<p class="status-pill">Í vinnslu</p>' : ""}<p>${esc(p.summary)}</p><dl class="project-card-specs"><dt class="meta">Tækni</dt><dd class="project-card-tech">${tech}</dd><dt class="meta">Litir</dt><dd><ul class="project-card-swatches">${swatches}</ul></dd><dt class="meta">Letur</dt><dd>${esc(p.fonts)}</dd></dl></div><div class="project-card-back-actions"><a class="button solid" href="/verkefni/${p.id}/" data-discover="true">Skoða verkefni</a><button type="button" class="project-card-unflip" aria-label="Fletta spjaldi aftur">↺</button></div></div></div></div></li>`;
}

const LIST_HTML_TO = `<ol class="work-list flip-grid">${PROJECTS.map(cardHtml).join("")}</ol>`;

function once(hay, from, to) {
  if (hay.includes(to) && !hay.includes(from)) return hay;
  if (!hay.includes(from)) return hay;
  return hay.split(from).join(to);
}

function walk(dir, pred) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if ([".git", "node_modules", "public", "content"].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, pred));
    else if (pred(e.name)) out.push(full);
  }
  return out;
}

const dir = path.join(root, "assets");
const jsName = fs.readdirSync(dir).find((f) => /^index-.*\.js$/.test(f));
if (!jsName) throw new Error("flipcards: fann ekki index bundle");
const jsPath = path.join(dir, jsName);
let js = fs.readFileSync(jsPath, "utf8");
const jsBefore = js;

if (!js.includes("function yi(){")) throw new Error("flipcards: fann ekki yi()");
if (js.includes("function WOBOFlipCard(")) {
  const start = js.indexOf("function WOBOFlipCard(");
  const end = js.indexOf("function yi(){", start);
  if (end < 0) throw new Error("flipcards: fann ekki yi() á eftir WOBOFlipCard");
  js = js.slice(0, start) + COMPONENT + js.slice(end);
} else {
  js = js.replace("function yi(){", COMPONENT + "function yi(){");
}
if (!js.includes(LIST_TO) && !js.includes(LIST_FROM)) {
  throw new Error("flipcards: fann ekki work-list renderer í bundle");
}
js = once(js, LIST_FROM, LIST_TO);
if (!js.includes(MARK)) {
  js = js.includes("/*WOBO_HEADLINE*/")
    ? js.replace("/*WOBO_HEADLINE*/", "/*WOBO_HEADLINE*/" + MARK)
    : js.includes("/*WOBO_COPYFIX*/")
      ? js.replace("/*WOBO_COPYFIX*/", "/*WOBO_COPYFIX*/" + MARK)
      : js + "\n" + MARK;
}
if (js !== jsBefore) {
  fs.writeFileSync(jsPath, js);
  console.log("Flipcards: bundle uppfært.");
} else {
  console.log("Flipcards: bundle þegar rétt.");
}

const indexPath = path.join(root, "index.html");
let html = fs.readFileSync(indexPath, "utf8");
const htmlBefore = html;
const listRe = /<ol class="work-list(?: flip-grid)?">[\s\S]*?<\/ol>/;
if (!listRe.test(html)) throw new Error("flipcards: fann ekki work-list í index.html");
html = html.replace(listRe, () => LIST_HTML_TO);
if (html !== htmlBefore) {
  fs.writeFileSync(indexPath, html);
  console.log("Flipcards: index.html uppfært.");
} else {
  console.log("Flipcards: index.html þegar rétt.");
}

let cssN = 0;
for (const file of walk(root, (n) => n.endsWith(".html"))) {
  let page = fs.readFileSync(file, "utf8");
  if (page.includes(CSS_HREF)) continue;
  if (!page.includes("</head>")) continue;
  page = page.replace("</head>", `    ${CSS_TAG}\n</head>`);
  fs.writeFileSync(file, page);
  cssN++;
}
console.log(`Flipcards: CSS tengt á ${cssN} HTML-skrám.`);

const leftover = [];
const jsDone = fs.readFileSync(jsPath, "utf8");
if (!jsDone.includes("function WOBOFlipCard(") || !jsDone.includes(LIST_TO) || jsDone.includes(LIST_FROM)) {
  leftover.push("bundle");
}
const htmlDone = fs.readFileSync(indexPath, "utf8");
if (!htmlDone.includes("project-card-toggle") || !htmlDone.includes("flip-grid") || htmlDone.includes('class="work-card"')) {
  leftover.push("index.html");
}
if (leftover.length) throw new Error("flipcards: eftir stóð: " + leftover.join(", "));
