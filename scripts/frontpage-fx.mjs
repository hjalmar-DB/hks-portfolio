/**
 * Forsíða: brellur úr /demo/effektar/ (aðeins á preview): hero, fyrir og eftir, segulmagnaðir hnappar.
 * Frumskrár í content/frontpage/. Keyrir síðast í build og setur í index.html:
 *   - <script src="/assets/fp-pre.js"> í <head> (felur hero fyrir fyrstu teikningu)
 *   - <link rel="stylesheet" href="/assets/fp-fx.css">
 *   - <script src="/assets/fp-fx.js" defer> fyrir </body>
 * og afritar skrárnar og fyrir/eftir-myndirnar í assets/. Ef content/frontpage/ er ekki til
 * er öllu fjarlægt aftur. Ekkert inline script. Forsíðan helst index, follow.
 *   node scripts/frontpage-fx.mjs
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, "content", "frontpage");
const indexPath = path.join(root, "index.html");
const ASSETS = {
  "fp-pre.js": "fp-pre.js",
  "fp-fx.js": "fp-fx.js",
  "fp-fx.css": "fp-fx.css",
  "ba-draum-fyrir.webp": "fp-ba-draum-fyrir.webp",
  "ba-draum-eftir.webp": "fp-ba-draum-eftir.webp",
  "ba-thruman-fyrir.webp": "fp-ba-thruman-fyrir.webp",
  "ba-thruman-eftir.webp": "fp-ba-thruman-eftir.webp",
};
const PRE = '<script src="/assets/fp-pre.js"></script>';
const CSS = '<link rel="stylesheet" href="/assets/fp-fx.css">';
const JS = '<script src="/assets/fp-fx.js" defer></script>';
const STALE = ["fp-jol-aligned.webp", "fp-jol-mobile-aligned.webp"];

// Allar síður fá skrárnar, svo brellurnar komi líka þegar farið er aftur á forsíðuna
// innan vefsins (React-leiðaval skiptir um síðu án nýrrar hleðslu). Á öðrum síðum gera þær ekkert.
// Tilraunasíðan /demo/ er undanskilin.
function htmlFiles(dir = root) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue;
    if (dir === root && ["node_modules", "content", "public", "scripts", "demo"].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...htmlFiles(full));
    else if (e.name.endsWith(".html")) out.push(full);
  }
  return out;
}
const files = htmlFiles();
const stripped = new Map();
for (const f of files) {
  let html = fs.readFileSync(f, "utf8");
  for (const t of [PRE, CSS, JS]) html = html.split("  " + t + "\n").join("").split(t + "\n").join("").split(t).join("");
  stripped.set(f, html);
}

if (!fs.existsSync(src)) {
  for (const out of Object.values(ASSETS)) fs.rmSync(path.join(root, "assets", out), { force: true });
  for (const [f, html] of stripped) fs.writeFileSync(f, html);
  console.log("Forsíðubrellur: engar frumskrár, fjarlægt.");
} else {
  const home = stripped.get(indexPath);
  if (!home || !home.includes('<meta name="robots" content="index, follow">')) throw new Error("Forsíðubrellur: forsíðan á að vera index, follow");
  for (const [f, orig] of stripped) {
    let html = orig;
    const headEnd = html.indexOf("</head>");
    if (headEnd < 0) throw new Error("Forsíðubrellur: </head> fannst ekki í " + f);
    html = html.slice(0, headEnd) + "  " + PRE + "\n  " + CSS + "\n" + html.slice(headEnd);
    const bodyEnd = html.lastIndexOf("</body>");
    if (bodyEnd < 0) throw new Error("Forsíðubrellur: </body> fannst ekki í " + f);
    html = html.slice(0, bodyEnd) + JS + "\n" + html.slice(bodyEnd);
    fs.writeFileSync(f, html);
  }
  for (const [from, to] of Object.entries(ASSETS)) fs.copyFileSync(path.join(src, from), path.join(root, "assets", to));
  for (const f of STALE) fs.rmSync(path.join(root, "assets", f), { force: true });
  console.log("Forsíðubrellur: brellur settar á forsíðuna (" + files.length + " síður hlaða þeim).");
}
