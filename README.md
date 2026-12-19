# Plantões GCM

App web (PWA) para a Guarda Civil Municipal organizar **plantões, RAS e vencimentos a receber**.
Feito em HTML, CSS e JavaScript puros, tudo roda no aparelho e os dados ficam guardados nele (o único servidor é o dos lembretes, que guarda só os horários dos avisos e a inscrição do aparelho).

Publicado em: https://plantoesgcm.pages.dev/

## O que o app faz
- **Notificações** 24 h, 12 h e 1 h antes, mesmo com o app fechado (requer o servidor em `push-server/`).
- **Agenda** de plantões (normal, RAS — com marcador de compulsório ⭐ e de trânsito —, Curso e Outros), com feriados, trocas, plantões de 24h e regra de descanso de 11 h.
- **Vencimentos**: contracheque estimado do mês (base, risco, RAS, adicional noturno, descontos), com RAS e adicional noturno pagos no mês seguinte, corte do RAS e lançamentos manuais (13º e outros).
- **RAS**: meta mensal, RAS Planejado e Agendamento de RAS.
- **Pré Autuações** de trânsito, com infrações do CTB e impressão do dia. O GPS só é usado quando o usuário toca no botão; nesse momento as coordenadas vão ao Nominatim/OpenStreetMap para virar endereço.
- **Livro** dos postos fixos, com o texto no vocabulário do livro e visualização para passar a limpo.
- **Guarnição** pronta para o WhatsApp.
- **Backup** completo (exportar, importar e mesclar) com verificação de integridade. Backup antigo funciona na versão nova — essa é uma regra do projeto.
- **Funções opcionais**: o usuário escolhe quais telas usar (Vencimentos, RAS a Receber, Livro, Pré Autuações, Estatísticas); desmarcar só esconde do menu, nunca apaga dados.
- **Temas**: Branco (padrão), Azul Marinho, Polícia Municipal (PMU) e Verde Militar, com fundos e emblemas próprios em `img/temas/`.
- Exporta um arquivo `.ics` para o app Android *Plantões GCM Alarmes*.

## Como usar
Abra o endereço acima no navegador do celular e use **Adicionar à tela inicial** para instalar como aplicativo. Funciona sem internet depois da primeira abertura.

## Rodar localmente
Basta servir a pasta por HTTP, por exemplo `python3 -m http.server 8080`, e abrir `http://localhost:8080`.

## Estrutura
- `index.html` — telas e ordem dos scripts (a ordem é um contrato: os arquivos compartilham globais)
- `manifest.webmanifest`, `sw.js` — PWA, cache e notificações push no aparelho
- `_headers` — headers de segurança do Cloudflare Pages (CSP ainda em Report-Only)
- `css/` — `app.css` (base), `pay.css`, `book.css`, `brand.css` (carrega por último e sobrescreve de propósito: identidade, temas, cards)
- `img/temas/` — fundos e emblemas dos temas escuros (WebP)
- `icons/` — ícones do app/instalação
- `push-server/` — Worker dos lembretes (`worker.js` + `LEIAME.md`); deploy manual no Cloudflare
- `tools/` — conferência pré-publicação e testes (não vão para o app publicado)

### `js/` por área
| Arquivo | Papel |
|---|---|
| `core.js` | estado, padrões, datas, temas, funções opcionais |
| `storage.js` | IndexedDB/localStorage, salvar/carregar, cópias internas, tema aplicado |
| `backup.js` / `backuppage.js` | formato do backup, importar/mesclar, tela de Backup |
| `pay.js` | cálculo de vencimentos (funções puras, centavos) |
| `vencimentos.js` / `rasr.js` / `meta.js` | telas de vencimentos, RAS a receber e meta |
| `home.js` / `render.js` / `components.js` | início, calendário, renderização, conflitos |
| `forms.js` / `events.js` / `menu.js` | formulário de plantão, abertura/eventos, menu |
| `fines.js` / `ctb.js` / `finepdf.js` | pré-autuações, catálogo CTB, impressão |
| `book.js` | livro dos postos |
| `push.js` | notificações no cliente |
| `settings.js` / `theme.js` | configurações, boas-vindas, seletor de tema |
| `ics.js` / `share.js` / `copy.js` / `crew.js` / `swapcard.js` | exportar/compartilhar, guarnição, troca |
| `marks.js` / `rasag.js` / `cursostats.js` / `list-stats.js` | RAS planejado/agendado, estatísticas |
| `icons.js` / `rich.js` / `pdf.js` / `native.js` / `fx.js` / `feriados.js` | ícones SVG, texto rico, PDF, ponte nativa, efeitos, feriados |

### Chaves de `settings` (estado salvo e backup)
`userName`, `theme`/`themeUser`, `modules` (funções opcionais; ausente = tudo ativo),
`pay` (valores, vigências, extras, cortes), `rasGoal`, `weeklyGoal` (legado),
`restHours`, `defaultDuration`, `includeSpecial`, `showHolidays`, `holidaysExtra`,
`hideValues`, `notify` (lembretes), `rasMarks`, `rasAgenda`, `rasPlan`,
`livro`, `postos`, `crewFmt`, `lastBackup`/`lastBackupHash`/`lastBackupCount`,
`backupEvery`, `backupSnoozeUntil`. Chaves antigas removidas na carga: `alarmLead`, `alarmOn`.

## Testes e conferência
Sem dependências, só Node:
```sh
node tools/check.mjs        # versão, precache × HTML, ids, sintaxe
node tools/test-pure.mjs    # dinheiro, datas/descanso, temas/módulos, meta
node tools/test-backup.mjs  # backup antigo (6.6.2/6.8/7.2) importa, mescla, exporta e volta
```

## Atualizações (checklist de release)
Versão no formato **X.X** (6.8, 6.9, 7, 7.1 … 7.9, 8 — sem terceiro dígito nem `.0`).
1. `APP_VERSION` em `js/core.js`.
2. `?v=NN` em **todos** os css/js do `index.html` e do precache em `sw.js` (mesmo número).
3. Cache do SW: `plantoes-gcm-vNN` com o mesmo NN.
4. Arquivo novo referenciado no HTML entra no precache do `sw.js` (e vice-versa).
5. Rodar `node tools/check.mjs`, `node tools/test-pure.mjs` e `node tools/test-backup.mjs`.
6. Se o Worker mudou, colar `push-server/worker.js` no Cloudflare (deploy separado do app).
