# Heresy Score — Rota integrada de recuperação e evolução
**Diagnóstico consolidado — 22/12/2026**
**Status:** base de decisão; NÃO representa release, curadoria aprovada, integração executada ou autorização para acessar dados pessoais. Branch `editorial/continuous-curation-system`; manter `main` v0.19.1 (`39957fed`) intocada.

## 1. Resumo executivo
Mais de 60 capítulos de história de leitura/curadoria e múltiplas obras já foram discutidos; o usuário quer que TODO esse aprendizado participe do próximo sistema, e não apenas os quatro capítulos de Legion. O histórico técnico soma 58 branches no GitHub neste checkpoint. Isso não representa 58 funcionalidades prontas. Há múltiplas provas e módulos úteis, mas quase tudo está isolado em branches/harnesses. O produto publicado permanece 0.19.1, e o Legion Lab no A54 é um piloto local desacoplado de Spotify e Supabase.

**Problema de produto:** muita decomposição e repetição de handoffs/gates, pouca integração observável pelo leitor. **Mudança de gestão:** trabalhar com poucas entregas grandes e testáveis de ponta a ponta, com regressões automatizadas agrupadas. Não desativar testes críticos; reduzir checkpoints manuais fragmentados.

## 2. Inventário verificável de capacidades existentes
| Origem / trilha | Já existe / foi demonstrado | Não confundir com |
|---|---|---|
| `main` 0.19.1 | PWA original, Spotify, leitura/histórico, arquivo visual; 21 arquivos de testes Node/Python e CI com 19 scripts de aplicação + checagens estáticas; último CI do HEAD `39957fed` concluiu SUCCESS. | Experiência v0.20 pronta ou playlist sonora inteiramente aprovada. |
| M01A–M01C | Testes, backup protegido, recuperação/navegador. | Migração de dados reais homologada. |
| M02A–M02D4A | Persistência local, motor de leitura, registry de livros, Spotify adapter/operações seguras, sync e conflitos; M02D4A provou 12/12 casos reais em PostgreSQL local, 141/141 regressões locais do estágio. | Supabase Auth/RLS reais homologados. |
| UX1–UX3B3 | Projetos de biblioteca, interface, temas e painel reversível; UX3B3 alcançou prova sintética de UI sem escrita. | UI integrada publicável; UX3B3 identificou possível vazamento de dados futuros por scripts data/ e SW legados, bloqueando avanço automático. |
| SEC01–SEC02B3 | Protótipos para entrega editorial controlada, cache offline e rollback, incluindo adversariais sintéticos. | Blindagem real de produção ou apagamento retroativo de conteúdo antes disponibilizado no cliente. |
| ARQ01A–D1 | Shell C4/D1, composição, identidade e sync sintéticos, correspondência das 67 unidades de IV–VI, compatibilidade e lacunas de migração documentadas. | Serviço Auth/CAS/RLS integrado e testado em Supabase real. |
| ARQ01D2 | Plano preciso de validação Auth/CAS/RLS; homologação permaneceu NO-GO no handoff. Projeto staging em 22/12 foi identificado INACTIVE; não ativar/operar sem escopo/consentimento. | Autorização para migrar histórico ou fazer deploy. |
| Legion Android/piloto | 26 unidades novas; leitura local, backup, offline e persistência no Galaxy A54 com verificação física; piloto pessoal em origem exclusiva `127.0.0.1:43871`. | App original completo, controle Spotify integrado, recuperação em nuvem ou hospedagem contínua. |
| Música, legado | `score-alignment-qa.js`, `music-quality-gate.js`, reconciliação Spotify, fichas e protocolos; 0.19.1 detectou 11/14 unidades de lote anterior com desvio >5 pontos percentuais. | Qualidade emocional comprovada ou escuta integral dos fonogramas. |
| Governança editorial | `AGENTS.md`, `docs/editorial/OPERATING_SYSTEM.md`, `LEGION_STATUS.json`, `DECISION_LOG.md`, issue #11. | Agente autônomo executando tarefas ou fonte privada de análise completa. |

Fonte: handoffs e arquivos em seus branches, principalmente `docs/HERESY_SCORE_CONTEXT.md`, `docs/SCORE_QA_PROTOCOL_V0191.md`, `HERESY_SCORE_M02D4A_HANDOFF.md`, `docs/HERESY_SCORE_UX3B3_HANDOFF.md`, `docs/HERESY_SCORE_SEC02B3_HANDOFF.md`, `docs/HERESY_SCORE_ARQ01D1_HANDOFF.md`, `docs/HERESY_SCORE_ARQ01D2_HANDOFF.md`, `docs/HERESY_SCORE_LEGION_PERSONAL_PILOT.md`. Diferentes branches contém diferentes handoffs; ausência na branch corrente não apaga a evidência histórica.

## 3. Resgate do histórico musical inteiro — uma operação, não um episódio
**Escopo de pesquisa:** a sequência I–VII de Horus Heresy, incluindo conversas de leitura, avaliações de Spotify, feedback nas sessões, livros/playlist e notas técnicas; usar fontes acessíveis sem presumir que 67 unidades do registry correspondam a 67 avaliações documentadas. O app atualmente contabiliza 67 unidades IV–VI, e o novo leitor tem 26 unidades VII; não confundir com todos os capítulos lidos na vida do projeto. Diferenciar memória declarada, registros legados, dados de produção, análises editoriais e juízo efetivo do leitor.

**Produto deste resgate:** benchmark privado versionado de casos **positivos e negativos**, com:
- contexto estrutural neutro, livro/unidade, categoria da falha/acerto, citação do feedback real quando possível em arquivo privado;
- leitmotifs que funcionaram e por quê, transições e finales, repetição, densidade de diálogo, descompasso temporal, ação/calmaria, risco de crescendo tardio;
- criticidade e evidência (leitor / timestamp / engine / áudio efetivamente escutado), além de contraexemplos;
- distinção entre hipótese narrativa, escuta humana, metadata Spotify e revisão automática;
- casos de regressão para avaliar o **avaliador**, sem deixar que ele veja o veredito durante sua análise cega.

Não copiar dados reais de Supabase, notas ou backup pessoal sem autorização. Não publicar texto do MOBI, análise de cenas futuras, mapas, nomes reveladores, arte ou informações pessoais no GitHub/app. Manter corpus narrativo em contexto privado protegido; somente resultados agregados neutros podem entrar no repositório.

## 4. Três macroentregas de produto — desenvolvimento paralelo quando seguro
### A — Motor editorial integral + biblioteca musical de Legion
**Resultado para o leitor:** todas as 26 unidades de Legion com curadoria prévia de qualidade, sem pedir capítulos em levas; música adequada às cenas, leitmotifs consistentes, playlists corretas e acesso seguro antecipado.
- Recuperar benchmark de histórico completo, não somente Legion I/1–4.
- Bíblia Musical privada do livro inteiro, mapeamento real de todas unidades e diálogos.
- Duas perspectivas independentes: diretor musical propõe, crítico desafia; decisão passa pelos motores automáticos de QA já existentes, não pelo autoelogio do modelo.
- Reaproveitar `HSScoreAlignment.check` e `HSMusicQA.review`; recusar certificação sem `editorialPositions`, marcos críticos e evidências musicais; análise de arquivo de áudio somente com gravação independente e autorizada, jamais captura de streaming Spotify.
- Catalogar URI e duração reais, auditar variação de ritmo e transições; status separados. Produção interna em lotes auditados, meta externa = todas unidades pré-preparadas.
- Para evitar reconstrução incorreta: Legion I/4 foi reprovado; I/3 possui catálogo Spotify confirmado, **não** aprovação de áudio nem alinhamento por cena.

**Saída:** biblioteca musical e links recuperáveis + cobertura 26/26 com status transparente; relatório único de QA por livro, com falhas explícitas. Sem tocar em playlists reais antes de autorização específica.

### B — Candidata integrada v0.20 que sirva à leitura
**Resultado para o leitor:** um aplicativo isolado no Galaxy A54 com biblioteca/Legion, leitura segura, notas, backup, visual Archivum e acesso musical por unidade; não apenas cronômetro offline. Primeiro link/retorno Spotify por capítulo, depois retomada/reprodução autenticadas mediante integração/teste real. Corrigir cancelamento de sessão errada sem falsificar conclusão.
- Selecionar e compor blocos já testados (C4/D1, Legion reader, UX, backups/Spotify adapter) em UMA linha de candidato funcional; não criar um segundo motor de leitura nem refazer UX a cada etapa.
- Nenhum fluxo externo/cloud real nesta candidata inicial. Proteger origem, cache, conteúdo futuro e whitelist contra spoilers; dados privados futuros nunca enviados ao cliente antes do grant.
- Preservar a 0.19.1 e a instalação piloto, suas origens, registros, progresso e playlists.
- Acessibilidade/estilo/importação/Spotify avançado só depois que o caminho ler→ouvir→pausar→concluir→exportar funcionar no aparelho.

**Saída:** candidato instalável em ambiente isolado, com sessão de ponta a ponta e checklist único; não publicado.

### C — Identidade, sincronização e migração protegidas
**Resultado para o leitor:** backup e progresso recuperáveis sem exportar JSON manualmente indefinidamente, preservando o legado.
- Utilizar D1/D2 + M02D4A; autenticação real e RLS/CAS/receipts em staging isolado sem dados pessoais, depois reconciliação somente leitura.
- Controlar escritores legados no servidor, não apenas no JavaScript; não assumir que token/hash anônimo prova identidade. Não inventar recibos ao migrar. Resolver conflito/rollback antes de conectar dados reais.
- O desenvolvimento de A e B não depende do GO de C, mas **publicação e migração** dependem.

**Saída:** uma homologação integrada e adversarial de identidade + restore + sync, em alvo exclusivamente autorizado; sem alteração da produção até decisão separada.

## 5. Estratégia de testes: menos cerimônia, não menos garantia
**Princípio:** testes de unidade, integração e segurança rodam AUTOMATICAMENTE em um lote por candidato/commit importante. Não abrir uma conversa, handoff ou aprovação por script. Desenvolvimento pode ser contínuo em branch isolada; o usuário avalia a experiência completa, não cada componente.

**Apenas três gates macroscópicos relevantes ao usuário:**
1. **Editorial:** qualidade de curadoria avaliada em benchmark multi-livros, cena a cena, contraexemplos, música e duração real, com veredito verdadeiro. Falhas em foco (não criar 26 listas para “encher tabela”).
2. **Produto em Android:** CI existente + regressões M01/M02/UX/SEC automatizadas na candidata; um E2E browser real e **um ensaio físico final do fluxo completo** no A54, repetido apenas para regressão comprovada que comprometa esse fluxo. Sem repetição dos gates de laboratório já homologados.
3. **Dados reais/cloud:** teste Auth/CAS/RLS em serviço isolado + migração sintética/conflito; exige autorização específica por risco de segurança. Não é eliminável por testes de interface.

Não confundir testes indispensáveis de segurança com burocracia. Nenhum procedimento de teste pode acessar ou expor texto de capítulos futuros, logs pessoais, conta Spotify ou dados Supabase reais sem escopo/consentimento explícito.

## 6. O que NÃO fazer
- Outra árvore de microbranches/mini-handoffs de 10 linhas sem ganho integrado.
- Criar Dot/GPT/SDK só para dizer que existe coordenação, sem tarefa concluída e evidência.
- Fazer curadoria pelo tamanho do capítulo, por gênero ou por OST sem análise de cena.
- Declarar READY pela existência de playlist, URI ou duração aproximada.
- Reabrir M00–D1, UX e SEC para repetir provas históricas sem alteração de risco.
- Fazer merge, deploy, migração, reescrever playlists, mexer em dados reais ou pagar recursos sem autorização.

## 7. Próximo movimento concreto
A e B **podem avançar em paralelo**, com foco em completar o usuário-journey; C segue isolada e não deve bloquear utilidade local. Primeiro trabalho de A: recuperar o benchmark histórico multi-livros e auditar I/4 contra caso positivo anterior. Primeiro trabalho de B: especificar composição que entrega a jornada de leitura+playlist sem duplicar motor, identificar dependências reais e executar implementação isolada. Em ambos, registrar status num único documento/issue, e não pedir que o leitor transporte prompts entre chats.

**Definição de sucesso:** leitor consegue ler e ouvir sem administrar vários apps e prompts; progresso/arquivos protegidos; trilha musical justificada por cenas, com crítica adversarial; backlog e histórico recuperáveis; nenhuma perda de dados ou antecipação narrativa.
