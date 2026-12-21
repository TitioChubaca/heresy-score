# Heresy Score — Legion | Gate Android físico

## Atualização — primeiro ensaio físico (20/12/2026)

O leitor conectou o aparelho, ativou depuração USB e autorizou os termos e o download gratuito dos Platform-Tools oficiais. ADB 37.0.3 em pasta temporária; após ativar de fato a depuração, exatamente um dispositivo autorizado: **Samsung SM-A546E, Android 16**. Build do código `95752bd1` novamente conferido pelo SHA-256 de auditoria. Origem experimental exclusiva via reverse USB `http://127.0.0.1:61585`, servidor PC restrito a loopback. Não abriu nenhuma página da produção. A primeira tentativa de confirmação HTTP do manifesto falhou por interpretar resposta binária como texto no PowerShell; servidor foi encerrado e nova tentativa, com decodificação UTF-8, confirmou o nome Legion Lab. Isso não exigiu mudança no aplicativo.

**Resultado realmente observado na aba Chrome do Android físico** (controle CDP limitado à URL experimental, viewport CSS 384 × 694): contexto seguro, Web Locks, origem inicialmente vazia e worker gen 1; Biblioteca com 4 livros e sem overflow horizontal; 26 opções Legion; seleção Parte I/03; dois cliques seguidos de início produziram exatamente uma revisão; pausa persistida na revisão 2, sessão sintética 1911 ms. Capturas da página, sem notificações ou dados pessoais: [Biblioteca](legion-android-captures/android-chrome-library.png) e [sessão pausada](legion-android-captures/android-chrome-paused.png). O modo observado foi **navegador normal**, não standalone. Nenhuma conclusão pessoal nem dado antigo foi criado/importado.

O ensaio permanece em andamento, aguardando o leitor instalar Legion Lab pelo menu do Chrome e abrir o ícone independente. Reverse e servidor exclusivos mantidos temporariamente para esse passo; recursos serão encerrados no fechamento do ensaio. Instalação standalone, continuidade após bloqueio/fechamento, restauração, confronto de abas, atualização/rollback e offline físico ainda não demonstrados neste checkpoint. **NO-GO para registro pessoal até completar esses pontos.** A descrição abaixo documenta a preparação anterior (antes da autorização USB) e não deve ser interpretada como o estado atual do teste.

---

**Checkpoint de 20/12/2026 (America/Sao_Paulo): preparação de bancada concluída; ensaio físico PENDENTE. Não é uma aprovação operacional.**

- Base autorizada: `legion/reader-local-candidate` @ `e2cd4c1a9fe73b928696a63896c26b05b6c6f79c`.
- Branch isolada: `legion/android-physical-gate`.
- Código auditado: `95752bd1f1808175126a185cf47dff7452e0fb91`.
- Produção de referência: `main` @ `39957fed7b6e1c581ec99cd89dc1fc5c4f74220a` (v0.19.1).
- Handoff antecedente: [candidata local](HERESY_SCORE_LEGION_READER_HANDOFF.md). ARQ01D2 permanece separada; nenhum acesso Auth/CAS/RLS/Spotify real, história pessoal, curadoria, migração, merge, publicação ou custo.

## 1. Resultado efetivo e problema de instalação

O computador Windows do leitor respondeu ao Desktop Commander. Node `v24.19.0`, Git `2.55.0.windows.3`; ADB não foi encontrado no PATH nem no diretório SDK padrão. A disponibilidade física do telefone, a autorização temporária de depuração USB e a autorização para baixar o pacote oficial Android SDK Platform-Tools (sem instalação global) foram solicitadas. Não houve confirmação até este checkpoint. **Não foi executado ADB, não foi iniciada conexão USB, não foi aberto servidor e não foi instalado ou inspecionado aplicativo no Android.** Não se pode inferir a segurança da instalação a partir do navegador desktop.

Na inspeção do manifesto original, `short_name: Heresy Score` poderia deixar a identificação de launcher indistinguível da PWA publicada. Correção mínima preventiva no gate: `name: Heresy Score · Legion Lab (local)` e `short_name: Legion Lab`, em ambas as gerações. Mantidos identidade Archivum, ícones, escopo, URL inicial, motor, perfil, armazenamento, contratos e whitelist. O nome efetivamente exibido pelo launcher Android ainda deve ser conferido. As únicas diferenças em assets auditados entre referência e revisão são `/app.webmanifest` e `/sw.js`, em cada geração; SW incorpora o hash atualizado do manifesto. Novo teste assertivo dos nomes em ambas as gerações; nenhum assert anterior removido ou relaxado.

## 2. Artefato e evidências reproduzíveis

Base original reconstruída em Node 24 Linux: manifesto idêntico ao publicado SHA-256 `7f79ebdc2acc40ba864f15a30a45da16ae8e99ecc18d3ba400578c9df81e9ebb`. Revisão Android reconstruída duas vezes, arquivos byte a byte idênticos, com [auditoria própria](LEGION_ANDROID_BUILD_AUDIT.json) SHA-256 `d734988ce566b590676574e20e1831e5cfa33161b3b2654c2ec0cd94a0f5f183`. O mesmo hash foi reproduzido efetivamente no PC Windows. Preservadas as 93 unidades, relação integral das 67 anteriores (book, id, index e playlistKey), 26 Legion segregadas por Parte e 93 playlistKeys distintas. As duas gerações têm 13 assets cacheados e SW separado, sem narrativa futura, código escritor legado, credenciais, Spotify ou fixtures expostos. Nenhum arquivo pessoal consultado.

```bash
git -c core.autocrlf=false clone --branch legion/android-physical-gate https://github.com/TitioChubaca/heresy-score.git legion-android-gate
cd legion-android-gate
git checkout --detach 95752bd1f1808175126a185cf47dff7452e0fb91
node tools/legion-reader/build.js /caminho/novo/legion-lab-build
node --test tools/legion-reader/contracts.test.js tools/arq01c4/contracts.test.js tools/arq01d1/legacy.test.js
```

Para clone raso, antes de rodar D1: `git fetch --depth 1 origin 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a` (código, não base de dados). Em Windows comparar SHA-256 do `audit-manifest.json` gerado com `docs/LEGION_ANDROID_BUILD_AUDIT.json`; usar `core.autocrlf=false`. Na primeira tentativa no Windows, Git converteu o JSON de referência do checkout para CRLF; hash gerado já coincidia com o blob remoto, mas a comparação literal no checkout falhou. A segunda tentativa usou checkout LF, reproduziu o hash e encontrou falta do commit histórico no clone raso para D1. A terceira, com fetch explícito do commit histórico, reproduziu hash e aprovou os 18 testes. Sem alteração de tolerância ou contratos.

| Verificação | Ambiente | Resultado efetivo |
|---|---|---|
| Build base e comparação das 67 unidades/IDs/playlistKeys | Linux Node 24.24.0 | PASS |
| Build Android repetido e manifesto verificado | Linux Node 24.24.0 | PASS |
| Contratos Legion/C4/D1 | Linux Node 24.24.0, revisão Android | 18/18 PASS |
| Build Android reprodutível e contratos | Windows Node 24.19.0, commit auditado | 18/18 PASS após corrigir preparação do clone |
| Regressões legadas de leitura, backup, UI, segurança editorial e Spotify simulado (19 scripts do CI) | Linux Node 24.24.0, sem chamadas autenticadas | 19/19 PASS |
| Evidências de interface mobile emulada | Antecedente, Edge Pixel 7 | Registros no handoff antecedente; **não são do Android físico** |
| Instalação, fluxo completo, lock de tela, background, force-close, reabertura | Android físico | NÃO EXECUTADO |
| Offline físico e reabertura sem PC/USB, mudança v1→v2 e rollback v2→v1 | Android físico | NÃO EXECUTADO |
| Exportar, compartilhar/guardar, restaurar em origem vazia, recusar ocupada | Android físico | NÃO EXECUTADO |
| Duas abas/standalone, falha de armazenamento, mudança de relógio/interrupção | Android físico | NÃO EXECUTADO |
| Capturas sem dados pessoais, diferenças standalone/navegador | Android físico | NÃO EXECUTADO |

## 3. Procedimento mínimo de retomada — somente após resposta do leitor

1. Confirmar PC disponível, cabo USB de dados, autorização temporária de depuração USB e download oficial gratuito de Platform-Tools, isolado em pasta descartável. Usar somente o dispositivo autorizado; não divulgar serial, não aceitar depuração para outros computadores, não mexer em contas ou dados pessoais. Se não houver autorização, não instalar ADB nem iniciar servidor.
2. Clonar o commit de código acima em pasta nova e verificar hash. Escolher porta livre e exclusiva em ambos os lados, sem remover ou reaproveitar reverse existente; servidor exclusivamente `127.0.0.1`, servir apenas saída auditada, não o repositório. Preparar arquivo externo de geração com `1`, iniciar `node tools/legion-reader/serve.js DIRETORIO_DO_BUILD PORTA @ARQUIVO_DE_GERACAO`, usar `adb -s DISPOSITIVO reverse tcp:PORTA tcp:PORTA`. Conferir URL `http://127.0.0.1:PORTA/index.html`, origem segura e separada da publicada. Nenhum domínio público ou chave da v0.19.1.
3. Conferir estado vazio, nome e ícone do launcher, instalar Legion Lab independentemente. Testar Parte I/03 e Parte II/03 sintéticos: iniciar, pausa após intervalo medido, retomar, concluir, notas sintéticas, histórico e troca de livro; conferir uma única conclusão e persistência, bloqueio de reabertura e troca durante sessão. Testar intervalo tela bloqueada, background e encerramento forçado apenas do experimento (não matar navegador pessoal compartilhado). Conferir tempo pausado/ativo contra intervalo real. Música não depende de serviço.
4. Offline real com consentimento para interromper temporariamente rede do aparelho (ou desconectar origem local e demonstrar limite desse cenário). Reabrir instalada sem PC/servidor; ao retornar atualizar geração de 1 para 2; confirmar estado, sessão, autorização, caches e rollback para 1 com cache completo, inclusive offline. Não alterar relógio global, quota ou storage do navegador pessoal; realizar testes adversariais somente no contexto isolado, com consentimento para qualquer mudança global e restauração imediata. Se não houver meio seguro de testar, marcar NÃO EXECUTADO. Não reabrir R3/R4 sem falha física relevante reproduzível.
5. Validar competição entre dois contextos da mesma origem sem duplicar gravações. Exportar backup fictício em formato local canônico e testar restauração integral em segunda origem vazia e recusa de destino preenchido. Não restaurar backup do legado. Conferir arquivo exportado depois de encerrar a sessão, notas e histórico sem fabricação de recibos; não limpar dados de outros apps ou origens.
6. Capturar somente tela Legion Lab, sem notificações, dados pessoais ou outras abas. Identificar modelo/versão Android/navegador somente de forma não sensível. Registrar aprovações, falhas, tempo medido e evidência real, não inferir instalação física de teste emulado. Corrigir apenas defeito Android comprovado e repetir regressões relevantes.
7. Encerrar apenas processo do servidor criado, remover somente reverse da porta própria, descartar pasta de ensaio e SDK temporário e desligar/revogar a autorização USB concedida para o ensaio, conforme combinado. Instruir leitor a remover somente instalação experimental e backup fictício do ensaio se desejado — nunca v0.19.1. Para eventual uso local posterior, com autorização separada do Hub, definir origem estável e procedimento verificável de reinstalação do shell e recuperação de backup; não depender indefinidamente da porta temporária do PC.

## 4. Decisão deste checkpoint

| Escopo | Parecer |
|---|---|
| Build/laboratório | GO (contratos e auditoria aprovados) |
| Ensaio Android físico com dados fictícios | GO condicionado à confirmação do leitor e ambiente ADB; execução pendente |
| Registro pessoal local de novos capítulos | **NO-GO neste momento**: nenhuma evidência física de persistência, instalação exclusiva, offline e recuperação de backup |
| Substituir PWA v0.19.1, importar histórico, Auth/CAS/RLS, Spotify, publicar | NO-GO / expressamente não autorizado |

O bloqueio imediato é a conexão USB e a participação do leitor. Para reconsiderar uso pessoal local, exigir no mínimo: instalação reconhecível e origem estável separada, leitura e cronômetro realmente persistentes após interrupção, backup exportável e restaurável em origem vazia, rejeição de ocupada, offline/reabertura após retirar servidor, nenhuma escrita duplicada, comportamento de atualização/rollback seguro. A lacuna já registrada de descarte de sessão incorreta continua sem alteração; deve ser avaliada no fluxo físico, sem fazer conclusão falsa. Relógio avançado pode inflar tempo; proteção para regressão e falha de escrita está demonstrada apenas em contrato; ainda requer avaliação de risco no dispositivo. Cache pode ser evicto; backup local não é autenticado nem criptografado, não representa identidade Auth nem autorização de migração futura. Não usar D2 ou serviços pessoais para contornar o gate.

Limpeza efetiva: três clones/builds temporários Windows de auditoria removidos com confirmação `TEMP REMOVED`; nenhum servidor, porta reverse, ADB baixado, permissão de depuração ou instalação Android foi criado nesta etapa. O gate físico fica **aguardando o leitor**, não foi encerrado com aprovação. Não iniciar fase seguinte automaticamente.
