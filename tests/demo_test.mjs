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
await ir('#/a/a1/treino'); ver('admin treino'); console.log(txt().includes('Prescrito por Bruno Lima')?'✓ semana mostra prescritor':'✗ prescritor');
[...d.querySelectorAll('#app button')].find(b=>b.textContent.trim()==='Lançar semana').click(); await z(80);
{ const f=d.querySelector('#app form'); f.querySelectorAll('input')[1].value='Márcio Souza'; const sel=f.querySelector('tbody select'); sel.value='rodagem'; f.querySelector('tbody textarea').value='Rodagem 10k';
  f.dispatchEvent(new w.Event('submit',{cancelable:true})); await z(400); console.log(txt().includes('Prescrito por Márcio Souza')?'✓ admin lançou em nome do treinador':'✗ lançar em nome'); }
await ir('#/a/a1/avaliacao'); ver('admin avaliação'); console.log(/\d+\.\d%/.test(txt())?'✓ % gordura estimado aparece':'✗ % gordura'); await z(200); console.log(txt().includes('Fotos da avaliação') && txt().includes('Enviar fotos') && d.querySelectorAll('.fotos-av img').length===4 && !d.querySelector('.fotos-av .fotos-comparar') ? '✓ admin envia e vê as fotos (sem comparar com 1 data)' : '✗ fotos admin');
await ir('#/a/a3/equipe'); ver('admin a3 equipe (só planejamento)');
await ir('#/atletas'); ver('admin atletas'); { const b=[...d.querySelectorAll('#app .seg button, #app [role=tab], #app button')].find(x=>x.textContent.startsWith('Sem relógio')); if(b){b.click(); await z(200);} console.log(b && txt().includes('Copiar lembrete') && txt().includes('Não conectado') ? '✓ admin vê quem não conectou o relógio' : '✗ filtro sem relógio'); } await ir('#/equipe'); ver('admin equipe');
await ir('#/produtos'); ver('admin produtos'); console.log(txt().includes('Pilar Mental')?'✓ Pilar Mental':'✗ nome Pilar Mental');
await ir('#/calendario'); ver('admin calendário'); console.log(txt().includes('Catálogo de provas')?'✓ link do catálogo no calendário':'✗ catálogo'); await ir('#/calendario/catalogo'); ver('admin catálogo'); await ir('#/calendario'); console.log(txt().includes('Paraty by UTMB 53k · 3 atletas')?'✓ calendário cruza 3 atletas na mesma prova':'✗ cruzamento calendário');
[...d.querySelectorAll('#app button')].find(b=>b.textContent==='Criar coletivo').click(); await z(300); const fe=[...d.querySelectorAll('#app form')][0]; console.log(fe && fe.elements.titulo.value.startsWith('Preparação Paraty')?'✓ coletivo pré-preenchido':'✗ prefill coletivo'); await ir('#/coletivos'); ver('admin coletivos'); await ir('#/ev/e1'); ver('admin evento e1');
await perfil(1); ver('fisio inicio'); await ir('#/a/a1/visao'); console.log(txt().includes('Perfil do atleta para a equipe')?'✓ fisio vê perfil para a equipe':'✗ perfil equipe no fisio'); for (const a of ['visao','relatorios','documentos']) { await ir('#/a/a1/'+a); ver('fisio a1 '+a); }
await perfil(2); ver('treinador inicio'); await ir('#/a/a1/visao'); ver('treinador visao'); await ir('#/coletivos'); ver('treinador coletivos'); await ir('#/ev/e2'); ver('treinador evento');
await perfil(3); ver('parceiro inicio');
const fp = d.querySelector('#app form'); fp.elements.texto.value='Teste de envio'; fp.dispatchEvent(new w.Event('submit',{cancelable:true})); await z(300); ver('parceiro após envio');
console.log(txt().includes('Teste de envio') ? '✓ parceiro enviou atualização' : '✗ envio do parceiro');
await perfil(4); ver('atleta inicio'); console.log(txt().includes('Conecte o seu relógio') ? '✓ lembrete de conectar o relógio no início' : '✗ lembrete relógio'); await ir('#/eu/relogio'); ver('atleta conectar relógio'); console.log(txt().includes('Crie a sua conta no intervals.icu') && txt().includes('Autorize a Aprumo') && d.querySelectorAll('.rl-passo').length===3 ? '✓ passo a passo do relógio' : '✗ passo a passo relógio'); w.sessionStorage.setItem('demo_manual','1'); await ir('#/eu/inicio'); await ir('#/eu/relogio'); { const ok = txt().includes('Cole aqui o seu ID') && d.querySelectorAll('.rl-passo').length===4; const f=d.querySelector('.rl-id'); f.querySelector('input').value='i55555'; f.dispatchEvent(new w.Event('submit',{cancelable:true})); await z(300); console.log(ok && txt().includes('ID salvo: i55555') ? '✓ modo manual: 4 passos e salva o ID' : '✗ modo manual relógio'); } w.sessionStorage.removeItem('demo_manual'); await ir('#/eu/inicio'); console.log(txt().includes('Disponível para você') ? '✓ vitrine aparece' : '✗ vitrine'); console.log(txt().includes('Sua entrevista de perfil') && txt().includes('Responder questionários') && !txt().includes('Quero saber') ? '✓ entrevista no início (travada pelos questionários) e sem WhatsApp' : '✗ agendamento/vitrine');
for (const a of ['plano','relatorios','documentos','checkin','coletivos']) { await ir('#/eu/'+a); ver('atleta '+a); }
const bc=[...d.querySelectorAll('#app button')].find(b=>b.textContent==='Confirmar presença'); bc.click(); await z(300); console.log(txt().includes('Você vai') ? '✓ atleta confirmou coletivo' : '✗ confirmação coletivo');
await ir('#/eu/prescricoes'); ver('atleta prescrições'); await z(200); { const t=txt(); console.log(t.includes('Protocolo excêntrico') && t.includes('Plano alimentar') && t.includes('Marque os dias') && d.querySelectorAll('button.presc-dia').length===7 && !t.includes('Nova prescrição') ? '✓ atleta vê prescrições e marca adesão' : '✗ prescrições atleta'); const n0=d.querySelectorAll('.presc-dia.feito').length; const b=[...d.querySelectorAll('button.presc-dia')].find(x=>!x.classList.contains('feito')&&!x.classList.contains('futuro')); if(b){ b.click(); await z(300); console.log(d.querySelectorAll('.presc-dia.feito').length===n0+1 ? '✓ atleta marcou um dia de exercícios' : '✗ marcar adesão'); } }
await ir('#/eu/avaliacao'); ver('atleta avaliação'); await z(200); console.log(txt().includes('Fotos da avaliação') && txt().includes('Retirar autorização') && d.querySelectorAll('.fotos-av img').length===4 ? '✓ atleta vê as próprias fotos e pode retirar a autorização' : '✗ fotos atleta');
await ir('#/eu/perfil'); console.log(txt().includes('Ficha rápida do seu perfil') && txt().includes('Motivação central') ? '✓ atleta vê a Ficha rápida' : '✗ ficha rápida'); await ir('#/eu/provas'); console.log(!txt().includes('Perguntas para cada prova') ? '✓ provas do atleta sem o bloco de perguntas' : '✗ perguntas ainda aparecem'); await ir('#/eu/perfil'); ver('atleta meu perfil'); { const f=d.querySelector('#app form'); f.elements.cidade.value='Niterói'; f.dispatchEvent(new w.Event('submit',{cancelable:true})); await z(200); console.log(txt().includes('Meu perfil')?'✓ atleta edita o próprio perfil':'✗ meu perfil'); }
await ir('#/eu/treino'); { const t=txt(); console.log(t.includes('Relógio e atividades') && t.includes('Conectar intervals.icu') && t.includes('Siga o passo a passo') ? '✓ conectar intervals.icu na tela do atleta' : '✗ guia do relógio'); console.log([...d.querySelectorAll('#app button')].some(b=>b.textContent.includes('Imprimir')) ? '✓ botão imprimir na planilha' : '✗ botão imprimir'); }
await ir('#/eu/perfil'); { const f=d.querySelector('#app form'); f.elements.relogio.value='garmin'; f.elements.intervals_id.value='https://intervals.icu/athlete/i4321/activities'; f.dispatchEvent(new w.Event('submit',{cancelable:true})); await z(200); }
await ir('#/eu/treino'); console.log(d.querySelector('#app a[href*="intervals.icu/athlete/i4321"]') ? '✓ ID normalizado e link de atividades' : '✗ ID intervals');
await ir('#/eu/treino'); ver('atleta treino'); { const cb=[...d.querySelectorAll('#app input[type=checkbox]')].find(c=>!c.checked && !c.disabled); if(cb){cb.checked=true; cb.dispatchEvent(new w.Event('change')); await z(200); console.log('✓ atleta marcou treino feito');} else console.log('✗ checkbox do atleta'); }
await perfil(5); ver('atleta novo: LGPD'); const ch=d.getElementById('aceite'); ch.checked=true; [...d.querySelectorAll('#app button')].find(b=>b.textContent==='Continuar').click(); await z(300); ver('atleta novo: cadastro');
await z(200); console.log(d.querySelector('#app select option') && txt().includes('Escolher uma prova da lista')?'✓ lista de provas no cadastro':'✗ lista de provas no cadastro'); const fc2=d.querySelector('#app form'); const set=(k,v)=>{fc2.elements[k].value=v}; set('nome','Lucas Ribeiro'); set('telefone','21999990000'); set('nascimento','1990-05-05'); set('sexo','M'); set('modalidade','asfalto'); set('inicio_corrida','2020-03'); set('provas_alvo','Corrida X'); set('relato_livre','Quero voltar a correr sem dor');
fc2.dispatchEvent(new w.Event('submit',{cancelable:true})); await z(300); ver('atleta novo: enviado'); console.log(txt().includes('Cadastro recebido')?'✓ atleta enviou cadastro e caiu nos questionários':'✗ envio cadastro');
{ const t = txt(); console.log(t.includes('Questionários de perfil') && t.includes('Passo 3 de 4') && d.querySelector('fieldset.questao') && !d.querySelector('#app a[href*="bookings"]') ? '✓ em análise: questionários dentro do cadastro, agendamento travado' : '✗ trava do agendamento'); }
await ir('#/eu/questionarios'); { const t = txt(); console.log(t.includes('Investigando a Personalidade') && t.includes('Riso-Hudson') && d.querySelectorAll('fieldset.questao').length >= 4 ? '✓ tela dos questionários' : '✗ tela questionários');
  const conc = [...d.querySelectorAll('#app button')].find((b) => b.textContent.includes('Concluir')); conc.click(); await z(100);
  console.log(d.getElementById('toast').textContent.includes('Falta responder') ? '✓ não conclui com pergunta em branco' : '✗ validação questionário: ' + d.getElementById('toast').textContent);
  d.querySelectorAll('fieldset.questao').forEach((fs) => { const r = fs.querySelector('input[type=radio]'); if (r) { r.checked = true; r.dispatchEvent(new w.Event('change')); } }); await z(150);
  [...d.querySelectorAll('#app button')].find((b) => b.textContent.includes('Concluir')).click(); await z(200);
  const cbs = [...d.querySelectorAll('fieldset.questao input[type=checkbox]')]; if (cbs[0]) { cbs[0].checked = true; cbs[0].dispatchEvent(new w.Event('change')); } if (cbs[3]) { cbs[3].checked = true; cbs[3].dispatchEvent(new w.Event('change')); } await z(150);
  [...d.querySelectorAll('#app button')].find((b) => b.textContent.includes('Concluir'))?.click(); await z(250);
  console.log(d.querySelector('#app a[href*="bookings"]') ? '✓ depois dos dois, aparece o agendamento' : '✗ agendamento não liberou: ' + txt().slice(0, 200)); }
await perfil(6); ver('pendente'); await perfil(7); ver('deslogado');
// login por código e senha
{ const t = txt(); console.log(t.includes('Enviar código') && t.includes('Entrar com senha') ? '✓ login por código com opção de senha' : '✗ login'); }
{ const f = d.querySelector('#app form'); f.elements.email.value = 'x@y.com'; f.dispatchEvent(new w.Event('submit', { cancelable: true })); await z(200);
  const c = d.querySelector('.campo-codigo'); console.log(c ? '✓ passo do código aparece' : '✗ passo do código');
  if (c) { c.value = '000000'; c.form.dispatchEvent(new w.Event('submit', { cancelable: true })); await z(200); console.log(d.getElementById('toast').textContent.includes('Código inválido') ? '✓ código errado traduzido' : '✗ erro do código: ' + d.getElementById('toast').textContent); } }
{ d.querySelector('a.acao[href="#"]') && [...d.querySelectorAll('#app a')].find((x) => x.textContent === 'Usar outro e-mail')?.click(); await z(50); d.querySelector('a.trocar-senha').click(); await z(100);
  const f = d.querySelector('#app form'); f.elements.email.value = 'x@y.com'; f.elements.senha.value = 'errada'; f.dispatchEvent(new w.Event('submit', { cancelable: true })); await z(200);
  console.log(d.getElementById('toast').textContent.includes('E-mail ou senha incorretos') ? '✓ senha errada traduzida' : '✗ erro senha: ' + d.getElementById('toast').textContent); }

await perfil(0); console.log(txt().includes('Cadastro esperando aprovação')?'✓ admin vê cadastros para aprovar':'✗ aprovação no painel');
await ir('#/a/a4/ficha'); ver('admin ficha em análise'); console.log(txt().includes('Cadastro enviado pelo atleta')?'✓ banner de aprovação':'✗ banner'); console.log(txt().includes('Serviços vigentes') && txt().includes('Tipo de acompanhamento') ? '✓ ficha mostra serviços vigentes e separa tipo de acompanhamento de produto' : '✗ serviços na ficha');
await ir('#/a/a1/briefings'); ver('admin perfil equipe');
await ir('#/atletas'); [...d.querySelectorAll('#app button')].find(b=>b.textContent.trim()==='Convidar atleta').click(); await z(50);
const fi=[...d.querySelectorAll('#app form')].find(f=>f.elements.email && !f.elements.nascimento); fi.elements.email.value='teste@x.com'; fi.elements.telefone.value='21988887777'; fi.dispatchEvent(new w.Event('submit',{cancelable:true})); await z(300);
console.log(txt().includes('Convite pronto')?'✓ convite gerado':'✗ convite');
await perfil(0); ver('admin painel (com atualização)'); console.log(txt().includes('Teste de envio') ? '✓ admin vê atualização do parceiro' : '✗ admin não vê atualização');

// trava do Eneagrama: texto para a equipe citando o tipo pede confirmação
{ let perguntou = ''; w.__confirma = (m) => { perguntou = m; return false; };
  await ir('#/a/a1/briefings'); const f = [...d.querySelectorAll('#app form')].find((x) => x.elements.perfil_comportamental);
  if (f) { f.elements.perfil_comportamental.value = 'Tipo 6 com asa 5, sexual'; f.dispatchEvent(new w.Event('submit', { cancelable: true })); await z(150); }
  console.log(perguntou.includes('Tipo 6') ? '✓ trava do Eneagrama pergunta antes de salvar para a equipe' : '✗ trava do Eneagrama (form: ' + !!f + ')');
  w.__confirma = () => true; }

// relatórios do perfil
await perfil(0); await ir('#/a/a1/perfil'); { const t = txt(); console.log(t.includes('Questionários respondidos pelo atleta') && t.includes('AX = 7') ? '✓ admin vê questionários com pontuação' : '✗ cartão questionários admin'); console.log(t.includes('Caminho para a entrevista') && t.includes('Testes divergentes') && t.includes('Partindo do 7: investigar também 9 (pontuou no Investigando) · 3 · 2') && !t.includes('Resumo fictício') ? '✓ caminho para a entrevista (convergência e o que investigar, sem resumo dos tipos)' : '✗ leitura automática'); if (process.env.MOSTRA) console.log(d.querySelector('.interpretacao')?.textContent); console.log(t.includes('Diagnóstico Estratégico de Performance (PDF)') && t.includes('Para o atleta') && t.includes('Forças e recursos naturais') ? '✓ admin: perfil exato + PDF do Diagnóstico + parte do atleta' : '✗ aba perfil admin'); }
await ir('#/a/a1/briefings'); { const t = txt(); console.log(t.includes('Ficha Técnica (PDF)') && t.includes('Instrução para os Círculos') && t.includes('serviço ainda não contratado') ? '✓ admin: Ficha Técnica + Círculos + caixas sempre visíveis' : '✗ aba direcionamento: ' + ['Ficha Técnica (PDF)','Instrução para os Círculos','serviço ainda não contratado'].map(x=>t.includes(x))); }
await ir('#/conta'); { const t = txt(); console.log(t.includes('Minha conta') && t.includes('Criar senha') ? '✓ Minha conta com criar senha' : '✗ minha conta'); const f = d.querySelector('#app form'); f.elements.senha.value='abc'; f.elements.confirma.value='abc'; f.dispatchEvent(new w.Event('submit',{cancelable:true})); await z(100); console.log(d.getElementById('toast').textContent.includes('8 caracteres') ? '✓ senha curta recusada' : '✗ validação senha'); }
console.log(!!d.querySelector('#topo a[href="#/conta"]') ? '✓ nome no topo leva a Minha conta' : '✗ link conta no topo');
// 027: marcas
await perfil(0); await ir('#/a/a1/ficha'); console.log(txt().includes('Marcas do atleta')?'✓ marcas na ficha da admin':'✗ marcas na ficha');
{ const ed=d.querySelector('.editor-marcas'); const ins=ed.querySelectorAll('input'); ins[0].value='3:58'; [...d.querySelectorAll('#app button')].find(b=>b.textContent==='Salvar marcas').click(); await z(300); }
await ir('#/a/a1/plano'); console.log(txt().includes('3:58')&&txt().includes('4:22/km')&&txt().includes('mais de 18 meses')?'✓ resumo das marcas no planejamento (pace, teste salvo, aviso de antiguidade)':'✗ resumo marcas '+txt().slice(0,300));
{ await ir('#/a/a1/ficha'); const ed=d.querySelector('.editor-marcas'); ed.querySelectorAll('input')[0].value='abc'; [...d.querySelectorAll('#app button')].find(b=>b.textContent==='Salvar marcas').click(); await z(200); console.log(d.body.textContent.includes('Confira o formato do tempo')?'✓ tempo inválido barrado':'✗ validação de tempo'); }
await perfil(4); await ir('#/eu/perfil'); console.log(d.querySelector('.editor-marcas')?'✓ atleta edita as marcas no perfil':'✗ editor no perfil do atleta'); ver('atleta perfil com marcas');
await perfil(1); await ir('#/a/a1/visao'); console.log(txt().includes('Marcas declaradas pelo atleta')?'✓ fisio vê as marcas':'✗ marcas no profissional');
console.log(txt().includes('No cadastro: 51:20')&&txt().includes('1:40 mais rápido')?'✓ evolução desde o cadastro':'✗ evolução marcas');
console.log(erros.length? '\nERROS:\n'+erros.join('\n') : '\nSem erros.');
// distâncias do catálogo preenchem km e altimetria
await perfil(0); await ir('#/a/a1/provas'); { const f = [...d.querySelectorAll('#app form')].find((x) => x.elements.distancia_km && x.elements.nome && !x.elements.nome.value);
  f.elements.nome.value = 'Paraty Brazil by UTMB'; f.elements.nome.dispatchEvent(new w.Event('change')); await z(50);
  const sel = [...f.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.textContent.includes('PTR 55')));
  if (!sel) console.log('✗ seletor de distância não apareceu'); else { sel.value = [...sel.options].find((o) => o.textContent.includes('PTR 55')).value; sel.dispatchEvent(new w.Event('change')); await z(20);
  console.log(f.elements.distancia_km.value === '53' && f.elements.altimetria_m.value === '3200' && f.textContent.includes('site oficial') ? '✓ distância do catálogo preenche km e altimetria' : '✗ preenchimento: ' + f.elements.distancia_km.value + '/' + f.elements.altimetria_m.value); } }
await ir('#/calendario/catalogo'); console.log(txt().includes('2 distâncias · 2 com altimetria') ? '✓ catálogo mostra distâncias com altimetria' : '✗ catálogo distâncias');
await perfil(4); await ir('#/eu/perfil'); await z(50); { const f = d.querySelector('#app form'); const sels = [...f.querySelectorAll('select')].filter((s) => !s.name);
  const s1 = sels.find((s) => [...s.options].some((o) => o.textContent.startsWith('Paraty'))); const ip = [...s1.options].find((o) => o.textContent.startsWith('Paraty')).value; s1.value = ip; s1.dispatchEvent(new w.Event('change')); await z(20);
  const s2 = sels.find((s) => s !== s1); const op = [...s2.options].find((o) => o.textContent.includes('PTR 55')); s2.value = op.value; s2.dispatchEvent(new w.Event('change')); await z(20);
  console.log(f.elements.provas_alvo.value.includes('Paraty Brazil by UTMB — PTR 55 · 53 km · 3200 m D+') ? '✓ atleta escolhe prova e distância (com altimetria) no perfil' : '✗ seletor atleta: ' + f.elements.provas_alvo.value); }
await perfil(0); await ir('#/coletivos'); console.log(txt().includes('12,5 km · 650 m D+') ? '✓ coletivo mostra km e altimetria' : '✗ km coletivo'); console.log(!txt().includes('Treino de subida · undefined') ? '✓ coletivo sem km não mostra lixo' : '✗ lixo');
await ir('#/ev/e1'); console.log(txt().includes('Percurso: 12,5 km · 650 m D+') ? '✓ página do coletivo com percurso' : '✗ percurso coletivo');
{ await ir('#/coletivos'); const f = d.querySelector('#app form'); console.log(f && f.elements.distancia_km && f.elements.altimetria_m && !f.elements.distancia_km.required ? '✓ formulário do coletivo com km e altimetria opcionais' : '✗ campos opcionais'); }
{ Object.defineProperty(w.navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', configurable: true }); await perfil(4); await ir('#/eu'); const t = d.body.textContent; // v0.19: o aviso fica acima da folha, fora do topo
  console.log(t.includes('Adicionar à Tela de Início') ? '✓ aviso de instalar no iPhone' : '✗ aviso instalar');
  const bt = [...d.querySelectorAll('.aviso-instalar button')].find((b) => b.textContent === 'Agora não'); bt?.click(); await ir('#/eu'); console.log(!d.querySelector('.aviso-instalar') ? '✓ "Agora não" esconde o aviso' : '✗ dispensar aviso'); }
// v0.14: mural, história, avisos
await perfil(0); await ir('#/a/a1/mural'); ver('admin mural'); console.log(txt().includes('Mural da equipe') && txt().includes('Joelho esquerdo respondeu bem') ? '✓ mural mostra recado da equipe' : '✗ mural');
{ const t = d.querySelector('#app textarea'); t.value = 'Recado de teste da admin'; [...d.querySelectorAll('#app button')].find((b) => b.textContent === 'Publicar no mural').click(); await z(300); console.log(txt().includes('Recado de teste da admin') ? '✓ admin publica recado' : '✗ publicar recado'); }
await ir('#/a/a1/historia'); ver('admin história'); console.log(txt().includes('Quebra no último terço') && txt().includes('Impacto emocional: Negativo') && txt().includes('Adicionar marco ou fase') ? '✓ história com marcos, impacto e formulário' : '✗ história admin');
await ir('#/avisos'); ver('admin avisos'); console.log(txt().includes('Novo recado no mural') ? '✓ tela de avisos' : '✗ avisos'); console.log(d.querySelector('#topo .sino') ? '✓ sino no topo da admin' : '✗ sino');
await perfil(1); await ir('#/a/a1/historia'); ver('fisio história'); console.log(txt().includes('Sua área') && !txt().includes('Adicionar marco') ? '✓ fisio lê história, destaque da área, sem editar' : '✗ história fisio');
await ir('#/a/a1/mural'); console.log(txt().includes('Recado de teste da admin') ? '✓ fisio vê o mural' : '✗ mural fisio'); console.log(!d.querySelector('#topo .sino') ? '✓ profissional sem sino (por enquanto)' : '✗ sino prof');
await perfil(4); await ir('#/eu'); console.log(!txt().includes('Mural da equipe') && !txt().includes('História no esporte') ? '✓ atleta não vê mural nem história' : '✗ atleta vê equipe');
// v0.15: pilares e evolução
await perfil(0); await ir('#/a/a1/evolucao'); ver('admin evolução'); console.log(txt().includes('Evolução do atleta') && d.querySelectorAll('#app svg.grafico').length >= 2 ? '✓ evolução com gráficos (' + d.querySelectorAll('#app svg.grafico').length + ')' : '✗ evolução: ' + d.querySelectorAll('#app svg.grafico').length);
console.log(txt().includes('Prova-alvo') || txt().includes('M01') ? '✓ linha da temporada' : '✗ linha da temporada');
console.log(d.querySelectorAll('.abas .ic-pilar').length >= 4 ? '✓ ícones dos pilares nas abas' : '✗ ícones nas abas');
await perfil(4); await ir('#/eu/evolucao'); ver('atleta evolução'); console.log(txt().includes('Minha evolução') ? '✓ atleta vê a própria evolução' : '✗ evolução atleta');
await perfil(1); await ir('#/a/a1/evolucao'); ver('fisio evolução');
await perfil(0); await ir('#/'); console.log(txt().includes('Precisa da sua atenção') && /dor \d|check-in|treinos feitos/.test(txt()) ? '✓ painel mostra sinais dos atletas na lista de atenção' : '✗ sinais no painel');
await ir('#/evolucao'); ver('admin evolução geral'); console.log(txt().includes('Evolução dos atletas') && txt().includes('Como ler os sinais') ? '✓ tela de evolução geral' : '✗ evolução geral');
await perfil(0); await ir('#/a/a1/provas'); console.log(d.querySelector('#app select[name="funcao"]') && txt().includes('Vivência') ? '✓ função da prova (com Vivência) no formulário' : '✗ função prova'); console.log(txt().includes('Alvo') ? '✓ chip de função na lista' : '✗ chip função');
