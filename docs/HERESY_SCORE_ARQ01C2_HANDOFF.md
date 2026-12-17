# Heresy Score — ARQ01C2 | Ensaio de migração e Go/No-Go v0.20

Data: 2026-12-17
Branch: arq01c2/migration-go-no-go
Base: 3015965997420121dc698e02be792a8db97a8888 (ARQ01C1)
Referências: docs/HERESY_SCORE_ARQ01C1_HANDOFF.md e WRITER_INVENTORY.md; main 39957fe/v0.19.1.
Escopo: laboratório sintético em loopback, sem operação autenticada, sem release, sem merge ou deploy.

## 1. Integrações efetivas

| Componente | Resultado |
|---|---|
| arq01c2-cutover.js | Gate fechado de comandos leitura/sync e staging não destrutivo de revisão de backup ocupado |
| arq01b2-client.js | Entrada única command() para comandos do motor/coordenador, guarda de identidade e seleção em login atrasado, bloqueio boot de perfil ausente, reviewRecovery restrito ao build 2 |
| arq01c1-profile.js | Pré-validação do estado legado antes de normalização e comparação sem perdas dos dados brutos e migrados |
| arq01b2-run.js | Mesmo shell/runner; bundle neutro não inclui seed pessoal de rating nem status histórico presumido; C2 opt-in |
| arq01b2-authority.js | Prazo sintético de lease reduzível por controle de teste, sem mudança de autorização real |
| arq01c2-legacy-audit.js | Execução dinâmica de dois scripts legados reais em VM sem rede/armazenamento/editoriais |
| arq01c2-browser.py/run.js | Migração, revisão de backup ocupado, atualização funcional/rollback, expiração, perda local e tentativa de standalone |

Não há novo motor, coordenador de sync, PWA permanente ou transporte real. Registro, 67 unidades/playlistKeys, motor, persistência e coordinadores existentes são reaproveitados. index.html, sw.js, scripts legados, SQL/RLS, playlists e arquivos editoriais públicos não alterados. UX3B4 não iniciado.

## 2. Escritores e efeitos indiretos

Inventário estático C1 permanece base: 47 arquivos, 39 com marcadores. C2 usa fontes reais scripts/reading-recovery.js e scripts/scene-transition-markers.js em uma VM Node isolada, com DOM mínimo e estado fictício. Não carrega index.html, data/ ou curadoria. Captura callbacks e aliases: finish.onclick guarda identidade de sessão e chama originalFinish na confirmação; confirmação atrasada de sessão diferente não chama; reabertura usa tryReading e encadeia efeitos após commit; marker tenta tryReading antes de exibir sucesso. Stubs de escrita retornam false, rede/storage lançam erro, estado permanece idêntico. Os nomes legados tryReading, save, cloudPushChapter/cloudSyncAll, originalFinish e afterSaved também são rejeitados pelo gate. Isso é prova dinâmica seletiva, NÃO auditoria dinâmica exaustiva do runtime inteiro, nem prova de segurança frente a JavaScript malicioso da mesma origem.

No shell C2, command(name,args) é a única entrada pública dos comandos cooperativos de leitura e sincronização; usa allowlist e exige escritor/owner/seleção/perfil ativo. O motor e coordenador ainda aplicam suas verificações de escopo, baseline, revisão, recibo e tombstone. Home/Biblioteca continua passiva. Web Lock exclusivo por leitor durante vida do escritor C1 e locks por operação continuam. A prova de identidade assinada antes da seleção foi ampliada com contador de tentativas/seleção: resposta de login antiga não troca perfil mais recente. Boot com seleção mas sem ponteiro válido bloqueia, não cria perfil. O bridge PostgreSQL sintético continua recusando DML e clientes legados incompatíveis. Não é revogação das rotas REST reais; produção continua intocada.

## 3. Migração e recuperação

Migração explícita v3/v4: valida versão, livro, aliases done/active, formato dos livros/records, metadados de registry (slug/title/chapterCount), rejeita livros desconhecidos ou inconsistentes antes de HSBooks.migrate. Compara dados brutos E normalizados à projeção restritiva; valores significativos sem correspondência bloqueiam. Não inventa status histórico concluído nem ratings no bundle neutro. O procedimento B3 v1->v2 permanece explícito; pendências/recibos/reaberturas v1 sem identidade de operação não podem ser convertidos automaticamente. Origem antiga permanece byte a byte, ponteiro só muda após validação e staging completos. Sem conversão de formatos desconhecidos, sem recibos sintéticos fabricados para simular confirmação. A fixture C2 usa histórico fictício, rating explícito, sessão pausada, marcador, registro suspenso, conflito/arquivo e intenção musical incerta; não representa todos campos de perfis reais. C1 cobre backup de pendências e recibos efetivamente obtidos do PG/mock, restore em destino vazio, quota e compensação explícita; estes testes são reexecutados.

Recuperação em perfil ocupado: build2 permite reviewRecovery, valida backup de mesmo owner, captura estado corrente sob locks dos dois diários e grava uma única revisão separada com cópia corrente e incoming. Projeção resume registros apenas no host, divergências e diferenças de diários; não escolhe vencedor, não mescla pendências, não substitui ponteiro, não reenvia. Segunda revisão é recusada para preservar a primeira. Build1 não oferece essa capacidade. É recuperação não destrutiva PARA REVISÃO, não resolução/ativação de merge. Gate operacional permanece até decisão explícita por campo/registro, política para sessões e recibos, atomicidade e auditoria. A revisão fica local, não exporta credenciais por validação de envelope. Um backup antigo não substitui perfil ocupado. Perda total de storage elimina seleção e cache autorizado; boot offline não cria leitor/escritor. Não há prova de recuperar dados inexistentes após perda física; nova autenticação/recuperação real deve exigir reconciliar o estado autorizado e backup, jamais assumir vazio. Staging órfão, corrupção e perda do perfil são gates operacionais.

## 4. PWA e autorização

Mesmo webmanifest e ícones neutros C1, cache allowlist por SHA-256 e versão, 9 assets. Update/rollback tem diferença funcional: shell1 não permite reviewRecovery; shell2 permite preparar revisão, e voltar a shell1 remove a capacidade mantendo o perfil e a revisão já existente. Contrato de armazenamento e autorização não muda. Não significa rollback para a PWA 0.19.1, que seria inseguro se reabilitasse DML. Regressões B2 cobrem offline após restart, mudança de identidade, resposta atrasada, revogação reconciliada, assinatura adulterada, inspeção de manifesto/bundle/cache/UI e conteúdo futuro. C2 testa prazo curto assinado com recurso antes autorizado, depois bloqueado offline por expiração, asset faltante 503 e perda de localStorage. CDN, TLS, ataque à mesma origem, chaves persistentes, relogin após perda de storage e revogação real offline não validados. Não prometer revogação instantânea ou apagar bytes já entregues.

Standalone: tentativa explícita em Edge descartável headed, com instalação e desinstalação por CDP, exigindo janela observável e matchMedia(display-mode: standalone) para considerar abertura comprovada. Timeout ou sucesso apenas do comando de instalação não contam como abertura. Resultado final no fechamento. Android: SDK/emulador ausente na inspeção C1; nova inspeção de PATH/caminhos padrão sem instalar nada. Sem acesso ao celular pessoal.

## 5. Contrato futuro ReaderId e recuperação (não executado)

ReaderId estável opaco, independente de e-mail, token, dispositivo, Spotify ID e código de recuperação. A credencial legada comprova vínculo de leitor, não se torna o identificador de leitura. Investigar normalização/hash do código atual e owner legado; em ambiente autorizado, criar mapeamento único e transacional owner legado -> ReaderId, validar posse e conflitos, preservar IDs/playlistKeys e histórico. Credenciais de recuperação devem ter armazenamento/verificação segura, rate-limit, rotação/revogação, logs sem segredos. Não alterar o owner histórico sem migração e reconciliação aprovadas. Sessão curta, identificação derivada pelo servidor, isolamento de leitor/dispositivo, revogar sessões sem renumerar ReaderId. Testar dois leitores, recuperação, rotação, código errado/repetido e credencial cruzada. Sem prova real, P0 No-Go.

## 6. Cutover CAS e RLS (plano)

- Inventariar REST/DML/RPC atuais, aliases, funções save/tryReading/commitReading, callbacks assíncronos, efeitos de render/auto-preparo e writers import/backup. Instrumentar runtime operacional em ambiente autorizado com fixtures; bloquear todas rotas incompatíveis antes de ativar gate único. A auditoria C2 não encerra o inventário dinâmico.
- API deriva owner da credencial; não aceita owner arbitrário. Exige operationId durável, livro/unidade válida, intenção, revisão esperada decimal canônica e payload validado. CAS + recibo em mesma transação; tombstone de reopen, compensação explícita, leitura de recibo sem efeito, conflitos preservados. Nunca retry automático de incerto.
- RLS/roles reais: negar DML direto aos clientes, endpoint autorizado com validação server-side, separar leitura de recibos/registros por ReaderId, negar cliente antigo e credencial cruzada; auditar privilégios e rollback que não reabilite escrita insegura. Não criar migrations/RLS nesta etapa. Mock PG local não equivale a aprovação do Supabase.

## 7. Distribuição privada, revisão semântica e música

Fonte editorial privada separada de shell; inventário por livro/unidade/categoria/editorialVersion, direitos e IDs. Catálogo público somente neutro. Pacote assinado por origem autorizada, digest, schema/limites, ReaderId, livro/unidade/categoria, epoch, prazo, versão editorial e compatibilidade de shell. Autorização narrativa por prefixo confirmado (inclusive tombstones), música da próxima unidade explicitamente autorizada e independente. Cache por leitor/escopo; reconciliar revogação; rotação e segurança de chaves, TLS, CORS/CSRF/XSS, auditoria de artefatos em build, source maps, manifest, SW, metadata de imagem, respostas, cache e UI. Comparação semântica humana de texto/imagem/música ao ponto de leitura, sem revelar material futuro. Nenhum conteúdo protegido real ou arte foi copiado. Não assumir proteção retroativa de arquivos já públicos.

Spotify real: mapear cada uma das 67 playlistKeys para vínculo existente, ownership/conta, IDs/ordem/URIs/versão de curadoria, sem recriar por nome. Equivalência semântica por unidade, cue, duração e ordem, revisão editorial humana; migração não muda playlists. OAuth de escopo mínimo, tokens fora de backup, readback antes de efeitos, rate limits e isolamento de playback; sem supor recibos/idempotência do mock. Resposta perdida em next/previous e mudanças de contexto requerem observação ou bloqueio, não repetir. Falha musical independente da leitura. Real somente por autorização específica.

## 8. Sequência de ativação e critérios de interrupção

1. Autorizar ambiente real de ensaio com dados protegidos e identidade; inventariar formatos/metadados, comparar 67 IDs/chaves e revisão semântica. Se qualquer divergência ou campo não mapeado, STOP.
2. Congelar escritores legados no servidor e cliente; provar negativa de DML antigo e credencial cruzada. Se um caminho legado ainda grava, STOP.
3. Backup validado antes do corte: estado, ambos diários, recibos, pendências/conflitos/reopens, vínculos, histórico e metadados. Ensaiar restore vazio e revisão de perfil ocupado; não ativar backup antigo. Sem prova de restauração completa, STOP.
4. Reconciliar resultados incertos por recibo/observação, não replay; persistir divergências para revisão. Migração explícita, comparar antes/depois; commit único de ativação. Incerteza não resolvida bloqueia operação.
5. Distribuição privada, autorização e identidade, validar expiração, offline e troca, cache, artefato e Android. Sem isolamento/editorial aprovado, STOP.
6. Cutover gradual com coorte mínima autorizada, monitoramento sem segredos. Rollback do shell compatível mantém writer gate/protocolo/recibos/autorizações, não reabilita DML; se versão antiga incompatível, parar escrita e preservar perfil/diários para revisão. Release só depois de Go operacional, editorial, arte, UX, Android e rollback. Nenhum desses passos reais iniciado.

## 9. Reprodução

Windows, Node 24.19.0 e 22.22.0 (portátil, checksum oficial), PostgreSQL 17.12 portátil SHA256 a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08, Python 3.15.0, Edge/Playwright. Perfis e cluster descartáveis, proxy externo bloqueado, somente tokens fictícios por memória/stdin. Sem CI remoto ou custo novo.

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
$env:HS_ARQ01C1='1'
$env:HS_ARQ01C2='1'
node tests/m02d4a-postgres-contract.js
git diff --check
```
SEC/UX em worktrees 1b70fd9/8bf929e: node --test prototypes/sec01/server.test.js prototypes/sec02a/origin.test.js; python prototypes/sec02b1/validate_browser.py, sec02b2/validate_browser.py, sec02b3/validate_browser.py, ux3b3/validate_browser.py.
Resultados anteriores executados: processos 26456 Node24 e 18656 Node22 (115 Node, 6 Edge backup, 2 Edge sync, 19 scripts CI; exit 0); SEC/UX processo 8680 exit 0. Primeira integrada 27208: 12 PG, 16 B1, 8 B2, 5 B3, 3 C1 + prova de servidor e VM C2 aprovados; C2 update não confirmou ativação do worker2 no prazo, LAB EXIT 1. Não esconder a falha. Ajustes: aguardar worker2 efetivamente ativo e cache completo; reforçar migração. Resultados finais a seguir.

## 10. Matriz de decisão (não confundir evidência de mock com operação)

| Gate | Candidata técnica | Candidata operacional | Publicação |
|---|---|---|---|
| P0 motor/gate | ensaio integrado, regressões | auditoria dinâmica completa, DML real bloqueado | bloqueada |
| P0 migração/backup | fixtures v3/v4 e staging/restore | mapear todos metadados, recuperação de perfil ocupado e perda total | bloqueada |
| P0 identidade | credenciais fictícias | recuperação legada e ReaderId real, rotação | bloqueada |
| P0 narrativa | grants/pacotes sintéticos | armazenamento privado, chaves, artefatos e auditoria semântica | bloqueada |
| P1 Spotify | mock sete comandos | real autorizado, readback e equivalência | bloqueada |
| P1 PWA | manifest, cache/update/rollback de ensaio | standalone/Android/rollback compatível | bloqueada |
| P1 UX | reversível, passiva | UX3B4 sujeito ao Hub | bloqueada |
| P2 editorial/arte | somente neutro | direitos e revisão humana | bloqueada |

O menor próximo conjunto (não iniciado): concluir validação de runtime/handlers e recuperação de dados reais sob ambiente autorizado, vincular identidade, fechar DML/RLS e distribuição privada, validar Spotify autorizado e equivalência editorial/musical, standalone/Android e rollback; aprovação visual/direitos e release separadas. Não iniciar nova etapa sem autorização.

## 11. Consolidação final — escopo congelado e rastreabilidade

Solicitação de consolidação: concluir evidências da própria C2, sem nova fase. O código de ensaio foi congelado antes da repetição final:
- Branch: arq01c2/migration-go-no-go.
- Base: 3015965997420121dc698e02be792a8db97a8888.
- SHA de implementação testada: 463e2def9dce952ad2b47bf0868b525b484aae55.
- Diff de código: 8 arquivos, 248 inserções, 14 remoções, todos em tests/labs/m02d4a. Nenhum diff em scripts/, data/, index.html, sw.js ou .github/ em relação ao C1.
- O commit de documentação posterior não modifica o código testado. A SHA final da branch deve ser obtida via git rev-parse HEAD / git ls-remote.
- Registro: comparação direta do registry base e HEAD em VM, tuplas [slug, id, index, playlistKey], deep equality, 67 tuplas e 67 chaves únicas; SHA-256 do JSON das tuplas: 9f9f759e5facd6df6b7615929f806f4b4c3a4eee7ddf99bfa6263667abd01979. Contagem 17 + 25 + 25. Não é verificação de playlists ou logs reais.
- Main remota conferida antes do push: 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a; ARQ01C1 remota: 3015965997420121dc698e02be792a8db97a8888.

### Evidência de execuções anteriores e repetição final

| Execução | Referência | Resultado observado |
|---|---|---|
| 26456, Node24 e 18656, Node22 | M01/M02 durante C2 antes do congelamento | Node exit 0, backup browser exit 0, sync browser exit 0, CI JS 19/19 em cada |
| 8680 | SEC/UX worktrees 1b70fd9 e 8bf929e | SEC Node exit 0, SEC02B1/B2/B3 exit 0, UX 320/390/430/1440 exit 0 |
| 27208 | Primeira integrada C2, antes do ajuste de espera | B1/B2/B3/C1 + VM C2 passam; falha na confirmação da ativação do worker 2; LAB EXIT 1 |
| 2840, Node24 | Árvore de trabalho após último ajuste, antes do commit | C2 migração v4, review ocupado, update/rollback funcional, expiração/offline/cache ausente/perda local, v3 rico aprovados; install/uninstall sucesso; standalone launch verified False, target True; LAB EXIT 0 |
| 23476, Node22 | Tentativa anterior ao commit | Sessão de saída indisponível na consolidação; não contabilizada como aprovação |
| 26092 | SHA 463e2de, Node22 e Node24, --test-reporter=tap | Em cada: 115 testes, 115 pass, 0 fail, 0 cancelled, 0 skipped, exit 0 |
| 16644, Node22 | SHA 463e2de, integrada B1/B2/B3/C1/C2 | PG 12/12, B1 16/16, B2 8 grupos, B3 5 grupos, C1 3/3 + prova servidor, VM C2 passam. Assertions iniciais da fixture v4 alcançaram etapa de atualização; falha em arq01c2-browser.py linha 60. LAB EXIT 1; cluster removido |

Não somar grupos browser a casos unitários. O rótulo final hardcoded "C2 BROWSER PASS 2/2 (standalone reported separately)" não é contagem exaustiva de assertions nem prova de standalone. A tentativa de Node22 no commit não alcançou reviewRecovery, rollback funcional C2, expiração/perda local C2, migração v3 rica nem standalone C2. Os resultados positivos anteriores de Node24 são evidências pontuais, não uma garantia de repetibilidade.

Trecho normalizado da falha Node22 (execução 16644, SHA acima):
```
B2 shell asset /demo-sw.js 2
B2 shell asset /demo.js 2
arq01c2-browser.py:60
assert sw_version(page)==2 and page.evaluate(... active?.state==='activated' && ...keys()).length===9 ...)
AssertionError
C2 browser exit 1
Disposable cluster removed
LAB EXIT 1
```
O teste exige a versão 2 no worker controlador, estado activated e nove assets; não foi registrada qual subcondição falhou nem causa raiz. Não diagnosticar corrida específica sem evidência. Não alterar timeout, assertions ou critérios apenas para obter aprovação. Nenhuma correção adicional de código feita na consolidação.

### Requisitos e limites das fixtures

- Migração C1 v3 simples e diário v1 vazio/compatível: aprovada em B3/C1; v1 com operação incerta bloqueada e preservada. C2 v4 rica: histórico sintético, rating, sessão pausada, marcador, registro suspenso, conflito/arquivo e intenção musical incerta; C2 v3 rica é a mesma fixture multi-livro com schemaVersion=3, não uma amostra independente de todos perfis reais v3. A prova de equivalência v3/v4 da execução 2840 não cobre formatos arbitrários.
- Backup C1: leitura, diário v2 e diário musical, incluindo intenção incerta e recibos, destino vazio, quota antes do ponteiro, consulta sem replay, rejeição de backup antigo/owner divergente/credencial aninhada; exatamente três pushLog esperados no servidor. O escopo não verifica segredos dentro de texto livre nem todos metadados de perfis reais.
- C2 review de perfil ocupado: somente staging das duas versões e sumário; não é resolução de conflitos, merge nem restore operacional. Teste positivo anterior em 2840; não alcançado na repetição Node22.
- C2 análise dinâmica: 2 scripts reais executados com DOM e writers substituídos por stubs, sem rede/storage. Os aliases foram rejeitados e o estado não mudou; isto não prova que todos handlers legados estão integrados ou que scripts da mesma origem não possam contornar o gate. O bridge PG provou bloqueio DML/cliente legado no modelo local; nenhuma RLS real.
- Login com contador de tentativa/seleção e boot sem perfil foram implementados; regressões B2/B3 cobrem resposta de recurso/identidade e contexto tardios, não equivalem a um teste adversarial dedicado de todas interleavings de login.
- C2 standalone: install/uninstall por CDP demonstrados, target de PWA.launch retornado na execução 2840, mas nenhuma janela observada com display-mode standalone; não aprovado. Android não executado: adb/emulator indisponíveis e caminhos padrão ausentes; nenhum SDK instalado.
- PWA: atualização B2 (mesma função, versões de shell), rollback, reinício offline e assinatura adulterada aprovados nos ensaios que atingiram esses pontos. C2 introduz diferença funcional restrita ao reviewRecovery; não é rollback para v0.19.1. Perda simulada C2 é localStorage.clear(), mantendo cache do shell; não representa perda física de disco, todos caches, IndexedDB ou servidor. Não inventa progresso offline no ensaio 2840. Não existe prova de recuperação autenticada depois de perda total.
- Proteção narrativa: canários, manifesto, shell, cache e respostas de ensaio testados em B2; não é auditoria dos pacotes editoriais reais. Não foi feita cópia de narrativa protegida ou migração de curadoria.

### Reprodução adicional na SHA congelada

```powershell
git checkout --detach 463e2def9dce952ad2b47bf0868b525b484aae55
# Em clone descartável, com Node 22.22.0 ou 24.19.0 no PATH:
$files=Get-ChildItem tests/m0*.js | Where-Object {$_.Name -notmatch 'browser|postgres'} | ForEach-Object {$_.FullName}
node --test --test-reporter=tap $files
$env:HS_PG_BIN='<PostgreSQL 17.12 local verificado>'
foreach($s in @('B1','B2','B3','C1','C2')) { Set-Item -Path ('Env:HS_ARQ01'+$s) -Value '1' }
node tests/m02d4a-postgres-contract.js
git diff --check 3015965 HEAD
git diff --exit-code 3015965 HEAD -- scripts data index.html sw.js .github
```
A repetição 16644 executa Node22 e Node24 sequencialmente, não dois clusters concorrentes; logs locais de execução capturados sem anexar saída bruta de fixtures editoriais. Os códigos e comandos permitem reproduzir. Não publicar logs pessoais, credenciais, ou dados editoriais.

### Resultado final Node24 na SHA congelada

Execução 16644, segundo ciclo (Node24.19.0): PG 12/12 e B1 16/16 aprovados; quatro grupos B2 Node/PG aprovados. B2 browser aprovou os três primeiros grupos (motor/identidade/SQL, UI em quatro larguras/temas e mensagens, ausência de canários futuros/resposta antiga), mas falhou antes do fim do quarto grupo:
```
B2 shell asset /demo-sw.js 2
B2 shell asset /demo.js 2
arq01b2-browser.py:135
AssertionError: worker 2 active
browser exit 1
Disposable cluster removed
LAB EXIT 1
```
B3, C1 e C2 não foram alcançados nesta repetição Node24. Ambos ciclos terminaram (processo 16644, 304,80s); exit 0 do PowerShell externo significa apenas término dos dois ciclos, NÃO aprovação: cada runner integrado retornou LAB EXIT 1. Nenhuma nova tentativa para mascarar instabilidade. Não houve alteração funcional após o congelamento.

### Matriz final de evidências na SHA 463e2de

| Prova | Node22 final | Node24 final | Evidência anterior / limite |
|---|---|---|---|
| M01/M02 Node | 115/115 | 115/115 | 0 skipped/fail/cancelled |
| M01/M02 browser + CI scripts | não repetidos nesta consolidação | não repetidos nesta consolidação | execução C2 anterior: 6 backup, 2 sync, 19 CI JS por ambiente |
| PostgreSQL | 12/12 | 12/12 | modelo local descartável |
| B1 HTTP/PG/Edge | 16/16 | 16/16 | 67 IDs, CAS, conflitos, recibos |
| B2 Node/PG | 4 grupos PASS | 4 grupos PASS | segurança e recuperação |
| B2 browser | 4/4 | 3 grupos; quarto FALHOU | worker 2 não confirmado; rollback posterior não executado no Node24 final |
| B3 Node/PG + browser | 2 + 3 grupos PASS | não executado (interrupção B2) | sete comandos mock e incerteza durável |
| C1 browser + servidor | 3/3 + prova servidor PASS | não executado | restore conjunto, 3 pushLog, quota, instalação/desinstalação |
| C2 VM | PASS | não executado | 2 scripts legados com stubs |
| C2 v4 rica | assertions anteriores ao update passaram | não executado | 2840 PASS completo |
| C2 update funcional | FALHOU na ativação | não executado | 2840 PASS, sem repetibilidade |
| C2 review ocupado/rollback/expiração/cache incompleto/perda local/v3 rica | não executados após falha | não executados | 2840 PASS pontual, staging sem merge |
| C2 standalone | não executado | não executado | 2840: install/uninstall sucesso, launch NÃO comprovado |
| SEC e UX originais | não repetidos nesta consolidação | não repetidos nesta consolidação | execução C2 anterior 8680 aprovada nos refs originais, sem merge |
| Android | não executado | não executado | SDK/emulador indisponível |
| Serviços/dados reais | não autorizado/não executado | não autorizado/não executado | mock/local não equivalem a operação real |

### Decisão final do Hub — recomendação técnica

**ARQ01C2: ENTREGA PARCIAL.** Candidata técnica integral: NO-GO enquanto atualização funcional e regressão de SW não forem repetíveis no Node22/24, e execução standalone não for demonstrada. GO restrito para uso das evidências e módulos sintéticos já validados; não aprovação geral. Candidata operacional: NO-GO (P0 identidade estável/recuperação, mapeamento completo de dados e restauração de perfil ocupado, todos escritores legados e proteção CAS/RLS real, distribuição protegida/chaves/artefatos). Publicação: NO-GO (gates operacionais, P1 Spotify real autorizado/equivalência e standalone/UX3B4, P2 Android e direitos/aprovação editorial/visual, rollback e custos). Nenhum gate real foi aprovado por simulação.

Menor conjunto para nova autorização (não iniciado): reproduzir e isolar a falha de ativação com diagnóstico do worker/cache, provar repetibilidade das baterias e standalone em ambiente descartável; concluir auditoria dinâmica e recuperação/migração sem perda para formatos efetivos; somente mediante autorização separada validar identidade, CAS/RLS, distribuição privada e Spotify, depois Android/UX/editorial/direitos e rollback de release. Não iniciar ARQ01C3 ou qualquer etapa seguinte. Main/produção intocadas; sem merge, deploy, CI remoto solicitado, serviços reais ou alteração de dados/curadoria. Publicação deste documento na branch isolada não significa publicação da PWA.
