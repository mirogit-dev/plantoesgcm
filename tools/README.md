# tools/ — testes e conferência (fora do app publicado)

Rede de segurança dos Lotes A+B: prova, antes de qualquer edição no app, que
**backup antigo funciona na versão nova** (condição inegociável do Pablo).

## Como rodar

```sh
node tools/check.mjs         # versão, precache × HTML, ids, sintaxe
node tools/test-pure.mjs     # dinheiro, datas/descanso, temas/módulos, meta
node tools/test-backup.mjs   # backup antigo importa/mescla/exporta e volta
```

Imprime `PASS`/`FAIL` por caso e sai com código `!= 0` se algo falhar.
Na v7.2 o esperado era **62/65 PASS** e 3 FAIL `[bug conhecido]` (XSS via
backup e injeção no `.ics`). Com o Lote A aplicado (v7.3), o esperado é
**65/65 PASS** sem editar o teste. Qualquer falha é regressão.

## O que a suíte faz

Carrega os arquivos reais do app (`js/*.js`, na ordem do `index.html`) num
`node:vm` com stubs mínimos de navegador (DOM, localStorage, IndexedDB em
memória, DOMParser simples, `confirm`/`alert` simulados) e dirige as funções
reais: `validateBackup`, `importBackup` (mesclar e substituir), `buildBackup`
(exportar e reimportar o exportado), `undoLastChange`/`restoreCopy`
(Desfazer) e a exibição do `home.js`/`buildIcs`. Nenhuma função do app é
copiada para o teste. Limitações do harness estão no cabeçalho de
`test-backup.mjs` (não é navegador: sem layout/SW/push; IDB e DOMParser são
mocks fiéis à superfície usada, não ao navegador inteiro).

Para cada fixture boa: validar → substituir sobre um estado local diferente
→ mesclar sobre o mesmo local → exportar → reimportar o exportado
substituindo noutro local. Confere contagens de shifts/fines/book,
`pay`/`extras`/`cortes`, settings-chave, preservação local de
`modules`/`notify`/`hideValues`/`backupEvery` e a migração de tema
(`light`→`branco`, `dark`→`azul`, `pmu` mantém).

## Fixtures (`fixtures/`, dados 100% fictícios)

| Arquivo | Época | Formato |
|---|---|---|
| `backup-6.6.2.json` | main pública | `formatVersion 3`, `schemaVersion 2`, tema `light` (`themeUser`), **sem** `modules`/`notify`/`postos`; 6 plantões (normal, 24h, RAS trânsito, especial, curso, troca assumida), 2 pré-autuações, 1 livro (sem tópicos de armamento), `pay` com 2 vigências, `extras` (prov+desc) e `cortes` — a 6.6.2 já suportava extras/cortes (`js/pay.js` idêntico ao atual). Sem `postos` e sem tópicos `armamentos/saida/entrada`, a exportação da época gerava `formatVersion 3` (fines/book presentes). |
| `backup-6.8.json` | branch `notificacoes` (appVersion 6.8.1) | `formatVersion 4` (tem `postos` e tópicos `armamentos`/`saida`), tema `dark`, `notify` presente, **sem** `modules`; 5 plantões (incl. troca cedida), 1 pré-autuação, 1 livro, `pay` com extras/cortes. |
| `backup-7.2.json` | `musegcm` atual | `formatVersion 4`, tema `pmu`, `modules` (com funções desligadas) e `notify`; 6 plantões (incl. `outros`), 2 pré-autuações, 1 livro (`armamentos`/`entrada`), `pay` com extras/cortes. |
| `backup-malicioso.json` | arquivo hostil | `formatVersion 2` (só shifts+settings, sem fines/book), checksum válido. Payloads: `swapWith` = `"><svg onload=alert(1)>`, feriado extra `10/03 "><svg onload=alert(2)>` e id de plantão com `\r\nUID:…`. **Deve continuar aceito na importação** (como hoje); a correção é escapar na exibição/ICS, nunca rejeitar o arquivo. |

Checksums calculados com o algoritmo atual (`sumOf`/`dataHash` de
`js/storage.js`, cyrb53 sobre JSON canônico; `fines`/`book` só entram na
conta quando não vazios). `settings.lastBackup*` imita uma exportação real.

## Regra dura — não quebrar

1. **Não mudar** o formato do backup, o `schemaVersion` nem o algoritmo do
   checksum (`sumOf`/`stable`/`hash53`).
2. **Nenhuma rejeição nova** na importação: tudo que hoje é aceito (inclusive
   backup sem checksum e o malicioso) continua aceito. Correção de segurança
   é na exibição (escape), não na porta de entrada.
3. `modules`/`notify` são do **aparelho**: importar (mesclar ou substituir)
   nunca sobrescreve os locais, mesmo que o arquivo traga outros.
4. Tema antigo migra (`light`→`branco`, `dark`→`azul`); sem escolha do
   usuário (`themeUser` falso) é sempre Branco; exportação grava o id novo.
5. Rodar esta suíte antes e depois de cada item dos Lotes A+B. Se uma fixture
   precisar mudar, o motivo tem que ser uma decisão explícita do Pablo —
   nunca "ajustar o teste para passar".
