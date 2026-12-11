# HERESY SCORE — M01A HANDOFF FINAL
Data: 10/12/2026
Status: M01A encerrado com duas falhas conhecidas reproduzíveis; M01B aguarda autorização do Hub.
Base: 39957fed7b6e1c581ec99cd89dc1fc5c4f74220a (0.19.1).
Branch: m01a/safety-tests.
Último checkpoint antes desta consolidação: 617b5d995f2de81597a734a33accd5abcc50af70.

## Evidência e integridade
- Main conferida no commit base. Comparação base/branch: 6 commits anteriores a esta consolidação, zero atraso, somente três arquivos de testes adicionados e este documento. Nenhum arquivo funcional alterado.
- Nenhum merge, deploy, acesso autenticado ao Spotify/Supabase, dado real manipulado ou custo. Repositório público; fixtures exclusivamente sintéticas.
- Execução anterior no clone temporário Windows, Node 24.19.0: 19/19 scripts JS registrados no CI aprovados, zero erros de sintaxe JS; 8/10 novos casos aprovados.
- Consolidação: nova execução conjunta dos três arquivos M01A no commit 617b5d9 confirmou 8 aprovados, 2 reprovados, 0 ignorados/cancelados; código de saída Node 1. Os dois testes originais permanecem inalterados (blob 6a21a51f8392c8fdc358a2d944a81a889bf4672a).
- Não houve nova execução dos 19 scripts nesta consolidação: resultados anteriores permanecem aplicáveis à mesma base funcional, mas não representam CI remoto aprovado.
- Comando de reprodução: node --test tests/m01a-safety.js tests/m01a-offline-preparation.js tests/m01a-deep-safety.js
- Suíte anterior: comandos node tests/... de .github/workflows/ci.yml. Não abrir PR ou disparar deploy para executar testes.

## Defeitos confirmados (prioridade alta proposta)
HS-001: exportação copia books amplamente e elimina apenas propriedades selecionadas no primeiro nível. O teste backup should exclude synthetic nested credential fields demonstra inclusão de marcador fictício aninhado. Não comprova exposição real.
HS-002: importação modifica logs em memória antes de save. O teste failed backup save should leave in-memory history unchanged demonstra que uma falha simulada deixa registro importado apesar de mensagem de erro. Não comprova perda real de dados.
Ambos em tests/m01a-deep-safety.js, sem skip, todo ou alteração de asserções.

## Cobertura e limitações
1. Histórico e separação entre livros: migração, troca, recarga e sessão pausada aprovadas.
2. Backup: export/import de logs entre livros, preservação de registros existentes, cancelamento e rejeição de entradas inválidas aprovados; HS-001 e HS-002 reprovados.
3. Playlists: associação por livro/unidade e ponteiro preservados nas simulações.
4. Cronômetro: relógio controlado, pausa e retomada aprovados (15s + pausa 90s + 5s = 20s).
5. Spoilers: testes existentes de busca e arquivo visual aprovados; auditoria de todos os caminhos não realizada.
6. Preparação musical: simulações de desconexão, falha, tentativa explícita e preservação de leitura/ponteiro aprovadas; não demonstram comportamento de serviço real.
7. Versões: integração, precache e sintaxe JS aprovados.
8. Cloud: consulta rejeitada simulada preserva histórico; não cobre todos os cenários concorrentes ou de gravação.
9. Node 22 do CI, compilação Python e p2-regression.js (fora dos 19 scripts CI) não executados. Android real, cache/atualização PWA e serviços autenticados pendentes.
10. M00 handoff não encontrado na raiz do commit base (404); recuperar antes de reformas arquiteturais amplas. Clone anterior não encontrou EPUB/MOBI/private_extracted rastreados; não equivale a auditoria completa de segredos.

## Revisão de prontidão
Nenhum impedimento crítico adicional identificado para INICIAR correções locais e isoladas de HS-001/HS-002. Isso não certifica ausência de outros defeitos. Antes de modificar, revisar contrato de backup v3/v4, campos legítimos (notas, duração, feedback, telemetria, sessões/reabertura) e função save/persistActive; validar entradas e propriedades extras. Importação permissiva e falha de persistência exigem atenção no escopo de backup; evitar ampliar escopo para reescrever estado. Não tratar limitações de Android/CI/M00 como bloqueio de início, mas exigir validação compatível antes de qualquer proposta de integração/publicação. Não compartilhar backups reais em repositório público.

## Plano M01B — proposta, NÃO autorizada
1. Criar branch separada a partir do checkpoint final M01A; manter M01A e main congeladas. Reproduzir 2 falhas, usar dados sintéticos.
2. HS-001: revisar formato exportado; adotar seleção explícita de campos portáveis e sanitização de estruturas aninhadas, preservando compatibilidade de logs v3/v4. Acrescentar testes de segredos fictícios em níveis diferentes e de preservação de conteúdo legítimo. Não remover dados do estado real.
3. HS-002: preparar restauração em cópia isolada; definir commit/rollback consistente entre state.done, books e armazenamento; assegurar falha não deixa alteração parcial, e tentativa posterior não duplica nem sobrescreve logs. Testar falha e sucesso, múltiplos livros, reabertura, retry e preservação dos existentes.
4. Executar os 10 casos originais sem flexibilização (10/10 esperado), todos os 19 scripts anteriores e novos casos; verificar sintaxe, Node 22 quando disponível e diff restrito. Documentar evidência e pendências. Se surgirem defeitos fora do escopo, registrar e não corrigir automaticamente.
5. Entregar checkpoint M01B ao Hub, sem merge/deploy/serviços reais. Validação Android isolada com dados sintéticos somente mediante autorização apropriada. Não iniciar modularização antes da aprovação.
Critério de aceite: HS-001 e HS-002 verdes por correção real, nenhuma regressão conhecida nos 19 scripts anteriores, compatibilidade de backup preservada, nenhuma mudança de produção. A aprovação de testes não autoriza publicação.

## Histórico de commits M01A
33a036e: testes iniciais; e73f0ac: checkpoint parcial; 39f5985: simulação offline; e065b6c: resultados; 3a2fae0: testes aprofundados; 617b5d9: defeitos reproduzidos. Esta consolidação altera exclusivamente o handoff.
