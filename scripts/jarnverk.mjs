/**
 * Adds the Járnverk project (jarnverk.is, Járn verktakar ehf.) to the portfolio, idempotent.
 * Járnverk already exists in the bundle as a hidden project (hidden 24 Nov 2026); this
 * refreshes its data with the current site and unhides it.
 * Also writes /verkefni/jarnverk/, footer link, related links, JSON-LD, sitemap and llms.txt.
 * The home flip card is written by scripts/flipcards.mjs.
 * Run after scripts/thruman.mjs and before scripts/build.mjs.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const SITE = "https://wobo.is";
const ID = "jarnverk";
const URL_PATH = "/verkefni/jarnverk/";
const MARK = "/*WOBO_JARNVERK*/";

const IMG = {
  hero: { src: "/assets/hero-Jarn29.webp", width: 1400, height: 875, label: "Forsíða", enLabel: "Home" },
  services: { src: "/assets/thjonusta-Jarn29.webp", width: 1400, height: 875, label: "Þjónusta", enLabel: "Services" },
  equipment: { src: "/assets/taeki-Jarn29.webp", width: 1400, height: 875, label: "Tækjakostur", enLabel: "Equipment" },
  quote: { src: "/assets/tilbod-Jarn29.webp", width: 1400, height: 875, label: "Beiðni um tilboð", enLabel: "Quote request" },
  mobileHome: { src: "/assets/mobile-Jarn29.webp", width: 390, height: 844, label: "Forsíða", enLabel: "Home" },
  mobileQuote: { src: "/assets/mobile-tilbod-Jarn29.webp", width: 390, height: 844, label: "Beiðni um tilboð", enLabel: "Quote request" },
};

const P = {
  name: "Járnverk",
  domain: "jarnverk.is",
  url: "https://jarnverk.is",
  category: "Vefsíðuhönnun · Vefþróun",
  summary:
    "Vefsíða fyrir Járn verktakar ehf. í Reykjavík. Þar sérðu þjónustuna og tækin og getur beðið um tilboð.",
  intro: "Vefsíða fyrir Járn verktakar ehf.",
  goal: "Þjónustan, tækin og beiðni um tilboð á einum stað.",
  need: "Járn verktakar ehf. er verktakafyrirtæki í Reykjavík sem hefur starfað frá árinu 2014. Aðalverkið er mokstur í kringum lagnir og strengi fyrir veitufyrirtæki, og fyrirtækið sinnir líka jarðvegsþjónustu, yfirborðsfrágangi, húsgrunnum, drenlögnum, mokstri fyrir palla og snjóþjónustu.",
  did: "Við hönnuðum og smíðuðum vefsíðuna fyrir Járn verktaka. Hún er dökk með gulum áherslulitum, merki fyrirtækisins og ljósmyndum af tækjunum og vinnusvæðinu. Þjónustan, tækjakosturinn og upplýsingar um fyrirtækið eru á sínum síðum, og á síðunni er eyðublað þar sem hægt er að biðja um tilboð.",
  now: "Á forsíðunni sérðu þjónusturnar sjö. Þú getur lesið meira um þjónustuna og tækin, kynnt þér fyrirtækið og sent beiðni um tilboð.",
  colors: ["#111416", "#1D2125", "#F5DF23", "#F4F4F4"],
  fonts: ["Barlow Condensed", "Barlow"],
  stack: ["Custom HTML, CSS, and JavaScript", "Cloudflare"],
  stackIs: { "Custom HTML, CSS, and JavaScript": "HTML, CSS og JavaScript", Cloudflare: "Cloudflare" },
  integrations: [
    {
      key: "Jarnverk homepage",
      category: "Homepage",
      en: "The homepage opens with a large photo and the heading “Jarðvinna og lagnaþjónusta í jörðu.” Below it, seven service cards link to the services page.",
      title: "Forsíða",
      description:
        "Efst er stór mynd með fyrirsögninni „Jarðvinna og lagnaþjónusta í jörðu.“ Fyrir neðan eru sjö þjónustuspjöld sem tengja á þjónustusíðuna.",
    },
    {
      key: "Jarnverk services",
      category: "Services",
      en: "The services page shows the seven services as cards: underground utility work, earthworks, surface finishing, house foundations, drainage, excavation for decks, and snow service. Below them are frequently asked questions.",
      title: "Þjónusta",
      description:
        "Á þjónustusíðunni eru þjónusturnar sjö á spjöldum: lagnaþjónusta í jörðu, jarðvegsþjónusta, yfirborðsfrágangur, húsgrunnar, drenlagnir, mokstur fyrir palla og snjóþjónusta. Fyrir neðan eru algengar spurningar.",
    },
    {
      key: "Jarnverk equipment",
      category: "Equipment",
      en: "The equipment page lists the machines: trucks, hook-lift trucks, wheeled excavators, tracked excavators, mini excavators and motorised wheelbarrows, with photos.",
      title: "Tækjakostur",
      description:
        "Á síðunni Tækjakostur eru tækin talin upp: vörubílar, krókheysisbílar, hjólavélar, beltavélar, minigröfur og vélhjólbörur. Þar eru líka myndir af tækjunum.",
    },
    {
      key: "Jarnverk about",
      category: "About",
      en: "The about page tells that the company is in Reykjavík and has operated since 2014, with its address and company ID. A row titled “Við höfum unnið fyrir” shows the logos of Veitur, HS Veitur, Bláa lónið and Ístak.",
      title: "Um okkur",
      description:
        "Á síðunni Um okkur kemur fram að fyrirtækið er í Reykjavík og hefur starfað frá 2014, ásamt heimilisfangi og kennitölu. Þar er líka röðin „Við höfum unnið fyrir“ með merkjum Veitna, HS Veitna, Bláa lónsins og Ístaks.",
    },
    {
      key: "Jarnverk quote",
      category: "Quote",
      en: "The contact page has a quote request form asking for name, company, email, phone, project location, project type, estimated start date and a description. When it is sent, the visitor’s email program opens with the request ready to send to jarnverk@jarnverk.is.",
      title: "Beiðni um tilboð",
      description:
        "Á síðunni Hafa samband er eyðublað þar sem beðið er um nafn, fyrirtæki, netfang, síma, staðsetningu verkefnis, tegund verkefnis, áætlaðan upphafsdag og lýsingu. Þegar þú sendir það opnast tölvupóstforritið þitt með beiðninni tilbúinni á jarnverk@jarnverk.is.",
    },
    {
      key: "Jarnverk phone",
      category: "Mobile",
      en: "On a phone the menu is behind a menu icon, and the “Óska eftir tilboði” button stays at the bottom of the screen.",
      title: "Sími",
      description:
        "Í símanum er valmyndin bak við valmyndartákn og hnappurinn „Óska eftir tilboði“ er fastur neðst á skjánum.",
    },
  ],
};
const DESK = [IMG.hero, IMG.services, IMG.equipment, IMG.quote];
const MOB = [IMG.mobileHome, IMG.mobileQuote];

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


const BT = String.fromCharCode(96);

function siteObject() {
  return (
    "{id:" + t(ID) + ",name:" + t(P.name) + ",domain:" + t(P.domain) + ",url:" + t(P.url) +
    ",status:" + BT + "live" + BT + ",category:" + BT + "Steel" + BT + ",description:" + BT + "Website for Járn verktakar ehf., an earthworks and underground utility contractor in Reykjavík. Services, equipment, company information and a quote request form." + BT +
    ",keywords:[" + BT + "construction" + BT + "," + BT + "steel" + BT + "," + BT + "iron" + BT + "," + BT + "jarnverk" + BT + "," + BT + "metal" + BT + "],palette:[" + BT + "#F5DF23" + BT + "," + BT + "#1D2125" + BT + "," + BT + "#111416" + BT + "],colors:[" +
    P.colors.map(t).join(",") + "],fonts:[" + P.fonts.map(t).join(",") + "],motif:" + BT + "beam" + BT + ",stack:[" + P.stack.map(t).join(",") +
    "],integrations:[" + P.integrations.map((i) => "{title:" + t(i.key) + ",category:" + t(i.category) + ",description:" + t(i.en) + "}").join(",") + "]}"
  );
}
function crObject() {
  return (
    ID + ":{category:" + t(P.category) + ",summary:" + t(P.summary) + ",intro:" + t(P.intro) + ",goal:" + t(P.goal) +
    ",builtLead:" + BT + "Þetta er á síðunni." + BT + ",case:{need:" + t(P.need) + ",did:" + t(P.did) + ",now:" + t(P.now) + "}}"
  );
}
function shotsObject() {
  const shotObj = (x, device) => "{src:" + t(x.src) + ",label:" + t(x.enLabel) + ",device:" + BT + device + BT + ",width:" + x.width + ",height:" + x.height + "}";
  return ID + ":{shots:[" + [...DESK.map((x) => shotObj(x, "desktop")), ...MOB.map((x) => shotObj(x, "mobile"))].join(",") + "]}";
}

function patchBundle(js) {
  // Site data: replace the hidden Járnverk object (drops hidden:!0).
  {
    const at = js.indexOf("{id:" + BT + "jarnverk" + BT + ",name:");
    if (at < 0) throw new Error("Fann ekki jarnverk í sites");
    js = js.slice(0, at) + siteObject() + js.slice(objectEnd(js, at));
  }
  // Order: Járnverk last among the visible projects.
  js = mustReplace(
    js,
    "or=[" + BT + "jarnverk" + BT + "," + BT + "draumabilar" + BT + "," + BT + "kjarnaverk" + BT + "," + BT + "thruman" + BT + "," + BT + "dreamcars" + BT + "," + BT + "s9" + BT + "," + BT + "younes" + BT + "]",
    "or=[" + BT + "draumabilar" + BT + "," + BT + "kjarnaverk" + BT + "," + BT + "thruman" + BT + "," + BT + "dreamcars" + BT + "," + BT + "s9" + BT + "," + BT + "younes" + BT + "," + BT + "jarnverk" + BT + "]",
    "order",
  );
  // Icelandic case copy.
  {
    let start = js.indexOf(",jarnverk:{category:");
    if (start < 0) start = js.indexOf(",jarnverk:{alt:");
    if (start < 0) throw new Error("Fann ekki jarnverk case copy");
    const open = start + ",jarnverk:".length;
    js = js.slice(0, start + 1) + crObject() + js.slice(objectEnd(js, open));
  }
  // Screenshots.
  {
    const at = js.indexOf("jarnverk:{logo:");
    if (at < 0) throw new Error("Fann ekki jarnverk shots");
    const objEnd = objectEnd(js, at);
    const shotsAt = js.indexOf("shots:[", at);
    if (shotsAt < 0 || shotsAt > objEnd) throw new Error("Fann ekki shots");
    const arrOpen = js.indexOf("[", shotsAt);
    let depth = 0;
    let end = -1;
    for (let i = arrOpen; i < js.length; i++) {
      if (js[i] === "[") depth++;
      else if (js[i] === "]" && --depth === 0) { end = i; break; }
    }
    const inner = shotsObject().slice((ID + ":{shots:[").length, -2);
    js = js.slice(0, arrOpen + 1) + inner + js.slice(end);
  }
  // Shot labels.
  if (!js.includes('"Quote request":' + BT + "Beiðni um tilboð" + BT)) {
    js = mustReplace(js, "Services:" + BT + "Þjónusta" + BT + ",Categories:", "Services:" + BT + "Þjónusta" + BT + ',"Quote request":' + BT + "Beiðni um tilboð" + BT + ',"Equipment":' + BT + "Tækjakostur" + BT + ",Categories:", "shot labels");
  }
  // Integration texts (Icelandic), keyed by the English title.
  const dr = P.integrations.map((i) => JSON.stringify(i.key) + ":{title:" + t(i.title) + ",description:" + t(i.description) + "}").join(",");
  if (!js.includes('"Jarnverk homepage":')) {
    js = mustReplace(js, '"Service pages":{title:' + BT + "Þjónustusíður" + BT, dr + ',"Service pages":{title:' + BT + "Þjónustusíður" + BT, "integration text");
  }
  // Related links in the client router data.
  const JV = ",{href:" + BT + "/verkefni/jarnverk/" + BT + ",label:" + BT + "Járnverk" + BT + "}";
  for (const next of ["/vefverslun/", "/bokunarkerfi-og-crm/", "/vefsidugerd-reykjavik/"]) {
    const TH = "{href:" + BT + "/verkefni/thruman/" + BT + ",label:" + BT + "Þruman" + BT + "}]},{path:" + BT + next + BT;
    const TH2 = "{href:" + BT + "/verkefni/thruman/" + BT + ",label:" + BT + "Þruman" + BT + "}" + JV + "]},{path:" + BT + next + BT;
    js = mustReplace(js, TH, TH2, "related links " + next);
  }
  if (!js.includes(MARK)) js = js.replace("/*WOBO_THRUMAN*/", "/*WOBO_THRUMAN*/" + MARK);
  return js;
}

const related = (label) => '<li><a href="/verkefni/jarnverk/" data-discover="true">' + label + "</a></li>";
const T_LI = '<li><a href="/verkefni/thruman/" data-discover="true">Þruman</a></li>';

function patchPages() {
  const footFrom = T_LI + '</ul></div><div><p class="meta">Samband</p>';
  const footTo = T_LI + related("Járnverk") + '</ul></div><div><p class="meta">Samband</p>';
  for (const file of walkHtml()) {
    const html = read(file);
    if (html.includes(footTo) || !html.includes(footFrom)) continue;
    write(file, html.split(footFrom).join(footTo));
  }
  const home = path.join(root, "index.html");
  let h = read(home);
  h = mustReplace(
    h,
    '{"@type":"CreativeWork","name":"Þruman","url":"https://wobo.is/verkefni/thruman/"}]',
    '{"@type":"CreativeWork","name":"Þruman","url":"https://wobo.is/verkefni/thruman/"},{"@type":"CreativeWork","name":"Járnverk","url":"https://wobo.is/verkefni/jarnverk/"}]',
    "home json-ld",
  );
  write(home, h);

  const relFrom = T_LI + "</ul></nav>";
  const relTo = T_LI + related("Járnverk") + "</ul></nav>";
  for (const dir of ["vefsidugerd", "vefsidugerd-reykjavik", "vefverslun"]) {
    const f = path.join(root, dir, "index.html");
    let s = read(f);
    s = mustReplace(s, relFrom, relTo, dir + " related");
    write(f, s);
  }
}

function writeProjectPage() {
  let html = read(path.join(root, "verkefni", "draumabilar", "index.html"));
  const title = P.name + " | Verkefni – Wobo";
  const url = SITE + URL_PATH;
  const set = (re, val) => {
    if (!re.test(html)) throw new Error("Fann ekki: " + re);
    html = html.replace(re, () => val);
  };
  set(/<title>[^<]*<\/title>/, "<title>" + esc(title) + "</title>");
  set(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + escAttr(P.summary) + '">');
  set(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + escAttr(title) + '">');
  set(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + escAttr(P.summary) + '">');
  set(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + url + '">');
  set(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + url + '">');
  set(/<link rel="alternate" hreflang="is" href="[^"]*">/, '<link rel="alternate" hreflang="is" href="' + url + '">');
  set(/<meta name="twitter:title" content="[^"]*">/, '<meta name="twitter:title" content="' + escAttr(title) + '">');
  set(/<meta name="twitter:description" content="[^"]*">/, '<meta name="twitter:description" content="' + escAttr(P.summary) + '">');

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
  html = html.replace(/<script id="jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script id="jsonld" type="application/ld+json">' + json + "<\/script>");

  const feature = P.integrations.map((i) => "<li><h3>" + esc(i.title) + "</h3><p>" + esc(i.description) + "</p></li>").join("");
  const fig = (s, dev) =>
    '<figure><img width="' + s.width + '" height="' + s.height + '" loading="lazy" decoding="async" alt="' + P.name + ", " + s.label + ", " + dev + '" src="' + s.src + '"><figcaption class="meta">' + s.label + "</figcaption></figure>";
  const swatches = P.colors.map((c) => '<li><span class="swatch" style="background: ' + hexRgb(c) + ';"></span><span class="meta">' + c + "</span></li>").join("");
  const stack = P.stack.map((s) => "<li>" + esc(P.stackIs[s] ?? s) + "</li>").join("");
  const main =
    '<main id="efni" tabindex="-1"><article class="project-page"><nav class="crumbs" aria-label="Brauðmolaslóð"><ol><li><a href="/" data-discover="true">Forsíða</a></li><li><a href="/#verkefni" data-discover="true">Verkefni</a></li><li><span aria-current="page">' + P.name + "</span></li></ol></nav>" +
    '<img class="project-cover" width="' + IMG.hero.width + '" height="' + IMG.hero.height + '" alt="' + P.name + ', forsíða á tölvuskjá" decoding="async" src="' + IMG.hero.src + '">' +
    '<p class="meta">' + esc(P.category) + "</p><h1>" + P.name + "</h1>" +
    "<section><h2>Þörfin</h2><p>" + esc(P.need) + "</p></section>" +
    "<section><h2>Hvað við gerðum</h2><p>" + esc(P.did) + "</p></section>" +
    "<section><h2>Hvað síðan gerir núna</h2><p>" + esc(P.now) + '</p><ul class="feature-list">' + feature + "</ul></section>" +
    '<section><h2>Tölva</h2><div class="shot-grid">' + DESK.map((s) => fig(s, "tölva")).join("") + "</div></section>" +
    '<section><h2>Farsími</h2><div class="shot-grid phones">' + MOB.map((s) => fig(s, "farsími")).join("") + "</div></section>" +
    '<section><h2>Litir og letur</h2><ul class="swatches">' + swatches + "</ul><p>Letur: " + P.fonts.join(", ") + "</p></section>" +
    "<section><h2>Tækni</h2><ul>" + stack + "</ul></section>" +
    '<p><a class="button solid" href="' + P.url + '" target="_blank" rel="noopener noreferrer">Skoða vefsíðuna<span class="sr-only"> (opnast í nýjum flipa)</span></a></p></article></main>';
  if (!/<main id="efni" tabindex="-1">[\s\S]*?<\/main>/.test(html)) throw new Error("Fann ekki main");
  html = html.replace(/<main id="efni" tabindex="-1">[\s\S]*?<\/main>/, () => main);
  write(path.join(root, "verkefni", ID, "index.html"), html);
}

function patchSitemap() {
  const file = path.join(root, "sitemap.xml");
  let s = read(file);
  const DAY = "2026-12-13";
  if (!s.includes(SITE + URL_PATH)) {
    const anchor = "  <url><loc>" + SITE + "/verkefni/thruman/</loc>";
    if (!s.includes(anchor)) throw new Error("Fann ekki thruman í sitemap");
    const end = s.indexOf("\n", s.indexOf(anchor)) + 1;
    s = s.slice(0, end) + "  <url><loc>" + SITE + URL_PATH + "</loc><lastmod>" + DAY + "</lastmod></url>\n" + s.slice(end);
  }
  const re = /(<loc>https:\/\/wobo\.is\/<\/loc><lastmod>)[^<]*(<\/lastmod>)/;
  if (re.test(s)) s = s.replace(re, "$1" + DAY + "$2");
  write(file, s);
}

function patchLlms() {
  const line = "- [Járnverk](" + SITE + URL_PATH + "): verkefni sem er sýnt opinberlega. Vefsíða verktakafyrirtækis.";
  const anchor = "- [Þruman](https://wobo.is/verkefni/thruman/): verkefni sem er sýnt opinberlega. Vefverslun á Shopify.";
  for (const f of ["llms.txt", path.join("scripts", "blog.mjs")]) {
    const file = path.join(root, f);
    if (!fs.existsSync(file)) continue;
    const s = read(file);
    if (s.includes(line)) continue;
    if (!s.includes(anchor)) throw new Error("Fann ekki Þrumu í " + f);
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
  console.log("Jarnverk: " + URL_PATH + " skrifuð. Bundle: /assets/" + jsName);
}

main();
