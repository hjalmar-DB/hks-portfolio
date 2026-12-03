/**
 * Adds the Þruman project (thruman.is) to the portfolio, idempotent:
 * data in the bundle (English site data, Icelandic case copy, shots, integration text),
 * /verkefni/thruman/, footer link, related links, JSON-LD, sitemap, and the copy on
 * /vefsidugerd/, /vefsidugerd-reykjavik/ and /vefverslun/ that lists the projects.
 * The home flip card is written by scripts/flipcards.mjs.
 * Run after scripts/islenskur.mjs and before scripts/build.mjs.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const SITE = "https://wobo.is";
const ID = "thruman";
const URL_PATH = `/verkefni/${ID}/`;
const MARK = "/*WOBO_THRUMAN*/";

const IMG = {
  hero: { src: "/assets/hero-Thruman26.webp", width: 902, height: 564 },
  categories: { src: "/assets/flokkar-Thruman26.webp", width: 902, height: 500 },
};

const P = {
  name: "Þruman",
  domain: "thruman.is",
  url: "https://thruman.is",
  category: "Vefverslun · Shopify",
  summary: "Vefverslun á Shopify fyrir rafmótorhjól, varahluti, dekk og aukahluti. Sérsniðið þema, allt á íslensku.",
  intro: "Vefverslun á Shopify fyrir Þrumuna.",
  goal: "Rafmótorhjól, varahlutir, dekk og aukahlutir í einni íslenskri vefverslun.",
  need: "Þruman er íslensk verslun sem selur rafmótorhjól frá Sur-Ron og Torrot og varahluti í þau, þar á meðal Michelin Starcross dekk og Torrot bremsuklossa. Í versluninni eru líka Rockbros hanskar og aukahlutir og dekk fyrir bíla. Hún þurfti vefverslun þar sem allt þetta er á einum stað, á íslensku.",
  did: "Við smíðuðum sérsniðið Shopify-þema, byggt á Dawn, í svörtu og rauðu með Montserrat. Vörum er raðað í flokka og vörumerki og allt viðmótið er á íslensku.",
  now: "Þú velur flokk í valmyndinni eða leitar, skoðar vöru með mynd, verði og stærðum eða gerðum og setur hana í körfuna.",
  colors: ["#0A0B0F", "#E8202A", "#FFFFFF", "#F0B429"],
  fonts: ["Montserrat"],
  stack: ["Shopify", "Liquid", "Custom HTML, CSS, and JavaScript", "Cloudflare"],
  stackIs: { Shopify: "Shopify", Liquid: "Liquid", "Custom HTML, CSS, and JavaScript": "HTML, CSS og JavaScript", Cloudflare: "Cloudflare" },
  integrations: [
    {
      key: "Thruman homepage",
      category: "Homepage",
      en: "The homepage opens with a looping video, four category tiles (electric bikes, parts, clothing and protection, accessories) and a row of brand logos.",
      title: "Forsíða",
      description:
        "Efst er hreyfimynd, svo fjögur flokkaspjöld fyrir rafmótorhjól, varahluti, fatnað og hlífar og aukahluti, og röð vörumerkja: Torrot, Michelin, Mitas, Thor, Brisker, Rockbros og KMC.",
    },
    {
      key: "Thruman menu",
      category: "Navigation",
      en: "The menu groups products by type and brand. Search, account and cart sit in the header.",
      title: "Valmynd og flokkar",
      description: "Valmyndin skiptist í flokka eftir tegund og vörumerki. Leit, aðgangur og karfa eru í hausnum.",
    },
    {
      key: "Thruman products",
      category: "Products",
      en: "Products are grouped in collections by type and brand. A product sold in several sizes or models is one product with options, and used items get a label.",
      title: "Vörur",
      description:
        "Vörur eru í söfnum eftir tegund og vörumerki. Vara sem fæst í fleiri stærðum eða gerðum er ein vara með valmöguleikum, og notaðar vörur fá merkið „Notað“.",
    },
    {
      key: "Thruman theme",
      category: "Design",
      en: "A custom theme built on Shopify Dawn, in black, red and white with Montserrat. The interface is in Icelandic.",
      title: "Þema og letur",
      description: "Sérsniðið þema byggt á Dawn. Svart, rautt og hvítt með Montserrat, og viðmótið er á íslensku.",
    },
    {
      key: "Thruman contact",
      category: "Contact",
      en: "Questions go to thruman@thruman.is.",
      title: "Fyrirspurnir",
      description: "Fyrirspurnir fara á thruman@thruman.is.",
    },
  ],
};

const read = (f) => fs.readFileSync(f, "utf8");
const write = (f, t) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, t);
};
function mustReplace(hay, from, to, label, done) {
  if (hay.includes(to)) return hay;
  const markers = done == null ? [] : Array.isArray(done) ? done : [done];
  if (markers.some((s) => hay.includes(s))) return hay;
  if (!hay.includes(from)) throw new Error(`Fann ekki streng: ${label}`);
  return hay.split(from).join(to);
}
const t = (s) => "`" + s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${") + "`";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => esc(s).replace(/"/g, "&quot;");
const hexRgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};
function walkHtml(dir = root) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "content", ".git", "public", "scripts"].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkHtml(full));
    else if (e.name.endsWith(".html")) out.push(full);
  }
  return out;
}

const COPY = {
  shopFrom: "Við sýnum ekki verslun í safninu hér. Draumabílar er bílasíða, ekki netverslun.",
  shopTo: "Þruman er vefverslun á Shopify og er í vinnslu. Draumabílar er bílasíða, ekki netverslun.",
};

function patchBundle(js) {
  const siteObj = `{id:${t(ID)},name:${t(P.name)},domain:${t(P.domain)},url:${t(P.url)},status:\`soon\`,category:\`E-commerce\`,description:\`Icelandic Shopify webshop for electric dirt bikes, parts, tyres, riding gear and car accessories. Custom theme in black and red with an Icelandic interface.\`,keywords:[\`webshop\`,\`shopify\`,\`electric bikes\`,\`thruman\`],palette:[\`#E8202A\`,\`#0A0B0F\`,\`#FFFFFF\`],colors:[${P.colors.map(t).join(",")}],fonts:[${P.fonts.map(t).join(",")}],stack:[${P.stack.map(t).join(",")}],integrations:[${P.integrations.map((i) => `{title:${t(i.key)},category:${t(i.category)},description:${t(i.en)}}`).join(",")}]}`;
  js = mustReplace(js, "},{id:`s9`,name:`S9`", `},${siteObj},{id:\`s9\`,name:\`S9\``, "sites", `{id:${t(ID)},name:`);

  js = mustReplace(
    js,
    "`draumabilar`,`kjarnaverk`,`dreamcars`",
    "`draumabilar`,`kjarnaverk`,`thruman`,`dreamcars`",
    "visible list",
  );

  const crObj = `${ID}:{category:${t(P.category)},summary:${t(P.summary)},intro:${t(P.intro)},goal:${t(P.goal)},builtLead:\`Þetta er á síðunni.\`,case:{need:${t(P.need)},did:${t(P.did)},now:${t(P.now)}}}`;
  js = mustReplace(
    js,
    "},jarnverk:{category:`Vefsíðuhönnun · Vefþróun`,summary:`Vefsíða fyrir Járnverk.",
    `},${crObj},jarnverk:{category:\`Vefsíðuhönnun · Vefþróun\`,summary:\`Vefsíða fyrir Járnverk.`,
    "case data",
    `${ID}:{category:`,
  );

  const shots = `${ID}:{shots:[{src:${t(IMG.hero.src)},label:\`Home\`,device:\`desktop\`,width:${IMG.hero.width},height:${IMG.hero.height}},{src:${t(IMG.categories.src)},label:\`Categories\`,device:\`desktop\`,width:${IMG.categories.width},height:${IMG.categories.height}}]}`;
  js = mustReplace(js, "]},jarnverk:{logo:`/assets/logo-Cw7Hhn3I.svg`", `]},${shots},jarnverk:{logo:\`/assets/logo-Cw7Hhn3I.svg\``, "screenshots", `${ID}:{shots:`);

  js = mustReplace(js, "pr={Home:`Forsíða`,Inventory:`Bílar`,Services:`Þjónusta`}", "pr={Home:`Forsíða`,Inventory:`Bílar`,Services:`Þjónusta`,Categories:`Flokkar`}", "shot labels");

  const dr = P.integrations.map((i) => `${JSON.stringify(i.key)}:{title:${t(i.title)},description:${t(i.description)}}`).join(",");
  js = mustReplace(js, '"Service pages":{title:`Þjónustusíður`', `${dr},"Service pages":{title:\`Þjónustusíður\``, "integration text", '"Thruman homepage":');

  // Project lists on the service pages.
  js = mustReplace(js, COPY.shopFrom, COPY.shopTo, "vefverslun lede", "Þruman er vefverslun á Shopify og er í vinnslu.");

  // Related links.
  js = mustReplace(
    js,
    "{href:`/verkefni/kjarnaverk/`,label:`Kjarnaverk`}]},{path:`/vefverslun/`",
    "{href:`/verkefni/kjarnaverk/`,label:`Kjarnaverk`},{href:`/verkefni/thruman/`,label:`Þruman`}]},{path:`/vefverslun/`",
    "vefsidugerd links",
    "label:`Þruman`}]},{path:`/vefverslun/`",
  );
  js = mustReplace(
    js,
    "{href:`/verkefni/kjarnaverk/`,label:`Kjarnaverk`}]},{path:`/bokunarkerfi-og-crm/`",
    "{href:`/verkefni/kjarnaverk/`,label:`Kjarnaverk`},{href:`/verkefni/thruman/`,label:`Þruman`}]},{path:`/bokunarkerfi-og-crm/`",
    "reykjavik links",
    "label:`Þruman`}]},{path:`/bokunarkerfi-og-crm/`",
  );
  js = mustReplace(
    js,
    "{href:`/vefsidugerd-reykjavik/`,label:`Wobo í Reykjavík`}]},{path:`/vefsidugerd-reykjavik/`",
    "{href:`/vefsidugerd-reykjavik/`,label:`Wobo í Reykjavík`},{href:`/verkefni/thruman/`,label:`Þruman`}]},{path:`/vefsidugerd-reykjavik/`",
    "vefverslun links",
    "label:`Þruman`}]},{path:`/vefsidugerd-reykjavik/`",
  );
  if (!js.includes(MARK)) js = js.replace("/*WOBO_ISLENSKUR*/", "/*WOBO_ISLENSKUR*/" + MARK);
  return js;
}

const related = (label) => `<li><a href="/verkefni/thruman/" data-discover="true">${label}</a></li>`;

function patchPages() {
  // Footer "Verkefni" list on every page.
  const footFrom = '<li><a href="/verkefni/kjarnaverk/" data-discover="true">Kjarnaverk</a></li></ul></div><div><p class="meta">Samband</p>';
  const footTo = `<li><a href="/verkefni/kjarnaverk/" data-discover="true">Kjarnaverk</a></li>${related("Þruman")}</ul></div><div><p class="meta">Samband</p>`;
  for (const file of walkHtml()) {
    const html = read(file);
    if (html.includes(footTo) || !html.includes(footFrom)) continue;
    write(file, html.split(footFrom).join(footTo));
  }

  // Home: JSON-LD.
  const home = path.join(root, "index.html");
  let h = read(home);
  h = mustReplace(
    h,
    '{"@type":"CreativeWork","name":"Kjarnaverk","url":"https://wobo.is/verkefni/kjarnaverk/"}]',
    `{"@type":"CreativeWork","name":"Kjarnaverk","url":"https://wobo.is/verkefni/kjarnaverk/"},{"@type":"CreativeWork","name":"${P.name}","url":"${SITE}${URL_PATH}"}]`,
    "home json-ld",
  );
  write(home, h);

  // Related links + paragraphs.
  const relK = '<li><a href="/verkefni/kjarnaverk/" data-discover="true">Kjarnaverk</a></li></ul></nav>';
  const relT = `<li><a href="/verkefni/kjarnaverk/" data-discover="true">Kjarnaverk</a></li>${related("Þruman")}</ul></nav>`;
  const vef = path.join(root, "vefsidugerd", "index.html");
  let v = read(vef);
  v = mustReplace(v, relK, relT, "vef html related");
  write(vef, v);

  const rvk = path.join(root, "vefsidugerd-reykjavik", "index.html");
  let r = read(rvk);
  r = mustReplace(r, relK, relT, "rvk html related");
  write(rvk, r);

  const shop = path.join(root, "vefverslun", "index.html");
  let s = read(shop);
  s = mustReplace(s, COPY.shopFrom, COPY.shopTo, "vefverslun html lede", "Þruman er vefverslun á Shopify og er í vinnslu.");
  s = mustReplace(
    s,
    '<li><a href="/vefsidugerd-reykjavik/" data-discover="true">Wobo í Reykjavík</a></li></ul></nav>',
    `<li><a href="/vefsidugerd-reykjavik/" data-discover="true">Wobo í Reykjavík</a></li>${related("Þruman")}</ul></nav>`,
    "vefverslun html related",
  );
  write(shop, s);
}

function writeProjectPage() {
  const html0 = read(path.join(root, "verkefni", "draumabilar", "index.html"));
  let html = html0;
  const title = `${P.name} | Verkefni í vinnslu – Wobo`;
  const url = `${SITE}${URL_PATH}`;
  const set = (re, val) => {
    if (!re.test(html)) throw new Error(`Fann ekki: ${re}`);
    html = html.replace(re, () => val);
  };
  set(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  set(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escAttr(P.summary)}">`);
  set(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${escAttr(title)}">`);
  set(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${escAttr(P.summary)}">`);
  set(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  set(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  set(/<link rel="alternate" hreflang="is" href="[^"]*">/, `<link rel="alternate" hreflang="is" href="${url}">`);
  set(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${escAttr(title)}">`);
  set(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${escAttr(P.summary)}">`);

  const ld = JSON.parse(html.match(/<script id="jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  for (const node of ld["@graph"]) {
    if (node["@type"] === "WebPage") {
      node.name = title;
      node.url = url;
      node.description = P.summary;
    }
    if (node["@type"] === "BreadcrumbList") {
      node.itemListElement[2].name = P.name;
      node.itemListElement[2].item = url;
    }
  }
  const json = JSON.stringify(ld).replace(/</g, "\\u003c");
  html = html.replace(/<script id="jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script id="jsonld" type="application/ld+json">${json}</script>`);

  const feature = P.integrations.map((i) => `<li><h3>${esc(i.title)}</h3><p>${esc(i.description)}</p></li>`).join("");
  const fig = (s, label) =>
    `<figure><img width="${s.width}" height="${s.height}" loading="lazy" decoding="async" alt="${P.name}, ${label}, tölva" src="${s.src}"><figcaption class="meta">${label}</figcaption></figure>`;
  const swatches = P.colors.map((c) => `<li><span class="swatch" style="background: ${hexRgb(c)};"></span><span class="meta">${c}</span></li>`).join("");
  const stack = P.stack.map((s) => `<li>${esc(P.stackIs[s] ?? s)}</li>`).join("");
  const main = `<main id="efni" tabindex="-1"><article class="project-page"><nav class="crumbs" aria-label="Brauðmolaslóð"><ol><li><a href="/" data-discover="true">Forsíða</a></li><li><a href="/#verkefni" data-discover="true">Verkefni</a></li><li><span aria-current="page">${P.name}</span></li></ol></nav><img class="project-cover" width="${IMG.hero.width}" height="${IMG.hero.height}" alt="${P.name}, forsíða á tölvuskjá" decoding="async" src="${IMG.hero.src}"><p class="meta">${esc(P.category)}</p><h1>${P.name}</h1><p class="status-pill">Í vinnslu</p><section><h2>Þörfin</h2><p>${esc(P.need)}</p></section><section><h2>Hvað við gerðum</h2><p>${esc(P.did)}</p></section><section><h2>Hvað síðan gerir núna</h2><p>${esc(P.now)}</p><ul class="feature-list">${feature}</ul></section><section><h2>Tölva</h2><div class="shot-grid">${fig(IMG.hero, "Forsíða")}${fig(IMG.categories, "Flokkar")}</div></section><section><h2>Litir og letur</h2><ul class="swatches">${swatches}</ul><p>Letur: ${P.fonts.join(", ")}</p></section><section><h2>Tækni</h2><ul>${stack}</ul></section><p><a class="button solid" href="${P.url}" target="_blank" rel="noopener noreferrer">Skoða vefsíðuna<span class="sr-only"> (opnast í nýjum flipa)</span></a></p></article></main>`;
  if (!/<main id="efni" tabindex="-1">[\s\S]*?<\/main>/.test(html)) throw new Error("Fann ekki main");
  html = html.replace(/<main id="efni" tabindex="-1">[\s\S]*?<\/main>/, () => main);
  write(path.join(root, "verkefni", ID, "index.html"), html);
}

function patchSitemap() {
  const file = path.join(root, "sitemap.xml");
  let s = read(file);
  if (s.includes(`${SITE}${URL_PATH}`)) return;
  const anchor = `  <url><loc>${SITE}/verkefni/kjarnaverk/</loc>`;
  if (!s.includes(anchor)) throw new Error("Fann ekki kjarnaverk í sitemap");
  const end = s.indexOf("\n", s.indexOf(anchor)) + 1;
  s = s.slice(0, end) + `  <url><loc>${SITE}${URL_PATH}</loc><lastmod>2026-12-03</lastmod></url>\n` + s.slice(end);
  write(file, s);
}

function patchLlms() {
  const line = `- [Þruman](${SITE}${URL_PATH}): verkefni sem er í vinnslu. Vefverslun á Shopify.`;
  const anchor = "- [Kjarnaverk](https://wobo.is/verkefni/kjarnaverk/): verkefni sem er sýnt opinberlega. Vefsíða byggingarverktaka.";
  for (const f of ["llms.txt", path.join("scripts", "blog.mjs")]) {
    const file = path.join(root, f);
    if (!fs.existsSync(file)) continue;
    const s = read(file);
    if (s.includes(line)) continue;
    if (!s.includes(anchor)) throw new Error(`Fann ekki Kjarnaverk í ${f}`);
    write(file, s.replace(anchor, anchor + "\n" + line));
  }
}

function main() {
  const idx = read(path.join(root, "index.html"));
  const jsName = idx.match(/\/assets\/(index-[^"']+\.js)/)[1];
  const jsPath = path.join(root, "assets", jsName);
  const js = read(jsPath);
  const next = patchBundle(js);
  if (next !== js) write(jsPath, next);
  writeProjectPage();
  patchPages();
  patchSitemap();
  patchLlms();
  console.log(`Thruman: ${URL_PATH} skrifuð. Bundle: /assets/${jsName}`);
}

main();
