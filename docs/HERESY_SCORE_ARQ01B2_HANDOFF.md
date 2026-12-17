# Heresy Score — ARQ01B2 | Integração narrativa e visual experimental

Data: 2026-12-17
Branch: arq01b2/narrative-visual-lab
Base: 1608ab6569e268d1da45f41a2928554503f1f9a4 (ARQ01B1)
Status: laboratório exclusivamente sintético; não é candidata operacional ou release 0.20.

## Escopo e procedência

Referências: ARQ01A bfd518d; ARQ01B1 1608ab6; SEC02B3 código 1b70fd9/handoff 5094776; UX3B3 8bf929e. Clone isolado e worktrees destacadas para regressões originais; nenhum merge, cherry-pick, deploy ou mudança de runtime. Não houve acesso a Spotify, Supabase, credenciais ou registros de leitores reais; PostgreSQL 17.12 portátil verificado por SHA256 a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08 em cluster descartável. Node v24.19.0, Python 3.15.0, Edge/Playwright instalados. Nenhuma dependência adquirida, instalação permanente ou custo adicional.

| Componente | Procedência e responsabilidade |
|---|---|
| HSBookRegistry, HSBooks, HSPersistence, HSReadingEngine | Herdados de M02/ARQ01B1; únicas transições locais e registro 67 unidades. Sem mudança. |
| HSConsolidatedSync | ARQ01B1 v2, acrescentado inspectJournal() para obter cópia validada; sem segundo coordenador. |
| arq01b1-http.js | Mesmo bridge loopback, mesma emissão de identidade e papel SQL; extensão opcional de rotas de ensaio. |
| arq01b2-authority.js | Adaptação seletiva SEC02B3: ECDSA P-256, raiz e certificado signer, lease, pacote assinado, scope/epoch, reconciliação. Nova autoridade consulta progresso confirmado pelo bridge; nenhuma PWA SEC importada. |
| arq01b2-client.js e sw.js | Shell neutro de teste, cache protegido segregado, verificação WebCrypto, seleção de identidade e geração, offline e rollback inspirados SEC02B3. |
| arq01b2-backup.js | Exportação experimental de estado e diário validado; restauração em destino vazio com replace injetado, sem credenciais ou cache de autorização. |
| arq01b2-ux-contract.js e theme-policy.js | Contratos selecionados de UX3B3 8bf929e, allowlists de arte esvaziadas; temas Archivum/Gótico/Neutro. |
| arq01b2-view.html/js/theme.css | Adaptação neutra responsiva da direção UX: Home e Biblioteca, capas tipográficas, busca, lista/capas, indicadores separados; sem comandos operacionais. Não representa aprovação artística final. |
| arq01b2-run.js e browser.py | Ensaio real HTTP/PG + Edge com perfis descartáveis; runner M02D4A opt-in HS_ARQ01B2=1. |

Os arquivos de ensaio ficam em tests/labs/m02d4a. O index.html, sw.js publicado, assets, SQL original, curadoria, playlists e scripts Spotify não foram alterados. O shell de teste exclui os scripts data/ e artes legadas. O bundle do laboratório remove apenas a seed de rating pessoal fixa preexistente em HSBooks na composição do bundle neutro; não modifica o registro original nem dados pessoais. A UI ignora status histórico presumido; não inventa histórico nem usa conclusão histórica como grant. Nenhuma obra nova adicionada.

## Contratos, escrituras e backup

A demo usa o motor por HSPersistence.transact e coordenador v2 com baseline/lock; fixture de teste invoca as operações explicitamente, não por Home/Biblioteca. Nenhum script legado de comandos é carregado no shell. O inventário ARQ01B1 permanece válido: index save()/cloudPushChapter/cloudPull/cloudRequest/seed histórico, patch-v0102, book-switch, book-backup import, reader-recovery, scene-transition-markers, feedback-direction, wrappers de Spotify, reader-ux/reader-foundation e outros aliases exigem auditoria de escritores e gate de desativação antes de runtime. Não há prova de fechamento de todos os caminhos da PWA pública; a demo tem um único coordenador e não carrega os caminhos concorrentes.

Backup experimental: whitelist de registros, sessões, marcadores, snapshots recentes, pendências de reabertura e ratings, leitura e journal v2 validado pelo próprio coordenador. Não inclui token, configuração cloud, grants, chaves, cache protegido ou credenciais Spotify; campos aninhados inválidos do journal/record bloqueiam export em vez de serem aceitos. Escopo do leitor sintético, versão de envelope e destino vazio exigidos. Validação integral antes de replace, teste de falha de commit, rejeição de leitor diferente/destino preenchido, escrita em arquivo temporário + rename no ensaio. Recarregar estado/journal do arquivo e verificar recibo remoto pelo operationId, não reenviar. Não é migration do backup v3/v4; formato original continua intacto. Não é restauração de um perfil em uso, nem prova de transação física entre duas chaves localStorage, crash do SO ou fsync. Não abrange todos metadados/auditorias de Spotify, vínculos de playlist e dados legados desconhecidos; não substituir backup operacional por este formato. Os 67 IDs e playlistKeys de registro foram revalidados na base. Resolução interativa de conflitos e cancel durante reopen incerto seguem bloqueados.

## Autoridade narrativa integrada

Identidade: token aleatório emitido pelo mesmo bridge -> owner/role SQL sintético. Origem seleciona linhas sob papel RLS de laboratório, exige recibo da mesma unidade/revisão e exclui tombstones ao calcular prefixo contíguo. A projeção de progresso local não concede autorização. Confirmado inclui unidades não contíguas, prefixo para narrativa/imagem só até sequência contígua. Música pode receber autorização da próxima unidade (preparação, não execução, nem playlist criada). A origem reconsulta epoch antes de assinar resposta atrasada; mudança de grant/revisão/version invalida concessão anterior. Chave raiz e signer efêmeros (sem integração de cofre/rotação real); certificado e envelope P-256 verificados, identidade, livro, índice, unitId, categoria, editorial, epoch e expiry. Lease de 120 s, somente laboratório. Recursos fictícios gerados na origem por canário; nenhuma narrativa real armazenada. Grant endpoint não aceita progresso arbitrário do cliente. Rota de controle exclusiva de teste protegida por segredo aleatório em memória, não disponível em bundle nem endpoint operacional; configura shell/revogação/atraso. Token permanece memória, não no cache/export/URL. Seleção de leitor fica no armazenamento local. Cache local de envelopes assinados; SW guarda só shell neutro, não intercepta rotas de conteúdo POST. Reconciliação online da lease sem token (não entrega novo conteúdo); offline permite apenas recurso previamente recebido e verificado dentro do prazo. A troca de leitor invalida geração/cache e resposta tardia; logout e eventos de armazenamento cooperativos. Expiração fecha projeção, rollback de shell não altera grant.

Limites: revogação de geração não revoga credencial sintética e novo login pode obter lease atual; não promete revogação instantânea offline. Sem persistência de raiz/estado de autoridade após reinício de servidor, rotação de signer real, identidade/dispositivos reais, TLS, auditoria XSS/CSRF/CORS, armazenamento confiável ou proteção contra relógio/storage manipulado e cópia dos bytes autorizados. High-water local não é relógio confiável. Assinatura não cifra nem apaga dados já recebidos. Reconciliação no uso de recurso/refresh; não é push de revogação. Não há garantia contra script da mesma origem, adulteração arbitrária do shell, instalação em Android ou resposta perdida na janela entre autorização e armazenamento. Nenhum teste autenticado real. O SQL de laboratório não é migration ou RLS de produção.

## UI e capturas

Home/Biblioteca recebe DTO restritivo, sem registros privados, notas, tokens, conteúdo editorial, grant bruto ou comandos. Progresso local, quantidade confirmada na origem, prefixo narrativo e autorização de preparação musical são indicadores distintos. Capas neutras deliberadamente não usam arte existente (direitos e aprovação editorial pendentes). Três temas, navegação Home/Biblioteca, busca e modo lista/capas apenas locais à view. Overlay opcional, iframe sandbox allow-scripts sem allow-same-origin, connect-src none na view; handshake origem/source/nonce, sequenciamento e fechamento em navegação/erro. A página anterior do laboratório mantém estado; não é ainda o runtime legado. Sem bridge operacional. A entrega neutra do iframe usa srcdoc com script estático permitido por hash CSP e CSS neutro carregados pelo host do mesmo cache de shell; mantém origem opaca e não necessita rede depois da instalação. Não relaxar CSP para unsafe-eval ou script unsafe-inline. As capturas demonstram cenário fictício: 2 registros locais, 1 confirmado, 1 unidade narrativa autorizada, música 2 autorizada para preparação.

| Largura | Home | Biblioteca |
|---:|---|---|
| 320 | [home](arq01b2-captures/home-320.png) | [biblioteca](arq01b2-captures/biblioteca-320.png) |
| 390 | [home](arq01b2-captures/home-390.png) | [biblioteca](arq01b2-captures/biblioteca-390.png) |
| 430 | [home](arq01b2-captures/home-430.png) | [biblioteca](arq01b2-captures/biblioteca-430.png) |
| 1440 | [home](arq01b2-captures/home-1440.png) | [biblioteca](arq01b2-captures/biblioteca-1440.png) |

Capturas do Edge real, cenário sintético, não dados da conta. Inspeção visual amostral Home 390 e Biblioteca 1440; outras larguras verificadas por assertions de DOM/overflow. Não é aprovação visual definitiva de todas telas UX3B3, nem UX3B4.

## Regressões e comandos

PowerShell no clone descartável:
```powershell
$files=Get-ChildItem tests/m0*.js | Where-Object {$_.Name -notmatch 'browser|postgres'} | ForEach-Object {$_.FullName}
node --test $files
node tests/m01c-browser-backup.js
node tests/m02d3c-browser-sync.js
$lines=Get-Content .github/workflows/ci.yml | Where-Object {$_ -match '^\s+node tests/'}
foreach($line in $lines){node (($line.Trim() -split ' ')[1])}
$env:HS_PG_BIN='<binarios PostgreSQL locais confiaveis>'
$env:HS_ARQ01B1='1'
$env:HS_ARQ01B2='1'
node tests/m02d4a-postgres-contract.js
```

Regressões SEC no worktree 1b70fd9: node --test prototypes/sec01/server.test.js prototypes/sec02a/origin.test.js; python prototypes/sec02b1/validate_browser.py, sec02b2/validate_browser.py, sec02b3/validate_browser.py. UX em 8bf929e: python prototypes/ux3b3/validate_browser.py. Nenhum merge entre essas branches.

Base ARQ01B1: 115 Node + 6 Edge backup + 2 Edge sync + 19 scripts JS CI + 12 PostgreSQL originais + 16 HTTP/PG/Edge = 170/170 (processos 21656 e 26784). SEC Node 2/2; SEC02B1 browser exit 0; SEC02B2 primeira execução falha fetch ao conectar, repetição isolada 26288 exit 0 (três grupos PASS); SEC02B3 exit 0 (três grupos PASS). UX3B3 original browser exit 0 nas 4 larguras, sem novos writes/tentativas remotas e sessão inalterada. As contagens de suites não são somadas como casos unitários. Não houve Android físico, Node22 ou CI remoto.

Novos ensaios B2, resultados finais na seção de fechamento: recuperação de commit/resultado incerto sem replay; snapshot e restore; identidade/SQL/prefixo/preparação; tombstone; integração browser em quatro grupos (motor e SQL, UI, inspeção pública e troca de conta, offline/atualização/rollback/revogação). As falhas intermediárias foram registradas, não removidas: 26784 CSP bloqueou wait_for_function textual; 6388 iframe opaco não recarregou subrecursos offline; corrigido com entrega srcdoc/hashes. 20824 passou offline e adulteração mas falhou shell2 em reload; 16976 detectou cache candidato divergente antes de declarar sucesso. O fechamento abaixo registra a última execução completa.

## Critérios de candidata v0.20 e próximo gate

1. Segurança local: backup/restauração de estado + diário com migração explícita v1/v2, recibos e conflitos, prova em navegador e falhas de armazenamento, cancelar reopen incerto e resolução explícita; não permitir replay silencioso.
2. Gate de escritor único no runtime integrado; inventariar todos handlers, desativar DML legado em servidor de ensaio; identidade real compatível com recuperação e negativa contra conta estrangeira. Sem migração ou acesso real nesta etapa.
3. Autorização e distribuição: origem vinculada ao progresso confirmado, pacote/lease, prazo/revogação/rotação, cache neutro auditado e rollback que não reduz proteção; testes XSS, offline, falha total de storage e Android; não prometer proteção retroativa de conteúdo já publicado.
4. UI autorizada, sem mutações não solicitadas; preservar direção UX, revisar capturas e comandos host somente mediante autorização UX3B4 separada.
5. Spotify: conectar coordenador único no mock, validar sete comandos, identidade, quarentena de resultado incerto e paridade das 67 chaves; não tocar playlists reais.
6. Regressões ponta a ponta e candidata de laboratório versionada, build/cache distintos, aprovação do Hub antes de ambiente autenticado, infraestrutura, custos e produção.

Próxima etapa mínima proposta: fechar gaps de backup/restore/identidade e writers no mesmo laboratório e integrar Spotify mock, validar shell/PWA e Android com as suites conjuntas; eventual escopo operacional exige novo gate. Não iniciar nova etapa. UX3B4 e publicação v0.20 permanecem bloqueadas.

## Fechamento e evidência final

Processo 23968: primeira passagem completa (LAB EXIT 0, 65,58 s), mas diagnóstico identificou corrida na espera assíncrona do worker. Ajustado o teste para polling explícito do worker 2 e seis entradas do cache candidato, confirmação de build 2, seleção do rollback e build 1 com worker 2; adicionada restauração explícita de conflito e teste de mensagem antiga seq=0 no frame. Processo final 21060: PostgreSQL 12/12, ARQ01B1 HTTP/PG/Edge 16/16, quatro grupos B2 Node/PG aprovados e browser B2 4/4. UPDATE build 2 worker 2; ROLLBACK build 1 worker 2; LAB EXIT 0, 98,52 s; cluster descartável removido. Combinado com processo 21656, 170/170 anteriores reexecutadas; 8 novos grupos integrados B2 aprovados (quatro Node/PG e quatro browser, sem duplicar a linha de conclusão). Regressões históricas SEC/UX relatadas separadamente. Syntax checks JS e AST Python aprovados; git diff --check antes de commit. O backup de conflito foi restaurado em destino isolado e review confirmou ambos os logs e pending sem transporte. Screenshots regeneradas no ensaio final.

**Parecer:** integração narrativa e visual aprovada na bateria experimental descrita; candidata operacional continua bloqueada pelos gates acima. Nenhuma nova etapa, release, migração, UX3B4 ou deploy iniciada.
