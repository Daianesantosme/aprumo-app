import re, pathlib
R = pathlib.Path('/home/claude/aprumo-app')
app = (R/'js/app.js').read_text()
app = re.sub(r"import \{ createClient \} from 'https://esm\.sh[^']+';\n", '', app)
app = app.replace("import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';", "const SUPABASE_URL = 'demo', SUPABASE_ANON_KEY = 'demo';")
app = re.sub(r"\niniciar\(\);\s*$", "\n", app)
fake = (R/'demo/fake-demo.js').read_text()
css = (R/'css/app.css').read_text()
barra = r"""
// ===== Barra da prévia (só no computador; recolhida num botão) =====
const PERFIS_DEMO = [['u-adm','Admin (Daiane)'],['u-fis','Fisio (Linaldo)'],['u-tre','Treinador (assessoria)'],['u-nut','Nutri (Moacir)'],['u-son','Sono (Ernesto)'],['u-par','Parceiro externo (nutri)'],['u-at1','Atleta (Carolina)'],['u-at4','Atleta novo (convite)'],['u-pen','Sem cadastro'],[null,'Deslogado']];
const barra = document.getElementById('demo-barra');
const lista = document.createElement('div'); lista.className = 'demo-lista';
const toggle = document.createElement('span'); toggle.className = 'demo-toggle'; toggle.setAttribute('role', 'button'); toggle.tabIndex = 0;
const abre = (v) => barra.classList.toggle('aberta', v ?? !barra.classList.contains('aberta'));
toggle.onclick = (e) => { e.stopPropagation(); abre(); };
toggle.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abre(); } };
document.addEventListener('click', (e) => { if (!barra.contains(e.target)) abre(false); });
barra.append(lista, toggle);
function trocar(id, inicial) {
  DEMO.entrar(id); S.session = null; S.perfil = null; S.atleta = null;
  for (const b of barra.querySelectorAll('button')) b.classList.toggle('on', b.dataset.u === String(id));
  const rot = (PERFIS_DEMO.find(([x]) => x === id) || [, ''])[1];
  toggle.innerHTML = '<span class="demo-pre">Prévia</span><b></b><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>';
  toggle.querySelector('b').textContent = rot;
  abre(false);
  try { sessionStorage.setItem('demo_perfil', String(id)); } catch {}
  if (!inicial) history.replaceState(null, '', location.pathname + location.search);   // trocar de perfil volta ao início; F5 mantém a tela
  iniciar();
}
for (const [id, rot] of PERFIS_DEMO) { const b = document.createElement('button'); b.textContent = rot; b.dataset.u = String(id); b.onclick = () => trocar(id); lista.append(b); }
let salvo = null; try { salvo = sessionStorage.getItem('demo_perfil'); } catch {}
const ini = PERFIS_DEMO.find(([id]) => String(id) === salvo);
trocar(ini ? ini[0] : 'u-adm', true);
"""
html = f"""<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prévia · Aprumo</title>
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#F6F2EC">
<link rel="icon" href="../favicon.ico" sizes="48x48"><link rel="icon" href="../icons/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="../icons/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
/* VOICE: o próprio app, sem enfeite · IDEA: protótipo navegável · PICTURE: as telas reais
   COLOUR/TYPE: Vermelho Terra, dourado, Fraunces + Inter · LAYOUT: barra de perfis fixa + app */
{css}
#demo-barra{{position:fixed;right:16px;bottom:16px;z-index:150;display:flex;flex-direction:column;align-items:flex-end;gap:8px;font-family:Inter,system-ui,sans-serif}}
#demo-barra .demo-toggle{{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 12px 0 14px;border-radius:999px;background:#1E1A17;color:#F6F2EC;font-size:12px;font-weight:500;cursor:pointer;user-select:none;transition:transform .4s cubic-bezier(.2,.8,.2,1)}}
#demo-barra .demo-toggle:hover{{transform:translateY(-1px)}}
#demo-barra .demo-pre{{opacity:.6}}
#demo-barra .demo-toggle b{{font-weight:600;color:#C9A13B}}
#demo-barra .demo-toggle svg{{transition:transform .3s cubic-bezier(.2,.8,.2,1)}}
#demo-barra.aberta .demo-toggle svg{{transform:rotate(180deg)}}
#demo-barra .demo-lista{{display:none;flex-direction:column;gap:2px;min-width:220px;padding:6px;border-radius:16px;background:#1E1A17}}
#demo-barra.aberta .demo-lista{{display:flex;animation:pop .22s cubic-bezier(.34,1.4,.64,1) both;transform-origin:bottom right}}
#demo-barra .demo-lista button{{height:36px;justify-content:flex-start;padding:0 12px;border-radius:10px;background:transparent;color:#F6F2EC;font-size:13px;font-weight:500;white-space:nowrap}}
#demo-barra .demo-lista button:hover{{background:rgba(246,242,236,.1);transform:none}}
#demo-barra .demo-lista button.on{{background:#C9A13B;color:#1E1A17}}
@media (max-width:899px){{#demo-barra{{display:none}}}}
@media (min-width:900px){{#toast{{bottom:68px}}}}
</style></head><body>
<div id="demo-barra"></div>
<header id="topo"></header>
<main id="app"><p class="carregando">Carregando…</p></main>
<div id="toast" role="status" aria-live="polite"></div>
<script type="module">
{{
const BASE_IMG = '../';
window.APRUMO_DEV = true;
{fake}
{app}
{barra}
}}
</script></body></html>"""
(R/'demo/index.html').write_text(html)
print(len(html))
