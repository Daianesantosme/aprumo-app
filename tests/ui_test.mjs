// Percorre todas as telas por perfil com dados simulados e acusa erros de execução.
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve('..');
const build = path.resolve('build');
fs.mkdirSync(build, { recursive: true });
let src = fs.readFileSync(path.join(raiz, 'js/app.js'), 'utf8')
  .replace(/import \{ createClient \} from 'https:\/\/esm\.sh[^']+';/, "import { createClient } from '../fake-supabase.js';")
  .replace("import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';", "const SUPABASE_URL='http://x', SUPABASE_ANON_KEY='k';")
  .replace(/\niniciar\(\);\s*$/, '\nexport { iniciar, render, S };\n');
fs.writeFileSync(path.join(build, 'app.mjs'), src);

const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const dom = new JSDOM(html, { url: 'https://teste.local/aprumo/', pretendToBeVisual: true });
const g = globalThis;
for (const k of ['window', 'document', 'location', 'Node', 'HTMLElement', 'Event']) g[k] = dom.window[k];
g.confirm = () => true; g.addEventListener = dom.window.addEventListener.bind(dom.window);
g.crypto ??= (await import('node:crypto')).webcrypto;

const fake = await import('./fake-supabase.js');
const app = await import('./build/app.mjs');
const espera = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const erros = [];
dom.window.addEventListener('error', (e) => erros.push(e.message));
process.on('unhandledRejection', (e) => erros.push('rejection: ' + (e?.stack || e)));
const errOrig = console.error; console.error = (...a) => { erros.push(a.map(String).join(' ')); };

async function visitar(uid, rotas) {
  fake.entrarComo(uid); app.S.session = null; app.S.perfil = null; app.S.atleta = null;
  for (const r of rotas) {
    location.hash = r; await espera(5);
    await app.iniciar(); await espera(120);
    const txt = document.getElementById('app').textContent.replace(/\s+/g, ' ').trim();
    const ruim = /Algo deu errado|undefined|NaN|\[object/.test(txt);
    console.log(`${ruim ? '✗' : '✓'} [${uid || 'anon'}] ${r.padEnd(26)} ${txt.slice(0, 110)}`);
    if (ruim) erros.push(`${uid} ${r}: ${txt.slice(0, 300)}`);
  }
}

await visitar(null, ['#/']);
await visitar('u-pen', ['#/']);
await visitar('u-adm', ['#/', '#/atletas', '#/equipe', ...['ficha', 'plano', 'provas', 'equipe', 'briefings', 'diagnostico', 'relatorios', 'documentos', 'checkins'].map((a) => `#/a/a1/${a}`), '#/a/a2/equipe']);
await visitar('u-fis', ['#/', ...['visao', 'relatorios', 'plano', 'provas', 'documentos', 'checkins'].map((a) => `#/a/a1/${a}`)]);
await visitar('u-at1', ['#/']); // consentimento
fake.DB.atletas[0].consentimento_lgpd_em = '2026-11-29T10:00:00Z';
await visitar('u-at1', ['#/', '#/eu/plano', '#/eu/provas', '#/eu/checkin', '#/eu/relatorios', '#/eu/documentos']);

// Interações: admin envia relatório; fisio envia relatório; atleta faz check-in
await espera(200); fake.entrarComo('u-fis'); app.S.session=null; app.S.perfil = null; app.S.atleta=null; location.hash = '#/a/a1/relatorios'; await espera(200); await app.iniciar(); await espera(200);
console.log('DBG', location.hash, [...document.querySelectorAll('button')].map(b=>b.textContent).join('/'), document.getElementById('app').textContent.slice(0,80));
const btNovo = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Novo relatório'));
btNovo.click(); await espera(50);
const f = document.querySelector('#app form');
f.elements.resumo.value = 'Sessão de teste';
f.elements.c_conduta.value = 'Mobilidade';
f.dispatchEvent(new dom.window.Event('submit', { cancelable: true })); await espera(60);
const ins = fake.LOG.filter((l) => l.tabela === 'relatorios' && l.op === 'insert').pop();
console.log(ins && ins.payload.area === 'fisio' && ins.payload.campos.conduta === 'Mobilidade' ? '✓ fisio envia relatório com campos da área' : '✗ envio de relatório falhou', ins?.payload);

await espera(200); fake.entrarComo('u-at1'); app.S.session=null; app.S.perfil = null; app.S.atleta=null; location.hash = '#/eu/checkin'; await espera(200); await app.iniciar(); await espera(200);
const fc = document.querySelector('#app form');
for (const [n, v] of [['sono', 4], ['energia', 3], ['motivacao', 5], ['carga', 7], ['dor', 2]]) fc.querySelector(`input[name=${n}][value="${v}"]`).checked = true;
fc.dispatchEvent(new dom.window.Event('submit', { cancelable: true })); await espera(60);
const ck = fake.LOG.filter((l) => l.tabela === 'checkins' && l.op === 'insert').pop();
console.log(ck && ck.payload.carga === 7 && ck.payload.atleta_id === 'a1' ? '✓ atleta envia check-in' : '✗ check-in falhou', ck?.payload);

console.error = errOrig;
console.log(erros.length ? `\n${erros.length} ERRO(S):\n` + erros.join('\n') : '\nSem erros de execução.');
process.exit(erros.length ? 1 : 0);
