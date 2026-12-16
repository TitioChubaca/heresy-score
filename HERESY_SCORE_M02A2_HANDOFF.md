# HERESY SCORE — M02A2 HANDOFF
Data: 2026-12-16
Status: implementacao e validacao offline concluidas; aguarda revisao do Hub.
Branch: m02a2/reading-state
Base: 5017faa4022a73d036a5af1dade6cdb694e5baf7.
Auditoria da retomada: branch local inicialmente limpa, sem commit M02A2 ou handoff, sem branch remota. Clone UX1 separado, nao modificado.

## Escopo e comportamento
HSPersistence.transact cria rascunho JSON, executa mutacao sincrona, chama persistActive e grava uma vez, publica rascunho no objeto raiz somente apos sucesso. Falha de mutacao ou gravacao conserva estado anterior e disco. Preserva chave heresy-score-v01, schema v4, campos desconhecidos e contratos antigos; nao substitui todos os chamadores de save.
index.html: commitReading/tryReading; inicio, pausa, retomada, cancelamento, conclusao, feedback de faixa e de capitulo, recepcao de telemetria e pull de logs passam pela transacao nos trechos alterados. Conclusao reune snapshot, tempo, marcadores, feedback anterior da reabertura e tombstone em uma gravacao; render e abertura do formulario apos sucesso. Retomada nao cria gravacao redundante quando desconectado.
book-switch: estado e limpeza legada estritamente limitada ao registro artificial sao confirmados antes da instalacao de catalogo; guardas de sessao e ponteiros Spotify mantidos.
reading-recovery: reabertura preserva copia do registro, tempo e pausa em uma transacao, confirmacao de conclusao delega ao finish original reorganizado.
scene-transition-markers: marcador em transacao, wrapper de segunda gravacao removido.
reader-ux-v3: passa selecao de feedback ao handler central sem mutar registro antes; nenhum layout alterado.
spotify-chapter-resume: commit local da retomada e identificacao da sessao por livro/capitulo/inicio. Poll ignora retorno de sessao diferente. Nenhuma alteracao de contrato de API ou acesso real.

## Testes
Windows Node 24.19.0, fixtures sinteticas. 23/23 casos Node (13 M01A/B, 5 M02A1, 5 M02A2); 6/6 cenarios Edge isolado de backup M01C; 19/19 scripts JS do CI. Total 48 verificacoes (scripts e casos/cenarios, nao contagem de assertions). Todos os tres grupos exit 0. Sintaxe dos JS alterados e script inline aprovada; diff check sem erro.
Novos casos: rollback de mutador/gravacao e identidade raiz; troca e retry com isolamento de playlists e guarda de sessao; pausa/retomada com relogio controlado; conclusao real com snapshot, notas, marcadores e retry sem duplicacao; marcacao de faixa sem duplicacao.
Harness M01A-deep adaptado para nova funcao; reading-recovery-v0183 usa finish real e acrescenta falha/retry de reabertura; reader-ux-v3 verifica delegacao e gravacao de feedback no novo caminho. Assertions comportamentais anteriores mantidas. Primeiras execucoes detectaram dependencias dos mocks e assertions de forma antiga; corrigidas e reexecutadas. Nenhuma alegacao de teste integral de todos os handlers em navegador.
Comandos: node --test tests/m01a-safety.js tests/m01a-deep-safety.js tests/m01a-offline-preparation.js tests/m01b-backup-protection.js tests/m02a1-local-persistence.js tests/m02a2-reading-state.js; node tests/m01c-browser-backup.js; 19 comandos node tests/ de .github/workflows/ci.yml.

## Limites e proximo gate
Transacao local nao desfaz comandos Spotify ja aceitos, nem garante atomicidade de chamadas externas. Ainda existem save() diretos, ajustes de inicializacao, sincronizacao e ponteiros em outros caminhos; mapear e proteger gradualmente M02A3. Rascunho JSON troca referencias aninhadas; auditar referencias retidas em callbacks assincronos. Falha de render/catalogo apos commit nao desfaz disco. Nao foi realizado teste completo da PWA, Android, cache update, Node 22, CI remoto, Python ou p2-regression fora do CI. M00 handoff ainda nao localizado. Antes de publicar, validar cache/build novo e testes integrais. Backup continua com limites M01B (JSON nao criptografado, restore apenas logs ausentes).
Main remota 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a; UX1 evoluiu independentemente para 88c5a14d936afda1493d1810126920e7cb903861 na ultima consulta. Sem merge/deploy, dados reais, Spotify/Supabase autenticados, custos ou livros privados.
Recomendacao M02A3: inventario de caminhos restantes de gravacao, seguranca de callbacks assincronos e recuperacao de render, sem mudar formato, UI ou APIs; depois M02B. Nao iniciar sem aprovacao.
