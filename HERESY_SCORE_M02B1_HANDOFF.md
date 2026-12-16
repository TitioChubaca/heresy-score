# HERESY SCORE — M02B1 HANDOFF
Data: 2026-12-16
Status: fundacao do catalogo implementada e validada; aguarda revisao do Hub.
Branch: m02b1/book-registry
Base: 8123c0a927577baac490e958195bfb07ab784204 (M02A3).

## Inventario
- scripts/book-state.js: slugs IV/V/VI, titulos, limites, estado inicial, migracao v4, labels, troca de livro; continuar autoridade do runtime nesta etapa.
- data/books.json: manifesto v2 historico, apenas IV/V, mistura metadados com progresso/editorial; nao migrado nem apagado.
- scripts/book-backup.js: mapa fixo de limites 17/25/25; restore v3/v4 e protecao existente intactos.
- scripts/book-switch.js: selecao de dados, banner, ordem, biblioteca, regras de desbloqueio; IV usa snapshot dos globais; V usa HS_FULGRIM_DATA; VI usa HS_DESCENT_DATA.
- index.html: biblioteca, labels e chaves de playlists por slug:indice; sincronizacao book_slug e chapter; estado local heresy-score-v01.
- data/eisenstein-score.js e eisenstein-compendium.js; fulgrim-score.js e extensoes; descent-of-angels.js e extensoes: dados editoriais permanecem independentes, sem leitura de texto privado.
- data/visual-registry.js, scripts/reader-foundation.js: identidade visual e tema; referencia atual warhammer-30k preservada, sem alterar CSS.
- Outros consumidores especificos: patch-v0102.js, bookvi-prelude-panel, bookvi-read-ahead, chapter-deck, dramatis-personae-v2, fulgrim-archive-curated, p2-diagnostics, private-art, reader-ux-v3, score-readiness, spotify-audit-panel, spotify-bookvi-pilot, spotify-chapter-resume, spotify-folder-guide, spotify-resilient. Migrar em fases futuras, sem substituir regras editoriais indiscriminadamente.

## Fundacao
scripts/book-registry.js publica HSBookRegistry, API somente leitura: list(seriesId?), get(slug), series(id), unit(slug,index), unitById(slug,id), playlistKey(slug,index), createRegistry({series,books}) para instancia independente.
Serie tem id, titulo, universo, tema padrao; livro tem slug, titulo, autor, seriesId, ordem, volumeLabel, themeId, unitCount, chapterCount e units. Unidade tem index numerico legado, id semantico novo, tipo, chapterNumber ou null, label. IDs semanticos sao apenas metadados; nao substituem nenhum ID persistido.
IV James Swallow: 17 unidades; V Graham McNeill: 25; VI Mitchel Scanlon: 25 unidades, 23 capitulos, Prelude index 1 e Aftermath 25. Labels e chaves das 67 unidades iguais ao legado. Autor IV e VI incorporados como metadados bibliograficos conhecidos, nao extraidos de fonte privada.
Validacao rejeita slugs/IDs invalidos, duplicatas, serie inexistente, ordem repetida na serie, indices nao consecutivos, tipos e numeros invalidos. Objetos congelados e campos explicitamente selecionados; sem importacao de dados de leitura, credenciais, arquivos ou texto. Nao e sanitizador de texto livre fornecido como titulo/label.
Instancia ficticia suporta outro universo, tema, prologo e epilogo; somente no teste. Nenhuma quarta obra real. Nao carrega o modulo em index.html ou service worker nesta fase deliberadamente; runtime, schema, backups, playlists, sincronizacao, interface, dados editoriais e caches existentes nao mudaram. HSBooks permanece intacto. Integracao e adaptador efetivo ficam para M02B2.

## Validacao
Windows Node 24.19.0, Edge headless isolado para backup.
38/38 casos Node (30 anteriores + 8 novos), 6/6 cenarios Edge M01C, 19/19 scripts JS do CI, total 63 verificacoes (scripts e casos/cenarios, nao assertions). Exit 0 nos tres grupos. Nenhum teste anterior modificado.
Novos testes: equivalencia dos tres livros; labels e chaves de todas 67 unidades; consultas invalidas; colecao ficticia isolada; ordenacao/tema; rejeicao de duplicatas e dados invalidos; imutabilidade e descarte de campos privados; preservacao de progresso, playlists e configuracao ficticios.
Comandos: node --test tests/m01a-safety.js tests/m01a-deep-safety.js tests/m01a-offline-preparation.js tests/m01b-backup-protection.js tests/m02a1-local-persistence.js tests/m02a2-reading-state.js tests/m02a3-state-consolidation.js tests/m02b1-book-registry.js; node tests/m01c-browser-backup.js; 19 comandos node tests/ em .github/workflows/ci.yml.

## Limites
Catalogo validado isoladamente, ainda nao consumido pela PWA; novo livro nao selecionavel no app real. Contagens/labels reproduzem unidades legadas, nao uma nova auditoria das edicoes literarias; IV/V classificados como capitulos conforme legado. data/books.json e outros metadados duplicados permanecem temporariamente. Nenhuma alteracao em dados reais ou integracoes autenticadas; testes offline nao certificam servidor real.
Pendencias herdadas M02A3: caminhos antigos Spotify, concorrencia entre abas, render parcial, PWA integral, Android, cache/build, Node 22, CI remoto, Python e p2-regression fora do CI. M00 handoff original nao localizado.

## Plano M02B2 (nao iniciado)
1. Carregar registro antes de HSBooks, incluir no precache e testar ordem. Usar adaptador para slugs, titulos, limites e labels, preservando comportamento legado inclusive fallback e tipos de entrada; nao alterar schema ou chaves.
2. Migrar limites do backup e selecao de livros/unidades em pequenos passos; manter guardas de sessao, acesso e spoiler. Separar carregamento de dados editoriais do manifesto publico; nao ampliar teto narrativo.
3. Comparar snapshots v3/v4, 67 chaves, troca e reload, backups, arquivo/busca, playlist e isolamento por livro. Exercitar livro ficticio somente em harness, sem novo catalogo real. Coordenar contrato visual com UX3A sem modificar sua branch.
4. Reexecutar 63 verificacoes e novas provas de integracao; checkpoint separado. Nenhum merge/deploy sem autorizacao.

Main de referencia 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a; UX3A c237bc65e5f625c447d73848a8e29e1c8b3c565f na consulta inicial. M02A3 preservado. Sem custos, livros privados, Spotify/Supabase reais ou alteracoes visuais.
