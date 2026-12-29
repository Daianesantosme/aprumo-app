// =====================================================================
// APRUMO ENDURANCE — app do ecossistema (MVP v0.1)
// =====================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

// ---------------------------------------------------------------------
// Constantes de negócio
// ---------------------------------------------------------------------
const AREAS = {
  planejamento: 'Planejamento',
  mentoria: 'Pilar Mental',
  perfil: 'Identificação de perfil',
  treino: 'Treino',
  fisio: 'Fisioterapia',
  nutri: 'Nutrição',
  sono: 'Sono e miofuncional',
  recuperacao: 'Recuperação',
};
const AREAS_DAIANE = ['planejamento', 'mentoria', 'perfil'];
const AREAS_EQUIPE = ['treino', 'fisio', 'nutri', 'sono', 'recuperacao'];
// Áreas acumuladas: cada pessoa pode responder por várias áreas (perfis.areas). "area" = a principal.
const areasDe = (p) => (p?.areas?.length ? p.areas : (p?.area ? [p.area] : []));
const minhasAreas = () => areasDe(S.perfil);
// Seletor de várias áreas (caixas de marcar). el.valor() devolve a lista na ordem marcada.
function seletorAreas(valor = [], permitidas = Object.keys(AREAS)) {
  const ordem = [...valor];
  const el = h('div', { class: 'areas-sel' }, permitidas.map((k) => {
    const cb = h('input', { type: 'checkbox', checked: valor.includes(k) });
    cb.addEventListener('change', () => { const i = ordem.indexOf(k); if (cb.checked && i < 0) ordem.push(k); if (!cb.checked && i >= 0) ordem.splice(i, 1); });
    return h('label', { class: 'check mini-check' }, cb, AREAS[k]);
  }));
  el.valor = () => ordem.filter((k) => permitidas.includes(k));
  return el;
}
function validaAreas(papel, areas) {
  if (papel === 'profissional' && !areas.length) return 'Marque pelo menos uma área para o profissional.';
  if (['atleta', 'pendente'].includes(papel) && areas.length) return 'Atleta não tem áreas. Desmarque as áreas.';
  return null;
}
const DIREITOS = { ...AREAS, coletivo: 'Treinos coletivos' };
const WHATS = '5521965919904';
const LINK_AGENDA = 'https://bookings.cloud.microsoft/book/AprumoEndurance@daianesantos.com.br/';
const linkWhats = (txt) => `https://wa.me/${WHATS}?text=${encodeURIComponent(txt)}`;

const CAMPOS_RELATORIO = {
  fisio: [
    ['queixa', 'Queixa / motivo do atendimento'],
    ['avaliacao', 'Avaliação'],
    ['lesoes', 'Histórico e lesões (atual ou pré-lesão)'],
    ['conduta', 'Conduta realizada'],
    ['restricoes', 'Restrições ou ajustes para o treino'],
    ['proximo', 'Próximo passo / retorno'],
  ],
  nutri: [
    ['avaliacao', 'Avaliação'],
    ['estrategia', 'Estratégia alimentar'],
    ['suplementacao', 'Suplementação'],
    ['prova', 'Estratégia de prova (hidratação, carboidrato)'],
    ['proximo', 'Próximo passo / retorno'],
  ],
  sono: [
    ['achados', 'Achados'],
    ['exame', 'Exame do sono / resultado'],
    ['conduta', 'Conduta'],
    ['impacto', 'Impacto esperado no treino e na recuperação'],
    ['proximo', 'Próximo passo / retorno'],
  ],
  treino: [
    ['fase', 'Fase / ciclo atual'],
    ['volume', 'Volume semanal e sessões-chave'],
    ['execucao', 'Como o atleta executou'],
    ['ajustes', 'Ajustes feitos ou necessários'],
    ['proximo', 'Próximo bloco'],
  ],
  recuperacao: [
    ['tecnica', 'Técnica aplicada (liberação, massagem…)'],
    ['regioes', 'Regiões trabalhadas'],
    ['percepcao', 'Percepção do atleta'],
    ['proximo', 'Próximo passo / retorno'],
  ],
  planejamento: [
    ['leitura', 'Leitura do momento da temporada'],
    ['ajustes', 'Ajustes no planejamento'],
    ['marcos', 'Próximos marcos'],
  ],
  mentoria: [
    ['leitura', 'Leitura do momento'],
    ['ajustes', 'Ajustes de direção'],
    ['proximo', 'Próximo passo'],
  ],
  perfil: [
    ['observacoes', 'Observações para o atleta'],
  ],
};

const PLANOS = { temporada: 'Planejamento de temporada', anual: 'Planejamento anual', continuo: 'Acompanhamento contínuo' };
const CONDICOES = { pago: 'Pago', probono: 'Pro bono', cortesia: 'Cortesia' };
const STATUS = { pre_cadastro: 'Convite enviado', em_analise: 'Aguardando aprovação', ativo: 'Ativo', pausado: 'Pausado', encerrado: 'Encerrado' };
const MODALIDADES = { asfalto: 'Asfalto', trail: 'Trail', ambos: 'Asfalto e trail' };
// Categoria CBAT (Norma 12, atualizada em 13/02/2025): idade que o atleta completa no ano da competição.
// Masters em faixas de 5 anos a partir de 35 (M35/F35…). Sub-16/18/20/23 pela menor faixa que contém a idade.
function categoriaCBAT(nascimento, sexo, ano = new Date().getFullYear()) {
  if (!nascimento) return null;
  const idade = ano - Number(String(nascimento).slice(0, 4));
  if (!(idade > 0)) return null;
  let cat;
  if (idade < 13) cat = 'Infantil';
  else if (idade <= 15) cat = 'Sub-16';
  else if (idade <= 17) cat = 'Sub-18';
  else if (idade <= 19) cat = 'Sub-20';
  else if (idade <= 22) cat = 'Sub-23';
  else if (idade <= 34) cat = 'Adulto';
  else cat = (sexo || '') + (Math.floor(idade / 5) * 5);
  if (idade <= 34 && sexo) cat += sexo === 'F' ? ' feminino' : ' masculino';
  return { cat, idade, ano };
}
function tempoCorrida(d) {
  if (!d) return null;
  const ini = new Date(String(d).slice(0, 7) + '-01T12:00:00'); const meses = Math.max(0, Math.round((Date.now() - ini) / (30.44 * 864e5)));
  const anos = Math.floor(meses / 12), m = meses % 12;
  const txt = anos ? `${anos} ano${anos > 1 ? 's' : ''}${m ? ` e ${m} ${m > 1 ? 'meses' : 'mês'}` : ''}` : `${m} ${m === 1 ? 'mês' : 'meses'}`;
  return `${txt} (desde ${ini.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })})`;
}
const textoCategoria = (a) => { const c = categoriaCBAT(a.nascimento, a.sexo); return c ? `${c.cat} (${c.idade} anos em ${c.ano})` : null; };

const TIPOS_DOC = { planilha: 'Planilha de treino', dieta: 'Dieta', exercicios: 'Exercícios', laudo: 'Laudo', exame: 'Exame', relatorio: 'Relatório', plano_prova: 'Plano de prova', diagnostico: 'Diagnóstico Estratégico de Performance', ficha_tecnica: 'Ficha Técnica', outro: 'Outro' };

const TEXTO_LGPD = `Autorizo a Aprumo Endurance a tratar os meus dados pessoais, inclusive dados de saúde, com a finalidade de planejar e acompanhar a minha preparação esportiva.

Os profissionais da minha equipe, e os profissionais que eu mesmo indicar como parceiros, recebem apenas as informações necessárias para o meu atendimento. Os dados não são vendidos nem cedidos a terceiros fora do ecossistema.

Posso pedir acesso, correção ou exclusão dos meus dados a qualquer momento pelo WhatsApp (21) 96591-9904.`;

// ---------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------
const S = { session: null, perfil: null, atleta: null };
const $app = document.getElementById('app');
const $topo = document.getElementById('topo');
const CASCA_SALVA = 'aprumo_casca';
let cascaSalva = null;
try {
  const c = JSON.parse(localStorage.getItem(CASCA_SALVA) || 'null');
  if (c?.html) { cascaSalva = c; $topo.innerHTML = c.html; document.body.classList.add(...c.classes); }
} catch { /* sem armazenamento: abre sem a barra até o login responder */ }

// ---------------------------------------------------------------------
// Utilidades de DOM (todo texto entra como texto, nunca como HTML)
// ---------------------------------------------------------------------
// Campos de texto crescem com o conteúdo: nada rola por baixo do rótulo flutuante
function cresceTexto(t) {
  if (!t || t.tagName !== 'TEXTAREA' || !t.isConnected || t.hidden || t.offsetParent === null) return;
  t.style.height = 'auto';
  t.style.height = Math.ceil(t.scrollHeight + (t.offsetHeight - t.clientHeight)) + 'px';
}
document.addEventListener('input', (e) => cresceTexto(e.target));
new MutationObserver((ms) => {
  const ts = new Set();
  for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.tagName === 'TEXTAREA') ts.add(n); else n.querySelectorAll?.('textarea').forEach((t) => ts.add(t)); }
  if (ts.size) requestAnimationFrame(() => ts.forEach((t) => { cresceTexto(t); _visTA?.observe(t); }));
}).observe(document.documentElement, { childList: true, subtree: true });
// campo que estava escondido (aba, detalhe fechado) se ajusta quando aparece
const _visTA = window.IntersectionObserver ? new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && cresceTexto(e.target))) : null;
document.addEventListener('focusin', (e) => cresceTexto(e.target));
addEventListener('resize', () => document.querySelectorAll('textarea').forEach(cresceTexto));
// quem preenche um campo por código (copiar semana, catálogo) também faz ele crescer
const _valorTA = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
Object.defineProperty(HTMLTextAreaElement.prototype, 'value', { configurable: true, get() { return _valorTA.get.call(this); }, set(v) { _valorTA.set.call(this, v); requestAnimationFrame(() => cresceTexto(this)); } });

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  let valor;
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') valor = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  if (valor !== undefined) el.value = valor;
  return el;
}
// o esqueleto fica até entrar conteúdo de verdade: algumas telas limpam a área e só depois buscam o resto
const skDe = (el) => (el.firstElementChild?.classList.contains('sk') ? el.firstElementChild : null);
const limpa = (el) => { const sk = skDe(el); el.replaceChildren(...(sk ? [sk] : [])); return el; };
// append que ignora null/false/undefined (evita "undefined" na tela)
function poe(el, ...kids) {
  const nos = kids.flat(Infinity).filter((k) => k != null && k !== false), sk = skDe(el);
  el.append(...nos);
  const pronto = sk && nos.some((k) => k !== sk && (!k.nodeType || k.textContent.trim() || k.querySelector?.('input, img, svg')));
  // se o esqueleto chegou a aparecer, o conteúdo entra direto no lugar dele, sem a animação de entrada
  if (pronto) { sk.remove(); $app.classList.toggle('sem-entra', performance.now() - sk._t > 160); }
  return el;
}

// ---------------------------------------------------------------------
// Esqueleto: o desenho da tela enquanto os dados não chegam (nada de página em branco)
// ---------------------------------------------------------------------
// Cada tela tem o seu desenho, na mesma ordem e com as mesmas medidas da tela pronta. O que já se sabe
// (título, abas, dias da semana) aparece de verdade; só o que vem do banco vira barra.
// Quem desenha a tela limpa a área antes, e o esqueleto sai junto.
const px = (v) => (typeof v === 'number' ? v + 'px' : v);
const skB = (larg, alt, cls = '') => h('i', { class: 'sk-b ' + cls, style: `width:${px(larg)};height:${px(alt)}` });
const skP = (larg, alt = 48) => skB(larg, alt, 'pil');   // botão
const skT = (larg, linha = 21, barra = 12) => h('i', { class: 'sk-t', style: `height:${linha}px;--w:${px(larg)};--b:${barra}px` });   // uma linha de texto
const skH = (larg, abaixo = 16) => h('div', { style: `margin-bottom:${abaixo}px` }, skT(larg, 22, 14));   // título de seção
const skD = (...f) => h('div', { class: 'sk-pilha' }, f);
const skV = (n) => h('div', { style: `height:${n}px` });
const skX = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const skFio = () => h('div', { class: 'sk-fio' });
const skDia = () => h('div', { class: 'sk-dia' }, skT(24, 24, 18), skT(20, 16, 8));   // número do dia e mês
const skBloco = (...f) => h('div', { class: 'sk-bloco' }, f);
const skCab = (textos, ...botoes) => h('div', { class: 'sk-cab' }, skD(textos), botoes.length > 0 && h('div', { class: 'sk-bts' }, botoes));   // título à esquerda, botões à direita
const skSem = (textos, ...botoes) => h('div', { class: 'sk-cab sem' }, skD(textos), h('div', { class: 'sk-bts' }, botoes));   // semana: no celular os botões descem
const skItem = (icone, textos, ...fim) => h('div', { class: 'sk-linha' }, icone, h('div', { class: 'sk-txt' }, textos), fim);
const VAR = ['34%', '46%', '28%', '40%'], VAR2 = ['62%', '48%', '56%', '70%'];
const skTx = (i) => [skT(VAR[i % 4], 22), skT(VAR2[i % 4], 21, 10)];
const skPessoas = (n, fim) => skX(n, (i) => skItem(skB(36, 36, 'pil'), skTx(i), fim && fim(i)));
const skDias = (n, fim) => skX(n, (i) => skItem(skDia(), skTx(i), fim && fim(i)));
const skTiles = (n, cls = '', extra = null) => h('div', { class: 'tiles ' + cls }, skX(n, () => h('div', { class: 'tile' }, skT('56%', 20, 10), skV(12), skT(56, 32, 24), extra && extra())));
const skNota = () => h('div', { style: 'margin-top:12px' }, skT('44%', 18, 10));
const skAviso = () => h('div', { class: 'sk-bloco baixo' }, skT('52%', 21));   // faixa de comentário
const skColunas = (a, b) => h('div', { class: 'colunas', style: 'margin-top:40px' }, h('div', { class: 'col-principal' }, a), h('aside', null, b));
const skTabela = (cols, n, cel, alt = 61) => h('div', { class: 'sk-tab', style: `--alt:${alt}px;--cols:${cols.map((c) => c + 'fr').join(' ')}` },
  h('div', { class: 'sk-tr topo' }, cols.map(() => skT('44%', 20, 10))),
  skX(n, (i) => h('div', { class: 'sk-tr' }, cols.map((_, c) => (c ? skT(['60%', '48%', '66%'][(i + c) % 3], 21) : cel ? h('div', { class: 'sk-quem' }, cel(i), skT(VAR2[i % 4], 21)) : skT(VAR2[i % 4], 21))))));
const skAv = () => skB(36, 36, 'pil');
const skCampos = (n, alt = 48, usados = n) => h('div', { class: 'sk-campos', style: `--n:${n}` }, skX(usados, () => skB('100%', alt, 'campo')));
const skTexto = (...l) => skD(l.map((w) => skT(w, 24)));
const skGrafico = (barras) => h('div', { class: 'sk-graf' }, barras && h('div', { class: 'sk-barras' }, barras.map((a) => skB('100%', a + '%'))));
const skMarca = () => skP(240, 48);   // "Deslize para marcar"
const skNotas = (alt, n = 2) => h('div', { class: 'brief-grade' }, skX(n, () => h('div', { class: 'sk-bloco baixo', style: `min-height:${alt}px` }, skT('28%', 18, 10), skT('72%', 22))));
const skAtleta = () => S.perfil?.papel === 'atleta';
const skRels = (n) => skX(n, (i) => h('div', { class: 'sk-linha alto' }, skDia(), h('div', { class: 'sk-txt' }, skT('30%', 21), skT(VAR2[i % 4], 24), skT('18%', 21, 10), skT('24%', 21, 10), skV(4), skT(88, 20, 10))));
const skDocs = () => skTabela([4, 2, 1.2, 1.4, 1], 4, () => skB(36, 36));
const skEvolucao = () => [skTiles(4), h('div', { class: 'graficos' },
  h('section', null, skCab([skT(130, 22, 14), skT(200, 20, 10)], skP(104)), skGrafico()),
  h('section', null, skCab([skT(110, 22, 14), skT(170, 20, 10)]), skGrafico([18, 34, 26, 52, 40, 68, 46, 80]))), skV(24), skAviso()];
const skTreinoHoje = () => skBloco(h('div', { class: 'sk-linha solta' }, skDia(), h('div', { class: 'sk-txt' }, skT('18%', 22), skT('74%', 22), skT('12%', 20, 10), skV(4), skT('40%', 22)), h('div', { class: 'sk-duplo' }, skMarca(), h('div', { class: 'sk-bts' }, skP(116, 36), skP(116, 36)))));

const SK_DESENHO = {
  lista: () => [skH(180), skPessoas(6)],
  // atleta
  inicio: () => [
    skBloco(skH(110, 12), skT('16%', 28, 14), skT('66%', 22), skT('10%', 20, 10), skV(16), h('div', { class: 'sk-bts' }, skP(134, 36), skP(116, 36)), skV(16), skT('24%', 21)),
    skV(20), h('div', { class: 'sk-bloco sk-chamada' }, skD(skT(190, 22), skT(320, 20, 10)), skP(176)), skV(20), skTiles(3, 'tiles-inicio'),
    skColunas([skH(180), skDias(4, () => skP(96, 36))], [skH(130), skX(3, () => skItem(skB(40, 40), [skT('72%', 22), skT('52%', 20, 10)]))])],
  evolucao: () => [!skAtleta() && skH(260), skEvolucao()],
  treino: () => [skAtleta() && [skT('64%', 22), skV(14)], skSem([skT(230, 24, 14), skT(300, 21, 10)], skP(96), !skAtleta() && skP(167)), skAviso(), skV(24), skT(40, 21), skV(12), skTreinoHoje(), skV(24), skT(130, 21), skDias(3, () => (skAtleta() ? skMarca() : skT(96)))],
  plano: () => (skAtleta() ? [skH(150), h('div', { class: 'sk-regua' }, skX(5, () => skB(32, 32))), h('div', { class: 'tr-lista' }, skX(5, () => skBloco(skT('52%', 18, 10), skT('80%', 24), skT('88%', 20, 10)))),
    skFio(), skCab([skT(130, 22, 14)], skT(170, 22)), skBloco(skCab([skT(180, 22)], skT(120, 20, 10)), skB('100%', 4, 'pil')), skV(24), skH(100), skTexto('54%'), skFio(), skH(170), skTexto('88%', '72%')]
    : [skP(96), skV(26), skH(290), skTabela([3, 1.2, 1.2, 4], 3), skV(24), skH(60), skTabela([3, 1.2, 1.2, 1.6, 1.6, 1.6], 1)]),
  provas: () => [skAtleta() ? [h('div', { class: 'sk-bloco sk-chamada' }, skD(skT(280, 20, 10), skV(8), skT(110, 32, 24), skV(8), skT(340, 20, 10)), skB(72, 72)), skV(40), skCab([skT(94, 22, 14)], skP(96))] : skCab([skT(130, 22, 14), skT(190, 21, 10)], skP(96), skP(172)),
    skX(4, (i) => h('div', { class: 'sk-linha sk-prova' }, skB(56, 56), h('div', { class: 'sk-txt' }, skTx(i)), h('div', { class: 'sk-txt some' }, skT('40%', 20), skT('82%', 20, 10), skT('60%', 20, 10)), skT(96, 21)))],
  calendario: () => skCalendario(),
  checkin: () => h('div', { class: 'colunas' }, h('div', { class: 'col-principal' }, skT('54%', 22), skV(20),
    h('div', { class: 'sk-tres' }, skX(3, () => skD(skT(70, 22), skT(130, 18, 10), skV(8), h('div', { class: 'sk-bts' }, skX(4, () => skB(36, 36, 'pil')))))), skV(28),
    [10, 11].map((n) => [skT(130, 22), skT(180, 18, 10), skV(8), h('div', { class: 'sk-bts rola' }, skX(n, () => skB(36, 36, 'pil'))), skV(28)]), skB('100%', 106, 'campo'), skV(28), skP(154)),
    h('aside', null, skH(90, 32), skX(2, () => h('div', { class: 'sk-linha' }, h('div', { class: 'sk-txt' }, skT(56, 22), skT('74%', 18, 10), skT('46%', 22), skT('92%', 20, 10), skT('60%', 20, 10)))))),
  alimentacao: () => [skSem([skT(250, 24, 14), skT(420, 20, 10), h('div', { class: 'so-pc' }, skV(8), skP(126, 36))], skP(216), skB(96, 48, 'pil so-cel'), skP(96)), h('div', { class: 'presc-semana' }, skX(7, () => skB('100%', 52))), skV(24), skH(130, 8),
    skX(4, (i) => skItem(h('div', { class: 'sk-hora' }, skT(44, 24, 16)), skTx(i), skAtleta() ? skMarca() : skT(96)))],
  exercicios: () => [skSem([skT(250, 24, 14), skT(440, 20, 10)], skP(216), skP(96)), skAviso(), skV(8), skDias(7, () => (skAtleta() ? skMarca() : skT(96)))],
  coletivos: () => skX(3, (i) => h('div', { class: 'sk-linha folga' }, h('div', { class: 'sk-txt' }, skT('26%', 22), skT('38%', 21, 10), skT('20%', 22), skT('16%', 20, 10)), skP(183))),
  avaliacao: () => [skP(96), skV(26), skCab([skT(120, 22, 14), skT(200, 21, 10)], skP(262)), h('div', { class: 'evo-grade' }, skX(6, () => h('div', { class: 'evo-tile' }, skT('60%', 18, 10), skT('50%', 32, 20), skT('78%', 18, 10)))), skGrafico([72, 66]), skV(16), skT('90%', 18, 10), skFio(), skCab([skT(220, 22, 14), skT(200, 20, 10)]), skAviso()],
  relatorios: () => [skCab([skT(100, 22, 14)], skP(96), skP(169)), skRels(3)],
  documentos: () => [skAtleta() ? null : skCab([skT(120, 22, 14)], skP(195)), skDocs()],
  seuperfil: () => h('div', { class: 'sk-leitura' }, skTexto('96%', '100%', '30%'), skV(24), h('div', { class: 'brief-grade' }, [0, 1].map(() => skD(skX(4, (i) => skT(VAR2[i], 26))))), skFio(), skX(2, (k) => [skH(k ? 190 : 150), skTexto('100%', '96%', '88%', '100%', '62%'), skFio()])),
  perfil: () => (skAtleta() ? [h('div', { class: 'sk-linha solta' }, skB(80, 80, 'pil'), h('div', { class: 'sk-txt' }, skT(100, 22), skT(410, 22, 10), skP(124, 36))), skFio(), skH(110), skT('74%', 22), skV(14), skP(156), skFio(), skH(90), skT('80%', 22), skV(20), skCampos(4), skV(28), skCampos(3), skV(28), skCampos(1), skV(28), skCampos(2)]
    : [skH(250), skT('26%', 22), skV(8), skT('22%', 20, 10), skT('14%', 20, 10), skV(12), skT('30%', 22), skFio(), skH(180), skT('56%', 22), skT('36%', 22), skT('30%', 22), skV(20), h('div', { class: 'sk-bts' }, skP(224, 36), skP(156, 36)), skFio(), skH(230), skTexto('98%', '46%')]),
  questionarios: () => h('div', { class: 'sk-perguntas' }, skT(38, 20), skV(16), h('div', { class: 'cabeca', style: 'margin-bottom:12px' }, h('h1', null, 'Questionários de perfil')), skTexto('98%', '38%'), skV(24), h('div', { class: 'brief-grade' }, skB('100%', 48), skB('100%', 48)), skV(32), skTexto('100%', '18%'), skV(20), skT(90, 18, 10), skT(400, 24, 14), skV(12), h('div', { class: 'sk-opcoes' }, skX(9, () => skB('100%', 48, 'campo')))),
  // ficha do atleta (equipe)
  visao: () => (S.perfil?.papel === 'admin' ? h('div', { class: 'colunas visao' },
    h('div', { class: 'col-principal' }, skCab([skT(120, 22, 14)], skT(150, 22)), skX(5, () => h('div', { class: 'sk-escala' }, skT('70%', 22), skB('100%', 4, 'pil'), skT(28, 22))), skV(12), skAviso(), skV(12), skT('34%', 18, 10), skFio(), skH(160), skDias(3)),
    h('aside', null, skH(130), skB('100%', 4, 'pil'), skV(10), skT('48%', 20, 10), skFio(), skH(120), skX(5, () => skItem(skB(40, 40), [skT('72%', 22), skT('50%', 20, 10)]))))
    : [skBloco(skT(110, 21), skT('94%', 21), skT('36%', 21), skV(14), skP(174, 36)), skV(32), skT(110, 22, 14), skT(224, 21, 10), skV(10), skP(181, 33), skV(10), skAviso(), skV(12), skNotas(69), skFio(), skH(260), skT('40%', 22), skV(12), skB('100%', 85, 'campo')]),
  checkins: () => [skCab([skT(250, 22, 14)], skT(80)), skTabela([1.4, 1, 1, 1.2, 1, 1, 8], 4)],
  ficha: () => [skCab([skT(120, 22, 14)], skT(220, 20, 10)), h('div', { class: 'sk-bloco', style: 'padding:14px 20px' }, skT(110, 20, 10), skT('52%', 24)), skV(28), skH(130), skCampos(3), skV(76), skCampos(3, 48, 1), skFio(), skH(150, 4), skT(250, 20, 10), skV(16), skCampos(3), skV(28), skCampos(3)],
  fisio_aval: () => [skCab([skT(200, 22, 14)], skP(168)), skT(220, 22, 14), skT(224, 21, 10), skV(10), skP(181, 33), skV(10), skAviso(), skV(12), skNotas(69), skV(24), skNotas(69, 5)],
  recuperacao: () => [skCab([skT(110, 22, 14), skT(270, 21, 10)], skP(177)), skDias(4, () => skP(132, 28))],
  servicos: () => [skH(200), h('div', { class: 'sk-bts quebra' }, [92, 134, 56, 90, 118].map((w) => skP(w, 28))), skV(10), skT('88%', 22), skFio(), skH(140), skCampos(4), skV(24), skP(114), skFio(), skH(80), skTabela([3, 4, 2.4, 1.6, 1.2], 3)],
  equipe: () => [skCab([skT(320, 22)], skT(420, 20, 10)), skX(3, () => [skFio(), skCab([skT(340, 24)], skP(86, 36)), h('div', { class: 'sk-bts quebra' }, skB(258, 48, 'campo'), skB(258, 48, 'campo'), skP(92))])],
  mural: () => [skCab([skT(130, 22, 14)], skT(56, 20, 10)), skB('100%', 106, 'campo'), skV(20), skP(167), skFio(), skCab([skT(120, 22, 14)], skT(80, 20, 10)), skX(4, (i) => skItem(skB(36, 36), skTx(i), skT(80, 20, 10)))],
  historia: () => [skH(150), skTexto('94%', '66%'), skV(12), skB('100%', 150, 'campo'), skV(28), skB('100%', 106, 'campo'), skV(28), skP(145), skFio(), skH(50), skTexto('60%', '48%')],
  briefings: () => [skT(140, 22, 14), skT(390, 21, 10), skT(200, 21, 10), skV(12), h('div', { style: 'max-width:640px' }, skB('100%', 72, 'campo')), skFio(), skH(160), skTexto('98%', '12%'), skV(12), skB('100%', 104, 'campo'), skV(12), skT('30%', 18, 10), skV(20), skB('100%', 104, 'campo')],
  laudos: () => [skCab([skT(120, 22, 14)], skP(174)), skT(50, 22, 14), skT(300, 20, 10), skV(12), skNotas(115), skV(20), skT('40%', 22), skV(12), h('div', { class: 'evo-grade' }, skX(4, () => h('div', { class: 'evo-tile' }, skT('70%', 18, 10), skT('50%', 32, 20), skT('60%', 18, 10)))), h('div', { class: 'brief-grade tres' }, skX(3, () => skB('100%', 140, 'campo')))],
  // telas da equipe
  painel: () => [skTiles(4), skNota(), skColunas([skH(180), skPessoas(6, (i) => (i ? skT(60) : skP(80, 36)))], [skCab([skT(72, 22, 14)], skT(66)), skDias(5)])],
  parceiro: () => [skTiles(4), skNota(), skColunas([skH(110), skPessoas(3, () => skP(126, 36))], [skH(130), skDias(5, () => skB(40, 40))])],
  meus: () => [skTiles(5, 'tiles5'), skV(24), skH(130), skTabela([6, 1.2, 1, 0.8, 1.5], 2, skAv, 88), skV(32), skH(170), skTabela([5, 1.2, 1.2, 1, 0.8, 1.5], 4, skAv, 88)],
  geral: () => [skTiles(4), skNota(), skV(32), skTabela([6, 1, 1, 0.7, 0.8, 2], 5, skAv, 84)],
  atletas: () => [h('div', { class: 'filtros' }, skB(360, 44, 'campo'), skP(416)), skTabela([2.4, 2.6, 1.3, 1.5, 2.8], 7, skAv)],
  eventos: () => [h('div', { class: 'sk-bloco sk-chamada inicio' }, skB(72, 76), skD(skT(160, 20, 10), skT(250, 35, 22), skT(220, 21, 10), skT(120, 20, 10)), skT(96)), skV(42), skH(60), skX(1, () => skItem(skB(52, 56), [skT('26%', 22), skT('34%', 21, 10), skT('30%', 21, 10)], h('div', { class: 'so-pc' }, skT(120)))), skFio(), skH(90), skX(3, (i) => skItem(skB(52, 56), skTx(i), skT(80)))],
  evento: () => [skTiles(4, '', () => skT('40%', 18, 10)), skColunas([skCab([skT(70, 22, 14)], skT(88, 20, 10)), skPessoas(4, () => skP(176, 40))], [skH(60), h('div', { class: 'sk-linha solta' }, skB(36, 36, 'pil'), skT(120)), skFio(), skH(50), skT('56%', 22), skFio(), skH(90), skTexto('96%', '60%')])],
  produtos: () => [skH(70), h('div', { class: 'prod-grade pacote' }, skX(2, () => skProduto(3))), skFio(), skH(60), h('div', { class: 'prod-grade avulso' }, skX(3, () => skProduto(1)))],
  pessoas: () => [skH(280), skPessoas(1, () => skP(138, 36)), skFio(), skH(150), skPessoas(6, () => skB(20, 20))],
  avisos: () => [skT('60%', 22), skV(12), skX(5, (i) => [h('div', { class: 'sk-bloco baixo' }, skCab([skT(260, 22)], skT(104, 20, 10)), skT(VAR2[i % 4], 21, 10)), skV(8)])],
  catalogo: () => [h('div', { class: 'filtros' }, skP(310)), skX(6, (i) => skItem(skB(48, 48), skTx(i), skT(64, 20, 10), skB(20, 20)))],
  parc: () => skColunas([skH(150), skB('100%', 82, 'campo'), skV(36), skH(140, 8), skT(120, 20, 10), skV(4), skB(520, 56, 'campo'), skV(20), skB('100%', 128, 'campo'), skV(32), skB('100%', 48, 'campo'), skV(24), skP(174)], [skH(120), skDias(5, () => skB(40, 40))]),
};
const skProduto = (linhas) => h('div', { class: 'sk-bloco', style: `min-height:${linhas > 1 ? 245 : 190}px` }, skT('38%', 24, 14), skV(12), skT('72%', 22), skV(20), skT(44, 18, 10), skV(6), skX(linhas, (i) => h('div', { class: 'sk-bts', style: 'margin-bottom:6px' }, [88, 72, 110].slice(0, linhas > 1 ? 3 - (i % 2) : 1).map((w) => skP(w, 26)))));
function skCalendario() {
  const d0 = segunda(hoje().slice(0, 8) + '01');
  return [h('div', { class: 'sk-legenda' }, skT(92, 21, 10), skT(104, 21, 10), skT(80, 21, 10)), h('div', { class: 'cal' }, h('div', { class: 'cal-sem' }, ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => h('span', null, d))),
    skX(6, (s) => h('div', { class: 'sk-semana' }, skX(7, (k) => { const d = somaDias(d0, s * 7 + k); return h('div', { class: 'cal-dia' + (d.slice(0, 7) !== hoje().slice(0, 7) ? ' fora' : '') }, h('span', { class: 'cal-num' }, String(+d.slice(8))), (s * 7 + k) % 5 === 2 && skB('88%', 20)); }))))];
}

// Cabeçalho das telas inteiras: título de verdade quando ele já é conhecido
const skCabeca = (titulo, { linha, sub, caminho, quadro, avatar, botoes = [] } = {}) => [
  caminho && h('nav', { class: 'crumbs' }, h('a', { href: caminho[1], class: 'acao' }, caminho[0]), h('span', null, '/'), skT(120, 20)),
  h('div', { class: 'cabeca' }, avatar && skB(44, 44, 'pil'), h('div', { class: 'sk-tit' }, linha && h('div', { class: 'mudo eyebrow' }, typeof linha === 'string' ? linha : skT(linha, 21, 10)), quadro ? h('div', { class: 'linha', style: 'gap:20px;flex-wrap:nowrap' }, skB(72, 76), h('h1', null, skB(300, 32))) : h('h1', null, titulo || skB(250, 32)), sub && h('p', { class: 'mudo', style: 'margin:8px 0 0' }, skT(sub, 22, 10), sub > 400 && h('span', { class: 'so-cel' }, skT('92%', 22, 10), skT('40%', 22, 10)))),
    botoes.length > 0 && h('div', { class: 'linha cabeca-acoes' }, botoes.map((w) => skP(w))))];
const skMes = () => MESES[+hoje().slice(5, 7) - 1].replace(/^./, (c) => c.toUpperCase()) + ' ' + hoje().slice(0, 4);
const skOla = () => (S.perfil?.nome ? `${saudacao()}, ${S.perfil.nome.split(' ')[0]}` : null);

function esqueleto(tipo, topo) {
  // trocando um esqueleto por outro: já aparece aceso, sem piscar
  const antes = $app.querySelector('.sk');
  const sk = h('div', { class: 'sk' + (antes ? ' seguido' : '') }, h('span', { class: 'sk-aviso', role: 'status' }, 'Carregando…'), topo,
    h('div', { class: 'sk-corpo', 'aria-hidden': 'true' }, h('div', { class: 'sk-pulsa' }, (SK_DESENHO[tipo] || SK_DESENHO.lista)())));
  sk._t = antes?._t || performance.now();
  return sk;
}
// Telas que só se desenham depois de buscar os dados: o esqueleto entra na hora do clique.
function esqueletoDaRota(papel) {
  const [r0, r1, r2] = rota();
  if (r0 === 'conta') return;
  const mostra = (tipo, topo) => { const sk = esqueleto(tipo, topo); $app.replaceChildren(sk); };
  if (papel === 'parceiro') return r0 === 'a' && r1 ? mostra('parc', skCabeca(null, { caminho: ['Meus atletas', '#/'], sub: 220, avatar: true })) : mostra('parceiro', skCabeca(skOla(), { linha: dataLonga() }));
  if (r0 === 'a' && r1) {
    const aba = r2 || 'visao', area = S.ultimaFicha === r1 && $app.querySelector(':scope > .entra-filhos');
    const adm = papel === 'admin';
    const barra = () => (adm ? abasComMais(ABAS_FICHA, ABAS_FICHA_MAIS, aba, `#/a/${r1}`) : S.perfil && abas(abasProfissional(), aba, `#/a/${r1}`));
    if (area) {   // mesma ficha: o cabeçalho fica, a aba clicada já acende e só o conteúdo carrega
      const sk = esqueleto(aba), b = barra(), atual = $app.querySelector(':scope > .abas-linha, :scope > .abas');
      if (b && atual) { b.classList.add('sem-entrada'); atual.replaceWith(b); }
      area.replaceChildren(sk); return;
    }
    return mostra(aba, [skCabeca(null, { caminho: adm ? ['Atletas', '#/atletas'] : ['Meus atletas', '#/'], botoes: adm ? [167] : [] }), adm && h('div', { style: 'margin:-24px 0 32px' }, skT(340, 21, 10)),
      barra()]);
  }
  if (papel === 'atleta') return r1 === 'questionarios' ? mostra('questionarios') : r1 === 'calendario' ? mostra('calendario', skCabeca(skMes(), { botoes: [157, 211] })) : mostra(r1 || 'inicio', skCabeca(null, { linha: 180 }));
  if (r0 === 'calendario') return r1 === 'catalogo' ? mostra('catalogo', skCabeca('Catálogo de provas', { linha: 140, caminho: ['Calendário', '#/calendario'], botoes: [179] })) : mostra('calendario', skCabeca(skMes(), { botoes: [157, 173] }));
  if (r0 === 'coletivos') return mostra('eventos', skCabeca('Treinos coletivos', { linha: 160, botoes: papel === 'admin' ? [165] : [] }));
  if (r0 === 'ev') return mostra('evento', [skCabeca(null, { caminho: ['Coletivos', '#/coletivos'], quadro: true }), h('div', { style: 'margin:-24px 0 32px' }, skT(250, 21, 10))]);
  if (r0 === 'avisos') return mostra('avisos', skCabeca('Avisos', { botoes: [174] }));
  if (papel !== 'admin') return mostra('meus', skCabeca('Meus atletas', { linha: 60, sub: 560 }));
  if (r0 === 'atletas') return mostra('atletas', skCabeca('Atletas', { linha: 120, botoes: [175] }));
  if (r0 === 'evolucao') return mostra('geral', skCabeca('Evolução dos atletas', { linha: 'Últimas 4 semanas', sub: 620 }));
  if (r0 === 'produtos') return mostra('produtos', skCabeca('Produtos', { linha: 140, botoes: [164] }));
  if (r0 === 'equipe') return mostra('pessoas', skCabeca('Equipe', { linha: 200, botoes: [133] }));
  return mostra('painel', skCabeca(skOla(), { linha: dataLonga(), botoes: [175] }));
}

function toast(msg, erro = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'on' + (erro ? ' erro' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.className = ''), erro ? 6000 : 2800);
}

async function q(promessa) {
  const { data, error } = await promessa;
  if (error) { toast(traduzErro(error.message), true); throw error; }
  return data;
}
function traduzErro(m = '') {
  if (/row-level security/i.test(m)) return 'Sem permissão para esta ação.';
  if (/duplicate key/i.test(m)) return 'Já existe um registro com esses dados.';
  if (/rate limit/i.test(m)) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  if (/invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos. Ainda não criou uma senha? Entre com o código por e-mail.';
  if (/token has expired|otp.*(expired|invalid)|invalid.*(otp|token)/i.test(m)) return 'Código inválido ou vencido. Peça um novo.';
  if (/password should be at least/i.test(m)) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (/should be different from the old/i.test(m)) return 'A nova senha precisa ser diferente da atual.';
  if (/weak|pwned|leaked/i.test(m)) return 'Essa senha é fraca ou já apareceu em vazamentos. Escolha outra.';
  if (/reauthenticat/i.test(m)) return 'Por segurança, saia e entre de novo com o código por e-mail antes de mudar a senha.';
  if (/email not confirmed/i.test(m)) return 'Seu e-mail ainda não foi confirmado. Entre com o código por e-mail.';
  if (/not authorized|not_authorized/i.test(m)) return 'O envio do link de acesso ainda não está liberado para este e-mail. Avise a Daiane pelo WhatsApp (21) 96591-9904.';
  return m;
}

const fmtData = (d) => (d ? new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR') : '—');
const fmtDataHora = (d) => (d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
// Data local (fuso do aparelho), não UTC: depois das 21h no Brasil o UTC já é o dia seguinte.
const hoje = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
// Função da prova na temporada (macro e micro)
const FUNCOES = { alvo: 'Alvo', preparatoria: 'Preparatória', treino: 'Prova-treino', recuperacao: 'Recuperação', vivencia: 'Vivência' };
const FUNCAO_DESC = { alvo: 'a macro da temporada', preparatoria: 'degrau rumo à macro, com desempenho real', treino: 'testar estratégia, ritmo, nutrição ou equipamento', recuperacao: 'depois da macro, controlada, sem buscar pico', vivencia: 'prova leve, para viver e curtir, sem meta' };
const funcaoDe = (p) => p.funcao || ({ A: 'alvo', B: 'preparatoria', C: 'treino' })[p.prioridade] || null;
// Uma macro por temporada: avisa (não bloqueia) quando já existe outra prova-alvo no mesmo ano.
async function confirmaMacro(atletaId, v, idAtual) {
  if (v.funcao !== 'alvo' || !v.data) return true;
  const ano = v.data.slice(0, 4);
  const outras = (await q(sb.from('provas').select('id,nome,data,funcao,prioridade').eq('atleta_id', atletaId))).filter((x) => x.id !== idAtual && funcaoDe(x) === 'alvo' && (x.data || '').startsWith(ano));
  return !outras.length || await confirma(`Já existe prova-alvo em ${ano}: ${outras.map((x) => x.nome).join(', ')}. Duas macros na mesma temporada pedem um intervalo de recuperação bem definido entre elas.`, { titulo: 'Já existe uma prova-alvo nesta temporada', ok: 'Salvar mesmo assim', perigo: false });
}
const chipFuncao = (p) => { const f = funcaoDe(p); return f ? h('span', { class: 'chip funcao-' + f, title: FUNCAO_DESC[f] }, FUNCOES[f]) : null; };

// ---- Pilares do método (ícones do manual de marca v1.0): Corpo, Mente, Direção, Conexão
const PILARES = {
  corpo: { nome: 'Corpo', desc: 'treino, fisio, nutrição, sono', svg: '<rect x="14" y="4" width="12" height="26" rx="6" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="20" cy="35" r="3" fill="#A17936"/>' },
  mente: { nome: 'Mente', desc: 'consciência, decisão', svg: '<circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="20" cy="20" r="4" fill="#A17936"/>' },
  direcao: { nome: 'Direção', desc: 'estratégia, temporada', svg: '<path d="M20 30 L20 6 M12 14 L20 6 L28 14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="36" r="3" fill="#A17936"/>' },
  conexao: { nome: 'Conexão', desc: 'profissionais, comunidade', svg: '<path d="M20 8 L8 30 L32 30 Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><circle cx="20" cy="8" r="4" fill="#A17936"/><circle cx="8" cy="30" r="3.5" fill="#2C7351"/><circle cx="32" cy="30" r="3.5" fill="#2C7351"/>' },
};
const AREA_PILAR = { treino: 'corpo', fisio: 'corpo', nutri: 'corpo', sono: 'corpo', recuperacao: 'corpo', mentoria: 'mente', perfil: 'mente', planejamento: 'direcao' };
const ABA_PILAR = { plano: 'direcao', provas: 'direcao', briefings: 'direcao', treino: 'corpo', avaliacao: 'corpo', checkin: 'corpo', checkins: 'corpo', perfil: 'mente', historia: 'mente', relatorios: 'mente', mural: 'conexao', equipe: 'conexao', coletivos: 'conexao', evolucao: 'direcao' };
function iconePilar(p, tam = 16) {
  if (!PILARES[p]) return null;
  const el = h('span', { class: 'ic-pilar', title: `Pilar ${PILARES[p].nome}`, 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="0 0 40 40" width="${tam}" height="${tam}">${PILARES[p].svg}</svg>`;
  return el;
}
const chipArea = (a) => h('span', { class: 'chip ' + a }, AREA_PILAR[a] && iconePilar(AREA_PILAR[a], 13), AREAS[a] || a);
// vazio: linha curta dentro de listas; com { icone, titulo }, a página vazia ganha ícone, título e descrição no centro
const vazio = (txt, o) => o ? h('div', { class: 'vazio-tela' }, h('span', { class: 'vazio-ic' }, icone(o.icone || 'file', 24)), o.titulo && h('h3', null, o.titulo), txt && h('p', null, txt), o.acao || null)
  : h('p', { class: 'vazio' }, txt);
const opcoes = (obj) => Object.entries(obj);
const seguroHttps = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : null);

// esportes do relógio: Material Symbols Rounded (fonts.google.com/icons), Google, licença Apache 2.0
const ICONES_ESPORTE = {
  corrida: 'M12.05 13.375L6.125 19.3q-.3.3-.712.3t-.713-.3t-.3-.712t.3-.713L13.6 9H11v1q0 .425-.288.713T10 11t-.712-.288T9 10V8q0-.425.288-.712T10 7h4.85q.4 0 .763.15t.637.425l3 2.975q.5.5 1.163.838t1.437.487q.425.075.738.388T22.9 13t-.35.7t-.775.225q-1.125-.15-2.075-.6T17.95 12.1l-1-1.05l-2.2 2.2l1.325 1.325q.35.35.288.838t-.488.737l-4.55 2.625q-.35.2-.762.1t-.613-.45t-.087-.763t.462-.612l3.425-1.975zM4 13q-.425 0-.712-.288T3 12t.288-.712T4 11h3q.425 0 .713.288T8 12t-.288.713T7 13zm-2-3q-.425 0-.712-.288T1 9t.288-.712T2 8h3q.425 0 .713.288T6 9t-.288.713T5 10zm17.475-2q-.825 0-1.425-.587T17.45 6t.6-1.412T19.475 4t1.425.588T21.5 6t-.6 1.413T19.475 8M4 7q-.425 0-.712-.288T3 6t.288-.712T4 5h3q.425 0 .713.288T8 6t-.288.713T7 7z',
  trail: 'm2.2 16.4l4-5.325q.15-.2.363-.3t.437-.1t.438.1t.362.3l3.4 4.525q.15.2.35.3t.45.1q.625 0 .9-.562t-.1-1.063L10.7 11.6q-.2-.275-.2-.6t.2-.6l2.5-3.325q.15-.2.363-.3t.437-.1t.438.1t.362.3l7 9.325q.375.5.1 1.05T21 18H3q-.625 0-.9-.55t.1-1.05',
  caminhada: 'm10.9 14.9l-1.625 7.3q-.075.35-.363.575T8.25 23q-.5 0-.8-.375t-.2-.85L9.8 8.9L8 9.6V12q0 .425-.288.713T7 13t-.712-.288T6 12V8.95q0-.3.163-.537T6.6 8.05l4.45-1.9q.35-.15.738-.175t.737.1t.663.35T13.7 7l1 1.6q.325.5.763.95t.987.775q.35.2.775.363t.85.237q.4.075.663.363T19 12t-.3.7t-.725.225q-1.4-.2-2.513-.875t-1.937-1.625L12.9 13.5l1.8 1.7q.15.15.225.338t.075.387V22q0 .425-.288.713T14 23t-.712-.288T13 22v-5.5zm1.188-9.987Q11.5 4.325 11.5 3.5t.588-1.412T13.5 1.5t1.413.588T15.5 3.5t-.587 1.413T13.5 5.5t-1.412-.587',
  trilha: 'm10.9 15l-1.625 7.2q-.075.35-.363.575T8.25 23q-.5 0-.8-.375t-.2-.85L10.075 7.45q.15-.725.675-1.088T11.85 6t1.063.25t.787.75l1 1.6q.45.725 1.163 1.312t1.637.863V9.75q0-.325.213-.537T18.25 9t.538.213t.212.537v12.5q0 .325-.213.538T18.25 23t-.537-.213t-.213-.537v-9.4q-1.2-.275-2.225-.875T13.5 10.5l-.6 3l1.8 1.7q.15.15.225.338t.075.387V22q0 .425-.288.713T14 23t-.712-.288T13 22v-5zm-4.45-2.05l-1.15-.225q-.4-.075-.625-.413t-.15-.762l.75-3.925q.15-.85.9-1.287T7.8 6.075q.425.075.638.413t.137.762l-.95 4.9q-.075.425-.412.65t-.763.15m5.638-8.037Q11.5 4.325 11.5 3.5t.588-1.412T13.5 1.5t1.413.588T15.5 3.5t-.587 1.413T13.5 5.5t-1.412-.587',
  pedal: 'M5 22q-2.075 0-3.537-1.463T0 17t1.463-3.537T5 12t3.538 1.463T10 17t-1.463 3.538T5 22m2.125-2.875Q8 18.25 8 17t-.875-2.125T5 14t-2.125.875T2 17t.875 2.125T5 20t2.125-.875M13.2 8.1l-2.4 2.4l1.65 1.725q.275.275.413.625t.137.75V18q0 .425-.288.713T12 19t-.712-.288T11 18v-4l-3.2-2.8q-.3-.275-.45-.637T7.2 9.8t.163-.762T7.8 8.4l2.8-2.8q.3-.3.688-.45T12.1 5t.813.15t.687.45l1.9 1.9q.575.575 1.263.938t1.462.487q.425.075.663.4t.162.75t-.4.663t-.75.162q-1.125-.2-2.112-.7T14 8.9zm.888-3.187Q13.5 4.325 13.5 3.5t.588-1.412T15.5 1.5t1.413.588T17.5 3.5t-.587 1.413T15.5 5.5t-1.412-.587M19 22q-2.075 0-3.537-1.463T14 17t1.463-3.537T19 12t3.538 1.463T24 17t-1.463 3.538T19 22m2.125-2.875Q22 18.25 22 17t-.875-2.125T19 14t-2.125.875T16 17t.875 2.125T19 20t2.125-.875',
  natacao: 'M12 20q-.9 0-1.425.5T8.65 21t-1.925-.5T5.3 20q-.725 0-1.1.338t-1.175.537q-.4.1-.712-.175T2 20t.3-.737t.675-.513q.425-.225.9-.488T5.3 18q1.4 0 1.925.5t1.425.5t1.425-.5T12 18t1.925.5t1.425.5t1.425-.5T18.7 18q.95 0 1.425.263t.9.487q.375.2.675.513T22 20t-.312.7t-.713.175q-.8-.2-1.175-.537T18.7 20q-.9 0-1.425.5t-1.925.5t-1.925-.5T12 20m0-4.5q-.95 0-1.413.5t-1.937.5t-1.963-.5t-1.387-.5q-.725 0-1.1.338t-1.175.537q-.4.1-.712-.175T2 15.5t.3-.737t.675-.513q.425-.225.9-.488T5.3 13.5q1.4 0 1.938.5t1.412.5q.9 0 1.425-.5T12 13.5t1.925.5t1.425.5t1.425-.5t1.925-.5q.95 0 1.425.263t.9.487q.375.2.675.513t.3.737t-.312.7t-.713.175q-.8-.2-1.175-.537t-1.1-.338q-.9 0-1.388.5t-1.962.5q-1.425 0-1.937-.5T12 15.5m-5.1-4.1l3.325-3.325l-1-1Q8.6 6.45 7.938 6.087T6.425 5.6q-.5-.1-.862-.475T5.2 4.25q0-.525.375-.888t.875-.312q1.35.125 2.325.563T10.7 5l6.4 6.4q-.425.275-.825.438T15.35 12q-.9 0-1.425-.5T12 11t-1.925.5t-1.425.5q-.525 0-.925-.162T6.9 11.4m11.575-7.663q.725.738.725 1.763q0 1.05-.725 1.775T16.7 8t-1.775-.725T14.2 5.5q0-1.025.725-1.763T16.7 3t1.775.738',
  musculacao: 'm20.975 9.025l-6.05-6.05l.425-.425q.575-.575 1.425-.562t1.425.587L21.425 5.8Q22 6.375 22 7.213t-.575 1.412zM8.65 21.4q-.575.575-1.412.575T5.825 21.4L2.6 18.175q-.575-.575-.575-1.412T2.6 15.35l.4-.4L9.05 21zm3.625-.7q-.3.3-.7.3t-.7-.3L3.3 13.125q-.3-.3-.3-.7t.3-.7l1.425-1.45q.3-.3.713-.3t.712.3l1.575 1.575l4.15-4.15L10.3 6.125q-.3-.3-.3-.7t.3-.7l1.425-1.45q.3-.3.713-.3t.712.3l7.575 7.575q.3.3.3.713t-.3.712l-1.45 1.425q-.3.3-.7.3t-.7-.3L16.3 12.125l-4.15 4.15l1.575 1.575q.3.3.3.712t-.3.713z',
  yoga: 'M6.8 20q-.75 0-1.275-.525T5 18.2q0-.525.3-.987t.8-.663L10 15v-2.25q-1.2 1.375-2.7 2.188T4.05 15.95q-.425.05-.737-.237T3 15t.275-.725t.7-.35q1.375-.2 2.525-.85T8.6 11.3l1.35-1.6q.3-.35.7-.525T11.5 9h1q.45 0 .85.175t.7.525l1.35 1.6q.95 1.125 2.1 1.775t2.525.85q.425.05.7.35T21 15t-.313.713t-.737.237q-1.75-.2-3.25-1.012T14 12.75V15l3.9 1.55q.5.2.8.663t.3.987q0 .75-.525 1.275T17.2 20H10v-.5q0-.65.425-1.075T11.5 18h3q.225 0 .363-.137T15 17.5t-.137-.363T14.5 17h-3q-1.05 0-1.775.725T9 19.5v.5zm3.788-12.587Q10 6.825 10 6t.588-1.412T12 4t1.413.588T14 6t-.587 1.413T12 8t-1.412-.587',
  remo: 'm17.3 23.3l-2-2q-.15-.15-.225-.337T15 20.575V19.5l-7.1-7.1q-.225.05-.45.075T7 12.5v-2.2q1.25.05 2.55-.537t2.1-1.463l1.4-1.55q.325-.375.763-.562T14.75 6q.95 0 1.6.65t.65 1.6V14q0 .65-.238 1.188t-.662.962l-3.6-3.55v-2.3q-.5.425-1.075.775T10.2 11.7l6.3 6.3h1.075q.2 0 .388.075t.337.225l2 2q.3.3.3.7t-.3.7l-1.6 1.6q-.3.3-.7.3t-.7-.3M9 17l-2.75 2.75q-.325.325-.75.325t-.75-.325t-.325-.75t.325-.75L8.5 14.5L11 17zm4.588-12.587Q13 3.824 13 3t.588-1.412T15 1t1.413.588T17 3t-.587 1.413T15 5t-1.412-.587m-7.363 7.762Q5.9 11.85 5.9 11.4t.325-.775T7 10.3t.775.325t.325.775t-.325.775T7 12.5t-.775-.325',
  cardio: 'M16.125 3q2.5 0 4.188 1.85T22 9.25q0 .45-.05.888t-.175.862h-6.25l-1.7-2.55q-.125-.2-.35-.325T13 8q-.325 0-.587.2t-.363.5l-1.35 4.05l-.875-1.3q-.125-.2-.35-.325T9 11H2.225q-.125-.425-.175-.862T2 9.275Q2 6.7 3.675 4.85T7.85 3q1.2 0 2.263.475T12 4.8q.8-.85 1.863-1.325T16.125 3M12 21q-.45 0-.862-.162t-.738-.488l-6.7-6.725q-.15-.15-.275-.3T3.175 13H8.45l1.7 2.55q.125.2.35.325t.475.125q.325 0 .6-.2t.375-.5l1.35-4.05l.85 1.3q.15.2.375.325T15 13h5.8l-.25.3l-.25.3l-6.725 6.75q-.325.325-.725.488T12 21',
  outro: 'M9 15H5.9q-.6 0-.888-.537t.063-1.038l7.475-10.75q.25-.35.65-.487t.825.012t.625.525t.15.8L14 10h3.875q.65 0 .913.575t-.163 1.075L10.4 21.5q-.275.325-.675.425t-.775-.075t-.587-.537t-.163-.788z',
};
function iconeEsporte(nome, tam = 28) {
  const el = h('span', { class: 'ic', 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="0 0 24 24" width="${tam}" height="${tam}" fill="currentColor"><path d="${ICONES_ESPORTE[nome] || ICONES_ESPORTE.outro}"/></svg>`;
  return el;
}
const ICONES = {"seta": ["M5 12h14m0 0-7-7m7 7-7 7"], "ok": ["M20 6 9 17l-5-5"], "clock": ["M12 6v6l4 2m6-2c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10Z"], "info": ["M12 16v-4m0-4h.01M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10Z"], "abrir": ["M7 17 17 7m0 0H7m10 0v10"], "search": ["m21 21-3.5-3.5m2.5-6a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0Z"], "printer": ["M18 7V5.2c0-1.12 0-1.68-.218-2.108a2 2 0 0 0-.874-.874C16.48 2 15.92 2 14.8 2H9.2c-1.12 0-1.68 0-2.108.218a2 2 0 0 0-.874.874C6 3.52 6 4.08 6 5.2V7m0 11c-.93 0-1.395 0-1.776-.102a3 3 0 0 1-2.122-2.121C2 15.395 2 14.93 2 14v-2.2c0-1.68 0-2.52.327-3.162a3 3 0 0 1 1.311-1.311C4.28 7 5.12 7 6.8 7h10.4c1.68 0 2.52 0 3.162.327a3 3 0 0 1 1.311 1.311C22 9.28 22 10.12 22 11.8V14c0 .93 0 1.395-.102 1.777a3 3 0 0 1-2.122 2.12C19.395 18 18.93 18 18 18m-3-7.5h3M9.2 22h5.6c1.12 0 1.68 0 2.108-.218a2 2 0 0 0 .874-.874C18 20.48 18 19.92 18 18.8v-1.6c0-1.12 0-1.68-.218-2.108a2 2 0 0 0-.874-.874C16.48 14 15.92 14 14.8 14H9.2c-1.12 0-1.68 0-2.108.218a2 2 0 0 0-.874.874C6 15.52 6 16.08 6 17.2v1.6c0 1.12 0 1.68.218 2.108a2 2 0 0 0 .874.874C7.52 22 8.08 22 9.2 22Z"], "edit": ["m18 10-4-4M2.5 21.5l3.384-.376c.414-.046.62-.069.814-.131a2 2 0 0 0 .485-.234c.17-.111.317-.259.61-.553L21 7a2.828 2.828 0 1 0-4-4L3.794 16.206c-.294.294-.442.442-.553.611a2 2 0 0 0-.234.485c-.062.193-.085.4-.131.814L2.5 21.5Z"], "trash": ["M16 6v-.8c0-1.12 0-1.68-.218-2.108a2 2 0 0 0-.874-.874C14.48 2 13.92 2 12.8 2h-1.6c-1.12 0-1.68 0-2.108.218a2 2 0 0 0-.874.874C8 3.52 8 4.08 8 5.2V6m2 5.5v5m4-5v5M3 6h18m-2 0v11.2c0 1.68 0 2.52-.327 3.162a3 3 0 0 1-1.311 1.311C16.72 22 15.88 22 14.2 22H9.8c-1.68 0-2.52 0-3.162-.327a3 3 0 0 1-1.311-1.311C5 19.72 5 18.88 5 17.2V6"], "chevron-right": ["m9 18 6-6-6-6"], "upload": ["M21 15v1.2c0 1.68 0 2.52-.327 3.162a3 3 0 0 1-1.311 1.311C18.72 21 17.88 21 16.2 21H7.8c-1.68 0-2.52 0-3.162-.327a3 3 0 0 1-1.311-1.311C3 18.72 3 17.88 3 16.2V15m14-7-5-5m0 0L7 8m5-5v12"], "download": ["M21 15v1.2c0 1.68 0 2.52-.327 3.162a3 3 0 0 1-1.311 1.311C18.72 21 17.88 21 16.2 21H7.8c-1.68 0-2.52 0-3.162-.327a3 3 0 0 1-1.311-1.311C3 18.72 3 17.88 3 16.2V15m14-5-5 5m0 0-5-5m5 5V3"], "home": ["M9 21v-7.4c0-.56 0-.84.109-1.054a1 1 0 0 1 .437-.437C9.76 12 10.04 12 10.6 12h2.8c.56 0 .84 0 1.054.109a1 1 0 0 1 .437.437C15 12.76 15 13.04 15 13.6V21M11.018 2.764 4.235 8.039c-.453.353-.68.53-.843.75a2 2 0 0 0-.318.65C3 9.704 3 9.991 3 10.565V17.8c0 1.12 0 1.68.218 2.108a2 2 0 0 0 .874.874C4.52 21 5.08 21 6.2 21h11.6c1.12 0 1.68 0 2.108-.218a2 2 0 0 0 .874-.874C21 19.48 21 18.92 21 17.8v-7.235c0-.574 0-.861-.074-1.126a2.002 2.002 0 0 0-.318-.65c-.163-.22-.39-.397-.843-.75l-6.783-5.275c-.351-.273-.527-.41-.72-.462a1 1 0 0 0-.523 0c-.194.052-.37.189-.721.462Z"], "users": ["M22 21v-2a4.002 4.002 0 0 0-3-3.874M15.5 3.291a4.001 4.001 0 0 1 0 7.418M17 21c0-1.864 0-2.796-.305-3.53a4 4 0 0 0-2.164-2.165C13.796 15 12.864 15 11 15H8c-1.864 0-2.796 0-3.53.305a4 4 0 0 0-2.166 2.164C2 18.204 2 19.136 2 21M13.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"], "user": ["M20 21c0-1.396 0-2.093-.172-2.661a4 4 0 0 0-2.667-2.667c-.568-.172-1.265-.172-2.661-.172h-5c-1.396 0-2.093 0-2.661.172a4 4 0 0 0-2.667 2.667C4 18.907 4 19.604 4 21M16.5 7.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z"], "calendar": ["M21 10H3m13-8v4M8 2v4m-.2 16h8.4c1.68 0 2.52 0 3.162-.327a3 3 0 0 0 1.311-1.311C21 19.72 21 18.88 21 17.2V8.8c0-1.68 0-2.52-.327-3.162a3 3 0 0 0-1.311-1.311C18.72 4 17.88 4 16.2 4H7.8c-1.68 0-2.52 0-3.162.327a3 3 0 0 0-1.311 1.311C3 6.28 3 7.12 3 8.8v8.4c0 1.68 0 2.52.327 3.162a3 3 0 0 0 1.311 1.311C5.28 22 6.12 22 7.8 22Z"], "trend": ["m22 7-7.869 7.869c-.396.396-.594.594-.822.668a1 1 0 0 1-.618 0c-.228-.074-.426-.272-.822-.668L9.13 12.13c-.396-.396-.594-.594-.822-.668a1 1 0 0 0-.618 0c-.228.074-.426.272-.822.668L2 17M22 7h-7m7 0v7"], "flag": ["M14.111 6.722h6.03c.447 0 .67 0 .801.094a.5.5 0 0 1 .205.348c.019.16-.09.356-.307.747l-1.47 2.645c-.079.142-.118.213-.133.288a.499.499 0 0 0 0 .201c.015.075.054.146.133.288l1.47 2.645c.217.391.326.587.307.747a.5.5 0 0 1-.205.348c-.13.094-.354.094-.802.094h-7.596c-.56 0-.84 0-1.053-.11a1 1 0 0 1-.438-.436c-.109-.214-.109-.494-.109-1.054v-2.623M7.25 21.5 3.028 4.611m1.583 6.333h7.9c.56 0 .84 0 1.054-.109a1 1 0 0 0 .437-.437c.11-.213.11-.493.11-1.054V4.1c0-.56 0-.84-.11-1.054a1 1 0 0 0-.437-.437c-.214-.109-.494-.109-1.054-.109H4.55c-.698 0-1.048 0-1.286.145a1 1 0 0 0-.438.56c-.082.267.003.605.172 1.283l1.614 6.456Z"], "menu": ["M3 12h18M3 6h18M3 18h18"], "bell": ["M9.354 21c.705.622 1.632 1 2.646 1s1.94-.378 2.646-1M18 8A6 6 0 1 0 6 8c0 3.09-.78 5.206-1.65 6.605-.735 1.18-1.102 1.771-1.089 1.936.015.182.054.252.2.36.133.099.732.099 1.928.099H18.61c1.196 0 1.795 0 1.927-.098.147-.11.186-.179.2-.361.014-.165-.353-.755-1.088-1.936C18.78 13.206 18 11.09 18 8Z"], "logout": ["m16 17 5-5m0 0-5-5m5 5H9m0-9H7.8c-1.68 0-2.52 0-3.162.327a3 3 0 0 0-1.311 1.311C3 5.28 3 6.12 3 7.8v8.4c0 1.68 0 2.52.327 3.162a3 3 0 0 0 1.311 1.311C5.28 21 6.12 21 7.8 21H9"], "plus": ["M12 5v14m-7-7h14"], "check": ["m7.5 12 3 3 6-6m5.5 3c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10Z"], "clipboard": ["M16 4c.93 0 1.395 0 1.776.102a3 3 0 0 1 2.122 2.122C20 6.605 20 7.07 20 8v9.2c0 1.68 0 2.52-.327 3.162a3 3 0 0 1-1.311 1.311C17.72 22 16.88 22 15.2 22H8.8c-1.68 0-2.52 0-3.162-.327a3 3 0 0 1-1.311-1.311C4 19.72 4 18.88 4 17.2V8c0-.93 0-1.395.102-1.776a3 3 0 0 1 2.122-2.122C6.605 4 7.07 4 8 4m1 11 2 2 4.5-4.5M9.6 6h4.8c.56 0 .84 0 1.054-.109a1 1 0 0 0 .437-.437C16 5.24 16 4.96 16 4.4v-.8c0-.56 0-.84-.109-1.054a1 1 0 0 0-.437-.437C15.24 2 14.96 2 14.4 2H9.6c-.56 0-.84 0-1.054.109a1 1 0 0 0-.437.437C8 2.76 8 3.04 8 3.6v.8c0 .56 0 .84.109 1.054a1 1 0 0 0 .437.437C8.76 6 9.04 6 9.6 6Z"], "file": ["M14 11H8m2 4H8m8-8H8m12-.2v10.4c0 1.68 0 2.52-.327 3.162a3 3 0 0 1-1.311 1.311C17.72 22 16.88 22 15.2 22H8.8c-1.68 0-2.52 0-3.162-.327a3 3 0 0 1-1.311-1.311C4 19.72 4 18.88 4 17.2V6.8c0-1.68 0-2.52.327-3.162a3 3 0 0 1 1.311-1.311C6.28 2 7.12 2 8.8 2h6.4c1.68 0 2.52 0 3.162.327a3 3 0 0 1 1.311 1.311C20 4.28 20 5.12 20 6.8Z"], "activity": ["M22 12h-4l-3 9L9 3l-3 9H2"], "target": ["M16 8V5l3-3 1 2 2 1-3 3h-3Zm0 0-4 4m10 0c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2m5 10a5 5 0 1 1-5-5"], "clip": ["m21.152 10.9-9.015 9.015a5.25 5.25 0 0 1-7.425-7.425l9.016-9.015a3.5 3.5 0 1 1 4.95 4.95l-8.662 8.662a1.75 1.75 0 1 1-2.475-2.475l7.601-7.602"], "chevron": ["m6 9 6 6 6-6"], "x": ["M18 6 6 18M6 6l12 12"], "talher": ["M7 2v20M4 2v6a3 3 0 0 0 6 0V2M17 22V2c-1.7 0-3 2.2-3 5.5S15.3 12 17 12"], "halter": ["M6 6v12M18 6v12M3 9.5v5M21 9.5v5M6 12h12"], "play": ["M6.5 4.98c0-.93 0-1.4.2-1.66a1 1 0 0 1 .73-.39c.33-.02.72.24 1.5.76l9.98 6.65c.64.43.96.64 1.07.91a1 1 0 0 1 0 .76c-.11.27-.43.48-1.07.91L8.93 19.57c-.78.52-1.17.78-1.5.76a1 1 0 0 1-.73-.39c-.2-.26-.2-.73-.2-1.66V4.98Z"]};
function icone(nome, tam = 20) {
  const el = h('span', { class: 'ic', 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="0 0 24 24" width="${tam}" height="${tam}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(ICONES[nome] || []).map((d) => `<path d="${d}"/>`).join('')}</svg>`;
  return el;
}
const iniciais = (nome = '') => nome.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('') || '·';

// ---- Logos oficiais das provas (img/provas). escuro = logo clara, vai em bloco escuro.
const LOGOS_PROVAS = [
  // Rio de Janeiro e estado (levantamento de 02/12/2026)
  [/^(?!.*petr[oó]polis).*(night ?run.*\b(rio|rj)\b|\b(rio|rj)\b.*night ?run)/i, 'night-run-rio.svg', true],
  [/eco ?run/i, 'eco-run-rio.svg', false],
  [/bravus/i, 'bravus-speed-rio.svg', false],
  [/girl ?power/i, 'girl-power-run-rio.svg', false],
  [/circuito (de corridas )?caixa/i, 'circuito-caixa-rio.png', true],
  [/uphill.*(cristo|corcovado)|(cristo|corcovado).*uphill/i, 'uphill-cristo-redentor.png', true],
  [/live!? ?run/i, 'live-run-xp-niteroi.svg', false],
  [/insanity/i, 'insanity-mountain-serra-dos-orgaos.svg', true],
  [/le canton/i, 'corrida-da-serra-le-canton.png', true],
  // provas da família UTMB vêm antes da regra genérica "utmb" (Paraty)
  [/oh,? meu deus|\bomd\b/i, 'oh-meu-deus-utmb.png', true], [/bariloche/i, 'bariloche-utmb.png', true], [/lavaredo/i, 'lavaredo-utmb.png', true],
  [/tenerife|blue ?trail/i, 'tenerife-bluetrail-utmb.png', true], [/canyons/i, 'canyons-utmb.png', false],
  [/ultra[- ]?trail australia|\buta\b/i, 'ultra-trail-australia.png', true], [/mont[- ]?blanc|chamonix|^\s*utmb(\s+\d{4})?\s*$|\b(ccc|occ)\b/i, 'utmb-mont-blanc.png', true],
  [/\bwtr\b|world trail/i, 'wtr.png', true], [/paraty(?! trail run)|utmb/i, 'paraty-utmb.png', false], [/la misi[oó]n/i, 'la-mision.png', true],
  [/indomit|bombinhas|costa esmeralda/i, 'indomit.png', true], [/xterra/i, 'xterra-brasil.png', true], [/xc ?run/i, 'xc-run.png', true],
  [/\bmons\b/i, 'mons-ultra-trail.svg', true], [/s[aã]o silvestre/i, 'sao-silvestre.svg', true],
  [/maratona (do )?rio|rio marathon/i, 'maratona-do-rio.png', true], [/maratona (de |internacional de )?s[aã]o paulo|maratona sp|s[aã]o paulo.*marathon/i, 'maratona-sp.png', false],
  [/porto alegre/i, 'maratona-porto-alegre.png', true], [/buenos aires.*(21|meia)|(21|meia).*buenos aires/i, 'maratona-buenos-aires-21k.png', true],
  [/buenos aires/i, 'maratona-buenos-aires-42k.png', true], [/circuito das esta/i, 'circuito-das-estacoes.png', true], [/s[aã]o sebasti/i, 'corrida-sao-sebastiao.png', false],
  // Brasil: maratonas, meias e provas de rua
  [/volta [aà] ilha/i, 'volta-a-ilha.png', false], [/floripa|florian[oó]polis/i, 'maratona-floripa.png', true],
  [/meia.*curitiba|curitiba.*(21|meia)/i, 'meia-maratona-curitiba.png', true], [/fortaleza/i, 'maratona-fortaleza.png', true],
  [/jo[aã]o pessoa/i, 'maratona-joao-pessoa.png', true], [/monumental/i, 'maratona-monumental-brasilia.png', true],
  [/foz do igua[cç]u|maratona (internacional )?(de |do )?igua[cç]u/i, 'maratona-foz-do-iguacu.svg', false], [/corrida de reis/i, 'corrida-de-reis.png', true],
  [/uphill/i, 'uphill-marathon.png', true],
  // trail
  [/tutan|transmantiqueira/i, 'tutan.png', true], [/ultra ?fiord/i, 'ultra-fiord.png', false], [/transvulcania/i, 'transvulcania.png', true],
  [/western states|\bwser\b/i, 'western-states.png', false], [/zegama/i, 'zegama.svg', false],
  [/marathon des sables|marat[oó]na? (dos |des )?sables|\bmds\b/i, 'marathon-des-sables.png', true],
  // World Marathon Majors e outras de fora
  [/boston/i, 'maratona-boston.png', true], [/nova york|new york|\bnyc\b/i, 'maratona-nova-york.png', false], [/chicago/i, 'maratona-chicago.svg', false],
  [/berlin|berlim/i, 'maratona-berlim.svg', false], [/t[oó]quio|tokyo/i, 'maratona-toquio.png', true], [/sydney/i, 'maratona-sydney.png', false],
  [/amsterd[aã]/i, 'maratona-amsterdam.png', false], [/\broma\b|\brome\b/i, 'maratona-roma.png', false], [/sevilh|sevilla/i, 'maratona-sevilha.png', false],
  [/maratona do porto|porto marathon|\bporto\b(?! alegre)/i, 'maratona-do-porto.png', true], [/honolulu/i, 'maratona-honolulu.png', true],
  [/comrades/i, 'comrades.png', false], [/two oceans/i, 'two-oceans.png', false],
];
function logoProva(nome = '', tam = 56) {
  const m = LOGOS_PROVAS.find(([rx]) => rx.test(nome));
  const base = (typeof BASE_IMG === 'string' ? BASE_IMG : '') + 'img/provas/';
  if (!m) return h('span', { class: 'logo-prova sem', style: `--t:${tam}px`, 'aria-hidden': 'true' }, iniciais(nome.replace(/\d+\s*k(m)?/gi, '')));
  return h('span', { class: 'logo-prova' + (m[2] ? ' escuro' : ''), style: `--t:${tam}px` }, h('img', { src: base + m[1], alt: nome, loading: 'lazy' }));
}
const saudacao = () => { const hr = new Date().getHours(); return hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite'; };
const dataLonga = () => { const t = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
const diaMes = (d) => { const x = new Date(d + 'T12:00:00'); return [String(x.getDate()).padStart(2, '0'), x.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')]; };
// Item de lista com avatar, texto e uma ação à direita (linha fina entre itens)
function itemLista({ nome, titulo, sub, alerta, acao, avatar = true }) {
  return h('div', { class: 'item' },
    avatar && h('span', { class: 'avatar g36' }, iniciais(nome || titulo)),
    h('div', { class: 'item-txt' }, h('strong', null, titulo || nome), sub && h('div', { class: 'mudo' }, alerta && h('i', { class: 'ponto' }), sub)),
    acao || null);
}

// Menus escuros abrem na camada de cima da página (nada passa por cima deles)
function alternaMenu(menu, bt, direita) {
  const abrir = menu.hidden;
  document.querySelectorAll('.menu-escuro').forEach((m) => { m.hidden = true; m._wrap?.classList.remove('aberto'); });
  if (!abrir) return;
  if (menu.parentElement !== document.body) { menu._wrap = bt.parentElement; document.body.append(menu); }
  menu.classList.add('flutua'); menu.hidden = false; menu._wrap?.classList.add('aberto');
  const r = bt.getBoundingClientRect(), W = menu.offsetWidth, H = menu.offsetHeight;
  if (innerWidth < 900) menu.style.minWidth = Math.max(r.width, 200) + 'px';
  const W2 = menu.offsetWidth;
  menu.style.left = Math.max(12, Math.min(direita ? r.right - W2 : r.left, innerWidth - W2 - 12)) + 'px';
  menu.style.top = (innerHeight - r.bottom - 12 >= H ? r.bottom + 6 : Math.max(12, r.top - H - 6)) + 'px';
}
window.addEventListener('hashchange', () => document.querySelectorAll('.menu-escuro.flutua').forEach((m) => m.remove()));
document.addEventListener('scroll', (e) => { if (!e.target.closest?.('.menu-escuro')) document.querySelectorAll('.menu-escuro.flutua').forEach((m) => { m.hidden = true; m._wrap?.classList.remove('aberto'); }); }, true);
// Dropdown compacto (areia, 44px): filtro secundário, nunca um segundo segmentado
function dropdown(opcoes, valor, aoMudar, { rotulo = 'Selecionar', direita = false } = {}) {
  const atual = opcoes.find(([v]) => v === valor);
  const menu = h('div', { class: 'menu-escuro' + (direita ? ' direita' : ''), hidden: true }, opcoes.map(([v, l]) => h('a', { href: '#', class: v === valor ? 'ativo' : '', onclick: (e) => { e.preventDefault(); menu.hidden = true; aoMudar(v); } }, l)));
  const bt = h('button', { type: 'button', class: 'mais-abas' + (atual && valor ? ' ativo' : ''), 'aria-haspopup': 'true', onclick: (e) => { e.stopPropagation(); alternaMenu(menu, bt, direita); } },
    atual ? atual[1] : rotulo, icone('chevron', 16));
  return h('div', { class: 'mais-wrap' }, bt, menu);
}
// Filtro segmentado (mesma altura e canto da busca: 44 / 12)
function segmentado(opcoes, valor, aoMudar, chave = 'seg') {
  return indicador(h('div', { class: 'abas seg' }, opcoes.map(([v, l]) => h('button', { type: 'button', class: v === valor ? 'ativo' : '', onclick: () => aoMudar(v) }, l))), chave);
}
const statusAtleta = (a) => {
  if (a.status === 'ativo') return ['var(--verde)', !a.usuario_id ? 'Ativo · ainda não entrou' : !a.consentimento_lgpd_em ? 'Ativo · sem aceite LGPD' : 'Ativo'];
  if (a.status === 'pre_cadastro') return ['var(--dourado)', a.usuario_id ? 'Convite aceito · preenchendo' : 'Convite enviado'];
  if (a.status === 'em_analise') return ['var(--dourado)', 'Aguardando aprovação'];
  return ['var(--cinza)', STATUS[a.status] || a.status];
};
const pontoTexto = ([cor, txt]) => h('span', { class: 'ponto-txt' }, h('i', { class: 'ponto', style: `background:${cor}` }), txt);

// Tooltip: gatilho com sublinhado pontilhado; abre no hover/foco (legendas e explicações)
function dica(rotulo, conteudo, { esquerda = false } = {}) {
  return h('span', { class: 'dica' + (esquerda ? ' esquerda' : ''), tabindex: 0 }, h('span', { class: 'dica-gatilho' }, rotulo), h('span', { class: 'dica-card', role: 'tooltip' }, conteudo));
}
// ---- Movimento: indicador que desliza (segmentado e lateral) e números que contam
const POS_IND = {};
// O quadrado branco (ou terra-claro na lateral) sai de onde está e desliza até a opção nova.
// Se a tela velha ainda está aí (a nova acabou de carregar), o quadrado novo nasce EXATAMENTE onde o velho está agora,
// mesmo no meio do caminho, e continua dali: o deslize nunca é cortado, demore o que demorar para a tela chegar.
function indicador(cont, key) {
  const ind = h('span', { class: 'ind', 'aria-hidden': 'true' });
  let alvo = null;
  const poe2 = (r) => { alvo = r; ind.style.transform = `translate(${r.x}px, ${r.y}px)`; ind.style.width = r.w + 'px'; ind.style.height = r.h + 'px'; };
  const mede = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
  if (key) cont.dataset.indKey = key;
  let prev = null;
  const velho = key && [...document.querySelectorAll('[data-ind-key]')].find((x) => x.dataset.indKey === key && x !== cont && x.isConnected);
  const velhoInd = velho?.querySelector(':scope > .ind');
  if (velhoInd && getComputedStyle(velhoInd).opacity !== '0') {
    const rc = velho.getBoundingClientRect(), ri = velhoInd.getBoundingClientRect();   // posição VISUAL de agora, no meio da animação
    prev = { x: ri.left - rc.left, y: ri.top - rc.top, w: ri.width, h: ri.height };
  } else if (key && POS_IND[key]) prev = POS_IND[key];
  cont.prepend(ind);
  if (prev) { cont.classList.add('com-ind'); ind.style.transition = 'none'; poe2(prev); }
  else ind.style.opacity = '0';
  requestAnimationFrame(() => {
    if (!cont.isConnected) return;
    const at = cont.querySelector(':scope > .ativo');
    if (!at) { ind.style.opacity = '0'; return; }
    const r = mede(at);
    if (!prev) { ind.style.transition = 'none'; poe2(r); }
    void ind.offsetWidth;
    ind.style.transition = '';
    cont.classList.add('com-ind');
    poe2(r); ind.style.opacity = '1';
    if (key) POS_IND[key] = r;
  });
  // se o layout mudar depois (fonte que carrega tarde, janela redimensionada), reencaixa sem animar
  const reencaixa = () => {
    if (!cont.isConnected || !alvo) return;
    const at = cont.querySelector(':scope > .ativo'); if (!at) return;
    const r = mede(at);
    if (r.x === alvo.x && r.y === alvo.y && r.w === alvo.w && r.h === alvo.h) return;
    ind.style.transition = 'none'; poe2(r); void ind.offsetWidth; ind.style.transition = '';
    if (key) POS_IND[key] = r;
  };
  document.fonts?.ready.then(reencaixa);
  if (document.readyState !== 'complete') addEventListener('load', reencaixa, { once: true });
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => requestAnimationFrame(reencaixa)); ro.observe(cont); [...cont.children].forEach((x) => x !== ind && ro.observe(x)); }
  [400, 1200, 2500].forEach((t) => setTimeout(reencaixa, t));
  // no clique, já começa a deslizar (captura: roda antes do onclick da opção)
  cont.addEventListener('click', (e) => {
    const alvo = e.target.closest('a, button');
    if (!alvo || alvo.parentElement !== cont || !cont.isConnected) return;
    const r = mede(alvo);
    cont.classList.add('com-ind'); ind.style.opacity = '1'; poe2(r);
    cont.querySelectorAll(':scope > .ativo').forEach((x) => x.classList.remove('ativo')); alvo.classList.add('ativo');
    if (key) POS_IND[key] = r;
  }, true);
  return cont;
}
function contaNumeros(raiz = $app) {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  raiz.querySelectorAll('.tile-num').forEach((el) => {
    const t = el.firstChild; if (!t || t.nodeType !== 3) return;
    const m = t.textContent.match(/^(\d+)(%?)$/); if (!m) return;
    const fim = Number(m[1]); if (fim < 2) return;
    const t0 = performance.now(), dur = 700;
    const passo = (agora) => { const k = Math.min(1, (agora - t0) / dur); const e = 1 - Math.pow(1 - k, 3); t.textContent = Math.round(fim * e) + m[2]; if (k < 1) requestAnimationFrame(passo); };
    t.textContent = '0' + m[2]; requestAnimationFrame(passo);
  });
}

// Popover (estilo agenda): abre ao lado do que foi clicado; Esc ou clique fora fecha.
function fechaPopover() { document.querySelectorAll('.popover').forEach((x) => x.remove()); }
function abrePopover(ancora, conteudo) {
  fechaPopover();
  const pop = h('div', { class: 'popover', role: 'dialog' }, conteudo);
  document.body.append(pop);
  const r = ancora.getBoundingClientRect(), W = pop.offsetWidth, H = pop.offsetHeight, vw = innerWidth, vh = innerHeight;
  if (vw >= 900) {
    let x = r.right + 12; if (x + W > vw - 16) x = r.left - W - 12; if (x < 16) x = Math.max(16, Math.min(vw - W - 16, r.left));
    let y = r.top - 8; if (y + H > vh - 16) y = vh - H - 16; if (y < 16) y = 16;
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  } else pop.classList.add('folha-baixo');
  setTimeout(() => {
    const fora = (e) => { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('mousedown', fora); } };
    document.addEventListener('mousedown', fora);
  }, 0);
  return pop;
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechaPopover(); });
window.addEventListener('hashchange', fechaPopover);
// ---- Dropdown do app para todo <select>: o nativo continua por baixo (valor, formulário, eventos)
function fechaSelects() { document.querySelectorAll('.sel-menu').forEach((m) => { m._wrap?.classList.remove('aberto'); m.remove(); }); }
function melhoraSelect(sel) {
  if (sel._melhorado || sel.multiple || !sel.isConnected) return;
  sel._melhorado = true;
  const altura = sel.offsetHeight;
  const larguraAuto = sel.style.width === 'auto';
  const wrap = h('span', { class: 'sel' + (larguraAuto ? ' sel-auto' : '') });
  const texto = h('span', { class: 'sel-txt' });
  const bt = h('button', { type: 'button', class: 'sel-bt', 'aria-haspopup': 'listbox' }, texto, icone('chevron', 16));
  if (altura && altura < 52) bt.style.height = altura + 'px';
  if (sel.parentElement?.classList.contains('campo')) bt.classList.add('com-rotulo');
  sel.before(wrap); wrap.append(sel, bt);
  sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
  const atualiza = () => { const o = sel.options[sel.selectedIndex]; texto.textContent = o ? o.textContent : ''; bt.classList.toggle('vazio', !sel.value); bt.disabled = sel.disabled; wrap.hidden = sel.style.display === 'none'; };
  const escolhe = (i) => { if (sel.selectedIndex !== i) { sel.selectedIndex = i; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); } atualiza(); };
  const abre = () => {
    if (wrap.classList.contains('aberto')) return fechaSelects();
    fechaSelects(); atualiza();
    const r = bt.getBoundingClientRect();
    const menu = h('div', { class: 'sel-menu', role: 'listbox' }, [...sel.options].map((o, i) => h('button', { type: 'button', role: 'option', class: i === sel.selectedIndex ? 'ativo' : '', disabled: o.disabled,
      onclick: () => { escolhe(i); fechaSelects(); bt.focus(); } }, o.textContent || '—')));
    menu._wrap = wrap; document.body.append(menu); wrap.classList.add('aberto');
    const H = Math.min(menu.scrollHeight, 320), embaixo = innerHeight - r.bottom - 12;
    menu.style.left = Math.min(r.left, innerWidth - Math.max(r.width, menu.offsetWidth) - 12) + 'px';
    menu.style.minWidth = r.width + 'px';
    menu.style.top = (embaixo >= H || embaixo > r.top ? r.bottom + 6 : r.top - H - 6) + 'px';
    menu.querySelector('.ativo')?.scrollIntoView({ block: 'nearest' });
    (menu.querySelector('.ativo') || menu.querySelector('button'))?.focus();
    menu.addEventListener('keydown', (e) => {
      const itens = [...menu.querySelectorAll('button:not(:disabled)')]; const k = itens.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); itens[Math.min(itens.length - 1, k + 1)]?.focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); itens[Math.max(0, k - 1)]?.focus(); }
      if (e.key === 'Escape' || e.key === 'Tab') { fechaSelects(); bt.focus(); }
    });
  };
  bt.addEventListener('click', (e) => { e.stopPropagation(); abre(); });
  bt.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abre(); } });
  sel.addEventListener('change', atualiza);
  new MutationObserver(atualiza).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'disabled', 'value'] });
  // valor trocado por código (sem evento): confere de vez em quando enquanto estiver na tela
  const vigia = setInterval(() => { if (!sel.isConnected) return clearInterval(vigia); if (texto.textContent !== (sel.options[sel.selectedIndex]?.textContent || '')) atualiza(); }, 400);
  atualiza();
}
const melhoraSelects = (raiz = document) => raiz.querySelectorAll?.('select:not([multiple])').forEach(melhoraSelect);
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.tagName === 'SELECT') melhoraSelect(n); else melhoraSelects(n); } })
  .observe(document.body, { childList: true, subtree: true });
document.addEventListener('mousedown', (e) => { if (!e.target.closest('.sel-menu, .sel')) fechaSelects(); });
window.addEventListener('resize', fechaSelects);
document.addEventListener('scroll', (e) => { if (!e.target.closest?.('.sel-menu')) fechaSelects(); }, true);
window.addEventListener('hashchange', fechaSelects);

// ---- Seletor de data e de hora do app (o input nativo continua guardando o valor)
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
function posicionaFlutuante(menu, ancora) {
  const r = ancora.getBoundingClientRect(), W = menu.offsetWidth, H = menu.offsetHeight;
  menu.style.left = Math.max(12, Math.min(r.left, innerWidth - W - 12)) + 'px';
  const embaixo = innerHeight - r.bottom - 12;
  menu.style.top = (embaixo >= H || embaixo > r.top ? r.bottom + 6 : Math.max(12, r.top - H - 6)) + 'px';
}
function fechaFlutuantes() { document.querySelectorAll('.data-menu, .hora-menu').forEach((m) => { m._wrap?.classList.remove('aberto'); m.remove(); }); }
function fmtDataCampo(v) { if (!v) return ''; const d = new Date(v + 'T12:00:00'); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; }
function melhoraData(inp) {
  if (inp._melhorado || !inp.isConnected) return;
  inp._melhorado = true;
  const wrap = h('span', { class: 'sel data-campo' });
  const texto = h('span', { class: 'sel-txt' });
  const bt = h('button', { type: 'button', class: 'sel-bt', 'aria-haspopup': 'dialog' }, texto, icone('calendar', 18));
  if (inp.parentElement?.classList.contains('campo')) bt.classList.add('com-rotulo');
  const altura = inp.offsetHeight; if (altura && altura < 52) bt.style.height = altura + 'px';
  inp.before(wrap); wrap.append(inp, bt);
  inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
  const atualiza = () => { texto.textContent = inp.value ? fmtDataCampo(inp.value) : 'Escolher data'; bt.classList.toggle('vazio', !inp.value); bt.disabled = inp.disabled; };
  const define = (v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); atualiza(); };
  const abre = () => {
    if (wrap.classList.contains('aberto')) return fechaFlutuantes();
    fechaFlutuantes(); if (typeof fechaSelects === 'function') fechaSelects();
    let ref = (inp.value || hoje()).slice(0, 7);
    const menu = h('div', { class: 'data-menu', role: 'dialog', 'aria-label': 'Escolher data' });
    const desenha = (dir) => {
      const [a, m] = ref.split('-').map(Number);
      const prim = `${ref}-01`, ini = segunda(prim);
      const dias = Array.from({ length: 42 }, (_, k) => somaDias(ini, k));
      const mover = (k) => { const d = new Date(a, m - 1 + k, 1); ref = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; desenha(k > 0 ? 'dir' : 'esq'); };
      poe(limpa(menu),
        h('div', { class: 'dm-topo' }, h('strong', null, `${MESES[m - 1].replace(/^./, (c) => c.toUpperCase())} ${a}`),
          h('div', { class: 'dm-nav' }, h('button', { type: 'button', 'aria-label': 'Mês anterior', onclick: () => mover(-1) }, h('span', { class: 'ic', style: 'transform:rotate(180deg)' }, icone('chevron-right', 16))),
            h('button', { type: 'button', 'aria-label': 'Próximo mês', onclick: () => mover(1) }, icone('chevron-right', 16)))),
        h('div', { class: 'dm-sem' }, ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((x) => h('span', null, x))),
        h('div', { class: 'dm-dias' + (dir ? ' vem-' + dir : '') }, dias.map((d) => h('button', { type: 'button',
          class: [d.slice(0, 7) !== ref && 'fora', d === hoje() && 'hoje', d === inp.value && 'ativo'].filter(Boolean).join(' '),
          onclick: () => { define(d); fechaFlutuantes(); bt.focus(); } }, String(Number(d.slice(8)))))),
        h('div', { class: 'dm-pe' },
          h('button', { type: 'button', class: 'dm-link', onclick: () => { define(''); fechaFlutuantes(); } }, 'Limpar'),
          h('button', { type: 'button', class: 'dm-link', onclick: () => { define(hoje()); fechaFlutuantes(); } }, 'Hoje')));
    };
    desenha();
    menu._wrap = wrap; document.body.append(menu); wrap.classList.add('aberto');
    posicionaFlutuante(menu, bt);
    menu.querySelector('.ativo, .hoje')?.focus();
    menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { fechaFlutuantes(); bt.focus(); } });
  };
  bt.addEventListener('click', (e) => { e.stopPropagation(); abre(); });
  inp.addEventListener('change', atualiza);
  const vigia = setInterval(() => { if (!inp.isConnected) return clearInterval(vigia); if (texto.textContent !== (inp.value ? fmtDataCampo(inp.value) : 'Escolher data')) atualiza(); }, 400);
  atualiza();
}
function melhoraHora(inp) {
  if (inp._melhorado || !inp.isConnected) return;
  inp._melhorado = true;
  const wrap = h('span', { class: 'hora-campo' });
  const bt = h('button', { type: 'button', class: 'hora-bt', 'aria-label': 'Escolher horário' }, icone('clock', 18));
  inp.before(wrap); wrap.append(inp, bt);
  bt.addEventListener('click', (e) => {
    e.stopPropagation();
    if (wrap.classList.contains('aberto')) return fechaFlutuantes();
    fechaFlutuantes();
    const horas = []; for (let m = 5 * 60; m <= 22 * 60; m += 15) horas.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    const atual = (inp.value || '').slice(0, 5);
    const menu = h('div', { class: 'hora-menu sel-menu', role: 'listbox' }, horas.map((x) => h('button', { type: 'button', class: x === atual ? 'ativo' : '', onclick: () => {
      inp.value = x; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); fechaFlutuantes(); } }, x)));
    menu._wrap = wrap; document.body.append(menu); wrap.classList.add('aberto');
    menu.style.minWidth = wrap.offsetWidth + 'px';
    posicionaFlutuante(menu, wrap);
    (menu.querySelector('.ativo') || menu.querySelector('button:nth-child(' + (4 * 2 + 1) + ')'))?.scrollIntoView({ block: 'center' });
  });
}
function melhoraMes(inp) {
  if (inp._melhorado || !inp.isConnected) return;
  inp._melhorado = true;
  const wrap = h('span', { class: 'sel data-campo' });
  const texto = h('span', { class: 'sel-txt' });
  const bt = h('button', { type: 'button', class: 'sel-bt', 'aria-haspopup': 'dialog' }, texto, icone('calendar', 18));
  if (inp.parentElement?.classList.contains('campo')) bt.classList.add('com-rotulo');
  const altura = inp.offsetHeight; if (altura && altura < 52) bt.style.height = altura + 'px';
  inp.before(wrap); wrap.append(inp, bt);
  inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
  const fmt = (v) => { if (!v) return 'Escolher mês'; const [a, m] = v.split('-').map(Number); return `${MESES[m - 1].slice(0, 3)} ${a}`; };
  const atualiza = () => { texto.textContent = fmt(inp.value); bt.classList.toggle('vazio', !inp.value); };
  const define = (v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); atualiza(); };
  bt.addEventListener('click', (e) => {
    e.stopPropagation();
    if (wrap.classList.contains('aberto')) return fechaFlutuantes();
    fechaFlutuantes();
    let ano = Number((inp.value || hoje()).slice(0, 4));
    const menu = h('div', { class: 'data-menu mes-menu', role: 'dialog', 'aria-label': 'Escolher mês' });
    const desenha = (dir) => poe(limpa(menu),
      h('div', { class: 'dm-topo' }, h('strong', null, String(ano)),
        h('div', { class: 'dm-nav' }, h('button', { type: 'button', 'aria-label': 'Ano anterior', onclick: () => { ano--; desenha('esq'); } }, h('span', { class: 'ic', style: 'transform:rotate(180deg)' }, icone('chevron-right', 16))),
          h('button', { type: 'button', 'aria-label': 'Próximo ano', onclick: () => { ano++; desenha('dir'); } }, icone('chevron-right', 16)))),
      h('div', { class: 'dm-meses' + (dir ? ' vem-' + dir : '') }, MESES.map((nm, i) => { const v = `${ano}-${String(i + 1).padStart(2, '0')}`;
        return h('button', { type: 'button', class: [v === hoje().slice(0, 7) && 'hoje', v === inp.value && 'ativo'].filter(Boolean).join(' '), onclick: () => { define(v); fechaFlutuantes(); bt.focus(); } }, nm.slice(0, 3).replace(/^./, (c) => c.toUpperCase())); })),
      h('div', { class: 'dm-pe' }, h('button', { type: 'button', class: 'dm-link', onclick: () => { define(''); fechaFlutuantes(); } }, 'Limpar'),
        h('button', { type: 'button', class: 'dm-link', onclick: () => { define(hoje().slice(0, 7)); fechaFlutuantes(); } }, 'Este mês')));
    desenha();
    menu._wrap = wrap; document.body.append(menu); wrap.classList.add('aberto');
    posicionaFlutuante(menu, bt);
    menu.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { fechaFlutuantes(); bt.focus(); } });
  });
  inp.addEventListener('change', atualiza);
  const vigia = setInterval(() => { if (!inp.isConnected) return clearInterval(vigia); if (texto.textContent !== fmt(inp.value)) atualiza(); }, 400);
  atualiza();
}
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) {
  const lista = n.matches?.('input') ? [n] : [...(n.querySelectorAll?.('input[type=date], input[type=time], input[type=month]') || [])];
  for (const i of lista) { if (i.type === 'date') melhoraData(i); else if (i.type === 'time') melhoraHora(i); else if (i.type === 'month') melhoraMes(i); }
} }).observe(document.body, { childList: true, subtree: true });
document.addEventListener('mousedown', (e) => { if (!e.target.closest('.data-menu, .hora-menu, .data-campo, .hora-campo')) fechaFlutuantes(); });
document.addEventListener('scroll', (e) => { if (!e.target.closest?.('.data-menu, .hora-menu')) fechaFlutuantes(); }, true);
window.addEventListener('resize', fechaFlutuantes);
window.addEventListener('hashchange', fechaFlutuantes);

// ---- Campo de arquivo do app: área para escolher ou arrastar (o input nativo continua guardando o arquivo)
function melhoraArquivo(inp) {
  if (inp._melhorado || !inp.isConnected || inp.hidden) return;
  inp._melhorado = true;
  const tipo = (inp.accept || '').toLowerCase();
  const temPdf = tipo.includes('pdf'), temImg = tipo.includes('image') || /\.(jpe?g|png|webp|heic)/.test(tipo);
  const dica = temPdf && temImg ? 'PDF ou imagem' : temPdf ? 'PDF' : temImg ? 'Imagem' : tipo ? tipo.replace(/[.,]/g, ' ').trim().toUpperCase() : 'PDF, imagem ou planilha';
  const zona = h('label', { class: 'arquivo' });
  const corpo = h('span', { class: 'arq-corpo' });
  inp.before(zona); zona.append(inp, corpo);
  const tam = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
  const desenha = () => {
    const fs = [...(inp.files || [])];
    zona.classList.toggle('cheio', fs.length > 0);
    if (!fs.length) return poe(limpa(corpo), h('span', { class: 'arq-ic' }, icone('upload', 20)),
      h('span', { class: 'arq-txt' }, h('strong', null, 'Escolher arquivo'), h('span', { class: 'mudo' }, ` ou arrastar aqui · ${dica}`)));
    poe(limpa(corpo), h('span', { class: 'arq-ic cheio' }, icone('file', 20)),
      h('span', { class: 'arq-txt' }, h('strong', null, fs.length === 1 ? fs[0].name : `${fs.length} arquivos`), h('span', { class: 'mudo' }, ` · ${tam(fs.reduce((t, f) => t + f.size, 0))}`)),
      h('span', { class: 'arq-acoes' }, h('span', { class: 'acao' }, 'Trocar'),
        h('button', { type: 'button', class: 'icone-bt perigo-ic', title: 'Tirar arquivo', 'aria-label': 'Tirar arquivo', onclick: (e) => { e.preventDefault(); e.stopPropagation(); inp.value = ''; inp.dispatchEvent(new Event('change', { bubbles: true })); } }, icone('x', 16))));
  };
  inp.addEventListener('change', desenha);
  ['dragenter', 'dragover'].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.add('arrastando'); }));
  ['dragleave', 'drop'].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.remove('arrastando'); }));
  zona.addEventListener('drop', (e) => { if (!e.dataTransfer?.files?.length) return; try { inp.files = e.dataTransfer.files; } catch { return; } inp.dispatchEvent(new Event('change', { bubbles: true })); });
  desenha();
}
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) {
  (n.matches?.('input[type=file]') ? [n] : [...(n.querySelectorAll?.('input[type=file]') || [])]).forEach(melhoraArquivo);
} }).observe(document.body, { childList: true, subtree: true });

// ══ Deslize para marcar ════════════════════════════════════
// Porte em JS puro do "Slide to confirm" do Bencho (MIT, bencho.dev/licence).
// A handle you push across a track. It follows the finger exactly, and past the mark it takes over and finishes the journey
// itself. THE HANDLE BECOMES THE ANSWER: on commit it unfurls leftward and fills the track it was crossing, and the arrow it
// was carrying becomes a check. The right edge does not move while that happens: the width grows by exactly what the offset
// loses. Aqui o estado confirmado fica (é o "treino feito"); tocar em "Feito" pergunta e desfaz o morph ao contrário.
function mola(get, set, alvo, { k, c, m = 0.9, fim }) {
  // integrador de mola (semi-implícito) num rAF: o mesmo spring do framer-motion, sem a biblioteca
  let v = 0, ult = performance.now(), id = 0;
  const passo = (agora) => {
    const dt = Math.min(0.032, (agora - ult) / 1000); ult = agora;
    const x = get(); const a = (-k * (x - alvo) - c * v) / m; v += a * dt; const nx = x + v * dt; set(nx);
    if (Math.abs(nx - alvo) < 0.05 && Math.abs(v) < 0.5) { set(alvo); fim?.(); return; }
    id = requestAnimationFrame(passo);
  };
  id = requestAnimationFrame(passo);
  return () => cancelAnimationFrame(id);
}
function deslize(checkbox, { rotulo = 'Deslize para marcar', feito = 'Feito', aoDesfazer, largura = 240 } = {}) {
  const H = 48, PAD = 4, GRIP = H - PAD * 2;   // the handle is a circle sized by the HEIGHT; a wider track buys travel, not a longer handle
  const TRAVEL = largura - PAD * 2 - GRIP;
  const SWELL = 1.03;                          // 3% of 40 is 1.2px: the ring round the dot is the whole budget for a hover
  const stiff = 260 + 0.5 * 640;               // speed 50
  const critico = 2 * Math.sqrt(stiff * 0.9);  // zeta = c / (2 * sqrt(k * m)): the COMMIT sits exactly on critical, nothing overshoots
  const volta = critico * 0.62;                // the RETURN is not: it arrives with something left over, spent as a squash
  const wash = h('i', { class: 'dz-wash', 'aria-hidden': 'true' });
  const say = h('span', { class: 'dz-txt' }, rotulo);
  const seta = h('span', { class: 'dz-seta', 'aria-hidden': 'true' }, icone('seta', 18));
  const ok = h('span', { class: 'dz-ok', 'aria-hidden': 'true' }, icone('ok', 18), feito);
  const grip = h('span', { class: 'dz-grip' }, seta, ok);
  const track = h('span', { class: 'dz-track' }, wash, say, grip);
  const el = h('label', { class: 'deslize', style: `width:${largura}px` }, checkbox, track);
  checkbox.classList.add('dz-input');
  let x = 0, anchor = 0, quente = false, preso = false, feitoAgora = checkbox.checked, para = null, g = null, soltouEm = 0;
  if (feitoAgora) anchor = TRAVEL;              // já feito: a alça ocupa o trilho inteiro
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // everything else is read off x: the wash, the label giving up its ink and the arrow fading are three readings of one number
  const pinta = () => {
    const seen = clamp(x, 0, TRAVEL);
    const wide = GRIP + clamp(anchor - seen, 0, TRAVEL);   // width = GRIP + (anchor - x): the right edge is stationary BY ARITHMETIC
    const over = Math.max(0, -x);                          // the overshoot becomes a SQUASH against the wall it hit
    const q = 1 - Math.min(0.08, over / 110);
    const sw = quente && !preso && !feitoAgora ? SWELL : 1;
    grip.style.width = wide + 'px';
    grip.style.transform = `translateX(${seen}px) scale(${q * sw}, ${(1 / q) * sw})`;
    wash.style.width = (seen + GRIP) + 'px';               // the ground already covered ends AT the handle's right edge
    say.style.opacity = String(clamp(1 - seen / (TRAVEL * 0.55), 0, 1));
    seta.style.opacity = feitoAgora ? '0' : String(clamp(1 - (seen - TRAVEL * 0.55) / (TRAVEL * 0.4), 0, 1));
    el.classList.toggle('ok', feitoAgora);
  };
  const pulsa = () => track.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(.974)', offset: 0.62 }, { transform: 'scale(1)' }], { duration: 420, delay: 100, easing: 'cubic-bezier(.33,.55,.2,1)' });
  const local = (cx) => { const b = track.getBoundingClientRect(); return (cx - b.left) / ((b.width / largura) || 1); };
  const finish = () => {
    feitoAgora = true; anchor = x;                         // x goes to ZERO and width gains what x loses: that is the whole morph
    para?.(); para = mola(() => x, (v) => { x = v; pinta(); }, 0, { k: stiff, c: critico });
    pulsa(); pinta();
    checkbox.checked = true; checkbox.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const desfaz = () => {                                   // the unfurl played backwards: the RIGHT edge sweeps left to the start
    feitoAgora = false; x = 0;
    para?.(); para = mola(() => anchor, (v) => { anchor = v; pinta(); }, 0, { k: 380, c: 34 });
    checkbox.checked = false; checkbox.dispatchEvent(new Event('change', { bubbles: true }));
  };
  // THE DRAG IS FOLLOWED ON THE WINDOW, bound at the press: a release ANYWHERE ends it, and a fast flick loses no moves
  const move = (e) => { if (!g || g.id !== e.pointerId) return; const at = local(e.clientX);
    if (g.grab === null) { g.grab = at - x; return; }      // NO OFFSET YET at the press: taken at the first move, so nothing teleports
    x = clamp(at - g.grab, 0, TRAVEL); pinta(); };
  const up = (e) => { if (!g) return; g = null; preso = false; soltouEm = Date.now(); el.classList.remove('arrastando');
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    try { track.releasePointerCapture?.(e.pointerId); } catch { /* never captured */ }
    if (x >= TRAVEL - 0.5) finish();                       // the end IS the commit: a slide that fires at 60% can be knocked
    else { para?.(); para = mola(() => x, (v) => { x = v; pinta(); }, 0, { k: stiff, c: volta }); } };
  track.addEventListener('pointerdown', (e) => {
    if (feitoAgora) return; e.preventDefault(); para?.();
    g = { id: e.pointerId, grab: null }; preso = true; el.classList.add('arrastando');
    try { track.setPointerCapture(e.pointerId); } catch { /* not live */ }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
  grip.addEventListener('pointerenter', () => { quente = true; pinta(); });
  grip.addEventListener('pointerleave', () => { quente = false; pinta(); });
  el.addEventListener('click', async (e) => {
    if (e.target === checkbox) return;
    e.preventDefault();
    if (Date.now() - soltouEm < 500) return;               // o clique que o próprio arrasto gera ao soltar não conta: só um clique novo desmarca
    if (feitoAgora && aoDesfazer && await confirma('O treino volta a ficar como não feito.', { titulo: 'Desmarcar este treino?', ok: 'Desmarcar' })) desfaz();
  });
  // teclado: espaço no checkbox escondido confirma ou desfaz sem arrastar
  checkbox.addEventListener('change', () => { if (checkbox.checked !== feitoAgora) { if (checkbox.checked) { x = TRAVEL; finish(); } else desfaz(); } });
  pinta();
  return el;
}

// ---- Janela de confirmação do app (no lugar do confirm() do navegador). Devolve uma Promise<boolean>.
function confirma(texto, { titulo, ok = 'Confirmar', cancelar = 'Cancelar', perigo } = {}) {
  if (window.__confirma) return Promise.resolve(window.__confirma(texto));   // gancho dos testes
  if (perigo == null) perigo = /^(apagar|excluir|encerrar|remover)/i.test(texto) || /apagar|não dá para desfazer/i.test(texto);
  if (!titulo) { const m = texto.match(/^([^?.!\n]+[?.!])\s*([\s\S]*)$/); if (m && m[2]) { titulo = m[1]; texto = m[2]; } else { titulo = texto; texto = ''; } }
  if (ok === 'Confirmar' && /^apagar/i.test(titulo)) ok = 'Apagar';
  return new Promise((resolve) => {
    const antes = document.activeElement;
    const fecha = (v) => { fundo.classList.add('saindo'); setTimeout(() => fundo.remove(), 180); document.removeEventListener('keydown', tecla, true); antes?.focus?.(); resolve(v); };
    const btOk = h('button', { type: 'button', class: perigo ? 'perigo-cheio' : '', onclick: () => fecha(true) }, ok);
    const btNao = h('button', { type: 'button', class: 'leve', onclick: () => fecha(false) }, cancelar);
    const caixa = h('div', { class: 'modal', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-tit' },
      h('h2', { id: 'modal-tit' }, titulo), texto && h('p', { class: 'pre' }, texto), h('div', { class: 'modal-acoes' }, btNao, btOk));
    const fundo = h('div', { class: 'modal-fundo', onmousedown: (e) => { if (e.target === fundo) fecha(false); } }, caixa);
    const tecla = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecha(false); }
      if (e.key === 'Tab') { const f = [btNao, btOk]; const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    };
    document.addEventListener('keydown', tecla, true);
    document.body.append(fundo);
    (perigo ? btNao : btOk).focus();
  });
}

// Formulário genérico
// campo: { k, label, tipo, opcoes:[[v,l]], cheio, ajuda, req, ph, linhas }
function formulario(campos, valores = {}, aoSalvar, rotulo = 'Salvar', extra) {
  const f = h('form');
  const grade = h('div', { class: 'campos' });
  for (const c of campos) {
    if (c.sec) poe(grade, h('div', { class: 'cheio form-sec' }, h('h3', null, c.sec), c.secDesc && h('p', { class: 'mudo' }, c.secDesc)));
    const v = valores[c.k];
    let input;
    const id = 'f_' + c.k + '_' + Math.random().toString(36).slice(2, 7);
    if (c.tipo === 'textarea') {
      input = h('textarea', { id, name: c.k, rows: c.linhas || 4, placeholder: c.ph, required: c.req, value: v ?? '' });
    } else if (c.tipo === 'select') {
      input = h('select', { id, name: c.k, required: c.req },
        c.vazio === false ? null : h('option', { value: '' }, '—'),
        c.opcoes.map(([val, lab]) => h('option', { value: val }, lab)));
      input.value = v ?? (c.vazio === false && c.opcoes[0] ? c.opcoes[0][0] : '');
    } else if (c.tipo === 'check') {
      input = h('input', { id, name: c.k, type: 'checkbox', checked: v ?? c.padrao ?? false });
      poe(grade, h('div', { class: c.cheio ? 'cheio' : '' }, h('label', { class: 'check', for: id }, input, c.label), c.ajuda && h('div', { class: 'ajuda' }, c.ajuda)));
      continue;
    } else {
      input = h('input', { id, name: c.k, type: c.tipo || 'text', placeholder: c.ph, required: c.req, step: c.tipo === 'number' ? 'any' : null, value: v ?? '' });
    }
    // rótulo dentro do campo: sobe no foco ou quando há valor (CSS com :placeholder-shown)
    if (!c.ph && c.tipo !== 'select' && c.tipo !== 'textarea') input.setAttribute('placeholder', ' ');
    const flutua = c.tipo === 'select' || c.tipo === 'textarea' || c.ph || ['date', 'time', 'datetime-local', 'month', 'file'].includes(c.tipo) ? 'campo fixo' : 'campo';
    poe(grade, h('div', { class: c.cheio || c.tipo === 'textarea' ? 'cheio' : '' },
      h('div', { class: flutua }, input, h('label', { for: id }, c.label + (c.req ? ' *' : ''))), c.ajuda && h('div', { class: 'ajuda' }, c.ajuda)));
  }
  if (modoDev()) f.noValidate = true;
  f.addEventListener('invalid', (e) => { const el = e.target; if (el.validity.valueMissing) el.setCustomValidity(el.type === 'email' ? 'Preencha o e-mail.' : 'Preencha este campo.'); else if (el.validity.typeMismatch && el.type === 'email') el.setCustomValidity('Confira o e-mail.'); }, true);
  f.addEventListener('input', (e) => e.target.setCustomValidity?.(''), true);
  f.addEventListener('change', (e) => e.target.setCustomValidity?.(''), true);
  const botao = h('button', { type: 'submit' }, rotulo);
  poe(f, grade, h('div', { class: 'acoes' }, botao, extra || null));
  // categoria CBAT calculada ao vivo quando o formulário tem nascimento + sexo
  if (f.elements.nascimento && f.elements.sexo) {
    const aviso = h('div', { class: 'ajuda', style: 'font-weight:600;color:var(--verde)' });
    const atualiza = () => { const c = categoriaCBAT(f.elements.nascimento.value, f.elements.sexo.value); aviso.textContent = c ? `Categoria CBAT: ${c.cat} (${c.idade} anos em ${c.ano})` : 'Categoria CBAT: preencha nascimento e sexo'; };
    f.elements.sexo.parentElement.append(aviso);
    f.elements.nascimento.addEventListener('input', atualiza); f.elements.sexo.addEventListener('change', atualiza); atualiza();
  }
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = {};
    for (const c of campos) {
      const el = f.elements[c.k];
      if (c.tipo === 'check') out[c.k] = el.checked;
      else if (c.tipo === 'number') out[c.k] = el.value === '' ? null : Number(el.value);
      else out[c.k] = el.value.trim() === '' ? null : el.value.trim();
    }
    botao.disabled = true;
    try { await aoSalvar(out, f); } catch (err) { console.error(err); } finally { botao.disabled = false; }
  });
  return f;
}

function abas(lista, atual, base) {
  return indicador(h('div', { class: 'abas' }, lista.map(([k, l]) => h('a', { href: `${base}/${k}`, class: k === atual ? 'ativo' : '' }, ABA_PILAR[k] && iconePilar(ABA_PILAR[k], 14), l))), 'abas:' + base);
}

// ---------------------------------------------------------------------
// Roteamento
// ---------------------------------------------------------------------
const rota = () => (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
let navegou = true;   // só ao trocar de tela (não ao redesenhar depois de salvar)
window.addEventListener('hashchange', () => { $app.scrollTo?.(0, 0); navegou = true; $app.classList.remove('sem-entra'); render(); });

async function iniciar() {
  if (SUPABASE_URL.startsWith('COLE_') || SUPABASE_ANON_KEY.startsWith('COLE_')) {
    poe(limpa($app), h('div', { class: 'card' }, h('h2', null, 'Configuração pendente'),
      h('p', null, 'Preencha js/config.js com a URL e a chave anon do Supabase.')));
    return;
  }
  // já entrou neste aparelho: a barra volta salva e a área abre com o esqueleto da tela
  if (cascaSalva) esqueletoDaRota(cascaSalva.papel);
  const { data } = await sb.auth.getSession();
  S.session = data.session;
  sb.auth.onAuthStateChange(async (ev, sess) => {
    const mudou = (sess?.user?.id || null) !== (S.session?.user?.id || null);
    S.session = sess;
    if (mudou) { S.perfil = null; S.atleta = null; navegou = true; await render(); }
  });
  await render();
}

async function carregarPerfil() {
  if (!S.session) return;
  if (S.perfil) return;
  const p = await q(sb.from('perfis').select('*').eq('id', S.session.user.id).maybeSingle());
  S.perfil = p;
  if (p?.papel === 'atleta') {
    S.atleta = await q(sb.from('atletas').select('*').eq('usuario_id', p.id).maybeSingle());
  }
}

// Título da aba: o nome da tela (o h1) + a marca. Ex.: "Carolina Mendes · Provas · Aprumo".
function atualizaTitulo() {
  const h1 = $app.querySelector('h1')?.textContent.trim();
  const aba = document.querySelector('.abas-linha .ativo, .abas-linha button.mais-abas.ativo')?.textContent.trim();
  const partes = !S.session ? ['Entrar'] : [h1, aba && aba !== 'Visão geral' && aba !== h1 ? aba : null];
  document.title = [...partes.filter(Boolean), 'Aprumo'].join(' · ');
}
new MutationObserver(() => { clearTimeout(atualizaTitulo._t); atualizaTitulo._t = setTimeout(atualizaTitulo, 60); }).observe($app, { childList: true, subtree: true });

let vezRender = 0;
async function render() {
  avisoVoltaIntervals();
  const vez = ++vezRender, hash0 = location.hash;
  let naTela = false;
  try {
    if (!S.session) { desenhaTopo(); return telaLogin(); }
    await carregarPerfil();
    desenhaTopo();
    const p = S.perfil;
    if (rota()[0] === 'conta') return telaConta();
    if (!p || p.papel === 'pendente' || !p.ativo) return telaPendente();
    // o atleta monta o próprio cabeçalho na hora; as outras telas (e o calendário dele) esperam os dados
    const espera = p.papel !== 'atleta' || (rota()[1] === 'calendario' && !['pre_cadastro', 'em_analise'].includes(S.atleta?.status)) || rota()[1] === 'questionarios';
    if (navegou && espera) esqueletoDaRota(p.papel);
    navegou = false; naTela = true;
    const rotas = { admin: rotasAdmin, profissional: rotasProfissional, atleta: rotasAtleta, parceiro: rotasParceiro }[p.papel];
    await rotas?.();
    if (vez === vezRender) $app.querySelectorAll('.sk, .cabeca .sk-t, .cabeca .sk-b').forEach((x) => x.remove());
    // saiu desta tela antes de ela terminar: se ela se desenhou por cima da atual, redesenha a atual
    if (vez !== vezRender && location.hash !== hash0 && espera && !hash0.startsWith('#/a/')) render();
  } catch (e) {
    console.error(e);
    if (vez !== vezRender) return;
    const sk = $app.querySelector('.sk');
    if (sk) return sk.replaceWith(h('div', { class: 'vazio-tela' }, h('span', { class: 'vazio-ic' }, icone('info', 24)), h('strong', null, 'Não deu para carregar'), h('p', { class: 'mudo' }, 'Confira a sua internet e tente de novo.'),
      h('button', { type: 'button', onclick: () => { navegou = true; render(); } }, 'Tentar de novo')));
    if (naTela) return;   // parte da tela já apareceu: fica o aviso do erro, sem apagar o resto
    poe(limpa($app), h('div', { class: 'card' }, h('h2', null, 'Algo deu errado'), h('p', { class: 'mudo' }, traduzErro(e.message || String(e)))));
  }
}

// ---- Casca: barra lateral no computador; topo + barra de baixo no celular
function navDe(p) {
  if (!p) return [];
  if (p.papel === 'admin') return [['', 'Painel', 'home'], ['evolucao', 'Evolução', 'trend'], ['atletas', 'Atletas', 'users'], ['calendario', 'Calendário', 'calendar'], ['coletivos', 'Coletivos', 'flag'], ['produtos', 'Produtos', 'clipboard'], ['equipe', 'Equipe', 'user']];
  if (p.papel === 'atleta') {
    const a = S.atleta;
    if (!a || !a.consentimento_lgpd_em || ['pre_cadastro', 'em_analise'].includes(a.status)) return [];
    const l = [['eu/inicio', 'Início', 'home'], ['eu/evolucao', 'Minha evolução', 'trend'], ['eu/treino', 'Meu treino', 'activity', 'Treino'], ['eu/plano', 'Planejamento', 'target'],
      ['eu/provas', 'Provas', 'flag'], ['eu/calendario', 'Calendário', 'calendar'], ['eu/checkin', 'Check-in', 'check'], ['eu/alimentacao', 'Alimentação', 'talher'], ['eu/exercicios', 'Exercícios', 'halter'], ['eu/coletivos', 'Coletivos', 'users'],
      ['eu/avaliacao', 'Avaliação física', 'clipboard'], ['eu/documentos', 'Relatórios e documentos', 'file', 'Documentos'], ['eu/seuperfil', 'Seu manual', 'file'], ['eu/perfil', 'Meu perfil', 'user']];
    if (innerWidth < 900) { const ordem = ['eu/inicio', 'eu/treino', 'eu/checkin', 'eu/provas']; l.sort((x, y) => (ordem.indexOf(x[0]) + 1 || 99) - (ordem.indexOf(y[0]) + 1 || 99)); }
    return l;
  }
  // treinador: barra lateral com atletas, calendário e coletivos; fisio, nutri e parceiro: só a barra de cima (uma tela só)
  if (p.papel === 'profissional' && areasDe(p).includes('treino')) return [['', 'Meus atletas', 'users'], ['calendario', 'Calendário', 'calendar'], ['coletivos', 'Coletivos', 'flag']];
  return [];
}
function papelTxt(p) {
  if (!p) return 'Aguardando liberação';
  if (p.papel === 'admin') return 'Admin';
  if (p.papel === 'atleta') return 'Atleta';
  if (p.papel === 'parceiro') return 'Parceiro externo';
  if (p.papel === 'profissional') { const ar = areasDe(p).map((x) => AREAS[x] || x); return ar.length ? ar.slice(0, 2).join(' · ') : 'Profissional'; }
  if (p.papel === 'pendente' || !p.ativo) return 'Aguardando liberação';
  return '';
}
function navAtivo(k) {
  const r = rota();
  if (k.startsWith('eu/')) return (r[1] || 'inicio') === k.slice(3) && (r[0] === 'eu' || r.length === 0);
  const r0 = r[0] || '';
  if (r0 === 'a') return S.perfil?.papel === 'admin' ? k === 'atletas' : k === '';
  return r0 === k;
}
function desenhaTopo() {
  limpa($topo);
  document.getElementById('barra-baixo')?.remove();
  document.querySelector('.aviso-instalar')?.remove();
  const p = S.perfil;
  const links = navDe(p);
  document.body.classList.toggle('com-casca', !!S.session);
  document.body.classList.toggle('com-nav', links.length > 0);
  if (!S.session) { try { localStorage.removeItem(CASCA_SALVA); } catch { /* ok */ } return; }
  const nome = p?.nome || S.session.user.email;
  const sair = async () => { await sb.auth.signOut(); location.hash = '#/'; };
  const item = ([k, l, ic]) => h('a', { href: '#/' + k, class: navAtivo(k) ? 'ativo' : '' }, icone(ic), h('span', null, l));
  poe($topo,
    h('div', { class: 'lat-topo' },
      h('a', { class: 'marca', href: '#/' }, h('span', null, '[ '), 'aprumo', h('span', null, ' ]')),
      h('div', { class: 'lat-acoes' }, ['admin', 'profissional'].includes(p?.papel) && sinoAvisos(),
        meuAvatar(nome, 'so-celular', { tag: 'a', href: '#/conta', title: 'Minha conta', 'aria-label': 'Minha conta' }))),
    links.length > 0 && indicador(h('nav', { class: 'lateral' }, links.map(item)), 'lateral'),
    h('div', { class: 'lat-pe' },
      h('a', { href: '#/conta', class: 'quem', title: 'Minha conta: foto e senha de acesso' }, meuAvatar(nome), h('span', { class: 'quem-txt' }, h('span', { class: 'quem-nome' }, nome), h('span', { class: 'quem-papel' }, papelTxt(p)))),
      h('button', { class: 'icone-bt', title: 'Sair', 'aria-label': 'Sair', onclick: sair }, icone('logout', 18))));
  if (links.length > 0) {
    const fixos = links.length > 5 ? links.slice(0, 4) : links;
    const resto = links.length > 5 ? links.slice(4) : [];
    const menu = h('div', { class: 'mais-menu', hidden: true },
      resto.map(item), h('a', { href: '#/conta' }, icone('user'), h('span', null, 'Minha conta')),
      h('a', { href: '#/', onclick: (e) => { e.preventDefault(); sair(); } }, icone('logout'), h('span', null, 'Sair')));
    const maisAtivo = resto.some(([k]) => navAtivo(k)) || rota()[0] === 'conta';
    const mais = h('button', { type: 'button', class: maisAtivo ? 'ativo' : '', onclick: () => { menu.hidden = !menu.hidden; } }, icone('menu', 22), h('span', null, 'Mais'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.hidden = true; });
    document.body.append(h('nav', { id: 'barra-baixo' }, menu,
      fixos.map(([k, l, ic, curto]) => h('a', { href: '#/' + k, class: navAtivo(k) ? 'ativo' : '' }, icone(ic, 22), h('span', null, curto || l))),
      resto.length > 0 && mais));
  }
  const b = avisoInstalar(); if (b) $app.before(b);
  try { localStorage.setItem(CASCA_SALVA, JSON.stringify({ papel: p?.papel, html: $topo.innerHTML, classes: ['com-casca', ...(links.length ? ['com-nav'] : [])] })); } catch { /* ok */ }
}

// ---- Tabelas no celular: cada célula recebe o nome da coluna (o CSS empilha as linhas como cartões).
function rotulaTabelas(raiz = document) {
  raiz.querySelectorAll('table.tabela').forEach((t) => {
    const ths = [...t.querySelectorAll('thead th')].map((th) => th.textContent.trim());
    if (!ths.length) return;
    t.classList.add('com-rotulos');
    t.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => { if (ths[i] && !td.dataset.rotulo) td.dataset.rotulo = ths[i]; }));
  });
}
new MutationObserver(() => rotulaTabelas()).observe(document.getElementById('app') || document.body, { childList: true, subtree: true });

// ---- Instalar na tela inicial do celular (PWA)
let eventoInstalar = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); eventoInstalar = e; if (S.session) desenhaTopo(); });
window.addEventListener('appinstalled', () => { eventoInstalar = null; desenhaTopo(); });
const instalado = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
const ehCelular = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
function avisoInstalar() {
  let dispensado = false; try { dispensado = localStorage.getItem('aprumo_instalar') === 'nao'; } catch { /* sem armazenamento */ }
  if (instalado() || dispensado || (!ehCelular() && !eventoInstalar)) return null;
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const fechar = (ev) => { try { localStorage.setItem('aprumo_instalar', 'nao'); } catch { /* sem armazenamento */ } ev.target.closest('.aviso-instalar')?.remove(); };
  return h('div', { class: 'aviso-instalar' },
    h('span', null, eventoInstalar ? 'Use a Aprumo como app, direto da tela inicial.'
      : ios ? 'Para ter a Aprumo na tela inicial: toque em Compartilhar (quadrado com seta) e depois em "Adicionar à Tela de Início".'
        : 'Para ter a Aprumo na tela inicial: abra o menu do navegador (três pontinhos) e toque em "Adicionar à tela inicial" ou "Instalar app".'),
    eventoInstalar && h('button', { class: 'mini', onclick: async () => { eventoInstalar.prompt(); await eventoInstalar.userChoice; eventoInstalar = null; desenhaTopo(); } }, 'Instalar'),
    h('button', { class: 'leve mini', onclick: fechar }, 'Agora não'));
}

// ---------------------------------------------------------------------
// Login e telas de acesso
// ---------------------------------------------------------------------
// ══ One-time code ═══════════════════════════════════════════
// Porte em JS puro do "One-time code" do Bencho (MIT, bencho.dev/licence).
// Six small cells and a caret. Digits rise into their cells; a right code draws the cells together until they fuse into
// one capsule that says so, and a wrong one sends a shiver down the row and drains the digits out.
// SIX CELLS, ONE FIELD: six real inputs break paste, autofill from the notification, backspace and screen readers. So there
// is one invisible input over the row and the cells are drawn underneath it.
// THE MERGE IS THE GOO'S: the cells sit under a blur-and-threshold filter, far enough apart that it never bridges them.
// Verifying slides them to the middle while a capsule grows out of the same point: as they close, the filter joins them.
let gooN = 0;
function codigoUnico({ n = 6, aoCompletar, ok = 'Verificado' } = {}) {
  const W = 52, H = 56, G = 8;                    // a cell, and the air between two (escala do Aprumo: campos de 56)
  const CAP = 200;                                // the capsule a right code becomes
  const POP_MS = 260;                             // how long a cell takes to swell and settle when a digit lands
  const SHAKE_MS = 620;
  // the merge is a SPRING, not a tween: a little under critical lets the capsule run past its size and come back,
  // stretching long and thin on the way out and settling round. Per frame at 60Hz, from a stiffness and a damping ratio.
  const MERGE = (() => { const k = 0.075, zeta = 0.42; return { k, d: 1 - 2 * zeta * Math.sqrt(k) }; })();
  const r = 12;                                   // the cells' corner (radius/md do Aprumo); the capsule is a full pill
  const rowW = n * W + (n - 1) * G;
  const still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  let code = '', phase = 'type', focus = false, raf = 0, shook = 0;
  const caret = { x: W / 2, v: 0 }, popAt = [], merge = { m: 0, v: 0, to: 0 };
  // the goo: feGaussianBlur + feColorMatrix. Alpha below 0.5 lands on zero, above it is opaque: that hard edge is what fuses
  // nearby shapes into one blob, and it is also why this must never touch text.
  const id = 'goo-' + (++gooN);
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('class', 'liq-defs'); defs.setAttribute('aria-hidden', 'true');
  defs.innerHTML = `<defs><filter id="${id}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="3" result="smear"/><feColorMatrix in="smear" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12"/></filter></defs>`;
  const cells = Array.from({ length: n }, () => h('span', { class: 'otp-cell' }));
  const cap = h('span', { class: 'otp-cell otp-cap' });
  const gooEl = h('div', { class: 'otp-goo', 'aria-hidden': 'true', style: still ? '' : `filter:url(#${id})` }, cells, cap);
  const slots = Array.from({ length: n }, () => h('span', { class: 'otp-slot', style: `width:${W}px` }));
  const caretEl = h('i', { class: 'otp-caret' });
  const okEl = h('span', { class: 'otp-ok' }, icone('ok', 16), ok);
  const input = h('input', { class: 'otp-field campo-codigo', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: n, spellcheck: 'false', required: true,
    'data-1p-ignore': '', 'data-lpignore': 'true', 'data-bwignore': '', 'data-form-type': 'other', 'aria-label': `Código de ${n} números` });
  const row = h('div', { class: 'otp-row', style: `width:${rowW}px;height:${H}px` }, gooEl, slots, caretEl, okEl, input);
  const el = h('div', { class: 'otp', 'data-phase': 'type' }, row, defs);
  const shown = [];
  const pinta = () => {
    const now = performance.now();
    // the raw spring runs past 0 and 1; the cells' travel is clamped to it, and only the capsule takes the overshoot
    const raw = merge.m, m = clamp(raw, 0, 1);
    const mid = (rowW - W) / 2, since = now - shook;
    const shaking = phase === 'no' && since < SHAKE_MS && !still;
    const shake = (i) => (shaking ? 5 * Math.exp(-since / 190) * Math.sin((since / 1000) * Math.PI * 2 * 10 + i * 0.55) : 0);
    const cellX = (i) => mix(i * (W + G), mid, m) + shake(i);
    // a digit arriving: the cell swells a touch and settles, four per cent at the top. An acknowledgement, not an event.
    const pop = (i) => { const at = popAt[i]; if (at === undefined) return 1; const u = (now - at) / POP_MS; return u > 0 && u < 1 ? 1 + 0.04 * Math.sin(Math.PI * u) : 1; };
    // checking: a soft wave of breath through the cells
    const breath = (i) => { if (phase !== 'check' || still) return pop(i); const u = ((now % 900) / 900) * (n + 2) - i; return 1 - 0.07 * (u > 0 && u < 2 ? Math.sin((u / 2) * Math.PI) : 0); };
    const over = raw - 1;
    const capW = CAP * smooth(0.3, 1, m) * (1 + Math.max(-0.12, over) * 0.9);   // long and thin past its size, round again
    const capSy = 1 - Math.max(-0.12, over) * 0.55;
    const cellR = mix(r, H / 2, smooth(0.15, 0.7, m));                         // cells round off into the capsule's pill
    cells.forEach((c, i) => { c.style.width = W + 'px'; c.style.borderRadius = cellR + 'px'; c.style.transform = `translateX(${cellX(i).toFixed(2)}px) scale(${breath(i).toFixed(3)})`; });
    cap.style.display = capW > 0.5 ? '' : 'none'; cap.style.width = capW + 'px'; cap.style.borderRadius = H / 2 + 'px';
    cap.style.transform = `translateX(${((rowW - capW) / 2).toFixed(2)}px) scaleY(${capSy.toFixed(3)})`;
    slots.forEach((sl, i) => {
      const d = code[i];
      if (shown[i] !== d) { limpa(sl); if (d) sl.append(h('span', { class: 'otp-digit' }, d)); shown[i] = d; }
      sl.style.transform = `translateX(${cellX(i).toFixed(2)}px)`; sl.style.opacity = String(1 - smooth(0, 0.45, m));
      const dig = sl.firstChild;
      // a wrong code drains right to left
      if (dig) { const out = phase === 'no' && !still ? smooth(0, 1, (since - 300 - (n - 1 - i) * 45) / 220) : 0; dig.style.translate = `0 ${(out * 8).toFixed(2)}px`; dig.style.opacity = String(1 - out); }
    });
    // the caret, stretched by its own speed; not until the cells have come apart again
    caretEl.dataset.on = String(phase === 'type' && focus && code.length < n && m < 0.08);
    caretEl.style.transform = `translateX(${(caret.x - 1).toFixed(2)}px) scaleX(${(1 + Math.min(5, Math.abs(caret.v) * 0.9)).toFixed(3)})`;
    okEl.style.opacity = String(smooth(0.72, 1, m)); okEl.style.scale = String(mix(0.92, 1, smooth(0.72, 1, m)));
    el.dataset.phase = phase;
  };
  // the one loop: runs while something moves and parks itself after, so a row nobody is typing into costs nothing.
  // Frames, not milliseconds: damping is RAISED to dt, so a dropped frame decays the same energy as the two it replaced.
  const wake = () => {
    if (raf) return;
    let prev = 0;
    const tick = (t) => {
      const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1; prev = t;
      let busy = false;
      const target = Math.min(code.length, n - 1) * (W + G) + W / 2;
      if (still) { caret.x = target; caret.v = 0; }
      else { caret.v += (target - caret.x) * 0.2 * dt; caret.v *= Math.pow(0.62, dt); caret.x += caret.v * dt;
        if (Math.abs(target - caret.x) < 0.05 && Math.abs(caret.v) < 0.05) { caret.x = target; caret.v = 0; } else busy = true; }
      if (merge.m !== merge.to || merge.v !== 0) {
        if (still) { merge.m = merge.to; merge.v = 0; }
        else { merge.v += (merge.to - merge.m) * MERGE.k * dt; merge.v *= Math.pow(MERGE.d, dt); merge.m += merge.v * dt;
          if (Math.abs(merge.to - merge.m) < 0.0008 && Math.abs(merge.v) < 0.0008) { merge.m = merge.to; merge.v = 0; } else busy = true; }
      }
      if (t - shook < SHAKE_MS + 200 || phase === 'check') busy = true;
      if (popAt.some((at) => t - at < POP_MS)) busy = true;
      pinta();
      raf = busy ? requestAnimationFrame(tick) : 0;
    };
    raf = requestAnimationFrame(tick);
  };
  const fuse = (to) => { merge.to = to; wake(); };
  const api = {
    el, input,
    get code() { return code; },
    checando() { phase = 'check'; wake(); },
    acertou() { phase = 'ok'; fuse(1); input.blur(); },
    errou() { phase = 'no'; shook = performance.now(); wake(); setTimeout(() => { code = ''; input.value = ''; phase = 'type'; pinta(); wake(); input.focus(); }, SHAKE_MS + n * 45 + 160); },
  };
  input.addEventListener('input', () => {
    if (phase !== 'type') { input.value = code; return; }
    const next = input.value.replace(/\D/g, '').slice(0, n);
    if (!still && next.length > code.length) { const t0 = performance.now(); for (let i = code.length; i < next.length; i++) popAt[i] = t0 + (i - code.length) * 45; }   // a paste runs along the row
    code = next; input.value = next; wake(); pinta();
    if (code.length === n) aoCompletar?.(code);
  });
  input.addEventListener('focus', () => { focus = true; wake(); pinta(); });
  input.addEventListener('blur', () => { focus = false; pinta(); });
  // pressing the capsule splits it back into empty cells
  input.addEventListener('pointerdown', (e) => { if (phase === 'ok') { e.preventDefault(); code = ''; input.value = ''; phase = 'type'; fuse(0); input.focus(); } });
  pinta();
  return api;
}

// ---- Entrar: logo em cima, formulário no meio, foto da Daiane ocupando a outra metade (Figma "Entrar")
function cascaLogin(titulo, texto, ...conteudo) {
  const base = (typeof BASE_IMG === 'string' ? BASE_IMG : '');
  // foto e logo ficam paradas entre os passos (Entrar, código, senha): só o miolo troca
  const meioAtual = $app.querySelector(':scope > .login-split .login-meio');
  if (meioAtual) { poe(limpa(meioAtual), h('h1', null, titulo), texto && h('p', { class: 'login-txt' }, texto), conteudo); meioAtual.classList.remove('troca'); void meioAtual.offsetWidth; meioAtual.classList.add('troca'); return; }
  poe(limpa($app), h('div', { class: 'login-split' },
    h('div', { class: 'login-lado' },
      h('a', { class: 'marca', href: '#/' }, h('span', null, '[ '), 'aprumo', h('span', null, ' ]')),
      h('div', { class: 'login-meio' }, h('h1', null, titulo), texto && h('p', { class: 'login-txt' }, texto), conteudo)),
    h('div', { class: 'login-foto', style: `background-image:url('${base}img/login.jpg')`, role: 'img', 'aria-label': 'Daiane correndo numa trilha à beira-mar' })));
}
function telaLogin(modo = 'codigo') {
  if (modo === 'senha') return loginSenha();
  return loginCodigo();
}

// Passo 1: e-mail → envia o código (o e-mail também traz o botão). Passo 2: digita o código aqui mesmo.
function loginCodigo(emailIni = '') {
  const f = formulario([{ k: 'email', label: 'E-mail', tipo: 'email', req: true, cheio: true }], { email: emailIni }, async ({ email }) => {
    email = email.trim().toLowerCase();
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
    if (error) return toast(traduzErro(error.message), true);
    passoCodigo(email);
  }, 'Enviar código');
  cascaLogin('Entrar', 'Digite o e-mail que a Aprumo cadastrou. Enviamos um código de 6 números.', f,
    h('p', { class: 'login-rodape' }, 'Tem senha? ', h('a', { href: '#', class: 'acao trocar-senha', onclick: (e) => { e.preventDefault(); loginSenha(); } }, 'Entrar com senha')),
    modoDev() && h('a', { href: '#', class: 'pular-dev', onclick: (e) => { e.preventDefault(); passoCodigo('carolina@exemplo.com'); } }, 'Ver tela do código (modo dev)'));
  f.elements.email.setAttribute('autocomplete', 'email');
}

function passoCodigo(email) {
  const f = h('form', { class: 'form-codigo' });
  const otp = codigoUnico({ n: 6, aoCompletar: () => (f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true }))) });
  poe(f, otp.el);
  let ocupado = false;
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (ocupado) return;
    const token = otp.input.value.replace(/\D/g, '');
    if (token.length < 6) return toast('Digite o código completo.', true);
    ocupado = true; otp.checando();
    try {
      let { error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
      if (error) ({ error } = await sb.auth.verifyOtp({ email, token, type: 'signup' }));
      if (error) { otp.errou(); return toast(traduzErro(error.message), true); }
      otp.acertou();
      setTimeout(() => { location.hash = '#/'; }, 900);
    } finally { ocupado = false; }
  });
  cascaLogin('Digite o código', h('span', null, 'Enviamos um código de 6 números para ', h('strong', null, email), '.'), f,
    modoDev() && h('p', { class: 'login-rodape dev-dica' }, 'Modo dev: 123456 acerta, qualquer outro erra.'),
    h('p', { class: 'login-rodape' }, 'Não chegou? Olhe o spam ou ', h('a', { href: '#', class: 'acao', onclick: async (e) => { e.preventDefault(); const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } }); toast(error ? traduzErro(error.message) : 'Enviamos outro código.', !!error); } }, 'peça outro código'), '.'),
    h('p', { class: 'login-rodape' }, h('a', { href: '#', class: 'acao', onclick: (e) => { e.preventDefault(); loginCodigo(email); } }, 'Usar outro e-mail')));
  otp.input.focus();
}

function loginSenha() {
  const f = formulario([
    { k: 'email', label: 'E-mail', tipo: 'email', req: true, cheio: true },
    { k: 'senha', label: 'Senha', tipo: 'password', req: true, cheio: true },
  ], {}, async ({ email, senha }) => {
    const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha });
    if (error) return toast(traduzErro(error.message), true);
    location.hash = '#/';
  }, 'Entrar');
  cascaLogin('Entrar com senha', 'Use o e-mail cadastrado na Aprumo e a senha que você criou em Minha conta.', f,
    h('p', { class: 'login-rodape' }, 'Esqueceu ou ainda não criou? ', h('a', { href: '#', class: 'acao trocar-codigo', onclick: (e) => { e.preventDefault(); loginCodigo(); } }, 'Entrar com código por e-mail')));
  f.elements.email.setAttribute('autocomplete', 'email'); f.elements.senha.setAttribute('autocomplete', 'current-password');
}

// ── Notificações no celular (054, Daiane 08/12/2026) ─────────────────────────────────────────
// Cada pessoa ativa no próprio aparelho. No iPhone só funciona com o app instalado na tela inicial.
const b64ParaBytes = (b) => { const p = '='.repeat((4 - (b.length % 4)) % 4); const raw = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
const pushSuportado = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const instaladoNaTela = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
async function inscricaoAtual() { if (!pushSuportado()) return null; const reg = await navigator.serviceWorker.ready; return reg.pushManager.getSubscription(); }
async function ativarPush() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast('As notificações foram bloqueadas neste aparelho. Libere nas configurações do navegador.', true); return false; }
  const { data, error } = await sb.functions.invoke('push', { body: { acao: 'chave' } });
  if (error || !data?.chave) { toast('Não consegui ligar as notificações agora. Tente de novo em instantes.', true); return false; }
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ParaBytes(data.chave) });
  const j = sub.toJSON();
  await sb.from('push_inscricoes').delete().eq('endpoint', j.endpoint);
  const { error: e2 } = await sb.from('push_inscricoes').insert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, aparelho: navigator.userAgent.slice(0, 160) });
  if (e2) { toast(traduzErro(e2.message), true); return false; }
  sb.functions.invoke('push', { body: { acao: 'teste' } });
  toast('Notificações ligadas neste aparelho.');
  return true;
}
async function desativarPush() {
  const sub = await inscricaoAtual();
  if (sub) { await sb.from('push_inscricoes').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
  toast('Notificações desligadas neste aparelho.');
}
// cartão de ativação; compacto = convite curto no Início/Painel (some quando já está ligado ou quando a pessoa dispensa)
function blocoNotificacoes(compacto = false) {
  const caixa = h('div', { class: compacto ? 'card notif-convite' : 'card' });
  const texto = S.perfil?.papel === 'atleta'
    ? 'Receba no celular quando a equipe atualizar o seu treino, o seu manual, o planejamento ou um documento.'
    : 'Receba no celular as ocorrências e o que atletas e equipe registram no app.';
  const desenha = async () => {
    if (!pushSuportado()) {
      if (compacto) return caixa.remove();
      return poe(limpa(caixa), h('h2', null, 'Notificações no celular'),
        h('p', { class: 'mudo' }, ehIOS() && !instaladoNaTela() ? 'No iPhone, as notificações só funcionam com o app instalado: no Safari, toque em Compartilhar → Adicionar à Tela de Início, e abra a Aprumo pelo ícone.' : 'Este navegador não recebe notificações.'));
    }
    const sub = await inscricaoAtual();
    if (compacto && (sub || Notification.permission === 'denied' || localStorage.getItem('aprumo_notif_dispensa'))) return caixa.remove();
    const bt = h('button', { type: 'button', class: sub ? 'sec' : '', onclick: async () => { bt.disabled = true; try { if (sub) await desativarPush(); else await ativarPush(); } finally { desenha(); } } },
      sub ? 'Desligar neste aparelho' : 'Ativar notificações');
    poe(limpa(caixa), h('h2', null, compacto ? 'Avisos no celular' : 'Notificações no celular'),
      h('p', { class: 'mudo' }, sub ? 'Ligadas neste aparelho.' : Notification.permission === 'denied' ? 'Bloqueadas neste aparelho. Para ligar, libere as notificações da Aprumo nas configurações do navegador.' : texto),
      Notification.permission !== 'denied' && h('div', { class: 'acoes' }, bt,
        compacto && h('button', { type: 'button', class: 'leve', onclick: () => { try { localStorage.setItem('aprumo_notif_dispensa', '1'); } catch {} caixa.remove(); } }, 'Agora não')));
  };
  desenha();
  return caixa;
}

// ---- Minha conta (todos os perfis): criar ou trocar a senha
function telaConta() {
  const email = S.session.user.email;
  const temSenha = !!S.session.user.user_metadata?.tem_senha;
  const estado = h('span', { class: 'auto-salvo', 'aria-live': 'polite' }, temSenha ? 'A nova senha é salva quando as duas forem iguais' : 'A senha é salva quando as duas forem iguais');
  const marca = (txt, erro) => { estado.textContent = txt; estado.classList.toggle('erro', !!erro); estado.classList.toggle('ok', !erro && /^Senha salva/.test(txt)); };
  const f = formulario([
    { k: 'senha', label: temSenha ? 'Nova senha' : 'Criar senha', tipo: 'password', req: true, ajuda: 'Pelo menos 8 caracteres. Misture letras e números.' },
    { k: 'confirma', label: 'Repita a senha', tipo: 'password', req: true },
  ], {}, async ({ senha, confirma }) => {
    if (senha.length < 8) return marca('A senha precisa ter pelo menos 8 caracteres.', true);
    if (senha !== confirma) return marca('As duas senhas não são iguais.', true);
    marca('Salvando…');
    const { error } = await sb.auth.updateUser({ password: senha, data: { tem_senha: true } });
    if (error) return marca(traduzErro(error.message), true);
    marca('Senha salva. Na próxima vez, você pode entrar pela aba Senha.');
    f.reset();
  }, temSenha ? 'Trocar senha' : 'Criar senha');
  // sem botão: salva quando as duas senhas batem e a pessoa sai do campo (ou aperta Enter)
  f.querySelector('.acoes').hidden = true;
  const tenta = () => {
    const a = f.elements.senha.value, b = f.elements.confirma.value;
    if (!a && !b) return;
    if (!b) return marca(a.length < 8 ? 'Pelo menos 8 caracteres.' : 'Agora repita a senha.');
    if (a !== b) return marca('As duas senhas ainda não são iguais.', true);
    if (a.length < 8) return marca('A senha precisa ter pelo menos 8 caracteres.', true);
    f.requestSubmit();
  };
  f.addEventListener('focusout', (e) => { if (e.target.name === 'confirma' || (e.target.name === 'senha' && f.elements.confirma.value)) tenta(); });
  f.elements.confirma.addEventListener('input', () => { if (f.elements.confirma.value === f.elements.senha.value && f.elements.senha.value.length >= 8) marca('As senhas batem. Saia do campo ou aperte Enter para salvar.'); });
  f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); tenta(); } }, true);
  poe(limpa($app), h('div', { class: 'card', style: 'max-width:520px;margin:1rem auto' },
    h('h1', null, 'Minha conta'),
    blocoFoto(),
    h('p', null, 'E-mail de acesso: ', h('strong', null, email)),
    h('p', { class: 'mudo' }, temSenha ? 'Você já tem senha. Pode trocar abaixo.' : 'Hoje você entra com o código enviado por e-mail. Se preferir, crie uma senha: o código continua funcionando.'),
    estado, f), h('div', { style: 'max-width:520px;margin:1rem auto' }, blocoNotificacoes()));
  f.querySelectorAll('input[type=password]').forEach((i) => i.setAttribute('autocomplete', 'new-password'));
}

// Sem cadastro: mesma casca do Entrar (logo + foto), sem barra lateral, porque ainda não há nada para navegar
function telaPendente() {
  limpa($topo); document.getElementById('barra-baixo')?.remove(); document.querySelector('.aviso-instalar')?.remove();
  document.body.classList.remove('com-casca', 'com-nav');
  const sair = async (e) => { e.preventDefault(); await sb.auth.signOut(); location.hash = '#/'; };
  cascaLogin('Acesso em liberação', 'A equipe Aprumo precisa liberar o seu acesso. Se você já é atleta ou profissional da Aprumo, confirme com a Daiane qual e-mail foi cadastrado.',
    h('div', { class: 'pend-email' }, h('span', { class: 'mudo' }, 'Seu login foi criado com'), h('strong', null, S.session.user.email)),
    h('div', { class: 'pend-acoes' },
      h('button', { class: 'login-bt', onclick: () => { S.perfil = null; S.atleta = null; render(); } }, 'Já fui liberado, atualizar'),
      h('a', { class: 'botao sec login-bt', href: `https://wa.me/${WHATS}`, target: '_blank', rel: 'noopener' }, 'Falar com a Daiane')),
    h('p', { class: 'login-rodape' }, 'Entrou com o e-mail errado? ', h('a', { href: '#', class: 'acao', onclick: sair }, 'Sair e usar outro')));
}

// =====================================================================
// ADMIN
// =====================================================================
async function rotasAdmin() {
  const [r0, id, aba] = rota();
  if (r0 !== 'a') S.ultimaFicha = null;
  if (r0 === 'atletas') return adminAtletas();
  if (r0 === 'a' && id) return adminAtleta(id, aba || 'visao');
  if (r0 === 'equipe') return adminEquipe();
  if (r0 === 'produtos') return adminProdutos();
  if (r0 === 'calendario' && id === 'catalogo') return telaCatalogo();
  if (r0 === 'calendario') return adminCalendario();
  if (r0 === 'coletivos') return telaColetivos();
  if (r0 === 'ev' && id) return telaEvento(id);
  if (r0 === 'avisos') return telaAvisos();
  if (r0 === 'evolucao') return telaEvolucaoGeral();
  return adminPainel();
}

async function adminPainel() {
  const [parceiros, coletivos] = await Promise.all([
    q(sb.from('atualizacoes_parceiro').select('*,atletas(nome)').is('lido_em', null).order('criado_em', { ascending: false }).limit(20)),
    q(sb.from('eventos').select('*').gte('data', hoje()).order('data').limit(6)),
  ]);
  const [atletas, naoLidos, checkins, provas] = await Promise.all([
    q(sb.from('atletas').select('id,nome,status,plano,condicao,intervals_id,intervals_conectado_em').order('nome')),
    q(sb.from('relatorios').select('id,area,resumo,alertas,autor_nome,data_atendimento,atleta_id,atletas(nome)').is('lido_admin_em', null).order('criado_em', { ascending: false }).limit(30)),
    q(sb.from('checkins').select('*,atletas(nome)').gte('data', new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10)).order('data', { ascending: false }).limit(30)),
    q(sb.from('provas').select('*,atletas(nome)').gte('data', hoje()).order('data').limit(10)),
  ]);
  const ativos = atletas.filter((a) => a.status === 'ativo');
  const paraAprovar = atletas.filter((a) => a.status === 'em_analise');
  const qResp = paraAprovar.length ? await q(sb.from('questionario_respostas').select('atleta_id,questionario,concluido_em').in('atleta_id', paraAprovar.map((x) => x.id))) : [];
  const qFeitos = (id) => qResp.filter((r) => r.atleta_id === id && r.concluido_em).length;
  const atualizados = await q(sb.from('atletas').select('id,nome,perfil_atualizado_em').gte('perfil_atualizado_em', new Date(Date.now() - 7 * 864e5).toISOString()).order('perfil_atualizado_em', { ascending: false }));
  const sinais = (await dadosEvolucao(ativos)).filter((x) => x.sinais.some((s2) => s2[0] !== 'info'));
  const compl = await dadosCompletude(ativos.map((x) => x.id));
  const dorAlta = checkins.filter((c) => (c.dor ?? 0) >= 5).length;
  const link = (href, txt) => h('a', { href, class: 'botao leve mini' }, txt);

  // Precisa da sua atenção: uma lista só, do mais urgente para o menos
  const atencao = [
    ...paraAprovar.map((a) => itemLista({ nome: a.nome, sub: `Cadastro esperando aprovação · questionários ${qFeitos(a.id)} de 2`,
      acao: h('a', { class: 'botao sec mini', href: `#/a/${a.id}/ficha` }, 'Revisar') })),
    ...sinais.map((x) => itemLista({ nome: x.a.nome, alerta: x.sinais.some((s2) => s2[0] === 'critico'), sub: x.sinais.filter((s2) => s2[0] !== 'info').map((s2) => s2[1]).join(' · '), acao: link(`#/a/${x.a.id}/evolucao`, 'Ver ficha') })),
    ...naoLidos.map((r) => itemLista({ nome: r.autor_nome || AREAS[r.area] || 'Relatório', alerta: !!r.alertas,
      sub: `Relatório de ${(AREAS[r.area] || r.area || '').toLowerCase()} sobre ${(r.atletas?.nome || '').split(' ')[0]}${r.alertas ? ', com alerta' : ''}`, acao: link(`#/a/${r.atleta_id}/relatorios`, 'Abrir') })),
    ...parceiros.map((u) => {
      const det = h('div', { class: 'item-det', hidden: true }, cartaoAtualizacao(u, true, () => adminPainel()));
      return h('div', null, itemLista({ nome: u.parceiro_nome || 'Parceiro', sub: `Recado sobre ${(u.atletas?.nome || 'atleta').split(' ')[0]} · ${fmtData((u.criado_em || '').slice(0, 10))}`,
        acao: h('button', { type: 'button', class: 'leve mini', onclick: () => { det.hidden = !det.hidden; } }, 'Ler') }), det);
    }),
    ...atualizados.map((a) => itemLista({ nome: a.nome, sub: `Atualizou o perfil · ${fmtDataHora(a.perfil_atualizado_em)}`, acao: link(`#/a/${a.id}/ficha`, 'Ver ficha') })),
    // item 10: Diagnóstico ou Relatório de personalidade escondido do atleta
    ...ativos.flatMap((a) => (compl.get(a.id)?.docsOcultos || []).map((d) => itemLista({ nome: a.nome, alerta: true, sub: `"${d.titulo}" está oculto para o atleta`, acao: link(`#/a/${a.id}/documentos`, 'Revisar') }))),
  ];
  // item 9: preenchimento por atleta, do menos para o mais completo
  const linhasCompl = ativos.map((a) => ({ a, c: compl.get(a.id) })).filter((x) => x.c).sort((x, y) => x.c.pct - y.c.pct || x.a.nome.localeCompare(y.a.nome));
  const resumoFalta = (c) => {
    const g = {}; for (const x of c.faltam) g[x.grupo] = (g[x.grupo] || 0) + 1;
    const partes = [];
    if (g['Seu manual (atleta)']) partes.push(`${g['Seu manual (atleta)']} seç${g['Seu manual (atleta)'] === 1 ? 'ão' : 'ões'} do manual abaixo de 700`);
    if (c.semEstagio) partes.push('estágio a confirmar');
    if (g.Provas) partes.push(`${g.Provas} prova${g.Provas === 1 ? '' : 's'} sem estratégia`);
    if (g.Direcionamento) partes.push(`direcionamento faltando: ${c.faltam.filter((x) => x.grupo === 'Direcionamento').map((x) => x.rot.toLowerCase()).join(', ')}`);
    const peOutros = c.faltam.filter((x) => x.grupo === 'Perfil para a equipe' && !/percebe/.test(x.rot)).length;
    if (peOutros) partes.push(`${peOutros} campo${peOutros === 1 ? '' : 's'} do perfil para a equipe`);
    if (c.docsOcultos.length) partes.push('documento oculto');
    return partes.length ? partes.join(' · ').replace(/^./, (x) => x.toUpperCase()) : 'Completo';
  };
  const blocoCompl = linhasCompl.length ? h('section', { class: 'bloco completude-painel', style: 'margin-top:28px' },
    h('div', { class: 'linha entre bloco-tit' }, h('h2', null, 'Preenchimento dos atletas'), dica('Como é calculado', 'Itens no mínimo do Manual de Preenchimento: as 12 seções de "Seu manual" com 700 caracteres ou mais e as perguntas; o perfil para a equipe (estágio "A confirmar" conta como aberto); estratégia de cada prova futura; direcionamento de cada área contratada.')),
    h('div', { class: 'lista' }, linhasCompl.map(({ a, c }) => h('a', { class: 'item compl-item', href: `#/a/${a.id}/visao` },
      h('div', { class: 'item-txt' }, h('strong', null, a.nome), h('div', { class: 'mudo', style: 'font-size:13px' }, resumoFalta(c))),
      h('span', { class: 'compl-num' }, barraPct(c.pct), h('strong', { style: `color:${corPct(c.pct)}` }, `${c.pct}%`)))))) : null;

  // Próximos: coletivos e provas na mesma linha do tempo
  const proximos = [
    ...coletivos.map((e) => ({ data: e.data, titulo: e.titulo, sub: ['Coletivo', kmAlt(e) || e.local].filter(Boolean).join(' · '), href: `#/ev/${e.id}` })),
    ...provas.map((p) => ({ data: p.data, titulo: p.nome, sub: `Prova de ${(p.atletas?.nome || '').split(' ')[0]}${funcaoDe(p) ? ' · ' + FUNCOES[funcaoDe(p)].toLowerCase() : ''}`, href: `#/a/${p.atleta_id}/provas`, logo: true })),
  ].sort((x, y) => (x.data < y.data ? -1 : 1)).slice(0, 6);

  const tile = (rot, n, alerta) => h('div', { class: 'tile' }, h('div', { class: 'tile-rot' }, rot), h('div', { class: 'tile-num' }, String(n), alerta && n > 0 && h('i', { class: 'ponto' })));
  poe(limpa($app),
    h('div', { class: 'cabeca' },
      h('div', null, h('div', { class: 'mudo eyebrow' }, dataLonga()), h('h1', null, `${saudacao()}, ${(S.perfil?.nome || '').split(' ')[0]}`)),
      h('a', { class: 'botao criar', href: '#/atletas/convidar', 'aria-label': 'Convidar atleta' }, icone('plus', 16), h('span', { class: 'rot' }, 'Convidar atleta'))),
    blocoNotificacoes(true),
    h('div', { class: 'tiles' }, tile('Atletas ativos', ativos.length), tile('Relatórios para ler', naoLidos.length), tile('Dor 5 ou mais', dorAlta, true), tile('Recados de parceiro', parceiros.length)),
    h('p', { class: 'nota' }, 'Dor: check-ins dos últimos 14 dias.'),
    h('div', { class: 'colunas' },
      h('section', null, h('h2', null, 'Precisa da sua atenção'), atencao.length ? h('div', { class: 'lista' }, atencao) : vazio('Nada pendente. Tudo em dia.')),
      h('aside', null, h('div', { class: 'linha entre', style: 'margin-bottom:16px' }, h('h2', { style: 'margin:0' }, 'Próximos'), link('#/calendario', 'Calendário')),
        proximos.length ? h('div', { class: 'lista' }, proximos.map((x) => { const [d, m] = diaMes(x.data); return h('a', { class: 'item prox', href: x.href },
          h('span', { class: 'data' }, h('b', null, d), m), h('div', { class: 'item-txt' }, h('strong', null, x.titulo), h('div', { class: 'mudo' }, x.sub)), x.logo && logoProva(x.titulo, 40)); }))
          : vazio('Nada marcado.'))),
    blocoCompl);
  contaNumeros();
}

async function adminAtletas() {
  const lista = await q(sb.from('atletas').select('*').order('nome'));
  const convite = h('div', { class: 'card', style: 'display:none' }, h('h2', null, 'Convidar atleta'),
    h('p', { class: 'mudo' }, 'Você informa só o e-mail. O atleta entra com ele, aceita os termos e preenche o próprio cadastro. Quando ele enviar, o cadastro cai no seu painel para aprovação.'),
    formulario([
      { k: 'email', label: 'E-mail do atleta', tipo: 'email', req: true },
      { k: 'nome', label: 'Nome (opcional)' },
      { k: 'telefone', label: 'WhatsApp (opcional, para enviar o convite)' },
      { k: 'indicado_por', label: 'Indicado por (opcional)' },
    ], {}, async (v) => {
      v.email = v.email.toLowerCase();
      const nome = v.nome || v.email.split('@')[0];
      const a = await q(sb.from('atletas').insert({ email: v.email, nome, telefone: v.telefone, indicado_por: v.indicado_por, status: 'pre_cadastro', condicao: 'pago' }).select().single());
      mostrarConvite(a, convite);
    }, 'Gerar convite'));
  const novo = h('div', { class: 'card', style: 'display:none' }, h('h2', null, 'Cadastrar manualmente'),
    h('p', { class: 'mudo' }, 'Só o essencial para abrir o cadastro. O resto entra depois da entrevista, na ficha e nas outras abas. O e-mail cadastrado aqui é o que o atleta usa para entrar.'),
    formulario(camposFicha().filter((c) => ['nome', 'email', 'telefone', 'nascimento', 'sexo', 'modalidade', 'plano', 'condicao', 'inicio', 'indicado_por'].includes(c.k)), { status: 'ativo', condicao: 'pago', inicio: hoje() }, async (v) => {
      if (v.email) v.email = v.email.toLowerCase();
      v.categoria = categoriaCBAT(v.nascimento, v.sexo)?.cat || null;
      const a = await q(sb.from('atletas').insert(v).select().single());
      toast('Atleta cadastrado.');
      location.hash = `#/a/${a.id}/equipe`;
    }, 'Cadastrar atleta'));
  if (rota()[1] === 'convidar') convite.style.display = 'block';
  const ativos = lista.filter((a) => a.status === 'ativo').length;
  let filtro = 'todos', busca = '';
  const oauth = true; // coluna e filtro valem nos dois modos (login ou ID informado)
  const semRelogio = (a) => a.status === 'ativo' && !relogioLigado(a) && a.relogio !== 'nenhum';
  const tabela = h('div');
  const filtros = h('div');
  const desenha = () => {
    const termo = busca.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const vis = lista.filter((a) => (filtro === 'todos' || (filtro === 'ativos' ? a.status === 'ativo' : filtro === 'semrelogio' ? semRelogio(a) : ['pre_cadastro', 'em_analise'].includes(a.status))))
      .filter((a) => !termo || (a.nome || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(termo) || (a.email || '').toLowerCase().includes(termo));
    poe(limpa(filtros), segmentado([['todos', 'Todos'], ['ativos', 'Ativos'], ['aguardando', 'Aguardando'], ...(oauth ? [['semrelogio', `Sem relógio (${lista.filter(semRelogio).length})`]] : [])], filtro, (v) => { filtro = v; desenha(); }, 'atletas'));
    poe(limpa(tabela), vis.length ? h('table', { class: 'tabela lista-atletas' },
      h('thead', null, h('tr', null, ['Atleta', 'Acompanhamento', 'Modalidade', oauth && 'Relógio', 'Status'].filter(Boolean).map((t) => h('th', null, t)))),
      h('tbody', null, vis.map((a) => h('tr', { class: 'click', onclick: () => (location.hash = `#/a/${a.id}`) },
        h('td', null, h('span', { class: 'quem-linha' }, avatar(a.nome, a.usuario_id, 'g36'), h('strong', null, a.nome))),
        h('td', { class: 'mudo' }, PLANOS[a.plano] || '—'), h('td', { class: 'mudo' }, MODALIDADES[a.modalidade] || '—'),
        oauth && h('td', { class: 'mudo', style: 'white-space:nowrap' }, relogioLigado(a) ? pontoTexto(['var(--verde)', intervalsOAuth() ? 'Conectado' : 'ID informado']) : a.relogio === 'nenhum' ? 'Não usa' : a.status === 'ativo' ? 'Não conectado' : '—'),
        h('td', null, pontoTexto(statusAtleta(a)))))))
      : vazio(filtro === 'semrelogio' ? 'Todos os atletas ativos já conectaram o relógio.' : lista.length ? 'Nenhum atleta com esse filtro.' : 'Nenhum atleta cadastrado ainda.', { icone: 'users', titulo: filtro === 'semrelogio' ? 'Todo mundo conectado' : 'Nenhum atleta aqui' }));
    // lembrete pronto para mandar a quem falta conectar
    if (filtro === 'semrelogio' && vis.length) tabela.prepend(h('div', { class: 'rl-lembrete' },
      h('span', { class: 'mudo' }, 'Mande o link do passo a passo para quem ainda não conectou.'),
      h('button', { class: 'sec mini', onclick: async () => {
        const texto = `Oi! Conecte o seu relógio na Aprumo para a equipe acompanhar os seus treinos. São 3 passos, uma vez só: ${location.origin}${location.pathname}#/eu/relogio`;
        try { await navigator.clipboard.writeText(texto); toast('Lembrete copiado. É só colar no WhatsApp.'); } catch { toast(texto); }
      } }, 'Copiar lembrete')));
    rotulaTabelas(tabela);
  };
  const campoBusca = h('label', { class: 'busca' }, icone('search', 18), h('input', { type: 'search', placeholder: 'Buscar atleta', 'aria-label': 'Buscar atleta', oninput: (e) => { busca = e.target.value; desenha(); } }));
  poe(limpa($app),
    h('div', { class: 'cabeca' },
      h('div', null, h('div', { class: 'mudo eyebrow' }, `${lista.length} atleta${lista.length === 1 ? '' : 's'} · ${ativos} ativo${ativos === 1 ? '' : 's'}`), h('h1', null, 'Atletas')),
      h('div', { class: 'linha cabeca-acoes' },
        h('a', { href: '#', class: 'botao leve so-desktop', onclick: (e) => { e.preventDefault(); novo.style.display = 'block'; convite.style.display = 'none'; } }, 'Cadastrar manualmente'),
        h('button', { class: 'criar', 'aria-label': 'Convidar atleta', onclick: () => { convite.style.display = 'block'; novo.style.display = 'none'; } }, icone('plus', 16), h('span', { class: 'rot' }, 'Convidar atleta')))),
    convite, novo,
    h('div', { class: 'filtros' }, campoBusca, filtros),
    tabela);
  desenha();
}

function camposFicha() {
  return [
    { k: 'nome', label: 'Nome', req: true, sec: 'Dados pessoais' },
    { k: 'nascimento', label: 'Nascimento', tipo: 'date' },
    { k: 'sexo', label: 'Sexo', tipo: 'select', opcoes: [['F', 'Feminino'], ['M', 'Masculino']], ajuda: 'Usado para a categoria CBAT.' },
    { k: 'cidade', label: 'Cidade' },
    { k: 'email', label: 'E-mail de acesso', tipo: 'email', sec: 'Contato e acesso', secDesc: 'O e-mail é o que o atleta usa para entrar no app.' },
    { k: 'telefone', label: 'WhatsApp' },
    { k: 'plano', label: 'Tipo de acompanhamento', tipo: 'select', opcoes: opcoes(PLANOS), sec: 'Acompanhamento', ajuda: 'Só identifica o formato. O que libera profissionais e serviços é o produto, na aba Serviços.' },
    { k: 'condicao', label: 'Condição', tipo: 'select', opcoes: opcoes(CONDICOES), vazio: false },
    { k: 'status', label: 'Status', tipo: 'select', opcoes: opcoes(STATUS), vazio: false },
    { k: 'inicio', label: 'Início', tipo: 'date' },
    { k: 'fim', label: 'Fim previsto', tipo: 'date' },
    { k: 'indicado_por', label: 'Indicado por', ajuda: 'Quem trouxe este atleta (parceiro, assessoria, atleta, Instagram…).' },
    { k: 'modalidade', label: 'Modalidade', tipo: 'select', opcoes: opcoes(MODALIDADES), sec: 'Corrida' },
    { k: 'inicio_corrida', label: 'Começou a correr em', tipo: 'date', ajuda: 'O atleta informa mês e ano; o dia fica como 01.' },
    { k: 'objetivo', label: 'Objetivo principal', tipo: 'textarea', linhas: 3 },
    { k: 'provas_alvo', label: 'Provas-alvo (nome, data, distância)', tipo: 'textarea', linhas: 3 },
    { k: 'treino_atual', label: 'Como treina hoje', tipo: 'textarea', linhas: 3 },
    { k: 'saude', label: 'Saúde: lesões, dores, cirurgias, condições', tipo: 'textarea', linhas: 3, sec: 'Saúde e rotina' },
    { k: 'historico', label: 'Histórico esportivo e de saúde relevante', tipo: 'textarea' },
    { k: 'rotina', label: 'Rotina (trabalho, família, horários disponíveis)', tipo: 'textarea', linhas: 3 },
    { k: 'como_conheceu', label: 'Como conheceu a Aprumo (resposta do atleta)', sec: 'Nas palavras do atleta' },
    { k: 'relato_livre', label: 'O que o atleta quis contar (espaço livre)', tipo: 'textarea', linhas: 3 },
  ];
}

// Abas da ficha: as cinco principais no segmentado; o resto num dropdown "Mais" (nunca dois segmentados).
const ABAS_FICHA = [['visao', 'Visão geral'], ['evolucao', 'Evolução'], ['avaliacao', 'Avaliação física'], ['checkins', 'Check-ins'], ['treino', 'Treino'], ['provas', 'Provas']];
const ABAS_FICHA_MAIS = [['ficha', 'Ficha'], ['fisio_aval', 'Avaliação fisioterapêutica'], ['recuperacao', 'Recuperação'], ['servicos', 'Serviços'], ['equipe', 'Equipe'], ['mural', 'Mural da equipe'], ['historia', 'História no esporte'], ['plano', 'Planejamento'], ['alimentacao', 'Alimentação'], ['exercicios', 'Exercícios'], ['briefings', 'Direcionamento da equipe'], ['perfil', 'Perfil (Eneagrama)'], ['documentos', 'Documentos'], ['relatorios', 'Relatórios']];
// Menus suspensos fecham com um clique fora
document.addEventListener('click', (e) => { if (!e.target.closest('.mais-wrap, #barra-baixo, .menu-escuro')) document.querySelectorAll('.menu-escuro, .mais-menu').forEach((m) => { m.hidden = true; m._wrap?.classList.remove('aberto'); }); });
function abasComMais(principais, mais, atual, base) {
  const naMais = mais.find(([k]) => k === atual);
  const menu = h('div', { class: 'menu-escuro', hidden: true }, mais.map(([k, l]) => h('a', { href: `${base}/${k}`, class: k === atual ? 'ativo' : '' }, l)));
  const bt = h('button', { type: 'button', class: 'mais-abas' + (naMais ? ' ativo' : ''), 'aria-haspopup': 'true', onclick: (e) => { e.stopPropagation(); alternaMenu(menu, bt, false); } },
    naMais ? naMais[1] : 'Mais', icone('chevron', 16));
  return h('div', { class: 'abas-linha' }, abas(principais, atual, base), h('div', { class: 'mais-wrap' }, bt, menu));
}
const COR_AREA = { treino: 'var(--terra)', nutri: 'var(--dourado)', fisio: 'var(--verde)', sono: '#5B6BA8', recuperacao: '#3E8A93', mentoria: '#7A5A8C', perfil: '#7A5A8C', planejamento: 'var(--terra)' };

async function adminAtleta(id, aba) {
  const hash0 = location.hash, a = await q(sb.from('atletas').select('*').eq('id', id).maybeSingle());
  if (location.hash !== hash0) return;   // já foi para outra tela
  if (!a) { poe(limpa($app), vazio('Atleta não encontrado.')); return; }
  const corpo = h('div', { class: 'entra-filhos' });
  const mesmo = S.ultimaFicha === id; S.ultimaFicha = id;
  const statusCor = { ativo: 'var(--verde)', em_analise: 'var(--dourado)', pre_cadastro: 'var(--dourado)', pausado: 'var(--cinza)', encerrado: 'var(--cinza)' }[a.status];
  const resumo = [STATUS[a.status], categoriaCBAT(a.nascimento, a.sexo)?.cat, MODALIDADES[a.modalidade], PLANOS[a.plano], CONDICOES[a.condicao]].filter(Boolean).join(' · ');
  const barraAbas = abasComMais(ABAS_FICHA, ABAS_FICHA_MAIS, aba, `#/a/${id}`);
  poe(corpo, esqueleto(aba));
  poe(limpa($app),
    h('nav', { class: 'crumbs' }, h('a', { href: '#/atletas', class: 'acao' }, 'Atletas'), h('span', null, '/'), h('span', { class: 'crumb-atual' }, a.nome),
      h('a', { href: `#/a/${id}/ficha`, class: 'botao leve mini so-celular crumb-editar' }, 'Editar ficha')),
    h('div', { class: 'cabeca ficha-cab' },
      h('h1', null, a.nome),
      h('div', { class: 'linha cabeca-acoes' },
        h('a', { href: `#/a/${id}/ficha`, class: 'botao leve so-desktop' }, 'Editar ficha'),
        h('a', { class: 'botao criar', href: `#/a/${id}/relatorios/novo`, 'aria-label': 'Novo relatório' }, icone('plus', 16), h('span', { class: 'rot' }, 'Novo relatório')))),
    h('div', { class: 'status-linha mudo' }, h('i', { class: 'ponto', style: `background:${statusCor}` }), resumo),
    barraAbas,
    corpo);
  if (mesmo) [...$app.children].forEach((x) => { if (x !== corpo) x.classList.add('sem-entrada'); });
  const mapa = {
    visao: () => adminVisao(a, corpo),
    ficha: () => adminFicha(a, corpo),
    plano: () => secaoPlanos(a, corpo, true),
    provas: () => secaoProvas(a, corpo, true),
    equipe: () => adminEquipeAtleta(a, corpo),
    mural: () => secaoMural(a, corpo),
    evolucao: () => secaoEvolucao(a, corpo, 'equipe'),
    historia: () => secaoHistoria(a, corpo, true),
    briefings: () => adminBriefings(a, corpo),
    perfil: () => adminDiagnostico(a, corpo),
    diagnostico: () => adminDiagnostico(a, corpo),
    servicos: () => adminServicos(a, corpo),
    avaliacao: () => secaoAvaliacoes(a, corpo, true),
    fisio_aval: () => secaoAvaliacaoFisio(a, corpo),
    recuperacao: () => secaoRecuperacao(a, corpo),
    prescricoes: () => secaoPrescricoes(a, corpo),
    alimentacao: () => secaoPrescricoes(a, corpo, 'nutri'),
    exercicios: () => secaoPrescricoes(a, corpo, 'fisio'),
    treino: () => secaoTreino(a, corpo),
    relatorios: () => secaoRelatorios(a, corpo, { podeEscrever: true, areas: Object.keys(AREAS) }),
    documentos: () => secaoDocumentos(a, corpo, { podeEnviar: true }),
    checkins: () => secaoCheckins(a, corpo, false),
  };
  await (mapa[aba] || mapa.visao)();
}

// Barra segmentada (check-in): n segmentos, os preenchidos em terra (dor em tinta).
function barraSeg(valor, max, escura) {
  return h('span', { class: 'seg' + (max > 5 ? ' fino' : '') }, Array.from({ length: max }, (_, i) => h('i', { class: i < (valor ?? 0) ? (escura ? 'on escuro' : 'on') : '' })));
}

// ---- Visão geral da ficha: último check-in, relatórios recentes, semana, provas e roteiro
async function adminVisao(a, corpo) {
  const ini = segunda(hoje()); const fimD = new Date(ini + 'T12:00:00'); fimD.setDate(fimD.getDate() + 6); const fim = fimD.toISOString().slice(0, 10);
  const [chks, rels, sess, provas, rot] = await Promise.all([
    q(sb.from('checkins').select('*').eq('atleta_id', a.id).order('data', { ascending: false }).limit(2)),
    q(sb.from('relatorios').select('id,area,resumo,alertas,autor_nome,data_atendimento,criado_em').eq('atleta_id', a.id).order('data_atendimento', { ascending: false }).order('criado_em', { ascending: false })),
    q(sb.from('sessoes_treino').select('data,feito,tipo,adaptado,adaptacao_ok,adaptacao_tipo').eq('atleta_id', a.id).gte('data', ini).lte('data', fim)),
    q(sb.from('provas').select('*').eq('atleta_id', a.id).gte('data', hoje()).order('data').limit(3)),
    roteiroAtleta(a),
  ]);
  const compl = (await dadosCompletude([a.id])).get(a.id);
  const [c, ant] = chks;
  const linhaCi = (rot, v, max, escura) => h('div', { class: 'ci-linha' }, h('span', null, rot), barraSeg(v, max, escura), h('span', { class: 'ci-val' }, h('b', null, v ?? '—'), `/${max}`));
  const checkin = h('section', { class: 'bloco' },
    h('div', { class: 'linha entre bloco-tit' }, h('h2', null, 'Último check-in'), c && h('span', { class: 'mudo' }, new Date(c.data + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', ''))),
    c ? [
      linhaCi('Sono', c.sono, 4), linhaCi('Energia', c.energia, 4), linhaCi('Motivação', c.motivacao, 4), linhaCi('Esforço da semana', c.carga, 10), linhaCi('Dor', c.dor, 10, true),
      c.comentario && h('div', { class: 'comentario' }, c.comentario),
      h('div', { class: 'linha entre', style: 'margin-top:12px' }, h('span', { class: 'mudo', style: 'font-size:12px' }, ant ? `Check-in anterior: dor ${ant.dor ?? '—'} (${fmtData(ant.data)})` : ''), h('a', { class: 'botao leve mini', href: `#/a/${a.id}/evolucao` }, 'Ver evolução')),
    ] : vazio('Ainda não fez check-in.'));
  const relat = h('section', { class: 'bloco' },
    h('div', { class: 'linha entre bloco-tit' }, h('h2', null, 'Relatórios recentes'), rels.length > 3 && h('a', { class: 'botao leve mini ver-mais', href: `#/a/${a.id}/relatorios` }, `Ver os ${rels.length}`, icone('chevron-right', 14))),
    rels.length ? h('div', { class: 'lista' }, rels.slice(0, 3).map((r) => { const [d, m] = diaMes(r.data_atendimento || r.criado_em.slice(0, 10)); return h('a', { class: 'item prox', href: `#/a/${a.id}/relatorios` },
      h('span', { class: 'data' }, h('b', null, d), m),
      h('div', { class: 'item-txt' }, h('div', { class: 'rel-tit' }, h('i', { class: 'ponto', style: `background:${COR_AREA[r.area] || 'var(--cinza)'}` }), h('strong', null, AREAS[r.area] || r.area), h('span', { class: 'mudo' }, r.autor_nome || ''), r.alertas && h('span', { class: 'chip alerta' }, 'alerta')),
        h('div', { class: 'rel-txt' }, (r.resumo || '').length > 180 ? r.resumo.slice(0, 178) + '…' : r.resumo || ''))); })) : vazio('Nenhum relatório ainda.', { icone: 'file', titulo: 'Sem relatórios' }));
  const previstas = sess.filter((x) => x.tipo !== 'descanso'); const feitas = previstas.filter(contaComoFeito).length;
  const semana = h('section', { class: 'bloco' }, h('h2', null, 'Semana de treino'),
    previstas.length ? [h('span', { class: 'seg largo' }, previstas.map((x) => h('i', { class: contaComoFeito(x) ? 'on' : '' }))), h('div', { class: 'mudo', style: 'font-size:13px;margin-top:12px' }, `${feitas} de ${previstas.length} treinos feitos`)]
      : h('div', { class: 'mudo', style: 'font-size:13px' }, 'Nenhum treino lançado nesta semana.'));
  const provasB = h('section', { class: 'bloco' }, h('h2', null, 'Próximas provas'),
    provas.length ? h('div', { class: 'lista-provas' }, provas.map((p) => { const f = funcaoDe(p); return h('a', { class: 'prova-mini', href: `#/a/${a.id}/provas` }, logoProva(p.nome, 48),
      h('div', null, h('strong', null, p.nome), h('div', { class: f === 'alvo' ? 'alvo' : 'mudo' }, `${fmtCurta(p.data)}${f ? ' · ' + FUNCOES[f].toLowerCase() : ''}`))); })) : h('div', { class: 'mudo', style: 'font-size:13px' }, 'Nenhuma prova marcada.'));
  const ocorrCard = cartaoOcorrencias(a, await ocorrenciasAbertas(a.id), { podeResolver: true, aoMudar: () => adminVisao(a, corpo) });
  poe(limpa(corpo), ocorrCard, h('div', { class: 'colunas visao' }, h('div', { class: 'col-principal' }, checkin, relat), h('aside', null, semana, provasB, rot, cartaoCompletude(a, compl))));
}
const fmtCurta = (d) => { const [dd, m] = diaMes(d); return `${Number(dd)} ${m}`; };

async function adminFicha(a, corpo) {
  const { data: dir } = await sb.rpc('direitos', { p_atleta: a.id });
  const servicos = dir || [];
  const caixaServ = h('div', { class: 'ficha-serv' + (servicos.length ? '' : ' vazio-serv') },
    h('div', null, h('div', { class: 'mudo', style: 'font-size:12px;font-weight:500;margin-bottom:4px' }, 'Serviços vigentes'),
      servicos.length ? h('div', { style: 'font-size:14px' }, Object.keys(DIREITOS).filter((d) => servicos.includes(d)).map((d) => DIREITOS[d]).join(' · '))
        : h('div', { style: 'font-size:14px' }, 'Nenhum produto vigente. Sem produto, não dá para vincular profissionais.')),
    h('a', { class: servicos.length ? 'botao leve mini serv-ver' : 'botao mini', href: `#/a/${a.id}/servicos` }, servicos.length ? 'Ver em Serviços' : 'Adicionar produto'));
  const banner = a.status === 'em_analise'
    ? h('div', { class: 'card briefing-box' }, h('h2', null, 'Cadastro enviado pelo atleta'),
        h('p', null, `Recebido em ${fmtDataHora(a.cadastro_enviado_em)}. Revise os dados abaixo, defina o tipo de acompanhamento e a condição, adicione o produto na aba Serviços e aprove.`),
        h('button', { onclick: async () => {
          if (!a.plano) return toast('Defina o tipo de acompanhamento na ficha antes de aprovar.', true);
          if (!servicos.length) return toast('Adicione o produto do atleta na aba Serviços antes de aprovar.', true);
          if (!a.treino_origem) toast('Lembrete: defina quem prescreve o treino na aba Equipe.');
          await q(sb.from('atletas').update({ status: 'ativo', aprovado_em: new Date().toISOString() }).eq('id', a.id));
          toast('Cadastro aprovado. O atleta já acessa o app.'); render();
        } }, 'Aprovar cadastro'))
    : a.status === 'pre_cadastro'
      ? h('div', { class: 'card briefing-box' }, h('strong', null, 'Convite enviado. '), a.usuario_id ? 'O atleta já entrou e está preenchendo o cadastro.' : 'O atleta ainda não entrou.', ' ',
          h('button', { class: 'sec mini', onclick: (ev) => mostrarConvite(a, ev.target.parentElement) }, 'Ver convite'))
      : null;
  const acesso = a.usuario_id ? (a.consentimento_lgpd_em ? ['var(--verde)', `Aceite LGPD em ${fmtDataHora(a.consentimento_lgpd_em)}`] : ['var(--dourado)', 'Entrou, mas ainda não deu o aceite LGPD']) : ['var(--cinza)', 'Ainda não fez o primeiro acesso'];
  const form = formulario(camposFicha(), a, async (v) => {
    if (v.email) v.email = v.email.toLowerCase();
    v.categoria = categoriaCBAT(v.nascimento, v.sexo)?.cat || null;
    await q(sb.from('atletas').update(v).eq('id', a.id));
    toast('Ficha salva.');
    render();
  }, 'Salvar ficha', h('button', { type: 'button', class: 'leve', onclick: () => { location.hash = `#/a/${a.id}`; } }, 'Cancelar'));
  form.classList.add('form-ficha');
  poe(limpa(corpo), banner,
    h('div', { class: 'linha entre bloco-tit' }, h('h2', null, 'Ficha do atleta'), pontoTexto(acesso)),
    caixaServ,
    form,
    cartaoMarcasAdmin(a),
    h('div', { class: 'zona-perigo' },
      h('div', null, h('strong', null, 'Apagar atleta'), h('div', { class: 'mudo' }, 'Apaga a ficha e todo o histórico: relatórios, documentos e check-ins. Não dá para desfazer.')),
      h('button', { type: 'button', class: 'perigo mini', onclick: async () => {
        if (!await confirma(`Apagar ${a.nome} e TODO o histórico (relatórios, documentos, check-ins)? Não dá para desfazer.`)) return;
        await apagarArquivosAtleta(a.id);
        await q(sb.from('atletas').delete().eq('id', a.id));
        toast('Atleta apagado.'); location.hash = '#/atletas';
      } }, 'Apagar atleta')));
}

// LGPD: ao apagar o atleta, apaga também os arquivos dele no storage (documentos, originais de planilha).
async function apagarArquivosAtleta(id) {
  const caminhos = [];
  const varre = async (pasta) => {
    const { data } = await sb.storage.from('documentos').list(pasta, { limit: 1000 });
    for (const x of data || []) { const c = `${pasta}/${x.name}`; if (x.id) caminhos.push(c); else await varre(c); }
  };
  await varre(id); await varre(`parceiro/${id}`);
  for (let i = 0; i < caminhos.length; i += 100) await sb.storage.from('documentos').remove(caminhos.slice(i, i + 100));
  return caminhos.length;
}

async function adminEquipeAtleta(a, corpo) {
  const [vinculos, profs, dir] = await Promise.all([
    q(sb.from('vinculos').select('*,perfis(nome,organizacao)').eq('atleta_id', a.id).order('criado_em', { ascending: false })),
    q(sb.from('perfis').select('id,nome,area,areas,organizacao').eq('papel', 'profissional').eq('ativo', true).order('nome')),
    q(sb.rpc('direitos', { p_atleta: a.id })),
  ]);
  const admins = await q(sb.from('perfis').select('id,nome,area,areas').eq('papel', 'admin').eq('ativo', true));
  const direitos = dir || [];
  limpa(corpo);
  for (const ad of admins) {
    const suas = areasDe(ad);
    poe(corpo, h('div', { class: 'card' }, h('div', { class: 'linha entre' },
      h('div', { class: 'linha' }, h('strong', null, ad.nome), h('span', { class: 'mudo' }, 'admin'),
        suas.filter((x) => direitos.includes(x)).map(chipArea),
        !suas.some((x) => direitos.includes(x)) && h('span', { class: 'mudo' }, 'Nenhuma das suas áreas contratada por este atleta')),
      h('a', { href: '#/equipe', class: 'mudo' }, 'Suas áreas: ' + (suas.map((x) => AREAS[x]).join(', ') || '—')))));
  }
  // Planejamento, Pilar Mental e Perfil também podem ter um profissional (ex.: o login de especialista da Daiane, separado do admin).
  for (const area of [...AREAS_EQUIPE, ...AREAS_DAIANE.filter((x) => profs.some((p) => areasDe(p).includes(x)))]) {
    const atual = vinculos.find((v) => v.area === area && v.ativo);
    if (!direitos.includes(area)) {
      poe(corpo, h('div', { class: 'card', style: 'opacity:.6' }, h('div', { class: 'linha entre' }, h('div', { class: 'linha' }, chipArea(area), h('span', { class: 'mudo' }, 'Não contratado')),
        atual ? h('span', { class: 'chip alerta' }, `Vínculo ativo com ${atual.perfis?.nome || '—'} sem serviço contratado`) : h('a', { href: `#/a/${a.id}/servicos`, class: 'botao leve mini' }, 'Adicionar em Serviços'))));
      continue;
    }
    const daArea = profs.filter((p) => areasDe(p).includes(area) && p.id !== atual?.profissional_id);
    const sel = h('select', null, h('option', { value: '' }, daArea.length ? 'Escolher profissional…' : 'Nenhum profissional desta área cadastrado'),
      daArea.map((p) => h('option', { value: p.id }, p.nome + (p.organizacao ? ` (${p.organizacao})` : ''))));
    const motivo = h('input', { placeholder: 'Motivo da troca (registro interno)' });
    const bt = h('button', { class: 'sec', onclick: async () => {
      if (!sel.value) return toast('Escolha um profissional.', true);
      bt.disabled = true;
      try {
        if (atual) await q(sb.from('vinculos').update({ ativo: false, fim: hoje(), motivo_troca: motivo.value || null }).eq('id', atual.id));
        await q(sb.from('vinculos').insert({ atleta_id: a.id, profissional_id: sel.value, area }));
        toast(atual ? 'Profissional trocado. O histórico foi junto.' : 'Profissional vinculado.');
        adminEquipeAtleta(a, corpo);
      } finally { bt.disabled = false; }
    } }, atual ? 'Trocar' : 'Vincular');
    poe(corpo, h('div', { class: 'card' },
      h('div', { class: 'linha entre' }, h('div', { class: 'linha' }, chipArea(area),
        atual ? h('strong', null, atual.perfis?.nome || '—', atual.perfis?.organizacao ? ` · ${atual.perfis.organizacao}` : '') : h('span', { class: 'mudo' }, 'Sem profissional no sistema'),
        atual && h('span', { class: 'mudo' }, `desde ${fmtData(atual.inicio)}`)),
        atual && h('button', { class: 'leve mini', onclick: async () => {
          if (!await confirma('Encerrar este vínculo sem colocar outro profissional?')) return;
          await q(sb.from('vinculos').update({ ativo: false, fim: hoje(), motivo_troca: motivo.value || 'encerrado' }).eq('id', atual.id));
          adminEquipeAtleta(a, corpo);
        } }, 'Encerrar')),
      h('div', { class: 'campos', style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:.6rem;margin-top:.75rem' }, sel, atual ? motivo : null, h('div', null, bt))));
  }
  poe(corpo, h('div', { class: 'card' }, h('h2', null, 'Profissionais fora da Aprumo'),
    h('p', { class: 'mudo' }, 'Quem atende o atleta sem login no sistema: treinador ou assessoria que ainda não entrou, liberação miofascial, massagem, médico etc.'),
    formulario([
      { k: 'treinador_nome', label: 'Treinador' },
      { k: 'treinador_assessoria', label: 'Assessoria' },
      { k: 'treinador_contato', label: 'Contato do treinador' },
      { k: 'outros_profissionais', label: 'Outros profissionais (nome, especialidade, contato)', tipo: 'textarea', linhas: 3, ph: 'Ex.: Ana Souza — liberação miofascial — (21) 9…' },
    ], a, async (v) => { await q(sb.from('atletas').update(v).eq('id', a.id)); Object.assign(a, v); toast('Salvo.'); }, 'Salvar')));
  poe(corpo, h('div', { class: 'card' }, h('h2', null, 'Quem prescreve o treino'),
    h('p', { class: 'mudo' }, 'Define quem lança a planilha semanal. Treinador com login: ele mesmo lança. Treinador sem login: você lança em nome dele, com o original anexado. Autoprescrito: o próprio atleta lança.'),
    formulario([{ k: 'treino_origem', label: 'Origem da prescrição', tipo: 'select', opcoes: [['treinador', 'Treinador com login (vinculado acima)'], ['externo', 'Treinador sem login (eu lanço em nome dele)'], ['autoprescrito', 'O próprio atleta (autoprescrito)']] }], a,
      async (v) => { await q(sb.from('atletas').update(v).eq('id', a.id)); Object.assign(a, v); toast('Salvo.'); }, 'Salvar')));
  await secaoParceirosAtleta(a, corpo);
  const antigos = vinculos.filter((v) => !v.ativo);
  if (antigos.length) poe(corpo, h('div', { class: 'card' }, h('h3', null, 'Histórico de vínculos'),
    h('table', { class: 'tabela' }, h('tbody', null, antigos.map((v) => h('tr', null, h('td', null, chipArea(v.area)), h('td', null, v.perfis?.nome),
      h('td', { class: 'mudo' }, `${fmtData(v.inicio)} a ${fmtData(v.fim)}`), h('td', { class: 'mudo' }, v.motivo_troca || '')))))));
}


// =====================================================================
// QUESTIONÁRIOS DE PERFIL (antes da entrevista). Texto e chave ficam só no banco.
// =====================================================================
async function questionariosConcluidos(a) {
  const r = await q(sb.from('questionario_respostas').select('questionario,concluido_em').eq('atleta_id', a.id));
  return ['riso', 'investigando'].every((k) => r.some((x) => x.questionario === k && x.concluido_em));
}

// Questionários de perfil: um de cada vez (Investigando → Riso-Hudson).
// No primeiro cadastro (onb) aparece como o passo 3; depois de concluídos, volta para o passo da entrevista.
async function telaQuestionarios(a, { onb = false } = {}) {
  const [itens, resp] = await Promise.all([
    q(sb.from('questionario_itens').select('*').order('questionario').order('ordem').order('letra')),
    q(sb.from('questionario_respostas').select('*').eq('atleta_id', a.id)),
  ]);
  const R = { riso: resp.find((x) => x.questionario === 'riso') || { respostas: {} }, investigando: resp.find((x) => x.questionario === 'investigando') || { respostas: {} } };
  const salvar = async (qq) => { await q(sb.from('questionario_respostas').upsert({ atleta_id: a.id, questionario: qq, respostas: R[qq].respostas }, { onConflict: 'atleta_id,questionario' })); };
  const concluir = async (qq) => {
    const { error } = await sb.from('questionario_respostas').upsert({ atleta_id: a.id, questionario: qq, respostas: R[qq].respostas, concluido_em: new Date().toISOString() }, { onConflict: 'atleta_id,questionario' });
    if (error) return toast(traduzErro(error.message), true);
    R[qq].concluido_em = new Date().toISOString(); toast('Questionário concluído.');
    if (onb && R.riso.concluido_em && R.investigando.concluido_em) { S.perfil = null; S.atleta = null; return render(); }
    desenha(); try { $app.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* jsdom */ }
  };
  // uma opção: a letra num círculo + o texto; a linha inteira é clicável
  const opcao = (tipo, nome, o, marcado, aoMudar) => {
    const inp = h('input', { type: tipo, name: nome, value: o.letra, checked: marcado, class: 'qz-inp' });
    inp.addEventListener('change', () => aoMudar(inp));
    return h('label', { class: 'qz-op' }, inp, h('span', { class: 'qz-letra' }, o.letra), h('span', { class: 'qz-txt' }, o.texto));
  };
  const progresso = (feitas, total) => h('div', { class: 'qz-prog' }, h('span', { class: 'qz-barra' }, h('i', { style: `width:${total ? (feitas / total) * 100 : 0}%` })), h('span', null, `${feitas} de ${total}`));
  const corpo = h('div', { class: 'qz' });
  const desenha = () => {
    limpa(corpo);
    const atual = !R.investigando.concluido_em ? 'investigando' : !R.riso.concluido_em ? 'riso' : null;
    // os dois questionários lado a lado, com o atual em destaque
    poe(corpo, h('ol', { class: 'qz-etapas' },
      [['investigando', 'Investigando a Personalidade'], ['riso', 'Questionário Riso-Hudson']].map(([k, nome], n) =>
        h('li', { class: R[k].concluido_em ? 'feito' : k === atual ? 'atual' : '' }, h('span', { class: 'qz-n' }, R[k].concluido_em ? icone('ok', 14) : String(n + 1)), nome))));
    if (!atual) {
      poe(corpo, a.entrevista_em
        ? h('div', { class: 'qz-fim' }, h('h2', null, 'Pronto, questionários concluídos'),
          h('p', null, 'Obrigado. As suas respostas já estão com a Daiane.'),
          h('a', { class: 'botao', href: '#/eu' }, 'Voltar ao início'))
        : h('div', { class: 'qz-fim' }, h('h2', null, 'Pronto, questionários concluídos'),
          h('p', null, 'Agora escolha um horário para a sua entrevista de perfil com a Daiane.'),
          h('a', { class: 'botao', href: LINK_AGENDA, target: '_blank', rel: 'noopener' }, 'Agendar minha entrevista de perfil')));
      return;
    }
    if (atual === 'investigando') {
      const inv = itens.filter((i) => i.questionario === 'investigando');
      const perguntas = [...new Set(inv.map((i) => i.ordem))];
      const feitas = () => perguntas.filter((n) => (R.investigando.respostas[n] || []).length).length;
      const prog = h('div');
      const atualizaProg = () => poe(limpa(prog), progresso(feitas(), perguntas.length));
      poe(corpo, h('p', { class: 'qz-intro' }, 'Em cada pergunta, marque a opção com que você mais se identifica. Não existe resposta certa: vá pela primeira impressão.'));
      perguntas.forEach((n) => {
        const ops = inv.filter((i) => i.ordem === n);
        poe(corpo, h('fieldset', { class: 'questao qz-q' },
          h('legend', null, h('span', { class: 'qz-num' }, `Pergunta ${n} de ${perguntas.length}`), h('span', { class: 'qz-tit' }, ops[0].rotulo)),
          h('div', { class: 'qz-ops' }, ops.map((o) => opcao('radio', 'inv' + n, o, (R.investigando.respostas[n] || [])[0] === o.letra, () => { R.investigando.respostas[n] = [o.letra]; salvar('investigando'); atualizaProg(); })))));
      });
      atualizaProg();
      poe(corpo, h('div', { class: 'qz-rodape' }, prog, h('button', { onclick: () => {
        const falta = perguntas.filter((n) => !(R.investigando.respostas[n] || []).length);
        if (falta.length) return toast(`Falta responder: pergunta ${falta.join(', ')}.`, true);
        concluir('investigando');
      } }, 'Concluir este questionário')));
      return;
    }
    const ri = itens.filter((i) => i.questionario === 'riso');
    const instr = ri.find((i) => i.ordem === 0);
    if (instr) poe(corpo, h('div', { class: 'qz-instr' }, h('strong', null, 'Como responder'), h('ul', null, instr.texto.split('\n').filter(Boolean).map((t) => h('li', null, t)))));
    for (const g of [1, 2]) {
      const ops = ri.filter((i) => i.ordem === g);
      if (!ops.length) continue;
      poe(corpo, h('fieldset', { class: 'questao qz-q' },
        h('legend', null, h('span', { class: 'qz-num' }, 'Escolha um parágrafo'), h('span', { class: 'qz-tit' }, ops[0].rotulo)),
        h('div', { class: 'qz-ops' }, ops.map((o) => opcao('checkbox', 'riso' + g, o, (R.riso.respostas[g] || []).includes(o.letra), (c) => {
          const sel = new Set(R.riso.respostas[g] || []);
          if (c.checked) sel.add(o.letra); else sel.delete(o.letra);
          const outro = (R.riso.respostas[g === 1 ? 2 : 1] || []).length;
          if (sel.size > 2 || (sel.size === 2 && outro === 2)) { c.checked = false; sel.delete(o.letra); toast('Escolha um parágrafo por grupo. Só pode marcar dois em um dos grupos.', true); }
          R.riso.respostas[g] = [...sel]; salvar('riso');
        })))));
    }
    poe(corpo, h('div', { class: 'qz-rodape' }, h('span', { class: 'mudo' }, 'Em dúvida? Pode marcar dois parágrafos em um dos grupos.'), h('button', { onclick: () => {
      const g1 = (R.riso.respostas[1] || []).length, g2 = (R.riso.respostas[2] || []).length;
      if (!g1 || !g2) return toast('Escolha um parágrafo no Grupo I e um no Grupo II.', true);
      concluir('riso');
    } }, 'Concluir este questionário')));
  };
  const sub = onb
    ? `Cadastro recebido, ${primeiroNome(a.nome)}. Antes da entrevista com a Daiane, responda dois questionários curtos (uns 10 minutos). As respostas vão só para ela e ficam salvas a cada clique.`
    : 'As respostas vão só para a Daiane e ficam salvas a cada clique: dá para parar e continuar depois. Depois de concluir, não é possível alterar.';
  poe(limpa($app), h('div', { class: 'onb onb-largo onb-quest' },
    onb ? passosOnb(3) : h('a', { href: '#/eu', class: 'botao leve mini voltar' }, 'Voltar'),
    h('h1', null, 'Questionários de perfil'),
    h('p', { class: 'onb-sub' }, sub), corpo,
    onb && pularDev(async () => { for (const k of ['investigando', 'riso']) await q(sb.from('questionario_respostas').upsert({ atleta_id: a.id, questionario: k, respostas: {}, concluido_em: new Date().toISOString() }, { onConflict: 'atleta_id,questionario' })); S.perfil = null; S.atleta = null; })));
  if (!itens.length) return poe(corpo, vazio('Os questionários ainda não foram carregados. Avise a Daiane.'));
  desenha();
}

// Admin: respostas, pontuação e interpretação (chave e material de leitura ficam em tabelas que só a admin lê).
function pontuaQuestionarios(ri, inv, chave) {
  const k = (qq, c) => chave.find((x) => x.questionario === qq && x.chave === c)?.perfil;
  const out = { riso: [], inv: [], totalInv: 0 };
  if (ri) {
    const g1 = ri.respostas[1] || [], g2 = ri.respostas[2] || [];
    out.risoG = [g1, g2];
    out.riso = g1.flatMap((x) => g2.map((y) => ({ codigo: x + y, perfil: k('riso', x + y) })));
  }
  if (inv) {
    const cont = {};
    Object.values(inv.respostas).flat().forEach((L) => { cont[L] = (cont[L] || 0) + 1; });
    out.totalInv = Object.keys(inv.respostas).filter((n) => (inv.respostas[n] || []).length).length;
    out.inv = Object.entries(cont).map(([L, n]) => ({ letra: L, n, perfil: k('investigando', L) })).sort((x, y) => y.n - x.n || x.letra.localeCompare(y.letra));
  }
  return out;
}
// Caminho para a entrevista: convergência entre os testes e os tipos a investigar a partir de cada resultado.
function interpretaQuestionarios(p, tipos) {
  const T = (n) => tipos.find((t) => t.perfil === n);
  const nomeT = (n) => `${n}`;
  const risoP = [...new Set(p.riso.map((r) => r.perfil).filter(Boolean))];
  const max = p.inv[0]?.n || 0;
  const invTop = p.inv.filter((x) => x.n === max && x.perfil).map((x) => x.perfil);
  const seg = p.inv.find((x) => x.n < max)?.n;
  const invSeg = seg ? p.inv.filter((x) => x.n === seg && x.perfil).map((x) => x.perfil) : [];
  if (!risoP.length && !invTop.length) return null;
  // Convergência
  let conv;
  const comum = risoP.filter((n) => invTop.includes(n));
  if (risoP.length && invTop.length) {
    if (comum.length) conv = `Convergência: os dois testes apontam ${comum.map(nomeT).join(' e ')}.`;
    else if (risoP.some((n) => invSeg.includes(n))) conv = `Convergência parcial: o Riso aponta ${risoP.map(nomeT).join(' ou ')}, que aparece em segundo no Investigando (primeiro: ${invTop.map(nomeT).join(', ')}).`;
    else conv = `Testes divergentes: Riso aponta ${risoP.map(nomeT).join(' ou ')}; Investigando aponta ${invTop.map(nomeT).join(', ')}. A entrevista decide.`;
  } else conv = risoP.length ? 'Só o Riso-Hudson foi respondido até agora.' : 'Só o Investigando a Personalidade foi respondido até agora.';
  if (invTop.length > 1) conv += ` Empate no Investigando entre ${invTop.join(', ')}.`;
  // Caminho para a entrevista: de cada tipo apontado, os tipos a diferenciar.
  const principais = [...new Set([...comum, ...risoP, ...invTop])];
  const caixa = h('div', { class: 'interpretacao' },
    h('h3', null, 'Caminho para a entrevista'),
    h('p', null, h('strong', null, conv)),
    h('ul', { class: 'hipoteses' }, ...principais.map((n) => {
      const inv = T(n)?.investigar || [];
      const pontuou = inv.filter((m) => p.inv.some((x) => x.perfil === m));
      return h('li', null, h('strong', null, `Partindo do ${n}: `), inv.length ? `investigar também ${inv.map((m) => m + (pontuou.includes(m) ? ' (pontuou no Investigando)' : '')).join(' · ')}` : 'sem tipos cadastrados para investigar');
    })));
  if (!tipos.length) poe(caixa, h('p', { class: 'mudo' }, 'Material de interpretação não carregado: aparecem só os números.'));
  return caixa;
}
async function cartaoQuestionarios(a, preencher, { leitura: soLeitura = false } = {}) {
  const [resp, chave, tipos] = await Promise.all([
    q(sb.from('questionario_respostas').select('*').eq('atleta_id', a.id)),
    q(sb.from('questionario_chave').select('*')),
    q(sb.from('eneagrama_tipos').select('*')),
  ]);
  const card = h('div', { class: 'card' }, h('h2', null, 'Questionários respondidos pelo atleta'));
  const ri = resp.find((x) => x.questionario === 'riso'), inv = resp.find((x) => x.questionario === 'investigando');
  const status = (r) => (r?.concluido_em ? `concluído em ${fmtDataHora(r.concluido_em)}` : r ? 'em andamento' : 'não iniciado');
  const p = pontuaQuestionarios(ri, inv, chave);
  let txtRiso = '';
  if (ri) {
    const [g1, g2] = p.risoG;
    txtRiso = `Grupo I: ${g1.join(' e ') || '—'} · Grupo II: ${g2.join(' e ') || '—'}` + (p.riso.length ? ` → ${p.riso.map((r) => `${r.codigo} = ${r.perfil ?? '?'}`).join(' ou ')}` : '');
  }
  let txtInv = '', detInv = '';
  if (inv) {
    txtInv = p.inv.map((x) => (x.perfil ? `${x.perfil} (${x.letra} ${x.n}/${p.totalInv})` : `${x.letra} ${x.n}`)).join(' · ');
    detInv = 'Respostas: ' + Object.keys(inv.respostas).sort((x, y) => x - y).map((n) => `${n}: ${(inv.respostas[n] || []).join(',')}`).join('  ');
  }
  const leitura = (ri || inv) ? interpretaQuestionarios(p, tipos) : null;
  poe(card,
    h('p', null, h('strong', null, 'Investigando a Personalidade: '), status(inv)), txtInv && h('p', { class: 'pre mudo' }, `Tipos por número de escolhas: ${txtInv}\n${detInv}`),
    h('p', null, h('strong', null, 'Riso-Hudson: '), status(ri)), txtRiso && h('p', { class: 'pre mudo' }, txtRiso),
    !chave.length && h('p', { class: 'mudo' }, 'Chave de pontuação não carregada: aparecem só as letras.'),
    leitura,
    h('div', { class: 'acoes' },
      (txtInv || txtRiso) && preencher && h('button', { class: 'sec mini', onclick: () => preencher(txtInv, txtRiso) }, 'Copiar para os campos abaixo'),
      !soLeitura && [ri, inv].some((r) => r?.concluido_em) && h('button', { class: 'leve mini', onclick: async () => {
        if (!await confirma('Reabrir os questionários para o atleta refazer? As respostas atuais ficam até ele mudar.')) return;
        await q(sb.from('questionario_respostas').update({ concluido_em: null }).eq('atleta_id', a.id)); toast('Questionários reabertos.'); render();
      } }, 'Reabrir para refazer')));
  return card;
}

// ---- Avisos (sino da admin): tudo que a equipe ou o atleta faz chega aqui e por e-mail.
function sinoAvisos() {
  const n = h('span', { class: 'sino-n', style: 'display:none' });
  const a = h('a', { href: '#/avisos', class: 'sino', title: 'Avisos', 'aria-label': 'Avisos' }, icone('bell'), n);
  sb.from('avisos').select('id', { count: 'exact', head: true }).is('lido_em', null).then(({ count }) => {
    if (count > 0) { n.textContent = count > 9 ? '9+' : String(count); n.title = `${count} não lido${count > 1 ? 's' : ''}`; a.setAttribute('aria-label', `Avisos: ${n.title}`); n.style.display = ''; }
  });
  return a;
}
async function telaAvisos() {
  const lista = await q(sb.from('avisos').select('*').order('criado_em', { ascending: false }).limit(150));
  const naoLidos = lista.filter((x) => !x.lido_em);
  const abrir = async (x) => { if (!x.lido_em) await sb.from('avisos').update({ lido_em: new Date().toISOString() }).eq('id', x.id); location.hash = x.link || '#/'; };
  poe(limpa($app),
    h('div', { class: 'linha entre' }, h('h1', null, 'Avisos'),
      naoLidos.length > 0 && h('button', { class: 'sec mini', onclick: async () => {
        await q(sb.from('avisos').update({ lido_em: new Date().toISOString() }).is('lido_em', null)); toast('Tudo marcado como lido.'); desenhaTopo(); telaAvisos();
      } }, 'Marcar tudo como lido')),
    h('p', { class: 'mudo' }, S.perfil.papel === 'admin' ? 'Tudo que a equipe ou os atletas criam, alteram ou apagam. O que você mesma faz não gera aviso.' : 'Avisos dos seus atletas, como quando um deles avisa a equipe sobre lesão, doença ou imprevisto.'),
    lista.length ? h('div', { class: 'card' }, lista.map((x) => h('div', { class: 'aviso' + (x.lido_em ? '' : ' novo'), onclick: () => abrir(x) },
      h('div', { class: 'linha entre' }, h('strong', null, x.titulo), h('span', { class: 'mudo', style: 'font-size:.8rem' }, fmtDataHora(x.criado_em))),
      (x.detalhe || x.autor_nome) && h('div', { class: 'mudo', style: 'font-size:.88rem' }, [x.detalhe, x.autor_nome && `por ${x.autor_nome}`].filter(Boolean).join(' · '))))) : h('div', { class: 'card' }, vazio('Nenhum aviso ainda.', { icone: 'bell', titulo: 'Sem avisos' })));
}

// ---- Mural da equipe: recados + o que aconteceu com o atleta, numa linha do tempo. O atleta não vê.
async function secaoMural(a, corpo) {
  const desde = new Date(Date.now() - 90 * 864e5).toISOString();
  const [recados, rels, docs, chks, provas] = await Promise.all([
    q(sb.from('recados').select('*').eq('atleta_id', a.id).order('criado_em', { ascending: false }).limit(100)),
    q(sb.from('relatorios').select('id,area,resumo,alertas,autor_nome,data_atendimento,criado_em').eq('atleta_id', a.id).gte('criado_em', desde)),
    q(sb.from('documentos').select('id,titulo,tipo,area,enviado_por_nome,criado_em').eq('atleta_id', a.id).gte('criado_em', desde)),
    q(sb.from('checkins').select('*').eq('atleta_id', a.id).gte('criado_em', desde)),
    q(sb.from('provas').select('id,nome,data,prioridade,funcao,resultado').eq('atleta_id', a.id)),
  ]);
  // Para o profissional, o mural só mostra o que ele pode abrir e o que serve à área dele
  // (alterações de planejamento ficam de fora: o que for relevante chega pelo direcionamento).
  const ehProf = S.perfil.papel === 'profissional';
  const abasOk = ehProf ? new Set(abasProfissional().map(([k]) => k)) : null;
  const pode = (k) => !abasOk || abasOk.has(k);
  const linkDoc = (r) => (r.area === 'sono' && ['laudo', 'exame'].includes(r.tipo) && pode('laudos')) ? 'laudos' : pode('documentos') ? 'documentos' : null;
  const itens = [
    ...recados.map((r) => ({ quando: r.criado_em, tipo: 'recado', r })),
    ...rels.filter((r) => !ehProf || (pode('relatorios') && (!['planejamento', 'mentoria', 'perfil'].includes(r.area) || minhasAreas().includes(r.area)))).map((r) => ({ quando: r.criado_em, tipo: 'relatorio', r })),
    ...docs.filter((r) => !ehProf || linkDoc(r)).map((r) => ({ quando: r.criado_em, tipo: 'documento', r })),
    ...(pode('checkins') ? chks : []).map((r) => ({ quando: r.criado_em, tipo: 'checkin', r })),
    ...(pode('provas') ? provas : []).filter((p) => p.data && p.data <= hoje() && p.data >= desde.slice(0, 10)).map((r) => ({ quando: r.data + 'T12:00:00', tipo: 'prova', r })),
  ].sort((x, y) => (x.quando < y.quando ? 1 : -1));
  const txt = h('textarea', { rows: 3, placeholder: 'O que mudou, o que observar, o que combinar. Ex.: ajustei a carga da semana por causa do joelho esquerdo.' });
  const enviar = h('button', { onclick: async () => {
    const t = txt.value.trim(); if (!t) return toast('Escreva o recado.', true);
    if (!(await liberaTextoEquipe(t))) return;
    enviar.disabled = true;
    try { await q(sb.from('recados').insert({ atleta_id: a.id, texto: t })); toast('Recado publicado.'); secaoMural(a, corpo); } finally { enviar.disabled = false; }
  } }, 'Publicar no mural');
  const quandoTxt = (d) => { const x = new Date(d); if (!d || isNaN(x)) return ''; return `${x.getDate()} ${MESES[x.getMonth()].slice(0, 3)}, ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
  const item = ({ tipo, r }) => {
    if (tipo === 'recado') {
      const meu = r.autor_id === S.perfil.id;
      const caixa = h('div', { class: 'item mural-recado' });
      const ver = () => poe(limpa(caixa),
        h('span', { class: 'avatar g36' }, iniciais(r.autor_nome || '—')),
        h('div', { class: 'item-txt' },
          h('div', { class: 'rel-tit' }, h('strong', null, r.autor_nome || '—'), r.autor_area && r.autor_area !== 'admin' && h('span', { class: 'mudo' }, AREAS[r.autor_area] || r.autor_area),
            h('span', { class: 'mural-dir' + ((meu || S.perfil.papel === 'admin') ? ' com-acoes' : '') }, h('span', { class: 'mudo mural-data' }, quandoTxt(r.criado_em) + (r.editado_em ? ' · editado' : '')),
            (meu || S.perfil.papel === 'admin') && h('span', { class: 'mural-acoes' },
              meu && h('button', { type: 'button', class: 'icone-bt', title: 'Editar recado', 'aria-label': 'Editar recado', onclick: editar }, icone('edit', 16)),
              h('button', { type: 'button', class: 'icone-bt perigo-ic', title: 'Apagar recado', 'aria-label': 'Apagar recado', onclick: async () => { if (!await confirma('Apagar este recado?')) return; await q(sb.from('recados').delete().eq('id', r.id)); secaoMural(a, corpo); } }, icone('trash', 16))))),
          h('div', { class: 'pre mural-txt' }, r.texto)));
      const editar = () => { const e = h('textarea', { rows: 3, value: r.texto });
        poe(limpa(caixa), h('span', { class: 'avatar g36' }, iniciais(r.autor_nome || '—')), h('div', { class: 'item-txt' }, e, h('div', { class: 'linha', style: 'margin-top:12px' },
          h('button', { class: 'mini', onclick: async () => { const t = e.value.trim(); if (!t) return; if (!(await liberaTextoEquipe(t))) return; await q(sb.from('recados').update({ texto: t }).eq('id', r.id)); r.texto = t; r.editado_em = new Date().toISOString(); ver(); } }, 'Salvar'),
          h('button', { class: 'leve mini', onclick: ver }, 'Cancelar')))); };
      ver(); return caixa;
    }
    const linha = (ic, titulo, texto, href, alerta, extra) => h('a', { class: 'item mural-evento', href },
      h('span', { class: 'mural-ic' + (alerta ? ' alerta' : '') }, icone(ic, 18)),
      h('div', { class: 'item-txt' },
        h('div', { class: 'rel-tit' }, alerta && h('i', { class: 'ponto' }), h('strong', null, titulo), h('span', { class: 'mudo mural-data' }, quandoTxt(r.criado_em || r.data + 'T12:00:00'))),
        texto && h('div', { class: 'mudo', style: 'font-size:13px;margin-top:2px' }, texto),
        extra));
    const base = `#/a/${a.id}/`;
    if (tipo === 'relatorio') return linha('file', `Relatório de ${(AREAS[r.area] || r.area).toLowerCase()}${r.autor_nome ? ' · ' + r.autor_nome : ''}`, (r.resumo || '').slice(0, 180), base + 'relatorios', !!r.alertas,
      r.alertas && h('div', { class: 'mural-alerta' }, 'Alerta: ', r.alertas));
    if (tipo === 'documento') return linha('clip', r.titulo, r.enviado_por_nome && `Documento enviado por ${r.enviado_por_nome}`, base + (ehProf ? linkDoc(r) : 'documentos'));
    if (tipo === 'checkin') return linha('check', `Check-in do atleta${(r.dor ?? 0) >= 5 ? ' · dor ' + r.dor : ''}`, [`Sono ${r.sono ?? '–'}`, `energia ${r.energia ?? '–'}`, `motivação ${r.motivacao ?? '–'}`, `dor ${r.dor ?? '–'}`, r.comentario && `"${r.comentario}"`].filter(Boolean).join(' · '), base + 'checkins', (r.dor ?? 0) >= 5);
    if (tipo === 'prova') return linha('flag', `${r.nome}${funcaoDe(r) ? ' · ' + FUNCOES[funcaoDe(r)].toLowerCase() : ''}`, r.resultado ? 'Resultado: ' + r.resultado : 'Resultado ainda não registrado', base + 'provas');
    return null;
  };
  const campoRecado = h('div', { class: 'campo fixo' }, txt, h('label', null, 'Recado para a equipe'));
  poe(limpa(corpo),
    h('section', { class: 'bloco' },
      h('div', { class: 'linha entre bloco-tit' }, h('h2', null, 'Mural da equipe'), dica('Quem vê', 'Espaço da equipe deste atleta: recados curtos e tudo o que aconteceu nos últimos 90 dias. Só a equipe vinculada e você veem. O atleta não vê. Sem tipo ou termos do Eneagrama.')),
      campoRecado, h('div', { class: 'acoes', style: 'margin-top:12px' }, enviar)),
    h('section', { class: 'bloco' }, h('div', { class: 'linha entre bloco-tit' }, h('h2', null, 'Últimos 90 dias'), h('span', { class: 'mudo', style: 'font-size:13px' }, `${itens.length} registro${itens.length === 1 ? '' : 's'}`)),
      itens.length ? h('div', { class: 'lista' }, itens.map(item)) : vazio('Nada por aqui ainda. O primeiro recado abre a conversa da equipe.')));
}

// ---- História do atleta no esporte: o que a equipe precisa saber de onde ele vem. O atleta não vê.
const IMPACTOS = { positivo: 'Positivo', negativo: 'Negativo', misto: 'Misto' };
async function secaoHistoria(a, corpo, admin) {
  const [hist, marcos] = await Promise.all([
    q(sb.from('historia_atleta').select('*').eq('atleta_id', a.id).maybeSingle()),
    q(sb.from('historia_marcos').select('*').eq('atleta_id', a.id)),
  ]);
  marcos.sort((x, y) => (x.ordem - y.ordem) || String(x.quando).localeCompare(String(y.quando), 'pt-BR', { numeric: true }) || (x.criado_em < y.criado_em ? -1 : 1));
  const minhas = admin ? [] : minhasAreas();
  const pontos = (n) => n ? '●'.repeat(n) + '○'.repeat(5 - n) : '';
  const cartao = (m) => {
    const caixa = h('div', { class: 'marco ' + (m.impacto || '') + (minhas.length && m.areas?.some((x) => minhas.includes(x)) ? ' minha-area' : '') });
    const ver = () => poe(limpa(caixa),
      h('div', { class: 'linha entre' },
        h('div', { class: 'linha' }, h('span', { class: 'chip' }, m.tipo === 'fase' ? 'Fase' : 'Marco'), m.quando && h('strong', null, m.quando), h('strong', null, m.titulo)),
        admin && h('div', { class: 'linha' }, h('button', { class: 'leve mini', onclick: editar }, 'Editar'),
          h('button', { class: 'leve mini', onclick: async () => { if (!await confirma('Apagar este item da história?')) return; await q(sb.from('historia_marcos').delete().eq('id', m.id)); secaoHistoria(a, corpo, admin); } }, 'Apagar'))),
      (m.impacto || m.intensidade) && h('div', { class: 'linha', style: 'margin-top:.3rem' },
        m.impacto && h('span', { class: 'chip impacto-' + m.impacto }, 'Impacto emocional: ' + IMPACTOS[m.impacto]),
        m.intensidade && h('span', { class: 'mudo', title: 'Peso emocional para o atleta (1 a 5)' }, 'Peso ' + pontos(m.intensidade))),
      m.descricao && h('div', { class: 'pre', style: 'margin-top:.35rem' }, m.descricao),
      m.importancia && h('div', { class: 'importa' }, h('strong', null, 'Por que importa para a equipe: '), m.importancia),
      h('div', { class: 'linha', style: 'margin-top:.35rem' }, (m.areas || []).length ? m.areas.map(chipArea) : h('span', { class: 'mudo', style: 'font-size:.8rem' }, 'Relevante para toda a equipe'),
        minhas.length > 0 && m.areas?.some((x) => minhas.includes(x)) && h('span', { class: 'chip alerta' }, 'Sua área')));
    const editar = () => poe(limpa(caixa), formMarco(m, async (v) => { await q(sb.from('historia_marcos').update(v).eq('id', m.id)); Object.assign(m, v); toast('Salvo.'); ver(); }, ver));
    ver(); return caixa;
  };
  const formMarco = (m, salvar, cancelar) => {
    const sel = seletorAreas(m.areas || [], AREAS_EQUIPE);
    const f = formulario([
      { k: 'tipo', label: 'Tipo', tipo: 'select', vazio: false, opcoes: [['marco', 'Marco (um momento)'], ['fase', 'Fase (um período)']] },
      { k: 'quando', label: 'Quando', ph: '2024 ou 2017–2023' },
      { k: 'titulo', label: 'Título', req: true, ph: 'Quebra no km 35 da primeira maratona' },
      { k: 'impacto', label: 'Impacto emocional', tipo: 'select', opcoes: [['positivo', 'Positivo'], ['negativo', 'Negativo'], ['misto', 'Misto']] },
      { k: 'intensidade', label: 'Peso emocional para o atleta (1 a 5)', tipo: 'select', opcoes: [['1', '1 — leve'], ['2', '2'], ['3', '3 — médio'], ['4', '4'], ['5', '5 — marcante']] },
      { k: 'descricao', label: 'O que aconteceu', tipo: 'textarea', linhas: 3 },
      { k: 'importancia', label: 'Por que importa para a equipe', tipo: 'textarea', linhas: 2, ph: 'Ex.: ainda tem medo de repetir a quebra; sair forte no início é gatilho.' },
    ], { ...m, intensidade: m.intensidade ? String(m.intensidade) : '' }, async (v) => {
      v.intensidade = v.intensidade ? parseInt(v.intensidade, 10) : null; v.impacto = v.impacto || null; v.areas = sel.valor();
      if (!(await liberaTextoEquipe(v.titulo, v.descricao, v.importancia))) return;
      await salvar(v);
    }, m.id ? 'Salvar' : 'Adicionar à história', cancelar && h('button', { type: 'button', class: 'leve', onclick: cancelar }, 'Cancelar'));
    f.querySelector('.campos').append(h('div', { class: 'cheio' }, h('label', null, 'Relevante principalmente para (vazio = toda a equipe)'), sel));
    return f;
  };
  const fases = marcos.filter((m) => m.tipo === 'fase'), pontuais = marcos.filter((m) => m.tipo !== 'fase');
  poe(limpa(corpo),
    h('div', { class: 'card' }, h('h2', null, 'História no esporte'),
      h('p', { class: 'mudo' }, admin ? 'O que a equipe precisa saber de onde este atleta vem: a história, os momentos que marcaram e o peso emocional de cada um. Os profissionais vinculados leem; o atleta não vê. Sem tipo ou termos do Eneagrama.' : 'De onde este atleta vem e o que marcou a trajetória dele. Itens marcados com "Sua área" pedem atenção especial no seu atendimento.'),
      admin ? formulario([
        { k: 'resumo', label: 'A história em poucas linhas', tipo: 'textarea', linhas: 5 },
        { k: 'importancia', label: 'O que o esporte significa para ele', tipo: 'textarea', linhas: 3 },
      ], hist || {}, async (v) => {
        if (!(await liberaTextoEquipe(v.resumo, v.importancia))) return;
        await q(sb.from('historia_atleta').upsert({ atleta_id: a.id, ...v, atualizado_em: new Date().toISOString() }, { onConflict: 'atleta_id' })); toast('História salva.');
      }, 'Salvar história')
        : hist ? [hist.resumo && h('div', { class: 'pre' }, hist.resumo), hist.importancia && h('div', { class: 'importa' }, h('strong', null, 'O que o esporte significa para ele: '), hist.importancia)]
          : vazio('A Daiane ainda não registrou a história deste atleta.')),
    fases.length > 0 && h('div', { class: 'card' }, h('h2', null, 'Fases'), fases.map(cartao)),
    h('div', { class: 'card' }, h('h2', null, 'Marcos'), pontuais.length ? pontuais.map(cartao) : vazio(admin ? 'Nenhum marco ainda.' : 'Nenhum marco registrado.')),
    admin && h('div', { class: 'card' }, h('h2', null, 'Adicionar marco ou fase'),
      formMarco({}, async (v) => { await q(sb.from('historia_marcos').insert({ atleta_id: a.id, ...v })); toast('Adicionado à história.'); secaoHistoria(a, corpo, admin); })));
}

// ---- Evolução: gráficos de acompanhamento (check-ins, dor, treino) e a linha da temporada.
// SVG próprio, sem biblioteca. Cores validadas para daltonismo (verde #1F8250, ouro #C08A12, vermelho #A81218)
// com codificação extra: rótulo no fim da linha e traço diferente em cada série.
const segunda = (d) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
const ddmm = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
const svgEl = (tag, at = {}, ...filhos) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(at)) if (v != null) e.setAttribute(k, v); filhos.flat().forEach((f) => f != null && e.append(typeof f === 'string' ? document.createTextNode(f) : f)); return e; };
// Largura real do gráfico (o texto fica legível no celular, sem encolher junto com o desenho).
const larguraGrafico = () => Math.max(300, Math.min(640, (window.innerWidth || 640) - 64));
const mostraRotulo = (i, n, W) => { const k = W < 420 ? 3 : W < 560 ? 2 : (n <= 8 ? 1 : 2); return (n - 1 - i) % k === 0; };
function semanasRecentes(n) { const fim = segunda(hoje()); const out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(fim + 'T12:00:00'); d.setDate(d.getDate() - 7 * i); out.push(d.toISOString().slice(0, 10)); } return out; }
// Gráfico de linhas (uma escala só). series: [{nome, cor, traco, valores:[n|null]}]
function graficoLinhas(semanas, series, { min = 1, max = 4, passos = [1, 2, 3, 4], titulo }) {
  const W = larguraGrafico(), H = 220, ml = 28, mr = W < 420 ? 78 : 92, mt = 12, mb = 26, iw = W - ml - mr, ih = H - mt - mb;
  const x = (i) => ml + (semanas.length === 1 ? iw / 2 : (i * iw) / (semanas.length - 1)), y = (v) => mt + ih - ((v - min) / (max - min)) * ih;
  const g = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'grafico', role: 'img', 'aria-label': titulo });
  passos.forEach((p) => g.append(svgEl('line', { x1: ml, x2: ml + iw, y1: y(p), y2: y(p), class: 'grade-l' }), svgEl('text', { x: ml - 8, y: y(p) + 4, class: 'eixo', 'text-anchor': 'end' }, String(p))));
  semanas.forEach((s, i) => { if (mostraRotulo(i, semanas.length, W)) g.append(svgEl('text', { x: x(i), y: H - 6, class: 'eixo', 'text-anchor': 'middle' }, ddmm(s))); });
  const rotulos = [];
  series.forEach((se) => {
    let d = '', ult = null;
    se.valores.forEach((v, i) => { if (v == null) return; d += (d && se.valores[i - 1] != null ? ' L' : ' M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); ult = i; });
    if (d) g.append(svgEl('path', { d, fill: 'none', stroke: se.cor, 'stroke-width': 2, 'stroke-dasharray': se.traco || null, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    se.valores.forEach((v, i) => { if (v == null) return; g.append(svgEl('circle', { cx: x(i), cy: y(v), r: 4, fill: se.cor, stroke: '#fff', 'stroke-width': 2 }, svgEl('title', {}, `${se.nome} · semana de ${ddmm(semanas[i])}: ${String(v).replace('.', ',')}`))); });
    if (ult != null) rotulos.push({ y: y(se.valores[ult]), nome: se.nome, cor: se.cor });
  });
  rotulos.sort((a, b) => a.y - b.y).forEach((r, i, arr) => { if (i > 0 && r.y - arr[i - 1].y < 14) r.y = arr[i - 1].y + 14; g.append(svgEl('text', { x: ml + iw + 10, y: r.y + 4, class: 'rotulo-serie' }, svgEl('tspan', { fill: r.cor }, '● '), r.nome)); });
  return g;
}
// Barras (uma série). limite: linha de referência tracejada.
function graficoBarras(semanas, valores, { max, cor, sufixo = '', limite, rotuloLimite, titulo, nome }) {
  const W = larguraGrafico(), H = 200, ml = 28, mr = 12, mt = 12, mb = 26, iw = W - ml - mr, ih = H - mt - mb;
  const bw = Math.min(28, (iw / semanas.length) - 6), y = (v) => mt + ih - (v / max) * ih;
  const g = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'grafico', role: 'img', 'aria-label': titulo });
  [0, max / 2, max].forEach((p) => g.append(svgEl('line', { x1: ml, x2: ml + iw, y1: y(p), y2: y(p), class: 'grade-l' }), svgEl('text', { x: ml - 8, y: y(p) + 4, class: 'eixo', 'text-anchor': 'end' }, String(Math.round(p)))));
  semanas.forEach((s, i) => {
    const cx = ml + (i + 0.5) * (iw / semanas.length), v = valores[i];
    if (mostraRotulo(i, semanas.length, W)) g.append(svgEl('text', { x: cx, y: H - 6, class: 'eixo', 'text-anchor': 'middle' }, ddmm(s)));
    if (v == null) return;
    const hgt = Math.max(2, ih - (y(v) - mt)), top = mt + ih - hgt;
    g.append(svgEl('path', { d: `M${cx - bw / 2} ${mt + ih} V${top + 4} q0 -4 4 -4 H${cx + bw / 2 - 4} q4 0 4 4 V${mt + ih} Z`, fill: cor }, svgEl('title', {}, `${nome} · semana de ${ddmm(s)}: ${Math.round(v)}${sufixo}`)));
  });
  if (limite != null) g.append(svgEl('line', { x1: ml, x2: ml + iw, y1: y(limite), y2: y(limite), class: 'limite' }), svgEl('text', { x: ml + iw, y: y(limite) - 5, class: 'eixo', 'text-anchor': 'end' }, rotuloLimite || ''));
  return g;
}
// ---- Gráficos do guia: uma linha suave (terra) e barras de 3px de canto, mesma altura e grade.
const ALTURA_GRAF = 240;
function desenhaNoTamanho(fn) {
  const box = h('div', { class: 'graf-box' });
  let ultimo = 0;
  const vai = () => { const w = Math.round(box.clientWidth) || (box.isConnected ? 640 : 0); if (!w || w === ultimo) return; ultimo = w; limpa(box).append(fn(w)); };
  requestAnimationFrame(vai);
  if (window.ResizeObserver) new ResizeObserver(vai).observe(box);
  return box;
}
function caminhoSuave(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1] || pts[i], [x1, y1] = pts[i], [x2, y2] = pts[i + 1], [x3, y3] = pts[i + 2] || pts[i + 1];
    /* a sixth of the neighbour span is the standard Catmull-Rom
       tension — tighter and it corners, looser and it loops */
    const t = 1 / 6;
    d += ` C${(x1 + (x2 - x0) * t).toFixed(1)} ${(y1 + (y2 - y0) * t).toFixed(1)}, ${(x2 - (x3 - x1) * t).toFixed(1)} ${(y2 - (y3 - y1) * t).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  return d;
}
// ---- Ler o gráfico semana a semana (ideia do Balance do Bencho, em JS puro)
// A guia e a etiqueta ficam POR CIMA do svg, como elementos HTML: o svg é desenhado na largura da caixa, e um
// círculo ou texto dentro dele não precisa de nada, mas uma etiqueta que muda de largura a cada semana é mais
// simples (e nunca sai cortada) fora dele.
// It snaps to a reading. Doze semanas numa caixa de ~600px dão 50px entre leituras, então o salto é natural e
// o número sob o dedo é sempre um que foi registrado de verdade, nunca uma interpolação vestida de medida.
// Sideways is a scrub: touch-action pan-y deixa a rolagem vertical para a página e o arrasto horizontal para o gráfico.
function leituraGrafico(svg, W, xs, { y, texto }) {
  const guia = h('i', { class: 'gl-guia' });
  const ponto = h('i', { class: 'gl-ponto' });
  const etiqueta = h('span', { class: 'gl-etiqueta' });
  const caixa = h('div', { class: 'gl-ler' }, svg, guia, ponto, etiqueta);
  const mostra = (i) => {
    const x = xs[i], yy = y?.(i);
    caixa.dataset.lendo = '1';
    guia.style.left = x + 'px';
    ponto.hidden = yy == null; if (yy != null) { ponto.style.left = x + 'px'; ponto.style.top = yy + 'px'; }
    poe(limpa(etiqueta), texto(i));
    // a etiqueta acompanha a guia, mas não sai da caixa
    const lw = etiqueta.offsetWidth || 120;
    etiqueta.style.left = Math.min(Math.max(0, x - lw / 2), W - lw) + 'px';
  };
  const perto = (e) => {
    const r = caixa.getBoundingClientRect(); const px = (e.clientX - r.left) * (W / (r.width || W));
    let k = 0; xs.forEach((x, i) => { if (Math.abs(x - px) < Math.abs(xs[k] - px)) k = i; }); return k;
  };
  caixa.addEventListener('pointermove', (e) => mostra(perto(e)));
  caixa.addEventListener('pointerdown', (e) => mostra(perto(e)));
  caixa.addEventListener('pointerleave', () => { delete caixa.dataset.lendo; });
  return caixa;
}

function graficoLinha(semanas, valores, { min = 1, max = 4, passos = [1, 2, 3, 4], titulo, nome, cor = '#7A3326', rotulo, un = '', vazioTxt = 'Sem check-in' }) {
  return desenhaNoTamanho((W) => {
    const H = ALTURA_GRAF, ml = 24, mr = 12, mt = 10, mb = 28, iw = W - ml - mr, ih = H - mt - mb;
    const x = (i) => ml + (semanas.length === 1 ? iw / 2 : (i * iw) / (semanas.length - 1)), y = (v) => mt + ih - ((v - min) / (max - min)) * ih;
    const g = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'grafico g-linha', role: 'img', 'aria-label': titulo });
    const id = 'gr' + Math.random().toString(36).slice(2, 7);
    const defs = svgEl('defs'); const lg = svgEl('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 });
    lg.append(svgEl('stop', { offset: '0%', 'stop-color': cor, 'stop-opacity': '.14' }), svgEl('stop', { offset: '100%', 'stop-color': cor, 'stop-opacity': '0' })); defs.append(lg); g.append(defs);
    passos.forEach((pp) => g.append(svgEl('line', { x1: ml, x2: ml + iw, y1: y(pp), y2: y(pp), class: 'grade-l' }), svgEl('text', { x: ml - 10, y: y(pp) + 4, class: 'eixo', 'text-anchor': 'end' }, String(pp))));
    semanas.forEach((sm, i) => { if (i % Math.ceil(semanas.length / (W < 420 ? 4 : 6)) === 0) g.append(svgEl('text', { x: x(i), y: H - 6, class: 'eixo', 'text-anchor': 'middle' }, ddmm(sm))); });
    // trechos contínuos (semanas sem check-in quebram a linha)
    let trecho = []; const trechos = [];
    valores.forEach((v, i) => { if (v == null) { if (trecho.length) trechos.push(trecho); trecho = []; } else trecho.push([x(i), y(v), i, v]); });
    if (trecho.length) trechos.push(trecho);
    trechos.forEach((t) => {
      if (t.length > 1) {
        const d = caminhoSuave(t);
        g.append(svgEl('path', { d: `${d} L${t[t.length - 1][0]} ${mt + ih} L${t[0][0]} ${mt + ih} Z`, fill: `url(#${id})` }));
        g.append(svgEl('path', { d, fill: 'none', stroke: cor, 'stroke-width': 2, 'stroke-linecap': 'round', class: 'g-traco' }));
      }
    });
    const ult = valores.reduce((k, v, i) => (v != null ? i : k), -1);
    // semana sem check-in: uma marca vazia na base, para o gráfico mostrar as 12 semanas mesmo sem dado
    valores.forEach((v, i) => { if (v != null) return; g.append(svgEl('circle', { cx: x(i), cy: mt + ih, r: 3, class: 'g-vazio' })); });
    valores.forEach((v, i) => { if (v == null) return; g.append(svgEl('circle', { cx: x(i), cy: y(v), r: i === ult ? 5 : 3.5, fill: i === ult ? cor : '#fff', stroke: cor, 'stroke-width': 1.5, class: 'g-ponto' })); });
    return leituraGrafico(g, W, semanas.map((_, i) => x(i)), {
      y: (i) => (valores[i] == null ? null : y(valores[i])),
      texto: (i) => [h('b', null, valores[i] == null ? vazioTxt : String(valores[i]).replace('.', ',') + un), h('span', null, rotulo ? rotulo(semanas[i]) : `semana de ${ddmm(semanas[i])}`)],
    });
  });
}
function graficoTreinos(semanas, feitos, previstos, { titulo }) {
  return desenhaNoTamanho((W) => {
    const H = ALTURA_GRAF, ml = 24, mr = 4, mt = 10, mb = 28, iw = W - ml - mr, ih = H - mt - mb;
    const max = Math.max(4, ...previstos.map((v) => v || 0)); const y = (v) => mt + ih - (v / max) * ih;
    const g = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'grafico g-barras', role: 'img', 'aria-label': titulo });
    const passos = max <= 5 ? Array.from({ length: max + 1 }, (_, k) => k) : [0, Math.round(max / 2), max];
    passos.forEach((pp) => g.append(svgEl('line', { x1: ml, x2: ml + iw, y1: y(pp), y2: y(pp), class: 'grade-l' }), svgEl('text', { x: ml - 10, y: y(pp) + 4, class: 'eixo', 'text-anchor': 'end' }, String(pp))));
    const passo = iw / semanas.length, bw = Math.max(6, Math.min(16, passo - 8));
    const barra = (cx, topo, base, cor, cls, t) => { const hg = Math.max(0, base - topo); if (!hg) return; const r = Math.min(3, hg / 2, bw / 2);
      g.append(svgEl('path', { d: `M${cx - bw / 2} ${base} V${topo + r} q0 -${r} ${r} -${r} H${cx + bw / 2 - r} q${r} 0 ${r} ${r} V${base} Z`, fill: cor, class: cls }, t && svgEl('title', {}, t))); };
    semanas.forEach((sm, i) => {
      const cx = ml + (i + 0.5) * passo;
      if (i % Math.ceil(semanas.length / (W < 420 ? 3 : 5)) === 0) g.append(svgEl('text', { x: cx, y: H - 6, class: 'eixo', 'text-anchor': 'middle' }, ddmm(sm)));
      const pv = previstos[i] || 0, fe = feitos[i] || 0;
      if (pv) barra(cx, y(pv), y(0), '#EEE8E1', 'g-prev');
      else barra(cx, y(0) - 4, y(0), '#EEE8E1', 'g-vazio');   // sem planilha: um toco, só para marcar a semana
      if (fe) barra(cx, y(fe), y(0), '#7A3326', 'g-feito');
    });
    return leituraGrafico(g, W, semanas.map((_, i) => ml + (i + 0.5) * passo), {
      texto: (i) => [h('b', null, previstos[i] ? `${feitos[i] || 0} de ${previstos[i]}` : 'Sem treinos'), h('span', null, `semana de ${ddmm(semanas[i])}`)],
    });
  });
}
// Linha da temporada: régua horizontal de hoje até a última prova, com a logo de cada prova na data.
function linhaTemporada(provas) {
  const hj = hoje();
  const lista = provas.filter((p) => p.data && p.data >= hj).sort((x, y) => (x.data < y.data ? -1 : 1));
  if (!lista.length) return null;
  const ini = hj, fim = lista[lista.length - 1].data;
  const dias = (a, b) => (new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5;
  const total = Math.max(30, dias(ini, fim));
  const pos = (d) => `${(dias(ini, d) / total) * 100}%`;
  const meses = []; { const d = new Date(ini + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() + 1); while (d.toISOString().slice(0, 10) <= fim) { meses.push(d.toISOString().slice(0, 10)); d.setMonth(d.getMonth() + 1); } }
  let n = 0;
  const itens = lista.map((p) => ({ p, alvo: funcaoDe(p) === 'alvo', marco: funcaoDe(p) === 'alvo' ? 'Prova-alvo' : `M${String(++n).padStart(2, '0')}` }));
  return h('div', { class: 'temporada2' },
    h('div', { class: 'tr-regua' },
      h('span', { class: 'tr-hoje' }, 'hoje'),
      itens.map((it) => h('span', { class: 'tr-prova' + (it.alvo ? ' alvo' : ''), style: `left:${pos(it.p.data)}`, title: `${it.p.nome} · ${fmtData(it.p.data)}` }, logoProva(it.p.nome, it.alvo ? 40 : 32))),
      h('div', { class: 'tr-trilho' }, h('i', { class: 'tr-ponto-hoje' }), itens.map((it) => h('i', { class: 'tr-marca' + (it.alvo ? ' alvo' : ''), style: `left:${pos(it.p.data)}` }))),
      h('div', { class: 'tr-meses' }, meses.map((m) => h('span', { style: `left:${pos(m)}` }, new Date(m + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''))))),
    h('div', { class: 'tr-lista' }, itens.map((it) => h('div', { class: 'tr-item' + (it.alvo ? ' alvo' : '') },
      h('div', { class: 'tr-rot' }, it.marco, funcaoDe(it.p) && !it.alvo ? ` · ${FUNCOES[funcaoDe(it.p)]}` : ''),
      h('strong', null, it.p.nome),
      h('div', { class: 'mudo' }, [fmtCurta(it.p.data), it.p.distancia_km && `${String(it.p.distancia_km).replace('.', ',')} km`, it.p.altimetria_m && `${it.p.altimetria_m} m D+`].filter(Boolean).join(' · '))))));
}
// Recorte da Evolução por área do profissional (pedido da Daiane, 02/12/2026). Admin, atleta e treino veem tudo.
const EVO_POR_AREA = {
  sono: { metricas: ['sono', 'energia'], treinos: true, fisica: false, tabela: false },
  nutri: { metricas: ['energia', 'bem'], treinos: true, fisica: true, tabela: false },
  fisio: { metricas: ['dor', 'bem'], treinos: true, fisica: true, tabela: false },
  recuperacao: { metricas: ['dor', 'bem'], treinos: true, fisica: false, tabela: false },
};
function recorteEvolucao() {
  if (S.perfil.papel !== 'profissional' || minhasAreas().some((x) => !EVO_POR_AREA[x])) return null;   // treino, planejamento, mentoria: tudo
  const rs = minhasAreas().map((x) => EVO_POR_AREA[x]);
  return { metricas: [...new Set(rs.flatMap((r) => r.metricas))], treinos: rs.some((r) => r.treinos), fisica: rs.some((r) => r.fisica), tabela: rs.some((r) => r.tabela) };
}
async function secaoEvolucao(a, corpo, quem, metrica) {
  const ver = recorteEvolucao();
  if (!metrica) metrica = ver ? ver.metricas[0] : 'sono';
  const N = 12, semanas = semanasRecentes(N), desde = semanas[0];
  const [chks, sess, provas] = await Promise.all([
    q(sb.from('checkins').select('data,sono,energia,motivacao,dor').eq('atleta_id', a.id).gte('data', desde)),
    q(sb.from('sessoes_treino').select('data,feito,tipo,adaptado,adaptacao_ok,adaptacao_tipo').eq('atleta_id', a.id).gte('data', desde).lte('data', hoje())).then((l) => l.filter((r) => r.tipo !== 'descanso' && (r.data < hoje() || r.feito != null))),
    q(sb.from('provas').select('nome,data,prioridade,funcao,resultado,distancia_km,altimetria_m').eq('atleta_id', a.id)),
  ]);
  const forca = ver && !ver.metricas.includes('dor') ? null : await blocoForca(a);
  const fisica = ver && !ver.fisica ? null : await blocoEvolucaoFisica(a); if (fisica) fisica.style.cssText = 'margin-top:40px;padding-top:32px;border-top:1px solid var(--linha);border-bottom:0';
  const porSemana = (lista) => semanas.map((sm) => lista.filter((r) => segunda(r.data) === sm));
  const media = (arr, k) => { const v = arr.map((r) => r[k]).filter((n) => n != null); return v.length ? Math.round((v.reduce((x, y) => x + y, 0) / v.length) * 10) / 10 : null; };
  const cs = porSemana(chks), ss = porSemana(sess);
  const dorMax = cs.map((w) => (w.some((r) => r.dor != null) ? Math.max(...w.map((r) => r.dor ?? 0)) : null));
  const feitos = ss.map((w) => w.filter(contaComoFeito).length), previstos = ss.map((w) => w.filter((r) => !adaptacaoAAvaliar(r)).length);
  const ult4 = ss.slice(-4).flat(); const ader4 = pctFeitos(ult4);
  const bem = cs.map((w) => { const v = w.flatMap((r) => [r.sono, r.energia, r.motivacao]).filter((n) => n != null); return v.length ? Math.round((v.reduce((x, y) => x + y, 0) / v.length) * 10) / 10 : null; });
  const bemMedio = (() => { const v = bem.filter((x) => x != null); return v.length ? Math.round((v.reduce((x, y) => x + y, 0) / v.length) * 10) / 10 : null; })();
  const d14 = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
  const dor14 = chks.filter((c) => c.data >= d14 && c.dor != null).reduce((m, c) => Math.max(m, c.dor), -1);
  const semanasComCheckin = cs.filter((w) => w.length).length;
  const num = (v) => (v == null ? '—' : String(v).replace('.', ','));
  const METRICAS = { sono: ['Sono', (w) => media(w, 'sono'), 1, 4], energia: ['Energia', (w) => media(w, 'energia'), 1, 4], motivacao: ['Motivação', (w) => media(w, 'motivacao'), 1, 4], bem: ['Bem-estar', null, 1, 4], dor: ['Dor (máxima)', null, 0, 10] };
  if (ver) Object.keys(METRICAS).forEach((k) => { if (!ver.metricas.includes(k)) delete METRICAS[k]; });
  if (!METRICAS[metrica]) metrica = Object.keys(METRICAS)[0];
  const [nomeM, fnM, minM, maxM] = METRICAS[metrica];
  const serie = metrica === 'bem' ? bem : metrica === 'dor' ? dorMax : cs.map(fnM);
  const vals = serie.filter((v) => v != null); const mediaM = vals.length ? Math.round((vals.reduce((x, y) => x + y, 0) / vals.length) * 10) / 10 : null;
  // leitura automática curta (só quando há sinal claro)
  const queda = (arr) => { const v = arr.filter((x) => x != null); return v.length >= 4 && (v[v.length - 1] + v[v.length - 2]) / 2 <= (v[v.length - 3] + v[v.length - 4]) / 2 - 0.5; };
  const leituras = [];
  const veMetrica = (k) => !ver || ver.metricas.includes(k);
  if (veMetrica('sono') && queda(cs.map((w) => media(w, 'sono')))) leituras.push('o sono caiu nas duas últimas semanas');
  if ((veMetrica('motivacao') || veMetrica('bem')) && queda(cs.map((w) => media(w, 'motivacao')))) leituras.push('a motivação caiu nas duas últimas semanas');
  if ((!ver || ver.treinos) && ader4 != null && ader4 < 60) leituras.push(`foram feitos ${ader4}% dos treinos nas últimas 4 semanas`);
  if (veMetrica('dor') && dor14 >= 5) leituras.push(`apareceu dor ${dor14} nos últimos 14 dias`);
  const tile = (rot, n, suf, alerta) => h('div', { class: 'tile' }, h('div', { class: 'tile-rot' }, rot), h('div', { class: 'tile-num' }, n, suf && h('span', { class: 'suf' }, suf), alerta && h('i', { class: 'ponto' })));
  const semDados = !chks.length && !sess.length;
  const comDados = semanas.map((sm, i) => i).filter((i) => cs[i].length || previstos[i]).reverse();
  const nota5 = (v, max) => v == null ? h('span', { class: 'mudo' }, '—') : h('span', { class: 'nota-n' }, h('b', null, num(v)), `/${max}`);
  const tabela = h('details', { class: 'tabela-dados' }, h('summary', null, h('span', null, 'Ver os números semana a semana'), h('span', { class: 'mudo', style: 'font-weight:400' }, ` · ${comDados.length} semana${comDados.length === 1 ? '' : 's'} com registro`), icone('chevron', 16)),
    h('div', { class: 'tabela-box' }, comDados.length ? h('table', { class: 'tabela tabela-num' }, h('thead', null, h('tr', null, ['Semana', 'Sono', 'Energia', 'Motivação', 'Dor máx.', 'Treinos'].map((t) => h('th', null, t)))),
      h('tbody', null, comDados.map((i) => h('tr', null, h('td', null, h('strong', null, `${fmtCurta(semanas[i])}`), h('span', { class: 'mudo', style: 'font-size:12px' }, ` a ${fmtCurta(somaDias(semanas[i], 6))}`)),
        h('td', null, nota5(media(cs[i], 'sono'), 4)), h('td', null, nota5(media(cs[i], 'energia'), 4)), h('td', null, nota5(media(cs[i], 'motivacao'), 4)),
        h('td', null, dorMax[i] == null ? h('span', { class: 'mudo' }, '—') : dorMax[i] >= 5 ? h('span', { class: 'nota-n alerta' }, h('i', { class: 'ponto' }), h('b', null, dorMax[i]), '/10') : nota5(dorMax[i], 10)),
        h('td', null, previstos[i] ? h('span', { class: 'nota-n' }, h('b', null, feitos[i]), ` de ${previstos[i]}`) : h('span', { class: 'mudo' }, '—')))))) : vazio('Sem registros nas últimas 12 semanas.')));
  const temporada = linhaTemporada(provas);
  poe(limpa(corpo),
    quem !== 'atleta' && h('div', { class: 'linha entre bloco-tit' }, h('h2', null, 'Evolução do atleta · últimas 12 semanas')),
    h('div', { class: 'tiles' },
      ver && ver.metricas.includes('sono') && !ver.metricas.includes('bem') ? tile('Sono médio', num(media(chks, 'sono')), '/4', media(chks, 'sono') != null && media(chks, 'sono') <= 2) : tile('Bem-estar médio', num(bemMedio), '/4'),
      (!ver || ver.treinos) && tile('Treinos feitos', ader4 != null ? `${ader4}%` : '—', 'em 4 semanas'),
      (!ver || ver.metricas.includes('dor')) && tile('Dor máxima', dor14 >= 0 ? String(dor14) : '—', 'em 14 dias', dor14 >= 5),
      ver && ver.metricas.includes('energia') && tile('Energia média', num(media(chks, 'energia')), '/4'),
      tile('Check-ins', String(semanasComCheckin), `/${N}`)),
    h('div', { class: 'graficos' },
        h('section', null,
          h('div', { class: 'linha entre', style: 'align-items:flex-start;margin-bottom:12px' },
            h('div', null, h('h2', { style: 'margin:0' }, quem === 'atleta' ? 'Como você se sentiu' : 'Como se sentiu'), h('div', { class: 'mudo', style: 'font-size:13px;margin-top:4px' }, `${nomeM} · média ${num(mediaM)} nas ${N} semanas`)),
            Object.keys(METRICAS).length > 1 && dropdown(Object.entries(METRICAS).map(([k, v]) => [k, v[0]]), metrica, (v) => secaoEvolucao(a, corpo, quem, v), { direita: true })),
          graficoLinha(semanas, serie, { min: minM, max: maxM, passos: maxM === 10 ? [0, 5, 10] : [1, 2, 3, 4], titulo: `${nomeM} por semana`, nome: nomeM })),
        (!ver || ver.treinos) && h('section', null,
          h('div', { style: 'margin-bottom:12px' }, h('h2', { style: 'margin:0' }, 'Treinos feitos'), h('div', { class: 'mudo', style: 'font-size:13px;margin-top:4px' }, ader4 != null ? `${ader4}% nas últimas 4 semanas` : 'Sem planilha com sessões marcadas')),
          graficoTreinos(semanas, feitos, previstos, { titulo: 'Treinos feitos por semana' }))),
    semDados && h('p', { class: 'mudo', style: 'margin:16px 0 0;font-size:13px' }, quem === 'atleta' ? 'Os gráficos se preenchem a partir dos seus primeiros check-ins e treinos registrados.' : 'Ainda sem check-ins ou treinos registrados nas últimas 12 semanas.'),
    leituras.length > 0 && h('div', { class: 'comentario', style: 'margin-top:24px' }, leituras.join(', e ').replace(/^./, (c) => c.toUpperCase()) + '.' + (quem === 'atleta' ? ' Vale contar para a equipe no próximo check-in.' : '')),
    fisica,
    forca,
    temporada && h('section', { class: 'bloco', style: 'margin-top:40px;padding-top:32px;border-top:1px solid var(--linha);border-bottom:0' }, h('h2', null, 'Linha da temporada'), temporada),
    !semDados && (!ver || ver.tabela) && h('div', { style: 'margin-top:24px' }, tabela));
}

// ---- Visão geral da evolução de todos os atletas (admin): um olhar por pilar e os sinais de falha.
function miniLinha(vals, cor = '#1F8250', min = 1, max = 4) {
  const W = 84, H = 26, pts = vals.map((v, i) => (v == null ? null : [4 + (i * (W - 8)) / Math.max(1, vals.length - 1), H - 4 - ((v - min) / (max - min)) * (H - 8)]));
  const g = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'mini', role: 'img', 'aria-label': 'Tendência de bem-estar' });
  let d = ''; pts.forEach((p, i) => { if (!p) return; d += (d && pts[i - 1] ? ' L' : ' M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); });
  if (d) g.append(svgEl('path', { d, fill: 'none', stroke: cor, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  const ult = [...pts].reverse().find(Boolean); if (ult) g.append(svgEl('circle', { cx: ult[0], cy: ult[1], r: 3, fill: cor }));
  return g;
}
// Treino adaptado só conta como feito depois que a equipe diz que a adaptação faz sentido (053, Daiane 08/12/2026).
// Enquanto está "a avaliar", fica fora da conta (nem feito, nem não feito).
const contaComoFeito = (x) => x.feito === true && (!x.adaptado || x.adaptacao_ok === true);
const adaptacaoAAvaliar = (x) => x.feito === true && !!x.adaptado && x.adaptacao_ok == null;
const pctFeitos = (lista) => { const l = lista.filter((x) => !adaptacaoAAvaliar(x)); return l.length ? Math.round((l.filter(contaComoFeito).length / l.length) * 100) : null; };
async function dadosEvolucao(ativos) {
  if (!ativos.length) return [];
  const ids = ativos.map((a) => a.id), semanas = semanasRecentes(8), desde = semanas[0], d30 = new Date(Date.now() - 30 * 864e5).toISOString();
  // relógio (Daiane, 27/12/2026): últimos 7 dias de quem tem o intervals ligado, para o alerta de "fez mais / mais forte".
  // Vem antes dos treinos porque a leitura do relógio também marca como feito o que foi treinado.
  const d7r = somaDias(hoje(), -6);
  const relogio = {};
  await Promise.all(ativos.filter(relogioLigado).map(async (a) => {
    try { const r = await Promise.race([chamaIntervals({ acao: 'atividades', atleta_id: a.id, de: d7r, ate: hoje() }), new Promise((_, rej) => setTimeout(() => rej(new Error('tempo')), 8000))]); relogio[a.id] = r?.atividades || []; } catch { /* sem relógio agora: o painel segue sem esse sinal */ }
  }));
  const [chks, sess, provas, rels, recs, ocorrs, pads] = await Promise.all([
    q(sb.from('checkins').select('atleta_id,data,sono,energia,motivacao,dor').in('atleta_id', ids).gte('data', desde)),
    q(sb.from('sessoes_treino').select('atleta_id,data,tipo,feito,adaptado,adaptacao_ok,adaptacao_tipo,volume,intensidade,descricao').in('atleta_id', ids).gte('data', desde).lte('data', hoje())),
    q(sb.from('provas').select('atleta_id,nome,data,prioridade,funcao').in('atleta_id', ids).gte('data', hoje())),
    q(sb.from('relatorios').select('atleta_id,area,alertas,criado_em').in('atleta_id', ids).gte('criado_em', d30)),
    q(sb.from('checkins').select('atleta_id,data').in('atleta_id', ids).order('data', { ascending: false }).limit(500)),
    q(sb.from('ocorrencias').select('atleta_id,tipo,gravidade').in('atleta_id', ids).is('resolvido_em', null)),
    q(sb.from('perfil_equipe').select('atleta_id,padrao_adesao').in('atleta_id', ids)),
  ]);
  return ativos.map((a) => {
    const c = chks.filter((r) => r.atleta_id === a.id), ss = sess.filter((r) => r.atleta_id === a.id && r.tipo !== 'descanso' && (r.data < hoje() || r.feito != null));
    const bem = semanas.map((w) => { const v = c.filter((r) => segunda(r.data) === w).flatMap((r) => [r.sono, r.energia, r.motivacao]).filter((n) => n != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; });
    const d14 = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10), d28 = new Date(Date.now() - 28 * 864e5).toISOString().slice(0, 10);
    const dorMax = Math.max(-1, ...c.filter((r) => r.data >= d14 && r.dor != null).map((r) => r.dor));
    const s28 = ss.filter((r) => r.data >= d28), ader = pctFeitos(s28);
    const ultimo = recs.find((r) => r.atleta_id === a.id)?.data, diasSem = ultimo ? Math.round((new Date(hoje() + 'T12:00:00') - new Date(ultimo + 'T12:00:00')) / 864e5) : null;
    const prox = provas.filter((p) => p.atleta_id === a.id).sort((x, y) => (x.data < y.data ? -1 : 1))[0];
    const r30 = rels.filter((r) => r.atleta_id === a.id), alertas = r30.filter((r) => r.alertas).length;
    const motiv = c.filter((r) => r.motivacao != null).sort((x, y) => (x.data < y.data ? -1 : 1)).map((r) => r.motivacao);
    const caindo = motiv.length >= 4 && (motiv.slice(-2).reduce((x, y) => x + y, 0) / 2) <= (motiv.slice(0, 2).reduce((x, y) => x + y, 0) / 2) - 1;
    const sinais = [];
    ocorrs.filter((o) => o.atleta_id === a.id).forEach((o) => sinais.push(['critico', `avisou: ${TIPOS_OCORR[o.tipo].split(' (')[0].toLowerCase()}`]));
    if (diasSem == null) sinais.push(['alerta', 'nunca fez check-in']); else if (diasSem >= 8) sinais.push(['alerta', `sem check-in há ${diasSem} dias`]);
    if (dorMax >= 5) sinais.push(['critico', `dor ${dorMax} (14 dias)`]);
    if (ader != null && ader < 60) sinais.push(['alerta', `treinos feitos ${ader}%`]);
    // padrão de adesão (Daiane, 08/12/2026): baixa adesão avisa com 2 treinos não feitos em 7 dias; fazer mais que o previsto sempre avisa
    const padrao = pads.find((x) => x.atleta_id === a.id)?.padrao_adesao;
    const d7 = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
    const naoFeitos7 = ss.filter((r) => r.data >= d7 && (r.feito === false || r.adaptacao_ok === false || (r.feito == null && r.data < hoje()))).length;
    if (padrao === 'baixa_adesao' && naoFeitos7 >= 2) sinais.push(['critico', `baixa adesão: ${naoFeitos7} treinos não feitos em 7 dias`]);
    const mais14 = ss.filter((r) => r.data >= d14 && r.adaptado && r.adaptacao_tipo === 'mais').length;
    if (mais14) sinais.push([padrao === 'faz_mais' ? 'critico' : 'alerta', `fez mais que o previsto em ${mais14} treino${mais14 > 1 ? 's' : ''} (14 dias)`]);
    if (relogio[a.id]) {
      const lidas = comparaComRelogio(sess.filter((r) => r.atleta_id === a.id && r.data >= d7r), relogio[a.id]).filter((c2) => c2.leitura);
      const acima = lidas.filter((c2) => c2.leitura.mais || c2.leitura.forte).length;
      if (acima) sinais.push([padrao === 'faz_mais' || acima >= 2 ? 'critico' : 'alerta', `relógio: ${acima} treino${acima > 1 ? 's' : ''} mais longo${acima > 1 ? 's' : ''} ou mais forte${acima > 1 ? 's' : ''} que o previsto (7 dias)`]);
    }
    const avaliar = ss.filter(adaptacaoAAvaliar).length;
    if (avaliar) sinais.push(['alerta', `${avaliar} adaptaç${avaliar > 1 ? 'ões' : 'ão'} para avaliar`]);
    if (caindo) sinais.push(['alerta', 'motivação caindo']);
    if (alertas) sinais.push(['critico', `${alertas} relatório${alertas > 1 ? 's' : ''} com alerta`]);
    if (prox && funcaoDe(prox) === 'alvo' && Math.round((new Date(prox.data + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5) <= 21) sinais.push(['info', 'prova-alvo em até 3 semanas']);
    return { a, bem, dorMax, ader, diasSem, prox, r30, sinais };
  });
}
function linhaEvolucao(x) {
  const diasProva = x.prox ? Math.round((new Date(x.prox.data + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5) : null;
  const areas = [...new Set(x.r30.map((r) => r.area))];
  return h('tr', { class: 'click', onclick: () => (location.hash = `#/a/${x.a.id}/evolucao`) },
    h('td', null, h('strong', null, x.a.nome)),
    h('td', null, x.bem.some((v) => v != null) ? miniLinha(x.bem) : h('span', { class: 'mudo' }, '—')),
    h('td', null, x.dorMax >= 0 ? h('span', { class: x.dorMax >= 5 ? 'num-alerta' : '' }, String(x.dorMax)) : '—'),
    h('td', null, x.ader != null ? `${x.ader}%` : '—'),
    h('td', null, x.diasSem == null ? 'nunca' : x.diasSem === 0 ? 'hoje' : `há ${x.diasSem} d`),
    h('td', null, x.prox ? `${x.prox.nome.length > 18 ? x.prox.nome.slice(0, 17) + '…' : x.prox.nome} · ${diasProva} d` : '—'),
    h('td', null, areas.length ? h('span', { class: 'linha' }, areas.map(chipArea)) : h('span', { class: 'mudo' }, 'nenhum')),
    h('td', null, x.sinais.length ? h('span', { class: 'linha' }, x.sinais.map(([t, l]) => h('span', { class: 'chip sinal-' + t }, l))) : h('span', { class: 'chip sinal-ok' }, 'no eixo')));
}
const CABECALHO_EVOLUCAO = ['Atleta', 'Bem-estar (8 sem.)', 'Dor máx. (14 d)', 'Treinos feitos (4 sem.)', 'Último check-in', 'Próxima prova', 'Relatórios (30 d)', 'Sinais'];
async function quadroEvolucao(ativos) {
  const dados = await dadosEvolucao(ativos);
  if (!dados.length) return null;
  dados.sort((x, y) => y.sinais.filter((s) => s[0] !== 'info').length - x.sinais.filter((s) => s[0] !== 'info').length);
  return h('div', { class: 'card' }, h('div', { class: 'linha entre' }, h('h2', null, 'Como estão os atletas'), h('a', { href: '#/evolucao', class: 'botao leve mini' }, 'Ver tudo')),
    h('p', { class: 'mudo', style: 'font-size:.85rem' }, 'Quem tem sinal de atenção aparece primeiro. Toque no atleta para abrir os gráficos completos.'),
    h('table', { class: 'tabela' }, h('thead', null, h('tr', null, CABECALHO_EVOLUCAO.map((t) => h('th', null, t)))), h('tbody', null, dados.slice(0, 8).map(linhaEvolucao))));
}
async function telaEvolucaoGeral() {
  const atletas = await q(sb.from('atletas').select('id,nome,status,intervals_id,intervals_conectado_em').eq('status', 'ativo').order('nome'));
  const dados = await dadosEvolucao(atletas);
  const comSinal = dados.filter((x) => x.sinais.some((s2) => s2[0] !== 'info'));
  const media = (arr) => (arr.length ? Math.round(arr.reduce((x, y) => x + y, 0) / arr.length) : null);
  const aderMedia = media(dados.map((x) => x.ader).filter((v) => v != null));
  const dor = dados.filter((x) => x.dorMax >= 5).length;
  const prova30 = dados.filter((x) => x.prox && (new Date(x.prox.data + 'T12:00:00') - Date.now()) / 864e5 <= 30).length;
  dados.sort((x, y) => y.sinais.filter((s2) => s2[0] !== 'info').length - x.sinais.filter((s2) => s2[0] !== 'info').length || x.a.nome.localeCompare(y.a.nome));
  const tile = (rot, n, suf, alerta) => h('div', { class: 'tile' }, h('div', { class: 'tile-rot' }, rot), h('div', { class: 'tile-num' }, n ?? '—', suf && h('span', { class: 'suf' }, suf), alerta && h('i', { class: 'ponto' })));
  const corSinal = (x) => x.sinais.some((s2) => s2[0] === 'critico') ? 'var(--alerta)' : x.sinais.some((s2) => s2[0] === 'alerta') ? 'var(--dourado)' : 'var(--verde)';
  const textoSinais = (x) => { const t = x.sinais.filter((s2) => s2[0] !== 'info').map((s2) => s2[1]); return t.length ? t.join(' · ').replace(/^./, (c) => c.toUpperCase()) : 'No eixo'; };
  const legenda = h('span', null,
    h('span', { class: 'leg' }, h('i', { class: 'ponto', style: 'background:var(--alerta)' }), 'Dor 5 ou mais em 14 dias, ou relatório da equipe com alerta.'),
    h('span', { class: 'leg' }, h('i', { class: 'ponto', style: 'background:var(--dourado)' }), '8 dias ou mais sem check-in, menos de 60% dos treinos feitos em 4 semanas, ou motivação caindo.'),
    h('span', { class: 'leg' }, h('i', { class: 'ponto', style: 'background:var(--verde)' }), 'No eixo: nenhum sinal.'),
    h('span', { class: 'leg' }, 'Prova-alvo em até 3 semanas também aparece como aviso.'));
  poe(limpa($app),
    h('div', { class: 'cabeca', style: 'margin-bottom:24px' },
      h('div', null, h('div', { class: 'mudo eyebrow' }, 'Últimas 4 semanas'), h('h1', null, 'Evolução dos atletas'),
        h('p', { class: 'mudo', style: 'margin:8px 0 0' }, 'Os números vêm dos check-ins, da planilha de treino, das provas e dos relatórios da equipe.')),
      dica('Como ler os sinais', legenda)),
    h('div', { class: 'tiles' }, tile('Pedem conversa', comSinal.length, `/${dados.length}`), tile('Treinos feitos', aderMedia != null ? `${aderMedia}%` : null), tile('Dor 5 ou mais', dor, null, dor > 0), tile('Prova em 30 dias', prova30)),
    h('p', { class: 'nota' }, 'Treinos feitos: média das últimas 4 semanas. Dor: últimos 14 dias. Prova: próximos 30 dias.'),
    dados.length ? h('table', { class: 'tabela evol' },
      h('thead', null, h('tr', null, ['Atleta', 'Bem-estar', 'Treinos', 'Dor máx.', 'Check-in', 'Próxima prova'].map((t) => h('th', null, t)))),
      h('tbody', null, dados.map((x) => {
        const dias = x.prox ? Math.round((new Date(x.prox.data + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5) : null;
        return h('tr', { class: 'click', onclick: () => (location.hash = `#/a/${x.a.id}/evolucao`) },
          h('td', null, h('span', { class: 'quem-linha' }, avatar(x.a.nome, x.a.usuario_id, 'g36'),
            h('span', null, h('strong', null, x.a.nome), h('span', { class: 'sinal-txt' }, h('i', { class: 'ponto', style: `background:${corSinal(x)}` }), textoSinais(x))))),
          h('td', null, x.bem.some((v) => v != null) ? miniLinha(x.bem, '#7A3326') : h('span', { class: 'mudo' }, '—')),
          h('td', null, x.ader != null ? h('strong', null, `${x.ader}%`) : h('span', { class: 'mudo' }, '—')),
          h('td', null, x.dorMax >= 0 ? h('strong', { style: x.dorMax >= 5 ? 'color:var(--alerta)' : '' }, String(x.dorMax)) : h('span', { class: 'mudo' }, '—')),
          h('td', { class: x.diasSem == null ? 'mudo' : '' }, x.diasSem == null ? 'nunca' : x.diasSem === 0 ? 'hoje' : `há ${x.diasSem} dia${x.diasSem === 1 ? '' : 's'}`),
          h('td', null, x.prox ? h('span', { class: 'quem-linha' }, logoProva(x.prox.nome, 40), h('span', null, h('span', { style: 'display:block;font-size:14px' }, x.prox.nome), h('span', { class: 'mudo', style: 'font-size:12px' }, `${dias} dias`))) : h('span', { class: 'mudo' }, '—')));
      }))) : vazio('Nenhum atleta ativo.'));
  contaNumeros();
}

// ---- Lugar fixo para um PDF (Diagnóstico do atleta, Ficha Técnica da equipe). Substituir apaga o anterior.
const SLOTS_PDF = {
  diagnostico: { titulo: 'Diagnóstico Estratégico de Performance', visivel_atleta: true, visivel_equipe: false, quem: 'Só o atleta vê (e você).' },
  ficha_tecnica: { titulo: 'Ficha Técnica', visivel_atleta: false, visivel_equipe: true, quem: 'Só os profissionais vinculados veem (e você). O atleta não vê.' },
};
async function slotPdf(a, tipo) {
  const cfg = SLOTS_PDF[tipo];
  const caixa = h('div', { class: 'card slot-pdf' });
  const desenha = async () => {
    const docs = await q(sb.from('documentos').select('*').eq('atleta_id', a.id).eq('tipo', tipo).order('criado_em', { ascending: false }));
    const atual = docs[0];
    const arq = h('input', { type: 'file', accept: 'application/pdf,.pdf' });
    const bt = h('button', { class: 'sec mini', onclick: async () => {
      const file = arq.files[0];
      if (!file) return toast('Escolha o PDF.', true);
      if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) return toast('Envie em PDF.', true);
      bt.disabled = true;
      try {
        const caminho = await enviarArquivo(`${a.id}/relatorios`, file); if (!caminho) return;
        const { error } = await sb.from('documentos').insert({ atleta_id: a.id, tipo, titulo: `${cfg.titulo} — ${a.nome}`, caminho, visivel_atleta: cfg.visivel_atleta, visivel_equipe: cfg.visivel_equipe });
        if (error) { await sb.storage.from('documentos').remove([caminho]); return toast(traduzErro(error.message), true); }
        for (const d of docs) { await sb.from('documentos').delete().eq('id', d.id); if (d.caminho) await sb.storage.from('documentos').remove([d.caminho]); }
        toast(`${cfg.titulo} enviado.`); desenha();
      } finally { bt.disabled = false; }
    } }, atual ? 'Substituir PDF' : 'Enviar PDF');
    poe(limpa(caixa), h('div', { class: 'linha entre' },
      h('div', null, h('strong', null, `${cfg.titulo} (PDF)`), h('div', { class: 'mudo', style: 'font-size:.85rem' }, cfg.quem),
        atual ? h('div', { class: 'mudo', style: 'font-size:.85rem' }, `Enviado em ${fmtDataHora(atual.criado_em)}`) : h('div', { class: 'mudo', style: 'font-size:.85rem' }, 'Nenhum PDF enviado ainda.')),
      atual && h('button', { class: 'leve mini', onclick: () => abrirArquivo(atual) }, 'Abrir')),
      h('div', { class: 'linha', style: 'margin-top:.5rem' }, arq, bt));
  };
  await desenha();
  return caixa;
}
// Cartão de leitura do PDF para quem pode ver (atleta ou profissional).
async function cartaoPdf(a, tipo, texto) {
  const docs = await q(sb.from('documentos').select('*').eq('atleta_id', a.id).eq('tipo', tipo).order('criado_em', { ascending: false }).limit(1));
  if (!docs[0]) return null;
  return h('div', { class: 'card briefing-box', style: 'display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap' },
    h('div', null, h('strong', null, SLOTS_PDF[tipo].titulo), h('div', { class: 'mudo' }, texto)),
    h('button', { class: 'botao', onclick: () => abrirArquivo(docs[0]) }, 'Abrir PDF'));
}

// Direcionamento de cada profissional: quatro respostas curtas, com exemplos na linguagem da área.
const BRIEF_PERGUNTAS = [
  ['prioridade', 'O que priorizar agora', 'O foco do seu trabalho com este atleta nesta fase, ligado à prova-alvo.'],
  ['comunicacao', 'Como falar com este atleta', 'O jeito de orientar que funciona com ele.'],
  ['evitar', 'O que evitar', 'O que costuma gerar resistência, abandono ou piora.'],
  ['avisar', 'Me avise se…', 'Os sinais que pedem contato com a Daiane.'],
];
const BRIEF_EXEMPLOS = {
  sono: {
    prioridade: 'Ex.: Avaliar a qualidade do sono nas semanas de maior volume e na véspera de prova. Investigar ronco e despertares relatados.',
    comunicacao: 'Ex.: Explique em duas frases como o sono interfere na recuperação e no rendimento. Ele segue quando entende o porquê.',
    evitar: 'Ex.: Muitas mudanças de rotina ao mesmo tempo. Uma orientação por vez, com prazo para testar.',
    avisar: 'Ex.: Menos de 6 h de sono por 3 noites seguidas, suspeita de apneia ou sono ruim na semana da prova.',
  },
  nutri: {
    prioridade: 'Ex.: Estratégia de carboidrato e hidratação para treinos longos acima de 2 h, pensando na prova-alvo.',
    comunicacao: 'Ex.: Plano simples e prático, com opções. Ele desiste de planos rígidos.',
    evitar: 'Ex.: Restrição calórica na fase de construção. Linguagem de "dieta".',
    avisar: 'Ex.: Perda de peso rápida, energia baixa recorrente no check-in ou desconforto gástrico em treino longo.',
  },
  fisio: {
    prioridade: 'Ex.: Fortalecimento de tornozelo e posterior de coxa, preparando as descidas técnicas da prova-alvo.',
    comunicacao: 'Ex.: Mostre a progressão e o critério para avançar. Ele responde bem a metas claras.',
    evitar: 'Ex.: Muitos exercícios por sessão. Ele faz menos quando a lista é longa.',
    avisar: 'Ex.: Dor acima de 4, dor que altera a passada ou que volta em dois treinos seguidos.',
  },
  treino: {
    prioridade: 'Ex.: Construção de volume em subida até março, sem pular a semana de descarga.',
    comunicacao: 'Ex.: Explique o objetivo de cada treino-chave. Ajuste sem explicação gera resistência.',
    evitar: 'Ex.: Aumentar volume e intensidade na mesma semana. Treino forte em sequência.',
    avisar: 'Ex.: Duas semanas abaixo de 60% dos treinos feitos, queda de motivação ou dor relatada.',
  },
  // Pilar Mental: alertas mentais percebidos na entrevista, resiliência e execução do planejamento (definição da Daiane, 02/12/2026).
  mentoria: {
    prioridade: 'Ex.: Executar o combinado, não mais: troca o treino para mais e usa a corrida como válvula. Trabalhar o marco de 30/01 como decisão do plano, não da emoção.',
    comunicacao: 'Ex.: Lógica clara com limite firme, dito com antecedência. Feedback direto, em particular.',
    evitar: 'Ex.: Cobrança fria ou comparação pública. Fase sem marco visível.',
    avisar: 'Ex.: Semana emocional pesada com aumento de treino, inscrição em prova fora do ciclo, critério não cumprido vivido como fracasso.',
  },
  recuperacao: {
    prioridade: 'Ex.: Liberação de panturrilha e posterior depois dos treinos longos de fim de semana.',
    comunicacao: 'Ex.: Diga o que sentiu na sessão e o que ele pode fazer em casa.',
    evitar: 'Ex.: Sessão intensa nas 48 h antes de prova.',
    avisar: 'Ex.: Dor localizada que não melhora entre sessões.',
  },
};

async function adminBriefings(a, corpo) {
  const [lista, dir] = await Promise.all([q(sb.from('briefings').select('*').eq('atleta_id', a.id)), q(sb.rpc('direitos', { p_atleta: a.id }))]);
  const areasB = [...AREAS_EQUIPE, 'mentoria'];
  const pe = await q(sb.from('perfil_equipe').select('*').eq('atleta_id', a.id).maybeSingle());
  poe(limpa(corpo), await slotPdf(a, 'ficha_tecnica'), h('div', { class: 'card' }, h('h2', null, 'Perfil para a equipe'),
    h('p', { class: 'mudo' }, 'A leitura comportamental compartilhada com todos os profissionais vinculados (a Ficha Técnica). O atleta e os parceiros externos não veem. Sem termos do Eneagrama.'),
    formulario([
      { k: 'como_funciona', label: 'Resumo · Como este atleta funciona', tipo: 'textarea', linhas: 2, ph: 'Ex.: Decide rápido e pelo impulso. Rende mais com estrutura combinada antes; mudança de última hora vira ansiedade.', ajuda: 'Abre a Visão geral de todos os profissionais. Duas ou três frases.' },
      { k: 'como_trabalhar', label: 'Resumo · Como trabalhar com ele', tipo: 'textarea', linhas: 2, ph: 'Ex.: Explique o porquê de cada ajuste e combine o plano com antecedência. Feedback direto, sem rodeio.' },
      { k: 'como_lidar', label: 'Resumo · Como lidar quando aperta', tipo: 'textarea', linhas: 2, ph: 'Ex.: Sob pressão tende a esconder dor e acelerar. Pergunte de forma objetiva (0 a 10) e traga para o plano.' },
      { k: 'foco_predominante', label: 'O que move este atleta', ph: 'Ex.: provar para si mesmo que dá conta do longo' },
      { k: 'estagio_consciencia', label: 'Quanto ele já percebe os próprios padrões', ph: 'Ex.: percebe depois que acontece · A confirmar', ajuda: 'Não é obrigatório. Vazio ou "A confirmar" aparece como pendência no preenchimento.' },
      { k: 'padrao_adesao', label: 'Padrão de adesão ao plano', tipo: 'select', opcoes: Object.entries(PADROES_ADESAO).map(([v, [l]]) => [v, l]), ajuda: 'Cumpre e adapta · Quer fazer mais · Baixa adesão. Aparece em destaque para a equipe.' },
      { k: 'padrao_adesao_obs', label: 'Como isso aparece neste atleta e o que a equipe faz', tipo: 'textarea', linhas: 3, ph: 'Ex.: Em semana boa, acrescenta km no longão sem avisar. Confira o volume real no relógio toda segunda e diga o porquê do limite.' },
      { k: 'pacote_recomendado', label: 'Pacote recomendado' },
      { k: 'contexto', label: 'Contexto e histórico', tipo: 'textarea', linhas: 6 },
      { k: 'perfil_comportamental', label: 'Perfil comportamental', tipo: 'textarea', linhas: 8 },
      { k: 'pontos_atencao', label: 'Pontos de atenção para o acompanhamento', tipo: 'textarea', linhas: 5 },
      { k: 'por_fase', label: 'Por fase da temporada', tipo: 'textarea', linhas: 6, ph: 'Ex.: Base (dez–jan): tende a querer volume antes da hora. Específico (fev): …', ajuda: 'Aparece para a equipe logo abaixo dos três resumos. O atleta não vê.' },
      { k: 'proximos_passos', label: 'Próximos passos no acompanhamento', tipo: 'textarea', linhas: 4 },
      { k: 'instrucao_circulos', label: 'Instrução para os Círculos de Performance', tipo: 'textarea', linhas: 3, ajuda: 'Quem conduz o coletivo vê isto ao lado do nome do atleta na lista de inscritos.' },
    ], pe || {}, async (v) => {
      if (!(await liberaTextoEquipe(...Object.values(v).filter((x) => typeof x === 'string')))) return;
      await q(sb.from('perfil_equipe').upsert({ atleta_id: a.id, ...v }, { onConflict: 'atleta_id' })); toast('Perfil para a equipe salvo.');
    }, 'Salvar perfil para a equipe')),
    h('h2', { style: 'margin-top:1.4rem' }, 'Direcionamento por profissional'),
    h('p', { class: 'mudo' }, 'Quatro respostas curtas para cada profissional, na língua dele: o que priorizar, como falar com o atleta, o que evitar e quando te avisar. Os exemplos em cinza mostram o tom. Sem tipo, número ou termos do Eneagrama. O atleta não vê esta aba.'));
  for (const area of areasB) {
    const b = lista.find((x) => x.area === area);
    const contratado = (dir || []).includes(area);
    poe(corpo, h('div', { class: 'card' }, h('div', { class: 'linha entre', style: 'margin-bottom:16px' }, h('div', { class: 'linha' }, chipArea(area), !contratado && h('span', { class: 'chip' }, 'serviço ainda não contratado')), b && h('span', { class: 'mudo' }, `Atualizado em ${fmtDataHora(b.atualizado_em)}`)),
      formulario([
        ...BRIEF_PERGUNTAS.map(([k, rot, ajuda]) => ({ k, label: rot, tipo: 'textarea', linhas: 2, ajuda, ph: (BRIEF_EXEMPLOS[area] || {})[k] || '' })),
        { k: 'conteudo', label: 'Observações (opcional)', tipo: 'textarea', linhas: 3, ajuda: 'O que não coube nas quatro respostas.' },
      ], { ...(b?.campos || {}), conteudo: b?.conteudo || '' }, async (v) => {
          if (!(await liberaTextoEquipe(...Object.values(v).filter((x) => typeof x === 'string')))) return;
          const campos = Object.fromEntries(BRIEF_PERGUNTAS.map(([k]) => [k, (v[k] || '').trim()]).filter(([, x]) => x));
          await q(sb.from('briefings').upsert({ atleta_id: a.id, area, campos, conteudo: (v.conteudo || '').trim() }, { onConflict: 'atleta_id,area' }));
          toast('Direcionamento salvo.');
        }, 'Salvar direcionamento')));
  }
}

// ── Manual de Preenchimento (052, spec da Daiane em 08/12/2026) ─────────────────────────────────
// "Seu perfil" do atleta: 13 seções em texto corrido, nesta ordem. As colunas antigas do perfil_atleta continuam;
// mudam só os rótulos. Sem números e sem Eneagrama.
const PERFIL_SECOES = [
  ['quem_voce_e', 'Quem você é'],
  ['motivacao', 'O que te move'],
  ['recurso', 'Sua maior força'],
  ['forcas_esporte', 'Suas forças no esporte'],
  ['pontos_cegos', 'Onde você se sabota'],
  ['tendencia_pressao', 'Quando aperta'],
  ['reacao_sobrecarga', 'No limite'],
  ['padrao_atencao', 'Onde sua atenção escapa'],
  ['como_treina_melhor', 'Como você treina melhor'],
  ['voce_na_prova', 'Você na prova'],
  ['voce_temporada', 'Você e a temporada'],
  ['sinal_abertura', 'Como você melhora como atleta'],
];
const PERFIL_MIN = 700;
// os mesmos títulos em terceira pessoa, para a equipe (ela/ele pelo sexo do cadastro)
function secoesTerceira(sexo) {
  const f = sexo === 'F', ele = f ? 'ela' : 'ele', Ele = f ? 'Ela' : 'Ele', dele = f ? 'dela' : 'dele', o = f ? 'a' : 'o';
  return { quem_voce_e: `Quem ${ele} é`, motivacao: `O que ${o} move`, recurso: `A maior força ${dele}`, forcas_esporte: `As forças ${dele} no esporte`,
    pontos_cegos: `Onde ${ele} se sabota`, tendencia_pressao: 'Quando aperta', reacao_sobrecarga: 'No limite', padrao_atencao: `Onde a atenção ${dele} escapa`,
    como_treina_melhor: `Como ${ele} treina melhor`, voce_na_prova: `${Ele} na prova`, voce_temporada: `${Ele} e a temporada`, sinal_abertura: `Como ${ele} melhora como atleta` };
}
const perfilTemTexto = (pa) => !!pa && (PERFIL_SECOES.some(([k]) => (pa[k] || '').trim()) || !!(pa.perguntas_pre || pa.perguntas_pos));

// markdown simples e seguro (sem innerHTML): **negrito**, listas com "-", "•" ou "1." e parágrafos
function mdLeve(texto) {
  const inline = (t) => t.split(/(\*\*[^*\n]+\*\*)/g).map((p) => (/^\*\*[^*\n]+\*\*$/.test(p) ? h('strong', null, p.slice(2, -2)) : p));
  const ehItem = (l) => /^\s*([-•*]|\d+[.)])\s+/.test(l);
  const out = []; let par = [], lista = null;
  const fechaPar = () => { if (par.length) out.push(h('p', null, par.flatMap((l, i) => (i ? [h('br'), ...inline(l)] : inline(l))))); par = []; };
  const fechaLista = () => { if (lista) out.push(h(lista.num ? 'ol' : 'ul', { class: 'md-lista' }, lista.itens.map((l) => h('li', null, inline(l))))); lista = null; };
  for (const bruta of String(texto || '').replace(/\r/g, '').split('\n')) {
    const l = bruta.trim();
    if (!l) { fechaPar(); fechaLista(); continue; }
    if (ehItem(l)) {
      fechaPar();
      const num = /^\d/.test(l);
      if (!lista || lista.num !== num) { fechaLista(); lista = { num, itens: [] }; }
      lista.itens.push(l.replace(/^([-•*]|\d+[.)])\s+/, ''));
    } else { fechaLista(); par.push(l); }
  }
  fechaPar(); fechaLista();
  return h('div', { class: 'md' }, out);
}

// contador de caracteres embaixo de um campo de texto; alerta abaixo do mínimo
function contadorTexto(campo, min = PERFIL_MIN) {
  if (!campo) return;
  const el = h('div', { class: 'contador' });
  const atualiza = () => {
    const n = campo.value.trim().length;
    el.textContent = !n ? `Vazio · mínimo de ${min} caracteres` : n < min ? `${n} caracteres · faltam ${min - n} para o mínimo de ${min}` : `${n} caracteres`;
    el.classList.toggle('abaixo', n < min);
  };
  campo.addEventListener('input', atualiza); atualiza();
  campo.closest('.cheio')?.append(el);
}

// ── Completude por atleta (item 9) e documento oculto (item 10)
// Padrão de adesão ao plano (Daiane, 08/12/2026): como o atleta se comporta com a planilha e o que a equipe faz com isso
const PADROES_ADESAO = {
  cumpre_adapta: ['Cumpre e adapta', 'Faz todos os treinos, adapta quando precisa e avisa a equipe. Atenção ao excesso: cumprir mesmo doente ou com dor.'],
  faz_mais: ['Quer fazer mais', 'Quando se sente bem, passa do prescrito e se cuida menos. A equipe precisa ficar em cima: volume, ritmo e descanso.'],
  baixa_adesao: ['Baixa adesão', 'Falha treinos e some sem avisar. A equipe precisa puxar o contato e simplificar o plano.'],
  a_confirmar: ['A confirmar', 'Ainda sem leitura suficiente.'],
};
const PE_COMPLETUDE = [['padrao_adesao', 'Padrão de adesão ao plano'], ['como_funciona', 'Resumo · como funciona'], ['como_trabalhar', 'Resumo · como trabalhar com ele'], ['como_lidar', 'Resumo · quando aperta'],
  ['foco_predominante', 'O que move este atleta'], ['estagio_consciencia', 'Quanto ele já percebe os próprios padrões'], ['por_fase', 'Por fase da temporada'],
  ['contexto', 'Contexto e histórico'], ['perfil_comportamental', 'Perfil comportamental'], ['pontos_atencao', 'Pontos de atenção']];
const estagioAConfirmar = (v) => !String(v || '').trim() || /a\s*confirmar/i.test(String(v));
const docOcultoPerfil = (d) => d.visivel_atleta === false && (d.tipo === 'diagnostico' || /personalidade/i.test(d.titulo || ''));
function calculaCompletude({ pa, pe, provas = [], briefings = [], areas = [] }) {
  const itens = [];
  for (const [k, rot] of PERFIL_SECOES) {
    const n = (pa?.[k] || '').trim().length;
    itens.push({ grupo: 'Seu manual (atleta)', rot, ok: n >= PERFIL_MIN, det: !n ? 'vazio' : n < PERFIL_MIN ? `${n} de ${PERFIL_MIN} caracteres` : '' });
  }
  const terc = pe?.perfil_terceira || {};
  const faltaTerc = PERFIL_SECOES.filter(([k]) => (pa?.[k] || '').trim() && !(terc[k] || '').trim()).length;
  itens.push({ grupo: 'Perfil para a equipe', rot: 'Seu manual em terceira pessoa', ok: perfilTemTexto(pa) && !faltaTerc, det: faltaTerc ? `${faltaTerc} seç${faltaTerc === 1 ? 'ão' : 'ões'} sem versão da equipe` : 'vazio' });
  itens.push({ grupo: 'Seu manual (atleta)', rot: 'Perguntas de antes e depois', ok: !!(pa?.perguntas_pre && pa?.perguntas_pos), det: pa?.perguntas_pre || pa?.perguntas_pos ? 'falta antes ou depois' : 'vazio' });
  for (const [k, rot] of PE_COMPLETUDE) {
    const v = (pe?.[k] || '').trim();
    const aberto = k === 'estagio_consciencia' ? estagioAConfirmar(v) : k === 'padrao_adesao' ? (!v || v === 'a_confirmar') : !v;
    itens.push({ grupo: 'Perfil para a equipe', rot, ok: !aberto, det: v && aberto ? 'A confirmar' : 'vazio' });
  }
  for (const p of provas) itens.push({ grupo: 'Provas', rot: `Estratégia · ${p.nome}`, ok: !!(p.estrategia || '').trim(), det: 'sem estratégia' });
  for (const ar of areas) {
    const b = briefings.find((x) => x.area === ar);
    itens.push({ grupo: 'Direcionamento', rot: AREAS[ar] || ar, ok: !!(b && ((b.campos && Object.keys(b.campos).length) || (b.conteudo || '').trim())), det: 'faltando' });
  }
  const feitos = itens.filter((x) => x.ok).length;
  return { pct: itens.length ? Math.round((100 * feitos) / itens.length) : 0, total: itens.length, feitos, faltam: itens.filter((x) => !x.ok) };
}
// carrega tudo de uma vez para vários atletas (painel) ou um só (Visão geral)
async function dadosCompletude(ids) {
  if (!ids.length) return new Map();
  const [pas, pes, provas, briefs, docs, dirs] = await Promise.all([
    q(sb.from('perfil_atleta').select('*').in('atleta_id', ids)),
    q(sb.from('perfil_equipe').select('*').in('atleta_id', ids)),
    q(sb.from('provas').select('id,atleta_id,nome,data,estrategia').in('atleta_id', ids).gte('data', hoje())),
    q(sb.from('briefings').select('atleta_id,area,campos,conteudo').in('atleta_id', ids)),
    q(sb.from('documentos').select('id,atleta_id,tipo,titulo,visivel_atleta').in('atleta_id', ids).eq('visivel_atleta', false)),
    Promise.all(ids.map((id) => sb.rpc('direitos', { p_atleta: id }).then(({ data }) => data || []))),
  ]);
  const m = new Map();
  ids.forEach((id, i) => {
    const dir = dirs[i];
    const areas = [...AREAS_EQUIPE, 'mentoria'].filter((x) => dir.includes(x));
    const pe = pes.find((x) => x.atleta_id === id);
    m.set(id, {
      ...calculaCompletude({ pa: pas.find((x) => x.atleta_id === id), pe, provas: provas.filter((x) => x.atleta_id === id), briefings: briefs.filter((x) => x.atleta_id === id), areas }),
      semEstagio: estagioAConfirmar(pe?.estagio_consciencia),
      docsOcultos: docs.filter((d) => d.atleta_id === id && docOcultoPerfil(d)),
    });
  });
  return m;
}
const corPct = (p) => (p >= 85 ? 'var(--verde)' : p >= 50 ? 'var(--dourado)' : 'var(--alerta)');
function barraPct(p) { return h('span', { class: 'barra-pct', title: `${p}% preenchido` }, h('i', { style: `width:${p}%;background:${corPct(p)}` })); }
// cartão da Visão geral (admin): % e o que falta, por grupo
function cartaoCompletude(a, c) {
  if (!c) return null;
  const grupos = {};
  for (const x of c.faltam) (grupos[x.grupo] ||= []).push(x);
  const destino = { 'Seu manual (atleta)': 'perfil', 'Perfil para a equipe': 'briefings', Provas: 'provas', Direcionamento: 'briefings' };
  return h('section', { class: 'bloco completude nao-imprime' },
    h('div', { class: 'linha entre bloco-tit' }, h('h2', null, 'Preenchimento'), h('strong', { style: `color:${corPct(c.pct)}` }, `${c.pct}%`)),
    barraPct(c.pct),
    h('div', { class: 'mudo', style: 'font-size:13px;margin-top:8px' }, `${c.feitos} de ${c.total} itens no mínimo do Manual de Preenchimento.`),
    c.docsOcultos.map((d) => h('div', { class: 'alerta-box', style: 'margin-top:10px;font-size:13px' }, h('strong', null, 'Documento oculto: '), `"${d.titulo}" está escondido do atleta. `, h('a', { href: `#/a/${a.id}/documentos` }, 'Revisar'))),
    c.semEstagio && h('div', { class: 'alerta-box', style: 'margin-top:10px;font-size:13px' }, `Defina o estágio de consciência de ${primeiroNome(a.nome)}. `, h('a', { href: `#/a/${a.id}/briefings` }, 'Abrir')),
    Object.entries(grupos).map(([g, lista]) => h('details', { class: 'guia', style: 'margin-top:10px' },
      h('summary', null, `${g} · ${lista.length} abaixo do mínimo`),
      h('ul', { class: 'falta-lista' }, lista.map((x) => h('li', null, x.rot, x.det && h('span', { class: 'mudo' }, ` · ${x.det}`)))),
      h('a', { class: 'botao leve mini', style: 'margin-top:8px', href: `#/a/${a.id}/${destino[g]}` }, 'Preencher'))));
}

// ── Matriz da temporada: só admin. Uma linha por fase da metodologia (Daiane, 08/12/2026), com o período de cada uma
// e como o atleta se comporta nela: risco, como aparece e conduta.
const FASES_TEMPORADA = ['Base', 'Construção', 'Específico', 'Polimento', 'Prova', 'Transição'];
async function cartaoMatriz(a, d) {
  const atual = Array.isArray(d?.matriz_temporada) ? d.matriz_temporada : [];
  const linhas = FASES_TEMPORADA.map((fase) => {
    const v = atual.find((x) => x.fase === fase) || {};
    const ta = (k, ph) => { const el = h('textarea', { rows: 2, placeholder: ph }); el.value = v[k] || ''; return el; };
    const periodo = h('input', { placeholder: 'Ex.: dez–jan', value: v.periodo || '' });
    return { fase, periodo, risco: ta('risco', 'Ex.: volume antes da hora'), como: ta('como_aparece', 'Ex.: longão maior que o combinado em semana boa'), conduta: ta('conduta', 'Ex.: teto de km por semana; conferir o realizado toda segunda') };
  });
  const bt = h('button', { type: 'button', onclick: async () => {
    bt.disabled = true;
    try {
      const matriz = linhas.map((l) => ({ fase: l.fase, periodo: l.periodo.value.trim(), risco: l.risco.value.trim(), como_aparece: l.como.value.trim(), conduta: l.conduta.value.trim() })).filter((x) => x.periodo || x.risco || x.como_aparece || x.conduta);
      await q(sb.from('diagnosticos').upsert({ atleta_id: a.id, matriz_temporada: matriz }, { onConflict: 'atleta_id' }));
      toast('Matriz salva.');
    } finally { bt.disabled = false; }
  } }, 'Salvar matriz');
  return h('div', { class: 'card' }, h('h2', null, 'Matriz da temporada'),
    h('p', { class: 'mudo' }, 'Só você vê. Como o atleta se comporta em cada fase: o período no planejamento dele, o risco, como aparece no dia a dia e a conduta combinada. Fase que não se aplica fica em branco.'),
    h('div', { class: 'rolar' }, h('table', { class: 'tabela matriz' },
      h('thead', null, h('tr', null, ['Fase', 'Período', 'Risco', 'Como aparece', 'Conduta'].map((t) => h('th', null, t)))),
      h('tbody', null, linhas.map((l) => h('tr', null, h('td', null, h('strong', null, l.fase)), h('td', { class: 'matriz-periodo' }, l.periodo), h('td', null, l.risco), h('td', null, l.como), h('td', null, l.conduta)))))),
    h('div', { class: 'acoes' }, bt));
}

// Leitura do Eneagrama para profissional com permissão individual (055): só leitura, o diagnóstico inteiro,
// inclusive notas internas e matriz da temporada (decisão da Daiane, 09/12/2026, para o Linaldo).
async function leituraEneagrama(a, corpo) {
  const d = await q(sb.from('diagnosticos').select('*').eq('atleta_id', a.id).maybeSingle());
  const info = (rot, val) => val && h('div', { style: 'margin-bottom:.8rem' }, h('div', { class: 'brief-rot' }, rot), h('div', { class: 'pre' }, val));
  const datas = d && [['Entrevista', d.data_entrevista], ['Início da auto-observação', d.auto_observacao_inicio], ['Devolutiva', d.devolutiva_data]].filter(([, v]) => v);
  const matriz = (Array.isArray(d?.matriz_temporada) ? d.matriz_temporada : []).filter((x) => x.periodo || x.risco || x.como_aparece || x.conduta);
  const cardQ = await cartaoQuestionarios(a, null, { leitura: true });
  poe(limpa(corpo),
    h('div', { class: 'card' }, h('h2', null, 'Perfil de Eneagrama'),
      h('p', { class: 'mudo', style: 'margin:0 0 12px' }, 'Acesso de leitura liberado pela Daiane. Uso interno: não compartilhe tipo, asa, subtipo nem as notas com o atleta.'),
      d ? h('div', null,
        h('div', { class: 'linha', style: 'gap:8px;flex-wrap:wrap;margin-bottom:12px' },
          d.tipo && h('span', { class: 'chip' }, 'Tipo: ' + d.tipo), d.asa && h('span', { class: 'chip' }, 'Asa: ' + d.asa),
          d.subtipo && h('span', { class: 'chip' }, 'Subtipo: ' + d.subtipo + (d.contratipo ? ' (contratipo)' : '')), d.nivel && h('span', { class: 'chip' }, 'Nível: ' + d.nivel)),
        datas.length > 0 && h('p', { class: 'mudo', style: 'font-size:13px' }, datas.map(([r, v]) => `${r}: ${fmtData(v)}`).join(' · ')),
        info('Investigando a Personalidade — resultado', d.investigando), info('Riso-Hudson (Grupos I e II)', d.riso_hudson),
        info('Hipóteses', d.hipoteses),
        info('Comportamento em prova e sob fadiga', d.eixo_prova), info('Relação com o treino', d.eixo_treino), info('Ego, comparação e vínculo com o treinador', d.eixo_vinculo),
        info('Risco de lesão e esgotamento', d.eixo_risco), info('Adesão a nutrição e prevenção', d.eixo_adesao),
        info('Forças e recursos naturais', d.forcas), info('Estilo de comunicação com treinador e equipe', d.comunicacao), info('Padrão de tomada de decisão', d.decisao),
        info('Sabotadores e padrões de risco', d.sabotadores), info('Notas internas', d.notas_internas))
        : vazio('A Daiane ainda não registrou o perfil de Eneagrama deste atleta.')),
    matriz.length > 0 && h('div', { class: 'card' }, h('h2', null, 'Matriz da temporada'),
      h('div', { class: 'rolar' }, h('table', { class: 'tabela' },
        h('thead', null, h('tr', null, ['Fase', 'Período', 'Risco', 'Como aparece', 'Conduta'].map((t) => h('th', null, t)))),
        h('tbody', null, matriz.map((x) => h('tr', null, h('td', null, h('strong', null, x.fase)), h('td', null, x.periodo || ''), h('td', { class: 'pre' }, x.risco || ''), h('td', { class: 'pre' }, x.como_aparece || ''), h('td', { class: 'pre' }, x.conduta || ''))))))),
    cardQ);
}

async function adminDiagnostico(a, corpo) {
  const [d, pa] = await Promise.all([q(sb.from('diagnosticos').select('*').eq('atleta_id', a.id).maybeSingle()), q(sb.from('perfil_atleta').select('*').eq('atleta_id', a.id).maybeSingle())]);
  // "Seu perfil" (item 1): 13 seções na ordem em que o atleta lê; contador com alerta abaixo de 700 caracteres
  const fPerfil = formulario([
    ...PERFIL_SECOES.map(([k, label]) => ({ k, label, tipo: 'textarea', linhas: 6 })),
    { k: 'perguntas_pre', label: 'Perguntas de antes e depois · antes da prova (uma por linha)', tipo: 'textarea', linhas: 4 },
    { k: 'perguntas_pos', label: 'Perguntas de antes e depois · depois da prova (uma por linha)', tipo: 'textarea', linhas: 4 },
  ], pa || {}, async (v) => {
    if (!(await liberaTextoAtleta(...Object.values(v).filter((x) => typeof x === 'string')))) return;
    // item 1B: o estágio de consciência não é obrigatório, mas a falta dele aparece antes de publicar
    const pe = await q(sb.from('perfil_equipe').select('estagio_consciencia').eq('atleta_id', a.id).maybeSingle());
    if (estagioAConfirmar(pe?.estagio_consciencia) && !(await confirma(`Defina o estágio de consciência de ${primeiroNome(a.nome)} em Direcionamento da equipe ("Quanto ele já percebe os próprios padrões"). Dá para publicar agora e definir depois.`, { titulo: 'Estágio de consciência em aberto', ok: 'Publicar assim', cancelar: 'Voltar' }))) return;
    await q(sb.from('perfil_atleta').upsert({ atleta_id: a.id, ...v }, { onConflict: 'atleta_id' })); toast('Seu manual publicado para o atleta.');
  }, 'Publicar para o atleta');
  PERFIL_SECOES.forEach(([k]) => contadorTexto(fPerfil.elements[k]));
  // versão em terceira pessoa para a equipe: mesmas seções, "ela/ele" no lugar de "você"
  const peT = await q(sb.from('perfil_equipe').select('perfil_terceira').eq('atleta_id', a.id).maybeSingle());
  const t3 = secoesTerceira(a.sexo);
  const fTerc = formulario(PERFIL_SECOES.map(([k]) => ({ k, label: t3[k], tipo: 'textarea', linhas: 5 })), peT?.perfil_terceira || {}, async (v) => {
    if (!(await liberaTextoEquipe(...Object.values(v).filter((x) => typeof x === 'string')))) return;
    const mapa = Object.fromEntries(Object.entries(v).filter(([, x]) => x));
    await q(sb.from('perfil_equipe').upsert({ atleta_id: a.id, perfil_terceira: mapa }, { onConflict: 'atleta_id' })); toast('Versão da equipe salva.');
  }, 'Salvar versão da equipe');
  const paraEquipe = h('div', { class: 'card' }, h('h2', null, 'Seu manual · versão para a equipe'),
    h('p', { class: 'mudo' }, `O mesmo conteúdo, em terceira pessoa ("${a.sexo === 'F' ? 'ela' : 'ele'}"), para os profissionais vinculados. Aparece na Visão geral deles, abaixo da ficha técnica. O atleta não vê esta versão.`), fTerc);
  const paraAtleta = h('div', { class: 'card' }, h('h2', null, 'Seu manual (o atleta lê no app)'),
    h('p', { class: 'mudo' }, 'Aparece na tela "Seu manual" do atleta, em texto corrido, nesta ordem. Aceita **negrito** e listas com "-". Mínimo de 700 caracteres por seção. Só descrição do comportamento: sem tipo, número ou termos do Eneagrama. As perguntas também aparecem em Provas.'),
    fPerfil);
  const slotDiag = await slotPdf(a, 'diagnostico');
  const cardQ = await cartaoQuestionarios(a, (inv, riso) => {
    const f = corpo.querySelector('form textarea[name=investigando]')?.form; if (!f) return;
    if (inv) f.elements.investigando.value = inv; if (riso) f.elements.riso_hudson.value = riso; toast('Copiado. Revise e salve o perfil.');
  });
  poe(limpa(corpo), cardQ, h('div', { class: 'card' }, h('h2', null, 'Identificação de perfil (Eneagrama)'),
    h('p', { class: 'mudo' }, 'Visível só para você. Profissionais, parceiros e atleta não acessam esta aba em nenhuma hipótese. Abaixo deste quadro: o PDF do Diagnóstico e a parte que o atleta vê no app, sempre sem termos do Eneagrama.'),
    formulario([
      { k: 'investigando', label: 'Investigando a Personalidade — resultado', tipo: 'textarea', linhas: 2, ph: 'Ex.: A 3 · C 7 · E 6 …' },
      { k: 'riso_hudson', label: 'Riso-Hudson (Grupos I e II)', tipo: 'textarea', linhas: 2 },
      { k: 'data_entrevista', label: 'Entrevista', tipo: 'date' },
      { k: 'auto_observacao_inicio', label: 'Início da auto-observação', tipo: 'date' },
      { k: 'devolutiva_data', label: 'Devolutiva', tipo: 'date' },
      { k: 'hipoteses', label: 'Hipóteses (4 possibilidades entre os 27 subtipos)', tipo: 'textarea', linhas: 3 },
      { k: 'tipo', label: 'Tipo (fechado na devolutiva)' },
      { k: 'subtipo', label: 'Subtipo', tipo: 'select', opcoes: [['Conservação', 'Conservação'], ['Social', 'Social'], ['Sexual', 'Sexual']] },
      { k: 'asa', label: 'Asa' },
      { k: 'nivel', label: 'Nível de consciência' },
      { k: 'contratipo', label: 'Contratipo', tipo: 'check' },
      { k: 'eixo_prova', label: 'Comportamento em prova e sob fadiga', tipo: 'textarea', linhas: 3 },
      { k: 'eixo_treino', label: 'Relação com o treino', tipo: 'textarea', linhas: 3 },
      { k: 'eixo_vinculo', label: 'Ego, comparação e vínculo com o treinador', tipo: 'textarea', linhas: 3 },
      { k: 'eixo_risco', label: 'Risco de lesão e esgotamento', tipo: 'textarea', linhas: 3 },
      { k: 'eixo_adesao', label: 'Adesão a nutrição e prevenção', tipo: 'textarea', linhas: 3 },
      { k: 'forcas', label: 'Forças e recursos naturais', tipo: 'textarea', linhas: 4 },
      { k: 'comunicacao', label: 'Estilo de comunicação com treinador e equipe', tipo: 'textarea', linhas: 3 },
      { k: 'decisao', label: 'Padrão de tomada de decisão', tipo: 'textarea', linhas: 3 },
      { k: 'sabotadores', label: 'Sabotadores e padrões de risco', tipo: 'textarea', linhas: 3 },
      { k: 'notas_internas', label: 'Notas internas', tipo: 'textarea', linhas: 6 },
    ], d || {}, async (v) => {
      await q(sb.from('diagnosticos').upsert({ atleta_id: a.id, ...v }, { onConflict: 'atleta_id' }));
      toast('Perfil salvo.');
    }, 'Salvar perfil')));
  poe(corpo, slotDiag, paraAtleta, paraEquipe, await cartaoMatriz(a, d));
}

async function adminEquipe() {
  const [perfis, convites] = await Promise.all([
    q(sb.from('perfis').select('*').order('papel').order('nome')),
    q(sb.from('convites').select('*').order('criado_em', { ascending: false })),
  ]);
  const papeis = [['admin', 'Admin'], ['profissional', 'Profissional'], ['parceiro', 'Parceiro externo'], ['atleta', 'Atleta'], ['pendente', 'Pendente']];
  const selConvite = seletorAreas([]);
  const formConvite = formulario([
    { k: 'email', label: 'E-mail', tipo: 'email', req: true },
    { k: 'nome', label: 'Nome', req: true },
    { k: 'papel', label: 'Papel', tipo: 'select', opcoes: [['profissional', 'Profissional da Aprumo'], ['parceiro', 'Parceiro externo (acesso restrito)'], ['admin', 'Admin']], vazio: false, ajuda: 'Parceiro externo vê só o resumo que você escrever e as provas do atleta, e envia atualizações para você.' },
    { k: 'organizacao', label: 'Assessoria / clínica', ajuda: 'Ex.: nome da assessoria parceira.' },
  ], { papel: 'profissional' }, async (v) => {
    const areas = selConvite.valor();
    const erro = validaAreas(v.papel, areas); if (erro) return toast(erro, true);
    v.email = v.email.toLowerCase(); v.areas = areas;
    await q(sb.from('convites').insert(v));
    toast('Convite registrado. Avise a pessoa para entrar com esse e-mail.');
    adminEquipe();
  }, 'Registrar convite');
  formConvite.querySelector('.campos').append(h('div', { class: 'cheio' }, h('label', null, 'Áreas que atende'), selConvite,
    h('div', { class: 'ajuda' }, 'Marque todas. A primeira marcada é a principal. Obrigatório para profissional.')));
  const PAPEL = Object.fromEntries(papeis);
  const areasTxt = (x) => areasDe(x).map((a2) => AREAS[a2] || a2).join(', ');
  const pendentes = convites.filter((c) => !c.usado_em);
  const caixaConv = h('div', { class: 'card novo-rel', style: 'display:none' }, h('h2', null, 'Convidar profissional ou parceiro'),
    h('p', { class: 'mudo', style: 'font-size:14px' }, 'Cadastre o e-mail antes. Quando a pessoa entrar pela primeira vez com esse e-mail, o acesso já vem configurado. Atletas não passam por aqui: o cadastro deles fica em Atletas.'),
    formConvite);
  formConvite.querySelector('.acoes')?.append(h('button', { type: 'button', class: 'leve', onclick: () => { caixaConv.style.display = 'none'; } }, 'Cancelar'));
  const pessoa = (p2) => {
    const el = h('div');
    const eu = p2.id === S.perfil.id;
    const ver = () => poe(limpa(el), h('div', { class: 'item' + (p2.ativo ? '' : ' inativo') },
      h('span', { class: 'avatar g36' }, iniciais(p2.nome || p2.email)),
      h('div', { class: 'item-txt' }, h('strong', null, p2.nome || p2.email, eu && h('span', { class: 'mudo', style: 'font-weight:400' }, ' · você')),
        h('div', { class: 'mudo' }, [PAPEL[p2.papel] || p2.papel, !['atleta', 'pendente'].includes(p2.papel) && areasTxt(p2), p2.organizacao, p2.email].filter(Boolean).join(' · '))),
      !p2.ativo && h('span', { class: 'ponto-txt mudo', style: 'font-size:12px' }, h('i', { class: 'ponto', style: 'background:var(--cinza)' }), 'Sem acesso'),
      btEditar(editar)));
    const editar = () => {
      const nome = h('input', { value: p2.nome || '', placeholder: ' ' });
      const papel = h('select', null, papeis.map(([v, l]) => h('option', { value: v }, l))); papel.value = p2.papel;
      const area = seletorAreas(areasDe(p2));
      const org = h('input', { value: p2.organizacao || '', placeholder: ' ' });
      const ativo = h('input', { type: 'checkbox', checked: p2.ativo });
      poe(limpa(el), h('div', { class: 'cat-edita' },
        h('div', { class: 'linha', style: 'gap:12px;margin-bottom:16px' }, h('span', { class: 'avatar g36' }, iniciais(p2.nome || p2.email)), h('div', null, h('strong', null, p2.nome || p2.email), h('div', { class: 'mudo', style: 'font-size:13px' }, p2.email))),
        h('div', { class: 'campos-grade' },
          h('div', { class: 'campo' }, nome, h('label', null, 'Nome')),
          h('div', { class: 'campo fixo' }, papel, h('label', null, 'Papel')),
          h('div', { class: 'campo' }, org, h('label', null, 'Assessoria / clínica'))),
        !['atleta', 'pendente'].includes(p2.papel) && h('div', { style: 'margin-top:16px' }, h('label', null, 'Áreas que atende'), area),
        h('label', { class: 'check', style: 'margin-top:16px' }, ativo, 'Acesso ativo'),
        h('div', { class: 'acoes' },
          h('button', { onclick: async () => {
            if (eu && (papel.value !== 'admin' || !ativo.checked)) return toast('Você não pode tirar o seu próprio acesso de admin.', true);
            if (papel.value === 'atleta' && p2.papel !== 'atleta') return toast('Para virar atleta, cadastre em Atletas com este e-mail.', true);
            const erro = validaAreas(papel.value, area.valor()); if (erro) return toast(erro, true);
            const v = { nome: nome.value.trim(), papel: papel.value, areas: area.valor(), organizacao: org.value.trim() || null, ativo: ativo.checked };
            await q(sb.from('perfis').update(v).eq('id', p2.id));
            Object.assign(p2, v); toast('Atualizado.');
            if (eu) { S.perfil = null; render(); } else ver();
          } }, 'Salvar'),
          h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar'),
          !eu && p2.ativo && h('button', { type: 'button', class: 'perigo', style: 'margin-left:auto', onclick: async () => {
            const vs = await q(sb.from('vinculos').select('id').eq('profissional_id', p2.id).eq('ativo', true));
            if (!await confirma(`Remover ${p2.nome || p2.email} da equipe? O acesso ao app acaba agora${vs.length ? ` e ${vs.length === 1 ? 'o vínculo com 1 atleta é desfeito' : `os vínculos com ${vs.length} atletas são desfeitos`}` : ''}. O que a pessoa já registrou (relatórios, avaliações) fica guardado. Dá para convidar de novo depois.`, { ok: 'Remover da equipe', perigo: true })) return;
            if (vs.length) await q(sb.from('vinculos').update({ ativo: false }).eq('profissional_id', p2.id).eq('ativo', true));
            await q(sb.from('perfis').update({ ativo: false }).eq('id', p2.id));
            if (p2.email) await q(sb.from('convites').delete().eq('email', p2.email.toLowerCase()));
            toast('Removido da equipe.'); adminEquipe();
          } }, 'Remover da equipe'))));
    };
    ver(); return el;
  };
  const equipe = perfis.filter((x) => !['atleta', 'pendente'].includes(x.papel) && x.ativo);
  const removidos = perfis.filter((x) => !['atleta', 'pendente'].includes(x.papel) && !x.ativo);
  const outros = perfis.filter((x) => ['atleta', 'pendente'].includes(x.papel));
  poe(limpa($app),
    h('div', { class: 'cabeca' },
      h('div', null, h('div', { class: 'mudo eyebrow' }, `${equipe.length} na equipe${pendentes.length ? ` · ${pendentes.length} convite${pendentes.length === 1 ? '' : 's'} pendente${pendentes.length === 1 ? '' : 's'}` : ''}`), h('h1', null, 'Equipe')),
      h('div', { class: 'linha cabeca-acoes' }, dica('Papel e áreas', 'Cada pessoa tem um papel (o que pode acessar) e as áreas que atende (o que faz). Os dois se somam: a admin também responde pelas suas áreas, e um profissional pode atender mais de uma.'),
        h('button', { class: 'criar', 'aria-label': 'Convidar', onclick: () => { caixaConv.style.display = 'block'; } }, icone('plus', 16), h('span', { class: 'rot' }, 'Convidar')))),
    caixaConv,
    pendentes.length > 0 && h('section', { class: 'bloco' }, h('h2', null, 'Convites aguardando o primeiro acesso'),
      h('div', { class: 'lista' }, pendentes.map((c) => h('div', { class: 'item' }, h('span', { class: 'avatar g36' }, iniciais(c.nome || c.email)),
        h('div', { class: 'item-txt' }, h('strong', null, c.nome), h('div', { class: 'mudo' }, [PAPEL[c.papel] || c.papel, areasTxt(c), c.organizacao, c.email].filter(Boolean).join(' · '))),
        h('span', { class: 'ponto-txt mudo', style: 'font-size:12px' }, h('i', { class: 'ponto', style: 'background:var(--dourado)' }), 'Aguardando'),
        h('button', { type: 'button', class: 'leve mini', onclick: async () => { if (!await confirma(`Cancelar o convite de ${c.nome || c.email}?`)) return; await q(sb.from('convites').delete().eq('email', c.email)); adminEquipe(); } }, 'Cancelar convite'))))),
    h('section', { class: 'bloco' }, h('h2', null, 'Equipe com acesso'), h('div', { class: 'lista' }, equipe.map(pessoa))),
    removidos.length > 0 && h('details', { class: 'guia', style: 'margin:8px 0 24px' }, h('summary', null, `Removidos da equipe (${removidos.length})`),
      h('p', { class: 'mudo', style: 'font-size:13px' }, 'Sem acesso ao app. Para devolver o acesso, abra, marque "Acesso ativo" e salve; depois refaça os vínculos com os atletas.'),
      h('div', { class: 'lista' }, removidos.map(pessoa))),
    outros.length > 0 && h('section', { class: 'bloco' }, h('h2', null, 'Atletas e pendentes com login'), h('div', { class: 'lista' }, outros.map(pessoa))));
}

// =====================================================================
// SEÇÕES COMPARTILHADAS
// =====================================================================
// ---- Eneagrama: o atleta nunca vê tipo, asa ou subtipo. Só a descrição comportamental.
// Antes de salvar um texto que o atleta vai ler, procura menções técnicas e pede confirmação.
// Termos que entregam o Eneagrama (spec 08/12/2026, item 8). Os nomes comuns (leal, entusiasta, investigador, amor, valor)
// só contam depois de "tipo" ou "perfil", para não travar texto comum; os outros nomes contam sozinhos.
const RX_ENEAGRAMA = new RegExp([
  String.raw`\beneagrama\b`, String.raw`\beneatipo`, String.raw`\btipos?\s*[1-9]\b`, String.raw`\b[1-9]\s*w\s*[1-9]\b`, String.raw`\basas?\b`, String.raw`\bsubtipo`,
  String.raw`\bsexual\s*[1-9]`, String.raw`\bsocial\s*[1-9]`, String.raw`\bconserva[cç][aã]o\s*[1-9]`, String.raw`\bautopreserva`, String.raw`\b(SX|SO|SP|AU)\s*[1-9]\b`, String.raw`\b[1-9]\s*(SX|SO|SP)\b`,
  String.raw`\bcontratipo`, String.raw`\bcentros?\s+(mental|emocional|instintivo|visceral|da\s+cabe[cç]a|do\s+cora[cç][aã]o)`, String.raw`\binstint`, String.raw`\bfixa[cç](ão|ao|ões|oes)\b`, String.raw`\bpaix(ão|ao|ões|oes)\b`,
  String.raw`\b(perfeccionista|ajudante|realizador|individualista|desafiador|pacificador|experto)\b`,
  String.raw`\b(tipo|perfil)\s+(leal|entusiasta|investigador|amor|valor|observador|questionador|lealista)\b`,
].join('|'), 'i');
async function liberaTexto(quem, ...textos) {
  const achado = textos.filter(Boolean).join('\n').match(RX_ENEAGRAMA);
  if (!achado) return true;
  return await confirma(`Este texto vai aparecer para ${quem} e cita "${achado[0]}". O perfil exato do Eneagrama (tipo, asa, subtipo) fica só com você. Para atleta e profissionais, só a descrição do comportamento.`, { titulo: 'Salvar mesmo assim?', ok: 'Salvar assim', cancelar: 'Voltar e ajustar', perigo: false });
}
const liberaTextoAtleta = (...t) => liberaTexto('o atleta', ...t);
const liberaTextoEquipe = (...t) => liberaTexto('a equipe', ...t);

async function secaoPlanos(a, corpo, admin) {
  const planos = await q(sb.from('planos').select('*').eq('atleta_id', a.id).order('periodo_inicio', { ascending: false, nullsFirst: false }));
  const marcos = planos.length ? await q(sb.from('planos_marcos').select('plano_id,chave,feito_em').in('plano_id', planos.map((p) => p.id))) : [];
  const podeMarcar = admin || S.perfil.papel === 'atleta';
  limpa(corpo);
  if (planos.length) { if (S.perfil?.papel === 'atleta' && S.cabAtleta) poe(limpa(S.cabAtleta.acao), botaoImprimir(a, 'Planejamento')); else poe(corpo, botaoImprimir(a, 'Planejamento')); }
  if (S.perfil?.papel !== 'atleta') { const rm = resumoMarcas(a.marcas, 'Marcas do atleta (base para o planejamento)', a.marcas_cadastro); if (rm) poe(corpo, rm); }
  const camposPlano = [
    { k: 'titulo', label: 'Título', req: true, ph: 'Temporada 2027' },
    { k: 'periodo_inicio', label: 'Início', tipo: 'date' },
    { k: 'periodo_fim', label: 'Fim', tipo: 'date' },
    { k: 'conteudo', label: 'Planejamento', tipo: 'textarea', linhas: 14, ph: 'Objetivo, provas-alvo, fases do ciclo, prioridades por pilar (Corpo, Mente, Direção, Conexão), marcos de revisão.' },
    { k: 'visivel_atleta', label: 'Visível para o atleta', tipo: 'check', padrao: true, ajuda: 'O atleta lê este texto: descreva o comportamento, sem tipo, asa ou subtipo do Eneagrama.' },
  ];
  if (admin) {
    const novo = h('div', { class: 'card', style: 'display:none' }, h('h2', null, 'Novo planejamento'),
      formulario(camposPlano, { visivel_atleta: true, titulo: PLANOS[a.plano] || '' }, async (v) => {
        if (v.visivel_atleta && !(await liberaTextoAtleta(v.titulo, v.conteudo))) return;
        await q(sb.from('planos').insert({ atleta_id: a.id, ...v })); toast('Planejamento criado.'); secaoPlanos(a, corpo, admin);
      }, 'Criar'));
    poe(corpo, h('div', { class: 'acoes', style: 'margin:0 0 1rem' }, h('button', { onclick: () => (novo.style.display = 'block') }, icone('plus', 16), 'Novo planejamento')), novo);
  }
  if (!admin && S.perfil?.papel === 'atleta') {
    const provasA = await q(sb.from('provas').select('nome,data,prioridade,funcao,resultado,distancia_km,altimetria_m').eq('atleta_id', a.id));
    const lt = linhaTemporada(provasA);
    if (planos[0] && S.cabAtleta) S.cabAtleta.eyebrow.textContent = `Atualizado em ${fmtCurta((planos[0].atualizado_em || '').slice(0, 10) || hoje())}`;
    if (lt) poe(corpo, h('section', { class: 'bloco' }, h('h2', null, 'Linha da temporada'), lt));
  }
  if (!planos.length) poe(corpo, vazio(admin ? 'Nenhum planejamento ainda.' : 'O planejamento ainda está sendo preparado.', { icone: 'target', titulo: admin ? 'Sem planejamento' : 'Planejamento a caminho' }));
  for (const p of planos) {
    const card = h('div', { class: 'card plano-card' });
    const ver = () => poe(limpa(card), 
      h('div', { class: 'linha entre' }, h('h2', { style: 'margin:0' }, p.titulo),
        h('div', { class: 'linha' }, h('span', { class: 'mudo' }, `${fmtData(p.periodo_inicio)} a ${fmtData(p.periodo_fim)}`),
          admin && !p.visivel_atleta && h('span', { class: 'chip' }, 'rascunho'),
          admin && h('button', { class: 'leve mini', onclick: editar }, 'Editar'))),
      planoLegivel(p, marcos.filter((m) => m.plano_id === p.id), podeMarcar),
      h('div', { class: 'mudo', style: 'margin-top:.5rem;font-size:.8rem' }, `Atualizado em ${fmtDataHora(p.atualizado_em)}`));
    const editar = () => poe(limpa(card), formulario(camposPlano, p, async (v) => {
      if (v.visivel_atleta && !(await liberaTextoAtleta(v.titulo, v.conteudo))) return;
      await q(sb.from('planos').update(v).eq('id', p.id)); Object.assign(p, v); toast('Salvo.'); ver();
    }, 'Salvar', h('span', null,
      h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar'), ' ',
      h('button', { type: 'button', class: 'perigo', onclick: async () => { if (!await confirma('Apagar este planejamento?')) return; await q(sb.from('planos').delete().eq('id', p.id)); secaoPlanos(a, corpo, admin); } }, 'Apagar'))));
    ver();
    poe(corpo, card);
  }
}

// ---------- Planejamento legível (v0.19) ----------
// O texto do planejamento continua sendo um só (a admin edita como texto). Na leitura ele vira seções:
// títulos "N. TÍTULO" (com ou sem réguas ━━━), listas com "•", subtítulos em caixa alta, linhas de prova
// ("13/03 · Prova · Função · ..."), semana-tipo ("Seg · ...") e o calendário mês a mês ("DEZ/26 · item · item"),
// cujos itens viram marcos que o atleta marca como feitos (tabela planos_marcos).
const MESES_PLANO = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const ehRegua = (l) => /^\s*[━─═=_\-]{6,}\s*$/.test(l);
const reMesPlano = /^(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)\/(\d{2})\s*[·:-]\s*(.+)$/i;
const reProvaPlano = /^(\d{2}\/\d{2})\s*·\s*(.+)$/;
const reDiaPlano = /^(Seg|Ter|Qua|Qui|Sex|Sáb|Sab|Dom)\s*·\s*(.+)$/;
const capitaliza = (t) => t.charAt(0) + t.slice(1).toLowerCase();
const ehSubtitulo = (l) => {
  const t = l.trim(); if (!t || t.startsWith('•') || t.length > 110 || /[.:]$/.test(t)) return false;
  const cabeca = t.split(/\s[—–-]\s/)[0];
  return cabeca.length >= 4 && /[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(cabeca) && cabeca === cabeca.toUpperCase();
};
function lePlano(texto) {
  const linhas = (texto || '').replace(/\r/g, '').split('\n');
  const secoes = []; let atual = { titulo: null, linhas: [] };
  linhas.forEach((l, i) => {
    if (ehRegua(l)) return;
    const m = l.trim().match(/^(\d{1,2})\.\s+(.+)$/);
    const cercada = (i > 0 && ehRegua(linhas[i - 1])) || (i + 1 < linhas.length && ehRegua(linhas[i + 1]));
    if (m && (cercada || m[2] === m[2].toUpperCase())) { secoes.push(atual); atual = { num: m[1], titulo: m[2].trim(), linhas: [] }; return; }
    atual.linhas.push(l);
  });
  secoes.push(atual);
  return secoes.filter((x) => x.titulo || x.linhas.some((l) => l.trim()));
}
const chaveMarco = (mes, item) => `${mes}|${item.trim()}`;
function mesAtualPlano() { const d = new Date(); return `${MESES_PLANO[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`; }
function itensCalendario(secoes) {
  const itens = [];
  for (const s of secoes) for (const l of s.linhas) {
    const m = l.trim().match(reMesPlano); if (!m) continue;
    const mes = `${m[1].toUpperCase()}/${m[2]}`;
    m[3].split(/\s+·\s+/).map((x) => x.trim()).filter(Boolean).forEach((item) => itens.push({ mes, item, chave: chaveMarco(mes, item) }));
  }
  return itens;
}
function planoLegivel(p, marcos, podeMarcar) {
  const secoes = lePlano(p.conteudo);
  const temEstrutura = secoes.some((x) => x.titulo);
  if (!temEstrutura) return h('div', { class: 'pre', style: 'margin-top:.75rem' }, p.conteudo || '');
  const feitos = new Set(marcos.map((m) => m.chave));
  const itens = itensCalendario(secoes);
  const atual = mesAtualPlano();
  const raiz = h('div', { class: 'plano-legivel' });
  // Progresso
  let progresso = null;
  const atualizaProgresso = () => {
    if (!progresso) return;
    const n = itens.filter((x) => feitos.has(x.chave)).length, total = itens.length, pct = total ? Math.round((n / total) * 100) : 0;
    const doMes = itens.filter((x) => x.mes === atual);
    limpa(progresso);
    poe(progresso,
      h('div', { class: 'linha entre' }, h('strong', null, 'Seu caminho na temporada'), h('span', { class: 'mudo' }, `${n} de ${total} marcos · ${pct}%`)),
      h('div', { class: 'plano-barra' }, h('i', { style: `width:${pct}%` })),
      doMes.length > 0 && h('div', { class: 'mudo', style: 'margin-top:.4rem' },
        `Este mês (${atual.toLowerCase()}): ${doMes.filter((x) => feitos.has(x.chave)).length} de ${doMes.length} feitos.`, ' ',
        h('a', { href: '#', onclick: (e) => { e.preventDefault(); raiz.querySelector('.plano-mes.atual')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 'Ver o mês')));
    raiz.querySelectorAll('.plano-mes').forEach((bloco) => {
      const its = itens.filter((x) => x.mes === bloco.dataset.mes); const k = its.filter((x) => feitos.has(x.chave)).length;
      const cont = bloco.querySelector('.plano-mes-cont'); if (cont) cont.textContent = `${k}/${its.length}`;
      bloco.classList.toggle('completo', its.length > 0 && k === its.length);
    });
  };
  if (itens.length) { progresso = h('div', { class: 'plano-progresso' }); poe(raiz, progresso); }
  const marca = async (chave, caixa) => {
    caixa.disabled = true;
    try {
      if (caixa.checked) { await q(sb.from('planos_marcos').insert({ plano_id: p.id, chave })); feitos.add(chave); }
      else { await q(sb.from('planos_marcos').delete().eq('plano_id', p.id).eq('chave', chave)); feitos.delete(chave); }
      caixa.closest('label')?.classList.toggle('feito', caixa.checked);
      atualizaProgresso();
    } catch (e) { caixa.checked = !caixa.checked; } finally { caixa.disabled = !podeMarcar; }
  };
  for (const s of secoes) {
    const sec = h('section', { class: 'plano-secao' });
    if (s.titulo) poe(sec, h('h3', { class: 'plano-titulo' }, s.num && h('span', { class: 'plano-num' }, s.num.padStart(2, '0')), capitaliza(s.titulo)));
    let lista = null;
    const fechaLista = () => { lista = null; };
    for (const bruta of s.linhas) {
      const l = bruta.trim();
      if (!l) { fechaLista(); continue; }
      if (l.startsWith('•')) { if (!lista) { lista = h('ul', { class: 'plano-lista' }); poe(sec, lista); } poe(lista, h('li', null, l.replace(/^•\s*/, ''))); continue; }
      fechaLista();
      const mm = l.match(reMesPlano);
      if (mm) {
        const mes = `${mm[1].toUpperCase()}/${mm[2]}`;
        const its = mm[3].split(/\s+·\s+/).map((x) => x.trim()).filter(Boolean);
        const [mi, ai] = [MESES_PLANO.indexOf(mm[1].toUpperCase()), Number(mm[2])];
        const agora = new Date(), passado = ai + 2000 < agora.getFullYear() || (ai + 2000 === agora.getFullYear() && mi < agora.getMonth());
        poe(sec, h('div', { class: `plano-mes${mes === atual ? ' atual' : ''}${passado ? ' passado' : ''}`, 'data-mes': mes },
          h('div', { class: 'plano-mes-cab' }, h('strong', null, `${capitaliza(mm[1])}/${mm[2]}`), mes === atual && h('span', { class: 'chip' }, 'agora'), h('span', { class: 'plano-mes-cont mudo' })),
          its.map((item) => {
            const chave = chaveMarco(mes, item), ok = feitos.has(chave);
            const caixa = h('input', { type: 'checkbox', checked: ok, disabled: !podeMarcar, onchange: (e) => marca(chave, e.target) });
            const prova = /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ ]{4,}\s\d{2}\/\d{2}/.test(item);
            return h('label', { class: `plano-item${ok ? ' feito' : ''}${prova ? ' prova' : ''}` }, caixa, h('span', null, item));
          })));
        continue;
      }
      const mp = l.match(reProvaPlano);
      if (mp && mp[2].split('·').length >= 2) {
        const [nome, funcao, ...resto] = mp[2].split(/\s*·\s*/);
        const forte = /ALVO|PREPARAT/i.test(funcao || '');
        poe(sec, h('div', { class: `plano-prova${forte ? ' forte' : ''}` }, h('span', { class: 'plano-data' }, mp[1]),
          h('div', null, h('strong', null, nome), funcao && h('span', { class: 'chip plano-funcao' }, capitaliza(funcao)), resto.length > 0 && h('div', { class: 'mudo' }, resto.join(' · ')))));
        continue;
      }
      const md = l.match(reDiaPlano);
      if (md) { poe(sec, h('div', { class: 'plano-dia' }, h('strong', null, md[1]), h('span', null, md[2]))); continue; }
      if (ehSubtitulo(l)) { const [cab, ...resto] = l.split(/\s[—–]\s/); poe(sec, h('h4', { class: 'plano-sub' }, capitaliza(cab), resto.length > 0 && h('span', { class: 'mudo' }, ' — ' + resto.join(' — ')))); continue; }
      poe(sec, h('p', null, l));
    }
    poe(raiz, sec);
  }
  atualizaProgresso();
  return raiz;
}

const fmtDistancia = (d) => [d.nome, d.km != null && `${String(d.km).replace('.', ',')} km`, d.dplus != null && `${d.dplus} m D+`].filter(Boolean).join(' · ');
async function secaoProvas(a, corpo, admin) {
  const provas = await q(sb.from('provas').select('*').eq('atleta_id', a.id).order('data', { nullsFirst: false }));
  const campos = [
    { k: 'nome', label: 'Prova', req: true }, { k: 'data', label: 'Data', tipo: 'date' }, { k: 'local', label: 'Local' },
    { k: 'distancia_km', label: 'Distância (km)', tipo: 'number' }, { k: 'altimetria_m', label: 'Altimetria (m D+)', tipo: 'number' },
    { k: 'funcao', label: 'Função na temporada', tipo: 'select', opcoes: Object.entries(FUNCOES).map(([k, l]) => [k, `${l} — ${FUNCAO_DESC[k]}`]), ajuda: 'Alvo é a macro (uma por temporada). As outras são micros que servem a ela.' },
    { k: 'meta', label: 'Meta', tipo: 'textarea', linhas: 2 },
    { k: 'estrategia', label: 'Estratégia de prova (ritmo, nutrição, pontos-chave, plano B)', tipo: 'textarea', linhas: 5 },
    { k: 'resultado', label: 'Resultado', tipo: 'textarea', linhas: 2 },
  ];
  limpa(corpo);
  const ehAtletaP = S.perfil.papel === 'atleta';
  provas.sort((x, y) => (x.data || '9999') < (y.data || '9999') ? -1 : 1);
  const futuras = provas.filter((p) => !p.data || p.data >= hoje()), passadas = provas.filter((p) => p.data && p.data < hoje()).reverse();
  const alvo = futuras.find((p) => funcaoDe(p) === 'alvo');
  const ano = (alvo?.data || futuras.find((p) => p.data)?.data || hoje()).slice(0, 4);
  const diasAlvo = alvo?.data ? Math.round((new Date(alvo.data + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5) : null;
  const caixaNova = h('div', { class: 'card', style: 'display:none' });
  if (ehAtletaP && S.cabAtleta) S.cabAtleta.eyebrow.textContent = `Temporada ${ano} · ${futuras.length} prova${futuras.length === 1 ? '' : 's'}`;
  if (ehAtletaP && alvo) poe(corpo, h('div', { class: 'alvo-destaque' },
    h('div', null, h('div', { class: 'tile-rot' }, `Prova-alvo · ${alvo.nome}${alvo.data ? ' · ' + new Date(alvo.data + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '').replace(/ de /g, ' ') : ''}`),
      h('div', { class: 'tile-num' }, String(diasAlvo ?? '—'), h('span', { class: 'suf' }, 'dias')),
      [alvo.distancia_km && `${String(alvo.distancia_km).replace('.', ',')} km`, alvo.altimetria_m && `${alvo.altimetria_m} m D+`, alvo.meta && `Meta: ${alvo.meta}`].filter(Boolean).length > 0 && h('div', { class: 'mudo', style: 'font-size:13px;margin-top:8px' }, [alvo.distancia_km && `${String(alvo.distancia_km).replace('.', ',')} km`, alvo.altimetria_m && `${alvo.altimetria_m} m D+`, alvo.meta && `Meta: ${alvo.meta}`].filter(Boolean).join(' · '))),
    logoProva(alvo.nome, 72)));
  if (!ehAtletaP) poe(corpo, h('div', { class: 'linha entre bloco-tit', style: 'align-items:flex-start' },
    h('div', null, h('h2', { style: 'margin:0' }, `Temporada ${ano}`),
      h('div', { class: 'mudo', style: 'font-size:13px;margin-top:4px' }, [`${futuras.length} prova${futuras.length === 1 ? '' : 's'}`, diasAlvo != null && `alvo em ${diasAlvo} dias`].filter(Boolean).join(' · '))),
    h('div', { class: 'linha', style: 'gap:16px' }, provas.length > 0 && botaoImprimir(a, 'Provas e estratégia'),
      admin && h('button', { type: 'button', class: 'criar mini-criar', 'aria-label': 'Adicionar prova', onclick: () => { caixaNova.style.display = caixaNova.style.display === 'none' ? 'block' : 'none'; caixaNova.querySelector('input')?.focus(); } }, icone('plus', 16), h('span', { class: 'rot' }, 'Adicionar prova')))), caixaNova);
  const area = h('div');
  if (admin) {
    const fp = formulario(campos, {}, async (v, f) => { if (!(await confirmaMacro(a.id, v))) return; await q(sb.from('provas').insert({ atleta_id: a.id, ...v })); toast('Prova adicionada.'); secaoProvas(a, corpo, admin); }, 'Adicionar');
    const [{ data: todas }, { data: cat }] = await Promise.all([sb.from('provas').select('nome,data,local,distancia_km,altimetria_m'), sb.from('provas_catalogo').select('nome,local,data_proxima,provas_distancias(nome,km,dplus,fonte,ordem)').eq('ativo', true)]);
    const conhecidas = [...new Map([...(cat || []).map((c) => ({ nome: c.nome, local: c.local, data: c.data_proxima })), ...(todas || [])].map((p) => [p.nome.trim().toLowerCase(), p])).values()];
    fp.elements.nome.setAttribute('list', 'provas-conhecidas');
    // Distâncias do catálogo: escolher uma preenche km e altimetria.
    const selDist = h('select'); const dicaDist = h('div', { class: 'ajuda' });
    const campoDist = h('div', { style: 'display:none' }, h('label', null, 'Distância desta prova'), selDist, dicaDist);
    fp.elements.distancia_km.parentElement.before(campoDist);
    selDist.addEventListener('change', () => {
      const d = selDist._lista?.[selDist.value]; if (!d) return;
      fp.elements.distancia_km.value = d.km ?? '';
      fp.elements.altimetria_m.value = d.dplus ?? '';
      dicaDist.textContent = d.dplus != null ? `Altimetria: ${d.fonte || 'catálogo'}.` : 'Altimetria desta distância ainda não cadastrada: preencha se souber.';
    });
    fp.elements.nome.addEventListener('change', () => { const nome = fp.elements.nome.value.trim().toLowerCase(); const m = conhecidas.find((p) => p.nome.trim().toLowerCase() === nome);
      if (m) for (const k of ['data', 'local', 'distancia_km', 'altimetria_m']) if (!fp.elements[k].value && m[k] != null) fp.elements[k].value = m[k];
      const c = (cat || []).find((x) => x.nome.trim().toLowerCase() === nome);
      const lista = (c?.provas_distancias || []).sort((x, y) => x.ordem - y.ordem);
      selDist._lista = lista; dicaDist.textContent = '';
      poe(limpa(selDist), h('option', { value: '' }, 'Escolher a distância…'), lista.map((d, i) => h('option', { value: i }, fmtDistancia(d))));
      campoDist.style.display = lista.length ? '' : 'none'; });
    poe(caixaNova, h('div', null, h('h2', null, 'Adicionar prova'),
      h('p', { class: 'mudo' }, 'Ao digitar, escolha uma prova já cadastrada para outros atletas: assim o Calendário agrupa todo mundo que vai na mesma prova.'),
      h('datalist', { id: 'provas-conhecidas' }, conhecidas.map((p) => h('option', { value: p.nome }))), fp));
  }
  poe(corpo, area);
  if (!provas.length) return poe(area, vazio('Nenhuma prova no calendário.', { icone: 'flag', titulo: 'Sem provas' }));
  const linhaProva = (p) => {
    const card = h('div', { class: 'prova-linha' + (p.data && p.data < hoje() ? ' passou' : '') });
    const f = funcaoDe(p);
    const dataLonga = p.data ? new Date(p.data + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, '').replace(/ de /g, ' ') : 'sem data';
    const temDet = p.meta || p.estrategia || p.resultado;
    const det = h('div', { class: 'prova-det', hidden: true });
    const ver = () => { poe(limpa(card),
      h('div', { class: 'prova-row' },
        logoProva(p.nome, 56),
        h('div', { class: 'item-txt' }, h('strong', null, p.nome), h('div', { class: 'mudo' }, [p.distancia_km && `${String(p.distancia_km).replace('.', ',')} km`, p.altimetria_m && `${Number(p.altimetria_m).toLocaleString('pt-BR')} m D+`, p.local].filter(Boolean).join(' · ') || '—')),
        h('div', { class: 'prova-funcao' }, f ? [h('strong', { class: f === 'alvo' ? 'alvo' : '' }, FUNCOES[f]), h('div', { class: 'mudo' }, FUNCAO_DESC[f])] : h('span', { class: 'mudo' }, '—')),
        h('div', { class: 'prova-data' }, dataLonga),
        h('div', { class: 'prova-acoes' },
          temDet && h('button', { type: 'button', class: 'chip-acao', 'aria-expanded': 'false', onclick: (e) => { det.hidden = !det.hidden; e.currentTarget.classList.toggle('aberto', !det.hidden); e.currentTarget.setAttribute('aria-expanded', String(!det.hidden)); } },
            icone(p.resultado && p.data < hoje() ? 'flag' : 'target', 14), p.resultado && p.data < hoje() ? 'Resultado' : 'Estratégia', icone('chevron', 14)),
          admin && btEditar(editar, 'Editar prova'))),
      det);
      poe(limpa(det),
        p.meta && h('p', { class: 'pre', style: 'margin:0 0 8px' }, h('strong', null, 'Meta: '), p.meta),
        p.estrategia && h('div', { class: 'comentario pre', style: 'margin:0 0 8px' }, h('strong', null, 'Estratégia de prova'), '\n', p.estrategia),
        p.resultado && h('p', { class: 'pre', style: 'margin:0' }, h('strong', null, 'Resultado: '), p.resultado));
    };
    const editar = () => poe(limpa(card), h('div', { class: 'prova-edita' }, formulario(campos, p, async (v) => { if (!(await confirmaMacro(a.id, v, p.id))) return; await q(sb.from('provas').update(v).eq('id', p.id)); Object.assign(p, v); ver(); }, 'Salvar',
      h('span', { class: 'linha' }, h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar'),
        h('button', { type: 'button', class: 'perigo', onclick: async () => { if (!await confirma('Apagar prova?')) return; await q(sb.from('provas').delete().eq('id', p.id)); secaoProvas(a, corpo, admin); } }, 'Apagar')))));
    ver();
    return card;
  };
  if (ehAtletaP) poe(area, h('div', { class: 'linha entre bloco-tit', style: 'margin-top:8px' }, h('h2', null, alvo ? 'No caminho' : 'Próximas provas'), provas.length > 0 && botaoImprimir(a, 'Provas e estratégia')));
  poe(area, h('div', { class: 'lista-provas-full' }, (ehAtletaP && alvo ? futuras.filter((x) => x !== alvo) : futuras).map(linhaProva)),
    passadas.length > 0 && [h('h2', { style: 'margin:40px 0 8px' }, 'Provas anteriores'), h('div', { class: 'lista-provas-full' }, passadas.map(linhaProva))]);
}

const visibilidade = (r) => (r.compartilhar_equipe && r.visivel_atleta ? 'Equipe e atleta veem' : r.compartilhar_equipe ? 'Só a equipe vê' : r.visivel_atleta ? 'Só o atleta vê' : 'Privado');
// Registro de atendimento do profissional: três respostas, na língua da área.
const AREAS_REGISTRO_SIMPLES = ['treino', 'fisio', 'nutri', 'sono', 'recuperacao'];
const REGISTRO_EXEMPLOS = {
  sono: ['Ex.: Revisei a polissonografia. Índice de apneia leve; orientei posição e rotina de 30 min antes de dormir.', 'Ex.: Pode haver mais cansaço de manhã nas próximas 2 semanas. Evitar treino forte antes das 7h.', 'Ex.: Retorno em 30 dias com novo registro de sono.'],
  nutri: ['Ex.: Ajustei o carboidrato dos treinos longos e incluí gel a cada 40 min acima de 90 min.', 'Ex.: Testar a estratégia no longão de sábado e me contar como o estômago reagiu.', 'Ex.: Reavaliar em 3 semanas, depois da prova-treino.'],
  fisio: ['Ex.: Liberação de panturrilha e teste de força. Tornozelo esquerdo com 80% da força do direito.', 'Ex.: Liberado para subida leve; evitar descida técnica até o próximo atendimento.', 'Ex.: Retorno em 10 dias; seguir os exercícios 3× na semana.'],
  treino: ['Ex.: Fechou o bloco de base com 85% dos treinos. Subida rendeu bem; ritmo de plano ainda instável.', 'Ex.: Semana que vem é de descarga. Pode ter mais fome e sono.', 'Ex.: Entra o bloco de construção com treino de subida na quarta.'],
  recuperacao: ['Ex.: Liberação de posterior e panturrilha depois do longão.', 'Ex.: Panturrilha direita mais tensa; observar no próximo treino forte.', 'Ex.: Nova sessão depois do próximo longão.'],
};

function cartaoRelatorio(r, { admin, aoMudar }) {
  const campos = (CAMPOS_RELATORIO[r.area] || []).filter(([k]) => r.campos?.[k] && !(AREAS_REGISTRO_SIMPLES.includes(r.area) && ['equipe', 'proximo'].includes(k)));
  const [d, m] = diaMes(r.data_atendimento || (r.criado_em || '').slice(0, 10) || hoje());
  const podeVer = admin || r.autor_id === S.perfil.id;
  return h('div', { class: 'item rel-item' },
    h('span', { class: 'data' }, h('b', null, d), m),
    h('div', { class: 'item-txt' },
      h('div', { class: 'rel-tit' }, h('i', { class: 'ponto', style: `background:${COR_AREA[r.area] || 'var(--cinza)'}` }), h('strong', null, AREAS[r.area] || r.area), h('span', { class: 'mudo' }, r.autor_nome || ''),
        admin && !r.lido_admin_em && h('span', { class: 'novo-txt' }, 'novo')),
      r.resumo && h('div', { class: 'rel-txt pre' }, r.resumo),
      r.campos?.equipe && h('div', { class: 'pre', style: 'font-size:14px;margin-top:8px' }, h('strong', null, 'Para a equipe: '), r.campos.equipe),
      r.campos?.proximo && AREAS_REGISTRO_SIMPLES.includes(r.area) && h('div', { class: 'pre mudo', style: 'font-size:14px;margin-top:4px' }, h('strong', null, 'Próximo passo: '), r.campos.proximo),
      r.alertas && h('div', { class: 'alerta-box', style: 'margin-top:12px' }, h('strong', null, 'Alerta para a equipe: '), r.alertas),
      campos.length > 0 && h('details', { class: 'rel-det' }, h('summary', null, 'Ver detalhes'),
        campos.map(([k, l]) => h('div', { style: 'margin-top:12px' }, h('div', { class: 'mudo', style: 'font-size:12px;font-weight:500' }, l), h('div', { class: 'pre', style: 'font-size:14px' }, r.campos[k])))),
      h('div', { class: 'rel-meta' },
        podeVer && h('span', null, visibilidade(r)),
        admin && !r.lido_admin_em && h('button', { type: 'button', class: 'leve mini ver-original', onclick: async () => { await q(sb.from('relatorios').update({ lido_admin_em: new Date().toISOString() }).eq('id', r.id)); aoMudar(); } }, icone('ok', 14), 'Marcar como lido'),
        admin && h('button', { type: 'button', class: 'icone-bt perigo-ic', title: 'Apagar relatório', 'aria-label': 'Apagar relatório', onclick: async () => { if (!await confirma('Apagar relatório?')) return; await q(sb.from('relatorios').delete().eq('id', r.id)); aoMudar(); } }, icone('trash', 16)))));
}

async function secaoRelatorios(a, corpo, { podeEscrever, areas, admin = S.perfil.papel === 'admin', soVisiveis = false, area: filtroArea = '' }) {
  let qr = sb.from('relatorios').select('*').eq('atleta_id', a.id).order('data_atendimento', { ascending: false }).order('criado_em', { ascending: false });
  const todos = await q(qr);
  const lista = filtroArea ? todos.filter((r) => r.area === filtroArea) : todos;
  limpa(corpo);
  const recarregar = (extra = {}) => secaoRelatorios(a, corpo, { podeEscrever, areas, admin, soVisiveis, area: filtroArea, ...extra });
  const caixa = h('div', { class: 'card novo-rel' });
  const montar = (area) => {
    poe(limpa(caixa), h('div', { class: 'linha entre', style: 'margin-bottom:16px' }, h('h2', { style: 'margin:0' }, AREAS_REGISTRO_SIMPLES.includes(area) ? 'Registrar atendimento' : 'Novo relatório'),
      areas.length > 1 ? dropdown(areas.map((x) => [x, AREAS[x]]), area, (v) => montar(v), { direita: true }) : chipArea(area)));
    if (AREAS_REGISTRO_SIMPLES.includes(area)) {
      const ex = REGISTRO_EXEMPLOS[area] || [];
      poe(caixa, h('p', { class: 'mudo', style: 'margin:-8px 0 16px' }, 'Três respostas curtas. A Daiane e a equipe usam para ajustar treino, alimentação e planejamento.'),
        formulario([
          { k: 'data_atendimento', label: 'Data do atendimento', tipo: 'date', req: true },
          { k: 'resumo', label: 'O que você fez e o que encontrou', tipo: 'textarea', linhas: 3, req: true, ph: ex[0] },
          { k: 'equipe', label: 'O que a equipe precisa saber ou ajustar', tipo: 'textarea', linhas: 2, ph: ex[1] },
          { k: 'proximo', label: 'Próximo passo', tipo: 'textarea', linhas: 2, ph: ex[2] },
          { k: 'alertas', label: 'Alerta urgente (opcional)', tipo: 'textarea', linhas: 2, ph: 'Só se for algo que a equipe precisa saber hoje. Aparece em vermelho e avisa a Daiane.' },
          { k: 'quem', label: 'Quem vê', tipo: 'select', vazio: false, opcoes: [['equipe', 'A Daiane e a equipe do atleta'], ['todos', 'A Daiane, a equipe e o atleta'], ['daiane', 'Só a Daiane']] },
        ], { data_atendimento: hoje(), quem: 'equipe' }, async (v) => {
          const extra = {}; if (v.equipe) extra.equipe = v.equipe; if (v.proximo) extra.proximo = v.proximo;
          const compartilhar_equipe = v.quem !== 'daiane', visivel_atleta = v.quem === 'todos';
          if ((visivel_atleta || compartilhar_equipe) && !(await liberaTexto(visivel_atleta ? 'o atleta' : 'a equipe', v.resumo, v.alertas, ...Object.values(extra)))) return;
          await q(sb.from('relatorios').insert({ atleta_id: a.id, area, data_atendimento: v.data_atendimento, resumo: v.resumo, campos: extra, alertas: v.alertas, compartilhar_equipe, visivel_atleta }));
          toast('Atendimento registrado.');
          if (rota()[3] === 'novo') history.replaceState(null, '', location.href.replace(/\/novo$/, ''));
          recarregar();
        }, 'Registrar atendimento', h('button', { type: 'button', class: 'leve', onclick: () => { caixa.remove(); } }, 'Cancelar')));
      return;
    }
    const campos = [
      { k: 'data_atendimento', label: 'Data do atendimento', tipo: 'date', req: true },
      { k: 'resumo', label: 'Resumo do atendimento', tipo: 'textarea', linhas: 3, req: true },
      ...CAMPOS_RELATORIO[area].map(([k, l]) => ({ k: 'c_' + k, label: l, tipo: 'textarea', linhas: 2 })),
      { k: 'alertas', label: 'Alerta para a equipe (opcional)', tipo: 'textarea', linhas: 2, ph: 'Algo que treinador, fisio ou nutri precisam saber já.' },
      { k: 'compartilhar_equipe', label: 'A equipe do atleta pode ver', tipo: 'check', padrao: true, ajuda: 'Equipe e atleta veem só a descrição do comportamento, nunca o tipo exato do Eneagrama.' },
      { k: 'visivel_atleta', label: 'O atleta pode ver', tipo: 'check', padrao: false, ajuda: 'Se marcar, não cite tipo, asa ou subtipo do Eneagrama.' },
    ];
    poe(caixa, formulario(campos, { data_atendimento: hoje(), compartilhar_equipe: true, visivel_atleta: false }, async (v) => {
      const extra = {};
      for (const [k] of CAMPOS_RELATORIO[area]) if (v['c_' + k]) extra[k] = v['c_' + k];
      if ((v.visivel_atleta || v.compartilhar_equipe) && !(await liberaTexto(v.visivel_atleta ? 'o atleta' : 'a equipe', v.resumo, v.alertas, ...Object.values(extra)))) return;
      await q(sb.from('relatorios').insert({
        atleta_id: a.id, area, data_atendimento: v.data_atendimento, resumo: v.resumo, campos: extra,
        alertas: v.alertas, compartilhar_equipe: v.compartilhar_equipe, visivel_atleta: v.visivel_atleta,
      }));
      toast('Relatório enviado.');
      if (rota()[3] === 'novo') history.replaceState(null, '', location.href.replace(/\/novo$/, ''));
      recarregar();
    }, 'Enviar relatório', h('button', { type: 'button', class: 'leve', onclick: () => { caixa.remove(); } }, 'Cancelar')));
  };
  let cabRel = null;
  const abrirNovo = () => { if (!caixa.isConnected) { if (cabRel) cabRel.after(caixa); else corpo.prepend(caixa); } montar(areas[0]); caixa.scrollIntoView({ block: 'nearest' }); };
  const areasPresentes = [...new Set(todos.map((r) => r.area))];
  const ehProfRel = S.perfil.papel === 'profissional';
  if (ehProfRel && podeEscrever) poe(corpo, h('p', { class: 'mudo', style: 'margin:0 0 12px' }, 'Depois de cada atendimento, registre aqui o que fez, o que a equipe precisa saber e o próximo passo. A Daiane recebe o aviso e a equipe do atleta lê. Leva dois minutos.'));
  poe(corpo, cabRel = h('div', { class: 'linha entre bloco-tit' },
    h('h2', null, `${lista.length} relatório${lista.length === 1 ? '' : 's'}`),
    h('div', { class: 'linha', style: 'gap:12px' },
      todos.length > 0 && botaoImprimir(a, 'Relatórios'),
      areasPresentes.length > 1 && dropdown([['', 'Todas as áreas'], ...areasPresentes.map((x) => [x, AREAS[x] || x])], filtroArea, (v) => recarregar({ area: v }), { rotulo: 'Todas as áreas', direita: true }),
      podeEscrever && !admin && h('button', { class: 'criar mini-criar', onclick: abrirNovo }, icone('plus', 16), h('span', { class: 'rot' }, ehProfRel ? 'Registrar atendimento' : 'Novo relatório')))));
  if (podeEscrever && rota()[3] === 'novo') abrirNovo();
  if (!lista.length) return poe(corpo, vazio(todos.length ? 'Nenhum relatório dessa área.' : 'Nenhum relatório ainda.', { icone: 'file', titulo: 'Sem relatórios' }));
  if (ehProfRel && !filtroArea) {
    const meus = lista.filter((r) => r.autor_id === S.perfil.id), outros = lista.filter((r) => r.autor_id !== S.perfil.id);
    if (meus.length) poe(corpo, h('h3', { class: 'presc-sub' }, 'Seus atendimentos'), h('div', { class: 'lista' }, meus.map((r) => cartaoRelatorio(r, { admin, aoMudar: () => recarregar() }))));
    if (outros.length) poe(corpo, h('h3', { class: 'presc-sub' }, 'Da equipe'), h('div', { class: 'lista' }, outros.map((r) => cartaoRelatorio(r, { admin, aoMudar: () => recarregar() }))));
    return;
  }
  poe(corpo, h('div', { class: 'lista' }, lista.map((r) => cartaoRelatorio(r, { admin, aoMudar: () => recarregar() }))));
}

async function secaoDocumentos(a, corpo, { podeEnviar, admin = S.perfil.papel === 'admin' }) {
  const lista = await q(sb.from('documentos').select('*').eq('atleta_id', a.id).order('criado_em', { ascending: false }));
  limpa(corpo);
  const recarregar = () => secaoDocumentos(a, corpo, { podeEnviar, admin });
  const ehAtleta = S.perfil.papel === 'atleta';
  if (ehAtleta && S.cabAtleta) limpa(S.cabAtleta.acao);
  if (podeEnviar) {
    const arquivo = h('input', { type: 'file' });
    const campos = [
      { k: 'titulo', label: 'Título', req: true },
      { k: 'tipo', label: 'Tipo', tipo: 'select', opcoes: opcoes(TIPOS_DOC), vazio: false },
      ...(ehAtleta ? [] : [{ k: 'area', label: 'Área', tipo: 'select', opcoes: opcoes(AREAS) }]),
      { k: 'link', label: 'Ou link (https://…)', tipo: 'url', ajuda: 'Use para planilhas online, TrainingPeaks etc.' },
      ...(ehAtleta ? [] : [
        { k: 'visivel_atleta', label: 'O atleta pode ver', tipo: 'check', padrao: true },
        { k: 'visivel_equipe', label: 'A equipe pode ver', tipo: 'check', padrao: true },
      ]),
    ];
    const f = formulario(campos, { tipo: ehAtleta ? 'exame' : 'outro', area: minhasAreas()[0] || '', visivel_atleta: true, visivel_equipe: true }, async (v) => {
      const file = arquivo.files[0];
      if (!file && !v.link) return toast('Escolha um arquivo ou cole um link.', true);
      if (!ehAtleta && (v.visivel_atleta || v.visivel_equipe) && !(await liberaTexto(v.visivel_atleta ? 'o atleta' : 'a equipe', v.titulo, file?.name))) return;
      if (v.link && !seguroHttps(v.link)) return toast('O link precisa começar com https://', true);
      if (file && file.size > 20 * 1024 * 1024) return toast('Arquivo maior que 20 MB.', true);
      let caminho = null;
      if (file) {
        const nome = file.name.normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(-80);
        caminho = `${a.id}/${crypto.randomUUID()}-${nome}`;
        const { error } = await sb.storage.from('documentos').upload(caminho, file, { upsert: false, contentType: file.type || undefined });
        if (error) return toast('Falha no envio: ' + traduzErro(error.message), true);
      }
      const reg = { atleta_id: a.id, titulo: v.titulo, tipo: v.tipo, area: ehAtleta ? null : (v.area || minhasAreas()[0] || null), caminho, link: file ? null : v.link,
        visivel_atleta: ehAtleta ? true : v.visivel_atleta, visivel_equipe: ehAtleta ? true : v.visivel_equipe };
      const { error } = await sb.from('documentos').insert(reg);
      if (error) { if (caminho) await sb.storage.from('documentos').remove([caminho]); return toast(traduzErro(error.message), true); }
      toast('Documento enviado.');
      recarregar();
    }, 'Enviar');
    f.querySelector('.campos').prepend(h('div', { class: 'cheio' }, arquivo));
    f.querySelector('.acoes')?.append(h('button', { type: 'button', class: 'leve', onclick: () => { caixa.style.display = 'none'; } }, 'Cancelar'));
    var caixa = h('div', { class: 'card novo-rel', style: 'display:none' }, h('h2', null, ehAtleta ? 'Enviar exame ou documento' : 'Enviar documento'), f);
    const abrirEnvio = () => { caixa.style.display = 'block'; };
    const bt = h('button', { class: 'criar', 'aria-label': 'Enviar documento', onclick: abrirEnvio }, icone('plus', 16), h('span', { class: 'rot' }, 'Enviar documento'));
    if (ehAtleta && S.cabAtleta) poe(limpa(S.cabAtleta.acao), bt);
    else poe(corpo, h('div', { class: 'linha entre bloco-tit' }, h('h2', null, `${lista.length} documento${lista.length === 1 ? '' : 's'}`), bt));
    poe(corpo, caixa);
  }
  if (ehAtleta && S.cabAtleta) S.cabAtleta.eyebrow.textContent = `${lista.length} documento${lista.length === 1 ? '' : 's'}`;
  if (!lista.length) return poe(corpo, vazio('Nenhum documento.', { icone: 'file', titulo: 'Sem documentos' }));
  const notasD = await carregaNotas(a.id);
  const quemVe = (d) => (d.visivel_atleta && d.visivel_equipe ? (ehAtleta ? 'Equipe e você' : 'Equipe e atleta') : d.visivel_equipe ? 'Só a equipe' : d.visivel_atleta ? (ehAtleta ? 'Você' : 'Só o atleta') : 'Só a admin');
  const abrirDoc = async (d) => {
    if (d.link) { const u = seguroHttps(d.link); if (u) window.open(u, '_blank', 'noopener'); return; }
    const { data, error } = await sb.storage.from('documentos').createSignedUrl(d.caminho, 120);
    if (error) return toast(traduzErro(error.message), true);
    window.open(data.signedUrl, '_blank', 'noopener');
  };
  poe(corpo, h('table', { class: 'tabela docs' },
    h('thead', null, h('tr', null, ['Documento', 'Enviado por', 'Data', 'Quem vê', ''].map((t) => h('th', null, t)))),
    h('tbody', null, lista.flatMap((d) => [h('tr', null,
      h('td', null, h('span', { class: 'quem-linha' }, h('span', { class: 'mural-ic' }, icone(d.link ? 'abrir' : 'file', 18)),
        h('span', null, h('strong', { style: 'display:block;font-size:14px' }, d.titulo), h('span', { class: 'mudo', style: 'font-size:12px' }, [TIPOS_DOC[d.tipo] || d.tipo, d.area && AREAS[d.area], d.link && 'link'].filter(Boolean).join(' · '))))),
      h('td', null, d.enviado_por === S.perfil.id ? 'Você' : d.enviado_por_nome || '—'), h('td', { class: 'mudo' }, fmtCurta((d.criado_em || '').slice(0, 10) || hoje())), h('td', { class: 'mudo' }, quemVe(d)),
      h('td', { class: 'docs-acoes' },
        h('button', { type: 'button', class: 'leve mini', onclick: () => abrirDoc(d) }, 'Abrir'),
        (admin || d.enviado_por === S.perfil.id) && h('button', { type: 'button', class: 'icone-bt perigo-ic', title: 'Apagar documento', 'aria-label': 'Apagar documento', onclick: async () => {
          if (!await confirma('Apagar documento?')) return;
          await q(sb.from('documentos').delete().eq('id', d.id));
          if (d.caminho) await sb.storage.from('documentos').remove([d.caminho]);
          recarregar();
        } }, icone('trash', 16)))),
      (['laudo', 'exame'].includes(d.tipo) && (!ehAtleta || notasD[`documento:${d.id}:atleta`])) && h('tr', { class: 'doc-notas' }, h('td', { colspan: 5 },
        blocoNotas(a, 'documento', d.id, notasD, { podeEditar: !ehAtleta && (admin || S.perfil.papel === 'profissional'), ehAtleta, aoSalvar: recarregar })))]))));
}

async function secaoCheckins(a, corpo, podeEnviar) {
  const lista = await q(sb.from('checkins').select('*').eq('atleta_id', a.id).order('data', { ascending: false }).limit(60));
  limpa(corpo);
  if (podeEnviar) {
    if (S.cabAtleta) { const sm = segunda(hoje()); S.cabAtleta.eyebrow.textContent = `Semana de ${fmtCurta(sm)} a ${fmtCurta(somaDias(sm, 6))}`; }
    const escala = (nome, min, max, rotulo, dica) => h('div', { class: 'ci-grupo' + (max > 5 ? ' longa' : '') }, h('div', { class: 'ci-rot' }, rotulo), dica && h('div', { class: 'ci-dica' }, dica),
      h('div', { class: 'escala' }, Array.from({ length: max - min + 1 }, (_, k) => min + k).map((n) => h('label', null, h('input', { type: 'radio', name: nome, value: n }), h('span', null, n)))));
    const coment = h('textarea', { name: 'comentario', rows: 3, placeholder: 'Como foi a semana? Algo mudou na rotina, no corpo, na cabeça?' });
    const f = h('form', { class: 'ci-form' },
      h('p', { class: 'mudo', style: 'margin:-16px 0 28px' }, 'Leva 1 minuto. Sua equipe usa isso para ajustar o plano.'),
      h('div', { class: 'ci-linha3' }, escala('sono', 1, 4, 'Sono', '1 péssimo · 4 excelente'), escala('energia', 1, 4, 'Energia', '1 esgotado · 4 cheio de energia'), escala('motivacao', 1, 4, 'Motivação', '1 zero · 4 máxima')),
      escala('carga', 1, 10, 'Esforço da semana', '1 muito leve · 10 máximo'),
      escala('dor', 0, 10, 'Dor ou desconforto', '0 nenhuma · 10 impede de treinar'),
      h('div', { class: 'campo fixo', style: 'margin-top:8px' }, coment, h('label', null, 'Comentário (opcional)')),
      h('div', { class: 'acoes' }, h('button', { type: 'submit' }, 'Enviar check-in')));
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = (n) => { const r = f.querySelector(`input[name=${n}]:checked`); return r ? Number(r.value) : null; };
      const reg = { atleta_id: a.id, sono: val('sono'), energia: val('energia'), motivacao: val('motivacao'), carga: val('carga'), dor: val('dor'), comentario: f.elements.comentario.value.trim() || null };
      if ([reg.sono, reg.energia, reg.motivacao, reg.carga, reg.dor].some((x) => x == null)) return toast('Responda todas as escalas.', true);
      await q(sb.from('checkins').insert(reg));
      toast('Check-in enviado. Obrigado.');
      secaoCheckins(a, corpo, podeEnviar);
    });
    const anteriores = h('aside', null, h('h2', null, 'Anteriores'), lista.length ? h('div', { class: 'lista' }, lista.slice(0, 6).map((c) => h('div', { class: 'item ci-ant' },
      h('div', { class: 'item-txt' }, h('strong', null, fmtCurta(c.data)), h('div', { class: 'mudo', style: 'font-size:11px;margin-top:2px' }, 'sono · energia · motiv. · esforço · dor'),
        h('div', { class: 'ci-nums' }, [c.sono, c.energia, c.motivacao, c.carga].map((v) => v ?? '–').join(' · '), ' · ', h('span', { style: (c.dor ?? 0) >= 5 ? 'color:var(--alerta)' : '' }, c.dor ?? '–'), (c.dor ?? 0) >= 5 && h('i', { class: 'ponto', style: 'margin-left:6px' })),
        c.comentario && h('div', { style: 'font-size:13px;color:var(--texto-2);margin-top:4px' }, c.comentario))))) : h('div', { class: 'mudo', style: 'font-size:13px' }, 'Este será o seu primeiro.'));
    return poe(corpo, h('div', { class: 'colunas' }, h('div', { class: 'col-principal' }, f), anteriores));
  }
  if (!lista.length) return poe(corpo, vazio('Nenhum check-in ainda.', { icone: 'check', titulo: 'Sem check-ins' }));
  const d28 = new Date(Date.now() - 28 * 864e5).toISOString().slice(0, 10);
  const n4 = lista.filter((c) => c.data >= d28).length;
  const nota = (v, max) => h('span', { class: 'nota-n' }, h('b', null, v ?? '—'), `/${max}`);
  poe(corpo, h('div', { class: 'linha entre bloco-tit' }, h('h2', null, `${n4} check-in${n4 === 1 ? '' : 's'} nas últimas 4 semanas`),
      h('a', { class: 'botao leve mini', href: podeEnviar ? '#/eu/evolucao' : `#/a/${a.id}/evolucao` }, 'Ver evolução')),
    h('div', { class: 'rolar' }, h('table', { class: 'tabela com-rotulos checkins' },
      h('thead', null, h('tr', null, ['Semana', 'Sono', 'Energia', 'Motivação', 'Esforço', 'Dor', 'Comentário'].map((t) => h('th', null, t)))),
      h('tbody', null, lista.map((c) => h('tr', null, h('td', null, h('strong', null, fmtCurta(c.data))), h('td', null, nota(c.sono, 4)), h('td', null, nota(c.energia, 4)), h('td', null, nota(c.motivacao, 4)), h('td', null, nota(c.carga, 10)),
        h('td', null, (c.dor ?? 0) >= 5 ? h('span', { class: 'nota-n alerta' }, h('i', { class: 'ponto' }), h('b', null, c.dor), '/10') : nota(c.dor, 10)), h('td', { class: 'pre coment' }, c.comentario || '—')))))));
  rotulaTabelas(corpo);
}

async function cartaoEquipe(a) {
  const { data } = await sb.rpc('equipe', { p_atleta: a.id });
  const lista = data || [];
  const externo = a.treinador_nome || a.treinador_assessoria;
  return h('div', { class: 'card' }, h('h3', null, 'Equipe'),
    !lista.length && vazio('Equipe em formação.'),
    lista.map((m) => h('div', { class: 'linha', style: 'margin-bottom:.4rem' }, chipArea(m.area), h('span', null, m.nome, m.organizacao ? ` · ${m.organizacao}` : ''))),
    externo && !lista.some((m) => m.area === 'treino') && h('div', { class: 'linha' }, chipArea('treino'), h('span', null, [a.treinador_nome, a.treinador_assessoria].filter(Boolean).join(' · '))));
}

// =====================================================================
// PROFISSIONAL
// =====================================================================
async function rotasProfissional() {
  const [r0, id, aba] = rota();
  if (r0 !== 'a') S.ultimaFicha = null;
  if (r0 === 'a' && id) return profAtleta(id, aba || 'visao');
  if (r0 === 'avisos') return telaAvisos();
  if (r0 === 'coletivos') return telaColetivos();
  if (r0 === 'calendario' && areasDe(S.perfil).includes('treino')) return adminCalendario();
  if (r0 === 'ev' && id) return telaEvento(id);
  return profInicio();
}

async function profInicio() {
  const vinculos = await q(sb.from('vinculos').select('area,inicio,atleta_id,atletas(id,nome,modalidade,plano,status,intervals_id,intervals_conectado_em)').eq('profissional_id', S.perfil.id).eq('ativo', true));
  const meus = [...new Map(vinculos.filter((v) => v.atletas).map((v) => [v.atleta_id, v])).values()];
  const areas = minhasAreas();
  const cab = h('div', { class: 'cabeca', style: 'margin-bottom:24px' },
    h('div', null, h('div', { class: 'mudo eyebrow' }, areas.map((x) => AREAS[x]).join(' · ')), h('h1', null, 'Meus atletas'),
      h('p', { class: 'mudo', style: 'margin:8px 0 0' }, 'Quem precisa de você aparece primeiro. Os números vêm dos check-ins, da planilha, das provas e dos relatórios.')));
  if (!meus.length) return poe(limpa($app), cab, h('div', { class: 'card' }, vazio('Nenhum atleta vinculado a você ainda. A Daiane faz o vínculo pelo painel.')));
  const atletas = meus.map((v) => v.atletas), ids = atletas.map((a) => a.id);
  const d14 = somaDias(hoje(), -13), seg = segundaDe(hoje()), d30 = new Date(Date.now() - 30 * 864e5).toISOString();
  const [dados, chk14, presc, regs, meusRels] = await Promise.all([
    dadosEvolucao(atletas),
    q(sb.from('checkins').select('atleta_id,data,sono').in('atleta_id', ids).gte('data', d14)),
    areas.some((x) => x === 'fisio' || x === 'nutri') ? q(sb.from('prescricoes').select('id,atleta_id,area,itens').in('atleta_id', ids).eq('ativa', true)) : [],
    areas.some((x) => x === 'fisio' || x === 'nutri') ? q(sb.from('prescricao_registros').select('prescricao_id,atleta_id,data,item').in('atleta_id', ids).eq('feito', true).gte('data', d14)) : [],
    q(sb.from('relatorios').select('atleta_id,criado_em').in('atleta_id', ids).eq('autor_id', S.perfil.id).gte('criado_em', d30)),
  ]);
  const passados14 = [...Array(14)].map((_, k) => somaDias(d14, k)).filter((d) => d <= hoje()).length;
  // Sinais da área de cada profissional, somados aos sinais gerais do atleta.
  for (const x of dados) {
    const extra = [];
    if (areas.includes('fisio')) {
      const p = presc.find((r) => r.atleta_id === x.a.id && r.area === 'fisio' && (r.itens || []).some((e) => e.nome));
      if (p) { const alvo = freqAlvo(p), n = regs.filter((r) => r.prescricao_id === p.id && r.item == null && r.data >= seg).length; x.exerc = { n, alvo };
        const n14 = regs.filter((r) => r.prescricao_id === p.id && r.item == null).length; if (alvo && n14 < alvo) extra.push(['alerta', `exercícios: ${n14} em 14 dias`]); }
    }
    if (areas.includes('nutri')) {
      const p = presc.find((r) => r.atleta_id === x.a.id && r.area === 'nutri');
      const nRef = p ? ((p.itens?.refeicoes) || []).filter((e) => e.nome || e.conteudo).length : 0;
      if (p && nRef) { const feitas = regs.filter((r) => r.prescricao_id === p.id && r.item != null).length; x.alim = Math.round(feitas / (nRef * passados14) * 100); if (x.alim < 50) extra.push(['alerta', `refeições feitas ${x.alim}%`]); }
    }
    if (areas.includes('sono')) {
      const v = chk14.filter((r) => r.atleta_id === x.a.id && r.sono != null).map((r) => r.sono);
      if (v.length) { x.sono = v.reduce((a1, b1) => a1 + b1, 0) / v.length; if (x.sono <= 2) extra.push(['alerta', `sono médio ${x.sono.toFixed(1).replace('.', ',')}`]); }
    }
    if (!meusRels.some((r) => r.atleta_id === x.a.id)) extra.push(['info', 'sem relatório seu em 30 dias']);
    x.sinais = [...x.sinais, ...extra];
  }
  const peso = (x) => x.sinais.filter((s2) => s2[0] === 'critico').length * 10 + x.sinais.filter((s2) => s2[0] === 'alerta').length;
  dados.sort((x, y) => peso(y) - peso(x) || x.a.nome.localeCompare(y.a.nome));
  const precisam = dados.filter((x) => peso(x) > 0);
  const corSinal = (x) => x.sinais.some((s2) => s2[0] === 'critico') ? 'var(--alerta)' : x.sinais.some((s2) => s2[0] === 'alerta') ? 'var(--dourado)' : 'var(--verde)';
  const textoSinais = (x) => { const t = x.sinais.filter((s2) => s2[0] !== 'info').map((s2) => s2[1]); return t.length ? t.join(' · ').replace(/^./, (c) => c.toUpperCase()) : 'No eixo'; };
  const tile = (rot, n, suf, alerta) => h('div', { class: 'tile' }, h('div', { class: 'tile-rot' }, rot), h('div', { class: 'tile-num' }, n ?? '—', suf && h('span', { class: 'suf' }, suf), alerta && h('i', { class: 'ponto' })));
  const media = (arr) => (arr.length ? arr.reduce((a1, b1) => a1 + b1, 0) / arr.length : null);
  const dor = dados.filter((x) => x.dorMax >= 5).length;
  const prova30 = dados.filter((x) => x.prox && (new Date(x.prox.data + 'T12:00:00') - Date.now()) / 864e5 <= 30).length;
  const semRel = dados.filter((x) => x.sinais.some((s2) => s2[1] === 'sem relatório seu em 30 dias')).length;
  const tileArea = areas.includes('fisio') ? (() => { const c = dados.filter((x) => x.exerc && x.exerc.alvo); return tile('Exercícios em dia', c.filter((x) => x.exerc.n >= x.exerc.alvo).length, `/${c.length}`); })()
    : areas.includes('nutri') ? (() => { const m = media(dados.map((x) => x.alim).filter((v) => v != null)); return tile('Refeições (14 d)', m != null ? `${Math.round(m)}%` : null); })()
    : areas.includes('sono') ? (() => { const m = media(dados.map((x) => x.sono).filter((v) => v != null)); return tile('Sono médio (14 d)', m != null ? m.toFixed(1).replace('.', ',') : null, m != null ? '/4' : null, m != null && m <= 2); })()
    : (() => { const m = media(dados.map((x) => x.ader).filter((v) => v != null)); return tile('Treinos (4 sem.)', m != null ? `${Math.round(m)}%` : null); })();
  const linhaAtleta = (x, compacta) => {
    const dias = x.prox ? Math.round((new Date(x.prox.data + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5) : null;
    const v = meus.find((m) => m.atleta_id === x.a.id);
    return h('tr', { class: 'click', onclick: () => (location.hash = `#/a/${x.a.id}/visao`) },
      h('td', null, h('span', { class: 'quem-linha' }, avatar(x.a.nome, x.a.usuario_id, 'g36'),
        h('span', null, h('strong', null, x.a.nome), h('span', { class: 'sinal-txt' }, h('i', { class: 'ponto', style: `background:${corSinal(x)}` }), textoSinais(x))))),
      !compacta && h('td', { class: 'mudo', style: 'font-size:13px' }, [MODALIDADES[x.a.modalidade], v && `desde ${fmtCurta(v.inicio)}`].filter(Boolean).join(' · ') || '—'),
      h('td', null, x.bem.some((n) => n != null) ? miniLinha(x.bem, '#7A3326') : h('span', { class: 'mudo' }, '—')),
      h('td', { class: x.diasSem == null ? 'mudo' : '' }, x.diasSem == null ? 'nunca' : x.diasSem === 0 ? 'hoje' : `há ${x.diasSem} dia${x.diasSem === 1 ? '' : 's'}`),
      h('td', null, x.prox ? h('span', null, h('span', { style: 'display:block;font-size:14px' }, x.prox.nome), h('span', { class: 'mudo', style: 'font-size:12px' }, `${dias} dias`)) : h('span', { class: 'mudo' }, '—')));
  };
  poe(limpa($app), cab,
    h('div', { class: 'tiles tiles5' }, tile('Precisam de você', precisam.length, `/${dados.length}`, precisam.some((x) => x.sinais.some((s2) => s2[0] === 'critico'))),
      tile('Dor 5+ (14 d)', dor, null, dor > 0), tile('Prova em 30 d', prova30), tileArea, tile('Sem relatório seu', semRel)),
    precisam.length ? h('div', { class: 'card', style: 'margin-top:24px' }, h('h2', null, 'Precisa de você'),
      h('table', { class: 'tabela evol' }, h('thead', null, h('tr', null, ['Atleta', 'Bem-estar', 'Check-in', 'Próxima prova'].map((t) => h('th', null, t)))), h('tbody', null, precisam.map((x) => linhaAtleta(x, true)))))
      : h('div', { class: 'card', style: 'margin-top:24px' }, h('p', { style: 'margin:0' }, 'Nenhum atleta com sinal de atenção agora. Todos no eixo.')),
    h('h2', { style: 'margin-top:32px' }, 'Todos os seus atletas'),
    h('table', { class: 'tabela evol' }, h('thead', null, h('tr', null, ['Atleta', 'Modalidade', 'Bem-estar', 'Check-in', 'Próxima prova'].map((t) => h('th', null, t)))), h('tbody', null, [...dados].sort((x, y) => x.a.nome.localeCompare(y.a.nome)).map((x) => linhaAtleta(x, false)))),
    h('p', { class: 'nota' }, 'Vermelho: dor 5 ou mais em 14 dias, ou relatório com alerta. Dourado: 8 dias sem check-in, treinos ou orientações da sua área abaixo do combinado, ou motivação caindo.'));
  contaNumeros();
}

// Abas que cada área de profissional vê na ficha do atleta. Vale o que está marcado em
// "Áreas que atende" no cadastro de equipe: as abas se somam entre as áreas da pessoa e nada é liberado por padrão.
// Planejamento completo e Evolução ficam só com a Daiane.
const TODAS_ABAS_PROF = [['visao', 'Visão geral'], ['evolucao', 'Evolução'], ['fisio_aval', 'Avaliação fisioterapêutica'], ['recuperacao', 'Recuperação'], ['plano', 'Planejamento'], ['perfil', 'Perfil (Eneagrama)'], ['briefings', 'Direcionamento da equipe'], ['laudos', 'Laudos e análise'], ['mural', 'Mural da equipe'], ['historia', 'História no esporte'], ['treino', 'Planilha de treino'], ['provas', 'Provas'], ['avaliacao', 'Avaliação física'], ['alimentacao', 'Alimentação'], ['exercicios', 'Exercícios'], ['documentos', 'Documentos'], ['checkins', 'Check-ins'], ['relatorios', 'Relatórios']];
const ABAS_POR_AREA = {
  sono: ['visao', 'evolucao', 'laudos', 'avaliacao', 'mural', 'historia', 'relatorios', 'provas', 'checkins'],
  fisio: ['visao', 'evolucao', 'fisio_aval', 'recuperacao', 'avaliacao', 'mural', 'historia', 'relatorios', 'provas', 'exercicios', 'documentos', 'checkins'],
  recuperacao: ['visao', 'evolucao', 'recuperacao', 'fisio_aval', 'mural', 'relatorios', 'provas', 'checkins'],
  nutri: ['visao', 'evolucao', 'mural', 'historia', 'relatorios', 'provas', 'avaliacao', 'alimentacao', 'documentos', 'checkins'],
  treino: ['visao', 'evolucao', 'fisio_aval', 'mural', 'historia', 'treino', 'relatorios', 'provas', 'avaliacao', 'exercicios', 'checkins'],
  planejamento: ['visao', 'evolucao', 'plano', 'provas', 'briefings', 'mural', 'historia', 'relatorios', 'checkins'],
  mentoria: ['visao', 'evolucao', 'mural', 'historia', 'relatorios', 'provas', 'checkins'],
  perfil: ['visao', 'perfil', 'briefings', 'mural', 'historia', 'relatorios'],
};
const ABAS_MINIMAS = ['visao', 'mural', 'relatorios'];
function abasProfissional() {
  const ok = new Set([...ABAS_MINIMAS, ...minhasAreas().flatMap((x) => ABAS_POR_AREA[x] || [])]);
  if (S.perfil?.ve_eneagrama) ok.add('perfil'); // permissão individual de leitura do Eneagrama (055)
  return TODAS_ABAS_PROF.filter(([k]) => ok.has(k));
}


// ---- Exames do sono (polissonografia domiciliar e afins): indicadores do laudo + leitura do profissional.
// Faixas: IDO segue a referência do próprio laudo (Biologix); eficiência e tempo para dormir seguem cortes clínicos usuais.
// Os demais indicadores aparecem sem classificação (valor + referência de leitura).
const IND_SONO = [
  { g: 'Respiração e oxigênio', k: 'ido', rot: 'Índice de dessaturação (IDO)', un: '/h', ref: 'Normal abaixo de 5',
    faixa: (v) => v < 5 ? ['ok', 'Normal'] : v < 15 ? ['atencao', 'Apneia leve'] : v < 30 ? ['alerta', 'Apneia moderada'] : ['alerta', 'Apneia acentuada'], principal: true },
  { g: 'Respiração e oxigênio', k: 'spo2_90', rot: 'Tempo com oxigênio abaixo de 90%', un: '%', ref: 'Quanto mais perto de 0, melhor' },
  { g: 'Respiração e oxigênio', k: 'spo2_min', rot: 'Saturação mínima', un: '%' },
  { g: 'Respiração e oxigênio', k: 'spo2_media', rot: 'Saturação média', un: '%', principal: true },
  { g: 'Respiração e oxigênio', k: 'dessaturacoes', rot: 'Número de dessaturações', un: '' },
  { g: 'Respiração e oxigênio', k: 'carga_hipoxica', rot: 'Carga hipóxica', un: '%.min/h', ref: 'Escala do laudo: 0 (menor risco) a 300+ (maior risco)' },
  { g: 'Sono', k: 'sono_total', rot: 'Tempo total de sono', un: 'min', principal: true, fmt: (v) => `${Math.floor(v / 60)}h${String(Math.round(v % 60)).padStart(2, '0')}` },
  { g: 'Sono', k: 'latencia', rot: 'Tempo para dormir', un: 'min', ref: 'Até 30 min', faixa: (v) => v <= 30 ? ['ok', 'Adequado'] : ['atencao', 'Demorado'] },
  { g: 'Sono', k: 'acordado', rot: 'Tempo acordado depois de dormir', un: 'min' },
  { g: 'Sono', k: 'eficiencia', rot: 'Eficiência do sono', un: '%', ref: '85% ou mais', faixa: (v) => v >= 85 ? ['ok', 'Adequada'] : ['atencao', 'Abaixo de 85%'], principal: true },
  { g: 'Coração', k: 'fc_min', rot: 'Frequência cardíaca mínima', un: 'bpm' },
  { g: 'Coração', k: 'fc_media', rot: 'Frequência cardíaca média', un: 'bpm' },
  { g: 'Coração', k: 'fc_max', rot: 'Frequência cardíaca máxima', un: 'bpm' },
  { g: 'Coração', k: 'risco_fa', rot: 'Risco de fibrilação atrial', tipo: 'texto', opcoes: ['Baixo', 'Alto'] },
  { g: 'Ronco', k: 'ronco', rot: 'Tempo com ronco (total)', un: '%' },
  { g: 'Ronco', k: 'ronco_baixo', rot: 'Ronco baixo', un: '%', so_form: true },
  { g: 'Ronco', k: 'ronco_medio', rot: 'Ronco médio', un: '%', so_form: true },
  { g: 'Ronco', k: 'ronco_alto', rot: 'Ronco alto', un: '%', so_form: true },
];
// Faixas de frequência cardíaca do histograma do laudo (% do tempo de registro em cada faixa).
const FC_FAIXAS = [['lt50', '< 50', '#3B6EA8'], ['f50', '50–59', '#4F9AB8'], ['f60', '60–69', '#2C7351'], ['f70', '70–79', '#7FA650'], ['f80', '80–89', '#D9B23A'], ['f90', '90–99', '#E08A2E'], ['f100', '100–109', '#D0592A'], ['gt109', '> 109', '#A81218']];
const COR_RONCO = { silencio: '#2C7351', baixo: '#E3B505', medio: '#E8822A', alto: '#C62828' };

// Rosca/pizza em SVG: fatias [{v, cor, rot}]; centro opcional.
function rosca(fatias, { tam = 120, esp = 18, centro = '', sub = '' } = {}) {
  const total = fatias.reduce((x, f) => x + (Number(f.v) || 0), 0);
  const r = (tam - esp) / 2, c = 2 * Math.PI * r, ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', `0 0 ${tam} ${tam}`); svg.setAttribute('width', tam); svg.setAttribute('height', tam); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', fatias.map((f) => `${f.rot}: ${f.v}%`).join(', '));
  const el = (n, at) => { const e = document.createElementNS(ns, n); Object.entries(at).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
  svg.append(el('circle', { cx: tam / 2, cy: tam / 2, r, fill: 'none', stroke: '#E8E2D6', 'stroke-width': esp }));
  let acc = 0;
  if (total > 0) for (const f of fatias) {
    const v = Number(f.v) || 0; if (!v) continue;
    const len = (v / total) * c;
    svg.append(el('circle', { cx: tam / 2, cy: tam / 2, r, fill: 'none', stroke: f.cor, 'stroke-width': esp, 'stroke-dasharray': `${Math.max(len - (fatias.filter((x) => Number(x.v)).length > 1 ? 2 : 0), 0.01)} ${c}`, 'stroke-dashoffset': -acc, transform: `rotate(-90 ${tam / 2} ${tam / 2})` }));
    acc += len;
  }
  if (centro !== '') { const t = el('text', { x: tam / 2, y: tam / 2 + (sub ? 0 : 6), 'text-anchor': 'middle', 'font-size': tam / 5.5, 'font-weight': 700, fill: '#1E1A17' }); t.textContent = centro; svg.append(t);
    if (sub) { const t2 = el('text', { x: tam / 2, y: tam / 2 + tam / 7, 'text-anchor': 'middle', 'font-size': tam / 11, fill: '#6E655E' }); t2.textContent = sub; svg.append(t2); } }
  return svg;
}
function graficosSono(ex) {
  const ind = ex.indicadores || {}, num = (k) => (ind[k] == null || ind[k] === '' ? null : Number(ind[k]));
  const cards = [];
  const ch = num('carga_hipoxica');
  if (ch != null) {
    const pos = Math.min(ch, 300) / 300 * 100;
    cards.push(h('div', { class: 'graf-sono' }, h('div', { class: 'graf-tit' }, 'Carga hipóxica · risco cardiovascular'),
      h('div', { class: 'graf-num' }, String(ch).replace('.', ','), h('span', { class: 'mudo', style: 'font-size:12px;font-weight:400' }, ' %.min/hora')),
      h('div', { class: 'barra-risco' }, h('i', { class: 'marcador', style: `left:${pos}%` })),
      h('div', { class: 'linha entre mudo', style: 'font-size:11px' }, h('span', null, '0 · risco menor'), h('span', null, 'risco maior · 300+'))));
  }
  if (ind.risco_fa) {
    const alto = /alto/i.test(ind.risco_fa);
    cards.push(h('div', { class: 'graf-sono' }, h('div', { class: 'graf-tit' }, 'Risco de fibrilação atrial'),
      h('div', { class: 'barra-fa' }, h('span', { class: 'seg' + (!alto ? ' ativo baixo' : '') }, 'Baixo'), h('span', { class: 'seg' + (alto ? ' ativo alto' : '') }, 'Alto')),
      h('div', { class: 'mudo', style: 'font-size:11px;margin-top:6px' }, 'Estimado pela onda de pulso do oxímetro.')));
  }
  const rb = num('ronco_baixo'), rm = num('ronco_medio'), ra = num('ronco_alto');
  if (rb != null || rm != null || ra != null || num('ronco') != null) {
    const tot = (rb || 0) + (rm || 0) + (ra || 0) || (num('ronco') || 0), sil = Math.max(0, 100 - tot);
    const anel = (rot, v, cor) => h('div', { class: 'anel' }, rosca([{ v, cor, rot }, { v: Math.max(0, 100 - v), cor: 'transparent', rot: 'resto' }], { tam: 56, esp: 8, centro: String(Math.round(v)) }), h('div', null, rot));
    cards.push(h('div', { class: 'graf-sono' }, h('div', { class: 'graf-tit' }, 'Intensidade do ronco (% da noite)'),
      h('div', { class: 'aneis' }, anel('Silêncio', sil, COR_RONCO.silencio), anel('Baixo', rb || 0, COR_RONCO.baixo), anel('Médio', rm || 0, COR_RONCO.medio), anel('Alto', ra || 0, COR_RONCO.alto))));
  }
  const fc = ind.fc_hist || {};
  const fatiasFc = FC_FAIXAS.map(([k, rot, cor]) => ({ v: Number(fc[k]) || 0, rot: rot + ' bpm', cor })).filter((f) => f.v > 0);
  if (fatiasFc.length) cards.push(h('div', { class: 'graf-sono largo' }, h('div', { class: 'graf-tit' }, 'Frequência cardíaca durante a noite'),
    h('div', { class: 'graf-pizza' }, rosca(fatiasFc, { tam: 130, esp: 26, centro: num('fc_media') != null ? String(num('fc_media')) : '', sub: num('fc_media') != null ? 'bpm médio' : '' }),
      h('div', { class: 'legenda-pizza' }, fatiasFc.map((f) => h('div', null, h('i', { style: `background:${f.cor}` }), `${f.rot}`, h('b', null, ` ${String(f.v).replace('.', ',')}%`))),
        (num('fc_min') != null || num('fc_max') != null) && h('div', { class: 'mudo', style: 'margin-top:4px' }, `Mín. ${num('fc_min') ?? '—'} · máx. ${num('fc_max') ?? '—'} bpm`)))));
  else if (num('fc_media') != null) cards.push(h('div', { class: 'graf-sono' }, h('div', { class: 'graf-tit' }, 'Frequência cardíaca durante a noite'),
    h('div', { class: 'graf-pizza' }, rosca([{ v: 100, cor: '#2C7351', rot: 'média' }], { tam: 110, esp: 14, centro: String(num('fc_media')), sub: 'bpm médio' }),
      h('div', { class: 'legenda-pizza' }, h('div', null, 'Mínima ', h('b', null, `${num('fc_min') ?? '—'} bpm`)), h('div', null, 'Máxima ', h('b', null, `${num('fc_max') ?? '—'} bpm`))))));
  return cards.length ? h('div', { class: 'graf-sono-grade' }, cards) : null;
}
const TIPOS_EXAME_SONO = { polissonografia: 'Polissonografia', miofuncional: 'Avaliação miofuncional', outro: 'Outro exame' };
const fmtInd = (d, v) => v == null || v === '' ? '—' : d.tipo === 'texto' ? String(v) : d.fmt ? d.fmt(Number(v)) : `${String(v).replace('.', ',')}${d.un ? (d.un === '%' ? '%' : ' ' + d.un) : ''}`;

function cartaoIndicadores(ex, { anterior, so = null } = {}) {
  const ind = ex.indicadores || {};
  const lista = IND_SONO.filter((d) => !d.so_form && ind[d.k] != null && ind[d.k] !== '' && (!so || so(d)));
  if (!lista.length) return null;
  return h('div', { class: 'ind-grade' }, lista.map((d) => {
    const v = ind[d.k], f = d.faixa && d.tipo !== 'texto' ? d.faixa(Number(v)) : null;
    const ant = anterior?.indicadores?.[d.k];
    const delta = ant != null && ant !== '' && d.tipo !== 'texto' && Number(ant) !== Number(v) ? Number(v) - Number(ant) : null;
    return h('div', { class: 'ind' + (f ? ' ind-' + f[0] : '') },
      h('div', { class: 'ind-rot' }, d.rot),
      h('div', { class: 'ind-val' }, fmtInd(d, v)),
      f && h('div', { class: 'ind-faixa' }, f[1]),
      d.ref && h('div', { class: 'ind-ref' }, d.ref),
      delta != null && h('div', { class: 'ind-ref' }, `${delta > 0 ? '+' : ''}${String(Math.round(delta * 10) / 10).replace('.', ',')} desde ${fmtCurta(anterior.data)}`));
  }));
}

// ---- Comentários do profissional (para o atleta / para a equipe) sobre um laudo, exame ou documento.
// O atleta só recebe a nota "para o atleta" (RLS). podeEditar: admin ou profissional vinculado.
async function carregaNotas(atletaId) {
  const ns = await q(sb.from('notas_profissionais').select('*').eq('atleta_id', atletaId));
  const mapa = {}; for (const n of ns) mapa[`${n.alvo_tipo}:${n.alvo_id}:${n.para}`] = n; return mapa;
}
function blocoNotas(a, alvoTipo, alvoId, notas, { podeEditar, ehAtleta, padraoAtleta = '', aoSalvar } = {}) {
  const caixa = h('div', { class: 'notas-prof' });
  const nA = notas[`${alvoTipo}:${alvoId}:atleta`], nE = notas[`${alvoTipo}:${alvoId}:equipe`];
  const txtA = nA?.texto || padraoAtleta || '', txtE = nE?.texto || '';
  const ver = () => poe(limpa(caixa),
    h('div', { class: 'brief-grade' + (ehAtleta ? ' um' : '') },
      (txtA || !ehAtleta) && h('div', { class: 'brief-item' }, h('div', { class: 'brief-rot' }, ehAtleta ? 'O que o profissional comentou' : 'Para o atleta'), h('div', { class: 'pre' }, txtA || h('span', { class: 'mudo' }, 'Sem comentário para o atleta.'))),
      !ehAtleta && h('div', { class: 'brief-item equipe' }, h('div', { class: 'brief-rot' }, 'Para a equipe'), h('div', { class: 'pre' }, txtE || h('span', { class: 'mudo' }, 'Sem comentário para a equipe.')))),
    podeEditar && h('a', { href: '#', class: 'botao leve mini', style: 'margin-top:12px', onclick: (e) => { e.preventDefault(); editar(); } }, txtA || txtE ? 'Editar comentários' : 'Escrever comentários'));
  const editar = () => {
    const ta = h('textarea', { rows: 3, placeholder: 'Para o atleta: o que o resultado significa e o que ele deve fazer, em linguagem simples.' }); ta.value = txtA;
    const te = h('textarea', { rows: 3, placeholder: 'Para a equipe: o que treinador, fisio e nutri precisam saber ou ajustar.' }); te.value = txtE;
    const bt = h('button', { class: 'mini', onclick: async () => {
      bt.disabled = true;
      try {
        if (ta.value.trim() && !(await liberaTexto('o atleta', ta.value))) return;
        if (te.value.trim() && !(await liberaTextoEquipe(te.value))) return;
        for (const [para, el, atual] of [['atleta', ta, nA], ['equipe', te, nE]]) {
          const t = el.value.trim();
          if (t) await q(sb.from('notas_profissionais').upsert({ atleta_id: a.id, alvo_tipo: alvoTipo, alvo_id: alvoId, para, texto: t }, { onConflict: 'alvo_tipo,alvo_id,para' }));
          else if (atual) await q(sb.from('notas_profissionais').delete().eq('id', atual.id));
        }
        toast('Comentários salvos.'); aoSalvar?.();
      } finally { bt.disabled = false; }
    } }, 'Salvar comentários');
    poe(limpa(caixa), h('div', { class: 'grade' }, h('label', null, 'Para o atleta', ta), h('label', null, 'Para a equipe', te)),
      h('div', { class: 'linha', style: 'margin-top:8px' }, bt, h('button', { type: 'button', class: 'leve mini', onclick: ver }, 'Cancelar')));
  };
  ver(); return caixa;
}

// Painel de um exame do sono: o mesmo para o atleta (Avaliação física) e para o profissional (Laudos e análise).
function painelExameSono(ex, { anterior, doc, total = 1, acoes = null, profissional = false, notas = {}, a = null, podeEditar = false, aoSalvar = null, compacto = false } = {}) {
  const ehAtleta = S.perfil?.papel === 'atleta';
  return h('div', { class: 'card sono-bloco' },
    h('div', { class: 'linha entre', style: 'align-items:flex-start' },
      h('div', null, h('h2', { style: 'margin:0' }, 'Sono'), h('div', { class: 'mudo', style: 'font-size:13px;margin-top:4px' }, [TIPOS_EXAME_SONO[ex.tipo] || ex.tipo, fmtData(ex.data), ex.autor_nome && `por ${ex.autor_nome}`].filter(Boolean).join(' · '))),
      h('div', { class: 'linha', style: 'gap:16px;align-items:center' }, acoes, doc && h('button', { class: 'sec mini', onclick: () => abrirDocPresc(doc)() }, icone('file', 16), ' Abrir laudo (PDF)'))),
    a && blocoNotas(a, 'exame_sono', ex.id, notas, { podeEditar, ehAtleta, padraoAtleta: ex.leitura || '', aoSalvar }),
    profissional && !notas[`exame_sono:${ex.id}:atleta`] && !ex.leitura && h('p', { class: 'alerta-box', style: 'margin:12px 0' }, 'Falta o seu comentário para o atleta. Sem ele, o atleta vê só os números.'),
    ex.conclusao && (profissional || !ex.leitura) && h('p', { style: 'margin:12px 0' }, h('strong', null, 'Conclusão do exame: '), ex.conclusao),
    cartaoIndicadores(ex, { anterior, so: (d) => d.principal }),
    compacto
      ? h('details', { class: 'guia', style: 'margin-top:12px' }, h('summary', null, 'Ver os gráficos e todos os indicadores'), graficosSono(ex), cartaoIndicadores(ex, { anterior }))
      : [graficosSono(ex), h('details', { class: 'guia', style: 'margin-top:12px' }, h('summary', null, 'Todos os indicadores'), cartaoIndicadores(ex, { anterior }))],
    total > 1 && anterior && h('p', { class: 'mudo', style: 'font-size:12px;margin:8px 0 0' }, `${total} exames registrados. A comparação mostra a diferença para o exame de ${fmtData(anterior.data)}.`));
}

// Bloco do sono na Avaliação física (atleta, equipe e admin): último exame em destaque.
async function blocoSono(a, box) {
  const exs = await q(sb.from('exames_sono').select('*').eq('atleta_id', a.id).order('data', { ascending: false }));
  if (!exs.length) return;
  const docIds = exs.map((e) => e.documento_id).filter(Boolean);
  const docs = docIds.length ? await q(sb.from('documentos').select('id,caminho,link').in('id', docIds)) : [];
  const notas = await carregaNotas(a.id);
  poe(limpa(box), painelExameSono(exs[0], { anterior: exs[1], doc: docs.find((d) => d.id === exs[0].documento_id), total: exs.length, notas, a, podeEditar: S.perfil.papel === 'admin' || minhasAreas().includes('sono'), aoSalvar: () => blocoSono(a, box), compacto: true }));
}

// Formulário e lista de exames na aba Laudos e análise do profissional de sono.
async function secaoExamesSono(a, box, recarregar) {
  const exs = await q(sb.from('exames_sono').select('*').eq('atleta_id', a.id).order('data', { ascending: false }));
  const docIds = exs.map((e) => e.documento_id).filter(Boolean);
  const docs = docIds.length ? await q(sb.from('documentos').select('id,caminho,link').in('id', docIds)) : [];
  const notas = await carregaNotas(a.id);
  const form = h('div');
  const abrirForm = (ex = null) => {
    const data = h('input', { type: 'date', value: ex?.data || hoje() });
    const tipo = h('select', null, Object.entries(TIPOS_EXAME_SONO).map(([k, l]) => h('option', { value: k }, l))); tipo.value = ex?.tipo || 'polissonografia';
    const campos = {};
    const grupos = [...new Set(IND_SONO.map((d) => d.g))].map((g) => h('div', { class: 'ind-form-grupo' }, h('h4', null, g), h('div', { class: 'ind-form' },
      IND_SONO.filter((d) => d.g === g).map((d) => {
        const el = d.tipo === 'texto' ? h('select', null, h('option', { value: '' }, '—'), d.opcoes.map((o) => h('option', { value: o }, o))) : h('input', { type: 'number', step: 'any', inputmode: 'decimal', placeholder: d.un || '' });
        el.value = ex?.indicadores?.[d.k] ?? ''; campos[d.k] = el;
        return h('label', null, `${d.rot}${d.un ? ` (${d.un})` : ''}`, el);
      }))));
    const fcCampos = {};
    const grupoFc = h('div', { class: 'ind-form-grupo' }, h('h4', null, 'Frequência cardíaca: % do tempo em cada faixa (histograma do laudo)'), h('div', { class: 'ind-form' },
      FC_FAIXAS.map(([k, rot]) => { const el = h('input', { type: 'number', step: 'any', inputmode: 'decimal', placeholder: '%' }); el.value = ex?.indicadores?.fc_hist?.[k] ?? ''; fcCampos[k] = el; return h('label', null, `${rot} bpm (%)`, el); })));
    const conclusao = h('textarea', { rows: 2, placeholder: 'Ex.: Exame normal (IDO 3,1/hora), nas condições descritas.' }); conclusao.value = ex?.conclusao || '';
    const leitura = h('textarea', { rows: 4, placeholder: 'Escreva para o atleta, em linguagem simples: o que o resultado significa para o sono, a recuperação e os treinos, e o que ele deve fazer.' }); leitura.value = ex?.leitura || '';
    const arq = h('input', { type: 'file', accept: 'application/pdf,.pdf,image/*' });
    const bt = h('button', { onclick: async () => {
      bt.disabled = true;
      try {
        const indicadores = {};
        for (const d of IND_SONO) { const v = campos[d.k].value; if (v !== '') indicadores[d.k] = d.tipo === 'texto' ? v : Number(v); }
        const fh = {}; for (const [k] of FC_FAIXAS) { const v = fcCampos[k].value; if (v !== '') fh[k] = Number(v); }
        if (Object.keys(fh).length) indicadores.fc_hist = fh;
        if (indicadores.ronco == null && ['ronco_baixo', 'ronco_medio', 'ronco_alto'].some((k) => indicadores[k] != null)) indicadores.ronco = ['ronco_baixo', 'ronco_medio', 'ronco_alto'].reduce((x, k) => x + (indicadores[k] || 0), 0);
        let documento_id = ex?.documento_id || null;
        const file = arq.files[0];
        if (file) {
          const caminho = await enviarArquivo(a.id, file); if (!caminho) return;
          const { data: dd, error } = await sb.from('documentos').insert({ atleta_id: a.id, titulo: `${TIPOS_EXAME_SONO[tipo.value]} — ${fmtData(data.value)}`, tipo: 'laudo', area: 'sono', caminho, visivel_atleta: true, visivel_equipe: true }).select('id').single();
          if (error) { await sb.storage.from('documentos').remove([caminho]); return toast(traduzErro(error.message), true); }
          documento_id = dd.id;
        }
        if (leitura.value.trim() && !(await liberaTexto('o atleta', leitura.value, conclusao.value))) return;
        const reg = { data: data.value || hoje(), tipo: tipo.value, indicadores, conclusao: conclusao.value.trim() || null, leitura: leitura.value.trim() || null, documento_id };
        const r = ex ? await sb.from('exames_sono').update(reg).eq('id', ex.id) : await sb.from('exames_sono').insert({ atleta_id: a.id, ...reg });
        if (r.error) return toast(traduzErro(r.error.message), true);
        toast(ex ? 'Exame atualizado.' : 'Exame registrado. O atleta já vê em Avaliação física.'); recarregar();
      } finally { bt.disabled = false; }
    } }, ex ? 'Salvar alterações' : 'Registrar exame');
    poe(limpa(form), h('div', { class: 'card novo-rel' },
      h('h2', null, ex ? 'Editar exame' : 'Registrar exame do sono'),
      h('p', { class: 'mudo' }, 'Copie os indicadores do laudo. Deixe em branco o que o exame não traz. O atleta vê os principais em Avaliação física, com a sua leitura.'),
      h('div', { class: 'grade' }, h('label', null, 'Data do exame', data), h('label', null, 'Tipo', tipo)),
      grupos, grupoFc,
      h('label', { style: 'display:block;margin-top:16px' }, 'Conclusão do laboratório', conclusao),
      h('p', { class: 'mudo', style: 'margin-top:12px' }, 'Os comentários para o atleta e para a equipe ficam logo abaixo do painel do exame, depois de registrar.'),
      h('label', { style: 'display:block;margin-top:12px' }, ex?.documento_id ? 'Trocar o PDF do laudo (opcional)' : 'PDF do laudo', arq),
      h('div', { class: 'acoes' }, bt, h('button', { type: 'button', class: 'leve', onclick: () => limpa(form) }, 'Cancelar'))));
    form.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };
  poe(limpa(box),
    h('div', { class: 'linha entre bloco-tit' }, h('h2', { style: 'margin:0' }, 'Exames do sono'),
      h('button', { class: 'criar mini-criar', onclick: () => abrirForm() }, icone('plus', 16), h('span', { class: 'rot' }, 'Registrar exame'))),
    form,
    exs.length ? exs.map((ex, i) => painelExameSono(ex, { anterior: exs[i + 1], doc: docs.find((d) => d.id === ex.documento_id), total: exs.length, profissional: true, notas, a, podeEditar: true, aoSalvar: recarregar,
      acoes: h('a', { href: '#', class: 'botao leve mini', onclick: (e) => { e.preventDefault(); abrirForm(ex); } }, 'Editar') }))
 : h('p', { class: 'mudo' }, 'Nenhum exame registrado ainda.'));
}

// Área de trabalho do profissional (hoje: sono): laudos e exames em PDF em cima, análise e acompanhamento embaixo.
async function secaoLaudos(a, corpo, area) {
  const [docsArea, exDocs] = await Promise.all([q(sb.from('documentos').select('*').eq('atleta_id', a.id).eq('area', area).order('criado_em', { ascending: false })), q(sb.from('exames_sono').select('documento_id').eq('atleta_id', a.id))]);
  const usados = new Set(exDocs.map((e) => e.documento_id).filter(Boolean));
  const notasL = await carregaNotas(a.id);
  const docs = docsArea.filter((d) => ['laudo', 'exame'].includes(d.tipo) && !usados.has(d.id));
  const recarregar = () => secaoLaudos(a, corpo, area);
  const titulo = h('input', { value: '', placeholder: 'Ex.: Avaliação miofuncional, exame de imagem' });
  const tipo = h('select', null, h('option', { value: 'laudo' }, 'Laudo'), h('option', { value: 'exame' }, 'Exame'));
  const arq = h('input', { type: 'file', accept: 'application/pdf,.pdf,image/*' });
  const bt = h('button', { class: 'sec', onclick: async () => {
    const file = arq.files[0];
    if (!file) return toast('Escolha o arquivo do laudo.', true);
    if (!titulo.value.trim()) return toast('Dê um título.', true);
    bt.disabled = true;
    try {
      const caminho = await enviarArquivo(a.id, file); if (!caminho) return;
      const { error } = await sb.from('documentos').insert({ atleta_id: a.id, titulo: titulo.value.trim(), tipo: tipo.value, area, caminho, visivel_atleta: true, visivel_equipe: true });
      if (error) { await sb.storage.from('documentos').remove([caminho]); return toast(traduzErro(error.message), true); }
      toast('Laudo enviado.'); recarregar();
    } finally { bt.disabled = false; }
  } }, 'Enviar arquivo');
  const cRel = h('div'), cEx = h('div');
  poe(limpa(corpo), cEx,
    h('div', { class: 'semana', style: 'margin-top:32px' },
      h('h2', { style: 'margin:0 0 4px' }, 'Outros arquivos'),
      h('p', { class: 'mudo', style: 'margin:0 0 16px' }, 'Laudos e exames em PDF que não têm indicadores para registrar. O atleta e a equipe vinculada podem abrir.'),
      docs.length ? h('div', { class: 'lista' }, docs.map((d) => { const dt = new Date(d.criado_em);
        return h('div', { class: 'item rel-item sessao com-notas' },
          h('span', { class: 'data' }, h('b', null, String(dt.getDate()).padStart(2, '0')), MESES[dt.getMonth()].slice(0, 3)),
          h('div', { class: 'item-txt' }, h('strong', null, d.titulo), h('div', { class: 'mudo', style: 'font-size:13px;margin-top:2px' }, [TIPOS_DOC[d.tipo], d.enviado_por_nome && `enviado por ${d.enviado_por_nome}`].filter(Boolean).join(' · '))),
          h('a', { href: '#', class: 'botao leve mini', onclick: (e) => { e.preventDefault(); abrirDocPresc(d)(); } }, 'Abrir'),
          h('div', { class: 'cheio' }, blocoNotas(a, 'documento', d.id, notasL, { podeEditar: true, ehAtleta: false, aoSalvar: recarregar })));
      })) : h('p', { class: 'mudo' }, 'Nenhum laudo enviado ainda.'),
      h('div', { class: 'comentario coment-form', style: 'margin-top:16px' }, h('strong', { style: 'display:block;margin-bottom:8px' }, 'Enviar arquivo'),
        h('div', { class: 'linha', style: 'gap:8px;flex-wrap:wrap' }, h('div', { style: 'flex:1 1 240px' }, titulo), h('div', { style: 'flex:0 0 140px' }, tipo)),
        h('div', { style: 'margin-top:8px' }, arq), h('div', { class: 'acoes', style: 'margin-top:8px' }, bt))),
    h('h2', { style: 'margin:32px 0 4px' }, 'Análise e acompanhamento'),
    h('p', { class: 'mudo', style: 'margin:0 0 8px' }, 'A sua leitura do laudo, a conduta e a evolução do atleta. Fica registrado nos relatórios da equipe.'),
    cRel);
  secaoExamesSono(a, cEx, recarregar);
  return secaoRelatorios(a, cRel, { podeEscrever: true, areas: [area], admin: false, area });
}

async function profAtleta(id, aba) {
  const hash0 = location.hash, a = await q(sb.from('atletas').select('*').eq('id', id).maybeSingle());
  if (location.hash !== hash0) return;   // já foi para outra tela
  if (!a) { poe(limpa($app), vazio('Atleta não encontrado ou sem vínculo com você.')); return; }
  const corpo = h('div', { class: 'entra-filhos' });
  const mesmo = S.ultimaFicha === id; S.ultimaFicha = id;
  // as abas nascem antes de limpar a tela: assim o marcador novo continua de onde o velho está (desliza)
  const barraAbas = abas(abasProfissional(), aba, `#/a/${id}`);
  poe(corpo, esqueleto(aba));
  poe(limpa($app), h('nav', { class: 'crumbs' }, h('a', { href: '#/', class: 'acao' }, 'Meus atletas'), h('span', null, '/'), h('span', { class: 'crumb-atual' }, a.nome)), h('h1', null, a.nome),
    barraAbas, corpo);
  // mesma ficha, outra aba: só o conteúdo entra; cabeçalho e abas ficam (o marcador desliza)
  if (mesmo) [...$app.children].forEach((x) => { if (x !== corpo) x.classList.add('sem-entrada'); });
  if (!abasProfissional().some(([k]) => k === aba)) aba = 'visao';
  if (aba === 'laudos') return secaoLaudos(a, corpo, 'sono');
  if (aba === 'fisio_aval') return secaoAvaliacaoFisio(a, corpo);
  if (aba === 'recuperacao') return secaoRecuperacao(a, corpo);
  if (aba === 'prescricoes') return secaoPrescricoes(a, corpo);
  if (aba === 'alimentacao') return secaoPrescricoes(a, corpo, 'nutri');
  if (aba === 'exercicios') return secaoPrescricoes(a, corpo, 'fisio');
  if (aba === 'avaliacao') return secaoAvaliacoes(a, corpo, minhasAreas().some((x) => ['nutri', 'fisio', 'treino'].includes(x)));
  if (aba === 'mural') return secaoMural(a, corpo);
  if (aba === 'evolucao') return secaoEvolucao(a, corpo, 'equipe');
  if (aba === 'historia') return secaoHistoria(a, corpo, false);
  if (aba === 'treino') return secaoTreino(a, corpo);
  if (aba === 'relatorios') {
    const vs = await q(sb.from('vinculos').select('area').eq('atleta_id', a.id).eq('profissional_id', S.perfil.id).eq('ativo', true));
    const areas = minhasAreas().filter((x) => vs.some((v) => v.area === x));
    return secaoRelatorios(a, corpo, { podeEscrever: areas.length > 0, areas, admin: false });
  }
  // Áreas que antes eram só da admin (Planejamento, Perfil): o profissional da área edita (migração 046).
  const ehPlan = minhasAreas().includes('planejamento');
  if (aba === 'plano') return secaoPlanos(a, corpo, ehPlan);
  if (aba === 'provas') return secaoProvas(a, corpo, ehPlan);
  if (aba === 'briefings') return adminBriefings(a, corpo);
  if (aba === 'perfil') return S.perfil?.ve_eneagrama ? leituraEneagrama(a, corpo) : adminDiagnostico(a, corpo);
  if (aba === 'documentos') return secaoDocumentos(a, corpo, { podeEnviar: true, admin: false });
  if (aba === 'checkins') return secaoCheckins(a, corpo, false);
  const [bs, pe] = await Promise.all([
    q(sb.from('briefings').select('*').eq('atleta_id', a.id).in('area', minhasAreas())),
    q(sb.from('perfil_equipe').select('*').eq('atleta_id', a.id).maybeSingle()),
  ]);
  // o perfil de personalidade do atleta, na versão em terceira pessoa escrita para a equipe, logo abaixo da ficha técnica
  const terc = pe?.perfil_terceira || {};
  const perfilDoAtleta = PERFIL_SECOES.some(([k]) => (terc[k] || '').trim()) && h('details', { class: 'guia', open: true, style: 'margin-top:12px' },
    h('summary', null, a.sexo === 'F' ? 'Manual da atleta' : 'Manual do atleta'),
    h('p', { class: 'mudo', style: 'font-size:13px' }, `A mesma leitura que ${a.sexo === 'F' ? 'a atleta' : 'o atleta'} tem em "Seu manual", escrita para a equipe. Use para conversar na mesma língua.`),
    h('div', { class: 'texto-leitura' }, PERFIL_SECOES.filter(([k]) => (terc[k] || '').trim()).map(([k]) => h('div', { style: 'margin-bottom:14px' }, h('div', { class: 'brief-rot' }, secoesTerceira(a.sexo)[k]), mdLeve(terc[k])))));
  const fichaPdf = await cartaoPdf(a, 'ficha_tecnica', 'A leitura completa da atleta para a equipe, em PDF.');
  const provasF = await q(sb.from('provas').select('nome,data,prioridade,funcao,distancia_km').eq('atleta_id', a.id).gte('data', hoje()).order('data'));
  const alvo = provasF.find((p) => funcaoDe(p) === 'alvo'), prox = provasF[0];
  const dias = (d) => Math.round((new Date(d + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5);
  const contextoTemporada = (alvo || prox) && h('p', { class: 'mudo', style: 'margin:0 0 12px' },
    alvo ? `Prova-alvo: ${alvo.nome} em ${fmtData(alvo.data)} (${dias(alvo.data)} dias).` : '',
    prox && prox !== alvo ? ` Próxima prova: ${prox.nome} em ${dias(prox.data)} dias.` : '');
  const info = (rot, val) => val && h('div', { style: 'margin-bottom:.6rem' }, h('div', { class: 'mudo', style: 'font-size:.8rem;font-weight:600' }, rot), h('div', { class: 'pre' }, val));
  const avisoCiclo = await avisoCicloTreino(a);
  const ocorrCard = cartaoOcorrencias(a, await ocorrenciasAbertas(a.id), { podeResolver: false });
  const fisioCard = minhasAreas().some((x) => ['treino', 'recuperacao'].includes(x)) ? await cartaoFisio(a) : null;
  poe(limpa(corpo), ocorrCard, fichaPdf, avisoCiclo, fisioCard,
    h('div', { class: 'card' }, h('h2', null, 'Direcionamento para o seu atendimento'),
      contextoTemporada,
      bs.filter((b) => b.conteudo || (b.campos && Object.keys(b.campos).length)).length
        ? bs.filter((b) => b.conteudo || (b.campos && Object.keys(b.campos).length)).map((b) => h('div', { style: 'margin-bottom:.6rem' },
          minhasAreas().length > 1 && chipArea(b.area),
          h('div', { class: 'brief-grade' }, BRIEF_PERGUNTAS.filter(([k]) => b.campos?.[k]).map(([k, rot]) => h('div', { class: 'brief-item' + (k === 'avisar' ? ' brief-avisar' : '') }, h('div', { class: 'brief-rot' }, rot), h('div', { class: 'pre' }, b.campos[k])))),
          b.conteudo && (b.campos && Object.keys(b.campos).length
            ? h('details', { style: 'margin-top:8px' }, h('summary', { class: 'mudo', style: 'cursor:pointer;font-size:.85rem' }, 'Texto completo'), h('div', { class: 'briefing-box pre', style: 'margin-top:6px' }, b.conteudo))
            : h('div', { class: 'briefing-box pre', style: 'margin-top:8px' }, b.conteudo)),
          h('div', { class: 'mudo', style: 'font-size:.8rem;margin-top:.4rem' }, `Atualizado em ${fmtDataHora(b.atualizado_em)}`)))
        : vazio('A Daiane ainda não publicou o direcionamento para a sua área.')),
    pe && h('div', { class: 'card' }, h('h2', null, 'Como este atleta funciona'),
      h('div', { class: 'linha', style: 'margin-bottom:.6rem' }, pe.foco_predominante && h('span', { class: 'chip' }, 'O que move: ' + pe.foco_predominante), pe.estagio_consciencia && h('span', { class: 'chip' }, 'Quanto percebe os próprios padrões: ' + pe.estagio_consciencia)),
      pe.padrao_adesao && PADROES_ADESAO[pe.padrao_adesao] && h('div', { class: 'adesao adesao-' + pe.padrao_adesao },
        h('div', { class: 'brief-rot' }, 'Com o plano de treino'), h('strong', null, PADROES_ADESAO[pe.padrao_adesao][0]),
        h('div', { style: 'margin-top:4px' }, pe.padrao_adesao_obs || PADROES_ADESAO[pe.padrao_adesao][1])),
      (pe.como_funciona || pe.como_trabalhar || pe.como_lidar)
        ? h('div', { class: 'brief-grade tres' }, [['como_funciona', 'Como funciona'], ['como_trabalhar', 'Como trabalhar com ele'], ['como_lidar', 'Como lidar quando aperta']].filter(([k]) => pe[k]).map(([k, rot]) => h('div', { class: 'brief-item' + (k === 'como_lidar' ? ' brief-avisar' : '') }, h('div', { class: 'brief-rot' }, rot), h('div', { class: 'pre' }, pe[k]))))
        : (pe.perfil_comportamental && h('div', { class: 'pre texto-leitura' }, pe.perfil_comportamental)),
      pe.por_fase && h('div', { class: 'por-fase', style: 'margin-top:12px' }, h('div', { class: 'brief-rot' }, 'Por fase da temporada'), mdLeve(pe.por_fase)),
      pe.pontos_atencao && h('div', { class: 'alerta-box pre', style: 'margin-top:12px' }, h('strong', null, 'Pontos de atenção\n'), pe.pontos_atencao),
      (pe.contexto || pe.proximos_passos || (pe.perfil_comportamental && (pe.como_funciona || pe.como_trabalhar || pe.como_lidar))) && h('details', { class: 'guia', style: 'margin-top:12px' }, h('summary', null, 'Leitura completa'),
        h('div', { class: 'texto-leitura' }, info('Contexto e histórico', pe.contexto), (pe.como_funciona || pe.como_trabalhar || pe.como_lidar) && info('Perfil comportamental', pe.perfil_comportamental), info('Próximos passos', pe.proximos_passos))),
      perfilDoAtleta),
    !pe && perfilDoAtleta && h('div', { class: 'card' }, h('h2', null, 'Como este atleta funciona'), perfilDoAtleta),
    resumoMarcas(a.marcas, undefined, a.marcas_cadastro),
    h('div', { class: 'card' }, h('h3', null, 'Atleta'),
      h('div', { class: 'ficha-curta' }, info('Modalidade', MODALIDADES[a.modalidade]), info('Categoria CBAT', textoCategoria(a)), info('Tempo de corrida', tempoCorrida(a.inicio_corrida)), info('Plano', PLANOS[a.plano])),
      h('div', { class: 'ficha-longa' }, info('Objetivo', a.objetivo), info('Provas-alvo', a.provas_alvo), info('Histórico', a.historico), info('Como treina hoje', a.treino_atual), info('Saúde', a.saude), info('Rotina', a.rotina))),
    await cartaoEquipe(a));
}

// =====================================================================
// ATLETA
// =====================================================================
async function rotasAtleta() {
  const a = S.atleta;
  if (!a) {
    poe(limpa($app), h('div', { class: 'card' }, h('h2', null, 'Cadastro não encontrado'), h('p', null, 'Fale com a Daiane para conferir o e-mail cadastrado.')));
    return;
  }
  if (!a.consentimento_lgpd_em) return atletaConsentimento(a);
  if (a.status === 'pre_cadastro') return atletaCadastro(a);
  if (rota()[1] === 'questionarios') return telaQuestionarios(a);
  if (a.status === 'em_analise') {
    const qok = await questionariosConcluidos(a);
    if (!qok) return telaQuestionarios(a, { onb: true });
    poe(limpa($app), h('div', { class: 'onb onb-recebido' }, passosOnb(qok ? 4 : 3), h('h1', null, 'Cadastro recebido'),
      h('p', null, `Obrigado, ${primeiroNome(a.nome)}. Agora faltam dois passos antes da sua entrevista de perfil com a Daiane, que é onde o seu planejamento começa.`),
      h('ol', { class: 'passos' },
        h('li', { class: 'feito' }, 'Cadastro'),
        h('li', { class: qok ? 'feito' : 'atual' }, 'Questionários de perfil'),
        h('li', { class: qok ? 'atual' : '' }, 'Agendar a entrevista')),
      h('div', { class: 'acoes', style: 'justify-content:center' }, qok
        ? h('a', { class: 'botao', href: LINK_AGENDA, target: '_blank', rel: 'noopener' }, 'Agendar minha entrevista de perfil')
        : h('a', { class: 'botao', href: '#/eu/questionarios' }, 'Responder os questionários')),
      h('p', { class: 'mudo' }, qok ? 'Depois da entrevista, a Daiane libera o seu acesso completo.' : 'São dois questionários curtos. O agendamento aparece assim que você concluir os dois.'),
      h('p', { class: 'mudo' }, 'Dúvidas: WhatsApp (21) 96591-9904.'),
      h('div', { class: 'acoes', style: 'justify-content:center' }, h('button', { class: 'sec', onclick: () => { S.perfil = null; S.atleta = null; render(); } }, 'Atualizar')), pularDev(async () => { await q(sb.from('atletas').update({ status: 'ativo', entrevista_em: hoje() }).eq('id', a.id)); a.status = 'ativo'; a.entrevista_em = hoje(); })));
    return;
  }
  const [, aba] = rota();
  const atual = aba || 'inicio';
  if (atual === 'calendario') return adminCalendario();
  const corpo = h('div');
  const TITULOS = { inicio: `Olá, ${primeiroNome(a.nome)}`, evolucao: 'Minha evolução', perfil: 'Meu perfil', seuperfil: 'Seu manual', treino: 'Meu treino', relogio: 'Conectar relógio', plano: 'Meu planejamento', provas: 'Minhas provas', checkin: 'Check-in da semana', coletivos: 'Treinos coletivos', avaliacao: 'Avaliação física', prescricoes: 'Alimentação e exercícios', alimentacao: 'Alimentação', exercicios: 'Exercícios', relatorios: 'Relatórios e documentos', documentos: 'Relatórios e documentos' };
  const eyebrow = h('div', { class: 'mudo eyebrow' }, atual === 'inicio' ? dataLonga() : atual === 'evolucao' ? 'Últimas 12 semanas' : '');
  const acao = h('div', { class: 'linha cabeca-acoes' });
  S.cabAtleta = { eyebrow, acao };
  if (!['relatorios', 'documentos'].includes(atual)) poe(corpo, esqueleto(atual));
  // o que entra no cabeçalho depois (data, contagem, botão) já reserva o lugar
  const [largLinha, largBotao] = { plano: [150, 96], provas: [200, 0], checkin: [190, 0], relatorios: [100, 195], documentos: [100, 195] }[atual] || [];
  if (largLinha) poe(eyebrow, skT(largLinha, 21, 10));
  if (largBotao) poe(acao, skP(largBotao));
  poe(limpa($app), h('div', { class: 'cabeca' }, h('div', null, eyebrow, h('h1', null, TITULOS[atual] || TITULOS.inicio)), acao), corpo);
  corpo.classList.add('entra-filhos');
  if (atual === 'avaliacao') return secaoAvaliacoes(a, corpo, false);
  if (atual === 'prescricoes') return secaoPrescricoes(a, corpo);
  if (atual === 'alimentacao') return secaoPrescricoes(a, corpo, 'nutri');
  if (atual === 'exercicios') return secaoPrescricoes(a, corpo, 'fisio');
  if (atual === 'evolucao') return secaoEvolucao(a, corpo, 'atleta');
  if (atual === 'treino') return secaoTreino(a, corpo);
  if (atual === 'relogio') return telaConectarRelogio(a, corpo);
  if (atual === 'perfil') return atletaMeuPerfil(a, corpo);
  if (atual === 'seuperfil') return atletaSeuPerfil(a, corpo);
  if (atual === 'coletivos') return atletaColetivos(a, corpo);
  if (atual === 'plano') return secaoPlanos(a, corpo, false);
  if (atual === 'provas') return secaoProvas(a, corpo, false);
  if (atual === 'checkin') return secaoCheckins(a, corpo, true);
  if (atual === 'relatorios' || atual === 'documentos') {
    // Relatórios e documentos num lugar só para o atleta: tudo é documento.
    const cRel = h('div', null, esqueleto('relatorios')), cDoc = h('div', null, esqueleto('documentos'));
    poe(corpo, h('h2', { class: 'secao-tit' }, 'Relatórios da equipe'), cRel, h('h2', { class: 'secao-tit', style: 'margin-top:28px' }, 'Documentos e arquivos'), cDoc);
    return Promise.all([secaoRelatorios(a, cRel, { podeEscrever: false, areas: [], admin: false }), secaoDocumentos(a, cDoc, { podeEnviar: true, admin: false })]);
  }
  return atletaInicio(a, corpo);
}

// ---- Início do atleta: o que fazer agora, a semana e o que vem por aí
// ── Avisar a equipe (051, pedido da Daiane em 06/12/2026) ──────────────────────────────────────
// O atleta notifica lesão, dor, doença, outro problema de saúde ou imprevisto. Todos os profissionais vinculados e a
// admin recebem no sininho. Quando melhora, "Já estou bem" avisa de novo.
const TIPOS_OCORR = { lesao: 'Lesão ou dor', doenca: 'Doença (gripe, febre, virose)', saude: 'Outro problema de saúde', pessoal: 'Imprevisto (viagem, trabalho, família)', outro: 'Outra coisa' };
const GRAV_OCORR = { leve: 'Leve', moderada: 'Moderada', forte: 'Forte' };
const TREINO_OCORR = { nao: 'Consigo treinar normal', reduzir: 'Preciso reduzir', parar: 'Preciso parar' };
const TREINO_OCORR_EQUIPE = { nao: 'treino segue normal', reduzir: 'precisa reduzir o treino', parar: 'precisa parar de treinar' };

function formOcorrencia(a, box, aoSalvar) {
  const escolha = (mapa, valor, nome) => {
    let atual = valor;
    const el = h('div', { class: 'ciclo-chips', role: 'group', 'aria-label': nome }, Object.entries(mapa).map(([k, l]) => {
      const b = h('button', { type: 'button', class: 'chip-sel' + (k === atual ? ' on' : ''), 'aria-pressed': String(k === atual), onclick: () => {
        atual = k; el.querySelectorAll('.chip-sel').forEach((x) => { const on = x.dataset.k === k; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      } }, l); b.dataset.k = k; return b;
    }));
    el.valor = () => atual; return el;
  };
  const tipo = escolha(TIPOS_OCORR, null, 'O que aconteceu'), grav = escolha(GRAV_OCORR, 'moderada', 'Intensidade'), treino = escolha(TREINO_OCORR, 'reduzir', 'E o treino?');
  const desc = h('textarea', { rows: 3, placeholder: 'Conte o que está acontecendo. Ex.: dor na lateral do joelho direito desde o longão de sábado, piora na descida.' });
  const desde = h('input', { type: 'date', value: hoje(), max: hoje() });
  const bt = h('button', { type: 'button', onclick: async () => {
    if (!tipo.valor()) return toast('Escolha o que aconteceu.', true);
    if (!desc.value.trim()) return toast('Conte em poucas palavras o que está acontecendo.', true);
    bt.disabled = true;
    try {
      await q(sb.from('ocorrencias').insert({ atleta_id: a.id, tipo: tipo.valor(), descricao: desc.value.trim(), gravidade: grav.valor(), afeta_treino: treino.valor(), desde: desde.value || hoje() }));
      toast('Equipe avisada. Cada profissional recebeu no app.'); aoSalvar();
    } finally { bt.disabled = false; }
  } }, 'Avisar a equipe');
  poe(limpa(box), h('div', { class: 'card novo-rel ocorr-form' },
    h('h2', null, 'Avisar a equipe'),
    h('p', { class: 'mudo' }, 'Todos os profissionais que acompanham você recebem este aviso na hora. Em emergência, procure atendimento médico.'),
    h('div', { class: 'ciclo-campo' }, 'O que aconteceu', tipo),
    h('label', { class: 'ciclo-campo' }, 'Conte o que está acontecendo', desc),
    h('div', { class: 'linha', style: 'gap:16px;flex-wrap:wrap;align-items:flex-start' },
      h('div', { class: 'ciclo-campo' }, 'Intensidade', grav), h('label', { class: 'ciclo-campo' }, 'Desde', desde)),
    h('div', { class: 'ciclo-campo' }, 'E o treino?', treino),
    h('div', { class: 'acoes', style: 'justify-content:flex-start' }, bt, h('button', { type: 'button', class: 'leve', onclick: () => limpa(box) }, 'Cancelar'))));
  box.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
}

function cartaoOcorrencias(a, abertas, { podeResolver, aoMudar }) {
  if (!abertas.length) return null;
  const ehAtleta = S.perfil.papel === 'atleta';
  return h('div', { class: 'card ocorr-aviso' },
    h('div', { class: 'ciclo-aviso-rot' }, ehAtleta ? 'Você avisou a equipe' : `${primeiroNome(a.nome)} avisou a equipe`),
    abertas.map((o) => h('div', { class: 'ocorr-item' },
      h('div', null, h('strong', null, `${TIPOS_OCORR[o.tipo]} · ${GRAV_OCORR[o.gravidade].toLowerCase()}`),
        h('div', { class: 'pre', style: 'margin:2px 0' }, o.descricao),
        h('div', { class: 'mudo', style: 'font-size:13px' }, `Desde ${fmtCurta(o.desde)} · ${ehAtleta ? TREINO_OCORR[o.afeta_treino] : TREINO_OCORR_EQUIPE[o.afeta_treino]}`)),
      podeResolver && h('button', { type: 'button', class: 'sec mini', onclick: async () => {
        await q(sb.from('ocorrencias').update({ resolvido_em: new Date().toISOString() }).eq('id', o.id));
        toast(ehAtleta ? 'Que bom! A equipe foi avisada.' : 'Marcado como resolvido.'); aoMudar();
      } }, ehAtleta ? 'Já estou bem' : 'Marcar como resolvido'))));
}
const ocorrenciasAbertas = (atletaId) => q(sb.from('ocorrencias').select('*').eq('atleta_id', atletaId).is('resolvido_em', null).order('criado_em', { ascending: false }));

// Início do atleta: o treino de hoje em primeiro plano, com o de amanhã como prévia
async function cartaoTreinoHoje(a, sessSemana) {
  const hj = hoje();
  // a semana do Início termina no domingo: o próximo treino pode estar na semana seguinte
  const sess = hj === somaDias(segunda(hj), 6) ? await q(sb.from('sessoes_treino').select('*').eq('atleta_id', a.id).gte('data', hj).lte('data', somaDias(hj, 7)).order('data')) : sessSemana;
  const deHoje = sess.filter((x) => x.data === hj);
  const prox = sess.find((x) => x.data > hj && x.tipo !== 'descanso');
  const deAmanha = prox ? sess.filter((x) => x.data === prox.data && x.tipo !== 'descanso') : [];
  const titulo = (x) => (TIPOS_TREINO[x.tipo] || x.tipo || 'Treino') + (x.tipo && x.tipo !== 'forca' && (x.exercicios || []).some((e) => e.nome) ? ' + Força' : '');
  const status = (x) => x.feito === true ? pontoTexto(['var(--verde)', x.adaptado ? 'Adaptado' : 'Feito']) : x.feito === false ? pontoTexto(['var(--cinza)', 'Não feito']) : null;
  const topo = h('h2', null, 'Treino de hoje');
  const rotProx = prox && (prox.data === somaDias(hj, 1) ? 'Amanhã' : (() => { const d2 = new Date(prox.data + 'T12:00:00'); return `Próximo · ${DIAS[(d2.getDay() + 6) % 7].toLowerCase()} ${String(d2.getDate()).padStart(2, '0')}`; })());
  const amanha = deAmanha.length > 0 && h('div', { class: 'hoje-amanha mudo' }, h('strong', null, rotProx + ': '), deAmanha.map((x) => [titulo(x), x.volume].filter(Boolean).join(' · ')).join(' + '));
  const treinos = deHoje.filter((x) => x.tipo !== 'descanso');
  if (!deHoje.length) return h('section', { class: 'hoje-card' }, topo, h('strong', { class: 'hoje-tit' }, 'Sem treino lançado para hoje'), amanha,
    h('div', { class: 'hoje-acoes' }, h('a', { class: 'botao leve mini', href: '#/eu/treino' }, 'Ver a semana')));
  if (!treinos.length) return h('section', { class: 'hoje-card' }, topo, h('strong', { class: 'hoje-tit' }, 'Descanso'), deHoje[0].descricao && h('div', { class: 'mudo' }, deHoje[0].descricao), amanha);
  return h('section', { class: 'hoje-card' }, topo,
    treinos.map((x) => h('div', { class: 'item-txt' }, h('div', { class: 'linha entre', style: 'gap:12px;align-items:baseline' }, h('strong', { class: 'hoje-tit' }, titulo(x)), status(x)),
      blocoTreino(x), x.tipo !== 'forca' && (x.exercicios || []).some((e) => e.nome) && h('div', { class: 'forca-tit' }, 'Força'), listaExerciciosDia(x.exercicios))),
    h('div', { class: 'hoje-acoes' }, h('a', { class: 'botao mini', href: '#/eu/treino' }, treinos.every((x) => x.feito != null) ? 'Ver no treino' : 'Marcar como foi'), h('a', { class: 'botao leve mini', href: '#/eu/treino' }, 'Ver a semana')),
    amanha);
}
// Início do atleta: semana anterior · esta semana · próxima semana (abre na atual)
function blocoTresSemanas(sess3, ini) {
  const abas = [['Anterior', somaDias(ini, -7)], ['Esta semana', ini], ['Próxima', somaDias(ini, 7)]];
  const corpo = h('div');
  const tit = h('h2', null, 'Esta semana');
  const desenha = (k) => {
    const [rot, iniW] = abas[k];
    tit.textContent = k === 1 ? 'Esta semana' : `${k === 0 ? 'Semana anterior' : 'Próxima semana'} · ${fmtSemana(iniW)}`;
    barra.querySelectorAll('button').forEach((b, n) => { b.classList.toggle('on', n === k); b.setAttribute('aria-selected', String(n === k)); });
    const lista = sess3.filter((x) => x.data >= iniW && x.data <= somaDias(iniW, 6) && x.tipo !== 'descanso');
    poe(limpa(corpo), lista.length ? h('div', { class: 'lista' }, lista.map((x) => { const dt = new Date(x.data + 'T12:00:00'); return h('a', { class: 'item prox' + (x.data === hoje() ? ' hoje-dia' : ''), href: '#/eu/treino' },
      h('span', { class: 'data' }, h('b', null, String(dt.getDate()).padStart(2, '0')), DIAS[(dt.getDay() + 6) % 7].toLowerCase()),
      h('div', { class: 'item-txt' }, h('strong', null, TIPOS_TREINO[x.tipo] || x.tipo || 'Treino'), h('div', { class: 'mudo' }, [x.descricao, x.volume, x.intensidade].filter(Boolean).join(' · '))),
      x.feito === true ? pontoTexto(['var(--verde)', 'Feito']) : x.feito === false ? pontoTexto(['var(--cinza)', 'Não feito']) : null); }))
      : vazio(k === 2 ? 'A próxima semana ainda não foi lançada.' : `Nenhum treino lançado ${k === 1 ? 'nesta semana' : 'na semana anterior'}.`));
  };
  const barra = h('div', { class: 'sem-abas', role: 'tablist' }, abas.map(([rot], k) => h('button', { type: 'button', role: 'tab', onclick: () => desenha(k) }, rot)));
  const sec = h('section', { class: 'bloco' }, h('div', { class: 'linha entre bloco-tit sem-cab' }, tit, h('div', { class: 'linha sem-ctrl' }, barra, h('a', { class: 'botao leve mini ver-mais', href: '#/eu/treino' }, 'Meu treino', icone('chevron-right', 14)))), corpo);
  desenha(1);
  return sec;
}
async function atletaInicio(a, corpo, leRelogio = true) {
  const ini = segunda(hoje()), fim = somaDias(ini, 6);
  // relógio ligado: lê os últimos dias em paralelo, sem segurar a tela. Se ele marcou algum treino como feito, redesenha no fim.
  const relogio = leRelogio && relogioLigado(a) ? chamaIntervals({ acao: 'atividades', atleta_id: a.id, de: somaDias(hoje(), -6), ate: hoje() }).catch(() => null) : null;
  let [provas, ultimo, planos, sess, eq, diags, qok, avisoCiclo, abertas] = await Promise.all([
    q(sb.from('provas').select('*').eq('atleta_id', a.id).gte('data', hoje()).order('data').limit(10)),
    q(sb.from('checkins').select('data').eq('atleta_id', a.id).order('data', { ascending: false }).limit(1)),
    q(sb.from('planos').select('titulo,periodo_inicio,periodo_fim').eq('atleta_id', a.id).order('periodo_inicio', { ascending: false, nullsFirst: false }).limit(1)),
    q(sb.from('sessoes_treino').select('*').eq('atleta_id', a.id).gte('data', somaDias(ini, -7)).lte('data', somaDias(fim, 7)).order('data')),
    sb.rpc('equipe', { p_atleta: a.id }),
    q(sb.from('documentos').select('*').eq('atleta_id', a.id).eq('tipo', 'diagnostico').order('criado_em', { ascending: false }).limit(1)),
    questionariosConcluidos(a),
    lembreteCiclo(a, () => atletaInicio(a, corpo)),
    ocorrenciasAbertas(a.id),
  ]);
  // semana anterior, esta e a seguinte (Daiane, 27/12/2026); os números do topo continuam sendo só desta semana
  const sess3 = sess; sess = sess3.filter((x) => x.data >= ini && x.data <= fim);
  const dias = ultimo[0] ? Math.floor((Date.now() - new Date(ultimo[0].data + 'T12:00:00')) / 864e5) : null;
  const diag = diags[0], caixaOcorr = h('div');
  const blocoAvisar = h('div', null,
    cartaoOcorrencias(a, abertas, { podeResolver: true, aoMudar: () => atletaInicio(a, corpo) }),
    h('div', { class: 'avisar-equipe' }, h('div', null, h('strong', null, 'Aconteceu alguma coisa?'), h('div', { class: 'mudo', style: 'font-size:13px' }, 'Lesão, dor, gripe, imprevisto: avise e toda a sua equipe fica sabendo na hora.')),
      h('button', { type: 'button', class: 'sec', onclick: () => formOcorrencia(a, caixaOcorr, () => atletaInicio(a, corpo)) }, icone('bell', 16), ' Avisar a equipe')),
    caixaOcorr);
  const alvo = provas.find((p2) => funcaoDe(p2) === 'alvo');
  const diasAlvo = alvo ? Math.round((new Date(alvo.data + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5) : null;
  const previstas = sess.filter((x) => x.tipo !== 'descanso'); const feitas = previstas.filter(contaComoFeito).length;
  const tile = (rot, n, suf, extra) => h('div', { class: 'tile' + (extra ? ' tile-logo' : '') }, h('div', null, h('div', { class: 'tile-rot' }, rot), h('div', { class: 'tile-num' }, n, suf && h('span', { class: 'suf' }, suf))), extra);
  const fazer = [
    avisoCiclo,
    a.entrevista_em && !qok && itemLista({ avatar: false, titulo: 'Questionários de perfil', sub: 'Faltam os dois questionários de perfil. Eles completam a leitura da sua entrevista.', acao: h('a', { class: 'botao mini', href: '#/eu/questionarios' }, 'Responder questionários') }),
    !a.entrevista_em && itemLista({ avatar: false, titulo: 'Sua entrevista de perfil', sub: qok ? 'É nela que o seu planejamento começa. Escolha um horário com a Daiane.' : 'Antes de agendar, responda os dois questionários de perfil. Levam uns 10 minutos.',
      acao: qok ? h('a', { class: 'botao mini', href: LINK_AGENDA, target: '_blank', rel: 'noopener' }, 'Agendar entrevista') : h('a', { class: 'botao mini', href: '#/eu/questionarios' }, 'Responder questionários') }),
    (dias == null || dias >= 7) && itemLista({ avatar: false, titulo: 'Check-in da semana', sub: dias == null ? 'Faça o seu primeiro check-in. Leva 1 minuto.' : `O último foi há ${dias} dias.`, acao: h('a', { class: 'botao sec mini', href: '#/eu/checkin' }, 'Fazer check-in') }),
    !relogioLigado(a) && a.relogio !== 'nenhum' && itemLista({ avatar: false, titulo: 'Conecte o seu relógio', sub: `A equipe passa a acompanhar o que você registra no relógio. São ${intervalsOAuth() ? 3 : 4} passos, uma vez só.`, acao: h('a', { class: 'botao mini', href: '#/eu/relogio' }, 'Conectar') }),
    diag && itemLista({ avatar: false, titulo: SLOTS_PDF.diagnostico.titulo, sub: 'O seu perfil de performance e as orientações para este ciclo.', acao: h('button', { class: 'sec mini', onclick: () => abrirArquivo(diag) }, 'Abrir PDF') }),
  ].filter(Boolean);
  const lista = eq.data || [];
  const externo = a.treinador_nome || a.treinador_assessoria;
  const equipe = [...lista.map((m) => [AREAS[m.area] || m.area, [m.nome, m.organizacao].filter(Boolean).join(' · ')]), ...(externo && !lista.some((m) => m.area === 'treino') ? [['Treino', [a.treinador_nome, a.treinador_assessoria].filter(Boolean).join(' · ')]] : [])];
  poe(limpa(corpo),
    await cartaoTreinoHoje(a, sess3),
    blocoAvisar,
    blocoNotificacoes(true),
    h('div', { class: 'tiles tiles-inicio' },
      alvo ? tile(`Prova-alvo · ${alvo.nome}`, String(diasAlvo), 'dias', logoProva(alvo.nome, 52)) : tile('Prova-alvo', '—', null),
      tile('Treinos da semana', String(feitas), `/${previstas.length}`),
      tile('Último check-in', dias == null ? '—' : dias === 0 ? 'hoje' : String(dias), dias ? (dias === 1 ? 'dia atrás' : 'dias atrás') : null)),
    h('div', { class: 'colunas', style: 'margin-top:40px' },
      h('div', { class: 'col-principal' },
        h('section', { class: 'bloco' }, h('h2', null, 'Para fazer'), fazer.length ? h('div', { class: 'lista' }, fazer) : vazio('Tudo em dia por aqui.')),
        blocoTresSemanas(sess3, ini),
        await cartaoServicos(a)),
      h('aside', null,
        h('section', { class: 'bloco' }, h('h2', null, 'Próximas provas'),
          provas.length ? h('div', { class: 'lista-provas' }, provas.slice(0, 3).map((p2) => { const f = funcaoDe(p2); return h('a', { class: 'prova-mini', href: '#/eu/provas' }, logoProva(p2.nome, 48),
            h('div', null, h('strong', null, p2.nome), h('div', { class: f === 'alvo' ? 'alvo' : 'mudo' }, `${fmtCurta(p2.data)}${f ? ' · ' + FUNCOES[f].toLowerCase() : ''}`))); })) : h('div', { class: 'mudo', style: 'font-size:13px' }, 'Nenhuma prova no calendário.')),
        planos[0] && h('section', { class: 'bloco' }, h('h2', null, 'Planejamento'), h('strong', { style: 'font-size:14px' }, planos[0].titulo), h('div', { class: 'mudo', style: 'font-size:13px;margin:2px 0 12px' }, `${fmtCurta(planos[0].periodo_inicio || hoje())} a ${fmtCurta(planos[0].periodo_fim || hoje())}`), h('a', { class: 'botao leve mini', href: '#/eu/plano' }, 'Ver planejamento')),
        h('section', { class: 'bloco' }, h('h2', null, 'Sua equipe'), equipe.length ? h('div', { class: 'equipe-lista' }, equipe.map(([ar, nome]) => h('div', null, h('div', { class: 'mudo', style: 'font-size:12px' }, ar), h('div', { style: 'font-size:14px' }, nome)))) : h('div', { class: 'mudo', style: 'font-size:13px' }, 'Equipe em formação.')))));
  relogio?.then((r) => { if (r?.marcados > 0 && corpo.isConnected && !corpo.contains(document.activeElement)) atletaInicio(a, corpo, false); });
}

// Cabeçalho dos passos de entrada do atleta (aceite, cadastro, questionários, entrevista)
const PASSOS_ONB = ['Seus dados', 'Cadastro', 'Questionários', 'Entrevista'];
// Modo dev (só na prévia): pula a etapa sem preencher nada
const modoDev = () => !!window.APRUMO_DEV;
const pularDev = (fn) => modoDev() && h('a', { href: '#', class: 'pular-dev', onclick: async (e) => { e.preventDefault(); await fn(); render(); } }, 'Pular etapa (modo dev)');
const primeiroNome = (n = '') => { const x = n.trim().split(/\s+/)[0] || ''; return x.charAt(0).toUpperCase() + x.slice(1); };
function passosOnb(n) {
  return h('div', { class: 'onb-passos' }, h('span', { class: 'seg largo' }, PASSOS_ONB.map((_, i) => h('i', { class: i < n ? 'on' : '' }))),
    h('div', { class: 'mudo eyebrow' }, `Passo ${n} de ${PASSOS_ONB.length} · ${PASSOS_ONB[n - 1]}`));
}
function atletaConsentimento(a) {
  const chk = h('input', { type: 'checkbox', id: 'aceite' });
  const bt = h('button', { class: 'onb-bt', onclick: async () => {
    if (!chk.checked) return toast('Marque a caixa para continuar.', true);
    bt.disabled = true;
    try {
      const agora = new Date().toISOString();
      await q(sb.from('atletas').update({ consentimento_lgpd_em: agora }).eq('id', a.id));
      a.consentimento_lgpd_em = agora;
      render();
    } finally { bt.disabled = false; }
  } }, 'Continuar');
  poe(limpa($app), h('div', { class: 'onb' },
    passosOnb(1),
    h('h1', null, `Bem-vindo à Aprumo, ${primeiroNome(a.nome)}`),
    h('p', { class: 'onb-sub' }, 'Antes de começar, precisamos da sua autorização para usar os seus dados. Leia com calma: é curto.'),
    h('div', { class: 'onb-termo pre' }, TEXTO_LGPD),
    h('label', { class: 'onb-aceite', for: 'aceite' }, chk, h('span', null, 'Li e autorizo o uso dos meus dados nas condições acima.')),
    bt, pularDev(async () => { const agora = new Date().toISOString(); await q(sb.from('atletas').update({ consentimento_lgpd_em: agora }).eq('id', a.id)); a.consentimento_lgpd_em = agora; })));
}


// =====================================================================
// v0.2 — SERVIÇOS, PRODUTOS, PARCEIROS, COLETIVOS, VITRINE
// =====================================================================
const chipDireito = (d) => h('span', { class: 'chip ' + d }, DIREITOS[d] || d);
const ativoHoje = (ap) => ap.inicio <= hoje() && (!ap.fim || ap.fim >= hoje());

// ---- Admin: serviços contratados pelo atleta
async function adminServicos(a, corpo) {
  const [lista, produtos] = await Promise.all([
    q(sb.from('atleta_produtos').select('*,produtos(nome,tipo,direitos)').eq('atleta_id', a.id).order('inicio', { ascending: false })),
    q(sb.from('produtos').select('*').eq('ativo', true).order('ordem')),
  ]);
  const vigentes = lista.filter(ativoHoje);
  const direitos = [...new Set(vigentes.flatMap((x) => x.produtos?.direitos || []))];
  poe(limpa(corpo),
    h('div', { class: 'card' }, h('h2', null, 'O que este atleta tem hoje'),
      direitos.length ? h('div', { class: 'linha' }, Object.keys(DIREITOS).filter((d) => direitos.includes(d)).map(chipDireito))
        : vazio('Nenhum serviço vigente. Sem serviço, não dá para vincular profissionais.'),
      h('p', { class: 'mudo', style: 'margin-top:.6rem' }, 'Os serviços definem quais profissionais podem ser vinculados e o que o atleta acessa. O que ele não tem aparece para ele como vitrine.')),
    h('div', { class: 'card' }, h('h2', null, 'Adicionar produto'),
      produtos.length ? formulario([
        { k: 'produto_id', label: 'Produto', tipo: 'select', req: true, opcoes: produtos.map((p) => [p.id, `${p.nome} (${p.tipo})`]) },
        { k: 'inicio', label: 'Início', tipo: 'date', req: true },
        { k: 'fim', label: 'Fim (vazio = sem prazo)', tipo: 'date' },
        { k: 'observacao', label: 'Observação', ph: 'Ex.: pago via Greenn, pro bono, cortesia…' },
      ], { inicio: hoje() }, async (v) => {
        await q(sb.from('atleta_produtos').insert({ atleta_id: a.id, ...v }));
        toast('Produto adicionado.'); adminServicos(a, corpo);
      }, 'Adicionar') : h('p', null, 'Nenhum produto cadastrado. ', h('a', { href: '#/produtos', class: 'acao' }, 'Cadastrar produtos'))),
    h('div', { class: 'card rolar' }, h('h2', null, 'Histórico'),
      lista.length ? h('table', { class: 'tabela' },
        h('thead', null, h('tr', null, ['Produto', 'Serviços', 'Período', 'Obs.', ''].map((t) => h('th', null, t)))),
        h('tbody', null, lista.map((x) => h('tr', null,
          h('td', null, h('strong', null, x.produtos?.nome || '—'), h('div', { class: 'mudo', style: 'font-size:.8rem' }, ativoHoje(x) ? 'vigente' : 'encerrado')),
          h('td', null, h('div', { class: 'linha' }, (x.produtos?.direitos || []).map(chipDireito))),
          h('td', { class: 'mudo' }, `${fmtData(x.inicio)} a ${x.fim ? fmtData(x.fim) : 'sem prazo'}`),
          h('td', { class: 'mudo' }, x.observacao || ''),
          h('td', null, ativoHoje(x) && h('button', { class: 'leve mini', onclick: async () => {
            await q(sb.from('atleta_produtos').update({ fim: hoje() }).eq('id', x.id));
            toast('Encerrado hoje. Revise os vínculos na aba Equipe.'); adminServicos(a, corpo);
          } }, 'Encerrar')))))) : vazio('Nenhum produto ainda.')));
}

// ---- Admin: catálogo de produtos (pacotes e avulsos)
async function adminProdutos() {
  const lista = await q(sb.from('produtos').select('*').order('ordem').order('nome'));
  const camposProd = (p = {}) => [
    { k: 'nome', label: 'Nome', req: true },
    { k: 'tipo', label: 'Tipo', tipo: 'select', vazio: false, opcoes: [['pacote', 'Pacote (tier)'], ['avulso', 'Avulso']] },
    { k: 'preco', label: 'Preço (R$)', tipo: 'number' },
    { k: 'ordem', label: 'Ordem na vitrine', tipo: 'number' },
    { k: 'descricao', label: 'Descrição (aparece na vitrine do atleta)', tipo: 'textarea', linhas: 2 },
    ...Object.keys(DIREITOS).map((d, i) => ({ k: 'd_' + d, label: DIREITOS[d], tipo: 'check', ...(i === 0 ? { sec: 'Serviços que este produto libera' } : {}) })),
    { k: 'ativo', label: 'Ativo (aparece para venda)', tipo: 'check', padrao: true, sec: 'Venda' },
  ];
  const valores = (p) => ({ ...p, ...Object.fromEntries(Object.keys(DIREITOS).map((d) => ['d_' + d, (p.direitos || []).includes(d)])) });
  const montar = (v) => {
    const out = { nome: v.nome, tipo: v.tipo, preco: v.preco, ordem: v.ordem ?? 0, descricao: v.descricao, ativo: v.ativo, direitos: Object.keys(DIREITOS).filter((d) => v['d_' + d]) };
    return out;
  };
  const novo = h('div', { class: 'card novo-rel', style: 'display:none' }, h('h2', null, 'Novo produto'),
    formulario(camposProd(), { tipo: 'pacote', ativo: true, d_planejamento: true }, async (v) => {
      const m = montar(v); if (!m.direitos.length) return toast('Marque ao menos um serviço.', true);
      await q(sb.from('produtos').insert(m)); toast('Produto criado.'); adminProdutos();
    }, 'Criar produto', h('button', { type: 'button', class: 'leve', onclick: () => { novo.style.display = 'none'; } }, 'Cancelar')));
  const preco = (v) => (v != null ? `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '');
  const nPac = lista.filter((x) => x.tipo === 'pacote').length, nAv = lista.filter((x) => x.tipo === 'avulso').length;
  poe(limpa($app),
    h('div', { class: 'cabeca' },
      h('div', null, h('div', { class: 'mudo eyebrow' }, `${nPac} pacote${nPac === 1 ? '' : 's'} · ${nAv} avulso${nAv === 1 ? '' : 's'}`), h('h1', null, 'Produtos')),
      h('div', { class: 'linha cabeca-acoes' }, dica('Como funciona', 'Pacotes (tiers) e avulsos. Cada produto libera serviços para o atleta. Você altera aqui, sem programador; o que mudar vale para todos os atletas com aquele produto.'),
        h('button', { class: 'criar', 'aria-label': 'Novo produto', onclick: () => { novo.style.display = 'block'; } }, icone('plus', 16), h('span', { class: 'rot' }, 'Novo produto')))),
    novo,
    ['pacote', 'avulso'].map((tipo) => h('section', { class: 'bloco' }, h('h2', null, tipo === 'pacote' ? 'Pacotes' : 'Avulsos'),
      h('div', { class: 'prod-grade ' + tipo }, lista.filter((p2) => p2.tipo === tipo).map((p2) => {
        const el = h('div', { class: 'prod-cel' });
        const ver = () => { el.classList.remove('editando'); poe(limpa(el), h('article', { class: 'prod-card' + (p2.ativo ? '' : ' inativo') },
          h('div', { class: 'prod-topo' },
            h('h3', null, p2.nome),
            !p2.ativo && h('span', { class: 'prod-tag' }, 'Inativo'),
            h('button', { type: 'button', class: 'icone-bt', title: 'Editar produto', 'aria-label': `Editar ${p2.nome}`, onclick: editar }, icone('edit', 16))),
          p2.descricao && h('p', { class: 'prod-desc' }, p2.descricao),
          h('div', { class: 'prod-libera' },
            h('span', { class: 'prod-rot' }, 'Libera'),
            h('div', { class: 'prod-chips' }, (p2.direitos || []).length ? p2.direitos.map((d) => h('span', { class: 'chip' }, DIREITOS[d] || d)) : h('span', { class: 'mudo' }, '—'))),
          p2.preco != null && h('div', { class: 'prod-preco' }, preco(p2.preco)))); };
        const editar = () => { el.classList.add('editando'); poe(limpa(el), h('div', { class: 'cat-edita' }, h('h3', null, p2.nome), formulario(camposProd(p2), valores(p2), async (v) => {
          const m2 = montar(v); if (!m2.direitos.length) return toast('Marque ao menos um serviço.', true);
          await q(sb.from('produtos').update(m2).eq('id', p2.id)); Object.assign(p2, m2); toast('Salvo.'); ver();
        }, 'Salvar', h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar')))); };
        ver(); return el;
      })), !lista.some((p2) => p2.tipo === tipo) && vazio('Nenhum.'))));
}

// ---- Admin: parceiros externos do atleta (na aba Equipe)
async function secaoParceirosAtleta(a, corpo) {
  const [vinc, parceiros, atualizacoes] = await Promise.all([
    q(sb.from('parceiros_atleta').select('*,perfis(nome,organizacao,area)').eq('atleta_id', a.id).order('criado_em')),
    q(sb.from('perfis').select('id,nome,organizacao,area').eq('papel', 'parceiro').eq('ativo', true).order('nome')),
    q(sb.from('atualizacoes_parceiro').select('*').eq('atleta_id', a.id).order('criado_em', { ascending: false }).limit(20)),
  ]);
  const card = h('div', { class: 'card' }, h('h2', null, 'Parceiros externos'),
    h('p', { class: 'mudo' }, 'Acesso restrito: o parceiro vê só o resumo abaixo e as próximas provas do atleta. Ele não vê relatórios, check-ins, documentos nem o planejamento. Ele envia atualizações, que só você lê.'));
  for (const v of vinc) {
    poe(card, h('div', { style: 'border-top:1px solid var(--linha);padding-top:.75rem;margin-top:.75rem' },
      h('div', { class: 'linha entre' }, h('div', { class: 'linha' }, v.perfis?.area && chipArea(v.perfis.area), h('strong', null, v.perfis?.nome || '—'), v.perfis?.organizacao && h('span', { class: 'mudo' }, v.perfis.organizacao), !v.ativo && h('span', { class: 'chip' }, 'desativado')),
        h('button', { class: 'leve mini', onclick: async () => { await q(sb.from('parceiros_atleta').update({ ativo: !v.ativo }).eq('id', v.id)); adminEquipeAtleta(a, corpo); } }, v.ativo ? 'Desativar acesso' : 'Reativar')),
      formulario([{ k: 'resumo', label: 'Resumo que o parceiro vê', tipo: 'textarea', linhas: 4, ph: 'Objetivo, fase atual, provas-alvo, o que você precisa que ele observe.' }], v, async (val) => {
        if (!(await liberaTexto('o parceiro externo', val.resumo))) return;
        await q(sb.from('parceiros_atleta').update({ resumo: val.resumo || '' }).eq('id', v.id)); toast('Resumo salvo.');
      }, 'Salvar resumo')));
  }
  const disponiveis = parceiros.filter((p) => !vinc.some((v) => v.parceiro_id === p.id));
  if (disponiveis.length) poe(card, h('div', { style: 'border-top:1px solid var(--linha);padding-top:.75rem;margin-top:.75rem' },
    formulario([{ k: 'parceiro_id', label: 'Dar acesso a um parceiro', tipo: 'select', req: true, opcoes: disponiveis.map((p) => [p.id, p.nome + (p.organizacao ? ` (${p.organizacao})` : '')]) }], {}, async (v) => {
      await q(sb.from('parceiros_atleta').insert({ atleta_id: a.id, parceiro_id: v.parceiro_id })); toast('Parceiro vinculado. Escreva o resumo.'); adminEquipeAtleta(a, corpo);
    }, 'Vincular parceiro')));
  else if (!vinc.length) poe(card, vazio('Nenhum parceiro externo cadastrado. Convide em Equipe, com o papel "Parceiro externo".'));
  if (atualizacoes.length) poe(card, h('h3', { style: 'margin-top:1rem' }, 'Atualizações recebidas'), atualizacoes.map((u) => cartaoAtualizacao(u, true, () => adminEquipeAtleta(a, corpo))));
  poe(corpo, card);
}

function cartaoAtualizacao(u, admin, aoMudar) {
  return h('div', { style: 'padding:.6rem 0;border-bottom:1px solid var(--linha)' },
    h('div', { class: 'linha entre' },
      h('div', { class: 'linha' }, h('strong', null, u.parceiro_nome || 'Parceiro'), u.atletas?.nome && h('span', null, '· ' + u.atletas.nome), h('span', { class: 'mudo' }, fmtDataHora(u.criado_em)), admin && !u.lido_em && h('span', { class: 'chip novo' }, 'novo')),
      h('div', { class: 'linha' },
        (u.caminho || u.link) && h('button', { class: 'sec mini', onclick: () => abrirArquivo(u) }, 'Abrir anexo'),
        admin && !u.lido_em && h('button', { class: 'leve mini', onclick: async () => { await q(sb.from('atualizacoes_parceiro').update({ lido_em: new Date().toISOString() }).eq('id', u.id)); aoMudar(); } }, 'Marcar como lido'))),
    h('div', { class: 'pre', style: 'margin-top:.3rem' }, u.texto));
}

async function abrirArquivo(x) {
  if (x.link) { const u = seguroHttps(x.link); if (u) window.open(u, '_blank', 'noopener'); return; }
  const { data, error } = await sb.storage.from('documentos').createSignedUrl(x.caminho, 120);
  if (error) return toast(traduzErro(error.message), true);
  window.open(data.signedUrl, '_blank', 'noopener');
}

async function enviarArquivo(pasta, file) {
  if (file.size > 20 * 1024 * 1024) { toast('Arquivo maior que 20 MB.', true); return null; }
  const nome = file.name.normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(-80);
  const caminho = `${pasta}/${crypto.randomUUID()}-${nome}`;
  const { error } = await sb.storage.from('documentos').upload(caminho, file, { upsert: false, contentType: file.type || undefined });
  if (error) { toast('Falha no envio: ' + traduzErro(error.message), true); return null; }
  return caminho;
}

// ---- Parceiro externo
// Parceiro externo: a mesma lógica do fisio e do nutri da equipe. Lista de atletas no início; cada atleta abre a página dele.
async function rotasParceiro() {
  const [lista, minhas] = await Promise.all([
    q(sb.rpc('parceiro_painel')),
    q(sb.from('atualizacoes_parceiro').select('*,atletas(nome)').order('criado_em', { ascending: false }).limit(60)),
  ]);
  const [r0, id] = rota();
  const diasAte = (d) => Math.round((new Date(d + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5);
  const diasDesde = (d) => Math.max(0, Math.round((new Date(hoje() + 'T12:00:00') - new Date(String(d).slice(0, 10) + 'T12:00:00')) / 864e5));
  const emDias = (n) => (n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`);
  const provasDe = (x) => (x.provas || []).slice().sort((p1, p2) => (p1.data < p2.data ? -1 : 1));
  const listaProvas = (provas, comNome) => provas.length ? h('div', { class: 'lista' }, provas.slice(0, 6).map((pv) => { const [d, m] = diaMes(pv.data);
    return h('div', { class: 'item prox' }, h('span', { class: 'data' }, h('b', null, d), m),
      h('div', { class: 'item-txt' }, h('strong', null, pv.nome), h('div', { class: 'mudo' }, [comNome && (lista.find((y) => y.atleta_id === pv.atleta_id)?.nome || '').split(' ')[0], pv.distancia_km && `${String(pv.distancia_km).replace('.', ',')} km`, funcaoDe(pv) && FUNCOES[funcaoDe(pv)].toLowerCase(), !comNome && emDias(diasAte(pv.data))].filter(Boolean).join(' · '))),
      logoProva(pv.nome, 40)); })) : vazio('Nenhuma prova marcada.');

  const x = r0 === 'a' && id && lista.find((y) => y.atleta_id === id);
  if (x) {
    // página do atleta: o que a Daiane pede, envio e o que já foi enviado
    const arquivo = h('input', { type: 'file' });
    const f = formulario([
      { k: 'texto', label: 'Atualização', tipo: 'textarea', linhas: 4, req: true, ph: 'O que mudou no seu acompanhamento: avaliação, conduta, plano, observações.' },
      { k: 'link', label: 'Ou link (https://…)', tipo: 'url' },
    ], {}, async (v) => {
      if (v.link && !seguroHttps(v.link)) return toast('O link precisa começar com https://', true);
      let caminho = null;
      if (arquivo.files[0]) { caminho = await enviarArquivo(`parceiro/${x.atleta_id}`, arquivo.files[0]); if (!caminho) return; }
      const { error } = await sb.from('atualizacoes_parceiro').insert({ atleta_id: x.atleta_id, texto: v.texto, caminho, link: caminho ? null : v.link });
      if (error) { if (caminho) await sb.storage.from('documentos').remove([caminho]); return toast(traduzErro(error.message), true); }
      toast('Enviado para a Aprumo. Obrigado.'); rotasParceiro();
    }, 'Enviar atualização');
    f.querySelector('.campos').prepend(h('div', { class: 'cheio' }, h('label', null, 'Anexo (até 20 MB)'), arquivo));
    const enviadas = minhas.filter((u) => u.atleta_id === x.atleta_id);
    poe(limpa($app),
      h('nav', { class: 'crumbs' }, h('a', { href: '#/', class: 'acao' }, 'Meus atletas'), h('span', null, '/'), h('span', null, x.nome)),
      h('div', { class: 'parc-topo' }, h('span', { class: 'avatar g44' }, iniciais(x.nome)), h('div', null, h('h1', { style: 'margin:0' }, x.nome),
        h('div', { class: 'mudo' }, enviadas.length ? `Sua última atualização: ${((n) => n === 0 ? 'hoje' : `há ${n} dia${n === 1 ? '' : 's'}`)(diasDesde(enviadas[0].criado_em))}` : 'Nenhuma atualização sua ainda'))),
      h('div', { class: 'colunas' },
        h('section', null,
          h('h3', { class: 'parc-sub' }, 'O que a Daiane pede'),
          x.resumo ? h('div', { class: 'briefing-box pre' }, x.resumo) : vazio('A Daiane ainda não escreveu o resumo deste atleta.'),
          h('h3', { class: 'parc-sub' }, 'Enviar atualização'), f,
          enviadas.length > 0 && [h('h3', { class: 'parc-sub' }, 'Suas atualizações'), h('div', { class: 'parc-enviadas' }, enviadas.map((u) => cartaoAtualizacao(u, false)))]),
        h('aside', null, h('h3', { class: 'parc-sub' }, 'Próximas provas'), listaProvas(provasDe(x), false))));
    return;
  }

  // início: números, lista de atletas e as provas de todos
  const todas = lista.flatMap((y) => (y.provas || []).map((pv) => ({ ...pv, atleta_id: pv.atleta_id || y.atleta_id }))).sort((p1, p2) => (p1.data < p2.data ? -1 : 1));
  const info = lista.map((y) => { const ult = minhas.find((u) => u.atleta_id === y.atleta_id); return { y, ult, dias: ult ? diasDesde(ult.criado_em) : null, prox: provasDe(y)[0] }; });
  const tile = (rot, n, alerta) => h('div', { class: 'tile' }, h('div', { class: 'tile-rot' }, rot), h('div', { class: 'tile-num' }, String(n), alerta && n > 0 && h('i', { class: 'ponto' })));
  poe(limpa($app),
    h('div', { class: 'cabeca' }, h('div', null, h('div', { class: 'mudo eyebrow' }, dataLonga()), h('h1', null, `${saudacao()}, ${(S.perfil?.nome || '').split(' ')[0]}`))),
    lista.length ? [
      h('div', { class: 'tiles' }, tile('Meus atletas', lista.length), tile('Sem atualização recente', info.filter((i) => !i.ult || i.dias > 30).length, true), tile('Atualizações enviadas', minhas.length), tile('Provas em 30 dias', todas.filter((pv) => diasAte(pv.data) <= 30).length)),
      h('p', { class: 'nota' }, 'Atletas que você acompanha junto com a Aprumo. O que você envia chega direto para a Daiane. Atualização recente: nos últimos 30 dias.'),
      h('div', { class: 'colunas' },
        h('section', null, h('h2', null, 'Meus atletas'), h('div', { class: 'lista' }, info.map(({ y, ult, dias, prox }) => h('a', { class: 'item prof-atleta', href: `#/a/${y.atleta_id}` },
          h('span', { class: 'avatar g36' }, iniciais(y.nome)),
          h('div', { class: 'item-txt' }, h('strong', null, y.nome),
            h('div', { class: 'prof-sinais' }, ult ? h('span', { class: 'mudo' + (dias > 30 ? ' prof-atrasado' : '') }, `Sua última atualização: ${dias === 0 ? 'hoje' : `há ${dias} dia${dias === 1 ? '' : 's'}`}`)
              : h('span', { class: 'ponto-txt', style: 'color:var(--dourado)' }, h('i', { class: 'ponto', style: 'background:var(--dourado)' }), 'Nenhuma atualização sua ainda'))),
          prox && h('div', { class: 'prof-prova' }, logoProva(prox.nome, 36), h('div', null, h('strong', null, prox.nome), h('div', { class: 'mudo' }, emDias(diasAte(prox.data))))),
          h('span', { class: 'botao sec mini prof-rel' }, icone('plus', 16), h('span', { class: 'rot' }, 'Atualização')))))),
        h('aside', null, h('h2', null, 'Próximas provas'), listaProvas(todas, true))),
    ] : vazio('Quando a Daiane compartilhar um atleta com você, ele aparece aqui.', { icone: 'users', titulo: 'Nenhum atleta ainda' }));
  contaNumeros();
}

// ---- Coletivos (admin e condutor)
async function telaColetivos() {
  const admin = S.perfil.papel === 'admin';
  const eventos = await q(sb.from('eventos').select('*').order('data', { ascending: false }));
  let condutores = [];
  if (admin) condutores = await q(sb.from('perfis').select('id,nome,papel,area,areas,organizacao').eq('ativo', true).in('papel', ['admin', 'profissional']).order('nome'));
  const opcoesCondutor = condutores.filter((p2) => p2.papel === 'admin' || areasDe(p2).includes('treino')).map((p2) => [p2.id, p2.nome + (p2.organizacao ? ` (${p2.organizacao})` : '')]);
  const novo = admin && h('div', { class: 'card novo-rel', style: 'display:none' }, h('h2', null, 'Novo treino coletivo'),
    formulario(camposEvento(opcoesCondutor), { publicado: true, condutor_id: S.perfil.id, ...(S.prefillEvento || {}) }, async (v) => {
      if (v.vagas != null && v.vagas < 1) return toast('Vagas precisa ser 1 ou mais.', true);
      const ev = await q(sb.from('eventos').insert(v).select().single()); toast('Coletivo criado.'); location.hash = `#/ev/${ev.id}`;
    }, 'Criar coletivo', h('button', { type: 'button', class: 'leve', onclick: () => { novo.style.display = 'none'; } }, 'Cancelar')));
  if (admin && S.prefillEvento) { novo.style.display = 'block'; S.prefillEvento = null; }
  const futuros = eventos.filter((e) => e.data >= hoje()).reverse();
  const passados = eventos.filter((e) => e.data < hoje());
  // inscritos por coletivo (para mostrar quem vai)
  const contagem = {};
  await Promise.all(eventos.slice(0, 20).map(async (e) => { const { data } = await sb.rpc('lista_inscritos', { p_evento: e.id }); contagem[e.id] = (data || []).filter((x) => x.status === 'confirmado'); }));
  const quem = (e) => { const c = contagem[e.id] || []; return h('div', { class: 'col-quem' },
    c.length ? h('span', { class: 'pilha' }, c.slice(0, 4).map((x) => h('span', { class: 'avatar', title: x.nome }, iniciais(x.nome)))) : null,
    h('span', { class: 'mudo' }, e.data < hoje() ? `${c.filter((x) => x.presente === true).length || c.length} foram` : e.vagas ? `${c.length} de ${e.vagas} vagas` : `${c.length} confirmado${c.length === 1 ? '' : 's'}`)); };
  const diasAte = (d) => Math.round((new Date(d + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5);
  const quando = (e) => { const n = diasAte(e.data); return n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : n > 1 ? `Em ${n} dias` : null; };
  const destaque = futuros[0];
  const linha = (e) => { const [d, m] = diaMes(e.data); return h('a', { class: 'item col-linha', href: `#/ev/${e.id}` },
    h('span', { class: 'data-quadro' }, h('b', null, d), m),
    h('div', { class: 'item-txt' }, h('strong', null, e.titulo, !e.publicado && h('span', { class: 'rascunho' }, 'Rascunho')),
      h('div', { class: 'mudo' }, [e.hora && e.hora.slice(0, 5), e.local].filter(Boolean).join(' · ')),
      (e.tema || kmAlt(e)) && h('div', { class: 'col-extra' }, [e.tema, kmAlt(e)].filter(Boolean).join(' · '))),
    quem(e),
    h('span', { class: 'seta-item' }, icone('chevron-right', 18))); };
  poe(limpa($app),
    h('div', { class: 'cabeca' },
      h('div', null, h('div', { class: 'mudo eyebrow' }, `${futuros.length} marcado${futuros.length === 1 ? '' : 's'} · ${passados.length} realizado${passados.length === 1 ? '' : 's'}`), h('h1', null, admin ? 'Treinos coletivos' : 'Coletivos que você conduz')),
      admin && h('button', { class: 'criar', 'aria-label': 'Novo coletivo', onclick: () => { novo.style.display = 'block'; } }, icone('plus', 16), h('span', { class: 'rot' }, 'Novo coletivo'))),
    novo,
    destaque && (() => { const [d, m] = diaMes(destaque.data); return h('a', { class: 'col-destaque', href: `#/ev/${destaque.id}` },
      h('span', { class: 'data-quadro grande' }, h('b', null, d), m),
      h('div', { class: 'item-txt' },
        h('div', { class: 'eyebrow-terra' }, ['Próximo coletivo', quando(destaque)].filter(Boolean).join(' · ')),
        h('h2', null, destaque.titulo),
        h('div', { class: 'mudo' }, [new Date(destaque.data + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long' }), destaque.hora && destaque.hora.slice(0, 5), destaque.local].filter(Boolean).join(' · ')),
        (destaque.tema || kmAlt(destaque)) && h('div', { class: 'col-extra' }, [destaque.tema, kmAlt(destaque)].filter(Boolean).join(' · '))),
      quem(destaque),
      h('span', { class: 'seta-item' }, icone('chevron-right', 18))); })(),
    futuros.length > 1 && h('section', { class: 'bloco' }, h('h2', null, 'Depois'), h('div', { class: 'lista' }, futuros.slice(1).map(linha))),
    !futuros.length && h('section', { class: 'bloco' }, vazio('Nenhum coletivo marcado.', { icone: 'users', titulo: 'Sem coletivos' })),
    passados.length > 0 && h('section', { class: 'bloco passados' }, h('h2', null, 'Realizados'), h('div', { class: 'lista' }, passados.map(linha))));
}

const kmAlt = (e) => [e.distancia_km && `${String(e.distancia_km).replace('.', ',')} km`, e.altimetria_m != null && e.altimetria_m !== '' && `${e.altimetria_m} m D+`].filter(Boolean).join(' · ');
function camposEvento(opcoesCondutor) {
  return [
    { k: 'titulo', label: 'Título', req: true, ph: 'In-trail Floresta da Tijuca' },
    { k: 'tema', label: 'Tema', ph: 'Técnica de descida' },
    { k: 'data', label: 'Data', tipo: 'date', req: true },
    { k: 'hora', label: 'Hora', tipo: 'time' },
    { k: 'local', label: 'Local / ponto de encontro' },
    { k: 'distancia_km', label: 'Quilometragem (opcional)', tipo: 'number', ph: 'Ex.: 12' },
    { k: 'altimetria_m', label: 'Altimetria em m D+ (opcional)', tipo: 'number', ph: 'Ex.: 650' },
    { k: 'vagas', label: 'Vagas (vazio = sem limite)', tipo: 'number' },
    { k: 'condutor_id', label: 'Quem conduz (com login)', tipo: 'select', opcoes: opcoesCondutor },
    { k: 'condutor_nome', label: 'Ou condutor sem login', ph: 'Nome e assessoria' },
    { k: 'descricao', label: 'Descrição (o que levar, nível, duração)', tipo: 'textarea', linhas: 3 },
    { k: 'publicado', label: 'Publicado para os atletas', tipo: 'check', padrao: true },
  ];
}

async function telaEvento(id) {
  const admin = S.perfil.papel === 'admin';
  const e = await q(sb.from('eventos').select('*').eq('id', id).maybeSingle());
  if (!e) { poe(limpa($app), vazio('Coletivo não encontrado.')); return; }
  const [{ data: inscritos }, { data: restantes }] = await Promise.all([sb.rpc('lista_inscritos', { p_evento: id }), sb.rpc('vagas_restantes', { p_evento: id })]);
  const lista = inscritos || [];
  const confirmados = lista.filter((i) => i.status === 'confirmado');
  let condutor = e.condutor_nome || '';
  if (e.condutor_id && admin) { const c = await q(sb.from('perfis').select('nome,organizacao').eq('id', e.condutor_id).maybeSingle()); condutor = c?.nome ? c.nome + (c.organizacao ? ` · ${c.organizacao}` : '') : condutor; }
  const passou = e.data < hoje();
  const corpo = h('div', { class: 'entra-filhos' });
  const fato = (rot, val, sub) => h('div', { class: 'tile' }, h('div', { class: 'tile-rot' }, rot), h('div', { class: 'fato-val' }, val || '—'), sub && h('div', { class: 'mudo', style: 'font-size:12px;margin-top:4px' }, sub));
  const ver = () => poe(limpa(corpo),
    h('div', { class: 'tiles' },
      fato('Quando', `${new Date(e.data + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')}${e.hora ? ' · ' + e.hora.slice(0, 5) : ''}`, new Date(e.data + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long' })),
      fato('Onde', e.local),
      fato('Percurso', kmAlt(e) || null, kmAlt(e) ? `Percurso: ${kmAlt(e)}` : 'sem distância definida'),
      fato('Vagas', e.vagas ? `${confirmados.length} de ${e.vagas}` : `${confirmados.length}`, e.vagas ? `${restantes ?? 0} livres` : 'sem limite')),
    h('div', { class: 'colunas', style: 'margin-top:40px' },
      h('section', null,
        h('div', { class: 'linha entre bloco-tit' }, h('h2', null, passou ? 'Presença' : 'Inscritos'), h('span', { class: 'mudo', style: 'font-size:13px' }, `${confirmados.length} confirmado${confirmados.length === 1 ? '' : 's'}`)),
        lista.length ? h('div', { class: 'lista' }, lista.map((i) => h('div', { class: 'item' + (i.status !== 'confirmado' ? ' inativo' : '') },
          h('span', { class: 'avatar g36' }, iniciais(i.nome)),
          h('div', { class: 'item-txt' }, h('strong', null, i.nome), h('div', { class: 'mudo' }, i.status === 'confirmado' ? 'Confirmado' : 'Cancelou'),
            i.instrucao && h('div', { class: 'pre', style: 'font-size:13px;margin-top:4px;color:var(--texto-2)' }, i.instrucao)),
          i.status === 'confirmado' && indicador(h('div', { class: 'abas seg mini-seg' },
            [[true, 'Veio'], [false, 'Faltou']].map(([val, rot]) => h('button', { type: 'button', class: i.presente === val ? 'ativo' : '', onclick: async () => {
              await q(sb.from('inscricoes').update({ presente: val }).eq('evento_id', e.id).eq('atleta_id', i.atleta_id)); i.presente = val;
            } }, rot))), 'presenca:' + i.atleta_id)))) : vazio('Ninguém inscrito ainda.')),
      h('aside', null,
        h('section', { class: 'bloco' }, h('h2', null, 'Conduz'), condutor ? h('div', { class: 'quem-linha' }, h('span', { class: 'avatar g36' }, iniciais(condutor)), h('span', null, condutor)) : h('div', { class: 'mudo' }, 'A definir')),
        e.tema && h('section', { class: 'bloco' }, h('h2', null, 'Tema'), h('div', null, e.tema)),
        e.descricao && h('section', { class: 'bloco' }, h('h2', null, 'O que levar'), h('div', { class: 'pre', style: 'font-size:14px' }, e.descricao)))));
  const editar = async () => {
    const cond = await q(sb.from('perfis').select('id,nome,papel,area,areas,organizacao').eq('ativo', true).in('papel', ['admin', 'profissional']).order('nome'));
    const ops = cond.filter((p2) => p2.papel === 'admin' || areasDe(p2).includes('treino')).map((p2) => [p2.id, p2.nome + (p2.organizacao ? ` (${p2.organizacao})` : '')]);
    poe(limpa(corpo), h('div', { class: 'cat-edita' }, h('h2', null, 'Editar coletivo'), formulario(camposEvento(ops), e, async (v) => {
      await q(sb.from('eventos').update(v).eq('id', e.id)); toast('Salvo.'); telaEvento(id);
    }, 'Salvar', h('span', { class: 'linha' }, h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar'),
      h('button', { type: 'button', class: 'perigo', onclick: async () => { if (!await confirma('Apagar este coletivo e as inscrições?')) return; await q(sb.from('eventos').delete().eq('id', e.id)); location.hash = '#/coletivos'; } }, 'Apagar')))));
  };
  const [d, m] = diaMes(e.data);
  poe(limpa($app),
    h('nav', { class: 'crumbs' }, h('a', { href: '#/coletivos', class: 'acao' }, 'Coletivos'), h('span', null, '/'), h('span', { class: 'crumb-atual' }, e.titulo),
      admin && h('a', { href: '#', class: 'botao leve mini so-celular crumb-editar', onclick: (ev2) => { ev2.preventDefault(); editar(); } }, 'Editar')),
    h('div', { class: 'cabeca ficha-cab' },
      h('div', { class: 'linha', style: 'gap:20px;flex-wrap:nowrap;align-items:center' }, h('span', { class: 'data-quadro grande' }, h('b', null, d), m), h('h1', null, e.titulo)),
      admin && h('a', { href: '#', class: 'botao leve so-desktop', onclick: (ev2) => { ev2.preventDefault(); editar(); } }, 'Editar coletivo')),
    h('div', { class: 'status-linha mudo' }, h('i', { class: 'ponto', style: `background:${passou ? 'var(--cinza)' : e.publicado ? 'var(--verde)' : 'var(--dourado)'}` }),
      [passou ? 'Realizado' : e.publicado ? 'Publicado para os atletas' : 'Rascunho', 'Treino coletivo'].join(' · ')),
    corpo);
  ver();
}

// ---- Atleta: coletivos e vitrine
async function atletaColetivos(a, corpo) {
  const [eventos, minhas, { data: dir }, produtos] = await Promise.all([
    q(sb.from('eventos').select('*').gte('data', hoje()).order('data')),
    q(sb.from('inscricoes').select('*').eq('atleta_id', a.id)),
    sb.rpc('direitos', { p_atleta: a.id }),
    q(sb.from('produtos').select('nome,tipo,direitos').eq('ativo', true).order('ordem')),
  ]);
  const temDireito = (dir || []).includes('coletivo');
  const vagas = Object.fromEntries(await Promise.all(eventos.map(async (e) => [e.id, (await sb.rpc('vagas_restantes', { p_evento: e.id })).data])));
  poe(limpa(corpo),
    !temDireito && h('div', { class: 'card briefing-box' }, h('strong', null, 'Treinos coletivos não fazem parte do seu plano atual.'),
      h('p', { style: 'margin:.4rem 0' }, 'Estão disponíveis em: ', produtos.filter((p) => p.direitos.includes('coletivo')).map((p) => p.nome).join(', ') || 'consulte a Aprumo', '.'),
      null),
    eventos.length ? eventos.map((e) => {
      const minha = minhas.find((i) => i.evento_id === e.id);
      const confirmado = minha?.status === 'confirmado';
      const lotado = e.vagas && (vagas[e.id] ?? 1) <= 0 && !confirmado;
      return h('div', { class: 'card' }, h('div', { class: 'linha entre' },
        h('div', null, h('strong', null, e.titulo), h('div', { class: 'mudo' }, [fmtData(e.data), e.hora?.slice(0, 5), e.local].filter(Boolean).join(' · ')),
          e.tema && h('div', null, e.tema), kmAlt(e) && h('div', { class: 'mudo' }, kmAlt(e)), e.vagas && h('div', { class: 'mudo', style: 'font-size:.85rem' }, `${Math.max(vagas[e.id] ?? 0, 0)} vagas livres`)),
        temDireito && (confirmado
          ? h('div', { class: 'linha' }, h('span', { class: 'chip fisio chip-vai' }, 'Você vai'), h('button', { class: 'leve mini', onclick: async () => { await q(sb.from('inscricoes').update({ status: 'cancelado' }).eq('evento_id', e.id).eq('atleta_id', a.id)); atletaColetivos(a, corpo); } }, 'Cancelar'))
          : h('button', { disabled: lotado, onclick: async () => {
              if (minha) await q(sb.from('inscricoes').update({ status: 'confirmado' }).eq('evento_id', e.id).eq('atleta_id', a.id));
              else await q(sb.from('inscricoes').insert({ evento_id: e.id, atleta_id: a.id }));
              toast('Presença confirmada.'); atletaColetivos(a, corpo);
            } }, lotado ? 'Lotado' : 'Confirmar presença'))),
        e.descricao && h('p', { class: 'pre mudo', style: 'margin:.5rem 0 0' }, e.descricao));
    }) : vazio('Nenhum coletivo marcado por enquanto.', { icone: 'users', titulo: 'Sem coletivos por enquanto' }));
}

async function cartaoServicos(a) {
  const [{ data: dir }, produtos] = await Promise.all([sb.rpc('direitos', { p_atleta: a.id }), q(sb.from('produtos').select('nome,tipo,direitos,descricao').eq('ativo', true).order('ordem'))]);
  const tem = dir || [];
  const falta = Object.keys(DIREITOS).filter((d) => !tem.includes(d) && produtos.some((p2) => p2.direitos.includes(d)));
  return h('section', { class: 'bloco' }, h('h2', null, 'Seus serviços'),
    tem.length ? h('div', { style: 'font-size:14px' }, Object.keys(DIREITOS).filter((d) => tem.includes(d)).map((d) => DIREITOS[d]).join(' · ')) : vazio('Nenhum serviço ativo no momento.'),
    falta.length > 0 && h('div', { style: 'margin-top:24px' }, h('h3', null, 'Disponível para você'),
      h('div', { class: 'lista' }, falta.map((d) => {
        const onde = produtos.filter((p2) => p2.direitos.includes(d));
        const avulso = onde.find((p2) => p2.tipo === 'avulso');
        return h('div', { class: 'item' }, h('div', { class: 'item-txt' }, h('strong', null, DIREITOS[d]), h('div', { class: 'mudo' }, avulso ? `Avulso: ${avulso.nome}` : `Nos pacotes: ${onde.map((p2) => p2.nome).join(', ')}`)));
      }))));
}


// ---- Roteiro do atleta (o trabalho da Daiane, em ordem)
async function roteiroAtleta(a) {
  const conta = async (t, extra = (x) => x) => { const { data } = await extra(sb.from(t).select('*').eq('atleta_id', a.id)).limit(1); return (data || []).length > 0; };
  const [serv, equipe, perfil, brief, plano, provas, rel, quest, { data: dir }] = await Promise.all([
    conta('atleta_produtos'), conta('vinculos', (x) => x.eq('ativo', true)), conta('diagnosticos'), conta('briefings'),
    conta('planos'), conta('provas'), conta('relatorios', (x) => x.in('area', AREAS_DAIANE)),
    sb.from('questionario_respostas').select('questionario,concluido_em').eq('atleta_id', a.id).then(({ data }) => (data || []).filter((r) => r.concluido_em).length >= 2),
    sb.rpc('direitos', { p_atleta: a.id }),
  ]);
  const tem = (x) => (dir || []).includes(x);
  const passos = [
    ['ficha', 'Cadastro e ficha', !!(a.nascimento && (a.objetivo || a.provas_alvo || a.historico))],
    ['perfil', 'Questionários', quest],
    ['perfil', 'Entrevista de perfil', !!a.entrevista_em],
    ['servicos', 'Serviços contratados', serv],
    ['perfil', 'Perfil (Eneagrama)', perfil],
    ['briefings', 'Perfil e direcionamento da equipe', brief],
    AREAS_EQUIPE.some(tem) && ['equipe', 'Equipe vinculada', equipe],
    ['plano', 'Planejamento', plano],
    ['provas', 'Provas e estratégia', provas],
    tem('mentoria') && ['relatorios', 'Pilar Mental e acompanhamento', rel],
  ].filter(Boolean);
  const feitos = passos.filter((x) => x[2]).length;
  const faltam = passos.filter((x) => !x[2]);
  const nomes = faltam.map((x) => x[1].toLowerCase());
  const txtFalta = nomes.length <= 2 ? nomes.join(' e ') : `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}`;
  return h('section', { class: 'bloco roteiro nao-imprime' },
    h('h2', null, `Roteiro ${String(feitos).padStart(2, '0')} de ${String(passos.length).padStart(2, '0')}`),
    h('span', { class: 'seg largo' }, passos.map((x) => h('i', { class: x[2] ? 'on verde' : '', title: x[1] }))),
    faltam.length ? h('div', { class: 'mudo', style: 'font-size:13px;margin-top:12px' }, 'Falta: ', txtFalta) : h('div', { class: 'mudo', style: 'font-size:13px;margin-top:12px' }, 'Roteiro completo.'),
    faltam.length > 0 && h('a', { class: 'botao leve mini', style: 'margin-top:12px', href: `#/a/${a.id}/${faltam[0][0]}` }, `Ir para ${faltam[0][1].toLowerCase()}`),
    !a.entrevista_em && h('div', { style: 'margin-top:16px' }, h('button', { class: 'sec mini', onclick: async () => { await q(sb.from('atletas').update({ entrevista_em: hoje() }).eq('id', a.id)); toast('Entrevista registrada.'); render(); } }, 'Marcar entrevista realizada')));
}


// ---- Convite (texto pronto para WhatsApp ou e-mail)
function mostrarConvite(a, onde) {
  const primeiro = (a.nome || '').split(' ')[0];
  const texto = `Oi${primeiro && !a.nome.includes('@') ? ', ' + primeiro : ''}! Seu acesso à Aprumo Endurance está liberado.\n\n1. Entre em https://app.aprumoendurance.com.br\n2. Digite o e-mail ${a.email} e clique no link que chegar na sua caixa de entrada (o e-mail vem em inglês: "Confirm your signup" ou "Magic Link").\n3. Preencha o seu cadastro. Leva uns 10 minutos.\n\nQualquer dúvida, me chama aqui.`;
  const caixa = h('textarea', { rows: 9, readonly: true, value: texto });
  const tel = (a.telefone || '').replace(/\D/g, '');
  const bloco = h('div', { class: 'briefing-box', style: 'margin-top:.75rem' }, h('strong', null, 'Convite pronto'), caixa,
    h('div', { class: 'acoes' },
      h('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(texto); toast('Convite copiado.'); } catch { caixa.select(); toast('Selecione e copie o texto.'); } } }, 'Copiar convite'),
      tel && h('a', { class: 'botao sec', style: 'background:#fff;color:var(--terra);border:1px solid var(--terra)', href: `https://wa.me/${tel.length <= 11 ? '55' + tel : tel}?text=${encodeURIComponent(texto)}`, target: '_blank', rel: 'noopener' }, 'Enviar pelo WhatsApp'),
      h('a', { class: 'botao leve', style: 'background:transparent;color:var(--cinza);border:1px solid var(--linha)', href: `#/a/${a.id}/ficha` }, 'Abrir ficha')));
  onde.querySelector('.briefing-box')?.remove();
  poe(onde, bloco);
}

// ---- Atleta: primeiro cadastro (preenchido por ele)
function atletaCadastro(a) {
  const campos = [
    { k: 'nome', label: 'Nome completo', req: true },
    { k: 'telefone', label: 'WhatsApp', req: true },
    { k: 'nascimento', label: 'Data de nascimento', tipo: 'date', req: true },
    { k: 'sexo', label: 'Sexo', tipo: 'select', req: true, opcoes: [['F', 'Feminino'], ['M', 'Masculino']] },
    { k: 'cidade', label: 'Cidade onde mora' },
    { k: 'modalidade', label: 'Modalidade', tipo: 'select', req: true, opcoes: opcoes(MODALIDADES) },
    { k: 'inicio_corrida', label: 'Quando começou a correr (mês e ano)', tipo: 'month', req: true },
    { k: 'provas_alvo', label: 'Próximas provas (nome e data)', tipo: 'textarea', linhas: 2, ph: 'Ex.: Paraty 53k — setembro/2027' },
    { k: 'treinador_nome', label: 'Treinador atual', ajuda: 'Se você não tem treinador, deixe em branco.' },
    { k: 'treinador_assessoria', label: 'Assessoria', ajuda: 'Se não treina com assessoria, deixe em branco.' },
    { k: 'saude', label: 'Lesões ou condições de saúde que devemos saber', tipo: 'textarea', linhas: 2 },
    { k: 'relato_livre', label: 'Tem algo que você gostaria de nos contar ou adiantar sobre você?', tipo: 'textarea', linhas: 3, ph: 'Espaço livre. Conte o que achar relevante.' },
    { k: 'como_conheceu', label: 'Como conheceu a Aprumo?' },
  ];
  const ini = { ...a, inicio_corrida: a.inicio_corrida ? a.inicio_corrida.slice(0, 7) : '' };
  if (a.nome?.includes('@') || a.nome === a.email?.split('@')[0]) ini.nome = '';
  const em = editorMarcas(a.marcas);
  const f = formulario(campos, ini, async (v) => {
    const rm = em.ler(); if (rm.erro) return toast(rm.erro, true);
    v.marcas = rm.valor;
    v.categoria = categoriaCBAT(v.nascimento, v.sexo)?.cat || null;
    if (v.inicio_corrida) v.inicio_corrida = v.inicio_corrida.slice(0, 7) + '-01';
    await q(sb.from('atletas').update({ ...v, status: 'em_analise' }).eq('id', a.id));
    Object.assign(a, v, { status: 'em_analise' });
    toast('Cadastro enviado.'); render();
  }, 'Enviar cadastro');
  f.querySelector('.acoes').before(em.el);
  anexaSeletorProvas(f);
  poe(limpa($app), h('div', { class: 'onb onb-largo' },
    passosOnb(2),
    h('h1', null, 'Seu cadastro na Aprumo'),
    h('p', { class: 'onb-sub' }, 'Leva uns 3 minutos. O restante a gente conversa na sua entrevista de perfil. Só a Daiane e a sua equipe têm acesso.'),
    f, pularDev(async () => { await q(sb.from('atletas').update({ status: 'em_analise' }).eq('id', a.id)); a.status = 'em_analise'; })));
}


// ---- Envia o link de acesso por e-mail (usa o e-mail de login do Supabase)
async function enviarAcessoPorEmail(email, botao) {
  if (botao) botao.disabled = true;
  try {
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: 'https://app.aprumoendurance.com.br/', shouldCreateUser: true } });
    if (error) return toast(traduzErro(error.message), true);
    toast(`Link de acesso enviado para ${email}.`);
    if (botao) botao.textContent = 'E-mail enviado';
  } finally { if (botao) setTimeout(() => (botao.disabled = false), 4000); }
}

// ---- Calendário: todas as provas dos atletas, cruzadas
// Levar datas para o Google Agenda (ou qualquer agenda): link de um evento e arquivo .ics com vários.
// ev: { uid, data: 'AAAA-MM-DD', hora?: 'HH:MM', titulo, local?, desc? }
const icsData = (d) => d.replaceAll('-', '');
function linkGoogleAgenda(ev) {
  const ini = icsData(ev.data);
  const datas = ev.hora ? `${ini}T${ev.hora.replace(':', '').slice(0, 4)}00/${ini}T${String(Number(ev.hora.slice(0, 2)) + 2).padStart(2, '0')}${ev.hora.slice(3, 5)}00` : `${ini}/${icsData(somaDias(ev.data, 1))}`;
  const u = new URLSearchParams({ action: 'TEMPLATE', text: ev.titulo, dates: datas, details: ev.desc || '', location: ev.local || '', ctz: 'America/Sao_Paulo' });
  return 'https://calendar.google.com/calendar/render?' + u.toString();
}
function baixarAgenda(nomeArquivo, eventos) {
  const esc = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/[;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');
  const agora = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Aprumo Endurance//App//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Aprumo', 'X-WR-TIMEZONE:America/Sao_Paulo'];
  for (const ev of eventos) {
    linhas.push('BEGIN:VEVENT', `UID:${ev.uid}@aprumoendurance.com.br`, `DTSTAMP:${agora}`);
    if (ev.hora) linhas.push(`DTSTART;TZID=America/Sao_Paulo:${icsData(ev.data)}T${ev.hora.replace(':', '').slice(0, 4)}00`, 'DURATION:PT2H');
    else linhas.push(`DTSTART;VALUE=DATE:${icsData(ev.data)}`, `DTEND;VALUE=DATE:${icsData(somaDias(ev.data, 1))}`);
    linhas.push(`SUMMARY:${esc(ev.titulo)}`);
    if (ev.local) linhas.push(`LOCATION:${esc(ev.local)}`);
    if (ev.desc) linhas.push(`DESCRIPTION:${esc(ev.desc)}`);
    linhas.push('END:VEVENT');
  }
  linhas.push('END:VCALENDAR');
  const url = URL.createObjectURL(new Blob([linhas.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
  const a = h('a', { href: url, download: nomeArquivo }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
// Agenda sincronizada por link (função `agenda` + migração 043). Ligar depois de publicar: ver supabase/functions/agenda/LEIAME.md
const AGENDA_SYNC_LIGADO = false;
const agendaSync = () => AGENDA_SYNC_LIGADO || (modoDev() && !demoManual());
function blocoSyncAgenda() {
  const corpo = h('div', { class: 'ag-sync-corpo' });
  const urls = (t) => {
    const https = `${SUPABASE_URL}/functions/v1/agenda?t=${t}`;
    const webcal = https.replace(/^https:/, 'webcal:');
    return { https, webcal, google: 'https://calendar.google.com/calendar/render?cid=' + encodeURIComponent(webcal) };
  };
  const mostra = (t) => {
    const u = urls(t);
    const copiar = h('button', { type: 'button', class: 'leve mini', onclick: async () => {
      try { await navigator.clipboard.writeText(u.https); toast('Link copiado.'); } catch (_) { campo.select(); toast('Selecionei o link: copie com Ctrl+C.'); }
    } }, 'Copiar link');
    const campo = h('input', { class: 'ag-link', value: u.https, readonly: true, 'aria-label': 'Link da sua agenda', onfocus: (e) => e.target.select() });
    const trocar = h('button', { type: 'button', class: 'leve mini', onclick: async () => {
      if (!(await confirma('Trocar o link da agenda? O link antigo para de funcionar e você vai precisar adicionar o novo de novo.', { ok: 'Trocar link' }))) return;
      const { data, error } = await sb.rpc('link_agenda', { p_novo: true });
      if (error) return toast(traduzErro(error.message), true);
      mostra(data); toast('Link trocado.');
    } }, 'Trocar link');
    poe(limpa(corpo),
      h('div', { class: 'ag-sync-bts' },
        h('a', { class: 'botao', href: u.google, target: '_blank', rel: 'noopener' }, icone('calendar', 16), 'Adicionar ao Google Agenda'),
        h('a', { class: 'botao sec', href: u.webcal }, 'iPhone ou Outlook')),
      h('div', { class: 'ag-link-linha' }, campo, copiar),
      h('p', { class: 'mudo ag-sync-nota' }, 'O Google confere o link a cada poucas horas; no iPhone você escolhe de quanto em quanto tempo. O link é só seu: quem tiver ele vê as suas datas. ', trocar));
  };
  const gerar = h('button', { type: 'button', onclick: async () => {
    gerar.disabled = true;
    const { data, error } = await sb.rpc('link_agenda', {});
    gerar.disabled = false;
    if (error) return toast(traduzErro(error.message), true);
    mostra(data);
  } }, icone('calendar', 16), 'Sincronizar com a minha agenda');
  poe(corpo, gerar);
  return h('div', { class: 'ag-sync' },
    h('div', { class: 'ag-sync-tit' }, h('strong', null, 'Sincronizar sempre'), h('span', { class: 'chip' }, 'automático')),
    h('p', { class: 'mudo' }, 'Adicione uma vez. Provas, coletivos e treinos novos aparecem e se atualizam sozinhos na sua agenda.'),
    corpo);
}

// janela: o que vai para a agenda e como importar
function levarParaAgenda(atl, provas, eventos, sessoes) {
  const evProva = (p) => ({ uid: 'prova-' + p.id, data: p.data, titulo: p.nome.trim(), local: p.local,
    desc: [funcaoDe(p) && FUNCOES[funcaoDe(p)], p.distancia_km && `${String(p.distancia_km).replace('.', ',')} km`, p.altimetria_m && `${p.altimetria_m} m D+`].filter(Boolean).join(' · ') });
  const evColetivo = (e) => ({ uid: 'coletivo-' + e.id, data: e.data, hora: e.hora ? e.hora.slice(0, 5) : null, titulo: `Coletivo Aprumo: ${e.titulo}`, local: e.local, desc: [e.tema, kmAlt(e)].filter(Boolean).join(' · ') });
  const evTreino = (x) => ({ uid: 'treino-' + x.id, data: x.data, titulo: `Treino: ${(TIPOS_TREINO[x.tipo] || x.tipo || 'treino').toLowerCase()}${x.volume ? ' ' + x.volume : ''}`, desc: [x.descricao, x.intensidade].filter(Boolean).join(' · ') });
  const futuro = (d) => d && d >= hoje();
  const chk = { provas: h('input', { type: 'checkbox', checked: true }), coletivos: h('input', { type: 'checkbox', checked: true }), treinos: h('input', { type: 'checkbox', checked: true }) };
  const nP = provas.filter((p) => futuro(p.data)).length, nC = eventos.filter((e) => futuro(e.data)).length, nT = sessoes.filter((x) => futuro(x.data)).length;
  const op = (k, rot, n, sub) => h('label', { class: 'ag-op' }, chk[k], h('span', null, h('strong', null, rot), h('span', { class: 'mudo' }, n ? `${n} ${sub}` : 'nada marcado por enquanto')));
  const fecha = () => { fundo.remove(); };
  const baixar = () => {
    const lista = [
      ...(chk.provas.checked ? provas.filter((p) => futuro(p.data)).map(evProva) : []),
      ...(chk.coletivos.checked ? eventos.filter((e) => futuro(e.data)).map(evColetivo) : []),
      ...(chk.treinos.checked ? sessoes.filter((x) => futuro(x.data)).map(evTreino) : []),
    ];
    if (!lista.length) return toast('Escolha pelo menos uma opção com datas.', true);
    baixarAgenda(`aprumo-${semAcento(primeiroNome(atl.nome))}.ics`, lista);
    toast(`${lista.length} ${lista.length === 1 ? 'data pronta' : 'datas prontas'} para importar.`);
  };
  const caixa = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ag-tit' },
    h('h2', { id: 'ag-tit' }, 'Levar para a sua agenda'),
    agendaSync() && blocoSyncAgenda(),
    agendaSync() && h('h3', { class: 'ag-ou' }, 'Ou baixe um arquivo, uma vez'),
    h('p', { class: 'mudo' }, agendaSync() ? 'Leva as próximas datas de agora. Mudou algo no app? Baixe de novo.' : 'Baixe um arquivo com as próximas datas e importe no Google Agenda, no iPhone ou no Outlook.'),
    h('div', { class: 'ag-ops' }, op('provas', 'Minhas provas', nP, nP === 1 ? 'prova' : 'provas'), op('coletivos', 'Coletivos em que estou inscrito', nC, nC === 1 ? 'coletivo' : 'coletivos'), op('treinos', 'Treinos já lançados', nT, nT === 1 ? 'treino' : 'treinos')),
    h('ol', { class: 'ag-passos mudo' },
      h('li', null, 'Toque em Baixar arquivo.'),
      h('li', null, 'No computador, abra o Google Agenda, vá em Configurações, Importar e exportar, e escolha o arquivo. No iPhone, abra o arquivo baixado e toque em Adicionar.'),
      h('li', null, 'Mudou algo no app? Baixe de novo e importe: as datas que já estão lá são atualizadas, sem repetir.')),
    h('div', { class: 'modal-acoes' }, h('button', { type: 'button', class: 'leve', onclick: fecha }, 'Fechar'), h('button', { type: 'button', onclick: baixar }, icone('download', 16), 'Baixar arquivo')));
  const fundo = h('div', { class: 'modal-fundo', onmousedown: (e) => { if (e.target === fundo) fecha(); } }, caixa);
  document.body.append(fundo);
}

async function adminCalendario(mes, filtroAtleta = '', diaSel, dir) {
  // atleta: o mesmo calendário, só com as provas, os treinos e os coletivos dele
  const atl = S.perfil?.papel === 'atleta' ? S.atleta : null;
  if (atl) filtroAtleta = atl.id;
  mes = mes || hoje().slice(0, 7);
  const [ano, m] = mes.split('-').map(Number);
  const primeiro = `${mes}-01`;
  const ultimoD = new Date(ano, m, 0).getDate();
  const ini = segunda(primeiro);
  const fimMes = `${mes}-${String(ultimoD).padStart(2, '0')}`;
  const ultDom = somaDias(segunda(fimMes), 6);
  const [provas, eventos, atletas, minhas] = await Promise.all([
    q(atl ? sb.from('provas').select('*').eq('atleta_id', atl.id).order('data', { nullsFirst: false }) : sb.from('provas').select('*,atletas(nome,status)').order('data', { nullsFirst: false })),
    q(sb.from('eventos').select('*').gte('data', atl ? (ini < hoje() ? ini : hoje()) : ini).lte('data', atl ? '9999-12-31' : ultDom)),
    atl ? [atl] : q(sb.from('atletas').select('id,nome,status,intervals_id,intervals_conectado_em').eq('status', 'ativo').order('nome')),
    atl ? q(sb.from('inscricoes').select('evento_id,status').eq('atleta_id', atl.id)) : [],
  ]);
  let sess = [];
  { let qs = sb.from('sessoes_treino').select('id,atleta_id,data,tipo,descricao,volume,intensidade,feito,adaptado,adaptacao_ok,atletas(nome)');
    qs = atl ? qs.eq('atleta_id', atl.id).gte('data', ini < hoje() ? ini : hoje()) : qs.gte('data', ini).lte('data', ultDom);
    const { data } = await qs; sess = (data || []).filter((x) => x.tipo !== 'descanso'); }
  // para levar para a agenda (atleta): tudo dali para a frente
  const inscrito = (e) => minhas.some((i) => i.evento_id === e.id && i.status !== 'cancelado');
  const agenda = atl && { provas, eventos: eventos.filter(inscrito), sessoes: sess };
  const nomeDe = (id) => (atletas.find((x) => x.id === id)?.nome || '').split(' ')[0];
  const provasF = provas.filter((p) => !filtroAtleta || p.atleta_id === filtroAtleta);
  const sessF = sess.filter((x) => !filtroAtleta || x.atleta_id === filtroAtleta);
  // provas agrupadas por dia + nome (várias atletas na mesma prova)
  const gruposDia = new Map();
  for (const p of provasF.filter((p) => p.data && p.data >= ini && p.data <= ultDom)) {
    const k = `${p.data}|${p.nome.trim().toLowerCase()}`;
    if (!gruposDia.has(k)) gruposDia.set(k, { tipo: 'prova', data: p.data, nome: p.nome.trim(), itens: [] });
    gruposDia.get(k).itens.push(p);
  }
  const itensDo = (d) => [
    ...[...gruposDia.values()].filter((g) => g.data === d),
    ...eventos.filter((e) => e.data === d).map((e) => ({ tipo: 'coletivo', data: d, e })),
    ...sessF.filter((x) => x.data === d).map((x) => ({ tipo: 'treino', data: d, x })),
  ];
  const tipoTreino = (x) => `${(TIPOS_TREINO[x.tipo] || x.tipo || 'treino').toLowerCase()}${x.volume ? ' ' + x.volume : ''}`;
  const rotuloItem = (it) => it.tipo === 'prova' ? (atl ? it.nome : `${it.nome} · ${it.itens.length > 1 ? `${it.itens.length} atletas` : (it.itens[0].atletas?.nome || '').split(' ')[0]}`)
    : it.tipo === 'coletivo' ? [it.e.titulo, it.e.local].filter(Boolean).join(' · ')
      : atl ? tipoTreino(it.x).replace(/^./, (c) => c.toUpperCase()) : `${(it.x.atletas?.nome || nomeDe(it.x.atleta_id)).split(' ')[0]} · ${tipoTreino(it.x)}`;
  const ir = (novoMes, dia, d2) => adminCalendario(novoMes, filtroAtleta, dia, d2);
  const somaMes = (k) => { const d = new Date(ano, m - 1 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const hrefDe = (it) => atl ? (it.tipo === 'prova' ? '#/eu/provas' : it.tipo === 'coletivo' ? '#/eu/coletivos' : '#/eu/treino')
    : it.tipo === 'prova' ? `#/a/${it.itens[0].atleta_id}/provas` : it.tipo === 'coletivo' ? `#/ev/${it.e.id}` : `#/a/${it.x.atleta_id}/treino`;
  const googleDe = (it) => linkGoogleAgenda(it.tipo === 'prova' ? { data: it.data, titulo: it.nome, local: it.itens[0].local }
    : it.tipo === 'coletivo' ? { data: it.data, hora: it.e.hora && it.e.hora.slice(0, 5), titulo: `Coletivo Aprumo: ${it.e.titulo}`, local: it.e.local, desc: it.e.tema }
      : { data: it.data, titulo: `Treino: ${tipoTreino(it.x)}`, desc: it.x.descricao });
  const dataLonga2 = (d) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());
  const linhaPop = (ic, ...txt) => txt.filter(Boolean).length ? h('div', { class: 'pop-linha' }, icone(ic, 18), h('span', null, txt.filter(Boolean).join(' · '))) : null;
  const popItem = (it) => {
    const titulo = it.tipo === 'prova' ? it.nome : it.tipo === 'coletivo' ? it.e.titulo : atl ? tipoTreino(it.x).replace(/^./, (c) => c.toUpperCase()) : `${(it.x.atletas?.nome || nomeDe(it.x.atleta_id)).split(' ')[0]} · ${tipoTreino(it.x)}`;
    const p0 = it.itens?.[0];
    return [
      h('div', { class: 'pop-acoes' },
        h('a', { class: 'icone-bt', href: hrefDe(it), title: 'Abrir completo', 'aria-label': 'Abrir completo' }, icone('abrir', 18)),
        h('button', { type: 'button', class: 'icone-bt', title: 'Fechar', 'aria-label': 'Fechar', onclick: fechaPopover }, icone('x', 18))),
      h('div', { class: 'pop-tit' }, h('i', { class: 'pop-cor ' + it.tipo }), h('div', null, h('h3', null, titulo), h('div', { class: 'mudo' }, dataLonga2(it.data)))),
      it.tipo === 'prova' && logoProva(it.nome, 48) && h('div', { class: 'pop-logo' }, logoProva(it.nome, 56)),
      it.tipo === 'prova' ? [
        !atl && linhaPop('users', `Prova de ${it.itens.map((x) => (x.atletas?.nome || '').split(' ')[0]).join(', ')}`),
        linhaPop('flag', p0.distancia_km && `${String(p0.distancia_km).replace('.', ',')} km`, p0.altimetria_m && `${p0.altimetria_m} m D+`, p0.local),
        linhaPop('target', atl ? (funcaoDe(p0) && FUNCOES[funcaoDe(p0)]) : it.itens.map((x) => funcaoDe(x) && `${(x.atletas?.nome || '').split(' ')[0]}: ${FUNCOES[funcaoDe(x)].toLowerCase()}`).filter(Boolean).join(' · ')),
      ] : it.tipo === 'coletivo' ? [
        linhaPop('clock', it.e.hora && it.e.hora.slice(0, 5), it.e.local),
        linhaPop('flag', kmAlt(it.e)),
        linhaPop('info', it.e.tema),
      ] : [
        !atl && linhaPop('user', it.x.atletas?.nome || nomeDe(it.x.atleta_id)),
        linhaPop('activity', it.x.descricao, it.x.volume),
        linhaPop('check', it.x.feito === true && it.x.adaptado ? 'Adaptado' : it.x.feito === true ? 'Feito' : it.x.feito === false ? 'Não feito' : 'Ainda não marcado'),
      ],
      atl && it.data >= hoje() && h('a', { class: 'pop-google', href: googleDe(it), target: '_blank', rel: 'noopener' }, icone('calendar', 16), 'Adicionar ao Google Agenda'),
      h('div', { class: 'pop-dica' }, 'Dois cliques no evento abrem a página completa.'),
    ];
  };
  const popDia = (d) => {
    const its = itensDo(d);
    return [
      h('div', { class: 'pop-acoes' }, h('button', { type: 'button', class: 'icone-bt', 'aria-label': 'Fechar', onclick: fechaPopover }, icone('x', 18))),
      h('div', { class: 'pop-tit' }, h('div', null, h('h3', null, dataLonga2(d)), h('div', { class: 'mudo' }, its.length ? `${its.length} ${its.length === 1 ? 'item' : 'itens'}` : 'Nada marcado'))),
      its.map((it) => h('a', { class: 'pop-item', href: hrefDe(it), onclick: (e) => { e.preventDefault(); abrePopover(e.currentTarget.closest('.popover') ? document.querySelector(`.cal-dia[data-d="${d}"]`) : e.currentTarget, popItem(it)); } },
        h('i', { class: 'ponto ' + it.tipo }), rotuloItem(it))),
    ];
  };
  const semanas = [];
  for (let d = ini; d <= ultDom; d = somaDias(d, 7)) semanas.push(Array.from({ length: 7 }, (_, k) => somaDias(d, k)));
  const celula = (d) => {
    const its = itensDo(d); const fora = d.slice(0, 7) !== mes;
    const visiveis = its.slice(0, 3);
    const cel = h('div', { class: 'cal-dia' + (fora ? ' fora' : '') + (d === hoje() ? ' hoje' : ''), 'data-d': d, onclick: () => abrePopover(cel, popDia(d)) },
      h('span', { class: 'cal-num' }, String(Number(d.slice(8)))),
      h('div', { class: 'cal-itens' }, visiveis.map((it) => {
        const ev = { onclick: (e) => { e.stopPropagation(); abrePopover(e.currentTarget, popItem(it)); }, ondblclick: (e) => { e.stopPropagation(); fechaPopover(); location.hash = hrefDe(it); }, title: 'Clique para ver · dois cliques para abrir' };
        if (it.tipo === 'prova') { const m2 = LOGOS_PROVAS.find(([rx]) => rx.test(it.nome));
          return h('div', { class: 'cal-ev prova', ...ev }, m2 && h('span', { class: 'cal-banner' + (m2[2] ? ' escuro' : '') }, h('img', { src: (typeof BASE_IMG === 'string' ? BASE_IMG : '') + 'img/provas/' + m2[1], alt: '' })), h('span', { class: 'cal-txt' }, !m2 && h('i', { class: 'ponto' }), rotuloItem(it))); }
        return h('div', { class: 'cal-ev ' + it.tipo, ...ev }, h('span', { class: 'cal-txt' }, h('i', { class: 'ponto' }), rotuloItem(it)));
      }), its.length > 3 && h('div', { class: 'cal-mais' }, `+${its.length - 3}`)),
      h('span', { class: 'cal-pontos' }, its.slice(0, 4).map((it) => h('i', { class: 'ponto ' + it.tipo }))));
    return cel;
  };
  // onde vale um coletivo: provas futuras com 2 ou mais atletas
  const futuras = provas.filter((p) => p.data && p.data >= hoje());
  const grupos = new Map();
  for (const p of futuras) { const k = `${p.data}|${p.nome.trim().toLowerCase()}`; if (!grupos.has(k)) grupos.set(k, { nome: p.nome.trim(), data: p.data, local: p.local, itens: [] }); grupos.get(k).itens.push(p); }
  const coincidentes = [...grupos.values()].filter((g) => g.itens.length > 1).sort((a, b) => b.itens.length - a.itens.length);
  const tituloMes = new Date(ano, m - 1, 15).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(' de ', ' ').replace(/^./, (c) => c.toUpperCase());
  poe(limpa($app),
    h('div', { class: 'cabeca cal-cabeca', style: 'margin-bottom:16px;align-items:center' }, h('h1', null, tituloMes),
      h('div', { class: 'linha', style: 'gap:8px;flex-wrap:nowrap' },
        h('div', { class: 'nav-mes' }, h('button', { type: 'button', 'aria-label': 'Mês anterior', onclick: () => ir(somaMes(-1), null, 'esq') }, h('span', { class: 'ic', style: 'transform:rotate(180deg)' }, icone('chevron-right', 16))),
          h('button', { type: 'button', class: 'hoje-bt', onclick: () => ir(hoje().slice(0, 7), hoje(), hoje().slice(0, 7) < mes ? 'esq' : hoje().slice(0, 7) > mes ? 'dir' : null) }, 'Hoje'),
          h('button', { type: 'button', 'aria-label': 'Próximo mês', onclick: () => ir(somaMes(1), null, 'dir') }, icone('chevron-right', 16))),
        atl ? h('button', { type: 'button', class: 'sec mini ag-bt', onclick: () => levarParaAgenda(atl, agenda.provas, agenda.eventos, agenda.sessoes) }, icone('calendar', 16), h('span', { class: 'rot' }, 'Levar para a agenda'))
          : dropdown([['', 'Todos os atletas'], ...atletas.map((x) => [x.id, x.nome])], filtroAtleta, (v) => adminCalendario(mes, v), { rotulo: 'Todos os atletas', direita: true }))),
    h('div', { class: 'cal-topo2' }, h('div', { class: 'cal-legenda', style: 'margin:0' }, h('span', null, h('i', { class: 'ponto prova' }), atl ? 'Minhas provas' : 'Prova'), h('span', null, h('i', { class: 'ponto coletivo' }), 'Treino coletivo'), h('span', null, h('i', { class: 'ponto treino' }), atl ? 'Meu treino' : 'Treino da planilha')),
      !atl && S.perfil?.papel === 'admin' && h('a', { href: '#/calendario/catalogo', class: 'botao leve mini' }, 'Catálogo de provas')),
    h('div', { class: 'cal' + (dir ? ' vem-' + dir : '') }, h('div', { class: 'cal-sem' }, ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => h('span', null, d))),
      semanas.map((w) => h('div', { class: 'cal-linha' }, w.map(celula)))),
    !atl && S.perfil?.papel === 'admin' && coincidentes.length > 0 && h('section', { class: 'bloco', style: 'margin-top:40px' }, h('h2', null, 'Onde vale um coletivo'),
      h('div', { class: 'lista' }, coincidentes.map((g) => h('div', { class: 'item' }, logoProva(g.nome, 48),
        h('div', { class: 'item-txt' }, h('strong', null, `${g.nome} · ${g.itens.length} atletas`), h('div', { class: 'mudo' }, [fmtData(g.data), g.local, g.itens.map((p) => p.atletas?.nome).join(', ')].filter(Boolean).join(' · '))),
        h('button', { class: 'sec mini', onclick: () => { S.prefillEvento = { titulo: `Preparação ${g.nome}`, tema: `Treino específico para ${g.nome}`, descricao: `Atletas com esta prova: ${g.itens.map((p) => p.atletas?.nome).join(', ')}.` }; location.hash = '#/coletivos'; } }, 'Criar coletivo'))))));

}

// Distâncias de uma prova do catálogo (km e altimetria), editáveis pela admin.
function editorDistancias(c) {
  const caixa = h('div', { class: 'dist-caixa' });
  const desenha = () => {
    const lista = (c.provas_distancias = (c.provas_distancias || []).sort((x, y) => x.ordem - y.ordem));
    const linha = (d) => {
      const i = { nome: h('input', { value: d?.nome ?? '', placeholder: 'Long', style: 'width:7rem' }), km: h('input', { type: 'number', step: 'any', value: d?.km ?? '', placeholder: 'km', style: 'width:5rem' }),
        dplus: h('input', { type: 'number', value: d?.dplus ?? '', placeholder: 'D+ (m)', style: 'width:6rem' }), fonte: h('input', { value: d?.fonte ?? '', placeholder: 'fonte (ITRA, site…)', style: 'width:10rem' }) };
      const salvar = async () => {
        if (!i.nome.value.trim()) return toast('Dê um nome à distância.', true);
        const v = { catalogo_id: c.id, nome: i.nome.value.trim(), km: i.km.value === '' ? null : Number(i.km.value), dplus: i.dplus.value === '' ? null : parseInt(i.dplus.value, 10), fonte: i.fonte.value.trim() || null, ordem: d?.ordem ?? lista.length + 1 };
        if (d) { await q(sb.from('provas_distancias').update(v).eq('id', d.id)); Object.assign(d, v); }
        else { const r = await q(sb.from('provas_distancias').insert(v).select().single()); lista.push(r); }
        toast('Distância salva.'); desenha();
      };
      return h('div', { class: 'dist-linha' }, i.nome, i.km, i.dplus, i.fonte,
        h('button', { type: 'button', class: 'sec mini', onclick: salvar }, d ? 'Salvar' : 'Adicionar'),
        d && h('button', { type: 'button', class: 'leve mini', onclick: async () => { await q(sb.from('provas_distancias').delete().eq('id', d.id)); c.provas_distancias = lista.filter((x) => x !== d); desenha(); } }, 'Tirar'));
    };
    poe(limpa(caixa), h('h3', { style: 'margin:0 0 4px' }, 'Distâncias desta prova'), h('div', { class: 'mudo', style: 'font-size:13px;margin-bottom:12px' }, 'Ao escolher a prova na aba Provas, a distância escolhida preenche km e altimetria sozinha.'),
      lista.map(linha), linha(null));
  };
  desenha();
  return caixa;
}

// ---- Catálogo de provas (aparece como lista de escolha para atleta e admin)
async function telaCatalogo(filtro = 'todas') {
  const cat = await q(sb.from('provas_catalogo').select('*,provas_distancias(*)').order('data_proxima', { nullsFirst: false }).order('nome'));
  const campos = [
    { k: 'nome', label: 'Prova', req: true }, { k: 'local', label: 'Local' }, { k: 'distancias', label: 'Distâncias', ph: '21k · 42k' },
    { k: 'modalidade', label: 'Modalidade', tipo: 'select', opcoes: opcoes(MODALIDADES) }, { k: 'data_proxima', label: 'Próxima edição', tipo: 'date' },
    { k: 'ativo', label: 'Aparece na lista de escolha', tipo: 'check', padrao: true },
  ];
  const nova = h('div', { class: 'card novo-rel', style: 'display:none' }, h('h2', null, 'Adicionar prova ao catálogo'),
    formulario(campos, { ativo: true }, async (v) => { await q(sb.from('provas_catalogo').insert(v)); toast('Prova adicionada ao catálogo.'); telaCatalogo(filtro); }, 'Adicionar',
      h('button', { type: 'button', class: 'leve', onclick: () => { nova.style.display = 'none'; } }, 'Cancelar')));
  const lista = cat.filter((c) => filtro === 'todas' || (filtro === 'outras' ? !['asfalto', 'trail'].includes(c.modalidade) : c.modalidade === filtro));
  const semData = cat.filter((c) => !c.data_proxima).length;
  const linha = (c) => {
    const el = h('div', { class: 'cat-item' });
    const ver = () => poe(limpa(el), h('div', { class: 'item' }, logoProva(c.nome, 48),
      h('div', { class: 'item-txt' }, h('strong', null, c.nome, !c.ativo && h('span', { class: 'mudo', style: 'font-weight:400' }, ' · oculta')),
        h('div', { class: 'mudo' }, [c.local, c.distancias, (c.provas_distancias || []).length > 0 && `${c.provas_distancias.length} distâncias · ${c.provas_distancias.filter((d) => d.dplus != null).length} com altimetria`].filter(Boolean).join(' · '))),
      h('div', { class: 'cat-data' }, c.data_proxima ? fmtCurta(c.data_proxima) + ' ' + c.data_proxima.slice(0, 4) : h('span', { class: 'ponto-txt', style: 'color:var(--alerta)' }, h('i', { class: 'ponto' }), 'sem data')),
      btEditar(editar)));
    const editar = () => { const { provas_distancias: _pd, ...dados } = c; poe(limpa(el), h('div', { class: 'cat-edita' }, h('div', { class: 'linha', style: 'gap:12px;margin-bottom:16px' }, logoProva(c.nome, 40), h('strong', null, c.nome)),
      formulario(campos, dados, async (v) => { await q(sb.from('provas_catalogo').update(v).eq('id', c.id)); Object.assign(c, v); toast('Salvo.'); ver(); }, 'Salvar', h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar')),
      editorDistancias(c))); };
    ver(); return el;
  };
  poe(limpa($app),
    h('nav', { class: 'crumbs' }, h('a', { href: '#/calendario', class: 'acao' }, 'Calendário'), h('span', null, '/'), h('span', null, 'Catálogo de provas')),
    h('div', { class: 'cabeca' },
      h('div', null, h('div', { class: 'mudo eyebrow' }, `${cat.length} provas${semData ? ` · ${semData} sem data` : ''}`), h('h1', null, 'Catálogo de provas')),
      h('div', { class: 'linha cabeca-acoes' }, dica('Para que serve', 'Provas frequentes que aparecem como opção para o atleta no cadastro e para você na aba Provas. O atleta ainda pode escrever outra. Preencha a data da próxima edição e as distâncias: ao escolher a distância, km e altimetria entram sozinhos.'),
        h('button', { class: 'criar', 'aria-label': 'Adicionar prova', onclick: () => { nova.style.display = 'block'; nova.querySelector('input')?.focus(); } }, icone('plus', 16), h('span', { class: 'rot' }, 'Adicionar prova')))),
    nova,
    h('div', { class: 'filtros' }, segmentado([['todas', 'Todas'], ['asfalto', 'Asfalto'], ['trail', 'Trail'], ['outras', 'Outras']], filtro, (v) => telaCatalogo(v), 'catalogo')),
    lista.length ? h('div', { class: 'lista' }, lista.map(linha)) : vazio('Nenhuma prova nesse filtro.'));
}

// ---- Avaliação física (protocolo de 9 dobras da Aprumo: as 7 de Jackson-Pollock + bíceps e panturrilha)
const DOBRAS = [['triceps', 'Tríceps'], ['biceps', 'Bíceps'], ['subescapular', 'Subescapular'], ['peitoral', 'Peitoral'], ['axilar_media', 'Axilar média'], ['suprailiaca', 'Suprailíaca'], ['abdominal', 'Abdominal'], ['coxa', 'Coxa'], ['panturrilha', 'Panturrilha medial']];
const DOBRAS_JP7 = ['triceps', 'subescapular', 'peitoral', 'axilar_media', 'suprailiaca', 'abdominal', 'coxa'];
const soma9 = (av) => { const v = DOBRAS.map(([k]) => Number(av[k])); return v.every((x) => x > 0) ? v.reduce((x, y) => x + y, 0) : null; };
// Estimativa Jackson-Pollock 7 dobras + Siri, usando as 7 dobras do protocolo. É estimativa; a interpretação é do nutricionista.
function gorduraJP7(av, a) {
  const vals = DOBRAS_JP7.map((k) => Number(av[k]));
  if (vals.some((v) => !(v > 0)) || !a?.nascimento || !a?.sexo) return null;
  const S = vals.reduce((x, y) => x + y, 0);
  const idade = Math.floor((new Date(av.data) - new Date(a.nascimento)) / (365.25 * 864e5));
  const D = a.sexo === 'M' ? 1.112 - 0.00043499 * S + 0.00000055 * S * S - 0.00028826 * idade : 1.097 - 0.00046971 * S + 0.00000056 * S * S - 0.00012828 * idade;
  return { soma: S, pct: 495 / D - 450 };
}
// ---- Evolução física (pedido da Daiane, 02/12/2026): o que mudou no corpo entre as avaliações.
// Peso, % de gordura estimado (Jackson-Pollock 7 dobras, Siri), massa gorda e massa magra (kg), soma das 9 dobras e cintura.
const IND_FISICOS = [
  ['peso', 'Peso', 'kg', 1, 'menos'], ['pct', '% de gordura (est.)', '%', 1, 'menos'], ['magra', 'Massa magra (est.)', 'kg', 1, 'mais'],
  ['gorda', 'Massa gorda (est.)', 'kg', 1, 'menos'], ['soma9', 'Soma das 9 dobras', 'mm', 0, 'menos'], ['cintura', 'Cintura', 'cm', 1, 'menos'],
];
function serieFisica(lista, a) {
  return [...lista].sort((x, y) => x.data.localeCompare(y.data)).map((av) => {
    const g = gorduraJP7(av, a), peso = av.peso_kg != null ? Number(av.peso_kg) : null;
    const gorda = g && peso ? peso * g.pct / 100 : null;
    return { data: av.data, peso, pct: g ? g.pct : null, gorda, magra: gorda != null ? peso - gorda : null, soma9: soma9(av), cintura: av.cintura_cm != null ? Number(av.cintura_cm) : null };
  });
}
// Composição por avaliação: barra empilhada com massa magra (verde) e massa gorda (terra); o total é o peso.
function graficoComposicao(pts) {
  const W = 640, H = 260, ml = 8, mr = 8, mt = 34, mb = 30, ih = H - mt - mb;
  const maxP = Math.max(...pts.map((r) => r.peso)), n = pts.length;
  const larg = Math.min(84, (W - ml - mr) / n * 0.55), passo = (W - ml - mr) / n;
  const y = (v) => mt + ih - (v / maxP) * ih;
  const g = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', class: 'grafico g-comp', role: 'img', 'aria-label': 'Composição corporal por avaliação: massa magra e massa gorda' });
  const t = (x, yy, txt, cls, anc = 'middle') => { const e = svgEl('text', { x, y: yy, class: cls, 'text-anchor': anc }); e.textContent = txt; return e; };
  const f1 = (v) => v.toFixed(1).replace('.', ',');
  g.append(svgEl('line', { x1: ml, x2: W - mr, y1: mt + ih, y2: mt + ih, class: 'grade-l' }));
  pts.forEach((r, i) => {
    const cx = ml + passo * i + passo / 2, x0 = cx - larg / 2;
    const yM = y(r.magra), yT = y(r.peso);
    g.append(svgEl('rect', { x: x0, y: yM, width: larg, height: mt + ih - yM, rx: 4, fill: 'var(--verde)' }));
    g.append(svgEl('rect', { x: x0, y: yT, width: larg, height: Math.max(0, yM - yT - 2), rx: 4, fill: 'var(--terra)', opacity: .85 }));
    if (mt + ih - yM > 18) g.append(t(cx, yM + 16, f1(r.magra), 'comp-in'));
    if (yM - yT > 18) g.append(t(cx, yT + (yM - yT) / 2 + 4, f1(r.gorda), 'comp-in'));
    g.append(t(cx, yT - 16, `${f1(r.peso)} kg`, 'comp-tot'));
    g.append(t(cx, yT - 4, `${f1(r.pct)}% gordura`, 'comp-pct'));
    g.append(t(cx, H - 10, ddmm(r.data), 'eixo'));
  });
  return h('div', null, g, h('div', { class: 'comp-leg' }, h('span', null, h('i', { style: 'background:var(--verde)' }), 'Massa magra (kg)'), h('span', null, h('i', { style: 'background:var(--terra)' }), 'Massa gorda (kg)'), h('span', { class: 'mudo', style: 'font-size:12px' }, 'Altura total = peso')));
}

async function blocoEvolucaoFisica(a, { lista, metrica, caixa } = {}) {
  lista = lista || await q(sb.from('avaliacoes_fisicas').select('*').eq('atleta_id', a.id).order('data'));
  const serie = serieFisica(lista, a);
  caixa = caixa || h('section', { class: 'bloco evo-fisica' });
  const fmt = (v, d) => v == null ? '—' : v.toFixed(d).replace('.', ',');
  const ind = IND_FISICOS.filter(([k]) => serie.some((r) => r[k] != null));
  if (!serie.length || !ind.length) return poe(limpa(caixa), h('h2', null, 'Evolução física'), vazio('Ainda sem avaliação física com peso ou dobras. A evolução aparece a partir da primeira avaliação; a comparação, a partir da segunda.', { icone: 'clipboard', titulo: 'Sem avaliação física' }));
  const ultimoCom = (k) => [...serie].reverse().find((r) => r[k] != null);
  const primeiroCom = (k) => serie.find((r) => r[k] != null);
  const tile = ([k, rot, un, d, bom]) => {
    const u = ultimoCom(k), p0 = primeiroCom(k), delta = u && p0 && u !== p0 ? u[k] - p0[k] : null;
    const melhor = delta == null || Math.abs(delta) < 0.05 ? null : (bom === 'mais' ? delta > 0 : delta < 0);
    return h('div', { class: 'evo-tile' }, h('div', { class: 'evo-rot' }, rot), h('div', { class: 'evo-val' }, fmt(u?.[k], d), h('span', null, ' ' + un)),
      h('div', { class: 'evo-delta' + (melhor === true ? ' bom' : melhor === false ? ' ruim' : '') }, delta == null ? 'primeira medida' : `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${fmt(Math.abs(delta), d)} ${k === 'pct' ? 'p.p.' : un} desde ${fmtCurta(p0.data)}`));
  };
  const comp = serie.filter((r) => r.magra != null);
  const opcoes = [...(comp.length ? [['composicao', 'Composição (magra × gorda)']] : []), ...ind.map(([k, r]) => [k, r])];
  if (!metrica) metrica = comp.length ? 'composicao' : 'peso';
  const m = ind.find(([k]) => k === metrica) || ind[0], [km, rotM, unM, dM] = m;
  const pts = serie.filter((r) => r[km] != null);
  const vals = pts.map((r) => Math.round(r[km] * 10 ** dM) / 10 ** dM);
  const lo = Math.min(...vals), hi = Math.max(...vals), folga = Math.max((hi - lo) * 0.25, km === 'soma9' ? 5 : 1);
  const min = Math.floor(lo - folga), max = Math.ceil(hi + folga), passo = Math.max(1, Math.ceil((max - min) / 4));
  const passos = []; for (let v = min; v <= max; v += passo) passos.push(v);
  poe(limpa(caixa),
    h('div', { class: 'linha entre', style: 'align-items:flex-start;margin-bottom:12px' },
      h('div', null, h('h2', { style: 'margin:0' }, 'Evolução física'), h('div', { class: 'mudo', style: 'font-size:13px;margin-top:4px' }, `${serie.length} avaliaç${serie.length > 1 ? 'ões' : 'ão'} · de ${fmtCurta(serie[0].data)} a ${fmtCurta(serie[serie.length - 1].data)}`)),
      opcoes.length > 1 && dropdown(opcoes, metrica === 'composicao' ? 'composicao' : km, (v) => blocoEvolucaoFisica(a, { lista, metrica: v, caixa }), { direita: true })),
    h('div', { class: 'evo-grade' }, ind.map(tile)),
    metrica === 'composicao' ? graficoComposicao(comp) : pts.length > 1 ? graficoLinha(pts.map((r) => r.data), vals, { min, max, passos, titulo: `${rotM} por avaliação`, nome: rotM, un: ' ' + unM, rotulo: (d) => `avaliação de ${fmtData(d)}`, cor: 'var(--verde)' })
      : h('p', { class: 'mudo', style: 'font-size:13px' }, 'O gráfico aparece a partir da segunda avaliação.'),
    h('p', { class: 'mudo', style: 'font-size:12px;margin-top:8px' }, '% de gordura, massa gorda e massa magra são estimativas pelas dobras (Jackson-Pollock, 7 das 9 dobras), e dependem de as dobras serem medidas pelo mesmo avaliador. Verde = mudou na direção desejada.'));
  return caixa;
}

// ---- Prescrições de nutrição e fisioterapia (estruturada, texto livre e/ou PDF; o atleta marca a adesão do fisio)
const AREAS_PRESC = { nutri: 'Nutrição', fisio: 'Fisioterapia' };
const DIAS_CURTOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
function areasPrescricao() {
  if (S.perfil?.papel === 'admin') return Object.keys(AREAS_PRESC);
  if (S.perfil?.papel === 'profissional') return minhasAreas().filter((x) => x in AREAS_PRESC);
  return [];
}
const temItens = (p) => p.area === 'fisio' ? (p.itens || []).some((x) => x.nome) : !!(p.itens && ((p.itens.refeicoes || []).some((x) => x.nome || x.conteudo) || (p.itens.suplementos || []).some((x) => x.nome) || Object.values(p.itens.treino || {}).some(Boolean)));
const freqAlvo = (p) => Math.max(0, ...((p.itens || []).map((x) => Number(x.frequencia) || 0)));

const TELA_PRESC = { nutri: { ic: 'talher', titA: 'Sua alimentação aparece aqui', titE: 'Nada prescrito', tit: 'Alimentação', novo: 'Nova orientação alimentar', vazioA: 'Quando o nutricionista passar a sua alimentação, ela aparece aqui.', vazioE: 'Nenhuma orientação alimentar registrada.', intro: 'Alimentação do atleta. Quem prescreve é o nutricionista.' },
  fisio: { ic: 'halter', titA: 'Seus exercícios aparecem aqui', titE: 'Nada prescrito', tit: 'Exercícios', novo: 'Novos exercícios', vazioA: 'Quando o fisio passar exercícios para você, eles aparecem aqui.', vazioE: 'Nenhum exercício prescrito.', intro: 'Exercícios do atleta (fortalecimento, mobilidade, reabilitação). Quem prescreve é o fisioterapeuta.' } };
async function secaoPrescricoes(a, corpo, filtro = null) {
  const [todas, regs] = await Promise.all([
    q(sb.from('prescricoes').select('*').eq('atleta_id', a.id).order('inicio', { ascending: false })),
    q(sb.from('prescricao_registros').select('*').eq('atleta_id', a.id).gte('data', somaDias(segundaDe(hoje()), -28))),
  ]);
  const docIds = todas.map((p) => p.documento_id).filter(Boolean);
  const coments = filtro === 'nutri' && todas.length ? await q(sb.from('prescricao_comentarios').select('*').in('prescricao_id', todas.map((p) => p.id)).order('data', { ascending: false }).order('criado_em', { ascending: false })) : [];
  const docs = docIds.length ? await q(sb.from('documentos').select('id,caminho,link,titulo').in('id', docIds)) : [];
  const lista = filtro ? todas.filter((p) => p.area === filtro) : todas;
  const ehAtleta = S.perfil.papel === 'atleta';
  const podeAreas = areasPrescricao().filter((x) => !filtro || x === filtro);
  const T = filtro ? TELA_PRESC[filtro] : { tit: 'Alimentação e exercícios', novo: 'Nova prescrição', vazioA: 'Nada prescrito ainda.', vazioE: 'Nada prescrito ainda.', intro: 'Alimentação e exercícios do atleta.' };
  const recarrega = () => secaoPrescricoes(a, corpo, filtro);
  limpa(corpo);
  const caixa = h('div');
  const ativas = lista.filter((p) => p.ativa), antigas = lista.filter((p) => !p.ativa);
  const botaoNovo = podeAreas.length ? h('button', { class: 'criar mini-criar', 'aria-label': T.novo, onclick: () => editorPrescricao(a, caixa, null, podeAreas, recarrega) }, icone('plus', 16), h('span', { class: 'rot' }, T.novo)) : null;
  if (podeAreas.length && !(filtro && ativas.length)) poe(corpo, h('div', { class: 'linha entre bloco-tit' }, h('h2', null, T.tit), botaoNovo));
  else if (!podeAreas.length && !ehAtleta) poe(corpo, h('p', { class: 'mudo' }, T.intro));
  poe(corpo, caixa);
  if (!lista.length) return poe(corpo, vazio(ehAtleta ? T.vazioA : T.vazioE, { icone: T.ic || 'clipboard', titulo: ehAtleta ? (T.titA || 'Nada prescrito ainda') : (T.titE || 'Nada prescrito') }));
  if (filtro) {
    const docDe = (p) => docs.find((d) => d.id === p.documento_id);
    const podeEd = (p) => S.perfil.papel === 'admin' || podeAreas.includes(p.area);
    const editar = (p) => () => editorPrescricao(a, caixa, p, podeAreas, recarrega);
    const encerrar = (p) => async () => { if (!await confirma('Encerrar? Sai das vigentes e fica no histórico.', { ok: 'Encerrar' })) return; await q(sb.from('prescricoes').update({ ativa: false, fim: p.fim || hoje() }).eq('id', p.id)); toast('Encerrado.'); recarrega(); };
    const render = (p, antiga, primeiro) => filtro === 'fisio'
      ? semanaExercicios(a, p, { regs, doc: docDe(p), ehDono: ehAtleta, podeEditar: !antiga && podeEd(p), editar: editar(p), encerrar: encerrar(p), antiga, recarregar: () => recarrega(), lancar: primeiro ? botaoNovo : null })
      : cartaoAlimentacao(a, p, { regs, coments, ehDono: ehAtleta, recarregar: () => recarrega(), doc: docDe(p), podeEditar: !antiga && podeEd(p), editar: editar(p), encerrar: encerrar(p), antiga, lancar: primeiro ? botaoNovo : null });
    poe(corpo, ativas.map((p, i) => render(p, false, i === 0)));
    if (!ativas.length) poe(corpo, vazio(ehAtleta ? T.vazioA : T.vazioE, { icone: T.ic || 'clipboard', titulo: ehAtleta ? (T.titA || 'Nada prescrito ainda') : (T.titE || 'Nada prescrito') }));
    if (antigas.length) poe(corpo, h('details', { class: 'guia' }, h('summary', null, `Encerradas (${antigas.length})`), antigas.map((p) => render(p, true, false))));
    return;
  }
  for (const area of Object.keys(AREAS_PRESC)) {
    const da = ativas.filter((p) => p.area === area);
    if (!da.length) continue;
    poe(corpo, !filtro && h('h3', { class: 'presc-area' }, chipArea(area), da.length > 1 ? ` ${da.length} vigentes` : ''),
      da.map((p) => cartaoPrescricao(a, p, { docs, regs, ehAtleta, podeEditar: S.perfil.papel === 'admin' || podeAreas.includes(p.area), caixa, podeAreas, recarrega })));
  }
  if (antigas.length) poe(corpo, h('details', { class: 'guia' }, h('summary', null, `Encerradas (${antigas.length})`),
    antigas.map((p) => cartaoPrescricao(a, p, { docs, regs, ehAtleta, podeEditar: false, antiga: true, caixa, podeAreas, recarrega }))));
}

// ---- Telas de Alimentação e Exercícios no padrão de Meu treino (mesmo cabeçalho, lista por dia, deslize para marcar)
function abrirDocPresc(doc) {
  return async () => {
    if (doc.link) { const u = seguroHttps(doc.link); if (u) window.open(u, '_blank', 'noopener'); return; }
    const { data, error } = await sb.storage.from('documentos').createSignedUrl(doc.caminho, 120);
    if (error) return toast(traduzErro(error.message), true);
    window.open(data.signedUrl, '_blank', 'noopener');
  };
}
function cabecaPresc(p, { doc, linhaExtra, podeEditar, editar, encerrar, nav, titulo }) {
  return h('div', { class: 'linha entre bloco-tit cabeca-sem', style: 'align-items:flex-start' },
    h('div', null, h('h2', { style: 'margin:0' }, titulo || p.titulo),
      h('div', { class: 'mudo', style: 'font-size:13px;margin-top:4px' }, [titulo ? p.titulo : null, p.autor_nome && `Prescrito por ${p.autor_nome}`, AREAS_PRESC[p.area], linhaExtra].filter(Boolean).join(' · ')),
      h('div', { class: 'linha sem-links', style: 'gap:16px;margin-top:8px' },
        doc && h('button', { type: 'button', class: 'leve mini ver-original', onclick: () => abrirDocPresc(doc)() }, icone('file', 16), 'Ver original'),
        podeEditar && btEditar(editar),
        podeEditar && encerrar && h('button', { type: 'button', class: 'leve mini', onclick: () => encerrar() }, 'Encerrar'))),
    nav || null);
}

// Lista dos 7 dias com o deslize de "Feito" (mesmo componente da planilha de treino).
function listaDiasAdesao(a, p, { dias, reg, ehDono, recarregar, titulo, sub }) {
  return h('div', { class: 'lista' }, dias.map((d) => {
    const dt = new Date(d + 'T12:00:00'), r = reg(d), futuro = d > hoje();
    let direita;
    if (ehDono && !futuro) {
      const chk = h('input', { type: 'checkbox', checked: !!r, 'aria-label': `Marcar ${titulo.toLowerCase()} de ${fmtData(d)} como feito` });
      let ocupado = false;
      chk.addEventListener('change', async () => {
        // O deslize pode disparar 'change' duas vezes: grava só quando o estado muda de fato.
        if (ocupado || chk.checked === !!reg(d)) return;
        ocupado = true;
        try {
          if (chk.checked) await q(sb.from('prescricao_registros').insert({ prescricao_id: p.id, atleta_id: a.id, data: d }));
          else { const x = reg(d); if (x) await q(sb.from('prescricao_registros').delete().eq('id', x.id)); }
        } finally { ocupado = false; }
        recarregar();
      });
      direita = h('div', { class: 'sessao-dono' }, deslize(chk, { aoDesfazer: true }));
    } else direita = h('span', { class: 'sessao-status' + (r ? '' : ' fraco') }, pontoTexto(r ? ['var(--verde)', 'Feito'] : futuro ? ['#E4DED6', '—'] : ['#E4DED6', 'Não marcado']));
    return h('div', { class: 'item rel-item sessao' + (futuro ? ' presc-futuro' : '') },
      h('span', { class: 'data' }, h('b', null, String(dt.getDate()).padStart(2, '0')), DIAS[(dt.getDay() + 6) % 7].toLowerCase()),
      h('div', { class: 'item-txt' }, h('strong', null, titulo), sub && h('div', { class: 'mudo', style: 'font-size:13px;margin-top:2px' }, sub)),
      direita);
  }));
}

function semanaExercicios(a, p, { regs, doc, ehDono, podeEditar, editar, encerrar, antiga, recarregar, semOff = 0, lancar }) {
  const card = h('div', { class: 'semana presc-semana-card' });
  const desenha = (off) => {
    const seg = somaDias(segundaDe(hoje()), -7 * off);
    const dias = [...Array(7)].map((_, i) => somaDias(seg, i));
    const meus = regs.filter((r) => r.prescricao_id === p.id && r.item == null);
    const reg = (d) => meus.find((r) => r.data === d);
    const alvo = freqAlvo(p), n = dias.filter(reg).length;
    const itens = (p.itens || []).filter((x) => x.nome);
    const nav = h('div', { class: 'linha', style: 'gap:16px' },
      !antiga && navSemana(off < 4, off > 0, () => desenha(off + 1), () => desenha(off - 1), () => desenha(0)),
      !antiga && botaoImprimir(a, 'Exercícios'), lancar || null);
    poe(limpa(card),
      cabecaPresc(p, { doc, podeEditar, editar, encerrar, nav, titulo: antiga ? null : `Semana de ${fmtSemana(seg)}`,
        linhaExtra: antiga ? `${fmtData(p.inicio)} a ${fmtData(p.fim)}` : `${n} de ${alvo || '—'} feitos` }),
      p.texto && h('div', { class: 'comentario', style: 'margin:0 0 16px' }, p.texto),
      !antiga && itens.length > 0 && listaDiasAdesao(a, p, { dias, reg, ehDono, recarregar: () => recarregar(off), titulo: 'Exercícios', sub: `${itens.length} exercício${itens.length === 1 ? '' : 's'}${alvo ? ` · meta de ${alvo}× na semana` : ''}` }),
      itens.length > 0 && [h('h3', { class: 'presc-sub' }, 'O que fazer em cada sessão'),
        h('div', { class: 'lista' }, itens.map((x, i) => h('div', { class: 'item rel-item sessao' },
          h('span', { class: 'data' }, h('b', null, String(i + 1)), 'ex.'),
          h('div', { class: 'item-txt' }, h('strong', null, x.nome),
            h('div', { class: 'mudo pre', style: 'font-size:13px;margin-top:2px' }, [[x.series, x.reps].filter(Boolean).join(' × '), x.carga, x.frequencia && `${x.frequencia}× por semana`].filter(Boolean).join(' · ')),
            x.obs && h('div', { style: 'font-size:14px;margin-top:6px' }, x.obs)),
          videoDoExercicio(x) || h('span'))))],
      !itens.length && !p.texto && !doc && vazio('Sem exercícios listados.'),
      !antiga && h('div', { class: 'mudo', style: 'font-size:12px;margin-top:12px' }, 'Semanas anteriores: ',
        [4, 3, 2, 1].map((k) => { const s = somaDias(segundaDe(hoje()), -7 * k); return `${fmtCurta(s)} ${meus.filter((r) => r.data >= s && r.data < somaDias(s, 7)).length}${alvo ? '/' + alvo : ''}`; }).join(' · ')));
  };
  desenha(semOff);
  return card;
}

function cartaoAlimentacao(a, p, { regs, coments = [], doc, ehDono, podeEditar, editar, encerrar, antiga, recarregar, lancar }) {
  const it = p.itens || {};
  const ref = (it.refeicoes || []).map((x, idx) => ({ ...x, idx })).filter((x) => x.nome || x.conteudo);
  const sup = (it.suplementos || []).filter((x) => x.nome);
  const tr = it.treino || {};
  const ROT = [['pre', 'Antes', 'Pré-treino'], ['durante', 'Durante', 'Treino longo e prova'], ['pos', 'Depois', 'Pós-treino'], ['hidratacao', 'Água', 'Hidratação']];
  const linha = (rot, titulo, texto, direita) => h('div', { class: 'item rel-item sessao' },
    h('span', { class: 'data larga' }, h('b', null, rot)), h('div', { class: 'item-txt' }, h('strong', null, titulo), texto && h('div', { class: 'mudo pre', style: 'font-size:13px;margin-top:2px' }, texto)), direita || h('span'));
  const card = h('div', { class: 'semana presc-semana-card' });
  const meus = (regs || []).filter((r) => r.prescricao_id === p.id);
  // Com refeições listadas, o atleta marca cada refeição do dia; sem elas (só PDF ou texto), marca o dia.
  const porRefeicao = ref.length > 0;
  const pendentes = new Set();
  const desenha = (off, diaSel) => {
    const seg = somaDias(segundaDe(hoje()), -7 * off);
    const dias = [...Array(7)].map((_, i) => somaDias(seg, i));
    const dia = diaSel && dias.includes(diaSel) ? diaSel : (dias.includes(hoje()) ? hoje() : dias[6]);
    // Uma linha pode existir só com a observação (feito = false): "feito" é a marcação, "obs" o que aconteceu de fato.
    const linhaDe = (d, idx) => meus.find((r) => r.data === d && (idx == null ? r.item == null : r.item === idx));
    const marca = (d, idx) => { const r = linhaDe(d, idx); return r && r.feito !== false ? r : null; };
    const passados = dias.filter((d) => d <= hoje());
    const feitasSem = porRefeicao ? meus.filter((r) => r.item != null && r.feito !== false && r.data >= seg && r.data <= dias[6]).length : dias.filter((d) => marca(d)).length;
    const totalSem = porRefeicao ? ref.length * passados.length : passados.length;
    const nav = h('div', { class: 'linha', style: 'gap:16px' },
      !antiga && navSemana(off < 4, off > 0, () => desenha(off + 1), () => desenha(off - 1), () => desenha(0)),
      !antiga && botaoImprimir(a, 'Alimentação'), lancar || null);
    const releLista = async () => {
      const novos = await q(sb.from('prescricao_registros').select('*').eq('prescricao_id', p.id).gte('data', somaDias(segundaDe(hoje()), -35)));
      meus.splice(0, meus.length, ...novos.filter((r) => r.prescricao_id === p.id));
    };
    const alterna = async (d, idx, ligar) => {
      const k = d + ':' + idx;
      if (pendentes.has(k) || ligar === !!marca(d, idx)) return;   // deslize pode disparar duas vezes
      pendentes.add(k);
      try {
        const x = linhaDe(d, idx);
        if (ligar) await q(x ? sb.from('prescricao_registros').update({ feito: true }).eq('id', x.id) : sb.from('prescricao_registros').insert({ prescricao_id: p.id, atleta_id: a.id, data: d, item: idx }));
        else if (x && x.obs) await q(sb.from('prescricao_registros').update({ feito: false }).eq('id', x.id));   // guarda a observação
        else if (x) await q(sb.from('prescricao_registros').delete().eq('id', x.id));
        await releLista();
      } finally { pendentes.delete(k); }
      desenha(off, d);
    };
    const salvaObs = async (d, idx, texto) => {
      const x = linhaDe(d, idx), t = texto.trim() || null;
      if (x && !t && x.feito === false) await q(sb.from('prescricao_registros').delete().eq('id', x.id));
      else if (x) await q(sb.from('prescricao_registros').update({ obs: t }).eq('id', x.id));
      else if (t) await q(sb.from('prescricao_registros').insert({ prescricao_id: p.id, atleta_id: a.id, data: d, item: idx, feito: false, obs: t }));
      await releLista(); desenha(off, d);
    };
    // "O que aconteceu nesta refeição?": o atleta conta o que comeu de fato; a equipe lê.
    const obsRef = (x) => {
      if (antiga) return null;
      const r = linhaDe(dia, x.idx), futuro = dia > hoje();
      if (!ehDono) return r?.obs ? h('div', { class: 'ref-obs' }, h('span', { class: 'ref-obs-rot' }, 'O atleta anotou'), h('span', { class: 'pre' }, r.obs)) : null;
      if (futuro) return null;
      const caixa = h('div', { class: 'ref-obs-box' });
      const mostra = () => poe(limpa(caixa), r?.obs
        ? h('div', { class: 'ref-obs' }, h('span', { class: 'ref-obs-rot' }, 'O que aconteceu'), h('span', { class: 'pre' }, r.obs),
            h('button', { type: 'button', class: 'leve mini', onclick: edita }, 'Editar'))
        : h('button', { type: 'button', class: 'leve mini ref-obs-add', onclick: edita }, icone('plus', 14), 'O que aconteceu nesta refeição?'));
      const edita = () => {
        const ta = h('textarea', { rows: 2, placeholder: 'Ex.: comi na padaria, pão na chapa com manteiga; tomei um refrigerante; troquei o arroz por macarrão.' });
        ta.value = r?.obs || '';
        const bt = h('button', { type: 'button', class: 'sec mini', onclick: async () => { bt.disabled = true; try { await salvaObs(dia, x.idx, ta.value); toast('Anotado. O nutricionista vê.'); } finally { bt.disabled = false; } } }, 'Salvar');
        poe(limpa(caixa), h('div', { class: 'ref-obs-form' }, ta, h('div', { class: 'linha', style: 'gap:8px;margin-top:6px' }, bt, h('button', { type: 'button', class: 'leve mini', onclick: mostra }, 'Cancelar'))));
        ta.focus();
      };
      mostra();
      return caixa;
    };
    const direitaRef = (x) => {
      const r = marca(dia, x.idx), futuro = dia > hoje();
      if (ehDono && !futuro) {
        const chk = h('input', { type: 'checkbox', checked: !!r, 'aria-label': `Marcar ${x.nome || 'refeição'} de ${fmtData(dia)} como feita` });
        chk.addEventListener('change', () => alterna(dia, x.idx, chk.checked));
        return h('div', { class: 'sessao-dono' }, deslize(chk, { aoDesfazer: true }));
      }
      return h('span', { class: 'sessao-status' + (r ? '' : ' fraco') }, pontoTexto(r ? ['var(--verde)', 'Feito'] : futuro ? ['#E4DED6', '—'] : ['#E4DED6', 'Não marcado']));
    };
    poe(limpa(card),
      cabecaPresc(p, { doc, podeEditar, editar, encerrar, nav, titulo: antiga ? null : `Semana de ${fmtSemana(seg)}`,
        linhaExtra: antiga ? `${fmtData(p.inicio)} a ${fmtData(p.fim)}` : `${feitasSem} de ${totalSem} ${porRefeicao ? 'refeições feitas' : 'dias no plano'}` }),
      p.texto && h('div', { class: 'comentario', style: 'margin:0 0 16px' }, p.texto),
      !antiga && !porRefeicao && listaDiasAdesao(a, p, { dias, reg: (d) => marca(d), ehDono, recarregar: () => recarregar(off), titulo: 'Alimentação do dia', sub: 'Seguir o plano do dia' }),
      porRefeicao && [
        !antiga && h('div', { class: 'presc-semana dias-alim', role: 'tablist' }, dias.map((d) => {
          const dt = new Date(d + 'T12:00:00'), nFeitas = ref.filter((x) => marca(d, x.idx)).length, temObs = ref.some((x) => linhaDe(d, x.idx)?.obs);
          return h('button', { type: 'button', role: 'tab', 'aria-selected': String(d === dia), class: 'presc-dia' + (d === dia ? ' sel' : '') + (d > hoje() ? ' futuro' : '') + (nFeitas === ref.length ? ' feito' : ''), onclick: () => desenha(off, d) },
            h('span', null, `${DIAS[(dt.getDay() + 6) % 7]} ${dt.getDate()}`), h('span', { class: 'presc-mk' }, d > hoje() ? '' : `${nFeitas}/${ref.length}${temObs ? ' ✎' : ''}`));
        })),
        h('h3', { class: 'presc-sub' }, antiga ? 'Refeições do dia' : `Refeições de ${d2txt(dia)}`),
        h('div', { class: 'lista' }, ref.map((x) => h('div', { class: 'ref-bloco' }, linha(x.horario || '—', x.nome || 'Refeição', x.conteudo, antiga ? null : direitaRef(x)), obsRef(x))))],
      (ROT.some(([k]) => tr[k]) || !antiga) && [h('h3', { class: 'presc-sub' }, 'Treino e prova'),
        ROT.some(([k]) => tr[k]) && h('div', { class: 'lista' }, ROT.filter(([k]) => tr[k]).map(([k, r, t]) => linha(r, t, tr[k]))),
        comentariosProva(a, p, coments.filter((c) => c.prescricao_id === p.id), { ehDono, antiga, recarregar: () => recarregar(off) })],
      sup.length > 0 && [h('h3', { class: 'presc-sub' }, 'Suplementação'), h('div', { class: 'lista' }, sup.map((x) => linha(x.dose || '—', x.nome, x.quando)))],
      !ref.length && !sup.length && !ROT.some(([k]) => tr[k]) && !p.texto && (doc ? h('p', { class: 'mudo' }, 'A orientação está no arquivo original (link acima).') : vazio('Sem orientações listadas.')),
      !antiga && h('div', { class: 'mudo', style: 'font-size:12px;margin-top:12px' }, 'Semanas anteriores: ',
        [4, 3, 2, 1].map((k) => { const s0 = somaDias(segundaDe(hoje()), -7 * k), fimS = somaDias(s0, 6);
          const n = porRefeicao ? meus.filter((r) => r.item != null && r.feito !== false && r.data >= s0 && r.data <= fimS).length : meus.filter((r) => r.item == null && r.data >= s0 && r.data <= fimS).length;
          return `${fmtCurta(s0)} ${n}/${porRefeicao ? ref.length * 7 : 7}`; }).join(' · ')));
  };
  desenha(0);
  return card;
}
// Comentários do atleta sobre como a estratégia funcionou na prova ou no treino longo.
function comentariosProva(a, p, lista, { ehDono, antiga, recarregar }) {
  const caixa = h('div', { class: 'coment-prova' });
  if (ehDono && !antiga) {
    const data = h('input', { type: 'date', value: hoje(), max: hoje() });
    const evento = h('input', { placeholder: 'Qual prova ou treino? (ex.: Longão 25 km, WTR Tijuca)' });
    const texto = h('textarea', { rows: 3, placeholder: 'Como foi? O que comeu e bebeu, como o estômago reagiu, se faltou energia em algum momento.' });
    const bt = h('button', { type: 'button', class: 'sec', onclick: async () => {
      if (!texto.value.trim()) return toast('Escreva como foi.', true);
      bt.disabled = true;
      try { await q(sb.from('prescricao_comentarios').insert({ prescricao_id: p.id, atleta_id: a.id, data: data.value || hoje(), evento: evento.value.trim() || null, texto: texto.value.trim() })); toast('Comentário enviado ao nutricionista.'); recarregar(); }
      finally { bt.disabled = false; }
    } }, 'Enviar comentário');
    poe(caixa, h('div', { class: 'comentario coment-form' }, h('strong', { style: 'display:block;margin-bottom:8px' }, 'Como foi a estratégia na prova ou no treino longo?'),
      h('div', { class: 'linha', style: 'gap:8px;flex-wrap:wrap' }, h('div', { style: 'flex:0 0 170px' }, data), h('div', { style: 'flex:1 1 240px' }, evento)), texto, h('div', { class: 'acoes', style: 'margin-top:8px' }, bt)));
  }
  if (lista.length) poe(caixa, h('div', { class: 'lista' }, lista.map((c) => h('div', { class: 'item rel-item sessao' },
    h('span', { class: 'data' }, h('b', null, String(new Date(c.data + 'T12:00:00').getDate()).padStart(2, '0')), MESES[new Date(c.data + 'T12:00:00').getMonth()].slice(0, 3).toLowerCase()),
    h('div', { class: 'item-txt' }, h('strong', null, c.evento || (ehDono ? 'Seu comentário' : 'Comentário do atleta')), h('div', { class: 'pre', style: 'font-size:14px;margin-top:4px' }, c.texto)),
    (S.perfil.papel === 'admin' || c.autor_id === S.perfil.id) ? h('button', { type: 'button', class: 'icone-bt perigo-ic', title: 'Apagar comentário', 'aria-label': 'Apagar comentário', onclick: async () => { if (!await confirma('Apagar este comentário?', { ok: 'Apagar' })) return; await q(sb.from('prescricao_comentarios').delete().eq('id', c.id)); recarregar(); } }, icone('trash', 16)) : h('span')))));
  else if (!ehDono) poe(caixa, h('p', { class: 'mudo', style: 'font-size:13px' }, 'O atleta ainda não comentou como a estratégia funcionou em prova ou treino longo.'));
  return caixa;
}
const d2txt = (d) => d === hoje() ? 'hoje' : (() => { const dt = new Date(d + 'T12:00:00'); return `${DIAS[(dt.getDay() + 6) % 7].toLowerCase()}, ${dt.getDate()}`; })();

function cartaoPrescricao(a, p, { docs, regs, ehAtleta, podeEditar, antiga, caixa, podeAreas, recarrega }) {
  const doc = docs.find((d) => d.id === p.documento_id);
  const abrirDoc = async () => {
    if (doc.link) { const u = seguroHttps(doc.link); if (u) window.open(u, '_blank', 'noopener'); return; }
    const { data, error } = await sb.storage.from('documentos').createSignedUrl(doc.caminho, 120);
    if (error) return toast(traduzErro(error.message), true);
    window.open(data.signedUrl, '_blank', 'noopener');
  };
  const periodo = `${fmtData(p.inicio)}${p.fim ? ' a ' + fmtData(p.fim) : antiga ? '' : ' · vigente'}`;
  return h('div', { class: 'card presc' + (antiga ? ' antiga' : '') },
    h('div', { class: 'linha entre' },
      h('div', null, h('strong', { class: 'presc-tit' }, p.titulo), h('div', { class: 'mudo', style: 'font-size:13px' }, [AREAS_PRESC[p.area], periodo, p.autor_nome && `por ${p.autor_nome}`].filter(Boolean).join(' · '))),
      podeEditar && h('div', { class: 'linha' },
        h('button', { class: 'leve mini', onclick: () => editorPrescricao(a, caixa, p, podeAreas, recarrega) }, 'Editar'),
        h('button', { class: 'leve mini', onclick: async () => { if (!await confirma('Encerrar? Sai das vigentes e fica no histórico.', { ok: 'Encerrar' })) return; await q(sb.from('prescricoes').update({ ativa: false, fim: p.fim || hoje() }).eq('id', p.id)); toast('Encerrado.'); recarrega(); } }, 'Encerrar'))),
    p.area === 'fisio' && !antiga && temItens(p) && adesaoFisio(a, p, regs, ehAtleta, recarrega),
    temItens(p) && (p.area === 'fisio' ? tabelaExercicios(p.itens) : blocoNutri(p.itens)),
    p.texto && h('div', { class: 'pre presc-texto' }, p.texto),
    doc && h('div', { class: 'acoes', style: 'justify-content:flex-start' }, h('button', { class: 'sec mini', onclick: abrirDoc }, icone('file', 16), ' Abrir o PDF')));
}

// setas de semana (mesmo controle do Calendário): ‹ Esta semana ›
function navSemana(podeVoltar, podeAvancar, voltar, avancar, hoje2, naAtual = !podeAvancar) {
  return h('div', { class: 'nav-mes' },
    h('button', { type: 'button', 'aria-label': 'Semana anterior', title: 'Semana anterior', disabled: !podeVoltar, onclick: voltar }, h('span', { class: 'ic', style: 'transform:rotate(180deg)' }, icone('chevron-right', 16))),
    h('button', { type: 'button', class: 'hoje-bt', disabled: naAtual, onclick: hoje2 }, 'Esta semana'),
    h('button', { type: 'button', 'aria-label': 'Próxima semana', title: 'Próxima semana', disabled: !podeAvancar, onclick: avancar }, icone('chevron-right', 16)));
}
function tabelaExercicios(itens) {
  const ok = (itens || []).filter((x) => x.nome);
  return h('table', { class: 'tabela presc-tab' },
    h('thead', null, h('tr', null, ['Exercício', 'Séries × repetições', 'Carga', 'Vezes por semana', 'Observações', ''].map((t) => h('th', null, t)))),
    h('tbody', null, ok.map((x) => h('tr', null,
      h('td', null, h('strong', null, x.nome)), h('td', null, [x.series, x.reps].filter(Boolean).join(' × ') || '—'), h('td', null, x.carga || '—'),
      h('td', null, x.frequencia ? `${x.frequencia}×` : '—'), h('td', { class: 'mudo' }, x.obs || ''),
      h('td', null, videoDoExercicio(x))))));
}

function blocoNutri(it) {
  const ref = (it.refeicoes || []).filter((x) => x.nome || x.conteudo);
  const sup = (it.suplementos || []).filter((x) => x.nome);
  const tr = it.treino || {};
  const ROT = { pre: 'Antes do treino', durante: 'Durante', pos: 'Depois do treino', hidratacao: 'Hidratação' };
  return h('div', { class: 'presc-nutri' },
    ref.length && [h('h4', null, 'Refeições'), h('table', { class: 'tabela presc-tab' },
      h('thead', null, h('tr', null, ['Horário', 'Refeição', 'O que comer'].map((t) => h('th', null, t)))),
      h('tbody', null, ref.map((x) => h('tr', null, h('td', null, x.horario || '—'), h('td', null, h('strong', null, x.nome || '')), h('td', { class: 'pre' }, x.conteudo || '')))))],
    Object.keys(ROT).some((k) => tr[k]) && [h('h4', null, 'Estratégia para treino e prova'), h('div', { class: 'grade presc-treino' },
      Object.entries(ROT).filter(([k]) => tr[k]).map(([k, l]) => h('div', null, h('div', { class: 'mudo', style: 'font-size:12px' }, l), h('div', { class: 'pre' }, tr[k]))))],
    sup.length && [h('h4', null, 'Suplementação'), h('table', { class: 'tabela presc-tab' },
      h('thead', null, h('tr', null, ['Suplemento', 'Dose', 'Quando'].map((t) => h('th', null, t)))),
      h('tbody', null, sup.map((x) => h('tr', null, h('td', null, h('strong', null, x.nome)), h('td', null, x.dose || '—'), h('td', null, x.quando || '—')))))]);
}

function adesaoFisio(a, p, regs, ehAtleta, recarrega) {
  const seg = segundaDe(hoje());
  const dias = [...Array(7)].map((_, i) => somaDias(seg, i));
  const meus = regs.filter((r) => r.prescricao_id === p.id);
  const feito = (d) => meus.find((r) => r.data === d);
  const alvo = freqAlvo(p);
  const nSem = dias.filter(feito).length;
  const semanas = [1, 2, 3, 4].map((k) => { const s = somaDias(seg, -7 * k); return { s, n: meus.filter((r) => r.data >= s && r.data < somaDias(s, 7)).length }; }).reverse();
  const marca = async (d) => {
    if (!ehAtleta) return;
    if (d > hoje()) return toast('Só dá para marcar hoje ou dias que já passaram.', true);
    const r = feito(d);
    if (r) await q(sb.from('prescricao_registros').delete().eq('id', r.id));
    else await q(sb.from('prescricao_registros').insert({ prescricao_id: p.id, atleta_id: a.id, data: d }));
    recarrega();
  };
  return h('div', { class: 'presc-adesao' },
    h('div', { class: 'linha entre' }, h('strong', { style: 'font-size:14px' }, ehAtleta ? 'Marque os dias em que fez os exercícios' : 'Adesão do atleta'),
      h('span', { class: 'mudo', style: 'font-size:13px' }, alvo ? `${nSem} de ${alvo} nesta semana` : `${nSem} nesta semana`)),
    h('div', { class: 'presc-semana' }, dias.map((d, i) => h(ehAtleta ? 'button' : 'div', {
      type: ehAtleta ? 'button' : null, class: 'presc-dia' + (feito(d) ? ' feito' : '') + (d === hoje() ? ' hoje' : '') + (d > hoje() ? ' futuro' : ''),
      title: fmtData(d), onclick: ehAtleta ? () => marca(d) : null }, h('span', null, DIAS_CURTOS[i]), h('span', { class: 'presc-mk' }, feito(d) ? '✓' : '')))),
    h('div', { class: 'mudo', style: 'font-size:12px;margin-top:6px' }, 'Semanas anteriores: ', semanas.map((w) => `${fmtCurta(w.s)} ${w.n}${alvo ? '/' + alvo : ''}`).join(' · ')));
}

// Linha em Meu treino: exercícios do fisio na semana, com atalho (é ali que o atleta abre todo dia).
async function lembreteExercicios(a, ehDono) {
  const ps = await q(sb.from('prescricoes').select('id,itens,titulo').eq('atleta_id', a.id).eq('area', 'fisio').eq('ativa', true));
  const ativos = ps.filter((p) => (p.itens || []).some((x) => x.nome));
  if (!ativos.length) return null;
  const seg = segundaDe(hoje());
  const regs = await q(sb.from('prescricao_registros').select('data,prescricao_id').eq('atleta_id', a.id).gte('data', seg));
  const p = ativos[0], alvo = freqAlvo(p), n = regs.filter((r) => r.prescricao_id === p.id && r.data >= seg && r.data < somaDias(seg, 7)).length;
  const link = ehDono ? '#/eu/exercicios' : `#/a/${a.id}/exercicios`;
  return h('a', { href: link, class: 'card lembrete-ex', style: 'display:flex;justify-content:space-between;align-items:center;gap:12px;text-decoration:none;color:inherit' },
    h('span', null, h('strong', null, 'Exercícios do fisio'), h('span', { class: 'mudo' }, ` · ${alvo ? `${n} de ${alvo}` : n} nesta semana`)),
    h('span', { class: 'botao leve mini ver-mais' }, ehDono ? 'Marcar' : 'Ver', icone('chevron-right', 14)));
}

function editorPrescricao(a, caixa, p, podeAreas, recarrega) {
  const novo = !p;
  let area = p?.area || podeAreas[0];
  const titulo = h('input', { value: p?.titulo || '', placeholder: area === 'nutri' ? 'Ex.: Plano alimentar — fase de base' : 'Ex.: Protocolo excêntrico — tibial posterior' });
  const inicio = h('input', { type: 'date', value: p?.inicio || hoje() });
  const fim = h('input', { type: 'date', value: p?.fim || '' });
  const texto = h('textarea', { rows: 4, placeholder: 'Orientações em texto livre (opcional)' }); texto.value = p?.texto || '';
  const arq = h('input', { type: 'file', accept: 'application/pdf,image/*' });
  const estr = h('div');
  const selArea = podeAreas.length > 1 && novo ? h('select', { onchange: (e) => { area = e.target.value; desenhaEstr(); } }, podeAreas.map((k) => h('option', { value: k }, AREAS_PRESC[k]))) : null;
  if (selArea) selArea.value = area;
  // linhas editáveis genéricas
  const linhas = (campos, dados, rotuloNovo) => {
    const box = h('div', { class: 'presc-linhas' });
    const addLinha = (v = {}) => {
      const row = h('div', { class: 'presc-linha' }, campos.map(([k, ph, larg, tipo]) => {
        if (tipo === 'exercicio') return campoExercicio(k, ph, larg, v);
        if (tipo === 'video-auto') { const el = h('input', { placeholder: ph, 'data-k': k, type: 'url', style: larg ? `flex:${larg}` : null }); el.value = v[k] ?? ''; return el; }
        const el = tipo === 'area' ? h('textarea', { rows: 2, placeholder: ph, 'data-k': k, style: larg ? `flex:${larg}` : null }) : h('input', { placeholder: ph, 'data-k': k, type: tipo || 'text', style: larg ? `flex:${larg}` : null });
        el.value = v[k] ?? ''; return el;
      }), h('button', { type: 'button', class: 'icone-bt perigo-ic', title: 'Tirar linha', 'aria-label': 'Tirar linha', onclick: () => row.remove() }, icone('x', 16)));
      box.append(row);
      row.querySelector('select.ex-sel')?.dispatchEvent(new Event('change'));
    };
    (dados && dados.length ? dados : [{}]).forEach(addLinha);
    const wrap = h('div', null, box, h('button', { type: 'button', class: 'leve mini', onclick: () => addLinha() }, '+ ' + rotuloNovo));
    wrap.ler = () => [...box.querySelectorAll('.presc-linha')].map((r) => Object.fromEntries([...r.querySelectorAll('[data-k]')].map((el) => [el.dataset.k, el.type === 'number' ? (el.value ? Number(el.value) : null) : el.value.trim()]))).filter((o) => Object.values(o).some((v) => v !== '' && v != null));
    return wrap;
  };
  let lerItens = () => null;
  const desenhaEstr = () => {
    limpa(estr);
    const it = p && p.area === area ? p.itens : null;
    if (area === 'fisio') {
      const ex = linhas([['nome', 'Exercício', 3, 'exercicio'], ['series', 'Séries', 1], ['reps', 'Reps ou tempo', 1], ['carga', 'Carga', 1], ['frequencia', 'x/semana', 1, 'number'], ['obs', 'Observações', 2], ['video', 'Link do vídeo (https://)', 2, 'video-auto']], it, 'exercício');
      poe(estr, h('h4', null, 'Exercícios'), h('p', { class: 'mudo', style: 'font-size:13px' }, 'Escolha na lista e o vídeo de execução já vai junto. Não está na lista? Escolha "Outro" e escreva o nome e, se quiser, o link de um vídeo. O maior "x/semana" vira a meta de adesão: o atleta marca na semana os dias em que fez.'), ex);
      lerItens = () => ex.ler();
    } else {
      const ref = linhas([['horario', 'Horário', 1], ['nome', 'Refeição', 2], ['conteudo', 'O que comer', 5, 'area']], it?.refeicoes, 'refeição');
      const sup = linhas([['nome', 'Suplemento', 3], ['dose', 'Dose', 2], ['quando', 'Quando', 3]], it?.suplementos, 'suplemento');
      const ROT = { pre: 'Antes do treino', durante: 'Durante (treino longo e prova)', pos: 'Depois do treino', hidratacao: 'Hidratação' };
      const tr = Object.fromEntries(Object.keys(ROT).map((k) => { const t = h('textarea', { rows: 2 }); t.value = it?.treino?.[k] || ''; return [k, t]; }));
      poe(estr, h('h4', null, 'Refeições'), ref, h('h4', null, 'Estratégia para treino e prova'),
        h('div', { class: 'grade' }, Object.entries(ROT).map(([k, l]) => h('label', null, l, tr[k]))), h('h4', null, 'Suplementação'), sup);
      lerItens = () => ({ refeicoes: ref.ler(), treino: Object.fromEntries(Object.entries(tr).map(([k, t]) => [k, t.value.trim()]).filter(([, v]) => v)), suplementos: sup.ler() });
    }
  };
  desenhaEstr();
  const bt = h('button', { onclick: async () => {
    if (!titulo.value.trim()) return toast('Dê um título.', true);
    bt.disabled = true;
    try {
      let documento_id = p?.documento_id || null;
      const file = arq.files[0];
      if (file) {
        if (file.size > 20 * 1024 * 1024) return toast('Arquivo maior que 20 MB.', true);
        const nome = file.name.normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(-80);
        const caminho = `${a.id}/${crypto.randomUUID()}-${nome}`;
        const { error } = await sb.storage.from('documentos').upload(caminho, file, { upsert: false, contentType: file.type || undefined });
        if (error) return toast('Falha no envio: ' + traduzErro(error.message), true);
        const { data: d, error: e2 } = await sb.from('documentos').insert({ atleta_id: a.id, titulo: titulo.value.trim(), tipo: area === 'nutri' ? 'dieta' : 'exercicios', area, caminho, visivel_atleta: true, visivel_equipe: true }).select('id').single();
        if (e2) { await sb.storage.from('documentos').remove([caminho]); return toast(traduzErro(e2.message), true); }
        documento_id = d.id;
      }
      if (modo === 'pdf' && !documento_id) return toast('Escolha o arquivo da dieta.', true);
      const reg = { titulo: titulo.value.trim(), inicio: inicio.value || hoje(), fim: fim.value || null, texto: texto.value.trim() || null, itens: modo === 'pdf' ? (p?.itens || null) : lerItens(), documento_id };
      const r = novo ? await sb.from('prescricoes').insert({ atleta_id: a.id, area, ...reg }) : await sb.from('prescricoes').update(reg).eq('id', p.id);
      if (r.error) return toast(traduzErro(r.error.message), true);
      toast(novo ? 'Registrado.' : 'Alterações salvas.');
      recarrega();
    } finally { bt.disabled = false; }
  } }, novo ? 'Registrar' : 'Salvar alterações');
  // Novo: primeiro a escolha (anexar o PDF pronto ou preencher no app). Editar: formulário direto, com o PDF no topo.
  let modo = novo ? null : 'form';
  const nomeArq = h('span', { class: 'mudo', style: 'font-size:13px' }, p?.documento_id ? 'Já tem um arquivo. Escolha outro só se quiser trocar.' : 'PDF ou imagem, até 20 MB.');
  arq.addEventListener('change', () => { nomeArq.textContent = arq.files[0] ? arq.files[0].name : 'PDF ou imagem, até 20 MB.'; if (arq.files[0] && !titulo.value.trim()) titulo.value = arq.files[0].name.replace(/\.[^.]+$/, ''); });
  const zonaArq = () => h('div', { class: 'presc-anexo' }, icone('file', 20), h('div', null, h('strong', null, p?.documento_id ? 'Trocar o arquivo' : (area === 'nutri' ? 'Anexar a dieta' : 'Anexar os exercícios')), nomeArq), arq);
  const cab = () => [h('h2', null, novo ? TELA_PRESC[area].novo : `Editar: ${TELA_PRESC[area].tit.toLowerCase()}`)];
  const grade = () => h('div', { class: 'grade' }, selArea ? h('label', null, 'Área', selArea) : h('div', null, h('div', { class: 'mudo', style: 'font-size:12px' }, 'Área'), chipArea(area)),
      h('label', null, 'Título', titulo), h('label', null, 'Início', inicio), h('label', null, 'Fim (opcional)', fim));
  const rodape = () => h('div', { class: 'acoes' }, bt, h('button', { type: 'button', class: 'leve', onclick: () => limpa(caixa) }, 'Cancelar'));
  const desenhaTela = () => {
    if (!modo) return poe(limpa(caixa), h('div', { class: 'card novo-rel presc-editor' }, ...cab(),
      h('p', { class: 'mudo' }, 'Como você quer enviar? O atleta e a equipe vinculada veem.'),
      h('div', { class: 'presc-escolha' },
        h('button', { type: 'button', class: 'presc-opcao', onclick: () => { modo = 'pdf'; desenhaTela(); } }, icone('file', 22), h('strong', null, area === 'nutri' ? 'Anexar a dieta em PDF' : 'Anexar em PDF'), h('span', null, 'Já tem o arquivo pronto. Leva 30 segundos.')),
        h('button', { type: 'button', class: 'presc-opcao', onclick: () => { modo = 'form'; desenhaTela(); } }, icone('edit', 22), h('strong', null, area === 'nutri' ? 'Preencher a dieta no app' : 'Preencher no app'), h('span', null, area === 'nutri' ? 'Refeição por refeição. O atleta marca cada uma e conta o que comeu.' : 'Exercício por exercício, com vídeo. O atleta marca os dias.'))),
      h('div', { class: 'acoes' }, h('button', { type: 'button', class: 'leve', onclick: () => limpa(caixa) }, 'Cancelar'))));
    if (modo === 'pdf') return poe(limpa(caixa), h('div', { class: 'card novo-rel presc-editor' }, ...cab(),
      zonaArq(), grade(), h('h4', null, 'Recado para o atleta (opcional)'), texto,
      h('p', { class: 'mudo', style: 'font-size:13px' }, 'Com o PDF, o atleta marca o dia inteiro como feito.'),
      h('button', { type: 'button', class: 'leve mini', onclick: () => { modo = 'form'; desenhaTela(); } }, 'Preencher no app'),
      rodape()));
    poe(limpa(caixa), h('div', { class: 'card novo-rel presc-editor' }, ...cab(),
    zonaArq(),
    grade(),
    estr,
    h('h4', null, 'Texto livre'), texto,
    rodape()));
  };
  desenhaTela();
  caixa.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
}

// ---- Fotos da avaliação física (autorização própria; veem atleta, admin, nutrição e treino)
const ANGULOS = { frente: 'Frente', costas: 'Costas', perfil_direito: 'Perfil direito', perfil_esquerdo: 'Perfil esquerdo', outro: 'Outro' };
const SEQ_ANGULOS = ['frente', 'costas', 'perfil_direito', 'perfil_esquerdo'];
const TEXTO_FOTOS = `Para acompanhar a evolução da sua composição corporal, a avaliação física pode incluir fotos padronizadas (frente, costas e os dois perfis), tiradas pela Daiane Santos.

Para que servem: exclusivamente para acompanhar a sua evolução dentro da Aprumo. As fotos nunca são usadas em redes sociais, divulgação, materiais de aula ou qualquer uso público, nem mesmo com o rosto coberto.

Quem vê: você, a Daiane e os profissionais de nutrição e de treino vinculados a você. Os demais profissionais da equipe não têm acesso.

Como ficam guardadas: em uma área privada do sistema, separada dos outros documentos. Elas só abrem por um link temporário para quem tem permissão. Antes do envio, o app reduz a foto e remove os dados do arquivo (como localização e modelo do aparelho). A foto é apagada do aparelho usado na captura depois do envio.

Como é feita: com roupa de treino (top e short ou bermuda), sem nudez, em local reservado.

Você escolhe: as fotos são opcionais, e a avaliação física pode ser feita sem elas. Você pode retirar a autorização a qualquer momento aqui no app. A equipe deixa de ver as fotos na hora, e a Daiane apaga os arquivos em até 7 dias.`;

// ---- Foto de perfil: avatares/<id do usuário>.jpg, aberta por link temporário (guardado 50 min). Sem foto, ficam as iniciais.
const FOTOS_PERFIL = new Map();
let _filaFotos = null;
function avatar(nome, uid, cls = '', o = {}) {
  const { tag = 'span', busca = true, ...attrs } = o;
  const el = h(tag, { ...attrs, class: ('avatar ' + cls).trim(), 'data-uid': uid || null }, iniciais(nome));
  if (uid && busca) pedeFoto(el, uid);
  return el;
}
// a minha: só busca se eu já enviei uma foto
const meuAvatar = (nome, cls = '', o = {}) => avatar(nome, S.session?.user?.id, cls, { ...o, busca: !!S.perfil?.foto_em });
function aplicaFoto(el, url) {
  if (url) { el.style.backgroundImage = `url("${url}")`; el.classList.add('com-foto'); }
  else { el.style.backgroundImage = ''; el.classList.remove('com-foto'); }
}
function pedeFoto(el, uid) {
  const c = FOTOS_PERFIL.get(uid);
  if (c && c.ate > Date.now()) return aplicaFoto(el, c.url);
  if (!_filaFotos) { _filaFotos = new Map(); queueMicrotask(buscaFotos); }
  if (!_filaFotos.has(uid)) _filaFotos.set(uid, []);
  _filaFotos.get(uid).push(el);
}
async function buscaFotos() {
  const fila = _filaFotos; _filaFotos = null;
  const uids = [...fila.keys()];
  let res = [];
  try { const { data } = await sb.storage.from('avatares').createSignedUrls(uids.map((u) => `${u}.jpg`), 3600); res = data || []; } catch (_) { /* sem a migração 041: ficam as iniciais */ }
  uids.forEach((u, i) => {
    const r = res[i];
    const url = r && !r.error && r.signedUrl ? r.signedUrl : null;
    FOTOS_PERFIL.set(u, { url, ate: Date.now() + (url ? 50 : 10) * 60e3 });
    fila.get(u).forEach((el) => aplicaFoto(el, url));
  });
}
async function preparaAvatar(file) {
  // recorta o meio em quadrado, reduz para 512 px e regrava em JPEG (sai EXIF/GPS)
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const lado = Math.min(bmp.width, bmp.height), t = Math.min(512, lado);
    const c = document.createElement('canvas'); c.width = c.height = t;
    c.getContext('2d').drawImage(bmp, (bmp.width - lado) / 2, (bmp.height - lado) / 2, lado, lado, 0, 0, t, t);
    return await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.86));
  } catch (_) { return null; }
}
// Janela de recorte: arrastar para posicionar, controle (ou pinça/roda do mouse) para aproximar.
// Devolve o JPEG quadrado de 512 px, 'cancelou', ou null se a imagem não abrir.
async function recortaFoto(file) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (_) { return null; }
  return new Promise((resolve) => {
    const V = Math.min(320, window.innerWidth - 88);
    const dpr = window.devicePixelRatio || 1;
    const tela = h('canvas', { class: 'recorte-tela', width: Math.round(V * dpr), height: Math.round(V * dpr), style: `width:${V}px;height:${V}px`, 'aria-label': 'Arraste para posicionar a foto' });
    const ctx = tela.getContext('2d');
    const min = V / Math.min(bmp.width, bmp.height), max = min * 4;
    let esc = min, x = (V - bmp.width * esc) / 2, y = (V - bmp.height * esc) / 2;
    const prende = () => {
      x = Math.min(0, Math.max(V - bmp.width * esc, x));
      y = Math.min(0, Math.max(V - bmp.height * esc, y));
    };
    const desenha = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, V, V);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bmp, x, y, bmp.width * esc, bmp.height * esc);
      ctx.beginPath(); ctx.rect(0, 0, V, V); ctx.arc(V / 2, V / 2, V / 2 - 1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(30, 26, 23, .55)'; ctx.fill('evenodd');
    };
    const zoom = (novo, cx = V / 2, cy = V / 2) => {
      novo = Math.min(max, Math.max(min, novo));
      x = cx - (cx - x) * (novo / esc); y = cy - (cy - y) * (novo / esc); esc = novo;
      prende(); desenha(); faixa.value = String(Math.round(((esc - min) / (max - min)) * 100));
    };
    const faixa = h('input', { type: 'range', min: '0', max: '100', value: '0', class: 'recorte-zoom', 'aria-label': 'Aproximar',
      oninput: () => zoom(min + (max - min) * (Number(faixa.value) / 100)) });
    // arrastar com um dedo/mouse; pinça com dois dedos
    const toques = new Map(); let pinca = null;
    const pos = (e) => { const r = tela.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    tela.addEventListener('pointerdown', (e) => { tela.setPointerCapture(e.pointerId); toques.set(e.pointerId, pos(e)); if (toques.size === 2) { const [a, b] = [...toques.values()]; pinca = { d: Math.hypot(a.x - b.x, a.y - b.y), esc }; } });
    tela.addEventListener('pointermove', (e) => {
      if (!toques.has(e.pointerId)) return;
      const ant = toques.get(e.pointerId), at = pos(e); toques.set(e.pointerId, at);
      if (toques.size === 2 && pinca) { const [a, b] = [...toques.values()]; zoom(pinca.esc * (Math.hypot(a.x - b.x, a.y - b.y) / pinca.d), (a.x + b.x) / 2, (a.y + b.y) / 2); }
      else if (toques.size === 1) { x += at.x - ant.x; y += at.y - ant.y; prende(); desenha(); }
    });
    const solta = (e) => { toques.delete(e.pointerId); if (toques.size < 2) pinca = null; };
    tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta);
    tela.addEventListener('wheel', (e) => { e.preventDefault(); const p0 = pos(e); zoom(esc * Math.exp(-e.deltaY * 0.0015), p0.x, p0.y); }, { passive: false });

    const antes = document.activeElement;
    const fecha = (v) => { fundo.classList.add('saindo'); setTimeout(() => fundo.remove(), 180); document.removeEventListener('keydown', tecla, true); antes?.focus?.(); bmp.close?.(); resolve(v); };
    const usar = () => {
      const lado = V / esc, t = Math.min(512, Math.round(lado));
      const c = document.createElement('canvas'); c.width = c.height = t;
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(bmp, -x / esc, -y / esc, lado, lado, 0, 0, t, t);
      c.toBlob((b) => fecha(b || null), 'image/jpeg', 0.86);
    };
    const btOk = h('button', { type: 'button', onclick: usar }, 'Usar foto');
    const caixa = h('div', { class: 'modal recorte', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'rec-tit' },
      h('h2', { id: 'rec-tit' }, 'Ajustar foto'),
      h('p', { class: 'mudo' }, 'Arraste para posicionar. Use o controle para aproximar.'),
      tela,
      h('div', { class: 'recorte-faixa' }, icone('search', 16), faixa),
      h('div', { class: 'modal-acoes' }, h('button', { type: 'button', class: 'leve', onclick: () => fecha('cancelou') }, 'Cancelar'), btOk));
    const fundo = h('div', { class: 'modal-fundo', onmousedown: (e) => { if (e.target === fundo) fecha('cancelou'); } }, caixa);
    const tecla = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecha('cancelou'); }
      if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); usar(); }
    };
    document.addEventListener('keydown', tecla, true);
    document.body.append(fundo);
    desenha(); btOk.focus();
  });
}

// Bloco "Foto de perfil": em Meu perfil (atleta) e em Minha conta (todos)
function blocoFoto() {
  const uid = S.session.user.id;
  const nome = S.perfil?.nome || S.atleta?.nome || S.session.user.email;
  const atualiza = () => {
    const tem = !!S.perfil?.foto_em;
    bt.lastChild.textContent = tem ? 'Trocar foto' : 'Enviar foto';
    tirar.hidden = !tem;
    document.querySelectorAll(`.avatar[data-uid="${uid}"]`).forEach((el) => (tem ? pedeFoto(el, uid) : aplicaFoto(el, null)));
  };
  const arq = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
    const f = arq.files[0]; arq.value = ''; if (!f) return;
    if (!/^image\//.test(f.type)) return toast('Escolha uma imagem (JPG, PNG ou HEIC).', true);
    bt.disabled = true;
    try {
      const blob = await recortaFoto(f);
      if (blob === 'cancelou') return;
      if (!blob) return toast('Não deu para ler esta imagem. Tente outra, em JPG ou PNG.', true);
      const up = await sb.storage.from('avatares').upload(`${uid}.jpg`, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '60' });
      if (up.error) return toast(traduzErro(up.error.message), true);
      const quando = new Date().toISOString();
      const { error } = await sb.from('perfis').update({ foto_em: quando }).eq('id', uid);
      if (error) return toast(traduzErro(error.message), true);
      if (S.perfil) S.perfil.foto_em = quando;
      FOTOS_PERFIL.delete(uid); atualiza(); toast('Foto atualizada.');
    } finally { bt.disabled = false; }
  } });
  const bt = h('button', { type: 'button', class: 'sec mini', onclick: () => arq.click() }, icone('upload', 16), h('span', null, 'Enviar foto'));
  const tirar = h('button', { type: 'button', class: 'icone-bt perigo-ic', title: 'Tirar foto', 'aria-label': 'Tirar foto', onclick: async () => {
    if (!(await confirma('Tirar a sua foto? Voltam a aparecer as suas iniciais.', { ok: 'Tirar foto', perigo: true }))) return;
    await sb.storage.from('avatares').remove([`${uid}.jpg`]);
    const { error } = await sb.from('perfis').update({ foto_em: null }).eq('id', uid);
    if (error) return toast(traduzErro(error.message), true);
    if (S.perfil) S.perfil.foto_em = null;
    FOTOS_PERFIL.set(uid, { url: null, ate: Date.now() + 864e5 }); atualiza(); toast('Foto retirada.');
  } }, icone('trash', 18));
  const el = h('div', { class: 'foto-perfil' }, meuAvatar(nome, 'g80'),
    h('div', { class: 'foto-perfil-txt' }, h('strong', null, 'Foto de perfil'),
      h('div', { class: 'mudo' }, 'Aparece no lugar das suas iniciais, para você e para a equipe.'),
      h('div', { class: 'linha', style: 'gap:8px;margin-top:12px' }, bt, tirar, arq)));
  atualiza();
  return el;
}

async function preparaFoto(file) {
  // Reduz e regrava em JPEG: tira os metadados (EXIF/GPS) e o arquivo fica leve.
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
    if (blob) return blob;
  } catch (_) { /* navegador sem suporte: segue para o aviso */ }
  return null;
}

function modoFotos(a) {
  if (S.perfil?.papel === 'admin') return 'admin';
  if (S.atleta && S.atleta.id === a.id) return 'atleta';
  if (minhasAreas().some((x) => ['nutri', 'treino'].includes(x))) return 'prof';
  return null;
}

async function secaoFotos(a, box) {
  const modo = modoFotos(a);
  if (!modo) return;
  const [at] = await q(sb.from('atletas').select('consentimento_fotos_em').eq('id', a.id));
  const autorizado = at?.consentimento_fotos_em || null;
  const fotos = await q(sb.from('avaliacao_fotos').select('*').eq('atleta_id', a.id).order('data', { ascending: false }));
  const urls = {};
  if (fotos.length) {
    const { data } = await sb.storage.from('fotos').createSignedUrls(fotos.map((f) => f.caminho), 600);
    (data || []).forEach((x) => { urls[x.path] = x.signedUrl; });
  }
  const recarrega = () => secaoFotos(a, box);
  const aviso = h('details', { class: 'guia' }, h('summary', null, 'Aviso de privacidade das fotos'), h('div', { class: 'pre', style: 'margin-top:.5rem' }, TEXTO_FOTOS));
  const partes = [h('h2', null, 'Fotos da avaliação')];

  if (modo === 'atleta') {
    if (autorizado) {
      partes.push(h('p', null, `Você autorizou as fotos em ${fmtDataHora(autorizado)}.`), aviso,
        h('div', { class: 'acoes' }, h('button', { class: 'sec', onclick: async () => {
          if (!confirm('Retirar a autorização? A equipe deixa de ver as fotos agora, e a Daiane apaga os arquivos em até 7 dias.')) return;
          await q(sb.from('atletas').update({ consentimento_fotos_em: null }).eq('id', a.id)); a.consentimento_fotos_em = null; toast('Autorização retirada.'); recarrega();
        } }, 'Retirar autorização')));
    } else {
      const chk = h('input', { type: 'checkbox', id: 'aceite-fotos' });
      partes.push(h('p', null, 'As fotos são opcionais. Leia como elas são usadas e decida.'),
        h('div', { class: 'briefing-box pre', style: 'margin:.75rem 0' }, TEXTO_FOTOS),
        h('label', { class: 'check', for: 'aceite-fotos' }, chk, 'Li e autorizo as fotos da avaliação física nas condições acima.'),
        h('div', { class: 'acoes' }, h('button', { onclick: async () => {
          if (!chk.checked) return toast('Marque a caixa para autorizar.', true);
          const agora = new Date().toISOString();
          await q(sb.from('atletas').update({ consentimento_fotos_em: agora }).eq('id', a.id)); a.consentimento_fotos_em = agora; toast('Autorização registrada.'); recarrega();
        } }, 'Autorizar fotos')));
    }
  } else if (!autorizado) {
    partes.push(h('p', { class: 'mudo' }, modo === 'admin'
      ? 'O atleta ainda não autorizou as fotos (ou retirou a autorização). Ele autoriza no app, na aba Avaliação física. Sem autorização, o envio fica bloqueado.'
      : 'O atleta não autorizou fotos da avaliação.'));
    if (modo === 'admin' && fotos.length) partes.push(h('div', { class: 'card', style: 'border-color:var(--vermelho,#A81218)' },
      h('strong', null, `Há ${fotos.length} foto(s) guardada(s) sem autorização vigente.`),
      h('p', { class: 'mudo' }, 'A equipe e o atleta já não as veem. Apague em até 7 dias, como diz o aviso de privacidade.'),
      h('button', { onclick: async () => { if (!confirm(`Apagar definitivamente as ${fotos.length} fotos? Não dá para desfazer.`)) return; await apagaFotos(fotos); recarrega(); } }, 'Apagar todas as fotos')));
  } else {
    partes.push(h('p', { class: 'mudo' }, `Autorizadas pelo atleta em ${fmtDataHora(autorizado)}. Veem: o atleta, a administração, nutrição e treino.`));
    if (modo === 'admin') {
      const data = h('input', { type: 'date', value: hoje() });
      const ang = h('select', null, h('option', { value: 'seq' }, 'Em sequência: frente, costas, perfil direito, perfil esquerdo'), Object.entries(ANGULOS).map(([k, l]) => h('option', { value: k }, l)));
      const arq = h('input', { type: 'file', accept: 'image/*', multiple: true });
      const bt = h('button', { onclick: async () => {
        const files = [...arq.files];
        if (!files.length) return toast('Escolha as fotos.', true);
        bt.disabled = true; bt.textContent = 'Enviando…';
        let ok = 0;
        try {
          for (const [i, file] of files.entries()) {
            const blob = await preparaFoto(file);
            if (!blob) { toast(`Não consegui preparar ${file.name}. Tente outro formato (JPG).`, true); continue; }
            const caminho = `${a.id}/${crypto.randomUUID()}.jpg`;
            const { error } = await sb.storage.from('fotos').upload(caminho, blob, { contentType: 'image/jpeg', upsert: false });
            if (error) { toast(traduzErro(error.message), true); continue; }
            const angulo = ang.value === 'seq' ? (SEQ_ANGULOS[i] || 'outro') : ang.value;
            const r = await sb.from('avaliacao_fotos').insert({ atleta_id: a.id, data: data.value || hoje(), angulo, caminho });
            if (r.error) { await sb.storage.from('fotos').remove([caminho]); toast(traduzErro(r.error.message), true); continue; }
            ok++;
          }
        } finally { bt.disabled = false; bt.textContent = 'Enviar fotos'; }
        if (ok) { toast(`${ok} foto(s) enviada(s). Agora apague do celular.`); recarrega(); }
      } }, 'Enviar fotos');
      partes.push(h('div', { class: 'grade', style: 'align-items:end' },
        h('label', null, 'Data', data), h('label', null, 'Ângulo', ang), h('label', null, 'Fotos', arq)),
        h('p', { class: 'mudo', style: 'font-size:.85rem' }, 'Em sequência: escolha as quatro fotos na ordem frente, costas, perfil direito, perfil esquerdo. O app reduz a foto e remove localização e dados do aparelho antes de enviar.'),
        h('div', { class: 'acoes' }, bt));
    }
    partes.push(aviso);
  }

  if (fotos.length && (autorizado || modo === 'admin')) partes.push(galeriaFotos(fotos, urls, modo === 'admin' ? async (f) => { if (!confirm('Apagar esta foto? Não dá para desfazer.')) return; await apagaFotos([f]); recarrega(); } : null));
  else if (autorizado && modo !== 'atleta') partes.push(vazio('Nenhuma foto enviada ainda.'));
  poe(limpa(box), h('div', { class: 'card nao-imprime fotos-av' }, partes));
}

async function apagaFotos(lista) {
  const { error } = await sb.storage.from('fotos').remove(lista.map((f) => f.caminho));
  if (error) return toast(traduzErro(error.message), true);
  await q(sb.from('avaliacao_fotos').delete().in('id', lista.map((f) => f.id)));
  toast('Foto(s) apagada(s).');
}

function galeriaFotos(fotos, urls, apagar) {
  const datas = [...new Set(fotos.map((f) => f.data))].sort();
  const img = (f) => f ? h('figure', { class: 'foto' },
    h('a', { href: urls[f.caminho] || '#', target: '_blank', rel: 'noopener' }, h('img', { src: urls[f.caminho] || '', alt: `${ANGULOS[f.angulo]} em ${fmtData(f.data)}`, loading: 'lazy', draggable: 'false' })),
    h('figcaption', null, ANGULOS[f.angulo] || f.angulo, apagar && h('button', { class: 'leve mini', onclick: () => apagar(f) }, 'Apagar'))) : h('figure', { class: 'foto vazia' }, h('div', null, '—'));
  const ordem = (lst) => [...lst].sort((x, y) => (Object.keys(ANGULOS).indexOf(x.angulo) - Object.keys(ANGULOS).indexOf(y.angulo)));
  const caixa = h('div');
  const porData = h('div', null, [...datas].reverse().map((d) => h('div', { class: 'fotos-dia' }, h('h3', null, fmtData(d)), h('div', { class: 'fotos-grade' }, ordem(fotos.filter((f) => f.data === d)).map(img)))));
  if (datas.length < 2) return poe(caixa, porData);
  const selA = h('select', null, datas.map((d) => h('option', { value: d }, fmtData(d))));
  const selB = h('select', null, datas.map((d) => h('option', { value: d }, fmtData(d))));
  selA.value = datas[0]; selB.value = datas[datas.length - 1];
  const comp = h('div');
  const desenhaComp = () => {
    const angs = SEQ_ANGULOS.concat('outro').filter((k) => fotos.some((f) => f.angulo === k && [selA.value, selB.value].includes(f.data)));
    poe(limpa(comp), angs.map((k) => h('div', { class: 'fotos-par' }, h('div', { class: 'mudo' }, ANGULOS[k]),
      h('div', { class: 'fotos-grade dois' }, img(fotos.find((f) => f.angulo === k && f.data === selA.value)), img(fotos.find((f) => f.angulo === k && f.data === selB.value))))));
  };
  selA.onchange = desenhaComp; selB.onchange = desenhaComp; desenhaComp();
  return poe(caixa, h('div', { class: 'fotos-comparar' }, h('h3', null, 'Comparar'), h('div', { class: 'linha' }, selA, h('span', null, '×'), selB), comp), h('h3', { style: 'margin-top:1.2rem' }, 'Todas as fotos'), porData);
}

// ── Ciclo menstrual (044, pedido da Daiane em 02/12/2026) ────────────────────────────────
// Atletas do sexo feminino registram cada menstruação (cólica, como se sentem, impacto no treino).
// O app calcula a fase e a próxima menstruação prevista; o treinador vê o aviso na planilha.
// Dado de saúde: só a atleta, a admin e, se ela autorizar, treino, fisioterapia e nutrição vinculados.
const CICLO_SITUACAO = [['regular', 'Menstruo todo mês, com ciclo regular'], ['irregular', 'Menstruo, mas o ciclo é irregular'], ['contraceptivo_continuo', 'Uso contraceptivo contínuo e não menstruo'], ['sem_menstruacao', 'Não menstruo (outro motivo)'], ['prefiro_nao', 'Prefiro não informar']];
const CICLO_SINTOMAS = [['tudo_bem', 'Tudo bem: normal, forte'], ['colica', 'Cólica'], ['fluxo_intenso', 'Fluxo intenso'], ['cansaco', 'Cansaço'], ['dor_cabeca', 'Dor de cabeça'], ['enjoo', 'Enjoo'], ['inchaco', 'Inchaço'], ['dor_lombar', 'Dor lombar'], ['tontura', 'Tontura ou fraqueza'], ['humor', 'Irritabilidade ou humor baixo'], ['sono_ruim', 'Sono ruim']];
const CICLO_IMPACTO = { normal: 'Treinei normal', reduzir: 'Precisei reduzir', nao_treinar: 'Não consegui treinar' };
const difDias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const SEM_PREVISAO = ['contraceptivo_continuo', 'sem_menstruacao', 'prefiro_nao'];
// Nível de disfunção que o ciclo gera (para adequar o treino): 0 nenhum · 1 leve · 2 moderado · 3 alto.
const NIVEL_CICLO = [['Sem impacto', 'var(--verde)'], ['Leve', '#B8A23A'], ['Moderado', '#D9822B'], ['Alto', '#B3261E']];
function nivelRegistro(r) {
  if (r.impacto === 'nao_treinar' || (r.colica ?? 0) >= 8) return 3;
  if (r.impacto === 'reduzir' || (r.colica ?? 0) >= 6) return 2;
  if ((r.sintomas || []).includes('tudo_bem') && (r.colica ?? 0) <= 2) return 0;
  if ((r.colica ?? 0) >= 3 || (r.sintomas || []).some((k) => k !== 'tudo_bem')) return 1;
  return r.colica == null && !r.impacto && !(r.sintomas || []).length ? null : 0;
}
// Em que ponto do ciclo cai cada prova futura (estimativa pela média).
function provasNoCiclo(c, provas) {
  if (c.semPrevisao || !c.ultimo) return [];
  return (provas || []).filter((p) => p.data >= hoje() && difDias(hoje(), p.data) <= 200).map((p) => {
    const dia = (((difDias(c.ultimo, p.data)) % c.media) + c.media) % c.media + 1;
    const tipo = dia <= c.durMenst ? 'menstruação' : dia >= c.media - 4 ? 'TPM' : null;
    return tipo && { p, dia, tipo };
  }).filter(Boolean);
}

function calcCiclo(perfil, regs) {
  const lista = [...(regs || [])].sort((x, y) => y.inicio.localeCompare(x.inicio));
  const intervalos = lista.slice(0, 7).map((r, i, arr) => arr[i + 1] && difDias(arr[i + 1].inicio, r.inicio)).filter((n) => n >= 15 && n <= 60).slice(0, 6);
  const media = intervalos.length ? Math.round(intervalos.reduce((s, n) => s + n, 0) / intervalos.length) : (perfil?.duracao_ciclo || 28);
  const durs = lista.filter((r) => r.fim).slice(0, 6).map((r) => difDias(r.inicio, r.fim) + 1);
  const durMenst = durs.length ? Math.round(durs.reduce((s, n) => s + n, 0) / durs.length) : (perfil?.duracao_menstruacao || 5);
  const recentes = lista.slice(0, 3);
  const colicas = recentes.map((r) => r.colica).filter((n) => n != null);
  const colicaMedia = colicas.length ? Math.round(colicas.reduce((s, n) => s + n, 0) / colicas.length) : null;
  const impactos = recentes.map((r) => r.impacto).filter(Boolean);
  const impactoComum = ['nao_treinar', 'reduzir', 'normal'].find((k) => impactos.filter((x) => x === k).length * 2 >= impactos.length && impactos.includes(k)) || null;
  const niveis = recentes.map(nivelRegistro).filter((n) => n != null).sort((x, y) => x - y);
  const nivel = niveis.length ? niveis[Math.floor((niveis.length - 1) / 2) + (niveis.length % 2 ? 0 : 1)] : null;   // mediana, puxando para o maior
  const base = { lista, media, durMenst, colicaMedia, impactoComum, nivel, baseCalc: intervalos.length ? `média dos últimos ${intervalos.length} ciclo${intervalos.length > 1 ? 's' : ''}` : 'duração informada' };
  if (!lista.length || SEM_PREVISAO.includes(perfil?.situacao)) return { ...base, semPrevisao: true };
  const ultimo = lista[0].inicio, dia = difDias(ultimo, hoje()) + 1;
  let proxima = somaDias(ultimo, media);
  while (proxima < hoje() && dia <= media + 10) proxima = somaDias(proxima, media);
  const atrasada = dia > media + 3 && dia <= media + 10 ? dia - media : 0;
  const naMenstruacao = lista[0].fim ? hoje() <= lista[0].fim : dia <= durMenst;
  const fase = dia > media + 10 ? null : naMenstruacao ? 'Menstruação' : dia >= media - 4 ? 'Pré-menstrual' : dia <= media - 16 ? 'Folicular' : dia <= media - 12 ? 'Ovulatória (estimada)' : 'Lútea';
  // janelas previstas nas próximas 6 semanas
  const janelas = [];
  for (let ini = proxima, k = 0; k < 3 && ini <= somaDias(hoje(), 42); ini = somaDias(ini, media), k++) janelas.push([ini, somaDias(ini, durMenst - 1)]);
  return { ...base, ultimo, dia: dia <= media + 10 ? dia : null, fase, proxima: dia <= media + 10 ? proxima : null, atrasada, naMenstruacao, janelas, irregular: perfil?.situacao === 'irregular' };
}
const pesoCiclo = (c) => (c.nivel ?? 0) >= 2;

async function carregaCiclo(a) {
  const [per, regs, provas] = await Promise.all([
    q(sb.from('ciclo_perfil').select('*').eq('atleta_id', a.id)),
    q(sb.from('ciclo_registros').select('*').eq('atleta_id', a.id).order('inicio', { ascending: false }).limit(24)),
    q(sb.from('provas').select('id,nome,data,funcao,prioridade').eq('atleta_id', a.id).gte('data', hoje()).order('data').limit(20)),
  ]);
  return { perfil: per[0] || null, regs, provas };
}
const podeVerCicloTela = (a) => a.sexo === 'F' && (S.perfil.papel === 'admin' || (S.perfil.papel === 'atleta' && S.atleta?.id === a.id) || minhasAreas().some((x) => ['treino', 'fisio', 'nutri'].includes(x)));

// Texto para quem prescreve: o que fazer com a informação.
function orientacaoCiclo(c, { curta } = {}) {
  if (c.semPrevisao) return null;
  const hist = [c.nivel != null && `impacto ${NIVEL_CICLO[c.nivel][0].toLowerCase()}`, c.colicaMedia != null && `cólica ${c.colicaMedia}/10`, c.impactoComum && { normal: 'treinou normal', reduzir: 'precisou reduzir o treino', nao_treinar: 'não conseguiu treinar' }[c.impactoComum]].filter(Boolean).join(', ');
  const j = c.janelas?.[0], intervalo = j && `${fmtCurta(j[0])} a ${fmtCurta(j[1])}`;
  if (c.naMenstruacao) return `Menstruada agora (dia ${c.dia}).${hist ? ` Nos últimos ciclos: ${hist}.` : ''}${pesoCiclo(c) ? ' Sem sessão de alta intensidade nestes dias; confirme com ela como está antes de treino-chave.' : c.nivel === 0 ? ' Costuma passar bem: treino normal.' : curta ? '' : ' Confirme como está.'}`;
  if (!j) return null;
  const emDias = difDias(hoje(), j[0]);
  if (emDias > 14 && curta) return null;
  if (curta && c.nivel === 0) return null;   // costuma passar bem: não precisa avisar
  return `Menstruação prevista de ${intervalo}${emDias >= 0 ? ` (em ${emDias} dia${emDias === 1 ? '' : 's'})` : ''}.${hist ? ` Nos últimos ciclos: ${hist}.` : ''}${pesoCiclo(c) ? ' Planeje esses dias com intensidade menor e sem treino-chave ou teste.' : ''}${c.irregular ? ' Ciclo irregular: a previsão é aproximada.' : ''}`;
}

// Aviso na planilha de treino (treinador, admin e a própria atleta).
async function avisoCicloTreino(a) {
  if (!podeVerCicloTela(a)) return null;
  const { perfil, regs, provas } = await carregaCiclo(a);
  if (!perfil || !regs.length) return null;
  const c = calcCiclo(perfil, regs), txt0 = orientacaoCiclo(c, { curta: true });
  const ehDono = S.perfil.papel === 'atleta';
  const coinc = provasNoCiclo(c, provas).filter((x) => difDias(hoje(), x.p.data) <= 120);
  const txtProva = coinc.length ? coinc.map((x) => `${x.p.nome} (${fmtCurta(x.p.data)}) deve cair ${x.tipo === 'TPM' ? 'na TPM' : 'na menstruação'}, dia ${x.dia} do ciclo`).join('; ') + `.${pesoCiclo(c) ? ' Considere isso no polimento e na estratégia de prova.' : ''} Estimativa pela média dos ciclos.` : '';
  const txt = [txt0, txtProva].filter(Boolean).join(' ');
  if (!txt) return null;
  return h('div', { class: 'card ciclo-aviso' + (pesoCiclo(c) ? ' forte' : '') },
    h('div', { class: 'ciclo-aviso-rot' }, ehDono ? 'Seu ciclo' : 'Ciclo menstrual'),
    h('div', null, ehDono ? txt.replace('Menstruada agora', 'Você está menstruada').replace(' Sem sessão de alta intensidade nestes dias; confirme com ela como está antes de treino-chave.', ' Seu treinador vê este aviso para ajustar a intensidade.').replace(' Planeje esses dias com intensidade menor e sem treino-chave ou teste.', ' Seu treinador vê este aviso para planejar esses dias.') : txt),
    h('a', { href: ehDono ? '#/eu/avaliacao' : `#/a/${a.id}/avaliacao`, class: 'botao leve mini' }, ehDono ? 'Registrar ou ver o ciclo' : 'Ver o histórico do ciclo'));
}

// Lembrete na tela inicial da atleta: TPM e início previsto, para ela confirmar; fim, quando passar da duração habitual.
async function lembreteCiclo(a, recarregar) {
  if (a.sexo !== 'F') return null;
  const { perfil, regs } = await carregaCiclo(a);
  if (!perfil || !regs.length || SEM_PREVISAO.includes(perfil.situacao)) return null;
  const c = calcCiclo(perfil, regs), chave = 'ciclo-adiado-' + hoje();
  try { if (localStorage.getItem(chave)) return null; } catch (e) { /* sem storage */ }
  const adiar = h('button', { class: 'leve mini', onclick: () => { try { localStorage.setItem(chave, '1'); } catch (e) { /* sem storage */ } recarregar(); } }, 'Ainda não');
  const aberto = regs[0] && !regs[0].fim ? regs[0] : null;
  if (aberto && difDias(aberto.inicio, hoje()) + 1 > c.durMenst)
    return itemLista({ avatar: false, titulo: 'Sua menstruação já terminou?', sub: `Começou em ${fmtCurta(aberto.inicio)}. Registrar o fim deixa a previsão mais precisa.`,
      acao: h('div', { class: 'linha', style: 'gap:6px' }, h('button', { class: 'mini', onclick: async () => { await q(sb.from('ciclo_registros').update({ fim: hoje() }).eq('id', aberto.id)); toast('Fim registrado.'); recarregar(); } }, 'Terminou'), adiar) });
  if (aberto || !c.dia) return null;
  const faltam = c.proxima ? difDias(hoje(), c.proxima) : null;
  if (!(c.atrasada || c.fase === 'Pré-menstrual' || (faltam != null && faltam <= 2))) return null;
  const sub = c.atrasada ? `Estava prevista para ${fmtCurta(somaDias(c.ultimo, c.media))} (${c.atrasada} dia${c.atrasada > 1 ? 's' : ''} de atraso). Já começou?`
    : faltam === 0 ? 'Prevista para hoje. Já começou?' : `Fase pré-menstrual: a menstruação está prevista para ${fmtCurta(c.proxima)}${faltam != null ? ` (em ${faltam} dia${faltam === 1 ? '' : 's'})` : ''}. Quando começar, é só tocar em Começou.`;
  return itemLista({ avatar: false, titulo: faltam != null && faltam <= 2 || c.atrasada ? 'Sua menstruação começou?' : 'TPM prevista', sub,
    acao: h('div', { class: 'linha', style: 'gap:6px' },
      h('button', { class: 'mini', onclick: async () => { await q(sb.from('ciclo_registros').insert({ atleta_id: a.id, inicio: hoje() })); toast('Registrado. Conte como está se sentindo.'); location.hash = '#/eu/avaliacao'; } }, 'Começou'), adiar) });
}

async function secaoCiclo(a, box) {
  if (!podeVerCicloTela(a)) return;
  const ehDono = S.perfil.papel === 'atleta' && S.atleta?.id === a.id, ehAdmin = S.perfil.papel === 'admin', edita = ehDono || ehAdmin;
  const { perfil, regs, provas } = await carregaCiclo(a);
  const recarrega = () => secaoCiclo(a, box);
  limpa(box);
  if (!perfil && !edita) return poe(box, h('div', { class: 'card' }, h('h2', null, 'Ciclo menstrual'), h('p', { class: 'mudo' }, 'A atleta ainda não compartilhou o acompanhamento do ciclo com a equipe.')));
  const formPerfil = (aoSalvar) => formulario([
    { k: 'situacao', label: 'Como é o seu ciclo hoje', tipo: 'select', vazio: false, opcoes: CICLO_SITUACAO, cheio: true },
    { k: 'duracao_ciclo', label: 'Duração habitual do ciclo (dias)', tipo: 'number', ajuda: 'Do primeiro dia de uma menstruação até o dia anterior à próxima. Se não souber, deixe 28.' },
    { k: 'duracao_menstruacao', label: 'Quantos dias a menstruação dura', tipo: 'number' },
    { k: 'sintomas_habituais', label: 'Como você costuma se sentir quando está menstruada', tipo: 'textarea', linhas: 2, ph: 'Ex.: cólica forte no 1º e 2º dia, fico sem energia; do 3º dia em diante treino normal.' },
    { k: 'compartilhar', label: 'Autorizo o treinador, o fisioterapeuta e o nutricionista da minha equipe a ver estes dados para ajustar meus treinos.', tipo: 'check', cheio: true, ajuda: 'Você pode retirar a autorização quando quiser. Sem ela, só você e a Daiane veem.' },
  ], perfil || { situacao: 'regular', duracao_ciclo: 28, duracao_menstruacao: 5 }, async (v) => {
    await q(sb.from('ciclo_perfil').upsert({ atleta_id: a.id, ...v, atualizado_em: new Date().toISOString() }));
    toast(v.compartilhar ? 'Salvo. A equipe de treino, fisio e nutrição vê o seu ciclo.' : 'Salvo. Só você e a Daiane veem.'); aoSalvar();
  }, 'Salvar');
  if (!perfil) return poe(box, h('div', { class: 'card' }, h('h2', null, 'Ciclo menstrual'),
    h('p', { class: 'mudo' }, ehDono ? 'Nos dias de cólica forte ou mal-estar, treino intenso rende menos e aumenta o risco de lesão. Registrando o seu ciclo, o app prevê a próxima menstruação e o seu treinador sabe quando ajustar a intensidade.' : 'A atleta ainda não configurou o acompanhamento do ciclo.'),
    edita && formPerfil(recarrega)));
  const c = calcCiclo(perfil, regs);
  const aberto = regs[0] && !regs[0].fim && difDias(regs[0].inicio, hoje()) <= 15 ? regs[0] : null;
  const formReg = (r, dest) => {
    const ini = h('input', { type: 'date', value: r?.inicio || hoje(), max: hoje() }), fim = h('input', { type: 'date', value: r?.fim || '', max: hoje() });
    const col = h('input', { type: 'range', min: 0, max: 10, step: 1, value: r?.colica ?? 0 }), colTxt = h('strong', null, `${r?.colica ?? 0}/10`);
    col.addEventListener('input', () => { colTxt.textContent = `${col.value}/10`; });
    const marcados = new Set(r?.sintomas || []);
    const chips = h('div', { class: 'ciclo-chips' }, CICLO_SINTOMAS.map(([k, l]) => { const b = h('button', { type: 'button', class: 'chip-sel' + (marcados.has(k) ? ' on' : ''), 'aria-pressed': String(marcados.has(k)), onclick: () => {
      if (marcados.has(k)) marcados.delete(k); else { marcados.add(k); if (k === 'tudo_bem') [...marcados].forEach((x) => x !== 'tudo_bem' && marcados.delete(x)); else marcados.delete('tudo_bem'); }
      chips.querySelectorAll('.chip-sel').forEach((el) => { const on = marcados.has(el.dataset.k); el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on)); });
    } }, l); b.dataset.k = k; return b; }));
    const imp = h('select', null, h('option', { value: '' }, '—'), Object.entries(CICLO_IMPACTO).map(([k, l]) => h('option', { value: k }, l))); imp.value = r?.impacto || '';
    const obs = h('textarea', { rows: 2, placeholder: 'Algo mais? Ex.: cólica só no 1º dia; tontura no longão de sábado.' }); obs.value = r?.obs || '';
    const salvar = h('button', { type: 'button', onclick: async () => {
      if (!ini.value) return toast('Informe o primeiro dia.', true);
      if (fim.value && fim.value < ini.value) return toast('O último dia não pode ser antes do primeiro.', true);
      salvar.disabled = true;
      const dados = { atleta_id: a.id, inicio: ini.value, fim: fim.value || null, colica: Number(col.value), sintomas: [...marcados], impacto: imp.value || null, obs: obs.value.trim() || null };
      try { await q(r ? sb.from('ciclo_registros').update(dados).eq('id', r.id) : sb.from('ciclo_registros').insert(dados)); toast('Registrado.'); recarrega(); } finally { salvar.disabled = false; }
    } }, 'Salvar');
    poe(limpa(dest), h('div', { class: 'ciclo-form' },
      h('div', { class: 'linha', style: 'gap:12px;flex-wrap:wrap' }, h('label', { class: 'ciclo-campo' }, 'Primeiro dia', ini), h('label', { class: 'ciclo-campo' }, 'Último dia (se já terminou)', fim)),
      h('label', { class: 'ciclo-campo' }, h('span', null, 'Cólica ou dor, no pior momento: ', colTxt), col, h('span', { class: 'mudo', style: 'font-size:12px' }, '0 = nenhuma · 10 = a pior que já sentiu')),
      h('div', { class: 'ciclo-campo' }, 'Como você se sentiu', chips),
      h('label', { class: 'ciclo-campo' }, 'E o treino?', imp),
      h('label', { class: 'ciclo-campo' }, 'Observações', obs),
      h('div', { class: 'linha', style: 'gap:8px' }, salvar, h('button', { type: 'button', class: 'leve', onclick: () => limpa(dest) }, 'Cancelar'))));
  };
  const area = h('div');
  const resumo = c.semPrevisao
    ? h('p', { class: 'mudo' }, SEM_PREVISAO.includes(perfil.situacao) ? `Situação: ${CICLO_SITUACAO.find(([k]) => k === perfil.situacao)?.[1]}. Sem previsão de ciclo.` : 'Registre a primeira menstruação para o app calcular o ciclo.')
    : h('div', { class: 'ciclo-grade' },
      h('div', { class: 'ciclo-tile' }, h('div', { class: 'ciclo-rot' }, 'Hoje'), h('div', { class: 'ciclo-val' }, c.dia ? `Dia ${c.dia}` : '—'), h('div', { class: 'mudo' }, c.fase || 'Registro desatualizado')),
      h('div', { class: 'ciclo-tile' }, h('div', { class: 'ciclo-rot' }, 'Próxima menstruação'), h('div', { class: 'ciclo-val' }, c.atrasada ? `${c.atrasada} dia${c.atrasada > 1 ? 's' : ''} de atraso` : c.proxima ? fmtCurta(c.proxima) : '—'), h('div', { class: 'mudo' }, c.proxima && !c.atrasada ? `em ${difDias(hoje(), c.proxima)} dias · ciclo de ${c.media} dias (${c.baseCalc})` : `ciclo de ${c.media} dias`)),
      h('div', { class: 'ciclo-tile' + (pesoCiclo(c) ? ' alerta' : '') }, h('div', { class: 'ciclo-rot' }, 'Impacto do ciclo'), h('div', { class: 'ciclo-val' }, c.nivel != null ? NIVEL_CICLO[c.nivel][0] : '—'), h('div', { class: 'mudo' }, [c.colicaMedia != null && `cólica média ${c.colicaMedia}/10`, c.impactoComum && CICLO_IMPACTO[c.impactoComum].toLowerCase()].filter(Boolean).join(' · ') || 'registre como se sentiu')));
  const coinc = provasNoCiclo(c, provas);
  const orient = !ehDono && orientacaoCiclo(c);
  poe(box, h('div', { class: 'card' },
    h('div', { class: 'linha entre' }, h('h2', null, 'Ciclo menstrual'),
      !ehDono && h('span', { class: 'chip' }, perfil.compartilhar ? 'Compartilhado com a equipe' : 'Só a atleta e a Daiane')),
    resumo,
    orient && h('div', { class: 'ciclo-aviso' + (pesoCiclo(c) ? ' forte' : ''), style: 'margin-top:12px' }, h('div', { class: 'ciclo-aviso-rot' }, 'Para o treino'), h('div', null, orient)),
    coinc.length > 0 && h('div', { class: 'ciclo-aviso' + (pesoCiclo(c) ? ' forte' : ''), style: 'margin-top:12px' }, h('div', { class: 'ciclo-aviso-rot' }, 'Provas no ciclo'),
      coinc.map((x) => h('div', null, h('strong', null, `${x.p.nome} · ${fmtCurta(x.p.data)}`), `: deve cair ${x.tipo === 'TPM' ? 'na TPM' : 'na menstruação'} (dia ${x.dia} do ciclo).`)),
      h('div', { class: 'mudo', style: 'font-size:12px' }, 'Estimativa pela média dos ciclos; fica mais precisa a cada registro.')),
    perfil.sintomas_habituais && h('div', { class: 'comentario', style: 'margin-top:12px' }, h('strong', null, ehDono ? 'Como você costuma ficar: ' : 'Como ela costuma ficar: '), perfil.sintomas_habituais),
    edita && !SEM_PREVISAO.includes(perfil.situacao) && h('div', { class: 'acoes', style: 'justify-content:flex-start;margin-top:12px' },
      aberto ? [h('button', { onclick: async () => { await q(sb.from('ciclo_registros').update({ fim: hoje() }).eq('id', aberto.id)); toast('Fim registrado.'); recarrega(); } }, 'Minha menstruação terminou hoje'),
          h('button', { class: 'leve', onclick: () => formReg(aberto, area) }, 'Atualizar como estou')]
        : h('button', { onclick: () => formReg(null, area) }, ehDono ? 'Minha menstruação começou' : 'Registrar menstruação')),
    area,
    regs.length > 0 && [h('h3', { class: 'presc-sub' }, 'Histórico'), h('div', { class: 'lista' }, regs.map((r) => h('div', { class: 'item rel-item sessao' },
      h('span', { class: 'data larga' }, h('b', null, fmtCurta(r.inicio)), r.fim ? ` a ${fmtCurta(r.fim)}` : ' · em curso'),
      h('div', { class: 'item-txt' }, h('strong', null, [nivelRegistro(r) != null && NIVEL_CICLO[nivelRegistro(r)][0], r.colica != null && `cólica ${r.colica}/10`, r.impacto && CICLO_IMPACTO[r.impacto].toLowerCase()].filter(Boolean).join(' · ') || 'Sem detalhes'),
        (r.sintomas || []).length > 0 && h('div', { class: 'mudo', style: 'font-size:13px' }, r.sintomas.map((k) => CICLO_SINTOMAS.find(([x]) => x === k)?.[1] || k).join(', ')),
        r.obs && h('div', { class: 'pre', style: 'font-size:13px;margin-top:2px' }, r.obs)),
      edita ? h('div', { class: 'linha', style: 'gap:4px' },
        h('button', { type: 'button', class: 'icone-bt', title: 'Editar', 'aria-label': 'Editar registro', onclick: () => formReg(r, area) }, icone('edit', 16)),
        h('button', { type: 'button', class: 'icone-bt perigo-ic', title: 'Apagar', 'aria-label': 'Apagar registro', onclick: async () => { if (!await confirma('Apagar este registro do ciclo?', { ok: 'Apagar' })) return; await q(sb.from('ciclo_registros').delete().eq('id', r.id)); recarrega(); } }, icone('trash', 16))) : h('span'))))],
    edita && h('details', { style: 'margin-top:14px' }, h('summary', { class: 'mudo', style: 'cursor:pointer' }, 'Configurações do ciclo e autorização'), formPerfil(recarrega))));
}

// ── Avaliação fisioterapêutica (047, pedido da Daiane em 02/12/2026) ──────────────────────
// O fisioterapeuta registra a avaliação e o laudo: queixa, dor, achados, força por perna (assimetria),
// hipótese, conduta, liberação para treino, restrições e reavaliação. Comentário para atleta e equipe.
const FORCA_TESTES = [['Panturrilha unilateral até a falha', 'reps'], ['Agachamento búlgaro', 'reps'], ['Ponte unilateral', 'reps'], ['Prancha lateral', 's'], ['Salto unipodal em distância', 'cm']];
const LIBERACAO = { liberado: ['Liberado para treinar', 'var(--verde)'], restricoes: ['Liberado com restrições', '#D9822B'], nao_liberado: ['Não liberado', '#B3261E'] };
const TIPOS_AVAL_FISIO = { avaliacao: 'Avaliação', reavaliacao: 'Reavaliação', liberacao: 'Liberação' };
const assimetria = (d, e) => { const a = Number(d), b = Number(e); return a > 0 && b > 0 ? Math.round((Math.abs(a - b) / Math.max(a, b)) * 100) : null; };
const podeVerFisioAval = () => S.perfil.papel === 'admin' || S.perfil.papel === 'atleta' || minhasAreas().some((x) => ['fisio', 'treino', 'recuperacao', 'planejamento', 'mentoria'].includes(x));
const podeEditarFisio = () => S.perfil.papel === 'admin' || minhasAreas().includes('fisio');

function tabelaForca(forca, anterior) {
  const linhas = (forca || []).filter((f) => f.teste && (f.dir != null || f.esq != null));
  if (!linhas.length) return null;
  const ant = (t) => (anterior?.forca || []).find((f) => f.teste === t);
  const fmt = (v) => v == null || v === '' ? '—' : String(v).replace('.', ',');
  return h('table', { class: 'tabela forca-tab' },
    h('thead', null, h('tr', null, ['Teste', 'Direita', 'Esquerda', 'Diferença entre pernas', anterior ? 'Desde a anterior' : null].filter(Boolean).map((t) => h('th', null, t)))),
    h('tbody', null, linhas.map((f) => {
      const as = assimetria(f.dir, f.esq), p = ant(f.teste);
      const delta = p ? [['D', f.dir, p.dir], ['E', f.esq, p.esq]].filter(([, x, y]) => x != null && y != null && x !== '' && y !== '').map(([l, x, y]) => `${l} ${Number(x) - Number(y) >= 0 ? '+' : ''}${fmt(Math.round((Number(x) - Number(y)) * 10) / 10)}`).join(' · ') : null;
      return h('tr', null, h('td', null, h('strong', null, f.teste), h('span', { class: 'mudo', style: 'font-size:12px' }, f.un ? ` (${f.un})` : '')), h('td', null, fmt(f.dir)), h('td', null, fmt(f.esq)),
        h('td', null, as == null ? '—' : h('span', { class: as > 10 ? 'nota-n alerta' : 'nota-n' }, as > 10 && h('i', { class: 'ponto' }), `${as}%`)),
        anterior ? h('td', { class: 'mudo' }, delta || '—') : null);
    })),
    h('caption', { class: 'mudo', style: 'caption-side:bottom;text-align:left;font-size:12px;padding-top:6px' }, 'Diferença acima de 10% entre as pernas fica marcada.'));
}

function chipLiberacao(av) {
  if (!av?.liberacao) return null;
  const [rot, cor] = LIBERACAO[av.liberacao];
  return h('span', { class: 'chip-lib', style: `--cor:${cor}` }, h('i'), rot);
}

function painelFisio(a, av, { anterior, doc, notas, podeEditar, editar, recarregar, compacto }) {
  const ehAtleta = S.perfil.papel === 'atleta';
  const campo = (rot, txt) => txt && h('div', { class: 'brief-item' }, h('div', { class: 'brief-rot' }, rot), h('div', { class: 'pre' }, txt));
  const dor = [av.dor_local, av.dor_nivel != null && `${av.dor_nivel}/10`, av.dor_piora && `piora: ${av.dor_piora}`].filter(Boolean).join(' · ');
  return h('div', { class: 'card fisio-bloco' },
    h('div', { class: 'linha entre', style: 'align-items:flex-start' },
      h('div', null, h('h2', { style: 'margin:0' }, compacto ? 'Fisioterapia' : `${TIPOS_AVAL_FISIO[av.tipo] || 'Avaliação'} fisioterapêutica`),
        h('div', { class: 'mudo', style: 'font-size:13px;margin-top:4px' }, [fmtData(av.data), av.autor_nome && `por ${av.autor_nome}`].filter(Boolean).join(' · '))),
      h('div', { class: 'linha', style: 'gap:10px' }, doc && h('button', { class: 'sec mini', onclick: () => abrirDocPresc(doc)() }, icone('file', 16), ' Abrir laudo (PDF)'),
        podeEditar && editar && h('button', { class: 'leve mini', onclick: editar }, 'Editar'))),
    h('div', { class: 'lib-linha' }, chipLiberacao(av), av.reavaliar_em && h('span', { class: 'mudo', style: 'font-size:13px' }, `Reavaliação: ${fmtData(av.reavaliar_em)}`)),
    av.restricoes && h('div', { class: 'comentario', style: 'margin:10px 0' }, h('strong', null, 'Restrições: '), av.restricoes),
    blocoNotas(a, 'avaliacao_fisio', av.id, notas, { podeEditar, ehAtleta, aoSalvar: recarregar }),
    !compacto && h('div', { class: 'brief-grade', style: 'margin-top:12px' }, campo('Queixa principal', av.queixa), campo('Dor', dor), campo('Histórico de lesões', av.historico), campo('Achados nos testes', av.achados), campo('Hipótese funcional', av.hipotese), campo('Conduta e plano', av.conduta)),
    !compacto && tabelaForca(av.forca, anterior) && [h('h3', { class: 'presc-sub' }, 'Testes de força'), tabelaForca(av.forca, anterior)],
    compacto && !ehAtleta && h('a', { class: 'botao leve mini', style: 'margin-top:12px', href: `#/a/${a.id}/fisio_aval` }, 'Ver a avaliação completa'));
}

function formAvalFisio(a, box, av, recarregar) {
  const novo = !av, v0 = av || { data: hoje(), tipo: 'avaliacao', forca: FORCA_TESTES.map(([teste, un]) => ({ teste, un })) };
  const linhasF = h('div', { class: 'forca-ed' });
  const addF = (f = {}) => {
    const t = h('input', { value: f.teste || '', placeholder: 'Teste' }), d = h('input', { type: 'number', step: 'any', value: f.dir ?? '', placeholder: 'Direita' }),
      e = h('input', { type: 'number', step: 'any', value: f.esq ?? '', placeholder: 'Esquerda' }), u = h('input', { value: f.un || '', placeholder: 'Unidade' });
    const row = h('div', { class: 'presc-linha' }, t, d, e, u, h('button', { type: 'button', class: 'icone-bt perigo-ic', 'aria-label': 'Tirar teste', onclick: () => row.remove() }, icone('x', 16)));
    row.ler = () => ({ teste: t.value.trim(), dir: d.value === '' ? null : Number(d.value), esq: e.value === '' ? null : Number(e.value), un: u.value.trim() });
    linhasF.append(row);
  };
  (v0.forca?.length ? v0.forca : FORCA_TESTES.map(([teste, un]) => ({ teste, un }))).forEach(addF);
  const arq = h('input', { type: 'file', accept: 'application/pdf,image/*' });
  const f = formulario([
    { k: 'data', label: 'Data', tipo: 'date', req: true }, { k: 'tipo', label: 'Tipo', tipo: 'select', vazio: false, opcoes: Object.entries(TIPOS_AVAL_FISIO) },
    { k: 'liberacao', label: 'Liberação para treino', tipo: 'select', opcoes: Object.entries(LIBERACAO).map(([k, [l]]) => [k, l]) },
    { k: 'reavaliar_em', label: 'Próxima reavaliação', tipo: 'date' },
    { k: 'restricoes', label: 'Restrições (o que o treino precisa respeitar)', tipo: 'textarea', linhas: 2, ph: 'Ex.: sem descida técnica por 3 semanas; longão até 15 km; sem tiros em ladeira.' },
    { k: 'queixa', label: 'Queixa principal', tipo: 'textarea', linhas: 2 },
    { k: 'dor_local', label: 'Dor: local' }, { k: 'dor_nivel', label: 'Dor: nível (0 a 10)', tipo: 'number' }, { k: 'dor_piora', label: 'Dor: o que piora' },
    { k: 'historico', label: 'Histórico de lesões e tratamentos', tipo: 'textarea', linhas: 2 },
    { k: 'achados', label: 'Achados nos testes (mobilidade, testes especiais, padrão de movimento)', tipo: 'textarea', linhas: 3 },
    { k: 'hipotese', label: 'Hipótese funcional', tipo: 'textarea', linhas: 2 },
    { k: 'conduta', label: 'Conduta e plano (sessões, exercícios, frequência)', tipo: 'textarea', linhas: 3 },
  ], v0, async (v) => {
    if (v.dor_nivel != null && (v.dor_nivel < 0 || v.dor_nivel > 10)) return toast('Dor de 0 a 10.', true);
    let documento_id = av?.documento_id || null;
    const file = arq.files[0];
    if (file) {
      const caminho = await enviarArquivo(a.id, file); if (!caminho) return;
      const d = await q(sb.from('documentos').insert({ atleta_id: a.id, titulo: `Avaliação fisioterapêutica ${fmtData(v.data)}`, tipo: 'laudo', area: 'fisio', caminho, visivel_atleta: true, visivel_equipe: true }).select().single());
      documento_id = d.id;
    }
    const reg = { ...v, forca: [...linhasF.children].map((r) => r.ler()).filter((x) => x.teste && (x.dir != null || x.esq != null)), documento_id };
    await q(novo ? sb.from('avaliacoes_fisio').insert({ atleta_id: a.id, ...reg }) : sb.from('avaliacoes_fisio').update(reg).eq('id', av.id));
    toast(novo ? 'Avaliação registrada.' : 'Avaliação salva.'); recarregar();
  }, novo ? 'Registrar avaliação' : 'Salvar', h('button', { type: 'button', class: 'leve', onclick: () => limpa(box) }, 'Cancelar'));
  f.querySelector('.acoes').before(h('div', { class: 'cheio' }, h('h3', { class: 'presc-sub' }, 'Testes de força (por perna)'),
    h('p', { class: 'mudo', style: 'font-size:13px' }, 'Repita os mesmos testes nas reavaliações: assim o app mostra a evolução e a diferença entre as pernas.'), linhasF,
    h('button', { type: 'button', class: 'leve mini', onclick: () => addF() }, '+ teste'),
    h('h3', { class: 'presc-sub' }, 'Laudo em PDF (opcional)'), h('div', { class: 'presc-anexo' }, icone('file', 20), h('div', null, h('strong', null, av?.documento_id ? 'Trocar o arquivo' : 'Anexar o laudo'), h('span', { class: 'mudo', style: 'font-size:13px' }, 'PDF ou imagem, até 20 MB.')), arq)));
  poe(limpa(box), h('div', { class: 'card novo-rel' }, h('h2', null, novo ? 'Nova avaliação fisioterapêutica' : 'Editar avaliação'), f));
  box.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
}

async function secaoAvaliacaoFisio(a, corpo) {
  const lista = (await q(sb.from('avaliacoes_fisio').select('*').eq('atleta_id', a.id).order('data', { ascending: false }))).sort((x, y) => y.data.localeCompare(x.data));
  const docIds = lista.map((x) => x.documento_id).filter(Boolean);
  const [docs, notas] = await Promise.all([docIds.length ? q(sb.from('documentos').select('id,caminho,link').in('id', docIds)) : [], carregaNotas(a.id)]);
  const recarregar = () => secaoAvaliacaoFisio(a, corpo), pode = podeEditarFisio(), caixa = h('div');
  limpa(corpo);
  poe(corpo, h('div', { class: 'linha entre bloco-tit' }, h('h2', null, 'Avaliação fisioterapêutica'),
    pode && h('button', { class: 'criar mini-criar', onclick: () => formAvalFisio(a, caixa, null, recarregar) }, icone('plus', 16), 'Nova avaliação')), caixa);
  if (!lista.length) return poe(corpo, vazio(pode ? 'Registre a primeira avaliação: queixa, testes, força por perna, liberação para treino e o laudo em PDF.' : 'O fisioterapeuta ainda não registrou avaliação.', { icone: 'clipboard', titulo: 'Sem avaliação fisioterapêutica' }));
  const [ult, ...antigas] = lista;
  poe(corpo, painelFisio(a, ult, { anterior: antigas[0], doc: docs.find((d) => d.id === ult.documento_id), notas, podeEditar: pode, editar: () => formAvalFisio(a, caixa, ult, recarregar), recarregar }));
  if (antigas.length) poe(corpo, h('details', { class: 'guia', style: 'margin-top:12px' }, h('summary', null, `Avaliações anteriores (${antigas.length})`),
    antigas.map((av, i) => painelFisio(a, av, { anterior: antigas[i + 1], doc: docs.find((d) => d.id === av.documento_id), notas, podeEditar: pode, editar: () => formAvalFisio(a, caixa, av, recarregar), recarregar }))));
}

// Resumo do fisio (liberação e comentário) para a Avaliação física do atleta e a Visão geral da equipe.
async function cartaoFisio(a) {
  if (!podeVerFisioAval()) return null;
  const ult = (await q(sb.from('avaliacoes_fisio').select('*').eq('atleta_id', a.id).order('data', { ascending: false }))).sort((x, y) => y.data.localeCompare(x.data))[0];
  if (!ult) return null;
  const doc = ult.documento_id ? (await q(sb.from('documentos').select('id,caminho,link').eq('id', ult.documento_id)))[0] : null;
  const notas = await carregaNotas(a.id);
  return painelFisio(a, ult, { doc, notas, podeEditar: false, compacto: true });
}

// Força na Evolução: último teste de cada um, com a diferença entre pernas e a variação desde o primeiro.
async function blocoForca(a) {
  const lista = (await q(sb.from('avaliacoes_fisio').select('data,forca').eq('atleta_id', a.id).order('data'))).sort((x, y) => x.data.localeCompare(y.data));
  const com = lista.filter((x) => (x.forca || []).some((f) => f.dir != null || f.esq != null));
  if (!com.length) return null;
  const ult = com[com.length - 1], prim = com.length > 1 ? com[0] : null;
  return h('section', { class: 'bloco', style: 'margin-top:40px;padding-top:32px;border-top:1px solid var(--linha);border-bottom:0' },
    h('h2', null, 'Força'), h('div', { class: 'mudo', style: 'font-size:13px;margin:-8px 0 12px' }, prim ? `Testes do fisioterapeuta · ${fmtCurta(ult.data)}, comparado com ${fmtCurta(prim.data)}` : `Testes do fisioterapeuta · ${fmtCurta(ult.data)}`),
    tabelaForca(ult.forca, prim));
}

// ── Sessões de recuperação (048) ─────────────────────────────────────────────────────────────
// Quem fez registra: fisio, recuperação ou admin = confirmada; o atleta registra a sessão feita fora = informada.
const TIPOS_REC = { liberacao: 'Liberação miofascial', massagem: 'Massagem', botas: 'Recovery (botas de compressão)', crioterapia: 'Crioterapia', alongamento: 'Alongamento assistido', outro: 'Outra' };
const podeRegistrarRec = (a) => S.perfil.papel === 'admin' || (S.perfil.papel === 'atleta' && S.atleta?.id === a.id) || minhasAreas().some((x) => ['recuperacao', 'fisio'].includes(x));

function linhaRec(r, aoApagar) {
  const dt = new Date(r.data + 'T12:00:00');
  return h('div', { class: 'item rel-item sessao' },
    h('span', { class: 'data' }, h('b', null, String(dt.getDate()).padStart(2, '0')), MESES[dt.getMonth()].slice(0, 3).toLowerCase()),
    h('div', { class: 'item-txt' }, h('strong', null, TIPOS_REC[r.tipo] || r.tipo, r.duracao_min ? h('span', { class: 'mudo', style: 'font-weight:400' }, ` · ${r.duracao_min} min`) : null),
      h('div', { class: 'mudo', style: 'font-size:13px' }, [r.regioes, r.obs].filter(Boolean).join(' · ') || '—')),
    h('div', { class: 'linha', style: 'gap:8px' },
      h('span', { class: 'chip-rec' + (r.origem === 'atleta' ? ' informada' : '') }, r.origem === 'atleta' ? 'Informada pelo atleta' : `Confirmada${r.autor_nome ? ' · ' + primeiroNome(r.autor_nome) : ''}`),
      aoApagar && (S.perfil.papel === 'admin' || r.autor_id === S.perfil.id) && h('button', { type: 'button', class: 'icone-bt perigo-ic', title: 'Apagar', 'aria-label': 'Apagar sessão', onclick: aoApagar }, icone('trash', 16))));
}

function formRec(a, box, aoSalvar) {
  const ehAtleta = S.perfil.papel === 'atleta';
  poe(limpa(box), h('div', { class: 'card novo-rel' }, h('h2', null, ehAtleta ? 'Registrar sessão de recuperação' : 'Registrar sessão'),
    ehAtleta && h('p', { class: 'mudo' }, 'Fez massagem, liberação ou recovery fora da equipe? Registre aqui: a equipe vê como "informada por você".'),
    formulario([
      { k: 'data', label: 'Data', tipo: 'date', req: true }, { k: 'tipo', label: 'O que foi feito', tipo: 'select', vazio: false, opcoes: Object.entries(TIPOS_REC) },
      { k: 'duracao_min', label: 'Duração (min)', tipo: 'number' }, { k: 'regioes', label: 'Regiões', ph: 'Ex.: panturrilhas, posterior de coxa, lombar' },
      { k: 'obs', label: 'Observação', tipo: 'textarea', linhas: 2, ph: ehAtleta ? 'Ex.: com quem fez, como se sentiu depois.' : 'Ex.: pontos de tensão, o que fazer em casa.' },
    ], { data: hoje(), tipo: 'liberacao' }, async (v) => {
      if (v.data > hoje()) return toast('A data não pode ser no futuro.', true);
      await q(sb.from('recuperacao_sessoes').insert({ atleta_id: a.id, ...v })); toast('Sessão registrada.'); aoSalvar();
    }, 'Registrar', h('button', { type: 'button', class: 'leve', onclick: () => limpa(box) }, 'Cancelar'))));
}

async function secaoRecuperacao(a, corpo) {
  const lista = (await q(sb.from('recuperacao_sessoes').select('*').eq('atleta_id', a.id).order('data', { ascending: false }).limit(60))).sort((x, y) => y.data.localeCompare(x.data));
  const recarregar = () => secaoRecuperacao(a, corpo), caixa = h('div');
  const d30 = somaDias(hoje(), -30), ult30 = lista.filter((r) => r.data >= d30);
  limpa(corpo);
  poe(corpo, h('div', { class: 'linha entre bloco-tit' }, h('div', null, h('h2', { style: 'margin:0' }, 'Recuperação'), h('div', { class: 'mudo', style: 'font-size:13px;margin-top:4px' }, `${ult30.length} sess${ult30.length === 1 ? 'ão' : 'ões'} nos últimos 30 dias · ${ult30.filter((r) => r.origem !== 'atleta').length} confirmada${ult30.filter((r) => r.origem !== 'atleta').length === 1 ? '' : 's'}`)),
    podeRegistrarRec(a) && h('button', { class: 'criar mini-criar', onclick: () => formRec(a, caixa, recarregar) }, icone('plus', 16), 'Registrar sessão')), caixa,
    lista.length ? h('div', { class: 'lista' }, lista.map((r) => linhaRec(r, async () => { if (!await confirma('Apagar esta sessão?', { ok: 'Apagar' })) return; await q(sb.from('recuperacao_sessoes').delete().eq('id', r.id)); recarregar(); })))
      : vazio('Nenhuma sessão registrada. Quem faz a sessão registra; o atleta pode registrar a feita fora da equipe.', { icone: 'activity', titulo: 'Sem sessões de recuperação' }));
}

// Na planilha de treino: as sessões de recuperação da semana mostrada.
async function recuperacaoDaSemana(a, ini) {
  const fim = somaDias(ini, 6);
  const lista = (await q(sb.from('recuperacao_sessoes').select('*').eq('atleta_id', a.id).gte('data', ini).lte('data', fim))).filter((r) => r.data >= ini && r.data <= fim);
  const ehDono = S.perfil.papel === 'atleta';
  const caixa = h('div');
  const desenha = () => poe(limpa(caixa), h('div', { class: 'card rec-semana' },
    h('div', { class: 'linha entre' }, h('h3', { style: 'margin:0' }, 'Recuperação nesta semana'),
      podeRegistrarRec(a) && h('button', { class: 'leve mini', onclick: () => formRec(a, form, () => { limpa(form); recuperacaoDaSemana(a, ini).then((n) => caixa.replaceWith(n)); }) }, ehDono ? '+ Registrar' : '+ Sessão')),
    lista.length ? h('div', { class: 'lista' }, lista.sort((x, y) => x.data.localeCompare(y.data)).map((r) => linhaRec(r))) : h('p', { class: 'mudo', style: 'font-size:13px;margin:6px 0 0' }, 'Nenhuma sessão registrada nesta semana.'), form));
  const form = h('div');
  desenha();
  return caixa;
}

async function secaoAvaliacoes(a, corpo, podeLancar) {
  const lista = await q(sb.from('avaliacoes_fisicas').select('*').eq('atleta_id', a.id).order('data', { ascending: false }));
  limpa(corpo);
  if (lista.length) poe(corpo, botaoImprimir(a, 'Avaliação física'));
  // Evolução física primeiro: é o que nutricionista e treinador mais olham nesta aba.
  if (lista.length) poe(corpo, h('div', { class: 'card' }, await blocoEvolucaoFisica(a, { lista })));
  poe(corpo, await cartaoFisio(a));
  if (podeLancar) poe(corpo, h('div', { class: 'card' }, h('h2', null, 'Nova avaliação'),
    h('p', { class: 'mudo' }, 'Dobras em milímetros (protocolo de 9 dobras). Quem lança fica registrado. O nutricionista vê e interpreta. O percentual de gordura é uma estimativa provisória, pela fórmula de Jackson-Pollock com 7 das 9 dobras (Siri).'),
    formulario([
      { k: 'data', label: 'Data', tipo: 'date', req: true }, { k: 'peso_kg', label: 'Peso (kg)', tipo: 'number' }, { k: 'altura_cm', label: 'Altura (cm)', tipo: 'number' },
      ...DOBRAS.map(([k, l]) => ({ k, label: `${l} (mm)`, tipo: 'number' })),
      { k: 'cintura_cm', label: 'Cintura (cm)', tipo: 'number' }, { k: 'quadril_cm', label: 'Quadril (cm)', tipo: 'number' },
      { k: 'observacoes', label: 'Observações', tipo: 'textarea', linhas: 2 },
    ], { data: hoje() }, async (v) => { await q(sb.from('avaliacoes_fisicas').insert({ atleta_id: a.id, ...v })); toast('Avaliação registrada.'); secaoAvaliacoes(a, corpo, podeLancar); }, 'Registrar avaliação')));
  const boxCiclo = h('div');
  if (podeVerCicloTela(a)) { poe(corpo, boxCiclo); secaoCiclo(a, boxCiclo); }
  const boxSono = h('div');
  poe(corpo, boxSono); blocoSono(a, boxSono);
  const boxFotos = h('div');
  if (modoFotos(a)) { poe(corpo, boxFotos); secaoFotos(a, boxFotos); }
  if (!lista.length) return poe(corpo, vazio('Nenhuma avaliação física registrada.', { icone: 'clipboard', titulo: 'Sem avaliação física' }));
  poe(corpo, h('div', { class: 'card rolar' }, h('h2', null, 'Histórico'),
    h('table', { class: 'tabela' },
      h('thead', null, h('tr', null, ['Data', 'Peso', 'Σ 9 dobras', '% gordura (est.)', ...DOBRAS.map(([, l]) => l), 'Avaliador', ''].map((t) => h('th', null, t)))),
      h('tbody', null, lista.map((av) => { const g = gorduraJP7(av, a); return h('tr', null,
        h('td', null, fmtData(av.data)), h('td', null, av.peso_kg ? av.peso_kg + ' kg' : '—'), h('td', null, soma9(av) != null ? soma9(av).toFixed(1) + ' mm' : '—'), h('td', null, g ? h('strong', null, g.pct.toFixed(1) + '%') : '—'),
        DOBRAS.map(([k]) => h('td', { class: 'mudo' }, av[k] ?? '—')), h('td', { class: 'mudo' }, av.avaliador_nome || ''),
        h('td', null, (S.perfil.papel === 'admin' || av.avaliador_id === S.perfil.id) && h('button', { class: 'leve mini', onclick: async () => { if (!await confirma('Apagar esta avaliação?')) return; await q(sb.from('avaliacoes_fisicas').delete().eq('id', av.id)); secaoAvaliacoes(a, corpo, podeLancar); } }, 'Apagar'))); })))),
    lista.some((x) => x.observacoes) && h('div', { class: 'card' }, h('h3', null, 'Observações'), lista.filter((x) => x.observacoes).map((x) => h('p', { class: 'pre' }, h('strong', null, fmtData(x.data) + ': '), x.observacoes))));
}


// ---- Planilha de treino semanal
// Registro manual do feito (058): distância e tempo para quem não tem relógio ligado direto ao intervals.icu
const TIPOS_CORRIDA = ['rodagem', 'intervalado', 'tempo', 'longao', 'subida', 'regenerativo', 'prova', 'outro'];
const tempoParaS = (t) => { const m = String(t || '').trim().match(/^(?:(\d+)[:h])?(\d{1,3})(?:[:'m](\d{1,2}))?$/); if (!m) return null; const [, hh, mm, ss] = m; return (Number(hh || 0) * 3600) + Number(mm) * 60 + Number(ss || 0) || null; };
const sParaTempo = (s) => { if (!s) return ''; const h0 = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h0 ? `${h0}:${String(m).padStart(2, '0')}${x ? ':' + String(x).padStart(2, '0') : ''}` : `${m}${x ? ':' + String(x).padStart(2, '0') : ''}`; };
const ritmoDe = (km, s) => { if (!km || !s) return ''; const p = s / km; return `${Math.floor(p / 60)}:${String(Math.round(p % 60)).padStart(2, '0')}/km`; };
const resumoFeito = (x) => x.feito_km || x.feito_tempo_s ? [x.feito_km && `${String(x.feito_km).replace('.', ',')} km`, x.feito_tempo_s && sParaTempo(x.feito_tempo_s), ritmoDe(x.feito_km, x.feito_tempo_s)].filter(Boolean).join(' · ') : '';
const TIPOS_TREINO = { rodagem: 'Rodagem', intervalado: 'Intervalado', tempo: 'Ritmo / tempo', longao: 'Longão', subida: 'Subida / trilha', forca: 'Força', regenerativo: 'Regenerativo', descanso: 'Descanso', prova: 'Prova', outro: 'Outro' };
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const segundaDe = (d) => { const x = new Date((d || hoje()) + 'T12:00:00'); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x.toISOString().slice(0, 10); };
const somaDias = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const ORIGEM = { treinador: 'Treinador', externo: 'Treinador (lançado pela Aprumo)', autoprescrito: 'Autoprescrito' };

const RELOGIOS = { garmin: 'Garmin', coros: 'Coros', suunto: 'Suunto', polar: 'Polar', apple: 'Apple Watch', amazfit: 'Amazfit', wahoo: 'Wahoo', outro: 'Outro', nenhum: 'Não uso relógio' };
// Aceita "i123456", "123456" ou o link colado do intervals.icu. Vazio → null; inválido → false.
function normalizaIntervals(txt) {
  const t = (txt || '').trim();
  if (!t) return null;
  const m = t.match(/(?:^|athlete\/|\/)(i?\d{1,10})(?:\/|$|\?)/i) || t.match(/^(i?\d{1,10})$/i);
  if (!m) return false;
  return 'i' + m[1].replace(/^i/i, '');
}
const linkIntervals = (id) => `https://intervals.icu/athlete/${id}/activities`;

// ---- intervals.icu pelo login (OAuth) — ver supabase/functions/intervals/LEIAME.md
// Fica DESLIGADO até o app ser aprovado no intervals.icu e a função publicada; aí é só trocar para true.
// Na prévia (modo dev) já aparece, com atividades fictícias.
const INTERVALS_OAUTH_LIGADO = false;
const demoManual = () => { try { return sessionStorage.getItem('demo_manual') === '1'; } catch { return false; } };
const intervalsOAuth = () => INTERVALS_OAUTH_LIGADO || (modoDev() && !demoManual());
// "ligado": pelo login (OAuth) quando está ativo; senão, quando o atleta já informou o ID
const relogioLigado = (a) => (intervalsOAuth() ? !!a.intervals_conectado_em : !!a.intervals_id);
const chamaIntervals = async (corpo) => {
  const { data, error } = await sb.functions.invoke('intervals', { body: corpo });
  if (error) { const e = new Error(error.message || 'intervals'); e.detalhe = data; throw e; }
  return data;
};
async function conectarIntervals(bt) {
  bt.disabled = true;
  try {
    const r = await chamaIntervals({ acao: 'iniciar', volta: '#/eu/treino' });
    if (r?.url) { location.href = r.url; return; }
    toast('Não deu para abrir o intervals.icu agora. Tente de novo.', true);
  } catch (e) { toast('A conexão automática ainda não está disponível. Use o passo a passo abaixo.', true); }
  bt.disabled = false;
}
// a volta do login do intervals.icu chega com ?intervals=ok|erro|cancelado antes do hash
function avisoVoltaIntervals() {
  const r = new URLSearchParams(location.search).get('intervals');
  if (!r) return;
  history.replaceState(null, '', location.pathname + location.hash);
  if (r === 'ok') toast('Relógio conectado. As suas atividades aparecem ao lado de cada treino.');
  else if (r === 'erro') toast('Não deu para conectar ao intervals.icu. Tente de novo.', true);
}
// atividades do relógio na semana mostrada: preenche os espaços que cada treino deixou (sem segurar a tela)
const fmtKm = (m) => (m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km';
const fmtDur = (s) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`; };
const ICONE_ATV = { Run: 'corrida', TrailRun: 'trail', VirtualRun: 'corrida', Walk: 'caminhada', Hike: 'trilha', Snowshoe: 'trilha', Ride: 'pedal', VirtualRide: 'pedal', MountainBikeRide: 'pedal', GravelRide: 'pedal', EBikeRide: 'pedal', EMountainBikeRide: 'pedal', TrackRide: 'pedal', Swim: 'natacao', OpenWaterSwim: 'natacao', WeightTraining: 'musculacao', Crossfit: 'musculacao', Yoga: 'yoga', Pilates: 'yoga', Rowing: 'remo', VirtualRow: 'remo', Workout: 'cardio', HighIntensityIntervalTraining: 'cardio' };
const TIPOS_ATV = { Run: 'Corrida', TrailRun: 'Trail', VirtualRun: 'Corrida (esteira)', Walk: 'Caminhada', Hike: 'Trilha', Ride: 'Pedal', VirtualRide: 'Pedal (rolo)', WeightTraining: 'Musculação', Workout: 'Cardio · força', Swim: 'Natação', Yoga: 'Yoga', OpenWaterSwim: 'Natação no mar', MountainBikeRide: 'Mountain bike', GravelRide: 'Gravel', EBikeRide: 'Pedal elétrico', EMountainBikeRide: 'Mountain bike elétrica', TrackRide: 'Pedal na pista', Crossfit: 'Crossfit', Pilates: 'Pilates', HighIntensityIntervalTraining: 'Intervalado de alta intensidade', Elliptical: 'Elíptico', Rowing: 'Remo', VirtualRow: 'Remo (máquina)', StairStepper: 'Escada', Other: 'Atividade' };
// ── Cartão do treino sincronizado (Daiane, 27/12/2026): leitura do que o relógio mandou, para atleta e equipe.
// Resumo · coração (FC e zonas) · previsto × feito em uma frase · tiros e voltas · link para o intervals.
const ritmoTxt = (sPorKm) => { if (!sPorKm) return null; const t = Math.round(sPorKm); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}/km`; };
const tempoVolta = (seg) => { const t = Math.round(seg); return t >= 3600 ? sParaTempo(t) : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const ATV_CORRIDA = ['Run', 'TrailRun', 'VirtualRun'];
const ROT_VOLTA = { WARMUP: 'Aquec.', COOLDOWN: 'Desaquec.', RECOVERY: 'Recup.', REST: 'Pausa' };
const ritmoAtv = (x) => (x.velocidade > 0 ? 1000 / x.velocidade : x.distancia_m > 0 && x.tempo_s ? x.tempo_s / (x.distancia_m / 1000) : null);
const cadenciaPassos = (c) => (c ? Math.round(c < 120 ? c * 2 : c) : null);   // relógio que manda por perna: dobra
// volume e zona prescritos, lidos do texto do treino ("10 km", "45 min", "1h20", "Z2 · 5:30/km")
function previstoDe(x) {
  const v = String(x.volume || '');
  const km = v.match(/(\d+(?:[.,]\d+)?)\s*km/i), hm = v.match(/(\d+)\s*h\s*(\d+)?/i), mi = v.match(/(\d+)\s*min/i);
  const zona = String(x.intensidade || x.descricao || '').match(/\bZ\s?([1-5])\b/i);
  return { km: km ? Number(km[1].replace(',', '.')) : null, min: hm ? Number(hm[1]) * 60 + Number(hm[2] || 0) : mi ? Number(mi[1]) : null, zona: zona ? Number(zona[1]) : null };
}
// a frase do previsto × feito (pela distância ou tempo, e pela frequência cardíaca quando o relógio manda as 5 zonas)
function leituraPrevisto(x, atv) {
  const p = previstoDe(x), frases = [], flags = { mais: false, menos: false, forte: false, fraco: false };
  const comp = (feito, prev, un) => { const d = (feito - prev) / prev; if (Math.abs(d) <= 0.15) return null; flags[d > 0 ? 'mais' : 'menos'] = true; return `${Math.round(Math.abs(d) * 100)}% ${d > 0 ? 'mais' : 'menos'} ${un} que o previsto`; };
  if (p.km && atv.distancia_m) { const f = comp(atv.distancia_m / 1000, p.km, 'distância'); if (f) frases.push(f); }
  else if (p.min && atv.tempo_s) { const f = comp(atv.tempo_s / 60, p.min, 'tempo'); if (f) frases.push(f); }
  const z = atv.zonas_fc, tot = z ? z.reduce((s2, n) => s2 + (n || 0), 0) : 0;
  if (p.zona && z && z.length >= 5 && tot > 0) {
    const acima = z.slice(p.zona).reduce((s2, n) => s2 + (n || 0), 0) / tot, naZona = z.slice(p.zona - 1).reduce((s2, n) => s2 + (n || 0), 0) / tot;
    if (p.zona <= 3 && acima > 0.35) { flags.forte = true; frases.push(`${Math.round(acima * 100)}% do tempo acima da zona pedida (Z${p.zona}), pela frequência cardíaca`); }
    else if (p.zona >= 4 && naZona < 0.2) { flags.fraco = true; frases.push(`pouco tempo na zona pedida (Z${p.zona}), pela frequência cardíaca`); }
  }
  if (!p.km && !p.min && !(p.zona && z)) return null;
  const ok = !frases.length;
  return { ok, ...flags, texto: ok ? 'Dentro do previsto' : frases.join(' · ').replace(/^./, (c) => c.toUpperCase()) };
}
// liga cada treino de corrida à corrida principal do dia no relógio (a mais longa) e lê previsto × feito
function comparaComRelogio(sessoes, atividades) {
  const porDia = {};
  (atividades || []).filter((x) => ATV_CORRIDA.includes(x.tipo)).forEach((x) => { if (!porDia[x.data] || (x.distancia_m || 0) > (porDia[x.data].distancia_m || 0)) porDia[x.data] = x; });
  return sessoes.filter((x) => TIPOS_CORRIDA.includes(x.tipo) && porDia[x.data]).map((x) => ({ sessao: x, atv: porDia[x.data], leitura: leituraPrevisto(x, porDia[x.data]) }));
}
// Resumo da semana (Daiane, 27/12/2026): km previsto × feito, carga, treinos fora do previsto
function resumoSemanaRelogio(sessoes, atividades, ehDono) {
  const corridas = sessoes.filter((x) => TIPOS_CORRIDA.includes(x.tipo));
  const kmPrev = corridas.reduce((t, x) => t + (previstoDe(x).km || 0), 0);
  const runs = (atividades || []).filter((x) => ATV_CORRIDA.includes(x.tipo));
  const kmRelogio = runs.reduce((t, x) => t + (x.distancia_m || 0), 0) / 1000;
  const kmManual = corridas.filter((x) => !runs.some((r) => r.data === x.data)).reduce((t, x) => t + (Number(x.feito_km) || 0), 0);
  const kmFeito = kmRelogio + kmManual;
  const subida = runs.reduce((t, x) => t + (x.subida_m || 0), 0);
  const carga = (atividades || []).reduce((t, x) => t + (x.carga || 0), 0);
  const comp = comparaComRelogio(sessoes, atividades).filter((c) => c.leitura && !c.leitura.ok);
  if (!kmPrev && !kmFeito && !carga) return null;
  const fmt1 = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const pct = kmPrev ? Math.round((kmFeito / kmPrev) * 100) : null;
  const dia = (d) => { const dt = new Date(d + 'T12:00:00'); return `${DIAS[(dt.getDay() + 6) % 7].toLowerCase()} ${String(dt.getDate()).padStart(2, '0')}`; };
  return h('div', { class: 'resumo-sem' },
    h('div', { class: 'sem-eyebrow' }, 'Resumo da semana'),
    h('div', { class: 'atv-nums' },
      h('div', null, h('b', null, fmt1(kmFeito), h('small', null, 'km')), h('span', null, kmPrev ? `feitos de ${fmt1(kmPrev)} previstos${pct != null ? ` (${pct}%)` : ''}` : 'corridos')),
      subida > 0 ? h('div', null, h('b', null, String(Math.round(subida)), h('small', null, 'm')), h('span', null, 'de subida')) : null,
      !ehDono && carga > 0 ? h('div', null, h('b', null, String(Math.round(carga))), h('span', null, 'de carga no intervals')) : null,
      h('div', null, h('b', null, String(comp.length)), h('span', null, comp.length === 1 ? 'treino fora do previsto' : 'treinos fora do previsto'))),
    kmPrev > 0 && h('div', { class: 'resumo-barra', title: `${pct}% do volume previsto` }, h('i', { style: `width:${Math.min(100, pct || 0)}%` }), pct > 100 && h('i', { class: 'excesso', style: `width:${Math.min(50, pct - 100)}%` })),
    comp.length > 0 && h('ul', { class: 'resumo-fora' }, comp.map((c) => h('li', null, h('strong', null, `${dia(c.sessao.data)} · ${TIPOS_TREINO[c.sessao.tipo] || c.sessao.tipo}: `), c.leitura.texto))),
    kmManual > 0 && h('div', { class: 'mudo', style: 'font-size:12px' }, `Inclui ${fmt1(kmManual)} km registrados à mão.`));
}
function barraZonas(z, fcMax) {
  const tot = z.reduce((s2, n) => s2 + (n || 0), 0);
  if (!tot) return null;
  const cores = ['#E9D9D2', '#D3AD9F', '#B97A68', '#9A4A3A', '#6E2418', '#4A140C', '#2E0904'];
  const pcts = z.map((n) => Math.round(((n || 0) / tot) * 100));
  return h('div', { class: 'zonas-fc', title: 'Tempo em cada zona de frequência cardíaca' },
    h('div', { class: 'zonas-cab' }, h('strong', null, 'Zonas cardíacas'), fcMax && h('span', null, `Máxima de ${Math.round(fcMax)} bpm`)),
    h('div', { class: 'zonas-barra' }, z.map((n, i) => (n ? h('i', { style: `flex:${n};background:${cores[i] || cores[cores.length - 1]}`, title: `Z${i + 1}: ${pcts[i]}%` }) : null))),
    h('div', { class: 'zonas-leg' }, z.map((n, i) => n > 0 && h('span', null, h('i', { style: `background:${cores[i] || cores[cores.length - 1]}` }), h('b', null, `Z${i + 1}`), `${pcts[i]}%`))));
}
function cartaoAtividade(atv, sessao, a, ehDono) {
  const ritmo = ritmoTxt(ritmoAtv(atv));
  // previsto × feito só entre corrida e corrida (uma caminhada ou um cardio no mesmo dia não é comparado com o treino)
  const leitura = sessao && TIPOS_CORRIDA.includes(sessao.tipo) && ATV_CORRIDA.includes(atv.tipo) ? leituraPrevisto(sessao, atv) : null;
  const caixaVoltas = h('div');
  const verVoltas = async (bt) => {
    if (caixaVoltas.childNodes.length) { limpa(caixaVoltas); bt.textContent = 'Ver tiros e voltas'; return; }
    bt.disabled = true;
    try {
      const r = await chamaIntervals({ acao: 'voltas', atleta_id: a.id, atividade_id: atv.id });
      const vs = (r?.voltas || []).filter((v) => v.tempo_s);
      if (!vs.length) return poe(caixaVoltas, h('div', { class: 'mudo', style: 'font-size:12px' }, 'O relógio não mandou tiros nem voltas desta atividade.'));
      // só é treino de tiros quando há trechos de recuperação; voltas automáticas (todas WORK) ficam como "Volta"
      const trab = vs.some((v) => v.tipo === 'WORK') && vs.some((v) => v.tipo && v.tipo !== 'WORK');
      poe(caixaVoltas, h('div', { class: 'voltas-rolar' }, h('table', { class: 'voltas' },
        h('thead', null, h('tr', null, ['', 'Dist.', 'Tempo', 'Ritmo', 'FC'].map((t2) => h('th', null, t2)))),
        h('tbody', null, vs.map((v, i) => h('tr', { class: trab && v.tipo !== 'WORK' ? 'volta-rec' : '' },
          h('td', null, trab ? (v.tipo === 'WORK' ? `Tiro ${vs.slice(0, i + 1).filter((y) => y.tipo === 'WORK').length}` : ROT_VOLTA[v.tipo] || 'Recup.') : `Volta ${i + 1}`),
          h('td', null, v.distancia_m ? (v.distancia_m < 950 ? `${Math.round(v.distancia_m)} m` : fmtKm(v.distancia_m)) : '—'), h('td', null, tempoVolta(v.tempo_s)),
          h('td', null, ritmoTxt(v.velocidade > 0 ? 1000 / v.velocidade : null) || '—'), h('td', null, v.fc_media ? String(Math.round(v.fc_media)) : '—')))))));
      bt.textContent = 'Fechar tiros e voltas';
    } catch { toast('Não consegui buscar os tiros agora.', true); } finally { bt.disabled = false; }
  };
  const btVoltas = (atv.voltas > 1 || ['intervalado', 'tempo', 'prova'].includes(sessao?.tipo)) && h('button', { type: 'button', class: 'leve mini', onclick: (e) => verVoltas(e.currentTarget) }, 'Ver tiros e voltas');
  const extra = [atv.carga != null && `carga ${Math.round(atv.carga)}`, atv.rpe != null && `esforço ${atv.rpe}/10`, atv.calorias && `${Math.round(atv.calorias)} kcal`].filter(Boolean);
  const esporte = ICONE_ATV[atv.tipo] || 'outro';
  const temZonas = atv.zonas_fc && atv.zonas_fc.some((n) => n > 0);
  const num = (valor, un, rot) => h('div', null, h('b', null, valor, un && h('small', null, un)), h('span', null, rot));
  return h('div', { class: 'atv-card' },
    h('div', { class: 'atv-topo' },
      h('span', { class: 'atv-ic' }, iconeEsporte(esporte)),
      h('div', { class: 'atv-nome' }, h('strong', null, TIPOS_ATV[atv.tipo] || atv.tipo), h('span', null, [atv.hora, atv.aparelho].filter(Boolean).join(' · '))),
      h('div', { class: 'atv-bts' }, btVoltas, h('a', { class: 'botao leve mini', href: `https://intervals.icu/activities/${encodeURIComponent(atv.id)}`, target: '_blank', rel: 'noopener' }, 'Abrir no intervals'))),
    h('div', { class: 'atv-nums' },
      atv.distancia_m ? num(fmtKm(atv.distancia_m).replace(' km', ''), 'km', 'Distância') : null,
      atv.tempo_s ? num(tempoVolta(atv.tempo_s), null, 'Tempo') : null,
      !ritmo || !atv.distancia_m ? null
        : esporte === 'pedal' ? num((3600 / ritmoAtv(atv)).toLocaleString('pt-BR', { maximumFractionDigits: 1 }), 'km/h', 'Velocidade média')
        : esporte === 'natacao' ? num(tempoVolta(ritmoAtv(atv) / 10), '/100 m', 'Ritmo médio')
        : num(ritmo.replace('/km', ''), '/km', 'Ritmo médio'),
      atv.subida_m ? num(String(Math.round(atv.subida_m)), 'm', 'Subida') : null,
      atv.fc_media ? num(String(Math.round(atv.fc_media)), 'bpm', !temZonas && atv.fc_max ? `FC média, máx. ${Math.round(atv.fc_max)}` : 'FC média') : null,
      // a cadência só vira passos em corrida e caminhada; no pedal são giros
      !atv.cadencia ? null : esporte === 'pedal' ? num(String(Math.round(atv.cadencia)), 'rpm', 'Cadência')
        : ['corrida', 'trail', 'caminhada', 'trilha'].includes(esporte) ? num(String(cadenciaPassos(atv.cadencia)), null, 'Passos por min') : null),
    temZonas && barraZonas(atv.zonas_fc, atv.fc_max),
    leitura && h('div', { class: 'atv-leitura ' + (leitura.ok ? 'ok' : 'fora') }, leitura.ok && icone('ok', 14), h('span', null, leitura.texto)),
    !ehDono && extra.length > 0 && h('div', { class: 'mudo', style: 'font-size:13px' }, extra.join(' · ')),
    caixaVoltas);
}
async function preencheAtividades(card, a, sem, ehDono, sessoes = [], recarregar = null) {
  const slots = [...card.querySelectorAll('.atv-slot')];
  if (!slots.length && !card.querySelector('.resumo-slot')) return;
  let r;
  try { r = await chamaIntervals({ acao: 'atividades', atleta_id: a.id, de: sem.inicio, ate: somaDias(sem.inicio, 6) }); } catch { card.querySelector('.resumo-slot')?.remove(); return; }
  // para a equipe: diz por que o relógio não aparece (o atleta não vê esses avisos técnicos)
  const motivo = { sem_chave: 'Leitura do intervals.icu desligada: falta a chave da Daiane no servidor.', sem_permissao: 'O intervals.icu recusou: confira se o atleta adicionou a Daiane como treinadora e se o ID está certo.', sem_id: 'O atleta ainda não informou o ID do intervals.icu.' }[r?.erro];
  if (motivo && !ehDono && !card.querySelector('.atv-aviso')) card.querySelector('h2, h3')?.after(h('div', { class: 'atv-aviso mudo', style: 'font-size:12px;margin:4px 0 8px' }, motivo));
  // o relógio acabou de marcar treinos como feitos: redesenha a semana com a marcação nova
  if (r?.marcados > 0 && recarregar) return recarregar();
  const slotResumo = card.querySelector('.resumo-slot');
  if (slotResumo) poe(limpa(slotResumo), resumoSemanaRelogio(sessoes, r?.atividades || [], ehDono));
  const porDia = {};
  (r?.atividades || []).forEach((x) => (porDia[x.data] = porDia[x.data] || []).push(x));
  slots.forEach((slot) => {
    const lista = porDia[slot.dataset.data] || [];
    if (!lista.length) return;
    const sessao = sessoes.find((x) => x.id === slot.dataset.sessao);
    // com mais de uma atividade no dia, só a corrida mais longa é comparada com o previsto
    const principal = lista.filter((x) => ATV_CORRIDA.includes(x.tipo)).sort((p1, p2) => (p2.distancia_m || 0) - (p1.distancia_m || 0))[0];
    poe(limpa(slot), lista.map((x) => cartaoAtividade(x, x === principal ? sessao : null, a, ehDono)));
  });
}

// Passo a passo guiado para ligar o relógio pelo intervals.icu. Cada passo marca "feito" ao ser aberto (lembrado neste aparelho).
const SEM_CONEXAO_DIRETA = ['apple', 'amazfit', 'outro'];
function telaConectarRelogio(a, corpo) {
  corpo.classList.add('rl-pagina');
  const chave = 'relogio_passos_' + a.id;
  let feitos = {};
  try { feitos = JSON.parse(localStorage.getItem(chave) || '{}'); } catch { feitos = {}; }
  if (!intervalsOAuth() && a.intervals_id) feitos[3] = true;
  // marca só o passo (sem redesenhar a tela, para não repetir a entrada)
  const marca = (n) => {
    feitos[n] = true;
    try { localStorage.setItem(chave, JSON.stringify(feitos)); } catch { /* sem armazenamento: só não lembra */ }
    const li = corpo.querySelector(`.rl-passo[data-n="${n}"]`);
    if (!li) return;
    li.classList.add('feito'); poe(limpa(li.querySelector('.rl-num')), icone('ok', 16));
    li.querySelector('.rl-pular')?.remove();
  };
  const nomeRel = a.relogio && !['nenhum', 'outro'].includes(a.relogio) ? RELOGIOS[a.relogio] : 'o seu relógio';
  const oauth = intervalsOAuth();
  const passo = (n, titulo, texto, acao) => h('li', { class: 'rl-passo' + (feitos[n] ? ' feito' : ''), 'data-n': n },
    h('span', { class: 'rl-num' }, feitos[n] ? icone('ok', 16) : String(n)),
    h('div', { class: 'rl-txt' }, h('h3', null, titulo), texto, acao && h('div', { class: 'rl-acao' }, acao)));
  const desenha = () => {
    if (oauth && a.intervals_conectado_em) {
      poe(limpa(corpo), h('div', { class: 'card rl-ok' }, h('span', { class: 'rl-num feito' }, icone('ok', 16)),
        h('div', null, h('h3', null, 'Relógio conectado'), h('p', { class: 'mudo' }, 'As suas atividades aparecem ao lado de cada treino em Meu treino, para você e para a equipe.'),
          h('a', { class: 'botao mini', href: '#/eu/treino' }, 'Ver meu treino'))));
      return;
    }
    const bt = h('button', { onclick: () => conectarIntervals(bt) }, 'Conectar intervals.icu');
    // modo manual: o atleta cola o ID aqui mesmo
    const campoId = h('input', { type: 'text', placeholder: 'i123456', value: a.intervals_id || '', 'aria-label': 'Seu ID no intervals.icu', autocomplete: 'off', spellcheck: 'false' });
    const salvo = h('p', { class: 'rl-salvo', hidden: !a.intervals_id }, a.intervals_id ? `ID salvo: ${a.intervals_id}` : '');
    const salvaId = async (e) => {
      e.preventDefault();
      const id = normalizaIntervals(campoId.value);
      if (!id) return toast('Confira o ID. Ele começa com "i" seguido de números, como i123456.', true);
      await q(sb.from('atletas').update({ intervals_id: id }).eq('id', a.id));
      a.intervals_id = id; campoId.value = id; salvo.textContent = `ID salvo: ${id}`; salvo.hidden = false;
      marca(3); toast('ID salvo.');
    };
    const passo3 = oauth
      ? passo(3, 'Autorize a Aprumo', h('p', { class: 'mudo' }, 'Toque abaixo, entre com a sua conta do intervals.icu e autorize. Você volta para cá sozinho.'), bt)
      : passo(3, 'Cole aqui o seu ID do intervals.icu',
        h('p', { class: 'mudo' }, 'No intervals.icu, em Settings, desça até Developer Settings: o Athlete ID é algo como i123456. Também dá para colar o link da sua página de atividades.'),
        h('form', { class: 'rl-id', onsubmit: salvaId }, campoId, h('button', { type: 'submit', class: 'mini' }, 'Salvar ID'), salvo));
    const passo4 = !oauth && passo(4, 'Adicione a Daiane como treinadora',
      h('p', { class: 'mudo' }, 'Em intervals.icu/athletes, toque em Add coach, busque "Daiane Santos" e envie o pedido. Quando ela aceitar, a equipe passa a ver as suas atividades.'),
      h('a', { class: 'botao sec mini', href: 'https://intervals.icu/athletes', target: '_blank', rel: 'noopener', onclick: () => marca(4) }, 'Abrir intervals.icu/athletes'));
    poe(limpa(corpo),
      h('p', { class: 'rl-intro' }, `${oauth ? 'Três' : 'Quatro'} passos, uma vez só. Depois disso, tudo o que você registrar no relógio fica visível para a equipe acompanhar os seus treinos.`),
      h('ol', { class: 'rl-passos' },
        passo(1, 'Crie a sua conta no intervals.icu',
          h('p', { class: 'mudo' }, 'É grátis. O intervals.icu é a ponte entre o relógio e a Aprumo. Se você já tem conta, pule este passo.'),
          h('span', { class: 'linha' },
            h('a', { class: 'botao sec mini', href: 'https://intervals.icu', target: '_blank', rel: 'noopener', onclick: () => marca(1) }, 'Abrir intervals.icu'),
            !feitos[1] && h('button', { class: 'leve mini rl-pular', onclick: () => marca(1) }, 'Já tenho conta'))),
        passo(2, `Ligue ${nomeRel} no intervals.icu`,
          h('div', { class: 'mudo' },
            h('p', null, 'No intervals.icu, abra Settings (a engrenagem) e procure a parte de conexões. Toque em ', h('strong', null, 'Connect'), ` ao lado ${['garmin', 'coros', 'suunto', 'polar'].includes(a.relogio) ? 'de ' + RELOGIOS[a.relogio] : 'da marca do seu relógio'}, entre com a conta do relógio e autorize.`),
            h('p', null, 'Ligue direto o relógio, não o Strava. O Strava não deixa a equipe ver as suas atividades.'),
            SEM_CONEXAO_DIRETA.includes(a.relogio) && h('p', null, 'Se o seu relógio não aparece nas conexões do intervals.icu, fale com a Daiane pelo WhatsApp antes de seguir.')),
          h('a', { class: 'botao sec mini', href: 'https://intervals.icu/settings', target: '_blank', rel: 'noopener', onclick: () => marca(2) }, 'Abrir as configurações')),
        passo3, passo4),
      h('p', { class: 'mudo rl-rodape' }, oauth
        ? 'Você marca o que fez e comenta na planilha da Aprumo, como sempre. O relógio só mostra o que foi registrado. Dá para desconectar quando quiser, em Meu treino.'
        : 'Você marca o que fez e comenta na planilha da Aprumo, como sempre. O relógio só mostra o que foi registrado. Para trocar o ID depois, use Meu perfil.'));
  };
  desenha();
}

function guiaRelogio() {
  const lk = (u, t) => h('a', { href: u, target: '_blank', rel: 'noopener' }, t);
  return h('details', { class: 'guia' }, h('summary', null, 'Como conectar o seu relógio (passo a passo)'),
    h('ol', null,
      h('li', null, 'Entre em ', lk('https://intervals.icu', 'intervals.icu'), ' e crie a sua conta gratuita.'),
      h('li', null, 'Vá em Configurações → aba ', h('strong', null, 'Conexões'), ' e conecte ', h('strong', null, 'direto a conta do seu relógio'), ' (Garmin, Coros, Suunto, Polar…). Deixe marcado "Baixar atividades" e, se o seu treino for montado lá, "Carregar treinos planejados": eles vão para o relógio na próxima sincronização.'),
      h('li', null, 'Use o Strava só se o seu relógio não tiver conexão direta. Atividades que chegam pelo Strava ficam visíveis só para você: a equipe não enxerga.'),
      h('li', null, 'Copie o seu ID: em Configurações, desça até ', h('strong', null, 'Configurações de Desenvolvedor → ID do Atleta'), ' (algo como i123456). Cole em Meu perfil → "Seu ID no intervals.icu".'),
      h('li', null, 'Para a equipe acompanhar: abra ', lk('https://intervals.icu/athletes', 'intervals.icu/athletes'), ', clique em ', h('strong', null, 'Adicionar treinador'), ', busque "Daiane Santos" e envie o pedido. A Daiane aceita e passa a ver as suas atividades e o seu calendário.')),
    h('p', { class: 'mudo' }, 'A planilha da Aprumo continua sendo o lugar onde você marca o que fez e comenta. O intervals.icu é a ponte com o relógio.'));
}

function cartaoRelogio(a, ehDono) {
  if (intervalsOAuth()) {
    const conectado = !!a.intervals_conectado_em;
    if (!conectado && !ehDono && !a.intervals_id) return null;
    const bt = h('button', { class: 'mini', onclick: () => conectarIntervals(bt) }, 'Conectar intervals.icu');
    const desconectar = h('button', { class: 'leve mini', onclick: async () => {
      if (!await confirma('As atividades do relógio deixam de aparecer na Aprumo. Dá para conectar de novo quando quiser.', { titulo: 'Desconectar o intervals.icu?', ok: 'Desconectar' })) return;
      try { await chamaIntervals({ acao: 'desconectar', atleta_id: a.id }); a.intervals_conectado_em = null; toast('Desconectado.'); render(); } catch { toast('Não deu para desconectar agora.', true); }
    } }, 'Desconectar');
    return h('div', { class: 'card nao-imprime' },
      h('div', { class: 'linha entre' },
        h('div', null, h('h3', { style: 'margin:0' }, 'Relógio e atividades'),
          h('div', { class: 'mudo' }, conectado
            ? [h('span', { class: 'ok-pt' }), `Conectado ao intervals.icu${a.intervals_id ? ` · ${a.intervals_id}` : ''}${a.relogio ? ` · ${RELOGIOS[a.relogio] || a.relogio}` : ''}`]
            : ehDono ? 'Conecte o seu relógio: as atividades aparecem ao lado de cada treino, para você e para a equipe.' : `intervals.icu ${a.intervals_id} (informado à mão)`)),
        h('div', { class: 'linha' },
          a.intervals_id && h('a', { class: 'botao sec mini', href: linkIntervals(a.intervals_id), target: '_blank', rel: 'noopener' }, 'Ver no intervals.icu'),
          ehDono && (conectado ? desconectar : bt))),
      ehDono && !conectado && h('p', { class: 'mudo', style: 'margin:12px 0 0;font-size:14px' }, 'Ainda não tem intervals.icu ou não ligou o relógio lá? ', h('a', { href: '#/eu/relogio' }, 'Siga o passo a passo'), ', são 3 passos.'));
  }
  const tem = a.relogio || a.intervals_id;
  if (!tem && !ehDono) return null;
  return h('div', { class: 'card nao-imprime' },
    h('div', { class: 'linha entre' },
      h('div', null, h('h3', { style: 'margin:0' }, 'Relógio e atividades'),
        h('div', { class: 'mudo' }, tem ? [a.relogio ? RELOGIOS[a.relogio] || a.relogio : 'Relógio não informado', a.intervals_id ? ` · intervals.icu ${a.intervals_id}` : ' · sem intervals.icu'].join('') : 'Conecte o seu relógio para a equipe acompanhar o que você fez.')),
      h('div', { class: 'linha' }, a.intervals_id && h('a', { class: 'botao sec mini', href: linkIntervals(a.intervals_id), target: '_blank', rel: 'noopener' }, 'Ver atividades'),
        ehDono && (a.intervals_id ? h('a', { class: 'botao leve mini', href: '#/eu/perfil' }, 'Alterar') : h('a', { class: 'botao mini', href: '#/eu/relogio' }, 'Conectar')))),
    ehDono && !a.intervals_id && h('p', { class: 'mudo', style: 'margin:12px 0 0;font-size:14px' }, 'Ainda não tem intervals.icu ou não ligou o relógio lá? ', h('a', { href: '#/eu/relogio' }, 'Siga o passo a passo'), ', são 4 passos.'));
}

// Imprimir / salvar PDF da seção atual (o navegador oferece "Salvar como PDF").
// botão "Editar" das linhas: ícone de lápis (o texto vira dica)
const btEditar = (acao, titulo = 'Editar') => h('button', { type: 'button', class: 'icone-bt', title: titulo, 'aria-label': titulo, onclick: (e) => { e.preventDefault(); acao(); } }, icone('edit', 16));
function botaoImprimir(a, titulo) {
  return h('button', { class: 'leve imprimir nao-imprime', title: 'Imprimir ou salvar em PDF', onclick: () => imprimir(a, titulo) }, 'Imprimir');
}
function imprimir(a, titulo) {
  document.querySelectorAll('.cabecalho-impressao').forEach((x) => x.remove());
  const cab = h('div', { class: 'cabecalho-impressao' },
    h('div', { class: 'imp-marca' }, h('span', null, '['), ' aprumo ', h('span', null, ']')),
    h('div', { class: 'imp-info' }, h('strong', null, a.nome), h('span', null, `${titulo} · emitido em ${fmtDataCampo(hoje())}`)));
  $app.prepend(cab);
  const antes = document.title; document.title = `Aprumo - ${titulo} - ${a.nome}`;
  setTimeout(() => { window.print(); document.title = antes; cab.remove(); }, 50);
}
// na impressão (pelo botão ou Ctrl+P), os detalhes que ficam recolhidos na tela saem abertos
const DETALHES_IMPRESSAO = 'details.rel-det, details.tabela-dados';
let detalhesAbertosParaImprimir = [];
window.addEventListener('beforeprint', () => {
  detalhesAbertosParaImprimir = [...document.querySelectorAll(DETALHES_IMPRESSAO)].filter((d) => !d.open);
  detalhesAbertosParaImprimir.forEach((d) => { d.open = true; });
});
window.addEventListener('afterprint', () => { detalhesAbertosParaImprimir.forEach((d) => { d.open = false; }); detalhesAbertosParaImprimir = []; });

async function secaoTreino(a, corpo, idx, focoId) {
  const papel = S.perfil.papel;
  const ehDono = papel === 'atleta' && S.atleta?.id === a.id;
  const podeLancar = papel === 'admin' || (papel === 'profissional' && minhasAreas().includes('treino')) || (ehDono && a.treino_origem === 'autoprescrito');
  const semanas = await q(sb.from('semanas_treino').select('*').eq('atleta_id', a.id).order('inicio', { ascending: false }).limit(12));
  const sessoes = semanas.length ? await q(sb.from('sessoes_treino').select('*').in('semana_id', semanas.map((x) => x.id)).order('data')) : [];
  const [exFisio, ciclo] = await Promise.all([lembreteExercicios(a, ehDono), avisoCicloTreino(a)]);
  limpa(corpo);
  const recarregar = (k) => secaoTreino(a, corpo, typeof k === 'number' ? k : idx);
  // o treino (com o dia de hoje no topo) vem primeiro; relógio, exercícios e ciclo ficam logo depois
  const apoio = h('div', { class: 'treino-apoio' });
  poe(apoio, cartaoRelogio(a, ehDono), exFisio, ciclo);
  if (!a.treino_origem && papel === 'admin') poe(corpo, h('div', { class: 'card briefing-box' }, 'Defina quem prescreve o treino deste atleta na aba ', h('a', { href: `#/a/${a.id}/equipe`, class: 'acao' }, 'Equipe'), '.'));
  const caixa = h('div', { class: 'card', style: 'display:none' });
  const lancar = podeLancar && h('button', { class: 'criar mini-criar', onclick: () => { caixa.style.display = 'block'; formSemana(a, caixa, null, [], (salvo) => secaoTreino(a, corpo, undefined, salvo?.id)); } }, icone('plus', 16), h('span', { class: 'rot' }, 'Lançar semana'));
  if (!podeLancar && ehDono) poe(corpo, h('p', { class: 'mudo' }, a.treino_origem ? 'A sua planilha é prescrita pelo seu treinador. Marque o que fez e comente: a equipe acompanha por aqui.'
    : 'A forma como o seu treino entra aqui ainda está sendo definida com a Daiane.'));
  if (!semanas.length) return poe(corpo, h('div', { class: 'linha entre bloco-tit' }, h('h2', null, 'Planilha de treino'), lancar), caixa, apoio, vazio('Nenhuma semana de treino lançada ainda.', { icone: 'activity', titulo: 'Sem treinos lançados' }));
  // semana mostrada: a da data de hoje ou a mais recente que já começou
  if (focoId) idx = semanas.findIndex((x) => x.id === focoId);
  if (idx == null || idx < 0) { idx = semanas.findIndex((x) => x.inicio <= hoje()); if (idx < 0) idx = semanas.length - 1; }
  idx = Math.max(0, Math.min(idx, semanas.length - 1));
  const sem = semanas[idx];
  poe(corpo, caixa, cartaoSemana(a, sem, sessoes.filter((x) => x.semana_id === sem.id), { podeLancar, ehDono, recarregar,
    nav: h('div', { class: 'linha', style: 'gap:16px' },
      semanas.length > 1 && navSemana(idx < semanas.length - 1, idx > 0, () => recarregar(idx + 1), () => recarregar(idx - 1), () => secaoTreino(a, corpo, -1), sem.inicio <= hoje() && hoje() <= somaDias(sem.inicio, 6)),
      botaoImprimir(a, 'Planilha de treino'), lancar) }));
  poe(corpo, apoio, legendaPlanilha());
  poe(corpo, await recuperacaoDaSemana(a, sem.inicio));
}

const fmtSemana = (ini) => { const fim = somaDias(ini, 6); const a = new Date(ini + 'T12:00:00'), b = new Date(fim + 'T12:00:00');
  const mes = (x) => x.toLocaleDateString('pt-BR', { month: 'long' });
  return a.getMonth() === b.getMonth() ? `${a.getDate()} a ${b.getDate()} de ${mes(b)}` : `${a.getDate()} de ${mes(a)} a ${b.getDate()} de ${mes(b)}`; };
// ---- Vídeos de execução: quando a descrição da sessão cita um exercício desta lista, o atleta vê o vídeo ali mesmo.
// termos: como o exercício costuma ser escrito (sem acento, minúsculo). Os mais específicos vêm antes dos gerais.
const EXERCICIOS = [
  { nome: 'Stiff unilateral', yt: 'SukcR7g9nNs', canal: 'Treino Correto', termos: ['stiff unilateral', 'stiff uni', 'rdl unilateral', 'terra romeno unilateral'] },
  { nome: 'Levantamento terra romeno', yt: 'jSomWOwLiGE', canal: 'Miqueias Alves', termos: ['levantamento terra romeno', 'terra romeno', 'rdl'] },
  { nome: 'Stiff', yt: 'JLMfQRiQZEk', canal: 'FisioPrev', termos: ['stiff'] },
  { nome: 'Elevação pélvica unilateral', yt: '4AeXJJRhkMw', canal: 'FisioPrev', termos: ['elevacao pelvica unilateral', 'ponte unilateral', 'ponte de gluteo unilateral', 'ponte gluteo unilateral', 'hip thrust unilateral'] },
  { nome: 'Elevação pélvica', yt: 'nwkXOSKGnQQ', canal: 'Smart Fit', termos: ['elevacao pelvica', 'elevacao de quadril', 'hip thrust', 'ponte de gluteo', 'ponte gluteo'] },
  { nome: 'Agachamento búlgaro', yt: 'TAC-zKUv390', canal: 'FisioPrev', termos: ['agachamento bulgaro', 'bulgaro'] },
  { nome: 'Agachamento com salto', yt: '5HqB1xSgmpQ', canal: 'Cortex Movement', termos: ['agachamento com salto', 'agachamento saltado', 'jump squat', 'squat jump'] },
  { nome: 'Agachamento goblet', yt: 'ge1vdJRP0UA', canal: 'FisioPrev', termos: ['agachamento goblet', 'goblet', 'agachamento taca', 'agachamento frontal', 'agachamento livre', 'agachamento'] },
  { nome: 'Afundo', yt: 'a9jxaXhoqUM', canal: 'FisioPrev', termos: ['afundo', 'afundos', 'lunge'] },
  { nome: 'Subida no banco', yt: 'xbdG0bwaNCY', canal: 'Fit Nerdz', termos: ['subida no banco', 'subida no caixote', 'subida no step', 'step up', 'stepup'] },
  { nome: 'Salto na caixa', yt: 'W_5X-uCccZU', canal: 'Bruno Leal', termos: ['salto na caixa', 'salto no caixote', 'box jump'] },
  { nome: 'Pogo jumps', yt: 'iU-TKr4YesM', canal: 'RADCENTRE', termos: ['pogo jumps', 'pogo jump', 'pogo'] },
  { nome: 'Flexão nórdica', yt: 'Q1uhiTjZDqs', canal: 'Rodrigo Zago', termos: ['flexao nordica', 'nordica', 'nordico', 'nordic'] },
  { nome: 'Copenhagen (adutores)', yt: 'ooLEJ0xsUtc', canal: 'Pedro Andrade Carvalho', termos: ['prancha copenhagen', 'copenhagen', 'copenhague'] },
  { nome: 'Panturrilha sentado', yt: 'qP9GavDpYmw', canal: 'Laércio Refundini', termos: ['panturrilha sentado', 'panturrilha sentada', 'gemeos sentado', 'soleo'] },
  { nome: 'Panturrilha em pé unilateral', yt: 'tyk_RjXoYZs', canal: 'Treino Correto', termos: ['panturrilha', 'flexao plantar', 'elevacao de calcanhar', 'elevacao de calcanhares', 'gemeos'] },
  { nome: 'Tibial anterior', yt: 'W_fAXat9FfU', canal: 'Smart Fit', termos: ['tibial anterior', 'tibial', 'dorsiflexao'] },
  { nome: 'Ostra', yt: '38Ye34Yqk6s', canal: 'Dr. Robson Sitta', termos: ['ostra', 'clamshell'] },
  { nome: 'Monster walk', yt: 'gOc7jRszakM', canal: 'The Active Life', termos: ['monster walk', 'caminhada lateral', 'marcha lateral'] },
  { nome: 'Abdução de quadril deitado', yt: 'KPVqSIidJTQ', canal: 'Anna Menezes', termos: ['abducao de quadril', 'abducao'] },
  { nome: 'Prancha lateral', yt: 'zt7PjySXWCw', canal: 'FisioPrev', termos: ['prancha lateral', 'side plank'] },
  { nome: 'Prancha', yt: 'qNRqGqESAWU', canal: 'Leandro Twin', termos: ['prancha frontal', 'prancha ventral', 'prancha', 'plank'] },
  { nome: 'Dead bug', yt: '0loS0bRNqfs', canal: 'Sarah Castro', termos: ['dead bug', 'deadbug', 'inseto morto'] },
  { nome: 'Perdigueiro', yt: 'Nm8onc8ndVw', canal: 'Alan Batista', termos: ['perdigueiro', 'bird dog', 'birddog'] },
  { nome: 'Leg press', yt: 'nY8UsiAqwds', canal: 'Leandro Twin', termos: ['leg press', 'legpress', 'leg 45'] },
  { nome: 'Cadeira extensora', yt: 'el3oHblB5DM', canal: 'Leandro Twin', termos: ['cadeira extensora', 'extensora'] },
  { nome: 'Mesa flexora', yt: '2-ULaRrQa7c', canal: 'Leandro Twin', termos: ['mesa flexora', 'cadeira flexora', 'flexora'] },
  // sem vídeo ainda (spec 08/12/2026): entram com o nome e a frase de execução; o atleta pode buscar o vídeo pelo nome
  { nome: 'Descida lenta do degrau', yt: null, como: 'Em pé num degrau, desça o outro pé devagar (3 s) até o calcanhar encostar no chão e suba. Joelho alinhado com o pé.', termos: ['descida lenta do degrau', 'step down', 'step-down'] },
  { nome: 'Anti-rotação com elástico', yt: null, como: 'Elástico preso ao lado, na altura do peito. Segure com as duas mãos, estique os braços à frente sem deixar o tronco girar e volte devagar.', termos: ['anti rotacao com elastico', 'anti rotacao', 'pallof'] },
  { nome: 'Pegar toalha com os dedos', yt: null, como: 'Sentado, toalha no chão. Puxe a toalha para perto só com os dedos do pé, sem tirar o calcanhar do chão.', termos: ['pegar toalha com os dedos', 'toalha com os dedos'] },
  { nome: 'Elevação de arco', yt: null, como: 'Pé apoiado no chão. Encurte o pé puxando a base do dedão em direção ao calcanhar, sem dobrar os dedos. Segure 5 s.', termos: ['elevacao de arco', 'short foot'] },
  { nome: 'Tibial na parede', yt: null, como: 'Costas na parede, pés um passo à frente. Levante a ponta dos pés o máximo que der e desça devagar, calcanhar sempre no chão.', termos: ['tibial na parede'] },
  { nome: 'Sóleo sentado', yt: null, como: 'Sentado, joelhos dobrados em 90°, com peso sobre os joelhos. Suba os calcanhares o máximo que der e desça devagar.', termos: ['soleo sentado', 'panturrilha sentado'] },
  { nome: 'Salto no lugar', yt: null, como: 'Saltos curtos e rápidos no lugar, na ponta dos pés, joelhos quase retos. Pouco tempo no chão e aterrissagem silenciosa.', termos: ['salto no lugar', 'pogo', 'saltitos'] },
];
const semAcento = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// exercícios citados no texto, na ordem em que aparecem; cada trecho do texto vale para um só exercício
function exerciciosNoTexto(texto) {
  let t = ' ' + semAcento(texto).replace(/[^a-z0-9]+/g, ' ') + ' ';
  const achados = [];
  for (const ex of EXERCICIOS.filter((e) => e.yt)) {
    for (const termo of ex.termos) {
      const alvo = ' ' + termo + ' ';
      const i = t.indexOf(alvo);
      if (i < 0) continue;
      if (!achados.some((x) => x.ex === ex)) achados.push({ ex, i });
      t = t.split(alvo).join(' ' + '#'.repeat(termo.length) + ' ');
    }
  }
  return achados.sort((x, y) => x.i - y.i).map((x) => x.ex);
}
// janela com o vídeo (youtube-nocookie: sem cookies até a pessoa dar play)
function verExecucao(ex) {
  const antes = document.activeElement;
  const fecha = () => { fundo.classList.add('saindo'); setTimeout(() => fundo.remove(), 180); document.removeEventListener('keydown', tecla, true); antes?.focus?.(); };
  const btFechar = h('button', { type: 'button', class: 'leve', onclick: fecha }, 'Fechar');
  const quadro = h('div', { class: 'video-quadro' });
  quadro.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${ex.yt}?rel=0&playsinline=1" title="Execução: ${ex.nome}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  const caixa = h('div', { class: 'modal modal-video', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'video-tit' },
    h('h2', { id: 'video-tit' }, ex.nome), quadro,
    h('p', { class: 'video-credito' }, `${ex.canal ? `Vídeo de ${ex.canal}, no YouTube.` : 'Vídeo do YouTube.'} Ficou alguma dúvida na execução? Fale com a equipe.`),
    h('div', { class: 'modal-acoes' }, btFechar));
  const fundo = h('div', { class: 'modal-fundo', onmousedown: (e) => { if (e.target === fundo) fecha(); } }, caixa);
  const tecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecha(); } };
  document.addEventListener('keydown', tecla, true);
  document.body.append(fundo);
  btFechar.focus();
}
const urlYoutube = (id) => `https://www.youtube.com/watch?v=${id}`;
// id do vídeo num link do YouTube (watch, youtu.be, shorts, embed)
const idYoutube = (u) => (String(u || '').match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/) || [])[1] || null;
// campo "Exercício" da prescrição: lista com vídeo pronto; "Outro" libera o nome livre e o link
function campoExercicio(k, ph, larg, v) {
  const nome = h('input', { placeholder: 'Nome do exercício', 'data-k': k, class: 'ex-outro' });
  const sel = h('select', { class: 'ex-sel', 'aria-label': ph },
    h('option', { value: '' }, 'Escolha o exercício'),
    EXERCICIOS.map((ex) => h('option', { value: ex.nome }, ex.nome)),
    h('option', { value: '__outro' }, 'Outro (escrever)'));
  const conhecido = EXERCICIOS.find((ex) => ex.nome === v[k]);
  sel.value = !v[k] ? '' : conhecido ? conhecido.nome : '__outro';
  nome.value = v[k] ?? '';
  sel.addEventListener('change', () => {
    const ex = EXERCICIOS.find((x) => x.nome === sel.value);
    const video = sel.closest('.presc-linha')?.querySelector('[data-k="video"]');
    const outro = sel.value === '__outro';
    nome.hidden = !outro;
    if (ex) { nome.value = ex.nome; if (video) video.value = ex.yt ? urlYoutube(ex.yt) : ''; }
    else if (!sel.value) { nome.value = ''; if (video && EXERCICIOS.some((x) => video.value === urlYoutube(x.yt))) video.value = ''; }
    else if (outro) { if (EXERCICIOS.some((x) => x.nome === nome.value)) nome.value = ''; if (video && EXERCICIOS.some((x) => video.value === urlYoutube(x.yt))) video.value = ''; nome.focus(); }
    if (video) video.hidden = !(outro || (ex && !ex.yt));
  });
  return h('div', { class: 'ex-campo', style: larg ? `flex:${larg}` : null }, sel, nome);
}
// vídeo de um exercício prescrito: do YouTube abre aqui mesmo; outro link abre fora
function videoDoExercicio(x) {
  const ex = EXERCICIOS.find((e) => e.nome === x.nome);
  const id = idYoutube(x.video) || (!x.video && ex ? ex.yt : null);
  if (id) return h('button', { type: 'button', class: 'exec-bt', onclick: () => verExecucao({ nome: x.nome, yt: id, canal: ex && ex.yt === id ? ex.canal : null }) }, icone('play', 10), 'Ver execução');
  return x.video && seguroHttps(x.video) ? h('a', { href: seguroHttps(x.video), target: '_blank', rel: 'noopener', class: 'botao leve mini ver-original' }, icone('abrir', 14), 'Ver vídeo') : null;
}
// só os exercícios do texto que ainda não estão na lista do dia (lá o nome já abre o vídeo)
const botoesExecucao = (texto, doDia = []) => {
  const lista = exerciciosNoTexto(texto).filter((ex) => !(doDia || []).some((e) => e.nome && (e.nome === ex.nome || idYoutube(e.video) === ex.yt)));
  return lista.length ? h('div', { class: 'exec-lista' }, lista.map((ex) =>
    h('button', { type: 'button', class: 'exec-bt', onclick: () => verExecucao(ex), title: 'Ver a execução' }, icone('play', 10), ex.nome))) : null;
};

// ── Exercícios por dia de treino e "Editar dia" (049, pedido da Daiane em 02/12/2026) ─────────
// Cada dia tem uma lista de exercícios: nome (da biblioteca, com vídeo, ou "Outro" com link), séries,
// repetições ou tempo, carga e observação. O texto livre, o volume e a intensidade continuam.
function listaExerciciosDia(lista) {
  const ok = (lista || []).filter((e) => e.nome);
  if (!ok.length) return null;
  return h('div', { class: 'ex-dia' }, ok.map((e) => {
    const bib = EXERCICIOS.find((x) => x.nome === e.nome && x.yt);
    const yt = idYoutube(e.video);
    const dose = [e.series && `${e.series}×`, e.reps].filter(Boolean).join('');
    return h('div', { class: 'ex-dia-item' },
      h('div', { class: 'linha', style: 'gap:8px' },
        bib ? h('button', { type: 'button', class: 'exec-bt', onclick: () => verExecucao(bib), title: 'Ver a execução' }, icone('play', 10), e.nome)
          : yt ? h('button', { type: 'button', class: 'exec-bt', onclick: () => verExecucao({ nome: e.nome, yt }), title: 'Ver a execução' }, icone('play', 10), e.nome)
          : e.video && seguroHttps(e.video) ? h('a', { class: 'exec-bt', href: seguroHttps(e.video), target: '_blank', rel: 'noopener' }, icone('play', 10), e.nome) : h('strong', { style: 'font-size:14px' }, e.nome),
        h('span', { class: 'mudo', style: 'font-size:13px' }, [dose, e.carga].filter(Boolean).join(' · ')),
        !bib && !yt && !(e.video && seguroHttps(e.video)) && h('a', { class: 'exec-bt so-texto', href: `https://www.youtube.com/results?search_query=${encodeURIComponent(e.nome + ' exercício como fazer')}`, target: '_blank', rel: 'noopener' }, 'Buscar vídeo')),
      (e.como_fazer || e.obs || EXERCICIOS.find((b) => b.nome === e.nome)?.como) && h('div', { class: 'ex-como' }, h('strong', null, 'Como fazer: '), e.como_fazer || e.obs || EXERCICIOS.find((b) => b.nome === e.nome).como),
      e.adaptacao && h('div', { class: 'ex-como' }, h('strong', null, 'Adaptação: '), e.adaptacao));
  }));
}

// ── Treino no padrão de planilha de corrida (revisto pela Daiane em 08/12/2026) ───────────────
// Cada dia: Tipo · Treino (uma linha, como toda assessoria escreve) · Volume · Ritmo/zona · Observação (opcional).
// As zonas e os termos ficam explicados uma vez, em "Como ler a sua planilha". A força vem mais explicada:
// nome, séries, repetições, carga, como fazer e adaptação; sem vídeo, um link para buscar o exercício.
// Termos que o atleta não entende: o editor avisa (não bloqueia).
const JARGAO_TREINO = [[/\bstrides?\b/i, 'strides → "acelerações de 20 s"'], [/\brpe\b|\bpse\b/i, 'RPE/PSE → a zona (Z1 a Z5)'], [/km[\s-]?esfor[cç]o/i, 'km-esforço → não aparece para o atleta'],
  [/\bstep[\s-]?down\b/i, 'step-down → "descida lenta do degrau"'], [/\bdrills?\b/i, 'drills → "educativos de corrida"'], [/\bexc[eê]ntrico\b/i, 'excêntrico → diga como fazer ("desça em 3 s")'],
  [/\blimiar\b/i, 'limiar → "ritmo forte constante (Z4)"'], [/\bvo2/i, 'VO2 → a zona (Z5)']];
const LEGENDA_ZONAS = [['Z1', 'Trote solto, bem leve'], ['Z2', 'Leve: dá para conversar'], ['Z3', 'Moderado: frases curtas'], ['Z4', 'Forte: poucas palavras'], ['Z5', 'Muito forte: não dá para falar']];
function avisosTreino(v, exercicios = []) {
  const av = [];
  const texto = [v.descricao, v.intensidade, v.observacao, ...exercicios.flatMap((e) => [e.como_fazer, e.adaptacao])].filter(Boolean).join('\n');
  for (const [rx, troca] of JARGAO_TREINO) if (rx.test(texto)) av.push(`Termo técnico: ${troca}.`);
  for (const e of exercicios) {
    const bib = EXERCICIOS.find((b) => b.nome === e.nome);
    if (!(bib?.yt) && !idYoutube(e.video) && !(e.como_fazer || '').trim() && !bib?.como) av.push(`"${e.nome}" está sem vídeo: escreva em "Como fazer" como executar.`);
  }
  return av;
}
function blocoTreino(x) {
  const meta = [x.volume, x.intensidade].filter(Boolean).join(' · ');
  return [x.descricao && h('div', { class: 'treino-linha pre' }, x.descricao),
    meta && h('div', { class: 'mudo', style: 'font-size:13px;margin-top:2px' }, meta),
    x.observacao && h('div', { class: 'treino-obs' }, h('strong', null, 'Obs.: '), x.observacao)];
}
// "Como ler a sua planilha": zonas e o que cada parte quer dizer, uma vez só
function legendaPlanilha() {
  return h('details', { class: 'guia legenda-planilha' }, h('summary', null, 'Como ler a sua planilha'),
    h('div', { class: 'leg-zonas' }, LEGENDA_ZONAS.map(([z, t]) => h('div', null, h('strong', null, z), ' ', t))),
    h('ul', { class: 'falta-lista' },
      h('li', null, h('strong', null, 'Aquecimento e desaquecimento: '), 'corrida em Z1, antes e depois da parte principal.'),
      h('li', null, h('strong', null, '6 × 1 km com 2 min de trote: '), 'repita 6 vezes 1 km no ritmo pedido, trotando 2 min entre eles.'),
      h('li', null, h('strong', null, "15' = 15 minutos · 30\" = 30 segundos. "), 'O ritmo vem em min/km (5:30 = 5 min 30 s por km).'),
      h('li', null, h('strong', null, 'Força: '), 'toque no ▶ para ver o vídeo. Sem vídeo, leia "como fazer" ou toque em "Buscar vídeo".')));
}

function editarDia(a, x, caixa, aoSalvar) {
  const tipo = h('select', null, h('option', { value: '' }, '—'), opcoes(TIPOS_TREINO).map(([v, l]) => h('option', { value: v }, l))); tipo.value = x.tipo || '';
  const desc = h('textarea', { rows: 2, placeholder: "Ex.: 15' leve + 6 × 1 km com 2' de trote + 10' leve" }); desc.value = x.descricao || '';
  const vol = h('input', { value: x.volume || '', placeholder: 'Ex.: 10 km ou 45 min' }), int = h('input', { value: x.intensidade || '', placeholder: 'Ex.: Z4 · 4:50/km' });
  const obs = h('input', { value: x.observacao || '', placeholder: 'Opcional. Ex.: se a dor passar de 2, troque por 40 min leves' });
  const box = h('div', { class: 'presc-linhas' });
  const addEx = (v = {}) => {
    v = { ...v, como_fazer: v.como_fazer ?? v.obs ?? '' };
    const campos = [['series', 'Séries', 1, 'number'], ['reps', 'Reps ou tempo', 1], ['carga', 'Carga', 1], ['como_fazer', 'Como fazer', 3], ['adaptacao', 'Adaptação (opcional)', 3]];
    const row = h('div', { class: 'presc-linha' }, campoExercicio('nome', 'Exercício', 3, v),
      ...campos.map(([k, ph, larg, t]) => { const el = h('input', { placeholder: ph, 'data-k': k, type: t || 'text', style: `flex:${larg}` }); el.value = v[k] ?? ''; return el; }),
      (() => { const el = h('input', { placeholder: 'Link do vídeo (opcional)', 'data-k': 'video', type: 'url', style: 'flex:2' }); el.value = v.video ?? ''; el.hidden = !v.nome; return el; })(),
      h('button', { type: 'button', class: 'icone-bt perigo-ic', 'aria-label': 'Tirar exercício', onclick: () => { row.remove(); mostraAvisos(); } }, icone('x', 16)));
    box.append(row);
    const sel = row.querySelector('select.ex-sel');
    // exercício da biblioteca sem vídeo: já vem com a frase de execução, que pode ser editada
    sel?.addEventListener('change', () => { const b = EXERCICIOS.find((e) => e.nome === sel.value); const como = row.querySelector('[data-k="como_fazer"]'); if (b?.como && como && !como.value.trim()) como.value = b.como; });
    sel?.dispatchEvent(new Event('change'));
  };
  (x.exercicios?.length ? x.exercicios : []).forEach(addEx);
  const ler = () => [...box.querySelectorAll('.presc-linha')].map((r) => Object.fromEntries([...r.querySelectorAll('[data-k]')].map((el) => [el.dataset.k, el.type === 'number' ? (el.value ? Number(el.value) : null) : el.value.trim()]))).filter((e) => e.nome);
  const valores = () => ({ descricao: desc.value.trim() || null, volume: vol.value.trim() || null, intensidade: int.value.trim() || null, observacao: obs.value.trim() || null });
  const caixaAvisos = h('div', { class: 'avisos-treino', 'aria-live': 'polite' });
  const mostraAvisos = () => {
    const av = avisosTreino(valores(), ler());
    poe(limpa(caixaAvisos), av.length ? h('div', { class: 'alerta-box', style: 'font-size:13px' }, h('strong', null, 'O atleta pode não entender'), h('ul', { class: 'falta-lista' }, av.map((t) => h('li', null, t)))) : null);
    return av;
  };
  const bt = h('button', { type: 'button', onclick: async () => {
    bt.disabled = true;
    try {
      const exs = ler().map((e) => { const bib = EXERCICIOS.find((b) => b.nome === e.nome && b.yt); const { obs: _o, ...resto } = e; return bib ? { ...resto, video: '' } : resto; });
      if (exs.some((e) => e.video && !seguroHttps(e.video))) return toast('O link do vídeo precisa começar com https://', true);
      const v = valores();
      const av = mostraAvisos();
      if (av.length && !(await confirma('Há termos que o atleta pode não entender (veja a lista no editor).', { titulo: 'Salvar mesmo assim?', ok: 'Salvar assim', cancelar: 'Voltar e ajustar' }))) return;
      if (!(await liberaTextoAtleta(v.descricao, v.observacao, ...exs.flatMap((e) => [e.como_fazer, e.adaptacao])))) return;
      await q(sb.from('sessoes_treino').update({ tipo: tipo.value || null, exercicios: exs, ...v }).eq('id', x.id));
      toast('Dia salvo.'); aoSalvar();
    } finally { bt.disabled = false; }
  } }, 'Salvar o dia');
  const dt = new Date(x.data + 'T12:00:00');
  const form = h('div', { class: 'card novo-rel editar-dia' },
    h('h2', null, `Editar ${DIAS[(dt.getDay() + 6) % 7].toLowerCase()}, ${fmtCurta(x.data)}`),
    h('div', { class: 'grade' }, h('label', null, 'Tipo', tipo), h('label', null, 'Volume', vol), h('label', null, 'Ritmo ou zona', int)),
    h('label', { style: 'display:block;margin-top:10px' }, 'Treino', desc),
    h('label', { style: 'display:block;margin-top:10px' }, 'Observação', obs),
    h('h4', null, 'Exercícios de força'), h('p', { class: 'mudo', style: 'font-size:13px' }, 'Escolha na lista: com vídeo, o ▶ aparece para o atleta; sem vídeo, a frase de execução já vem pronta e ele pode buscar o vídeo pelo nome. Não está na lista? "Outro": nome e como fazer.'),
    box, h('button', { type: 'button', class: 'leve mini', onclick: () => addEx() }, '+ exercício'),
    caixaAvisos,
    h('div', { class: 'acoes' }, bt, h('button', { type: 'button', class: 'leve', onclick: () => limpa(caixa) }, 'Cancelar')));
  form.addEventListener('input', mostraAvisos); form.addEventListener('change', mostraAvisos);
  poe(limpa(caixa), form);
  mostraAvisos();
  caixa.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
}

// Treino de hoje em primeiro plano (Daiane, 27/12/2026): na semana corrente, o dia de hoje abre a lista; o resto vem depois.
function listaSemanaHojePrimeiro(sessoes, linha) {
  const dHoje = sessoes.filter((x) => x.data === hoje());
  if (!dHoje.length) return h('div', { class: 'lista' }, sessoes.map(linha));
  const resto = sessoes.filter((x) => x.data !== hoje());
  return h('div', null,
    h('div', { class: 'sem-eyebrow' }, 'Hoje'),
    h('div', { class: 'lista' }, dHoje.map(linha)),
    resto.length > 0 && h('div', { class: 'sem-eyebrow', style: 'margin-top:24px' }, 'Restante da semana'),
    resto.length > 0 && h('div', { class: 'lista' }, resto.map(linha)));
}
function cartaoSemana(a, sem, sessoes, { podeLancar, ehDono, recarregar, nav }) {
  const card = h('div', { class: 'semana' });
  const previstas = sessoes.filter((x) => x.tipo !== 'descanso');
  const feitas = previstas.filter(contaComoFeito).length;
  const ver = () => poe(limpa(card),
    h('div', { class: 'linha entre bloco-tit cabeca-sem', style: 'align-items:flex-start' },
      h('div', null, h('h2', { style: 'margin:0' }, `Semana de ${fmtSemana(sem.inicio)}`),
        h('div', { class: 'mudo', style: 'font-size:13px;margin-top:4px' }, [`Prescrito por ${sem.prescrito_por || '—'}`, ORIGEM[sem.prescrito_tipo], sem.lancado_por_nome && sem.lancado_por_nome !== sem.prescrito_por && `lançado por ${sem.lancado_por_nome}`, previstas.length && `${feitas} de ${previstas.length} feitos`].filter(Boolean).join(' · ')),
        h('div', { class: 'linha sem-links', style: 'gap:16px;margin-top:8px' },
          (sem.caminho || sem.link) && h('button', { type: 'button', class: 'leve mini ver-original', onclick: () => abrirArquivo(sem) }, icone('file', 16), 'Ver original'),
          podeLancar && h('button', { type: 'button', class: 'leve mini ver-original', onclick: () => formSemana(a, card, sem, sessoes, recarregar) }, icone('edit', 16), 'Editar semana'))),
      nav || null),
    sem.observacoes && h('div', { class: 'comentario', style: 'margin:0 0 16px' }, sem.observacoes),
    // resumo do relógio logo abaixo do recado da semana; o bloco vazio guarda o lugar até a resposta chegar
    relogioLigado(a) && sessoes.length > 0 && h('div', { class: 'resumo-slot' }, h('div', { class: 'resumo-espera sk-pulsa' })),
    sessoes.length ? listaSemanaHojePrimeiro(sessoes, (x) => {
      const dt = new Date(x.data + 'T12:00:00');
      // Três desfechos (pedido da Daiane, 06/12/2026): feito, adaptado (o que fez e por quê) e não feito (justificativa).
      const status = x.feito === true && x.adaptado ? (x.adaptacao_ok === true ? ['var(--verde)', 'Adaptado · conta como feito'] : x.adaptacao_ok === false ? ['var(--cinza)', 'Adaptado · não conta'] : ['var(--dourado)', 'Adaptado · a avaliar']) : x.feito === true ? ['var(--verde)', x.feito_origem === 'relogio' ? 'Feito · pelo relógio' : 'Feito'] : x.feito === false ? ['var(--cinza)', 'Não feito'] : ['#E4DED6', 'Não marcado'];
      let direita;
      if (ehDono) {
        const feito = h('input', { type: 'checkbox', checked: x.feito === true && !x.adaptado, 'aria-label': `Marcar ${TIPOS_TREINO[x.tipo] || 'treino'} como feito` });
        const coment = h('input', { value: x.feito === true && !x.adaptado ? (x.comentario_atleta || '') : '', placeholder: 'Como foi? (opcional)', class: 'coment-atleta' });
        const grava = async (dados, msg) => { await q(sb.from('sessoes_treino').update(dados).eq('id', x.id)); Object.assign(x, dados); toast(msg); };
        const salvar = async () => {
          if (feito.checked) await grava({ feito: true, adaptado: false, comentario_atleta: coment.value.trim() || null }, 'Treino marcado como feito.');
          else if (x.feito === true && !x.adaptado) await grava({ feito: null, adaptado: false, comentario_atleta: null }, 'Marcação desfeita.');
          desenhaOutro();
        };
        feito.addEventListener('change', salvar); coment.addEventListener('change', salvar);
        // corrida: distância e tempo (opcionais), para quem não tem o relógio ligado direto ao intervals
        const ehCorrida = TIPOS_CORRIDA.includes(x.tipo);
        const kmIn = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'km', value: x.feito_km ? String(x.feito_km).replace('.', ',') : '', class: 'feito-num', 'aria-label': 'Distância em km' });
        const tempoIn = h('input', { type: 'text', inputmode: 'numeric', placeholder: 'tempo (ex.: 45 ou 1:05:30)', value: sParaTempo(x.feito_tempo_s), class: 'feito-tempo', 'aria-label': 'Tempo' });
        const ritmoTxt = h('span', { class: 'mudo', style: 'font-size:12px' }, ritmoDe(x.feito_km, x.feito_tempo_s));
        const salvaNumeros = async () => {
          const km = kmIn.value.trim() ? Number(kmIn.value.replace(',', '.')) : null;
          const ts = tempoIn.value.trim() ? tempoParaS(tempoIn.value) : null;
          if (kmIn.value.trim() && !(km > 0 && km < 400)) return toast('Distância em km, ex.: 8,5', true);
          if (tempoIn.value.trim() && !ts) return toast('Tempo como 45 (minutos) ou 1:05:30', true);
          await grava({ feito_km: km, feito_tempo_s: ts }, 'Registro salvo.');
          ritmoTxt.textContent = ritmoDe(km, ts);
        };
        kmIn.addEventListener('change', salvaNumeros); tempoIn.addEventListener('change', salvaNumeros);
        const numeros = ehCorrida && h('div', null, h('div', { class: 'mudo', style: 'font-size:12px;margin-bottom:4px' }, 'Distância (km) e tempo, se o relógio não sincronizou'), h('div', { class: 'feito-numeros' }, kmIn, tempoIn, ritmoTxt));
        const comentBox = h('div', { class: 'coment-box', hidden: !(x.feito === true && !x.adaptado) }, numeros, coment);
        feito.addEventListener('change', () => { comentBox.hidden = !feito.checked; });
        const outro = h('div', { class: 'sessao-outro' });
        const abre = (modo) => {
          const ehAd = modo === 'adaptado';
          const ta = h('textarea', { rows: 2, placeholder: ehAd ? 'O que você fez e por quê?' : 'Por que não fez?', 'aria-label': ehAd ? 'O que você fez e por quê' : 'Por que não fez' });
          if ((ehAd && x.adaptado) || (!ehAd && x.feito === false)) ta.value = x.comentario_atleta || '';
          // adaptado: fez mais, menos ou diferente do previsto (fazer mais avisa a equipe)
          let tipoAd = x.adaptado ? x.adaptacao_tipo : null;
          const chipsAd = ehAd && h('div', { class: 'linha chips-ad' }, [['mais', 'Fiz mais'], ['menos', 'Fiz menos'], ['diferente', 'Fiz diferente']].map(([v, l]) => {
            const b = h('button', { type: 'button', class: 'chip-sel' + (tipoAd === v ? ' on' : ''), onclick: () => { tipoAd = v; chipsAd.querySelectorAll('button').forEach((y) => y.classList.toggle('on', y === b)); } }, l); return b; }));
          const ok = h('button', { type: 'button', class: 'mini', onclick: async () => {
            if (ehAd && !tipoAd) return toast('Diga se fez mais, menos ou diferente do previsto.', true);
            if (!ta.value.trim()) return toast(ehAd ? 'Conte o que você fez e por quê.' : 'Conte por que não fez.', true);
            await grava(ehAd ? { feito: true, adaptado: true, adaptacao_tipo: tipoAd, comentario_atleta: ta.value.trim(), adaptacao_ok: null } : { feito: false, adaptado: false, adaptacao_tipo: null, comentario_atleta: ta.value.trim() }, ehAd ? 'Registrado como adaptado. A equipe avalia.' : 'Registrado como não feito.');
            feito.checked = false; comentBox.hidden = true; novoDeslize(); desenhaOutro();
          } }, 'Salvar');
          poe(limpa(outro), h('div', { class: 'sessao-outro-form' }, h('label', { class: 'mudo', style: 'font-size:13px' }, ehAd ? 'Adaptei o treino' : 'Não fiz o treino'), chipsAd, ta,
            h('div', { class: 'linha sessao-form-bts' }, ok, h('button', { type: 'button', class: 'leve mini', onclick: desenhaOutro }, 'Cancelar'))));
          ta.focus();
        };
        const desenhaOutro = () => {
          const marcado = x.feito === false || (x.feito === true && x.adaptado);
          poe(limpa(outro),
            marcado && h('div', { class: 'sessao-justif' }, h('strong', null, x.adaptado ? `Adaptado${x.adaptacao_ok === true ? ' · conta como feito' : x.adaptacao_ok === false ? ' · a equipe não contou como feito' : ' · a equipe vai avaliar'}: ` : 'Não feito: '), x.comentario_atleta || ''),
            h('div', { class: 'linha sessao-alt' },
              // depois de marcar, só editar ou desfazer; para trocar de opção, desfaz primeiro
              marcado ? h('button', { type: 'button', class: 'leve mini', onclick: () => abre(x.adaptado ? 'adaptado' : 'nao') }, 'Editar')
                : [h('button', { type: 'button', class: 'leve mini', onclick: () => abre('adaptado') }, 'Adaptei'),
                  h('button', { type: 'button', class: 'leve mini', onclick: () => abre('nao') }, 'Não fiz')],
              marcado && h('button', { type: 'button', class: 'leve mini', onclick: async () => { await grava({ feito: null, adaptado: false, adaptacao_tipo: null, comentario_atleta: null }, 'Marcação desfeita.'); desenhaOutro(); } }, 'Desfazer')));
        };
        // o deslize não acompanha mudança feita por código: quando vira adaptado ou não feito, refaz o controle
        const slotDeslize = h('div');
        const novoDeslize = () => poe(limpa(slotDeslize), deslize(feito, { aoDesfazer: true }));
        novoDeslize(); desenhaOutro();
        direita = h('div', { class: 'sessao-dono' }, slotDeslize, comentBox, outro);
      } else direita = h('span', { class: 'sessao-status' + (x.feito == null ? ' fraco' : '') }, pontoTexto(status));
      const cxDia = podeLancar ? h('div', { class: 'editar-dia-box' }) : null;
      const linhaDia = h('div', { class: 'item rel-item sessao' },
        h('span', { class: 'data' }, h('b', null, String(dt.getDate()).padStart(2, '0')), DIAS[(dt.getDay() + 6) % 7].toLowerCase()),
        // corrida + força no mesmo dia: o título junta os dois e a força vem num bloco próprio, depois da corrida
        h('div', { class: 'item-txt' }, h('strong', null, (TIPOS_TREINO[x.tipo] || x.tipo || 'Treino') + (x.tipo && x.tipo !== 'forca' && (x.exercicios || []).some((e) => e.nome) ? ' + Força' : '')),
          blocoTreino(x),
          x.tipo !== 'descanso' && (x.exercicios || []).some((e) => e.nome) && x.tipo !== 'forca' && h('div', { class: 'forca-tit' }, 'Força'),
          x.tipo !== 'descanso' && listaExerciciosDia(x.exercicios),
          x.tipo !== 'descanso' && botoesExecucao(x.descricao, x.exercicios),
          ehDono && x.feito === true && x.feito_origem === 'relogio' && h('div', { class: 'feito-relogio' }, icone('ok', 14), h('span', null, 'Marcado pelo relógio. Se não foi este treino, desfaça ou adapte.')),
          podeLancar && h('button', { type: 'button', class: 'leve mini editar-dia', onclick: () => editarDia(a, x, cxDia, recarregar) }, icone('edit', 14), 'Editar dia'),
          !ehDono && x.feito === true && x.feito_origem !== 'relogio' && resumoFeito(x) && h('div', { class: 'feito-resumo' }, h('strong', null, 'Registrou: '), resumoFeito(x)),
          !ehDono && x.comentario_atleta && h('div', { style: 'font-size:14px;margin-top:6px' }, x.adaptado ? h('strong', null, `${{ mais: 'Fez mais', menos: 'Fez menos', diferente: 'Fez diferente' }[x.adaptacao_tipo] || 'O que fez'}: `) : x.feito === false ? h('strong', null, 'Justificativa: ') : null, x.adaptado || x.feito === false ? x.comentario_atleta : `"${x.comentario_atleta}"`),
          // a equipe avalia a adaptação: faz sentido → conta como feito; não faz → não conta
          !ehDono && podeLancar && x.feito === true && x.adaptado && h('div', { class: 'linha avalia-ad' },
            h('span', { class: 'mudo' }, 'A adaptação faz sentido?'),
            h('button', { type: 'button', class: 'leve mini' + (x.adaptacao_ok === true ? ' on' : ''), 'aria-pressed': String(x.adaptacao_ok === true), onclick: async () => { await q(sb.from('sessoes_treino').update({ adaptacao_ok: true }).eq('id', x.id)); toast('Conta como feito.'); recarregar(); } }, x.adaptacao_ok === true && icone('ok', 14), 'Sim, conta como feito'),
            h('button', { type: 'button', class: 'leve mini' + (x.adaptacao_ok === false ? ' on' : ''), 'aria-pressed': String(x.adaptacao_ok === false), onclick: async () => { await q(sb.from('sessoes_treino').update({ adaptacao_ok: false }).eq('id', x.id)); toast('Não conta como feito.'); recarregar(); } }, x.adaptacao_ok === false && icone('ok', 14), 'Não, não conta'))),
        direita,
        // o que o relógio registrou: embaixo do treino, na largura toda
        relogioLigado(a) && x.tipo !== 'descanso' && h('div', { class: 'atv-slot', 'data-data': x.data, 'data-sessao': x.id }));
      if (x.data === hoje()) linhaDia.classList.add('hoje-dia');
      return cxDia ? h('div', { class: 'sessao-wrap' }, linhaDia, cxDia) : linhaDia;
    }) : vazio('Semana sem sessões.'));
  ver();
  if (relogioLigado(a)) preencheAtividades(card, a, sem, ehDono, sessoes, recarregar);
  return card;
}

function formSemana(a, onde, sem, sessoes, aoSalvar) {
  const admin = S.perfil.papel === 'admin';
  const inicio = h('input', { type: 'date', value: sem?.inicio || segundaDe(), required: true });
  const prescritoPor = h('input', { value: sem?.prescrito_por || a.treinador_nome || '', placeholder: 'Nome do treinador' });
  const obs = h('textarea', { rows: 2, value: sem?.observacoes || '', placeholder: 'Observações da semana (foco, cuidados)' });
  const link = h('input', { type: 'url', value: sem?.link || '', placeholder: 'https://… (planilha online, se houver)' });
  const arquivo = h('input', { type: 'file' });
  const linhas = DIAS.map((d, i) => {
    const ex = sessoes.find((x) => x.data === somaDias(sem?.inicio || inicio.value, i));
    const tipo = h('select', null, h('option', { value: '' }, '—'), opcoes(TIPOS_TREINO).map(([v, l]) => h('option', { value: v }, l))); tipo.value = ex?.tipo || '';
    return { d, i, tipo, desc: h('textarea', { rows: 2, value: ex?.descricao || '', placeholder: "Ex.: 15' leve + 6 × 1 km com 2' de trote + 10' leve" }), vol: h('input', { value: ex?.volume || '', placeholder: '10 km / 60 min' }), int: h('input', { value: ex?.intensidade || '', placeholder: 'Z2, ritmo 5:00…' }), obs: h('input', { value: ex?.observacao || '', placeholder: 'Opcional' }) };
  });
  const bt = h('button', { type: 'submit' }, 'Salvar semana');
  // copia a semana lançada antes desta: tipo, treino, volume e intensidade de cada dia, observações e quem prescreveu
  const copiar = async (ev) => {
    const b = ev.currentTarget; b.disabled = true;
    try {
      const ini = segundaDe(inicio.value || segundaDe());
      const ant = (await q(sb.from('semanas_treino').select('*').eq('atleta_id', a.id).order('inicio', { ascending: false }).limit(20)))
        .filter((x) => x.inicio < ini).sort((x, y) => (x.inicio < y.inicio ? 1 : -1))[0];
      if (!ant) return toast('Ainda não há uma semana anterior para copiar.', true);
      const ss = await q(sb.from('sessoes_treino').select('*').eq('semana_id', ant.id));
      for (const l of linhas) {
        const x = ss.find((y) => y.data === somaDias(ant.inicio, l.i));
        l.tipo.value = x?.tipo || ''; l.tipo.dispatchEvent(new Event('change'));
        l.desc.value = x?.descricao || ''; l.vol.value = x?.volume || ''; l.int.value = x?.intensidade || '';
        l.obs.value = x?.observacao || ''; l.exercicios = x?.exercicios || [];
      }
      if (ant.observacoes && !obs.value.trim()) obs.value = ant.observacoes;
      if (ant.prescrito_por && !prescritoPor.value.trim()) prescritoPor.value = ant.prescrito_por;
      toast(`Copiada a semana de ${fmtSemana(ant.inicio)}. Ajuste o que mudar e salve.`);
    } finally { b.disabled = false; }
  };
  const f = h('form', null,
    h('div', { class: 'linha entre', style: 'align-items:center;margin-bottom:16px' }, h('h2', { style: 'margin:0' }, sem ? 'Editar semana' : 'Lançar semana'),
      !sem && h('button', { type: 'button', class: 'leve mini ver-original', onclick: copiar }, icone('clipboard', 16), 'Copiar semana anterior')),
    h('div', { class: 'campos' },
      h('div', null, h('label', null, 'Semana começando em (segunda)'), inicio),
      admin && a.treino_origem !== 'autoprescrito' ? h('div', null, h('label', null, 'Prescrito por'), prescritoPor, h('div', { class: 'ajuda' }, 'Quem passou o treino. Você aparece como quem lançou.')) : null,
      h('div', { class: 'cheio' }, h('label', null, 'Original (foto ou PDF da planilha enviada pelo treinador)'), arquivo, h('div', { class: 'ajuda' }, sem?.caminho ? 'Já existe um original anexado; envie outro só se quiser substituir.' : 'Recomendado sempre que você lança em nome de outra pessoa.')),
      h('div', { class: 'cheio' }, h('label', null, 'Link (opcional)'), link),
      h('div', { class: 'cheio' }, h('label', null, 'Observações'), obs)),
    h('div', { class: 'rolar', style: 'margin-top:1rem' }, h('table', { class: 'tabela' },
      h('thead', null, h('tr', null, ['Dia', 'Tipo', 'Treino', 'Volume', 'Ritmo ou zona', 'Observação'].map((t) => h('th', null, t)))),
      h('tbody', null, linhas.map((l) => h('tr', null, h('td', null, h('strong', null, l.d)), h('td', null, l.tipo), h('td', { style: 'min-width:240px' }, l.desc), h('td', null, l.vol), h('td', null, l.int), h('td', null, l.obs)))))),
    h('p', { class: 'ajuda', style: 'margin-top:8px' }, `Escreva o nome do exercício (ex.: agachamento búlgaro, stiff unilateral, prancha lateral) e o atleta vê o vídeo de execução ao lado. Com vídeo: ${EXERCICIOS.filter((x) => x.yt).map((x) => x.nome.toLowerCase()).join(', ')}.`),
    h('div', { class: 'acoes' }, bt, h('button', { type: 'button', class: 'leve', onclick: aoSalvar }, 'Cancelar'),
      sem && h('button', { type: 'button', class: 'perigo', onclick: async () => { if (!await confirma('Apagar esta semana?')) return; await q(sb.from('semanas_treino').delete().eq('id', sem.id)); aoSalvar(); } }, 'Apagar semana')));
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); bt.disabled = true;
    try {
      const ini = segundaDe(inicio.value);
      if (link.value && !seguroHttps(link.value)) return toast('O link precisa começar com https://', true);
      if (!(await liberaTextoAtleta(obs.value, ...linhas.flatMap((l) => [l.desc.value, l.obs.value])))) return;
      let caminho = sem?.caminho || null;
      if (arquivo.files[0]) { const c = await enviarArquivo(`${a.id}/treino`, arquivo.files[0]); if (!c) return; caminho = c; }
      const dados = { atleta_id: a.id, inicio: ini, observacoes: obs.value.trim() || null, link: link.value.trim() || null, caminho,
        prescrito_tipo: a.treino_origem === 'autoprescrito' ? 'autoprescrito' : 'externo', prescrito_por: admin ? (prescritoPor.value.trim() || null) : null };
      const salvo = sem ? await q(sb.from('semanas_treino').update(dados).eq('id', sem.id).select().single()) : await q(sb.from('semanas_treino').insert(dados).select().single());
      if (sem) await q(sb.from('sessoes_treino').delete().eq('semana_id', sem.id));
      const novas = linhas.filter((l) => l.tipo.value || l.desc.value.trim()).map((l) => {
        const data = somaDias(ini, l.i); const antes = sessoes.find((x) => x.data === data);   // preserva o que o atleta já marcou
        return { semana_id: salvo.id, atleta_id: a.id, data, tipo: l.tipo.value || null, descricao: l.desc.value.trim() || null, volume: l.vol.value.trim() || null, intensidade: l.int.value.trim() || null,
          feito: antes?.feito ?? null, adaptado: antes?.adaptado ?? false, comentario_atleta: antes?.comentario_atleta ?? null, exercicios: antes?.exercicios || l.exercicios || [],
          observacao: l.obs.value.trim() || null };
      });
      if (novas.length) await q(sb.from('sessoes_treino').insert(novas));
      toast('Semana salva.'); aoSalvar(salvo);
    } finally { bt.disabled = false; }
  });
  poe(limpa(onde), f);
  onde.style.display = 'block';
}


// "Próximas provas" em linhas (prova · data · distância ou observação). O campo de texto continua por baixo, com uma prova por linha.
const RE_DATA_PROVA = /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/;
function leLinhaProva(l) {
  const partes = l.split(/\s+[·—–]\s+/).map((x) => x.trim()).filter(Boolean);
  let nome = partes.shift() || '', data = '';
  const resto = [];
  for (const pt of partes) {
    const m = !data && pt.match(RE_DATA_PROVA);
    if (m) { data = m[0]; const sobra = pt.replace(m[0], '').trim().replace(/^\((.*)\)$/, '$1'); if (sobra) resto.push(sobra); } else resto.push(pt);
  }
  if (!data) { const m = nome.match(RE_DATA_PROVA); if (m) { data = m[0]; nome = nome.replace(m[0], '').replace(/\s+[·—–-]?\s*$/, '').trim(); } }
  return { nome, data, obs: resto.join(' · ') };
}
function editorProvas(t) {
  if (!t || t._editor) return;
  const box = h('div', { class: 'presc-linhas provas-linhas' });
  const grava = () => { queueMicrotask(() => t.dispatchEvent(new Event('change', { bubbles: true }))); t.value = [...box.children].map((r) => { const [n, d, o] = [...r.querySelectorAll('input')].map((x) => x.value.trim()); return [n, d, o].filter(Boolean).join(' · '); }).filter(Boolean).join('\n'); };
  const linha = (v = {}) => {
    const i = (ph, val, larg, extra = {}) => h('input', { placeholder: ph, value: val || '', style: `flex:${larg}`, oninput: grava, ...extra });
    const r = h('div', { class: 'presc-linha' }, i('Prova', v.nome, 3, { 'aria-label': 'Prova' }), i('dd/mm/aaaa', v.data, 1, { 'aria-label': 'Data', inputmode: 'numeric' }), i('Distância ou observação', v.obs, 2, { 'aria-label': 'Distância ou observação' }),
      h('button', { type: 'button', class: 'icone-bt perigo-ic', title: 'Tirar prova', 'aria-label': 'Tirar prova', onclick: () => { r.remove(); if (!box.children.length) linha(); grava(); } }, icone('x', 16)));
    box.append(r); return r;
  };
  const desenha = () => { limpa(box); const ls = t.value.split('\n').map((x) => x.trim()).filter(Boolean); (ls.length ? ls.map(leLinhaProva) : [{}]).forEach((v) => linha(v)); };
  t._editor = { adiciona: (txt) => { const vazia = [...box.children].find((r) => ![...r.querySelectorAll('input')].some((x) => x.value.trim())); vazia?.remove(); linha(leLinhaProva(txt)).querySelector('input').focus(); grava(); } };
  desenha();
  const campo = t.closest('.campo') || t.parentElement;
  campo.style.display = 'none';
  campo.after(h('div', { class: 'provas-editor' }, h('div', { class: 'provas-rot' }, 'Próximas provas'), box, h('button', { type: 'button', class: 'leve mini', onclick: () => { linha().querySelector('input').focus(); } }, '+ prova')));
}

// Lista de provas do catálogo, separada em Asfalto e Trail, acima do campo "Próximas provas".
function anexaSeletorProvas(f) {
  editorProvas(f.elements.provas_alvo);
  sb.from('provas_catalogo').select('nome,data_proxima,distancias,modalidade,provas_distancias(nome,km,dplus,ordem)').eq('ativo', true).order('nome').then(({ data }) => {
    if (!data?.length || !f.elements.provas_alvo) return;
    const opc = (c, i) => h('option', { value: i }, c.nome + (c.distancias ? ` (${c.distancias})` : ''));
    const grupo = (rot, lista) => lista.length ? h('optgroup', { label: rot }, lista.map((c) => opc(c, data.indexOf(c)))) : null;
    const sel = h('select', null, h('option', { value: '' }, 'Escolher uma prova da lista'),
      grupo('Asfalto', data.filter((c) => c.modalidade === 'asfalto')),
      grupo('Trail', data.filter((c) => c.modalidade === 'trail')),
      grupo('Outras', data.filter((c) => !['asfalto', 'trail'].includes(c.modalidade))));
    const selD = h('select', { style: 'margin-bottom:.4rem;display:none' });
    let escolhida = null;
    const anota = (txt) => { const t = f.elements.provas_alvo; if (t._editor) return t._editor.adiciona(txt); t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + txt; t.focus(); };
    const titulo = (c) => c.nome + (c.data_proxima ? ' — ' + fmtData(c.data_proxima) : '');
    sel.addEventListener('change', () => {
      if (sel.value === '') return; escolhida = data[sel.value]; sel.value = '';
      const ds = (escolhida.provas_distancias || []).sort((x, y) => x.ordem - y.ordem);
      if (!ds.length) { selD.style.display = 'none'; return anota(titulo(escolhida) + ' — distância: '); }
      selD._lista = ds;
      poe(limpa(selD), h('option', { value: '' }, `Qual distância na ${escolhida.nome}?`), ds.map((d, i) => h('option', { value: i }, fmtDistancia(d))));
      selD.style.display = ''; selD.focus();
    });
    selD.addEventListener('change', () => {
      const d = selD._lista?.[selD.value]; if (!d || !escolhida) return;
      anota(`${titulo(escolhida)} — ${fmtDistancia(d)}`); selD.style.display = 'none'; escolhida = null;
    });
    sel.removeAttribute('style'); selD.style.display = 'none'; selD.style.marginBottom = '';
    const campo = f.elements.provas_alvo.closest('.campo') || f.elements.provas_alvo.parentElement;
    campo.before(h('div', { class: 'seletor-provas' }, h('div', { class: 'mudo', style: 'font-size:12px;margin-bottom:8px' }, 'Escolha da lista para adicionar, ou escreva direto no campo abaixo.'), h('div', { class: 'seletor-provas-linha' }, sel, selD)));
    const aj = campo.querySelector('label'); if (aj) aj.textContent = 'Próximas provas (nome, data, distância)';
  });
}

// ---- Marcas do atleta: testes (1 km, 3 km), melhores tempos de rua, trail, índices e fisiológico.
// Tudo opcional. Fica em atletas.marcas (jsonb). O atleta preenche no cadastro e no perfil; a admin também edita.
const MARCAS_TESTES = [['1k', 'Teste de 1 km', 1], ['3k', 'Teste de 3 km', 3]];
const MARCAS_RUA = [['5k', '5 km', 5], ['10k', '10 km', 10], ['21k', 'Meia maratona (21 km)', 21.0975], ['42k', 'Maratona (42 km)', 42.195]];
const MARCAS_TIPO = { oficial: 'Prova oficial', treino: 'Treino com GPS' };
const segTempo = (t) => {
  if (!t) return null;
  const p = String(t).trim().replace(/[hH]/g, ':').replace(/['’]/g, ':').replace(/["”]/g, '').split(':').filter((x) => x !== '').map(Number);
  if (p.length < 2 || p.length > 3 || p.some((x) => !Number.isFinite(x) || x < 0) || p.slice(1).some((x) => x >= 60)) return null;
  return p.reduce((s, x) => s * 60 + x, 0);
};
const fmtPace = (seg, km) => { if (!seg || !km) return ''; const s = Math.round(seg / km); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}/km`; };
const fmtMes = (m) => { if (!m) return ''; const [y, mm] = m.split('-'); return `${mm}/${y}`; };
const mesesDesde = (m) => { if (!m) return null; const [y, mm] = m.split('-').map(Number); const d = new Date(); return (d.getFullYear() - y) * 12 + (d.getMonth() + 1 - mm); };

function editorMarcas(m) {
  m = m || {};
  const ent = (attrs) => h('input', attrs);
  const mes = (v) => ent({ type: 'month', value: v || '' });
  const testes = MARCAS_TESTES.map(([k, l]) => { const x = m.testes?.[k] || {}; return { k, l, tempo: ent({ value: x.tempo || '', placeholder: 'mm:ss' }), data: mes(x.data) }; });
  const rua = MARCAS_RUA.map(([k, l]) => {
    const x = m.rua?.[k] || {};
    const tipo = h('select', null, h('option', { value: '' }, '—'), opcoes(MARCAS_TIPO).map(([v, t]) => h('option', { value: v }, t)));
    tipo.value = x.tipo || '';
    return { k, l, tempo: ent({ value: x.tempo || '', placeholder: ['5k', '10k'].includes(k) ? 'mm:ss' : 'h:mm:ss' }), data: mes(x.data), prova: ent({ value: x.prova || '', placeholder: 'Prova ou local' }), tipo };
  });
  const trail = [0, 1, 2].map((i) => {
    const x = m.trail?.[i] || {};
    return { prova: ent({ value: x.prova || '', placeholder: i === 0 ? 'Ex.: KTR Serra da Canastra' : '' }), km: ent({ type: 'number', step: 'any', min: 0, value: x.km ?? '', placeholder: 'km' }),
      dplus: ent({ type: 'number', min: 0, value: x.dplus ?? '', placeholder: 'm' }), tempo: ent({ value: x.tempo || '', placeholder: 'h:mm:ss' }),
      colocacao: ent({ value: x.colocacao || '', placeholder: 'Ex.: 14ª geral' }), data: mes(x.data) };
  });
  const utmb = ent({ value: m.indices?.utmb || '', placeholder: 'Ex.: 520 (20K)' });
  const itra = ent({ value: m.indices?.itra || '', placeholder: 'Ex.: 480' });
  const fcMax = ent({ type: 'number', min: 100, max: 230, value: m.fisio?.fc_max ?? '', placeholder: 'bpm' });
  const fcLim = ent({ type: 'number', min: 80, max: 220, value: m.fisio?.fc_limiar ?? '', placeholder: 'bpm' });
  const paceLim = ent({ value: m.fisio?.pace_limiar || '', placeholder: 'mm:ss/km' });
  const th = (...t) => h('thead', null, h('tr', null, t.map((x) => h('th', null, x))));
  const tab = (cab, linhas) => h('div', { class: 'rolar' }, h('table', { class: 'tabela marcas' }, cab, h('tbody', null, linhas)));
  const sub = (t, aj) => [h('h3', { style: 'margin:1.1rem 0 .2rem' }, t), aj && h('div', { class: 'ajuda', style: 'margin-bottom:.4rem' }, aj)];
  const el = h('div', { class: 'cheio editor-marcas' },
    h('h2', { style: 'margin-bottom:.2rem' }, 'Suas marcas'),
    h('p', { class: 'mudo', style: 'margin-top:0' }, 'Tudo opcional. Preencha o que você tiver, de preferência dos últimos 12 a 18 meses. Tempo no formato 4:05, 22:30 ou 1:45:10. Isso adianta o seu planejamento.'),
    sub('Testes', 'Já fez teste de 1 km ou de 3 km? Informe o último.'),
    tab(th('Teste', 'Tempo', 'Quando'), testes.map((r) => h('tr', null, h('td', null, h('strong', null, r.l)), h('td', null, r.tempo), h('td', null, r.data)))),
    sub('Melhores tempos de rua', 'Prova oficial ou treino com GPS: indique qual.'),
    tab(th('Distância', 'Tempo', 'Quando', 'Prova ou local', 'Oficial ou treino'), rua.map((r) => h('tr', null, h('td', null, h('strong', null, r.l)), h('td', null, r.tempo), h('td', null, r.data), h('td', null, r.prova), h('td', null, r.tipo)))),
    sub('Melhores provas de trail', 'Até três, as que melhor mostram o seu nível hoje.'),
    tab(th('Prova', 'Km', 'D+ (m)', 'Tempo', 'Colocação', 'Quando'), trail.map((r) => h('tr', null, h('td', { style: 'min-width:180px' }, r.prova), h('td', null, r.km), h('td', null, r.dplus), h('td', null, r.tempo), h('td', null, r.colocacao), h('td', null, r.data)))),
    sub('Índices e frequência cardíaca', 'Se souber. UTMB Index e ITRA aparecem no seu perfil em utmb.world e itra.run.'),
    h('div', { class: 'campos-linha' }, [['UTMB Index', utmb], ['ITRA (performance index)', itra], ['FC máxima', fcMax], ['FC de limiar', fcLim], ['Pace de limiar', paceLim]]
      .map(([rot, inp]) => h('div', { class: 'campo fixo' }, inp, h('label', null, rot)))));
  const ler = () => {
    const t = (x) => x.value.trim();
    const num = (x) => (x.value === '' ? null : Number(x.value));
    const erros = [];
    const checa = (val, onde) => { if (val && segTempo(val) == null) erros.push(onde); return val || null; };
    const limpa = (o) => { for (const k of Object.keys(o)) if (o[k] == null || o[k] === '' || (typeof o[k] === 'object' && !Array.isArray(o[k]) && !Object.keys(o[k]).length)) delete o[k]; return o; };
    const v = {
      testes: limpa(Object.fromEntries(testes.map((r) => [r.k, limpa({ tempo: checa(t(r.tempo), r.l), data: t(r.data) || null })]))),
      rua: limpa(Object.fromEntries(rua.map((r) => [r.k, limpa({ tempo: checa(t(r.tempo), r.l), data: t(r.data) || null, prova: t(r.prova) || null, tipo: r.tipo.value || null })]))),
      trail: trail.map((r) => limpa({ prova: t(r.prova) || null, km: num(r.km), dplus: num(r.dplus), tempo: checa(t(r.tempo), 'trail: ' + (t(r.prova) || 'sem nome')), colocacao: t(r.colocacao) || null, data: t(r.data) || null })).filter((x) => Object.keys(x).length),
      indices: limpa({ utmb: t(utmb) || null, itra: t(itra) || null }),
      fisio: limpa({ fc_max: num(fcMax), fc_limiar: num(fcLim), pace_limiar: t(paceLim) || null }),
    };
    if (!v.trail.length) delete v.trail;
    limpa(v);
    if (erros.length) return { erro: `Confira o formato do tempo em: ${erros.join(', ')}. Use 4:05, 22:30 ou 1:45:10.` };
    if (Object.keys(v).length) v.atualizado_em = new Date().toISOString();
    return { valor: Object.keys(v).length ? v : null };
  };
  return { el, ler };
}

// Resumo de leitura (ficha da admin, visão do profissional, planejamento)
function resumoMarcas(m, titulo = 'Marcas declaradas pelo atleta', base = null) {
  if (!m || !Object.keys(m).some((k) => k !== 'atualizado_em')) return null;
  const velho = (d) => (mesesDesde(d) > 18 ? h('span', { class: 'chip', style: 'margin-left:.3rem' }, 'mais de 18 meses') : null);
  const linhas = [];
  // evolução desde o cadastro (marco zero): mostra a marca inicial quando ela mudou
  const evol = (grupo, k, x) => {
    const b = base?.[grupo]?.[k]; if (!b?.tempo || b.tempo === x.tempo) return null;
    const d = segTempo(x.tempo) - segTempo(b.tempo); if (!Number.isFinite(d)) return null;
    const ad = Math.abs(d), txt = `${Math.floor(ad / 60)}:${String(ad % 60).padStart(2, '0')}`;
    return h('div', { class: 'mudo', style: 'font-size:.8rem' }, `No cadastro: ${b.tempo}${b.data ? ' (' + fmtMes(b.data) + ')' : ''} · `, h('strong', { style: `color:${d < 0 ? 'var(--verde)' : 'var(--terra)'}` }, d < 0 ? `${txt} mais rápido` : `${txt} mais lento`));
  };
  for (const [k, l, km] of MARCAS_TESTES) { const x = m.testes?.[k]; if (x?.tempo) linhas.push([l, x.tempo, fmtPace(segTempo(x.tempo), km), [fmtMes(x.data), 'teste'].filter(Boolean).join(' · '), x.data, evol('testes', k, x)]); }
  for (const [k, l, km] of MARCAS_RUA) { const x = m.rua?.[k]; if (x?.tempo) linhas.push([l, x.tempo, fmtPace(segTempo(x.tempo), km), [fmtMes(x.data), x.prova, MARCAS_TIPO[x.tipo]].filter(Boolean).join(' · '), x.data, evol('rua', k, x)]); }
  const trail = (m.trail || []).filter((x) => x.prova || x.tempo);
  const extras = [m.indices?.utmb && `UTMB Index: ${m.indices.utmb}`, m.indices?.itra && `ITRA: ${m.indices.itra}`, m.fisio?.fc_max && `FC máx: ${m.fisio.fc_max} bpm`, m.fisio?.fc_limiar && `FC de limiar: ${m.fisio.fc_limiar} bpm`, m.fisio?.pace_limiar && `Pace de limiar: ${m.fisio.pace_limiar}`].filter(Boolean);
  return h('div', { class: 'card' }, h('h2', null, titulo),
    linhas.length ? h('div', { class: 'rolar' }, h('table', { class: 'tabela' }, h('thead', null, h('tr', null, ['Marca', 'Tempo', 'Pace', 'Contexto'].map((x) => h('th', null, x)))),
      h('tbody', null, linhas.map(([l, t, p, c, d, ev]) => h('tr', null, h('td', null, h('strong', null, l)), h('td', null, t), h('td', null, p), h('td', null, c, velho(d), ev)))))) : null,
    trail.length ? [h('h3', { style: 'margin:1rem 0 .3rem' }, 'Trail'), h('div', { class: 'rolar' }, h('table', { class: 'tabela' }, h('thead', null, h('tr', null, ['Prova', 'Km', 'D+', 'Tempo', 'Colocação', 'Quando'].map((x) => h('th', null, x)))),
      h('tbody', null, trail.map((x) => h('tr', null, h('td', null, h('strong', null, x.prova || '—')), h('td', null, x.km ?? ''), h('td', null, x.dplus != null ? `${x.dplus} m` : ''), h('td', null, x.tempo || ''), h('td', null, x.colocacao || ''), h('td', null, fmtMes(x.data), velho(x.data)))))))] : null,
    extras.length ? h('div', { class: 'linha', style: 'margin-top:.8rem' }, extras.map((e) => h('span', { class: 'chip' }, e))) : null,
    m.atualizado_em && h('div', { class: 'mudo', style: 'font-size:.8rem;margin-top:.6rem' }, `Autodeclarado. Atualizado em ${fmtDataHora(m.atualizado_em)}.`, base?.atualizado_em && base.atualizado_em !== m.atualizado_em ? ` Marco zero (cadastro) de ${fmtDataHora(base.atualizado_em)}.` : ''));
}

// Cartão com editor (admin) — salva direto em atletas.marcas
function cartaoMarcasAdmin(a) {
  const ed = editorMarcas(a.marcas);
  const bt = h('button', { type: 'button' }, 'Salvar marcas');
  bt.addEventListener('click', async () => {
    const r = ed.ler(); if (r.erro) return toast(r.erro, true);
    bt.disabled = true;
    try { await q(sb.from('atletas').update({ marcas: r.valor }).eq('id', a.id)); a.marcas = r.valor; toast('Marcas salvas.'); } finally { bt.disabled = false; }
  });
  ed.el.querySelector('h2').textContent = 'Marcas do atleta';
  ed.el.querySelector('p').textContent = 'Preenchidas pelo atleta no cadastro ou no perfil. Você também pode completar ou corrigir aqui.';
  return h('div', { class: 'card' }, ed.el, h('div', { class: 'acoes' }, bt));
}

// ---- Atleta: editar o próprio perfil
// ── "Seu perfil" do atleta (spec 08/12/2026, itens 1 e 5): leitura corrida, índice no topo, seções abertas em sequência.
// Sem números e sem Eneagrama. No fim, a história no esporte (sem o "por que importa", que é só da equipe).
async function atletaSeuPerfil(a, corpo) {
  const [pa, hist] = await Promise.all([
    q(sb.from('perfil_atleta').select('*').eq('atleta_id', a.id).maybeSingle()),
    sb.rpc('minha_historia').then(({ data }) => data || null),
  ]);
  const secoes = PERFIL_SECOES.filter(([k]) => (pa?.[k] || '').trim()).map(([k, t]) => ({ id: 'sp-' + k, t, corpo: mdLeve(pa[k]) }));
  const lista = (txt) => (txt || '').split('\n').map((l) => l.replace(/^\s*([-•*]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  if (pa?.perguntas_pre || pa?.perguntas_pos) secoes.push({ id: 'sp-perguntas', t: 'Perguntas de antes e depois', corpo: h('div', { class: 'md' },
    lista(pa.perguntas_pre).length > 0 && [h('p', null, h('strong', null, 'Antes da prova')), h('ul', { class: 'md-lista' }, lista(pa.perguntas_pre).map((x) => h('li', null, x)))],
    lista(pa.perguntas_pos).length > 0 && [h('p', null, h('strong', null, 'Depois da prova')), h('ul', { class: 'md-lista' }, lista(pa.perguntas_pos).map((x) => h('li', null, x)))]) });
  const marcos = hist?.marcos || [];
  if ((hist?.resumo || '').trim() || marcos.length) secoes.push({ id: 'sp-historia', t: 'Sua história no esporte', corpo: h('div', { class: 'md' },
    (hist.resumo || '').trim() && mdLeve(hist.resumo),
    marcos.length > 0 && h('div', { class: 'linha-tempo' }, marcos.map((m) => h('div', { class: 'lt-item' },
      h('div', { class: 'lt-quando' }, m.quando || (m.tipo === 'fase' ? 'Fase' : '')),
      h('div', null, h('strong', null, m.titulo), m.descricao && h('div', { class: 'pre mudo', style: 'margin-top:2px' }, m.descricao)))))) });
  if (!secoes.length) return poe(limpa(corpo), h('div', { class: 'card' }, vazio('A Daiane ainda está escrevendo o seu manual. Ele aparece aqui depois da entrevista.')));
  const vai = (id) => (ev) => { ev.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  poe(limpa(corpo), h('article', { class: 'seu-perfil' },
    h('p', { class: 'mudo sp-intro' }, 'Como você funciona como atleta, a partir da sua entrevista com a Daiane: o que te move, onde você trava e como render melhor. Leia com calma, na ordem, e volte aqui quando precisar de direção.'),
    h('nav', { class: 'sp-indice', 'aria-label': 'Índice do seu manual' }, h('div', { class: 'brief-rot' }, 'Neste manual'),
      h('ol', null, secoes.map((x) => h('li', null, h('a', { href: '#' + x.id, onclick: vai(x.id) }, x.t))))),
    secoes.map((x) => h('section', { class: 'sp-secao', id: x.id }, h('h2', null, x.t), x.corpo)),
    h('p', { class: 'mudo sp-fim' }, 'Algo aqui não parece com você? Fale com a Daiane: o manual é revisto ao longo da temporada.')));
}

async function atletaMeuPerfil(a, corpo) {
  const campos = [
    { k: 'nome', label: 'Nome completo', req: true },
    { k: 'telefone', label: 'WhatsApp' },
    { k: 'nascimento', label: 'Data de nascimento', tipo: 'date' },
    { k: 'sexo', label: 'Sexo', tipo: 'select', opcoes: [['F', 'Feminino'], ['M', 'Masculino']] },
    { k: 'cidade', label: 'Cidade onde mora' },
    { k: 'modalidade', label: 'Modalidade', tipo: 'select', opcoes: opcoes(MODALIDADES) },
    { k: 'inicio_corrida', label: 'Quando começou a correr (mês e ano)', tipo: 'month' },
    { k: 'provas_alvo', label: 'Próximas provas (nome e data)', tipo: 'textarea', linhas: 2 },
    { k: 'treinador_nome', label: 'Treinador atual', ajuda: 'Se você não tem treinador, deixe em branco.' },
    { k: 'treinador_assessoria', label: 'Assessoria', ajuda: 'Se não treina com assessoria, deixe em branco.' },
    { k: 'treinador_contato', label: 'Contato do treinador' },
    { k: 'saude', label: 'Lesões ou condições de saúde', tipo: 'textarea', linhas: 3 },
    { k: 'relato_livre', label: 'Algo que queira contar à equipe', tipo: 'textarea', linhas: 3 },
    { k: 'relogio', label: 'Relógio que você usa', tipo: 'select', opcoes: opcoes(RELOGIOS) },
    { k: 'intervals_id', label: 'Seu ID no intervals.icu', ph: 'i123456', ajuda: 'Começa com "i" seguido de números. Não usa? Deixe em branco. O passo a passo está em Meu treino.' },
  ];
  const ini = { ...a, inicio_corrida: a.inicio_corrida ? a.inicio_corrida.slice(0, 7) : '' };
  const em = editorMarcas(a.marcas);
  const estado = h('span', { class: 'auto-salvo', 'aria-live': 'polite' }, 'As alterações são salvas sozinhas');
  const marca = (txt, erro) => { estado.textContent = txt; estado.classList.toggle('erro', !!erro); estado.classList.toggle('ok', !erro && /^Salvo/.test(txt)); };
  const fp = formulario(campos, ini, async (v) => {
      const rm = em.ler(); if (rm.erro) return marca(rm.erro, true);
      v.marcas = rm.valor;
      v.categoria = categoriaCBAT(v.nascimento, v.sexo)?.cat || null;
      if (v.inicio_corrida) v.inicio_corrida = v.inicio_corrida.slice(0, 7) + '-01';
      if (v.intervals_id !== undefined) { const id = normalizaIntervals(v.intervals_id); if (id === false) return marca('Confira o ID do intervals.icu. Ex.: i123456', true); v.intervals_id = id; }
      marca('Salvando…');
      const { error } = await sb.from('atletas').update(v).eq('id', a.id);
      if (error) return marca(traduzErro(error.message), true);
      Object.assign(a, v); marca('Salvo');
    }, 'Salvar alterações');
  fp.querySelector('.acoes').before(em.el);
  // sem botão: cada mudança salva sozinha (espera a pessoa parar de digitar)
  fp.querySelector('.acoes').hidden = true;
  let espera = null;
  const salvaJa = () => {
    clearTimeout(espera); espera = null;
    if (!fp.isConnected) return;
    if (!fp.checkValidity()) { const inv = fp.querySelector(':invalid'); return marca(`Falta preencher: ${inv?.closest('.campo')?.querySelector('label')?.textContent?.replace(/\s*\*$/, '') || 'um campo obrigatório'}`, true); }
    fp.requestSubmit();
  };
  const agenda = () => { clearTimeout(espera); marca('Alterações ainda não salvas'); espera = setTimeout(salvaJa, 900); };
  fp.addEventListener('input', agenda); fp.addEventListener('change', agenda);
  fp.addEventListener('focusout', () => { if (espera) salvaJa(); });
  addEventListener('hashchange', () => { if (espera) salvaJa(); }, { once: true });
  addEventListener('pagehide', () => { if (espera) salvaJa(); }, { once: true });
  anexaSeletorProvas(fp);
  const pa = await q(sb.from('perfil_atleta').select('*').eq('atleta_id', a.id).maybeSingle());
  // A Ficha rápida virou a tela "Seu perfil" (spec 08/12/2026): aqui fica só o atalho.
  const ficha = h('div', { class: 'card' }, h('h2', null, 'Seu manual'),
    perfilTemTexto(pa)
      ? [h('p', { class: 'mudo' }, 'A leitura que a Daiane escreveu sobre você: o que te move, onde você se sabota, como você treina e corre melhor.'), h('a', { class: 'botao', href: '#/eu/seuperfil' }, 'Ler meu manual')]
      : h('p', { class: 'mudo' }, 'A Daiane ainda está escrevendo o seu manual. Ele aparece aqui depois da entrevista.'));
  poe(limpa(corpo), h('div', { class: 'card' }, blocoFoto()), ficha, h('div', { class: 'card' }, h('h2', null, 'Meu perfil'),
    h('p', { class: 'mudo' }, 'Mudou alguma coisa? É só editar: cada alteração é salva sozinha e a Daiane é avisada. Plano e serviços são ajustados com ela.'), estado, fp));
}

iniciar();
