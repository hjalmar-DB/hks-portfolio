/**
 * Tilraunasíðan /demo/effektar/ (tuttugu vefbrellur). Aðeins á preview.
 * Frumskrár eru í content/effektar/ (index.html, effektar.css, effektar.js og myndir).
 * Þetta skript afritar þær í demo/effektar/ í lok build, svo önnur patch-skript
 * (sem ganga yfir allar .html skrár) breyta síðunni aldrei varanlega.
 * Síðan er noindex, ekki í sitemap, ekki í valmynd og ekki í llms.txt.
 *   node scripts/effektar.mjs
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const from = path.join(root, "content", "effektar");
const to = path.join(root, "demo", "effektar");
const FILES = ["index.html", "effektar.css", "effektar.js"];
const BIN = ["jol-aligned.webp", "jol-mobile-aligned.webp"];

if (!fs.existsSync(from)) {
  fs.rmSync(path.join(root, "demo"), { recursive: true, force: true });
  console.log("Effektar: engar frumskrár, demo/ fjarlægt.");
} else {
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(to, { recursive: true });
  for (const f of FILES) {
    const text = fs.readFileSync(path.join(from, f), "utf8").replace(/\r\n/g, "\n");
    if (f === "index.html" && !text.includes('<meta name="robots" content="noindex, nofollow">')) {
      throw new Error("Effektar: index.html verður að vera noindex");
    }
    fs.writeFileSync(path.join(to, f), text);
  }
  for (const f of BIN) fs.copyFileSync(path.join(from, f), path.join(to, f));
  for (const f of ["sitemap.xml", "llms.txt"]) {
    const p = path.join(root, f);
    if (fs.existsSync(p) && fs.readFileSync(p, "utf8").includes("/demo/")) throw new Error("Effektar: /demo/ má ekki vera í " + f);
  }
  console.log("Effektar: /demo/effektar/ uppfært (noindex, utan sitemap og valmyndar).");
}
