import re, pathlib
R = pathlib.Path('/home/claude/aprumo-app')
app = (R/'js/app.js').read_text()
app = re.sub(r"import \{ createClient \} from 'https://esm\.sh[^']+';\n", '', app)
app = app.replace("import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';", "const SUPABASE_URL = 'demo', SUPABASE_ANON_KEY = 'demo';")
app = re.sub(r"\niniciar\(\);\s*$", "\n", app)
fake = (R/'demo/fake-demo.js').read_text()
css = (R/'css/app.css').read_text()
barra = r"""
// ===== Barra da prévia =====
const PERFIS_DEMO = [['u-adm','Admin (Daiane)'],['u-fis','Fisio (Linaldo)'],['u-tre','Treinador (assessoria)'],['u-par','Parceiro externo (nutri)'],['u-at1','Atleta (Carolina)'],['u-at4','Atleta novo (convite)'],['u-pen','Sem cadastro'],[null,'Deslogado']];
const barra = document.getElementById('demo-barra');
function trocar(id) {
  DEMO.entrar(id); S.session = null; S.perfil = null; S.atleta = null;
  for (const b of barra.querySelectorAll('button')) b.classList.toggle('on', b.dataset.u === String(id));
  history.replaceState(null, '', location.pathname + location.search);
  iniciar();
}
for (const [id, rot] of PERFIS_DEMO) { const b = document.createElement('button'); b.textContent = rot; b.dataset.u = String(id); b.onclick = () => trocar(id); barra.append(b); }
trocar('u-adm');
"""
html = f"""<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prévia do app Aprumo</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
/* VOICE: o próprio app, sem enfeite · IDEA: protótipo navegável · PICTURE: as telas reais
   COLOUR/TYPE: Vermelho Terra, dourado, Fraunces + Inter · LAYOUT: barra de perfis fixa + app */
{css}
#demo-barra{{position:sticky;top:0;z-index:20;display:flex;gap:.35rem;flex-wrap:wrap;align-items:center;padding:.5rem max(1rem,calc((100vw - 1100px)/2));background:#1E1A17;color:#F6F2EC;font-size:.85rem}}
#demo-barra::before{{content:'Prévia com dados fictícios · ver como:';opacity:.75;margin-right:.35rem}}
#demo-barra button{{background:transparent;border:1px solid rgba(246,242,236,.35);color:#F6F2EC;padding:.3rem .7rem;border-radius:999px;font-size:.8rem;min-height:32px}}
#demo-barra button.on{{background:#C9A13B;border-color:#C9A13B;color:#1E1A17}}
#topo{{top:46px}}
</style></head><body>
<div id="demo-barra"></div>
<header id="topo"></header>
<main id="app"><p class="carregando">Carregando…</p></main>
<div id="toast" role="status" aria-live="polite"></div>
<script type="module">
{{
{fake}
{app}
{barra}
}}
</script></body></html>"""
(R/'demo/index.html').write_text(html)
print(len(html))
