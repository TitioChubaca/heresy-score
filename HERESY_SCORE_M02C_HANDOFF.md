# HERESY SCORE — M02C HANDOFF
Data: 2026-12-16
Branch: m02c/reading-engine
Base: 0b770eb09b7a3a16de2e767eca7cfae08b2f6ec4
Status: motor de leitura extraido e validado offline.

## Entrega
scripts/reading-engine.js: operacoes sincronas sobre rascunho, sem DOM, rede ou acesso direto ao armazenamento. elapsed, start, pause, resume, finish, reopen, cancel, makePausedSession, latestDone e recentlyFinished. Inicio valida unidade no registro; pausa/retomada preservam tempo; conclusao preserva snapshot, telemetria, notas, avaliacoes conhecidas, marcadores e tombstone de reabertura. Interface continua responsavel por confirmacoes, render e integracao musical; chamadas passam por persistencia transacional M02A. Modulo carregado antes dos handlers e incluido no precache.
reading-recovery.js usa modelo extraido, mantendo API HSReadingRecoveryModel, dialogos e guardas. spotify-chapter-resume usa motor para retomar cronometro. index.html usa motor para cronometro, inicio, pausa, retomada, conclusao, cancelamento e retomada passiva. Inicio verifica unidade e contexto de livro/sessao antes de aceitar resposta assincrona. Nenhuma mudanca de layout, tema, IDs, schema ou chaves musicais.
Correcoes deliberadas: reabertura copia marcadores de cena; cancelar sessao reaberta restaura registro arquivado e remove tombstone, em vez de deixar log suspenso. Cancelamento de sessao comum continua sem criar registro. Sem nova obra.

## Evidencias
Windows Node 24.19.0; dados ficticios; 50/50 casos Node (43 anteriores + 7 novos), 6/6 cenarios Edge isolado de backup, 19/19 scripts JS CI; total 75 verificacoes (casos/cenarios e scripts), tres grupos exit 0.
Novos testes: ciclo inicio/pausa/conclusao para todas 67 unidades incluindo Prelude/Aftermath; inicio invalido e duplicado; pausa/reload/repeticao/retomada; reabertura com tempo exato, notas, feedback, marcadores e posicao musical; cancelamento com recuperacao; falha de quota e retry nas seis operacoes; independencia do DOM/rede e ordem de carregamento.
Harness M01A-deep, M02A2 e reading-recovery adaptados para carregar novo modulo. Assertions anteriores preservadas.
Comandos: node --test tests/m01a-safety.js tests/m01a-deep-safety.js tests/m01a-offline-preparation.js tests/m01b-backup-protection.js tests/m02a1-local-persistence.js tests/m02a2-reading-state.js tests/m02a3-state-consolidation.js tests/m02b1-book-registry.js tests/m02b2-book-integration.js tests/m02c-reading-engine.js; node tests/m01c-browser-backup.js; 19 comandos node tests/ em .github/workflows/ci.yml.

## Limites
Motor puro opera sobre rascunho; persistencia atomica depende de HSPersistence.transact. Interface ainda controla disponibilidade editorial e confirmacoes; motor nao autoriza acesso narrativo por si. Teste de ciclo das 67 unidades nao implica desbloqueio de conteudo. Retomada e sincronizacao Spotify ainda tem efeitos externos e caminhos legados; protecao local nao garante ordem remota. Teste de reload do motor usa armazenamento simulado; navegador real testado para backup, nao ciclo integral de leitura. Cancelamento reaberto recupera log original, descartando progresso adicional da sessao cancelada, nao cria novo log. PWA integral, Android, cache upgrade/build, Node 22, CI remoto, Python e p2-regression fora do CI pendentes. Cache permanece v0191 em branch nao publicavel. Nenhum acesso autenticado, dado real, custo, merge ou deploy.

## Proposta M02D
Separar integracoes Spotify/Supabase do motor em adaptadores, primeiro inventario de comandos e gravacoes restantes (M02A3); definir contratos de operacao e respostas, simular erros 401/403/429, indisponibilidade, respostas atrasadas, troca de livro e desconexao. Manter leitura independente de disponibilidade externa; preservar identidade de playlist, auditoria e protecao narrativa. Priorizar testes de idempotencia e recuperacao local; nao presumir atomicidade remota. Dividir M02D em checkpoints pequenos e autorizar qualquer teste autenticado separadamente. Nao iniciar M02D sem revisao do Hub.
Main 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a; UX3B0 057489387f04aef4bce5a542986c4d21efbb93e9 na consulta inicial, sem interferencia visual.
