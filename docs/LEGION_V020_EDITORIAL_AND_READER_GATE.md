# Legion — integração de leitura / música, sem spoilers (pré-requisitos v0.20)

Escopo: preparação editorial **não executável**; nenhuma fonte de romance, descrição de cena, metadado de spoiler, arte futura, playlist privada ou acesso remoto está contido nestes documentos.

## Evidências para o leitor
- Fonte: MOBI de *Legion* fornecido pelo leitor; a Parte I e Parte II reiniciam a numeração. Há uma abertura curta antes da Parte I.
- Metadados seguros: [LEGION_V020_STRUCTURE_SAFE.json](LEGION_V020_STRUCTURE_SAFE.json) com 26 unidades (abertura + 12 capítulos da Parte I + 12 da Parte II + epílogo); volumes/contagens aproximados, não certificados para reprodução editorial.
- Capítulo I/1: ~5.684 palavras; capítulo I/2: ~6.707; capítulo I/3: ~7.394, medidos do MOBI bruto inclusive diálogo com aspas. **Erro encontrado:** filtrar parágrafos pelo primeiro caractere alfanumérico removia diálogos e subestimava a duração do capítulo 3.
- Trilha do capítulo I/3: [LEGION_V020_C03_SCORE_DRAFT.json](LEGION_V020_C03_SCORE_DRAFT.json). Cues de catálogo, não Spotify confirmado, alinhamento subjetivo e QA de áudio pendentes. 51:12 parte principal, 1:35 opcional de encerramento.
- Leitor concluiu Parte I, capítulo 2, e criticou as playlists provisórias dos capítulos 1–2: duração inferior à leitura e mudanças de energia que não acompanhavam o texto. O feedback narrativo privilegia thriller de ação/espionagem dos anos 2000, investigação e infiltração em vez de música de combate constante.
- Não alterar as playlists antigas automaticamente, nem mascarar as falhas chamando-as de `READER_VALIDATED`.

## Regras de implementação para desenvolvimento
1. Registrar `legion` como livro VII sem colisões: `p1-ch01` e `p2-ch01` são unidades distintas; não reutilizar índice/playlistKey de IV/V/VI (67 unidades protegidas).
2. Política de spoilers: preparação musical ≠ desbloqueio de narrativa/arte. Arquivos privados ficam fora de bundle, HTML, SW/precache, source maps e interfaces sem grant válido.
3. Revisar todo writer e backup antes de liberar novo livro: `scripts/book-state.js` usa `VALID_BOOKS` fixo IV/V/VI; `scripts/book-backup.js` valida apenas IV/V/VI; `index.html`, troca de livro, scores, sincronização legada e SW precisam de testes específicos. Não transformar estado legado em envelope C4 sem prova de owner/proveniência.
4. Não pressupor 215 ppm: ritmo provisório 135–165 ppm para planejamento; estimativa central de 145 ppm do capítulo 3 ainda não é medição pessoal. Calibrar com sessões reais válidas; testar 2–3 perfis e sem queda/adiantamento no trecho final.
5. `entry` só quando primeira nota coincide com passagem específica; `cover` quando uma faixa já iniciada atravessa o marco. Usar cumulativos exatos da gravação Spotify com tolerância crítica, escuta integral e avaliação do leitor antes de certificar.
6. Repertório preferencial para *Legion*: sonoridade cinematográfica de espionagem 2000s (ex.: John Powell), atmosfera, diálogos longos, pressão gradual, ação onde o livro exige. Não impor uma fórmula universal de subida/descida a cada capítulo.
7. Preservar o histórico local real e as playlists existentes; sem alterações em main v0.19.1, Supabase de produção, Spotify real, deploy ou merge sem gate específico.
8. D2 (homologação Auth/CAS/RLS) segue independente da preparação editorial. O staging é separado; QA local não equivale a serviço autenticado. Nunca publicar v0.20 apoiada em falso `GO` de identidade.
9. Para uso mais cedo, a bancada deve comparar com evidência uma pequena atualização **aditiva** do app atual com Legion versus prévia v0.20 isolada; nenhuma delas pode sobrescrever dados, esconder risco de migração ou sair para produção sem aprovação do Hub.

## Critérios de aceite para um app que acompanhe a leitura de Legion
- Biblioteca lista Legion com unidades por Parte e leitura completa (iniciar/pausar/retomar/concluir).
- Cronômetro sobrevive a fechamento/reabertura; progresso e notas permanecem no livro certo; troca de livro nunca mistura dados.
- Guardas narrativos e arquivos visuais não antecipam o capítulo seguinte.
- Playlist de capítulo preparada/confirmada em conta autenticada, sem recriação ou escrita após timeout incerto; música falha sem bloquear leitura.
- Testes Node22/24, regressão das 67 unidades anteriores, backup/restore, PWA Android real, update/rollback seguro e evidências de Spotify readback para alegar verificação.
- Entrega experimental explicitamente separada do GO de distribuição ou migração.

**Esta branch contém somente arquivos de planejamento seguros e não altera runtime.**
