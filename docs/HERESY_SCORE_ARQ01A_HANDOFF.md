# Heresy Score — ARQ01A | Handoff de revisão integrada de arquitetura

Data: 2026-12-17  
Branch documental: arq01a/integrated-architecture  
Base congelada: main 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a (0.19.1)  
Status: **análise documental entregue para decisão do Hub; integração operacional NÃO aprovada**.  
Escopo: inspeção estática dos commits, comparações Git e handoffs existentes. Sem merge, deploy, migração, acesso a dados de leitores, Supabase/Spotify reais, curadoria ou execução dos laboratórios. SEC02B3 é referência provisória. ARQ01B e UX3B4 não iniciados.

## 1. Decisão executiva

Manter uma PWA, um registro de livros, um motor de leitura, uma fronteira de comandos, um coordenador de sincronização, uma autoridade narrativa e uma estratégia de shell/cache. Não transformar os protótipos SEC em outro produto, nem o overlay UX em segundo motor. Reutilizar a linhagem M02D4A como candidata de fundação técnica em futuro laboratório, extrair contratos e testes SEC/UX seletivamente, não importar branches inteiras nem escolher versões por data. A branch documental parte de main, não da candidata de integração.

A principal incompatibilidade é entre a confirmação por conteúdo/revisão do diário M02D3C e o recibo atômico por operação M02D4A. A segunda é a divergência entre progresso local, autorização narrativa e projeção visual. A terceira é a permanência de escritores legados e conteúdo editorial no shell público. Nenhuma das três se resolve com mudança visual, header de versão ou merge mecânico.

## 2. Linhagem e matriz de compatibilidade

Comparações Git realizadas contra os commits indicados; todos descendem da mesma main congelada, sem commits atrás dela no momento da consulta.

| Referência | SHA completo | Adiante de main | Papel |
|---|---|---:|---|
| M02D4A | f7705a07bea725c33f5a0da0400c73b5f482c006 | 22 | Fundação M01–M02 + Spotify D2B + diário D3C + contrato SQL local |
| UX3B3 | 8bf929eb302a024fc4fc870a9cd8490216fd344d | 30 | Fundação até D2A + overlay reversível |
| SEC02B2 | 8ee3cf3714fbf923a3e509da888d30561b765baa | 63 | Descende de UX3B3 + laboratórios de entrega |
| SEC02B3 | 546f9588c8ece74c517e4f5306f999b2a97f0627 | 72 | Descende de SEC02B2 + endurecimento provisório |

M02D4A e UX3B3 têm ancestral comum 05d9f8ef01512dae0fae9edf54166c1a5d6c3438 (M02D2A): UX está 13 commits à frente e 5 atrás de M02D4A na comparação direcionada. SEC02B2 acrescenta 33 commits a UX3B3; SEC02B3 acrescenta 9 a SEC02B2. O diff UX relativo ao ancestral comum inclui index.html, sw.js e prototypes/ux3b3. O diff D4A inclui também index.html e sw.js, módulos compartilhados, testes e handoffs. Colisões de arquivo e de semântica não equivalem a conflito Git comprovado (nenhum merge ensaiado).

| Par | Compatibilidade de conceito | Incompatibilidade/condição |
|---|---|---|
| main × M02B2/C | Alta, com adaptadores | Schema 4, aliases e legado ainda ativos; preservar 67 unidades e backups; cache/build não publicável sem novo gate |
| M02C × D2B | Parcial | Motor puro; Spotify assíncrono e coordenador de escrita só em harness; validar contexto e resultado desconhecido |
| D3C × D4A | Parcial, bloqueio P0 | operationId ausente do push; bigint SQL vs string JS; tombstone, recibo, conflito e cursor diferentes |
| D4A × SEC02B2 | Parcial | owner_hash/sessão SQL simulada vs reader/código fictício; grant em memória não deriva do diário real |
| SEC02B2 × B3 | Evolutiva, não aprovada | Formato certificado/epoch/armazenamento distintos; B3 não substitui B2 sem gate de compatibilidade e revogação |
| UX3B3 × M02D4A | Parcial | Mesmo registro e motor ancestral, index/sw divergentes; bridge passiva, arquivo/capabilities/histórico não injetados |
| UX3B3 × SEC | Parcial | Projeção local não é autorização; arte e detalhes exigem pacote autorizado; overlay não neutraliza shell legado |
| Todos × 0.19.1 | Bloqueio de publicação | DML legado, scripts editoriais, SW antigo, identidade e rollback ainda sem contrato integrado |

## 3. Inventário de responsabilidades e fronteiras

| Componente / evidência | Responsabilidade única proposta | Estado inspecionado |
|---|---|---|
| scripts/book-registry.js (D4A) | Catálogo neutro, unit/index/id, playlistKey, série | createRegistry, unit, unitById, playlistKey; genérico; não contém estado |
| scripts/book-state.js, book-switch.js | Adaptar schema e seleção; ativar contexto de livro | HSBooks ainda adaptador; wrappers/visuais específicos IV–VI (handoff B2) |
| scripts/local-persistence.js | Único commit transacional local e captura de contexto | HSPersistence.transact persiste rascunho antes de publicá-lo; não é CAS multiaba |
| scripts/reading-engine.js | Timer, início, pausa, conclusão, reabertura/cancelamento | Puro e síncrono sobre rascunho; sem rede/DOM; valida unidade, não autorização |
| scripts/reading-recovery.js, spotify-chapter-resume.js | Recuperar sessão, log suspenso, posição musical | HSReadingRecoveryModel reutiliza motor; pendingReopens com record/reopenedAt, cancel restaura registro |
| scripts/book-backup.js | Backup/restauração e migração compatível | v3/v4, allowlist e rollback; incorporar diário futuro sem credenciais |
| scripts/integration-contracts.js, spotify-read-adapter.js | Transporte, contexto, timeout, classificação de erros | Fundamentos comuns; leitura Spotify parcialmente ligada ao runtime |
| scripts/spotify-operation-safety.js | Coordenador exclusivo de comandos musicais | D2B em harness, não carregado no runtime; sete operações, quarentena em memória |
| scripts/supabase-sync-foundation.js, sync-conflict-recovery.js | Adaptadores/validadores reutilizados pelo coordenador | D3A/B experimentais; não executar em paralelo com D3C |
| scripts/consolidated-sync.js | Único diário/recibos/conflitos, pull/push/verify | D3C injetável, sem runtime; pushLog/pullLogs e lock cooperativo |
| tests/labs/m02d4a/contract.sql | Prova local do contrato servidor CAS/recibo | SQL de ensaio, não migration; roles e identidade simuladas |
| prototypes/sec02b2/ e sec02b3/ | Política, assinatura, concessão e cache protegido | Origens/PWAs sintéticas isoladas; não usar como segundo motor nem backend de produção |
| prototypes/ux3b3/adapter.js, bridge.js, contract.js | Projeção somente leitura e interface reversível | iframe opaco, snapshot a cada 500 ms; não executa comandos |
| index.html, patch-v0102.js, scripts auxiliares, data/, sw.js | Controladores legados, curadoria e shell | Ainda concentram efeitos, dados antecipados e injeções; inventariar e encaminhar cada fluxo, aposentar duplicatas somente após paridade |

### Dependências e ciclos

Dependência permitida: registro → validadores/estado → motor puro → persistência/controladores → adaptadores de integração. Autorização no servidor consome progressão confirmada e catálogo neutro; cliente consome concessões/pacotes. Projeção lê estado comprometido e capacidades autorizadas, nunca modifica estado; comandos da UI passam pelo controlador. SW entrega shell neutro, não decide grant. Curadoria privada entrega pacotes aprovados, não consulta componentes DOM.

Não foi provada ausência de ciclos no grafo completo de scripts globais. Riscos de ciclo de responsabilidade a eliminar: leitura espera Spotify e Spotify retoma leitura; sync altera estado e render dispara auto-sync; book-switch prepara playlists e respostas tardias alteram o livro ativo; progresso local alimenta grant e conteúdo recebido não pode, em retorno, marcar leitura concluída. Quebrar por comandos explícitos e eventos pós-commit unidirecionais, sem chamadas recursivas. Testar contagem de efeitos e reentrância.

Confirmado em index.html de D4A: save() chama HSPersistence.save enquanto commitReading usa transact; maxClearance() toma maior índice de done, não prefixo; status verifica conclusão anterior; renderDirective consulta meta.startCue; cloudRequest usa x-sync-token e REST. Render e handlers ainda expõem caminhos próprios de arquivo e sync. SW de main injeta patches e scripts data em HTML. Não confundir transação do motor com fechamento de todos os escritores. Inventário completo dos callbacks, wrappers, globals, rotas e assets deverá ser anexado ao futuro gate, sem copiar payloads narrativos.

## 4. Identidade canônica e preservação

Proposta (nomes de contrato, não mudanças realizadas):

- readerId: identificador estável, opaco e não secreto, derivado de credencial verificada pelo servidor; não igualar automaticamente ao hash de token existente, UUID de laboratório SEC ou ID Spotify. Preservar owner_hash legado por tabela de correspondência autorizada e auditada; rotação de credencial não muda identidade lógica. Identidade de conta Spotify é vínculo separado verificável, sem reutilizar tokens entre serviços.
- UnitRef = {bookSlug, unitId, sequenceIndex}. Registro é única resolução bidirecional; rejeitar divergências. ID interno existente para capítulo é chapter-N (confirmado em book-registry.js), não chNN dos antigos índices privados. Índice numérico é chave persistida legada; não renumerar. Usar slug+índice para playlistKey e chapter na linha/registro; alias unitId para novas APIs. Não reescrever IDs de playlists, URI, posição ou associações.
- RecordKey = [readerId, bookSlug, sequenceIndex]; backend legado continua owner_hash/book_slug/chapter sob mapeamento. Journal e cache escopados por leitor, não apenas livro selecionado. operationId distinto de requestId, estável por intenção e persistido antes de rede; sessão ativa e generation/epoch distintos da identidade. Revision decimal canônica sem perda JS (string, bigint no servidor); null exclusivamente criação. Separar schemaVersion, syncProtocol, editorialVersion, authEpoch, shellBuild e device/session.
- Preservar 17 + 25 + 25 = 67 entradas de runtime. Livro IV tem 17 entradas no registro técnico, não inferir daí 17 capítulos literários; manter inclusive a peculiaridade legada documentada. Livro VI: prelude índice 1, chapter-1 índice 2, chapter-23 índice 24, aftermath índice 25. Partes divisórias não geram sessões. Teste deve congelar mapeamento exato das 67 chaves, labels, slugs e limites, não apenas contagem.
- Preservar schema 4/backup v3/v4, campos históricos desconhecidos em quarentena não selecionável, ratings, notas, duração, avaliações, timestamps, trackFeedback, marcadores, posição/offset, auditorias, associações, sessão ativa/pausada, recentFinishSnapshot e pendingReopens. Não inventar logs ou minutos. Histórico confirmado não implica 100% de progresso nem grant automático.

## 5. Arquitetura-alvo 0.20 (proposta)

```text
                       PWA ÚNICA
  Home/Biblioteca/Reader/Arquivo (projeções autorizadas)
              | comandos pelo controlador existente
              v
  Command gateway -> HSReadingEngine + HSBookRegistry
              |     HSPersistence / estado por leitor
              |     commit primeiro, efeitos depois
              +--> diário durável -> HSConsolidatedSync -> API CAS/recibos
              |                                      -> PostgreSQL autorizado
              +--> coord. Spotify -> transporte PKCE/conta vinculada
              |
              +<-- verificador de concessão/pacote <- origem autorizadora
                   cache protegido por escopo       <- estado confirmado
                                                    <- curadoria privada
  SW: shell neutro, build versionado; sem autoridade narrativa
```

Não introduzir framework, segunda PWA ou segundo banco nesta fase. A origem autorizadora é uma fronteira lógica; escolha de hospedagem e identidade real depende do Hub, não presumir Node de laboratório como solução operacional. Separar comandos de leitura e efeitos Spotify/sync em filas lógicas, não replicar logs. Offline leitura não depende da rede; offline não concede novo conteúdo protegido por conta própria.

### Contrato local ↔ diário ↔ backend

Evidência: consolidated-sync.js push(n,expectedRevision) usa request pushLog {owner_hash,book_slug,chapter,payload,expectedRevision}; requestId transitório; verify consulta linha. SQL apply_operation(p_book,p_chapter,p_expected,p_operation,p_action,p_payload) usa recibo por owner/operation_id e CAS; linha + recibo na mesma transação. Handoff D4A confirma bigint SQL serializado como número versus string do adaptador, identidade por session_user simulada, payload JSON objeto/100KB sem validação profunda; não é RPC Supabase real.

Contrato v2 proposto: intenção imutável {operationId,unitRef,expectedRevision,action,payload}; owner derivado no servidor. Actions save/reopen/complete explícitas e compensação de cancelamento a definir. Recibo vincula owner, operationId, ação, unidade, revisão base/nova e intenção canônica; repetir ID+mesma intenção retorna mesmo recibo, reutilizar ID com conteúdo diferente rejeitado. Revisões como strings no wire. Conflito retorna revisão/linha autorizada e não sobrescreve; padronizar 409 versus envelope SQL. Validar payload profundamente antes de commit (alinhado ao V.record/V.row de D3B); limitar tamanho/retencão sem apagar pendentes. Recibo não prova atualização local nem concede narrativa.

Sequência:
1. Lock por leitor/storage, reler estado persistido; transação local valida registro, contexto e versão. Gravar leitura e intenção por mecanismo recuperável: ou journal write-ahead com referência do commit local e reconciliação, ou armazenamento transacional único após prova de migração. Não assumir atomicidade de duas chaves localStorage. Sem persistência válida, não enviar.
2. Enviar somente intenção persistida e elegível. Timeout/abort/401/403/429/5xx e conexão perdida classificados; se efeito incerto, manter pending, não replay automático. Reconsultar recibo por ID autorizado; ausência não prova ausência de efeito. Reenvio deliberado do mesmo ID apenas após política e prova de idempotência do servidor; nunca novo ID silencioso.
3. Guardar recibo durável, então aplicar ack com CAS local e contexto fresco; preservar edição mais nova. Limpar pending só depois do commit. Crash em qualquer intervalo recupera pelo recibo/journal. Divergência arquivada e visível; não last-write-wins nem updated_at como revisão.
4. Pull coleta todas as páginas com snapshot consistente, valida identidade/duplicatas/cursor e só então aplica ausentes ou resultados explícitos de reconciliação. REPEATABLE READ em uma transação SQL não prova consistência HTTP multipágina; definir snapshot materializado/versão estável ou endpoint paginado transacional. Falha de página não importa parcialmente.
5. Reopen: motor suspende registro e sessão pausada preservando snapshot. Diário envia ação reopen por CAS, mantém tombstone e payload anterior no backend. Cancelamento local de reabertura restaura log, mas se tombstone já confirmado, precisa compensação condicional explícita; não usar save comum. Complete posterior usa revisão do tombstone. Conflito entre dispositivo A reabrindo e B concluindo nunca ressuscita silenciosamente. Até reconciliar, não liberar nova narrativa; leitura/backup local continuam.
6. Uma só instância coordenadora por escopo e lock cooperativo para TODOS escritores. Web Locks não cobre outra origem/dispositivo/cliente antigo; CAS servidor e validação de baseline necessários. Sem lock suportado, modo conservador (sync bloqueado; leitura recuperável), não fallback inseguro.

### Clientes antigos e migração futura (não executar)

Mesmo papel anon legado não distingue versão; header capability/version não é autenticação. Antes do primeiro CAS real: backup/export e orientação de atualização; impedir DML direto para TODOS clientes públicos por grants/RLS/rotas no servidor (inclusive clientes modernos); só endpoint condicional autorizado recebe escrita, com credencial verificada e política por owner. Sem service_role no cliente. Compatibilidade de leitura deve tratar tombstones ou negar leitura antiga; nunca deixar cliente antigo ressuscitar registro local silenciosamente. Testar versões antigas/caches/abas com REST direto e credencial válida sintética; negar INSERT/UPDATE/DELETE/UPSERT, recibo falso e RPC não autorizada. Inspecionar grants, funções definer, search_path, roles mínimos, identidade ausente e troca de conta. Backfill de revision/tombstone e receipts exige revisão/backup em ambiente descartável e autorização separada. Rollback não pode devolver DML inseguro; em emergência, congelar sync, manter logs locais/export e reconciliar por protocolo compatível.

## 6. Entrega narrativa, Spotify, offline e UX

### Autoridade narrativa

Definir progressão autorizada na origem a partir de registros confirmados, prefixo contíguo sem pendências de reabertura e políticas editoriais por recurso. Progresso local exibido não é grant. Regras: narrativa/fatos/estados/imagens após unidade concluída e direitos/aprovação de arte; música de unidade permitida por política explícita de preparação ou retomada, sem revelar conteúdo futuro. Conservar janela de preparação existente como política a validar, não ampliar grant por existir playlist. Separar preparação técnica/editorial da visibilidade ao leitor e da reprodução. Títulos, contagens, nomes de arquivo, IDs, links, alt, cues, status e diagnósticos também podem vazar. Histórico comprovado é metadado separado de clearance. Sem grant, recurso não aparece no bundle, prefetch, cache shell, catálogo ou mensagem ao iframe. Não publicar texto, mapas privados ou segredos. Exposição histórica em Git/CDN ou cópias locais não pode ser desfeita retroativamente.

SEC02B2 demonstra ECDSA P-256, lease/pacotes reader/version/book/unit/kind/expires, shell neutro, escopo e Web Locks; limitações de revogação, relógio e storage no handoff. SEC02B3 (provisório) adiciona certificado de signer por raiz, epoch, issued, highWater, reconcile, tombstone logout e BroadcastChannel; código lido em origin.js e public/app.js, não execução. Pontos de revisão: readers/sessions/grants em Map volátil mesmo com raiz persistente; /logout apaga token apresentado, não revoga todas as sessões; reconcile sem token valida lease e retorna ok, cliente permanece offline se token ausente; cache key sem epoch (match valida epoch); highWater é local manipulável; schema de payload parcial; reset/quota e falta Web Locks requerem fail closed verificável; cert/reconcile validam campos de modo diferente; rotacionar signer não revoga bytes antigos automaticamente. Root/signer, version, epoch, identificação, relógio, expiração, revogação e recuperação precisam contrato aprovado; não importar B3 nem alegar confidencialidade contra usuário com controle do dispositivo. Chave privada jamais no bundle/Git; TLS, CSP, XSS, CORS/CSRF, rate limit, logs redigidos, limites de MIME e tamanho, isolamento entre leitores. Concessão offline permite apenas conteúdo recebido, verificado e válido; não promete revogação instantânea offline ou apagar cópias. Definir política de prazo e reconexão com Hub.

Cache protegido: um namespace/store lógico distinto do estado/diário, readerId + authEpoch + editorialVersion + unitRef + kind; envelope assinado e validado antes de interpretar/renderizar, manifesto neutro versionado, sem dados protegidos no SW/CacheStorage shell. Em logout/troca/revogação invalidar projeções e respostas tardias, cancelar efeitos, bloquear visualização mesmo se falha de limpeza, preservar logs segregados; reconciliação remota no retorno. Quota/corrupção não geram autorização; só remover cache descartável por política, nunca pendências/logs. SW instalação atômica, build novo, fallback neutro; rollback de código semanticamente distinto testado offline e sem aceitar pacote de leitor/revisão revogada. Não depender da janela de 500 ms da UX para revogar acesso.

### Música e comandos

D2B GET integrado parcialmente; coordenador de escrita ainda em harness. Inventário legado do handoff D2B: index spotifyEnsurePlaylist, spotifySyncChapter, start/pause/resume/next/prev/final cue; patch-v0102; spotify-bookvi-pilot/runtime-fit/resilient/folder-guide/chapter-resume; book-switch, bookvi-read-ahead e prelude orquestram. Migrar cada comando para adaptador único, desativar caminho antigo equivalente, validar conta, unitRef, grant musical, associação existente e generation antes e depois de async. Não condicionar commit de leitura a sucesso Spotify. Persistir intenção/resultado incerto de criação/alteração por escopo (sem token em journal); readback comprovando ownership, ID, ordem de URIs, snapshot, nome/offset/dispositivo quando aplicável; timeout de observador. Não prometer idempotência Spotify nem replay de next/previous ambíguo. Reconciliar com confirmação humana; não criar duplicatas nem sobrescrever playlist por ausência de resposta. Não alterar playlists neste ARQ. READY exige curadoria aprovada + auditoria da gravação/tempo, não só concessão; reprodução só após comando permitido. Música indisponível não impede leitura, pausa ou log.

### UX

UX3B3 adapter calcula contagem, prefixo e status; bridge chama project({state:readState(),registry}).snapshot, não injeta arquivo/histórico/capacidades e não envia comandos. Preservar default deny e caráter reversível. Retirar fallback de catálogo duplicado após paridade do registro; não inferir themeId como permissão de arte; mapa de tiles hardcoded deve ser substituído futuramente por aprovação autorizada. Snapshot versionado allowlist de título neutro, unidade/percentual local, estado de sessão, capacidades e arquivo autorizado por campo; nenhum token, nota privada, futuro, mapa, grant bruto ou registro bloqueado. Histórico não inventado. Separar progresso local de sync pendente e conteúdo disponível sem expor spoilers. Mesmo a UI antiga precisa consumir as mesmas projeções; esconder DOM não protege dados já enviados.

Quando autorizado implementar comandos UX, usar whitelist no host: comando + UnitRef + generation, source/origin/handshake válidos, contexto atual, autorização/capability, confirmação quando existente, controlador existente. Não executar JS arbitrário ou aceitar estado/mutações vindos do frame. Iframe opaco exige cautela com postMessage '*', navegação, mensagens atrasadas, CSP e adversarial tests; preferir capability channel validado em fase própria. Fechar overlay sem restore/reload, preservar sessão e timer. UX3B4 bloqueado até segurança e aprovação visual.

## 7. Bloqueios classificados

| ID | Criticidade | Achado / bloqueio | Condição de saída |
|---|---|---|---|
| A01 | P0 | Identidade reader vs owner vs Spotify e autenticação simulada | contrato único, mapping legado, isolamento e rotação comprovados |
| A02 | P0 | D3C não persiste operationId de D4A; bigint/envelope divergentes | bridge local CAS/recibo, conversões e negativos testados |
| A03 | P0 | DML e escritores locais legados ativos | inventário completo, um dispatcher, gate servidor contra antigos |
| A04 | P0 | maxClearance legado por máximo vs prefixo SEC/UX; dados no bundle/SW | autoridade única, auditoria de artefato e cache, nenhum recurso não autorizado |
| A05 | P0 | Reopen/cancel/complete e tombstone distribuído sem compensação acordada | máquina de estados, conflito multi-dispositivo, recuperação sem perda |
| A06 | P0 | SEC02B3 provisório, identidade/chaves/revogação/relógio/storage não aprovados | handoff final, testes negativos e política offline aprovada |
| A07 | P0 | SW/build legado v0191 e rollback sem equivalência semântica | build versionado e atualização/rollback offline reais em laboratório |
| A08 | P1 (P0 antes de escrita Spotify) | coordenador em memória não protege comandos reais | journal durável, observação, conta e integração sintética |
| A09 | P1 (P0 antes de UX operacional) | overlay não recebe autorização real nem substitui handlers; frame não adversarial | DTO allowlist, comandos host e testes de mensagens |
| A10 | P1 | livros/visuais/curadoria/wrappers específicos, limites SQL fixos | registro único e piloto fictício de nova obra, paridade de 67 |
| A11 | P1 | backup futuro deve incluir diário/recibos; cursor HTTP não provado | restauração integral de ensaio, snapshot consistente |
| A12 | P1 | ausência de suíte conjunta Android/Node22/PWA/SEC/M02 | gate integrado reproduzível e logs de evidência |
| A13 | P2 (gate editorial) | direitos de arte, revisão visual e manutenção | aprovação visual, direitos e checklist editorial |

P0 impede qualquer versão operacional; P1 pode ser planejado em paralelo, não dispensado quando afeta escopo ativo. Nenhum bloqueio declarado resolvido por este documento.

## 8. Legion e livros seguintes

Registrar obras por manifesto neutro versionado em HSBookRegistry (slug globalmente único, série, ordem, título/autor, volume, unidades com index/id/kind/label), somente após validar estrutura da edição privada. Não abrir MOBI, não extrair enredo ou definir contagem por suposição nesta etapa. Não criar scripts especiais para Legion nem duplicar motor, store, API, UI ou manifesto público concorrente. Adaptar loaders editoriais por contrato, registro de unidades no servidor derivado da mesma versão neutra (hoje laboratório SQL limita três livros); nenhuma unidade selecionável antes de cadastro e autorização apropriados. Próximos livros entram inicialmente em fixture fictícia e depois em gate editorial próprio. Mapas/cues privados fora da distribuição, pacote liberado por recurso, revisão musical mantida sem alterar playlist. Testar novo livro com Prelude/Aftermath, capítulo não correspondente a índice e ID desconhecido; nenhuma colisão ou limpeza de caches/ratings de IV–VI. Não confundir biblioteca de títulos com autorização de arquivo.

## 9. Estratégia de testes integrados

Provas históricas, não reexecutadas aqui: M02B2 68 verificações (inclui paridade 67 e 32 combinações), M02C 75, D2B 105, D3C 141, D4A 153 (114 Node + 6 Edge backup + 2 Edge sync + 19 scripts CI + 12 PostgreSQL). São totais acumulados heterogêneos, não somar entre fases. SEC02B2 handoff registra Node 2/2 e browser local 33,12 s final; UX3B3 registra 38 testes Node em checkpoint e browser 320/390/430/1440, SW bloqueado; captura visual ainda pendente. B3 permanece sem aprovação operacional; seu handoff final documental foi localizado na conferência de refs (ver adendo §14). Nenhum resultado integrado novo.

| Grupo | Ensaio sintético obrigatório | Critério objetivo |
|---|---|---|
| Identidade/registro | golden manifest 67; troca, sessão e recuperação; obra fictícia | 67/67 correspondências exatas, zero chaves/associações alteradas, rejeição mismatch |
| Local/backup | v3/v4, campos aninhados, quota, crash antes/depois de cada commit, duas abas | zero segredo exportado; estado anterior ou novo íntegro; nenhum log perdido; restore rejeitado não altera estado |
| API/SQL | bridge navegador → HTTP loopback → PostgreSQL descartável; CAS, duplicata, recibo falso, RLS negativa, bigint > MAX_SAFE_INTEGER | uma mutação/recibo por intenção, isolamento total, perda de resposta recuperável; zero replay silencioso |
| Sync | 401/403/429/5xx, atraso, abort, perda de resposta pós-commit, corrupção de página, snapshot trocado, offline/restart | nenhuma importação parcial, alteração tardia, falso synced ou descarte de pending |
| Reopen | dois dispositivos, cancel/complete, logs suspensos, tombstone remoto | não ressuscitar log, tempo/notas/marcadores preservados, conflito explícito |
| Legado | fixture cliente 0.19.1, stale SW, acesso REST/RPC direto com identidade sintética | todas escritas diretas negadas; leitura compatível ou atualização obrigatória; nenhum bypass |
| SEC | canários sintéticos em bundle/cache/CDN simulado, grant/expiry, mudança de conta, chave, replay/clock rollback, quota, logout, XSS/MIME, resposta truncada | zero canário não autorizado em rede, cache shell, DTO ou DOM; fail closed; offline autorizado funciona dentro de política |
| Spotify | mock PKCE/contexto, 7 comandos, criação incerta, leitura de ordem/offset, reconexão | nenhuma duplicata ou replay ambíguo; leitura/timer continua sem Spotify; paridade das chaves |
| UX | Home/Biblioteca e antiga UI, frame hostil, 320/390/430/1440, comandos e fechamento | zero efeito não solicitado, zero conteúdo futuro, 1 comando/ação, retorno sem perda |
| PWA | instalação interrompida, upgrade shell, rollback sem rede, cache antigo, Android descartável | shell anterior funcional ou modo seguro; logs/pendências intactos; nenhum downgrade de autorização |

Harness isolado, perfis descartáveis, loopback, bloqueio e assert de rede externa, credenciais sintéticas, sem DSN de produção, sem Spotify real. PostgreSQL runner deve verificar data_directory e encerrar/remover cluster. Rodar Node 22 (CI) e ambiente local, Playwright/Edge, Python, p2-regression, Android de ensaio e todos testes existentes aplicáveis; registrar versões, comandos, exit codes, diffs e limitações. Não somar cenários sobrepostos como se fossem testes inéditos. Falha de segurança/integridade, teste instável ou faltante em caminho crítico bloqueia avanço. Repetir após ajustes.

## 10. Backup, rollback e preservação

Antes de futura migração (autorização própria): snapshot de estado e logs, manifestos de versão, export sanitizado do backup, inventário de chaves por unidade e hash de conteúdo canônico em ambiente autorizado, pendências/receipts/conflicts/tombstones e sessão ativa, arte pessoal em pacote separado. Não exportar credenciais, grants/tokens ativos, material privado editorial ou URLs com segredo. Backup de notas e diário é pessoal sensível; manter fora do Git, segregado e com acesso controlado. Definir formato versionado, validação profunda, limites/quarentena e relatório de preview; nunca importar automaticamente permissões narrativas de backup. Provar restore em perfil descartável antes de mudança real, contagem e igualdade de registros, recovery de recibo sem replay. Incluir falha em cada etapa e rollback idempotente; não restaurar snapshot antigo sobre novas leituras.

Rollback de UI: fechar feature, sem restore. Rollback de shell: versão segura compatível, não v0.19.1 indiscriminadamente se expõe conteúdo ou escreve inseguro. Rollback de sync: parar novos envios, manter leitura/export/diário e servidor com escrita direta bloqueada; reconciliar ack e alterações depois. Rollback de autorização: deny by default, limpar/inutilizar cache protegido sem apagar leitura; não revalidar lease antiga por downgrade. Rollback de schema: plano forward-compatible/adaptador de leitura; nunca restaurar banco sobre writes posteriores sem reconciliação explícita. Backup não elimina exposição anterior de artefatos públicos.

## 11. Fases propostas e gates (não iniciadas)

| Fase | Escopo futuro | Aprovação necessária |
|---|---|---|
| G0 | Hub aceita ARQ01A e decisões/pendências; avaliar handoff B3 final localizado (adendo §14) | aprovar direção, não código |
| G1 | Fundação M02B2/C, inventário de escritores, paridade e contrato de identidade | 67/67, recuperação/backup, limites e mapa de comandos; branch laboratório separada |
| G2 | Bridge v2 D3C→D4A local, CAS/recibo, reopen e clientes antigos | todos negativos e falhas de rede/rollback, sem serviços reais |
| G3 | SEC aprovado, origem autorizada e cache, shell neutro | pacote/gates por recurso, revogação e zero vazamento; paridade editorial controlada |
| G4 | Coordenador Spotify mock, efeito separado da leitura | 7 comandos, contexto, quarentena durável, nenhuma alteração real |
| G5 | UX opt-in com projeções e comandos host; só após gate SEC | aprovação visual, testes mobile e reversão; autorização UX3B4 explícita |
| G6 | Integração de laboratório ponta a ponta, PWA/Android e livro fictício | zero regressões críticas, rollback demonstrado, relatório reproduzível |
| G7 | Planejamento eventual de ambiente descartável autorizado / migração | Hub aprova separadamente infraestrutura, custos, identidade, RLS, backup e cutover; não autoriza produção por consequência |

Ordem G2–G4 pode ter estudos paralelos, mas integração de efeitos e distribuição depende da identidade G1; G5 depende G3; G6 exige todos anteriores. Não denominar build pública 0.20 até gates. A futura autorização ARQ01B deve escolher escopo restrito de laboratório, não merge integral.

## 12. Custos, operação e decisões do Hub

Sem recurso adicional adotado. Reutilizar JS/PWA, WebCrypto, armazenamento e testes existentes, Node, PostgreSQL descartável. Nenhum serviço de origem escolhido. Hospedagem privada para pacotes, autenticação, chaves, storage/egress, logs, backups, CI/Android e manutenção podem gerar custo; gratuito não é garantido. Dimensionar por leitores × recursos liberados × bytes × cache misses, volume de logs/receipts e chamadas Spotify; conferir quotas e termos atuais somente antes de decisão de infraestrutura. Não introduzir dependência paga, conta, contrato ou custo agora. Manutenção: inventário de rotas e writers, versão de contratos, política de retenção sem perda de pending, rotação de chaves e revogação, revisão de direitos de arte, CI com testes negativos e atualização de handoffs. Definir responsáveis e procedimentos de incidente; backups e recuperação testados periodicamente.

| Pode aproveitar agora em planejamento/ensaio futuro autorizado | Exige correção antes de integração | Depende de aprovação posterior |
|---|---|---|
| Registro, motor puro, HSPersistence, adaptadores/validadores, casos de teste, contratos do SQL de laboratório, overlay somente leitura como referência | Identidade, bridge recibo/CAS, lock e escritores legados, tombstone/cancel, entrega autorizada, caches, Spotify, projeções | Aprovação do handoff SEC02B3, política offline e chaves, infraestrutura, UX3B4, curadoria/Legion, migração/cutover e qualquer escrita real |

## 13. Evidências e limites

Fontes Git consultadas por ref fixado: comparações main→D4A/UX/B2/B3 e D4A→UX→B2→B3; handoffs HERESY_SCORE_M02B2_HANDOFF.md, M02C, M02D2B, M02D3C, M02D4A (raiz em D4A); docs/HERESY_SCORE_SEC02B2_HANDOFF.md em B2 e docs/HERESY_SCORE_UX3B3_HANDOFF.md em UX. Inspeção estática de book-registry, reading-engine, reading-recovery, local-persistence, sync-conflict-recovery, consolidated-sync, supabase-sync-foundation, index, contract.sql, origin.js/public/app.js B3, adapter.js/bridge.js UX, sw.js e CI main; inspeção direcionada por símbolos, não auditoria exaustiva de toda função ou grafo. URLs de reprodução:
- https://github.com/TitioChubaca/heresy-score/compare/39957fed7b6e1c581ec99cd89dc1fc5c4f74220a...f7705a07bea725c33f5a0da0400c73b5f482c006
- https://github.com/TitioChubaca/heresy-score/compare/f7705a07bea725c33f5a0da0400c73b5f482c006...8bf929eb302a024fc4fc870a9cd8490216fd344d
- https://github.com/TitioChubaca/heresy-score/tree/8ee3cf3714fbf923a3e509da888d30561b765baa/prototypes/sec02b2
- https://github.com/TitioChubaca/heresy-score/tree/546f9588c8ece74c517e4f5306f999b2a97f0627/prototypes/sec02b3
- https://github.com/TitioChubaca/heresy-score/tree/8bf929eb302a024fc4fc870a9cd8490216fd344d/prototypes/ux3b3

Sem execução de testes, merge trial, auditoria semântica de assets protegidos, validação de produção ou garantia de ausência de todos os ciclos. Contagens de testes são dos respectivos handoffs. Nenhum acesso a registros reais. Nomes de contratos, fases, branch e escolha de base documental são decisões propostas nesta análise. CI main inspecionado: push somente main e pull_request; nenhum PR ou workflow disparado manualmente. Configuração de Pages não auditada nesta etapa. Não copiar código de laboratório ou payloads protegidos para o handoff. 

**Conclusão:** ARQ01A documental pronta para revisão do Hub; integração operacional bloqueada. Aprovar arquitetura não aprova SEC02B3, ARQ01B, UX3B4, migração, merge ou deploy.

## 14. Adendo de fechamento — atualização SEC02B3 durante ARQ01A

Na verificação final das refs, main, M02D4A, SEC02B2 e UX3B3 permaneceram nos SHAs indicados. A ref SEC02B3 avançou para 5094776c7988b4c35e81427cdeb6299e2e6df4c8, cujo handoff documental foi lido diretamente. O recorte de código inicialmente solicitado 546f958 permanece referência provisória da inspeção estática deste ARQ; não confundir com código final de laboratório. O handoff informa 1b70fd946c904faec6188b6a3c9fd77691ea353d como código efetivamente validado, após correções de recursos versionados do SW. Não houve nova execução nem inspeção completa do diff final nesta revisão.

Evidência reportada no novo handoff: em 546f958, Node 2/2 e falha browser de lab.shell==2; após correções, execução final Node 2/2 e browser exit 0 em 11,27 s, três grupos PASS. Inclui rotação de signer, reinício offline, relógio regressivo, reconciliação/replay online, multiaba, logout com setItem falhando e removeItem disponível, corrupção, certificado adulterado, pacote truncado/expirado, versão editorial incompatível e rollback offline do shell com música autorizada preservada. A evidência de rollback é de shells distinguíveis com mesmo núcleo, não de versões completas funcionalmente distintas. SEC B1/B2 browser, M02 e Android não reexecutados nessa rodada.

Consequência arquitetural: G3 pode reaproveitar esses testes e política proposta; A06/A07 permanecem abertos. Ainda faltam persistência/reinício da origem com mesma raiz, revogação por dispositivo, rotação de credencial e signer comprometido, replay offline, falha total do armazenamento, esquema/manifesto assinado, streaming e MIME, XSS, TLS, CSRF/CORS, rate limit, identidade real compatível com recuperação e integração com diário único. Não aprovar produção, SEC02C ou UX3B4 pelo mero encerramento documental. Gate G0 passa de “aguardar handoff” para “revisar handoff e aprovar explicitamente”; nenhuma autorização inferida.

Fonte: https://github.com/TitioChubaca/heresy-score/blob/5094776c7988b4c35e81427cdeb6299e2e6df4c8/docs/HERESY_SCORE_SEC02B3_HANDOFF.md

Verificação do commit documental inicial ae67c830ea6c9fafa51c5b6c46e5054bac301c18: comparação com main mostrou exatamente um arquivo adicionado, sem deleções, e consulta de workflow runs de push retornou lista vazia. O adendo é nova alteração exclusivamente no mesmo Markdown. Nenhuma branch de desenvolvimento modificada por ARQ01A.
