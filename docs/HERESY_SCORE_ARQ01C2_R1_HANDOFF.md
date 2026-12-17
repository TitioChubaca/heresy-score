# Heresy Score — ARQ01C2-R1 | Diagnóstico e estabilização da atualização PWA

Data: 2026-12-17
Branch: arq01c2-r1/sw-stability
Base: 0198c9f2823181f6459cd9b99268bdf9e58f4b06 (ARQ01C2 consolidada).
Implementação diagnóstica/observador testada: 3ef26212fcc310803bc062b93188c19b0648c144.
Handoff histórico preservado: docs/HERESY_SCORE_ARQ01C2_HANDOFF.md (sem alterações).
Escopo: laboratório sintético, correção direcionada. Não é ARQ01C3, migração operacional ou release.

## 1. Sintoma histórico e metodologia

C2 congelada 463e2de: repetição Node22 falhou no C2 browser, linha 60 (controle/ativação/cache); Node24 falhou no B2 browser, linha 135 (worker2 active). Houve execução positiva anterior, portanto não era falha determinística. Handoff original registra limitações. R1 criou clone descartável, executou a implementação original do worker, sem alterar o protocolo, tempo de espera ou assertions, acrescentando observação:
- servidor registra apenas rota neutra, versão solicitada, SHA-256 dos bytes renderizados e sec-fetch-dest; nenhum token, payload protegido ou log pessoal.
- arq01c2r1_diag.py: CDP ServiceWorker.workerRegistrationUpdated, workerVersionUpdated e workerErrorReported, estados DOM de registration.installing/waiting/active, updatefound/statechange/controllerchange; snapshot separado de versão retornada por mensagem, worker ativo, controlador e caches. Observação começa imediatamente antes da atualização; registro inicial e instalação inicial são vistos nas requisições e snapshot do estado já ativo, não em uma captura CDP completa desde o primeiro register.
- snapshots registram nomes, tamanhos e SHA-256 dos nove assets de cada geração. Comparação posterior com hashes da origem, sem armazenar corpos ou conteúdo.
- execução isolada em Edge real com perfis descartáveis (novo e fechado/reaberto offline antes de update), mesma implementação do worker, autoridade e composição neutra equivalente à fixture B2; sem banco, identidade ou grants. Execução encadeada com PG real local e B1/B2/B3/C1/C2; dois Node com mesmo Edge/Playwright.
- A instrumentação pode alterar timing. Testado também modo passivo HS_R1_PASSIVE=1, sem sessão CDP de lifecycle; DOM e snapshots ainda são observadores.

## 2. Evidência ANTES da correção

[ARQ01C2_R1_BASELINE_EVIDENCE.json](ARQ01C2_R1_BASELINE_EVIDENCE.json) contém eventos CDP, snapshots, hashes da origem e comparação das duas execuções encadeadas (PID 18068), antes de alterar o observador. Worker e cliente originais. Node22 terminou LAB EXIT 0 (B2 e C2 update/rollback); Node24 passou B2/B3/C1, mas reproduziu falha C2. Dados observados C2 Node24:
- controllerVersion=1; registration.active e controller: activated.
- registration.waiting: installed; installing=null.
- caches arq-b2-shell-1 e -2: 9 entradas em cada; 9/9 SHA-256 correspondem aos bytes entregues pela origem da respectiva versão, inclusive /demo e /demo.js distintos entre builds.
- eventos DOM: active activated -> updatefound installing -> updatefound installed; nenhum controllerchange.
- CDP worker novo instalado; antigo activated/running -> stopping -> stopped -> starting -> running, ainda com cliente controlado. O novo não chegou a activating/activated.
- nenhum erro de digest, instalação incompleta ou divergência de versão nos caches observados. Falha no assert de ativação, C2 browser exit 1, cluster removido. Não é possível generalizar para as falhas antigas B2 sem snapshots; ambas têm sintoma de controller2 não confirmado, mas a causalidade comum não foi comprovada.

Conclusão proximal demonstrada: instalação concluída, candidato íntegro em waiting, troca de controlador não concluída. Hipótese principal: o observador anterior executava sw_version(page) repetidamente (postMessage para o controlador antigo, a cada ciclo com pausa de 100ms), podendo acordá-lo enquanto o navegador tenta substituí-lo. A sequência stopped -> starting é consistente com essa hipótese. Não há trace que atribua inequivocamente o restart a uma mensagem específica ou descarte outros eventos do Edge/Playwright. Não foi demonstrada diferença causal Node22 vs Node24: ambos são host HTTP e runner, o navegador é o mesmo; ambos passaram ensaios isolados. Sem diagnóstico conclusivo da causa raiz, não alterar skipWaiting, clients.claim, cache, CSP ou autorização por tentativa.

## 3. Correção direcionada aplicada (somente observador)

Na SHA 3ef2621, os testes B2/C2 deixam de enviar consultas de versão durante a transição. await_activation observa getRegistration e estados DOM sem postMessage ao outgoing worker; exige evento controllerchange, controller === registration.active, estado activated e cache candidato com 9 entradas. Prazos originais B2 40s e C2 45s, polling DOM 100ms. Após a transição, mantém as verificações originais de versão 2/activated, build 2 carregado, rollback, autorização, preservação de estado; captura snapshot inclusive na falha. verify_caches compara independentemente os 18 hashes a GET explícito neutro ?shell=1/2 da origem e exige allowlist exata e ausência de canário narrativo. Isso é endurecimento do teste, não tolerância ou retry de falha. A leitura do snapshot após expirar a espera pode acordar o controlador antigo; não é usada para declarar sucesso.

Novos arq01c2r1-isolated.js/.py são fixtures de teste, não outro aplicativo permanente; sem PG, reaproveitam worker, autoridade e shell neutro. A montagem da fixture isolada espelha B2 e não constitui nova distribuição. HS_R1_OLD_POLL=1 permite reproduzir o observador anterior nesse ensaio. arq01c2r1-standalone.py faz instalação/desinstalação e tentativa de janela por CDP, separadamente.

Não houve alteração funcional em arq01b2-sw.js, arq01b2-client.js, scripts/, data/, index.html, sw.js público, .github/, SQL ou contratos de dados. Não chamar essa intervenção de correção comprovada do runtime: é uma mitigação dirigida ao mecanismo de teste suspeito. Se houver instabilidade em uso real, investigação de lifecycle/scheduling do Edge e de outros clientes ativos ainda necessária. Não há relaxamento de assinaturas, autorização narrativa, hashes ou integridade.

## 4. Tentativas e ambientes

Windows, Node 22.22.0 e 24.19.0, Python 3.15.0, Edge/Playwright; PG 17.12 portátil local (SHA256 a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08). Node22 portátil oficial, checksum conferido; nenhum custo ou instalação permanente. Perfis e clusters descartáveis, rede externa do navegador bloqueada, somente dados sintéticos. Algumas suites independentes se sobrepuseram no tempo; ciclos Node22/24 de cada runner foram sequenciais, não um experimento de carga controlado. Não inferir efeito causal da versão do Node ou da instrumentação.

| Processo | Observador / escopo | Resultado |
|---|---|---|
| 18068 | baseline, CDP, encadeado Node22 | exit 0; B2/C2 update/rollback PASS; standalone não comprovado |
| 18068 | baseline, CDP, encadeado Node24 | exit 1, C2 waiting/installed, controller1, 18/18 hashes; B2/B3/C1 passam |
| 28356 | baseline CDP isolado, Node22 e Node24 | 2/2 em cada (fresh e restart), 4/4 |
| 26984 | baseline passivo isolado, Node24 | 4/4 (2 fresh, 2 restart) |
| 20612 | M01/M02 antes da mitigação, ambos Node | 115/115 unit, 6/6 backup, 2/2 sync, 19/19 scripts CI em cada |
| 16820 | passivo encadeado, iniciado antes da edição | Node22 exit 0, Node24 exit 0; execução cruzou edição dos arquivos de teste, Node24 C2 já incluiu hash PASS; não contar como A/B congelado |
| 27272 | probe standalone separado, Node24, Edge headed | installability [], install sucesso, target True, distinct window False, Runtime.evaluate sem valor utilizável, verified False, uninstall sucesso |
| 27180 | SHA congelada, passivo isolado, Node22 e Node24 | 4/4 em cada (2 fresh, 2 restart); 8/8; 18/18 bytes em cada atualização, rollback build1/worker2 |
| 24428 | SHA congelada, passivo encadeado, Node22 e Node24 | resultados finais no fechamento |
| 24836 | regressões M01/M02 após SHA congelada, ambos Node | resultados finais no fechamento |

O label hardcoded C2 BROWSER PASS 2/2 exclui standalone; exit 0 de runner externo não torna subtestes ou standalone aprovados. Não houve tentativa de esconder falhas. Handoff original mantém as falhas da C2 antes da R1.

## 5. Integridade e limites

A validação B2 exercita motor/identidade/SQL, música independente da narrativa, Home/Biblioteca em quatro viewports/temas, mensagens e navegação hostis, ausência de canários futuros em shell/cache e respostas anônimas/antigas, offline após restart, assinatura adulterada, update e rollback, revogação reconciliada. B3 cobre sete comandos mock, incerteza durável, sem replay, backup, reabertura e concorrência. C1 cobre backup dos dois diários, restore em perfil vazio, quota, recusa de backup antigo, recibos e instalação. C2 prova diferença funcional build1/build2 (reviewRecovery só no 2), snapshot de estado/diários/recibos iguais após rollback, review não destrutiva preservada, expiração, cache ausente, perda local e fixture v3/v4. Não representa merge de perfil ocupado, rollback real para v0.19.1, autenticação real ou proteção de artefatos editoriais reais. Comparar caches versionados após update não comprova ausência de toda possível mistura de requests em documentos antigos durante troca simultânea de controller; escopo dos cenários testados.

Standalone independente: install/desinstall CDP comprovados em perfil descartável; PWA.launch devolveu target, mas nenhum display-mode standalone e janela distinta comprovados. Não aprovado. Android continua não executado; nenhum SDK/aparelho modificado. Gates P0 reais de identidade, RLS, migração integral e distribuição narrativa não alterados; Spotify permanece mock, UX3B4 bloqueado.

## 6. Comandos reproduzíveis

Em clone descartável da branch, com Node22 ou Node24 no PATH, Python/Playwright/Edge e PG local:
```powershell
git checkout --detach 3ef26212fcc310803bc062b93188c19b0648c144
node --version
$env:HS_R1_PASSIVE='1'
$env:HS_R1_ATTEMPTS='4'
node tests/labs/m02d4a/arq01c2r1-isolated.js
# comparativo do observador original, isolado:
$env:HS_R1_OLD_POLL='1'
node tests/labs/m02d4a/arq01c2r1-isolated.js
Remove-Item Env:HS_R1_OLD_POLL
# standalone separado:
$env:HS_R1_STANDALONE='1'
node tests/labs/m02d4a/arq01c2r1-isolated.js
Remove-Item Env:HS_R1_STANDALONE
# cadeia integrada:
$env:HS_PG_BIN='<PostgreSQL 17.12 local verificado>'
foreach($s in @('B1','B2','B3','C1','C2')) { Set-Item -Path ('Env:HS_ARQ01'+$s) -Value '1' }
node tests/m02d4a-postgres-contract.js
# regressões:
$files=Get-ChildItem tests/m0*.js | Where-Object {$_.Name -notmatch 'browser|postgres'} | ForEach-Object {$_.FullName}
node --test --test-reporter=tap $files
node tests/m01c-browser-backup.js
node tests/m02d3c-browser-sync.js
$lines=Get-Content .github/workflows/ci.yml | Where-Object {$_ -match '^\s+node tests/'}
foreach($line in $lines){node (($line.Trim() -split ' ')[1])}
git diff --check 0198c9f HEAD
git diff --exit-code 0198c9f HEAD -- tests/labs/m02d4a/arq01b2-sw.js tests/labs/m02d4a/arq01b2-client.js scripts data index.html sw.js .github
```
Para CDP lifecycle completo durante update, remover Env:HS_R1_PASSIVE. Baseline encadeado preservado no JSON; código original dos loops em 0198c9f. Não publicar corpos ou credenciais. O run standalone é uma sonda: consultar VERIFIED e UNINSTALL, não apenas exit.

## 7. Fechamento da validação na SHA congelada

[ARQ01C2_R1_VALIDATION_EVIDENCE.jsonl](ARQ01C2_R1_VALIDATION_EVIDENCE.jsonl) reúne snapshots, comparações dos hashes com a origem e resultados normalizados de processos observados. A sessão 26984 expirou antes da exportação completa; seu resultado 4/4 foi observado anteriormente e registrado na tabela, sem reconstruir logs inexistentes. O JSON de baseline preserva a falha original antes da alteração do observador.

| Regressão | Node22 final (24428) | Node24 final (24428) | Node24 serial (20928) |
|---|---|---|---|
| PostgreSQL real local | 12/12 | 12/12 | 12/12 |
| B1 HTTP/PG | 16/16 | 16/16 | 16/16 |
| B2 Node/PG + browser | 4 + 4 grupos PASS | 4 + 4 grupos PASS | 4 + 4 grupos PASS |
| B2 update/rollback + hashes | PASS 18/18 | PASS 18/18 | PASS 18/18 |
| B3 Node/PG + browser | 2 + 3 grupos PASS | 2 + 3 grupos PASS | 2 + 3 grupos PASS |
| C1 browser + servidor | 3/3 + prova servidor | FALHA: mock Spotify timeout | 3/3 + prova servidor |
| C2 VM e browser | PASS | Não alcançado | PASS |
| C2 update funcional/rollback + hashes | PASS 18/18 | Não alcançado | PASS 18/18 |
| C2 migração v3/v4, review, expiração, cache ausente, perda local | PASS | Não alcançado | PASS |
| Standalone | Não comprovado | Não alcançado | Não comprovado |
| Runner integrado | EXIT 0 | EXIT 1 | EXIT 0 |

Processo 24428: Node22 e Node24 em sequência, 267,52s; primeira bateria completa passou, segunda parou em arq01c1-browser.py:24, criação de playlist sintética:
```
AssertionError: {'ok': False, 'code': 'timeout', 'outcomeUnknown': True}
C1 browser exit 1
Disposable cluster removed
FINAL LAB EXIT 1
```
A falha não é uma falha de atualização do SW; não se provou sua causa. O coordenador bloqueou o resultado incerto; nenhum retry improvisado e nenhum aumento de timeout. Uma única repetição Node24 sem outras suites concorrentes (processo 20928, 144,01s) passou toda cadeia, inclusive C2, 18/18 hashes em B2/C2, migração e rollback funcional. Isso não apaga a falha intermediária. Todas as execuções tiveram perfis novos descartáveis por suite; B2 exercita restart offline e atualização, C2 atualização de 1 para 2 e rollback para 1 com worker2. Não chamar 2/3 de 3/3.

Processo 24836, regressões após fixar SHA: ambos Node 115/115 unitários (0 fail, skipped, cancelled), M01C 6/6, M02D3C 2/2, scripts CI 19/19 em cada, exit 0. Ações remotas/CI não executadas; scripts da CI rodados localmente. PostgreSQL local e B1 foram reexecutados na cadeia, não somar contagens repetidas como testes distintos.

Repetibilidade da alteração do observador: oito atualizações isoladas pós-mitigação (4/4 por Node, alternando perfil novo e restart offline) e cinco transições integradas atingidas (B2 nas três cadeias, C2 nas duas cadeias completas) sem falha de ativação. Cada transição teve comparação de 18/18 hashes; não são 234 assets diferentes, são 13 verificações de dois conjuntos de 9. As oito isoladas anteriores também passaram sem a alteração; logo não provam causalidade. Node24 final incompleto pelo timeout mock e standalone não comprovado impedem aprovação integral. Não há evidência de nova falha de SW após a mitigação, mas amostra limitada e causa raiz não confirmada.

## 8. Parecer e limites finais

| Nível | Parecer |
|---|---|
| Diagnóstico proximal | COMPROVADO: candidato instalado/íntegro em waiting, controlador antigo permaneceu ativo. |
| Causa raiz | HIPÓTESE fundamentada: consultas repetidas podem acordar outgoing worker; não demonstrada causalidade definitiva. |
| Mitigação do observador | Aprovada nas transições efetivamente exercitadas, com checks mais fortes. Nenhuma alteração funcional no SW. |
| Candidata técnica integral | ENTREGA PARCIAL / NO-GO integral: confirmar causa e repetibilidade sem falha, standalone e estabilidade da cadeia. |
| Candidata operacional | NO-GO: gates C2 anteriores intocados. |
| Publicação | NO-GO. |

Menor próximo conjunto, apenas mediante autorização do Hub: teste controlado A/B em cadeia, captura de origem dos eventos que acordam o worker antigo e de lifecycle desde register inicial; verificar se cessar a sondagem libera candidato já em waiting sem novo update (diagnóstico, não retry de aprovação). Investigar a falha mock de timeout somente se recorrente em escopo autorizado, não alterar Spotify nesta R1. Validar standalone em ambiente descartável que permita observar janela efetiva e display-mode. Nenhuma etapa seguinte iniciada.

Verificação de escopo antes do fechamento: main remota 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a, C2 remota 0198c9f2823181f6459cd9b99268bdf9e58f4b06. Diff de runtime, dados, scripts, SW e handoff histórico vazio. A base C2 fica intacta. A documentação final é commit separado, sem modificar a SHA testada. Sem Supabase/Spotify reais, registros pessoais, alteração de playlists/curadoria, migração, merge, deploy, custos, UX3B4 ou ARQ01C3. Publicar somente a branch R1 no GitHub não significa publicar a PWA.
