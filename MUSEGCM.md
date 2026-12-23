# Branch `musegcm` — o que foi feito (para o Claude conferir)

**Base:** branch `notificacoes` @ `cb7f3e1` (v6.8.1). Esta branch (`musegcm`) foi criada a partir dela a pedido do Pablo, **empilhada sobre a `notificacoes`** (ainda fora da `main`), porque a personalização mexe na tela de Configurações em cards que só existe lá. Versão do app após as mudanças: **v6.9** (`?v=52`, cache `plantoes-gcm-v52`).

> **Estado atual (2026-12-19): v8.6 em teste nesta branch** (`?v=70`, cache `plantoes-gcm-v70`) — Meta de RAS em horas + estimativa pelo RAS comum + checklist no topo (seção no fim, aguardando teste do Pablo no celular; sem commit/push). Antes: 8.5 redesign do RAS a Receber + Compulsório, Antes: 8.4 "Não quero meta", 8.3 meta no topo, 8.2 meta no RAS a Receber, 8.1 filtro por período, 8 Pré TRO (mergeada na `main`), 6.9 funções opcionais, 7–7.6 temas/ROMU. Testes: `node tools/check.mjs`, `node tools/test-pure.mjs`, `node tools/test-backup.mjs`.

> **Numeração de versão (regra do Pablo, 2026-12-15):** só X.X — 6.8, 6.9, 7, 7.1 … 7.9, 8. Sem terceiro dígito e sem `.0` no final. As entregas desta branch seguem a regra: funções = **6.9**, temas = **7**, imagens = **7.1**, botão Tema = **7.2**, otimizações = **7.3**.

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
| `js/core.js` | `APP_VERSION='6.9'`; novo bloco de módulos: `MODULES` (chave, rótulo, descrição), `OPTIONAL_PAGES`, `sanitizeModules()` (só chaves conhecidas/booleanos; inválido → `undefined` = tudo ativo; valor não-booleano numa chave → ativa), `modulesCfg()`, `moduleOn(pagina)` (core sempre `true`). |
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

---

# v7 — Temas (segunda entrega na `musegcm`)

**Pedido do Pablo (2026-12-15):** 4 temas iniciais — **Branco** (padrão, o claro que já existia), **Azul Marinho** (o escuro que já existia), **Polícia Municipal (PMU)** (grafite/preto tático, prata no lugar do dourado) e **Verde Militar** (verde-oliva, areia/khaki no lugar do dourado). Versão do app: **v7** (`?v=54`, cache `plantoes-gcm-v54`). Continua empilhado sobre a `notificacoes`, sem merge.

## IDs, migração e regra do padrão

- IDs internos em `settings.theme`: `'branco'`, `'azul'`, `'pmu'`, `'verde'`.
- Migração automática: `'light'` → `'branco'`, `'dark'` → `'azul'`, valor inválido/ausente → `'branco'`. Quem tinha escolhido claro continua no Branco; quem tinha escolhido escuro cai no Azul Marinho (visual idêntico ao de antes). Ninguém perde a preferência.
- Quem **nunca escolheu** (`settings.themeUser` falso) continua no Branco em qualquer aparelho, como já era — mesmo que um dado antigo/backup traga outro valor sem `themeUser`.
- Fonte única da verdade em `js/core.js`: `THEMES` (id, `label`, `bar` = cor da barra/`theme-color`, `dark`), `themeId(v)` (normaliza/migra), `themeInfo(v)`, `currentTheme()` (respeita o `themeUser`) e `nextTheme(v)` (ciclo do botão do topo). Todo o resto (applyTheme, botão, Configurações, backup) passa por essas funções — não comparar `settings.theme` na mão em código novo.
- `applyTheme()` (`js/storage.js`) grava o id normalizado de volta em `settings.theme`, define `data-theme=<id>` no `<html>` e o `<meta name="theme-color">` por tema: branco `#EEF2F7`, azul `#0B1626`, pmu `#101216`, verde `#141A12`. `SCHEMA_VERSION` continua 2 (só mudou o vocabulário de um campo existente).

## Onde mexer (arquivos alterados)

| Arquivo | O que mudou |
|---|---|
| `js/core.js` | `APP_VERSION='7'`; `DEFAULTS.theme='branco'`; bloco de temas (`THEMES`, `themeId`, `themeInfo`, `currentTheme`, `nextTheme`). |
| `js/storage.js` | `migrateState()` normaliza o tema (cobre carga inicial e restauração de cópia interna); carga força Branco sem `themeUser`; `applyTheme()` usa `THEMES` (id + `theme-color`). |
| `js/theme.js` | Botão `#themeBtn` do topo **cicla** branco → azul → pmu → verde → branco; ícone sol no Branco, lua nos escuros; `aria-label`/`title` dizem o tema atual e o próximo ("Tema Azul Marinho ativo. Tocar para Polícia Municipal (PMU)"). |
| `js/settings.js` | Card Aparência: `renderSettings()` marca `aria-pressed` nos botões `[data-theme-opt]` e o resumo vira "Tema: <label>"; clique aplica na hora, marca `themeUser=true`, salva (com a mesma trava `ready()` dos outros cards). |
| `index.html` | `<select id="setTheme">` removido; seletor visual com 4 botões `setTheme_branco/azul/pmu/verde` (`data-theme-opt`, prévia em gradiente + nome + descrição, alvo ≥ 44px). Bump `?v=52` → `?v=54`. |
| `css/app.css` | `[data-theme="light"]` → `[data-theme="branco"]` (mesmas cores); `:root` virou `:root,[data-theme="azul"]` (base Azul Marinho explícita, mesmas cores); blocos novos `[data-theme="pmu"]` e `[data-theme="verde"]` com **todas** as variáveis que o Branco redefine (fundo, painéis, texto, muted, linha, accent, brand, `--gold` = prata/areia, cores dos tipos de plantão, swap/danger/ok/warn, sombra, scrim) + `color-scheme` por tema; botão do toast nos 3 escuros e contraste do toast no Branco. |
| `css/brand.css` | `--grad-brand` e `--gold-soft` por tema; fundo discreto por tema via `--bg-glow` (gradientes) + `--fundo-tema` (imagem opcional, hoje `none` — ver abaixo); sombra de card do Branco renomeada e versão sutil pmu/verde; splash pmu/verde (fundo, brilho do escudo e subtítulo nas cores do tema; Branco/Azul mantêm o splash azul-marinho de marca); estilos do seletor (`.theme-grid`, `.theme-opt`, `.theme-prev`, `.tp-*`). |
| `css/book.css` | Regras `[data-theme="dark"]` (papel do livro e `.bk-diff`) agora valem para azul/pmu/verde. |
| `css/pay.css` | Cor da lua do `#themeBtn`: azul mantém `#9db8ff`; pmu prata, verde oliva claro. |
| `js/backup.js` | Importação aceita os 4 ids novos **e** os antigos `light`/`dark` (convertendo via `themeId`; id desconhecido continua rejeitando o arquivo, como antes). Exportação grava sempre o id novo (checksum calculado já com o id novo). Importar backup antigo com `themeUser` falso resulta em Branco, igual à regra do app. |
| `sw.js` | Cache `plantoes-gcm-v54`, precache em `?v=54` batendo com o HTML. |

Paletas novas: **PMU** — fundo `#101216`, painéis `#1A1D24`/`#22262F`, texto `#E8EAEE`, muted `#9AA3B2`, linha `#2C313B`, accent azul `#3B82F6`, brand `#232833`, `--gold` prata `#C7CDD6`. **Verde Militar** — fundo `#141A12`, painéis `#1E261B`/`#26301F`, texto `#E9EDE0`, muted `#A3AE97`, linha `#33402A`, accent oliva claro `#A8BC7E`, brand `#3A4630`, `--gold` areia `#C9B37E`. As cores dos tipos (normal/RAS/especial/curso/outros/swap) foram clareadas para contraste nesses fundos.

## Imagens futuras dos temas (ainda não existem — não referenciar)

O Pablo vai gerar as imagens com o ChatGPT a partir de uma especificação já entregue a ele. Quando chegarem, o combinado é:

- `img/temas/fundo-<tema>.webp` — fundo discreto do tema (branco/azul/pmu/verde). O CSS já está pronto: em `css/brand.css`, `body::before` usa `background-image:var(--fundo-tema),var(--bg-glow)` com `cover`/centro; basta definir no bloco do tema algo como `--fundo-tema:linear-gradient(<véu na cor do fundo, ~88–94% de opacidade>),url('../img/temas/fundo-pmu.webp')` (caminho relativo a `css/`). O véu é obrigatório para o texto continuar legível; testar contraste nos 4 temas.
- `img/temas/emblema-<tema>.webp` — emblema/escudo variante por tema (logo do topo e/ou splash). Hoje logo e splash são SVG inline azul/dourado em todos os temas (só o fundo do splash muda em pmu/verde); trocar por imagem é decisão à parte quando as artes chegarem.
- Ao adicionar qualquer imagem: incluir no precache do `sw.js` e subir `?v=`/cache, senão o tema quebra offline.

## Como testar

1. **Migração:** com dados da v6.9 em tema escuro, atualizar → abre em Azul Marinho, resumo "Tema: Azul Marinho". Em tema claro → Branco. Aparelho que nunca escolheu → Branco.
2. **Seletor:** Configurações → Aparência: tocar nos 4 temas; aplica na hora (fundo, cards, menu, barra do navegador/`theme-color`), botão ativo com anel + `aria-pressed`, resumo acompanha; fechar e reabrir o app mantém a escolha.
3. **Botão do topo:** tocar repetidamente cicla branco → azul → pmu → verde → branco, com sol no Branco e lua nos demais.
4. **Telas sensíveis por tema:** calendário/legendas (cores dos tipos), Vencimentos, Livro (papel continua claro; caixa de divergência escura nos 3 temas escuros), toast com botão, splash ao abrir, menu de bolhas, impressão (continua preto no branco).
5. **Backup:** exportar em cada tema (arquivo traz o id novo); importar backup antigo (`"theme":"dark"`/`"light"`) → converte para azul/branco; backup com tema inventado continua sendo recusado.
6. **Offline/atualização:** instalar, abrir offline; precache `?v=54` completo.

Testes já executados nesta entrega: `node --check` limpo em todos os `js/*.js` e `sw.js`; teste puro em Node da normalização/migração/ciclo (`light`/`dark`/inválido/novos/`themeUser`); precache × HTML conferido por script; ids do `index.html` sem duplicar; grep sem `light`/`dark` como tema fora da migração/backup/`color-scheme`.

## Limitações e pendências conhecidas (temas)

- **Sem teste em aparelho real**: validar no celular do Pablo os 4 temas (contraste em luz do dia, barra de status, splash, menu de bolhas — as bolhas continuam brancas em todos os temas, como já eram no escuro).
- Logo do topo e escudo do splash continuam azul/dourado nos 4 temas até as imagens `emblema-<tema>.webp` chegarem.
- Fundo por tema é só gradiente discreto por enquanto (`--fundo-tema:none`); nenhuma imagem é referenciada.
- O primeiro paint antes de os dados carregarem usa as variáveis da base (`:root` = Azul Marinho) até o `applyTheme()` rodar — comportamento que já existia (o splash cobre a abertura); se incomodar, dá para guardar o último tema em `localStorage` e aplicar num script inline no `<head>`.

# v7.1 — Imagens dos temas (terceira entrega na `musegcm`)

**Pedido do Pablo (2026-12-15):** ele gerou no ChatGPT as 6 artes pedidas na especificação (fundo + emblema de Azul Marinho, PMU e Verde Militar; Branco não tem arte) e mandou os PNGs. Versão: **v7.1** (`?v=55`, cache `plantoes-gcm-v55`), seguindo a regra X.X.

## Arquivos (em `img/temas/`, precache no `sw.js`)

| Arquivo | Origem | Padronização | Peso |
|---|---|---|---|
| `fundo-azul.webp` / `fundo-pmu.webp` / `fundo-verde.webp` | PNG 941×1672 | crop central p/ 9:16, resize 720×1280, WebP q80 | 12 / 25 / 19 KB |
| `emblema-azul.webp` / `emblema-pmu.webp` / `emblema-verde.webp` | PNG 1254×1254 **com fundo branco** | branco removido p/ transparência real (componentes quase-brancos ligados à borda ou grandes, limiar min(R,G,B)>242, erosão de 1px + feather + descontaminação do halo), trim, 512×512, WebP q80 com alfa | 52 / 45 / 62 KB |

Conferência visual feita compondo os emblemas sobre fundo escuro e branco: sem halo branco, brilhos internos prateados/dourados intactos.

## Onde aparecem

- **Fundo:** `--fundo-tema:url('../img/temas/fundo-<tema>.webp')` nos blocos azul/pmu/verde do `css/brand.css` (branco: `none` explícito, porque `:root` carrega o azul). O `body::before` empilha véu leve da cor do tema (`linear-gradient` com `color-mix(var(--bg) 42%→58%)`) + `--bg-glow` + imagem em `cover` ancorada em `center top`. Em tela larga o vertical corta nas laterais — aceito: o centro das artes é vazio/escuro, a leitura se mantém.
- **Emblema no seletor:** botões azul/pmu/verde de Configurações → Aparência mostram o emblema (32px) sobre a prévia em gradiente (`index.html` + `.theme-prev img`); branco mantém só o gradiente.
- **Emblema no logo/splash:** `paintEmblem(id)` em `js/storage.js`, chamada pelo `applyTheme()` — troca o SVG do `.logo` (topo, 52px) e do `.sp-mark` (splash) pelo emblema do tema; branco volta ao SVG. `onerror` esconde o `<img>` e o SVG reaparece (fallback). Como o `applyTheme` roda após carregar os dados, o splash pode trocar no meio da animação — aceito nesta entrega.

## Para trocar uma arte no futuro

Substituir o `.webp` em `img/temas/` mantendo nome/tamanho (fundo 720×1280, emblema 512×512 com alfa) e bumpar `?v=`/cache, senão o precache serve a arte velha. Emblema novo vindo com fundo branco precisa passar pela remoção de branco descrita acima.

## Como testar

1. Trocar p/ Azul Marinho/PMU/Verde: fundo aparece atrás das telas com véu, logo do topo vira o emblema, seletor mostra os emblemas.
2. Voltar p/ Branco: sem imagem de fundo, logo volta ao SVG azul-dourado.
3. Fechar e reabrir (splash com emblema do tema) e abrir offline (precache das 6 imagens).
4. Rodapé mostra **Versão 7.1**.

# v7.2 — Botão "Tema" com popup (quarta entrega na `musegcm`)

**Pedido do Pablo (2026-12-15, com screenshot do topo):** onde era o botão de claro/escuro (sol/lua que cicla os 4 temas), um botão chamado **"Tema"** com ícone sugestivo; ao clicar, popup com os temas disponíveis para selecionar e salvar. Versão: **v7.2** (`?v=56`, cache `plantoes-gcm-v56`).

## Como ficou

- **Botão no topo** (`#themeBtn`, `index.html` + `.theme-btn` em `css/brand.css`): pill com ícone de paleta (`ICONS.palette` em `js/theme.js`, padrão `IC()`) + texto visível "Tema", altura 44px, ao lado do botão olho (que também subiu p/ 44px). `aria-haspopup="dialog"`; `aria-label`/`title` = "Tema: <atual>. Tocar para trocar", atualizado por `renderThemeBtn()`.
- **Popup** (`openThemePicker()` em `js/theme.js`, via `openModal` existente): título "🎨 Tema", grade 2×2 reaproveitando `.theme-grid`/`.theme-opt`/`.theme-prev` das Configurações, emblema em azul/pmu/verde, nome + descrição (campo `desc` novo em `THEMES`, `js/core.js`), `aria-pressed` no ativo. Tocar aplica na hora (prévia ao vivo atrás do popup) **e salva**, mantendo o popup aberto p/ comparar; "Pronto", ×, Esc e toque fora fecham. Fechar sem tocar não muda nada.
- **Fonte única:** `setTheme(id)` em `js/theme.js` — guard `stateLoaded` (toast "Aguarde o app carregar."), grava `settings.theme` + `themeUser=true`, `applyTheme()`, `save()` (falha → toast avisando que aplicou mas não guardou) e sincroniza `aria-pressed` do popup e do seletor das Configurações + resumo `#sumTheme`. O seletor de Configurações → Aparência continua e agora chama `setTheme()` (`js/settings.js`).
- **Removido o ciclo:** `toggleTheme`, ícones sol/lua, `nextTheme` (core) e o CSS `.is-moon`/`.spin` (pay.css) saíram.

## Como testar

1. Topo mostra pill "🎨 Tema" (ícone paleta) + olho, sem espremer a saudação; tocar abre o popup com os 4 temas e o ativo marcado.
2. Tocar em outro tema: app muda atrás do popup, marcação troca, popup continua aberto; "Pronto" fecha. Fechar e reabrir o app: tema escolhido permanece.
3. Abrir o popup e fechar (×/Esc/fora) sem tocar: nada muda.
4. Configurações → Aparência reflete a escolha feita no popup (e vice-versa).
5. Rodapé mostra **Versão 7.2**.

# v7.3 — Lotes A+B: estabilidade, segurança e fluidez (quinta entrega na `musegcm`)

**Pedido do Pablo (2026-12-15):** "faça todas as correções necessárias, otimize o código sempre para fluidez, estabilidade e segurança", a partir da análise somente-leitura da v7.2 (`plantoes-gcm-analise-musegcm-v7.2.md`, fora do repo). **Condição inegociável dele: backup antigo funciona na versão nova** (backup novo não abrir em versão antiga não é problema). Versão: **v7.3** (`?v=57`, cache `plantoes-gcm-v57`).

## Protocolo de backup (obrigatório nesta e nas próximas entregas)

1. Antes de editar, fixtures de referência em `tools/fixtures/` (6.6.2 formato 3 tema `light`, 6.8 formato 4 tema `dark` + `notify`, 7.2 tema `pmu` + `modules`, e um malicioso com payload XSS + id com `\r\n`), dados fictícios, checksum pelo algoritmo de sempre.
2. Regras duras: **não** mudar formato do arquivo, `schemaVersion` nem algoritmo de checksum; **nenhuma rejeição nova** na importação (tudo que a 7.2 aceita, a 7.3 aceita); campo antigo ausente ganha padrão seguro.
3. `node tools/test-backup.mjs` dirige os módulos reais: por fixture, validar → substituir → mesclar → exportar → reimportar, conferindo contagens, pay/extras/cortes, settings, preservação local de `modules`/`notify` e migração de tema; Desfazer após importar; payload malicioso aceito como dado e escapado na exibição/ICS. Baseline na 7.2: 62/65 (3 bugs conhecidos). Na 7.3: **65/65**.

## Lote A — correções

1. **XSS fechado (A1):** `esc()` no `title` da troca e no `aria-label` do feriado (`js/home.js`) + defesa em profundidade nos atributos vizinhos.
2. **Extras/cortes preservados (A2):** salvar/excluir vigência em "Meus valores" parte de `{...pay, ...}` (`js/vencimentos.js`).
3. **Listeners do Livro (A3/A6):** "Passar a limpo" registra click/change uma vez no `#modalRoot` e lê o registro corrente (`bkViewId`); não acumula mais.
4. **Desfazer certo (E2):** `restoreCopy` aguarda `writeChain` antes de ler a cópia (`js/storage.js`).
5. **Trava de abertura (E1):** `saveBlocked` nasce ligado e só destrava após `loadState` ler/migrar bem ou confirmar usuário novo; dado ilegível mantém a trava até importar/restaurar/limpar; `renderAll` isolado por bloco; `stateLoaded` em `finally` (`js/storage.js`, `js/render.js`, `js/events.js`).
6. **GPS só manual:** removido o `locate(true)` automático (`js/fines.js`); aviso das Pré Autuações corrigido (`index.html`).
7. **ICS seguro:** UID escapado e `icsEsc` corrigido (`js/ics.js`); escape só na saída, importação intacta.
8. **Textos honestos:** privacidade completa (retenção 180d, intermediários push, horário derivável, logs) em Notificações e Backup; confirm de importação com data/contagens/integridade; aviso "arquivo legível por quem o tiver" antes de exportar (`index.html`, `js/backup.js`). Backup cancelado/falho no nativo não é marcado como feito (`js/native.js`, `js/backup.js`).
9. **Onboarding/wipe (E6):** `askName` confere `save()` com rollback; skip reseta e não reabre na sessão; não abre sobre outro modal; wipe aguarda a fila, desinscreve push e apaga `gcm_push_*` + segredo em memória (`js/settings.js`, `js/backuppage.js`, `js/push.js`).
10. **Push cliente:** chave VAPID conferida antes do atalho do mark; mark recalculado com a inscrição final; Desativar visível também com permissão revogada (`js/push.js`).
11. **Worker pequeno (A11):** legado `secret NULL` com graça de 90 dias a partir do deploy (`legacy_since`, adoção limpa a marca); dedup + `count` real no `/sync`; teto de corpo em bytes antes de ler tudo; `sendPush` com timeout de 10s; endpoint com credenciais/porta rejeitado (`push-server/worker.js`, `push-server/LEIAME.md`). **Exige colar o worker no Cloudflare** — o relógio dos 90 dias começa no deploy do Worker.
12. **Headers + CSP Report-Only:** `_headers` novo (nosniff, referrer, frame DENY, permissions com GPS só do próprio site, CSP Report-Only espelhando as origens reais; dívida `unsafe-inline` comentada no arquivo); `rel="noopener noreferrer"` nos links externos e proteção de opener no WhatsApp sem perder o fallback.

## Lote B — fluidez e rede de segurança

13. **SW cache-first (F1):** assets `?v=` e imagens cache-first; navegação network-first com teto de 2,8s e fallback do cache (rede atualiza em segundo plano); precache tolerante (`allSettled`); `caches.put` com catch; fluxo anti-versão-mista comentado em `sw.js`.
14. **Boot mais leve (F3/F6):** emblemas do seletor `loading="lazy"`; `--fundo-tema:none` no `:root` (Branco não baixa fundo); ícones de instalação fora do precache (−196 KB por update; arquivos continuam no repo/manifest); emblemas 512→384px (−47 KB no total).
15. **Tick/animação/busca (F7):** tick de 60s pula com aba oculta; `pbGlow` sem `box-shadow` animado infinito; debounce de 120ms na busca do Livro.
16. **Ferramentas (M1/M2):** `tools/check.mjs` (versão X.X, `?v=` uniforme, cache coerente, precache × HTML, arquivos, ids duplicados, sintaxe), `tools/test-pure.mjs` (dinheiro, datas/descanso, temas/módulos, meta — módulos reais via `node:vm`), `tools/test-backup.mjs` + fixtures. Nada disso entra no app publicado.
17. **Limpeza e contratos (M4–M6/M8):** código morto removido (`icons/logo.svg`, `lastType`, `idbSet`, `bkPeriodLabel`, ícones `cal`/`sliders`/`bell` — `check` ficou, é usado); comentários de contrato (escape, trava de abertura, override do `brand.css`, fluxo do SW); README com mapa de arquivos, chaves de `settings` e checklist de release; cabeçalho de estado atual neste arquivo.

## Fora de propósito (decisão do Pablo/Claude, não mexer sem pedir)

Splash de 1,9s; GPS automático com aviso; conteúdo da notificação na tela bloqueada; anti-flood completo do worker e VAPID em secret; limites/allowlist de importação que rejeitem arquivo hoje aceito; CSP enforce e fontes self-hosted; redesenho de mescla/substituição/recuperação/duas abas e `save()` com rollback; senha no backup; compatibilidade de tema para downgrade; paginação de listas; trap de foco do modal.

## Como testar

```sh
node tools/check.mjs && node tools/test-pure.mjs && node tools/test-backup.mjs
```

Manual no celular: abrir com sinal fraco e offline; salvar "Meus valores" com 13º/corte; "Passar a limpo" 3× e imprimir uma vez; importar backup antigo e Desfazer; nova pré-autuação sem GPS automático; desativar notificações offline/com permissão revogada; trocar os 4 temas. Rodapé: **Versão 7.3**. Worker novo precisa ser colado no Cloudflare e `_headers` entra no deploy do Pages.

# v7.4 — Crédito da Lume no rodapé

**Pedido do Pablo (2026-12-15):** reconhecer também o trabalho da Lume ao lado do Claude. Rodapé (`js/render.js`) passa a dizer "Programado por IA · **Claude** e **Lume**". Só texto + bump de versão (`?v=58`, cache `plantoes-gcm-v58`); nenhum comportamento muda.

# v7.5 — Tema ROMU

**Pedido do Pablo (2026-12-15):** novo tema **ROMU**, cores inspiradas no patch que ele enviou (escudo preto fosco, prata/cinza claro, raio azul elétrico diagonal, louros prateados). Sem usar a imagem do patch em si — só a paleta. Versão **7.5** (`?v=59`, cache `plantoes-gcm-v59`), na `musegcm` (a main já está na 7.4).

**Paleta** (`css/app.css`, bloco `[data-theme="romu"]` completo + `color-scheme:dark`): fundo `#0A0B0D` (preto mais profundo que o grafite do PMU), painéis `#14161A`/`#1C1F24`, texto `#ECEEF1`, muted `#9BA1AB`, linha `#2A2E35`, accent azul elétrico do raio `#3FA9F5`, brand `#1B1E24`, `--gold` prata `#C9CED6` e `--gold-soft` `#E8EBEF` (`css/brand.css`); tipos de plantão clareados como no PMU. Contraste calculado: texto 14,2–16,9:1, muted 6,4–7,6:1, accent 6,5–7,7:1 (AA folgado). Diferença p/ o PMU: ROMU é preto puro + prata + raio azul vivo; PMU é grafite + azul institucional.

**Onde entrou:** `THEMES` em `js/core.js` (`{id:'romu',label:'ROMU',desc:'Preto, prata e raio azul',bar:'#0A0B0D',dark:true}` — a barra do navegador acompanha); bloco em `css/app.css` + toast escuro; `css/book.css` (papel/diff do Livro); `css/brand.css` (gradiente preto→azul elétrico, bg-glow, sombra de card, splash preto com brilho azul e `.sp-sub` prata, prévia `.tp-romu` preto/azul/prata); botão `setTheme_romu` no seletor de Configurações (`index.html`); o popup do botão Tema monta de `THEMES` e já inclui o ROMU. **Grade com 5 temas:** 2 colunas e o último (ROMU) ocupando a linha toda (`.theme-grid .theme-opt:last-child:nth-child(odd){grid-column:1/-1}`), sem buraco no mobile — vale p/ popup e Configurações, e se um dia houver 6 temas a regra se desliga sozinha.

**Sem imagens ainda:** fundo e emblema ROMU virão depois, gerados pelo Pablo. Para não dar 404 nem ícone quebrado, `THEMES` ganhou a flag **`art:true`** nos temas que já têm arte (azul/pmu/verde); branco e romu não têm. Popup (`js/theme.js`) só põe `<img>` de emblema em tema com `art`; `paintEmblem` (`js/storage.js`, logo + splash) usa o SVG atual em tema sem `art`; `--fundo-tema:none` no bloco romu. **Para encaixar a arte depois (2 linhas + arquivos):** adicionar `img/temas/fundo-romu.webp` e `img/temas/emblema-romu.webp` (WebP q80, fundo 720×1280, emblema 384×384 com alfa), pôr `art:true` no romu em `THEMES`, trocar o `--fundo-tema:none` do bloco romu pela `url(...)`, incluir os 2 arquivos no precache do `sw.js` e o `<img>` no botão `setTheme_romu` do `index.html`.

**Backup:** `theme:'romu'` importa e exporta normalmente (a validação já aceitava todo id de `THEMES`); backup antigo (light/dark/sem modules) continua importando igual. Ajuste junto: a validação **não rejeita mais arquivo por tema desconhecido** — qualquer valor passa e `themeId()` normaliza (desconhecido → branco), reforçando a regra de que backup antigo/futuro nunca quebra por causa do tema. Testes: `test-pure` ganhou asserção do romu; `test-backup` confere, no mesmo check de tema, backup com `romu` importando como romu e tema desconhecido importando como branco (contagem segue 65/65).

**Como testar:** `node tools/check.mjs && node tools/test-pure.mjs && node tools/test-backup.mjs`. Manual no celular: botão Tema → ROMU (popup com 5, último em largura total), conferir preto/prata/raio nas telas, Livro, splash e barra de status; Configurações → Aparência sincronizado; importar backup antigo. Rodapé: **Versão 7.5**.

# v7.6 — Imagens do tema ROMU

**Artes do Pablo (2026-12-15)**, geradas no ChatGPT a partir da especificação (fundo preto com anéis prateados, raios azuis nos cantos e louros apagados; emblema com capacete espartano prateado, raio azul diagonal, anel aberto com ponto e louros — inspirado no patch, sem copiar o brasão e sem texto). Versão **7.6** (`?v=60`, cache `plantoes-gcm-v60`), na `musegcm`.

**Padronização:** `img/temas/fundo-romu.webp` 720×1280 WebP q80 (18.562 bytes; origem 941×1672, crop central p/ 9:16 sem deformar, centro vazio preservado) e `img/temas/emblema-romu.webp` 384×384 WebP q80 com alfa (46.790 bytes; origem 1254×1254 RGBA, conteúdo recortado e encaixado com margem de respiro semelhante aos outros emblemas). **Limpeza do emblema:** a origem tinha respingos coloridos ao redor do anel (franja do recorte) — removidos os componentes pequenos desconectados (105 px; mantidos só emblema + ponto superior), alfa erodido 2 px na origem com curva íngreme e leve suavização p/ tirar a franja sem comer anel/louros; conferido visualmente composto sobre preto e sobre branco, sem halo colorido.

**Encaixe** (passo a passo da v7.5): `art:true` no romu em `THEMES` (`js/core.js`) — com isso popup do botão Tema, logo do topo e splash passam a mostrar o emblema ROMU; `--fundo-tema` do bloco romu em `css/brand.css` aponta p/ `fundo-romu.webp` (mesmo véu dos outros temas escuros em `body::before`: gradiente do `--bg` 42%→58% sobre a imagem, centro da arte já é preto vazio, legibilidade mantida); `<img>` do emblema no botão `setTheme_romu` (`index.html`); as 2 imagens no precache do `sw.js` (offline).

**Como testar:** `node tools/check.mjs && node tools/test-pure.mjs && node tools/test-backup.mjs`. Manual no celular: Tema → ROMU e conferir fundo atrás das telas, emblema no popup/Configurações/logo/splash e legibilidade sobre os raios dos cantos. Rodapé: **Versão 7.6**.


# v7.7 — Pré TRO: anotação de ocorrência ligada ao plantão

**Pedido do Pablo (2026-12-17):** nova função no menu, aprovada após protótipo clicável julgado por ele. Conceito nas palavras dele: anotação para o agente não esquecer — capturar os pontos principais na hora, preencher o restante depois no talão, ou reler a própria versão dos fatos e os dados salvos. **Sempre ligada a um plantão, como no Livro.** Base: Lei 8.121/2009 (texto colado pelo Pablo) + modelo do talão enviado por ele (`MODELO_TRO_0_tcmd.pdf`, sem a lista de códigos). Versão **7.7** (`?v=61`, cache `plantoes-gcm-v61`), só na `musegcm`, **sem merge** — Pablo testa a beta primeiro.

**Posicionamento:** pré-registro de apoio, não substitui o TRO oficial (aviso fixo na página, nos formulários e carimbo no texto compartilhado). Sem brasão/cabeçalho oficial, sem assinatura desenhada, sem numeração gerada pelo app (nº do talão é digitado pelo agente). GPS só sugere endereço em campos editáveis, com aviso de conferir; falhar nunca trava o salvamento.

**O que entrou:**
- Módulo opcional `tro` ("Pré TRO") em `MODULES` (`js/core.js`), nascendo **ligado** como as outras opcionais (quem já tem `modules` salvo ganha `tro:true` no saneamento; desligar em Configurações → Funções ou nas boas-vindas só esconde, nunca apaga). Bolha nova no menu com selo de pendentes (`#troBd`), página `#page-tro`, checkbox `setMod_tro` em `index.html`.
- `js/tro.js` (novo, no precache): lista agrupada por plantão com busca, chips de situação (pendente de completar / pendente de transcrever / transcrito) e resumo; **captura rápida** (plantão atual pré-selecionado e trocável entre os 14 recentes de serviço, natureza com chips de sugestão + texto livre, data/hora do fato automáticas, local rápido com GPS editável, envolvido essencial nome+condição+telefone/documento, histórico livre; mínimo p/ salvar = plantão + natureza + histórico); **completar depois** em cartões na ordem/rótulos do talão (topo emissão/Nº RO → dados da ocorrência em bloco único com Município padrão Campos dos Goytacazes → envolvidos repetíveis V/A/T/S com numeração automática e aviso ao passar de 5 → histórico com botões de sigla → destino condicional resolvido no local/Pronto Socorro/Delegacia → encarregado pré-preenchido do nome de guerra + matrícula da lista de agentes do Livro), autosave ao digitar, checklist das vias branca/amarela/rosa; **modo leitura** em texto limpo na ordem do talão, com copiar, WhatsApp e marcar como transcrito; excluir com desfazer. Atalho "📝 Anotar ocorrência" no cartão do plantão (`js/components.js` + `act==='tro'` em `js/events.js`), só com a função ativa.
- CSS mínimo em `css/brand.css` (cartões do formulário, só variáveis de tema — vale nos 5 temas).

**Dados e backup (regra dura):** campo novo e opcional `state.tro=[]`; cada anotação guarda `shiftId` + `shiftSnap` (retrato data/horários/tipo/local/descrição). Plantão excluído ou ausente num backup importado **nunca apaga a anotação**: ela exibe o retrato e pode ser religada. `sanitizeTro`/`sanitizeTroPerson` cortam e validam tudo na carga e na importação (condição, datas, destino, vias); `mergeTro` une por id. Checksum (`sumOf`) e `dataHash` só incluem `tro` quando há anotações — backups e cópias antigos (6.6.2/6.8/7.2) continuam válidos e importando igual; sem mudança de formato/schema e sem rejeição nova (exportação com anotações sai `formatVersion` 4 e ganha `tro`/`troCount`). Importar preserva `modules`/`notify` locais como sempre. CPF/RG/nome da mãe opcionais, com aviso de dado sensível na tela, no formulário e na confirmação de exportação; contagem do Pré TRO no menu Backup e na limpeza total.

**Testes:** `check.mjs` verde (39 arquivos JS, precache 41/41 com `js/tro.js`), `test-pure` **29/29**, `test-backup` **71/71** (65 anteriores + 6 novos do Pré TRO: backup antigo sem `tro`, mesclar inclusive órfã sem descartar, exportar com checksum, substituir/reimportar íntegro, payload malicioso aceito como dado e escapado na lista, carimbo de rascunho no texto). Não verificado daqui: GPS real, visual nos 5 temas e menu com 10 bolhas em tela baixa.

**Como testar (Pablo, na beta):** rodapé **Versão 7.7**; menu → Pré TRO; anotar ocorrência na captura rápida (com e sem GPS, corrigindo o endereço na mão); atalho "Anotar ocorrência" num plantão; completar depois (envolvidos V/A/T/S, passar de 5, destino Delegacia/Pronto Socorro); ler/transcrever, copiar e WhatsApp; marcar transcrito e checklist das vias; esconder a função em Configurações e reativar (dados intactos); exportar backup, importar backup antigo e o novo; conferir nos 5 temas. PDF/imprimir fica para a fase 2.

# v7.8 — Pré TRO: leitura como página do Livro (A−/A+)

**Pedido do Pablo (2026-12-17), testando a 7.7:** a tela "Pré TRO — ler e transcrever" devia ser como no Livro — abre como página de leitura, com opção de aumentar/diminuir a letra. Versão **7.8** (`?v=62`, cache `plantoes-gcm-v62`), só na `musegcm`, **sem merge**.

**Padrão do Livro encontrado** (`js/book.js` `openBookView`/`bkPaper`, `css/book.css`): modal "Passar a limpo" com barra `.bv-bar` (A−, A+, Copiar tudo, Imprimir) e folha `.bk-paper` serifada (Georgia, fundo branco/`#f7f5ef` nos temas escuros, linha 1.6); letra em `bkFont` (19px, passo 2, entre 14 e 30), **só na sessão — não persiste**.

**O que mudou** (`js/tro.js` `openTroRead`/`troPaperHtml`, `css/brand.css` `.tro-paper`): a prévia `<pre class="share-prev">` (13,5px, rolagem interna de 40vh) virou folha de leitura espelhando a do Livro — mesma barra `.bv-bar` reaproveitada (A−, A+, Copiar texto, WhatsApp), mesma letra `troFont` 19px passo 2 entre 14 e 30 só na sessão, folha serifada `.tro-paper` com os mesmos fundos por tema, **sem a margem tracejada do livro** (anotação de apoio não é página de livro). O texto continua sendo o `troText()` na ordem do talão (títulos em negrito na folha; copiar/WhatsApp idênticos ao de antes), carimbo "PRÉ-REGISTRO (rascunho de apoio)" e aviso "não substitui o TRO oficial" mantidos (aviso virou faixa no topo da folha, como a dica de margem do Livro). Checklist das vias, marcar transcrito, completar/editar e Nº RO intactos. **Nada de modelo de dados/backup mudou.**

**Como testar (Pablo, na beta):** rodapé **Versão 7.8**; Pré TRO → Ler/transcrever abre como página; A−/A+ muda a letra na hora; copiar e WhatsApp com o mesmo texto; vias e marcar transcrito funcionando; conferir a folha nos 5 temas.


# v7.9 — Pré TRO: imprimir / PDF A4 (folha de apoio)

**Pedido do Pablo (2026-12-17):** imprimir em PDF padrão A4, caso o agente queira imprimir e usar como apoio. Versão **7.9** (`?v=63`, cache `plantoes-gcm-v63`), só na `musegcm`, **sem merge**.

**Como foi feito:** mesmo caminho do Imprimir do Livro (`bkPrint`): botão **🖨 Imprimir / PDF** na barra da leitura (`#trPrint` em `openTroRead`), `troPrint(e)` monta `#printRoot.tro-print`, troca `document.title` (vira o nome do PDF: "Pré TRO - natureza - data") e chama `window.print()` — o agente imprime ou salva em PDF A4 no próprio aparelho, sem biblioteca nova nem servidor. A regra `@media print` de `css/app.css` já escondia tudo exceto `#printRoot`; a folha do Pré TRO vive em `css/brand.css`: `@page tro{size:A4;margin:14mm 14mm 18mm}`, fonte 11.5pt, conteúdo estruturado (`troPrintHtml`, mesma ordem/rótulos do talão de `troText`), bloco de cada envolvido com `break-inside:avoid`, histórico fluindo entre páginas (`pre-wrap`).

**Posicionamento:** folha de apoio carimbada — "PRÉ-REGISTRO (rascunho de apoio) — não substitui o TRO oficial" em caixa no topo e rodapé fixo repetido em cada página (`position:fixed` em print, comportamento do Chrome Android/desktop). Sem brasão, sem cabeçalho oficial, sem linha de assinatura; Nº RO só se o agente digitou. Imprimir não muda situação nem dados; modelo de dados/backup intocados.

**Como testar (Pablo, na beta):** rodapé **Versão 7.9**; Pré TRO → Ler/transcrever → **Imprimir / PDF**: pré-visualização A4 só com a folha carimbada; salvar como PDF e conferir nome do arquivo, carimbo no topo e no rodapé de cada página, envolvido sem cortar no meio, histórico longo fluindo; imprimir de verdade se tiver impressora.

# v8 — Pré TRO: revisão pré-merge (correção do seletor de plantão)

**Pedido do Pablo (2026-12-17):** testou a 7.9 ("ficou bom"), pediu revisão de erros/otimizações e autorizou o merge na main em seguida. Versão **8** (`?v=64`, cache `plantoes-gcm-v64`).

**Reconciliação com a main:** a `musegcm` aparecia "2 atrás" da main, mas eram os merges antigos das PRs #1/#2 (15/12) — a árvore da main é idêntica à base `eb1ca62` (7.6); a main não avançou durante o Pré TRO. Merge limpo, sem conflito e sem regressão de versão.

**Revisão do código (js/tro.js + trechos tocados):** sem XSS (todo texto do usuário passa por `esc()` na lista, leitura e impressão; WhatsApp com `encodeURIComponent`), backup/checksum corretos (`tro` só entra na conta quando há anotações; backups antigos intactos), GPS só sugere endereço editável e falhar nunca trava, autosave com debounce e persistência ao fechar, excluir com desfazer e restauração se o save falhar, anotação órfã nunca some, `mergeTro` espelha o `mergeBook`. **Um bug corrigido:** `troShiftOpts` listava só os 14 plantões recentes — ao editar anotação ligada a plantão mais antigo, o seletor exibia outro plantão e o agente poderia religar sem perceber; agora o plantão ligado entra sempre na lista. Itens avaliados e mantidos como estão (padrão do app): limpeza da impressão após 60s (igual ao Livro), mescla de backup por id mantendo o local (igual ao Livro), labels sem `for` nos campos de envolvido (igual às demais telas).

**Testes:** `check.mjs` verde, `test-pure` 29/29, `test-backup` 71/71 na árvore final.

# v8.1 — Meus plantões: filtro por período + RAS (todos)

Pedido do Pablo (2026-12-17, protótipo clicável aprovado antes): filtrar a lista por período (ex.: novembro realizados; RAS de 17/11 a 31/12 previstos e realizados), com configuração De/Até óbvia e lista polida/organizada.

- **Tipo** (`#listType`): novas opções **RAS (todos)** (valor `ras-todos` = `ras` + `especial`, pois ambos são RAS) e **RAS Especiais** (`especial`); RAS sozinho e Plantão Normal mantidos. Valores gravados dos plantões intactos — `typeMatch()` em `js/core.js` traduz o filtro.
- **Período** (`#listPeriod`): Todos · Este mês · Mês passado · **Personalizado (De/Até)…**, que revela os campos De/Até (`#listFrom`/`#listTo`) logo abaixo dos filtros. Semântica: plantão entra pelo **dia de início** (`s.date`), mesma base do agrupamento por mês (plantão de 24h que vira o mês conta no mês em que começa); limites **inclusivos**; De maior que Até troca os limites (nos campos e no cálculo); um limite só preenchido = aberto do outro lado; personalizado vazio = sem filtro. Helpers puros `periodRange()`/`inPeriod()` em `js/core.js`, comparação de strings ISO (sem parsing de fuso).
- **Chips de filtros ativos** removíveis um a um + "Limpar filtros" (`#listChips`); **resumo do período** (`#listSummary`): quantidade + horas realizadas/previstas (exclui cedidos, como o cabeçalho do mês); agrupamento por mês e resumo mensal preservados sob filtro; estado vazio próprio quando há filtro ativo.
- Estado do filtro é só da tela (como busca/tipo/situação já eram): nada gravado, backup/formato intocados. "Trocas pendentes" (`showSwapsPending`) também limpa o período.
- Revisão pós-implementação (pedida pelo Pablo): bordas de mês/ano/bissexto cobertas por teste; busca mantém debounce de 120ms; resumo só calcula com período ativo, sobre a lista já filtrada; sem código morto.
- Testes: check verde, puros **41/41** (12 novos do filtro), backup **71/71**.

## Como testar (v8.1)
Rodapé Versão 8.1 → Meus plantões: período Mês passado + Realizado (novembro conferível um a um); Personalizado De 17/11 Até 31/12 + RAS (todos) + Todas as situações (previstos e realizados, resumo com horas separadas); RAS Especiais sozinho; chips removendo filtro um a um e Limpar filtros; De maior que Até; período sem plantões (estado vazio); conferir nos 5 temas e largura de celular (filtros quebram em 2×2).

# v8.2 — Meta de RAS mora no RAS a Receber

Pedido do Pablo (2026-12-18, protótipo clicável aprovado): a configuração da Meta de RAS sai das Configurações e vai para a tela onde ela é acompanhada. Versão **8.2** (`?v=66`, cache `plantoes-gcm-v66`).

- **Card expansível no RAS a Receber** (`#cardGoalRas`, mesmo layout `.set-card` dos cards de Configurações): resumo no cabeçalho ("Meta de dezembro: 8 RAS" / "Sem meta neste mês — toque para definir"), progresso com anel (realizado + previsto, faltam X) ou **convite para definir** quando não há meta — o card não some mais. Expandir abre o formulário de sempre (`goalFormHtml`/`bindGoalForm`: quantidade ou valor, "valer só para este mês"), respeitando o **mês navegado** na tela (`rasYM`); trocar de mês com o card aberto remonta o formulário para o mês certo.
- **Configurações sem card da meta**: `#cardGoal`, `#setSpecial` e o diálogo `openGoalDialog` removidos (sem referências restantes).
- **Tela inicial é só widget**: card da meta sem botão Ajustar, só estatística. Função RAS a Receber oculta ⇒ nada de RAS na inicial (já era assim via `moduleOn('rasr')`, conferido); sem meta ⇒ widget some e o convite fica no RAS a Receber.
- **RAS unificado na meta** (decisão do Pablo): RAS Especial é RAS compulsório, mesma coisa — `countsRas()` conta `ras` + `especial` sempre; a opção "Contar RAS Especial" deixou de existir. `includeSpecial` só era usado na meta; o campo continua aceito/preservado no backup (ignorado), sem rejeição nova e sem mudar formato. Textos atualizados ("RAS e RAS Especial contam juntos").
- Testes: check verde, puros **47/47** (6 novos: contagem unificada mesmo com `includeSpecial=false`, widget sem Ajustar, sem meta convida), backup **71/71**.

## Como testar (v8.2)
Rodapé Versão 8.2 → RAS a Receber: card 🎯 Meta de RAS expansível (sem meta, convite; definir por quantidade e por valor; "só este mês" em mês navegado); Configurações sem card da meta; inicial com widget sem Ajustar; ocultar RAS a Receber nas Funções ⇒ widget some da inicial; RAS Especial realizado/previsto entrando na conta da meta.

# v8.3 — Meta de RAS no topo + card aberto polido

Pedido do Pablo (2026-12-18, após testar a 8.2 no celular): subir o card da Meta para o topo da tela RAS a Receber e polir o layout do card aberto. Versão **8.3** (`?v=67`, cache `plantoes-gcm-v67`). Só posição + visual/texto; nenhuma regra da 8.2 mudou (contagem unificada, convite sem meta, widget inicial, função oculta).

- **Posição**: `#cardGoalRas` logo abaixo do seletor de mês (`nav-card`) e antes do hero "RAS A RECEBER" — o seletor fica no topo porque a meta depende do mês navegado.
- **Convite curto**: sem meta, o texto virou "Defina sua meta de dezembro — por quantidade de RAS ou por valor em R$. RAS e RAS Especial contam juntos." (antes mandava "expandir este card" já expandido e repetia o resumo). Vira texto de apoio discreto (`.goal-invite`, `--muted`).
- **Card aberto** (CSS escopado em `#cardGoalRas`, só variáveis de tema — vale nos 5 temas): divisor sob o cabeçalho, respiro maior; progresso (anel + faltam X) em bloco `--panel2` com borda arredondada; segmented Quantidade/Valor em grade 2 colunas iguais (48px); campo com 52px/fonte 16px; estimativa (`#gInfo`) some quando vazia em vez de deixar buraco; "Valer só para este mês" em linha tocável de 48px com checkbox 20px alinhado (`accent-color:var(--accent)`); notice final mais curta e leve ("Conta pelo mês do serviço… Em branco (ou 0), fica sem meta."); ações com Salvar ocupando a largura restante.
- Testes: check verde, puros **47/47** (asserção do convite atualizada p/ o texto novo), backup **71/71**.

## Como testar (v8.3)
Rodapé Versão 8.3 → RAS a Receber: card 🎯 Meta logo abaixo do mês, antes dos valores; abrir sem meta (convite curto + formulário) e com meta (anel no bloco); conferir em tema claro e escuro.

# v8.4 — "Não quero meta"

Pedido do Pablo (2026-12-18): quem não quer meta não devia precisar deixar o valor zerado com o convite aparecendo para sempre. Nova opção **"Não quero meta"** no card expansível da Meta (RAS a Receber): o agente declara que quer a função para acompanhar o RAS, mas sem nenhuma meta. Versão **8.4** (`?v=68`, cache `plantoes-gcm-v68`).

- **Persistência**: `settings.rasGoal.off === true`. `sanitizeGoal` só preserva `off:true` (valor não-booleano é descartado) e não inventa o campo — backup antigo sem `off` importa igual, meta ativa como sempre; formato/schema/checksum intocados, nenhuma rejeição nova.
- **Marcado**: card encolhe para o estado discreto (resumo "Meta desativada — toque para reativar", fecha ao marcar), sem convite e sem formulário — abrindo, só o texto de apoio e a opção marcada para reativar. Widget da tela inicial não aparece (`goalCard` vazio; `goalData` com `goal:0`, `met:false`, então nem marcação de meta batida no calendário). RAS a Receber segue normal (valores/horas/lista/comparativo).
- **Desmarcando**: volta ao estado anterior — `def`/`months` nunca são apagados ao desativar, então a meta guardada (inclusive a "só para este mês") retorna como estava; sem meta guardada, volta o convite. Quem marca sem nunca ter configurado guarda o `def` vigente (inclusive o derivado da meta semanal antiga) para restaurar igual.
- **Visual**: opção em linha tocável no padrão do card polido da v8.3 (`.goal-off`/`.goal-off-row`, só variáveis de tema, 5 temas), com texto de apoio curto.
- Testes: check verde, puros **57/57** (10 novos: sanitize sem/com `off`, desligada sem widget/convite/formulário, desmarcar restaura), backup **71/71**.

## Como testar (v8.4)
Rodapé Versão 8.4 → RAS a Receber → abrir 🎯 Meta de RAS → marcar "Não quero meta": card fecha com "Meta desativada", inicial sem widget, RAS a Receber normal; abrir de novo e desmarcar: meta/convite de volta como estava. Conferir com meta definida e sem meta, em tema claro e escuro.

# v8.5 — RAS a Receber redesenhado + RAS Especial vira marcador Compulsório

Pedido do Pablo (2026-12-18): redesign da tela RAS a Receber e unificação RAS/RAS Especial — o Especial era só o RAS compulsório, então vira marcador do RAS. Versão **8.5** (`?v=69`, cache `plantoes-gcm-v69`). Direto nesta branch para o Pablo testar no celular; **sem commit/push** nesta entrega. Cabeçalho do app, botão flutuante, regras de cálculo/valores/corte/competência e comportamento da meta **não mudaram**.

## Parte A — unificação de tipos

- **Tipos de cadastro só**: Plantão Normal, RAS, Curso, Outros (`TYPES` sem `especial`; formulário, legenda e filtro acompanham — filtro da lista só tem RAS, saíram `RAS (todos)`/`RAS Especiais`).
- **Marcador `compulsorio`** (booleano, padrão do `transito`): checkbox "⭐ RAS compulsório" no formulário **só para RAS**, independente do trânsito (pode ser os dois) e **sem mudar o valor** — quem muda é o trânsito. Selo estrela na cor do antigo Especial (`--especial` renomeada para `--compulsorio` nos 5 temas, mesmos valores; `.badge.g-G` das pré-autuações usa a mesma cor laranja) na agenda (estrela sobre o ícone do dia + cartão do dia), lista, próximo plantão, leitura/impressão de anotações e lista do RAS a Receber.
- **Migração automática** (`migrateShiftType`, `js/core.js`): plantão existente/backup antigo com `type:'especial'` vira `type:'ras'` + `compulsorio:true`, sem perder campo nenhum (trânsito, local, equipe, notas…). Pontos de entrada: carga local e cópias internas/Desfazer (`storage.migrateState`, com gravação de volta quando havia especial), importação de backup (`validateBackup` **aceita** `especial` e converte — nenhuma rejeição nova; tipo desconhecido continua rejeitando), formulário ao editar/duplicar registro antigo, snapshot do Pré TRO e exportação (`buildBackup` sai sempre unificado). Formato/schema/checksum do backup intocados; `settings.includeSpecial` continua aceito/preservado e ignorado (legado da 8.2).
- **Estatísticas**: métrica "RAS compulsórios ⭐" (qtd + horas) e, nos ganhos, "RAS compulsório" (valor + qtd + horas dos realizados); gráfico por categoria fica Normal × RAS. `rasRange` ganhou recortes `comp*`/`transitMinutes` (aditivo; recortes se sobrepõem, total conta uma vez).
- **Textos**: convite da meta ("Todo RAS conta, inclusive o compulsório ⭐"), hint da taxa padrão em Meus valores, legenda do calendário ("Compulsório").
- **Saídas**: ICS mantém `Tipo: RAS` (contrato do app de alarmes) e indica compulsório no título (`⭐ RAS compulsório`) + linha `Compulsório: sim` (e `Trânsito: sim`); CSV de plantões ganhou coluna **Compulsório** (Sim/vazio) antes da de Trânsito; guarnição formato Completa ganha linha `⭐ RAS compulsório`; push do SW trata estado ainda não migrado (`especial` → "RAS compulsório"); RAS planejado virando RAS nasce `compulsorio:false`; Pré TRO (seletor/snapshot), livro e pré-autuações conferidos sem quebra.

## Parte B — redesign do RAS a Receber

Ordem: título + descrição curta → seletor de mês → **Meta expansível no topo** (fechado por padrão, convite, progresso realizado+previsto, "Não quero meta" — intacto) → resumo financeiro → resumo consolidado → lista do mês → comparativo recolhível → aviso final curto.

- **Financeiro**: "Total a receber" em destaque (sem repetir o mês nos títulos internos), Realizado verde × Previsto roxo lado a lado com quantidade, previsão de pagamento secundária ("contracheque de janeiro de 2027 · o previsto só entra se for realizado").
- **Resumo consolidado** (substitui o card de horas fragmentado): grade **RAS · Horas · Valor/hora** (média realizado+previsto; `—` sem horas), linhas Realizado/Previsto com qtd e horas, recortes **Compulsórios** e **Trânsito** com qtd/horas/valor e contexto ("2 de 3 RAS do mês" / "taxa por hora maior" / "nenhum neste mês"); sem etiquetas soltas tipo "0 padrão". Quando os dois recortes existem, nota de que se sobrepõem e não somam o total.
- **Lista do mês**: selos Realizado/Previsto, Compulsório ⭐ e Trânsito em cada linha (toque ≥ 56px), contagem no cabeçalho e estado vazio orientando ("Nenhum RAS neste mês — os realizados e agendados aparecem aqui.").
- **Comparativo recolhível** (`details`/`summary` no padrão dos cards, **fechado por padrão**): tabela compacta dos 3 meses (Total/Realizado/Previsto/Horas/RAS) com o mês selecionado destacado e **uma linha de variação objetiva** ("De novembro para dezembro: aumento de 15%.", `rasVariationText` puro em `pay.js`: sem percentual sem base válida, sem vazar com valores escondidos). Barras que repetiam a tabela saíram.
- **Aviso final** curto e discreto. Visual só com variáveis de tema (5 temas), mobile-first sem overflow horizontal, controles ≥ 44px (setas do mês, linhas da lista, checkboxes do formulário).

## Testes (v8.5)

`node tools/check.mjs` verde; `node --check` em todos `js/*.js` + `sw.js`; puros **71/71** (14 novos/atualizados: migração especial→ras+compulsorio preservando campos, compulsório não muda valor, trânsito muda, tipos/filtro sem especial, recortes de `rasMonth` sem duplicar total, variação com/sem base e com valores escondidos); backup **80/80** (9 novos: as 3 fixtures antigas já traziam RAS Especial — importam e convertem nas 3, exportação sai unificada nas 3, mesclar preserva marcador local + converte o do arquivo, Desfazer preserva, `migrateState` da carga local converte); smoke de renderização em Node com DOM stub 16/16 (tela nova, lista, estatísticas, calendário, ICS, guarnição); servidor local com 200 nas páginas/arquivos alterados. **Sem aparelho real** — validar no celular do Pablo.

## Como testar (v8.5) — roteiro no celular

1. **Atualização/migração**: abrir com dados da 8.4 que tenham RAS Especial → rodapé Versão 8.5; os antigos aparecem como **RAS com selo ⭐ Compulsório** na agenda (estrela no dia), na lista e no RAS a Receber, com mesmo valor/horário/local. Filtro de Meus plantões só com "RAS".
2. **Cadastro**: Novo plantão → tipos só Plantão Normal/RAS/Curso/Outros; em RAS aparecem "RAS compulsório" e "Atividade no trânsito" (marcar os dois, salvar, conferir selos e valor = taxa de trânsito); em Plantão Normal/Curso/Outros os checkboxes somem. Editar e duplicar um RAS compulsório mantém o marcador.
3. **RAS a Receber**: ordem mês → Meta (fechada) → Total/Realizado verde/Previsto roxo com quantidades → Resumo (RAS/Horas/Valor-hora, realizado×previsto, recortes Compulsórios e Trânsito) → lista com selos → Comparativo fechado (abrir: tabela 3 meses, selecionado destacado, frase de variação) → aviso curto. Navegar meses (anterior/seguinte/voltar ao atual), mês sem RAS (estado vazio), olho de esconder valores (variação oculta).
4. **Meta intacta**: definir meta, convite sem meta e "Não quero meta" como na 8.4; RAS compulsório conta na meta.
5. **Estatísticas**: métrica RAS compulsórios e ganho compulsório no período.
6. **Backup**: exportar e importar (mesclar e substituir) um backup antigo com RAS Especial → entra convertido; Desfazer após importar mantém os marcadores; export novo sem nenhum "especial" (conferir no arquivo, se quiser).
7. **Temas**: conferir a tela nova e o selo ⭐ nos 5 temas (claro e escuros), sem rolagem horizontal.

## v8.6 — Meta de RAS em horas, estimativa pelo RAS comum, checklist no topo (19/12, print anotado do Pablo)

Sobre a 8.5 publicada. Versão **8.6**, `?v=70`, cache `plantoes-gcm-v70`.

- **Unidade da meta: horas** (pedido 1 do print). Tipo de meta agora é **"Horas de RAS"** ou **"Valor em R$"**. Meta em horas conta horas de RAS realizadas+previstas no mês do serviço (todo RAS: comum, compulsório ⭐ e trânsito). Progresso/anel/widget/resumo fechado em horas ("72h/96h", "Faltam 24h de RAS", ritmo "~Xh de RAS por dia"). Campo de horas inteiro 0–744; branco/0 = sem meta.
- **Migração**: meta antiga por quantidade (`mode:'qty'`, incl. backup antigo e meta semanal legada ×4) converte assumindo o **RAS comum de 12h**: `hours = qty × 12` (8 RAS → 96h), teto 744h, sem rejeição nova e sem mudar formato/schema/checksum. `sanitizeGoalCfg` aceita `mode:'qty'|'hours'|'money'`; o campo `qty` continua gravado como espelho (`hours ÷ 12`) para uma versão antiga ainda enxergar meta aproximada. Meta "só para este mês" e "Não quero meta" preservam/convertem igual.
- **Progresso × estimativa** (confirmação do Pablo, 19/12): meta em **valor** progride pelo **valor real recebido** — RAS trânsito pagando mais aproxima/bate a meta mais cedo (ajuste automático, `have = realizado+previsto` reais); meta em **horas** conta horas, independente do valor. Só a **estimativa** de conversão usa o RAS comum.
- **Estimativa pelo RAS comum** (pedido 2): saiu a média do mês e o fallback 8h×taxa (o "R$ 308,64 por RAS" do print). Toda estimativa usa `rasRate` vigente do perfil do mês (valor/hora comum, sem trânsito): meta em horas ≈ horas×rasRate; meta em valor ≈ valor/rasRate horas; "faltam" idem. Textos: "pelo valor do RAS comum (R$ X/h)".
- **Layout** (pedido 3): painel do card em grid com respiro (`#rasGoalForm`), aviso em fluxo sem sobrepor, Salvar/Cancelar lado a lado íntegros (flex 1/1, sem corte em mobile estreito).
- **Checklist no topo** (pedido 4): "Valer só para este mês" e "Não quero meta" agrupados num bloco de configurações no **topo do card aberto**, antes do formulário, mesmo padrão visual de checklist, com textos de apoio. Comportamentos intactos: valer-só-mês só grava ao salvar; Não quero meta efeito imediato (some convite/formulário/widget), desmarcar restaura a meta guardada (agora em horas); estado desativado mostra o bloco no topo com a opção marcada + explicação.
- Textos atualizados: convite ("por horas de RAS ou por valor em R$"), resumo fechado ("Meta de dezembro: 96h de RAS"), widget/anel/faltam/ritmo em horas; "meta batida" do calendário segue via `goalData().met`.

Testes: check verde; puros **81/81** (migração qty→horas ×12 e teto, formato novo preservado, progresso/faltam em horas, estimativa pela taxa comum com trânsito sem alterar, checklist no topo antes do formulário, meta semanal legada); backup **80/80** (fixtures antigas com meta qty 8 importam convertendo para 96h; round-trip do formato novo); `node --check`; servidor local 200. **Sem aparelho real** — validar no celular do Pablo (card aberto nos 5 temas, botões sem corte).

Roteiro rápido: rodapé 8.6 → RAS a Receber → abrir Meta: checklist no topo; tipo Horas/Valor; digitar 96h e conferir estimativa pelo RAS comum; salvar e ver resumo "96h de RAS", anel e faltam em horas; marcar Não quero meta e desmarcar (meta volta); meta antiga por quantidade aparece convertida ×12.

## v8.7 — Valores do RAS moram no RAS a Receber (19/12, print anotado do Pablo)

Sobre a 8.6 publicada. Versão **8.7**, `?v=71`, cache `plantoes-gcm-v71`. Pedido do Pablo: "Configuração dos valores do RAS está em VENCIMENTOS, mas penso que devemos levar ele para a tela de RAS a Receber, em um card de configuração expansível."

- **Card novo "💲 Valores do RAS"** na tela RAS a Receber, expansível e **fechado por padrão** (padrão visual do card Meta), resumo no cabeçalho ("Padrão R$ 38,58/h · Trânsito R$ 40,50/h", respeita esconder valores). Posição: **depois da lista "RAS do mês" e antes do Comparativo** — configuração não compete com Meta/resumo. Expandido: RAS padrão (R$/h, vale para todo RAS incl. compulsório ⭐) e RAS trânsito (R$/h, atividade no trânsito), Salvar/Cancelar íntegros; trocar de mês com o card aberto remonta para o mês certo.
- **Vigência (crítico)**: salvar grava perfil vigente **a partir do mês navegado** (`withRasRates` puro em `pay.js`, copiando os demais campos do perfil vigente naquele mês via `sanitizePay` — extras, cortes e demais campos de pay sobrevivem). Perfil já começando no mês navegado é atualizado, sem duplicar. Meses anteriores mantêm os valores deles; aviso na tela: "Vale a partir de dezembro de 2026; meses anteriores mantêm os valores deles." Validação: dinheiro não negativo, toast claro em formato inválido. Estimativa da meta pelo RAS comum acompanha o novo valor no re-render.
- **Vencimentos**: campos RAS padrão/trânsito e o título "RAS (valor por hora)" **removidos** do formulário "Meus valores" (fica uma dica apontando para o card novo); salvar preserva as taxas do perfil fonte, nunca zera. Tiles "RAS por hora"/"RAS trânsito" da Base de cálculo removidos (grade `auto-fit` se ajusta aos 4 restantes). Com RAS a Receber oculto, nada muda além da ausência dos campos — valores seguem valendo nos cálculos.
- Cálculos inalterados (mesmos `rasRate`/`rasTransit` por vigência); backup sem campo novo, formato intacto, backup antigo importa igual. Aviso do rodapé do RAS a Receber e das Estatísticas atualizados para citar o card novo.

Testes: check verde (182 ids); puros **87/87** (6 novos: cria perfil do mês sem tocar passado, copia demais campos + extras/cortes/start, atualiza perfil do mês sem duplicar, RAS passado na taxa antiga × mês editado na nova, salvar Vencimentos sem campos RAS preserva taxas); backup **80/80**; `node --check` em todos JS+sw; servidor local 200. **Sem aparelho real** — validar no celular do Pablo.

Roteiro rápido: rodapé 8.7 → RAS a Receber → card "Valores do RAS" fechado com resumo → abrir, conferir taxas do mês, mudar padrão e salvar (resumo/total/meta atualizam; mês anterior mantém taxa antiga ao navegar) → Vencimentos → "Meus valores" sem campos de RAS, salvar e conferir que taxas não zeraram → Base de cálculo sem tiles de RAS.

## v8.8 — Widget da Meta na inicial melhorado, sem Ritmo (19/12, protótipo do ChatGPT filtrado)

Sobre a 8.7 publicada. Versão **8.8**, `?v=72`, cache `plantoes-gcm-v72`. Pablo enviou um protótipo do ChatGPT do card da inicial; Lume filtrou, Pablo aprovou **sem o bloco Ritmo** ("Eu só não gostei muito desse Ritmo, até mesmo no protótipo") e mandou implementar direto na `musegcm`.

- **Dado real confirmado pelo Pablo**: cada RAS tem **duração inicial de 6 horas** (não existe RAS de 3h); comum e trânsito têm valores/hora diferentes, configurados pelo agente (card Valores do RAS, v8.7).
- **Widget novo** (`goalWidget` em `meta.js`, usado só na inicial; o card Meta do RAS a Receber segue o `goalCard` de sempre): cabeçalho "Meta de RAS" + mês/tipo (financeira ou horas) + chip "X dias restantes" (só mês corrente); anel com **% da meta**, meta do mês em destaque, barra de progresso, realizado × restantes; chips **Realizados** (qtd RAS · horas), **Previstos** (qtd · horas) e **Total previsto** (R$ ou horas conforme o tipo); **Planejamento da meta**: quantos RAS de 6h faltam — comuns (6h × `rasRate` vigente) ou trânsito (6h × `rasTransit`), com o valor de cada um (`goalPlan` puro); na meta por horas, o equivalente em RAS de 6h para as horas restantes (mesma contagem comum/trânsito). Meta batida mostra conquista, sem planejamento. Rodapé: "Cada RAS tem duração inicial de 6 horas." + link **Configurações** que navega ao RAS a Receber no mês corrente e abre o card da Meta expandido (`openGoalConfig` em `rasr.js`, `data-act="goalconfig"`).
- **Sem Ritmo**: nenhum bloco/texto de ritmo no widget; o ritmo antigo ("~Xh de RAS por dia") também saiu do `goalCard`.
- Regras intactas: widget só estatística, sem formulário; sem meta, "Não quero meta" ou função RAS a Receber oculta = widget some; progresso realizado+previsto; meta em valor pelo valor real (trânsito acelera); esconder valores mascara também o planejamento; cálculos e backup inalterados. CSS novo `.gw-*` só com variáveis de tema (5 temas), compacto, sem overflow mobile.

Testes: check verde (?v=72 41×/41×, 182 ids); puros **96/96** (9 novos: planejamento 6h comum/trânsito pelas taxas vigentes, widget financeiro/horas sem Ritmo, equivalente em RAS de 6h, batida sem planejamento, chip de dias só no mês corrente, widget some sem meta/desligada, esconder valores); backup **80/80**; `node --check` em todos JS+sw; servidor local 200. **Sem aparelho real** — validar no celular do Pablo (widget nos 5 temas, link Configurações abrindo o card).

Roteiro rápido: rodapé 8.8 → inicial com meta definida: widget novo com dias restantes, %, chips e planejamento em RAS de 6h → tocar Configurações: abre RAS a Receber com card Meta expandido → meta batida: conquista sem planejamento → Não quero meta: widget some.

## v8.9 — Migração da meta antiga pelo RAS padrão de 6h (19/12, decisão do Pablo)

Sobre a 8.8 publicada. Versão **8.9**, `?v=73`, cache `plantoes-gcm-v73`.

- **Correção**: a migração da meta antiga por quantidade (v8.6) convertia `qty × 12h`, dobrando a meta (8 RAS → 96h). Dado real do Pablo: o RAS **padrão é 6h** (pode esticar para 8h/12h). Agora `GOAL_RAS_HOURS=6`: meta antiga `mode:'qty'` (def, months "só para este mês", backup antigo e meta semanal legada ×4) converte **`qty × 6h`** (8 RAS → **48h**; semanal 3 → 72h), com ajuste manual se o agente quiser mais. Espelho `qty` gravado para versão antiga passa a ser `hours ÷ 6` (teto 60, como antes).
- **Sem re-migração**: meta já gravada em horas/valor não muda — inclusive quem testou 8.6–8.8 e já gravou a meta convertida ×12 (não há como distinguir de uma meta em horas legítima; ajustar manualmente no card Meta se for o caso).
- Planejamento do widget em blocos de 6h (v8.8) intacto; agora migração e planejamento contam igual. Formato/schema/checksum do backup intactos, nenhuma rejeição nova.

Testes: check verde; puros e backup atualizados para ×6 (qty 8 → 48h) e verdes; `node --check`; servidor local 200. **Sem aparelho real** — validar no celular do Pablo.

Roteiro rápido: rodapé 8.9 → importar backup antigo com meta por quantidade (ex.: 8 RAS) → Meta mostra 48h → ajustar manualmente se quiser mais.

## v9 — Topo novo da inicial (banner + foto) e meta só pelo realizado (19/12, protótipo aprovado + print do Pablo)

Sobre a 8.9 publicada. Versão **9**, `?v=74`, cache `plantoes-gcm-v74`.

**Frente A — topo novo** (protótipo clicável `plantoes-gcm-topo-banner-prototipo` aprovado pelo Pablo; resolve o texto espremido ao lado de Tema/olho):
- Barra superior como hoje: emblema + "Plantões GCM / Campos dos Goytacazes", botão Tema e olho de privacidade.
- **Banner compacto** na inicial, abaixo da barra, ligado ao tema (gradiente + fundo do tema, 5 temas; sem brasão oficial): saudação dentro, **foto personalizada quadrada de bordas arredondadas** sobre o banner, corte centralizado; sem foto, emblema do tema (Branco: escudo). Nome longo quebra sem espremer a foto.
- **Faixa de informações** abaixo do banner, 3 colunas: Previsão do mês (líquido estimado, mascarado pelo olho) · Vencimento (último dia útil do mês, rolando p/ o mês seguinte quando já passou — `nextPayDate` puro em `js/profile.js`) · Dias restantes. Toque na faixa abre Vencimentos; função Vencimentos oculta esconde a faixa. A linha do RAS do mês continua abaixo da faixa.
- **Foto** (`js/profile.js`, novo): Configurações > card Perfil, escolher/remover com prévia. Reduzida ao salvar (recorte quadrado centralizado, máx. 512px, JPEG q0.82, orientação EXIF respeitada). Guardada **só no aparelho, fora do estado/backup**, em chave própria `gcm_profile_photo_v1` do localStorage: exportar não inclui, importar (mesclar/substituir, backup antigo) não apaga nem rejeita, "Limpar todos os dados" apaga (`wipeAllData` + textos de confirmação citam a foto). Aviso na tela: só neste aparelho, não entra no backup. Falha de armazenamento = toast claro e o app segue sem foto.

**Frente B — meta só conta realizado na conclusão** (print do Pablo: realizado R$ 1.157,40 de meta R$ 1.200 + 1 previsto de 6h mostrava 100%/"Meta batida"):
- `goalData`: `have` = **só realizado** (valor ou horas); `planned`/`haveAll`/`covers`/`pctPlanned` novos. Conclusão (`met`), %, anel, barra principal, faltam, `need` e planejamento (RAS de 6h) saem do realizado — previsto pode ser cancelado/não concluído.
- Previsto segue visível como informação: chips Realizados/Previstos/Total, **segmento claro** na barra do widget (nunca verde de conquista, sem passar de 100%) e, quando cobre o que falta, "Faltam R$ X — o previsto cobre, falta realizar" (widget e card do RAS a Receber).
- "Meta batida" só com realizado >= meta (horas e valor): widget, card e marcação do calendário/planejamento (`planDays` via `goalData().met`). Textos "realizados + previstos" da meta atualizados (formulário, diálogo Planejar RAS).

Testes: check verde (?v=74 42×/42×, 190 ids, sintaxe 40 JS); puros **111/111** (caso do print: 90% pelo realizado sem batida, covers, segmento claro, bate ao realizar; meta horas idem; foto recorte/chave/inválida/wipe; vencimento último dia útil); backup **83/83** (foto fora da exportação, importar backup antigo preserva a foto, limpar apaga); servidor local 200. **Sem aparelho real** — validar no celular do Pablo (foto real da galeria/câmera, banner nos 5 temas, altura da primeira dobra, nome longo).

- **Crédito no rodapé** (nota do Pablo, 19/12): passa a creditar também o ChatGPT — "Programado por IA · **Claude**, **Lume** e **ChatGPT**" (`js/render.js`), mantidos "Desenvolvido por GCM Prado · GCMCG/RJ" e o link do Instagram.

Roteiro rápido: rodapé 9 → inicial: banner + faixa (tocar abre Vencimentos, olho mascara) → Configurações > Perfil: escolher foto (aparece quadrada no banner), remover (volta emblema) → trocar temas com/sem foto → meta com previsto cobrindo: faltam + "o previsto cobre", sem Meta batida → realizar o previsto: meta bate.

## v9.1 — Faixa do topo sem dia de pagamento (19/12, decisão do Pablo)

Sobre a 9 publicada. Versão **9.1**, `?v=75`, cache `plantoes-gcm-v75`.

- O dia de pagamento **varia** e o Pablo nunca trouxe função de dia de pagamento ao app: a faixa abaixo do banner perde **Vencimento (data)** e **Dias restantes** (o `nextPayDate` da v9 e seus testes foram removidos; não era usado em outro lugar).
- Faixa agora: **Previsão do mês** em destaque (líquido estimado, olho mascara) + ação clara **"Vencimentos ›"**; toque em qualquer ponto abre Vencimentos. Função Vencimentos oculta continua escondendo a faixa, e a linha do RAS do mês segue abaixo. Layout em linha (valor à esquerda, link em pílula à direita, variáveis de tema nos 5 temas), sem buraco das 3 colunas.

Testes: check verde (?v=75 42×/42×, cache coerente, 190 ids); puros **108/108** (saíram os 4 do `nextPayDate`, entrou asserção da faixa só com previsão + link); backup **83/83**; `node --check` em todos JS+sw; servidor local 200. **Sem aparelho real** — validar no celular do Pablo (faixa nos 5 temas, toque abre Vencimentos).

Roteiro rápido: rodapé 9.1 → inicial: faixa só com Previsão + "Vencimentos ›" → tocar abre Vencimentos → olho mascara o valor → ocultar Vencimentos nas funções: faixa some.

## v9.2 — Banners dos temas no topo (19/12, arte do ChatGPT)

Sobre a 9.1 publicada. Versão **9.2**, `?v=76`, cache `plantoes-gcm-v76`.

- Pablo gerou no ChatGPT, a partir da especificação da Lume (`plantoes-gcm-banners-temas-especificacao-imagens.md`), um banner horizontal por tema (2172×724, sem texto/brasão, esquerda limpa p/ foto+saudação, desenho à direita). Convertidos para `img/temas/banner-{branco,azul,pmu,verde,romu}.webp`, **1080×360 WebP q80**: branco 9.768 B, azul 12.858 B, pmu 16.000 B, verde 17.736 B, romu 19.538 B (total ~76 KB).
- Banner do topo usa `--banner-tema` (definido por tema em `css/brand.css`) com véu em gradiente à esquerda p/ a saudação ler; **Branco** com véu claro e texto escuro. Se a imagem faltar, o gradiente da marca (`--grad-brand`) segura o fundo. Troca de tema troca o banner; os 5 entram no precache do SW (offline).
- Conferência visual com saudação/foto simuladas nos 5: composição e contraste bons, nenhum banner problemático.

Testes: check, puros e backup completos verdes; `node --check`; servidor local 200 incl. as 5 imagens. **Sem aparelho real** — validar no celular do Pablo (banner nos 5 temas, com/sem foto, nome longo).

Roteiro rápido: rodapé 9.2 → inicial nos 5 temas: banner muda com o tema, saudação legível (Branco texto escuro) → com foto e sem foto → offline: banner continua.

## v9.3 — Galeria de avatares no Perfil (19/12/2026)

Decisão do Pablo: perfil só com galeria de avatares prontos, **sem foto pessoal**; tudo de perfil em Configurações > Perfil, banner só mostra o escolhido.

- **18 avatares** estilo sticker em `img/avatares/<id>.webp` (384×384, WebP q78, ~368 KB no total, precache offline): Institucionais (GCM/PMU/ROMU homem e mulher), Grupamentos (Ronda Escolar, Trânsito, Proteção Social, Canil K9 bônus, Proteção Ambiental, Maria da Penha) e Temáticos (Faca na Caveira, Caveira ROMU, Posto Fixo, Centro + Seguro, Pistola, Pistola Rosa). 15 artes do ChatGPT enviadas pelo Pablo; Maria da Penha, Pistola, Pistola Rosa e Centro + Seguro gerados pela Lume no mesmo estilo (o Centro enviado era "Patrulhamento" com texto GCM/viatura, fora do padrão). Rótulos de grupamento nas artes (Proteção Social/Ambiental, Posto Fixo, K9) mantidos — legíveis e no estilo aprovado. Fundo próprio azul/dourado coeso em todas (sem remoção de fundo: a franja do recorte ficaria pior que o fundo coeso com moldura), então assentam em qualquer tema.
- **Efeito no avatar** no banner (anel dourado + brilho/sombra) e **efeito shine do logo do topo removido** (pedido do Pablo: não muitos efeitos).
- Galeria em Configurações > Perfil: grade agrupada com nomes, escolhido marcado, opção "Padrão do tema" (emblema). Escolha em `settings.avatar` (código): **entra no backup**, backup antigo sem o campo importa igual, código desconhecido cai no padrão sem rejeitar (export e import sanitizam).
- **Foto pessoal removida**: input/escolher/remover fora, chave antiga `gcm_profile_photo_v1` limpa ao abrir e no wipe.
- Testes: check verde, puros 106/106, backup 83/83. Sem aparelho real — Pablo valida grade/efeito nos temas no celular.
- Roteiro: Configurações > Perfil, tocar num avatar (banner muda na hora), voltar ao padrão, trocar de tema com avatar escolhido, exportar/importar backup mantendo a escolha.

## v9.4 — Correção do topo: avatar sem escudo sobreposto + borda do card (19/12/2026)

Print do Pablo (tema Branco, nome longo): escudo azul sobreposto ao avatar do banner, saudação apertada e pedido de borda mais grossa pegando todo o card. Versão **9.4**, `?v=78`, cache `plantoes-gcm-v78`.

- **Causa do bug:** a caixa do avatar (`#heroPhoto`/`#profileAvatarPrev`) nasce no HTML com o escudo padrão (`span.hero-shield`) e `paintProfileAvatar` **acrescentava** o `<img>` do avatar/emblema sem remover o escudo. Como a caixa é `display:grid`, os dois filhos dividiam a caixa em duas linhas: escudo em cima, avatar espremido embaixo (overflow escondia o resto).
- **Correção:** `fill()` limpa a caixa antes de pintar — ela fica com **um único filho**: avatar escolhido OU emblema do tema OU escudo padrão (Branco sem avatar). CSS defensivo `.hero-photo>*{grid-area:1/1}`. Vale para banner e prévia em Configurações > Perfil. Logo do topo conferido íntegro (SVG no Branco, emblema nos demais, um só visível via `paintEmblem`).
- **Saudação:** avatar mobile 68→64px, título `clamp(21px,5.8vw,26px)` no mobile com `text-wrap:balance` e `line-height:1.08`, subtítulo menor — nome longo quebra sem apertar/sobrepor.
- **Borda do card:** 3px na cor dourada do tema (`--gold` misturado com `--brand`) ao redor de todo o card banner+faixa (laterais, topo, divisória e base, raio 20px), nos 5 temas. Com Vencimentos oculto (faixa escondida), o banner fecha a borda embaixo e arredonda os 4 cantos (`:has(.hero-strip.hidden)`).
- Testes: check verde, puros com asserções novas do filho único/borda, backup completo. Composição simulada mobile (nome longo/curto, com/sem avatar, 5 temas) sem overflow/sobreposição. **Sem aparelho real** — print do Pablo é o veredito.
- Roteiro: rodapé 9.4 → inicial Branco com avatar: só o avatar, sem escudo → voltar ao padrão: só emblema/escudo → nome longo sem sobreposição → borda grossa em volta do card nos 5 temas → ocultar Vencimentos: banner com borda fechada.

## v9.5 — Avatar do banner abre o Perfil (19/12/2026)

Pedido do Pablo: acessibilidade — ao clicar no avatar de perfil, o card Perfil de Configurações é aberto. Versão **9.5**, `?v=79`, cache `plantoes-gcm-v79`.

- Avatar do banner vira **botão de verdade** (`#heroPhoto`, `aria-label="Abrir perfil"`, área 64–76px, foco visível p/ teclado/leitor de tela, toque com leve escala). Funciona com avatar escolhido ou emblema padrão.
- `openProfile()` em `js/profile.js`: navega p/ Configurações, fecha os outros cards, **expande o card Perfil**, rola até ele (respeita `prefers-reduced-motion`), destaque dourado breve (`.set-card.flash`) e foco no título do card. Voltar retorna à inicial (`settingsFrom` existente).
- Saudação e faixa de Vencimentos intocadas (botões separados, sem sobreposição).
- Testes: check, puros (asserções novas do botão/rota), backup completos; `node --check`; servidor local 200. **Sem aparelho real** — Pablo valida o toque no celular.
- Roteiro: rodapé 9.5 → tocar no avatar (com e sem avatar escolhido): Configurações abre com Perfil expandido e destacado → Voltar volta à inicial → faixa Vencimentos continua abrindo Vencimentos.

## v9.6 — Saudação por tema: ROMU/PMU (19/12/2026)

Pedido do Pablo: tema ROMU saúda "Boa tarde, ROMU <nome>", tema Polícia Municipal saúda "Boa tarde, PMU <nome>", outros temas como hoje (GCM). Versão **9.6**, `?v=80`, cache `plantoes-gcm-v80`.

- `greetDisplayName(name, theme)` puro em `js/core.js` (junto dos temas): prefixo ROMU/PMU nos temas `romu`/`pmu`, GCM nos demais. Prefixo já escrito no nome de guerra (GCM/PMU/ROMU, variações com pontos/minúscula/hífen) é **trocado** pelo do tema, nunca empilhado; nome parecido (ex.: Romulo) não é tratado como prefixo. Nome vazio/ausente/só o prefixo: saudação sem prefixo solto ("Boa tarde.").
- `renderHeader` (`js/settings.js`) usa o helper com `currentTheme()`; `setTheme` (`js/theme.js`) repinta o cabeçalho, então trocar de tema atualiza a saudação na hora (popup do topo e Configurações).
- **Só exibição**: nome salvo e backup não mudam.
- Testes: puros com 16 asserções novas (prefixos dos 5 temas, troca sem duplicar, variações, nome vazio, nome salvo intacto); check/backup completos; `node --check`; servidor local 200. **Sem aparelho real** — Pablo valida no celular.
- Roteiro: rodapé 9.6 → tema ROMU: "ROMU <nome>" → tema PMU: "PMU <nome>" → Branco/Azul/Verde: "GCM <nome>" → nome escrito com prefixo não duplica → sem nome: saudação limpa.

## v9.7 — Reflexo no avatar do banner (19/12/2026)

Pedido do Pablo: o efeito no avatar do agente é o reflexo que fica passando sobre ele, o que era usado antes no logo (shine removido do logo na v9.3). Versão **9.7**, `?v=81`, cache `plantoes-gcm-v81`.

- `button.hero-photo::after` em `css/app.css`: faixa de luz inclinada (branco + `--gold-soft`) varrendo o avatar do banner, reaproveitando o `@keyframes shine` que já existia em `css/brand.css` — ciclo de 5,5s com pausa longa (varre nos últimos 30%, passagem suave ~1,6s). Recortada pelo quadrado arredondado (`overflow:hidden` da caixa), `pointer-events:none` (toque p/ abrir o Perfil intacto), só `transform`/`opacity` (sem custo perceptível). Anel dourado/brilho da v9.3 mantidos.
- Vale com avatar escolhido e com emblema padrão (é o botão do banner; a prévia em Configurações > Perfil não tem reflexo). `prefers-reduced-motion`: reflexo desligado (regra explícita + desligamento global existente).
- Testes: check, puros (asserção nova do shine/toque/reduced-motion), backup completos; `node --check`; servidor local 200. **Sem aparelho real** — Pablo valida no celular (discrição do reflexo nos 5 temas).
- Roteiro: rodapé 9.7 → inicial: reflexo passa sobre o avatar de tempos em tempos → trocar avatar/tema: reflexo continua → tocar no avatar: Perfil abre igual → movimento reduzido no aparelho: sem reflexo.

## v9.8 — Itens menores da auditoria v9.7 (19/12/2026)

Pablo aprovou corrigir os 3 itens menores da auditoria somente-leitura da v9.7. Versão **9.8**, `?v=82`, cache `plantoes-gcm-v82`. Sem mexer na suspeita dos Valores do RAS/perfil futuro (decisão pendente), precache, `ctb.js` ou CSP.

- **Zona de perigo** (`index.html`): texto não promete mais apagar "foto do perfil" (foto pessoal removida na v9.3) — agora "configurações (incl. avatar escolhido) e cópias internas", que é o que o wipe apaga.
- **Seletor Horas/Valor da meta** (`js/meta.js`): botões com `aria-pressed` sincronizado no `paint()` (padrão da galeria de avatares); grupo vira `role="group"` (botões de alternância, não radiogroup sem radio). Leitor de tela anuncia o tipo selecionado.
- **`openGoalConfig`** (`js/rasr.js`): rolagem respeita `prefers-reduced-motion` (`auto` quando reduzido), igual ao `openProfile`.
- Bônus: classe CSS morta `.hero-photo-img` removida (`css/app.css`).
- Testes: check, puros (asserção nova dos 3 itens + CSS morto), backup completos; `node --check`; servidor local 200. **Sem aparelho real**.
- Roteiro: rodapé 9.8 → Backup > Zona de perigo: texto cita avatar, não foto → RAS a Receber > Meta: alternar Horas/Valor (leitor de tela anuncia) → widget Configurações com movimento reduzido: sem rolagem animada.

## v9.9 — Card Próximo Plantão novo (19/12/2026)

Pablo aprovou o protótipo clicável (filtrado do protótipo em imagem do ChatGPT) e mandou incluir na `musegcm` para ver como fica. Versão **9.9**, `?v=83`, cache `plantoes-gcm-v83`. Backup/cálculos intocados.

- Card na inicial abaixo do banner/faixa: cabeçalho na cor da marca do tema (sem escudo decorativo/faixa diagonal), bloco de data (dia da semana/dia/mês), título, selo do tipo real (+ Compulsório/Trânsito quando houver), horário com duração, local só se informado (com botão de copiar), botão **Abrir ›** (editar, comportamento `data-act="edit"` existente).
- Contador em faixa própria no celular (não espreme): caixinhas dias/horas/min — "Faltam" aguardando; **EM ANDAMENTO** com "Término em" e barrinha de progresso quando já começou. Em andamento tem prioridade de exibição (`pickNextShift` puro em `js/core.js`: Previsto ainda não terminado, início mais antigo; Realizado/passado fora; vazio = estado gracioso com Cadastrar plantão).
- Contador ao vivo: timer único alinhado à virada do minuto (`armNextTimer`/`paintNextCount` em `js/home.js`), atualiza só números/barra/aria-label, limpa a cada render, para ao sair da inicial e rearma na volta; virada de estado (começou/terminou) re-renderiza o card. `nextCountdown` puro/testável (ceil p/ nunca mostrar zero antes de começar; cruza meia-noite; progresso 0–100). Barrinha sem transição com `prefers-reduced-motion`.
- Equipe real nos chips (`gcmChips` com owner, agente destacado ★), "👥 N na equipe"; sem equipe: "👥 Só você". Nomes longos quebram sem espremer (overflow-wrap). Cores só de variáveis de tema (5 temas legíveis).
- Testes: check verde (?v=83 42×/42×, cache coerente, 188 ids), puros **133/133** (6 asserções novas: prioridade do em andamento, contador do protótipo 1d11h32, término/progresso, meia-noite, amanhã exato, 30s antes), backup **83/83**; `node --check` em todos JS+sw; servidor local 200. **Sem aparelho real** — Pablo valida no celular (primeira dobra, 5 temas, contador virando o minuto).
- Roteiro: rodapé 9.9 → inicial: card novo abaixo do banner → esperar virar o minuto: contador atualiza sem piscar a tela → plantão em andamento: tag + término + barra → trocar os 5 temas → Abrir edita o plantão.

## v10 — Card Próximo Plantão compacto e padronizado (19/12/2026)

Pablo testou a v9.9 no celular (print 19:58) e pediu reduzir o card, que ficou "bem grande e bem fora do layout padrão quando comparado aos demais", e padronizar com os demais. Versão **10**, `?v=84`, cache `plantoes-gcm-v84`. Backup/cálculos intocados; contador/prioridade/timer da v9.9 preservados.

- Mesmo padrão dos cards vizinhos da inicial (Calendário/Meta de RAS/Alertas): `.card` comum (padding 16, raio `--r`, sem `padding:0`/raio próprio) e cabeçalho `.card-head` com ícone+título 15px (`IC('timer')` + título) e **Abrir ›** discreto à direita — sai a faixa azul cheia de marca com borda dourada.
- Bloco de data compacto (48px, dia 24px) ao lado de título+selos na mesma linha, horário/duração em linha muted e local só se informado.
- Contador discreto numa linha de chips pequenos ("Faltam **01** dia **11** h **02** min"), sem a caixa `panel2` nem as caixinhas gigantes; **EM ANDAMENTO** + "Término em" + progresso fino (5px) quando já começou.
- Equipe em chips pequenos (`gcmChips` no tamanho padrão) + "N na equipe"/"Só você" na mesma faixa, quebrando em 1–2 linhas sem espremer. Estado vazio no mesmo padrão, com Cadastrar ao lado do texto.
- Altura estimada no celular: de ~310px (v9.9) para ~205–230px conforme equipe/local (≈ 1/3 menor), devolvendo a primeira dobra (banner + Próximo + início do Calendário). Cores só de variáveis de tema (5 temas).
- Testes: check, puros (asserção nova do padrão compacto), backup completos; `node --check`; servidor local 200. **Sem aparelho real** — Pablo valida tamanho/padrão e primeira dobra no celular.
- Roteiro: rodapé 10 → inicial: card no mesmo padrão dos demais e bem menor → contador vira o minuto → em andamento: tag + término + barra fina → 5 temas → Abrir edita.

## v10.1 — Banner do topo padronizado com os demais cards (19/12/2026)

Pablo aprovou o card Próximo Plantão da v10 e pediu o mesmo tratamento no banner/faixa do topo: "Sinto que ela não se comunica com os demais cards. Parece um outro layout." Escolheu implementar direto na `musegcm`. Versão **10.1**, `?v=85`, cache `plantoes-gcm-v85`. Backup/cálculos intocados.

- **Mesma moldura dos cards**: `.home-hero` vira `.card` (borda fina `--line`, raio `--r`, sombra e fundo panel padrão do `brand.css`), sem padding e com `overflow:hidden` recortando banner+faixa. Sai a borda dourada grossa de 3px da v9.4 e o raio próprio de 20px; o dourado fica só no anel do avatar e em detalhes.
- **Saudação menor**: título de `clamp(23px,6vw,34px)` para `clamp(19px,5vw,23px)` (celular `clamp(18px,5.2vw,21px)`), perto dos títulos dos cards, mantendo destaque de fonte display/peso; subtítulo 12,5px. Nome longo continua quebrando sem espremer.
- **Banner mais discreto e baixo**: `min-height` 104→88px (celular 96→80px), avatar 76→60px (celular 64→56px, raio `--r`), véu da cor do painel (`--panel` 80%→20%) no lugar do preto — a arte do tema aparece à direita e some atrás da saudação; no Branco o painel é branco e o texto segue escuro. Altura total estimada (banner+faixa): ~167→~144px, celular ~159→~132px.
- **Faixa integrada**: Previsão do mês sem linha divisória forte — mesmo fundo do card, divisória fina `1px solid var(--line)`, valor 18px e botão **Vencimentos ›** no mesmo desenho do `.btn.small` (botão Abrir do card Próximo Plantão). Nota (`greetMsg`) dentro do card com padding padrão; faixa oculta (Vencimentos oculto) fecha o card sem moldura sobrando.
- Preservados: avatar tocável → Configurações > Perfil, shine, saudação ROMU/PMU, olho de privacidade, faixa oculta sem Vencimentos, 5 temas legíveis.
- Testes: check, puros (asserção v9.4 da borda grossa invertida + asserção nova da padronização), backup completos; `node --check`; servidor local 200. **Sem aparelho real** — Pablo valida no celular.
- Roteiro: rodapé 10.1 → inicial: banner na mesma moldura dos cards e mais baixo → faixa integrada, Vencimentos › abre Vencimentos → tocar no avatar abre o Perfil → 5 temas (Branco texto escuro) → ocultar Vencimentos nas funções: faixa some e o card fecha limpo.

## v10.2 — Anotações do Pablo: Perfil concentrado, sem logo (19/12/2026)

Pablo mandou print anotado (21:01) com 6 pedidos. Versão **10.2**, `?v=86`, cache `plantoes-gcm-v86`. Backup/cálculos intocados; avatar continua no backup e tema salvo como hoje.

- **Avatar maior e borda do tema**: avatar do banner 56→68px no celular (72px desktop), borda 3px sólida `var(--gold)` (acento de cada tema); banner um pouco mais alto (92/96px). Shine preservado.
- **Logo do topo removido**: sai o emblema à esquerda de "Plantões GCM / Campos dos Goytacazes" para não competir com o avatar (`paintEmblem` agora só pinta o splash).
- **Botão Tema vira Perfil**: nova página **Perfil** concentrando todas as customizações — nome de guerra, galeria de avatares e seletor de tema (card Aparência). Cards Perfil/Aparência saíram das Configurações (restante intacto) e o popup Tema foi removido (`openThemePicker`/`themeBtn` fora; `setTheme` segue fonte única). Botão Perfil do topo e toque no avatar do banner abrem a mesma página; **Voltar** retorna à página anterior (inicial no uso normal). Onboarding aponta para Perfil.
- **Sem contagem de equipe**: sai o chip "N na equipe" do Próximo Plantão; ficam só os chips dos membros. Sem equipe, nenhuma linha (sai também o "Só você").
- **Bloco de data mais largo**: 48→58px, dia 26px.
- **Subtítulo do banner só com a data por extenso** ("Sábado, 19 de dezembro de 2026"; cidade já aparece no topo), véu do painel reforçado (90%→28%) e subtítulo mais forte (13px/600) para ler nos 5 temas.
- Preservados: shine, saudação ROMU/PMU, olho de privacidade, faixa de previsão, contador ao vivo, 5 temas.
- Testes: check verde (?v=86 42×/42×, cache coerente, 186 ids), puros **136/136** (asserção v10.2 nova + v9.5/v10/v10.1 atualizadas), backup **83/83**, `node --check` em todos JS+sw, servidor local 200. **Sem aparelho real** — Pablo valida no celular.
- Roteiro: rodapé 10.2 → topo sem logo, botão Perfil → Perfil: nome/avatar/tema em um lugar, Voltar à inicial → tocar no avatar abre o mesmo Perfil → Configurações sem Perfil/Aparência → banner: avatar maior, data por extenso legível nos 5 temas → Próximo Plantão: data mais larga, equipe sem contagem.

## v10.3 — Nome de guerra limitado a 20 caracteres (19/12/2026)

Pedido do Pablo (21:04): com o Perfil concentrado fora das Configurações, o nome de guerra se personaliza ali — e, por segurança, fica limitado a **20 caracteres contando espaços e especiais**. Versão **10.3**, `?v=87`, cache `plantoes-gcm-v87`. Backup/cálculos intocados.

- **Limite só ao editar**: `NAME_MAX=20`, `nameLen`/`warNameTooLong` puros em `js/core.js`, contagem por **code points** (emoji conta 1 e não quebra). Campo do Perfil (`setName`) e do onboarding (`nameIn`) com `maxlength="20"`, contador visível **x/20** (`setNameCount`/`nameCount`, vermelho acima do limite) e recusa ao salvar acima de 20 (toast + foco; onboarding idem). Nome de colegas/equipe não foi limitado (não é o nome do agente).
- **Nome antigo >20 preservado**: carga local e importação de backup NÃO truncam nem rejeitam (regra dura) — o saneamento `cleanName` segue com teto de 30, agora por code points. No Perfil o campo mostra o nome atual inteiro, contador acima de 20 em vermelho e aviso para reduzir; salvar só aceita ≤20. Saudação continua exibindo o nome longo inteiro, sem espremer.
- Testes: check verde (?v=87 42×/42×, cache coerente, 188 ids), puros **139/139** (3 asserções novas: limite/espaços/especiais/emoji, saudação com nome >20, maxlength/contador/recusa), backup **84/84** (caso novo: backup com nome de 24 caracteres valida e importa substituindo, inteiro), `node --check` em todos JS+sw, servidor local 200. **Sem aparelho real** — Pablo valida no celular.
- Roteiro: rodapé 10.3 → Perfil: digitar nome e ver contador x/20, travar em 20 → salvar nome válido: saudação atualiza → nome antigo >20 (se houver): campo mostra inteiro com aviso, salvar sem reduzir é recusado → onboarding (usuário novo): mesmo limite/contador.

## v10.4 — Avatar do banner maior, borda no tom dos cards (19/12/2026)

Pablo testou a v10.3 (print 21:13): "dá para deixar esse avatar ainda maior. Sobre a borda, ela é dourada nesse tema, quando todas as outras bordas dos cards estão em outro tom. E isso causa uma desconexão." Versão **10.4**, `?v=88`, cache `plantoes-gcm-v88`. Backup/cálculos intocados.

- **Avatar ainda maior**: 68→**86px** no celular (72→**92px** desktop), banner acompanha (`min-height` 92→110px celular, 96→120px desktop) sem espremer saudação/data (nome longo segue quebrando com `overflow-wrap:anywhere`); escudo padrão proporcional (36px).
- **Borda conectada aos cards**: sai a borda 3px `var(--gold)` e o anel/brilho dourado do `.has-avatar`; entra **1px `var(--line)`** (mesmo tom/espessura das bordas dos cards nos 5 temas) com a sombra padrão `var(--shadow)`. Foco visível do botão passa a `var(--accent)`. O dourado continua só onde é estado/efeito: seleção na galeria de avatares e o shine.
- **Prévia no Perfil acompanha**: 64→80px, mesma borda 1px `--line` + sombra padrão.
- Preservados: shine (inclusive `prefers-reduced-motion`), toque no avatar → Perfil, saudação ROMU/PMU, data por extenso, faixa de previsão.
- Testes: check, puros (asserção v10.4 nova; v10.1/v10.2 atualizadas p/ altura/borda novas), backup completos; `node --check`; servidor local 200. **Sem aparelho real** — Pablo valida tamanho e conexão da borda nos 5 temas.
- Roteiro: rodapé 10.4 → inicial: avatar maior, borda no tom dos cards → trocar os 5 temas → tocar no avatar: Perfil abre, prévia no mesmo padrão → nome longo: saudação quebra sem espremer.

## v10.5 — Página Perfil: Voltar compacto e descrições dos cards (19/12/2026)

Pablo testou a v10.4 (print 22:20): "vamos melhorar essas descrições dos cards de expansão. Ajustar o layout do botão voltar que ficou distorcido." Versão **10.5**, `?v=89`, cache `plantoes-gcm-v89`. Backup/cálculos intocados.

- **Voltar compacto**: o botão era espremido pelo título+subtítulo longo e quebrava seta/texto em duas linhas, alto e distorcido. Agora `.back-btn` com `flex:none`, `nowrap`, seta+texto na mesma linha (inline-flex), altura padrão 44px, alinhado ao centro do cabeçalho; subtítulo encurtado para "Suas customizações em um só lugar." no padrão das outras páginas.
- **Descrições em linhas com rótulo discreto**: card renomeado de "Perfil" (repetia o título da página) para **"👤 Nome e avatar"**, resumo em duas linhas — `NOME DE GUERRA  Agente de Teste` / `AVATAR  Guarda Civil Municipal Homem` (ou "Não informado"/"Padrão do tema"); Aparência mostra `TEMA ATUAL  Branco`. Rótulo pequeno em caixa alta muted, valor legível, chevron alinhado, espaçamento padrão. Valores escapados (`esc`) no HTML do resumo.
- Preservados: expandir/fechar, salvar nome (limite 20), galeria de avatares, troca de tema, 5 temas, sem overflow mobile.
- Testes: check verde (?v=89 42×/42×, cache coerente, 188 ids), puros **141/141** (asserção v10.5 nova), backup **84/84**, `node --check` em todos JS+sw, servidor local 200. **Sem aparelho real** — Pablo valida no celular.
- Roteiro: rodapé 10.5 → Perfil: Voltar compacto numa linha → cards fechados com descrições em linhas → expandir Nome e avatar/Aparência e conferir funcionamento → trocar tema e ver "Tema atual" atualizar.

## v10.6 — Perfil: descrições mais descritivas (19/12/2026)

Pablo: "A descrição do perfil. Não gostei da forma como está escrito. Podemos colocar algo do tipo. Personalizações só usuário. Algo mas descritivo." Versão **10.6**, `?v=90`, cache `plantoes-gcm-v90`. Backup/cálculos intocados; Voltar compacto da v10.5 mantido.

- **Subtítulo da página**: "Personalizações do usuário: deixe o app com a sua cara."
- **Card Nome e avatar**: descrição "Seu nome de guerra e o avatar que aparece na tela inicial." + resumo atual discreto em linhas (`NOME DE GUERRA …` / `AVATAR …`).
- **Card Aparência**: descrição "Escolha o tema de cores do aplicativo." + `TEMA ATUAL …`.
- Descrição em `.sum-desc` (muted, 13,5px); valores seguem escapados (`esc`).
- Roteiro: rodapé 10.6 → Perfil: subtítulo novo, descrições acolhedoras nos dois cards, resumo atual legível, Voltar compacto → expandir e conferir funcionamento.
- Testes: check verde (?v=90 42×/42×, cache coerente, 188 ids), puros **142/142** (asserção v10.6 nova; v10.5 atualizada p/ subtítulo novo), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida os textos no celular.

## v10.7 — Pop-up de leitura do plantão (19/12/2026)

Pablo (print 22:28): "O botão abrir abre o plantão no formato editar. Gostaria que ao clicar um pop-up, os dados completos do plantão fossem exibidos em um modo leitura polido e respeitando o layout escolhido, abaixo do pop um fechar e aí sim o botão de editar." Versão **10.7**, `?v=91`, cache `plantoes-gcm-v91`. Backup/cálculos intocados.

- **Leitura completa** (`openShiftView` em `js/components.js`, nova ação `data-act="view"`): bloco de data, título/tipo + selos (Compulsório/Trânsito/Troca) + situação, data por extenso, horário/duração (dia seguinte indicado), contador discreto ou **EM ANDAMENTO** com término/progresso, local com copiar, situação, valor do RAS (só com RAS a Receber ativa, respeitando o olho de privacidade), troca/devolução, equipe completa em chips e anotações completas. Layout padrão dos cards/modal, rolagem interna, foco no Fechar, Esc/toque fora/× fecham sem alterar nada.
- **Abaixo: Fechar e Editar** lado a lado (48px); Editar fecha o pop-up e abre a edição atual.
- **Onde entrou**: Abrir do Próximo Plantão, Abrir da "Saída do plantão" no dia, "Ver 1º/2º registro" dos conflitos e a linha resumida do RAS a Receber. Botões explícitos "Editar" (cartão do plantão, pendências) seguem diretos para a edição, sem passo extra.
- XSS escapado (descrição/local/equipe/troca; anotações pelo `noteHtml` saneado de sempre).
- Roteiro: rodapé 10.7 → Abrir no Próximo Plantão: leitura completa → Fechar/Esc/fora não altera → Editar abre a edição → RAS: valor some com olho fechado e sem a função → linha do RAS a Receber abre a mesma leitura.
- Testes: check verde (?v=91 42×/42×, cache coerente, 188 ids), puros **143/143** (asserção v10.7 nova), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v10.8 — Banners dos temas com viatura (19/12/2026)

Pablo: banners "um pouco sem graça"; gerou no ChatGPT 5 artes com silhueta de viatura por tema (Branco sedã branco, Azul sedã azul/dourado, PMU SUV grafite tipo Duster, Verde SUV verde tipo Nivus, ROMU SUV preta com raio azul) e pediu: "Só não deixa de escurecer o banner com o tom do tema, para o texto acima ficar legível." Versão **10.8**, `?v=92`, cache `plantoes-gcm-v92`. Backup/cálculos intocados.

- Artes padronizadas p/ `img/temas/banner-{branco,azul,pmu,verde,romu}.webp` **1080×360 WebP q80** (21.984 / 25.150 / 24.646 / 24.646 / 25.036 bytes; ~122 KB total, antes ~76 KB), precache já existente conferido.
- **Véu reforçado com o tom do tema** (cor do painel): 94% → 84% (42%) → 52% (68%) → 20% (direita), antes 90/68/28; `background-position` da arte à direita p/ viatura não ser cortada; sombra de texto na saudação (temas escuros). Branco segue claro com texto escuro.
- Composição simulada (avatar+saudação+data sobre o véu, recorte mobile) conferida nos 5 temas: texto legível, viatura visível à direita.
- Roteiro: rodapé 10.8 → trocar os 5 temas no Perfil: viatura à direita, saudação/data legíveis, avatar sem competir.
- Testes: check verde (?v=92 42×/42×, cache coerente, 188 ids), puros **144/144** (asserção v10.8 nova; v10.1 atualizada p/ véu 94%), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v10.9 — Fundo atrás do texto do banner (19/12/2026)

Pablo (print 22:42, tema Branco, saudação sobre a viatura): "ainda está difícil para um humano ler o texto acima do banner. Podemos adicionar um contorno, ou fundo sólido somente no texto? Visando melhorar a leitura?" Versão **10.9**, `?v=93`, cache `plantoes-gcm-v93`. Backup/cálculos intocados.

- **Solução escolhida: fundo sólido translúcido só atrás do texto** (melhor que contorno, que engrossa a fonte e não resolve a data pequena): `.hero-greet` vira pílula na cor do painel do tema a **90%** (`color-mix`), leve `backdrop-filter:blur(6px)`, raio padrão `--r`, borda fina `1px var(--line)`, sombra padrão `--shadow`, padding 10×12 (celular 9×11). Largura só a do texto (`width:fit-content`, teto no espaço ao lado do avatar) — não cobre o avatar nem apaga a viatura à direita; nome longo quebra dentro da pílula e o banner cresce.
- Texto na cor do tema (`--text`, data a 82%) sem sombra, independente da arte atrás; véu do tema da v10.8 mantido. Regras antigas do Branco (sombra branca/75%) removidas por redundantes.
- **Contraste calculado** no pior caso (pílula 90% painel sobre pixel branco/preto da arte): saudação e data acima de **8:1** nos 5 temas. Composição mobile simulada (avatar+saudação+data sobre banner+véu+pílula) conferida nos 5 temas: legível em todos, viatura visível à direita.
- Roteiro: rodapé 10.9 → trocar os 5 temas no Perfil: saudação/data legíveis sobre a pílula, viatura aparecendo à direita, avatar livre → nome longo (20 caracteres) quebra dentro da pílula sem encostar nas bordas.
- Testes: check verde (?v=93 42×/42×, cache coerente, 188 ids), puros **145/145** (asserção v10.9 nova; v10.1 atualizada p/ seletor novo da saudação), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v11 — Atualização ativa do PWA (19/12/2026)

Pablo: a v10.9 demorou a aparecer no celular mesmo com F5 (cache do SW) e perguntou se havia otimização no código para forçar um update. Versão **11**, `?v=94`, cache `plantoes-gcm-v94`. Backup/cálculos/dados intocados — nada aqui apaga dados do usuário, só troca o cache de arquivos do app.

- **Checagem ativa**: registro com `updateViaCache:'none'` (o `sw.js` é buscado sem passar pelo cache HTTP) e `reg.update()` logo após registrar (abertura) e ao voltar para o app (`visibilitychange` visível), com throttle de **5 min** (`swUpdateCheckDue` puro em `js/core.js`) para não martelar rede/bateria.
- **Recarregar quando o SW novo assume** (`controllerchange`), decisão pura `swReloadDecision` em `js/core.js`: primeira instalação (sem controller anterior) **nunca** recarrega; com modal aberto, campo focado ou qualquer campo já editado na sessão, **não interrompe** — adia e mostra toast discreto **"Nova versão disponível."** com botão **Atualizar** (tocar recarrega por escolha do usuário; sem tocar, a nova versão entra na próxima abertura; ao voltar ao app o aviso reaparece no máximo a cada 5 min). Anti-loop: flag em memória + carimbo em `sessionStorage` (`gcm_sw_reload_at`) impedem recarregar de novo nos **60s** seguintes a uma recarga por update (nesse caso também adia com toast).
- **Preservados**: `skipWaiting` + `clients.claim` + limpeza de caches antigos no `sw.js`, navegação network-first com teto de 2,8s e fallback offline, assets versionados cache-first e push intacto. O `sw.js` só mudou o nome do cache e o `?v=` do precache.
- Roteiro: rodapé 11 → publicar uma versão seguinte e abrir o app: atualiza sozinho sem F5 → com um formulário/modal aberto: aparece o toast e nada é interrompido → tocar Atualizar recarrega; ignorar mantém a edição e a nova versão entra na próxima abertura → offline continua abrindo.
- Testes: check verde (?v=94 42×/42×, cache coerente, 188 ids), puros **148/148** (3 asserções v11 novas: throttle de 5 min; decisão ignore/reload/defer/anti-loop; fiação no index + skipWaiting/claim/offline/push), backup **84/84**, `node --check` em todos JS+sw+tools e no script inline do index, servidor local 200. **Sem aparelho real** — Pablo valida no celular (a prova real é a próxima versão entrar sozinha).

## v11.1 — Balão do banner enxuto, viatura de volta (19/12/2026)

Pablo (print 23:26, tema Branco): "o fundo branco, do balão do texto esconde quase que totalmente o banner, a viatura, será que temos uma solução para isso?" A pílula da v10.9 estava larga demais e opaca (90%). Versão **11.1**, `?v=95`, cache `plantoes-gcm-v95`. Backup intocado.

- **Pílula só do tamanho do texto**: teto de largura `min(240px,60%)` — celular `min(224px,58%)` — padding 8×10, saudação 1-2px menor (celular até 20px, data 11,5px). Nome longo (20 caracteres) quebra dentro da pílula sem cobrir o banner todo.
- **Mais translúcida com blur forte**: fundo do painel a **74%** (antes 90%) + `backdrop-filter:blur(14px) saturate(1.15)`; data com texto a 90% (antes 82%) p/ segurar a leitura.
- **Véu aliviado à direita**: 92% → 70% (38%) → 35% (62%) → 10% (antes 94/84/52/20), viatura aparece à direita e através da pílula.
- **Contraste calculado** no pior ponto (borda direita da pílula: véu ~35% + pílula 74% ≈ 83% de painel sobre pixel extremo da arte): saudação **7,6-11,7:1**, data **6,5-9,3:1** nos 5 temas. Composição mobile simulada (avatar+saudação+data sobre banner+véu+pílula) conferida nos 5 temas: texto legível, traseira da viatura visível à direita.
- Roteiro: rodapé 11.1 → trocar os 5 temas no Perfil: viatura aparecendo, saudação/data legíveis → nome longo não cobre o banner.
- Testes: check verde (?v=95 42×/42×, cache coerente, 188 ids), puros **148/148** (asserção v11.1 no lugar da v10.9; v10.1/v10.8 atualizadas p/ véu novo), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v11.2 — Balão do banner semi-transparente de verdade (19/12/2026)

Pablo (print 23:33, tema Branco): "Estranho, faltou o translúcido, ou semi transparente". Causa: painel a 74% sobre banner claro lia como branco sólido e o blur não aparecia. Versão **11.2**, `?v=96`, cache `plantoes-gcm-v96`. Backup intocado.

- **Vidro perceptível nos 5 temas**: gradiente do painel **60% → 48%** (antes 74% chapado) + `backdrop-filter:blur(18px) saturate(1.35)`, borda fina com tom do accent (`color-mix(accent 38%, #ffffff66)`), brilho interno no topo (`inset 0 1px 0 #ffffff59`) e sombra padrão — a viatura e as linhas do banner aparecem através do balão e à direita (teto de largura da v11.1 mantido).
- **Leitura segurada**: véu do meio reforçado de 35% p/ **40%** (92/70/40/10), data com texto a 95% e sombra discreta na cor do painel na saudação/data. Contraste no pior ponto (borda direita: véu 40% + vidro 48% ≈ 69% de painel sobre pixel extremo da arte): saudação **4,7-7,9:1**, data **4,3-6,9:1** nos 5 temas; na arte real atrás do balão (clara no Branco, escura nos demais) fica bem acima disso.
- Composição mobile simulada nos 5 temas: vidro perceptível, viatura visível à direita, texto legível em todos.
- Roteiro: rodapé 11.2 → trocar os 5 temas no Perfil: balão semi-transparente (dá p/ ver o banner através), saudação/data legíveis, viatura aparecendo.
- Testes: check verde (?v=96 42×/42×, cache coerente, 188 ids), puros **148/148** (asserção v11.2 no lugar da v11.1), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v11.3 — Ganhos em R$ discretos na meta em horas (20/12/2026)

Pablo (print 08:33, meta 48h com 6h realizadas): "quando a meta é em horas valores em R$ não são mostrados. E precisamos mostrar, mesmo que de forma discreta... Eu não sei quanto vale a meta inteira, nesse exemplo, 48h. Não sei em R$ quanto eu já fiz". Escolheu implementar direto na `musegcm`. Versão **11.3**, `?v=97`, cache `plantoes-gcm-v97`. Backup/cálculo/progresso intocados — só exibição.

- **Linha discreta** (muted 12,5px) no widget Meta de RAS da inicial (faixa própria de largura total, entre o anel/barra e os chips) e no card Meta do RAS a Receber, só quando a meta é em **horas**: `Meta ≈ R$ 1.851,84 · feitos R$ 231,48 · faltam ≈ R$ 1.620,36` (exemplo do print: 48h/6h/42h à taxa comum dele).
- **Estimativas com ≈** pelo RAS comum do mês (`goalHoursMoney` puro em `js/meta.js`: meta inteira = horas × `rasRate`, falta = horas restantes × `rasRate`); **feitos sem ≈**, pelo valor real realizado (`dc` — trânsito vale mais e aparece maior). Meta batida: sem "faltam". Taxa comum zerada: só os feitos reais. Meta em R$, sem meta, "Não quero meta" e função oculta inalterados.
- **Olho de privacidade** mascara os três valores (`mvGoal`).
- Sem navegador headless nesta máquina p/ screenshot: altura conferida por estimativa de largura (linha de largura total cabe em 1 linha a 390px; +~26px no widget), cores só de variáveis dos 5 temas. Pablo valida no celular.
- Roteiro: rodapé 11.3 → meta em horas: linha com total ≈/feitos/faltam ≈ na inicial e no RAS a Receber → olho fecha e mascara os três → meta em R$ sem linha duplicada.
- Testes: check verde (?v=97 42×/42×, cache coerente, 188 ids), puros **154/154** (6 asserções v11.3 novas: valores 48h/6h/42h, widget+card, trânsito real maior, máscara, meta em R$ inalterada, batida sem faltam), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real**.

## v11.4 — Saudação abaixo do banner, banner livre (20/12/2026)

Pablo (print anotado 08:46): "e se a gente mudar a saudação de lugar, trazer ela para baixo dando mais visibilidade ao banner." Escolheu implementar direto na `musegcm`. Versão **11.4**, `?v=98`, cache `plantoes-gcm-v98`. Backup intocado.

- **Banner livre no topo do card**: só o avatar à esquerda (86px celular/92px desktop, tocável p/ Perfil, brilho/shine mantido) e a viatura inteira visível à direita — sem balão de texto por cima (a pílula de vidro v10.9-v11.2 saiu). Véu leve só atrás do avatar: painel **42% → 16% (30%) → 0% (52%)**, antes 92/70/40/10. Banner um pouco mais baixo (celular 110→102px, desktop 120→108px) p/ a primeira dobra não crescer demais.
- **Saudação + data por extenso abaixo do banner**, em texto normal do tema (`--text`/`--muted`, sem pílula, sem branco/sombra sobre arte — regra antiga do `brand.css` corrigida), integrada à faixa Previsão do mês + Vencimentos › (divisória fina da faixa saiu, o bloco é um só) e à linha RAS do mês. ROMU/PMU na saudação, nome longo até 20 caracteres quebra sem espremer, olho de privacidade e Vencimentos oculta inalterados.
- Composição mobile simulada (banner real recorte cover ancorado à direita + véu novo + avatar + saudação/data/faixa) conferida nos 5 temas: viatura inteira visível, avatar à esquerda sem estranheza mesmo sem a saudação ao lado, texto legível em todos. **Sem aparelho real** — Pablo valida no celular.
- Roteiro: rodapé 11.4 → banner livre com viatura inteira, saudação/data abaixo → tocar avatar abre Perfil → trocar os 5 temas → olho mascara a Previsão → ocultar Vencimentos fecha a faixa sem quebrar o bloco.
- Testes: check verde (?v=98 42×/42×, cache coerente, 188 ids), puros **154/154** (asserção v11.4 no lugar da v11.2; v10.1/v10.4/v10.8 atualizadas), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real**.

## v11.5 — Olho de privacidade esconde o card Meta de RAS (20/12/2026)

Pablo aprovou o topo da v11.4 ("Ficou bom lume!") e pediu: "Adiciona o botão de privacidade para esconder as informando card da meta do RAS da tela inicial também". Versão **11.5**, `?v=99`, cache `plantoes-gcm-v99`. Backup intocado (estado `hideValues` já existia e persiste como antes).

- Antes o olho mascarava só os R$ (`mvGoal`, incl. linha v11.3) e nem re-renderizava o widget (só `renderHeader`). Agora, com valores ocultos, o widget Meta da inicial e o card Meta do RAS a Receber escondem também **horas da meta/realizadas/restantes/previstas, %, contagens de RAS (chips), total previsto, planejamento (quantos RAS comuns/trânsito e valor de cada)** e o estado "meta batida/cobre" — tudo `•••`/`R$ •••••`, coerente com o resto do app. Anel e barra zeram p/ não vazar o progresso (inclusive `aria-label`/`aria-valuenow`).
- Estrutura do card fica (não some, layout não quebra); seguem visíveis só título/mês/tipo de meta, dias restantes, a regra genérica "Cada RAS tem duração inicial de 6 horas" e o link Configurações. Resumo fechado do card no RAS a Receber idem: "Meta de dezembro: ••• de RAS" (em R$ já era `R$ •••••`). Formulário aberto de configuração não é mascarado (é edição do próprio usuário).
- Alternar o olho atualiza na hora: além do topo, re-renderiza a inicial (`renderKpis`) ou o RAS a Receber (`renderRasr`, que não remonta formulário aberto do mesmo mês — digitação preservada).
- Roteiro: rodapé 11.5 → olho fecha: card Meta todo ••• na inicial e no RAS a Receber → olho abre: valores voltam na hora → meta em horas e em R$.
- Testes: check verde (?v=99 42×/42×, cache coerente, 188 ids), puros **157/157** (3 asserções v11.5 novas: horas oculta sem vazamento, R$ oculta, fiação do olho), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real**.

## v11.6 — Card Próximo Plantão reorganizado no padrão do Meta de RAS (20/12/2026)

Pablo (print 11:08): "o card Próximo plantão... me passa uma sensação de desorganizado. As informações espalhadas... o card do Meta de RAS, eu o vejo e ele me passa organização." Escolheu implementar direto na `musegcm`. Versão **11.6**, `?v=100`, cache `plantoes-gcm-v100`. Backup intocado — só apresentação do card, cálculo/contador/timer inalterados.

- **Título limpo, sem repetição**: selo do tipo só aparece quando o título não diz o tipo (`titleSaysType` puro em `js/core.js`, palavra inteira sem acento/caixa: "Atividade Normal"/"Plantão Normal" sem selo, "POG" mantém selo RAS, sem descrição o título é o rótulo); selos Compulsório/Trânsito e Troca/Cedido (novo no card) ficam numa linha própria sob o título. A linha "seg 21/12 · 07:00–07:00 (24h)" que repetia a data do bloco saiu.
- **Caixinhas alinhadas como os chips do Meta** (`.next-boxes`/`.next-box`, mesmo raio/borda/fundo dos `.gw-chip`): **Horário** (07:00–07:00, "· dia seguinte" discreto quando vira o dia), **Duração** (24h) e **Local** (nome + copiar; sem local, caixa mantida com "Não informado" discreto p/ a grade não desalinhar). Local longo quebra dentro da caixa.
- **Contagem em faixa própria** (`.next-count` com borda/fundo do padrão): rótulo à esquerda ("🕐 Faltam" ou "▶ EM ANDAMENTO" + "🏁 Término em"), chips dias/h/min alinhados à direita, progresso fino em andamento; timer ao vivo e `aria-label` mantidos.
- **Equipe rotulada** ("👥 Equipe" + chips padronizados, sem contagem de membros — v10.2 mantida; sem equipe, nenhuma linha). Cabeçalho padrão + **Abrir ›** (popup de leitura) e estado vazio com Cadastrar inalterados.
- Composição conferida gerando o HTML real do card (aguardando 24h c/ equipe, RAS compulsório+trânsito sem local/equipe, em andamento c/ local longo) e estimativa de largura mobile (390px: 3 caixas de ~114px, contagem numa linha; em andamento pode quebrar em 2 linhas organizadas). Sem navegador headless nesta máquina — **sem aparelho real**, Pablo valida no celular nos 5 temas.
- Roteiro: rodapé 11.6 → Próximo plantão com caixinhas Horário/Duração/Local → título sem selo repetido → RAS compulsório/trânsito com selos → em andamento com faixa/progresso → sem local "Não informado" → Abrir abre leitura.
- Testes: check verde (?v=100 42×/42×, cache coerente, 188 ids), puros **159/159** (2 asserções v11.6 novas: `titleSaysType` palavra inteira, caixinhas/faixa/equipe sem data repetida; asserção v10 atualizada p/ as caixinhas), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real**.

## v11.7 — Card Próximo Plantão expansível (20/12/2026)

Pablo aprovou a v11.6 ("Ficou ótimo lume") e pediu: "podemos tornar esse card expansível? Para ajudar a limpar a tela inicial? Temos que adicionar algo que indique que ele é expansível." Escolheu implementar direto na `musegcm`. Versão **11.7**, `?v=101`, cache `plantoes-gcm-v101`. Backup intocado no formato — só apresentação/preferência local.

- **Padrão dos cards expansíveis** (Configurações/RAS a Receber): setinha **›** no cabeçalho que gira 90° quando aberto (mesmo desenho/transição dos `.set-card`, alvo de toque próprio de 38px com borda/fundo do padrão), `aria-expanded`/`aria-controls="nextDetails"` e rótulo "Expandir/Recolher detalhes: <título>". Tocar no cabeçalho ou no resumo (data+título) também alterna, como um `summary`; botões internos (setinha, Abrir, copiar local) ficam de fora p/ não alternar duas vezes nem por engano. Foco volta p/ a setinha após alternar pelo teclado; `prefers-reduced-motion` desliga a transição.
- **Fechado**: só o essencial — bloco de data, título (com selos Compulsório/Trânsito/Troca) e **contagem discreta** numa linha ("🕐 Faltam **00** dias **19** h **42** min"; em andamento, selo ▶ EM ANDAMENTO + "🏁 Término em …"), sem faixa nem caixinhas. **Aberto**: caixinhas Horário/Duração/Local, faixa de contagem c/ progresso, equipe rotulada e **Abrir ›** (popup de leitura) numa linha de ações à direita — o Abrir saiu do cabeçalho p/ o fechado ficar só com o essencial.
- **Lembra aberto/fechado** entre aberturas em `localStorage` (`gcm_next_open_v1`), **fora do backup** (como o formato das pré-autuações): formato/schema/checksum intocados, backup antigo importa igual, restaurar não muda o card de surpresa. **Padrão inicial aberto** — quem já usa não perde nada de vista; só o `'0'` explícito fecha (valor ausente/estranho = aberto). O tick de 60s re-renderiza lendo a preferência, então não reabre sozinho.
- **Timer nos dois mostradores**: mini (fechado) e faixa (aberto) coexistem no HTML, um `hidden`; `paintNextCount` atualiza os dois a cada minuto — contagem viva fechado ou aberto, virada p/ EM ANDAMENTO re-renderiza como antes.
- **Sem próximo plantão**: sem setinha falsa (não há detalhe p/ expandir); estado vazio + Cadastrar inalterados.
- Conferência: HTML real do card gerado em 3 estados (padrão aberto, fechado aguardando 24h c/ equipe, fechado em andamento RAS compulsório+trânsito) + preferência (ausente/`1`/lixo/vazio = aberto, `0` = fechado). Sem navegador headless nesta máquina — **sem aparelho real**, Pablo valida no celular nos 5 temas (cores só de variáveis do tema).
- Roteiro: rodapé 11.7 → tocar na setinha/resumo recolhe (só data/título/contagem) → fechar e reabrir o app mantém fechado → expandir mostra caixinhas/faixa/equipe/Abrir → em andamento fechado mostra selo + término → sem plantão previsto, sem setinha.
- Testes: check verde (?v=101 42×/42×, cache coerente, 188 ids), puros **160/160** (1 asserção v11.7 nova: setinha/aria, fechado discreto, aberto c/ detalhes/Abrir, pref. local padrão aberto, timer nos dois mostradores, toque no resumo sem duplicar), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real**.

## v11.8 — Avatar do banner +10% e título padrão dos cards (20/12/2026)

Pablo enfileirou: "no banner, vamos aumentar o avatar pelo menos +10%. Não está ruim, só vou tentar valorizar mais o avatar o banner" e "O título Meta de RAS, tem um tamanho que me agrada, pode tornar esse tamanho padrão para os demais títulos dos outros cards?" Versão **11.8**, `?v=102`, cache `plantoes-gcm-v102`. Backup intocado — só apresentação.

- **Avatar do banner +10%**: celular **86→95px**, desktop **92→101px**; banner acompanha (min-height celular 102→112px, desktop 108→118px) p/ caber sem espremer a viatura à direita. Brilho/shine, toque p/ Perfil, borda 1px `--line` e sombra padrão mantidos; escudo padrão 36→40px e prévia do Perfil 80→88px coerentes.
- **Título padrão 19px**: o tamanho do "Meta de RAS" virou variável `--card-title:19px` e padrão dos títulos de card do app — `.card h3` (Próximo plantão, Calendário, Alertas e pendências e demais cards; antes 15px), `.gw-title b` (Meta, já 19px), `.set-t>b` (cards expansíveis de Configurações/Perfil/RAS a Receber; antes herdava 16px) e `.bk-sec h3` (Livro; antes 15px). Ícone do título de card 18→22px p/ acompanhar. Títulos longos quebram (`overflow-wrap:anywhere`, `min-width:0`) sem overflow e sem quebrar cabeçalhos com botões/setinha (`.card-head` flex-wrap mantido).
- Conferência: larguras mobile estimadas (390px: avatar 95px deixa ~255px p/ viatura; títulos 19px cabem ao lado de setinha/badge/nav do mês, quebrando quando longos), cores só de variáveis dos 5 temas. Sem navegador headless nesta máquina — **sem aparelho real**, Pablo valida no celular.
- Roteiro: rodapé 11.8 → avatar maior no banner, viatura visível → títulos Próximo plantão/Calendário/Alertas no tamanho do Meta de RAS → cards expansíveis com título maior → 5 temas.
- Testes: check verde (?v=102 42×/42×, cache coerente, 188 ids), puros **161/161** (1 asserção v11.8 nova; v10.1/v10.2/v10.4/v11.4 atualizadas p/ novos tamanhos), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real**.

## v11.9 — Calendário limpo, card Hoje e Meta expansível (20/12/2026)

Pablo: "precisamos trabalhar nesse calendário da mesma forma que fizemos no card do próximo plantão, tem muita informação espalhada. Texto comprimido." + renomeações + separar o dia num card **Hoje** + Meta de RAS expansível. Autorizou direto na `musegcm`. Versão **11.9**, `?v=103`, cache `plantoes-gcm-v103`. Backup intocado no formato — só apresentação/preferência local; funções/dados preservados.

- **Renomeações (mapeamento)**: Compartilhar → **WhatsApp** (compartilha a agenda/disponibilidade pelo WhatsApp; diálogo "WhatsApp — compartilhar agenda"); RAS Planejado → **Possível RAS** (marcador na agenda; se conseguir marcar, "Virar RAS" converte — card, diálogo, legenda, alertas e toasts renomeados); Agendar RAS → **Marcação de RAS** (dia/hora em que a marcação está aberta — botão, card, diálogo e toasts). **Planejar RAS** mantido (função distinta: destaca dias livres p/ RAS). Pré-autuações "Compartilhar" não mexido (outra tela).
- **Calendário limpo** (padrão Meta/Próximo): ações em grade alinhada (`.plan-bar` grid, botões 42px), Realizadas/Previstas em caixinhas (`.ms-box`, cores done/plan dos chips do Meta), feriado do mês discreto, legenda em chips com borda/fundo do padrão, grade sem texto comprimido. Calendário só seleciona o dia.
- **Novo card Hoje** (abaixo do calendário, mesma coluna): título **Hoje** quando o dia selecionado é hoje, senão o dia da semana; subtítulo data por extenso; badge contagem/Livre; feriado; ações do dia em grade (Possível RAS, Marcação de RAS, + Neste dia, e o atalho RAS do planejamento quando o dia está livre). Plantões/eventos do dia (incl. saída, Possível RAS e Marcação) organizados como o Próximo Plantão via `shiftCard` reorganizado: título sem selo repetido, caixinhas Horário/Duração/Local, equipe rotulada, **Abrir leitura/Editar** principais lado a lado, secundárias discretas em grade (Realizado, Exportar .ics, Guarnição, Anotar ocorrência, Duplicar, Marcar devolvida), **Excluir separado** no canto com **confirmação** (novo em `deleteShift`, vale p/ lista também; Desfazer mantido). `shiftCard` novo vale também p/ Meus plantões.
- **Meta de RAS expansível** igual ao Próximo: setinha › que gira, `aria-expanded`/`aria-controls`, cabeçalho tocável; fechado só título/mês/tipo + mini discreto (% da meta e faltam, ou Meta batida; mascarado "Meta •••" com o olho); aberto completo como antes. Lembra aberto/fechado em `localStorage` (`gcm_goal_open_v1`), fora do backup, padrão aberto. Privacidade mascara nos dois estados.
- Títulos padrão 19px mantidos; 5 temas (cores só de variáveis); mobile sem overflow (grades `minmax(0,1fr)`/auto-fit, chip de dias restantes some ≤420px p/ caber a setinha).
- Roteiro: rodapé 11.9 → calendário c/ caixinhas e WhatsApp → tocar num dia atualiza o card Hoje → ações do dia no Hoje → Abrir leitura/Editar, Excluir pede confirmação → recolher/expandir Meta e reabrir o app mantém → olho mascara Meta fechada e aberta.
- Testes: check verde (?v=103 42×/42×, cache coerente, 191 ids), puros **162/162** (1 asserção v11.9 nova), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v12 — Ícones próprios da agenda (20/12/2026)

Pablo sugeriu redesenhar os ícones da agenda em PNG e gerou o pack no ChatGPT a partir da especificação (folha 4×2, fundo acinzentado sem transparência real — aviso do próprio ChatGPT). Versão **12**, `?v=104`, cache `plantoes-gcm-v104`. Backup intocado — só apresentação.

- **Arte padronizada**: os 8 ícones recortados da folha por componentes conectados (estrela com brilhos e despertador com arcos laterais incluídos), fundo removido por flood-fill a partir das bordas + erosão de 1px (defringe sem comer o contorno), quadrados 256×256 WebP q82 com alpha em `img/icones/` — normal (escudo+estrela), ras (viatura azul), compulsorio (estrela dourada), conflito (triângulo), feriado (calendário+estrela), possivel-ras (viatura roxa+?), marcacao-ras (despertador), whatsapp (balão verde). Total ~75 KB, precache offline. Conferidos sobre claro e escuro (sem halo) e em 16/20/24px: todos legíveis/reconhecíveis em tamanho real — nenhum precisou de reworking.
- **Onde entram**: marcadores do calendário (Normal/RAS 19px, estrela do compulsório 12px sobreposta, conflito 15px no canto, Possível RAS e Marcação de RAS), legenda (Normal/RAS/Compulsório/conflito/feriado/Possível RAS), botões WhatsApp/Possível RAS/Marcação de RAS e cabeçalhos/diálogos dos cards Possível RAS e Marcação de RAS — texto ao lado mantido, `alt=""`/`aria-hidden` (decorativos; o texto/título carrega o sentido). Emoji/SVG antigo sai onde o ícone entra; Curso/Outros/Troca/entra/sai seguem no SVG atual (fora do pack).
- Helper `IMGIC` em `js/icons.js`; CSS `.img-ico` em `css/brand.css`.
- Roteiro: rodapé 12 → calendário com viatura/escudo/estrela → legenda com ícones → botões WhatsApp/Possível RAS/Marcação de RAS → abrir diálogos → 5 temas (ícones coloridos iguais em todos).

## v12.1 — Cards expansíveis fechados de verdade compactos (20/12/2026)

Pablo: "o card meta do RAS, quase não minimiza, kkk. Praticamente só esconde uma linha. Precisa ver isso. O próximo plantão pode encolher mais também. A idéia é limpar a tela mesmo. Caso precise o usuário toca e expande." Versão **12.1**, `?v=105`, cache `plantoes-gcm-v105`. Backup intocado — só apresentação.

- **Causa do "quase não minimiza"**: `.gw-details{display:grid}` (autor) anulava o atributo `hidden`, então a Meta fechada continuava mostrando anel/caixinhas/planejamento (só somava a linha mini). Mesmo risco no Próximo: `.next-mini{display:flex}` anulava o `hidden` do mini aberto. Correção: `.gw-details[hidden]`, `.next-details[hidden]` e `.next-mini[hidden]` com `display:none`.
- **Meta de RAS fechada = UMA faixa**: 🎯 + "Meta de RAS" + `% · faltam X` (ou "🎯 Meta batida"; olho: "Meta •••") + setinha, padding 9×12, sem subtítulo, sem chip de dias, sem anel. Aberta: completa como antes (subtítulo/chip/anel/caixinhas/planejamento).
- **Próximo Plantão fechado = UMA faixa**: data pequena (42px), título 15px com ellipsis (selos somem fechado), contagem curta "🕐 00d 19h 42m" (em andamento "▶ 🏁 …") e setinha na mesma linha, padding 9×12, cabeçalho "Próximo plantão" some fechado. Aberto: completo como antes.
- **Alturas estimadas (celular)**: Meta fechada ~56px vs aberta ~450px (~12%); Próximo fechado ~68px vs aberto ~350px (~19%). Antes: Meta fechada ≈ aberta + mini (bug) e Próximo fechado ~190px.
- Memória aberto/fechado (`gcm_goal_open_v1`/`gcm_next_open_v1`, fora do backup, padrão aberto), privacidade mascarando nos dois estados, timer da contagem, `aria-expanded`/`aria-controls` e toque no resumo mantidos. Cores só de variáveis dos 5 temas; título/mini com ellipsis p/ não estourar no mobile.
- Roteiro: rodapé 12.1 → recolher Meta (uma faixa só) e Próximo (uma faixa só) → tela inicial limpa → tocar expande completo → fechar/reabrir app mantém → olho mascara Meta fechada.
- Testes: check verde (?v=105 42×/42×, cache coerente, 191 ids), puros **164/164** (1 asserção v12.1 nova), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v12.2 — Alertas e pendências só quando há alerta (20/12/2026)

Pablo: "O card Alertas e pendências, pode aparecer só quando tiver um alerta ou pendência. Isso ajudaria a limpar um card vazio da tela inicial." Versão **12.2**, `?v=106`, cache `plantoes-gcm-v106`. Backup intocado — só apresentação.

- **Sem alerta, sem card**: `#alertsCard` nasce `hidden` e `renderAlerts` só o mostra com total > 0. Fontes conferidas (todas as que alimentam o card): pendências vencidas (`ctx.pending`: Previsto terminado), conflitos (`ctx.conf`: `getConflicts`) e Possível RAS vencido (`getMarks` com data passada) — qualquer uma faz o card aparecer como antes, contagem e ações intactas. A mensagem "Tudo certo" saiu (card vazio não existe mais); sem espaço vazio na inicial.
- Roteiro: rodapé 12.2 → sem pendência, inicial sem card Alertas → criar conflito/pendência → card aparece com contagem → resolver → some de novo.
- Testes: check verde (?v=106 42×/42×, cache coerente, 192 ids), puros **165/165** (1 asserção v12.2 nova), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v12.3 — Meta abaixo do Próximo Plantão; meta é mínimo, não teto (20/12/2026)

Pablo: "vamos mudar a posição do Meta de RAS (card) para baixo do Próximo Plantão (card)" + "tem algumas menções no app que se bater a meta, o planejar RAS nem lista mais os dias disponíveis, o que acontece. Temos que esclarecer. A meta do RAS é o mínimo que a pessoa precisa fazer para melhorar seu salário conforme sua necessidade e não o máximo que ela quer por mês." Versão **12.3**, `?v=107`, cache `plantoes-gcm-v107`. Backup intocado no formato; cálculo da meta inalterado (batida continua só pelo realizado).

- **Ordem da inicial**: topo → **Próximo Plantão → Meta de RAS** → Calendário → Hoje → Alertas (quando houver). `#goalCard` saiu da coluna direita e foi p/ logo abaixo do `#nextCard` (`.home-goal`, margem só quando visível); Alertas segue na coluna ao lado do calendário no desktop e depois do Hoje no celular.
- **Planejar RAS não bloqueia mais**: `planDays` excluía meses com meta batida salvo marcar "Incluir meses com a meta já batida" — filtro removido, dias livres listados sempre. Checkbox saiu do diálogo, substituído por esclarecimento: "A meta de RAS é o **mínimo** que você quer fazer no mês, não o máximo: mesmo com a meta batida, os dias livres continuam listados…". `rasPlan.includeMet` segue lido/gravado (compat de backup/settings), só não filtra mais.
- **Textos de mínimo**: widget "Meta mínima em horas/financeira" e "Meta mínima do mês"; meta batida no widget: "Você passou da meta mínima em X só com o realizado — pode continuar: a meta é o mínimo, não o máximo." (sem passar: "Meta mínima alcançada… pode continuar fazendo RAS"); card RAS a Receber: "Meta mínima batida 🎯 (+X) — pode continuar"; formulário da meta: aviso novo "A meta é o **mínimo** que você quer fazer no mês para melhorar o salário — não é um teto: passar dela é ganho a mais, e o Planejar RAS continua listando dias livres."; convite: "Defina sua meta mínima… (não é um teto)".
- Roteiro: rodapé 12.3 → Meta logo abaixo do Próximo Plantão → bater a meta → Planejar RAS continua destacando dias livres → textos de meta mínima no widget/formulário.
- Testes: check verde (?v=107 42×/42×, cache coerente, 192 ids), puros **166/166** (1 asserção v12.3 nova; convite/widget financeiro atualizados p/ "meta mínima"), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v12.4 — Espaçamento uniforme entre cards da inicial (20/12/2026)

Pablo, com print: Meta de RAS fechado colado no card Calendário — "podemos até diminuir a distância entre os cards, mas não colar eles. 🤣" Versão **12.4**, `?v=108`, cache `plantoes-gcm-v108`. Backup intocado — só apresentação.

- **Distância única `--home-gap:12px`** (antes 14px soltos): topo (`.home-hero`), banner de backup, Próximo Plantão (`.home-next`), Meta (`.home-goal` visível), card de troca (`#swapCard` visível — antes sem margem, colaria no Calendário quando aparecesse) e as grades `.cols`/`.stack` (Calendário/Hoje/Alertas) usam a mesma variável — uniforme e um pouco menor, sem colar em nenhum estado (Meta/Próximo abertos/fechados/ocultos; oculto não deixa buraco).
- **Alertas ausente no celular**: a coluna vazia do Alertas não adiciona mais uma linha de gap (`.cols>.stack:has(>#alertsCard.hidden){display:none}` até 900px).
- Roteiro: rodapé 12.3 → Meta fechada com distância do Calendário igual à dos demais cards → abrir/fechar Meta e Próximo → sem Alertas, sem espaço sobrando no fim.
- Testes: check verde (?v=108 42×/42×, cache coerente, 192 ids), puros **167/167** (1 asserção v12.4 nova), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v12.5 — Calendário: 1 ícone principal por dia + "+N" (20/12/2026)

Pablo, com print: dia com vários eventos empilhava ícones e esticava a célula/linha — "Pode os limitar a um ícone para cada dia do calendário, até porque se o usuário clicar no dia, vai aparecer tudo certinho no card hoje. Ou podemos fazer um segundo ícone que não bugue, para mostrar ao usuário que tem mais coisa agendada naquele dia." Versão **12.5**, `?v=109`, cache `plantoes-gcm-v109`. Backup intocado — só apresentação.

- **Um ícone principal + indicador discreto**: cada dia mostra no máximo 1 ícone e, havendo mais eventos/marcações, um selo **+N** ao lado (N = demais itens do dia). Prioridade do principal: **conflito > plantão/RAS que entra** (compulsório, RAS, Normal, demais tipos, troca/cedido) **> saída de plantão > Marcação de RAS > Possível RAS**. O ícone de conflito saiu do canto (`.da`) e virou o principal quando há conflito. Legenda continua explicando cada ícone; detalhe completo no card Hoje ao tocar no dia.
- **Altura uniforme**: célula com altura fixa (62px desktop, 56px celular) e `overflow:hidden`; `.dots` sem quebra de linha — nenhuma quantidade de eventos estica a célula/linha.
- Roteiro: rodapé 12.5 → dia com plantão + Marcação + Possível RAS mostra 1 ícone + "+2", linha igual às demais → tocar no dia → tudo no card Hoje → dia com conflito mostra o alerta como ícone principal.
- Testes: check verde (?v=109 42×/42×, cache coerente, 192 ids), puros **168/168** (1 asserção v12.5 nova), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v12.6 — 2º pack de ícones: ações (20/12/2026)

Pablo, aprovando o card Hoje: "que tal criar novos ícones PNG? A idéia é usar esses ícones onde vale a pena." Gerou o pack no ChatGPT a partir da especificação (folha 4×3, fundo cinza sem transparência real — aviso do próprio ChatGPT). Versão **12.6**, `?v=110`, cache `plantoes-gcm-v110`. Backup intocado — só apresentação.

- **Arte padronizada**: os 12 ícones recortados da folha por componentes conectados (sem lascas do vizinho), fundo removido por flood-fill a partir das bordas + erosão de 1px (defringe sem comer o contorno), quadrados 256×256 WebP q82 com alpha em `img/icones/` — equipe, realizado, exportar, anotar, duplicar, editar, excluir, leitura, virar-ras, alarmes, planejar-ras, local. Total 124.316 bytes (~124 KB), precache offline. Conferidos sobre claro e escuro (sem halo) e em 20px: todos legíveis/reconhecíveis — nenhum precisou de reworking (planejar-ras é o mais cheio, mas o texto ao lado carrega o sentido).
- **Onde entram**: botões do card Hoje/Meus plantões (`shiftCard`: Abrir leitura, Editar, Realizado/Marcar devolvida, Exportar .ics, Guarnição, Anotar ocorrência, Duplicar, Excluir), rótulo Equipe e caixinha Local (Próximo Plantão, Hoje/lista e pop-up de leitura, incl. Anotações e Editar do pop-up), Possível RAS (Virar RAS/Editar/Remover), Marcação de RAS (Enviar ao app de alarmes/Editar/Remover), Planejar RAS (botão, barra ativa e diálogo), Alertas (Realizado/Editar), cabeçalhos Guarnição/Anotar ocorrência/Pré TRO e Exportar .ics de Meus plantões — texto ao lado mantido, `alt=""`/`aria-hidden` (decorativos). Emoji/SVG antigo sai onde o ícone entra; o botão de copiar segue o SVG atual (serve p/ placa/texto, não só local).
- CSS `.img-ico` em `css/brand.css` (botão 20px; rótulo Local 16px, Equipe/Anotações 18px, título de diálogo 24px).
- Roteiro: rodapé 12.6 → card Hoje com ícones nos botões → Possível RAS/Marcação de RAS → Planejar RAS → pop-up de leitura → 5 temas (ícones coloridos iguais em todos).
- Testes: check verde (?v=110 42×/42×, cache coerente, 192 ids, precache dos 12 ícones), puros **169/169** (1 asserção v12.6 nova; v10.7/v11.6 atualizadas p/ os ícones no lugar dos emojis), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v12.7 — Calendário um pouco maior: ícone e selo "+N" legíveis (20/12/2026)

Pablo, com print: selo "+2" escondido na célula — "Será que é possível aumentar um pouco o calendário para caber sem o tornar algo grande e feio?" Versão **12.7**, `?v=111`, cache `plantoes-gcm-v111`. Backup intocado — só apresentação.

- **Célula maior**: altura celular **56→64px**, desktop **62→70px** (padding celular 5px); grade uniforme, altura fixa e `overflow:hidden` mantidos — nenhuma quantidade de eventos estica a linha, card continua contido.
- **Ícone principal 19→22px** (estrela do compulsório 12→13px, legenda 19→20px) e **número do dia 12→13px**.
- **Selo "+N" legível**: fonte 10→**11,5px**, cor `--muted`→`--text`, padding 1×5→2×6, borda com tom do accent — aparece sem sobrepor borda/seleção; linha dos ícones `min-height` 19→22px.
- Roteiro: rodapé 12.7 → dia com "+2" legível ao lado do ícone → grade uniforme → 5 temas.
- Testes: check verde (?v=111 42×/42×, cache coerente, 192 ids), puros **170/170** (1 asserção v12.7 nova; v12.5/v12.6 atualizadas p/ os novos tamanhos), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v12.8 — Calendário: selo "+N" sem corte (20/12/2026)

Pablo, com print do dia 21 selecionado: selo "+N" cortado na borda direita da célula — "Aumentou, mais ainda está com erro. Se complicar demais, podemos tentar uma nova abordagem." Versão **12.8**, `?v=112`, cache `plantoes-gcm-v112`. Backup intocado — só apresentação.

- **Nova abordagem**: ícone principal + selo "+N" viram um grupo (`.ico-group`) centralizado na célula — lado a lado no desktop e **selo embaixo do ícone no celular** (célula de ~46px não comporta 22px + selo lado a lado). Linha dos ícones centralizada (`.dots` com `justify-content:center`), padding lateral da célula 5→2px no celular, ícone 22→20px no celular e selo um pouco mais compacto — nada encosta na borda/seleção.
- **Setinhas entra/sai** passam para o canto inferior esquerdo quando há selo (`.ico-group .eo`), sem sobrepor o "+N"; estrela do compulsório segue no canto superior direito, dentro da célula.
- Grade uniforme e altura fixa mantidas (64px celular/70px desktop); 5 temas pelas variáveis.
- Roteiro: rodapé 12.8 → dia com vários eventos mostra ícone com "+N" inteiro embaixo, centralizado → selecionar o dia sem corte → dia só com plantão continua igual.
- Testes: check verde (?v=112 42×/42×, cache coerente, 192 ids), puros **171/171** (1 asserção v12.8 nova; v12.5/v12.7 atualizadas), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v12.9 — Calendário menor; 2+ itens = "+N" em destaque (20/12/2026)

Pablo: "Vamos voltar com o calendário no tamanho menor, e quando tiver mais de 1 evento, o ícone 1 some e no lugar dele em destaque fica +2, +3, +4..." Versão **12.9**, `?v=113`, cache `plantoes-gcm-v113`. Backup intocado — só apresentação.

- **Calendário menor de novo**: célula **56px celular / 62px desktop** (como antes da v12.7), ícone 19px, estrela do compulsório 12px, número do dia 12px, legenda 19px.
- **Dia com 1 item**: ícone dele, como hoje (plantão/RAS com setinha entra, saída, Marcação, Possível RAS). **Dia com 2+ itens**: o ícone some e no lugar, centralizado e em destaque (pílula 14px, borda accent), fica **+N com N = total de itens do dia** (+2, +3, +4...; itens = plantões que entram + saídas + Marcações + Possível RAS). Detalhe completo no card Hoje ao tocar.
- **Conflito continua visível**: com 2+ itens o selo +N fica **vermelho** (`--danger`, texto branco); com 1 item (ou nenhum) o ícone de conflito segue sendo o principal.
- **Legenda** ganhou "+2 vários eventos". Grupo ícone+selo da v12.8 removido (sem corte possível: é um elemento só).
- Roteiro: rodapé 12.9 → calendário menor → dia com 1 plantão mostra escudo → dia com plantão+Marcação mostra "+2" em destaque → dia com conflito e 2+ itens mostra "+N" vermelho → tocar abre tudo no Hoje.
- Testes: check verde (?v=113, cache coerente, 192 ids), puros **172/172** (1 asserção v12.9 nova; v12/v12.5/v12.7/v12.8 atualizadas p/ o tamanho menor), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v13 — Card Hoje: "+ Neste dia" primeiro e em destaque (20/12/2026)

Pablo: "+ Neste dia" com mais destaque (baseado no botão Abrir Leitura), primeiro botão do card Hoje, e descrição falando de eventos, não só plantões. Versão **13**, `?v=114`, cache `plantoes-gcm-v114`. Backup intocado — só apresentação/textos.

- **Ordem das ações do Hoje**: **+ Neste dia** primeiro, depois Possível RAS e Marcação de RAS (atalho do Planejar RAS segue quando ativo).
- **Destaque estilo Abrir Leitura**: botão primário (`.btn.primary`, gradiente da marca, texto branco forte), ícone "+" SVG maior e mais grosso.
- **Textos de eventos**: estado vazio "Nenhum evento neste dia. Toque em "+ Neste dia" para agendar plantão, RAS, curso ou outro evento."; badge do card "N evento(s)"; aria-label do dia no calendário também "evento(s)".
- Roteiro: rodapé 13 → card Hoje com + Neste dia primeiro em destaque → dia livre mostra texto de eventos → badge "1 evento(s)".
- Testes: check verde (?v=114 42×/42×, cache coerente, 192 ids), puros **173/173** (1 asserção v13 nova), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v13.1 — Ícone PNG no botão "+ Neste dia" (20/12/2026)

Pablo gerou o ícone no ChatGPT (calendário azul + verde grande + estrela dourada) e pediu para colocar no botão. Versão **13.1**, `?v=115`, cache `plantoes-gcm-v115`. Backup intocado — só apresentação.

- Arte recortada, fundo escuro removido (alpha real, defringe), padronizada **256×256 WebP q82** em `img/icones/neste-dia.webp` (**10.208 bytes**), precache offline; conferida sobre fundo claro/escuro sem halo e legível em 20px.
- Botão **+ Neste dia** do card Hoje usa o ícone no lugar do "+" SVG, texto mantido, decorativo (`alt=""`/`aria-hidden`).
- Roteiro: rodapé 13.1 → card Hoje com ícone calendário+verde no botão + Neste dia.
- Testes: check verde (?v=115 42×/42×, cache coerente, 192 ids), puros **174/174** (1 asserção v13.1 nova; v13 atualizada p/ o ícone), backup **84/84**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v13.2 — Treino e Médico na agenda (20/12/2026)

Pablo: adicionar Treino e Médico aos tipos da agenda (Plantão Normal, RAS, Curso, Outros), cada categoria com tela de agendamento própria; treino (Musculação, Boxe) não pode bater horário com plantão nem outro evento. Protótipo clicável aprovado por ele antes. Versão **13.2**, `?v=116`, cache `plantoes-gcm-v116`.

- **Tipos novos** `treino`/`medico` no mesmo registro da agenda; são **avulsos** (como Curso/Outros): fora de horas realizadas/previstas, vencimentos, RAS/meta e estatísticas de plantão e da regra de descanso — mas ocupam a agenda (calendário com +N, card Hoje, lista, leitura, Próximo, planejamento de RAS, push de lembretes).
- **Tela Treino**: modalidade (Musculação/Boxe/Corrida/Luta/Outro), duração rápida (30min–2h), local (academia), **repetir toda semana** (dias da semana + 4/8/12/26 semanas; dia que bate é pulado e avisado), botão **Feito** no card. Descrição padrão "Treino · Modalidade".
- **Tela Médico**: tipo (Consulta/Exame/Retorno), especialidade, clínica/local, **lembrete** (sem/1h/2h/1 dia antes — vai como antecedência no .ics do app de alarmes). Descrição padrão "Consulta · Especialidade".
- **Conflito bloqueante**: treino/médico batendo com qualquer evento que bloqueia a agenda **não salva** (sem "salvar mesmo assim"), com aviso no formulário e botão **"Usar próximo livre"** (mesma duração, de 15 em 15 min, até 7 dias — `nextFreeSlot` puro em `js/core.js`). Plantão/RAS seguem com o aviso confirmável de sempre.
- **Ícones**: arte do Pablo (haltere azul/dourado e cruz branca em círculo verde, numa composição só) recortada no ponto de contato, fundo branco removido (alpha real, defringe), **256×256 WebP q82** em `img/icones/treino.webp` (8.154 B) e `img/icones/medico.webp` (9.964 B), precache; botões de tipo, calendário, legenda (só aparece se houver treino/médico) e selos. Emoji 🏋️/🩺 segue nos textos puros (ICS/compartilhar).
- **Backup**: formato/schema/checksum intocados; campos `modalidade`/`medKind`/`especialidade`/`remind` sanitizados sem nova rejeição (valor estranho cai no padrão); backup antigo sem os tipos importa igual. Backup novo aberto em versão antiga: ela rejeita o arquivo por tipo desconhecido (degradação aceita, como qualquer tipo novo).
- Roteiro: rodapé 13.2 → + Neste dia → Treino (modalidade, repetir seg/qua/sex) → tentar treino no horário do plantão (bloqueia e sugere livre) → Médico (consulta/especialidade/lembrete) → calendário/Hoje com ícones → Feito no treino passado.
- Testes: check verde, puros **180/180**, backup **87/87** (incl. antigo importando e treino/médico ida-e-volta), `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v13.3 — Novo/Editar evento em página própria (20/12/2026)

Pablo, com print do popup: "A tela Novo Evento hoje abre em pop up, podemos criar uma tela para ela?" Aprovou implementar direto na musegcm. Versão **13.3**, `?v=117`, cache `plantoes-gcm-v117`. Backup intocado — só apresentação/navegação.

- **Página própria** (`#page-event`, como Perfil/Configurações): título Novo evento/Editar …, botão **Voltar** para a tela anterior (inicial, Meus plantões etc., guardada em `eventFrom`) e campos em **cards por seção** — Tipo e categoria (tipos com os ícones existentes + troca/compulsório/trânsito/modalidade/repetir/médico), Quando (data, situação, horário rápido/duração, início/término, duração/conflito), Local e descrição (local, descrição/OS, grupamento) e Anotações.
- **Salvar/Cancelar fixos** no fim da tela (barra sticky acima da borda inferior, botões de 48px).
- **Todas as entradas** caem na página: + Neste dia, Novo plantão, Editar (card Hoje/lista/Alertas), Duplicar, Abrir leitura → Editar, anotações → Editar e Planejar RAS → usar dia. Virar RAS continua direto (não abria formulário).
- **Comportamento intacto**: mesmas validações, conflito bloqueante de Treino/Médico com "Usar próximo livre", aviso confirmável de plantão/RAS, troca, compulsório/trânsito, repetir treino, lembrete médico, equipe, local e anotações. Trocar de tipo não remonta o formulário — digitação preservada.
- **Sair sem salvar**: Voltar/Cancelar e também sair pelo menu flutuante pedem confirmação se algo foi editado (`eventDirty`); sem edição, volta direto. Salvar volta para a tela anterior já atualizada. `renderAll` não remonta a página do evento (não perde digitação em re-render).
- Roteiro: rodapé 13.3 → + Neste dia abre página (não popup) → trocar tipos sem perder o digitado → Voltar com edição pede confirmação → Editar um plantão da lista e salvar volta à lista → treino no horário do plantão continua bloqueando.
- Testes: check verde, puros **181/181** (1 asserção v13.3 nova), backup **87/87**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v13.4 — Pacote de ícones Novo evento (20/12/2026)

Pablo mandou a folha 4×3 gerada no ChatGPT (Plantão Normal, RAS, Curso, Outros / Treino, Médico, Troca, Calendário / Horário, Local, Equipe, Salvar; fundo cinza sem alpha). Versão **13.4**, `?v=118`, cache `plantoes-gcm-v118`. Backup intocado — só apresentação.

- **Recorte**: os 12 ícones vazavam das células da folha, então foram separados por componentes conectados na folha inteira (exatamente 12), fundo cinza removido por flood-fill a partir das bordas + erosão de defringe (alpha real, sem comer o contorno branco sticker), padronizados **256×256 WebP q82** em `img/icones/`, precache offline. Conferidos sobre fundo claro e escuro sem halo e legíveis em 20px. Peso total dos 12: **122.118 bytes (~122 KB)**.
- **Nomes reaproveitados** (arte atualizada pela nova): `normal`, `ras`, `treino`, `medico`, `local`, `equipe`. **Novos**: `curso`, `outros`, `troca`, `calendario`, `horario`, `salvar`.
- **Onde entram**: botões de tipo da tela Novo evento (os 6 tipos agora usam o pacote PNG via `TYPES[k].svg=IMGIC(k)` em `js/icons.js`, o que também padroniza calendário/legendas/selos), Plantão de troca e Repetir toda semana (`troca`), seções Quando (`calendario`), Horário rápido (`horario`), Local e descrição (`local`), Grupamento (`equipe`) e botão Salvar (`salvar`). Legenda do calendário: Curso/Outros saíram do SVG para o PNG. Texto ao lado mantido, ícones decorativos (`alt=""`/`aria-hidden`).
- Roteiro: rodapé 13.4 → + Neste dia → tipos com ícones novos → troca/Quando/Local/Grupamento/Salvar com ícones → calendário/legenda com Curso/Outros em PNG.
- Testes: check verde, puros **182/182** (1 asserção v13.4 nova), backup **87/87**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v13.5 — Duração rápida no Novo evento e Guarnição (20/12/2026)

Pablo, com print anotado: RAS dura 6h (raro muda), plantão normal 24h/12h; campo Início define o começo (padrão 7h da manhã), abaixo menu rápido de duração somada ao início resultando no término automático, e abaixo o Término editável para evento atípico (ex.: RAS 9h às 15h). Depois acrescentou também +8h. E o campo "Grupamento" o correto é "Guarnição". Versão **13.5**, `?v=119`, cache `plantoes-gcm-v119`. Backup intocado.

- **Ordem na seção Quando**: Data/Situação → **Início** (novo evento nasce 07:00) → **Duração rápida +6h/+8h/+12h/+24h** → **Término** editável. Saiu o antigo "Horário rápido" de faixas fixas (07h–19h etc.) desta tela; Planejar RAS e Possível RAS mantêm os presets deles.
- **Destaque por tipo**: RAS destaca +6h, Plantão Normal destaca +12h/+24h (borda accent; chip ativo em brand). Com a duração rápida ativa, trocar Plantão↔RAS acompanha o padrão (12/24h→6h, 6h→12h); +8h escolhido na mão não é mexido. Treino/Médico mantêm as durações curtas (30min–2h/30–90min) no mesmo padrão.
- **Recálculo**: tocar numa duração soma ao início e preenche o término (cruza meia-noite/dia seguinte; +24h = mesmo horário, plantão de 24h). Editar o **início** com a rápida ativa recalcula o término; editar o **término** na mão desativa a rápida (chip apaga) sem travar nada — atípico 9h–15h continua possível. Registro existente/atípico abre com a rápida ativa só se a duração bater com uma opção.
- **Guarnição**: campo do formulário renomeado de Grupamento, e conferido no app — rótulos Equipe (Próximo Plantão, card/leitura), impressão, ICS, CSV e aria-label também viraram Guarnição. "Grupamentos" da galeria de avatares (unidades) fica, é outro sentido.
- Comportamentos/conflitos intactos (bloqueio Treino/Médico + próximo livre, aviso confirmável, validações).
- Roteiro: rodapé 13.5 → + Neste dia (Início 07:00, +12h ativo, término 19:00) → tocar RAS (+6h, término 13:00) → início 09:00 (término 15:00) → +8h/+24h → editar término na mão (chip apaga) → campo Guarnição.
- Testes: check verde (?v=119 42×/42×, cache coerente, 196 ids), puros **183/183** (1 asserção v13.5 nova), backup **87/87**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v13.6 — Sub-tela RAS organizada e pacote de ícones RAS (20/12/2026)

Pablo pediu olhar a sub-tela RAS (print da tela Novo evento com RAS selecionado), organizar melhor e um pacote de ícones para ela; mandou a folha 4×2 gerada no ChatGPT (estrela compulsório, semáforo trânsito, viatura RAS, moeda valor / alvo meta, viatura roxa possível RAS, despertador marcação, calendário planejar RAS; fundo cinza sem alpha). Versão **13.6**, `?v=120`, cache `plantoes-gcm-v120`. Backup/cálculos intocados.

- **Recorte**: possivel-ras e marcacao-ras encostavam — separados por componentes conectados com corte na coluna mais vazia entre eles; fundo cinza removido por flood-fill a partir das bordas + erosão de defringe (alpha real, sem comer o contorno branco sticker), padronizados **256×256 WebP q82** em `img/icones/`, precache offline. Conferidos sobre fundo claro e escuro sem halo e legíveis em 20px. Peso total dos 8: **97.296 bytes (~97 KB)**.
- **Nomes reaproveitados** (arte atualizada): `compulsorio`, `ras`, `possivel-ras`, `marcacao-ras`, `planejar-ras`. **Novos**: `transito`, `valor`, `meta`.
- **Sub-tela RAS organizada**: compulsório e trânsito viraram opções em caixinhas (`.ras-opt`) com ícone PNG, título e efeito curto — compulsório "não muda o valor", trânsito "taxa por hora maior". Abaixo, **valor estimado** do RAS no formulário (`#fRasValue`, só no tipo RAS): horas × taxa vigente do mês (comum ou trânsito, via `rasValue`/`profileFor`, mesmo cálculo do RAS a Receber), atualiza ao mudar data/horários/marcadores e respeita o olho de privacidade (valor e taxa mascarados). Compulsório marcado avisa que não muda o valor.
- **Ícones onde combinam**: Meta de RAS (widget da inicial e card do RAS a Receber, alvo no lugar do 🎯), Valores do RAS (moeda no título, viatura/semáforo nos campos padrão/trânsito), recortes Compulsórios/Trânsito e selos Trânsito/Compulsório (lista, Hoje, leitura, Possível RAS), Valor do RAS na leitura (moeda). Possível/Marcação/Planejar já usavam os nomes — arte nova entra sozinha. Texto ao lado mantido, ícones decorativos.
- Roteiro: rodapé 13.6 → + Neste dia → RAS (caixinhas compulsório/trânsito, valor estimado 6h) → marcar trânsito (valor sobe) → compulsório (valor não muda) → olho de privacidade (mascara) → inicial/RAS a Receber (alvo na Meta, moeda em Valores).
- Testes: check verde (?v=120 42×/42×, cache coerente, 196 ids), puros **184/184** (1 asserção v13.6 nova; harness passou a carregar `js/icons.js` na ordem real), backup **87/87**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v13.7 — Ordem das categorias, ícones RAS a Receber e respiro em Valores (20/12/2026)

Pablo listou a ordem das categorias do Novo Evento e pediu olhar a tela RAS a Receber para pacote de ícones, mandando a folha 4×2 gerada no ChatGPT (carteira total, check realizado, relógio previsto, ampulheta horas / moeda valor, gráfico comparativo, calendário+moeda pagamento, cofrinho salvar valores; fundo cinza sem alpha). Também apontou os botões Salvar valores/Cancelar do card Valores do RAS colados na div informativa. Versão **13.7**, `?v=121`, cache `plantoes-gcm-v121`. Backup/cálculos intocados.

- **Ordem das categorias**: Plantão Normal, RAS, Curso, Treino, Médico, Outros (`TYPES` em `js/core.js` reordenado; botões do Novo Evento seguem essa ordem, Outros por último).
- **Recorte**: os 8 ícones separados por componentes conectados, fundo cinza removido por flood-fill a partir das bordas + erosão de defringe (alpha real, sem comer o contorno branco sticker), padronizados **256×256 WebP q82** em `img/icones/`, precache offline. Conferidos sobre fundo claro e escuro sem halo e legíveis em 20px. Peso total dos 8: **84.014 bytes (~84 KB)**. Nomes reaproveitados com arte atualizada: `realizado`, `valor`. Novos: `total`, `previsto`, `horas`, `comparativo`, `pagamento`, `cofrinho`.
- **Onde entram (RAS a Receber)**: Total a receber (carteira), tiles Realizado/Previsto, previsão de pagamento (calendário+moeda), Resumo RAS/Horas/Valor-hora, linhas realizado/previsto, título RAS do mês, Comparativo (título e linhas Total/Realizado/Previsto/Horas/RAS) e botão Salvar valores (cofrinho). Texto ao lado mantido, ícones decorativos.
- **Respiro**: nota informativa e botões Salvar valores/Cancelar do card Valores do RAS ganharam margem de 14px (não colam mais).
- Roteiro: rodapé 13.7 → + Neste dia (ordem dos tipos, Outros por último) → RAS a Receber (ícones no total/tiles/resumo/comparativo) → Valores do RAS (respiro entre nota e botões, cofrinho no Salvar).
- Testes: check verde (?v=121, cache coerente), puros **185/185** (1 asserção v13.7 nova), backup **87/87**, `node --check` em todos JS+sw+tools, servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v13.8 — Pacote de ícones do menu flutuante (20/12/2026)

Pablo perguntou por um pack de ícones para o menu e mandou a folha 5×2 gerada no ChatGPT (Início casinha, Plantões calendário+escudo, RAS a Receber carteira, Vencimentos recibo, Livro / Pré TRO prancheta, Pré Autuações semáforo, Estatísticas gráfico, Backup nuvem, Configurações engrenagem; fundo cinza sem alpha). Versão **13.8**, `?v=122`, cache `plantoes-gcm-v122`. Backup intocado — só apresentação.

- **Recorte**: os 10 ícones separados por componentes conectados (Backup e Configurações encostavam pela borda branca — corte na coluna mais vazia entre eles, x=1403), fundo cinza removido por flood-fill a partir das bordas + erosão de defringe (alpha real, sem comer o contorno branco sticker), padronizados **256×256 WebP q82** em `img/icones/`, precache offline. Conferidos sobre fundo claro e escuro sem halo e legíveis em 24px. Peso total dos 10: **103.504 bytes (~104 KB)**. Nomes reaproveitados com arte atualizada: `total` (RAS a Receber), `transito` (Pré Autuações), `comparativo` (Estatísticas). Novos: `inicio`, `plantoes`, `vencimentos`, `livro`, `pre-tro`, `backup`, `configuracoes`.
- **Menu flutuante**: os 10 itens usam o ícone PNG (32px dentro da bolha de 34px, `.bubble .ico .img-ico` em `css/app.css`) no lugar do SVG, texto ao lado mantido, ícones decorativos (`alt=""`/`aria-hidden`). Item ativo segue destacado (`aria-current` + ponto dourado + fundo da bolha), badges de Pré Autuações/Pré TRO preservados e funções ocultas continuam fora do menu (`applyModules` intocado).
- Roteiro: rodapé 13.8 → abrir o menu (10 ícones novos) → item atual destacado → ocultar uma função em Configurações (some do menu) → badges de Pré Autuações/Pré TRO no lugar.
- Testes: check verde (?v=122 42×/42×, cache coerente, 196 ids, precache dos 7 novos), puros **186/186** (1 asserção v13.8 nova), backup **87/87**, `node --check` em todos JS+sw+tools, servidor local 200 (/, index, sw, css/app.css, core, 10 ícones). **Sem aparelho real** — Pablo valida no celular.

## v13.9 — Vencimentos organizada: Base expansível, ícones e textos revisados (20/12/2026)

Pablo, com print da tela Menu > Vencimentos: organizar a tela, Base de cálculo como card expansível para limpar a tela, pacote de ícones e textos revisados em busca de erros; mandou a folha 5×2 gerada no ChatGPT (escudo+moeda base, coração risco, guarda-chuva previdência, lua noturno, cesta vale / carteira verde líquido, recibo desconto, lápis+moeda lançamento manual, tesoura+calendário corte RAS, engrenagem+moeda meus valores; fundo cinza sem alpha). Versão **13.9**, `?v=123`, cache `plantoes-gcm-v123`. Backup/cálculos intocados.

- **Base de cálculo expansível**: virou `<details class="card set-card pay-base">` no padrão dos cards de Configurações/RAS a Receber — fechado mostra só "Base de cálculo" + resumo (cargo · carga semanal, ou "Meus valores") + chip Padrão do cargo/Personalizado + setinha; aberto traz cargo, caixinhas, primeiro dia, nota e Conferir/Ajustar meus valores. **Padrão fechado** para limpar a tela; lembra aberto/fechado em `localStorage` (`gcm_paybase_open_v1`), fora do backup. O `<details>` persiste entre renders (trocar de mês não fecha), e o destaque dourado tracejado do padrão continua.
- **Recorte**: os 10 ícones encostavam pela borda branca — separados por componentes conectados com cortes nas colunas mais vazias entre as células 5×2, fundo cinza removido por flood-fill a partir das bordas + erosão de defringe (alpha real, sem comer o contorno branco sticker), padronizados **256×256 WebP q82** em `img/icones/`, precache offline. Conferidos sobre fundo claro e escuro sem halo e legíveis em 20px. Peso total dos 10: **121.406 bytes (~121 KB)**. Todos novos: `base`, `risco`, `previdencia`, `noturno`, `vale`, `liquido`, `desconto`, `lancamento`, `corte-ras`, `meus-valores`.
- **Onde entram**: resumo da Base (`base`) e caixinhas base/risco/previdência/noturno, botão Conferir/Ajustar e botão Meus valores do topo (`meus-valores`), Líquido estimado (`liquido`), título Composição (`vencimentos`), grupos Proventos/Descontos e cada linha da composição (base, risco, noturno, vale, RAS, previsto, total, previdência, desconto, líquido, lançamento manual), botões Lançamento manual/Corte do RAS, RAS feito no mês e chips normal/trânsito/horas, títulos dos modais Meus valores/Lançamento manual/Corte do RAS. Texto ao lado mantido, ícones decorativos.
- **Textos corrigidos** (sem mudar valores/cálculos/posicionamento): "meses calculados integrais" → "integralmente"; "Seu salário mudou, é diferente..." → "Se o seu salário mudou..."; "igual ao líquido acima" ganhou o porquê; "Vale se você realizar todos" → "todos os previstos"; nota do líquido "só com RAS realizados" → "sem os previstos" (o adicional noturno realizado também entra); "Folha fechada antes: RAS feito até" → "A folha fechou antes: o RAS feito até"; "antes do início do exercício"; plurais de verdade no lugar de "previsto(s)"/"plantão(ões)"/"realizado(s)" (tela e métricas de ganhos); "0 desliga" → "0% desliga"; "se recebe integral" → "se você recebe o valor integral"; "qual bate" → "qual das duas opções bate com o valor recebido"; exemplo do toast atualizado (1.234,56); confirmação de excluir vigência mais clara; aviso do rodapé da tela não afirma mais "40 h semanais" nem "22h e 5h" fixos — agora fala da carga/janela configuradas em Meus valores (padrão 22h–5h).
- Roteiro: rodapé 13.9 → Vencimentos (Base fechada em uma faixa, Líquido logo abaixo) → tocar na Base (abre com ícones, Conferir dentro) → fechar/reabrir o app (lembra o estado) → Composição com ícones por linha → Lançamento manual/Corte do RAS com ícones.
- Testes: check verde (?v=123, cache coerente, 199 ids, precache dos 10 novos), puros **187/187** (1 asserção v13.9 nova), backup **87/87**, `node --check` em todos JS+sw+tools, render da tela simulado com os valores do print (líquido R$ 2.950,16, RAS R$ 231,48), servidor local 200. **Sem aparelho real** — Pablo valida no celular.

## v14 — Vencimentos: Base card de verdade + ícone quebrado (20/12/2026)

Pablo, com print do celular: ícone quebrado no botão Meus valores e a Base
virando só uma faixa fina "Saiba mais" — ele pediu card Base de Cálculo /
Configurações de Vencimentos de verdade, expansível no padrão dos cards.
Versão **14**, `?v=124`, cache `plantoes-gcm-v124`. Backup/cálculos intocados.

- **Diagnóstico**: os 10 ícones da v13.9 existem no repositório e no preview
  (conferidos um a um, HTTP 200, tamanhos batendo com os arquivos locais) e o
  caminho/nome/precache estavam certos. O print mostra mistura de versões no
  aparelho (textos antigos da tela + HTML novo): o celular abriu durante a
  publicação em lotes e guardou em cache o 404 dos ícones novos / assets
  antigos, e o `<details>` sem o CSS/JS da mesma versão caiu no rótulo
  padrão do navegador ("Saiba mais") em faixa fina.
- **Base de Cálculo card de verdade**: saiu o `<details>/<summary>`; agora é
  `<section class="card pay-base">` com cabeçalho-botão padrão
  (`.pay-base-head`: ícone 28px + título 19px + resumo cargo/carga + chip
  Padrão do cargo/Personalizado + setinha › que gira), padding/borda/raio dos
  demais cards, fechado limpo em uma faixa de card, aberto completo com
  caixinhas, primeiro dia, nota e Conferir/Ajustar meus valores.
  `aria-expanded`/`aria-controls`, corpo com `[hidden]` explícito, memória
  aberto/fechado fora do backup (`gcm_paybase_open_v1`, padrão fechado) e
  estado preservado ao trocar de mês.
- **Ícones versionados**: todos os ícones da tela Vencimentos (botão Meus
  valores, Base, Composição e os gerados por `PAYIC` em `js/vencimentos.js`)
  agora vão com `?v=124`, furando o cache HTTP do 404; precache do SW com as
  URLs versionadas (compartilhados ras/trânsito/horas/previsto/total/
  vencimentos mantêm também a URL sem versão para as outras telas).
  `tools/check.mjs` passou a ignorar `?v=` ao conferir existência de imagem.
- Roteiro: rodapé 14 → Vencimentos (ícone no Meus valores, card Base de
  cálculo fechado com chip e setinha) → tocar no cabeçalho (abre completo,
  Conferir dentro) → fechar/reabrir o app (lembra o estado) → Composição e
  modais com ícones.
- Testes: check verde (?v=124 uniforme, cache coerente, 200 ids), puros
  **188/188**, backup **87/87**, `node --check` em todos JS+sw+tools, servidor local 200 incluindo
  os 16 ícones da tela com `?v=124`. **Sem aparelho real** — Pablo valida.

## v14.1 — Olho de privacidade em Vencimentos e Estatísticas (2026-12-20)

Pedido do Pablo após a auditoria pré-merge (achado médio 1): corrigir antes
do merge. Versão **14.1** (`?v=125`, cache `plantoes-gcm-v125`).

- **Vencimentos**: líquido, bruto, descontos, composição inteira (proventos,
  descontos, extras, totais), RAS do mês, chips, Base de Cálculo (valor base
  e percentuais de risco/previdência/noturno) e a linha de valor do RAS nos
  cards passam pelo helper `pv`/`ph`/`pn`/`pp` em `js/vencimentos.js`:
  olho fechado mostra `R$ •••••`, horas/contagens `•••` e percentuais
  `•••%`, mesma estrutura/layout. Formulários de configuração (Meus valores,
  lançamento manual, corte do RAS) **não** mascaram — é onde se edita.
- **Estatísticas (ganhos)**: métricas de RAS e adicional noturno, gráficos
  de ganhos por mês (sem alturas, sem valores no topo e sem tooltip com
  valor — só "valores ocultos"), padrão × trânsito (largura zerada) e
  comparativo mês × mês (valor, % e direção mascarados). Estatísticas
  gerais de horas/plantões não são ganho e ficam como estavam.
- **Olho re-renderiza a tela atual** (`js/events.js`): inicial (KPIs +
  calendário), Plantões, RAS a Receber, Vencimentos e Estatísticas.
- Backup/cálculos intocados; `hideValues` já existia e persiste.
- Roteiro: rodapé 14.1 → fechar o olho → Vencimentos (tudo `R$ •••••`,
  Base idem) → Estatísticas (ganhos mascarados, gráficos sem barra) →
  abrir Meus valores (formulário legível) → abrir o olho (valores voltam).

## v14.2 — Validadores centrais de data/horário (2026-12-20)

Auditoria externa do ChatGPT (DATA-01, DATA-02, HORA-01), corrigidos antes
do merge. Versão **14.2** (`?v=126`, cache `plantoes-gcm-v126`). CSP
Report-Only segue dívida conhecida estacionada (SEC-01, sem mexer); itens
TEST são homologação manual, não defeitos.

- **Validador central em `js/core.js`**: `isValidISODate` (data precisa
  existir no calendário — rejeita 2026-02-31, 2025-02-29, 2026-04-31, mês
  00/13, dia 00; aceita 2024-02-29), `isValidTime` (00:00–23:59; rejeita
  24:00, 25:90, 99:99) e `isValidYM`. `parseDate` de data impossível vira
  Invalid Date em vez de normalizar silenciosamente para outro dia.
- **Aplicado onde havia regex isolada**: backup (plantão e
  `swapReturnDate`), Possível RAS (`getMarks`), Marcação de RAS (`getAg`),
  Livro (`sanitizeBook` + eventos), Pré TRO (`troDate`/`troTime`),
  vencimentos (`sanitizePay`: início, cortes, vigências), planejamento de
  RAS (`planLoad`), período da lista (`periodRange`), `openDay`, feriados
  próprios (`parseMeus`: 31/02 nunca; 29/02 anual ok) e formulário de
  evento (toast de data/horário inválido; cruzar a meia-noite continua
  válido).
- **Regra do Pablo preservada**: backup antigo válido importa igual
  (fixtures 6.6.2/6.8/7.2/malicioso verdes, formato/schema/checksum
  intocados, nenhuma rejeição nova). Registro com data/horário impossível
  é **descartado sozinho** e contado em `meta.dropped`, com aviso nos
  diálogos de verificar/importar — nunca rejeita o backup inteiro e nunca
  normaliza para outro dia/hora. Campo secundário inválido
  (`swapReturnDate`, datas do Livro/TRO, início/cortes de vencimentos) é
  saneado para vazio/padrão. Na carga local (`migrateState`), registro
  impossível idem descartado.
- Testes de regressão novos: puros (validadores, `parseDate`,
  `periodRange`, `sanitizePay`) e backup (descartados contados/aviso,
  mesclar sem rejeição, marcadores/agenda/Livro/TRO saneados).
- Roteiro: rodapé 14.2 → importar backup antigo (importa igual) →
  Possível RAS/Marcação normais → plantão 18h–06h (cruza meia-noite) →
  Vencimentos/Livro/Pré TRO abrindo normal.

## v14.3 — Galeria de avatares estilo fórum com abas (2026-12-20)

Pedido do Pablo: sair o sticker transparente, entrar avatar estilo fórum
(quadrado com fundo próprio colorido por grupamento, cartoon atual) e
separar as categorias para a seleção não virar página gigante. Versão
**14.3** (`?v=127`, cache `plantoes-gcm-v127`).

- **33 avatares** 384×384 WebP em `img/avatares/`, gerados pelo Pablo no
  ChatGPT em 5 folhas e padronizados pela Lume: Grupamentos 16
  (Trânsito, Ronda Escolar, Proteção Social, Maria da Penha, Meio
  Ambiente, Comunicações, ROMU, ROMU K9 — homem e mulher), Base
  Operacional 4 (Guarda/Policial Municipal) e Temáticos 13 (caveiras,
  pistolas, taser, tonfa, spray, apito, sirene, roda, celular, bola,
  peteca). Seção Institucionais acabou.
- **Abas de categoria** no Perfil (Grupamentos 16 · Base 4 · Temáticos
  13): só a ativa aparece, abre na categoria do avatar atual, ponto
  dourado marca a aba do escolhido. Grade de 4 colunas, anel + ✓ no
  escolhido, prévia com nome curto + categoria e botão "Padrão do tema".
- **Rótulo curto** (decisão do Pablo): sem "homem/mulher" no texto
  visível, par lado a lado com o mesmo nome; distinção só no aria-label.
- **Compatibilidade**: códigos antigos com equivalente mapeiam para o
  novo (`canil`→`romu-k9-homem`, `gcm-*`→`guarda-municipal-*`,
  `protecao-ambiental`→`meio-ambiente-mulher` etc.); aposentados sem
  equivalente (`posto-fixo`, `centro-seguro`) e desconhecidos caem no
  padrão do tema. Backup formato/schema/checksum intocados.
- Precache com os 33 WebP novos; artes antigas fora da lista.
- Testes: check verde, puros 201/201, backup 95/95.
- Roteiro: rodapé 14.3 → Perfil → abas Grupamentos/Base/Temáticos →
  escolher avatar de cada aba (banner muda na hora) → Padrão do tema →
  importar backup antigo (avatar antigo equivalente entra, aposentado
  cai no padrão).

## v14.4 — Correção de layout da galeria (2026-12-20)

Print do Pablo no celular: abas gigantes em duas linhas e tiles em
retrato cortando os Temáticos. Causa: `aspect-ratio:1` inválido (o certo
é `1/1`), a imagem voltava ao tamanho natural. Versão **14.4**
(`?v=128`, cache `plantoes-gcm-v128`).

- Tiles quadrados de verdade (`aspect-ratio:1/1`), Temáticos inteiros.
- Abas compactas numa linha só (fonte menor, sem quebra).
- Celular e Peteca recortados em quadrado central da folha original,
  sem esticar fundo nas laterais.
- Testes: check verde, puros 201/201, backup 95/95.
- Roteiro: rodapé 14.4 → Perfil → abas numa linha, tiles quadrados,
  Temáticos sem corte nas laterais.

## v14.5 — Recortes novos 300×300 e grade de 3 colunas (2026-12-20)

Pablo não aprovou os recortes da v14.3/14.4 e mandou o pack refeito pelo
Gemini: 33 PNG 300×300 zipados, busto preenchendo o quadro e objetos
inteiros com respiro. Versão **14.5** (`?v=129`, cache
`plantoes-gcm-v129`).

- Os 33 WebP substituídos pelos recortes novos (mesmos códigos/nomes,
  qualidade 85); backup e mapeamento de códigos antigos intocados.
- Grade da galeria de 4 para **3 colunas** (decisão do Pablo, para ficar
  certinho sem distorcer), rótulo um pouco maior.
- Testes: check verde, puros 201/201, backup 95/95.
- Roteiro: rodapé 14.5 → Perfil → 3 colunas, avatares maiores, objetos
  dos Temáticos inteiros.

## v14.6 — Temáticos refeitos pelo Gemini (2026-12-20)

Nos Temáticos da v14.5 o Gemini tinha misturado fundo degradê e cor
sólida no mesmo avatar; Pablo pediu de novo e ele refez os 13 do zero
(300×300, fundo uniforme, objeto maior). Versão **14.6** (`?v=130`,
cache `plantoes-gcm-v130`). Só os 13 WebP dos Temáticos trocam; códigos,
grade de 3 colunas e backup intocados. Testes: check verde, puros
201/201, backup 95/95. Roteiro: rodapé 14.6 → Perfil → Temáticos com
fundo uniforme.

## v14.7 — Pack 2 na Base Operacional (2026-12-20)

Pack novo gerado pelo ChatGPT a partir do prompt da Lume e recortado
pelo Gemini em 12 PNG 300×300: Administrativo (prancheta), Reserva
(grisalho), Guarita (lanterna), Supervisão (headset+HT), Banda
(trompete) e Comando (quepe de gala), homem e mulher. Entram na aba
**Base Operacional**, que vai de 4 para 16; galeria total 45 avatares.
Versão **14.7** (`?v=131`, cache `plantoes-gcm-v131`). Códigos novos
`administrativo-*`, `reserva-*`, `guarita-*`, `supervisao-*`, `banda-*`,
`comando-*`; backup intocado (código novo entra, antigo importa igual).
Testes: check verde, puros 201/201, backup 95/95. Roteiro: rodapé 14.7
→ Perfil → aba Base 16 com os 12 novos no fim.

## v14.8 — Avatar padrão da galeria (2026-12-20)

Pedido do Pablo: quem nunca escolheu avatar (novo ou antigo) usa um da
galeria como padrão, escolha da Lume: **Guarda Municipal homem**
(`AVATAR_DEFAULT` em `js/profile.js`, o mais neutro, sem amarrar a
grupamento). `avatarEffective()` devolve o escolhido ou o padrão;
banner, prévia, resumo, anel de selecionado e aba inicial usam o
efetivo. Quem já escolheu não muda; botão vira "Avatar padrão" e volta
para ele (grava vazio, como antes). Backup intocado: sem escolha salva
o padrão aparece, backup antigo importa igual. Versão **14.8**
(`?v=132`, cache `plantoes-gcm-v132`). Testes: check verde, puros
201/201, backup 95/95. Roteiro: rodapé 14.8 → sem avatar escolhido o
banner mostra o Guarda Municipal → escolher outro troca → Avatar
padrão volta.

## v14.9 — Reflexo do avatar branco e sutil (2026-12-20)

Pedido do Pablo: o shine que varre o avatar do banner era dourado;
agora é branco bem sutil (gradiente só de branco translúcido, opacidade
.4). Versão **14.9** (`?v=133`, cache `plantoes-gcm-v133`). Testes:
check verde, puros 201/201, backup 95/95. Roteiro: rodapé 14.9 → tela
inicial, reflexo branco passando no avatar a cada ~5,5s.

## v15 — Sem piscar Azul Marinho ao atualizar (2026-12-20)

Bug relatado pelo Pablo: ao atualizar a página, ela nascia Azul
Marinho por instantes e voltava ao tema escolhido. Causa: `:root` do
CSS trazia as variáveis do azul e o tema salvo só era aplicado depois
da carga assíncrona (IndexedDB). Correção: `:root` agora é o Branco
(padrão de quem nunca escolheu) e a escolha ganha espelho rápido em
`localStorage` (`gcm_theme_v1`, gravado em `applyTheme`), lido por
script inline no `<head>` antes da primeira pintura. Backup intocado
(espelho é só visual; a fonte continua settings.theme/themeUser).
Versão **15** (`?v=134`, cache `plantoes-gcm-v134`). Testes: check
verde, puros 201/201, backup 95/95. Roteiro: rodapé 15 → escolher um
tema → atualizar a página algumas vezes: nasce direto no tema, sem
piscar azul. (Primeira abertura pós-update ainda pode piscar uma vez,
até o espelho ser gravado.)

## v15.1 — Reflexo branco também no banner (2026-12-20)

Pedido do Pablo: o mesmo shine branco sutil do avatar varrendo o
banner inteiro, sincronizado (mesma animação de 5,5s). Faixa mais
larga e um pouco mais fraca que a do avatar. Versão **15.1**
(`?v=135`, cache `plantoes-gcm-v135`). Testes: check verde, puros
201/201, backup 95/95. Roteiro: rodapé 15.1 → tela inicial, luz branca
passando pelo banner e avatar juntos.

## v15.2 — Corrige fontes/espaçamento da v15 (2026-12-20)

Print do Pablo: layout quebrado (fonte serifada, espaçamentos e cantos
errados). Causa minha na v15: ao tirar o `:root` do bloco Azul, as
variáveis compartilhadas que só existiam ali (`--font-display`,
`--font-body`, `--r`, `--card-title`, `--home-gap`) sumiram nos outros
temas. Correção: bloco `:root` próprio com as compartilhadas, temas só
com cores. Versão **15.2** (`?v=136`, cache `plantoes-gcm-v136`).
Testes: check verde, puros 201/201, backup 95/95. Roteiro: rodapé 15.2
→ fontes Barlow, avatar com cantos arredondados, espaçamento normal
nos 5 temas.

## v15.3 — Card de evento expansível e organizado (2026-12-21)
Pedido do Pablo (print Hoje/Atividade Normal): organizar a div do evento,
alinhar informações, simplificar Abrir leitura (só ele tinha sombra),
separar áreas com linha e tornar expansível como Próximo/Meta.
- `shiftCard` (Hoje e Meus plantões): fechado = título + selos + resumo
  horário/duração/local + setinha (compacto); aberto = caixinhas
  Horário/Duração lado a lado e Local em largura total (não quebra
  "Prefeitura"), Guarnição, Anotações e ações em seções com linha
  separadora, Excluir separado com confirmação.
- Abrir leitura sem `primary`/sombra, padrão dos demais botões; botão
  "Abrir" duplicado das anotações virou "Ler anotações/Ler completo".
- Preferência aberto/fechado por evento em localStorage
  (`gcm_shift_open_v1`), fora do backup. Padrão: aberto quando é o único
  evento do dia (Hoje), fechado na lista — limpar a tela sem esconder o
  evento único.
Versão **15.3** (`?v=137`, cache `plantoes-gcm-v137`). Backup/cálculos
intocados. Testes: check verde, puros 202/202, backup 95/95.

## v15.4 — Altura única dos botões do card de evento (2026-12-21)

Print do Pablo na v15.3: botões secundários (Realizado, Exportar .ics,
Guarnição, Anotar ocorrência, Duplicar) mais finos que Abrir
leitura/Editar, e última linha de botões colada na linha separadora do
Excluir. Causa: só `.s-main-actions .btn` tinha `min-height:44px`;
secundários ficavam na altura do conteúdo e `.s-danger` não tinha
margem superior.
- Todos os botões de ação do card (principais, secundários e Excluir)
  com a mesma regra: `inline-flex` centrado, `min-height:44px`,
  `padding:8px 10px`, `line-height:1.15`, sem quebrar palavra.
- `.s-secondary` com `gap:8px` (igual às demais linhas) e `.s-danger`
  com `margin-top:10px;padding-top:10px` — respiro dos dois lados da
  linha tracejada.
Versão **15.4** (`?v=138`, cache `plantoes-gcm-v138`). Só CSS/versão;
backup/cálculos/comportamento intocados. Testes: check verde, puros
203/203, backup 95/95.

## v15.5 — "+ Neste dia" sem sombra (2026-12-21)

Pedido do Pablo antes do merge: remover a sombra do botão
"+ Neste dia" no card Hoje, mantendo o azul de destaque para ele não
ficar tão diferente dos demais botões. `#addOnDay` ganha
`box-shadow:none` (vence o `.btn.primary` de `css/brand.css` pela
especificidade do id); fundo/borda primários intactos.
Versão **15.5** (`?v=139`, cache `plantoes-gcm-v139`). Só CSS/versão;
backup/cálculos/comportamento intocados. Testes: check verde, puros 204/204, backup 95/95.

## v15.6 — Todos os botões primary sem sombra (2026-12-21)

Pedido do Pablo após aprovar a v15.5: remover também a sombra dos
outros botões com a mesma sombra do "+ Neste dia", antes do merge.
`.btn.primary` em `css/brand.css` passa a `box-shadow:none` (sai a
sombra projetada e o brilho interno); o destaque continua pelo fundo
gradiente da marca. A regra redundante `#addOnDay{box-shadow:none}`
foi retirada (a global cobre). Sombras de cards, FAB/menu, calendário
e demais elementos não mudam.
Versão **15.6** (`?v=140`, cache `plantoes-gcm-v140`). Só CSS/versão;
backup/cálculos/comportamento intocados.
Testes: check verde, puros 205/205, backup 95/95.

## v15.7 — Próximo Plantão minimizado: só horas/minutos + pontinho vivo (2026-12-21)

Print do Pablo (conta de teste, v15.6): no card Próximo Plantão
minimizado com plantão em andamento, o selo `.next-live` sozinho (▶ sem
o texto "EM ANDAMENTO", que só existe no card aberto) virava um oval
verde parecido com botão de vídeo, e o título longo vazava por baixo
dele — `.next-info` era `display:grid` sem coluna `minmax(0,1fr)`,
então o título `nowrap` não encolhia de verdade.

Desenho do Pablo: remover os dias da contagem minimizada. Na comparação
visual ele escolheu o **desenho C — pontinho vivo, sem play** (trocado na
mesma v15.7, ainda sem merge). Implementado:
- Mini fechado em andamento: pontinho verde pulsante sutil
  (`.next-live-dot`, 10px + halo, animação desligada com
  `prefers-reduced-motion`) + 🏁 + **só horas totais e
  minutos** (ex.: 16h 33min, sem "00 d"). Plantão futuro a mais de 24h
  continua em dias (2d 04h); futuro abaixo de 24h também só h/min.
- Card aberto intacto: selo rotulado "▶ EM ANDAMENTO" + caixinhas
  dia/h/min como antes.
- Raiz do vazamento: `.next-info{grid-template-columns:minmax(0,1fr)}`
  e título fechado com `min-width:0;max-width:100%` — ellipsis funciona
  e o título nunca passa sob a contagem.
- `paintNextCount()` protege elemento ausente (mini sem span de dias) e
  pinta horas totais no mini em andamento/<24h, mantendo dia/h/min na
  faixa aberta.
Versão **15.7** (`?v=142`, cache `plantoes-gcm-v142` — cache subiu na troca
para o desenho C, pois a opção A já tinha subido com `?v=141`). Backup/cálculos
intocados. Testes: check verde, puros 206/206, backup 95/95.

## v15.8 — Agendamentos: nome novo, extrato por dia e paginação (2026-12-21)

Prints do Pablo: a tela não é mais só plantões (tem RAS, curso, treino,
médico e outros), então o menu **Plantões vira Agendamentos**, com fundo
amarelo bem clarinho discreto (`.bubble[data-page="register"]`, bolhas são
claras em todos os temas, texto escuro legível). Varredura de textos junto:
título da tela **Agendamentos** + subtítulo com os tipos, botão
**+ Novo evento**, dica de Funções nas Configurações ("Início,
Agendamentos, Backup e Configurações"), botão CSV do Backup
("Agendamentos (CSV)") e mensagens vazias da lista. Nome do app
(Plantões GCM) e o conceito plantão (Próximo Plantão, Plantão Normal,
estatísticas de plantões) ficam como estão.
- **Filtro adaptado:** segmentado **Dia · Semana · Mês** no topo, padrão
  **Semana** (só os eventos da semana atual, domingo a sábado). Os períodos
  que já existiam foram integrados sem duplicar: o seletor vira
  **Outros períodos…** (Todos os eventos / Mês passado / Personalizado
  De–Até). Busca, tipo e situação continuam valendo junto; "Limpar
  filtros" volta ao padrão Semana; trocas pendentes ignoram o escopo.
  `periodRange()` ganhou os presets `dia`/`semana` (puros/testáveis).
- **Extrato por dia:** agrupamento por mês saiu; agora cabeçalho por dia
  (Hoje/Ontem/Amanhã quando cai, data por extenso, contagem), dias do mais
  recente para o mais antigo, eventos do dia em ordem de horário. Resumo
  sempre visível: "N evento(s) · esta semana (datas) · horas".
- **Paginação:** 10 itens por página (`paginateList()` puro, página presa
  no intervalo), Anterior/Próxima com "Página X de Y · N evento(s)" só
  quando passa de uma página; trocar filtro/escopo/busca volta à página 1.
- **Ícone do tipo** em cada evento da lista (`shiftCard(...,{icon:true})`:
  normal/RAS/curso/treino/médico/outros, estrela do compulsório ao lado),
  usando os WebP existentes; card do Hoje não muda.
Versão **15.8** (`?v=143`, cache `plantoes-gcm-v143`). Backup/cálculos
intocados. Testes: check verde, puros 211/211, backup 95/95.


## v15.9 — Bloqueio simples do app (2026-12-22)

Pedido do Pablo: proteção contra curioso com o telefone aberto, sem criptografia. PIN opcional de 4 dígitos em Configurações (desligado por padrão), hash SHA-256+salt em localStorage fora do backup, tela de bloqueio ao abrir e ao voltar após 5 min, biometria WebAuthn opcional quando o aparelho suporta, aviso de que sem PIN não há recuperação. Backup/cálculos intocados. `?v=144`, cache `plantoes-gcm-v144`.


## v16 — Ordem das Configurações + avatares anime (2026-12-22)

Configurações reordenadas: Funções, Notificações, Bloqueio, Descanso, Feriados, Suporte; resumo do Bloqueio mostra PIN/biometria. Seis avatares temáticos novos (Guerreiro Anime, Ninja, Pirata, Garota Mágica, Monstrinho, Herói Aranha) em WebP 300×300 na aba Temáticos (51 avatares no total). `?v=145`, cache `plantoes-gcm-v145`.


## v16.1 — Ícones das Configurações (2026-12-22)

Emojis dos cards de Configurações trocados por ícones sticker próprios (funcoes, notificacoes, bloqueio, descanso, feriados, suporte), recortados do pack do ChatGPT com fundo transparente. `?v=146`, cache `plantoes-gcm-v146`.


## v16.2 — Banner personalizável + Perfil organizado (2026-12-22)

Perfil separado em Nome de guerra, Avatar, Banner e Aparência. Galeria de banners com abas GCM (5) e Anime (3), opção Padrão do tema; escolha em `settings.banner` (entra no backup, código inválido cai no padrão). Banners 1080×360 em `img/banners/`. `?v=147`, cache `plantoes-gcm-v147`.


## v16.3 — Ícones do Perfil (2026-12-22)

Cards do Perfil com ícones sticker próprios (nome, avatar, banner, aparencia). `?v=148`, cache `plantoes-gcm-v148`.


## v16.4 — Correção do banner + descrições do Perfil (2026-12-22)

Banner escolhido não carregava: URL da variável CSS resolvia a partir de `css/`; corrigido para `../img/banners/`. `paintBanner` também roda no `applyTheme` (após carregar o estado), então a escolha persiste ao reabrir. Descrições dos cards do Perfil explicando cada um. `?v=149`, cache `plantoes-gcm-v149`.


## v16.5 — Ícones do Perfil do Gemini + crédito (2026-12-22)

Ícones nome/avatar/banner/aparencia substituídos pelos recortes do Gemini (zip do Pablo). Rodapé passa a creditar Claude, Lume, ChatGPT e Gemini. `?v=150`, cache `plantoes-gcm-v150`.


## v16.6 — Banners anime invertidos (2026-12-22)

Banners anime espelhados: rosto vai para a direita, longe do avatar. `?v=151`, cache `plantoes-gcm-v151`.


## v16.7 — Banners em alta resolução, 13 no total (2026-12-22)

8 banners substituídos por artes individuais 2048×682 convertidas para 1080×360 WebP; 5 novos: Campos à Noite, ROMU K9, Maria da Penha, Meio Ambiente, Banda da Guarda (GCM 10 + Anime 3). `?v=152`, cache `plantoes-gcm-v152`.


## v16.8 — Abas de banner renomeadas (2026-12-22)

GCM → Guarda Municipal, Anime → Temáticos. `?v=153`, cache `plantoes-gcm-v153`.


## v16.9 — Revisão de textos (2026-12-22)

Resumo do Nome de guerra sem duplicar Avatar; suporte sem 'oficial' (projeto independente). `?v=154`, cache `plantoes-gcm-v154`.


## v17 — Banner sem piscar o tema (2026-12-22)

Espelho `gcm_banner_v1` no localStorage + script no head aplica `--banner-tema` antes da primeira pintura. `?v=155`, cache `plantoes-gcm-v155`.


## v17.1 — Avatar sem piscar (2026-12-22)

Espelho `gcm_avatar_v1` + script inline após o heroPhoto pinta o avatar escolhido na primeira pintura. `?v=156`, cache `plantoes-gcm-v156`.


## v17.2 — Duração rápida nos pop-ups de RAS (2026-12-23)

Possível RAS e Planejar RAS: chips de horário fixo trocados por duração +6h/+8h/+12h somada ao início (padrão 07:00, término 13:00); editar início recalcula, término manual desativa. `wireDur` em core.js. `?v=157`, cache `plantoes-gcm-v157`.
