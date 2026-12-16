# Heresy Score — UX3A handoff
Data: 16/12/2026
Branch: ux3a/interface-contract
Código testado: 7a193be9b06a4668150f2cfac8a333eff9db2853
Base: UX2 encerrado em 007f1cd, docs/HERESY_SCORE_UX2_HANDOFF.md.
Status: preparação isolada validada nos cenários abaixo; integração real não autorizada.

## Entrega
prototypes/ux3a/index.html reutiliza layout.css e themes.css do UX2. contract.js normaliza snapshots versão 1; fixtures.js fornece apenas exemplos. HSPrototype.setSnapshot(raw) permite injeção local de dados sintéticos; getSnapshot retorna objetos congelados. Home seleciona leitura ativa ou última conclusão; biblioteca deriva coleções, busca e filtros do catálogo, renderiza inicialmente 24 livros e amplia em blocos de 24. Temas e preferências isolados em hs-ux3a-preferences-v1. Nenhum serviço externo.

## Contrato v1
Snapshot: version, collectionLabel, sync, activeId, lastCompletedId, books.
Livro: id único seguro, title, author, series, order, status (done/reading/new), progress inteiro 0–100, totalUnits/completedUnits opcionais, currentUnit, updatedAt, colors, artApproved/art (allowlist local), imperialNumeral, capabilities (reading/music/history/archive), archive.
Arquivo: id, name, kind (people/world), caption, tile permitido, unlocked=true obrigatório para retenção. Não enviar conteúdo bloqueado ao cliente. Aprovação de arte e desbloqueio são responsabilidade do motor, não inferências da UI. Não transportar tokens, logs privados ou mapas narrativos.
A UI não calcula progresso narrativo, não opera Spotify, não grava leitura. Ações atuais são demonstrativas; integração deverá substituí-las por comandos autorizados do controlador.

## Evidências
Edge Chromium / Playwright, clone temporário separado e servidor loopback, processo 11836 exit code 0, 29.33s.
320, 390, 430 e 1440 px: 3 temas × 4 cenários Home por resolução; 3 modos Biblioteca × 3 temas por resolução com 307 livros. 24 cards iniciais, 48 após expansão; pesquisa volume 300; filtro série de 100; Enter/Escape e retorno de foco; sem overflow horizontal nos pontos testados. Troca de tema preserva snapshot serializado. Registro bloqueado descartado; título HTML não cria img injetada; duplicata rejeitada e snapshot anterior preservado; objeto livro congelado. Zero pageerror, respostas HTTP >=400 e requisições externas observadas na suíte. 48 capturas (24 Home, 24 Biblioteca) em ux3a-captures no clone temporário heresy-ux3a-validation. Inspeção de quatro capturas representativas: 320 Archivum concluído, 390 Gótico em andamento, 1440 Archivum estante e Gótico lista.
## Limitações / riscos antes de integração
Não é certificação WCAG, Android físico ou teste de produção. Não medidos tempos de renderização, memória, leitor de tela, atualização concorrente, persistência após reload específica UX3A ou todas as entradas inválidas. Teste de HTML é amostra, não auditoria XSS completa. Movimento reduzido usado na suíte. Capa Caliban ainda apresenta atlas composto; tema imperial aparece no fundo do livro fictício; ordenação alfabética põe coleção fictícia primeiro; rótulo singular '1 exibidos' precisa ajuste. Aprovação artística não presumida. Direitos de capas oficiais permanecem pendentes; preservar assets originais. Paginação é expansão de DOM, não virtualização. Contrato ainda precisa distinguir com rigor ações de demo e dados injetados; reset/start atualmente acionam fixture. Identificadores de registros de arquivo devem ser resolvidos por livro; não confiar em IDs globais. Estados de progresso/unidades e permissões exigem revisão com M02 antes de uso real.

## Plano para autorização futura
1. Revisar contrato com M02: mapeamento de IDs reais, Prelude/Aftermath, estado local/cloud, capacidades e ações, sem migração.
2. Criar adaptador somente leitura sobre controlador existente, com projeção autorizada por livro e progresso; nunca copiar fixtures para produção.
3. Integrar componentes Home/Biblioteca incrementalmente com testes de regressão, fallback e rollback; preservar Dramatis Personae, Universo, histórico e mini-player existentes.
4. Conectar comandos de leitura/Spotify exclusivamente ao motor existente, com confirmação, recuperação e idempotência; não duplicar persistência.
5. Validar segurança antispolier antes da entrega ao cliente, acessibilidade, Android PWA/offline, cache, backups, retomada e sincronização multi-dispositivo.
6. Merge/deploy somente após autorização explícita e aprovação visual.
Nenhum merge, deploy, alteração de produção/M02 ou acesso a Supabase, Spotify ou dados reais nesta etapa.
