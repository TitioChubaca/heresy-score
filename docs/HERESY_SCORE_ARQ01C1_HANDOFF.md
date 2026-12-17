# Heresy Score — ARQ01C1 | Preparação do runtime v0.20

Data: 2026-12-17
Branch: arq01c1/runtime-candidate
Base: 1dc1af6772378f012676c09f7ea73378d2a9b3fd (ARQ01B3).
Produção: main 39957fe / v0.19.1. Escopo: somente laboratório sintético em loopback, não release nem operação autenticada.

## 1. Runtime único e componentes

O shell integrado B2/B3 foi evoluído no mesmo diretório de ensaio (tests/labs/m02d4a), sem outra aplicação permanente. O index.html e sw.js da versão pública não são alterados. A composição do shell usa allowlist explícita de módulos; a demo não inclui data/, textos, artes, curadoria, tokens ou scripts editoriais. O registro e motor originais, persistência, coordenador v2 e coordenador musical M02D2B continuam únicos. A Home/Biblioteca permanece somente leitura, sandbox de origem opaca e reversível, sem UX3B4. O host usa comandos de fixture, não é ainda interface operacional.

| Componente | Mudança |
|---|---|
| arq01c1-profile.js | Adaptador de um perfil ativo por leitor, staging/ponteiro, backup dos dois diários, validação musical e migração explícita |
| arq01b2-client.js | Bind do perfil, locks, export/restore/migrate experimentais, integração do mesmo writer/sync/Spotify mock |
| spotify-operation-safety.js | Recibos positivos de comandos musicais persistidos no modo durable; bloqueio por capacidade de journal; modo histórico sem alteração de contrato |
| arq01b2-authority.js, run.js, demo.html | Mesmo servidor loopback, manifesto instalável separado do catálogo, ícones geométricos originais, digest do shell por versão |
| arq01b2-sw.js | Cache allowlist com SHA-256 por asset e versão; bloqueio de asset inválido em vez de misturar versão; rollback somente para cache integral verificado |
| arq01c1-browser.py/run.js | Provas de export/restauração, migração, integridade e instalação em navegador descartável |
| arq01c1-inventory.py | Inventário reproduzível de superfícies de escrita e handlers sem trechos de conteúdo |

Nada de Supabase/Spotify reais, migrations, RLS, curadoria ou playlists reais foi acessado/modificado. Nenhum merge/deploy. O PostgreSQL local e os perfis de navegador são descartáveis. Não incorporar conteúdo bloqueado no shell ou documentação.

## 2. Gate de escritor e auditoria

[Inventário estático detalhado](HERESY_SCORE_ARQ01C1_WRITER_INVENTORY.md): 47 arquivos rastreados analisados, 39 com marcadores de armazenamento, mutação, commit, transporte, handler/timer, wrappers/aliases ou artefatos. A busca registra caminhos e linhas, sem trechos de fonte/conteúdo. É uma lista de superfícies de revisão, não prova de call graph exaustivo. Complementa inventário B3 com handlers indiretos:
- index.html: inicialização/seed, save/tryReading/commitReading, callbacks de feedback/debrief, timer/load e cloudConnect/Push/Pull/SyncAll; possíveis efeitos via render, wrappers e callbacks tardios.
- patch-v0102, book-switch e reading-recovery: wrappers de funções globais, reabertura histórica, epílogo, troca de livro e callbacks Spotify; todos fora do shell.
- reader-ux-v3, reader-foundation, compact-reader, chapter-deck, feedback-direction, scene-transition-markers, score-readiness: interações podem alcançar save ou controladores; não carregados.
- book-backup: import/preview/apply, escrita direta histórica; não carregado no runtime C1. Testes v3/v4 originais mantidos.
- spotify-bookvi-pilot, read-ahead/prelude, folder-guide, runtime-fit, resilient, chapter-resume, audit-panel e read-adapter: writes remotos, efeitos indiretos de preflight/auto-preparo, caches, callbacks e estado; não carregados.
- visual-archive-ui, archive-search-v2, dramatis-personae-v2, private-art, portrait-import/crop/pack/compendium-help, diagnostics: handlers, armazenamento de preferências/arte, object URLs e superfícies de leitura/artefato; excluídos, não presumir ausência de efeito apenas por serem visuais.
- sw.js público: cache/precache de recursos legados; excluído. Supabase sync foundation e coordenadores antigos não são carregados em paralelo.

Gate C1: allowlist de módulos e comando de host, mesmo lock de leitura/sync por leitor, lock musical separado para independência de leitura e música; captura de identidade/perfil, baseline e revisão. Backup adquire locks de leitura e música em ordem fixa, lê os valores persistidos e verifica seleção. Restore/migração exigem lock do perfil e destino vazio/inativo. Bind usa lock do perfil. Nenhuma operação legada pode ser acionada por Home/Biblioteca. Um perfil em outra aba com baseline antigo não sobrescreve a leitura nova. RLS/DML do modelo PG sintético bloqueiam cliente legado; não representa RLS real. A próxima etapa operacional precisa análise dinâmica dos callbacks/aliases do runtime publicado, remoção das rotas de escrita antigas e testes de clientes antigos; o inventário estático não prova isso.

## 3. Backup, restauração e migração

Envelope experimental v2: owner sintético, reading (schema4, registros, sessões, marcadores, notas, avaliações, snapshots, reaberturas, chaves de playlists sintéticas), journal (v2, recibos, pendências, conflitos/arquivo, tombstones/reopens), music (intenções incertas, recibos de criação e confirmações positivas). Validação pelo próprio coordenador de leitura e projeção restritiva de música por operação, conta, livro/unidade, IDs fictícios, forma de payload e recibo. Não exporta credenciais, autorização narrativa, cache ou chaves privadas. Se o diário musical antigo não possuir confirmed, a lista começa vazia; nenhuma confirmação retroativa inventada. Recibos históricos do servidor são distintos do conjunto local atual. Capacidade de recibos musicais limitada; bloqueia novo envio quando cheia, não descarta silenciosamente.

Perfil ativo: três chaves separadas por geração de armazenamento, ponteiro único por leitor. Preserva independência das operações de leitura e música (nenhuma transação concorrente sobre um JSON gigante). Restore em destino vazio grava as três chaves de staging; a última escrita publica o ponteiro. Falha antes do ponteiro deixa perfil inacessível e tenta remover staging. Ausência de uma chave do perfil ativo bloqueia a abertura/uso; não retorna automaticamente a backup antigo. Não substitui perfil existente, mesmo que o arquivo restaurado pareça mais recente. Não permite restauro de outro leitor. A recuperação após restart usa operationId existente e consulta recibo; nenhum replay. Backup de um perfil ativo usa os dois locks, não duas capturas inconsistentes. Não é atomicidade de armazenamento físico/fsync, nem backup de dispositivo/servidor; corrupção adversarial de localStorage, exclusão total de ponteiro/keys e falha de disco continuam limites. Staging órfão após crash não é ativado; limpeza auditada futura.

Migração explícita de fixture legada v3/v4: verifica versão e identidade de livro, rejeita aliases done/active divergentes antes do migrador HSBooks, exige journal v2 validado (v1 vazio/compatível pode passar pelo procedimento B3 explicitamente; pendências/recibos/reopens v1 incertos continuam bloqueados). Preserva origem antiga byte a byte na mudança de ponteiro, não a reutiliza como fallback de escrita. Não é migração dos backups reais v3/v4: os testes originais e formatos públicos permanecem intactos; metadados não modelados, histórico musical completo, vínculo real de playlist, ratings e atributos editoriais precisam mapeamento e verificação de preservação antes do cutover. Nenhuma credencial real foi utilizada. O restore experimental não libera grants, precisa autorização da origem e revalidação de contexto.

## 4. PWA de ensaio e artefatos

Webmanifest /app.webmanifest com id/start_url /demo, scope /, display standalone, ícones PNG 192/512 neutros e tema. /manifest.json permanece catálogo neutro, sem conteúdo editorial. CSP limita scripts, frames, manifest/img e transporte à origem, view sem connect. Autoridade deriva hashes SHA-256 dos assets renderizados por versão; SW recebe mapa, verifica bytes no install e cada fetch do cache. Instalação exige conjunto integral; rollback para versão 1 requer cache integral verificado. Asset ausente/adulterado retorna 503, não misturar shell antigo/novo. POST de pacote/sync/mock não é cacheado pelo worker. A autorização usa o mesmo contrato B2 de pacotes assinados e prefixo confirmado; preparação musical é separada da narrativa. Não há tentativa de entregar pacote futuro pela interface. Hash de shell é integridade no contexto de origem confiável, não assinatura independente contra servidor/worker comprometido. Shell de versões 1/2 compartilha contrato de armazenamento C1; rollback não significa downgrade a B3 ou v0.19.1. Uma atualização real terá que declarar compatibilidade de dados, política de revogação e versionamento editorial; nunca reinstalar escrita insegura.

## 5. Identidade e autorização: proposta para aprovação posterior

- ReaderId estável opaco, nunca derivado de e-mail, token, dispositivo, Spotify ID ou código de recuperação. Código de recuperação existente é credencial de prova, não chave de leitura. Inventariar como código atual normaliza/hash/vincula owner; mapear identificador legado para ReaderId em registro único servidor, transação e unicidade; preservar owner histórico sem renumerar livro/unidade. Não implementar mapeamento real nesta etapa.
- Recuperação/rotação: verificação autorizada do código (hash resistente, salt e política de tentativas a definir), emissão de sessão curta, revogação/rotação sem alterar ReaderId. Não persistir código/token no backup; logs e telemetria sem segredos. Distinguir identidade de leitura, credencial Spotify, vínculo de dispositivo e lease narrativa.
- API de sync: derivar owner de credencial no servidor, recusar owner arbitrário, exigir operationId e revisão esperada canônica (string decimal), registrar intenção+row+receipt atomicamente, validar scope e tombstone. Recibos acessíveis somente ao leitor, GET/POST de leitura sem efeito. Clientes antigos sem protocolo não escrevem, não usar fallback de DML. RLS/grants reais requerem autorização separada, revisão e ensaio antes de ativar.
- API narrativa: derivar prefixo contíguo de registros confirmados, não do UI, claims, conclusão histórica ou pedido do cliente. Reopens reduzem prefixo; música próxima autorização explícita independente. Lease escopada por ReaderId, dispositivo/epoch, editorialVersion, shell mínimo/compatível, validade. Pacotes assinados por chave de distribuição protegida, rotação verificável, revisão de revogação e limites offline. Não confiar apenas em filtros visuais. Offline pode reter bytes já recebidos; não prometer revogação instantânea nem apagar cópias.

## 6. Plano de distribuição editorial e Spotify (não iniciado)

Separar fonte privada de curadoria/editorial, compilação autorizada e shell público. Inventariar por livro/unidade/categoria/versão e direitos, IDs e playlistKeys estáveis; manifest público só catálogo neutro, sem nomes futuros ou pistas. Construir pacote privado por escopo; assinatura, hashes, schema/limites, origem autorizada, cache por identidade/epoch/editorial, revogação e revalidação. Storage privado e credenciais reais ainda sem aprovação. Auditoria de artefato: enumerar todos arquivos públicos, imports, source maps, manifest, SW, bundles, caches, imagens/metadados e respostas; testes canário negativos em perfil limpo, offline, rollback, leitor diferente e URL direta. Revisão editorial humana e direitos de arte antes de incluir assets. Histórico já publicado não é apagável retroativamente. Não copiar fontes reais, arquivos protegidos ou playlists nesta branch.

Spotify: manter 67 chaves e vínculos existentes, sem recriar playlists por nome. Mapeamento de conta e ownership, OAuth com escopos mínimos, tokens separados de backups; readback e reconciliação explícita, rate limits, offline sem efeitos, pausa/leitura independentes. A API real não oferece o recibo idempotente do mock: observar efeitos por intenção quando possível, tratar skip/previous/timeout como incertos, bloquear quando não comprovado. Curadoria e ordem/URIs não devem ser alteradas por migração de identidade/backup. Autorização separada para qualquer prova real.

## 7. Plano de migração e rollback

1. Preparar em ambiente autorizado uma cópia protegida/verificada do perfil, journal, vínculos, revisão e identidade, sem segredos exportados; comparar inventário antes/depois, 67 IDs/chaves e metadados.
2. Congelar escritores legados antes de ativar protocolo v2. Preservar pendências incertas e conflitos; resolver por recibo/observação, nunca por retry. Dry-run com validação de owner, versão e aliases.
3. Validar backup completo + restore em destino vazio, plano de recuperação de perfis ocupados com política não destrutiva, teste de interrupção. Cutover atômico ou fail-closed; nunca migrar perfil ativo em paralelo.
4. Validar origem privada, autenticação/autorizações, revogação, rollback e versão compatível; verificar ausência de conteúdo futuro em todos artefatos.
5. Ativar somente mediante gate aprovado, monitorar sem expor segredos. Rollback de UI/shell deve manter protocolo/segurança atual, não reabilitar escrita legada ou grants antigos. Se dados incompatíveis, parar, preservar snapshot/diários e reconciliar. Não executar estes passos com dados reais nesta fase.

## 8. Regressões reproduzíveis

Windows; Node24.19.0 e Node22.22.0 portátil oficial, SHA256 conferido com SHASUMS256.txt; PG17.12 portátil verificado SHA256 a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08; Python 3.15.0, Edge/Playwright. Loopback, perfis descartáveis, tokens fictícios em memória/stdin. Sem CI remoto. SDK/emulador Android não encontrados nos caminhos padrão ou PATH, nenhum teste físico ou instalação pessoal.

```powershell
node --version
$files=Get-ChildItem tests/m0*.js | Where-Object {$_.Name -notmatch 'browser|postgres'} | ForEach-Object {$_.FullName}
node --test $files
node tests/m01c-browser-backup.js
node tests/m02d3c-browser-sync.js
$lines=Get-Content .github/workflows/ci.yml | Where-Object {$_ -match '^\s+node tests/'}
foreach($line in $lines){node (($line.Trim() -split ' ')[1])}
$env:HS_PG_BIN='<binarios locais confiaveis>'
$env:HS_ARQ01B1='1'
$env:HS_ARQ01B2='1'
$env:HS_ARQ01B3='1'
$env:HS_ARQ01C1='1'
node tests/m02d4a-postgres-contract.js
python tests/labs/m02d4a/arq01c1-inventory.py
git diff --check
```

SEC/UX em worktrees isolados 1b70fd9/8bf929e: node --test prototypes/sec01/server.test.js prototypes/sec02a/origin.test.js; python prototypes/sec02b1/validate_browser.py, sec02b2/validate_browser.py, sec02b3/validate_browser.py, ux3b3/validate_browser.py. Resultados iniciais Node24 21336 e Node22 19596: 115 Node, 6 browser backup, 2 browser sync, 19 CI JS, exit 0. SEC/UX processo 27676 exit 0. A primeira bateria integrada C1 processo 14204 aprovou PG12, B1 16 e B2 até atualização; worker2 não ficou ativo no prazo, LAB EXIT 1. Não declarar atualização aprovada sem prova final. A seção de fechamento registra as execuções posteriores.

## 9. Matriz de prontidão

| Gate | Candidata experimental | Operacional | Release |
|---|---|---|---|
| P0 leitura/sync | motor e CAS reusados | auditoria runtime, bloqueio DML/cliente antigo | bloqueada |
| P0 backup/migração | validação sintética, staging em destino vazio | mapeamento completo e restore/cutover real | bloqueada |
| P0 identidade/recuperação | sintética | prova de código legado, ReaderId, rotação e conta | bloqueada |
| P0 narrativa | mock assinado, shell neutro | distribuição privada, chaves, revogação, XSS, auditoria | bloqueada |
| P1 Spotify | mock, diário durável | transporte, ownership, readback real autorizado | bloqueada |
| P1 UI | reversível somente leitura | UX3B4 e comandos aprovados | bloqueada |
| P1 PWA | webmanifest, ícones e SW de ensaio | instalação/rollback compatível e Android | bloqueada |
| P0 editorial | sem conteúdo real | inventário protegido, versão e curadoria | bloqueada |
| P2 arte/custos | ícone neutro, zero custo novo | direitos e infraestrutura aprovados | bloqueada |

Diferença: candidata experimental demonstra módulos e dados sintéticos; candidata operacional exige identidade e serviços autorizados, proteção/recuperação de dados reais, segurança e compatibilidade comprovadas; release requer aprovação final editorial, artística, Android, custos, rollout e rollback. Próximo passo mínimo, sujeito ao Hub: fechar gates de migração/segurança e autenticação em ensaio autorizado, consolidar distribuição protegida e instalação real descartável, depois solicitar aprovação específica para integração autenticada e UX3B4. Não iniciar outra etapa, não anunciar release.

## 10. Reforço P0 e evidências finais

A execução 25776 (Node24) revelou uma condição crítica: duas abas aceitaram escrita na mesma unidade mesmo com lock por operação/baseline; LAB EXIT 1. A causa exata da visibilidade do armazenamento entre contextos não foi demonstrada. O gate foi reforçado com Web Lock exclusivo por leitor durante a vida do escritor (ifAvailable), além dos locks por operação já existentes. A segunda aba abre somente leitura, sem sync/música/writer; não há takeover automático. Fechamento/logout/troca de contexto libera lock; após a aba escritora sair, reconectar/reabrir a outra aba para adquirir lock explicitamente. A prova final exige primeira aba ok e segunda writer-unavailable, não simplesmente um resultado vencedor arbitrário. Também foi introduzida validação da lease assinada e vínculo credencial-leitor ANTES de selecionar/abrir perfil; credencial de leitor diferente não cria perfil nem escritor. Ainda não é autenticação operacional ou proteção contra JS malicioso de mesma origem.

Migração: guard adicional impede descarte silencioso de campos significativos não mapeados no estado normalizado; teste sintético v3 divergente e campo não mapeado bloqueiam, v1 exige procedimento B3 e aprovação explícita, v3 compatível é migrado com origem preservada. O caminho v4 é aceito pelo contrato, mas a nova prova de migração de perfil é v3; regressões anteriores de backup v3/v4 não equivalem a uma prova de migração real v4. Sem claims de compatibilidade integral. Campos credenciais não são exportados; perfil legado com metadados não suportados requer revisão.

Atualização SW: primeira rodada 14204 não ativou worker2 no prazo. Repetição diagnóstica 3060 (B2/C1, sem B1/B3) passou; o teste passou a exigir worker2 ativo/activated e cache completo de 9 assets, com espera explícita. Instalação: CDP Page.getAppManifest sem erros, Page.getInstallabilityErrors vazio, PWA.install sucesso e PWA.uninstall sucesso em perfil descartável. Em 8704 (Node22 antes do reforço de escritor), tentativa PWA.launch expirou aguardando Edge abrir janela; desinstalação retornou sucesso. Portanto instalação por CDP demonstrada, abertura standalone NÃO demonstrada; não confundir offline em aba com offline standalone. Para reprodução opcional da tentativa de abertura: HS_C1_TRY_LAUNCH=1. Nenhum uso de perfil pessoal. Android indisponível. Não habilitar instalação pessoal.

Bateria final Node24 processo 28724: 12/12 PostgreSQL, 16/16 B1, 8/8 grupos B2, 5/5 grupos B3 (inclui aba secundária bloqueada), 3/3 grupos browser C1 + prova de servidor de exatamente três pushLog (save, reopen e compensação explícita; sem replay após restore), LAB EXIT 0, 159,65s. C1 testa vínculo incorreto, export conjunto com pendências dos dois diários e recibos musicais, restauração em perfil vazio, quota antes do ponteiro, rejeição de backup antigo/credencial aninhada/owner diferente, recuperação por recibo, instalação e desinstalação, cache adulterado 503, migração explícita. As contagens de grupos não se somam como casos unitários. 170 anteriores = 115+6+2+19+12+16. SEC/UX separados.
Bateria final Node22 processo 21368, mesmas contagens e resultado: PostgreSQL 12/12, ARQ01B1 16/16, B2 8/8 grupos, B3 5/5 grupos, C1 3/3 browser + prova de servidor, LAB EXIT 0, 161,96s. Clusters descartáveis removidos. Verificação estática, sintaxe JS/AST Python e diff check aprovados. Regressões M01/M02 e SEC/UX conforme seção 8; não houve CI remoto.

**Parecer final:** candidata técnica de laboratório validada nos cenários descritos, instalação/desinstalação em Edge descartável comprovadas por CDP, execução standalone ainda bloqueada. Integração operacional e publicação bloqueadas; nenhuma release v0.20 nem etapa seguinte iniciada.
