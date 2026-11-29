import { JSDOM } from 'jsdom'; import fs from 'node:fs';
let html = fs.readFileSync('../demo/index.html','utf8').replace('<script type="module">','<script>');
const erros=[]; const vc = new (await import('jsdom')).VirtualConsole(); vc.on('jsdomError',e=>erros.push(e.message)); vc.on('error',e=>erros.push(String(e)));
const dom = new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,virtualConsole:vc});
const w=dom.window, d=w.document, z=(ms)=>new Promise(r=>setTimeout(r,ms));
w.crypto.randomUUID ??= ()=>'x';
await z(300);
const txt=()=>d.getElementById('app').textContent.replace(/\s+/g,' ').trim();
const ir=async(h)=>{w.location.hash=h; await z(150);};
const perfil=async(i)=>{d.querySelectorAll('#demo-barra button')[i].click(); await z(250);};
const ver=(r)=>{const t=txt(); const bad=/undefined|NaN|\[object|Algo deu errado/.test(t); console.log((bad?'✗ ':'✓ ')+r.padEnd(30)+t.slice(0,95)); if(bad) erros.push(r+': '+t.slice(0,200));};
ver('admin painel');
for (const a of ['ficha','servicos','equipe','plano','provas','briefings','perfil','relatorios','documentos','checkins']) { await ir('#/a/a1/'+a); ver('admin a1 '+a); }
await ir('#/a/a3/equipe'); ver('admin a3 equipe (só planejamento)');
await ir('#/atletas'); ver('admin atletas'); await ir('#/equipe'); ver('admin equipe');
await ir('#/produtos'); ver('admin produtos'); await ir('#/coletivos'); ver('admin coletivos'); await ir('#/ev/e1'); ver('admin evento e1');
await perfil(1); ver('fisio inicio'); for (const a of ['visao','relatorios','documentos']) { await ir('#/a/a1/'+a); ver('fisio a1 '+a); }
await perfil(2); ver('treinador inicio'); await ir('#/a/a1/visao'); ver('treinador visao'); await ir('#/coletivos'); ver('treinador coletivos'); await ir('#/ev/e2'); ver('treinador evento');
await perfil(3); ver('parceiro inicio');
const fp = d.querySelector('#app form'); fp.elements.texto.value='Teste de envio'; fp.dispatchEvent(new w.Event('submit',{cancelable:true})); await z(300); ver('parceiro após envio');
console.log(txt().includes('Teste de envio') ? '✓ parceiro enviou atualização' : '✗ envio do parceiro');
await perfil(4); ver('atleta inicio'); console.log(txt().includes('Disponível para você') ? '✓ vitrine aparece' : '✗ vitrine');
for (const a of ['plano','relatorios','documentos','checkin','coletivos']) { await ir('#/eu/'+a); ver('atleta '+a); }
const bc=[...d.querySelectorAll('#app button')].find(b=>b.textContent==='Confirmar presença'); bc.click(); await z(300); console.log(txt().includes('Você vai') ? '✓ atleta confirmou coletivo' : '✗ confirmação coletivo');
await perfil(5); ver('pendente'); await perfil(6); ver('deslogado');
await perfil(0); ver('admin painel (com atualização)'); console.log(txt().includes('Teste de envio') ? '✓ admin vê atualização do parceiro' : '✗ admin não vê atualização');
console.log(erros.length? '\nERROS:\n'+erros.join('\n') : '\nSem erros.');
