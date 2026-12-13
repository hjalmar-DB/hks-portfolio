# Fréttir (news)

Fréttasíðan er á /frettir/ og er ekki blogg. Bloggið (/blogg/) er fyrir greinar sem svara spurningum. Fréttir eru
stuttar færslur um það sem Wobo hefur smíðað og gert, ein færsla fyrir hvert raunverulegt verk. Fáar og efnismiklar
færslur eru betri en margar þunnar.

## Ný frétt

1. Búðu til skrá í `content/frettir/`, til dæmis `2026-12-20-nafn.md`.
2. Frontmatter: `title`, `description`, `slug`, `date` (YYYY-MM-DD, dagurinn sem verkið gerðist), `author: Wobo`.
   Valfrjálst: `updated`, `cover` + `coverAlt` (+ `coverWidth`, `coverHeight`), `site` + `siteLabel` (vefur viðskiptavinar),
   `project` + `projectLabel` (verkefnasíðan á wobo.is), `tags`, `draft: true`.
   `dateSource` er athugasemd fyrir okkur um hvaðan dagsetningin kemur. Hún birtist ekki.
3. Engin verð, engar tölur eða tilvitnanir sem við getum ekki staðið við, og ekkert um verkefni sem eru falin úr safninu.
4. `npm run build` og `npm run verify`.

Byggingin er `scripts/frettir.mjs` (síður, leiðir í bundle, valmynd, fótur og sitemap) og `scripts/frettir.mjs llms`
(llms.txt, því build.mjs endurskrifar þá skrá). Hún er endurtakanleg.
