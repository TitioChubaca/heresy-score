# Heresy Score — Legion | Candidata experimental de leitura local
Data: 2026-12-19 a 2026-12-20 (America/Sao_Paulo).
Branch: `legion/reader-local-candidate`.
Base ARQ01D1: `e4a2a0a788cf0a2265ad3f02b57359f55afc343c`.
Preparação Legion: `19f6727a63b99452a13b989805a452b95cd2d2ac`; os três arquivos seguros foram copiados, sem merge.
Código funcional final: `1ecce424f42b1213791e252b92ea8826751ce049`.
Revisão de teste: `5d4c445bd58452c582f7a500e473f74bd24b1bcb` (monitoramento adicional de eventos do navegador, nenhum byte do build alterado; resultado final da tentativa não recuperado por desconexão do computador, não contabilizado como PASS).
Main de referência: `39957fed7b6e1c581ec99cd89dc1fc5c4f74220a` (v0.19.1).

**GO restrito à bancada de leitura local; não é v0.20 operacional, não substitui a PWA publicada e não desbloqueia D2.** Não houve deploy, merge, acesso à produção Supabase, conta pessoal, Spotify, playlists reais, migração ou custo adicional.

## 1. Decisão técnica e resultado
O caminho aditivo na 0.19.1 encadeia os handlers legados de persistência, sync e Spotify, backup sem vínculo de owner e precache de dados editoriais, já catalogados em [D1](HERESY_SCORE_ARQ01D1_HANDOFF.md). Acrescentar VII nesse shell elevaria o risco de gravação sobre histórico e exigiria nova homologação de vários escritores. Escolhido o leitor C4/D1, com um adaptador local **explicitamente não autenticado**, sem chamadas remotas nem importação do legado. Não é um aplicativo paralelo baseado em outro motor: utiliza o mesmo registry, book-state, HSPersistence.transact, HSReadingEngine, HSReadingPolicy scoped, gate de C2, HSSyncRecovery.record da D1, e Home/Biblioteca/Leitura/tema/worker C4 com transformações auditáveis e fail-closed nos pontos de composição. O runtime C4 autenticado e D2 permanecem separados e inalterados.

### Fluxo demonstrado
- Início → Biblioteca → Legion → seleção de Abertura/Parte I/Parte II/Epílogo → Iniciar → Pausar → Retomar → Concluir → notas da unidade → Histórico → Biblioteca/Backup.
- Seleção livre da unidade (por exemplo Parte I/03), sem inventar conclusões anteriores. Cronômetro persistido por timestamps e tempo decorrido, continua se fechar em leitura, pausa mantém tempo. Uma única sessão ativa; troca de livro bloqueada enquanto ativa, mesmo pausada.
- Notas editáveis após conclusão, com texto inserido como texto (não HTML); histórico inclui tempo exato medido e data. Conclusões não sobrescritas por outro start. Reabertura, cancelamento, log retroativo e resolução/merge de conflitos não são oferecidos nesta candidata.
- 26 unidades novas: abertura índice 1, Parte I índices 2–13 (p1-ch01…p1-ch12), Parte II índices 14–25 (p2-ch01…p2-ch12), epílogo índice 26. Números de capítulo são únicos *dentro da Parte*, não entre partes; playlistKey segue série `legion:<sequenceIndex>` (não é ID Spotify). 93 unidades no total; correspondência exata dos 67 objetos {book,id,index,playlistKey} com o manifesto D1. Extensão opt-in `scripts/legion-registry.js`; loader anterior continua 67. Não foi criado ou importado nenhum progresso histórico real.
- Home, Biblioteca compacta, seletor de unidade e controles mobile preservam a identidade Archivum com verde militar, tipografia e Aquila, numerais IV–VII e ícones originais neutros. As oito imagens autorizadas têm apenas chunks PNG críticos no artefato; sem capas/arte narrativa ou retratos antecipados. Não é reprodução integral da experiência UX3B4 ou das galerias narrativas antigas; elas continuam bloqueadas.

Evidências (somente perfil fictício, Edge com dispositivo Pixel 7 emulado):
- [Biblioteca](legion-reader-captures/library.png)
- [Leitura pausada — Parte I/03](legion-reader-captures/reading.png)

## 2. Integridade do perfil e escritor único
`tools/legion-reader/local-profile.js`: perfil de origem exclusiva na chave `hs-legion-reader-local-v1`, envelope `heresy-score-legion-local-1`, UUID local aleatório e revisão monotônica. UUID não prova identidade ou posse de owner. Nunca acessar chave antiga, cookies reais, autenticação, dados editoriais, Spotify ou journal remoto. Constantes de defaults históricos retiradas da composição (como C4), portanto livros IV–VII começam vazios. Whitelist de seleção/início/pausa/retomada/conclusão/notas; sem transportes remotos. HSPersistence.transact grava draft validado por único caminho, Web Locks exclusivo por origem/perfil e comparação exata de bytes/revisão/sessão/livro/unidade dentro do lock. Depois de gravar, leitura de confirmação local. Sem Web Locks, storage indisponível, estado divergente ou clock regressivo: fail-closed. Outra aba fica sem controles quando o perfil muda; é preciso recarregar, nunca sobrescrever automaticamente. Falha de quota preserva snapshot anterior. Sessão ativa de outro livro, unidade inválida, comando repetido e reabertura são bloqueados.

O backup contém somente envelope local, não tokens, recibos ou metadata musical histórica. Validação de forma, tipos, unidades, aliases e registro D1, sem normalizar desconhecidos; JSON canônico exato (incluindo rejeição de chave repetida e formato externo). Export/import integra UI e preserva notas, histórico e sessão ativa/pausada por igualdade integral. Restore exige confirmação e destino **vazio** dentro do mesmo lock. Não suporta v3/v4 real, backup antigo, snapshots C4/D1, associações Spotify ou merge. Não fabrica receipts nem flags de sync. Não é assinatura criptográfica/criptografia de backup; armazenamento local não prova owner nem resiste a um usuário/editor da própria origem. Arquivo e histórico devem permanecer privados. Mesmo perfil deve ser usado para manter dados; limpeza/evicção do navegador pode perdê-los, portanto backup frequente.

Limites reais: sessão mede relógio de parede, alterações para trás bloqueiam comando enquanto relógio estiver regressivo; avanço abrupto ainda pode inflar tempo e precisa de revisão. Perfil externo não possui sessão Auth, prefixo narrativo, sync real, histórico legado, notas durante a sessão ou recuperação remota. Não inventar histórico ou medir minutos retroativamente. Cancelar sessão incorreta sem fabricar conclusão é uma lacuna UX a abordar antes de uso contínuo; por ora não iniciar unidade errada. O modo não sincroniza notas e **não autoriza** envio futuro ao CAS. Importação futura exige plano baseline explícito, proveniência, idempotência e reconciliação D1/D2.

## 3. Artefato, PWA, reversibilidade e reprodução
`tools/legion-reader/build.js` gera somente duas gerações de shell (cada 13 assets cacheados + SW separado), HTML/CSS/JS, manifest, ícones e art neutra allowlisted; não empacota o repo, ferramentas, fixtures nem docs. [Manifesto de hashes](LEGION_READER_BUILD_AUDIT.json) com 93 unidades e SHA256 de todos assets; duas construções idênticas aprovadas. Auditoria de allowlist, sintaxe, hashes, markers, chunks PNG, correspondência das 67 unidades e estrutura 26 de Legion. Nenhum MOBI, texto/posição de cena, retratos, catálogo de cues, credencial, hook de controle ou scripts escritores legados. O SW usa cache e namespace exclusivos, hashes por geração, seleção integral v1→v2 e rollback somente quando cache anterior completo. Não misturar gerações ou voltar ao shell legado; a versão é apenas geração do ensaio, não versão pública. Gerador/SW não constitui assinatura de release ou entrega editorial autenticada.

Reprodução (Node 24, clone isolado, **não servir a raiz do repositório**):
```bash
git checkout --detach 5d4c445bd58452c582f7a500e473f74bd24b1bcb
node tools/legion-reader/build.js /caminho/novo/hs-legion-local
node tools/legion-reader/serve.js /caminho/novo/hs-legion-local 8765 1
# abrir http://127.0.0.1:8765/index.html em perfil descartável, somente loopback
node --test tools/legion-reader/contracts.test.js
node --test tools/arq01c4/contracts.test.js tools/arq01d1/legacy.test.js
python tools/legion-reader/browser.py
```
Use caminhos equivalentes em Windows, diretório de build inexistente. Server só loopback, GET/HEAD, Host e allowlist, CSP e sem rotas de escrita/autenticação/controle HTTP; aceita geração por parâmetro do operador, teste usa arquivo temporário fora do build para alternar versão. Nenhuma porta externa/publicação. Navegador precisa de contexto seguro, Web Locks e suporte de cache/SW. Acompanhe leitura no Kindle/livro; este leitor registra, não reproduz o texto. Executar em perfil descartável, não origem do legado.

## 4. Política musical e evidência C03
Música completamente independente: runtime **não contém transporte Spotify**, nenhuma playlist ou ID real, nenhuma tentativa de execução/replay. Escolha ouvir manualmente fora do app; leitura continua offline sem serviço. Playlists I/1 e I/2 já preparadas não aprovadas; I/3 mantém o rótulo CATALOG_PREPLANNED_NOT_AUDIO_APPROVED. Não houve escuta integral ou nova associação musical. Nas unidades futuras o shell exibe apenas identificação estrutural.

`tools/legion-reader/editorial-check.py` é diagnóstico privado, fora do build, com entrada explícita do MOBI fornecido, não exporta texto/prosa/hash da fonte, imagens, nomes de cena ou medidas futuras. Nesta execução descompressão PalmDOC conferiu exatamente o comprimento declarado, UTF-8 estrito; leitura das fronteiras da Parte I/1–3 e todos parágrafos não vazios, inclusive iniciados por aspas. Tokenização lexical (palavras com apóstrofo/hífen) diferente da contagem aproximada da preparação; não substituir automaticamente as contagens originais. Evidência numérica segura:
| Unidade | Parágrafos | Tokens de palavra | Parágrafos iniciados por aspas |
|---|---:|---:|---:|
| I/1 | 232 | 5602 | 131 |
| I/2 | 321 | 6552 | 181 |
| I/3 | 242 | 7219 | 102 |

I/3: 1.697 tokens em parágrafos iniciados por aspas; isto é aproximação lexical, **não** classificação semântica de diálogos/cena. O draft reporta ~7.394 palavras por método diferente. Soma cumulativa dos cues de catálogo conferida: 3.072s (51:12) + 95s opcionais = 3.167s (52:47). Para 7.219 tokens:
| Ritmo provisório | Duração estimada | Trilha principal menos leitura | Com cauda menos leitura |
|---|---:|---:|---:|
| 135 ppm | 53:28 | -2:16 | -0:41 |
| 145 ppm | 49:47 | +1:25 | +3:00 |
| 165 ppm | 43:45 | +7:27 | +9:02 |

Nem 145 ppm nem 215 ppm são ritmo pessoal comprovado; duração parecida não garante entradas corretas. A política está aplicada como **bloqueio de promoção**: sem leitura semântica integral/reancoragem privada, ritmo observado de sessões completas, cronologia acumulada das gravações efetivas, distinção entry/cover e tolerância crítica, perfil dinâmico de áudio e escuta integral (inclusive aumentos tardios de energia durante diálogos), compatibilidade de cena e revisão do leitor, não chamar de aprovado. Reutilizar os gates já existentes `HSScoreAlignment.check`, `HSEditorialScore.audioCompatible` e `HSMusicQA.review` em futura revisão autorizada, com dados privados, sem embarcar marcadores. A análise textual semântica e a comparação de dinâmica real **não foram realizadas**; esta é nova evidência de cobertura lexical, não revisão editorial. Não explorar capítulos futuros. Para reproduzir diagnóstico, Python + lxml instalado, `python tools/legion-reader/editorial-check.py <MOBI_PRIVADO>`, stdout somente agregados. Nunca commitar MOBI.

## 5. Testes e problemas
| Verificação | Resultado |
|---|---|
| Node local v24.24.0: novos contratos, C4/D1, M01/M02 unitários | 133/133 (7 novos + 126 regressões) |
| CI legado executado localmente (19 scripts de app/segurança/UX/backup/música simulada) | 19/19 exit 0, sem workflow GitHub |
| Build 2 gerações + auditoria/reprodutibilidade | PASS; 93/93 e 67/67 histórico |
| Edge/Node24.19 Windows em perfil descartável, Pixel 7 emulado | PASS no código funcional 1ecce42; ver evidências |
| 4 livros, 26 opções Legion, sem overflow horizontal, uma escrita por ação repetida, aba stale bloqueada | PASS |
| Pausa, reload offline, fechamento e reinício offline completo, retomada, conclusão, nota, Partes/livro distintos | PASS |
| Backup download exato, restore em vazio, ocupado negado | PASS |
| SW ativo 1→2, rollback 2→1 completamente offline com sessão e estado idênticos | PASS |
| Chave legado canário sintética preservada; sem origem externa HTTP/HTTPS/WS/WSS e sem erros de página | PASS |
| Node22 | Não disponível no ambiente local; tentativa offline npm retornou ENOTCACHED. Não instalar software ou ampliar custos para esta prova |
| PG local e CAS/RLS Auth | Não executados: nenhum caminho remoto na candidata, D2 continua bloqueada |
| Android físico, instalação standalone e UX3B4 | Não executados; emulação não equivale a aparelho |
| Spotify e áudio real, prova editorial, dados pessoais, migração, deploy | Não executados/autorizados |

Tentativas registradas sem reclassificar falhas: Chromium do executor não iniciou (binário ausente); Edge no computador de teste por clone temporário e novo perfil. Código 61a202c: falhou assertion pausa por controle Retomar apresentado durante estado busy; removeu-se render de controles intermediários e manteve-se verificação integral, commit 6c4a947. Nesta revisão o teste de update falhou na verificação imediata do controlador; revisão 5b995c1 aguarda resposta da versão real em prazo limitado, update/rollback passaram. Nessa tentativa assertion de nenhum request externo falhou sem registrar a origem, não afirmar causa daquela rodada. Revisão 1ecce42 passou com monitor de origens de rede, layout mobile compactado e instalação inicial distinguida de update. Revisão 5d4c445 iniciou ensaio de observação adicional de esquemas não rede/restore; o computador ficou offline antes de recuperar o resultado final, logo este ensaio está inconclusivo (não é PASS nem falha do produto comprovada). R3 não reaberta; estes são resultados desta origem e duas gerações compatíveis, não resguardam todas condições Android/cache/quota/instalação. Nas execuções observadas, perfis e servidores temporários foram encerrados e diretórios de captura removidos após recuperação das evidências. O último processo usa cleanup em finally; conclusão e limpeza não puderam ser confirmadas após desconexão. Capturas sintéticas da execução aprovada são preservadas neste repositório.

## 6. Menor gate restante / parecer ao Hub
1. **Aprovar ensaio Android físico** em origem exclusiva, sem publicar: ambiente gratuito dedicado, perfil descartável, instalação standalone com SW/Web Locks, bloquear/retomar com tela apagada e após matar app, update/rollback, backup/restore local e falha de armazenamento. Possibilidade técnica: loopback em PC + Android por túnel USB autorizado (ADB reverse, origem http://127.0.0.1:<porta> segura para SW), ou origem HTTPS privada aprovada. Não iniciar agora; não habilitar debug, modificar dispositivo ou publicar sem decisão. Decidir como descartar sessão local equivocada e como preservar histórico quando usuário começar diretamente no III.
2. Se houver Go específico para **uso pessoal local** com perdas explicitadas: iniciar perfil novo sem migração, somente novos registros de Legion, backup privado de cada sessão concluída. Não marcar capítulos anteriores nem enviar dados ao serviço; aceitar que histórico temporário deverá passar por futura importação baseline reconciliada. Nenhum escritor antigo ou Auth fake deve ser habilitado. Uma falha de storage exige parar e restaurar apenas em destino vazio aprovado.
3. Música capítulo I/3: adquirir/confirmar durações das gravações e reancorar em fonte privada, medir ritmo real sem revelar texto, escutar dinâmica e revisar com leitor; somente read-only Spotify se autorizado separadamente. Não editar/recriar playlists I/1–2 ou futuras. Sem gate de música, uso local pode seguir sem trilha.
4. D2: homologação Auth/CAS/RLS em infraestrutura isolada e gratuita segue bloqueio P0 (somente um projeto identificado antes); não contornar. Migração do legado, vínculo de owner, freeze de escritor velho, reconciliação, baseline/receipts e distribuição editorial segura dependem de gates posteriores específicos. Nenhuma publicação v0.20.

| Gate | Parecer |
|---|---|
| Laboratório local, código e leitura funcional com dados fictícios | GO restrito |
| Ensaio Android físico / candidata local pessoal | NO-GO até teste físico, origem exclusiva e aceite das limitações |
| Homologação Auth/CAS/RLS e migração operacional | NO-GO; D2 separado |
| Curadoria/Spotify verificado | NO-GO; música pode permanecer desligada |
| Publicação/substituição v0.19.1 | NO-GO |

A decisão de publicação continua no Hub. Encerrar entrega nesta branch; não iniciar nova fase.
