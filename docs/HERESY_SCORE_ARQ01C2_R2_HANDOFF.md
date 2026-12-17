# Heresy Score — ARQ01C2-R2 | Diagnóstico causal e estabilização

Data: 2026-12-17. Branch arq01c2-r2/causal-stability.
Base: 65872f44a1af7fda7d4be5d154f90cd60fa8485c.
Código diagnóstico inicial: 7c1438a47b1541df8ce087f2ecfb834a88af906b.
Código congelado final de testes: 19ca69a6037f2721120df1d2cba3ea3f30f2f102.
Escopo: laboratório sintético descartável. Handoffs C2 e R1 preservados. Não é ARQ01C3 ou release.

## 1. Hipótese, desenho A/B e resultados iniciais

R1 observou candidato instalado em waiting, controlador antigo em execução e ambos caches íntegros. Hipótese: consultas repetidas de versão podem acordar outgoing worker. R2 usa o mesmo worker/Edge/shell neutro em perfis separados, mesma origem por bloco, ordem ABBA balanceada, 2 fresh e 2 restart offline por braço por Node. Ambos braços têm CDP desde antes da navegação, wrapper transparente de register, estados DOM, updatefound, statechange, controllerchange, IDs CDP de clientes controlados, hashes e requisições. A consulta de versão repetida a cada ciclo (~100ms) é a variável A; B observa DOM sem enviar mensagens durante transição. Ambos consultam versão antes/depois e exigem activated, cache íntegro e rollback. O ensaio não é reprodução exata do loop histórico (observação adicional e logging podem alterar timing). Não há PG/identidade na fixture isolada; integração é ensaiada separadamente. Deadline 40s original, sem ampliação. Após falha A em waiting, pausa diagnóstica de sondagem de 10s previamente definida, sem reload, skipWaiting ou segundo update; eventual recuperação não reclassifica a falha.

Primeira série, anterior ao reforço da identidade do controlador:
| Node | A | B | Detalhes |
|---|---:|---:|---|
| 24.19.0 | 4/4 | 4/4 | 8/8 update, hashes e rollback |
| 22.22.0 | 3/4 | 3/4 | A7 waiting por 40s; B5 snapshot activating, assertion final rejeitou |
| Total | 7/8 | 7/8 | 14/16, falhas distintas |

Node22 A7 restart: 336 postMessage, 40031ms; cache candidato com 9 entradas; active/controller activated, waiting installed; CDP antigo stopping -> starting, novo instalado; após 10s sem sondagem candidato permaneceu waiting, controller1. Não se atribuiu a reativação a mensagem individual: coincidência temporal, não causalidade demonstrada. Cessação não liberou o candidato. Não confundir com prova de que mensagens não contribuem para o bloqueio inicial. CDP controlledClients em alguns eventos do restart é vazio apesar de controller DOM presente; não inferir ausência de cliente por esse campo sozinho. B5 fresh: leitura de registration/controller anterior e evento de controllerchange novo coexistiram durante avaliação assíncrona do cache; snapshot subsequente mostrou controller2/activating. Assertion original permaneceu e falhou. É falha de observação/coordenação de estados, não evidência de waiting prolongado em B5. As duas falhas não são equivalentes. Não há efeito causal do Node demonstrado.

## 2. Intervenções

Somente código de laboratório/testes: arq01c2r2-ab.py, arq01c2r2-standalone.py, seleção de runner R1, observador R1, instrumentação do handler de mock, provas B3/C1. Nenhuma alteração de SW, cliente, motor, coordenadores, mock de efeitos, dados, regras de autorização, timeouts 40/45s, Spotify 1500ms, assinatura ou política de cache. O observador conserva referência ao controlador de saída e exige objeto diferente, igualdade ao worker ativo, estado activated, ausência de waiting/installing, evento controllerchange, cache 9 e versão 2, depois verifica os 18 hashes independentes e rollback. Nenhum relaxamento; novo snapshot deve continuar verificando versão e estado. HS_R2_CHAIN_ARM=A habilita sondagem antiga na cadeia para diagnóstico; B é default passivo. O teste A/B inicial antecede o reforço, está preservado na evidência. Não confundir reforço do observador com correção do runtime.

## 3. Mock Spotify — diagnóstico

Instrumentação sem payload/credencial: R2 MUSIC registra sequência local, rota, operação, chegada, grant, autorização adicional, execução mock, contagem de efeitos/recibos, finish/close e ms relativos. R2 CLIENT registra duração da chamada, código e outcomeUnknown. Transporte percorre grant e até duas autorizações adicionais por operação, cada qual consulta PG; latência pode se acumular. Não alteramos esse caminho porque não há evidência causal suficiente do timeout espontâneo R1.

Nova prova B3: createPlaylist autorizada em escopo distinto, atraso existente de 3000ms após efeito/recibo, timeout do cliente 1500ms, diário persistido, tentativa repetida bloqueada, readback confirmado, exatamente um efeito, subsequentemente already-created. Não cria registros históricos nem toca Spotify real. Primeira cadeia serial na SHA 7c1438a: ambos Node PG/B1/B2 passam; B3 provas anteriores passam; nova prova falhou por erro do teste, acesso a .music em Promise de exportProfile sem await. Timeout e efeito observado no servidor (8->9), mas prova durável incompleta; ambos EXIT1, C1/C2 não alcançados. Correção apenas await explícito no teste, SHA 19ca69a. Não apagar falhas.

Cadeia serial final (PID26920) ambos Node EXIT0, 289,91s juntos. C1 create normal Node22 892ms, Node24 759ms; timeout deliberado B3 1690/1787ms ponta a ponta (inclui refresh prévio); Node22 trace13 grant 170ms, autorização 332ms, nova autorização 502ms, conexão fechada 1503ms sem resposta, mock termina 3513ms com 9 efeitos/9 recibos (antes 8/8); recibo confirmado por observe e repetição bloqueada. Node24 mesma prova passa. Os 3000ms são falha induzida, não explicam retrospectivamente R1. C1 mantém assertion original de sucesso normal; se outcomeUnknown inesperado, verifica diário/guard antes de falhar, sem replay. Contenção é hipótese a testar no par concorrente, não fato.

## 4. Suítes seriais finais

| Suíte | Node22 | Node24 |
|---|---|---|
| PG | 12/12 | 12/12 |
| B1 | 16/16 | 16/16 |
| B2 | 4 Node/PG + 4 browser | idem |
| B3 | 2 Node/PG + 3 grupos browser + nova prova timeout | idem |
| C1 | 3/3 + servidor | idem |
| C2 | VM e browser PASS | PASS |
| B2/C2 update | 1210/1215ms espera observador | 1198/1217ms |
| Hashes | 18/18 por update | idem |
| Rollback funcional | PASS | PASS |
| Standalone | install/uninstall, target True, launch verified False | idem |
| Runner | EXIT0 | EXIT0 |

Cada cadeia usa clusters/identidades e perfis novos; B2 restart offline, C2 diferença funcional build2 reviewRecovery e rollback para build1, preservação de snapshot incluindo ambos diários/recibos e review, migração rica v3/v4, autorização, expiração, canários, cache adulterado/ausente, perda local. B1 67 IDs/chaves e B3 67 vínculos preservados. Contagens de grupos não são casos unitários exaustivos. Sem garantia de ausência de mistura em todos documentos concorrentes, sem validação editorial real. A avaliação integral depende de evidências adicionais.

## 5. Reprodução

Windows, Edge/Playwright, Python3.15.0, Node22.22.0 portátil oficial checksum verificado e Node24.19.0, PG17.12 local portátil SHA256 a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08. Sem custo/instalação permanente. Execute em clone descartável, sem dados reais. Variantes:
```powershell
git checkout --detach 19ca69a6037f2721120df1d2cba3ea3f30f2f102
node --version
$env:HS_R2_AB='1'; $env:HS_R1_ATTEMPTS='8'
node tests/labs/m02d4a/arq01c2r1-isolated.js
Remove-Item Env:HS_R2_AB
$env:HS_R2_STANDALONE='1'
node tests/labs/m02d4a/arq01c2r1-isolated.js
Remove-Item Env:HS_R2_STANDALONE
$env:HS_PG_BIN='<PG local verificado>'
$env:HS_R1_PASSIVE='1'; $env:HS_R2_CHAIN_ARM='B'
foreach($s in @('B1','B2','B3','C1','C2')){Set-Item -Path ('Env:HS_ARQ01'+$s) -Value '1'}
node tests/m02d4a-postgres-contract.js
# concorrência: duas worktrees separadas, mesmas flags, Node22 e Node24 executados simultaneamente.
$files=Get-ChildItem tests/m0*.js | Where-Object {$_.Name -notmatch 'browser|postgres'} | ForEach-Object {$_.FullName}
node --test --test-reporter=tap $files
node tests/m01c-browser-backup.js
node tests/m02d3c-browser-sync.js
$lines=Get-Content .github/workflows/ci.yml | Where-Object {$_ -match '^\s+node tests/'}
foreach($line in $lines){node (($line.Trim() -split ' ')[1])}
```
SEC/UX: worktrees dos refs 1b70fd9/8bf929e, comandos dos handoffs originais, sem merge. Não publicar logs com payload ou tokens. R2 evidence JSONL contém somente lifecycle/timing/hashes/resultado normalizados; IDs de target/client locais e URLs loopback são sintéticos.


## 6. Concorrência controlada e regressões finais

SHA 19ca69a, duas worktrees independentes e clusters/perfis descartáveis, início 18:29:47 BRT; término Node24 18:32:44, Node22 18:32:45. PID24208. Sem outras baterias deliberadamente concorrentes. Ambos LAB EXIT0. As duas cadeias repetem PG12/12, B1 16/16, B2 8 grupos, B3 5 grupos + timeout de create, C1 3/3 + servidor, C2 VM/browser. Standalone padrão não confirmado em C2. As worktrees foram removidas.

| Medição | Node22 serial | Node24 serial | Node22 concorrente | Node24 concorrente |
|---|---:|---:|---:|---:|
| B2 ativação observada (ms) | 1210 | 1198 | 1307 | 1233 |
| C2 ativação observada (ms) | 1215 | 1217 | 1355 | 1374 |
| C1 create normal ponta a ponta (ms) | 892 | 759 | 1138 | 975 |
| B2/C2 hash por transição | 18/18 | 18/18 | 18/18 | 18/18 |
| Timeout deliberado create/recibo sem duplicação | PASS | PASS | PASS | PASS |
| Cadeia completa | EXIT0 | EXIT0 | EXIT0 | EXIT0 |

Há aumento observado de latência sob concorrência (246/216ms na criação C1), mas amostra de um par por condição, sem medição independente de CPU/IO e sem reprodução do timeout espontâneo R1. Não provar contenção causal. Os três passos de grant/autorização acrescentam latência mensurável; não otimizar nem retirar autorização sem diagnóstico. Nenhum timeout espontâneo observado nas quatro cadeias finais. A falha induzida conservou intenção, bloqueou replay, confirmou recibo e exatamente um efeito em todos quatro. Registros e permissões preservados nos cenários de rollback. Não houve alteração no mock, runtime ou timeouts.

Regressões finais PID18276, SHA 19ca69a: Node22 e Node24 cada 115/115 unitários, 0 fail/skipped/cancelled; M01C browser 6/6, M02D3C browser 2/2, CI scripts locais 19/19; exit 0. PostgreSQL/B1 incluídos nas cadeias (não somar repetições como testes distintos). SEC refs 1b70fd9: SEC01/SEC02A Node 2/2, SEC02B1, B2, B3 browser exit0. UX ref 8bf929e: 320/390/430/1440 sem writes, novas requisições remotas ou mudança de sessão; exit0. SEC/UX executados no Node24/Edge em worktrees originais, não merge; não declarar que foram executados em Node22. Worktrees removidas. CI remoto não executado.

## 7. Standalone — avanço específico

Sonda independente no Edge headed, perfil descartável, Node24, PID18276. Instalação sem erros. PWA.launch default devolveu target, porém páginas da origem ficaram na mesma janela 754309920; verificação false. Em seguida PWA.changeAppUserSettings(manifestId, displayMode="standalone") aceito apenas nesse perfil descartável; segundo launch produziu janela distinta 754309929, observada em Playwright como página real da origem, matchMedia(display-mode: standalone)=true e window.arq disponível. Desinstalação retornou sucesso. Portanto abertura independente COM CONFIGURAÇÃO EXPLÍCITA comprovada; padrão não comprovado. Não é correção no manifest nem alteração do navegador pessoal. IDs de janela são locais, temporários. Não afirmar que offline standalone/restart instalado ou Android foi validado. A opção explícita pode explicar o sintoma anterior de target sem janela; não comprova a causa de todos os ensaios R1.

## 8. Repetição A/B após reforço

SHA 19ca69a, PID18276, quatro tentativas por Node (um fresh e um restart por braço), mesmos prazos. Node22 A2/2 B2/2; Node24 A2/2 B2/2; 8/8 com versão/controlador novo activated, hashes 18/18 e rollback. Primeira série 14/16; total 22/24 (A11/12, B11/12). Não combinar como experimento estatístico único porque observador foi reforçado entre séries. Na última série nenhum waiting prolongado, nenhum teste de cessação adicional alcançado; o teste negativo inicial permanece. Logs mostram estados activating antes de activated, inclusive respostas de versão2 durante activating, reforçando a necessidade de exigir estado real e identidade distinta. Não aceitar só resposta2 nem cache completo. Quatro cadeias finais passivas 4/4, oito transições B2/C2 atingidas; nenhuma falha de atualização nessas cadeias. Amostra limitada: não prova ausência de instabilidade em outras cargas/clientes. Não foi executada cadeia integrada com HS_R2_CHAIN_ARM=A; A/B isolado é a comparação realizada. Não há causa raiz conclusiva. Não há evidência de defeito funcional específico no SW que justifique mudança.

## 9. Evidências e decisão

[ARQ01C2_R2_EVIDENCE.jsonl](ARQ01C2_R2_EVIDENCE.jsonl): 5018 registros filtrados de logs locais, quatro resultados A/B, 1150 eventos de timing musical e 15 eventos standalone, hashes de assets neutros, lifecycle, snapshots e resultados. Alguns códigos de saída das primeiras execuções foram registrados no output do terminal e no handoff, não no arquivo Tee original. Nenhum corpo de pacote, credencial ou registro pessoal. R1 original permanece histórico. Comandos reproduzíveis seção 5, resultados das tentativas seções 1–8. Nenhuma assertion enfraquecida; erro inicial de await corrigido em commit separado.

| Nível | Decisão |
|---|---|
| Diagnóstico causal SW | INCONCLUSIVO: correlação de sondagem e restart antigo, cessação por 10s não liberou; causa única não demonstrada. |
| Observador | Reforçado e aprovado nas repetições finais, sem alteração do runtime. |
| Cadeia integrada | 4/4 finais, serial/concorrente, ambas versões; falhas iniciais preservadas. |
| Standalone | GO restrito com configuração explícita em perfil descartável; default pendente. |
| Candidata técnica integral | ENTREGA PARCIAL / NO-GO integral: waiting histórico reproduzido, causa não resolvida, standalone default pendente. GO para evidências e módulos comprovados. |
| Candidata operacional | NO-GO: identidade estável/recuperação, migração de todos formatos reais, recuperação perfil ocupado, escritores/CAS/RLS, distribuição editorial privada/chaves e equivalência musical real. |
| Publicação | NO-GO: gates operacionais, UX3B4, Android, arte/direitos/revisão editorial e rollback real. |

Próximo passo mínimo recomendado, somente com autorização: investigar o candidato em waiting via eventos de lifecycle e clientes controlados, sem alterar política de segurança; testar se fechamento do cliente antigo libera o candidato sem novo update, e separar lifecycle nativo de interferência do observador; validar fluxo de instalação default e restart offline standalone. A instrumentação atual permite reproduzir e registrar. Não executar outras fases. Sem causa demonstrada, não ampliar timeout Spotify ou retirar autorização. Se falha espontânea voltar, comparar traces grant/mock/close e carga, mantendo intenção incerta. Bloqueios P0 operacionais e P1/P2 históricos permanecem. Main 39957fe e R1 65872f4 verificados antes da publicação. Sem alteração de SW/cliente/mock/dados/scripts/CI, handoffs anteriores, Supabase, Spotify real, migração, merge, deploy, custo, UX3B4 ou ARQ01C3. Somente branch R2 e documentação de laboratório.
