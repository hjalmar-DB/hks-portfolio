/**
 * Fréttir (news) for wobo.is: /frettir/ and /frettir/<slug>/.
 * Posts live in content/frettir/*.md (same frontmatter as the blog, plus the optional
 * keys site, siteLabel, project, projectLabel, dateSource). draft: true is not published.
 *
 *   node scripts/frettir.mjs        before build.mjs: pages, bundle runtime + routes, nav, footer, sitemap
 *   node scripts/frettir.mjs llms   after build.mjs: adds Fréttir to llms.txt (build.mjs rewrites that file)
 *
 * Idempotent: running it again leaves the same output.
 */
import fs from "node:fs";
import path from "node:path";
import {
  SITE,
  absUrl,
  escapeHtml,
  formatDate,
  parseFrontmatter,
  renderMarkdown,
  validatePost,
} from "./blog.mjs";

const root = process.cwd();
const contentDir = path.join(root, "content", "frettir");
const mode = process.argv[2] || "build";

const NEWS_CSS = [
  ".news-timeline{list-style:none;margin:2.4rem 0 0;padding:0;display:block;max-width:58rem}",
  ".news-entry{position:relative}",
  ".news-entry>a{display:grid;grid-template-columns:8.5rem 2.4rem minmax(0,1fr);column-gap:0;align-items:start;text-decoration:none;color:inherit;padding:0 0 2.6rem}",
  ".news-entry:last-child>a{padding-bottom:.6rem}",
  ".news-date{display:flex;flex-direction:column;gap:.15rem;padding-top:.05rem;padding-right:1rem;font-family:var(--mono);color:var(--ink)}",
  ".news-date time{display:flex;flex-direction:column;gap:.3rem}",
  ".news-date-day{font-size:2.3rem;line-height:1;letter-spacing:-.04em;font-weight:500}",
  ".news-date-my{font-size:.74rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}",
  ".news-rail{position:relative;align-self:stretch}",
  ".news-rail::before{content:\"\";position:absolute;left:50%;top:0;bottom:0;width:1px;background:var(--line);transform:translateX(-50%)}",
  ".news-entry:first-child .news-rail::before{top:.55rem}",
  ".news-entry:last-child .news-rail::before{bottom:auto;height:.55rem}",
  ".news-entry:only-child .news-rail::before{display:none}",
  ".news-rail::after{content:\"\";position:absolute;left:50%;top:.5rem;width:11px;height:11px;border-radius:50%;background:var(--accent);transform:translateX(-50%);box-shadow:0 0 0 5px var(--bg)}",
  ".news-content{display:grid;grid-template-columns:minmax(0,1fr) 11rem;column-gap:1.6rem;align-items:start;padding-left:1.3rem}",
  ".news-text{display:grid;gap:.45rem;min-width:0}",
  ".news-timeline h2,.news-entry h2{margin:0;font-family:inherit;font-size:clamp(1.3rem,2.1vw,1.7rem);font-weight:500;line-height:1.15;letter-spacing:-.03em;text-transform:none;color:var(--ink);transition:color .15s}",
  ".news-entry>a:hover h2,.news-entry>a:focus-visible h2{color:var(--accent)}",
  ".news-desc{margin:0;color:var(--muted);max-width:36rem}",
  ".news-more{font-family:var(--mono);font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--ink);margin-top:.25rem}",
  ".news-thumb{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;object-position:top center;border:1px solid var(--line);border-radius:10px}",
  ".news-links{margin:2rem 0 0}",
  ".news-links .meta{margin:0 0 .6rem}",
  ".news-links .hero-actions{margin-top:.4rem}",
  ".news-post .blog-cover{aspect-ratio:16/10;object-fit:cover;object-position:top center}",
  "@media (max-width:720px){",
  ".news-timeline{margin-top:1.8rem}",
  ".news-entry>a{grid-template-columns:1.5rem minmax(0,1fr);padding-bottom:2.2rem}",
  ".news-date{grid-column:2;flex-direction:row;align-items:baseline;gap:.5rem;padding:0 0 .55rem 1rem}",
  ".news-date time{flex-direction:row;align-items:baseline;gap:.5rem}",
  ".news-date-day{font-size:1.35rem}",
  ".news-content{grid-column:2;grid-template-columns:minmax(0,1fr) 5.6rem;column-gap:.9rem;padding-left:1rem}",
  ".news-thumb{border-radius:8px}",
  ".news-timeline h2,.news-entry h2{font-size:1.22rem}",
  ".news-desc{font-size:.95rem}",
  "}",
].join("\n");

const CSS_START = "/*WOBO_FRETTIR_CSS_START*/";
const CSS_END = "/*WOBO_FRETTIR_CSS_END*/";
const JS_START = "/*WOBO_FRETTIR_START*/";
const JS_END = "/*WOBO_FRETTIR_END*/";
const ROUTES_START = "/*WOBO_FRETTIR_ROUTES*/";
const ROUTES_END = "/*WOBO_FRETTIR_ROUTES_END*/";
const BT = String.fromCharCode(96);
const bt = (s) => s.split("§").join(BT);

const read = (file) => fs.readFileSync(file, "utf8");
function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file) && read(file) === text) return;
  fs.writeFileSync(file, text);
}
const attr = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function loadPosts() {
  if (!fs.existsSync(contentDir)) return [];
  const posts = [];
  for (const name of fs.readdirSync(contentDir).filter((n) => n.endsWith(".md")).sort()) {
    const { data, body } = parseFrontmatter(read(path.join(contentDir, name)), name);
    validatePost(data, name);
    if (data.draft === true) continue;
    for (const key of ["site", "project"]) {
      if (data[key] && !/^(https:\/\/|\/)/.test(data[key])) throw new Error(name + ": " + key + " þarf að byrja á https:// eða /");
    }
    if (data.site && !data.siteLabel) throw new Error(name + ": site þarf siteLabel");
    if (data.project && !data.projectLabel) throw new Error(name + ": project þarf projectLabel");
    posts.push({ file: name, ...data, tags: data.tags || [], updated: data.updated || data.date, body });
  }
  const seen = new Set();
  for (const p of posts) {
    if (seen.has(p.slug)) throw new Error("Tvítekið slug í fréttum: " + p.slug);
    seen.add(p.slug);
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

function crumbsHtml(items) {
  const lis = items
    .map((item, i) =>
      i === items.length - 1
        ? '<li><span aria-current="page">' + escapeHtml(item.name) + "</span></li>"
        : '<li><a href="' + escapeHtml(item.href) + '">' + escapeHtml(item.name) + "</a></li>",
    )
    .join("");
  return '<nav class="crumbs" aria-label="Brauðmolaslóð"><ol>' + lis + "</ol></nav>";
}

function businessNode() {
  return {
    "@type": ["ProfessionalService", "LocalBusiness"],
    name: "Wobo",
    url: SITE + "/",
    email: "wobo@wobo.is",
    logo: SITE + "/logo.png",
    image: SITE + "/og.png",
    areaServed: { "@type": "Country", name: "Iceland" },
    address: { "@type": "PostalAddress", addressLocality: "Reykjavík", addressCountry: "IS" },
  };
}
const graph = (nodes) => ({ "@context": "https://schema.org", "@graph": [businessNode(), ...nodes] });
const breadcrumbNode = (items) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: absUrl(item.href) })),
});

const readingLabel = (m) => m + " mín. lestur";
const imageUrl = (post) => (post.cover ? (post.cover.startsWith("http") ? post.cover : SITE + post.cover) : SITE + "/og.png");
const dims = (p) => (p.coverWidth ? ' width="' + escapeHtml(p.coverWidth) + '"' : "") + (p.coverHeight ? ' height="' + escapeHtml(p.coverHeight) + '"' : "");

function preparePost(raw, all) {
  const rendered = renderMarkdown(raw.body);
  const post = {
    ...raw,
    path: "/frettir/" + raw.slug + "/",
    titleTag: raw.title + " | Wobo fréttir",
    bodyHtml: rendered.html,
    readingMinutes: rendered.readingMinutes,
    image: imageUrl(raw),
    imageAlt: raw.coverAlt || "Wobo",
  };
  const related = all.filter((o) => o.slug !== raw.slug).slice(0, 3);
  const cover = raw.cover
    ? '<img class="blog-cover" src="' + escapeHtml(raw.cover) + '" alt="' + escapeHtml(raw.coverAlt) + '"' + dims(raw) + ' decoding="async" fetchpriority="high">'
    : "";
  let links = "";
  if (raw.site || raw.project) {
    const buttons = [];
    if (raw.site) buttons.push('<a class="button solid" href="' + escapeHtml(raw.site) + '" target="_blank" rel="noopener noreferrer">Skoða ' + escapeHtml(raw.siteLabel) + "</a>");
    if (raw.project) buttons.push('<a class="button ghost" href="' + escapeHtml(raw.project) + '">' + escapeHtml(raw.projectLabel) + "</a>");
    links = '<aside class="news-links" aria-label="Tenglar"><p class="meta">Skoðaðu verkið</p><div class="hero-actions">' + buttons.join("") + "</div></aside>";
  }
  const relatedHtml = related.length
    ? '<nav class="related" aria-label="Fleiri fréttir"><h2>Fleiri fréttir</h2><ul>' +
      related.map((o) => '<li><a href="/frettir/' + escapeHtml(o.slug) + '/">' + escapeHtml(o.title) + "</a></li>").join("") +
      "</ul></nav>"
    : "";
  const crumbs = [
    { name: "Forsíða", href: "/" },
    { name: "Fréttir", href: "/frettir/" },
    { name: raw.title, href: post.path },
  ];
  post.html = [
    crumbsHtml(crumbs),
    "<h1>" + escapeHtml(raw.title) + "</h1>",
    '<p class="blog-meta"><time datetime="' + escapeHtml(raw.date) + '">' + escapeHtml(formatDate(raw.date)) + "</time> · " + readingLabel(post.readingMinutes) + " · " + escapeHtml(raw.author) + "</p>",
    cover,
    '<div class="blog-body">' + post.bodyHtml + "</div>",
    links,
    '<aside class="blog-cta"><h2>Vantar þig vef?</h2><p>Segðu okkur hvað þig vantar. Þú færð fast tilboð áður en vinna hefst.</p><a class="button solid" href="/#hafa-samband">Senda fyrirspurn</a></aside>',
    relatedHtml,
  ].join("");
  const article = {
    "@type": "Article",
    headline: raw.title,
    description: raw.description,
    datePublished: raw.date,
    dateModified: raw.updated,
    inLanguage: "is",
    keywords: raw.tags.join(", "),
    articleSection: "Fréttir",
    author: { "@type": "Organization", name: "Wobo", url: SITE + "/" },
    publisher: { "@type": "Organization", name: "Wobo", url: SITE + "/", logo: { "@type": "ImageObject", url: SITE + "/logo.png" } },
    image: post.image,
    url: absUrl(post.path),
    mainEntityOfPage: absUrl(post.path),
  };
  if (raw.site) article.about = { "@type": "WebSite", name: raw.siteLabel, url: raw.site };
  post.jsonld = graph([
    { "@type": "WebPage", name: post.titleTag, url: absUrl(post.path), description: raw.description, inLanguage: "is", isPartOf: { "@type": "WebSite", name: "Wobo", url: SITE + "/" } },
    breadcrumbNode(crumbs),
    article,
  ]);
  return post;
}

function indexData(posts, indexable) {
  const title = "Fréttir | Wobo";
  const description = "Fréttir frá Wobo: nýir vefir, vefverslanir og uppfærslur sem við höfum smíðað fyrir viðskiptavini okkar.";
  const crumbs = [
    { name: "Forsíða", href: "/" },
    { name: "Fréttir", href: "/frettir/" },
  ];
  const MONTHS_TL = ["janúar", "febrúar", "mars", "apríl", "maí", "júní", "júlí", "ágúst", "september", "október", "nóvember", "desember"];
  const cards = posts
    .map((p) => {
      const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.date);
      const img = p.cover
        ? '<img class="news-thumb" src="' + escapeHtml(p.cover) + '" alt=""' + dims(p) + ' loading="lazy" decoding="async">'
        : "";
      return '<li class="news-entry"><a href="' + escapeHtml(p.path) + '">' +
        '<span class="news-date"><time datetime="' + escapeHtml(p.date) + '"><span class="news-date-day">' + Number(dm[3]) + '</span> <span class="news-date-my">' + MONTHS_TL[Number(dm[2]) - 1] + " " + dm[1] + "</span></time></span>" +
        '<span class="news-rail" aria-hidden="true"></span>' +
        '<span class="news-content"><span class="news-text"><h2>' + escapeHtml(p.title) + '</h2><span class="news-desc">' + escapeHtml(p.description) + '</span><span class="news-more">Lesa fréttina</span></span>' + img + "</span>" +
        "</a></li>";
    })
    .join("");
  const html = [
    crumbsHtml(crumbs),
    "<h1>Fréttir</h1>",
    '<p class="lede">Hér segjum við frá því sem Wobo hefur smíðað: nýjum vefjum, vefverslunum og uppfærslum.</p>',
    '<ol class="news-timeline">' + cards + "</ol>",
  ].join("");
  const jsonld = graph([
    { "@type": ["WebPage", "CollectionPage"], name: title, url: SITE + "/frettir/", description, inLanguage: "is", isPartOf: { "@type": "WebSite", name: "Wobo", url: SITE + "/" } },
    breadcrumbNode(crumbs),
    { "@type": "ItemList", itemListElement: posts.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absUrl(p.path), name: p.title })) },
  ]);
  const missingHtml = [
    crumbsHtml([{ name: "Forsíða", href: "/" }, { name: "Fréttir", href: "/frettir/" }, { name: "Fannst ekki", href: "/frettir/" }]),
    "<h1>Fréttin fannst ekki</h1>",
    '<p class="lede">Þessi slóð er ekki til á fréttasíðunni.</p>',
    '<div class="hero-actions"><a class="button solid" href="/frettir/">Fréttir</a><a class="button ghost" href="/">Forsíða</a></div>',
  ].join("");
  return {
    indexTitle: title,
    indexDescription: description,
    indexRobots: indexable ? "index, follow" : "noindex, nofollow",
    indexHtml: html,
    indexJsonld: jsonld,
    missingHtml,
    missingJsonld: graph([{ "@type": "WebPage", name: "Fréttin fannst ekki | Wobo", url: SITE + "/frettir/", description: "Þessi frétt er ekki á wobo.is." }, breadcrumbNode([{ name: "Forsíða", href: "/" }, { name: "Fréttir", href: "/frettir/" }])]),
    missingRobots: indexable ? "noindex, follow" : "noindex, nofollow",
    postRobots: indexable ? "index, follow" : "noindex, nofollow",
  };
}

function detectBundle() {
  const html = read(path.join(root, "index.html"));
  const jsMatch = html.match(/\/assets\/(index-[^"]+\.js)/);
  const cssMatch = html.match(/\/assets\/(index-[^"]+\.css)/);
  if (!jsMatch || !cssMatch) throw new Error("Fann ekki index bundle í index.html");
  return { js: path.join(root, "assets", jsMatch[1]), css: path.join(root, "assets", cssMatch[1]) };
}

function isIndexable(js) {
  if (js.includes(bt("l||§index, follow§")) || js.includes(bt("§robots§,§index, follow§"))) return true;
  if (js.includes(bt("l||§noindex, nofollow§")) || js.includes(bt("§robots§,§noindex, nofollow§"))) return false;
  throw new Error("Fann ekki robots-stillingu í bundle");
}

function patchNavInBundle(js) {
  const blogLink = bt("{href:§/blogg/§,label:§Blogg§}");
  const link = bt("{href:§/frettir/§,label:§Fréttir§}");
  for (const next of ["ar", "or"]) {
    const plain = blogLink + "]," + next + "=";
    const done = blogLink + "," + link + "]," + next + "=";
    if (js.includes(done)) continue;
    if (!js.includes(plain)) throw new Error("Fann ekki valmynd/fót í bundle (" + next + ")");
    js = js.replace(plain, () => done);
  }
  return js;
}

function runtimeBlock(payload) {
  const encoded = encodeURIComponent(JSON.stringify(payload));
  const index = bt("function WoboNewsIndex(){woboMeta({title:WoboNews.indexTitle,description:WoboNews.indexDescription,path:§/frettir/§,robots:WoboNews.indexRobots,jsonld:WoboNews.indexJsonld,ogType:§website§,image:§https://wobo.is/og.png§,imageAlt:§Wobo§});return (0,A.jsx)(§article§,{className:§band page-copy blog-index news-index§,dangerouslySetInnerHTML:{__html:WoboNews.indexHtml}})}");
  const post = bt("function WoboNewsPost(){let {slug:e}=gt();let t=WoboNews.posts.find(n=>n.slug===e);woboMeta(t?{title:t.titleTag,description:t.description,path:t.path,robots:WoboNews.postRobots,jsonld:t.jsonld,ogType:§article§,image:t.image,imageAlt:t.imageAlt}:{title:§Fréttin fannst ekki | Wobo§,description:§Þessi frétt er ekki á wobo.is.§,path:§/frettir/¤{e||§§}/§,robots:WoboNews.missingRobots,jsonld:WoboNews.missingJsonld,ogType:§website§,image:§https://wobo.is/og.png§,imageAlt:§Wobo§});return (0,A.jsx)(§article§,{className:t?§band page-copy blog-post news-post§:§band page-copy§,dangerouslySetInnerHTML:{__html:t?t.html:WoboNews.missingHtml}})}").split("¤").join("$");
  return JS_START + "\nvar WoboNews=JSON.parse(decodeURIComponent(" + JSON.stringify(encoded) + "));\n" + index + "\n" + post + "\n" + JS_END + "\n";
}

function injectRuntime(js, payload) {
  const block = runtimeBlock(payload);
  // The blog payload must stay the first decodeURIComponent(...) payload in the bundle, so the news block goes after it.
  const a = js.indexOf(JS_START);
  const b = js.indexOf(JS_END);
  if (a !== -1 && b !== -1) js = js.slice(0, a) + js.slice(b + JS_END.length);
  else if (a !== -1 || b !== -1) throw new Error("Fréttamerki í bundle eru ójöfn");
  const blogEnd = "/*WOBO_BLOG_END*/";
  const at = js.indexOf(blogEnd);
  if (at === -1) throw new Error("Fann ekki bloggblokk í bundle (build.mjs þarf að hafa keyrt einu sinni)");
  const from = at + blogEnd.length;
  const rest = js.slice(from).replace(/^\n+/, "");
  js = js.slice(0, from) + "\n" + block.trimEnd() + "\n" + rest;
  const routes =
    ROUTES_START +
    bt("(0,A.jsx)(Rt,{path:§/frettir§,element:(0,A.jsx)(WoboNewsIndex,{})}),(0,A.jsx)(Rt,{path:§/frettir/§,element:(0,A.jsx)(WoboNewsIndex,{})}),(0,A.jsx)(Rt,{path:§/frettir/:slug§,element:(0,A.jsx)(WoboNewsPost,{})}),(0,A.jsx)(Rt,{path:§/frettir/:slug/§,element:(0,A.jsx)(WoboNewsPost,{})}),") +
    ROUTES_END;
  const rs = js.indexOf(ROUTES_START);
  const re = js.indexOf(ROUTES_END);
  if (rs !== -1 && re !== -1) js = js.slice(0, rs) + routes + js.slice(re + ROUTES_END.length);
  else {
    const at = js.indexOf("/*WOBO_BLOG_ROUTES*/");
    if (at === -1) throw new Error("Fann ekki bloggleiðir í bundle");
    js = js.slice(0, at) + routes + js.slice(at);
  }
  return js;
}

function patchCss(css) {
  const block = CSS_START + NEWS_CSS + CSS_END;
  const a = css.indexOf(CSS_START);
  const b = css.indexOf(CSS_END);
  if (a !== -1 && b !== -1) return css.slice(0, a) + block + css.slice(b + CSS_END.length);
  return css + block;
}

function walkHtml(dir = root) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "content", ".git", "scripts", "public", "assets"].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkHtml(full));
    else if (e.name.endsWith(".html")) out.push(full);
  }
  return out;
}

function patchHtmlNav(html) {
  const nav = '<a href="/blogg/">Blogg</a></nav>';
  if (html.includes(nav)) html = html.split(nav).join('<a href="/blogg/">Blogg</a><a href="/frettir/">Fréttir</a></nav>');
  const foot = '<li><a href="/blogg/" data-discover="true">Blogg</a></li>';
  const footTo = foot + '<li><a href="/frettir/" data-discover="true">Fréttir</a></li>';
  if (html.includes(foot) && !html.includes(footTo)) html = html.split(foot).join(footTo);
  return html;
}

function setAttr(html, pattern, value) {
  if (!pattern.test(html)) throw new Error("Fann ekki merki: " + pattern);
  return html.replace(pattern, () => value);
}

function newsDocument(shell, page) {
  let html = shell;
  html = setAttr(html, /<title>[^<]*<\/title>/, "<title>" + page.title + "</title>");
  html = setAttr(html, /<meta name="robots" content="[^"]*">/, '<meta name="robots" content="' + page.robots + '">');
  html = setAttr(html, /<meta name="description" content="[^"]*">/, '<meta name="description" content="' + page.description + '">');
  html = setAttr(html, /<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + page.canonical + '">');
  html = setAttr(html, /<link rel="alternate" hreflang="is" href="[^"]*">/, '<link rel="alternate" hreflang="is" href="' + page.canonical + '">');
  html = setAttr(html, /<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + page.title + '">');
  html = setAttr(html, /<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + page.description + '">');
  html = setAttr(html, /<meta property="og:type" content="[^"]*">/, '<meta property="og:type" content="' + page.ogType + '">');
  html = setAttr(html, /<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + page.canonical + '">');
  html = setAttr(html, /<meta property="og:image" content="[^"]*">/, '<meta property="og:image" content="' + page.image + '">');
  html = setAttr(html, /<meta property="og:image:alt" content="[^"]*">/, '<meta property="og:image:alt" content="' + page.imageAlt + '">');
  html = setAttr(html, /<meta name="twitter:image" content="[^"]*">/, '<meta name="twitter:image" content="' + page.image + '">');
  html = setAttr(html, /<meta name="twitter:title" content="[^"]*">/, '<meta name="twitter:title" content="' + page.title + '">');
  html = setAttr(html, /<meta name="twitter:description" content="[^"]*">/, '<meta name="twitter:description" content="' + page.description + '">');
  const json = JSON.stringify(page.jsonld).replace(/</g, "\\u003c");
  html = html.replace(/<script id="jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script id="jsonld" type="application/ld+json">' + json + "<\/script>");
  const main = '<main id="efni" tabindex="-1"><article class="' + page.articleClass + '">' + page.inner + "</article></main>";
  if (!/<main id="efni" tabindex="-1">[\s\S]*?<\/main>/.test(html)) throw new Error("Fann ekki <main> í skel");
  return html.replace(/<main id="efni" tabindex="-1">[\s\S]*?<\/main>/, () => main);
}

function updateSitemap(posts) {
  const file = path.join(root, "sitemap.xml");
  const current = read(file).replace(/\r\n/g, "\n");
  const kept = current.split("\n").filter((line) => !line.includes("/frettir")).join("\n");
  let next = kept;
  if (posts.length) {
    const newest = posts.map((p) => p.updated).sort().pop();
    const urls = ["  <url><loc>" + SITE + "/frettir/</loc><lastmod>" + newest + "</lastmod></url>", ...posts.map((p) => "  <url><loc>" + SITE + "/frettir/" + p.slug + "/</loc><lastmod>" + p.updated + "</lastmod></url>")];
    next = kept.replace("</urlset>", () => urls.join("\n") + "\n</urlset>");
  }
  write(file, next.endsWith("\n") ? next : next + "\n");
}

function llmsPass(posts) {
  const file = path.join(root, "llms.txt");
  let text = read(file);
  text = text.split("\n").filter((l) => !l.includes("/frettir/")).join("\n");
  text = text.replace(/\n## Fréttir\n[\s\S]*?(?=\n## )/, "\n");
  const pageLine = "- [Fréttir](https://wobo.is/frettir/): fréttir af verkefnum Wobo, til dæmis nýjum vefjum og vefverslunum.";
  if (!/- \[Blogg\]\(https:\/\/wobo\.is\/blogg\/\)[^\n]*\n/.test(text)) throw new Error("llms.txt: fann ekki Blogg-línu");
  text = text.replace(/(- \[Blogg\]\(https:\/\/wobo\.is\/blogg\/\)[^\n]*\n)/, (m) => m + pageLine + "\n");
  const lines = posts.map((p) => "- [" + p.title + "](" + absUrl(p.path) + "): " + p.description).join("\n");
  const section = "## Fréttir\n\n" + lines + "\n\n";
  if (!text.includes("## Hvað Wobo gerir ekki")) throw new Error("llms.txt: fann ekki lokakafla");
  text = text.replace("## Hvað Wobo gerir ekki", () => section + "## Hvað Wobo gerir ekki");
  text = text.replace(/\n{3,}/g, "\n\n");
  if (/verð|kostna|kr\./i.test(text)) throw new Error("llms.txt nefnir verð");
  write(file, text);
}

function main() {
  const raw = loadPosts();
  const posts = raw.map((p) => ({ ...p, path: "/frettir/" + p.slug + "/" }));
  if (mode === "llms") {
    llmsPass(posts);
    console.log("Fréttir: llms.txt uppfært (" + posts.length + " fréttir).");
    return;
  }
  const bundle = detectBundle();
  let js = read(bundle.js);
  const indexable = isIndexable(js);
  const prepared = posts.map((p) => preparePost(p, posts));
  const idx = indexData(prepared, indexable);
  const payload = {
    ...idx,
    posts: prepared.map((p) => ({ slug: p.slug, title: p.title, description: p.description, path: p.path, titleTag: p.titleTag, date: p.date, image: p.image, imageAlt: p.imageAlt, html: p.html, jsonld: p.jsonld })),
  };
  js = patchNavInBundle(js);
  js = injectRuntime(js, payload);
  write(bundle.js, js);
  write(bundle.css, patchCss(read(bundle.css)));

  for (const file of walkHtml()) {
    if (file.split(path.sep).includes("frettir")) continue;
    write(file, patchHtmlNav(read(file)));
  }

  const shell = read(path.join(root, "vefsidugerd", "index.html"));
  fs.rmSync(path.join(root, "frettir"), { recursive: true, force: true });
  write(
    path.join(root, "frettir", "index.html"),
    newsDocument(shell, {
      title: attr(idx.indexTitle), description: attr(idx.indexDescription), robots: idx.indexRobots,
      canonical: SITE + "/frettir/", ogType: "website", image: SITE + "/og.png", imageAlt: "Wobo",
      jsonld: idx.indexJsonld, articleClass: "band page-copy blog-index news-index", inner: idx.indexHtml,
    }),
  );
  for (const p of prepared) {
    write(
      path.join(root, "frettir", p.slug, "index.html"),
      newsDocument(shell, {
        title: attr(p.titleTag), description: attr(p.description), robots: idx.postRobots,
        canonical: SITE + p.path, ogType: "article", image: attr(p.image), imageAlt: attr(p.imageAlt),
        jsonld: p.jsonld, articleClass: "band page-copy blog-post news-post", inner: p.html,
      }),
    );
  }
  updateSitemap(prepared);
  console.log("Fréttir: " + prepared.length + " fréttir (" + prepared.map((p) => p.slug).join(", ") + "). " + (indexable ? "Live (index)" : "Preview (noindex)") + ".");
}

main();
