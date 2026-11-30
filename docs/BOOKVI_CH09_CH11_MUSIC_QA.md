# Heresy Score — Livro VI, trilhas IX–XI · Protocolo 0.18.5

Atualizado em 29/11/2026. **Sem spoilers:** este documento público registra somente dados musicais, metas, procedência e QA. O mapa narrativo da edição MOBI, com acontecimentos, foi analisado **privadamente** e não é publicado.

## Situação do leitor e capítulos

- *Descent of Angels*: capítulos narrativos I–VIII lidos segundo confirmação mais recente do leitor, e Prelude completo. Unidade técnica 9 é capítulo VIII.
- **Próximos capítulos:** IX, X e XI, unidades técnicas **10, 11 e 12**. Nunca exibir conteúdo de IX+ antes da confirmação de leitura.
- O log de VIII retornou apenas 1 minuto por falha de registro, mas há comentário real de trilha: **Decisive Battle** foi considerada *videogame demais*. Não corrigir automaticamente o tempo no Supabase nem presumir 1 minuto de leitura.
- Capítulo VI possui log de 8 minutos associado a fechamento acidental; não inferir total de leitura pela duração desse registro.

## Revisão musical individual — três capítulos, não seleção heurística

| Unidade | Capítulo narrativo | Palavras aprox. (MOBI) | Referência a 197 ppm | Cues revisados | Duração oficial aprox. | Diferença |
|---:|---:|---:|---:|---:|---:|---:|
| 10 | IX | 6.486 | 32:55 | 12 | 33:21 | +26 s |
| 11 | X | 3.926 | 19:56 | 8 | 20:20 | +24 s |
| 12 | XI | 3.541 | 17:58 | 7 | 17:55 | -3 s |

*Nota:* as contagens são as do registro editorial do próprio aplicativo. A leitura privada extraiu contagens com diferenças de tokenização de 1–17 palavras, sem mudar os intervalos de referência.

**Linguagem musical:**
- **Caliban / casa**: instrumentação acústica e ambiente com *Kaer Morhen* e *The Shelter*; priorizar conforto e espessura emocional sobre o tom de aventura.
- **Cavalaria / fraternidade**: retorno intencional de *Roundtable Hold* como marca do vínculo com a Ordem, com variações acústicas de *Father* e *Adulthood*. Um motivo pode ser recorrente pelo gesto/timbre, não apenas repetir uma faixa.
- **Ameaça / tensão**: *The Inquisition* retorna de forma deliberada em IX, X e XI, procurando uma associação emocional consistente. Repetição **deve ser validada por escuta**, para não ficar monótona.
- **Confronto e perda de controle**: preferir o peso das cordas, percussão austera e silêncio relativo de *A Plague Tale: Innocence* a músicas ritmicamente reconhecíveis como batalha de chefe. Não usar *Decisive Battle*, *Mantis Lords* nem *Hornet* nos novos capítulos.

**Fontes do catálogo** (música e tempo apenas, sem permissão de copiar áudio):
- [Olivier Derivière — A Plague Tale: Innocence, edição do compositor](https://olivierderiviere.bandcamp.com/album/a-plague-tale-innocence-deluxe-edition)
- [The Witcher 3 — soundtrack oficial da CD PROJEKT RED](https://store.steampowered.com/app/1229320/)
- [Elden Ring — Original Game Soundtrack no Spotify](https://open.spotify.com/album/2gCFzRRO5acruR4y4QhIuI)

## O que foi e o que NÃO foi verificado

**Verificado:** sequência narrativa revisada por capítulo na fonte privada; autorias/durações públicas das faixas; metas de duração e variabilidade de ritmo; seleção sem sobrepor episódios antigos; temas e posições relativas genéricas; testes de consistência e de manutenção do limite de spoilers.

**Não verificado:** identidade/duração da gravação exata no Spotify **do leitor** (o aplicativo deve resolver e conferir quando autenticado); loudness integrado LUFS, picos verdadeiros, crescendos e clímax internos; transições auditivas entre todas as 27 faixas; adequação emocional confirmada por uma audição integral. O status de publicação é `SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED`, não `APPROVED`.

A PWA **não começa música** ao fazer a preparação. Ela falha de modo fechado se título, artista, duração, sequência ou tempo total divergirem; não substitui uma faixa silenciosamente.

## Correção do título das playlists

**Nome inequívoco**: `Heresy Score | Livro VI · Descent of Angels | Capítulo 09` etc. O campo técnico do aplicativo permanece 10, 11, 12, mas **o Spotify exibe IX, X, XI como 09, 10, 11**. O código antigo tinha `Eisenstein` fixo; removido também do sincronizador legado para os três livros.

- As playlists existentes vinculadas mantêm seus IDs, URLs e a sequência musical.
- Renomear apenas metadados via Spotify `PUT /playlists/{id}`; verificar por `GET` depois da alteração.
- A janela automática das próximas três unidades corrige os seus nomes quando a sessão OAuth do leitor estiver ativa.
- Playlists antigas do Livro VI podem ser renomeadas, **sem mudar músicas**, por `Ver capítulos e pendências > Corrigir nomes das playlists antigas (Livro VI)`.
- Nunca afirmar que playlists existem ou foram renomeadas na conta sem confirmação real do Spotify.

## Próximos critérios de QA

1. Abrir a versão 0.18.5 na PWA e conectar Spotify; verificar a preparação **Capítulos 09–11 / unidades 10–12**. Em caso de divergência, usar erro específico por faixa e gravação.
2. Testar primeiro o capítulo IX. Ao encerrar, registrar somente problemas reais no log: volume, faixa abrupta, falta de atmosfera, repetições ou tempo muito diferente. Sem escala repetitiva compulsória.
3. Para chegar à aprovação musical final, obter **escuta integral autorizada das gravações**, análise dinâmica e validação subjetiva do leitor. Se isso não estiver disponível, manter o selo *não aprovado sonoramente*.
4. Os 13 capítulos futuros (unidades 13–25) continuam como rascunhos; revisá-los individualmente em uma única rodada de trabalho é possível, mas **não** aprová-los pelo simples cálculo da duração.
