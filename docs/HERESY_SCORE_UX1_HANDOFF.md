# Heresy Score — UX1 Handoff
Data: 16/12/2026
Status: protótipo funcional validado em navegador; aprovação artística e integração pendentes.
Branch: `ux1/interface-v020`
Código validado: `bafdad9f89c6f1f1d1090a5dd31708046aeab5b1`
Entrada: `prototypes/ux1/index.html`

## Entrega
Home adaptada a livro concluído, leitura fictícia em andamento e biblioteca vazia; biblioteca em capas/lista, estante opcional, pesquisa, filtros, detalhes e preferências locais isoladas. Archivum Imperial, Gótico Imperial e fallback neutro compartilham estrutura. Navegação inferior mobile e lateral desktop. Arquivo, histórico e trilhas demonstram destinos; não são integrações reais.

## Identidade e assets
Reutilização dos símbolos, numerais, favicon, retratos e atlas de Caliban originais; GIF Administratum discreto com respeito a movimento reduzido. Nenhum asset original substituído. Archivum recupera tipografia monoespaçada, verde militar, âmbar e progresso segmentado; Gótico usa serifas, bronze e molduras duplas. Capas são placeholders editoriais não oficiais; Fulgrim e Descent usam artes existentes. Direitos de capas oficiais e procedência de assets para distribuição futura devem ser revisados. Não interpretar símbolos das capas provisórias como afiliação canônica.

## Evidência
Microsoft Edge Chromium via Playwright, servidor loopback e contexto novo por resolução, em clone temporário da branch. Rodada final exit code 0: 320, 390, 430, 1440 px; dois temas, Home, Capas, Estante, Lista; pesquisa Fulgrim, filtro não iniciado, modal e Escape, persistência do modo após reload e ausência de overflow horizontal nas telas verificadas. Zero pageerror e respostas HTTP >=400 observadas; verificação de img ao final de cada contexto sem quebra. 32 capturas full-page. Inspeção visual de Home mobile e estante desktop nos dois temas. A barra fixa aparece no meio das capturas full-page por natureza da captura, não é evidência de sobreposição permanente durante rolagem.

## Limites e decisões
Não é certificação WCAG nem teste Android físico. Cenários vazio/em andamento, tema neutro, navegação por teclado integral, contraste medido e GIF em movimento normal não cobertos pela rodada final (reduced-motion=reduce). Capas I–IV ainda repetitivas; retratos ampliados podem parecer suaves por resolução do atlas. A preferência visual recomendada é Archivum como padrão; aprovação do leitor pendente. Dados de demonstração: seis livros conhecidos concluídos e um fictício; Descent concluído por declaração, sem confirmação cloud. Não há autenticação, chamadas Spotify/Supabase, service worker próprio ou migração do storage real. Preferência usa hs-ux1-preferences-v1.

## Integração recomendada
UX2: extrair tokens e componentes comuns, revisar contraste/teclado, procedência de artes e contratos de dados; preservar assets e tema original. UX3: integrar progressivamente após aprovação do Hub e estabilidade M02, adaptando dados reais via controlador, jamais copiar fixtures ou lógica fictícia de progresso. Validar isolamento por livro, desbloqueio antispolier, recuperação, playlists, backups e sincronização com testes existentes; UX4: Android físico, offline/PWA, regressões, rollback. Merge/deploy só com autorização específica.

## Segurança
Nenhuma alteração de produção, banco, logs, playlists, autenticação, progresso ou backups. Nenhum merge/deploy. Capturas geradas apenas com dados demonstrativos. 
