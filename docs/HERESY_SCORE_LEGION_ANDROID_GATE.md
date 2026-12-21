# Heresy Score — Legion | Gate Android físico — encerrado

**20/12/2026 (America/Sao_Paulo). GO técnico para piloto de leitura exclusivamente local, condicionado a autorização específica do Hub e instalação limpa/reproduzível. NO-GO para ativação pessoal automática, sincronização, migração, substituição da v0.19.1 ou publicação.**

O ensaio físico foi efetivamente realizado no Samsung do leitor, com registros exclusivamente sintéticos. O leitor instalou a PWA independente, participou dos testes de bloqueio/encerramento/reabertura e confirmou a remoção do Legion Lab ao término. Dados/cache e recursos experimentais foram limpos. Nenhum serviço ou registro pessoal foi utilizado.

## 1. Referências e escopo

- Base autorizada: `legion/reader-local-candidate` @ `e2cd4c1a9fe73b928696a63896c26b05b6c6f79c`.
- Branch do gate: `legion/android-physical-gate`.
- **Código de release experimental efetivamente ensaiado:** `95752bd1f1808175126a185cf47dff7452e0fb91`.
- Checkpoint anterior de preparação e primeiros testes físicos: `8e6e3072003c55e9b48db1580be8210538fcceef` (histórico Git deste documento).
- Produção preservada: `main` @ `39957fed7b6e1c581ec99cd89dc1fc5c4f74220a` (v0.19.1).
- ARQ01D2 separada e preservada: `arq01d2/auth-cas-rls` @ `d77a743476671ca4568dd1415bb5439b609802d6`.
- [Handoff da candidata](HERESY_SCORE_LEGION_READER_HANDOFF.md); [manifesto de auditoria Android](LEGION_ANDROID_BUILD_AUDIT.json).

Única alteração no código em relação à base: manifesto com `name: Heresy Score · Legion Lab (local)` e `short_name: Legion Lab` em ambas as gerações, para diferenciar sua instalação da PWA publicada. O teste de contrato exige esses nomes. As únicas diferenças de assets são o manifesto e o SW que incorpora seu hash; motor, whitelist, registro, armazenamento, ícones, conteúdo e estrutura permanecem. Nenhuma mudança de runtime decorrente dos testes físicos foi necessária.

## 2. Ambiente físico e montagem segura

Samsung SM-A546E (Galaxy A54), Android 16, Chrome Android e modo standalone PWA confirmado por `matchMedia("(display-mode: standalone)")`. Chrome normal: viewport CSS 384 × 694, origem segura, Web Locks e SW ativos. Windows Node v24.19.0 e Git 2.55.0.windows.3; Android SDK Platform-Tools oficial v37.0.3 / ADB 1.0.41, após autorização USB e aceitação dos termos pelo leitor, em diretório temporário e daemon isolado. Exatamente um aparelho autorizado quando a depuração USB foi ativada.

Servidor de artefato restrito a loopback, com `adb reverse` exclusivo: origem principal `http://127.0.0.1:61585`; segunda origem descartável de restauração `http://127.0.0.1:54556`. Portas escolhidas livres, não são serviço público nem promessa de origem operacional permanente. Não foram usadas a origem, as chaves de armazenamento ou o SW da v0.19.1. CDP USB temporário limitado a páginas cujo URL correspondia exatamente às origens de ensaio; outras abas e dados pessoais não foram inspecionados. Capturas mostram apenas o conteúdo do aplicativo experimental (sem notificações, identificadores do aparelho, contas ou dados pessoais).

Build da base original reproduzido em Linux Node 24.24.0 com SHA-256 do manifesto `7f79ebdc2acc40ba864f15a30a45da16ae8e99ecc18d3ba400578c9df81e9ebb`. Revisão Android construída duas vezes em Linux, arquivos byte a byte idênticos, e reproduzida no próprio PC antes do ensaio. SHA-256 do manifesto Android: `d734988ce566b590676574e20e1831e5cfa33161b3b2654c2ec0cd94a0f5f183`. 93 unidades no total, 67 históricas com correspondência integral de book/id/index/playlistKey e 26 de Legion, 93 playlistKeys distintas. Duas gerações, 13 assets cacheados e SW separado. Auditoria de allowlist, hashes, PNG sem metadados supérfluos, sem narrativa protegida, texto MOBI, segredos, fixtures, hooks ou escritores legados no artefato. Não houve comunicação Supabase/Spotify, login, edição de playlist, curadoria, migração, merge, deploy ou custo.

## 3. Resultados — no próprio aparelho (não emulação)

| Cenário | Resultado e evidência |
|---|---|
| Biblioteca e layout mobile | PASS: quatro livros, largura sem overflow horizontal; [Biblioteca](legion-android-captures/android-chrome-library.png). |
| Estrutura Legion e seleção | PASS: 26 opções, Parte I/03 e Parte II/03 distintas. |
| Iniciar duas vezes | PASS: dois cliques seguidos produziram uma só revisão (1), sessão única. |
| Pausa em Chrome | PASS: revisão 2, 1911 ms acumulados; [pausada](legion-android-captures/android-chrome-paused.png). |
| Instalação independente | PASS: leitor instalou/abriu Legion Lab; standalone confirmado e retomou snapshot exato da aba Chrome, não criou perfil diferente. |
| Duas janelas da mesma origem | PASS: standalone retomou uma vez (rev. 3); aba normal desatualizada apresentou “Escrita bloqueada”, sem botão de retomada e sem nova revisão. Não se confunde com isolamento entre origens distintas. |
| Cronômetro em segundo plano | PASS: standalone foi enviado a segundo plano ao trazer a aba normal à frente, depois pausado (rev. 4, 5376 ms), preservando tempo; [standalone](legion-android-captures/android-standalone-paused.png). |
| Retomar e concluir | PASS: Parte I/03 foi concluída uma vez (rev. 6), sem flag de sync; início/reabertura da concluída indisponíveis. |
| Notas e registro legítimo | PASS: nota sintética com tags HTML permaneceu texto literal (rev. 7); nenhum recibo fabricado. |
| Parte II/03 | PASS: rev. 9; registros independentes nas chaves 4 e 16 (partes diferentes, mesmo número de capítulo). |
| Troca de livro e retorno | PASS: Fulgrim vazio, retorno mantém exatamente os dois registros Legion; [progresso 2/26](legion-android-captures/android-standalone-history.png). Não foi criado progresso histórico real. |
| Exportação de backup Android | PASS: UI exportou arquivo real em Downloads, nome inicialmente inexistente. Arquivo transferido exclusivamente para conferência: 2975 bytes, igualdade byte a byte com snapshot do estado. |
| Restauração de backup | PASS: segunda origem diferente e vazia; selecionado via input o arquivo real do Android, restauração integral exata, sem conversão. Destino ocupado recusado por controle desabilitado; [backup ocupado](legion-android-captures/android-restore-occupied.png). Origem principal não alterada. |
| Atualização geração 1 → 2 | PASS: Parte I/04 pausada (rev. 13, 1150 ms), dois concluídos e nota. Atualização real do SW e ambos caches presentes, recarga v2 e igualdade integral do snapshot; [v2](legion-android-captures/android-standalone-v2.png). |
| Offline sem origem | PASS: removido somente reverse USB da origem principal. Requisição sem cache falhou; standalone recarregou v2 e preservou snapshot. Não se trata de desligar a rede geral do telefone. |
| Rollback offline 2 → 1 | PASS: UI solicitou rollback, cache anterior integral e seleção confirmada; shell v1 carregado com estado integral idêntico. SW gera seleção de shell antiga sem misturar assets; não volta à v0.19.1. |
| Escrita offline após rollback | PASS: retomar/pausar, revisões 14/15, tempo 2956 ms, histórico intacto; [rollback offline](legion-android-captures/android-offline-rollback.png). |
| Bloqueio/desbloqueio e fechamento | PASS: leitor confirmou bloquear tela (telemetria sleep→wake de ~14,5 s), desbloquear, fechar só o Legion Lab em recentes e reabrir pelo ícone. Sem reverse para a origem. |
| Reabertura e persistência física | PASS: reapareceu standalone v1, Parte I/04 pausada, rev. 15 e igualdade integral com baseline offline; [reabertura](legion-android-captures/android-reopened-offline.png). A captura reproduz os mesmos pixels da pausa pós-rollback. |
| Falha de armazenamento | PASS **simulação no Android**, apenas segunda origem: injeção transitória de QuotaExceededError em setItem para a chave experimental, snapshot anterior integral preservado, escrita bloqueada. Removida injeção e recarregado, voltou a operar. Não encheu armazenamento físico. |
| Relógio regressivo | PASS **simulação no Android**: Date.now da página descartável alterado regressivamente, transação rejeitada e snapshot intacto. Restaurado método, recarga e pausa válida avançaram uma revisão. Relógio do sistema não alterado. |
| Música independente | PASS no escopo local: leitor completamente funcional mesmo sem transporte Spotify, tanto online quanto sem origem; não fez chamadas ao Spotify real ou simulou autorização inexistente. |

O processo mediu o estado local real do app usando CDP da aba física, ações dos próprios botões e observações do armazenamento da origem experimental. O leitor realizou manualmente as etapas de instalação, lock, fechamento e reabertura; não foi exigido perfil Auth nem conta real. As injeções adversariais foram temporárias no contexto descartável de teste e **não** no build distribuído.

## 4. Regressões, falhas e não executados

| Verificação anterior ao aparelho | Resultado |
|---|---|
| Contratos Legion/C4/D1, Node 24.24.0 Linux | 18/18 PASS |
| Contratos Legion/C4/D1, Node 24.19.0 Windows, commit auditado | 18/18 PASS |
| 19 scripts de regressão legada do CI (leitura, backup, editorial, UI, reconciliação Spotify sem autenticação) | 19/19 PASS |
| Comparação 67 IDs/playlistKeys e novo registry Legion | PASS no build |
| Mobile emulado Edge Pixel 7 | Handoff precedente; não contabilizado como Android físico |

Ocorrências corrigidas sem alterar critérios: primeira comparação de manifesto no Windows falhou porque checkout converteu o JSON em CRLF; nova clonagem com `core.autocrlf=false` tornou hash idêntico. Clone raso inicialmente não tinha commit v0.19.1 necessário ao teste D1; fetch explícito do commit corrigiu infraestrutura, 18/18 aprovados. ADB não detectava interface até a depuração USB ser ativada de fato; não foi necessário instalar driver adicional. Primeiro servidor de ensaio foi encerrado após leitura incorreta do tipo binário do manifesto em PowerShell; decodificação UTF-8 confirmou nome e segunda tentativa passou. Consulta CDP do SW em ambos contextos ocultos expirou por suspensão mobile; trazer cada contexto à frente permitiu validar geração e disputa. Comparação de arquivo inicialmente sofreu erro de quoting de Node no PowerShell; hashes dos arquivos confirmaram igualdade. Encerramento de processo Windows precisou aguardar sua saída; retry confirmou ambos desligados. Nenhum desses incidentes exigiu relaxar asserts nem representa falha de persistência reproduzida. Não reabrir R3/R4 automaticamente.

Não executados: forçar parada do pacote Android Chrome (host compartilhado com abas e outras aplicações; risco de atingir a instalação publicada), reiniciar Android, esgotar quota física ou mudar o relógio global, desligar rádios de rede de todo o aparelho, medir comportamento multidiário/evicção de cache. O fechamento pelo seletor de recentes e a reabertura pelo ícone foram testados com o leitor, não devem ser rotulados como force-stop do processo compartilhado. A origem ficou realmente inacessível ao Android, suficiente para prova de offline dessa PWA, não de conectividade geral. Sem testes de Supabase Auth/CAS/RLS, publicação, dados reais, Spotify real, migração v3/v4 ou entrega editorial privada. Sem necessidade/autoridade de Node/PostgreSQL/SEC adicionais neste gate estritamente Android.

## 5. Reprodução segura e recuperação de instalação

Para reproduzir, autorização explícita para USB e ferramentas no PC; não usar o domínio publicado. Apenas dados de ensaio. Clonar o commit auditado em pasta de trabalho descartável:

```bash
git -c core.autocrlf=false clone --branch legion/android-physical-gate https://github.com/TitioChubaca/heresy-score.git legion-android-gate
cd legion-android-gate
git checkout --detach 95752bd1f1808175126a185cf47dff7452e0fb91
node tools/legion-reader/build.js /caminho/novo/legion-lab-build
node --test tools/legion-reader/contracts.test.js tools/arq01c4/contracts.test.js tools/arq01d1/legacy.test.js
```

Em clone raso, `git fetch --depth 1 origin 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a` para D1. Comparar SHA-256 de audit-manifest.json com LEGION_ANDROID_BUILD_AUDIT.json. Criar arquivo de geração apenas com 1 e iniciar `node tools/legion-reader/serve.js DIRETORIO PORTA @ARQUIVO_GERACAO`; porta livre local e reverse `adb -s DISPOSITIVO reverse --no-rebind tcp:PORTA tcp:PORTA`, Chrome do aparelho na URL loopback da porta. Instalar pelo menu do Chrome, identificar Legion Lab; confirmando standalone e estado vazio, executar sequência determinística da matriz (Parte I/03, pausa, duas janelas, conclusão, nota, Parte II/03, backup e restauração na segunda porta, Parte I/04 pausada, mudar arquivo de geração para 2, UI Verificar atualização, recarregar). Para offline, remover apenas o reverse daquela porta e confirmar requisição não cacheada falha; recarregar, UI Retornar à geração 1, recarregar; comparar estado antes/depois e reabrir pelo ícone após bloquear e fechar. Provar arquivo exportado real em Downloads e SHA-256 contra estado exportado, não importar backup legado. Somente teste de escopo isolado; não servir repo inteiro, não abrir LAN, não usar scripts de controle no artefato.

Futuro uso local deve ter uma origem exclusiva estável documentada, build/commit/hash recuperáveis e procedimento de reinstalação pelo computador caso navegador evicte caches. Guardar backups privados antes de iniciar e depois de concluir cada novo capítulo; validar recuperação apenas em destino vazio. Não confundir backup local não criptografado/assinado com armazenamento remoto, identidade Auth ou migração. Não se deve iniciar outro capítulo incorreto para resolver sessão ativa: cancelamento/reabertura permanecem bloqueados. Se iniciar unidade errada, preservar o backup anterior e não fabricar conclusão; pedir correção controlada ou recuperar em origem vazia autorizada. Avanço artificial do relógio ainda pode inflar tempo, e não há correção retroativa validada; evitar alterações do relógio durante a leitura.

## 6. Limpeza efetivamente realizada

- Origem secundária: armazenamento local, cache e SW eliminados via CDP para a **origem descartável específica**, sem mudar perfil principal.
- Origem principal: comparada integralmente à revisão 15 sintética antes da remoção escolhida pelo leitor; perfil local e caches/SW da origem de ensaio limpos, chave experimental ausente e caches ausentes, página encerrada.
- Backup sintético em Downloads: hash do arquivo no aparelho comparado com cópia sintética conferida antes de remover **somente aquele arquivo**; exclusão confirmada.
- Servidores Windows e dois reverse exclusivos encerrados e confirmados; forward CDP próprio removido, daemon ADB próprio encerrado, SDK/clone/build/capturas temporárias e snapshots removidos. Evidências visuais sanitizadas preservadas apenas nesta branch.
- O leitor confirmou manualmente **remoção do Legion Lab**. A v0.19.1 não foi desinstalada, acessada ou alterada. Orientado a desativar depuração USB e desconectar o cabo; desativação do ajuste não foi verificada após encerrar ADB (não reativá-lo apenas para verificar).

## 7. Parecer final — decisão devolvida ao Hub

| Escopo | Parecer |
|---|---|
| Laboratório / Android físico ensaiado | **GO** — leitura, instalação, persistência, backup/restauração, offline, atualização/rollback e fechamento/reabertura comprovados no dispositivo. |
| Piloto pessoal local de **novos capítulos de Legion** | **GO técnico condicionado** à autorização explícita do Hub, instalação limpa na origem estável/reproduzível e rotina de backup privado antes/depois de cada capítulo. Não ativado neste gate. |
| Uso pessoal autônomo sem condições, dados antigos, sincronização Auth/CAS/RLS, integração Spotify/editorial | **NO-GO**. Cancelamento/reabertura, relógio avançado, evicção, identidade/migração e contratos reais ainda não autorizados/comprovados. |
| Substituição da v0.19.1 e publicação v0.20 | **NO-GO**, fora do escopo. |

**Resposta objetiva:** sim, o Android demonstrou capacidade técnica para um piloto pessoal local limitado a registros novos, sem depender de autenticação, servidor remoto ou Spotify, desde que a instalação seja limpa, a origem e o procedimento de recuperação sejam estáveis e o Hub autorize explicitamente os dados pessoais novos. A instalação ensaiada foi removida; não há registro pessoal ativado nem PWA experimental em operação. A única ação indispensável para esse piloto é o gate de autorização e instalação limpa com backups verificados; não requer mais protótipos gerais nem contornar ARQ01D2. A lacuna de descarte de sessão incorreta e a dependência de relógio de parede permanecem riscos para uso autônomo mais amplo, mitigáveis no piloto por seleção cuidadosa e backup prévio. Não iniciar outra etapa automaticamente.
