/* node tests/visual-archive-v1.js — never uses private book source or credentials. */
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ctx={window:{}};
vm.runInNewContext(read("data/descent-of-angels.js"),ctx);
assert.equal(ctx.window.HS_DESCENT_DATA.people.length,0);
assert.equal(ctx.window.HS_DESCENT_DATA.archive.length,0);
vm.runInNewContext(read("data/visual-registry.js"),ctx);
const api=ctx.window.HSReaderVisuals,book=ctx.window.HS_DESCENT_DATA;
assert(api&&api.schema===3);
assert.equal(api.known("descent-of-angels",0).length,0,"No records before the Prelude");
assert.equal(api.known("descent-of-angels",1).length,6,"Prelude already mentions Aldurukh, Caliban, Northwilds and Order leadership");
assert.equal(api.known("descent-of-angels",2).length,9,"Book VI Chapter 1 introduces Zahariel, Cypher and Ramiel");
assert.equal(api.known("descent-of-angels",3).length,13,"Book VI Chapter 2 introduces Nemiel, Amadis and Circle Chamber");
assert.equal(api.known("descent-of-angels",4).length,16,"Book VI Chapter 3 introduces Attias and Eliath");
assert.equal(api.known("descent-of-angels",6).length,16,"No unverified extra people through Chapter 5");
assert.equal(api.known("fulgrim",25).length,0,"Do not bleed Book VI art into other books");
assert.equal(api.theme("a-future-book").name,"Arquivo de leitura","Generic theme fallback for other genres");
const entries=Array.from(api.known("descent-of-angels",6));
const ids=entries.map(e=>e.id);
assert.equal(new Set(ids).size,16,"Unique previously known dossier IDs");
assert.equal(entries.filter(e=>e.kind==="character").length,10);
assert.equal(entries.filter(e=>e.kind==="place").length,6);
assert.equal(book.people.length,13,"Dramatis includes earlier and newly documented known people through Chapter X");
assert.equal(book.archive.length,6,"Universe archive includes Endriago");
assert.equal(book.relations.length,2);
assert.equal(api.known("descent-of-angels",8).length,19,
 "No secondary person unlocks before their actual early appearance");
assert.equal(api.known("descent-of-angels",11).length,19);
assert(book.people.filter(p=>p.art?.columns===4&&p.art?.rows===2).length===7);
assert(api.characterAtlas.endsWith("caliban-characters-v0190.webp"));
const atlas=fs.readFileSync(path.join(__dirname,"..",api.characterAtlas.replace(/^\.\//,"")));
assert.equal(atlas.toString("ascii",0,4),"RIFF");
assert.equal(atlas.toString("ascii",8,12),"WEBP");
assert(atlas.length>15000&&atlas.length<250000);

assert.equal(book.people.filter(p=>p.art?.kind==="reconstruction").length,9);
assert.equal(book.archive.filter(p=>p.art?.kind==="reconstruction").length,2);
assert.equal(book.people.filter(p=>!p.art&&p.artStatus==="NO_SAFE_IMAGE_VERIFIED").length,4,
 "Secondary figures remain explicitly unillustrated rather than mislabeled");
assert.equal(book.archive.filter(p=>!p.art).length,4);
assert(book.people.every(p=>p.unlock<=11&&p.facts.every(f=>f.ch<=11)));
assert(book.archive.every(p=>p.unlock<=11));
assert(!entries.some(e=>["sar-hadariel","lord-sartana","israfael"].includes(e.id)),
 "Do not unlock people listed in the novel frontmatter before they appear");
assert(api.officialBookArt.url.startsWith("https://www.warhammerart.com/"));
assert.equal(api.officialBookArt.license,"reference_link_only",
 "Publisher illustration may be linked, not republished as a portrait");
assert.equal(book.scores[1].length,6);
assert.equal(book.scores[6].length,8);
assert.equal(book.scores[7],undefined,"Visual registry must not publish future music");
const file=api.asset.replace(/^\.\//,"");
const photo=fs.readFileSync(path.join(__dirname,"..",file));
assert(file.startsWith("assets/visuals/")&&file.endsWith(".webp"));
assert.equal(photo.toString("ascii",0,4),"RIFF");
assert.equal(photo.toString("ascii",8,12),"WEBP");
assert(photo.length>5000&&photo.length<250000);
const svg=read(api.backupAsset.replace(/^\.\//,""));
assert.match(svg,/<svg/);
assert.match(svg,/<\/svg>/);
assert.equal((svg.match(/clip-path="url\(#(?:a|b|c|d)\)"/g)||[]).length,4);
assert(!/<image\b[^>]*https?:/i.test(svg),"Local original art only; no remote hotlinks");
const html=read("index.html"),sw=read("sw.js"),css=read("styles/reader-foundation.css");
const after=(x,y)=>html.indexOf(x)>html.indexOf(y);
assert(after('src="./data/visual-registry.js"','src="./data/descent-of-angels.js"'));
assert(after('src="./scripts/book-switch.js"','src="./data/visual-registry.js"'));
assert(after('src="./scripts/visual-archive-ui.js"','src="./scripts/reader-ux-v3.js"'));
assert(after('src="./scripts/reader-foundation.js"','src="./scripts/visual-archive-ui.js"'));
for(const p of [
 "data/visual-registry.js","scripts/visual-archive-ui.js",
 "scripts/reader-foundation.js","styles/reader-foundation.css",
 "assets/visuals/caliban-first-archive.svg",
 "assets/visuals/caliban-first-archive.webp",
 "assets/visuals/caliban-characters-v0190.webp"
])assert(sw.includes('"./'+p+'"'),"PWA must precache "+p);
assert.match(sw,/heresy-score-v0190/);
assert.match(read("scripts/app-build.js"),/version:"0\.19\.0"/);
assert(css.includes("grid-template-columns:minmax(0,1fr)!important"),
 "Chapter actions stack vertically on small screens");
assert(css.includes("#now.hs-mini .now-controls"),"Compact player action grid must be defined");
const ui=read("scripts/visual-archive-ui.js");
assert(ui.includes("maxClearance()")&&ui.includes("registry.known"),
 "UI must enforce unlock status at render time");
assert(ui.includes('setView(view)'),"Archive shortcut should preserve dedicated navigation");
console.log("PASS 13 known people, 6 places, 9 illustrated people, accurate source unlocking and seven offline original portrait tiles.");
