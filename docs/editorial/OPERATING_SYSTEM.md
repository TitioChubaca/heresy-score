# Heresy Score — Sistema Operacional Editorial, v1.0
**2026-12-21 | Estado: política aprovada para trabalho editorial seguro; NÃO é aprovação de playlists ou de deploy.**

## A razão deste arquivo
O projeto perdeu critérios em handoffs entre chats. Já em outubro de 2026 o contexto de Heresy Score prescrevia leitmotifs em metadados, auditagem de repetição, durações reais Spotify, análise de cenas e gate antes de READY; os capítulos 1–2 de Legion repetiram erros de duração e encaixe. A partir desta versão, **o documento e os testes**, não a memória de um chat, são o contrato operativo.

O usuário não é gerente de transmissão de prompts. A IA coordena/execita trabalho autorizado, mantém estado auditável, recupera o histórico e só consulta o leitor para escolhas estéticas, permissões sensíveis, gasto, publicação ou risco de perder dados.

## Papéis (não confundir com agentes já instalados)
- **Nexo / Hub:** manter prioridades, estado, orçamento zero, proteção de spoilers, decisão de gates e retorno ao leitor. Pode coordenar Work/Codex e conectores; sem inventar autonomia ou ferramentas.
- **Pesquisa editorial especializada (Work/ChatGPT quando disponível):** examina fonte privada integral e comentários reais; propõe a Bíblia Musical privada do livro inteiro, com leitmotifs, exceções, contraste e narrativa de cada unidade. Não faz edição remota irreversível.
- **Editor musical / QA:** procura versões exatas, testa tempos cumulativos, entradas/coberturas, mudanças de textura, transições e escuta efetiva quando possível. Catalogação Spotify não prova áudio escutado.
- **Engenharia (Codex/Work):** melhora o app por branches e testes, respeitando `AGENTS.md`; os dados reais do leitor são intocáveis.
- **Leitor:** relata experiência e aprova decisões realmente subjetivas. Não é obrigado a colar prompts ou aprovar cada microtarefa.

Esses são **papéis de um fluxo**. Não criar vários agentes separados só para simular especialização. Um Dot existente, se disponível na conta, pode atuar como coordenador contínuo com GitHub/Spotify e tarefas Work/Codex, respeitando as permissões e limites do plano.

## Fonte de verdade, com responsabilidade definida
1. `AGENTS.md`: invariantes reutilizáveis para Codex e outros agentes que leiam o repo.
2. `docs/editorial/OPERATING_SYSTEM.md`: método editorial + status + decisões.
3. `docs/editorial/LEGION_STATUS.json`: estado neutro das 27 unidades, avaliações e lacunas explícitas.
4. `docs/editorial/DECISION_LOG.md`: alterações de regra, descobertas de erro, decisões de gates.
5. `docs/HERESY_SCORE_LEGION_PERSONAL_PILOT.md` e handoff Android: limites comprovados de produto.
6. Fontes privadas originais (MOBI, cenas, análise profunda, notas futuras) ficam FORA do repositório público/distribuível, issues e artefatos do app. A Bíblia Musical narrativa deve ficar em compartimento privado com acesso restrito; não copiar seu texto para metadados de produção.
7. Histórico de feedback de leitura é insumo, não mera lembrança: preservar observação original, unidade, tempo e correção aplicada. Não inventar medições retroativas.

Cada novo trabalho começa abrindo 1–4 e termina versionando o estado, sempre que houver decisão ou evidência nova. Não transformar frases de chat em único registro canônico.

## Diretriz de produto — agente editorial independente (27/12/2026)
O resultado final não é um prompt dependente desta conversa, nem apenas playlists preparadas manualmente: é um **agente editorial musical reutilizável por livro, edição e leitor**, com checkpoint, cofre privado, crítica adversarial, catálogo Spotify e aprendizado por benchmarks versionados. Consultar `docs/editorial/MUSIC_AGENT_CONTRACT.md` antes de implementar novas funções. A v0.20/Archivum consome projeções seguras deste motor e deve ser aprimorada visualmente somente após um ciclo editorial comprovadamente utilizável.

**Aprendizado** = registrar feedback e evidências, propor mudança de rubrica, avaliar contra benchmarks cegos multi-livros, aceitar/reverter a política após medir impacto. Não implica retreino autônomo dos pesos nem autoaprovação subjetiva. Um contrato no repositório não é um processo em execução; a ativação depende de um runtime/agente autorizado e acesso privado à fonte.

**Critério primário de entrega:** o mesmo mecanismo deve conduzir leitura dramática integral, Bíblia Musical global, curadoria de unidades, crítica e Spotify em `Legion`, e depois repetir o fluxo para nova obra sem depender de um chat específico. Estados por etapa e limites de spoiler/áudio não são negociáveis.

## Objetivo e escala
Preparar todas as **27 unidades de Legion** (abertura, 13 capítulos na Parte I, 12 na Parte II e epílogo), **de forma integral, coerente e auditável antes de o leitor precisar pedir novos lotes**. O processo é amplo, mas a produção interna é organizada em etapas com verificação independente, sem gerar 27 playlists superficialmente num único prompt.

### Processo de ponta a ponta
0. **Histórico e benchmark:** catalogar acertos e falhas de Flight, Fulgrim, Descent e Legion; não copiar motivos para outra obra só pela fama.
1. **Bíblia musical privada global:** ler integralmente o MOBI incluindo diálogos iniciados por aspas, fronteiras e transições; mapear identidade, temas, leitmotifs e exceções *do livro inteiro*, sem expor eventos futuros. Registre evidência e divergências.
2. **Mapa privado por unidade:** função de cada cena, texto relativo, densidade e variações de leitura, necessidades de silêncio, abertura, transições, ação, intimidade, ambiguidade e encerramento.
3. **Pesquisa musical abrangente:** candidatos de filmes, jogos, séries, clássicos, ambient, eletrônica, experimental etc., por função e assinatura, não por franquia. Registrar alternativas rejeitadas e razão.
4. **Leitmotifs:** família do motivo, identidade musical audível (célula melódica/harmônica/timbral), objetivo, regras de retorno e transformação, usos anteriores e abuso. Repetir a faixa sem justificativa não conta.
5. **Catálogo:** URI exata, versão, artista, álbum, duração real Spotify e disponibilidade; sem URI inventada. Se não houver acesso ao áudio, `AUDIO_UNVERIFIED`.
6. **Alinhamento:** tempos cumulativos das gravações, simulações de ritmo lento/central/rápido, `entry` versus `cover`, transições críticas e final protegido. Não confundir diferença total <= 2min com sincronização correta.
7. **Auditoria editorial transversal:** coherência de identidade do livro, repetição de últimos 3 capítulos, variedade, clímax, respiro, títulos/arte com spoilers, consistência de IDs Parte I/II.
8. **Disponibilização controlada:** playlists só editadas/criadas com autorização correspondente e verificação de readback, não tocar v0.19.1. App não recebe metadados de cenas futuras nem texto do livro. Integração Spotify é independente da leitura.
9. **Pós-leitura:** captar tempo real, faixa forte/fraca, motivo, entrada cedo/tarde, contraste, silêncio, respiro, pico e final. Atualizar modelo editorial e comparar próxima produção com falhas anteriores, sem reescrever o passado.

## Máquina de estados (estados não podem ser inflados)
Campos independentes em `LEGION_STATUS.json`: `source`, `editorial`, `catalog`, `temporal`, `audio`, `reader`.
- `source`: `NOT_MAPPED` / `MAPPED_PRIVATE`
- `editorial`: `NOT_STARTED` / `DRAFT` / `REVIEWED`
- `catalog`: `NONE` / `PLAYLIST_EXISTS_UNVERIFIED` / `VERIFIED`
- `temporal`: `NOT_TESTED` / `QA_PASSED` / `QA_FAILED`
- `audio`: `UNVERIFIED` / `REVIEWED`
- `reader`: `NOT_READ` / `FEEDBACK_RECEIVED` / `VALIDATED`

Não declarar `READY` ou `READER_VALIDATED` a partir de apenas catálogo/duração. `PREPARED_WITH_LIMITATIONS` é permitido como comunicação honesta com cobertura editorial incompleta.

## Definição de qualidade
Uma boa trilha cria função dramática adequada, em vez de trilha sonora de gênero constante; revela/transforma motivos quando o texto justifica; música possui identidade própria sem esmagar o diálogo; ação tem peso e não invade reflexão; silêncio é uma opção deliberada; últimos minutos são musicados intencionalmente; transições e ritmo toleram leitura humana variável.

### Auditorias mínimas e evidências
- **Fonte:** unidade completa lida, falas contadas, limites do capítulo conferidos.
- **Textual:** mapa de cenas completo, com controle de spoiler (privado).
- **Musical:** candidatos comparados (até porque “parece Warhammer/espionagem” é insuficiente), repetição justificada, leitmotifs explícitos.
- **Técnica:** URI/versão/ordem/duração acumulada real do Spotify conferida; playlist readback.
- **Temporal:** pelo menos três velocidades plausíveis, desvios `entry/cover` e proteção final; exceções explicitadas.
- **Auditiva:** escuta/gravação só se comprovada, sem inventar timbre ou LUFS.
- **Leitor:** avaliação depois da leitura, distinta da qualidade técnico-editorial prévia.
- **Segurança:** só metadados neutros autorizados no app e GitHub; nenhuma antecipação narrativa.

## Fila de trabalho real
P0: consolidar feedback exato de I/1–I/3, comparar durações com leitura, atualizar C03 Spotify real sem alegar escuta.
P1: produzir Bíblia musical privada de *Legion* inteira e mapa detalhado I/4 (ou outro capítulo autorizado para trabalho privado); não mostrar conteúdo narrativo ao usuário.
P2: curar e auditar cada capítulo com critérios de gates, pequenos lotes internos sob uma **única meta do livro**; passar auditoria transversal antes de vincular tudo.
P3: app exibir somente playlists/identificadores seguros e progresso editorial, com link/read-only primeiro, reprodução integrada depois. Registrar feedback com opt-in e privacy by design.
P4: uso real de feedback do leitor para evolução da rubrica, e não “autoaprendizado” fictício do modelo.

## Estratégia de execução sem usuário mensageiro
- Manter meta contínua com Nexo/Dot quando disponibilizado; fornecer ao coordenador URL da branch/issue e competências permitidas uma vez.
- Para projeto de longa duração, usar **Work** para pesquisa e execução entre arquivos/apps, e **Codex** para mudanças e testes; o ChatGPT comum mantém diálogo e aprovação.
- Cada trabalho termina com atualização de estado no GitHub e resumo curto: feito, não comprovado, bloqueios, próxima ação. Uma tarefa pode abrir outra por ferramenta de agente autorizada; não exigir copiar prompt em novo chat.
- **Nenhum acesso ao Dot foi configurado nesta entrega**. Esta política sozinha não dispara tarefas nem monitora GitHub.
- Ações externas irreversíveis, novos custos, Spotify real, produção, merge/deploy ou divulgação de metadados narrativos exigem aprovação apropriada. O usuário não precisa autorizar novamente trabalho de leitura/pesquisa privada já dentro do objetivo.

## Revisão e melhoria do próprio processo
Versionar toda alteração ao método em `DECISION_LOG.md` com hipótese, falha que motivou, contraexemplo, alteração e avaliação de resultado. Após cada capítulo, registrar lições na rubrica; a cada 3 capítulos efetivamente lidos, fazer revisão de leitmotifs/duração e alterar o método **somente** com dados que sustentem melhora. Não apagar falhas antigas; medir se a taxa de problemas reportados caiu. Em todo novo livro, partir da rubrica revisada, não de uma playlist-base.
