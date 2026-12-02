/**
 * Homepage headline and title, idempotent. Run before scripts/build.mjs:
 *   - H1 becomes "Þinn besti sölumaður er vefurinn."
 *   - document/<title>/og/twitter title becomes "Wobo | Vefsíðugerð í Reykjavík"
 *     so Reykjavík and vefsíðugerð stay in the title after the H1 no longer
 *     names the city. The meta description is already keyword-rich and is left alone.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const MARK = "/*WOBO_HEADLINE*/";

const H1_FROM = "Vefsíður fyrir fyrirtæki í Reykjavík.";
const H1_TO_TEXT = "Þinn besti sölumaður er vefurinn.";

const TITLE_FROM = "Wobo | Vefsíðugerð, vefsíðuhönnun og vefþróun";
const TITLE_TO = "Wobo | Vefsíðugerð í Reykjavík";

// A <br> after "sölumaður" keeps "er vefurinn." together. On desktop that is
// already the natural wrap; on mobile 12ch otherwise becomes
// "sölumaður er" / "vefurinn." which reads awkwardly.
const H1_JS_FROM = [
  "(0,A.jsx)(`h1`,{id:`hero-title`,children:`" + H1_FROM + "`})",
  "(0,A.jsx)(`h1`,{id:`hero-title`,children:`" + H1_TO_TEXT + "`})",
];
const H1_JS_TO =
  "(0,A.jsxs)(`h1`,{id:`hero-title`,children:[`Þinn besti sölumaður`,(0,A.jsx)(`br`,{}),`er vefurinn.`]})";
const H1_HTML_FROM = [
  `<h1 id="hero-title">${H1_FROM}</h1>`,
  `<h1 id="hero-title">${H1_TO_TEXT}</h1>`,
];
const H1_HTML_TO = `<h1 id="hero-title">Þinn besti sölumaður<br>er vefurinn.</h1>`;

const TITLE_JS_FROM = "qr=`" + TITLE_FROM + "`";
const TITLE_JS_TO = "qr=`" + TITLE_TO + "`";

function once(hay, from, to) {
  if (hay.includes(to) && !hay.includes(from)) return hay;
  if (!hay.includes(from)) return hay;
  return hay.split(from).join(to);
}

const dir = path.join(root, "assets");
const jsName = fs.readdirSync(dir).find((f) => /^index-.*\.js$/.test(f));
if (!jsName) throw new Error("headline: fann ekki index bundle");
const jsPath = path.join(dir, jsName);
let js = fs.readFileSync(jsPath, "utf8");
const jsBefore = js;

if (!H1_JS_FROM.some((from) => js.includes(from)) && !js.includes(H1_JS_TO)) {
  throw new Error("headline: fann ekki H1 í bundle");
}
if (!js.includes(TITLE_JS_FROM) && !js.includes(TITLE_JS_TO)) {
  throw new Error("headline: fann ekki forsíðutitil í bundle");
}

for (const from of H1_JS_FROM) js = once(js, from, H1_JS_TO);
js = once(js, TITLE_JS_FROM, TITLE_JS_TO);
if (!js.includes(MARK)) {
  js = js.includes("/*WOBO_COPYFIX*/")
    ? js.replace("/*WOBO_COPYFIX*/", "/*WOBO_COPYFIX*/" + MARK)
    : js.includes("/*WOBO_BLOG_START*/")
      ? js.replace("/*WOBO_BLOG_START*/", MARK + "/*WOBO_BLOG_START*/")
      : js + "\n" + MARK;
}
if (js !== jsBefore) {
  fs.writeFileSync(jsPath, js);
  console.log("Headline: bundle uppfært.");
} else {
  console.log("Headline: bundle þegar rétt.");
}

const indexPath = path.join(root, "index.html");
let html = fs.readFileSync(indexPath, "utf8");
const htmlBefore = html;
if (!H1_HTML_FROM.some((from) => html.includes(from)) && !html.includes("Þinn besti sölumaður")) {
  throw new Error("headline: fann ekki H1 í index.html");
}
if (!html.includes(TITLE_FROM) && !html.includes(TITLE_TO)) {
  throw new Error("headline: fann ekki titil í index.html");
}
for (const from of H1_HTML_FROM) html = once(html, from, H1_HTML_TO);
html = once(html, TITLE_FROM, TITLE_TO);
if (html !== htmlBefore) {
  fs.writeFileSync(indexPath, html);
  console.log("Headline: index.html uppfært.");
} else {
  console.log("Headline: index.html þegar rétt.");
}

const leftover = [];
if (js.includes(H1_FROM) || js.includes(TITLE_FROM) || !js.includes(H1_JS_TO) || !js.includes(TITLE_TO)) {
  leftover.push("bundle");
}
const done = fs.readFileSync(indexPath, "utf8");
if (done.includes(H1_FROM) || done.includes(TITLE_FROM) || !done.includes("Þinn besti sölumaður") || !done.includes("er vefurinn.") || !done.includes(TITLE_TO)) {
  leftover.push("index.html");
}
if (leftover.length) throw new Error("headline: eftir stóð: " + leftover.join(", "));
