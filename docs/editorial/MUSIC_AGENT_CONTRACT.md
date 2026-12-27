# Heresy Score — Contrato do Agente Editorial Musical
**Versão:** 1.0 · **Data:** 2026-12-27 · **Estado:** especificação persistente para implementação; NÃO é prova de agente executando tarefas.

## Missão e independência
O motor musical é um produto independente da conversa corrente e independente da interface Archivum. Deve processar **um livro inteiro** como unidade editorial, publicar apenas materiais seguros, gerar playlists fundamentadas em dramaturgia e melhorar o próprio processo entre capítulos e livros. O Archivum é um cliente de leitura, catálogo, reprodução e coleta de feedback; não é o motor da curadoria. Reaproveitar ferramentas existentes e metadados da v0.19.1, com custos extras zero como padrão.

**Benchmark transversal já consolidado:** `docs/editorial/MUSIC_BENCHMARK_MULTIBOOK.json` contém exemplos positivos e negativos de livros anteriores, evidência e lacunas por livro. Deve ser recuperado a cada nova obra; seus relatos não implicam que o modelo tenha ouvido gravações. Não trocar opiniões literárias por avaliações musicais. O arquivo contém apenas resumos neutros, sem eventos narrativos privados.

**Contratos de entrada:** (a) identificador estável de obra/edição; (b) fonte original autorizada e PRIVADA, como MOBI/EPUB, ou base secundária declarada com qualidade inferior; (c) estrutura de abertura/partes/capítulos com IDs estáveis (nunca depender exclusivamente de ordinal); (d) perfil opcional de leitura/calibração, com consentimento; (e) histórico versionado de avaliações positivas/negativas e decisões editoriais; (f) catálogo musical disponível por API, com evidência de versão/URI/duração; (g) política de spoilers e autorização de escrita.

**Contrato de saída:** Bíblia Musical privada de obra inteira, mapas dramáticos privados por unidade, ledger de candidatos e faixas rejeitadas, cue sheet com âncoras e transições, veredito crítico rastreável, simulações de tempo, metadados de catálogo, playlists preparadas/publicadas somente quando autorizadas, e projeção pública segura para aplicativo. Entregar estados e lacunas explícitos quando a evidência não permite avançar.

## Limites de armazenamento
- **Cofre privado por obra:** texto, mapas de cenas, detalhes de personagens, âncoras futuras, Bíblia Musical com referências narrativas, raciocínio editorial confidencial. Fora de GitHub público, issues, PRs, assets distribuídos, service worker, logs e respostas que ultrapassem o teto de spoiler. É um requisito de arquitetura, não uma pasta pública criada aqui.
- **Repositório editorial neutro:** políticas, rubricas, scores agregados, vocabulário de erro, versionamento de decisões, IDs de playlists sem conteúdos reveladores, evidência de QA sem cenas, esquemas e testes com fontes sintéticas.
- **Perfil do leitor:** progresso, preferências, relatos, tempos e notas com identidade e consentimento; nunca misturar perfis nem usar avaliações como autorização de divulgar textos futuros.
- **Artefato da PWA:** somente playlists e descritores autorizados até o ponto liberado; não empacotar o restante em JSON escondido ou cache offline. Pré-processamento privado não equivale a exposição antecipada.

## Máquina de execução reutilizável por obra
1. **Ingestão e integridade.** Identificar edição, confirmar limites de todas as unidades diretamente na fonte e construir manifest de IDs estáveis. Contar palavras e falas (inclusive aspas), checar duplicações/omissões, travar o schema da edição. A divergência constatada em Legion (Parte I com 13 capítulos) vira caso obrigatório de regressão. A migração de dados por índice depende de prova de correspondência, nunca um shift silencioso.
2. **Crítica literária integral.** Ler semanticamente o livro inteiro em ambiente privado, desenhar curva dramática global, funções de cenas, pausas/silêncio, arcos de intensidade, ambiguidade e transições. Não deduzir função dramática apenas por densidade de diálogo, palavras-chave ou tamanho do capítulo. Preservar contraste entre narrativa e atmosfera.
3. **Bíblia Musical global.** Definir identidade estética e famílias de leitmotifs (conceito, assinatura melódica/harmônica/timbral identificável, transformação, proibição de retornos arbitrários, relação com silêncio), evitando nomes ou revelações públicas. Cada motivo deve ter usos rastreáveis em escala do livro inteiro.
4. **Pesquisa cross-media.** Buscar composições e gravações precisas de filmes, jogos, séries, música clássica, experimental e outros gêneros. Para cada cue: gravação/versão/artista/álbum/URI e duração real, função dramática, energia/dinâmica proposta, relação com motivo, transição, posição privada, alternativas seriamente consideradas e motivo da rejeição. Sem títulos inventados e sem repetição preguiçosa de franquia.
5. **Direção musical por cena.** Escolher faixa porque cumpre a função, e só então otimizar cobertura. Separar quando uma faixa deve **entrar** (`entry`) e quando uma música em curso deve **cobrir** (`cover`) um acontecimento. Cues sem energia para ação e vinhetas no lugar de desenvolvimento são falhas bloqueadoras. Silêncio é escolha explícita, não lacuna automática.
6. **Crítico adversarial.** Uma passagem independente do proponente, idealmente em contexto separado, tenta reprovar cada cue por genericidade, previsibilidade, timbre/energia incoerentes, monotonia, repetição, timing, finais prematuros e trilha que encobre a prosa. Contraleitura do mesmo modelo DEVE ser identificada como tal. Registrar hipótese, objeção, resposta e revisão, sem autoatribuir aprovação.
7. **QA pós-direção.** Aplicar `HSScoreAlignment.check` e `HSMusicQA.review` existentes como instrumentos, não substitutos da estética. Testar entradas cumulativas reais, marcos críticos, 3+ ritmos de leitura variáveis (diálogo/descrição/ação), finais, transições e disponibilidade da gravação. Exigir tempo real e fonte de áudio legalmente acessível para afirmar escuta integral. `AUDIO_UNVERIFIED` quando escuta indisponível.
8. **Auditoria transversal.** Conferir a Bíblia Musical contra o livro inteiro: variação, identidade, retornos, fadiga, transições entre capítulos, spoilers em títulos/capas e uso excessivo de um mesmo álbum. Diversidade não é um fim em si; concentração tem de ser dramaturgicamente justificada. Recusar capítulo que passa em segundos mas falha na narrativa.
9. **Publicação controlada.** Preparar todas as unidades antecipadamente no cofre privado. Expor apenas metadados seguros por permissão de capítulo. A ação de criar/editar playlist na conta real exige autorização apropriada e readback, assim como qualquer deploy/merge/migração. Nunca sobrescrever listas escutadas por conveniência; versionar revisões.
10. **Pós-leitura e aprendizado.** Captar avaliação explícita e opcional do leitor: energia, transição, movimento, motivo, silêncio, duração, momento cedo/tarde, falha ou destaque. Manter exemplos positivos e negativos, incluindo os próprios resultados rejeitados; comparar rubrica contra casos cegos de capítulos anteriores antes e depois de uma alteração. Só promover uma nova política quando houver melhoria mensurável sem regressão significativa.

## Aprendizado contínuo: especificação, não promessa de retreinamento
O agente **não altera autonomamente os pesos do modelo base**. Evolui por memória operacional persistente, recuperação de feedback, critérios de decisão versionados, benchmarks e experimentos controlados. Uma alteração tem `proposalId`, diagnóstico, conjunto de casos de teste, métrica antiga/nova, falsos positivos/negativos, evidência, estado (PROPOSED / TESTED / ADOPTED / REJECTED / REVERTED), autoria e trilha de rollback.

Dois conjuntos de avaliação:
- **Benchmark global** multiobras (`docs/editorial/MUSIC_BENCHMARK_MULTIBOOK.json`): casos bem-sucedidos, fracassos, leitmotifs, repetição, trilhas curtas, energia desencontrada, leitura variável, títulos com spoiler, representatividade de gêneros. Usar histórico real com fonte e data e manter dados do leitor protegidos.
- **Benchmark da obra**: razões de cada cue/motivo, resultado temporal, comparação de variantes e feedback pós-leitura; nunca revelar a solução esperada ao avaliador antes do teste cego.
O pipeline deve fazer comparação com baseline anterior antes de promover mudança de rubrica. Não ajustar parâmetros porque uma playlist recebe uma avaliação isolada; tratar incerteza/amostragem.

## Modelo multiusuário futuro
Cada pessoa mantém sua própria identidade, limites de spoiler, edição do livro, velocidade observada, referências musicais, preferências e feedback. O conhecimento global só agrega padrões consentidos, reduzidos e não identificáveis; nada de compartilhar notas pessoais, logs Spotify ou conteúdo licenciado. Fornecer fallback quando não houver livro integral, com estado `SOURCE_SECONDARY` e menor confiança, sem afirmar mapeamento por cena equivalente a acesso ao texto.

## Estados e evidências independentes
`source`: NOT_MAPPED/MAPPED_PRIVATE/SOURCE_SECONDARY
`dramaturgy`: NOT_STARTED/MAPPED_PRIVATE/REVIEWED
`music_direction`: NOT_STARTED/DRAFT/ADVERSARIAL_REVIEWED
`catalog`: NONE/EXISTS_UNVERIFIED/VERIFIED
`temporal`: NOT_TESTED/QA_FAILED/QA_PASSED
`audio`: UNVERIFIED/INDEPENDENTLY_REVIEWED
`reader`: NOT_READ/FEEDBACK_RECEIVED/READER_VALIDATED
`release`: PRIVATE_DRAFT/READY_WITH_LIMITATIONS/PUBLISHED
Nunca inferir um estado a partir de outro. `PUBLISHED` não equivale a `READER_VALIDATED`.

## Orquestração e integração
Implementar como **um serviço/agente editorial com papéis internos**, não quatro bots independentes criados apenas por aparência. Interface de trabalho proposta: `ingestBook`, `buildWholeBookBible`, `curateUnit`, `challengeCues`, `validateCatalog`, `runAlignment`, `prepareRelease`, `ingestReaderFeedback`, `evaluatePolicyChange` e `getBookStatus`. Essas são assinaturas **planejadas**, não APIs já existentes. O motor grava checkpoints e artefatos versionados com jobs idempotentes por (obra, edição, unidade, revisão). Retoma do checkpoint após falha sem reconstruir obra inteira.

**Execução real requer um runtime autorizado**, acesso seguro ao cofre, agendamento/fila, credenciais limitadas e observabilidade. `AGENTS.md` e estas políticas não iniciam trabalho remoto automaticamente. Um coordenador (Work/Dot/Codex quando disponível e permitido) pode executar o runtime; nunca alegar que está rodando sem evidência de job iniciado/completado.

## Ordem de implementação (uma entrega integrada, sem microgates)
- Corrigir a integridade estrutural de Legion (27 unidades) sem migrar índice silenciosamente e proteger dados existentes.
- Implementar persistência privada de Bíblia/cue ledger/revisões e benchmark inicial de falhas/acertos anteriores, usando exemplos sintéticos em testes públicos.
- Rodar **um ciclo integral de ponta a ponta** sobre Legion: fonte privada → Bíblia global → unidades → crítica → QA → catálogo → playlists utilizáveis e feedback. Nenhuma alegação de conclusão antes de demonstrar o fluxo com uma obra inteira.
- Integrar o cliente Archivum só depois que a interface do motor estiver estável; aproveitar o cliente já existente e não reiniciar o frontend.
- Provar generalização numa segunda obra/edição e isolamento entre dois perfis sintéticos antes de prometer produto público.

## Critério de aceitação
O motor consegue repetir o ciclo num livro novo sem depender da conversa que o originou; retoma de estado persistido; aprende por avaliações verificáveis; entrega proposta estética e evidências, e não apenas duração; respeita spoilers e privacidade; informa claramente casos em que não pode analisar áudio real. Publicação e permissões sempre humanas quando necessárias.
