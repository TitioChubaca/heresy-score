# HERESY SCORE — M01A HANDOFF
Data: 10/12/2026
Status: base isolada executada com sucesso; cobertura complementar ainda parcial; M01B não autorizado.
Base: 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a (0.19.1).
Branch: m01a/safety-tests.
Commit de testes: 33a036e3fdf34c73776ece44cd65eaa103402059.
Main conferida após o commit: permanece na base.
Nenhum merge, deploy, acesso a Spotify/Supabase, mudança funcional ou dado real.
Repositório público: novos arquivos usam somente dados sintéticos e não incluem fontes privadas, credenciais ou conteúdo narrativo.

## Evidência e cobertura
CI existente: 19 scripts JS registrados, não executados nesta etapa.
Novos testes: tests/m01a-safety.js (quatro casos): recarga e isolamento de livros/associações, sessão pausada persistida, rejeição de backups inválidos, cancelamento de importação e exclusão de credenciais de exemplo.
Executar na branch isolada com Node 22: node --test tests/m01a-safety.js.
Executar também os comandos existentes em .github/workflows/ci.yml, após revisão de ausência de serviços externos.
Nenhum resultado aprovado ou reprovado nesta rodada; não confundir inspeção com execução.
Bloqueios: clone no ambiente local falhou por DNS; dispositivo remoto offline; CI atual dispara em main ou pull_request, não na branch.
M00 handoff não encontrado no caminho raiz consultado no commit base (404); recuperar localização antes de concluir.

## Matriz de proteção
1. Progresso/histórico: book-state-v4, reading-recovery-v0183, novo teste de recarga.
2. Isolamento: book-state-v4 e novo teste.
3. Backup: backup-restore-v2 e dois novos testes; roundtrip completo ainda pendente.
4. Playlists: reader-ux-v3, book-state-v4 e novo teste.
5. Cronômetro: recuperação e persistência pausada cobertas parcialmente; relógio controlado, pausa/retomada real pendentes.
6. Spoilers: CI inclui testes de arquivo visual, busca e segurança narrativa; cobertura de todos os caminhos não verificada.
7. Preparação: bookvi-read-ahead existente usa simulações; falhas/retry e ausência de chamadas play precisam de teste explícito.
8. Versões: app-integration e reader-ux-v3.
9. Falha de conexão: cenários simulados específicos ainda pendentes.
10. Regressões: suíte existente + novos casos, sem execução comprovada.
Android real, cache/update PWA, sincronização autenticada e reprodução real: verificações posteriores, somente com autorização.

## Riscos observados por inspeção
- Backup exporta cópia ampla de books e remove apenas algumas propriedades de primeiro nível por livro. Ausência de segredos aninhados não está demonstrada; testar com campos sintéticos antes de qualquer alteração.
- Importação aceita registros com pelo menos um campo reconhecido e não valida todos os campos; testar valores inválidos e propriedades extras. Não afirmar defeito em execução.
- Importação altera memória antes de save; comportamento em falha de persistência precisa de teste.
- book-state.js possui catálogo fixo e migração com regras específicas de livros; separar catálogo e estado futuramente sem mudar chaves persistidas.
- Testes existentes usam mocks e verificações textuais; complementar com testes comportamentais.
- Nenhum defeito confirmado por execução nesta etapa.

## Ordem recomendada (proposta, não autorizada)
Primeiro concluir M01A: recuperar M00, executar suíte offline e acrescentar cenários faltantes de falhas, timer, spoiler e preparação. Registrar resultados por teste.
M01B, após aprovação: separar contratos de estado e persistência, catálogo, sincronização e adaptadores externos; depois leitura/timer, proteção narrativa e apresentação. Mudanças pequenas com testes antes/depois. Preservar compatibilidade e identidade visual. Não implementar expansão comunitária ou novas fontes narrativas ainda.

## Atualização após conexão Desktop Commander
Clone temporário isolado, Node 24.19.0. Os 19 scripts JS registrados no CI passaram (19/19); verificação de sintaxe JS sem falhas. Os quatro testes iniciais e o novo teste de preparação offline passaram (5/5), commit adicional 39f5985d0b2a22ec92383adb8ea095e1d393f289. O novo teste simula desconexão, rejeição, nova tentativa explícita, preservação de ponteiro e ausência de leitura iniciada. Nenhum arquivo EPUB/MOBI/private_extracted rastreado encontrado na cópia. Sem alterações funcionais. Os bloqueios de execução acima foram superados; resultados anteriores de pendência são históricos. Não foi executado CI remoto nem compilação Python; Node 22 do CI não foi reproduzido. Faltam relógio controlado, roundtrip completo, falhas de persistência/cloud, auditoria profunda de spoilers e segredos aninhados, recuperação do M00 e testes Android/autenticados. Nenhum defeito novo confirmado por execução. Recomenda-se concluir essas lacunas antes de iniciar M01B. O teste p2-regression.js não integra os 19 scripts do CI e não foi executado.

## Rodada aprofundada — resultados executados
Commit 3a2fae088b18adb8c6d955b54b359b4d8230b018: tests/m01a-deep-safety.js. Node 24.19.0, clone temporário. 3/5 aprovados: relógio controlado (15s + pausa 90s + 5s = 20s), roundtrip de logs entre livros preservando existentes, falha simulada de consulta cloud preservando histórico. 2/5 reprovados intencionalmente mantidos como contratos de segurança: HS-001 exportação inclui campo de credencial sintético aninhado (não comprova exposição real); HS-002 falha simulada de save após importação deixa registro novo em memória apesar de mensagem de erro. Nenhuma correção funcional. Sintaxe do novo arquivo aprovada. Consolidado: 19/19 scripts anteriores, 8/10 novos casos, 2 falhas conhecidas. Prioridade proposta alta para ambos antes de expansão. M01B recomendado inicialmente como correções pequenas de segurança, com autorização do Hub, antes de extrair estado/persistência; manter testes vermelhos como critérios de aceitação. Android, serviços autenticados, Node 22, auditoria profunda de spoilers e relatório M00 ainda pendentes. Não confundir testes de funções extraídas do HTML com execução integral no navegador.
