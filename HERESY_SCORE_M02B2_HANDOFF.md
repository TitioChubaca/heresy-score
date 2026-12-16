# HERESY SCORE — M02B2 HANDOFF
Data: 2026-12-16
Branch: m02b2/book-integration
Base: 63ca08d63a9221a4599d38fa92caa87e491d56ed
Status: integracao incremental validada offline; aguarda revisao do Hub.

## Entrega
- index.html carrega book-registry antes de book-state; sw.js inclui registro no precache essencial.
- HSBooks permanece adaptador do runtime, com createBookState(registry), metadata(slug), unitLimits() e validSlugs derivados do registro. Migracao usa titulos e contagem de unidades; conserva schema 4, chave local, defaults, rating historico e peculiaridade de chapterCount existente de Fulgrim. Labels consultam registro com fallback legado inclusive entradas numericas nao inteiras.
- Backup usa unitLimits() sem alterar formato v3/v4, allowlist, preview, rollback ou regras de restore. Limites 17/25/25.
- book-switch consulta slugs validos e volume do registro; carregamento editorial, guardas de sessao, desbloqueio e componentes visuais permanecem especificos. Entradas desconhecidas existentes sao preservadas mas nao selecionaveis pelo motor.
- Nome Spotify usa titulo/volume do registro, mantendo nomes, chaves slug:indice e associacoes anteriores. Nenhuma alteracao de API, dados editoriais ou estrutura persistida.
- Fixture de outro universo usa o motor real em instancia independente, troca entre dois livros ficticios, grava sessao pausada, recarrega e recupera historico e playlist. Nenhuma obra nova no catalogo real.

## UX3A — comparacao somente leitura
Referencia remota c237bc65e5f625c447d73848a8e29e1c8b3c565f, prototypes/ux3a/contract.js e docs/HERESY_SCORE_UX3A_HANDOFF.md consultados via git fetch/show, sem checkout ou alteracao da branch.
Contrato snapshot v1: slug -> id; title/author/order equivalentes; seriesId -> nome via registry.series; unitCount -> totalUnits (VI 25, nao chapterCount 23). volumeLabel/imperialNumeral exigem adaptador; themeId nao equivale a colors/artApproved. Status done/reading/new, progress inteiro, completedUnits, currentUnit, updatedAt, activeId, lastCompletedId, collectionLabel, sync e capabilities dependem de projecao autorizada do estado, nao do manifesto. Nao confundir livro selecionado com sessao ativa; status historico nao garante 100%. Archive apenas registros desbloqueados, aprovacao de arte explicita, IDs por livro; nunca enviar registros bloqueados, tokens ou notas privadas. Nenhuma integracao visual implementada.

## Evidencias
Node 24.19.0 Windows; dados sinteticos, Edge headless isolado para backup.
43/43 casos Node (38 anteriores + 5 novos), 6/6 cenarios browser M01C, 19/19 scripts JS do CI; total 68 verificacoes, somando casos/cenarios e scripts. Todos grupos exit 0. Sintaxe dos JS alterados e inline aprovada; diff check sem erros.
Novos casos: paridade JSON exata com implementacao M02B1 para 32 combinacoes de schema, livro e contagem; labels e nomes Spotify de 67 unidades comparados ao codigo original; motor ficticio com troca, persistencia e sessao pausada; preservacao de entrada desconhecida sem selecao; ordem de scripts e cache. Teste novo usa git show do checkpoint fixo, requer historico Git disponivel.
Harness antigos ajustados apenas para carregar registro antes do estado, incluindo fixture browser; assertions anteriores mantidas.
Comandos: node --test tests/m02b2-book-integration.js; node --test tests/m01a-safety.js tests/m01a-deep-safety.js tests/m01a-offline-preparation.js tests/m01b-backup-protection.js tests/m02a1-local-persistence.js tests/m02a2-reading-state.js tests/m02a3-state-consolidation.js tests/m02b1-book-registry.js; node tests/m01c-browser-backup.js; 19 comandos node tests/ em .github/workflows/ci.yml.

## Limites e proxima etapa
Motor aceita metadados de outro universo no harness, nao significa suporte integral de UI, musica ou arquivo para nova obra. Dados editoriais, seletores visuais e wrappers de IV/V/VI, manifesto historico data/books.json, regras de desbloqueio e integracoes ainda especificos; nao foram alterados. Slugs constantes legados IV/V/VI permanecem como aliases. Nao houve nova auditoria literaria.
PWA integral, Android, upgrade de cache/build, Node 22, CI remoto, Python e p2-regression fora do CI pendentes. Cache ainda v0191; branch nao publicavel antes do gate. Pendencias M02A3 de gravacoes Spotify, concorrencia remota, abas e render parcial permanecem.
Proposta M02C: separar motor de leitura da interface em pequenos passos; centralizar sessao, timer, conclusao e reabertura, usar unidades do registro sem alterar IDs, testar pausa/reload/falha e compatibilidade com backups. Depois M02D integracoes, M02E curadoria e M02F UX/PWA. Nao iniciar sem autorizacao do Hub.
Main 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a e UX3A c237bc65e5f625c447d73848a8e29e1c8b3c565f preservados na consulta inicial. Sem merge/deploy, dados reais, Spotify/Supabase autenticados, custos ou arquivos privados.
