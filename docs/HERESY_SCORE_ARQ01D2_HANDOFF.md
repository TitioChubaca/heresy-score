# Heresy Score — ARQ01D2 | Homologação mínima de Auth, identidade e CAS/RLS
Data: 2026-12-17  
Estado: **ENCERRADA COM BLOQUEIO P0 NA ETAPA 0 — homologação não executada.**  
Repositório: TitioChubaca/heresy-score. Branch isolada: `arq01d2/auth-cas-rls`.
Base autorizada: `e4a2a0a788cf0a2265ad3f02b57359f55afc343c` (ARQ01D1).
Código D1 validado: `cd8f7412d6e17f5b253a93f92c49988cbcde1bea`.
Produção: main v0.19.1, `39957fed7b6e1c581ec99cd89dc1fc5c4f74220a`.

## 1. Decisão e verificação obrigatória
O Hub autorizou D2 apenas se uma infraestrutura Supabase de homologação totalmente separada, sem custo e com permissões adequadas pudesse ser comprovada. O gate falhou. Não é falha de Auth ou SQL: não ocorreu execução de homologação.

| Verificação | Evidência observada | Parecer |
|---|---|---|
| Referência D1 | GitHub compare do HEAD fornecido contra arq01d1/legacy-compatibility: identical, 0 ahead/0 behind | PASS |
| Revisão validada | Compare cd8f741... contra e4a2a0a...: 1 ahead, 0 behind, somente quatro arquivos de documentação/evidência D1 adicionados | PASS |
| Referência de produção | Compare commit 39957fed... contra main: identical, 0 ahead/0 behind | PASS |
| Branch isolada | Criada exatamente do HEAD D1; comparação antes da entrega: identical | PASS |
| Automação | Inspeção dos dois workflows versionados: push restrito à main, CI também PR, ícones também dispatch; nenhum PR/dispatch solicitado | PASS para configuração observada |
| Inventário de projetos | Operação administrativa Supabase list_projects, somente metadados de catálogo: resposta bem-sucedida, um único projeto visível, nome heresy-score, status ACTIVE_HEALTHY. Nenhum projeto de homologação visível | NO-GO |
| Identificador de homologação distinto | Ausente; o único item foi tratado como produção excluída. Não houve tentativa de verificar seu conteúdo ou branches | NO-GO |
| Plano/custo, permissões, dependências, vazio inicial | Não existe alvo elegível para verificar; planos/quotas de eventual projeto novo não comprovados | NÃO VERIFICADO |

Limite da evidência: inventário é restrito ao escopo visível da conexão. Não demonstra inexistência universal de outro projeto; demonstra que nenhum ambiente elegível foi comprovado nesta execução. A única operação Supabase foi uma listagem administrativa não direcionada a projeto. Não consultamos a API, banco, Auth, chaves, RLS, logs, configurações, branches ou conteúdo do projeto existente. Não armazenamos ref de produção, identificadores de organização, URLs, tokens ou a resposta bruta de catálogo neste documento.

Diante do gate, **não** criamos ambiente novo, branch Supabase no projeto atual, conta Auth, schema, RPC, tabela, política ou credencial. Não alteramos SQL, runtime, testes ou dados nem substituímos homologação por novos mocks. Nenhum projeto, serviço, recurso faturável ou execução de infraestrutura foi provisionado. Sem consulta à cobrança; valor/viabilidade de futuro ambiente não são comprovados.

## 2. Contratos efetivamente executados e testes
Nenhum contrato SQL/Auth/RLS foi executado em D2. Não há identificação de ambiente de homologação utilizado, endpoint ou sessão; não há resultados positivos ou negativos de Auth/CAS. Os PASS acima são exclusivamente verificações de pré-condições do ambiente Git e catálogo, não testes de segurança do serviço.

| Cenário | PostgreSQL local em D2 | Supabase isolado em D2 |
|---|---|---|
| Login, sessão válida, identidade estável, recuperação e revogação (inclusive access token ainda válido) | Não executado | Não executado |
| Owner fictício: posse demonstrável, rejeição de hash isolado, duplicidade e vínculo cruzado | Não executado | Não executado |
| Grants, roles, schemas expostos, RLS e isolamento de leitura/escrita/recibos | Não executado | Não executado |
| CAS: revisão correta/incorreta, concorrência, repetição idêntica, mesmo operationId divergente | Não executado | Não executado |
| Atomicidade registro/receipt, perda de resposta pós-commit, recuperação por consulta sem replay | Não executado | Não executado |
| Cliente antigo, rotas anon e rollback de interface, sessão inválida | Não executado | Não executado |
| Histórico, pendências, baseline, fontes incompatíveis, destino ocupado, conflitos | Não executado | Não executado |
| Regressões D1, Node 22/24, backup/sync/PWA, auditoria de build | Não reexecutado | Não aplicável |

As evidências anteriores permanecem em [Handoff D1](HERESY_SCORE_ARQ01D1_HANDOFF.md), [inventário](ARQ01D1_LEGACY_INVENTORY.json), [evidências](ARQ01D1_EVIDENCE.jsonl) e [auditoria](ARQ01D1_BUILD_AUDIT.json). D1 demonstrou CAS e recibos no PostgreSQL local/gateway de laboratório, com identidade sintética, e preservação de campos em fixtures. Não atribuir esses resultados a infraestrutura autenticada, D2 ou produção. Não houve nova regressão de SW observada porque nenhum teste PWA foi executado; R3 continua encerrada.

## 3. Garantias demonstradas e limites
- Código de referência D1 preservado; esta etapa adiciona exclusivamente o handoff. As sete correções D1 (ending, ambience, transitions, scorePlannedMinutes, musicRestoredAt, musicRestoredTrack, musicRestoredPositionMs) e os contratos de ID/playlistKey das 67 unidades permanecem como no commit validado. Não é nova verificação de campo ou build.
- Não há prova de JWT, subject/ReaderId, sessão e revogação reais, posse do token histórico, grants/RLS ou atomicidade via Supabase/PostgREST. Não presumir que uma chave anônima, hash do owner ou claim editável demonstra identidade.
- Escritores legados: a D1 demonstrou bloqueio no gateway local (REST legado 404, protocolo antigo 403 e cross-reader 403, após restabelecer sessão sintética no rollback). D2 **não verificou nem alterou** permissões reais. O contrato legado versionado prevê escrita anon mediante token histórico, sem CAS/receipt. Não presumir bloqueio no serviço publicado. Rollback futuro deve restaurar apenas interface aprovada, nunca grants antigos.
- Baseline legado não tem recibos/revisões confiáveis. As flags cloudSynced e o código de recuperação histórico não provam confirmação remota ou proveniência do backup. Inventário D1 permanece condição de entrada. Bloquear destinos ocupados, identidade não comprovada, aliases contraditórios, chaves desconhecidas relevantes, operações incertas e divergências; não fabricar receipt, reconciliar automaticamente, reabrir ou importar.
- Nenhum acesso a registros, contas pessoais, Spotify, conteúdo protegido, migração, merge, deploy ou alteração de main/curadoria. Nenhum recurso de homologação criado: limpeza de recursos Supabase não aplicável; branch documental permanece para auditoria. Não tocar em recursos existentes para limpeza.

## 4. Impedimentos e proposta objetiva ao Hub
P0 principal: disponibilizar um projeto independente e dedicado a homologação com ref diferente do de produção, sem clonagem de produção, sem dados/credenciais/integrações pessoais e sem custo incremental. Nome sugerido: `heresy-score-arq01d2-staging` (sugestão, NÃO criado). Não utilizar outra schema no mesmo projeto nem branch de produção como atalho.

Aprovação específica solicitada:
1. O Hub indica ou provisiona um projeto independente e exclusivamente sintético e sua referência não sensível, em organização/plano/cota cuja disponibilidade e custo incremental zero sejam verificáveis. Se desejar que o agente crie um projeto novo, primeiro autorizar explicitamente consulta de custo à organização nomeada e, após o resultado, decidir sobre provisionamento; nenhum projeto pago, upgrade, add-on ou consumo excedente. Se não houver capacidade gratuita, manter NO-GO. Não presumir que algum plano oferece vaga.
2. Autorizar acesso mínimo e escopo vinculado ao novo projeto, administração de Auth/DDL/grants/RLS e criação/remoção dos recursos descartáveis ali, sem tocar em produção. Confirmar projeto/ref, endpoint e identidade do alvo no início e antes de qualquer efeito; provar ausência de clone, integração, segredos e base real; interromper em ambiguidade. Não enviar chaves ou senha no chat. Usar segredos efêmeros fora de Git/browser/logs; browser apenas chave publishable e sessão fictícia. Descartar/revogar ao final, sem apagar recursos preexistentes.
3. Alternativa, se o Hub desejar avaliar: uma instalação independente do stack Supabase em máquina de teste, sem ligação com produção e sem novos custos; Auth e API reais do stack local podem reduzir risco, mas isso **não** substitui homologação gerenciada sem aceite explícito. Não instalar ou executar agora.

## 5. Próximo ensaio mínimo — plano, não implementação
Uma unidade neutra, dois sujeitos Auth descartáveis (A/B), um ReaderId por vínculo verificado e um owner sintético. Sem app publicado, curadoria, Spotify ou backup pessoal. Antes de executar, verificar documentação atual e comportamento efetivo do serviço alvo, não assumir que RLS do schema.sql legado equivale ao deploy.

- Inspecionar apenas alvo confirmado: projeto/planos/grants, Data API/exposed schemas, roles, políticas e funções, configuração Auth, estado inicial e registros sintéticos. Separar privilégios de provisionamento dos papéis do cliente. Acessos administrativos mínimos, nunca service_role/secret key no browser.
- Login real, sessão expirada e revogada, recuperação e rotação: ReaderId estável por sujeito autenticado, não por e-mail ou user_metadata; vincular owner histórico somente com prova de posse sintética verificada no servidor, constraints de unicidade transacional, rejeitar hash fornecido sozinho, vínculo duplicado e cross-reader. Verificar expiração e capacidade de invalidar sessão mesmo quando o JWT ainda não expirou; não assumir que revogar refresh token desativa instantaneamente access token.
- Introduzir um único caminho transacional autorizado para mutação, CAS por revisão e operationId, escopo do leitor derivado da sessão, payload canônico e recibo durável no mesmo commit. Grants diretos de INSERT/UPDATE/DELETE negados no browser, rotas legadas negadas; revisar qualquer função privilegiada, search_path, EXECUTE e checagem de identidade antes de expor. RLS de leitura e receipt por ReaderId; testar permissões também por REST/RPC reais, não apenas via console privilegiado.
- Medir estado/receipt antes/depois: primeira operação, revisão incorreta, concorrência A/A, repetição idêntica sem novo efeito, colisão de opId com payload divergente, falha intermediária reverte tudo, commit seguido de timeout recuperado por consulta sem reenvio; B não lê nem escreve de A ou seus recibos. Revogação, cliente legado/anon e rollback da interface continuam sem escrita. Nenhum script legado pode reativar privilégios.
- Preservar baseline de histórico e pendências em transação distinta de CAS de novos comandos; manifesto/proveniência + comparação integral + reconcilição explícita por unidade antes de permitir ativação; preservar campos D1 e metadata histórica, sem converter ausência de receipt em confirmação. Destino ocupado/incompatível, divergência e owner não comprovado devem bloquear.
- Evidências: casos positivos, adversariais e falhas com status/contagens/revisões/hashes sintéticos, sem tokens ou payloads de pessoas. Distinguir PG local de chamadas Auth/PostgREST ao alvo; executar regressões relevantes após mudança, registrar não executados. Validar ausência de efeito fora do escopo e remover exclusivamente recursos descartáveis criados e autorizados. Parar em qualquer falha P0, ambiguidade de alvo, vazamento, custo ou quebra de isolamento.

Este é o mínimo antes de propor aproximação do app pessoal; aprovação desse ensaio não autoriza consulta pessoal. Gate posterior e separado, só após prova autenticada: inventário/proveniência e reconciliação read-only do legado, protegido, freeze/cutover autorizado, baseline sem receipts inventados e rollback seguro. Spotify, distribuição editorial, UX/Android/PWA e publicação exigem autorizações próprias. P1: compatibilidade de baseline, campos musicais diferidos e proteção de dados/arte; P2: UX3B4, avaliação residual PWA, Spotify real e distribuição privada/publicação.

## 6. Matriz final Go/No-Go
| Gate | Parecer |
|---|---|
| Laboratório D1 | GO restrito à evidência experimental já aprovada; D2 sem novos testes |
| Homologação D2 | NO-GO / bloqueio P0 por ausência de alvo isolado gratuito comprovado |
| Uso pessoal / migração | NO-GO; não houve autenticação, reconciliação nem prova de escritores bloqueados no ambiente real |
| Publicação v0.20 | NO-GO |

Encerrar ARQ01D2 com bloqueio documentado. Aguardar decisão específica do Hub sobre ambiente independente gratuito e permissões. Não iniciar nova fase, não criar projeto, não abrir PR, não fazer merge/deploy e não recorrer à produção.
