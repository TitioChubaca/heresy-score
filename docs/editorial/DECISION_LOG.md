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

## 2026-12-23 · Marco 005 — #11, I/5 depende da fonte privada

MOBI integral não localizado no ambiente, Drive ou anexos consultados. A estrutura aproximada não permite conferir limites, falas ou mudanças de ritmo. Mantidos os seis estados de I/5 e a Bíblia pendente. Nenhum áudio ouvido. Sem escrita Spotify.

- Reproduzir com `node tools/editorial/pace.cjs` e `node tools/editorial/pace.test.cjs`. As 26 unidades usam os três cenários do handoff, sem atribuí-los ao leitor. I/5 tem ~5.402 palavras. A diferença de 7min17s entre extremos impede usar uma duração única como prova de cobertura. Os tempos pressupõem leitura uniforme e faixas consecutivas sem crossfade.
- Controle I/3 via Spotify get_collection_items em 23/12. 16 URIs distintas, 3.077.770 ms até a opcional e 3.173.316 ms no total, confirmando os totais anteriores. A 135 ppm a versão estrutural de 7.394 palavras deixa 113 s sem música mesmo com a opcional. A contagem alternativa de 7.219 no handoff altera a estimativa. Reconciliar a edição antes de ajustar qualquer faixa. Sem medição pessoal. I/2 e I/4 ainda sem identificação inequívoca para comparar repetições.
- Controle I/4 rejeitado apesar de ~39:15 exceder até a estimativa lenta de 34:35. Alongar a lista não corrige a falta de intensidade ou o uso de fundo genérico. Teste sintético com duração exata e entrada 120 s atrasada detectou desvio. O cálculo local reutiliza HSScoreAlignment e informa déficit separadamente. Não certifica a intenção do final.
- Retomar com o MOBI privado integral. Conferir limites e aspas, estabelecer famílias musicais pelo livro e mapear I/5 antes de pesquisar versões. Em revisão independente, confrontar cada retorno com os três capítulos anteriores e testar também silêncio ou substituição, picos tardios sobre fala, transições e final nos três ritmos. Exigir evidência auditiva separada. Só após autorização criar lista nova e reler ordem, URIs e durações. Prosseguir na mesma fila sem expor mapas.

## 2026-12-23 · Marco 006 — #11, fonte recebida e estudo privado de I/5

O anexo privado resolveu a ausência do Marco 005 nesta execução. PalmDOC com tamanho descomprimido conferido e UTF-8 estrito. Perfil lexical das 26 unidades, excluindo sumários e material posterior. Caderno privado iniciado. A leitura semântica completa do livro e a Bíblia consolidada continuam pendentes. NOT_MAPPED preservado.

I/5 tem 5.275 tokens lexicais incluindo subtítulo e 104 parágrafos iniciados por aspas. Estes somam 1.871 tokens e são uma aproximação de fala. A diferença ante 5.402 decorre das contagens distintas. O arquivo estrutural histórico fica intacto.

| ppm | leitura uniforme | sequência em ms | saldo arredondado | déficit se blocos com aspas levam 15% mais tempo |
| --- | --- | --- | --- | --- |
| 135 | 39:04 | 2400310 | +56 s | 69 s |
| 145 | 36:23 | 2218236 | +35 s | 81 s |
| 165 | 31:58 | 1941045 | +23 s | 79 s |

Três ordens privadas, 18 gravações distintas mais uma reserva de 147093 ms. Spotify query_catalog e get_entity conferidos por URI, álbum, duração e disponibilidade nesta sessão. Zero coincidência de URI com I/3, comparação incompleta com I/2 e I/4. Sem playlist criada ou readback de lista, manter NONE. Sem escuta, manter UNVERIFIED.

Primeiro ensaio teve entrada 43 s antecipada e cobertura deslocada em 85 s. Após revisão, cinco entradas e três coberturas provisórias por versão tiveram desvios máximos de 29 s e 4 s em ritmo constante. Estresse ±15% no tempo dos parágrafos iniciados por aspas excedeu os limites, com desvio de entrada de até 134 s. QA_FAILED. A reserva cobre duração, sem corrigir sincronismo. Conferência independente dos cumulativos a partir do CSV exportado, sem validação humana ou segundo editor. Duas sequências concentram 7/12 faixas de um álbum. Comparar alternativas em escuta e confrontar todas as hipóteses com leitura integral antes de aprovar. Nenhuma mudança de produto.

## 2026-12-23 · Marco 007 — #11, direção musical de I/5

A revisão pediu evidência artística. Retomei o anexo em privado por padrões de fala, anterioridade, percepção, registro e contraste. A análise indireta dos 201 parágrafos não substitui leitura literária integral. Revisei o caderno privado e a montagem. Duas famílias candidatas trabalham abreviação e mudança de arranjo. Pressão grave é recurso de contraste, sem alegação de parentesco melódico. O guia privado explica versão, alternativa e função das 18 gravações. Maior concentração na montagem central passou de 7/12 para 4/13 em um álbum.

A segunda passagem interna rejeitou uma substituição que confundia intensidade com velocidade, deslocou uma textura que apagava a articulação e retirou a extensão automática. Riscos restantes incluem uma ponte decorativa e dois gestos de conclusão. Mesma autoria, sem ouvinte externo. Spotify confirmou 18 URIs, álbuns, durações e disponibilidade. Nenhuma coincide com as 16 de I/3. I/2 e I/4 ainda sem readback identificado.

Após a curadoria, simulação central em ritmo constante teve até 25 s de desvio de entrada e 14 s de lacuna de cobertura. Ao variar ±15% o tempo dos parágrafos iniciados por aspas, houve até 124 s de déficit entre os três ritmos. QA_FAILED mantido. Sem áudio analisado, aprovação, publicação ou alteração de produto. Próxima decisão exige escuta comparativa das transições e verificação semântica direta.

## 2026-12-23 · Marco 008 — #11, terceira montagem privada apenas de I/5

A crítica à ponte ornamental e à sensação de duas conclusões motivou uma mudança de ordem. Retirei a ligação avulsa e separei os retornos por função. Um retoma o desenho em forma curta, o outro muda o arranjo. A versão central usa doze gravações e deixa só uma família responsável pela conclusão. Risco a verificar em escuta é a perda de contraste no bloco de câmara. Mantive as alternativas rejeitadas no caderno privado. Contraleitura no mesmo modelo, sem parecer humano independente.

A análise local passou a distinguir trechos entre aspas de parágrafos inteiros, inclusive intervenções após a voz narrativa. Indicadores gramaticais de anterioridade, negação e intensidade apoiaram a revisão. O método não comprova a função de toda fala nem substitui leitura literária integral. Preservar NOT_MAPPED.

Confrontei as 18 candidatas anteriores e conferi as 18 gravações distintas das três sequências revistas no Spotify por URI, artista, álbum, versão, duração e disponibilidade. Nenhuma URI coincide com I/3. Ainda sem comparação integral de I/2 e I/4. Guia e pacote privados com links, sem reprodução nem escrita Spotify. Catálogo de playlist permanece NONE.

Após a revisão artística, HSScoreAlignment passou nos oito marcos provisórios de cada ritmo uniforme. Com variação de ±15% do tempo dos parágrafos iniciados por aspas o déficit máximo ficou em 118 s, ante 124 s na montagem anterior. Com o recorte diferente de trechos entre aspas chegou a 132 s. Manter QA_FAILED. HSMusicQA indica FULL_AUDIO_REVIEW_PENDING. Não acrescentar extensão para mascarar desalinhamento. Sem aprovação, publicação ou expansão para outras unidades.
