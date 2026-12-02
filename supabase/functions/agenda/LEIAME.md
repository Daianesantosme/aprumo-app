# Função `agenda`: calendário do atleta sincronizado com Google Agenda, iPhone e Outlook

Em Calendário → **Levar para a agenda**, o atleta toca em **Adicionar ao Google Agenda** (ou no iPhone/Outlook).
A agenda dele passa a assinar um link secreto, e provas, coletivos inscritos e treinos lançados aparecem e se atualizam sozinhos.
O Google busca as mudanças a cada poucas horas (quem decide é o Google). No iPhone dá para escolher o intervalo.

## Ligar (uma vez, uns 10 minutos)

1. **Rodar a migração** `supabase/043_agenda_link.sql` no SQL Editor do Supabase.
2. **Publicar a função**, com a CLI do Supabase logada no projeto:
   ```
   supabase functions deploy agenda --no-verify-jwt
   ```
   O `--no-verify-jwt` é necessário porque quem busca a agenda é o servidor do Google/Apple/Microsoft, sem login.
   A função só responde a quem tem o link secreto.
3. **Ligar no app:** em `js/app.js`, troque `const AGENDA_SYNC_LIGADO = false;` para `true`.

Enquanto o passo 3 não for feito, o app continua oferecendo só o arquivo para baixar. Na prévia (modo dev), a parte nova já aparece.

## Observações

- O link fica em `public.agenda_links`. O atleta pode **trocar o link** na mesma janela; o antigo para de funcionar na hora.
- A agenda traz os últimos 2 meses e tudo o que vem pela frente. Dias de descanso não entram.
- Não custa nada a mais: cada atleta gera algumas consultas por dia, muito abaixo do que o plano do Supabase inclui.
