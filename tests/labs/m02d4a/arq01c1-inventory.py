"""Static inventory of legacy writer and handler surfaces. No source excerpts or editorial data."""
import re, subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[3]
files=subprocess.check_output(["git","ls-files","index.html","patch-v0102.js","scripts/*.js","sw.js"],cwd=root,text=True).splitlines()
patterns={
 "storage":r"\b(?:localStorage|sessionStorage|storage)\s*\.\s*(?:setItem|removeItem|clear)\s*\(|\bindexedDB\b",
 "state":r"\b(?:state|draft|d|s)\.(?:done|active|books|spotify|cloud)\s*(?:\[[^\]\r\n]+\]|\.[A-Za-z_$][\w$]*)*\s*(?:=(?!=)|\+=|\+\+)|\bdelete\s+(?:state|draft|d|s)\.",
 "commit":r"\b(?:save|tryReading|commitReading|persistActive|transact|applyMissing)\s*\(",
 "transport":r"\b(?:fetch|cloudRequest|cloudPushChapter|cloudPullLogs|cloudSyncAll|spotifyFetch|spotifyRequest|sendBeacon)\s*\(",
 "handler":r"\.(?:onclick|onchange|oninput|onsubmit|onmessage|onload)\s*=|\baddEventListener\s*\(|\b(?:setTimeout|setInterval)\s*\(",
 "wrapper":r"\b(?:window\.)?(?:save|render|finish|start|pause|resume|cloudPullLogs|cloudPushChapter|spotifyFetch|spotifyRequest)\s*=\s*(?:async\s*)?function|\b(?:original|orig|base)[A-Z][A-Za-z0-9_$]*\b",
 "artifact":r"\b(?:caches\.open|cache\.put|cache\.addAll|importScripts|createObjectURL|download|innerHTML)\b"
}
allowed={"scripts/book-registry.js","scripts/book-state.js","scripts/local-persistence.js","scripts/reading-engine.js","scripts/integration-contracts.js","scripts/sync-conflict-recovery.js","scripts/consolidated-sync.js","scripts/arq-contracts.js","scripts/spotify-operation-safety.js"}
def ranges(items):return ", ".join(map(str,items)) or "-"
out=["# ARQ01C1 — Inventário estático reproduzível de escritores e handlers","",
"Busca sobre arquivos rastreados; apresenta apenas caminhos e números de linhas, não trechos de fonte, notas ou conteúdo editorial. Marcadores são candidatos de revisão (incluem falsos positivos), não prova de call graph exaustivo.","",
"| Arquivo | Gate shell | Storage | State | Commit | Transport | Handler/timer | Wrapper/alias | Artifact |","|---|---|---|---|---|---|---|---|---|"]
count=0
for f in files:
 lines=(root/f).read_text(encoding="utf-8-sig").splitlines()
 hits=[[i for i,line in enumerate(lines,1) if re.search(rx,line)] for rx in patterns.values()]
 if not any(hits):continue
 count+=1
 out.append("| "+f+" | "+("permitido: controlador/contrato" if f in allowed else "excluido do bundle")+" | "+" | ".join(ranges(x) for x in hits)+" |")
out+=["",f"Total: {len(files)} arquivos rastreados inspecionados; {count} com marcadores.","","As funções permitidas permanecem acessíveis apenas pelo host de ensaio cooperativo. A view opaca não executa comandos. Escritores diretos e scripts de runtime legado não são carregados. Análise dinâmica de aliases e todos handlers em produção segue como gate operacional."]
(root/"docs/HERESY_SCORE_ARQ01C1_WRITER_INVENTORY.md").write_text("\n".join(out)+"\n",encoding="utf-8")
print(f"INVENTORY {len(files)} scanned; {count} candidate files")
