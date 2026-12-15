# Servidor de lembretes (notificações push)

O app continua guardando tudo no aparelho. Este Worker recebe só a inscrição push e, para cada lembrete,
um código, a antecedência e o horário. O texto da notificação é montado no próprio celular.

## Configurar no Cloudflare (uma vez só, pelo navegador)

1. **Criar o banco:** menu *D1 SQL database* > *Create Database* > nome `plantoes-push` > *Create*.
   Não precisa criar tabelas.
2. **Criar o Worker:** *Workers & Pages* > *Create application* > *Start with Hello World!* > nome `plantoes-push` > *Deploy*.
3. **Ligar o banco ao Worker:** abra o Worker > aba *Bindings* > *Add binding* > *D1 database*.
   Em *Variable name* escreva exatamente `DB` e escolha o banco `plantoes-push`.
4. **Colar o código:** no Worker, *Edit code* (ícone `</>`), apague tudo, cole o conteúdo de
   [`worker.js`](worker.js) e clique em *Deploy*.
5. **Agendar:** no Worker, *Settings* > *Triggers* > *Cron Triggers* > adicionar `* * * * *` (a cada minuto).
   Pode levar até 15 minutos para começar a valer.
6. **Ligar o app ao servidor:** copie o endereço do Worker (termina em `.workers.dev`) e coloque em `js/push.js`,
   na linha `const PUSH_SERVER=...`, entre as aspas vazias:
   `const PUSH_SERVER=(window.GCM_PUSH_SERVER||'https://plantoes-push.SEU-NOME.workers.dev')...`

Abrindo o endereço do Worker no navegador deve aparecer: *Servidor de lembretes do Plantões GCM: no ar.*

Não há senha nem chave para copiar: o Worker gera as chaves do push sozinho e guarda no seu banco.
Não apague o banco, senão todos precisarão desativar e ativar as notificações de novo.

## Atualizar o servidor

Quando o `worker.js` mudar, repita só o passo 4 (colar e *Deploy*). O banco é ajustado sozinho.

## Testar

1. No Android, abra o endereço de teste do branch (`https://notificacoes.plantoesgcm.pages.dev`).
   É um endereço separado: começa sem os seus dados (importe um backup se quiser).
2. Configurações > *Configurar avisos* > *Ativar notificações* > permitir.
3. Toque em *Testar notificação*.
4. Cadastre um plantão para daqui a 1 h e 10 min, feche o app e espere cerca de 10 minutos.

## Limites do plano gratuito

O envio é feito em lotes de até 15 notificações por minuto, para caber nos limites por execução.
Com muitos usuários no mesmo horário (ex.: 100 guardas com plantão às 07h), parte dos avisos atrasa alguns minutos.
Se isso acontecer, é hora de rever o plano ou o tamanho do lote (`BATCH` em `worker.js`).
