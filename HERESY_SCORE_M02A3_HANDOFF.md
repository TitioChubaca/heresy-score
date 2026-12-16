# HERESY SCORE — M02A3 HANDOFF
Data: 2026-12-16
Status: concluido no escopo incremental de consolidacao local; aguarda revisao do Hub.
Branch: m02a3/state-consolidation
Base: c21edebde58a8d23f3b95392042878ca0c7bbc2d (M02A2).
Nenhum merge, deploy ou inicio de M02B.

## O que melhorou
- HSPersistence.capture/current acompanham geracoes volateis de livro, sessao, configuracao cloud e identidade Spotify por objeto raiz. Transacoes confirmadas invalidam contextos alterados, mesmo se o leitor voltar ao livro ou sessao anterior. Nenhum campo novo no JSON persistido. Alteracoes nao relacionadas preservam operacoes validas.
- Push de log compara conteudo atual com snapshot, nao identidade de objeto, antes e depois da resposta. A tentativa mais recente por livro/capitulo prevalece no status local. Falha de gravacao nao confirma sincronizacao; falha visual depois do commit nao desfaz dados.
- Pull descarta respostas antigas, desconectadas ou de outro contexto; ignora capitulos ativos, reabertos, fora do intervalo ou de outro livro; preserva notas e status pendente local. Novos logs validos importados ficam marcados como sincronizados.
- Configuracao cloud, desconexao cloud/Spotify, codigo de recuperacao, URL de playlist, filtros e navegacao passam por transacao nos caminhos alterados. Feedback de capitulo verifica contexto do livro; confirmacao apos await nao usa alvo mutavel.
- Consulta de reproducao e retomada explicita verificam contexto de sessao/conta. A retomada verifica contexto apos a preparacao, antes do comando e depois da resposta.
- afterSaved separa falha de render de falha de persistencia nos caminhos de conclusao, reabertura, troca de livro, retomada e sincronizacao. Mantem os componentes, layout e temas existentes.
- Mantidos schema v4, chave heresy-score-v01, migracao e backup v3/v4, associacoes de playlists, arquivos de curadoria, regras de desbloqueio e contratos de API. Nenhum dado real acessado, nenhum custo.

## Evidencias
Windows, Node 24.19.0, fixtures sinteticas, Edge headless isolado para backup.
30/30 casos Node (13 M01A/B, 5 M02A1, 5 M02A2, 7 M02A3), 6/6 cenarios browser M01C, 19/19 scripts JS CI. Total 55 verificacoes, somando scripts e casos/cenarios; todos grupos exit 0.
Novos casos: geracoes e ida/volta de livro/sessao; push valido apos commit nao relacionado; resposta apos edicao e troca; concorrencia e erro antigo; quota/retry e render; pull com capitulos ativos/reabertos/invalidos e edicao pendente; desconexao e pull concorrente.
Harness antigos M01A-deep e reading-recovery receberam dependencias simuladas das novas funcoes; assertions comportamentais preservadas. Sintaxe de arquivos alterados e inline aprovada, diff check sem erros.
Comandos: node --test tests/m01a-safety.js tests/m01a-deep-safety.js tests/m01a-offline-preparation.js tests/m01b-backup-protection.js tests/m02a1-local-persistence.js tests/m02a2-reading-state.js tests/m02a3-state-consolidation.js; node tests/m01c-browser-backup.js; 19 comandos node tests/ em .github/workflows/ci.yml.

## Inventario de caminhos legados restantes (nao substituir indiscriminadamente)
- index.html: render ainda persiste; inicializacao e refresh de token/PKCE, cache de tracks, resolucao de dispositivo, inicio/retomada de reproducao, playlist ensure/sync e detectSpotifyDevice ainda tem gravacoes diretas ou respostas assincronas. Guardas adicionados nao cobrem toda cadeia interna Spotify.
- patch-v0102.js: cache de tracks, sincronizacao, filtro de arquivo, registro especial de epilogo e save de inicializacao.
- scripts/book-backup.js: save com rollback especifico M01B, manter ate teste equivalente.
- scripts/book-switch.js: auditoria e restauracao de ponteiro no batch.
- scripts/bookvi-prelude-panel.js, bookvi-read-ahead.js, score-readiness.js, spotify-bookvi-pilot.js, spotify-folder-guide.js, spotify-resilient.js, spotify-runtime-fit.js: cache, auditorias, associacoes e ponteiros. Revisar por operacao durante M02D com mocks, sem reescrever integracao agora.
- Geracoes contam mudancas feitas por transact; mutacoes legadas diretas podem nao invalidar uma ida/volta completa. Comparacao atual ainda detecta identidade diferente. Nao e garantia global de concorrencia, nem de multiplas abas. A ordem local das confirmacoes nao controla a ordem de gravacoes remotas ja enviadas; eventual serializacao/versao remota exige projeto separado e aprovacao. Comandos Spotify ja aceitos nao podem ser revertidos por transacao local.
- afterSaved informa necessidade de reabrir tela; nao implementa recuperacao automatica de DOM/catalogo parcialmente renderizado. Teste integral de falha de catalogo e protecao narrativa nessa condicao antes de publicar.
- Sete testes novos exercitam escopo e handlers cloud reais com respostas simuladas; nao cobrem toda cadeia de retomada Spotify em navegador. PWA integral, Android, atualizacao de cache, Node 22, Python e p2-regression fora do CI ainda pendentes. M00 handoff original nao localizado.
- Cache/build permanecem 0.19.1 na branch nao publicavel. Atualizar somente no gate de integracao. Backup nao criptografado e restaura apenas logs concluidos ausentes (M01B).

## Integridade e proposta M02B
Main de referencia 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a. UX1 separado, sem interferencia. M02A2 c21edeb preservado.
M02B1: inventariar metadados/IDs dos livros IV,V,VI e as dependencias de capitulos, dados editoriais, playlists e arquivo; criar registro declarativo em modulo novo, manter HSBooks como adaptador. Preservar slugs, indices numericos, Prelude/Aftermath, formato local e chaves cloud/Spotify.
M02B2: extrair selecao de dados e unidades para registro, sem abrir material selado; demonstrar livro ficticio em testes, sem adicionar livro real ou suporte publico. Testar troca, reload, backups antigos, limites, isolamento de playlists e busca/arquivo. Manter 55 verificacoes e acrescentar gates especificos. Dividir em commits pequenos, revisar antes de qualquer integracao.
M02B nao iniciado. Pendencias de integracao externa continuam reservadas a M02D e gate PWA, sem alteracao de producao.
