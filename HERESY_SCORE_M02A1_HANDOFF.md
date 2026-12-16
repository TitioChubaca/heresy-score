# HERESY SCORE — M02A1 HANDOFF
Data: 2026-12-16
Status: separacao da persistencia implementada e validada offline; aguarda revisao.
Branch: m02a1/local-persistence
Base: 6857cb7beee25dee6d96f09d75208e4e60814670 (M01C).
Autorizacao: "prossiga" interpretado como inicio apenas do M02A1.

## Mudanca
scripts/local-persistence.js define HSPersistence.load(storage,key,fallback,books) e save(storage,key,state,books). index.html delega carga e save ao modulo mantendo o adaptador global save(), chave heresy-score-v01, schema v4, migracao HSBooks e serializacao JSON integral. Uma gravacao setItem; erros propagados, sem fallback destrutivo. Nao altera a politica de mutacao em memoria de save fora do backup: atomicidade geral de estado fica para M02A2. HS-001/002 e book-state.js intactos.
sw.js inclui o novo modulo na lista essencial. Cache ID e versao permanecem 0.19.1 nesta branch nao publicavel; antes de publicar, novo ID de cache/build e teste de atualizacao atomica obrigatorios.
Mapeamento: save() central usado em index.html, book-backup, book-switch, bookvi-prelude-panel, bookvi-read-ahead, reading-recovery, scene-transition-markers, score-readiness, spotify-bookvi-pilot, spotify-chapter-resume, spotify-folder-guide, spotify-resilient, spotify-runtime-fit. PKCE verifier/state e ajustes de retratos usam chaves separadas e ficaram fora do escopo. Nenhuma mudanca em UI, Spotify, Supabase ou dados reais.

## Testes executados
Node 24.19.0 / Windows. 19/19 scripts JS do CI, 13/13 casos M01A/M01B, 6/6 cenarios Edge isolado M01C e 5/5 novos casos M02A1. Total 43 verificacoes aprovadas (19 scripts + 24 casos/cenarios).
Novos casos: equivalencia de carga/gravação v3 e v4 nos tres livros; fallback e JSON malformado sem escrita; falha de quota e retry com um commit; ordem de script e precache. Comparacao byte a byte do JSON serializado com comportamento legado; campos desconhecidos, credenciais locais ficticias, registros, sessoes e playlists preservados.
M01B/M01C harness ajustados exclusivamente para carregar o novo modulo e verificar delegacao ao save real; assertions comportamentais mantidas. M01A intacto. Sintaxe JS alterada e script inline aprovadas; primeiro comando auxiliar de parse tinha erro de escape, corrigido e reexecutado. Diff check sem erros. Nenhum arquivo MOBI/EPUB/private_extracted rastreado encontrado.
Comandos: node --test tests/m02a1-local-persistence.js; node --test tests/m01a-safety.js tests/m01a-deep-safety.js tests/m01a-offline-preparation.js tests/m01b-backup-protection.js; node tests/m01c-browser-backup.js; 19 comandos de .github/workflows/ci.yml.

## Limites e proximo gate
Nao executados: PWA integral, Android, troca de cache real, Node 22, CI remoto, Python e p2-regression fora do CI. M00 handoff nao localizado em arquivos/historico consultados; recuperar antes de reforma ampla. Manter versao publicada intacta; main remota confirmada 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a, M01C remoto confirmado 6857cb7. Sem merge/deploy, custos, servicos autenticados ou livros privados.
Proposta M02A2: definir transacao de estado explicita, centralizar operacoes e migracoes idempotentes preservando formato, testar rollback integral para outros chamadores, recarga e dados desconhecidos. Nao iniciar sem revisao/aprovacao.
