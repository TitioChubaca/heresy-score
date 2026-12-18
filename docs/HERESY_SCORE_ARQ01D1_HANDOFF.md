# Heresy Score — ARQ01D1 | Compatibilidade do legado e preparação da homologação v0.20

Data: 2026-12-17. Branch: arq01d1/legacy-compatibility.
Base C4: 5339b03c9b1eb26c0ab3c5194abbe7f6534f6321; código C4: 850e0b961c54791c26ef116fff29ff53c9b90060.
Código D1 funcional: 38235646e41d2487e278ee33ec99d3256c4d6faf; revisão final validada: cd8f7412d6e17f5b253a93f92c49988cbcde1bea.
Legado auditado por git show, main 0.19.1: 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a.
Escopo: repositório, código, fixtures sintéticas, PG local e navegador descartável. Sem leitura de contas, backups, dados pessoais, curadoria, Supabase/Spotify reais, migração, merge, deploy, custo ou alteração da main.

## 1. Método e conclusão principal

[ARQ01D1_LEGACY_INVENTORY.json](ARQ01D1_LEGACY_INVENTORY.json): 52 arquivos do commit legado (index, scripts, raiz JS inclusive patch-v0102.js e sw.js, módulos data de primeiro nível, manifesto e schema), hashes SHA256 e índice lexical de acessos a state, armazenamento e funções de efeito com linhas. Gerado por tools/arq01d1/inventory.js; sem copiar valores, textos, imagens ou associações reais. A revisão manual abaixo complementa aliases, propriedades calculadas, handlers e dependências que o índice lexical não consegue detectar. Não é prova de cobertura dinâmica de todo navegador nem de formatos eventualmente existentes fora do repositório.

Há três fontes diferentes:
- Estado local na chave localStorage heresy-score-v01. Schema 4 produzido por HSBooks.migrate/persistActive; aceita legado v3 e aliases anteriores. Um único estado compartilhado na origem, sem partição por owner. Contém configurações e credenciais, **não deve ser exportado integralmente em arquivo comum**.
- Backup real exportado por scripts/book-backup.js: {schemaVersion, exportVersion:"reading-backup-v2", exportedAt, books}. Sem owner/ReaderId, activeBookSlug, done/active top-level, spotify global, cloud, journals ou recibos. Export remove spotifyAuditSnapshot, spotify, token de cada livro; não é sanitização recursiva de todos campos arbitrários. A restauração antiga adiciona apenas done ausente, marca cloudSynced=false/restoredFromBackup=true, não aplica sessões/ratings/pendingReopens, não verifica identidade e não protege todos conflitos com sessão ou record suspenso. Mutação em memória anterior a save pode sobreviver a uma falha; não confundir com restore atômico C4.
- Banco legado public.reading_logs: owner_hash, book_slug, chapter, id, minutes, length, intensity, opening, peak, notes, started_at, finished_at, app_version, payload JSONB, created_at, updated_at; unicidade owner/book/chapter. Não tem revisão CAS, operationId, receipt, tombstone nem diário de conflito. Não prova ausência de operação incerta.
C4 aceita envelope version:2/owner/reading/journal/music e fontes raw v3/v4 com três JSONs, owner sintético e protocolo2, não o backup real nem estado local integral. D1 comprova a incompatibilidade e adiciona diagnóstico somente leitura; não cria um conversor que fabrica diários vazios ou equivalências. Nenhuma fonte autorizada para ativação operacional nesta etapa.

## 2. Inventário de campos e comportamento — comparação com v0.20

Legenda: P = preservado pelo contrato de projeção quando válido; R = precisa revisão/reconciliação; A = preservar em arquivo protegido separado, não interpretar como autorização ou incluir no shell; X = excluir de migração pública, reautenticar ou recomputar após autorização. Os grupos abaixo cobrem os campos observados no código fixado, incluindo dependências externas e estruturas calculadas; dados arbitrários de payload/JSONB e chaves de terceiros permanecem desconhecidos até homologação. Não ler valores reais.

| Estrutura | Campos e semântica | Situação |
|---|---|---|
| raiz | schemaVersion (3/4), activeBookSlug, books, done, active; aliases sincronizados por persistActive, cópias na troca | P para equivalência; R divergência, livro ausente ou v3 ambíguo |
| books[slug] | slug, title, chapterCount, status; rating {value,max,unit,source}; done, active, pendingReopens, recentFinishSnapshot | P, sem fabricar status/avaliação; R para metadata incompatível |
| done[index] | minutes (null para não medido), scorePlannedMinutes (planejado, não tempo lido), readingType, length, intensity, opening, peak, notes, startedAt, finishedAt | P; D1 corrige scorePlannedMinutes |
| feedback | ending, ambience, transitions (inseridos por feedback-direction.js, saveFeedback percorre .seg), feedbackIssues (quando presente), trackFeedback [{uri,title,artist,verdict,elapsedMs,markedAt}] | P; D1 corrige 3 avaliações adicionais |
| sceneMarkers | [{kind,elapsedMs,track:{uri,title,artist} ou null,at}]; opcionais type,markedAt,atMs,createdAt já aceitos pelo contrato | P |
| musicTelemetry | source, readDurationMs, auditedScoreDurationMs, estimatedUnusedMs, estimatedRemainingTracks, lastObservedTrack, lastSpotifyProgress, sceneAccuracyVerified | P como telemetria passiva, não prova de qualidade/editorial |
| done sync metadata | cloudSynced, cloudSyncedAt, restoredFromBackup | P como evidência histórica; R para autorização/receipt |
| active | chapter, startedAt/resumedAt/elapsedMs/pausedAt em ms, paused, currentTrack {uri,title,artist}, trackFeedback, sceneMarkers, lastSpotifyProgress {uri,positionMs,capturedAt,playlistId}, musicOffsetMs, resumeFromSavedPoint | P para valores; R contexto musical e retomada |
| active last restore | musicRestoredAt ISO, musicRestoredTrack índice zero-based, musicRestoredPositionMs não negativo | P após D1; diagnóstico, não comando |
| recovery | pendingReopens[index] {record,reopenedAt}; recentFinishSnapshot {chapter,book,active,elapsedMs,closedAt}; latestDone/reopen | P; R remoto, nunca ressuscitar conclusão |
| root UI | view, archiveFilter, showAllChapters | A; preferências futuras, não reading record |
| root playlistUrl | ponteiro/link antigo global (pode pertencer a outro livro) | A/R; jamais deduzir playlistKey por esse campo |
| cloud | url, anonKey, token, enabled, userDisabled, lastSync, lastError | X credenciais/endpoint/error (pode conter informação sensível); A estado/metadados; R reautenticar e reconciliar |
| spotify | clientId, accessToken, refreshToken, expiresAt; deviceId, deviceName, deviceActive, lastDeviceError | X tokens/config/error, A device como observação privada; não reutilizar conta/device automaticamente |
| spotify current | playlistId, playlistUrl (ponteiros limpos na troca de livro) | A/R; não prova associação |
| spotify.playlists[bookSlug:index] | id,url,durationMs,trackCount,finalCueIndex,scoreSignature,preflightComplete,verifiedAt,verifiedSequence,sourceVerifiedBy,lastCorrection,editorialStatus,connectedFromUserFolder,editorialFit | A/R; C4 só MockPlaylist id, metadata real não compatível |
| editorialFit | source,uris,removedIndexes,addedCues [{title,role,afterIndex}],plannedMs,targetMs,mode,anchorLoss | A/R, ordem e decisões editoriais sensíveis |
| spotify.trackCache | chave normalizada title/artist -> URI string (index), ou {uri,durationMs,title,artist} (patch-v0102) | A/R; cache não confirma gravação nem ordem |
| spotify.chapterRuntime[index] | durationMs,targetMs,trackCount,finalCueIndex,auditTracks [{position,title,seconds}],auditTargetMs,auditOrderMatches,verified,verifiedAt,status,sourceSignature,autoFitResult,editorialStatus,missingTracks,partial | A/R; não portar verified como nova autorização |
| spotify.scoreDurations[index] | duração numérica | A/R |
| spotify.auditResults[index] | status,at,message | A/R; falhas não equivalem a ausência de efeito |
| books[slug].spotifyAuditSnapshot | cópia das três últimas estruturas por livro; persistActive/switchBook captura/restaura o ativo | A/R; omitido no backup real, C4 rejeita nonempty não mapeado |
| localStorage OAuth | heresy-spotify-verifier, heresy-spotify-state | X; nunca migrar sessão OAuth |
| arte local | IndexedDB hs-private-portraits v1, store images, chaves de personagem/referência; {file Blob,artist,source?,sourceKind?,sourceProfile?}; hs-crop:<key> [x,y,z], hs-crop-fit:<key> contain/cover | A/R; fora do backup de leitura e do shell, direitos e acesso privados |
| SW | cache heresy-score-v0191, scope/start_url "./", patches de navegação e assets JS/JSON/imagens; cache legacy pode conter material protegido | X não compartilhar cache/origem com C4; manter leitor antigo intocado até freeze autorizado |

Registro IV 17 índices, V 25 índices, VI 25 índices; VI index1=prelude, index2..24=chapter-1..23, index25=aftermath. IDs e playlistKeys exatos definidos pelo registry C4, não renumerar. As 67 chaves são bookSlug:sequenceIndex, não uma afirmação de que há 67 playlists reais ou 67 conclusões. D1 compara o conjunto integral com manifesto C4. O formato legado admite dados criados fora do app, minutos nulos e rating/status preexistentes; não transformar status hardcoded em leitura confirmada. O migrador legado injeta defaults históricos e uma avaliação preexistente: distribuição C4 já neutraliza esses defaults, D1 não copia valores. O patch-v0102 possui escritor de epílogo sem duração medida, book-switch contém correção localizada de registro artificial antigo e wrapper do pull. Esses comportamentos não podem ser generalizados para apagar/sintetizar histórico durante migração; relatório deve identificar e exigir revisão do registro correspondente, não reproduzir a alteração automaticamente.

## 3. Reduções concretas de risco no repositório

- scripts/sync-conflict-recovery.js: adiciona ending/ambience/transitions como texto e scorePlannedMinutes como número não negativo. Continua rejeitando campos desconhecidos e tipos inválidos; não muda CAS, timeouts ou regras de confirmação.
- tests/labs/m02d4a/arq01b2-backup.js: inclui os 4 campos de record; preserva musicRestoredAt, musicRestoredTrack, musicRestoredPositionMs em sessão e snapshot com validação de timestamp e inteiro não negativo. Não transforma observação em comando.
- scripts/reading-engine.js: mantém 4 campos no fluxo de conclusão após reabertura se ausentes na nova leitura; reutiliza o engine.
- tools/arq01d1/legacy-audit.js: diagnóstico offline somente leitura para estado completo e backup real. Limite de tamanho/profundidade, bloqueio chaves perigosas, schema, estrutura do envelope, owner verificável, destino, metadata, unidades e aliases; comparação C4 de todos campos da parte de leitura, inclusive desconhecido vazio; sinaliza metadados musicais diferidos e campos desconhecidos, chave de playlist fora do registry. Retorna apenas classificação/caminhos/unidades neutras e blockers, não snapshot nem credenciais, não escreve localStorage nem ativa/mescla. ownerHash é contrato SHA256 de código; proof descriptor é entrada confiável do futuro servidor, NÃO prova de autenticação realizada pelo JS ou pelo usuário. Compara raw core à projeção sem normalizar a entrada primeiro; para backup sem seleção usa contexto de projeção apenas para comparação, jamais como seleção recuperada. Diários vazios empregados na chamada de projeção não são retornados e NÃO representam o estado remoto. Sempre activationAllowed:false. Unknowns em estruturas que não foram integralmente mapeadas bloqueiam; o índice e análise não validam todo valor de metadata Spotify, estes campos são sempre diferidos. Não é novo mecanismo de importação.
- tools/arq01d1/legacy.test.js: executa por git show o finish e saveFeedback de main, HSBooks.persistActive e callback de exportação real book-backup em VM/DOM stub, com dados fictícios. Wrappers de marcador/snapshot são representados com mesma forma de código, não toda UI histórica executada. Fixture de epílogo derivada do campo observado no patch-v0102 sem valores históricos reais. 66 registros, uma sessão ativa, 67 relações fictícias, metadata rica, 2.238 folhas core preservadas no estado v4 e no backup real. v3 rico equivalente também preservado, v3 incompleto bloqueado. C4 direto recusa ambos formatos e não fabrica operação. Testes de owner incorreto, destino ocupado, aliases divergentes, campo desconhecido vazio, metadata musical desconhecida, posição inválida, unit/playlist inválida e reabertura bloqueiam. Fonte permanece intacta. Não equiparar 2.238 campos fictícios a todos dados pessoais.
- Teste executa cloudPushChapter e cloudPullLogs reais com transporte sintético controlado: gravação simulada antes de perda de resposta -> cloudSynced=false apesar de efeito; pull divergente preserva valor local e marca true sem receipt. Sem chamadas externas.
- tests/labs/m02d4a/arq01b1-integration.js: estende grupo de receipt adulterado para verificar mesmo opId com intent.payload divergente, journal inalterado, depois readback correto, contagem de pushes sem replay.
- tests/labs/m02d4a/arq01c4-browser.py: após rollback 2->1, tenta shape REST legado (404), protocolo1 (403) e cross-reader (403), mesmo cookie sintético e histórico intacto. Não muda runtime ou SW; é prova de bloqueio no gateway local, não da infraestrutura publicada.
- C4 builder preservado, D1 audit manifesto atualizado. Nada publicado na main.

## 4. Identidade e sincronização — por que a homologação é necessária

index.html gera token local cloud.token por crypto.randomUUID ou base64url de 24 bytes; código de recuperação é o próprio segredo de acesso, não código one-time ou login autenticado. Importação só exige comprimento >=12, substitui token, habilita cloud e faz pull mantendo estado local; potencial mistura de owners, não prova de origem dos logs. SHA256 UTF-8 do token é owner_hash. cloudRequest envia apikey, x-sync-token, eventualmente Authorization Bearer da chave anon. schema.sql calcula digest do header e RLS de anon compara owner_hash, permite SELECT/INSERT/UPDATE, revoga DELETE. Esse é o DDL versionado, não verificado no servidor; papel anon/chave pública não prova Auth; token histórico não deve ser exibido/logado/copied no chat. Owner hash não é segredo de posse e não autoriza acesso sozinho.

Vínculo futuro: sessão Auth verificada por servidor (subject estável e session_id válido), prova de posse do token histórico exclusivamente por canal HTTPS e processamento seguro no servidor, hash comparado com owner existente autorizado, binding único transacional ReaderId UUID -> owner_hash imutável -> subject autorizado. Comprovar que arquivos têm provenance/owner e não misturam registros de instalação anterior; um código de recuperação válido não comprova que o backup não vinculado pertence a esse owner. Separar recuperação nova (segredo hash, rotation/revocation, MFA/rate-limit/audit/replay protection) do código antigo; revogar o antigo writer após freeze. Não remapear receipt IDs e não preencher histórico com novos opIds para simular commits que nunca existiram. Caso owner sem posse comprovada ou perdido, parar; não usar e-mail/nome como prova.

Rotas/caminhos a desativar no futuro cutover:
| Origem | Efeito legado | Bloqueio necessário |
|---|---|---|
| index.html cloudPushChapter (138), syncAll (167), cloudConnect (210), load (393), feedback e botões de sync (106/111/390) | POST /rest/v1/reading_logs?on_conflict=owner_hash,book_slug,chapter, Prefer merge-duplicates,return=minimal; connect e startup push antes de pull | revogar INSERT/UPDATE para anon/legacy, políticas e grants, negar old API, bloquear sem depender de UI/SW |
| cloudPullLogs (181), recovery import (391), cloudConnect/load | GET /rest/v1/reading_logs por hash/book, merge local/remote sem revisão; pode marcar divergente como synced | só leitura autenticada/paginada/snapshot autorizada; não merge automático |
| book-backup.js, book-state.js, reading-recovery.js, scene-transition-markers.js, patch-v0102, book-switch.js, index handlers | save local, import, finish/reopen/cancel/markers/feedback, fallback/record artificial | não carregar na nova origem, congelar cliente antigo, preservar fonte |
| Spotify API legado e wrappers | /me/playlists POST, /playlists/{id}/items PUT, /playlists/{id} PUT (metadata), /me/player/play,pause PUT, next,previous POST, preflight/batch/read-ahead/restore | novo runtime não chama; revogar/retirar capacidade write do cliente antigo após aprovação, não autorizar automaticamente |
| SW velho scope './', cache e patch | pode servir JS legado offline/online e ressuscitar writer/asset antigo | origem isolada de homologação, não servir repo inteiro nem substituir SW de produção, bloquear escrita server-side antes de qualquer cutover |

A autorização de D1 permite testes apenas locais. PG local e bridge B1/C4 demonstram CAS atômico, revisão decimal bigint, duplicate opId/idempotência exata, intent divergente negado, receipt adulterado rejeitado, RLS/identidade sintéticas, concorrência e recuperação sem reenvio. **Não comprovam** que o deploy Supabase atual tem o schema do repo, grants/RLS efetivos, configurações de PostgREST/exposed schemas, role privileges, JWT/session enforcement, isolamento owner/ReaderId, revogação ou bloqueio de REST real. Não consultar projeto real.

## 5. Distribuição privada e Spotify: especificação, não integração

Build C4 + correções D1: allowlist 2 gerações, 9 assets por cache, SW separado; origem de build não deve ser o repositório público completo. [ARQ01D1_BUILD_AUDIT.json](ARQ01D1_BUILD_AUDIT.json) usa mesma JWK pública ilustrativa da C4, hashes das fontes e assets; compare 67 objetos do manifesto C4 exatamente. Nenhuma chave privada, fixture credential, hooks window.arq, rotas de controle, código legacy de sync/storage, dados editoriais futuros ou imagem narrativa incluída. Audita nomes/hash/JS/PNG metadados e marcadores conhecidos, não promete ausência universal de segredos codificados. A origem da versão antiga serve assets narrativos no precache; não é possível revogar retrospectivamente bytes já obtidos por antigo cliente. Usar origem separada, worker/cache próprios e servidor allowlist, nunca copiar cache legacy. Root provisionado em release verificável e assinada, signer rotativo, pacote privado por {stableReaderId,owner,epoch,editorialVersion,bookSlug,unitId,index,kind,shellBuild}, assinatura/hash/validade e acesso no servidor; autorização narrativa por prefixo de registros verificados com receipt, não flag local nem status. Música próxima independente; não disponibilizar arquivo global com índice de futuras unidades nem pacote futuro em HTML, manifest, thumbnail, SW/cache, source map ou logs. Em offline, expiração/reconciliação limita revogação; sem promessa de DRM. Arte privada separada por identidade, créditos, direitos e permissão, não migrar Blob nem citar nomes/valores neste ensaio. Revisão editorial sem spoilers e auditoria da origem de distribuição antes de uso.

Spotify: legado usa PKCE + tokens em local state, scopes playlist-read-private, playlist-modify-private, user-read-playback-state, user-modify-playback-state. D1 não pede nem usa scopes. Em futura homologação começar com leitura estritamente necessária, confirmar documentação/escopos vigentes no momento; nenhuma permissão de criação/edição/playback para primeiro gate. Mapear cada uma das 67 playlistKeys pelo registro legacy privado e confirmação autenticada: conta proprietária, id da playlist, vínculo explícito com unidade, status de acesso/visibilidade, snapshot/version e sequência completa de URIs de gravações (incluindo duplicatas e versões/remaster/relável), duração real em ms por item e total, ordem, índice zero-based e finalCueIndex, pontos de entrada/offset/restauração, mercados/disponibilidade e limites do catálogo. Comparar com curadoria privada autorizada, sourceSignature, plano editorial, reservas/cortes e verifiedSequence preservados; revisão de duração planejada vs tempo medido, title/artist não bastam, posição de pasta não verificável pela API do legado. Não assumir equivalência se URI/ordem/tempo mudaram; sem recriação, rename, replace ou alteração de ordem por falta de confirmação. Em erro/timeout histórico não há durable intent; readback e revisão, não replay. Separar conta Spotify de ReaderId, credenciais novas fora de backup/shell; futuro coordenador durável guarda intent e confirma por observação, operações sem idempotência inerente não são repetidas. C4 não executa música; leitura segue independente. Legado pode bloquear begin quando falha Spotify, C3/C4 demonstram independência, UX futuro precisa distinguir leitura sem trilha de trilha verificada. Sem alterar Legion ou livros/curadoria.

## 6. Próximo gate mínimo, somente mediante aprovação do Hub

**Primeiro gate autenticado não deve usar dados pessoais nem a main.** Um ambiente de homologação realmente isolado (projeto/branch Supabase de teste explicitamente nomeado, verificar disponibilidade sem custo), duas identidades Auth descartáveis e um owner legado fictício com token sintético; uma unidade fictícia neutra, um registro CAS e receipt. Autorizar criação de usuários/teste e schema/policies somente no ambiente de ensaio, nenhum service_role no browser, credenciais somente em secret manager/sessão, não enviar ao chat. Verificar Auth real e mapping transacional, prova de código histórico, recuperação/revogação, POST/PATCH legado negado inclusive após rollback, RLS SELECT/INSERT/UPDATE e receipt cross-owner negados, revision incorreta/repetição/opId divergente, commit+receipt atômicos e consulta após timeout. Inspecionar grants/policies/exposed schema no alvo autorizado antes e depois, revisar definer com search_path e role limitada sem bypass indevido, verificar que autorização não depende de user_metadata, sessão expirável/revogada e proteção CSRF/HTTPS. Sem integração de Spotify ou pacote narrativo no primeiro gate; um pacote canário fictício assinado pode ser fase separada. Critério de parada: ambiente ambíguo, custo, permissão excessiva, efeito em outro owner, falta de receipt, old writer aceito, divergência, vazamento ou revogação falha. Desfazer apenas recursos próprios de homologação após evidência, se autorizado. Não iniciar este gate automaticamente.

**Depois**, somente autorização separada: prova do owner histórico real sem expor segredo, snapshot protegido read-only do schema/contagens/formatos (sem dados no chat), backup separado de leitura + metadata musical + arte local com manifesto e hashes, freeze aprovado dos clientes antigos e confirmação de nenhuma escrita pendente; comparar registros locais e remotos, resolver divergências por unidade com revisão humana. Status a estabelecer: local-only comprovado, remote-only comprovado, iguais reconciliados, divergentes, suspended/reopened, unknown; importar histórico por transação de baseline específica e auditada, não forjar receipts do legado nem converter flag em prefixo autorizado. Reconciliar ou bloquear unknown, decidir explicitamente associação da metadata ausente, nunca sobrescrever destino ocupado. Prévia C4/D1 não basta para autorizar restore. Spotify read-only em aprovação própria (conta e escopo mínimo, nenhuma ação write), comparar IDs/ordem/URI/duração/cues. UX3B4/Android/standalone/offline, origem editorial real e release assinada em gates posteriores. Só após Go específico do Hub ativação gradual, rollback para shell seguro e não para política legacy. Nenhum custo previsto/autorizado; se ambiente isolado gratuito indisponível, solicitar orçamento e interromper.

P0 ainda elimináveis somente no repo: mapa de conversão explicitamente versionado dos campos diferidos/metadata musical privada, sanitização recursiva e validação de schema/aliases/destino/proveniência, regras para import baseline e conflito sem inventar receipts; revisar assinatura/provenance de release e contrato SQL/HTTP final. D1 escolhe não implementar um conversor operacional sem prova do formato/owner/linhas reais. Próxima redução significativa de risco é o gate autenticado mínimo acima, não novo mock. P0 dependentes de infraestrutura: identidade/recuperação, prova de posse, RLS/Auth/grants efetivos, bloqueio cliente antigo, reconciliação verdadeira, entrega editorial privada. P1: UX3B4, Android/standalone padrão/offline completo, lifecycle R3 residual, UI de revisão e recuperação. P2: equivalência Spotify e direitos/curadoria, rollback operacional final. Não confundir preparação documental com integração validada.

## 7. Reprodução

Windows, Edge/Playwright/Python; Node 22.22.0 e 24.19.0, PG 17.12 portátil verificado SHA256 a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08. Clone isolado com objeto git da main fixada (fetch de código apenas), perfil descartável e bridge loopback. Sem dados reais.
```powershell
git checkout --detach cd8f7412d6e17f5b253a93f92c49988cbcde1bea
git cat-file -t 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a
node tools/arq01d1/inventory.js <arquivo-inventario.json>
node --test --test-reporter=tap tools/arq01d1/legacy.test.js tools/arq01c4/contracts.test.js
$files=Get-ChildItem tests/m0*.js | Where-Object {$_.Name -notmatch 'browser|postgres'} | ForEach-Object {$_.FullName}
node --test --test-reporter=tap $files
$env:HS_PG_BIN='<PG local verificado>'
$env:HS_R1_PASSIVE='1'; $env:HS_R2_CHAIN_ARM='B'
foreach($s in @('B1','B2','B3','C1','C2','C4')){Set-Item -Path ('Env:HS_ARQ01'+$s) -Value '1'}
node tests/m02d4a-postgres-contract.js
node tests/m01c-browser-backup.js
node tests/m02d3c-browser-sync.js
# Build ilustrativo: extrair rootTrustPublicJwk do manifesto C4, sem chave privada.
node tools/arq01c4/build.js <novo-dir> <public-jwk.json>
```

## 8. Evidências e resultados finais

Código funcional 38235646e41d2487e278ee33ec99d3256c4d6faf. Commit de teste final cd8f7412d6e17f5b253a93f92c49988cbcde1bea altera somente arq01c4-browser.py para distinguir ausência de cookie após reinício de negação autenticada. Todos bytes do build e módulos de domínio permanecem os mesmos. A revisão final é a referência para reprodução.

| Suíte | Node22 | Node24 |
|---|---|---|
| D1 compatibilidade + C4 contratos | 6+5/11 PASS | 6+5/11 PASS |
| M01/M02 unitários | 115/115 | 115/115 |
| PG local | 12/12 | 12/12 |
| B1 HTTP/CAS/PG, receipt divergente | 16/16 | 16/16 |
| B2 Node/PG + browser | 4+4 grupos PASS | 4+4 grupos PASS |
| B3 Node/PG + browser | 2+3 grupos PASS | 2+3 grupos PASS |
| C1 | 3 grupos + servidor PASS | 3 grupos + servidor PASS |
| C2 VM/browser | 2 grupos browser PASS, VM | 2 grupos browser PASS, VM |
| C4 primeira cadeia | EXIT1 (novo teste rollback) | EXIT1 (mesma assertion) |
| C4 final direcionada cd8f741 | EXIT0, PG12/12 | EXIT0, PG12/12 |
| M01C backup browser | 6/6 | 6/6 |
| M02D3C sync browser | 2/2 | 2/2 |
| Build e auditoria | PASS | PASS |

PID29180 cadeia original serial 362,29s, logs d1-final-node22.log/d1-final-node24.log, ambos LAB EXIT1 por assertion de cross-reader após restart offline; contratos/unit/backup/sync e B1/B2/B3/C1/C2 passaram. O status real da resposta não foi registrado nas primeiras falhas; não afirmar causa até ensaio instrumental. PID24240 cadeia C4 final serial 108,71s, logs d1-rollback-node22.log/d1-rollback-node24.log, **HTTP401 antes de restabelecer a credencial** nos dois ambientes, comprovando ausência de sessão utilizável após reinício; após cookie sintético B injetado somente pelo harness e grant200, REST legado 404, protocolo1 403 e tentativa cruzada 403, perfil inalterado, uma única linha/receipt/push. Nenhuma alteração de regra ou timeout; a assertion autenticada continua exata. C4 final EXIT0 nos dois Nodes. Não reclassificar as primeiras cadeias como verdes; somente o teste corrigido foi reexecutado, demais fontes inalteradas. Teste B1 valida receipt com intent.payload adulterado no mesmo opId e pending preservado, readback correto sem novo push. Node24/22 todos os contratos e leitura/backup/sync aprovados. Build audit independente PID13212: IDs e playlistKeys iguais a C4, markers de storage/transport/hooks/legacy/editorial ausentes; 18 hashes por update nos testes C4. Nenhuma nova falha de lifecycle observada, não abrir R4. C2 instalação/desinstalação passa, standalone launch False apesar de target True, C4 install/uninstall passa sem launch. SEC/UX históricos, 19 scripts de CI, C3 separado, Android físico, nova prova standalone, Supabase/Spotify reais e migração operacional não executados nesta etapa; não contabilizar resultados anteriores como novos. Não reexecutar indefinidamente mocks. Logs normalizados em ARQ01D1_EVIDENCE.jsonl; índice de fonte e manifesto de build separados.

Limite adicional do diagnóstico: JSON.parse não prova unicidade de chaves JSON de arquivo bruto; uma futura importação operacional precisa rejeitar duplicatas antes de parse, validar tipos/limites completos inclusive metadados diferidos e proteger relatórios de caminhos arbitrários (chaves de cache podem conter títulos privados). D1 não abre fonte real nem devolve valores. Prova de compatibilidade de projeção não equivale a validação de backup inteiro, import baseline ou autenticação. Nenhuma transição para CAS/RLS real foi executada.

## 9. Go/No-Go e decisão ao Hub

| Gate | Parecer |
|---|---|
| D1 auditoria e correções experimentais | GO restrito; compatibilidade core demonstrada em fixtures derivadas do código |
| Migração integral | NO-GO; estado completo/backup legado não são envelope C4 e dependem de provenance, metadata e reconciliação |
| Candidata técnica PWA | PARCIAL; risco residual R3, standalone padrão e Android |
| Candidata operacional | NO-GO |
| Publicação 0.20 | NO-GO |

Encerrar D1. Solicitar autorização específica apenas para o gate autenticado isolado da seção 6 (duas identidades fictícias, nenhuma conta/dado pessoal, sem Spotify e sem custo). Não iniciar D2, UX3B4, migração, deploy ou publicação automaticamente. Main e C4 intocadas. Sem alteração de curadoria ou dados pessoais. As correções nos módulos são exclusivamente na branch isolada; nenhuma mudança ao app publicado.
