"use strict";
// Source-only inventory from pinned git commit. Emits identifiers, paths and line numbers, never source values.
const {execFileSync}=require("node:child_process"),crypto=require("node:crypto"),fs=require("node:fs"),path=require("node:path");
const repo=path.resolve(__dirname,"../.."),legacy="39957fed7b6e1c581ec99cd89dc1fc5c4f74220a";
const git=(...args)=>execFileSync("git",args,{cwd:repo,maxBuffer:32*1024*1024});
const names=git("ls-tree","-r","--name-only",legacy).toString("utf8").trim().split(/\r?\n/);
const candidates=names.filter(n=>n==="index.html"||n==="supabase/schema.sql"||n==="manifest.webmanifest"||/^(?:scripts\/|data\/)?[^/]+\.js$/.test(n));
const fields=/\bstate(?:\?\.|\.)[A-Za-z_$][\w$]*(?:(?:\?\.|\.)[A-Za-z_$][\w$]*)*/g;
const persistence=/\b(?:localStorage|sessionStorage|indexedDB|caches)\.(?:getItem|setItem|removeItem|open|delete|keys)\s*\(/g;
const effects=/\b(?:save|cloudRequest|cloudPushChapter|cloudSyncAll|cloudPullLogs|spotifyApi|spotifyToken|spotifySyncChapter|spotifyStartPlaylist|spotifyResolveDevice|spotifyPause|spotifyResume|spotifyNext|spotifyPrev|spotifyFinalCue|fetch)\s*\(/g;
const source=[];
for(const n of candidates){
 const b=git("show",legacy+":"+n),s=b.toString("utf8"),out={path:n,sha256:crypto.createHash("sha256").update(b).digest("hex"),fields:{},storageCalls:{},effectCalls:{}};
 for(const [re,key] of [[fields,"fields"],[persistence,"storageCalls"],[effects,"effectCalls"]]){
  for(const m of s.matchAll(re)){const name=m[0].replace(/\s*\($/,"").replaceAll("?.",".");const line=s.slice(0,m.index).split("\n").length;(out[key][name]??=[]).push(line)}
  for(const k of Object.keys(out[key]))out[key][k]=[...new Set(out[key][k])];
 }
 source.push(out);
}
const out={legacyCommit:legacy,method:"lexical source index, not an AST or exhaustive runtime proof; aliases/computed fields documented in handoff",files:source};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(out,null,2)+"\n");else console.log(JSON.stringify(out));
console.log("D1 INVENTORY "+source.length+" source files indexed; metadata only");
