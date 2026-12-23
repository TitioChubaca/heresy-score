# Archivum 0.20 • candidata local da issue #12

Use Node 22 na raiz da branch candidata. O build exige um diretório novo.
Sirva apenas os arquivos gerados. A raiz do repositório contém a aplicação legada.

```bash
out=$(mktemp -d)/archivum
node tools/legion-reader/build.js "$out"
node tools/legion-reader/serve.js "$out" 43873 1
```

Abra `http://127.0.0.1:43873/index.html` em perfil de teste e mantenha a mesma origem para conservar seus registros. As portas 43871 e 43872 ficam reservadas ao piloto e à candidata anterior. Não instale sobre a PWA publicada. Os nomes de cache, a chave local e o formato de backup são exclusivos desta candidata.

Para gerar o kit Windows, execute `python tools/legion-reader/package-a54.py Archivum-020-A54-R2.zip` com um destino novo. A geração não aciona ADB. Com autorização para o ensaio físico, o lançador exige um único A54 conectado, usa reverse sem substituir mapeamentos e remove o encaminhamento ao encerrar normalmente. Não usa a instalação publicada.

## Recuperação de funções na R2

| Referência | Reuso e limites |
|---|---|
| c7e52d1, leitor C4 | Mesma sessão e mesmos registros. Atalho Leitura, navegação anterior/próxima e primeiro pendente, seletor com indicação de Spotify, tema persistente. |
| 39957fe, scripts/spotify-chapter-resume.js | Extrai locate para estimar faixa e posição com ajuste visual de 30 s. Não injeta OAuth, Spotify Connect nem comandos de gravação. |
| da706c1, projeção de LEGION_STATUS e conferência Spotify de 16 itens | catalog.json registra apenas chave, URI e durações da lista verificada. catalog.js valida identidade no registro M02B, contagem e somas antes de projetar o catálogo. Novas playlists exigem nova verificação e build. |
| 39957fe, debrief e histórico | Notas durante leitura, sete avaliações, busca por unidade, texto e avaliação, total e média. Sem acesso ao arquivo narrativo de produção. |
| M01B, M02C, C4 e D1 | Backup local, cancelamento, reabertura e preservação de rascunhos em transições. O formato local aceita os campos anteriores. A candidata antiga pode rejeitar backups com os novos campos. |

Fora do pacote ficam arquivo narrativo e retratos, autenticação, criação ou edição de playlists, reprodução automática, controle remoto, dados de usuários e migração. O catálogo é uma fotografia técnica, sem certificação artística ou atualização em tempo real.

## Demonstração

1. Em Biblioteca, selecione Legion e Parte I, capítulo 3. Use Iniciar e abrir Spotify. O estado é gravado antes de abrir o link. O relógio continua ao sair da página.
2. Confira o destino de Abrir no Spotify. O link externo é opcional e requer rede. Para QA isolado, use o teste abaixo que intercepta o clique. O aplicativo não observa nem controla o player.
3. Volte ao leitor, pause, retome e confirme a conclusão. Escolha a intensidade, abra Avaliação detalhada, escreva uma nota e toque em Salvar notas. Confira o histórico e o progresso.
4. Em Backup exporte o JSON e guarde-o em local privado. As notas estão em claro. Restaure apenas em perfil vazio da mesma versão. Não há mesclagem, migração, conta ou sincronização.
5. Compare com Parte II, capítulo 3. A leitura continua disponível sem herdar a playlist da Parte I.

Para corrigir um início errado, pause e cancele. O backup preserva a sessão cancelada sem contabilizar conclusão. Para corrigir uma conclusão, selecione a unidade recém-concluída e use Reabrir leitura em até 48 horas. Por segurança, só a última conclusão do livro que também seja a unidade de maior índice concluída é elegível. A sessão volta pausada. Cancelar recupera o registro original. Concluir novamente mantém notas, avaliação e o registro anterior no backup. Exporte regularmente, pois o armazenamento do navegador tem limite e pode ser removido.

## Origem dos componentes e limites

| Referência | Decisão |
|---|---|
| 39957fe, index.html e sw.js | A aplicação publicada inclui dados e integrações legadas. Nenhum desses dois arquivos entra na distribuição. |
| b227951, tools/legion-reader e scripts/legion-registry.js | Base do piloto local com quatro livros e 93 unidades. Mantém arte simbólica e biblioteca sem narrativas futuras. |
| 3823564, scripts/reading-engine.js | Reutiliza o motor M02C. A política local preserva evidências sem fabricar recibos remotos. |
| 3015965, tests/labs/m02d4a/arq01b2-sw.js | Cache com hashes e retorno à primeira geração dentro da candidata. |
| 8bf929e UX3B3 e 5094776 SEC02B3 | A interface sintética e as concessões de narrativa não são dados reais. O build usa apenas a estrutura autorizada, sem mapas privados. |
| d77a743 ARQ01D2 | Identidade e CAS/RLS permanecem fora da candidata. |
| 65f1ddf9, docs/editorial/LEGION_STATUS.json, issue #11 | Somente legion/p1-ch03 possui URI e catálogo verificados nesse recorte. Sem aprovação de áudio ou alinhamento. Não há descoberta automática de links. |

## Verificação

Execute os passos de .github/workflows/ci.yml. Para o E2E local com Playwright Python instalado, use `python3 tools/legion-reader/browser.py /usr/bin/chromium`. O script cria perfis temporários, verifica o destino sem contato externo e testa reinício offline, feedback, cancelamento, backup, atualização e reversão. A validação física no Galaxy A54 e a abertura real do aplicativo Spotify dependem de autorização separada.
