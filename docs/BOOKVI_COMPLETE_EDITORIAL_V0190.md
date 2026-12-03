# Livro VI — Revisão editorial completa e arquivo visual · v0.19.0

**Data:** 02/12/2026. **Teto de spoilers do leitor:** *Descent of Angels* até o fim do capítulo narrativo X, unidade interna 11. Próxima leitura XI / unidade 12. Este documento público não contém o mapa de cenas, nomes de acontecimentos futuros nem trechos do livro.

## Política editorial

O texto-fonte MOBI fornecido pelo leitor foi consultado capítulo a capítulo. A seleção NÃO segue uma fórmula de entrada, tensão, clímax, aftermath e fechamento: cada capítulo possui sua própria sequência de funções musicais e pontos relativos de mudança, determinados a partir da leitura do texto. Duração é um limite operacional, não o motivo da escolha. Mapas narrativos, justificativas por acontecimento e excertos permanecem privados.

**Estado da curadoria:** os 25/25 scores possuem passagens de análise editorial de texto; unidades internas 12–25 foram substituídas por seleções individuais. O catálogo inteiro **NÃO** foi submetido a escuta integral das gravações, comparação de LUFS/picos, alinhamento de crescendos e aprovação emocional pelo leitor. Os registros são `SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED`, NÃO `SONICALLY_APPROVED`. Exigimos confirmação do Spotify autenticado (faixa, artista, gravação, duração e ordem) antes de considerar a playlist tecnicamente preparada.

## Cobertura do restante do romance

| Unidade interna | Capítulo narrativo | Faixas | Duração catálogo | Diferença da referência 197 ppm |
|---|---|---:|---:|---:|
| 12 | XI | 9 | 17:43 | −15s |
| 13 | XII | 7 | 19:01 | −10s |
| 14 | XIII | 7 | 15:11 | 0s |
| 15 | XIV | 9 | 24:05 | +15s |
| 16 | XV | 9 | 25:14 | +5s |
| 17 | XVI | 9 | 20:37 | 0s |
| 18 | XVII | 9 | 21:46 | −38s |
| 19 | XVIII | 13 | 32:45 | −7s |
| 20 | XIX | 8 | 17:56 | −3s |
| 21 | XX | 11 | 26:18 | +2s |
| 22 | XXI | 9 | 20:37 | −21s |
| 23 | XXII | 9 | 21:53 | −23s |
| 24 | XXIII | 7 | 18:14 | −20s |
| 25 | Aftermath | 1 | 2:43 | +27s |

**117 posições musicais**, **48 gravações distintas**, **seis catálogos**: Austin Wintory (*The Banner Saga*), Justin Bell (*Pillars of Eternity*), Jan Valta (*Kingdom Come: Deliverance*), Guillaume David (*Mechanicus*), Olivier Derivière (*A Plague Tale: Innocence*) e Christopher Larkin (*Hollow Knight*, uma ocorrência nas novas playlists). O uso de leitmotifs é intencional e identificado em cada cue por uma família editorial genérica; personagens e enredos futuros não são nomeados nos dados públicos.

Fontes dos catálogos: https://austinwintory.bandcamp.com/album/the-banner-saga ; https://www.musicbrainz.org/ ; https://open.spotify.com/album/0XvTyYwQQhNXYFPbsCzmrg ; https://open.spotify.com/album/3QBQCycojhOJLYlHhaCgVm ; https://warhammermusic.bandcamp.com/album/warhammer-40000-mechanicus-original-soundtrack ; https://christopherlarkin.bandcamp.com/album/hollow-knight-original-soundtrack . Fontes apenas de tempo/nome, não audição integral e não prova de disponibilidade brasileira.

## Spotify: não depender de pedir novas playlists

- `scripts/bookvi-read-ahead.js` mantém a preparação automática das três próximas unidades ao entrar no livro em sessão autenticada e em primeiro plano.
- Uma ação secundária **Preparar todas as playlists restantes agora**, em *Ver capítulos e pendências*, executa a preparação **uma única vez durante a sessão ativa do usuário**, respeitando progressão, privacidade, conferência exata e reaproveitamento de playlists. Não faz reprodução automática.
- Ao terminar, mostra quantidade verificada e erros específicos. Se uma faixa não existir ou divergir, ela bloqueia aquela playlist; **não substituir silenciosamente nem exibir falsamente “pronta”**.
- Uma vez confirmadas no Spotify, as playlists continuam na conta para noites futuras, independentemente de o ChatGPT estar aberto.
- Nenhuma operação de Spotify na conta do leitor foi feita diretamente por esta atualização de código; o usuário precisa usar a PWA autenticada.

## Personagens e artes

Os arquivos visuais foram reavaliados até o capítulo X. `data/visual-registry.js` registra **13 pessoas e 6 lugares** já mencionados, com desbloqueio por unidade. Inclui sete retratos originais gerados anteriormente para Lion El’Jonson, Luther, Lord Cypher, Mestre Ramiel, Irmão Amadis, Attias e Eliath, além dos dois retratos iniciais de Zahariel e Nemiel. Todos são **reconstruções não oficiais, não canônicas**. As sete novas artes estão no atlas local `assets/visuals/caliban-characters-v0190.webp`, incorporado ao precache essencial da PWA. A home mostra no máximo seis prévias; o Dramatis Personae conserva todos os dossiês. **Quatro figuras secundárias** e alguns locais ainda não têm arte individual adequada: ficam claramente como *em pesquisa*, não com uma identidade inventada.

**Ordem de fontes:** retrato oficial seguro e com direitos de reprodução → fanart creditada com autorização → reconstrução original solicitada pelo leitor. A pintura oficial de Neil Roberts para a capa é referenciada por link, nunca atribuída a um personagem individual sem evidência. Não há imagens de personagens futuros liberadas na interface.

## QA a cumprir no Android

1. Ver `v0.19.0`; livro VI, próximo XI, sem antecipação de acontecimentos.
2. Confirmar que nove pessoas principais têm retrato e que a barra de progresso não altera leitura anterior; o atlas abre offline.
3. No Spotify conectado, usar **Preparar todas as playlists restantes agora** uma vez; reportar as divergências de faixa/duração, especialmente em álbuns novos.
4. O app deve manter o controle de progresso, preservar os logs, deixar a sessão atual Spotify apontando para o capítulo atual e não iniciar áudio sozinho.
5. Na leitura, relatar apenas problemas efetivos de volume, transição, leitmotif, clima ou tempo. Recalibrar imediatamente em resposta aos registros.
6. Não chamar de aprovação sonora final sem escuta de cada gravação; registrar explicitamente esse limite.

**Fontes privadas:** o MOBI do usuário e o mapa de acontecimentos por capítulos não foram adicionados ao repositório público.
