# Heresy Score — ARQ01B1 | Primeira integração experimental v0.20

Data: 2026-12-17
Branch: arq01b1/identity-sync-lab
Base: f7705a07bea725c33f5a0da0400c73b5f482c006 (M02D4A)
Status: **bridge local integrado e validado no escopo descrito; runtime e publicação bloqueados**. Não é uma release 0.20.

## 1. Escopo e fontes

ARQ01A aprovado: bfd518d13311fb81554ff0ed2b0affc2a4319653. SEC02B3 código 1b70fd946c904faec6188b6a3c9fd77691ea353d, handoff 5094776c7988b4c35e81427cdeb6299e2e6df4c8 aprovado exclusivamente experimental. UX3B3 8bf929eb302a024fc4fc870a9cd8490216fd344d. Handoffs ARQ01A, SEC02B3, UX3B3 revisados no ciclo de análise anterior; referências e limites preservados. Nenhum merge, cherry-pick ou importação de protótipo SEC/UX. Reutilização seletiva por contrato e testes; código compartilhado já herdado de D4A.

Clone descartável a partir do commit fixo, branch isolada; nenhuma configuração do app publicado, conta de leitura, Spotify/Supabase real, dados pessoais, curadoria, manifesto editorial, migrations ou RLS real consultados/modificados. PostgreSQL e browser só em loopback com identidades e registros sintéticos. Nenhum serviço comprado ou instalado permanentemente.

## 2. Entrega efetiva e procedência

| Componente | Origem | Resultado |
|---|---|---|
| HSBookRegistry, HSBooks, HSPersistence, HSReadingEngine | M02B2/C e M02A | Reutilizados intactos; motor opera rascunho, commit transacional local, estado schema 4 |
| scripts/consolidated-sync.js | M02D3C | Extensão opt-in protocol:2, sem segundo coordenador, com operationId durável, revisões decimais e recibo validado; modo v1 mantido para regressão de laboratório, NÃO usar como fallback v2 |
| scripts/sync-conflict-recovery.js | M02D3B | Aceita readingType legado na projeção permitida; demais regras mantidas |
| scripts/book-backup.js | M01B/C/M02B2 | Corrige omissão de sceneMarkers em log, sessão, snapshot e registro suspenso; readingType preservado; campos aninhados secretos descartados; formato v3/v4 intacto |
| scripts/arq-contracts.js | ARQ01A + conceitos SEC02B3/UX3B3 | Identity, UnitRef, contentRef, projeção restritiva; sem emissão de grant, UI ou acesso a conteúdo; não carregado no app |
| tests/labs/m02d4a/contract.sql | M02D4A | Reutilizado INTACTO; row + receipt na mesma transação, CAS, roles/grants/RLS sintéticos |
| tests/labs/m02d4a/arq01b1-http.js | novo bridge | HTTP loopback, token aleatório de ensaio ligado a papel/owner fixo, valida escopo e payload, consulta SQL por sessão, não aceita DSN |
| arq01b1-integration.js, arq01b1-browser-fixture.js, arq01b1-browser.py (mesmo diretório) | novos ensaios | Motor/persistência/diário/HTTP/PG de ponta a ponta, Edge real com perfil descartável |
| tests/m02d4a-postgres-contract.js | runner D4A | Opt-in HS_ARQ01B1=1 após os 12 testes originais; cluster próprio e limpeza do runner; sem opção de conectar a banco existente |
| tests/m01b-backup-protection.js | M01B | 1 caso novo de marcadores, readingType e sanitização; assertions antigas mantidas |

Não alterados: index.html, sw.js, registry, motor de leitura, estado, UI, scripts Spotify, dados editoriais, SQL do laboratório, CI e deploy. Nenhum novo runtime habilitado. Os artefatos de teste não representam outro aplicativo.

## 3. Inventário dos controladores/escritores

Inspeção estática git grep em index.html, patch-v0102.js e scripts, além de handoffs. Inventário por família (não prova fechamento exaustivo de todos os aliases/callbacks).

| Caminho | Função atual | Destino / gate |
|---|---|---|
| index.html: commitReading/tryReading, início/pausa/retomada/finish/cancel | chama motor via HSPersistence.transact | manter como controlador de transição |
| reading-engine.js: start/pause/resume/finish/reopen/cancel | único motor de transições no laboratório | preservar e testar; não duplicar |
| reading-recovery.js e spotify-chapter-resume.js | reabertura e retomada passiva/musical | delegar motor e validar contexto, sem Spotify real |
| index.html: save(), init de done e seed histórico; openLog/feedback | save direto, edições de dados | inventário e adaptação a commit/lock único antes de ativação |
| index.html: cloudPushChapter/cloud pull/cloudRequest | REST legado, alteração/importação de logs | desativar em futura migração; não ativar junto de v2 |
| patch-v0102.js: botão histórico da unidade 17 | escrita direta de registro legado | preservar alias e readingType; encaminhar controlador quando autorizado |
| book-state.js / book-switch.js | migração, troca, aliases done/active, limpeza específica de fixture antiga | manter registro; revisar mutações e sincronização antes de publicação |
| book-backup.js | importação não destrutiva e rollback local, usa save() | manter v3/v4; adaptar ao lock único e backup completo do diário futuramente |
| scene-transition-markers.js / feedback-direction.js / reader-foundation.js / reader-ux-v3.js | marcadores, avaliações, handlers/persistência | inventariar por comando, guardar metadados; não criar motor paralelo |
| Spotify wrappers: patch, pilot, runtime-fit, resilient, folder-guide, read-ahead, prelude, chapter-resume | efeitos externos e alguns updates locais | gate Spotify posterior, sem alteração nesta fase |
| supabase-sync-foundation.js / sync-conflict-recovery.js | adaptadores/validadores históricos | utilizar funções necessárias, não iniciar segundo sync |
| consolidated-sync.js | importação de ausentes e metadados de ack | coordenador único v2 no ensaio; preserva divergências |

Leituras/renderizações também referenciam done/active (chapter-deck, dramatis, archive, diagnostics etc.); grep não distingue efeitos automaticamente. Motor único demonstrado para comandos de sessão do harness; NÃO afirmar que todos escritores do aplicativo legado já foram removidos. Resta inventário exaustivo por handler, baseline/lock cooperativo em todos os escritores e remoção dos caminhos legados antes de ativar.

## 4. Contrato consolidado

Identidade lógica opaca readerId, vinculada a owner_hash sintético (synthetic-a/b); servidor deriva papel/owner do token de ensaio aleatório, verifica owner indicado e usa sessão SQL apropriada. O código de recuperação real não foi usado nem migrado. Compatibilidade conceitual: credencial verificada resolve leitor estável; rotação/recuperação futuras não devem renumerar leitor ou confundir vínculo Spotify. Token fica em memória; não exportar, não transmitir em URL. Nenhuma prova de autenticação real, JWT, RLS de produção, rotação ou mapa legado.

UnitRef = bookSlug, unitId, sequenceIndex, playlistKey. HSBookRegistry é fonte única; mismatch rejeitado. 67 unidades de runtime (17/25/25), slugs, chapter-N, Prelude índice 1 e Aftermath 25 do VI e playlistKey slug:índice preservados; testes M02B2/C de paridade anteriores reexecutados. Não adicionar Legion nesta etapa.
Diário: mesmo namespace/store lógico M02D3C, versão de formato 1 com marcador protocol=2; pendência {payload,expectedRevision,operationId,action}; recibo {revision,payload,operationId,action,expectedRevision}. Revisões canônicas positivas, string decimal até bigint assinado; null para criação. V1 não interpretado silenciosamente como v2; diário v1 não vazio bloqueia e requer migração explícita, v2 não lido em modo v1. Owner do journal validado em v2.

Fluxo real: motor → HSPersistence.transact → HSConsolidatedSync (lock/baseline) → grava pending com operationId → HTTP POST /sync → papel PG → apply_operation → row+receipt atômicos → leitura do recibo por ID → validação exata → recibo local antes de ack → commit do metadado cloudSynced → finalização. Nenhum upsert incondicional. Erro, ausência de recibo, timeout ou resposta inválida preservam pending, sem replay automático. A verificação exige ID, ação, intenção, conta, livro, unidade, revisão esperada/nova, tombstone e payload; não aceita confirmação por mero conteúdo da linha. Recibo local validado tem base/revisão rechecadas. O backend guarda intenção e resposta original; SQL extrai bigint como texto antes de parse JS, inclusive recibos. cloudSynced significa confirmação da operação observada, não prova de que nenhum outro dispositivo já avançou. Não há atomicidade distribuída.

Conflito CAS: leitura de linha autorizada, mantém registro local e divergência (incluindo payload preservado do tombstone), arquiva versões anteriores e mantém pending v2 para revisão; nenhuma resolução automática. Pull lê todos os registros de um livro numa única instrução SQL (snapshot único, máximo atual 25 unidades); sem cursor HTTP multipágina demonstrado. Projeção profunda recusa campos inesperados. A importação não substitui log local. Backfill e resolução explícita não implementados.
Reopen: motor suspende log; push(n,rev,"reopen") transmite intenção vazia e valida recibo contra registro anterior preservado pelo SQL. Reabertura confirmada grava tombstone/revisão; save comum não ressuscita. Cancelamento usa E.cancel e restaura registro, harness marca cloudSynced=false, compensação explícita complete sobre revisão do tombstone. Conclusão usa E.resume/finish e complete. Cancel/complete durante reabertura de resultado incerto permanece caso de reconciliação; não habilitar no runtime sem controlador e fluxo UX próprios. Revisão esperada exigida para reopen/complete. Transições do motor continuam locais, sincronização não depende de Spotify.

## 5. Contratos narrativos (somente preparação)

HSArqContracts.contentRef delimita readerId + UnitRef + kind (music/narrative/image) + editorialVersion + shellBuild + authEpoch. Projeção recebe prefixo autorizado como entrada experimental e limita ao prefixo local contíguo sem pendingReopens; capacidades music/archive falsas por padrão, sem payload/grant, não substitui autorização na origem. Tipos musicais separados de narrativa e imagem. Este contrato NÃO prepara playlist, NÃO desbloqueia conteúdo e NÃO faz emissão de autorização; futuros escopos de preparação e playback deverão ter decisão independente da liberação narrativa. Nenhuma origem SEC02B3, cache narrativo ou overlay UX3B3 incorporados. Apenas fixture pública neutra loopback para teste do sync.

## 6. Evidências e reprodução

Windows, Node v24.19.0, PostgreSQL 17.12 portátil oficial EDB verificado por SHA256 a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08, Python/Playwright/Edge instalados. Sem instalação permanente. Diretório temporário próprio e portas 127.0.0.1 efêmeras; cluster initdb novo com credencial descartável e verificação de data_directory pelo runner. Browser perfil exclusivo, CSP restritiva, rotas externas bloqueadas por Playwright, SW desativado. Tokens sintéticos apenas memória/stdin. Não foi executado Android físico, CI remoto ou Node22 nesta rodada.

Comandos (PowerShell no clone descartável):
```powershell
$files=Get-ChildItem tests/m0*.js | Where-Object {$_.Name -notmatch 'browser|postgres'} | ForEach-Object {$_.FullName}
node --test $files
node tests/m01c-browser-backup.js
node tests/m02d3c-browser-sync.js
$lines=Get-Content .github/workflows/ci.yml | Where-Object {$_ -match '^\s+node tests/'}
foreach($line in $lines){node (($line.Trim() -split ' ')[1])}
$env:HS_PG_BIN='<binarios PostgreSQL locais confiáveis>'
$env:HS_ARQ01B1='1'
node tests/m02d4a-postgres-contract.js
git diff --check
```

| Grupo final | Resultado |
|---|---:|
| Node M01/M02 (incluindo novo teste de backup) | 115/115 |
| Edge backup M01C | 6/6 |
| Edge sync M02D3C | 2/2 |
| Scripts JS CI históricos | 19/19 |
| PostgreSQL M02D4A originais | 12/12 |
| Novos cenários HTTP/PG/Edge ARQ | 16/16 |
| Total de verificações heterogêneas | 170/170 (153 anteriores + 17 novas) |

Execução Node/browser/CI processo 7200: 115 Node, 6 Edge backup, 2 Edge sync, 19 JS CI, exit 0, 37,32s. Execução PostgreSQL + bridge final processo 20568: 12/12 + 16/16, LAB EXIT 0, 54,51s, cluster removido. Contagem não inclui novamente a linha de PASS interna do navegador: é parte de um dos 16 cenários. Não somar tentativas anteriores.

16 cenários novos:
1. 67 identidades/chaves e mismatch; 2. motor→disco→HTTP→PG→recibo; 3. socket encerrado após commit, ID persistido, recarga do disco e verificação sem reenvio; 4. timeout após efeito confirmado, consulta posterior; 5. dois leitores e isolamento de recibos/owner; 6. dois dispositivos com estados/diários separados concorrendo pela mesma criação, vencedor único e divergências mantidas; 7. reopen/cancel compensado/complete, stale save rejeitado, payload do tombstone preservado; 8. cliente HTTP legado negado; 9. duas instâncias com lock/diário compartilhado sem replay; 10. bigint 9007199254740993→9007199254740994 exato; 11. recibo com ID adulterado rejeitado e depois recuperado corretamente; 12. contrato narrativo deny default; 13. pull snapshot único HTTP/SQL; 14. ausência de recibo não libera retry; 15. diário v1 não vazio bloqueia; 16. duas abas reais Edge, Web Locks, timeout controlado após commit, fechamento completo e reabertura com mesmo perfil/origem, pending persistido, verificação por recibo, contador servidor de um push no cenário.

Provas anteriores reexecutadas incluem CAS concorrente com wait_event_type=Lock observado, duplicata simultânea por ID, RLS de laboratório e DML direto negado a papéis modernos/legado, rollback row+receipt, falha de INSERT do recibo reverte linha, snapshot repeatable read, unidade inválida. Backup v3/v4 não destrutivo, restore com falha de quota, notas/sessões existentes mantidas, dados secretos excluídos. Novo caso exporta marcadores de sessão/snapshot/reopen/log e readingType, restaura log ausente sem segredos. **Não foi demonstrada restauração integral da sessão, do diário v2 ou dos recibos em outro dispositivo**: o backup existente exporta sessão e snapshots mas importa somente logs ausentes. Não tratar backup v3/v4 como imagem integral de recuperação.

Falhas/ajustes: primeira rodada bridge processo 23476 passou 12 originais e primeiros 3 novos, falhou verify com timeout de 100ms reutilizado; recriar cliente com timeout normal e consulta explícita passou em 18836 (12 cenários; denominador impresso 11 corrigido). Rodada 20408 após reforço de journal e pull: 15/15. Edge 22856 retornou sucesso na primeira aba sob simulação de socket encerrado, segunda local-stale; premissa de resultado incerto não satisfeita, motivo de rede não comprovado (possível retry de transporte, não afirmar). Mudança para atraso de 8s após commit com timeout de 5s demonstrou resultado incerto e recuperação 20568, uma chamada push observada no cenário. O protocolo de recibo evita duplicação de efeitos no SQL, não garante inexistência de retries de todo stack de rede.

## 7. Bloqueios e compatibilidade

A02: bridge v2 e recibos/CAS demonstrados em PG/HTTP local. A05: caminho feliz e conflitos de reabertura demonstrados com compensação explícita. A01: identidade simulada e isolamento demonstrados; recuperação/credencial real não implementadas. A03: cliente legado negado no lab, escritores runtime continuam ativos; não confundir papéis separados com Supabase anon real. A04/A06/A07: proteção narrativa, grant, revogação, shell e offline ainda bloqueados; SEC02B3 aprovado apenas experimental. A08/A09: nenhuma escrita Spotify ou comando UX novo. A10: registro preservado, não há nova obra. A11: snapshot de uma consulta, v3/v4 compatíveis, diário v2 completo ainda sem backup/restore e migração explícita. A12: laboratório integrado parcial, Android/Node22, CI remoto e SEC/UX conjuntamente ainda pendentes. A13: editorial/arte não iniciado.

Riscos técnicos: armazenamento local/diário separados, ausência de transação atômica entre chaves/servidor, perda de disco e corrupção adversarial não cobertas; Web Locks cooperativo não protege escritores antigos nem outras origens/dispositivos; falta migração de journal v1 e preservação de recibos históricos em backup, resolução explícita de conflito, reconciliação de cancelamento enquanto reopen incerto, lock para todos escritores e regras para operações fora do harness. SQL original mantém limites fixos 17/25/25, payload parcial no servidor SQL (HTTP valida projeção), identidade de sessão SQL artificial; não usar laboratório como API real. HTTP uma página por livro, sem cursor real. V2 não comprova proteção contra cliente comprometido nem persistência em falha física. Não habilitar o comportamento fora do laboratório.

## 8. Rollback e próximo gate

Rollback atual é descartar/desativar branch e harness; main não mudou. Para dados do ensaio: parar envio, preservar reading e journal juntos antes de inspeção, não converter pendente para v1 nem reenviar, consultar recibo e reconciliar; após teste remover cluster e perfil descartáveis. SQL rollback atômico comprovado nos testes originais. Restore de backup v3/v4 somente ausentes, sem substituir notas e sessões existentes. Futuro cutover exige export/restore integral validado, identidade real, migração e bloqueio servidor de DML legado; downgrade jamais reabre escrita direta ou autorização narrativa antiga.

Proposta ARQ01B2, sujeita a autorização: (1) selar gaps de journal/reopen e writer gate necessários ao laboratório, incluindo teste de falha de commit/restore v2; (2) incorporar seletivamente contratos e testes SEC02B3 final, conectar origem fictícia à progressão confirmada via bridge, prefixo sem tombstones, pacote musical distinto de narrativa; nenhum recurso futuro em bundle/cache shell; (3) projetar Home/Biblioteca usando DTO restritivo de UX3B3, passivo e reversível, sem acoplar ao runtime publicado; host usa controladores existentes, comandos adversariais negativos; não iniciar UX3B4 sem autorização; (4) regressões conjuntas 170 anteriores + novos testes de revogação, cache, XSS/schema, upgrade/rollback, duas identidades e Android, preservar 67. Gates: zero perda/replay silencioso, zero conteúdo não autorizado, zero caminho legado ativo em versão integrada, backup/rollback comprovados. Se algum gate falhar manter feature desativada. Spotify, infraestrutura, autenticação e migração real dependem de autorizações futuras.

**Conclusão:** primeira integração funcional em laboratório, não candidata operacional à v0.20. Nenhuma próxima fase iniciada. Não realizar merge/deploy, acesso a dados reais, alteração editorial ou introdução de custos.
