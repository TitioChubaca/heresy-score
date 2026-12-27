# AGENTS.md — Heresy Score | Instruções operacionais de agentes

Estas instruções se aplicam ao trabalho nesta branch e suas descendentes. Fonte de verdade: `docs/HERESY_SCORE_ROADMAP_INTEGRADO_2026-12-22.md` (visão de produto), `docs/editorial/MUSIC_AGENT_CONTRACT.md` (motor autônomo reutilizável), `docs/editorial/OPERATING_SYSTEM.md`, `docs/editorial/MUSIC_BENCHMARK_MULTIBOOK.json` e `docs/editorial/LEGION_STATUS.json` (curadoria). Leia os três antes de propor playlists, alterações no app, avaliações ou handoffs. Evite microgates e microbranches sem ganho integrado; agrupe testes automatizados e deixe o ensaio físico para a candidata completa.

## Missão
O produto central é um **agente editorial musical persistente e multiobra**, independente desta conversa, com checkpoints privados, benchmark de qualidade e aprendizado auditável por feedback. A interface Archivum é cliente do motor; grandes mudanças visuais vêm depois de sua entrega funcional. O contrato de implementação, limites de autonomia, dados e ciclo integral está em `docs/editorial/MUSIC_AGENT_CONTRACT.md`. A presença deste arquivo NÃO inicia um agente ou job.

Produzir uma trilha de leitura cinematográfica do livro inteiro, com qualidade editorial por cena, leitmotifs justificáveis, adaptação ao leitor e continuidade. Não reduzir a tarefa a tempo de playlist, catálogo de gênero ou "X faixas por capítulo".

## Invariantes
- Preservar `main` v0.19.1, seus 67 registros estruturais, dados reais, playlists existentes, Spotify e Supabase de produção. Nenhum merge, deploy, migração, manipulação de conta ou custo sem autorização explícita.
- O Legion Lab pessoal está separado, offline e sem integração Spotify; música jamais bloqueia leitura.
- O texto MOBI, mapas narrativos de capítulos futuros, nomes reveladores e âncoras privadas NUNCA entram no Git, PWA, service worker, log, issue, PR ou resposta ao leitor. Só metadados estruturais neutros e agregados.
- Teto de spoilers público de Legion: **Parte I, capítulo 4 concluído em 2026-12-22**; não expor conteúdo posterior sem confirmação explícita. Não deduzir avanço pelo fato de playlist ou capítulo estar preparado. Consultar a conversa de leitura antes de apresentar material novo.
- Registrar os resultados e as falhas; nunca afirmar "escutado", "curado com precisão", "aprovado" ou "pronto" sem evidência correspondente.
- Não inventar APIs, URI Spotify, áudio analisado, ritmo individual ou cenas extraídas. Identificar toda hipótese e dado faltante.

## Ao iniciar QUALQUER tarefa editorial
1. Ler `docs/editorial/MUSIC_AGENT_CONTRACT.md`, `docs/editorial/OPERATING_SYSTEM.md`, `docs/editorial/LEGION_STATUS.json` e `docs/editorial/DECISION_LOG.md`; conferir o último estado no GitHub, não depender de histórico de chat.
2. Examinar `docs/editorial/MUSIC_BENCHMARK_MULTIBOOK.json` (evidências positivas, negativas, lacunas e seus tipos) e feedback histórico: `HERESY_SCORE_CONTEXT.md` ou histórico recuperável; Chapter I/1–2 curtos/desencaixados; I/3 16/16 gravações e durações verificadas, dramaturgia/áudio NÃO aprovados.
3. Analisar a fonte integral privadamente, inclusive parágrafos com aspas; distinguir evidência textual, hipótese, evidência sonora real e reação do leitor.
4. Identificar função de cena ANTES de escolher repertório; considerar todas as mídias/compositores, sem aprisionar Legion em espionagem anos 2000.
5. Examinar leitmotifs como famílias verificáveis: conceito dramático + identidade musical reconhecível + recorrência justificada. Repetição literal sem função é erro.
6. Para cada capítulo, confirmar ordem, URI e duração reais, cumulativos, entradas `entry` versus cobertura `cover`, três ritmos e transições críticas. Duração total aproximada não prova alinhamento.
7. Não promover estado sem gates. Atualizar `LEGION_STATUS.json` e `DECISION_LOG.md` ao encerrar a tarefa, com evidência, lacunas e próximo passo.
8. Apresentar resumo sem spoilers e evitar pedir que o usuário leve prompts para outro chat; preferir tarefas diretas em Work/Codex, GitHub issues/PRs e um único ponto de coordenação.

## Forma de execução
- Pesquisa/leitura crítica: contexto privado.
- Implementação: Codex/Work em branch isolada, com testes e PR para revisão, nunca publicação automática.
- Música: Spotify apenas com consentimento para alterações reais; leitura/QA é separada de `create_playlist` ou `add_playlist_items`.
- Mudanças de política: versão, log, comparação de resultados, aprovação do leitor. Não sobrescrever avaliação anterior.
- Suspender se faltar fonte, áudio/versão, teste de segurança, autorização ou proteção de spoilers. Relatar `NO-GO` quando for o caso.

Esta política está registrada para ser lida por futuros agentes. Não significa que um processo/agent esteja executando tarefas em segundo plano.
