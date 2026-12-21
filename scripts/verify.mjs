/**
 * Checks the built blog, SEO copy, llms.txt, sitemap, and security headers.
 * Serves the site locally with the headers from render.yaml.
 */
import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
import { parseFrontmatter, renderMarkdown, validatePost } from "./blog.mjs";

const root = process.cwd();
const failures = [];

function check(cond, message) {
  if (!cond) failures.push(message);
}

function read(file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

function parseHeaders(yaml) {
  const headers = [];
  const lines = yaml.split("\n");
  let current = null;
  for (const line of lines) {
    const pathMatch = /^\s+-\s+path:\s*(.+)$/.exec(line);
    const nameMatch = /^\s+name:\s*(.+)$/.exec(line);
    const valueMatch = /^\s+value:\s*(.*)$/.exec(line);
    if (pathMatch) {
      current = { path: unquote(pathMatch[1]), name: "", value: "" };
      headers.push(current);
    } else if (nameMatch && current) current.name = unquote(nameMatch[1]);
    else if (valueMatch && current) current.value = unquote(valueMatch[1]);
  }
  return headers;
}

function unquote(value) {
  const trimmed = value.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) return trimmed.slice(1, -1);
  return trimmed;
}

function contentType(file) {
  if (file.endsWith(".html")) return "text/html; charset=utf-8";
  if (file.endsWith(".xml")) return "application/xml; charset=utf-8";
  if (file.endsWith(".txt")) return "text/plain; charset=utf-8";
  if (file.endsWith(".css")) return "text/css; charset=utf-8";
  if (file.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (file.endsWith(".svg")) return "image/svg+xml";
  if (file.endsWith(".png")) return "image/png";
  if (file.endsWith(".webp")) return "image/webp";
  return "application/octet-stream";
}

function headersFor(urlPath, rules) {
  const out = [];
  for (const rule of rules) {
    if (rule.path === "/*" || urlPath === rule.path) out.push([rule.name, rule.value]);
  }
  return out;
}

function startServer(rules) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split("?")[0]);
      const candidates = [
        path.join(root, urlPath),
        path.join(root, urlPath, "index.html"),
      ];
      let file = candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      let status = 200;
      if (!file) {
        file = path.join(root, "404.html");
        status = 404;
      }
      const body = fs.readFileSync(file);
      res.statusCode = status;
      res.setHeader("Content-Type", contentType(file));
      for (const [name, value] of headersFor(urlPath, rules)) res.setHeader(name, value);
      if (status === 404) res.setHeader("X-Robots-Tag", "noindex, follow");
      res.end(body);
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

check(!fs.existsSync(path.join(root, "content/blogg/hvad-fylgir-vefsidu.md")), "merged draft still exists");
check(!fs.existsSync(path.join(root, "blogg", "hvad-fylgir-vefsidu")), "removed post was published");

const articleSource = parseFrontmatter(read("content/blogg/hvad-kostar-vefsida.md"), "hvad-kostar-vefsida.md");
validatePost(articleSource.data, "hvad-kostar-vefsida.md");
check(articleSource.data.draft === true, "cost article should be an unpublished draft");
for (const file of ["content/blogg/stofna-vefverslun.md", "content/blogg/hvernig-velja-bokunarkerfi.md", "content/blogg/hvad-er-crm-kerfi.md", "content/blogg/fyrirtaeki-a-google.md", "content/blogg/len-og-hysing.md", "content/blogg/wordpress-wix-eda-sersmidi.md"]) {
  const source = parseFrontmatter(read(file), file);
  validatePost(source.data, file);
  check(source.data.draft !== true, `${file} is a draft`);
  check(!read(file).includes("draft:"), `${file} still has a draft field`);
}
check(articleSource.data.slug === "hvad-kostar-vefsida", "article slug changed");
const rendered = renderMarkdown(articleSource.body);
check(rendered.html.includes("<h2"), "article markdown did not render an h2");

check(rendered.toc.length >= 2, "article is missing a table of contents");

const blog = read("blogg/index.html");
check(!blog.includes("Greinar koma brátt"), "empty blog state is still showing");
check(!blog.includes("noindex"), "blog index is noindex");
check(blog.includes('content="index, follow"'), "blog index is not indexable");
check(blog.includes('rel="canonical" href="https://wobo.is/blogg/"'), "blog canonical missing");
check(blog.includes("<title>Blogg | Wobo</title>"), "blog title missing");
check(blog.includes("og:description"), "blog og description missing");
check(blog.includes("twitter:title"), "blog twitter title missing");
check(blog.includes("BreadcrumbList"), "blog breadcrumbs json-ld missing");
check(blog.includes('href="/blogg/">Blogg</a>'), "blog nav link missing on the blog page");
check(!blog.includes("/blogg/hvad-kostar-vefsida/"), "unpublished cost article is linked from the blog index");
check(blog.includes("/blogg/stofna-vefverslun/"), "shop article missing from the blog index");
check(blog.includes("/blogg/hvernig-velja-bokunarkerfi/"), "booking article missing from the blog index");
check(blog.includes("/blogg/hvad-er-crm-kerfi/"), "crm article missing from the blog index");
check(blog.includes("/blogg/fyrirtaeki-a-google/"), "google article missing from the blog index");
check(blog.includes("/blogg/len-og-hysing/"), "domain article missing from the blog index");
check(blog.includes("/blogg/wordpress-wix-eda-sersmidi/"), "wordpress article missing from the blog index");
check(!blog.includes("hvad-fylgir-vefsidu"), "removed slug leaked into the blog index");

const article = read("blogg/hvad-kostar-vefsida/index.html");
check(article.includes('http-equiv="refresh" content="0; url=/"'), "cost article is not a redirect stub");
check(
article.includes("noindex, nofollow") && article.includes('rel="canonical" href="https://wobo.is/"'),
  "cost article stub is not noindex / canonical homepage",
);
check(!article.includes('"@type":["Article","BlogPosting"]'), "cost article stub still has Article json-ld");
check(!article.includes('"@type":"FAQPage"'), "cost article stub still has FAQPage json-ld");

function checkPublishedArticle(slug, title, description) {
  const page = read(`blogg/${slug}/index.html`);
  check(page.includes(`<title>${title} | Wobo blogg</title>`), `${slug} title missing`);
  check(page.includes(`name="description" content="${description}"`), `${slug} meta description missing`);
  check(page.includes('"@type":["Article","BlogPosting"]'), `${slug} Article json-ld missing`);
  check(page.includes('"@type":"FAQPage"'), `${slug} FAQPage json-ld missing`);
  check(page.includes(`rel="canonical" href="https://wobo.is/blogg/${slug}/"`), `${slug} canonical missing`);
  check(page.includes('content="index, follow"'), `${slug} is not indexable`);
  check(!page.includes("noindex"), `${slug} is noindex`);
  check(!page.includes("draft: true"), `${slug} page leaked draft frontmatter`);
}

checkPublishedArticle(
  "stofna-vefverslun",
  "Hvernig stofnar þú vefverslun? Shopify, WooCommerce eða sérlausn",
  "Hvernig stofnar þú vefverslun á Íslandi? Shopify, WooCommerce eða sérlausn, greiðslugáttir, vsk og mánaðargjöld.",
);
checkPublishedArticle(
  "hvernig-velja-bokunarkerfi",
  "Hvernig velur þú bókunarkerfi? Noona, Calendly eða bókanir á eigin vef",
  "Bókunarkerfi fyrir lítið fyrirtæki: Noona, Calendly, SimplyBook.me eða eigið form á vefnum. Kostir, gallar og spurningar sem gott er að spyrja áður en þú velur.",
);
checkPublishedArticle(
  "hvad-er-crm-kerfi",
  "Hvað er CRM-kerfi og þarf lítið fyrirtæki slíkt?",
  "Hvað er CRM-kerfi? Einföld útskýring fyrir lítil fyrirtæki, merki um að pósthólfið dugi ekki, HubSpot, Pipedrive eða sérsmíði, og hvernig þú byrjar.",
);
checkPublishedArticle(
  "fyrirtaeki-a-google",
  "Hvernig kemst fyrirtækið þitt á Google? Sjö skref",
  "Svona kemst fyrirtækið þitt á Google: fyrirtækjaprófíll, Search Console, síðukort, titill og lýsing, umsagnir og hvað gervigreindin sér.",
);
checkPublishedArticle(
  "len-og-hysing",
  "Lén og hýsing: það sem þú þarft að vita áður en vefurinn fer í loftið",
  "Lén og hýsing: munurinn á léni og hýsingu, .is eða .com, hvað .is-lén kostar hjá ISNIC, á hvers nafni lénið á að vera og netfang á eigin léni.",
);
checkPublishedArticle(
  "wordpress-wix-eda-sersmidi",
  "WordPress, Wix eða sérsmíðuð vefsíða: hvað hentar þínu fyrirtæki?",
  "WordPress, Wix, Squarespace eða sérsmíðuð vefsíða? Heiðarlegur samanburður á hraða, viðhaldi, eignarhaldi og því hvort þú getur flutt vefinn annað seinna.",
);

const feed = read("blogg/feed.xml");
check(feed.includes("<rss version=\"2.0\">"), "feed is not rss");
check(feed.includes("<language>is</language>"), "feed language missing");
check(!feed.includes("hvad-kostar-vefsida"), "feed still lists the unpublished cost article");
check(feed.includes("https://wobo.is/blogg/stofna-vefverslun/"), "feed is missing the shop article");
check(feed.includes("https://wobo.is/blogg/hvernig-velja-bokunarkerfi/"), "feed is missing the booking article");
check(feed.includes("https://wobo.is/blogg/hvad-er-crm-kerfi/"), "feed is missing the crm article");
check(feed.includes("https://wobo.is/blogg/fyrirtaeki-a-google/"), "feed is missing the google article");
check(feed.includes("https://wobo.is/blogg/len-og-hysing/"), "feed is missing the domain article");
check(feed.includes("https://wobo.is/blogg/wordpress-wix-eda-sersmidi/"), "feed is missing the wordpress article");
check(!feed.includes("hvad-fylgir-vefsidu"), "feed still lists the removed post");

const sitemap = read("sitemap.xml");
check(sitemap.includes("https://wobo.is/blogg/</loc>"), "sitemap is missing /blogg/");
check(!sitemap.includes("hvad-kostar-vefsida"), "sitemap still lists the unpublished cost article");
check(!sitemap.includes("/verd/"), "sitemap still lists the unpublished /verd/ page");
check(sitemap.includes("https://wobo.is/blogg/stofna-vefverslun/</loc><lastmod>2026-12-07</lastmod>"), "sitemap is missing the shop article");
check(
  sitemap.includes("https://wobo.is/blogg/hvernig-velja-bokunarkerfi/</loc><lastmod>2026-12-07</lastmod>"),
  "sitemap is missing the booking article",
);
check(
  sitemap.includes("https://wobo.is/blogg/hvad-er-crm-kerfi/</loc><lastmod>2026-12-10</lastmod>"),
  "sitemap is missing the crm article",
);
check(
  sitemap.includes("https://wobo.is/blogg/fyrirtaeki-a-google/</loc><lastmod>2026-12-14</lastmod>"),
  "sitemap is missing the google article",
);
check(
  sitemap.includes("https://wobo.is/blogg/len-og-hysing/</loc><lastmod>2026-12-17</lastmod>"),
  "sitemap is missing the domain article",
);
check(
  sitemap.includes("https://wobo.is/blogg/wordpress-wix-eda-sersmidi/</loc><lastmod>2026-12-21</lastmod>"),
  "sitemap is missing the wordpress article",
);
check(sitemap.includes("https://wobo.is/blogg/</loc><lastmod>2026-12-21</lastmod>"), "sitemap blog index lastmod is not the newest article");
check(sitemap.includes("https://wobo.is/vefsidugerd/"), "sitemap lost an existing url");
check(!sitemap.includes("hvad-fylgir-vefsidu"), "sitemap still lists the removed post");

const llms = read("llms.txt");
for (const bit of [
  "wobo@wobo.is",
  "https://wobo.is/blogg/",
  "https://wobo.is/blogg/stofna-vefverslun/",
  "https://wobo.is/blogg/hvernig-velja-bokunarkerfi/",
  "https://wobo.is/blogg/hvad-er-crm-kerfi/",
  "https://wobo.is/blogg/fyrirtaeki-a-google/",
  "https://wobo.is/blogg/len-og-hysing/",
  "https://wobo.is/blogg/wordpress-wix-eda-sersmidi/",
  "Bókunarkerfi",
  "Reykjavík",
]) {
  check(llms.includes(bit), `llms.txt missing ${bit}`);
}
check(!llms.includes("Engar greinar hafa birst"), "llms.txt still says the blog is empty");
check(!llms.includes("hvad-fylgir-vefsidu"), "llms.txt still lists the removed post");
check(!llms.includes("hvad-kostar-vefsida") && !llms.includes("/verd/"), "llms.txt still links unpublished price pages");
check(!/verð|kostna|kr\./i.test(llms), "llms.txt still mentions price");

const ownership =
  "Vefurinn er þín eign eftir afhendingu. Þú átt líka textann og myndirnar sem þú leggur til. Ef þú kaupir umsjón höldum við áfram að uppfæra vefinn. Annars lýkur okkar vinnu við afhendingu.";
const ownershipOld =
  "Vefurinn er ykkar eign eftir afhendingu. Þið eigið líka textann og myndirnar sem þið leggið til. Ef þið kaupið umsjón höldum við áfram að uppfæra vefinn. Annars lýkur okkar vinnu við afhendingu.";
const verd = read("verd/index.html");
check(verd.includes('http-equiv="refresh" content="0; url=/"'), "/verd/ is not a redirect stub");
check(!verd.includes("Annars skiljum við við verkið þegar það er afhent."), "old verd FAQ answer remains");

const notFound = read("404.html");
check(notFound.includes('content="noindex, follow"'), "404.html is still indexable");

const booking = read("bokunarkerfi-og-crm/index.html");
check(booking.includes("<title>Bókunarkerfi fyrir lítil fyrirtæki | Wobo</title>"), "booking title was not differentiated");
check(booking.includes("<h1>Bókunarkerfi</h1>"), "booking h1 was not differentiated");
check(!booking.includes("Bókanakerfi"), "booking page still has the typo");
check(booking.includes("CRM er á sérstakri síðu"), "booking description was not differentiated");

const crm = read("thjonusta/crm/index.html");
check(crm.includes("<h1>CRM-kerfi fyrir lítil fyrirtæki</h1>"), "crm h1 was not differentiated");
check(crm.includes("fyrirspurnir, tilboð og viðskiptavinir"), "crm description was not differentiated");
check(crm.includes("Nánar um bókunarkerfi"), "crm page does not cross-link to bookings");

const general = read("vefsidugerd/index.html");
check(general.includes("<title>Vefsíðugerð fyrir fyrirtæki | Wobo</title>") && !general.includes("Umfang og verð"), "general web page title was not differentiated");
check(general.includes("Meira um stúdíóið er á síðunni Vefsíðugerð í Reykjavík."), "general page does not point at the local page");
check(!general.includes("Vefsíðugerð fyrir fyrirtæki í Reykjavík."), "general description still leads with Reykjavík");

const local = read("vefsidugerd-reykjavik/index.html");
check(local.includes("Vefsíðustúdíó – Wobo"), "local title was not differentiated");
check(local.includes("Vefsíðugerð: hvað fylgir") && !local.includes("umfang og verð"), "local page does not cross-link to the general page");
check(local.includes('content="is_IS"'), "og:locale missing");

const home = read("index.html");
check(home.includes('href="/blogg/">Blogg</a>'), "home nav is missing Blogg");
check(home.includes('href="/blogg/" data-discover="true">Blogg</a>'), "home footer is missing Blogg");
check(!home.includes("Bókanakerfi"), "home still has the typo");
const jsName = home.match(/\/assets\/(index-[^"]+\.js)/)[1];
const js = read(`assets/${jsName}`);
check(js.includes('path:`/blogg`'), "client router is missing /blogg");
const encoded = js.match(/decodeURIComponent\("([^"]+)"\)/);
check(encoded, "client blog payload missing");
const blogState = encoded ? JSON.parse(decodeURIComponent(encoded[1])) : {};
check(!blogState.indexHtml?.includes("Greinar koma brátt"), "client blog still shows the empty state");
check(blogState.indexRobots === "index, follow", "client blog robots are not indexable");
const publishedSlugs = ["stofna-vefverslun", "hvernig-velja-bokunarkerfi", "hvad-er-crm-kerfi", "fyrirtaeki-a-google", "len-og-hysing", "wordpress-wix-eda-sersmidi"];
check(
  Array.isArray(blogState.posts) &&
    blogState.posts.length === publishedSlugs.length &&
    publishedSlugs.every((slug) => blogState.posts.some((post) => post.slug === slug)),
  "client bundle is missing a published article",
);
check(js.includes(ownership), "bundle is missing the updated ownership answer");
check(js.includes("l||`index, follow`"), "live robots default was overwritten");
check(js.includes("robots:`noindex, follow`"), "404 route does not set noindex");
check(js.includes("formsubmit.co"), "quote form endpoint was lost");
check(!js.includes("Bókanakerfi"), "bundle still has the typo");

const rules = parseHeaders(read("render.yaml"));
for (const name of [
  "X-Content-Type-Options",
  "Referrer-Policy",
  "Permissions-Policy",
  "X-Frame-Options",
  "Content-Security-Policy",
  "Strict-Transport-Security",
]) {
  check(rules.some((rule) => rule.path === "/*" && rule.name === name && rule.value), `render.yaml missing ${name}`);
}
check(
  rules.some((rule) => rule.name === "Content-Security-Policy" && rule.value.includes("frame-ancestors")),
  "CSP is not limited to frame-ancestors",
);

const server = await startServer(rules);
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

async function get(urlPath) {
  const response = await fetch(base + urlPath);
  const text = await response.text();
  return { response, text };
}

const live = await get("/");
check(live.response.status === 200, "home did not return 200");
check(live.response.headers.get("x-content-type-options") === "nosniff", "nosniff header missing");
check(live.response.headers.get("referrer-policy") === "strict-origin-when-cross-origin", "referrer policy missing");
check(live.response.headers.get("x-frame-options") === "DENY", "frame options missing");
check(
  live.response.headers.get("content-security-policy") ===
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://formsubmit.co; form-action 'self' https://formsubmit.co; manifest-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
  "content security policy missing",
);
check(
  live.response.headers.get("strict-transport-security") === "max-age=63072000; includeSubDomains",
  "hsts missing",
);
check((live.response.headers.get("permissions-policy") || "").includes("camera=()"), "permissions policy missing");

const missing = await get("/ekki-til-sida");
check(missing.response.status === 404, "unknown route did not return 404");
check(missing.text.includes('content="noindex, follow"'), "404 body is not noindex");
check(missing.response.headers.get("x-robots-tag") === "noindex, follow", "404 status is missing X-Robots-Tag");

const llmsRes = await get("/llms.txt");
check(llmsRes.response.status === 200, "llms.txt was not served");
check(llmsRes.response.headers.get("content-type").includes("text/plain"), "llms.txt content type");

const blogRes = await get("/blogg/");
check(blogRes.response.status === 200, "/blogg/ was not served");
check(!blogRes.text.includes("Greinar koma brátt"), "/blogg/ still shows the empty state");
check(!blogRes.text.includes("hvad-kostar-vefsida"), "/blogg/ links the unpublished cost article");
check(blogRes.text.includes("/blogg/stofna-vefverslun/"), "/blogg/ is missing the shop article");
check(blogRes.text.includes("/blogg/hvernig-velja-bokunarkerfi/"), "/blogg/ is missing the booking article");
check(blogRes.text.includes("/blogg/hvad-er-crm-kerfi/"), "/blogg/ is missing the crm article");
check(blogRes.text.includes("/blogg/fyrirtaeki-a-google/"), "/blogg/ is missing the google article");
check(blogRes.text.includes("/blogg/len-og-hysing/"), "/blogg/ is missing the domain article");
check(blogRes.text.includes("/blogg/wordpress-wix-eda-sersmidi/"), "/blogg/ is missing the wordpress article");
check(!blogRes.text.includes("noindex"), "/blogg/ response is noindex");

const articleRes = await get("/blogg/hvad-kostar-vefsida/");
check(articleRes.response.status === 200, "article was not served");
check(articleRes.text.includes('http-equiv="refresh" content="0; url=/"'), "cost article response is not a redirect stub");
check(articleRes.text.includes("noindex"), "cost article stub response is not noindex");

for (const [slug, title] of [
  ["stofna-vefverslun", "Hvernig stofnar þú vefverslun?"],
  ["hvernig-velja-bokunarkerfi", "Hvernig velur þú bókunarkerfi?"],
  ["hvad-er-crm-kerfi", "Hvað er CRM-kerfi"],
  ["fyrirtaeki-a-google", "Hvernig kemst fyrirtækið þitt á Google"],
  ["len-og-hysing", "Lén og hýsing"],
  ["wordpress-wix-eda-sersmidi", "WordPress, Wix eða sérsmíðuð vefsíða"],
]) {
  const res = await get(`/blogg/${slug}/`);
  check(res.response.status === 200, `${slug} was not served`);
  check(res.text.includes(title), `${slug} response is missing the title`);
  check(res.text.includes('"@type":["Article","BlogPosting"]'), `${slug} response is missing Article`);
  check(res.text.includes('"@type":"FAQPage"'), `${slug} response is missing FAQPage`);
  check(res.text.includes(`rel="canonical" href="https://wobo.is/blogg/${slug}/"`), `${slug} response canonical missing`);
  check(!res.text.includes("noindex"), `${slug} response is noindex`);
}

const feedRes = await get("/blogg/feed.xml");
check(feedRes.response.status === 200, "feed was not served");
check(!feedRes.text.includes("hvad-kostar-vefsida"), "served feed lists the unpublished cost article");
check(feedRes.text.includes("https://wobo.is/blogg/stofna-vefverslun/"), "served feed is missing the shop article");
check(feedRes.text.includes("https://wobo.is/blogg/hvernig-velja-bokunarkerfi/"), "served feed is missing the booking article");
check(feedRes.text.includes("https://wobo.is/blogg/hvad-er-crm-kerfi/"), "served feed is missing the crm article");
check(feedRes.text.includes("https://wobo.is/blogg/fyrirtaeki-a-google/"), "served feed is missing the google article");
check(feedRes.text.includes("https://wobo.is/blogg/len-og-hysing/"), "served feed is missing the domain article");
check(feedRes.text.includes("https://wobo.is/blogg/wordpress-wix-eda-sersmidi/"), "served feed is missing the wordpress article");

// ---- Fréttir (news) ----
{
  const newsDir = path.join(root, "content", "frettir");
  const newsPosts = fs
    .readdirSync(newsDir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => {
      const { data, body } = parseFrontmatter(read("content/frettir/" + name), name);
      validatePost(data, name);
      return { data, body, name };
    })
    .filter((p) => p.data.draft !== true);
  check(newsPosts.length >= 1, "no published news posts");
  const index = await get("/frettir/");
  check(index.response.status === 200, "/frettir/ was not served");
  check(index.text.includes('rel="canonical" href="https://wobo.is/frettir/"'), "/frettir/ canonical missing");
  check(index.text.includes("<h1>Fréttir</h1>"), "/frettir/ h1 missing");
  check(index.text.includes('<meta name="robots" content="index, follow">'), "/frettir/ meta robots is not index, follow");
  check(index.text.includes('"@type":"ItemList"'), "/frettir/ is missing the ItemList JSON-LD");
  check(index.text.includes('<ol class="news-timeline">'), "/frettir/ is not a timeline");
  check(!index.text.includes("news-card"), "/frettir/ still uses cards");
  check((index.text.match(/<li class="news-entry">/g) || []).length === newsPosts.length, "/frettir/ timeline does not list every post");
  check(index.text.includes('class="news-rail"'), "/frettir/ timeline is missing the line and dot");
  {
    const dates = [...index.text.matchAll(/<li class="news-entry">[\s\S]*?<time datetime="(\d{4}-\d{2}-\d{2})"/g)].map((m) => m[1]);
    check(dates.length === newsPosts.length && dates.every((d, i) => i === 0 || dates[i - 1] >= d), "/frettir/ timeline is not newest first");
  }
  check(index.text.includes('href="/frettir/">Fréttir</a>'), "news link missing in nav or footer of /frettir/");
  const home2 = read("index.html");
  check(home2.includes('<a href="/frettir/">Fréttir</a></nav>'), "home nav is missing Fréttir");
  check(home2.includes('<li><a href="/frettir/" data-discover="true">Fréttir</a></li>'), "home footer is missing Fréttir");
  const jsNews = read("assets/" + jsName);
  check(jsNews.includes("path:" + String.fromCharCode(96) + "/frettir/:slug" + String.fromCharCode(96)), "client router is missing /frettir/:slug");
  const payloads = [...jsNews.matchAll(/decodeURIComponent\("([^"]+)"\)/g)].map((m) => JSON.parse(decodeURIComponent(m[1])));
  const newsState = payloads.find((p) => p.indexTitle === "Fréttir | Wobo");
  check(newsState, "client news payload missing");
  const sitemapNews = read("sitemap.xml");
  const llmsNews = read("llms.txt");
  check(sitemapNews.includes("https://wobo.is/frettir/</loc>"), "sitemap is missing /frettir/");
  check(llmsNews.includes("https://wobo.is/frettir/"), "llms.txt is missing /frettir/");
  const forbidden = [/innflytj/i, /importer/i, /Lyngh[aá]ls/i, /younes/i, /\bs9\b/i, /dreamcars/i, /\d[\d.]*\s?kr\b/i, /\bkr\.\s/i];
  for (const { data, body, name } of newsPosts) {
    const slug = data.slug;
    const res = await get("/frettir/" + slug + "/");
    check(res.response.status === 200, slug + " was not served");
    check(res.text.includes("<title>" + data.title + " | Wobo fréttir</title>"), slug + " title missing");
    check(res.text.includes('rel="canonical" href="https://wobo.is/frettir/' + slug + '/"'), slug + " canonical missing");
    check(res.text.includes('"@type":"Article"'), slug + " is missing Article JSON-LD");
    check(res.text.includes('"datePublished":"' + data.date + '"'), slug + " is missing datePublished");
    check(res.text.includes('<time datetime="' + data.date + '">'), slug + " is missing the visible date");
    check(res.text.includes('<meta name="description" content="' + data.description.replace(/&/g, "&amp;") + '">'), slug + " meta description missing");
    check(res.text.includes('<meta name="robots" content="index, follow">'), slug + " meta robots is not index, follow");
    if (data.site) check(res.text.includes('href="' + data.site + '"'), slug + " does not link to the client site");
    if (data.project) {
      check(res.text.includes('href="' + data.project + '"'), slug + " does not link to the case study");
      check(fs.existsSync(path.join(root, data.project.replace(/^\//, ""), "index.html")), slug + " links to a case study that does not exist");
    }
    check(sitemapNews.includes("https://wobo.is/frettir/" + slug + "/</loc><lastmod>" + (data.updated || data.date) + "</lastmod>"), slug + " is missing from the sitemap");
    check(llmsNews.includes("https://wobo.is/frettir/" + slug + "/"), slug + " is missing from llms.txt");
    check(newsState && newsState.posts.some((p) => p.slug === slug), slug + " is missing from the client bundle");
    const visible = data.title + " " + data.description + " " + body;
    for (const re of forbidden) check(!re.test(visible), name + " matches the forbidden pattern " + re);
  }
  check(!/verð|kostna|kr\./i.test(llmsNews), "llms.txt mentions price");
  check(!sitemapNews.includes("/verd/"), "sitemap lists /verd/ (news pass)");
}

server.close();

if (failures.length) {
  console.error(failures.map((item) => `- ${item}`).join("\n"));
  process.exit(1);
}
console.log("verify ok");
