# Função `intervals`: conectar o relógio pelo login do intervals.icu

O atleta toca em **Conectar intervals.icu** em Meu treino, entra no intervals.icu e autoriza. A Aprumo passa a mostrar as atividades do relógio ao lado de cada treino da planilha. Ele não precisa copiar ID nem adicionar a Daiane como treinadora.

## Ligar (uma vez)

1. **Rodar a migração** `supabase/032_intervals_oauth.sql` no SQL Editor do Supabase.

2. **Criar o app no intervals.icu**, logada na conta da Daiane: https://intervals.icu/oauth/apply
   - Redirect URI: `https://cqjcpgniicqwkbvzfbef.supabase.co/functions/v1/intervals/callback`
   - Escopo usado: `ACTIVITY:READ`
   - O app fica **pendente** até o intervals.icu aprovar. Enquanto estiver pendente, o botão não funciona.
   - Depois de aprovado, pegue o `client_id` e o `client_secret` em https://intervals.icu/settings/apps → Manage App.

3. **Guardar os segredos e publicar a função**, com a CLI do Supabase logada no projeto:
   ```
   supabase secrets set INTERVALS_CLIENT_ID=... INTERVALS_CLIENT_SECRET=... APP_URL=https://app.aprumoendurance.com.br/
   supabase functions deploy intervals --no-verify-jwt
   ```
   O `--no-verify-jwt` é necessário porque a volta do login (callback) chega sem o login do Supabase. As outras ações conferem o login dentro da função.

4. **Ligar o botão no app:** em `js/app.js`, troque `const INTERVALS_OAUTH_LIGADO = false;` para `true`.

Enquanto o passo 4 não for feito, o app continua mostrando o passo a passo manual de sempre. Na prévia (modo dev), o botão já aparece, com dados fictícios.

## Observações

- A chave de cada atleta fica em `public.intervals_tokens`, que só a função lê. O navegador nunca a vê.
- Quem pode ver as atividades de um atleta segue as mesmas regras do banco que valem para ver o atleta.
- Se o atleta revogar o acesso no intervals.icu, a próxima consulta limpa a conexão e o app volta a mostrar "Conectar".
- Atividades que chegam ao intervals.icu pelo Strava não vêm pela API (regra do Strava). Por isso o relógio deve estar ligado direto no intervals.icu.
- Relógio Garmin: os termos do intervals.icu pedem o crédito da Garmin junto dos dados. O app mostra o nome do aparelho na atividade.
- Limite do intervals.icu: 100 consultas por atleta por dia. O app consulta uma vez por semana aberta.
