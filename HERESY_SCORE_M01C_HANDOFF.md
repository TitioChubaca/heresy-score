# HERESY SCORE — M01C HANDOFF
Data: 2026-12-16
Status: M01C concluido no escopo de validacao isolada; M02 aguarda aprovacao do Hub.
Branch: m01c/browser-validation
Base: 4fe93dd2e8ac337a3c76762476486462e70cbab9 (M01B).
Leitura: Descent of Angels concluido por declaracao do leitor; nenhum log real consultado ou alterado.

## Evidencia
Windows, Node 24.19.0, Microsoft Edge Chromium headless, perfil temporario exclusivo e servidor HTTP local em porta aleatoria. CSP connect-src none e proxy externo inutilizavel; nenhum acesso autenticado, nenhum dado real, nenhum custo. A pagina minima carrega scripts/book-state.js, scripts/book-backup.js e a funcao save original extraida de index.html; render e simulado. O navegador usa DOM, File input, confirm, download JSON e localStorage reais. Falha de quota injetada em Storage.prototype.setItem e removida antes de retry; nao e esgotamento fisico de disco. O processo encerrou com exit code 0.
Comando: node tests/m01c-browser-backup.js (HS_BROWSER opcional para caminho do Chromium).
6/6 cenarios aprovados:
1. Download JSON real, exclusao de marcadores ficticios globais e aninhados, preservacao de notas, feedback, sessao e outro livro; sem mutacao.
2. Upload do arquivo exportado, previa, cancelamento e roundtrip sem sobrescrever log existente.
3. Excecao QuotaExceededError simulada: estado completo e conteudo de localStorage identicos aos anteriores.
4. Retry bem-sucedido, multiplos livros, reabertura protegida, credencial de entrada excluida; reload preserva registros, sessao pausada e associacao Spotify ficticia.
5. Importacao repetida nao duplica.
6. JSON malformado recusado sem mutacao.

Regressao executada novamente em 16/12: 19/19 scripts JS do CI, 13/13 casos M01A/M01B, ambos exit code 0. Sintaxe do novo ensaio aprovada. Total 38 verificacoes (19 scripts + 13 casos + 6 cenarios de navegador). Nao alterar testes anteriores.
HS-001 e HS-002 aprovados no escopo testado. Nenhum codigo funcional alterado nesta etapa.

## Integridade e limites
Main: 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a; ultimo CI e Pages desse SHA consultados com sucesso em 16/12. M01A: 5afe13e6d2e556a1f43d38353ea662e3f8d4e63b; M01B: 4fe93dd2e8ac337a3c76762476486462e70cbab9. Branches remotas verificadas via git ls-remote. Sem merge, deploy ou alteracao de producao.
Limites: pagina de ensaio nao equivale a PWA integral, Android ou teste de atualizacao de cache; Node 22 nao reexecutado nesta rodada, CI remoto/Python/p2-regression fora da suite nao executados. Backup e JSON sem criptografia; segredo escrito deliberadamente em notas nao e detectado; apenas logs concluidos ausentes sao restaurados, nao configuracoes, sessoes ou snapshots completos. Nao usar backups reais em repo publico. M00 handoff ainda nao recuperado.
M01C atende ao gate de backup isolado; nao autoriza publicacao. Validacao integral da PWA e Android com fixtures deve preceder integracao futura.

## Proposta objetiva 0.20 / M02 (NAO iniciada)
Manter JS/PWA atual, identidade visual, chave localStorage e schema v4, contratos Spotify/Supabase e IDs existentes. Sem dependencia paga ou framework novo. Separar responsabilidades por modulos com interfaces explicitas; nao fazer reescrita total.
M02A1 (primeira mudanca): extrair contrato de leitura/gravação local de index.html para modulo de persistencia, inicialmente mantendo save como adaptador compatível. Injecao de storage para testes, um unico commit local, erro explicito, sem alterar formato ou chaves. Mapear todos os chamadores e recuperar M00 antes de reformas amplas. Gate: comparar fixtures v3/v4 antes/depois, preservar campos desconhecidos no estado local (a lista positiva aplica-se apenas ao backup), logs, sessoes, reaberturas, playlists, credenciais locais sem exportacao; todos os 38 checks, testes de falha e reload; nenhuma mudanca em UI ou integracao externa.
M02A2: centralizar operacoes de estado e migracoes idempotentes, sem apagar historico; validar falhas e compatibilidade retroativa; eliminar duplicacao somente depois de provas.
M02B: registro declarativo de livros e unidades; preservar indices numericos existentes e mapear IDs estaveis, Prelude/Aftermath; adicionar livro ficticio sem alterar motor; testar troca IV/V/VI e IDs playlist/cloud. Nenhuma migracao de banco sem autorizacao.
M02C: extrair leitura/cronometro e recuperacao de sessao; relogio injetavel; testar pausa, reload, reabertura, conclusao e troca de livro.
M02D: adaptadores Spotify/Supabase independentes da UI; simular falha, retry, concorrencia, idempotencia e isolamento por livro; sem chamadas reais.
M02E: motor editorial e antisspoiler; contratos de prontidao, cenas privadas fora do bundle, desbloqueio por campo, testes de busca/arquivo e qualidade musical.
M02F: consolidar UI e PWA, remover patches somente apos equivalencia, manifesto/cache atomicos, build ID e testes mobile offline; gate de integracao separado.
Cada subetapa: branch isolada, diff pequeno, testes antes/depois, handoff, revisao do Hub; interromper se houver regressao. Nenhuma publicacao automatica.
M02 permanece bloqueado ate aprovacao.
