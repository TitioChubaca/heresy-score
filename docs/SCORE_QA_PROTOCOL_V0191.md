# Heresy Score — garantia editorial por capítulo, v0.19.1

**Data:** 09/12/2026. **Teto do leitor:** *Descent of Angels*, Capítulo XVI (unidade interna 17) concluído. Capítulo XVII ainda não liberado narrativamente. Este documento é público e não contém trechos do romance, acontecimentos inéditos ou notas de enredo futuro.

## Problema comprovado

Na v0.19.0, 11 das 14 unidades do último lote apresentavam pelo menos uma **diferença superior a cinco pontos percentuais** entre a posição editorial registrada e o instante real em que uma música começaria. Em quatro unidades o desvio ultrapassava dez pontos; o maior foi aproximadamente 19,7 pontos. Assim, um capítulo podia passar pelo teste de duração global e falhar cinematograficamente em uma passagem crucial.

A v0.19.0 chamava a análise de todos os capítulos de uma revisão editorial completa, embora **não tivesse uma prova executável de alinhamento por entrada de música**. Isso exagerava a garantia da entrega.

## Protocolo de múltiplas rodadas — obrigatório para livros futuros

1. **Leitura independente da fonte.** Separar passagens do livro *real* em intervalos por palavras/parágrafos, inclusive momentos em que a música deve permanecer estável. Não aplicar uma sequência universal de tensão e clímax. Proteger o mapa completo e a fonte contra publicação.
2. **Curadoria musical motivada pelo texto.** Escolher repertório, papel, intensidade e timbre para cada trecho; buscar alternativas fora dos álbuns mais familiares. Não escolher faixas somente por segundos. Instrumentação não prova adequação; trilhas com vocais, crescendos abruptos ou caráter de jogo precisam de escuta.
3. **Teste quantitativo de alinhamento.** Calcular a posição da primeira nota da faixa pela *soma real* das durações anteriores, confrontar com a posição do texto e o ritmo calibrado de leitura. Tolerância máxima padrão de aproximadamente 45–75 segundos; marcos críticos têm teste mais rigoroso, e alguns devem ser apenas **cobertos por uma música já tocando**, não forçados a coincidir com sua primeira nota.
4. **Segunda passagem narrativa e musical.** Examinar as transições mais frágeis, o peso da cena e se o motivo musical está sendo introduzido ou realmente retomado. Repetir o ajuste de repertório e o teste cumulativo até não haver divergências indevidas. Um marcador de função sonora ou mesmo um timbre familiar NÃO equivale a um *leitmotif* verificado.
5. **Verificação de gravação no Spotify autenticado.** Exigir URI, título, compositor/artista, duração, ordem e playlist lida de volta, sem substituição silenciosa. Recalcular as âncoras com **durações reais** da gravação. O app não toca ao preparar; todas as playlists podem continuar disponíveis para as próximas noites sem usar o chat.
6. **QA sonoro de verdade.** A aprovação de loudness, picos, finais dramáticos, transições e identidade melódica depende de escuta integral ou arquivos de áudio legalmente autorizados. **Não foi realizado nesta revisão.** Estado final não pode ser `AUDIO_APPROVED` apenas porque os testes de texto e Spotify passaram.

## Correções implementadas no lote v0.19.1

- A unidade 17, já lida, recebeu uma **proposta de correção retrospectiva** para a passagem crítica registrada pelo leitor, com a entrada principal agora próxima de seu marcador de texto e do tempo real observado (**19 minutos**). A faixa original anterior era iniciada cedo demais. A nova candidata é de fonte oficial, mas **não foi escutada integralmente nem aprovada subjetivamente**.
- Unidades **18–25** (somente futuras) foram recompostas individualmente: algumas músicas removidas ou substituídas, mudanças de instrumentação, cadência e funções musicais, além de revisão dos pontos numéricos de entrada. Tempo de referência: **aproximadamente 215 palavras/minuto**, calibrado de modo conservador com as sessões recentes válidas do usuário, excluindo logs que o próprio leitor declarou incorretos.
- O motor `scripts/score-alignment-qa.js` verifica posições reais, tempo total, limites máximos e intervalos de marcos críticos. O sincronizador `scripts/spotify-bookvi-pilot.js` refaz o cálculo com as durações confirmadas na API **antes** de criar/substituir uma playlist.
- As músicas e playlists **já ouvidas** não são reescritas pelo GitHub ou Supabase. O aplicativo só muda playlists na conta do usuário quando ele faz uma preparação autenticada, respeitando o fluxo de livro atual e a confirmação por API.
- A janela automática de três unidades continua. `Preparar todas as playlists restantes agora` permite preparar o conjunto de uma vez sem precisar de novo pedido antes de ler.

## Estados de qualidade — não confundir

| Estado | O que realmente comprova |
|---|---|
| `CATALOG_PREPLANNED` | Música candidata e tempo de catálogo; sem revisão de passagens |
| `SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED` | Leitura do capítulo considerada na ordem musical, sem teste obrigatório de entrada |
| `SOURCE_ANCHORED_AUDIO_UNVERIFIED` | Passagens revisadas e **alinhamento das entradas calculado e aprovado** com tempo de catálogo |
| `SPOTIFY_VERIFIED` | Gravações e sequência exatas confirmadas no Spotify; **não** garante qualidade emocional |
| `FULL_AUDIO_REVIEWED` | Só após escuta integral, análise dinâmica e evidências registradas |
| `READER_VALIDATED` | Revisão final após notas e experiência real do leitor |

**Limite ainda existente:** parte das unidades históricas (especialmente 12–16) mantém o mapeamento da rodada anterior. Elas continuam com seus comentários e QA próprios; não receberam a mesma nova certificação temporal e **não devem ser descritas como equivalentes aos capítulos auditados da v0.19.1**. Os primeiros capítulos com encaixes bem avaliados também não foram artificialmente reeditados.

## Regra de divulgação

Ao final de qualquer grande lote, informar separadamente: capítulos lidos no texto, entradas recalculadas, testes aprovados, gravações autenticadas, áudio ouvido integralmente e playlist realmente criada na conta. Uma dessas condições **não implica** as demais. Nunca prometer uma aprovação não demonstrada.

**Referências musicais de catálogo:** https://warhammermusic.bandcamp.com/album/warhammer-40000-space-marine-2-original-soundtrack ; https://austinwintory.bandcamp.com/album/the-banner-saga . Fontes de nome e duração, não prova de como uma gravação inteira soa.
