# Branch `musegcm` — o que foi feito (para o Claude conferir)

**Base:** branch `notificacoes` @ `cb7f3e1` (v6.8.1). Esta branch (`musegcm`) foi criada a partir dela a pedido do Pablo, **empilhada sobre a `notificacoes`** (ainda fora da `main`), porque a personalização mexe na tela de Configurações em cards que só existe lá. Versão do app após as mudanças: **v6.9.0** (`?v=52`, cache `plantoes-gcm-v52`).

**Pedido do Pablo:** (1) o usuário escolhe quais funções do aplicativo quer usar — função desmarcada some do menu; (2) Instagram do app (@plantoesgcm) como link/suporte; (3) este documento. **Fora do escopo, por decisão dele:** outras guardas/instituições (nome/sigla/cidade editáveis) fica para uma atualização futura — nada disso foi implementado, só não fechamos portas.

## Decisões

- **Core × opcionais.** Core sempre ativas, sem checkbox: Início/agenda (`home`), Plantões (`register`), Backup (`backup`), Configurações (`settings`). Opcionais marcáveis: Vencimentos (`pay`), RAS a Receber (`rasr`), Livro (`book`), Pré Autuações (`fines`), Estatísticas (`stats`). Guarnição e Curso continuam recursos dentro dos plantões, não viraram módulo.
- **Modelo de dados:** `state.settings.modules = {pay,rasr,book,fines,stats}` (booleanos). **Ausência do campo = tudo ativo** — quem já usa o app não vê mudança nenhuma e não passa por onboarding. `SCHEMA_VERSION` continua 2 (campo opcional, sem migração).
- **Desmarcar nunca apaga dados.** Só esconde do menu e bloqueia a navegação para a tela. Pré-autuações, livro, valores de vencimentos etc. permanecem no estado/backup; remarcar restaura o acesso exatamente como estava.
- **Onboarding só para usuário realmente novo** (sem nome de guerra **e** sem plantões/pré-autuações/livro). Usuário existente sem nome mas com dados não é interrompido. Quem toca "Agora não" não é travado: nada é gravado (tudo continua ativo), o modal não reabre na mesma sessão e reaparece na próxima abertura enquanto não houver nome/dados.
- **Backup preserva o aparelho de destino.** `modules` vai no arquivo exportado (settings inteiras já iam), mas ao importar — mesclar ou substituir — valem os `modules` **locais**, igual ao que já se fazia com `notify`. Assim, importar um backup nunca esconde funções de surpresa num aparelho novo. Consequência consciente: trocar de aparelho exige remarcar as funções uma vez (dá para revisitar se o Pablo preferir adotar as antecedências do arquivo).
- **Dependências tratadas:**
  - Lançar plantão do tipo RAS/RAS Especial na agenda continua funcionando com `rasr` oculto (a função oculta é só a tela RAS a Receber/meta).
  - Com `rasr` oculto, o card de meta some da home e o card "Meta de RAS" some das Configurações (a meta gravada não é apagada).
  - Com `pay` oculto, a saudação da home não mostra valores nem link para Vencimentos.
  - `navigate()` para página inativa redireciona para `home` (cobre menu, atalhos internos e o pós-salvar de pré-autuação); se a página atual ficar inativa (ex.: restauração de cópia), `renderAll()` volta para `home`.
- **Instagram como suporte:** card próprio nas Configurações + link discreto no rodapé. Texto avisa que é canal público (não enviar dados pessoais/escala/matrícula/valores), coerente com o posicionamento do app.

## Arquivos alterados

| Arquivo | O que mudou |
|---|---|
| `js/core.js` | `APP_VERSION='6.9.0'`; novo bloco de módulos: `MODULES` (chave, rótulo, descrição), `OPTIONAL_PAGES`, `sanitizeModules()` (só chaves conhecidas/booleanos; inválido → `undefined` = tudo ativo; valor não-booleano numa chave → ativa), `modulesCfg()`, `moduleOn(pagina)` (core sempre `true`). |
| `js/storage.js` | `migrateState()` sanitiza `settings.modules` — cobre carga inicial e restauração de cópia interna. |
| `js/render.js` | `applyModules()` esconde as bolhas inativas e reindexa `--i`/`--out` da animação; `renderAll()` chama `applyModules()`, volta para `home` se a página atual estiver inativa e só dispara onboarding para usuário novo sem dados; `navigate()` redireciona página inativa para `home`; rodapé ganha link do Instagram (`IG_URL`/`IG_SVG`, SVG inline). |
| `js/settings.js` | Card de funções: `fillModules()`, resumo no `summary` ("5 de 5 ativas" ou lista as ocultas), checkboxes salvam ao alternar (como notificações) com toast explicando que dados ficam guardados; card Meta oculto quando `rasr` inativo; saudação sem valores/link quando `pay` inativo; `askName()` virou boas-vindas (nome + 5 checkboxes marcados + "Começar"/"Agora não", salva nome+módulos juntos). |
| `js/home.js` | Card de meta de RAS só renderiza com `rasr` ativo. |
| `js/backup.js` | `validateBackup()` sanitiza `modules` do arquivo; importação (mesclar e substituir) preserva os `modules` locais, como `notify`. |
| `index.html` | Dois cards novos nas Configurações: "🧩 Funções do aplicativo" (`cardModules`, checkboxes `setMod_pay/rasr/book/fines/stats`, resumo `sumModules`) e "💬 Suporte e novidades" (`cardSupport`, link `https://www.instagram.com/plantoesgcm/` com `target="_blank" rel="noopener"` e SVG inline). Bump `?v=51` → `?v=52` em todos os CSS/JS. |
| `sw.js` | Cache `plantoes-gcm-v52` e precache em `?v=52`, batendo 40/40 com o HTML (conferido por script). |
| `css/brand.css` | `.mod-desc` (descrição sob cada função), `.ig-btn` (botão do card de suporte), `.ig-link` (link do rodapé). |

Nenhum arquivo novo de JS; nenhum dado existente é apagado ou convertido.

## Como testar

1. **Usuário novo do zero** (janela anônima / limpar dados): boas-vindas pede nome + funções (todas marcadas). Desmarcar, por exemplo, Vencimentos e Livro → menu sem essas bolhas; saudação sem valores. "Agora não" → app abre com tudo ativo e não trava.
2. **Usuário atual atualizando** (dados da v6.8.1): nenhuma tela nova, menu completo, nada muda até mexer no card.
3. **Desmarcar/remarcar com dados:** cadastrar pré-autuações e registros do livro, desmarcar as duas funções em Configurações → somem do menu; remarcar → dados intactos. Conferir o resumo do card ("3 de 5 ativas · ocultas: …").
4. **Dependências:** com RAS a Receber oculto, lançar plantão tipo RAS na agenda (funciona) e confirmar que meta some da home/Configurações; com Vencimentos oculto, saudação sem R$ nem link.
5. **Backup:** exportar com funções ocultas e importar (mesclar e substituir) num aparelho/perfil com tudo ativo → funções do destino **não** somem; dados importados aparecem ao remarcar.
6. **Instagram:** card Suporte e link do rodapé abrem @plantoesgcm em nova aba.
7. **Offline/atualização:** instalar, abrir offline; precache `?v=52` completo.

Testes já executados nesta branch: `node --check` limpo em todos os `js/*.js` e `sw.js`; teste lógico em Node de `sanitizeModules`/`modulesCfg`/`moduleOn` (ausente/inválido → tudo ativo; chave desconhecida descartada; não-booleano vira ativo; core sempre ativo); precache × HTML 40/40 sem faltar/sobrar; ids do `index.html` únicos (160, sem duplicados) e handlers novos referenciando ids existentes.

## Limitações e pendências conhecidas

- **Sem teste em aparelho real** nesta entrega: validar no celular do Pablo (menu com poucas bolhas, onboarding, temas claro/escuro).
- A tela da função inativa continua no HTML/JS do app (só não é acessível pelo menu/navegação) — "não carregada" aqui significa não exibida/não navegável, não remoção de código; separar em módulos de verdade seria outra arquitetura.
- Exportar CSV de Pré Autuações pela tela de Backup continua possível mesmo com `fines` oculto (é acesso aos próprios dados, não à tela) — manter ou esconder é decisão de produto.
- Botão de esconder valores (olho) continua visível mesmo com `pay` oculto; inofensivo, pode sair depois.
- Onboarding reaparece a cada abertura enquanto não houver nome nem dados (quem só quer espiar). Se incomodar, gravar uma flag de "já viu".
- Próxima frente combinada com o Pablo: outras guardas/instituições (nome/sigla/cidade, padrão Guarda Civil Municipal de Campos dos Goytacazes/GCM), reaproveitando o card de Configurações e a tela de boas-vindas criados aqui.
