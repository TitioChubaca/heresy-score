# Legion Lab | Piloto pessoal local no Galaxy A54

21/12/2026 · [Gate físico](HERESY_SCORE_LEGION_ANDROID_GATE.md) encerrado em `882b6f7926a0956bed63d358c01ae1ba8e1fb2a9`. Branch documental `legion/personal-local-pilot`. Nenhuma mudança na aplicação.

## Uso diário

1. Abra **Legion Lab** pelo ícone no mesmo perfil do Chrome. Espere 0/26 apenas na primeira instalação. Não lance leituras anteriores. Se já havia progresso e ele sumiu, pare e siga a recuperação.
2. Antes de uma nova sessão, use **Backup → Exportar backup** e confirme que o JSON apareceu em Downloads. O botão fica inativo antes da primeira gravação. Guarde cópias privadas datadas, de preferência também fora do aparelho. O arquivo contém notas em claro.
3. Abra **Continuar leitura** e confira Parte e número. O seletor pode sugerir uma unidade anterior ainda vazia. Toque em **Iniciar** apenas quando começar a ler. Para ouvir a playlist existente, abra-a separadamente no Spotify se quiser. O piloto não conecta serviços nem altera playlists.
4. **Pausar** interrompe o cronômetro. Fechar ou bloquear a tela com sessão ativa mantém a contagem. Confira a hora do telefone antes de retomar. Evite ajustes de relógio durante a sessão. Se aparecer bloqueio, feche a outra aba e recarregue antes de decidir o que fazer.
5. Ao interromper a leitura, pause e exporte. Ao terminar o capítulo, use **Concluir**, salve as notas, confira o histórico e exporte novamente. Mantenha a versão prévia e a nova. Nenhuma sincronização automática.

Se escolheu a unidade errada ou o tempo ficou incorreto, pause e não conclua. O build não cancela nem reabre. Preserve a cópia anterior e exporte a atual separadamente. Recuperar uma cópia antiga em destino vazio não mescla as mudanças posteriores. Não apague o perfil ocupado para forçar a importação.

## Instalar ou reinstalar

Origem reservada ao piloto no telefone `http://127.0.0.1:43871/index.html`. Manter exatamente host, porta, navegador e perfil. Não substituir por localhost ou pelas portas temporárias 61585 e 54556 do gate. Não reutilizar esta porta para outros serviços. Não há hospedagem contínua. O shell offline pode ser removido pelo navegador e o servidor de instalação só funciona durante a conexão autorizada. A v0.19.1 permanece em sua própria origem.

Com consentimento específico para cada nova sessão USB, usar PC com Git, Node 24 e ADB oficial temporário. Confirmar um único A54 autorizado, porta desocupada e nenhum mapeamento anterior para ela. Se houver conflito, parar. Em pasta nova, com PowerShell e ADB disponível, executar os comandos abaixo. Não servir a raiz do repo.

```powershell
git -c core.autocrlf=false clone --single-branch --branch legion/android-physical-gate https://github.com/TitioChubaca/heresy-score.git piloto
Set-Location piloto
git checkout --detach 95752bd1f1808175126a185cf47dff7452e0fb91
if ((git rev-parse HEAD) -ne '95752bd1f1808175126a185cf47dff7452e0fb91') { throw 'Revisão divergente' }
node tools/legion-reader/build.js ../legion-build
if ($LASTEXITCODE) { throw 'Build falhou' }
if ((Get-FileHash ../legion-build/audit-manifest.json).Hash -ne 'd734988ce566b590676574e20e1831e5cfa33161b3b2654c2ec0cd94a0f5f183') { throw 'Manifesto divergente' }
node tools/legion-reader/serve.js ../legion-build 43871 1
```

Em segundo terminal, com servidor verificado, usar `adb -d reverse --no-rebind tcp:43871 tcp:43871` apenas com o aparelho correto. Abrir a URL no Chrome normal. Se já existe instalação ou perfil, preservar os dados. No menu, instalar Legion Lab, abrir pelo ícone e esperar a indicação offline. Remover o túnel próprio com `adb -d reverse --remove tcp:43871`, encerrar o servidor com Ctrl+C e reabrir pelo ícone. Encerrar somente o daemon temporário dedicado e remover seus arquivos. Desativar a depuração que foi ligada para o piloto.

## Recuperação

Se o ícone falhar, primeiro recarregue o shell na mesma origem pelo procedimento acima sem apagar dados nem desinstalar. Se o histórico reaparecer, exporte. Se o destino estiver comprovadamente vazio, antes de iniciar ou trocar de livro abra **Backup → Escolher arquivo → Restaurar em perfil vazio**. Use exclusivamente o JSON do Legion Lab sem editar. Se o botão estiver desativado, pare. Nunca importar v0.19.1. Confira a última Parte, capítulo, notas, tempo e situação da sessão. Reexporte sem alterar nada e compare os dois arquivos por SHA-256 em ambiente privado. Reabra offline. A restauração foi validada com dados sintéticos no gate anterior. Não se importa nada no smoke test pessoal.

## Evidências da instalação

Build Linux e Windows no commit indicado com o mesmo [manifesto auditado](LEGION_ANDROID_BUILD_AUDIT.json), SHA-256 acima. 67 unidades históricas e 26 de Legion. Geração 1, Archivum, cronômetro, notas e histórico preservados. Porta livre no PC na preparação. Sem repetição da bateria do gate, sem escrita de progresso, migração, Supabase, Spotify, merge ou deploy.

## Estado do piloto

Em 21/12/2026 o leitor autorizou a sessão USB e o servidor temporário. O ADB reconheceu um único SM-A546E autorizado. O SHA-256 do manifesto conferiu antes da montagem e o manifesto servido coincidiu com o do artefato. A origem exclusiva em 127.0.0.1 na porta 43871 abriu no Chrome do A54. A leitura de diagnóstico restrita à URL do piloto confirmou perfil sem snapshot, contexto seguro, Web Locks, Legion, Archivum, service worker controlador da própria origem e 13 arquivos no cache de geração 1. Nenhuma sessão de leitura foi iniciada.

**GO para uso pessoal local de novos registros de Legion no Galaxy A54.** O servidor foi encerrado e o mapeamento USB da porta 43871 foi removido antes da abertura pelo ícone. O leitor confirmou o livro Legion sem barra do navegador. A inspeção final em modo somente leitura confirmou dois contextos da origem do piloto, com o aplicativo visível em modo independente e a aba anterior do Chrome em segundo plano.

| Observação após encerrar o servidor | App pelo ícone | Aba original |
|---|---|---|
| Visibilidade | Visível | Oculta |
| Modo standalone | Sim | Não |
| Contexto seguro, Web Locks e SW controlador | Sim | Sim |
| Legion e Archivum carregados | Sim | Sim |
| Perfil sem snapshot de leitura | Sim | Sim |

Uma consulta anterior à aba oculta expirou. A verificação final respondeu nos dois contextos. O teste comprovou a abertura sem acesso ao servidor do PC, mantendo o cabo apenas para diagnóstico. Não exigiu desligar as redes do aparelho, criar progresso ou repetir a bateria do gate. A instalação do piloto e o cache foram preservados. O encaminhamento de diagnóstico, daemon ADB dedicado e pasta temporária no PC foram removidos. O leitor foi orientado a desligar a depuração USB e desconectar o cabo.

O uso diário dispensa o PC enquanto o cache estiver disponível. Em caso de perda do cache, usar a mesma origem e o build acima. O backup é manual e local. Nenhum histórico anterior foi importado. A v0.19.1 permanece separada. Esta entrega não habilita sincronização, migração, integração Spotify ou publicação.
