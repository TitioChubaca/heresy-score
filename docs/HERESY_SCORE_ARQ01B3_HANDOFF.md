# Heresy Score — ARQ01B3 | Consolidação experimental da candidata v0.20

Data: 2026-12-17
Branch: arq01b3/candidate-lab
Base: 2b5e747baa73b8680db4e4120ab8a75dbd0e37be (ARQ01B2)
Referências: ARQ01B1 1608ab6, SEC02B3 1b70fd9/5094776, UX3B3 8bf929e, ARQ01A bfd518d.
Escopo: laboratório sintético em loopback. Não é release 0.20, migração nem autorização operacional.

## 1. Implementação e procedência

| Componente | Origem / mudança efetiva |
|---|---|
| BookRegistry, HSBooks, HSPersistence, HSReadingEngine | Reutilizados sem alteração; registro original de 67 unidades, slugs, IDs e playlistKeys. |
| HSConsolidatedSync v2 | Reutilizado sem alteração; único diário de leitura, CAS, recibo e conflitos. |
| arq01b3-policy.js | Política de escritor único e migração explícita v1→v2, usando os validadores e o motor existentes. |
| arq01b2-client.js | Gate de escrita, Web Lock compartilhado com o sync, baseline, identidade capturada; limita concessão narrativa local durante reopen; gateway musical exclusivamente para ensaio. |
| arq01b2-backup.js | Reutilização da projeção e restore B2, associação sintética por playlistKey original, sem credenciais; teste real de armazenamento no navegador. |
| spotify-operation-safety.js | M02D2B: opção de diário musical durável, intenção persistida antes de transporte, recuperação por observação; modo original preservado para regressões. |
| arq01b3-mock-spotify.js | Simulador em memória com sete comandos, escopo por leitor/unidade, recibo de intenção e contador de efeitos; nenhum endpoint Spotify real. |
| arq01b2-authority.js | Mesmo bridge e identidade SQL, rota mock com autorização musical conferida na origem; não altera política narrativa por efeito musical. |
| arq01b2-view.js | DTO distingue prefixo narrativo conservador local da preparação musical concedida pelo servidor; view permanece sandbox, passiva e reversível. |
| arq01b3-run.js / browser.py | Ensaio opt-in HS_ARQ01B3=1 executado após B2 dentro do mesmo runner descartável. |

Não alterados: index.html, sw.js publicado, SQL do laboratório, RLS/schema real, BookRegistry, motor, curadoria, arquivos editoriais, playlists, pipeline de CI, main. Nenhum merge/cherry-pick de SEC/UX. O bundle neutro existente usa apenas módulos permitidos; a fixture não representa segundo aplicativo operacional. Nenhum comando de Home/Biblioteca é conectado ao escritor ou Spotify. Os comandos do harness existem para provas sintéticas.

## 2. Integridade e política de escritor único

A demo usa Web Locks sob o mesmo nome hs-sync:<journalKey> da sincronização v2. Transações de sessão passam por HSArqLabPolicy e HSPersistence.transact. Baseline da leitura relido antes de commit; estado, identidade e seleção capturados na vinculação. Um contexto antigo não grava outro leitor. Motor existente executa start, pause, resume, finish, cancel, reopen; switchBook usa HSBooks. Log sintético encadeia start/finish; não pode substituir um registro existente. Nenhuma transição nova implementada fora do motor. O gateway permite uma lista fechada de comandos; chamadas legadas (ex. cloudPushChapter) falham sem efeito.

Cancel/finish de uma reabertura: se journal.pending ou conflicts estiver presente, bloquear com reconciliation-required; se houver registro suspenso e tombstone/recibo de reopen ainda não confirmado, bloquear com reopen-not-confirmed. Consultar recibo pelo operationId anterior via verify, sem reenvio. Após confirmação, cancel restaura o registro pelo motor, marca não sincronizado, e exige complete condicional sobre a revisão do tombstone. Caso falte recibo, conflito ou falha de armazenamento, não liberar transição de conclusão/cancelamento. Pause/resume são transições locais conservadoras e não reenviam nada. Não implementar resolução automática de divergência.

A política vale para escritores cooperativos do laboratório; não é defesa contra JS malicioso da mesma origem, manipulação manual de storage, perfil antigo, perda de disco ou escritores da PWA publicada. Nenhum script legado de runtime está carregado no shell experimental.

### Inventário de escritores legados e situação

Revisão estática por git grep de chamadas save/tryReading/commitReading/cloudPushChapter/cloudPullLogs/cloudSyncAll e mutações state/d/draft, complementada pelas famílias dos handoffs anteriores. O inventário a seguir é por superfície/família, não prova de análise de fluxo de todos callbacks/aliases; todos os caminhos incompatíveis estão excluídos do bundle por allowlist, não apenas escondidos.

| Superfície | Situação em laboratório | Gate operacional |
|---|---|---|
| index.html: seeds, save(), tryReading/commitReading, feedback/debrief e handlers de sessão | index legado não carregado | remover sementes e encaminhar todos comandos ao gate; manter os controladores existentes |
| index.html: cloudRequest/cloudPushChapter/cloudSyncAll/cloudPullLogs/connect | não carregado; DML legado/RPC direto negado no PG sintético | revogar escrita direta no servidor autorizado antes de qualquer migração |
| patch-v0102.js: epílogo/registro histórico, wrappers Spotify | não carregado | preservar alias/readingType; passar controlador |
| book-state.js: migrate/persistActive/switchBook e aliases | reutilizado pelo gate/persistência | auditar migração v3/v4, seed histórico e escopo de writer |
| local-persistence.js/reading-engine.js | reutilizados | manter transação única, não chamar save direto fora do gate |
| book-backup.js: import/preview/apply | somente regressões v3/v4, não carregado | restore coordenado no runtime, sem substituir registros existentes |
| book-switch.js: wraps cloud pull, seleção e preparação | não carregado | separar comandos e efeitos; usar registro único |
| reading-recovery.js, scene-transition-markers.js, feedback-direction.js, reader-foundation.js, reader-ux-v3.js | não carregados | adaptar reabertura, edição de log, marcador, feedback, sessão/offset ao gate |
| bookvi-prelude-panel.js, bookvi-read-ahead.js, score-readiness.js | não carregados | unificar autorização/preparação e estado de prontidão |
| spotify-bookvi-pilot.js, spotify-chapter-resume.js, spotify-folder-guide.js, spotify-resilient.js, spotify-runtime-fit.js, spotify-audit-panel.js, patch/pilot/wrappers | não carregados | migrar operações e vínculos ao coordenador existente, preservar chaves, nenhum escritor concorrente |
| sync-conflict-recovery.js | somente validação no coordenador | não executar coordenador antigo em paralelo |
| supabase-sync-foundation.js | não carregado | aproveitar contrato/adaptador, não habilitar segunda sync |
| consolidated-sync.js | único escritor remoto sintético | manter CAS/recibos e isolamento |
| scripts/build_app_icons.py | falso positivo de busca textual (build), não escritor de leitura | sem alteração |

A base antiga permanece funcional/inalterada. Não há claim de fechamento exaustivo de escritores indiretos em produção; gate operacional continua bloqueado até revisão de call graph/handlers e testes adversariais do bundle operacional.

## 3. Migração explícita e backup experimental

migrateV1 exige owner sintético, autorização explícita, leitura original e validação pelo próprio coordenador protocol=1. Valida owner de todas chaves; nunca cria operationId retrospectivo ou transforma observação de conteúdo em recibo. Somente diário vazio ou conflitos/arquivo compatíveis com validador v2 e revisões canônicas podem passar. Se existir pendência, recibo v1 ou reopen, bloquear (legacy-reconciliation-required) e preservar texto original. Tombstone incompatível/revisão opaca, owner estrangeiro, campo inválido, alteração concorrente ou falha de armazenamento bloqueiam. A troca é uma única escrita síncrona no destino injetado, depois de comparar original; chamada deve ocorrer em escopo isolado. Não é migração de perfil publicado. A estratégia de reconciliar legado não vazio exige prova autorizada e política manual futura; nenhum replay.

Backup B2 ampliado no escopo sintético: whitelist de estado schema 4, sessões, registros, snapshots, marcadores, notas, avaliações, reopens, diário v2 validado incluindo receipt/pending/conflict/archive. Associações sintéticas por chave do registry com id MockPlaylist, sem OAuth ou configuração cloud. Não importa cache de autorização; dados fora do modelo bloqueiam ou são omitidos conforme projeção. Preservação das 67 associações sintéticas e omissão de canário de credencial testadas. Restore exige mesmo owner e destino vazio; valida integralmente antes de substituir. Arquivo descartável B2 com temp+rename, adicional B3 snapshot de reopen incerto, recuperação pelo mesmo recibo, cancel compensado, nenhuma sobrescrita. Prova adicional em localStorage: slot isolado contém snapshot completo em uma única escrita; falha de quota não deixa metade, segundo restore é negado, persistência após reinício. O slot não ativa outro escritor; não é restauração inplace da PWA. Journal de leitura v2 permanece o único mecanismo de sincronização.

Limites importantes: não é backup integral de todos metadados de Spotify/curadoria do app real; não inclui diário musical de resultado incerto, portanto restaurar snapshot para perfil operacional com efeitos musicais liberados NÃO está autorizado. Exige reconciliação ou preservação comprovada do diário musical antes de ativar. Não provado fsync/falha física, migração de perfil com journal v1 incerto, restore atômico nas duas chaves do perfil ativo ou resolução explícita de conflitos. Nenhum arquivo real foi lido/exportado; v3/v4 anteriores intactos.

## 4. Spotify simulado e autorização narrativa

Sete comandos de M02D2B: createPlaylist, replaceItems, renamePlaylist, play, pause, next, previous. Coordenador original com opção durable usa journal musical por leitor, serializado por Web Lock, intenção com commandId persistida antes de transporte; enquanto incerta, a chave canônica bloqueia nova operação. Criação reutiliza receipt/associação existente. Resultado positivo observado por operação/intenção original libera a quarentena; ausência de recibo não autoriza retry. Erro de armazenamento antes do envio bloqueia efeito; falha depois de efeito mantém quarentena (limites de armazenamento físico persistem). Recriação do coordenador em nova sessão lê o journal durável. Não há replay automático. Contexto de leitor, livro, sessão e epoch conferido antes/depois do async. A verificação exige comando e escopo iguais ao pendente. O simulator usa IDs MockA/MockB/MockDevice e playlist/track IDs sintéticos, não recebe credenciais reais. Contador e recibos do simulador demonstram um efeito por intenção; NÃO assumir que Spotify real suporta esses recibos ou idempotência. O mock não é persistente após reinício do servidor; nenhuma prova de recuperação de conta Spotify real.

Política musical explícita: origem calcula prefixo contíguo a partir de registros/recibos SQL válidos, exclui tombstones; permite música de unidades já autorizadas e da próxima unidade indicada na concessão. Preparação/autorização não equivale a playlist pronta, reprodução iniciada ou desbloqueio narrativo. Gateway mock exige identidade, unidade e autorização reconsultada na origem. Narrativa/imagem continua limitada ao prefixo; local reopen pendente reduz adicionalmente a liberação do cliente, inclusive no retorno de recurso assíncrono. Sem ligação de comando na view. O progresso local não depende de Spotify: falha 503, timeout ou armazenamento musical negado não impede transições locais. Leitura, pause, resume, finish, persistência e push são independentes.

SEC: regressões B2 verificam assinatura, troca de leitor, resposta tardia, offline, revogação, adulteração, shell sem canários futuros. B3 conserva rotas protegidas POST (não precache), manifesto neutro e view sem conteúdo narrativo; mock só retorna metadados sintéticos de efeitos, não narrativa. A raiz/signer efêmeros, revogação offline não instantânea, storage/clock local, XSS/CSRF/CORS/TLS, chave/identidade real e entrega de arte editorial continuam gates. Não promete apagar bytes já recebidos.

## 5. PWA e revisão visual

Reexecutados os ensaios de instalação do service worker, cache de seis assets, reinício offline, atualização shell1→shell2 e rollback para shell1 com worker2, revogação após reconexão. Isso comprova shell experimental versionado; não é instalação standalone no Android/OS. O manifesto de catálogo neutro do laboratório não é um web app manifest operacional completo (start_url/display/icons); instalação standalone precisa gate próprio. Não instalar app no dispositivo real.

Capturas herdadas/regeradas da demo B2 no conjunto de testes: [diretório de oito capturas](arq01b2-captures). Inspeção visual das oito imagens:
| Largura | Home | Biblioteca |
|---|---|---|
| 320 px | Legível; título longo em duas linhas, CTA voltar e seletor de tema cabem | Cartão alto; segundo livro abaixo da dobra, rolagem extensa |
| 390 px | Legível, sem corte, barra de progresso e três estados claros | Cartão alto; densidade baixa em mobile |
| 430 px | Legível, título em uma linha, espaçamento aceitável | Densidade baixa; modo lista é alternativa |
| 1440 px | Hero e estados claros; espaço inferior ocioso aceitável em demo | Três cards, rodapé fixo próximo ao fim dos estados; rolagem necessária para borda inferior |

Sem overflow horizontal nos testes DOM, três temas mantidos, navegação e busca/lista reversíveis; iframe sem comandos e com testes de mensagem/navegação adulterada. Capas neutras deliberadas. Não houve redesign ou aprovação artística final. UX3B4 não autorizado. Android: adb/emulator não encontrados, caminhos padrão SDK/AVD ausentes. Não instalar SDK, não conectar aparelho, não modificar aplicativo real. Viewport Edge não substitui Android físico.

## 6. Reprodução e evidências

Windows; Node v24.19.0 e v22.22.0 portátil (download oficial nodejs.org, SHA256 conferido com SHASUMS256.txt); PostgreSQL 17.12 portátil (SHA256 a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08); Python 3.15.0/Playwright/Edge. Sem conta externa, serviço de produção ou nova dependência paga. Cluster/porta/perfis descartáveis. Tokens sintéticos só em memória/stdin, rotas de navegador loopback, proxy externo bloqueado na fixture. Sem CI remoto ou deploy.

PowerShell no clone isolado, repetir com Node24 e PATH temporário para binário Node22:
```powershell
node --version
$files=Get-ChildItem tests/m0*.js | Where-Object {$_.Name -notmatch 'browser|postgres'} | ForEach-Object {$_.FullName}
node --test $files
node tests/m01c-browser-backup.js
node tests/m02d3c-browser-sync.js
$lines=Get-Content .github/workflows/ci.yml | Where-Object {$_ -match '^\s+node tests/'}
foreach($line in $lines){node (($line.Trim() -split ' ')[1])}
$env:HS_PG_BIN='<binarios PostgreSQL locais confiaveis>'
$env:HS_ARQ01B1='1'
$env:HS_ARQ01B2='1'
$env:HS_ARQ01B3='1'
node tests/m02d4a-postgres-contract.js
git diff --check
```
SEC/UX isolados em worktrees 1b70fd9 e 8bf929e:
```powershell
node --test prototypes/sec01/server.test.js prototypes/sec02a/origin.test.js
python prototypes/sec02b1/validate_browser.py
python prototypes/sec02b2/validate_browser.py
python prototypes/sec02b3/validate_browser.py
python prototypes/ux3b3/validate_browser.py
```
Os comandos SEC/UX são executados no respectivo worktree, não no runtime B3.

Resultados iniciais: Node24 processo 28588 (115 Node, 6 browser backup, 2 browser sync, 19 JS CI; exit 0); Node22 processo 14148 (115/115, 6/6, 2/2, 19/19; exit 0). SEC Node 2/2 e SEC02B1/B2/B3 browser exit 0; UX3B3 4 larguras exit 0 (7504). Primeira bateria integrada Node24 processo 19668: PostgreSQL 12/12, ARQ01B1 16/16, B2 8 grupos (4 Node/PG + 4 browser), B3 2 Node/PG + 2 browser, LAB EXIT 0, 104,08s. A nova prova browser de restore/quota e concorrência foi acrescentada depois; ver fechamento final. Não somar contagens de grupos como se todos fossem testes unitários. O conjunto anterior de 170 verificações é 115+6+2+19+12+16, B2 8 grupos separados.

## 7. Matriz de prontidão

| Gate / criticidade | Candidata de laboratório | Integração operacional | Publicação |
|---|---|---|---|
| P0 identidade e recuperação | sintética demonstrada | BLOQUEADO: identidade/credencial real e recuperação estável | bloqueado |
| P0 writer único e dados | gate e lock cooperativo na demo | BLOQUEADO: inventário exaustivo, migração e bloqueio DML real | bloqueado |
| P0 recibos/reopen | bridge PG e bloqueio/compensação demonstrados | BLOQUEADO: reconciliação de v1 incerto/conflitos, falha total e restore inplace | bloqueado |
| P0 backup | snapshot sintético validado, restore isolado | BLOQUEADO: backup completo real + journal musical, migração explícita, restauração operacional | bloqueado |
| P0 entrega narrativa | origem/lease/cache sintéticos testados | BLOQUEADO: identidade, chaves persistentes/rotação, revogação, segurança de origem, auditoria de artefato | bloqueado |
| P1 Spotify | sete comandos em mock, incerteza durável | BLOQUEADO: transporte real e readback/autorização/limites, associação existente, sem duplicação | bloqueado |
| P1 UX | Home/Biblioteca passivas | BLOQUEADO: gate UX3B4/comandos e aprovação visual | bloqueado |
| P2 PWA/Android | SW/rollback em Edge; standalone não validado | BLOQUEADO: manifest instalável, Android/CI, testes de instalação e rollback completo | bloqueado |
| P0 dados editoriais | nenhum payload real na demo | BLOQUEADO: inventário/distribuição protegida, curadoria e versão editorial | bloqueado |
| P2 direitos de arte | capas neutras | aprovação e direitos pendentes | bloqueado |

Conclusão proposta: elegível como candidata EXCLUSIVAMENTE de laboratório para revisão do Hub se a bateria final passar; não equivale a candidata operacional instalável, não release. As limitações impedem ativar qualquer mecanismo real.

## 8. Checklist antes de release (não autorizado)

- [ ] Identidade real e recuperação de conta: mapeamento estável e rotação sem perda; autorização do Hub.
- [ ] Fechamento dos escritores legados, bloqueio de escrita direta, testes de versão antiga e RLS/roles em ambiente autorizado (nenhuma migration agora).
- [ ] Backup real com todos campos e 67 chaves, diário/recibos/pendências/conflitos/reopens, diário musical e restore inplace com falhas; plano de cutover e rollback sem reabrir DML inseguro.
- [ ] Distribuição protegida de dados editoriais, inventário de assets/manifest/bundle, política de grants/offline/revogação/rotação, segurança de origem e ausência de canários futuros; material já publicado não pode ser retirado retroativamente.
- [ ] Curadoria e correspondência de playlists aprovadas, sem alteração/duplicação; direitos de arte e revisão visual, aprovação UX3B4 específica.
- [ ] Spotify real autorizado e validado por observação, não presumir recibos/idempotência do mock.
- [ ] PWA instalável, Android físico ou emulador descartável, atualização/rollback e instalação de versões funcionalmente distintas, CI Node22, testes integrados e relatório.
- [ ] Custos e limites de infraestrutura aprovados; nenhuma cobrança introduzida agora.
- [ ] Hub aprova candidata operacional, depois publicação separadamente.

Próxima etapa mínima proposta (não iniciar): fechar os bloqueios de identidade, writer gate e recuperação integral em laboratório, preparar shell instalável e Android descartável, testar distribuição protegida e política de revogação, definir contrato Spotify real sem execução e plano de migração. Somente então pedir autorização específica para validação autenticada/UX3B4 e ambiente operacional. Não abrir frentes estéticas, Legion ou curadoria nesta etapa.

## 9. Fechamento final

Bateria final após acrescentar prova de armazenamento real e concorrência: Node22 v22.22.0 processo 20880, PostgreSQL 12/12, ARQ01B1 16/16, ARQ01B2 8/8 grupos, B3 2/2 Node/PG e 3/3 browser; LAB EXIT 0, 150,88s. Node24 v24.19.0 processo 21528, mesmas contagens e resultados, LAB EXIT 0, 104,48s. Ambos os clusters removidos pelo runner. 170 verificações anteriores + 8 grupos B2 + 5 grupos B3 aprovados; SEC/UX relatados separadamente. O terceiro grupo browser B3 comprova quota no slot de restore, persistência após reinício, 67 associações sintéticas e concorrência de duas abas sem sobrescrita. As capturas B2 permaneceram idênticas na regeneração. Verificação estática e sintaxe JS/AST Python aprovadas, sem URL de serviço Spotify/Supabase real nas alterações examinadas.

**Parecer final:** candidata de laboratório validada no escopo sintético, apta à revisão do Hub. Integração operacional e publicação permanecem bloqueadas. Nenhuma release v0.20 ou etapa adicional iniciada.
