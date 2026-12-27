# Heresy Score · Archivum v0.20 integrado

Revisão iniciada em `6ba971f` com a atualização de I/7–8 de `9bff0ed` no PR #14 conforme [direção de produto da issue #12](https://github.com/TitioChubaca/heresy-score/issues/12#issuecomment-8109751146). Candidata de uso local. A v0.19.1 permanece estável e o piloto anterior continua na porta 43875.

## Um único ensaio após autorização

1. No PC, com o checkout desta revisão, Node 22 e Android Platform Tools, abrir `tools/legion-reader/Piloto-A54.cmd`. O lançador exige um único SM-A546 autorizado, recusa mapeamento ocupado e serve a interface em loopback. O comando não instala aplicativos. No Chrome do A54, a origem nova será `http://127.0.0.1:43876/index.html`. Não remover o piloto anterior. Usar somente um perfil de teste vazio.
2. Conferir **Configurações · Archivum v0.20**, esperar a indicação de disponibilidade offline e abrir **Biblioteca → Spotify · Legion**. Selecionar a unidade desejada. Não há capítulo pessoal presumido. Verificar a lista, iniciar, tocar no Spotify, voltar e pausar. O relógio é independente. Sem Connect, registrar faixa e tempo manualmente. Se uma abertura combinada for bloqueada, usar o link persistente.
3. Retomar, marcar uma transição, anotar, concluir e avaliar. Conferir o histórico, exportar uma vez e reabrir offline. O backup JSON contém dados em claro. Salvar ou pausar antes de fechar a aba. No PC, Enter encerra o servidor e retira o mapeamento temporário.

## Integração e limites

- Capas, lista e estante usam o catálogo M02 e a busca UX3B3. Temas, modo visual e seleção são locais. Progresso mede unidades concluídas, incluindo abertura e epílogo. O leitor não contém o texto do livro.
- O painel **Curadoria e ritmo** reutiliza o cálculo de 135, 145 e 165 palavras/min da branch editorial, HSScoreAlignment e HSMusicQA. O tempo do relógio só vira uma estimativa de ritmo após conclusão. O indicador não mede páginas lidas. A comparação histórica de VI/17 reproduz a queda do desvio máximo de 244 para 9 segundos. Nenhum resultado temporal certifica áudio. O painel apresenta famílias, recorrências e lacunas de evidência quando existem dados. A Bíblia de Legion e o benchmark musical integral continuam pendentes.
- A pasta de distribuição não contém o acervo bruto. A primeira consulta de cada nível do arquivo e da análise por unidade precisa do servidor com checkout confiável. Para a pasta separada, gerar com `python3 tools/legion-reader/package-a54.py --directory PASTA_NOVA` e definir `ARCHIVUM_CHECKOUT` apontando para esta revisão no PC. Usar o lançador no próprio checkout evita essa configuração. Projeções consultadas ficam disponíveis localmente conforme o armazenamento do navegador. O cache do service worker contém apenas a interface. O servidor local não autentica um operador que forja requisições. Não hospedar material privado nele.
- O manifesto anterior à correção estrutural de Legion (a795905) tem SHA-256 `9ae37656ec2254368fd1b7299965def1ab409a8e68a8459c1bdf7b0b930096df`. A origem separada não transfere perfis, playlists ou contas. Sem migração real, merge ou deploy.

## Compatibilidade estrutural de Legion · #11

O sumário e o corpo do MOBI confirmam abertura, 13 capítulos na Parte I, 12 na Parte II e epílogo. O registro agora soma 94 unidades em quatro livros. A divisão de I/12 e I/13 usa a contagem lexical do diagnóstico local, com parágrafos iniciados por aspas. As demais contagens permanecem estimativas históricas. Para verificar a estrutura privadamente, executar `python3 tools/legion-reader/editorial-check.py CAMINHO_DO_MOBI` com lxml.

As chaves musicais usam livro e identificador da unidade. O formato Archivum original com 26 unidades é interpretado em memória pelo mapa congelado de IDs. As posições 1–13 permanecem iguais, 14–25 correspondem a II/1–12 nas posições 15–26 e 26 passa a 27. A unidade 14 nova fica pendente. Exportações normalizadas usam `hs-archivum-backup-020-27`. A leitura não grava a conversão. Uma próxima gravação explícita usa o formato novo, incompatível com o leitor antigo. Preservar o original. Não reutilizar tabelas ou diários remotos indexados por número sem identificar a versão de origem. O SQL alterado é exclusivo do laboratório descartável.

## Base e evidência

A referência funcional é main em 39957fe. A R2 estava em 80652c7. A comparação usa index.html, scripts/book-backup.js, scripts/spotify-chapter-resume.js e data/visual-registry.js da main. O motor isolado de leitura é experimental. A implementação combina os módulos de leitura e persistência M02A–C, o adaptador M02D2A, os contratos de transporte, o motor M02D3C, o laboratório PostgreSQL M02D4A e a composição de identidade ARQ01B1. Mantém a interface e o fluxo de R2. A aprovação editorial de playlists na issue #11 continua independente.

**Paridade local** significa que a operação foi observada com entradas de teste. **Parcial** indica uma diferença concreta. **Sandbox** indica integração apenas com identidades sintéticas e destino descartável. **Não autorizado** refere-se ao escopo desta execução. Nenhuma contagem abaixo comprova funcionamento em um aparelho físico.

| Capacidade e referência v0.19.1 | R2 | Candidata P0 | Evidência ou limite |
|---|---|---|---|
| Biblioteca, leitor e cronômetro em index.html, book-state e reading-engine | 93 unidades, navegação por parte e capítulo | Paridade local, preservados IV–VII, seleção e pausa, recuperação após fechar, notas em andamento, tempo concluído, data do último registro e sessão atual por livro | browser.py, contracts.test.js |
| Seleção de trilha, spotifyEnsurePlaylist | Um vínculo de catálogo e estimativa offline | Parcial. Validação de ID por livro e unidade, URI ou URL longa, escolha paginada em Minhas playlists, confirmação pessoal, vínculo no backup. Um vínculo pessoal substitui o de catálogo somente naquela unidade | catalog.test.js e integrated.py cobrem 94 chaves, isolam I/3 de II/3 e I/5–8 da Parte II. Sem lista cadastrada, continua disponível a leitura independente |
| Início, spotifyStartPlaylist | Link e retorno sem controle | Parcial. Iniciar e abrir Spotify confirma antes a gravação da sessão e aciona um link HTTPS. Iniciar + tocar usa player autenticado e contexto da unidade. Iniciar simples preserva a escolha de ler sem música | Abertura e retorno testados em aba interceptada. A decisão de abrir aplicativo, navegador ou pedir interação é do ambiente Android |
| Player, refreshPlayer e spotifyPlayback | Sem API | Parcial. PKCE S256, estado temporário, renovação em memória, seleção de aparelho, pausa e retomada, próxima e anterior, consulta, seek ±30 s, vínculo opcional ao relógio e pausa na conclusão | Leitura antes e depois dos comandos. Troca de playlist bloqueia comandos relativos. HTTP 204 sozinho não confirma áudio. Não há monitoramento contínuo em segundo plano |
| Posição, spotify-chapter-resume.js | Referência pelo tempo e ajuste visual | Parcial. Guarda URI e posição observadas por ação, pausa acoplada confirmada ou leitura passiva em primeiro plano. O botão Retomar leitura no ponto salvo retoma o relógio e pede reprodução após conferir lista, contagem conhecida e unicidade da faixa. O relógio continua se o player não confirmar. Reutiliza locate para estimativa independente e ajuste pelo relógio | Ponto salvo persiste na reabertura e no backup. Duração desconhecida, item ausente ou ambíguo bloqueia a recuperação precisa |
| Final protegido, spotifyFinalCue | Referência manual à faixa opcional | Parcial. Final opcional só para catálogo com cauda separada, contagem e durações conferidas na mesma ordem. Vínculo pessoal não herda esse índice | player.test.js. Duração coincidente não certifica versão da gravação |
| Construção e edição automática de listas, spotifySyncChapter | Ausentes | Regressão conhecida e escrita real não autorizada. O leitor não cria listas, não substitui itens e não renomeia qualquer playlist | Diferença de implementação e de escopo. Nenhuma evidência de proibição geral da API |
| Notas, feedback, histórico e scene-transition-markers | Avaliações detalhadas, histórico pesquisável | Paridade local nos fluxos testados. Sete critérios, avaliação corrigível por URI de faixa observada, duas marcas temporais, busca por faixa, artista, avaliação e marca e revisão da unidade. A anotação acompanha a transação de pausa ou marca | Arquivos contracts.test.js e integrated.py. As marcas temporais não contêm narrativa |
| Cancelar, reabrir e preservar registros | Reabertura conservadora e arquivo de cancelamentos | Paridade local. Reabrir preserva avaliações, posição, notas e marcas. Cancelar reabertura restaura a conclusão. A última conclusão elegível precisa ser a de maior índice em até 48 horas | Não converte tempo de sessão cancelada em conclusão |
| Dramatis Personae, visual-registry e arquivo | Sem painel operacional | Parcial. Fichas pesquisáveis, filtros de grupo e tipo, pesquisa em fatos liberados, vínculos de V e VI, 16 retratos originais de Fulgrim, ampliação de arte de Caliban e fichas pessoais nas notas. 26 entradas em IV, 38 em V e 19 em VI com liberação progressiva | Sem acervo editorial liberado para VII, sem imagens externas ou inclusão de material futuro de Legion |
| Proteção de spoilers | Apenas estrutura | Parcial. Prefixo contíguo por livro, fatos e relações filtrados, pranchas de VI somente a partir da quarta unidade. Reabertura reduz o nível visível | O servidor local verifica a origem. O nível pedido pelo perfil local não é prova de autorização remota |
| Backup e recuperação, book-backup.js | JSON Archivum, restauração vazia | Parcial. Conferência de ausentes e ocupados para Archivum e legado v4. Restauração exata só de Archivum em destino vazio. Validação de vínculos, marcas e tamanho em bytes | Permite adicionar conclusões ausentes do mesmo perfil Archivum, sem sessão ativa. O legado fica em prévia. O JSON contém notas e vínculos em claro. Não inclui tokens da sessão |
| Identidade e sincronização, cloudPushChapter e cloudPullLogs | Somente local | Sandbox. Perfil sintético real do motor local, cópia isolada, identidade, HTTP local, CAS, políticas por linha, recibos, conflito, recuperação após perda de resposta e encerramento após reabertura | sync-sandbox.js e contrato PostgreSQL. A PWA não sincroniza com Supabase. Autenticação real, migração e deploy não autorizados |
| Auditoria de música, telemetria e curadoria | Uma lista conferida | Parcial. Preserva a distinção entre catálogo, vínculo pessoal e qualidade editorial | Não recupera todo o painel editorial legado. Não atribui validação musical a I/5 ou qualquer capítulo por inferência |

## Contrato Spotify e limites de evidência

A projeção inclui Legion I/3 com 16 itens e durações, além das quatro listas privadas abaixo. A evidência de ordem vem da issue #12. Não houve consulta à conta. O catálogo contém apenas identificadores e contagens das novas listas, sem títulos, cenas ou durações estimadas. Essa confirmação não representa aprovação artística.

| Parte I | Chave interna | ID Spotify | Faixas |
|---|---|---|---:|
| 5 | legion:p1-ch05 | 2jfRvtEJhRVRE80FesUinY | 13 |
| 6 | legion:p1-ch06 | 0FBFOlTm2DXRplGmkLNxcG | 12 |
| 7 | legion:p1-ch07 | 3GxL1oOUtCdlXbLhwzDlE0 | 17 |
| 8 | legion:p1-ch08 | 4mddvxRoiHHj99CJ1OmD1P | 9 |

A abertura ocupa a primeira posição do registro. A resolução exige coincidência de livro, unidade com parte e capítulo, e índice. O link HTTPS é entregue ao sistema em resposta ao toque. No Android há também um link intent explícito com destino com.spotify.music e fallback HTTPS. Não há Web Playback SDK. PKCE autoriza chamadas à Web API para controlar um player Spotify Connect disponível. Para retomar em outra lista ativa, o leitor pode selecionar o ponto salvo explicitamente. A opção de continuar o player sem reposicionar exige o mesmo contexto.

O aplicativo não reconstrói vínculos a partir do nome de uma faixa. O destino de qualquer ação é a chave livro + unidade. O modo externo não exige credencial e não promete Play. A opção de controlar o player durante a leitura dura a sessão e não bloqueia o salvamento local se o Spotify recusar a operação.

O fluxo autenticado utiliza um Client ID público, redirecionamento registrado no caminho /index.html da origem de teste e os escopos user-read-playback-state, user-modify-playback-state e playlist-read-private. Não há segredo embutido. Credenciais duram a página. Recarregar ou voltar em outro contexto de navegador pode exigir nova autorização. Esse é um limite da integração atual. A API de controle pressupõe conta elegível, Premium e player disponível. Dispositivo restrito, autorização, modo do aplicativo, acesso aos itens e limites de chamadas podem impedir operações. A posição estimada não considera mudanças externas, repetição ou reprodução aleatória.

O ambiente devolveu HTTP 403 na consulta à documentação pública, inclusive na tentativa com permissão ampliada. Essa recusa não veio de uma reprodução real. Os testes demonstram como o código trata respostas simuladas e não permitem confirmar as regras vigentes de uma conta. A conferência independente pode usar as referências de [PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow), [redirecionamento](https://developer.spotify.com/documentation/web-api/concepts/redirect_uri), [reprodução](https://developer.spotify.com/documentation/web-api/reference/start-a-users-playback), [posição](https://developer.spotify.com/documentation/web-api/reference/seek-to-position-in-currently-playing-track) e [itens](https://developer.spotify.com/documentation/web-api/reference/get-playlists-tracks).

## P0-A · comparação de comportamento

| Caminho | main 39957fe | Candidata e evidência |
|---|---|---|
| Abertura externa | index.html L333–360 e scripts/spotify-chapter-resume.js tentam abrir a URL, inclusive por chamada diferida e com alternativa genérica | Abertura combinada após salvar, link direto e intent por toque apenas quando há ID. browser.py inspeciona pacote e URL de retorno ao navegador. Um intent não prova resolução pelo Android nem reprodução. Pode ser preciso tocar em Play. |
| Conta e player | index.html L214–217, 255 e 297–315 usa autorização, renovação persistente e chamada automática ao player quando disponível. Pede também edição de listas | O início com áudio é uma escolha explícita. PKCE por página recusa parâmetros duplicados, estado vencido e revisão local alterada. Sem permissão de editar playlists. Concessão, validade do redirect e execução em Connect continuam sem homologação. Autoplay incondicional por link não é suportado pelo fluxo. |
| Retorno e posição | index.html L299–308 e 360 consulta o player a cada 12 s, filtra contexto e salva posição | music-ui.js volta a consultar em foco, pageshow, visibilidade e reconexão. A cada 12 s consulta somente em leitura visível ativa. Não envia Play ao retornar. Ignora amostras obsoletas, privadas, restritas, sem tempo válido ou de outro contexto. O teste integrado preserva texto e foco. O player pode avançar enquanto a PWA estiver suspensa. |
| Comandos | Controle via Web API e ajuste de ponto, sem SDK nativo | player.test.js cobre ações vedadas, resposta 204 sem troca observada e espera após 429. integrated.py usa dados simulados. Uma releitura inconclusiva não dispara repetição cega. Sem inferência de som audível ou rejeição real da conta. |

## P0-B · alcance da autenticação

No laboratório, GET /identity resolve o leitor pelo Bearer emitido no servidor local. O diário de operações fica vinculado ao leitor e ao perfil. Os testes cobrem revogação (401), identidade divergente (403), perda de rede, reconexão, perfil alterado e conflito. Os recibos SQL permitem consultar um envio cujo retorno se perdeu. Não há senha, token pessoal nem chamada a Supabase Auth. A homologação de Auth e RLS hospedados depende de ambiente de teste autorizado com usuários sintéticos e políticas verificáveis. A PWA continua local e não oferece sincronização remota.

## Limites dos dados e da distribuição

O acervo histórico fica fora do shell e de seu service worker. O primeiro carregamento de cada nível requer o servidor local. A última projeção pode ficar no armazenamento local para o nível correspondente. A remoção do cache ao regredir não desfaz a visualização anterior. Quem controla o PC ou modifica chamadas locais pode ler o acervo histórico. A implementação não deve ser usada como servidor de material privado. Sessões do laboratório e do leitor usam origens distintas. As portas 43871, 43872, 43873 e 43875 estão reservadas. O lançador do piloto usa a porta 43876 e inclui o módulo do acervo. A execução física depende de autorização posterior.

O banco de teste nasce com credencial aleatória e aceita apenas loopback. A ponte usa papéis sintéticos. A confirmação de uma cópia de teste nunca transforma o perfil local em um registro sincronizado. O teste recupera o registro validado em outro perfil descartável, conserva o original e rejeita a restauração sobre perfil ocupado. A prévia v4 na PWA é somente leitura. O contrato SQL em tests/labs não é uma migração Supabase.

## Pendências para lançamento e migração

- **Para uso diário em substituição à v0.19.1** faltam a validação do caminho de autorização e reprodução em conta elegível, a confirmação do comportamento de retorno no Android e a cobertura de migração do histórico real. As simulações validam os comandos, a interface e o tratamento de erros. O resultado da conta e a entrega de som permanecem desconhecidos.
- **Para ativar sincronização real** faltam autenticação hospedada, integração da PWA com esse serviço e verificação do destino em ambiente autorizado. O laboratório descarta o banco. A identidade local do JSON impede mistura acidental de perfis, sem autenticar arquivos.
- **Diferenças de paridade** incluem edição automática de playlists, painel de auditoria completo e acervo editorial de Legion. A abertura das quatro listas existentes independe dessas funções. Não há player próprio em segundo plano.
- **Conversão isolada** em legacy-sandbox.js cria nova identidade e projeta conclusões compatíveis de IV–VI, tempo, notas e avaliações. Uma sessão recuperável volta pausada no instante de pausa ou exportação, com notas e avaliações de faixa compatíveis. Rejeita ambiguidades e reaberturas pendentes. Descarta credenciais e confirmações remotas. Um recibo local vincula proprietário sintético, SHA-256 dos bytes de entrada e cópia validada. Repetir a mesma entrada no mesmo destino devolve a mesma identidade. Uma entrada diferente é conflito. Não cobre variantes antigas de feedback ou telemetria de forma integral. O módulo não é distribuído com o leitor.

## Evidência histórica do piloto anterior e reprodução

- Node 22. Os 19 scripts de regressão do CI de origem passaram. A bateria adicional de 128 testes Node passou sem pulos. Três testes de áudio sintético passaram. Os testes da interface legada são uma referência de regressão separada dos testes da candidata.
- Chromium móvel em browser.py confirmou gravação antes de abrir a lista, duas abas, navegação, temporizador, modo offline, reinício, download, restauração em perfil vazio, atualização e retorno do cache. A reversão agora aguarda a confirmação do cache íntegro. Um ensaio adicional recusou o cache incompleto e confirmou a mesma geração no HTML e no código em três recargas offline após reversão válida. Em integrated.py, todas as chamadas externas foram interceptadas. O teste confirmou os oito destinos de início e retomada, quatro contextos Connect e recusa de contagem divergente. Exercitou autorização simulada, aparelho, playlist, seek, retomada, nota em andamento, marca temporal, avaliação, outro contexto, dispositivo restrito, 403, 204 sem confirmação, histórico, backup, prévia v4, retorno ao leitor, fichas e reabertura.
- PostgreSQL 17.12 descartável. As 12 verificações M02D4A passaram, além da integração do perfil Archivum com dois leitores, falha de comunicação após commit, verificação sem reenvio, restauração isolada, divergência e revisões 1, 2 e 3 de Legion II/3. Também passou a conversão de uma conclusão sintética v4 em IV/17 com restauração, envio e leitura isolados. O executor espera o fechamento dos canais do psql antes de interpretar os resultados. O cluster foi removido pelo executor.

A bateria está em .github/workflows/ci.yml. Para repetir o trecho de integração em um Linux com Node 22, Playwright Python, Chromium e binários do PostgreSQL disponíveis, use a raiz do checkout. Não forneça URL de banco, conta ou arquivo pessoal.

```bash
node --test tests/m01b-backup-protection.js tests/m02{a1,a2,a3,b1,b2,c,d1,d2a,d2b,d3a,d3b,d3c-consolidated}-*.js tools/legion-reader/*.test.js
python3 tools/legion-reader/browser.py /usr/bin/chromium
python3 tools/legion-reader/integrated.py /usr/bin/chromium
HS_PG_BIN="$(pg_config --bindir)" HS_ARCHIVUM_SANDBOX=1 node tests/m02d4a-postgres-contract.js
```
