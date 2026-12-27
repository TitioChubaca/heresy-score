# Editorial — histórico de decisões e avaliação contínua

Este arquivo é **append-only em espírito**: não apagar críticas, medições e estados anteriores para dar a impressão de progresso. A cada decisão, registrar data, evidência, antes/depois, riscos, consequências e próxima reavaliação. Nenhuma atualização no GitHub equivale a executar uma tarefa futura.

## 2026-12-21 · Marco 001 — Falha de continuidade entre conversas
**Gatilho:** leitor observou que critérios discutidos no começo do Heresy Score foram perdidos, e que precisou atuar como mensageiro de prompts.

**Evidência anterior:** `HERESY_SCORE_CONTEXT.md` de 2026-10-22 já definia texto→cena→função→cue→tempo, leitmotifs de primeira classe, proteção dos finais, três capítulos anteriores como janela de repetição, durações Spotify reais, feedback e verificação. Mas houve playlists de Legion I/1–2 com duração e encaixe inadequados, e a I/3 foi anunciada como pronta antes de escuta e mapeamento por cena. O problema é aderência ao protocolo, não falta de proposta de método.

**Decisão:** transformar o fluxo em artefatos versionados e operacionais em GitHub: `AGENTS.md`, `OPERATING_SYSTEM.md`, `LEGION_STATUS.json` e este log. Não depender de prompts repetidos e não usar histórico de chat como única fonte da verdade.

**Limite:** um documento não é um agente autônomo; Dot/Work/Codex são possíveis executores conforme disponibilidade e autorização do usuário. Este commit não configura nenhum deles.

## 2026-12-21 · Marco 002 — Separar qualidade musical de êxito técnico
**Falha observada:** duração próxima do capítulo e URI válida foram confundidos com sincronia dramática.

**Decisão:** estados independentes para fonte, revisão editorial, Spotify, QA temporal, áudio e feedback do leitor; sem promoção por inferência. I/3 tem 16/16 gravações verificados, 51:17 principais + 1:35 opcionais, mas nenhum `AUDIO_REVIEWED`, `QA_PASSED` ou `READER_VALIDATED` comprovado. I/1 e I/2 ficam marcados como playlist existente não certificada e feedback de desencaixe.

**Teste futuro:** cada nova curadoria deve trazer contraexemplos e falhas encontradas, além de evidência positiva. Não criar playlists automaticamente apenas para inflar cobertura.

## 2026-12-21 · Marco 003 — Escala sem pressa e sem spoiler
**Decisão:** preparar as 26 unidades integralmente como projeto único, com Bíblia Musical privada do livro inteiro, produção em pequenos lotes internos auditados e auditoria transversal final. O leitor não deve precisar solicitar cada lote. Mapa narrativo de capítulos futuros nunca vai para repo/app, nem em título ou metadata. Todas as mídias podem fornecer repertório, não somente Warhammer ou thriller anos 2000.

**Teste futuro:** revisar amostra de capítulos de linguagem diferente e verificar que motivos retornam por função, não por preguiça. Falha do Spotify nunca bloqueia leitura.

## 2026-12-21 · Marco 004 — Rotina de melhoria
**Sinal útil:** após capítulo real, registrar minutos reais e críticas musicais (abertura, diálogo, clima, transição, clímax, desfecho, repetição). Distinguir afirmação do leitor, medição técnica e hipótese. Comparar o próximo capítulo contra falhas do anterior.

**Revisão planejada:** após 3 capítulos novos efetivamente lidos, auditar recorrência de erro (entrada precoce/tardia, playlist curta, ação sobre diálogo, final ruim e leitmotif redundante), revisar rubrica e criar nova versão. Não reavaliar sem dados.

## Modelo para novas entradas
`Data / decisão / evidência verificável / falha ou hipótese / mudança executada / teste e resultado / impacto em cenas-motivos-duração / riscos e spoilers / próximo gate`.

## 2026-12-27 · Marco 005 — Benchmark musical histórico multiobras como insumo obrigatório
**Gatilho:** o leitor reafirmou que o futuro agente deve utilizar resultados de *todos os livros anteriores*, e evoluir independentemente desta conversa, sem atribuir ao motor atual uma qualidade que ainda não demonstrou.

**Execução:** criou-se `docs/editorial/MUSIC_BENCHMARK_MULTIBOOK.json` com 11 casos concretos, positivos/negativos ou neutros, derivados de feedback recuperado e de auditoria técnica: *Flight of the Eisenstein*, *Descent of Angels* e *Legion*. Cada caso registra proveniência, tipo de evidência, regra editorial, impacto e reteste proposto. Referências globais de falhas de encaixe, duração, ação, nível e final foram recuperadas da história de desenvolvimento. Separou-se opinião literária de avaliação musical, sem fingir escuta integral do agente.

**Lacunas explícitas:** não se encontrou neste momento feedback musical rastreável por faixa para *Horus Rising*, *False Gods*, *Galaxy in Flames* e *Fulgrim*; há acervo privado de *Fulgrim* e registros anteriores a recuperar, mas a avaliação da prosa não vira nota de trilha. Não inventar que esses livros foram musicalmente validados. Não exibir notas pessoais ou revelações narrativas em arquivo público.

**Mudança operacional:** `AGENTS.md` e `MUSIC_AGENT_CONTRACT.md` agora exigem consulta ao benchmark antes de qualquer direção musical. O agente futuro deve executar uma avaliação cega de novas propostas contra esses contraexemplos, documentar melhorias/regressões e propor mudança de rubrica testável e reversível.

**Limite:** essa mudança prepara dados e critérios; ainda NÃO há runtime editorial autônomo, Bíblia Musical de livro inteiro, escuta comprovada ou progresso de publicação de playlists. A conclusão de uma obra exige demonstração na obra inteira, não contagem de testes.
