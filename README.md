# Aprumo Endurance — Sistema do ecossistema (MVP v0.1)

App (PWA) que conecta a Aprumo, os profissionais parceiros e os atletas.
Front-end estático (GitHub Pages) + Supabase (login, banco com regras de acesso, arquivos).

## Quem vê o quê

| | Admin (Daiane) | Profissional vinculado | Atleta |
|---|---|---|---|
| Ficha do atleta | edita | lê (sem contato) | só a própria |
| Diagnóstico (Eneagrama) | sim | **nunca** | **nunca** |
| Briefing de direcionamento | escreve | só o da própria área | não |
| Planejamento | escreve | lê | lê (se marcado visível) |
| Provas | escreve | lê | lê |
| Relatórios pós-atendimento | todos | escreve os da sua área; lê os da equipe marcados "equipe vê" | só os marcados "atleta vê" |
| Documentos | todos | envia; lê os marcados "equipe vê" | envia; lê os marcados "atleta vê" |
| Check-ins | lê | lê | envia |

Na troca de profissional, o histórico do atleta vai junto para o novo profissional. O antigo perde o acesso ao atleta e mantém só os relatórios que ele mesmo escreveu.

As regras estão **no banco** (Row Level Security), não só na tela: mesmo quem tentar acessar a API diretamente não passa delas. Testes em `tests/rls_test.sql`.

## Implantação (uma vez)

### 1. Supabase
1. Criar projeto `aprumo`, região **South America (São Paulo)**.
2. **SQL Editor** → colar e rodar `supabase/schema.sql` → depois `supabase/storage.sql`.
3. Ainda no SQL Editor, cadastrar a admin **antes** do primeiro login:
   ```sql
   insert into public.convites (email, nome, papel) values ('SEU_EMAIL', 'Daiane Santos', 'admin');
   ```
4. **Authentication → URL Configuration**: em *Site URL* e *Redirect URLs*, colocar o endereço do app (ex.: `https://USUARIO.github.io/aprumo-app/`).
5. **Authentication → Emails**: traduzir o template "Magic Link" para português (opcional, recomendado).
6. **Project Settings → API**: copiar *Project URL* e *anon public* para `js/config.js`.

### 2. GitHub Pages
Repositório `aprumo-app` → Settings → Pages → Branch `main` / pasta `/ (root)`.

### 3. Primeiro uso
1. Daiane entra com o e-mail do convite → já cai como admin.
2. **Equipe** → convidar Linaldo (fisio), Moacir (nutri), Ernesto (sono) e treinadores/assessorias (área treino) pelo e-mail.
3. **Atletas** → cadastrar cada atleta com o e-mail que ele vai usar → **Equipe** do atleta → vincular profissionais → **Briefings**.
4. Avisar cada pessoa: "entre em [endereço] com o e-mail X". O acesso se configura sozinho.

### Instalar no celular
Abrir o endereço no navegador → menu → **Adicionar à tela inicial** (no iPhone, pelo Safari → Compartilhar → Adicionar à Tela de Início).

## Limites conhecidos do MVP
- Login por link no e-mail. O envio padrão do Supabase tem limite baixo de e-mails por hora; para escalar, configurar SMTP próprio (Resend, por exemplo) em Authentication → SMTP.
- No plano gratuito, o projeto Supabase pausa após um período sem uso; reativa pelo painel.
- Sem integração com relógio ou Strava (roadmap).
- Sem notificações push (roadmap).
- Daiane, como admin, vê tudo; para se acompanhar como atleta, cadastre-se em Atletas com um segundo e-mail.

## Estrutura
```
index.html, css/, js/app.js, js/config.js   app
manifest.webmanifest, sw.js, icons/          PWA
supabase/schema.sql, supabase/storage.sql    banco e arquivos
tests/                                        testes de permissão e de telas
```
