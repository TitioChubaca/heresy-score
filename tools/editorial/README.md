# Motor Editorial Musical — execução independente da conversa

**Estado em 27/12/2026:** há um **orquestrador local executável**, com checkpoints persistentes e testes sintéticos, mas **não há um modelo de IA/serviço editorial conectado** que interprete automaticamente um livro real. O motor ainda **não produziu a Bíblia Musical de Legion**, nem se provou musicalmente superior às playlists antigas.

## Onde fica cada coisa

- `tools/editorial/agent.cjs`: orquestra livro inteiro, retoma checkpoints, valida evidências, importa avaliações e exporta somente projeções seguras.
- `docs/editorial/MUSIC_BENCHMARK_MULTIBOOK.json`: benchmark reutilizável de feedback musical de livros anteriores.
- `docs/editorial/MUSIC_AGENT_CONTRACT.md`: especificação do fluxo completo e da melhoria contínua.
- `tools/editorial/agent.test.cjs`: ensaios sintéticos sem material protegido.
- Estado **privado** padrão: `~/.heresy-score/music-agent/<livro>/<edicao>`, intencionalmente fora do repositório público. Não compartilhar essa pasta nem adicioná-la ao Git.

## Uso local

Requer Node.js 22 ou superior e o livro obtido legitimamente.

```sh
node tools/editorial/agent.cjs init --book legion --edition original-en --source "/local/privado/Legion.mobi"
node tools/editorial/agent.cjs status --book legion --edition original-en
node tools/editorial/agent.cjs next --book legion --edition original-en
```

`init` usa o manifest neutro das 27 unidades de Legion. Para outros livros, informe um JSON de unidades com `--manifest /caminho/privado/unidades.json`, com itens `["opening","ch01",...]` ou `[{"unitId":"opening"},...]`.

**Não execute duas instâncias escrevendo no mesmo livro/edição.** O orquestrador usa escrita atômica e evita duplicação sequencial, mas ainda não implementa locking distribuído. Use uma única instância.

### Conectar um executor de análise literária/IA

O orquestrador invoca um **adaptador JavaScript local escolhido pelo operador**, alimentando seu `stdin` com JSON que descreve a tarefa, caminho do texto privado e os **11 exemplos** do benchmark histórico. O adaptador retorna no `stdout` um artefato JSON válido com `stage`, `book`, `edition`, `evidence.producer` e dados da etapa. A cada tarefa o estado é salvo, e erros param sem promover a tarefa como concluída.

```sh
node tools/editorial/agent.cjs run-book --book legion --edition original-en --adapter "/caminho/privado/editorial-adapter.js"
```

`--max-tasks 3` limita o número de tarefas de uma execução; uma nova chamada retoma do checkpoint. Sem limite, processa até a última unidade. **Há também um adaptador opcional `tools/editorial/codex-adapter.cjs` para o Codex CLI autenticado por ChatGPT (não chave de API). Ele executa o processamento em modo somente leitura, com sessão efêmera e saída JSON privada. A execução de uma obra longa consumirá a cota Codex do plano; não há garantia de que todas as unidades caibam na cota disponível. A IA recebe o conteúdo autorizado do livro; não habilite para obras sem permissão de processamento. O adaptador exige instalação local de Codex e Python 3 e não está rodando no GitHub Actions.**, e nenhuma API paga foi habilitada. Para usar um provedor de IA é necessário escolher a conexão, credenciais e custos. Uma tarefa local preparada ou um arquivo de prompt não significa que um modelo já executou interpretação.

As etapas são `bible` global e, para cada unidade, `map` (funções dramáticas), `cues` (gravações justificadas), `critique` (objeções adversariais) e `qa` (alinhamento e comprovação de áudio). O fluxo do adaptador precisa de análise literária semântica real: scripts de contagem de palavras, metadados Spotify e regex **não substituem direção musical**. A validação atual verifica estrutura e evidência declarada, ainda não confirma qualidade de conteúdo.

### Entrada de avaliação e projeção segura

```sh
node tools/editorial/agent.cjs feedback --book legion --edition original-en --file "/privado/feedback.json"
node tools/editorial/agent.cjs project --book legion --edition original-en --ceiling p1-ch08 --output "/caminho/fora-do-cofre/public-safe.json"
```

O JSON de feedback precisa conter `book`, `unitId`, `polarity` (`positive`/`negative`/`neutral`), `observation` e `consent: true`. O conteúdo fica apenas no cofre privado.

Sem `--ceiling`, a projeção não inclui nenhuma unidade. Ela contém somente unidade, estado editorial, temporal e auditivo; **nunca texto, notas do leitor, Bíblia Musical, pistas de capítulos futuros ou faixas não liberadas**. A exportação por si só não altera o Archivum nem cria playlist.

## Fases ainda faltantes

1. Conectar um adaptador de IA autorizado e um cofre apropriado ao ambiente final.
2. Comprovar análise integral de Legion e Bíblia Musical/leitmotifs coerentes, com auditoria musical crítica real.
3. Adicionar mecanismo de comparação de melhorias contra benchmark histórico, aprovação/reversão de regras e isolamento multiusuário persistido.
4. Integrar saída e feedback ao aplicativo, validar áudio real quando acessível e só então disponibilizar experiência ampliada.

**Não declarar essas fases concluídas por testes sintéticos.** Os testes exercitam o executor e sua integridade, não a qualidade da música ou a leitura literária.

## Executar análise pelo Codex autenticado no ChatGPT (opcional)

Primeiro, no PC autorizado, confira a autenticação: `codex login status`. O adaptador recusa autenticação por API key, para evitar cobrança à parte. **Nenhuma credencial deve ser copiada para GitHub, issues ou este chat.** A fonte MOBI/EPUB é extraída privadamente pelo `source-extract.py`, sem texto do livro em logs públicos.

```sh
node tools/editorial/agent.cjs run-book --book legion --edition original-en --adapter tools/editorial/codex-adapter.cjs --max-tasks 4
```

Depois de confirmar que a qualidade dos artefatos está aceitável, o mesmo comando pode ser executado sem `--max-tasks` para percorrer as unidades restantes, até ocorrer reprovação editorial, problema de quota, indisponibilidade do catálogo ou outro bloqueio legítimo. O executor **retoma do checkpoint**, sem refazer os artefatos aceitos.

- A primeira etapa é a Bíblia Musical do **livro inteiro** e requer análise semântica real.
- Cada unidade exige mapa privado, cues reais, crítica adversarial e alinhamento. Os cues devem usar somente **URI de gravação comprovadamente existente**, nunca IDs inventados. Sem acesso à gravação ou ao Spotify de catálogo, o processo deve parar.
- Quando a crítica identifica erro de energia/clima ou o QA de tempo falha, o orquestrador preserva o parecer privado e volta à seleção de cues. Após quatro reprovações, bloqueia a unidade para revisão editorial, sem promover estado.
- Não existe garantia de escuta efetiva dos áudios: qualquer alegação de áudio aprovado exige evidência separada. O teste com Codex CLI sobre uma obra real **ainda não ocorreu**, pois o PC autorizado está desconectado.

A execução de GitHub Actions valida **somente fixtures sintéticas**, não a qualidade artística. Nenhum comando acima publica playlists, altera a `main`, liga Supabase ou instala a PWA no A54.
