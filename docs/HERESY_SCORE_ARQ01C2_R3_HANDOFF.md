# Heresy Score — ARQ01C2-R3 | Encerramento da investigação de lifecycle PWA

Data: 2026-12-17. Branch: arq01c2-r3/lifecycle-final.
Base: 3acea84696dc39e626d820f4736f616010444134 (R2). Código R2 validado: 19ca69a6037f2721120df1d2cba3ea3f30f2f102.
Código R3 inicial: 29a3f08282031db29d2a7b6bc1e61561e2f97e4e; diagnóstico standalone ampliado: 3915ff144b0efb04bad128419616fed27cee6613.
**Conclusão 3 — causa inconclusiva. Gate técnico PWA: ENTREGA PARCIAL / NO-GO integral. Investigação encerrada, sem nova rodada automática.**

## 1. Escopo e desenho limitado

Reutilizados runner isolado R1, instrumentos R2, autoridade sintética B2, runtime, SW, fixtures e PostgreSQL descartável. Apenas três arquivos de teste alterados: arq01c2r2-ab.py, arq01c2r2-standalone.py, arq01b2-run.js. Sem segundo app, nova arquitetura, modificação do worker/cliente, autorização, hashes, assinatura, mock Spotify, timeouts de produção ou regras de rollback. R2 handoff preservado.

Matriz pré-delimitada: 4 tentativas por Node (A fresh, B fresh, B restart offline, A restart offline), oito no total, ordem ABBA, serial por ambiente. A = mensagens de versão repetidas; B = observação passiva, ambos com CDP para registro inicial/lifecycle/controlledClients e observação DOM. Mesmo Edge, perfis separados, mesmo SW. Prazo de update 40s original. O probe de versão tem limite de resposta de 1s para evitar travamento da ferramenta; não altera o prazo de atualização nem aceita ausência de resposta como versão válida. Verificação exige controlador novo e ativo activated, controllerchange, sem waiting/installing, versão2, 9 assets candidatos, 18 hashes exatos das duas gerações, rollback efetivamente carregado. Não ampliar amostra buscando aprovação. Se A expirar em waiting, conserva a pausa diagnóstica R2 de 10s sem mensagens; se continuar waiting (ou B expirar em waiting), captura caches sem enviar mensagem ao worker, consulta targets e controlledClients, abre observador CDP neutro about:blank, fecha páginas da origem e observa por 10s sem solicitar update, reload ou skipWaiting. A falha inicial nunca vira sucesso. Essa intervenção foi implementada mas não foi atingida; a observabilidade do CDP neutro após fechamento também não foi validada empiricamente.

## 2. Resultados do lifecycle

| Node | Caso | Mensagens durante update | Tempo total ms | Waiting observado | Ativação/18 hashes/rollback |
|---|---|---:|---:|---|---|
| 22.22.0 | A fresh | 11 | 3740 | não | PASS |
| 22.22.0 | B fresh | 0 | 3753 | não | PASS |
| 22.22.0 | B restart | 0 | 4199 | não | PASS |
| 22.22.0 | A restart | 11 | 4095 | transitório | PASS |
| 24.19.0 | A fresh | 11 | 3259 | transitório | PASS |
| 24.19.0 | B fresh | 0 | 3953 | transitório | PASS |
| 24.19.0 | B restart | 0 | 4201 | não | PASS |
| 24.19.0 | A restart | 15 | 4997 | não | PASS |

Node24 PID26164, exit0; Node22 PID21384, exit0. 8/8, 4/4 em cada braço, 4/4 por Node. 3 waiting transitórios (2 A, 1 B), zero bloqueios prolongados. Captura R2 TRACE client-id e CDP controlledClients: seis targets identificados por Node (quatro iniciais e dois reabertos), todos seis encontrados em algum evento de controlledClients em cada log. Não significa que todos estavam controlados simultaneamente ou que a propriedade sempre é completa. Traces mostram registro, instalação, installed, ativação e controllerchange; hashes e snapshots constam em evidence. Candidato em waiting prolongado não reproduzido; pausa após deadline e fechamento causal não executados (N/A), sem inferência de que fechar necessariamente resolveria. Não forçar nova atualização.

R2 continua válida: A7 Node22 ficou 40s em waiting e 336 mensagens; após cessar 10s não ativou. R1 observou stop/restart do antigo com candidato íntegro. R3 demonstra waiting normal transitório em ambos braços, não prova causa de bloqueio prolongado, nem defeito funcional no SW. O worker já usa skipWaiting após verificar cache e clients.claim na ativação. Mensagens podem contribuir, mas não há causa exclusiva ou diferença causal Node22/24 comprovada. Preservar exigência de ativação efetiva, não confundir version reply/installed/cache completo com sucesso; em waiting persistente não confirmar atualização nem relaxar autorização; manter comportamento seguro comprovado, registrar falha e usar somente rollback verificado. Não foi criada política de recuperação operacional nova.

## 3. Standalone com estado e autorização

Sonda autenticada reutiliza B2-run, fixture existente e runner PG real; opt-in HS_R3_STANDALONE=1 retorna após sonda e não executa cadeia B1/B2/B3/C1/C2. Dois ensaios, um por Node, exclusivamente em Edge headed/profile descartável. Identidade sintética B, motor registra uma unidade confirmada com recibo CAS e outra apenas local, pacote narrativo assinado unidade1, música autorizada unidade2, narrativa unidade2 negada. Export de perfil contém leitura/diários/recibo. Manifesto inspecionado display=standalone. Instalação com CDP e lançamento padrão, depois configuração explícita do app instalado via PWA.changeAppUserSettings e launch separado. Janela distinta confirmada por windowId e matchMedia; target isoladamente não conta. Corte da origem antes de fechar browser: wrapper de teste destrói sockets de TODAS requisições antes de authority/bridge; endpoint de controle aleatório e restrito ao laboratório permite medir contadores. Depois encerra contexto persistente inteiro e relança mesmo perfil; tenta launch sem abrir página da origem, ctx.set_offline(True) antes do launch. Nenhuma credencial persistida para reautenticar.

| Verificação | Node24 (29a3f08) | Node22 (3915ff1) |
|---|---|---|
| PostgreSQL local | 12/12 | 12/12 |
| Manifesto / instalação | PASS | PASS |
| Launch padrão | target, janela não distinta | target, janela não distinta |
| Configuração explícita | PASS | PASS |
| Restart com origem cortada | janela distinta + standalone + ready | janela distinta + standalone + ready |
| navigator.onLine false | falha subsequente não localizada | FAIL: true |
| Estado/perfil e recibo idênticos | não comprovado, abortado | PASS: igualdade integral export |
| Narrativa1/música2 offline; narrativa2 negada | não comprovado, abortado | PASS: source offline e sync offline |
| Cache neutro / 9 assets / canários ausentes | não alcançado | PASS |
| Origem inacessível | requisição de prova falha | PASS: 4 bloqueadas, 30 atendidas antes e depois (nenhuma atendida após corte) |
| Desinstalação | PASS | PASS |
| Veredito estrito da sonda | EXIT1 | EXIT1 |

Node24 PID25660: erro AssertionError sem mensagem após confirmar janela offline; não afirmar a condição exata ou estado preservado naquele ensaio. Node22 PID28712: diagnóstico independente adiciona logs e flags por condição, sem relaxar critérios; exit1 obrigatório por browserOffline false. O Edge não propagou flag navigator.onLine=false à janela instalada criada depois da emulação no contexto. Isso é observação, não causa raiz provada. Origem de fato indisponível no segundo ensaio: contador passed permaneceu 30, blocked 0->4; requisição explícita de prova não recebeu resposta. Mesmo assim o app instalado reabriu do shell local, recuperou estado e recibo iguais e permissões assinadas, não entregou narrativa futura. Prova de funcionamento durante indisponibilidade da origem no Node22, não de offline completo do navegador/SO em ambas versões. Nenhum novo login online no restart. Lease dentro da janela vigente; não testar expiração novamente (R2 cobre em fixture). Default continua pendente, explícito comprovado em ambos. Android, instalação pessoal, reinício do SO e distribuição real não ensaiados. Não alterar manifesto ou runtime com essa evidência.

## 4. Regressões e evidências

Sem alteração funcional: conforme autorização R3, não reexecutar integralmente M01/M02/B1/B2/B3/C1/C2/SEC/UX. Preservar R2: 4/4 cadeias finais seriais/concorrentes Node22/24, M01/M02 e SEC/UX originais aprovados no escopo laboratorial, não reclassificá-los como resultados R3. R3 executa apenas 8 A/B + 2 standalone e 12/12 PG em cada versão. Não houve operação Spotify nem ocorrência espontânea nova; investigação Spotify não reaberta. Teste de fechamento causal não atingido. 67 IDs e curadoria não modificados; não repetir auditoria editorial. Git diff --check e syntax Node/Python aprovados; diff zero para SW, cliente, autoridade, mock, scripts, data, index, SW público, CI e handoff R2. Commit de diagnóstico altera somente teste.

[ARQ01C2_R3_EVIDENCE.jsonl](ARQ01C2_R3_EVIDENCE.jsonl): 882 linhas JSONL filtradas por prefixos de eventos sintéticos (374 Node22 A/B, 384 Node24 A/B, 66 Node22 standalone, 58 Node24 standalone). IDs/CDP e portas locais efêmeros, hashes neutros, sem payload protegido, credenciais ou registros pessoais. Node24 shell interrompeu por NativeCommandError ao exit1, portanto não imprimiu a linha final de limpeza; veredito preservado via log e terminal. Node22 runner registrou Disposable cluster removed, STANDALONE EXIT 1. Foi encontrado cluster órfão Node24 com executável e data directory exclusivos desta R3, loopback 127.0.0.1; pg_ctl fast stop, postmaster.pid ausente, diretório descartável removido e zero processos PG do executável R3 confirmados. Não tocar outros processos/cluster. Essa falha de encerramento do harness não é falha do runtime.

## 5. Reprodução

No clone descartável da branch, Edge/Playwright, Python3.15.0, Windows; Node22.22.0 e 24.19.0; PG17.12 portátil local, SHA256 a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08. Distribuições verificadas, sem instalações permanentes. Use ambiente isolado, sem contas reais. Fixar SHA 29a3f08 para A/B e primeira sonda; 3915ff1 para segunda (diagnóstico ampliado). A/B foi executado com os mesmos bytes do arquivo testado antes do commit 29a3f08, sem outras suites concorrentes. Execute por Node, não repetir além da matriz.
```powershell
git checkout --detach 29a3f08282031db29d2a7b6bc1e61561e2f97e4e
node --version
$env:HS_R2_AB='1'; $env:HS_R3_LIFECYCLE='1'; $env:HS_R1_ATTEMPTS='4'
node tests/labs/m02d4a/arq01c2r1-isolated.js
Remove-Item Env:HS_R2_AB,Env:HS_R3_LIFECYCLE,Env:HS_R1_ATTEMPTS
# Standalone: Node24 no commit inicial, Node22 no diagnóstico 3915ff1.
$env:HS_PG_BIN='<diretorio PG local verificado>'
$env:HS_ARQ01B2='1'; $env:HS_R3_STANDALONE='1'
# Não usar ErrorActionPreference Stop ao capturar stderr de subprocessos: aguardar finally.
$ErrorActionPreference='Continue'
node tests/m02d4a-postgres-contract.js
Write-Output ('STANDALONE EXIT '+$LASTEXITCODE)
Remove-Item Env:HS_ARQ01B2,Env:HS_R3_STANDALONE
```
Em falha, conferir encerramento do cluster e do perfil descartável. Nenhum comando autenticado de serviço externo.

## 6. Decisão final ao Hub

**Opção 3: CAUSA INCONCLUSIVA.** A investigação foi encerrada dentro da amostra prevista. Comportamento de waiting normal observado; não reproduziu bloqueio prolongado; fechamento causal não testado; nenhuma correção funcional justificada. Resultado R2 e riscos históricos preservados.

| Gate | Parecer |
|---|---|
| Atualização/rollback observados em R3 | GO restrito, 8/8, integridade e ativação verificadas |
| Standalone configuração explícita | GO restrito, ambas versões |
| Reabertura offline com estado/permissões | GO restrito à origem indisponível, Node22; gate estrito browserOffline não aprovado |
| Instalação/abertura padrão | NO-GO para comprovação integral |
| Causa do waiting prolongado / fechamento causal | Inconclusiva / não executado |
| Gate técnico PWA integral | ENTREGA PARCIAL / NO-GO integral |
| Operacional/publicação | NO-GO; gates R2 permanecem |

Risco residual: intermitência de ativação não explicada (não declarar inexistente), limites de CDP/Edge e flag de conectividade, UX instalação padrão e Android, risco de interrupção do processo de teste e necessidade de verificar limpeza. Evidência de operação segura limitada às condições ensaiadas. Não iniciar R4, ARQ01C3, UX3B4, migração ou publicação. O Hub pode decidir aceitar o risco residual apenas para laboratório, não confundir com release; não há recomendação de perseguir repetição indefinida.

Main 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a e R2 3acea84696dc39e626d820f4736f616010444134 verificadas; sem merge, deploy, Supabase/Spotify reais, curadoria, playlists, custos ou dados pessoais. Publicação somente da branch de testes e handoff.
