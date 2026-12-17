# Heresy Score — ARQ01C3 | Primeiro fluxo funcional do runtime v0.20

Data: 2026-12-17. Branch: arq01c3/functional-reading.
Base R3: d966973938fcd42c26a8bda39998a8b4dba59f1e.
Implementação congelada e testada: 117c767161733cb3f30a5915a6898e83681e3604.
Main: 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a (v0.19.1). Sem integração operacional.
Escopo: somente laboratório, conteúdo e identidades sintéticas, PG17.12 local descartável e mock Spotify. Nenhum deploy/merge/curadoria/dados pessoais.

## 1. Implementação e limites

O shell existente foi ampliado, não substituído. Build1 mantém Home/Biblioteca passivas; build2 oferece Home/Biblioteca -> livro -> unidade -> iniciar/pausar/retomar/concluir -> persistência -> sincronizar/verificar -> Biblioteca. Usa HSBookRegistry (17+25+25), HSBooks, HSPersistence, HSReadingEngine, HSArqLabPolicy, HSArqCutover, HSConsolidatedSync, HSArqRuntime/profile, HSArqLabBackup e a autoridade assinada B2. Sem duplicar motor, armazenamentos, protocolo ou serviços. Sem editar scripts/, SW, autoridade, mock, data/, index.html ou CI. Build1 é passivo na interface, não remove test hooks window.arq. Rollback é entre duas gerações laboratoriais, não downgrade para main.

- arq01b2-client.js: projeção mínima dos estados (local, confirmado com recibo, pendente, conflito, reabertura, histórico para revisão, sessão e capacidades). Contadores de pendência e conflito na Biblioteca; autorização vem da concessão vigente, não da conclusão local. O iframe não recebe token, diário bruto, notas, registros ou pacote editorial. Nenhum texto de livro. Indicador de conexão representa última consulta, não detector contínuo de conectividade.
- Mensagem da UI exige fonte iframe atual, origem opaca null, nonce, sequência atual, conjunto exato de campos, whitelist selectBook/selectUnit/start/pause/resume/finish/sync/verify e livro/unidade canônicos. Um pedido em voo (busy) e invalidação da sequência; stale rejeitado. Contexto de leitor, seleção, perfil, lease de escritor, sessão e livro capturado antes do comando; novo check no lock de leitura e na entrada do lock do coordenador para sync/verify. Fechamento antes do lock impede efeito; CAS já enviado não é cancelado falsamente e conserva intenção para verificação. Resultado de UI atrasado não é aplicado a outro contexto.
- arq01b3-policy.js: runScoped usa o mesmo escritor, persistência, lock e motor, restringe cinco comandos, verifica scope e regressão de relógio. A sessão funcional usa Date.now; antigos test hooks continuam com tempos determinísticos. O motor mantém seu arredondamento mínimo de um minuto e a telemetria passiva; não há relógio vivo na UI, apenas o valor na última atualização. Não misturar test hooks com uso pessoal.
- arq01b2-view.js/theme.css: interface existente reversível, seletor de unidade, ações e status. O sandbox continua allow-scripts sem same-origin, CSP e projeção validada; mensagem host->iframe por nonce e seq. Não introduz comandos musicais ou edição de histórico na UI. Música mock é chamada pelo fixture existente para provar independência de leitura. Reaberturas/conflict não têm ações de resolução; histórico sem recibo não vira novo envio. Sem nova operação de merge, migração ou gravação de notas/avaliações/marcadores.
- arq01b2-run.js: opt-in HS_ARQ01C3=1 executa prova direcionada após PG e cria rotas de controle sintéticas protegidas pelo segredo efêmero do laboratório (contagem, drop, delay, timeout). Sem acesso público/serviço real. Normal runner anterior permanece disponível sem essa flag. arq01c3-browser.py: ações reais via Playwright/Edge, cópia descartável. C2 browser acrescenta prova de projeção bloqueada em perfil rico de reabertura/conflito.

Limites: interface não é proteção contra JavaScript malicioso same-origin, DevTools ou adulteração local; hooks de fixture ainda existem; integração futura deve excluir hooks e escrituras legadas e auditar runtime final. Writer lock cooperativo, não revogação distribuída real. Lease offline expira e pode permanecer válida até o limite previsto; não afirma revogação instantânea offline. Não há UI de autenticação real ou migração operacional. Não há resolução de conflito nem reabertura operável na UI C3. O usuário não autorizou implementar essas soluções.

## 2. Prova direcionada final

Node24 PID17100 e Node22 PID28940: mesmos bytes dos 7 arquivos do commit 117c767 (Node24 executado imediatamente antes do commit, Node22 depois). Ambas C3 EXIT0, 75,36s e 68,79s respectivamente. PG12/12 por tentativa, update real shell1->2, controller novo activated, 18/18 hashes e allowlists neutras, rollback real para shell1. Três grupos browser + assert final do servidor por ambiente, não contar como todos casos unitários.

1. Build1 não tem ações; update build2. Biblioteca seleciona Fulgrim, Descent of Angels (Prelude/25), Flight of the Eisenstein (17), volta Fulgrim (25). Registry 67 unidades, playlistKeys únicas e lookup unitById correto. Projeção de leitura cabe horizontalmente em 320/390/430/1440 px.
2. Mensagens pai não autenticadas, child stale seq, log legado e scope de livro divergente não alteram export. Start enfileirado antes do fechamento do iframe não grava. Dois cliques rápidos no mesmo elemento start emitem um arq-command; sessão iniciada uma vez. Pausa persistida com timestamp real; segunda aba não recebe ação resume enquanto a primeira detém writer. Retoma, mock create retorna 503/outcomeUnknown, zero efeito musical, conclusão persiste e permanece não autorizada narrativamente.
3. Sync enfileirado antes do fechamento não cria intenção nem CAS. Timeout induzido após commit (delay 11000ms, timeout original 10000ms) deixa pendência; UI remove Sync, permite Verificar recibo. Verify confirma sem outro push. A narrativa1 autorizada e futura2 negada. Biblioteca mostra 1/25.
4. Unidade2 inicia/pausa offline, encerra contexto completo, reabre offline com export igual, retoma/conclui, progresso local 2 e confirmado 1; Sync não disponível sem credencial. Reconnect sintético; CAS2 atrasado 2500ms, troca para leitor A antes da resposta, nenhuma gravação no novo perfil, iframe fechado. Retorno a B recupera pendência sem reenviar. Inicia/pausa unidade3. Rollback mantém export integral com sessão ativa pausada, uma pendência de leitura, um recibo local, uma intenção musical incerta e autorizações; narrativa1 permitida, narrativa3 bloqueada. Build1 não oferece ações; verificação explícita pelo test hook de fixture resolve CAS2, sessão3 intacta. Servidor confirma exatamente 2 pushLog, 2 operationIds, 2 rows, 2 receipts; sem replay nesse cenário. Não generalizar para qualquer comportamento de rede.
5. C2 rico cobre marcadores/avaliações/reabertura/conflito/arquivo/diário musical preservados. A prova adicional de UI na regressão C2 verifica ausência de start/resume/finish/sync/verify no perfil conflitado com reabertura; nenhum campo alterado.

## 3. Tentativas anteriores e falhas

- c3-initial-node24.log (20508): PG e update/hash passam; teste enviou failMusic=503 em vez de true, mock retornou 200 (1 efeito sintético) e assertion falhou; EXIT1. Corrigido parâmetro, não mock.
- c3-second-node24.log (20308): PG/update/hash e mock503/zero efeito passam; drop de socket esperado como resultado incerto terminou com registro confirmado, assertion rejeitou. EXIT1. Não há contagem preservada de envios dessa tentativa; hipótese de retransmissão do transporte/navegador não comprovada. Não declarar ausência universal de replay. Usou-se cenário adicional determinístico de timeout após commit mantendo timeout original, no qual contagem exata é verificada. CAS e operationId são proteções complementares, não garantia de transporte único para todos tipos de falha.
- c3-third-node24.log (25916): PG, 3 grupos UI e servidor EXIT0, primeira prova completa. Posteriormente guard de sync enfileirado, seleção de livros, clique duplicado, rollback com sessão+pendência, responsividade e C2 projection acrescentados. Não misturar esse resultado com final.
- c3-fourth-node24.log (17100) e c3-final-node22.log (28940): versão final, EXIT0 ambos. Nenhuma falha de lifecycle observada nesses ensaios, sem eliminar risco residual R3. Não iniciar R4.
- 115/115 unitários anteriores e novamente no commit congelado em cada Node, zero fail/skipped/cancelled. A tabela final de regressão está abaixo.

## 4. Evidências visuais

[Capturas reais](arq01c3-captures/) de navegador, dados exclusivamente fictícios: 01-library-to-unit.png, 02-local-not-confirmed.png, 03-confirmed.png, 04-library-return.png, 05-paused.png e reading-320/390/430/1440.png. Capturas finais Node22 (mesmos testes e tamanhos). Revisão visual manual de 320/390, pausa, local, confirmação e Biblioteca: não há overflow horizontal no teste; seletor trunca rótulo em 320px, estado completo abaixo, Biblioteca tem cartões altos e rolagem; timer não atualiza continuamente. Não é UX3B4 nem teste em Android físico. Não copiar arte protegida.

## 5. Reprodução

Em clone descartável da branch, Edge/Playwright, Python3.15, Node22.22.0/24.19.0, PG17.12 local portátil (SHA256 a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08). Não usar perfil pessoal ou serviços reais. Ferramentas temporárias verificadas; sem custo.
```powershell
git checkout --detach 117c767161733cb3f30a5915a6898e83681e3604
node --version
$env:HS_PG_BIN='<PG local verificado>'
$env:HS_R1_PASSIVE='1'
$env:HS_ARQ01B2='1'; $env:HS_ARQ01C3='1'
node tests/m02d4a-postgres-contract.js
Remove-Item Env:HS_ARQ01C3
foreach($s in @('B1','B2','B3','C1','C2')){Set-Item -Path ('Env:HS_ARQ01'+$s) -Value '1'}
node tests/m02d4a-postgres-contract.js
$files=Get-ChildItem tests/m0*.js | Where-Object {$_.Name -notmatch 'browser|postgres'} | ForEach-Object {$_.FullName}
node --test --test-reporter=tap $files
node tests/m01c-browser-backup.js
node tests/m02d3c-browser-sync.js
$lines=Get-Content .github/workflows/ci.yml | Where-Object {$_ -match '^\s+node tests/'}
foreach($line in $lines){node (($line.Trim() -split ' ')[1])}
```
SEC/UX worktrees originais 1b70fd9/8bf929e, comandos históricos, sem merge. Logs normalizados de resultados e observações no JSONL de evidências. Não registrar tokens ou payloads reais.

## 6. Resultados finais de regressão

SHA 117c767; PID28348, cadeia Node24 seguida de Node22, 386,25s no total. SEC/UX em worktrees independentes (PID25344, 92,30s) sobrepostos a parte da cadeia Node22; não é comparação de performance controlada. Ambos processos concluíram exit0.

| Suíte | Node22 | Node24 |
|---|---|---|
| C3 browser e prova servidor | 3 grupos + servidor PASS | 3 grupos + servidor PASS |
| PG descartável | 12/12 | 12/12 |
| B1 HTTP/PG | 16/16 | 16/16 |
| B2 Node/PG + browser | 4+4 grupos PASS | 4+4 grupos PASS |
| B3 Node/PG + browser | 2+3 grupos PASS | 2+3 grupos PASS |
| C1 | 3 grupos + servidor PASS | 3 grupos + servidor PASS |
| C2 VM + browser | PASS, 2 grupos browser | PASS, 2 grupos browser |
| Projeção de reabertura/conflito bloqueada | PASS | PASS |
| B2/C2/C3 atualização e rollback | PASS, 18/18 hashes por update | PASS, 18/18 hashes por update |
| M01/M02 unitários | 115/115 | 115/115 |
| M01C backup browser | 6/6 | 6/6 |
| M02D3C sync browser | 2/2 | 2/2 |
| CI scripts locais | 19/19 | 19/19 |
| Cadeia integrada | EXIT0 | EXIT0 |

B1 valida os 67 IDs/playlistKeys; B3 mantém 67 vínculos musicais sintéticos, prova timeout deliberado com um único efeito e verificação; C1/C2 preservam os contratos de backup, migração, histórico, avaliação, marcador, sessão, recibos e conflitos. A regressão C2 acrescentada confirma projeção bloqueada sem alteração. B2 valida ausência de canário em rotas públicas e cache, resposta anônima negada, resposta antiga de identidade rejeitada, assinatura, revogação e offline, UI passiva e responsividade. SEC01/SEC02A 2/2; SEC02B1, B2, B3 exit0; UX3B3 320/390/430/1440 exit0, em referências originais Node24, não equivalem a aprovar todo runtime integrado ou UX3B4. Não houve falha de ativação nova nas baterias concluídas. Não investigar R4. C2 standalone install/uninstall PASS; launch verified False (target True) em ambos; R3 explicit standalone e origem cortada continuam evidência restrita, não reclassificados. Não executar Android, dispositivo físico, standalone integral novo, serviços reais ou migração de dados reais.

## 7. Parecer Go/No-Go

| Nível | Decisão |
|---|---|
| Fluxo funcional C3 isolado | GO experimental: aprovado nos cenários e duas versões do Node |
| Gate técnico integral da PWA | PARCIAL: risco R3, standalone padrão e offline integral pendentes; nenhum novo bloqueio de ativação reproduzido |
| Candidata operacional | NO-GO |
| Publicação v0.20 | NO-GO |

Aprovação da C3 não equivale à aprovação integral da PWA. Bloqueios P0: identidade e recuperação estável real, migração integral sem perda e perfil ocupado, eliminação de hooks legados/fixture e auditoria de todos writers finais, CAS/RLS e recuperação efetiva em serviço real, distribuição privada de narrativa com revisão e revogação. P1: PWA padrão, Android, offline, risco residual do lifecycle, tratamento de conectividade e acabamento UX; não há resolução de reabertura/conflito na UI. P2: equivalência real de playlists/curadoria e direitos editoriais/arte, integração musical, ativação gradual e rollback operacional. Segurança demonstrada para ambiente cooperativo sintético; não garante unicidade de transporte sob toda falha (socket drop histórico acima), nem isolamento adversarial same-origin. Não aprovar uso pessoal com base em mocks.

Próximo passo mínimo, somente se Hub autorizar: decidir gate operacional e contrato de identidade/recuperação e migração, excluir hooks de ensaio da futura distribuição, revisão de escritor/CAS e proteção editorial, validar UX/Android/standalone antes de qualquer conexão real. Não iniciar ARQ01C4 ou UX3B4 automaticamente.

Evidências: [ARQ01C3_EVIDENCE.jsonl](ARQ01C3_EVIDENCE.jsonl) e [capturas](arq01c3-captures/). Handoffs anteriores preservados. Diff de scripts, dados, SW, autoridade, mock, index público e CI vazio. Publicação somente da branch isolada; nenhum merge/deploy, acesso a Supabase/Spotify reais, alterações de curadoria ou registros pessoais. Main 39957fe e R3 d966973 verificadas.
