# ARQ01C1 — Inventário estático reproduzível de escritores e handlers

Busca sobre arquivos rastreados; apresenta apenas caminhos e números de linhas, não trechos de fonte, notas ou conteúdo editorial. Marcadores são candidatos de revisão (incluem falsos positivos), não prova de call graph exaustivo.

| Arquivo | Gate shell | Storage | State | Commit | Transport | Handler/timer | Wrapper/alias | Artifact |
|---|---|---|---|---|---|---|---|---|
| index.html | excluido do bundle | 240, 280 | 99, 100, 101, 102, 103, 104, 169, 173, 212, 218, 222, 228, 231, 232, 240, 282, 291, 297, 298, 304, 311, 313, 314, 317, 319, 320, 325, 329, 331, 333, 337, 338, 360, 363, 394, 395 | 106, 107, 140, 142, 169, 173, 206, 222, 228, 231, 232, 240, 241, 282, 299, 312, 315, 317, 319, 320, 323, 331, 333, 337, 338, 376, 388, 394, 395 | 115, 120, 146, 148, 165, 179, 187, 194, 203, 231, 241, 253, 394, 395, 397 | 111, 117, 119, 120, 140, 248, 333, 334, 335, 336, 381, 384, 393, 394, 395, 396, 397 | 133 | 114, 115, 117, 118, 119, 120, 121, 140 |
| patch-v0102.js | excluido do bundle | - | 5, 6, 7, 123, 171, 172, 173, 347 | 123, 174, 221, 350, 359 | - | 185, 221, 244, 347 | 307, 309, 323, 325, 332, 333, 334 | 232, 238, 242, 243, 314 |
| scripts/archive-search-v2.js | excluido do bundle | - | - | - | - | 39, 40 | - | 8 |
| scripts/book-backup.js | excluido do bundle | - | 127, 135, 140 | 128, 138 | - | 96, 104, 108, 122 | - | 8, 102, 103 |
| scripts/book-state.js | permitido: controlador/contrato | - | 22, 48, 54, 55, 60, 80, 81, 82, 84, 85, 86, 87 | 59, 78 | - | - | - | - |
| scripts/book-switch.js | excluido do bundle | - | 40, 112, 113, 122, 123, 184, 185, 237 | 43, 114, 124, 180, 237 | - | 91, 101, 204, 213, 214 | 47, 48, 49, 53 | 195, 200 |
| scripts/bookvi-prelude-panel.js | excluido do bundle | - | 61, 62 | 63 | - | 41, 52 | 88 | - |
| scripts/bookvi-read-ahead.js | excluido do bundle | - | 116, 117, 184, 185 | 118, 186 | - | 33, 131, 200, 202, 214, 215, 218 | 204 | 12 |
| scripts/chapter-deck.js | excluido do bundle | - | - | - | - | 114, 115, 116, 117, 119, 120, 126 | 127 | 10, 13 |
| scripts/compact-reader.js | excluido do bundle | - | - | - | - | 28 | - | - |
| scripts/consolidated-sync.js | permitido: controlador/contrato | 58 | 88, 92, 94, 109, 118, 126, 168 | - | - | - | - | - |
| scripts/dramatis-personae-v2.js | excluido do bundle | - | - | - | - | 62, 63 | 80, 82 | 9 |
| scripts/feedback-direction.js | excluido do bundle | - | - | - | - | 19 | 26, 28, 40, 42, 56, 58 | - |
| scripts/fulgrim-archive-curated.js | excluido do bundle | - | - | - | - | 42 | 63, 64, 65 | - |
| scripts/integration-contracts.js | permitido: controlador/contrato | - | - | - | - | 42 | - | - |
| scripts/local-persistence.js | permitido: controlador/contrato | 9 | - | 7, 8, 27, 31 | - | - | - | - |
| scripts/p2-diagnostics.js | excluido do bundle | 22 | - | - | - | 33, 34 | - | 5 |
| scripts/portrait-compendium-help.js | excluido do bundle | - | - | - | - | 28, 33, 39, 40 | 38 | - |
| scripts/portrait-crop.js | excluido do bundle | 32, 36, 37 | - | - | - | 35, 36, 37, 38, 39 | 8 | 12, 33 |
| scripts/portrait-import-v1.js | excluido do bundle | 4 | - | - | - | 14 | - | 9, 13 |
| scripts/portrait-pack.js | excluido do bundle | 8 | - | - | - | 10 | - | 5 |
| scripts/private-art.js | excluido do bundle | 14 | - | - | - | 59, 70, 72, 73 | - | 11, 42 |
| scripts/reader-foundation.js | excluido do bundle | - | - | - | - | - | 55 | - |
| scripts/reader-ux-v3.js | excluido do bundle | - | - | - | - | 111, 137, 144, 287, 294 | 127, 129, 136, 139, 143, 146, 154, 156, 173, 177, 312, 313 | - |
| scripts/reading-engine.js | permitido: controlador/contrato | - | 40, 41, 42, 47, 48, 68, 80, 83 | - | - | - | - | - |
| scripts/reading-recovery.js | excluido do bundle | - | - | 67 | - | 27, 35, 42, 63, 79, 106, 117 | 34, 36, 51, 85, 87, 122 | - |
| scripts/scene-transition-markers.js | excluido do bundle | - | 23 | 23 | - | 16 | 41, 43, 54, 56 | - |
| scripts/score-readiness.js | excluido do bundle | - | 15, 16, 17 | 20, 30 | - | - | 9, 11, 23, 42, 43, 44 | - |
| scripts/spotify-audit-panel.js | excluido do bundle | - | - | - | 56 | 70, 83, 106, 108 | - | 8 |
| scripts/spotify-bookvi-pilot.js | excluido do bundle | - | 180, 181, 188, 189, 191, 192, 193, 194, 201, 202, 204, 205, 206 | 71, 195, 207 | - | 15 | - | - |
| scripts/spotify-chapter-resume.js | excluido do bundle | - | 99, 100, 101, 102, 103, 104, 105, 106 | 98, 126 | - | 139, 143, 149, 150 | 122, 136 | - |
| scripts/spotify-folder-guide.js | excluido do bundle | - | 67, 68 | 71 | - | 30 | - | 10 |
| scripts/spotify-read-adapter.js | excluido do bundle | - | - | - | 16 | 20 | - | - |
| scripts/spotify-resilient.js | excluido do bundle | - | 27, 28, 29, 30 | 31 | - | - | - | - |
| scripts/spotify-runtime-fit.js | excluido do bundle | - | 151, 164, 165, 192, 193, 194, 277, 278, 279, 280, 293, 297, 298 | 166, 196, 274, 282, 300 | - | 13 | 83, 177 | - |
| scripts/supabase-sync-foundation.js | excluido do bundle | - | 47, 70, 88 | - | - | - | - | - |
| scripts/sync-conflict-recovery.js | permitido: controlador/contrato | 47 | 111, 115, 130 | 90 | - | - | - | - |
| scripts/visual-archive-ui.js | excluido do bundle | - | - | - | - | 48, 83, 177 | 140, 141, 142, 143, 163, 166, 169, 172, 175, 176 | - |
| sw.js | excluido do bundle | - | - | - | 12, 19, 32, 56, 66 | 7, 24, 44 | - | 8, 14, 20, 32, 51, 57, 67 |

Total: 47 arquivos rastreados inspecionados; 39 com marcadores.

As funções permitidas permanecem acessíveis apenas pelo host de ensaio cooperativo. A view opaca não executa comandos. Escritores diretos e scripts de runtime legado não são carregados. Análise dinâmica de aliases e todos handlers em produção segue como gate operacional.
