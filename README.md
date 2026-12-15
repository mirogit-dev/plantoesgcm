# Plantões GCM

App web (PWA) para a Guarda Civil Municipal organizar **plantões, RAS e vencimentos a receber**.
Feito em HTML, CSS e JavaScript puros, tudo roda no aparelho e os dados ficam guardados nele (o único servidor é o dos lembretes, que guarda só os horários dos avisos e a inscrição do aparelho).

Publicado em: https://plantoesgcm.pages.dev/

## O que o app faz
- **Notificações** 24 h, 12 h e 1 h antes, mesmo com o app fechado (requer o servidor em `push-server/`).
- **Agenda** de plantões (normal, RAS, RAS Especial e Curso), com feriados, trocas, plantões de 24h e regra de descanso de 11 h.
- **Vencimentos**: contracheque estimado do mês (base, risco, RAS, adicional noturno, descontos), com RAS e adicional noturno pagos no mês seguinte, corte do RAS e lançamentos manuais (13º e outros).
- **RAS**: meta mensal, RAS Planejado e Agendamento de RAS.
- **Pré Autuações** de trânsito, com infrações do CTB e impressão do dia.
- **Livro** dos postos fixos, com o texto no vocabulário do livro e visualização para passar a limpo.
- **Guarnição** pronta para o WhatsApp.
- **Backup** completo (exportar, importar e mesclar) com verificação de integridade.
- Exporta um arquivo `.ics` para o app Android *Plantões GCM Alarmes*.

## Como usar
Abra o endereço acima no navegador do celular e use **Adicionar à tela inicial** para instalar como aplicativo. Funciona sem internet depois da primeira abertura.

## Rodar localmente
Basta servir a pasta por HTTP, por exemplo `python3 -m http.server 8080`, e abrir `http://localhost:8080`.

## Estrutura
- `index.html`, `manifest.webmanifest`, `sw.js` (service worker e cache)
- `js/` lógica (um arquivo por área), `css/` estilos, `icons/` ícones

## Atualizações
A versão está em `js/core.js` (`APP_VERSION`) e o cache do service worker em `sw.js`. Ao publicar uma versão nova, aumente o número do cache (`plantoes-gcm-vNN`) e o `?v=` dos arquivos.
