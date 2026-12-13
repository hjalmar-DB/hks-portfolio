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
  hero: { src: "/assets/hero-Thruman28.webp", width: 1400, height: 875, label: "Forsíða", enLabel: "Home" },
  categories: { src: "/assets/flokkar-Thruman28.webp", width: 1400, height: 816, label: "Flokkar", enLabel: "Categories" },
  product: { src: "/assets/vara-Thruman28.webp", width: 1400, height: 875, label: "Vörusíða", enLabel: "Product" },
  mobileHome: { src: "/assets/mobile-Thruman28.webp", width: 390, height: 844, label: "Forsíða", enLabel: "Home" },
  mobileProduct: { src: "/assets/mobile-vara-Thruman28.webp", width: 390, height: 844, label: "Vörusíða", enLabel: "Product" },
};

const P = {
  name: "Þruman",
  domain: "thruman.is",
  url: "https://thruman.is",
  category: "Vefverslun · Shopify",
  summary: "Vefverslun á Shopify fyrir rafmótorhjól, varahluti, dekk og aukahluti. Sérsniðið þema og vörulisti á íslensku.",
  intro: "Vefverslun á Shopify fyrir Þrumuna.",
  goal: "Rafmótorhjól, varahlutir, dekk og aukahlutir í einni íslenskri vefverslun.",
  need: "Þruman er íslensk verslun sem selur rafmótorhjól, varahluti, dekk, hlífðarfatnað og aukahluti. Þar fást meðal annars Torrot rafmótorhjól, varahlutir fyrir Torrot og Sur-Ron, Michelin Starcross dekk, Torrot bremsuklossar, Rockbros hanskar og vörur fyrir bíla. Verslunin þurfti vefverslun þar sem allt þetta er á einum stað, á íslensku.",
  did: "Við smíðuðum vefverslunina á Shopify, með sérsniðnu þema byggðu á Dawn, í svörtu og rauðu, með Montserrat-letri. Hún kom í stað eldri WordPress-síðu. Við skrifuðum íslensku textana, röðuðum vörunum í söfn eftir tegund og vörumerki, bjuggum til vörusíðurnar og tengdum lénið við Cloudflare.",
  now: "Þú velur flokk í valmyndinni eða leitar, skoðar vöru með myndum, verði og stærðum eða gerðum og setur hana í körfuna.",
  colors: ["#0A0B0F", "#E8202A", "#FFFFFF", "#F0B429"],
  fonts: ["Montserrat"],
  stack: ["Shopify", "Liquid", "Custom HTML, CSS, and JavaScript", "Cloudflare"],
  stackIs: { Shopify: "Shopify", Liquid: "Liquid", "Custom HTML, CSS, and JavaScript": "HTML, CSS og JavaScript", Cloudflare: "Cloudflare" },
  integrations: [
    {
      key: "Thruman homepage",
      category: "Homepage",
      en: "The homepage opens with a looping video, then four category tiles (electric bikes, parts, clothing and protection, accessories). Further down is a “Nýtt í búð” row of new products.",
      title: "Forsíða",
      description:
        "Efst er hreyfimynd, svo fjögur flokkaspjöld fyrir rafmótorhjól, varahluti, fatnað og hlífar og aukahluti. Neðar er röðin „Nýtt í búð“ með nýjum vörum.",
    },
    {
      key: "Thruman menu",
      category: "Navigation",
      en: "The menu covers electric bikes, tyres and wheels, accessories, car products, parts, clothing and protection, and brands. Search, account and cart sit in the header, and on a phone the menu opens when the menu icon is pressed.",
      title: "Valmynd og flokkar",
      description:
        "Valmyndin skiptist í rafmótorhjól, dekk og felgur, aukahluti, bílavörur, varahluti, fatnað og hlífar og vörumerki. Leit, aðgangur og karfa eru í hausnum og í símanum opnast valmyndin þegar ýtt er á valmyndartáknið.",
    },
    {
      key: "Thruman catalogue",
      category: "Catalogue",
      en: "Products sit in collections by type and brand: electric bikes, parts, tyres and wheels, clothing and protection, accessories and car products, plus brand collections for Torrot, Thor, Mitas, Michelin, Brisker, Rockbros and KMC, and collections for offers and clearance.",
      title: "Vörulisti og söfn",
      description:
        "Vörurnar eru í söfnum eftir tegund og vörumerki: rafmótorhjól, varahlutir, dekk og felgur, fatnaður og hlífar, aukahlutir og bílavörur, auk safna fyrir Torrot, Thor, Mitas, Michelin, Brisker, Rockbros og KMC. Tilboð og lagerhreinsun eru í sérsöfnum.",
    },
    {
      key: "Thruman products",
      category: "Products",
      en: "A product page has photos, the price including VAT, stock status, a choice of version or size, and an add-to-cart button. A product sold in more than one size or model is one product with options. Under the button you see whether the product can be picked up at Fossháls 1, plus cards about free delivery and the workshop. On a phone a bar at the bottom of the screen also has the add-to-cart button.",
      title: "Vörusíður",
      description:
        "Á vörusíðu eru myndir, verð með vsk., lagerstaða, val á útgáfu eða stærð og hnappur til að setja í körfu. Vara sem fæst í fleiri en einni stærð eða gerð er ein vara með valmöguleikum. Undir hnappinum sérðu hvort hægt er að sækja vöruna á Fossháls 1, auk spjalda um fría afhendingu og verkstæði. Í símanum er líka stika neðst á skjánum með hnappinum „Setja í körfu“.",
    },
    {
      key: "Thruman filters",
      category: "Search",
      en: "Collections can be filtered by availability, price, type, brand, size and what the product fits, and sorted. The header has search with a results page.",
      title: "Síur og leit",
      description:
        "Í söfnunum er hægt að sía eftir framboði, verði, tegund, merki, stærð og því hvað varan passar á, og raða vörunum. Leit er í hausnum og leitarsíða sýnir niðurstöður.",
    },
    {
      key: "Thruman offers",
      category: "Pricing",
      en: "On products on offer, the earlier price is shown crossed out next to the new price.",
      title: "Tilboð",
      description: "Á vörum á tilboði sést fyrra verð yfirstrikað við hlið nýja verðsins.",
    },
    {
      key: "Thruman SEO",
      category: "SEO",
      en: "Every product page comes with an Icelandic title and description and structured product data with price and stock status. The sitemap contains all the products and collections.",
      title: "Leitarvélar",
      description:
        "Hver vörusíða er með íslenskan titil og lýsingu og skipulögð vörugögn með verði og lagerstöðu. Í vefkortinu eru allar vörur og söfn.",
    },
    {
      key: "Thruman theme",
      category: "Design",
      en: "A custom theme built on Shopify Dawn, in black, red and white, with Montserrat type. The shop works on phones, with one column of category tiles and a menu icon.",
      title: "Þema og sími",
      description:
        "Sérsniðið þema byggt á Dawn. Svart, rautt og hvítt, með Montserrat-letri. Verslunin er löguð að símum, með flokkaspjöldin í einum dálki.",
    },
    {
      key: "Thruman contact",
      category: "Contact",
      en: "The contact page has a form, and questions go to thruman@thruman.is. Every page has a newsletter sign-up in the footer.",
      title: "Fyrirspurnir",
      description:
        "Á síðunni Hafa samband er eyðublað fyrir fyrirspurnir, sem fara á thruman@thruman.is. Neðst á hverri síðu er skráning á póstlista.",
    },
    {
      key: "Thruman domain",
      category: "Domain",
      en: "The domain thruman.is runs through Cloudflare, and þruman.is forwards to thruman.is.",
      title: "Lén",
      description: "Lénið thruman.is er tengt gegnum Cloudflare og þruman.is vísar á thruman.is.",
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
  shopTo: "Þruman er vefverslun á Shopify sem við smíðuðum. Draumabílar er bílasíða, ekki netverslun.",
};


function siteObject() {
  return `{id:${t(ID)},name:${t(P.name)},domain:${t(P.domain)},url:${t(P.url)},status:\`live\`,category:\`E-commerce\`,description:\`Icelandic Shopify webshop for electric dirt bikes, parts, tyres, riding gear and car accessories. Custom theme in black and red, Icelandic product pages, mobile friendly.\`,keywords:[\`webshop\`,\`shopify\`,\`electric bikes\`,\`thruman\`],palette:[\`#E8202A\`,\`#0A0B0F\`,\`#FFFFFF\`],colors:[${P.colors.map(t).join(",")}],fonts:[${P.fonts.map(t).join(",")}],stack:[${P.stack.map(t).join(",")}],integrations:[${P.integrations.map((i) => `{title:${t(i.key)},category:${t(i.category)},description:${t(i.en)}}`).join(",")}]}`;
}

function crObject() {
  return `${ID}:{category:${t(P.category)},summary:${t(P.summary)},intro:${t(P.intro)},goal:${t(P.goal)},builtLead:\`Þetta er á síðunni.\`,case:{need:${t(P.need)},did:${t(P.did)},now:${t(P.now)}}}`;
}

function shotsObject() {
  const shotObj = (x, device) => `{src:${t(x.src)},label:${t(x.enLabel)},device:\`${device}\`,width:${x.width},height:${x.height}}`;
  return `${ID}:{shots:[${[shotObj(IMG.hero, "desktop"), shotObj(IMG.categories, "desktop"), shotObj(IMG.product, "desktop"), shotObj(IMG.mobileHome, "mobile"), shotObj(IMG.mobileProduct, "mobile")].join(",")}]}`;
}

function objectEnd(js, open) {
  let depth = 0;
  let q = null;
  for (let i = open; i < js.length; i++) {
    const c = js[i];
    if (q) {
      if (c === "\\") i++;
      else if (c === q) q = null;
      continue;
    }
    if (c === "`" || c === '"' || c === "'") q = c;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return i + 1;
  }
  throw new Error("Fann ekki enda á hlut");
}

function replaceObject(js, needle, braceOffset, text, label) {
  const at = js.indexOf(needle);
  if (at < 0) throw new Error(`Fann ekki: ${label}`);
  let open = at + braceOffset;
  if (js[open] !== "{") {
    // The post-build rewrite may have put `alt:` first, so the needle can point inside the object.
    const objStart = at + braceOffset - "`category:`".length;
    if (braceOffset > 0 && js.slice(objStart, objStart + 6) === "{alt:`") open = objStart;
  }
  if (js[open] !== "{") throw new Error(`Rangur upphafspunktur: ${label}`);
  const end = objectEnd(js, open);
  return js.slice(0, at) + text + js.slice(end);
}

function refreshBundle(js) {
  const siteNeedle = `{id:${t(ID)},name:`;
  js = replaceObject(js, siteNeedle, 0, siteObject(), "thruman site");
  const crNeedle = js.includes(`${ID}:{category:`) ? `${ID}:{category:` : `${ID}:{alt:`;
  js = replaceObject(js, crNeedle, `${ID}:`.length, crObject(), "thruman cr");
  js = replaceObject(js, `${ID}:{shots:`, `${ID}:`.length, shotsObject(), "thruman shots");
  const keys = P.integrations.map((i) => i.key);
  for (const k of keys) {
    const needle = `${JSON.stringify(k)}:{title:`;
    let at;
    while ((at = js.indexOf(needle)) >= 0) {
      const open = at + needle.length - "{title:".length;
      let end = objectEnd(js, open);
      if (js[end] === ",") end++;
      js = js.slice(0, at) + js.slice(end);
    }
  }
  const dr = P.integrations.map((i) => `${JSON.stringify(i.key)}:{title:${t(i.title)},description:${t(i.description)}}`).join(",");
  const anchor = '"Service pages":{title:`Þjónustusíður`';
  if (!js.includes(anchor)) throw new Error("Fann ekki Service pages í dr");
  js = js.replace(anchor, () => `${dr},${anchor}`);
  return js;
}

function patchBundle(js) {
  const siteObj = `{id:${t(ID)},name:${t(P.name)},domain:${t(P.domain)},url:${t(P.url)},status:\`live\`,category:\`E-commerce\`,description:\`Icelandic Shopify webshop for electric dirt bikes, parts, tyres, riding gear and car accessories. Custom theme in black and red, Icelandic product pages, mobile friendly.\`,keywords:[\`webshop\`,\`shopify\`,\`electric bikes\`,\`thruman\`],palette:[\`#E8202A\`,\`#0A0B0F\`,\`#FFFFFF\`],colors:[${P.colors.map(t).join(",")}],fonts:[${P.fonts.map(t).join(",")}],stack:[${P.stack.map(t).join(",")}],integrations:[${P.integrations.map((i) => `{title:${t(i.key)},category:${t(i.category)},description:${t(i.en)}}`).join(",")}]}`;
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
    /,thruman:\{(?:alt:`[^`]*`,)?category:`/.test(js) ? js.match(/,thruman:\{(?:alt:`[^`]*`,)?category:`/)[0] : `${ID}:{category:`,
  );

  const shotObj = (x, device) => `{src:${t(x.src)},label:${t(x.enLabel)},device:\`${device}\`,width:${x.width},height:${x.height}}`;
  const shots = `${ID}:{shots:[${[shotObj(IMG.hero, "desktop"), shotObj(IMG.categories, "desktop"), shotObj(IMG.product, "desktop"), shotObj(IMG.mobileHome, "mobile"), shotObj(IMG.mobileProduct, "mobile")].join(",")}]}`;
  js = mustReplace(js, "]},jarnverk:{logo:`/assets/logo-Cw7Hhn3I.svg`", `]},${shots},jarnverk:{logo:\`/assets/logo-Cw7Hhn3I.svg\``, "screenshots", `${ID}:{shots:`);

  js = mustReplace(js, "pr={Home:`Forsíða`,Inventory:`Bílar`,Services:`Þjónusta`}", "pr={Home:`Forsíða`,Inventory:`Bílar`,Services:`Þjónusta`,Categories:`Flokkar`,Product:`Vörusíða`,Brand:`Merki`}", "shot labels", "Brand:`Merki`,\"Christmas look\"");
  js = mustReplace(js, "Brand:`Merki`}", "Brand:`Merki`,\"Christmas look\":`Jólaútlit`}", "christmas shot label");

  const dr = P.integrations.map((i) => `${JSON.stringify(i.key)}:{title:${t(i.title)},description:${t(i.description)}}`).join(",");
  js = mustReplace(js, '"Service pages":{title:`Þjónustusíður`', `${dr},"Service pages":{title:\`Þjónustusíður\``, "integration text", '"Thruman homepage":');

  // Project lists on the service pages.
  js = mustReplace(js, COPY.shopFrom, COPY.shopTo, "vefverslun lede", "Þruman er vefverslun á Shopify sem við smíðuðum.");

  // Related links.
  js = mustReplace(
    js,
    "{href:`/verkefni/kjarnaverk/`,label:`Kjarnaverk`}]},{path:`/vefverslun/`",
    "{href:`/verkefni/kjarnaverk/`,label:`Kjarnaverk`},{href:`/verkefni/thruman/`,label:`Þruman`}]},{path:`/vefverslun/`",
    "vefsidugerd links",
    ["label:`Þruman`}]},{path:`/vefverslun/`", "label:`Járnverk`}]},{path:`/vefverslun/`"],
  );
  js = mustReplace(
    js,
    "{href:`/verkefni/kjarnaverk/`,label:`Kjarnaverk`}]},{path:`/bokunarkerfi-og-crm/`",
    "{href:`/verkefni/kjarnaverk/`,label:`Kjarnaverk`},{href:`/verkefni/thruman/`,label:`Þruman`}]},{path:`/bokunarkerfi-og-crm/`",
    "reykjavik links",
    ["label:`Þruman`}]},{path:`/bokunarkerfi-og-crm/`", "label:`Járnverk`}]},{path:`/bokunarkerfi-og-crm/`"],
  );
  js = mustReplace(
    js,
    "{href:`/vefsidugerd-reykjavik/`,label:`Wobo í Reykjavík`}]},{path:`/vefsidugerd-reykjavik/`",
    "{href:`/vefsidugerd-reykjavik/`,label:`Wobo í Reykjavík`},{href:`/verkefni/thruman/`,label:`Þruman`}]},{path:`/vefsidugerd-reykjavik/`",
    "vefverslun links",
    ["label:`Þruman`}]},{path:`/vefsidugerd-reykjavik/`", "label:`Járnverk`}]},{path:`/vefsidugerd-reykjavik/`"],
  );
  if (js.includes(`{id:${t(ID)},name:`)) js = refreshBundle(js);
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
    '{"@type":"CreativeWork","name":"Járnverk","url":"https://wobo.is/verkefni/jarnverk/"}]',
  );
  write(home, h);

  // Related links + paragraphs.
  const relK = '<li><a href="/verkefni/kjarnaverk/" data-discover="true">Kjarnaverk</a></li></ul></nav>';
  const relT = `<li><a href="/verkefni/kjarnaverk/" data-discover="true">Kjarnaverk</a></li>${related("Þruman")}</ul></nav>`;
  const vef = path.join(root, "vefsidugerd", "index.html");
  let v = read(vef);
  if (!v.includes('/verkefni/jarnverk/" data-discover="true">Járnverk</a></li></ul></nav>')) v = mustReplace(v, relK, relT, "vef html related");
  write(vef, v);

  const rvk = path.join(root, "vefsidugerd-reykjavik", "index.html");
  let r = read(rvk);
  if (!r.includes('/verkefni/jarnverk/" data-discover="true">Járnverk</a></li></ul></nav>')) r = mustReplace(r, relK, relT, "rvk html related");
  write(rvk, r);

  const shop = path.join(root, "vefverslun", "index.html");
  let s = read(shop);
  s = mustReplace(s, COPY.shopFrom, COPY.shopTo, "vefverslun html lede", "Þruman er vefverslun á Shopify sem við smíðuðum.");
  if (!s.includes('/verkefni/jarnverk/" data-discover="true">Járnverk</a></li></ul></nav>')) s = mustReplace(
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
  const title = `${P.name} | Verkefni – Wobo`;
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
  const fig = (s, label, loc) =>
    `<figure><img width="${s.width}" height="${s.height}" loading="lazy" decoding="async" alt="${P.name}, ${label}, ${loc}" src="${s.src}"><figcaption class="meta">${label}</figcaption></figure>`;
  const swatches = P.colors.map((c) => `<li><span class="swatch" style="background: ${hexRgb(c)};"></span><span class="meta">${c}</span></li>`).join("");
  const stack = P.stack.map((s) => `<li>${esc(P.stackIs[s] ?? s)}</li>`).join("");
  const main = `<main id="efni" tabindex="-1"><article class="project-page"><nav class="crumbs" aria-label="Brauðmolaslóð"><ol><li><a href="/" data-discover="true">Forsíða</a></li><li><a href="/#verkefni" data-discover="true">Verkefni</a></li><li><span aria-current="page">${P.name}</span></li></ol></nav><img class="project-cover" width="${IMG.hero.width}" height="${IMG.hero.height}" alt="${P.name}, forsíða á tölvuskjá" decoding="async" src="${IMG.hero.src}"><p class="meta">${esc(P.category)}</p><h1>${P.name}</h1><section><h2>Þörfin</h2><p>${esc(P.need)}</p></section><section><h2>Hvað við gerðum</h2><p>${esc(P.did)}</p></section><section><h2>Hvað síðan gerir núna</h2><p>${esc(P.now)}</p><ul class="feature-list">${feature}</ul></section><section><h2>Tölva</h2><div class="shot-grid">${fig(IMG.hero, IMG.hero.label, "tölva")}${fig(IMG.categories, IMG.categories.label, "tölva")}${fig(IMG.product, IMG.product.label, "tölva")}</div></section><section><h2>Farsími</h2><div class="shot-grid phones">${fig(IMG.mobileHome, IMG.mobileHome.label, "farsími")}${fig(IMG.mobileProduct, IMG.mobileProduct.label, "farsími")}</div></section><section><h2>Litir og letur</h2><ul class="swatches">${swatches}</ul><p>Letur: ${P.fonts.join(", ")}</p></section><section><h2>Tækni</h2><ul>${stack}</ul></section><p><a class="button solid" href="${P.url}" target="_blank" rel="noopener noreferrer">Skoða vefsíðuna<span class="sr-only"> (opnast í nýjum flipa)</span></a></p></article></main>`;
  if (!/<main id="efni" tabindex="-1">[\s\S]*?<\/main>/.test(html)) throw new Error("Fann ekki main");
  html = html.replace(/<main id="efni" tabindex="-1">[\s\S]*?<\/main>/, () => main);
  write(path.join(root, "verkefni", ID, "index.html"), html);
}

function patchSitemap() {
  const file = path.join(root, "sitemap.xml");
  let s = read(file);
  const DAY = "2026-12-07";
  if (!s.includes(`${SITE}${URL_PATH}`)) {
    const anchor = `  <url><loc>${SITE}/verkefni/kjarnaverk/</loc>`;
    if (!s.includes(anchor)) throw new Error("Fann ekki kjarnaverk í sitemap");
    const end = s.indexOf("\n", s.indexOf(anchor)) + 1;
    s = s.slice(0, end) + `  <url><loc>${SITE}${URL_PATH}</loc><lastmod>${DAY}</lastmod></url>\n` + s.slice(end);
  }
  // The three project pages and the home page changed today.
  for (const loc of [`${SITE}/`, `${SITE}/verkefni/draumabilar/`, `${SITE}/verkefni/kjarnaverk/`, `${SITE}${URL_PATH}`]) {
    const re = new RegExp(`(<loc>${loc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</loc><lastmod>)[^<]*(</lastmod>)`);
    if (!re.test(s)) throw new Error(`Fann ekki sitemap-færslu: ${loc}`);
    s = s.replace(re, `$1${DAY}$2`);
  }
  write(file, s);
}

function patchLlms() {
  const line = `- [Þruman](${SITE}${URL_PATH}): verkefni sem er sýnt opinberlega. Vefverslun á Shopify.`;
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
