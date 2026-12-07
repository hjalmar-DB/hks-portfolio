/**
 * Islenskur copy fixes. Idempotent. Runs after the other patch scripts
 * and before build.mjs so HTML and the React bundle stay in step.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const MARK = "/*WOBO_ISLENSKUR*/";

const PAIRS = [
  ["Á bílssíðu sýnir reiknirinn áætlaða mánaðarlega greiðslu út frá verði, lánveitanda, innborgun og lánstíma. Á bílum sem hægt er að flytja inn er reiknirinn ekki sýndur. Sér síða er um fjármögnun, og stutt eyðublað fyrir þá sem vilja símtal.", "Á síðu hvers bíls sýnir reiknivélin áætlaða mánaðargreiðslu út frá verði, lánveitanda, innborgun og lánstíma. Reiknivélin birtist ekki á bílum sem hægt er að flytja inn. Sérstök síða fjallar um fjármögnun, með stuttu eyðublaði fyrir þá sem vilja að hringt sé í sig."],
  ["Ef þig vantar vefverslun er sú síða sér. Bókanir og CRM eru líka sér. Um stúdíóið sjálft má lesa á síðunni Vefsíðugerð í Reykjavík. Verðskráin er á einum stað svo tölurnar séu þær sömu alls staðar.", "Um vefverslanir, bókanir og CRM eru sérstakar síður. Um stúdíóið má lesa á síðunni Vefsíðugerð í Reykjavík. Öll verð eru í verðskránni."],
  ["Ef leitin var vefsíðugerð í Reykjavík, vefstofa eða vefhönnun fyrir fyrirtæki, þá er þetta sú síða. Næsta skref er fyrirspurn, eða að skoða verðskrána og CRM-síðuna.", "Ertu að leita að vefsíðugerð, vefstofu eða vefhönnun í Reykjavík? Þá ertu á réttum stað. Næsta skref er að senda fyrirspurn eða skoða verðskrána og CRM-síðuna."],
  ["Verð á umsjón stendur á verðsíðunni. Hvað fylgir hverju stigi umsjónar stendur í tilboðinu. Fyrirtækjapóstur og öryggisyfirferð eru verð eftir umfangi.", "Verð á umsjón er á verðsíðunni og í tilboðinu kemur fram hvað fylgir hverju stigi. Verð á fyrirtækjapósti og öryggisyfirferð fer eftir umfangi."],
  ["Bókun og CRM eru ekki sami hluturinn. Bókun er beiðni um tíma eða verk. CRM er listinn sem heldur beiðninni svo hún týnist ekki í tölvupósti.", "Bókanir og CRM eru ekki það sama. Hver bókun er beiðni um tíma eða verk. CRM er listinn sem heldur utan um beiðnirnar svo þær týnist ekki í tölvupóstinum."],
  ["Sama nafn er notað á öðrum vefjum. Þessi síða er vefsíðustúdíó. Við smíðum vefi fyrir fyrirtæki. Við erum ekki þjónusta fyrir tól eða öpp.", "Wobo er vefsíðustúdíó sem smíðar vefi fyrir fyrirtæki. Við gerum ekki tól eða öpp."],
  ["Mánaðargjaldið er fyrir hýsingu, uppfærslur, veföryggi, vöktun og smáar breytingar. Það er ekki ný síða í hverjum mánuði.", "Mánaðargjaldið er fyrir hýsingu, uppfærslur, veföryggi, vöktun og smærri breytingar. Ný síða í hverjum mánuði fylgir því ekki."],
  ["Þar er hýsing, uppfærslur og smáar breytingar. Nýr vöruflokkur eða ný tenging er ekki smá breyting. Hún fær eigið tilboð,", "Innifalin eru hýsing, uppfærslur og smærri breytingar. Nýr vöruflokkur eða ný tenging telst ekki smábreyting. Slíkt fær eigið tilboð,"],
  ["Hvaða greiðsluleið er notuð stendur í tilboðinu. Við segjum ekki að ákveðin greiðslugátt fylgi nema það sé skrifað þar.", "Í tilboðinu kemur fram hvaða greiðsluleið er notuð. Greiðslugátt fylgir aðeins ef hún er nefnd þar."],
  ["Hann er merktur frá, af því umfangið er ekki alltaf það sama. Mánaðarleg umsjón í pökkunum er bundin í 12 mánuði.", "Verðið er upphafsverð því umfangið er misjafnt. Mánaðarleg umsjón í pökkunum er með 12 mánaða binditíma."],
  ["Netfang á léni fyrirtækisins, eins og nafn@fyrirtaeki.is, er það sem viðskiptavinir búast við að sjá.", "Viðskiptavinir búast við netfangi á léni fyrirtækisins, eins og nafn@fyrirtaeki.is."],
  ["Hvað fylgir stendur í tilboðinu. Við bætum ekki við liðum eftir á án þess að segja frá verðinu.", "Í tilboðinu stendur hvað fylgir. Við bætum engu við eftir á nema verðið liggi fyrir."],
  ["Í pökkunum er umsjónin ódýrari og bundin í 12 mánuði. Þið getið líka séð um hýsinguna sjálf.", "Í pökkunum er umsjónin ódýrari, með 12 mánaða binditíma. Þið getið líka hýst vefinn annars staðar."],
  ["Smáar breytingar fylgja umsjón. Stærri breytingar, ný síða eða ný tenging, fá eigið tilboð.", "Smærri breytingar fylgja umsjón. Fyrir stærri breytingar, eins og nýja síðu eða nýja tengingu, færðu sérstakt tilboð."],
  ["Við bætum ekki við nöfnum sem eru ekki á lofti hér og birtum ekki umsagnir viðskiptavina.", "Við nefnum ekki aðra viðskiptavini hér og birtum ekki umsagnir."],
  ["Keyptir bílar á leiðinni eru á eigin lista, með afhendingartíma þegar hann er skráður.", "Bílar sem búið er að kaupa og eru á leiðinni eru á sérstökum lista, með afhendingartíma þegar hann liggur fyrir."],
  ["Eyðublað í sex skrefum, meðal annars tegund verks, umfang, staðsetning og tengiliður.", "Eyðublað í sex skrefum þar sem meðal annars er spurt um tegund verks, umfang, staðsetningu og tengilið."],
  ["Eftir það: hýsing, uppfærslur, veföryggi, vöktun og smáar breytingar, ef þið viljið.", "Eftir það sjáum við um hýsingu, uppfærslur, veföryggi, vöktun og smærri breytingar, ef þið viljið."],
  ["Sama síða á að standa undir sér í tölvu, með undirsíðum sem hafa eitt hlutverk hver.", "Síðan á líka að virka vel í tölvu, með undirsíðum sem hafa hver sitt hlutverk."],
  ["Sambandið er í tölvupósti á wobo@wobo.is og í forminu á síðunni. Svar kemur í pósti.", "Þú nærð í okkur í tölvupósti á wobo@wobo.is eða í gegnum formið á síðunni. Við svörum í tölvupósti."],
  ["Á vefsíðu getur bókunin verið eyðublað. Nafn, sími, hvað er beðið um, og hvenær.", "Á vefsíðu getur bókunin verið eyðublað með nafni, síma, því sem beðið er um og tíma."],
  ["Takk fyrir skilaboðin! Við höfum fengið fyrirspurnina og höfum samband við þig.", "Takk fyrir fyrirspurnina. Við höfum samband eins fljótt og við getum."],
  ["Draumabílar er bílasala á Fosshálsi 1, 110 Reykjavík. Þau selja bíla á staðnum.", "Draumabílar er bílasala á Fosshálsi 1, 110 Reykjavík."],
  ["Ný fyrirspurn, tilboð í vinnslu, og viðskiptavinur sem hefur haft samband áður.", "Ný fyrirspurn, tilboð í vinnslu og viðskiptavinur sem hefur haft samband áður."],
  ["Sér síða með bílum sem hægt er að flytja inn, skilmálum og skýringu á ferlinu.", "Sérstök síða með bílum sem hægt er að flytja inn, skilmálum og skýringu á ferlinu."],
  ["Hún er einskiptis eða árleg, og hún er líka fyrir vefi sem Wobo smíðaði ekki.", "Hún er gerð einu sinni eða árlega og stendur líka til boða fyrir vefi sem Wobo smíðaði ekki."],
  ["Umsjón er valfrjáls og aðeins bundin í 12 mánuði þegar hún er hluti af pakka.", "Umsjón er valfrjáls og binditíminn er aðeins 12 mánuðir þegar hún er hluti af pakka."],
  ["Á síðu Draumabíla er leit að bílum, innflutningur og reiknir fyrir afborgun.", "Á síðu Draumabíla er bílaleit, síða um innflutning og reiknivél fyrir afborganir."],
  ["Við byrjum á því hvað fyrirtækið gerir og hvað gesturinn á að gera næst.", "Við byrjum á að skoða hvað fyrirtækið gerir og hvað gesturinn á að gera næst."],
  ["Hægt er að skrá bíl til sölu eða biðja söluna um tilboð, á eigin síðu.", "Á sérstakri síðu er hægt að skrá bíl til sölu eða biðja bílasöluna um tilboð."],
  ["Við birtum ekki sölutölur og bætum ekki við nöfnum sem eru ekki sýnd.", "Við birtum ekki sölutölur og nefnum ekki aðra viðskiptavini."],
  ["Þar er pláss fyrir verkefni, fyrirspurnaform og uppsetning í Google.", "Þar er pláss fyrir verkefni og fyrirspurnaform, og uppsetning í Google fylgir."],
  ["Hann þarf að vera læstur, undir eftirliti og með afrit sem virka.", "Hann þarf að vera varinn, undir eftirliti og með afrit sem virka."],
  ["Við fylla ekki síðuna af lýsingum sem þið hafið ekki samþykkt.", "Við fyllum ekki síðuna af lýsingum sem þið hafið ekki samþykkt."],
  ["Eyðublaðið er ekki tengt við sendingu ennþá. Ekkert var sent.", "Eyðublaðið er ekki orðið virkt. Ekkert var sent."],
  ["Forsíðan sýnir einkunn frá Google og tengil á lóðina á korti.", "Forsíðan sýnir einkunn frá Google og kort sem sýnir hvar bílasalan er."],
  ["Þegar bókun og listi vinna saman lendir beiðnin á einum stað.", "Þegar bókunin fer beint í listann lendir allt á einum stað."],
  ["Mánaðarleg umsjón er hýsing, uppfærslur og smáar breytingar.", "Mánaðarleg umsjón nær yfir hýsingu, uppfærslur og smærri breytingar."],
  ["Mánaðargjaldið er ekki nýtt bókunarkerfi í hverjum mánuði.", "Áskrift að bókunarkerfi fylgir ekki mánaðargjaldinu."],
  ["Við setjum póstinn upp rétt. Það þýðir SPF, DKIM og DMARC.", "Við setjum póstinn rétt upp, með SPF, DKIM og DMARC."],
  ["Síðan þarf að líta sómasamlega út og vera fljót í notkun.", "Síðan þarf að líta vel út og vera fljót í notkun."],
  ["Þú leitar ekki í tölvupósti til að sjá hvað er óafgreitt.", "Þá þarftu ekki að leita í tölvupóstinum til að sjá hvað er óafgreitt."],
  ["er vefsíðugerðin réttari byrjun. Hún byrjar á 89.000 kr.", "er betra að byrja á vefsíðugerð, frá 89.000 kr."],
  ["ef þið viljið að við höldum hýsingu og smáum breytingum.", "ef þið viljið að við sjáum um hýsingu og smærri breytingar."],
  ["og gera erfiðara að villa á sér heimildir í ykkar nafni.", "og gera öðrum erfiðara að senda póst í ykkar nafni."],
  ["Fast tilboð segir hvað er innifalið og hvað tekur tíma.", "Í föstu tilboði kemur fram hvað er innifalið og hvað verkið tekur langan tíma."],
  ["Tvö verkefni eru opin hér: Draumabílar og Kjarnaverk.", "Hér má skoða tvö verkefni: Draumabíla og Kjarnaverk."],
  ["hvort sem fyrirtækið er í Reykjavík eða út á landi.", "hvort sem fyrirtækið er í Reykjavík eða úti á landi."],
  ["en það lokar á algengar leiðir og minnkar áhættuna.", "en það lokar algengum leiðum inn og minnkar áhættuna."],
  ["Ef þið kaupið umsjón höldum við áfram að uppfæra.", "Ef þið kaupið umsjón höldum við áfram að uppfæra vefinn."],
  ["bíl sem Draumabílar selur, eða innfluttum bíl.", "bíl sem Draumabílar selja eða bíl í innflutningi."],
  ["Nánari leit er eftir búnaði, stærð og drætti.", "Í nánari leit er hægt að leita eftir búnaði, stærð og dráttargetu."],
  ["Wobo skilar fast tilboð áður en vinna hefst.", "Wobo sendir fast tilboð áður en vinna hefst."],
  ["Hægt er að bæta síðunni á heimaskjá símans.", "Hægt er að setja síðuna á heimaskjá símans."],
  ["Í pökkunum er umsjónin bundin í 12 mánuði.", "Í pökkunum er 12 mánaða binditími á umsjóninni."],
  ["sem segja vafranum hvernig síðan má nota.", "sem segja vafranum hvernig nota má síðuna."],
  ["Frá-verð, án vsk. Restin er í tilboðinu.", "Upphafsverð, án vsk. Annað kemur fram í tilboðinu."],
  ["Ódýrara en að kaupa hvort í sínu lagi.", "Ódýrara en að kaupa hvert í sínu lagi."],
  ["fá tölvupóst þegar svona bíll kemur.", "fá tölvupóst þegar slíkur bíll kemur í sölu."],
  ["Flestir opna fyrsta hlekkinn í síma.", "Flestir sjá síðuna fyrst í síma."],
  ["Klukkustundirnar standa í tilboðinu.", "Í tilboðinu kemur fram hve margar klukkustundir þarf."],
  ["Bílar á leiðinni eru á eigin lista.", "Bílar á leiðinni eru á sérstökum lista."],
  ["Engar sölutölur eru skráðar hér.", "Hér eru engar sölutölur birtar."],
  ["Við tökum lítil verk og stærri.", "Við tökum að okkur lítil verk og stór."],
  ["Umsjón eftir afhendingu er sér.", "Umsjón eftir afhendingu er seld sér."],
  ["Kort á forsíðu vísar á lóðina.", "Kort á forsíðunni sýnir hvar bílasalan er."],
  ["Þess vegna er verðið frá-verð.", "Þess vegna er gefið upp upphafsverð."],
  ["Myndir eru hengdar við þar.", "Notandinn hengir svo myndir við póstinn."],
  ["Myndir eru svo hengdar við póstinn.", "Notandinn hengir svo myndir við póstinn."],
  ["Hvað á að gera, og hvenær.", "Hvað á að gera og hvenær?"],
  ["Verkefnin sem eru á lofti", "Verkefni sem eru komin í loftið"],
  ["Verð sem standa á síðunni", "Verðin okkar"],
  ["Skjámynd af Draumabílar.", "Skjámynd af vef Draumabíla."],
  ["Skjámynd af Kjarnaverk.", "Skjámynd af vef Kjarnaverks."],
  ["Tenging við annað kerfi", "Tengingar við önnur kerfi"],
  ["nafngreint bókunarkerfi", "tiltekið bókunarkerfi"],
  ["Vistir og samanburður", "Vistaðir bílar og samanburður"],
  ["Fjöldi síðna, áætlað", "Áætlaður fjöldi síðna"],
  ["án þess að þysja út.", "án þess að þysja inn."],
  ["Við byggjum síðuna.", "Við smíðum síðuna."],
  ["Umsjón, mánaðarlegt", "Mánaðarleg umsjón"],
  ["Kerfi með síðunni", "Sérlausnir"],
  ["og umsjón, lítil.", "og lítil umsjón."],
  ["og umsjón, meiri.", "og meiri umsjón."],
  ["Listinn á eftir", "Listinn sem tekur við"],
  ["CRM uppsetning", "CRM-uppsetning"],
  ["Umsjón, lítil", "Lítil umsjón"],
  ["Umsjón, meiri", "Meiri umsjón"]
];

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

function applySpecials(t) {
  // Process-step heading only (not "á lofti" in other sentences).
  t = t.split("<h3>Á lofti</h3>").join("<h3>Í loftið</h3>");
  t = t.split("title:`Á lofti`").join("title:`Í loftið`");
  t = t.split("title:\"Á lofti\"").join("title:\"Í loftið\"");

  // Form label only — do not touch "Segðu hvað þig vantar".
  t = t.split(">Hvað vantar<span").join(">Hvað vantar þig?<span");
  t = t.split("label:`Hvað vantar`").join("label:`Hvað vantar þig?`");
  t = t.split("children:`Hvað vantar`").join("children:`Hvað vantar þig?`");
  // bare form string if present as its own template
  t = t.replaceAll("`Hvað vantar`", "`Hvað vantar þig?`");

  // Visit-site button (accessible name is split around sr-only).
  t = t.split("Heimsækja vefsíðuna").join("Skoða vefsíðuna");

  // Form error is split around the mailto link.
  t = t.split("Sendingin tókst ekki. Sendu póst á ").join("Ekki tókst að senda. Sendu okkur frekar póst á ");
  t = t.split("Sendingin tókst ekki. Sendu póst á wobo@wobo.is.").join("Ekki tókst að senda. Sendu okkur frekar póst á wobo@wobo.is.");

  // Price sr-only labels (colon lives in a sibling text node).
  t = t.split("Verð frá, án virðisaukaskatts").join("Verð án virðisaukaskatts");
  t = t.split("Verð á mánuði, án virðisaukaskatts").join("Verð án virðisaukaskatts");

  // Verd care sentence is split around the in-page link. Add the closing period after the link.
  t = t.split("Hvað fylgir hverju stigi stendur í tilboðinu. ").join("Í tilboðinu kemur fram hvað fylgir hverju stigi. ");
  t = t.replace(
    />Sjá veföryggi og rekstur<\/a><\/p>/g,
    ">Sjá veföryggi og rekstur</a>.</p>",
  );
  t = t.replace(
    /children:`Sjá veföryggi og rekstur`}\)}/g,
    "children:`Sjá veföryggi og rekstur`}),`.`)}",
  );
  t = t.replace(
    /children:`Sjá veföryggi og rekstur`}\)\]}\)}/g,
    "children:`Sjá veföryggi og rekstur`}),`.`]})]}",
  );

  return t;
}

function applyAll(t) {
  const before = t;
  t = applySpecials(t);
  for (const [from, to] of PAIRS) {
    if (t.includes(from)) t = t.split(from).join(to);
  }
  return t;
}

const dir = path.join(root, "assets");
const jsName = fs.readdirSync(dir).find((f) => /^index-.*\.js$/.test(f));
if (!jsName) throw new Error("islenskur: fann ekki index bundle");
const jsPath = path.join(dir, jsName);
let js = fs.readFileSync(jsPath, "utf8");
const jsNext = applyAll(js);
if (jsNext !== js) {
  fs.writeFileSync(jsPath, jsNext.includes(MARK) ? jsNext : jsNext.replace("/*WOBO_FLIPCARD*/", "/*WOBO_FLIPCARD*/" + MARK));
  console.log("Islenskur: bundle uppfært.");
} else {
  console.log("Islenskur: bundle þegar rétt.");
}

let htmlN = 0;
for (const file of walk(root, (n) => n.endsWith(".html"))) {
  const html = fs.readFileSync(file, "utf8");
  const next = applyAll(html);
  if (next !== html) {
    fs.writeFileSync(file, next);
    htmlN++;
  }
}
console.log(`Islenskur: ${htmlN} HTML-skrár uppfærðar.`);

const llmsPath = path.join(root, "llms.txt");
if (fs.existsSync(llmsPath)) {
  const llms = fs.readFileSync(llmsPath, "utf8");
  const llmsNext = applyAll(llms);
  if (llmsNext !== llms) {
    fs.writeFileSync(llmsPath, llmsNext);
    console.log("Islenskur: llms.txt uppfært.");
  }
}
