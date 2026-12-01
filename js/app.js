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
  if (papel === 'profissional' && areas.some((x) => AREAS_DAIANE.includes(x))) return 'Planejamento, Pilar Mental e Identificação de perfil ficam com a admin por enquanto. Para um profissional, use treino, fisioterapia, nutrição, sono ou recuperação.';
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

const TIPOS_DOC = { planilha: 'Planilha de treino', dieta: 'Dieta', laudo: 'Laudo', exame: 'Exame', relatorio: 'Relatório', plano_prova: 'Plano de prova', diagnostico: 'Diagnóstico Estratégico de Performance', ficha_tecnica: 'Ficha Técnica', outro: 'Outro' };

const TEXTO_LGPD = `Autorizo a Aprumo Endurance a tratar os meus dados pessoais, inclusive dados de saúde, com a finalidade de planejar e acompanhar a minha preparação esportiva.

Os profissionais da minha equipe, e os profissionais que eu mesmo indicar como parceiros, recebem apenas as informações necessárias para o meu atendimento. Os dados não são vendidos nem cedidos a terceiros fora do ecossistema.

Posso pedir acesso, correção ou exclusão dos meus dados a qualquer momento pelo WhatsApp (21) 96591-9904.`;

// ---------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------
const S = { session: null, perfil: null, atleta: null };
const $app = document.getElementById('app');
const $topo = document.getElementById('topo');

// ---------------------------------------------------------------------
// Utilidades de DOM (todo texto entra como texto, nunca como HTML)
// ---------------------------------------------------------------------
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
const limpa = (el) => { el.replaceChildren(); return el; };
// append que ignora null/false/undefined (evita "undefined" na tela)
function poe(el, ...kids) { el.append(...kids.flat(Infinity).filter((k) => k != null && k !== false)); return el; }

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
  return !outras.length || confirm(`Já existe prova-alvo em ${ano}: ${outras.map((x) => x.nome).join(', ')}. Duas macros na mesma temporada pedem um intervalo de recuperação bem definido entre elas. Salvar mesmo assim?`);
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
const vazio = (txt) => h('p', { class: 'vazio' }, txt);
const opcoes = (obj) => Object.entries(obj);
const seguroHttps = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : null);

// Formulário genérico
// campo: { k, label, tipo, opcoes:[[v,l]], cheio, ajuda, req, ph, linhas }
function formulario(campos, valores = {}, aoSalvar, rotulo = 'Salvar', extra) {
  const f = h('form');
  const grade = h('div', { class: 'campos' });
  for (const c of campos) {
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
    poe(grade, h('div', { class: c.cheio || c.tipo === 'textarea' ? 'cheio' : '' },
      h('label', { for: id }, c.label + (c.req ? ' *' : '')), input, c.ajuda && h('div', { class: 'ajuda' }, c.ajuda)));
  }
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
  return h('div', { class: 'abas' }, lista.map(([k, l]) => h('a', { href: `${base}/${k}`, class: k === atual ? 'ativo' : '' }, ABA_PILAR[k] && iconePilar(ABA_PILAR[k], 14), l)));
}

// ---------------------------------------------------------------------
// Roteamento
// ---------------------------------------------------------------------
const rota = () => (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
window.addEventListener('hashchange', () => render());

async function iniciar() {
  if (SUPABASE_URL.startsWith('COLE_') || SUPABASE_ANON_KEY.startsWith('COLE_')) {
    poe(limpa($app), h('div', { class: 'card' }, h('h2', null, 'Configuração pendente'),
      h('p', null, 'Preencha js/config.js com a URL e a chave anon do Supabase.')));
    return;
  }
  const { data } = await sb.auth.getSession();
  S.session = data.session;
  sb.auth.onAuthStateChange(async (ev, sess) => {
    const mudou = (sess?.user?.id || null) !== (S.session?.user?.id || null);
    S.session = sess;
    if (mudou) { S.perfil = null; S.atleta = null; await render(); }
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

async function render() {
  try {
    if (!S.session) { desenhaTopo(); return telaLogin(); }
    await carregarPerfil();
    desenhaTopo();
    const p = S.perfil;
    if (rota()[0] === 'conta') return telaConta();
    if (!p || p.papel === 'pendente' || !p.ativo) return telaPendente();
    if (p.papel === 'admin') return rotasAdmin();
    if (p.papel === 'profissional') return rotasProfissional();
    if (p.papel === 'atleta') return rotasAtleta();
    if (p.papel === 'parceiro') return rotasParceiro();
  } catch (e) {
    console.error(e);
    poe(limpa($app), h('div', { class: 'card' }, h('h2', null, 'Algo deu errado'), h('p', { class: 'mudo' }, traduzErro(e.message || String(e)))));
  }
}

function desenhaTopo() {
  limpa($topo);
  const r = rota()[0] || '';
  const links = [];
  const p = S.perfil;
  if (p?.papel === 'admin') links.push(['', 'Painel'], ['evolucao', 'Evolução'], ['atletas', 'Atletas'], ['calendario', 'Calendário'], ['coletivos', 'Coletivos'], ['produtos', 'Produtos'], ['equipe', 'Equipe']);
  if (p?.papel === 'profissional') { links.push(['', 'Meus atletas']); if (areasDe(p).includes('treino')) links.push(['coletivos', 'Coletivos']); }
  if (p?.papel === 'parceiro') links.push(['', 'Meus atletas']);
  if (p?.papel === 'atleta') links.push(['', 'Início']);
  $topo.append(h('div', { class: 'barra' },
    h('a', { class: 'marca', href: '#/' }, h('span', null, '[ '), 'aprumo', h('span', null, ' ]')),
    h('nav', null, links.map(([k, l]) => h('a', { href: '#/' + k, class: r === k || (k === '' && (r === '' || r === 'a')) ? 'ativo' : '' }, l))),
    S.session && h('div', { class: 'quem' },
      p?.papel === 'admin' && sinoAvisos(),
      h('a', { href: '#/conta', class: 'conta-link', title: 'Minha conta: senha de acesso' }, p?.nome || S.session.user.email),
      h('button', { class: 'mini', onclick: async () => { await sb.auth.signOut(); location.hash = '#/'; } }, 'Sair'))));
  if (S.session) { const b = avisoInstalar(); if (b) $topo.append(b); }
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
      : ios ? 'Para ter a Aprumo na tela inicial: no Safari, toque em Compartilhar (quadrado com seta) e depois em "Adicionar à Tela de Início".'
        : 'Para ter a Aprumo na tela inicial: no Chrome, toque nos três pontinhos e depois em "Adicionar à tela inicial" ou "Instalar app".'),
    eventoInstalar && h('button', { class: 'mini', onclick: async () => { eventoInstalar.prompt(); await eventoInstalar.userChoice; eventoInstalar = null; desenhaTopo(); } }, 'Instalar'),
    h('button', { class: 'leve mini', onclick: fechar }, 'Agora não'));
}

// ---------------------------------------------------------------------
// Login e telas de acesso
// ---------------------------------------------------------------------
function telaLogin(modo = 'codigo') {
  const barras = h('div', { class: 'barras' }, [46, 70, 32, 58].map((w) => h('i', { style: `width:${w}px` })));
  const corpo = h('div');
  const abas = h('div', { class: 'login-abas' },
    h('button', { type: 'button', class: modo === 'codigo' ? 'ativo' : '', onclick: () => telaLogin('codigo') }, 'Código por e-mail'),
    h('button', { type: 'button', class: modo === 'senha' ? 'ativo' : '', onclick: () => telaLogin('senha') }, 'Senha'));
  poe(limpa($app), h('div', { class: 'login card' }, barras,
    h('div', { class: 'marca-grande' }, h('span', null, '[ '), 'aprumo', h('span', null, ' ]')),
    h('p', { class: 'mudo' }, 'Entre uma conquista e outra, existe um plano.'), abas, corpo));
  if (modo === 'senha') return loginSenha(corpo);
  return loginCodigo(corpo);
}

// Passo 1: e-mail → envia o código (o e-mail também traz o botão). Passo 2: digita o código aqui mesmo.
function loginCodigo(corpo, emailIni = '') {
  const f = formulario([{ k: 'email', label: 'Seu e-mail', tipo: 'email', req: true, cheio: true, ph: 'nome@email.com' }], { email: emailIni }, async ({ email }) => {
    email = email.trim().toLowerCase();
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
    if (error) return toast(traduzErro(error.message), true);
    passoCodigo(corpo, email);
  }, 'Receber código');
  poe(limpa(corpo), f, h('p', { class: 'mudo', style: 'font-size:.85rem' }, 'Enviamos um código para o seu e-mail. Sem senha para lembrar.'));
}

function passoCodigo(corpo, email) {
  const cod = h('input', { inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 10, placeholder: '000000', class: 'campo-codigo', required: true });
  const bt = h('button', { type: 'submit' }, 'Entrar');
  const f = h('form', null,
    h('p', null, 'Enviamos um código para ', h('strong', null, email), '. Digite aqui:'),
    cod, h('div', { class: 'acoes', style: 'justify-content:center' }, bt));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = cod.value.replace(/\D/g, '');
    if (token.length < 6) return toast('Digite o código completo.', true);
    bt.disabled = true;
    try {
      let { error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
      if (error) ({ error } = await sb.auth.verifyOtp({ email, token, type: 'signup' }));
      if (error) return toast(traduzErro(error.message), true);
      location.hash = '#/';
    } finally { bt.disabled = false; }
  });
  poe(limpa(corpo), f,
    h('p', { class: 'mudo', style: 'font-size:.85rem' }, 'Também dá para tocar no botão do e-mail. Não chegou? Olhe o spam ou ',
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); loginCodigo(corpo, email); } }, 'peça outro código'), '.'));
  cod.focus();
}

function loginSenha(corpo) {
  const f = formulario([
    { k: 'email', label: 'Seu e-mail', tipo: 'email', req: true, cheio: true, ph: 'nome@email.com' },
    { k: 'senha', label: 'Senha', tipo: 'password', req: true, cheio: true },
  ], {}, async ({ email, senha }) => {
    const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha });
    if (error) return toast(traduzErro(error.message), true);
    location.hash = '#/';
  }, 'Entrar');
  poe(limpa(corpo), f, h('p', { class: 'mudo', style: 'font-size:.85rem' }, 'Esqueceu a senha ou ainda não criou uma? ',
    h('a', { href: '#', onclick: (e) => { e.preventDefault(); telaLogin('codigo'); } }, 'Entre com o código por e-mail'), ' e crie uma nova em Minha conta.'));
}

// ---- Minha conta (todos os perfis): criar ou trocar a senha
function telaConta() {
  const email = S.session.user.email;
  const temSenha = !!S.session.user.user_metadata?.tem_senha;
  const f = formulario([
    { k: 'senha', label: temSenha ? 'Nova senha' : 'Criar senha', tipo: 'password', req: true, ajuda: 'Pelo menos 8 caracteres. Misture letras e números.' },
    { k: 'confirma', label: 'Repita a senha', tipo: 'password', req: true },
  ], {}, async ({ senha, confirma }) => {
    if (senha.length < 8) return toast('A senha precisa ter pelo menos 8 caracteres.', true);
    if (senha !== confirma) return toast('As duas senhas não são iguais.', true);
    const { error } = await sb.auth.updateUser({ password: senha, data: { tem_senha: true } });
    if (error) return toast(traduzErro(error.message), true);
    toast('Senha salva. Na próxima vez, entre pela aba Senha.');
    location.hash = '#/';
  }, temSenha ? 'Trocar senha' : 'Criar senha');
  poe(limpa($app), h('div', { class: 'card', style: 'max-width:520px;margin:1rem auto' },
    h('h1', null, 'Minha conta'),
    h('p', null, 'E-mail de acesso: ', h('strong', null, email)),
    h('p', { class: 'mudo' }, temSenha ? 'Você já tem senha. Pode trocar abaixo.' : 'Hoje você entra com o código enviado por e-mail. Se preferir, crie uma senha: o código continua funcionando.'),
    f));
  f.querySelectorAll('input[type=password]').forEach((i) => i.setAttribute('autocomplete', 'new-password'));
}

function telaPendente() {
  poe(limpa($app), h('div', { class: 'card login' }, h('h2', null, 'Acesso em liberação'),
    h('p', null, 'Seu login foi criado com o e-mail ', h('strong', null, S.session.user.email), '.'),
    h('p', { class: 'mudo' }, 'A equipe Aprumo precisa liberar o seu acesso. Se você já é atleta ou profissional da Aprumo, confirme com a Daiane qual e-mail foi cadastrado.'),
    h('div', { class: 'acoes', style: 'justify-content:center' }, h('button', { class: 'sec', onclick: () => { S.perfil = null; S.atleta = null; render(); } }, 'Já fui liberado, atualizar'))));
}

// =====================================================================
// ADMIN
// =====================================================================
async function rotasAdmin() {
  const [r0, id, aba] = rota();
  if (r0 === 'atletas') return adminAtletas();
  if (r0 === 'a' && id) return adminAtleta(id, aba || 'ficha');
  if (r0 === 'equipe') return adminEquipe();
  if (r0 === 'produtos') return adminProdutos();
  if (r0 === 'calendario') return adminCalendario();
  if (r0 === 'coletivos') return telaColetivos();
  if (r0 === 'ev' && id) return telaEvento(id);
  if (r0 === 'avisos') return telaAvisos();
  if (r0 === 'evolucao') return telaEvolucaoGeral();
  return adminPainel();
}

async function adminPainel() {
  poe(limpa($app), h('p', { class: 'carregando' }, 'Carregando painel…'));
  const [parceiros, coletivos] = await Promise.all([
    q(sb.from('atualizacoes_parceiro').select('*,atletas(nome)').is('lido_em', null).order('criado_em', { ascending: false }).limit(20)),
    q(sb.from('eventos').select('*').gte('data', hoje()).order('data').limit(5)),
  ]);
  const [atletas, naoLidos, checkins, provas] = await Promise.all([
    q(sb.from('atletas').select('id,nome,status,plano,condicao').order('nome')),
    q(sb.from('relatorios').select('id,area,resumo,alertas,autor_nome,data_atendimento,atleta_id,atletas(nome)').is('lido_admin_em', null).order('criado_em', { ascending: false }).limit(30)),
    q(sb.from('checkins').select('*,atletas(nome)').gte('data', new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10)).order('data', { ascending: false }).limit(30)),
    q(sb.from('provas').select('*,atletas(nome)').gte('data', hoje()).order('data').limit(10)),
  ]);
  const ativos = atletas.filter((a) => a.status === 'ativo');
  const paraAprovar = atletas.filter((a) => a.status === 'em_analise');
  const qResp = paraAprovar.length ? await q(sb.from('questionario_respostas').select('atleta_id,questionario,concluido_em').in('atleta_id', paraAprovar.map((x) => x.id))) : [];
  const qStatus = (id) => { const f = qResp.filter((r) => r.atleta_id === id && r.concluido_em).length; return f === 2 ? h('span', { class: 'chip', style: 'background:#e3f1e9;color:var(--verde)' }, 'questionários ✓') : h('span', { class: 'chip alerta' }, `questionários ${f}/2`); };
  const atualizados = await q(sb.from('atletas').select('id,nome,perfil_atualizado_em').gte('perfil_atualizado_em', new Date(Date.now() - 7 * 864e5).toISOString()).order('perfil_atualizado_em', { ascending: false }));
  poe(limpa($app), 
    h('h1', null, 'Painel'),
    atualizados.length > 0 && h('div', { class: 'card' }, h('h2', null, 'Perfis atualizados pelos atletas (7 dias)'),
      atualizados.map((a) => h('div', { class: 'linha entre', style: 'padding:.3rem 0' }, h('span', null, h('strong', null, a.nome), h('span', { class: 'mudo' }, ' · ' + fmtDataHora(a.perfil_atualizado_em))), h('a', { href: `#/a/${a.id}/ficha` }, 'Ver ficha')))),
    paraAprovar.length > 0 && h('div', { class: 'card briefing-box' }, h('h2', null, 'Cadastros para aprovar'),
      paraAprovar.map((a) => h('div', { class: 'linha entre', style: 'padding:.4rem 0' }, h('span', { class: 'linha' }, h('strong', null, a.nome), qStatus(a.id)), h('a', { class: 'botao', href: `#/a/${a.id}/ficha` }, 'Revisar e aprovar')))),
    h('div', { class: 'grade numeros' },
      h('div', { class: 'card' }, h('div', { class: 'num' }, ativos.length), h('div', { class: 'mudo' }, 'atletas ativos')),
      h('div', { class: 'card' }, h('div', { class: 'num' }, naoLidos.length), h('div', { class: 'mudo' }, 'relatórios para ler')),
      h('div', { class: 'card' }, h('div', { class: 'num' }, checkins.filter((c) => (c.dor ?? 0) >= 5).length), h('div', { class: 'mudo' }, 'check-ins com dor ≥ 5 (14 dias)')),
      h('div', { class: 'card' }, h('div', { class: 'num' }, parceiros.length), h('div', { class: 'mudo' }, 'atualizações de parceiros'))),
    await quadroEvolucao(ativos),
    parceiros.length > 0 && h('div', { class: 'card' }, h('h2', null, 'Atualizações de parceiros externos'),
      parceiros.map((u) => cartaoAtualizacao(u, true, () => adminPainel()))),
    coletivos.length > 0 && h('div', { class: 'card' }, h('h2', null, 'Próximos coletivos'),
      h('table', { class: 'tabela' }, h('tbody', null, coletivos.map((e) => h('tr', { class: 'click', onclick: () => (location.hash = `#/ev/${e.id}`) },
        h('td', null, fmtData(e.data)), h('td', null, h('strong', null, e.titulo), kmAlt(e) && h('div', { class: 'mudo', style: 'font-size:.8rem' }, kmAlt(e))), h('td', { class: 'mudo' }, e.local || '')))))),
    h('div', { class: 'card' }, h('h2', null, 'Relatórios novos da equipe'),
      naoLidos.length ? naoLidos.map((r) => h('div', { class: 'linha entre', style: 'padding:.5rem 0;border-bottom:1px solid var(--linha)' },
        h('div', null, h('div', { class: 'linha' }, chipArea(r.area), h('strong', null, r.atletas?.nome || ''), h('span', { class: 'mudo' }, `${r.autor_nome || ''} · ${fmtData(r.data_atendimento)}`), r.alertas && h('span', { class: 'chip alerta' }, 'alerta')),
          h('div', { class: 'mudo' }, (r.resumo || '').slice(0, 160))),
        h('a', { class: 'botao', href: `#/a/${r.atleta_id}/relatorios` }, 'Abrir'))) : vazio('Nada pendente.')),
    h('div', { class: 'grade' },
      h('div', { class: 'card' }, h('h2', null, 'Próximas provas'),
        provas.length ? h('table', { class: 'tabela' }, h('tbody', null, provas.map((p) => h('tr', { class: 'click', onclick: () => (location.hash = `#/a/${p.atleta_id}/provas`) },
          h('td', null, fmtData(p.data)), h('td', null, p.atletas?.nome), h('td', null, p.nome, ' ', chipFuncao(p)))))) : vazio('Nenhuma prova cadastrada.')),
      h('div', { class: 'card' }, h('h2', null, 'Check-ins recentes'),
        checkins.length ? h('table', { class: 'tabela' }, h('tbody', null, checkins.slice(0, 12).map((c) => h('tr', { class: 'click', onclick: () => (location.hash = `#/a/${c.atleta_id}/checkins`) },
          h('td', null, fmtData(c.data)), h('td', null, c.atletas?.nome), h('td', null, `Sono ${c.sono ?? '—'} · Energia ${c.energia ?? '—'} · Dor ${c.dor ?? '—'}`))))) : vazio('Nenhum check-in nos últimos 14 dias.'))),
  );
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
  poe(limpa($app), 
    h('div', { class: 'linha entre' }, h('h1', null, 'Atletas'), h('div', { class: 'linha' },
      h('button', { onclick: () => { convite.style.display = 'block'; novo.style.display = 'none'; } }, '+ Convidar atleta'),
      h('button', { class: 'leve', onclick: () => { novo.style.display = 'block'; convite.style.display = 'none'; } }, 'Cadastrar manualmente'))),
    convite, novo,
    lista.some((a) => a.status === 'em_analise') && h('div', { class: 'card briefing-box' }, h('strong', null, 'Cadastros aguardando sua aprovação: '),
      lista.filter((a) => a.status === 'em_analise').map((a, i) => h('span', null, i ? ', ' : '', h('a', { href: `#/a/${a.id}/ficha` }, a.nome)))),
    h('div', { class: 'card rolar' }, lista.length ? h('table', { class: 'tabela' },
      h('thead', null, h('tr', null, ['Nome', 'Acompanhamento', 'Condição', 'Modalidade', 'Status', 'Acesso'].map((t) => h('th', null, t)))),
      h('tbody', null, lista.map((a) => h('tr', { class: 'click', onclick: () => (location.hash = `#/a/${a.id}/ficha`) },
        h('td', null, h('strong', null, a.nome)), h('td', null, PLANOS[a.plano] || '—'), h('td', null, CONDICOES[a.condicao] || '—'),
        h('td', null, MODALIDADES[a.modalidade] || '—'), h('td', null, STATUS[a.status]),
        h('td', null, a.status === 'pre_cadastro' ? (a.usuario_id ? 'Preenchendo' : 'Não entrou ainda') : a.usuario_id ? (a.consentimento_lgpd_em ? 'Ativo' : 'Sem aceite LGPD') : 'Não entrou ainda')))))
      : vazio('Nenhum atleta cadastrado ainda.')));
}

function camposFicha() {
  return [
    { k: 'nome', label: 'Nome', req: true },
    { k: 'email', label: 'E-mail de acesso', tipo: 'email' },
    { k: 'telefone', label: 'WhatsApp' },
    { k: 'nascimento', label: 'Nascimento', tipo: 'date' },
    { k: 'cidade', label: 'Cidade' },
    { k: 'modalidade', label: 'Modalidade', tipo: 'select', opcoes: opcoes(MODALIDADES) },
    { k: 'sexo', label: 'Sexo', tipo: 'select', opcoes: [['F', 'Feminino'], ['M', 'Masculino']], ajuda: 'Usado para a categoria CBAT.' },
    { k: 'plano', label: 'Tipo de acompanhamento', tipo: 'select', opcoes: opcoes(PLANOS), ajuda: 'Só identifica o formato. O que libera profissionais e serviços é o produto, na aba Serviços.' },
    { k: 'condicao', label: 'Condição', tipo: 'select', opcoes: opcoes(CONDICOES), vazio: false },
    { k: 'status', label: 'Status', tipo: 'select', opcoes: opcoes(STATUS), vazio: false },
    { k: 'inicio', label: 'Início', tipo: 'date' },
    { k: 'fim', label: 'Fim previsto', tipo: 'date' },
    { k: 'inicio_corrida', label: 'Começou a correr em', tipo: 'date', ajuda: 'O atleta informa mês e ano; o dia fica como 01.' },
    { k: 'objetivo', label: 'Objetivo principal', tipo: 'textarea', linhas: 3 },
    { k: 'provas_alvo', label: 'Provas-alvo (nome, data, distância)', tipo: 'textarea', linhas: 3 },
    { k: 'treino_atual', label: 'Como treina hoje', tipo: 'textarea', linhas: 3 },
    { k: 'saude', label: 'Saúde: lesões, dores, cirurgias, condições', tipo: 'textarea', linhas: 3 },
    { k: 'historico', label: 'Histórico esportivo e de saúde relevante', tipo: 'textarea' },
    { k: 'rotina', label: 'Rotina (trabalho, família, horários disponíveis)', tipo: 'textarea', linhas: 3 },
    { k: 'indicado_por', label: 'Indicado por', ajuda: 'Quem trouxe este atleta (parceiro, assessoria, atleta, Instagram…).' },
    { k: 'como_conheceu', label: 'Como conheceu a Aprumo (resposta do atleta)' },
    { k: 'relato_livre', label: 'O que o atleta quis contar (espaço livre)', tipo: 'textarea', linhas: 3 },
  ];
}

async function adminAtleta(id, aba) {
  const a = await q(sb.from('atletas').select('*').eq('id', id).maybeSingle());
  if (!a) { poe(limpa($app), vazio('Atleta não encontrado.')); return; }
  const corpo = h('div');
  poe(limpa($app), 
    h('a', { href: '#/atletas', class: 'mudo' }, '← Atletas'),
    h('div', { class: 'linha entre' }, h('h1', { style: 'margin-top:.4rem' }, a.nome),
      h('div', { class: 'linha' }, textoCategoria(a) && h('span', { class: 'chip coletivo' }, textoCategoria(a)), a.plano && h('span', { class: 'chip' }, PLANOS[a.plano]), h('span', { class: 'chip' }, CONDICOES[a.condicao]), h('span', { class: 'chip' }, STATUS[a.status]))),
    await roteiroAtleta(a),
    abas([['ficha', 'Ficha'], ['evolucao', 'Evolução'], ['servicos', 'Serviços'], ['equipe', 'Equipe'], ['mural', 'Mural da equipe'], ['historia', 'História no esporte'], ['plano', 'Planejamento'], ['treino', 'Planilha de treino'], ['provas', 'Provas'], ['avaliacao', 'Avaliação física'], ['briefings', 'Direcionamento da equipe'], ['perfil', 'Perfil (Eneagrama)'], ['relatorios', 'Relatórios'], ['documentos', 'Documentos'], ['checkins', 'Check-ins']], aba, `#/a/${id}`),
    corpo);
  const mapa = {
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
    treino: () => secaoTreino(a, corpo),
    relatorios: () => secaoRelatorios(a, corpo, { podeEscrever: true, areas: Object.keys(AREAS) }),
    documentos: () => secaoDocumentos(a, corpo, { podeEnviar: true }),
    checkins: () => secaoCheckins(a, corpo, false),
  };
  await (mapa[aba] || mapa.ficha)();
}

async function adminFicha(a, corpo) {
  const { data: dir } = await sb.rpc('direitos', { p_atleta: a.id });
  const servicos = dir || [];
  const caixaServ = h('div', { class: 'card' + (servicos.length ? '' : ' briefing-box') }, h('div', { class: 'linha entre' },
    h('div', null, h('strong', null, 'Serviços vigentes'),
      servicos.length ? h('div', { class: 'linha', style: 'margin-top:.3rem' }, Object.keys(DIREITOS).filter((d) => servicos.includes(d)).map(chipDireito))
        : h('div', { class: 'mudo' }, 'Nenhum produto vigente. Sem produto, não dá para vincular profissionais.')),
    h('a', { class: servicos.length ? 'mudo' : 'botao', href: `#/a/${a.id}/servicos` }, servicos.length ? 'Ver em Serviços →' : 'Adicionar produto')));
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
  poe(limpa(corpo), banner, caixaServ,
    h('div', { class: 'card' },
      h('div', { class: 'linha entre' }, h('h2', null, 'Ficha'),
        h('span', { class: 'mudo' }, a.usuario_id ? (a.consentimento_lgpd_em ? `Aceite LGPD em ${fmtDataHora(a.consentimento_lgpd_em)}` : 'Entrou, mas ainda não deu o aceite LGPD') : 'Ainda não fez o primeiro acesso')),
      formulario(camposFicha(), a, async (v) => {
        if (v.email) v.email = v.email.toLowerCase();
        v.categoria = categoriaCBAT(v.nascimento, v.sexo)?.cat || null;
        await q(sb.from('atletas').update(v).eq('id', a.id));
        toast('Ficha salva.');
        render();
      }, 'Salvar ficha',
      h('button', { type: 'button', class: 'perigo', onclick: async () => {
        if (!confirm(`Apagar ${a.nome} e TODO o histórico (relatórios, documentos, check-ins)? Não dá para desfazer.`)) return;
        await apagarArquivosAtleta(a.id);
        await q(sb.from('atletas').delete().eq('id', a.id));
        toast('Atleta apagado.'); location.hash = '#/atletas';
      } }, 'Apagar atleta'))),
    cartaoMarcasAdmin(a));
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
  for (const area of AREAS_EQUIPE) {
    const atual = vinculos.find((v) => v.area === area && v.ativo);
    if (!direitos.includes(area)) {
      poe(corpo, h('div', { class: 'card', style: 'opacity:.6' }, h('div', { class: 'linha entre' }, h('div', { class: 'linha' }, chipArea(area), h('span', { class: 'mudo' }, 'Não contratado')),
        atual ? h('span', { class: 'chip alerta' }, `Vínculo ativo com ${atual.perfis?.nome || '—'} sem serviço contratado`) : h('a', { href: `#/a/${a.id}/servicos`, class: 'mudo' }, 'Adicionar em Serviços →'))));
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
          if (!confirm('Encerrar este vínculo sem colocar outro profissional?')) return;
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

async function telaQuestionarios(a) {
  const [itens, resp] = await Promise.all([
    q(sb.from('questionario_itens').select('*').order('questionario').order('ordem').order('letra')),
    q(sb.from('questionario_respostas').select('*').eq('atleta_id', a.id)),
  ]);
  const R = { riso: resp.find((x) => x.questionario === 'riso') || { respostas: {} }, investigando: resp.find((x) => x.questionario === 'investigando') || { respostas: {} } };
  const salvar = async (qq) => { await q(sb.from('questionario_respostas').upsert({ atleta_id: a.id, questionario: qq, respostas: R[qq].respostas }, { onConflict: 'atleta_id,questionario' })); };
  const concluir = async (qq) => {
    const { error } = await sb.from('questionario_respostas').upsert({ atleta_id: a.id, questionario: qq, respostas: R[qq].respostas, concluido_em: new Date().toISOString() }, { onConflict: 'atleta_id,questionario' });
    if (error) return toast(traduzErro(error.message), true);
    R[qq].concluido_em = new Date().toISOString(); toast('Questionário concluído.'); desenha();
  };
  const corpo = h('div');
  const desenha = () => {
    limpa(corpo);
    const ambos = R.riso.concluido_em && R.investigando.concluido_em;
    if (ambos) poe(corpo, a.entrevista_em
      ? h('div', { class: 'card briefing-box', style: 'text-align:center' }, h('h2', { style: 'margin-top:0' }, 'Pronto, questionários concluídos'),
        h('p', null, 'Obrigado. As suas respostas já estão com a Daiane.'),
        h('a', { class: 'botao', href: '#/eu' }, 'Voltar ao início'))
      : h('div', { class: 'card briefing-box', style: 'text-align:center' }, h('h2', { style: 'margin-top:0' }, 'Pronto, questionários concluídos'),
        h('p', null, 'Agora escolha um horário para a sua entrevista de perfil com a Daiane.'),
        h('a', { class: 'botao', href: LINK_AGENDA, target: '_blank', rel: 'noopener' }, 'Agendar minha entrevista de perfil')));

    // Investigando a Personalidade
    const inv = itens.filter((i) => i.questionario === 'investigando');
    const perguntas = [...new Set(inv.map((i) => i.ordem))];
    const cardInv = h('div', { class: 'card' }, h('h2', null, '1. Investigando a Personalidade'));
    if (R.investigando.concluido_em) poe(cardInv, h('p', { class: 'mudo' }, '✓ Concluído. Obrigado!'));
    else {
      poe(cardInv, h('p', { class: 'mudo' }, 'Em cada pergunta, marque a opção com que você mais se identifica. Não existe resposta certa: vá pela primeira impressão.'));
      for (const n of perguntas) {
        const ops = inv.filter((i) => i.ordem === n);
        const nome = 'inv' + n;
        poe(cardInv, h('fieldset', { class: 'questao' }, h('legend', null, `${n}. ${ops[0].rotulo}`),
          ops.map((o) => { const r = h('input', { type: 'radio', name: nome, value: o.letra, checked: (R.investigando.respostas[n] || [])[0] === o.letra });
            r.addEventListener('change', () => { R.investigando.respostas[n] = [o.letra]; salvar('investigando'); });
            return h('label', { class: 'opcao' }, r, h('span', null, o.texto)); })));
      }
      poe(cardInv, h('div', { class: 'acoes' }, h('button', { onclick: () => {
        const falta = perguntas.filter((n) => !(R.investigando.respostas[n] || []).length);
        if (falta.length) return toast(`Falta responder: pergunta ${falta.join(', ')}.`, true);
        concluir('investigando');
      } }, 'Concluir este questionário')));
    }

    // Riso-Hudson
    const ri = itens.filter((i) => i.questionario === 'riso');
    const instr = ri.find((i) => i.ordem === 0);
    const cardRiso = h('div', { class: 'card' }, h('h2', null, '2. Questionário Riso-Hudson'));
    if (R.riso.concluido_em) poe(cardRiso, h('p', { class: 'mudo' }, '✓ Concluído. Obrigado!'));
    else {
      if (instr) poe(cardRiso, h('ul', { class: 'instrucoes' }, instr.texto.split('\n').filter(Boolean).map((t) => h('li', null, t))));
      for (const g of [1, 2]) {
        const ops = ri.filter((i) => i.ordem === g);
        if (!ops.length) continue;
        poe(cardRiso, h('fieldset', { class: 'questao' }, h('legend', null, ops[0].rotulo),
          ops.map((o) => { const c = h('input', { type: 'checkbox', checked: (R.riso.respostas[g] || []).includes(o.letra) });
            c.addEventListener('change', () => {
              let sel = new Set(R.riso.respostas[g] || []);
              if (c.checked) sel.add(o.letra); else sel.delete(o.letra);
              const outro = (R.riso.respostas[g === 1 ? 2 : 1] || []).length;
              if (sel.size > 2 || (sel.size === 2 && outro === 2)) { c.checked = false; sel.delete(o.letra); toast('Escolha um parágrafo por grupo. Só pode marcar dois em um dos grupos.', true); }
              R.riso.respostas[g] = [...sel]; salvar('riso');
            });
            return h('label', { class: 'opcao paragrafo' }, c, h('span', null, h('strong', null, o.letra + '. '), o.texto)); })));
      }
      poe(cardRiso, h('div', { class: 'acoes' }, h('button', { onclick: () => {
        const g1 = (R.riso.respostas[1] || []).length, g2 = (R.riso.respostas[2] || []).length;
        if (!g1 || !g2) return toast('Escolha um parágrafo no Grupo I e um no Grupo II.', true);
        concluir('riso');
      } }, 'Concluir este questionário')));
    }
    poe(corpo, cardInv, cardRiso);
  };
  poe(limpa($app), h('div', { style: 'max-width:820px;margin:0 auto' },
    h('a', { href: '#/eu', class: 'mudo' }, '← Voltar'),
    h('h1', { style: 'margin-top:.4rem' }, 'Questionários de perfil'),
    h('p', { class: 'mudo' }, 'As respostas vão só para a Daiane e ficam salvas a cada clique: dá para parar e continuar depois. Depois de concluir, não é possível alterar.'), corpo));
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
async function cartaoQuestionarios(a, preencher) {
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
      [ri, inv].some((r) => r?.concluido_em) && h('button', { class: 'leve mini', onclick: async () => {
        if (!confirm('Reabrir os questionários para o atleta refazer? As respostas atuais ficam até ele mudar.')) return;
        await q(sb.from('questionario_respostas').update({ concluido_em: null }).eq('atleta_id', a.id)); toast('Questionários reabertos.'); render();
      } }, 'Reabrir para refazer')));
  return card;
}

// ---- Avisos (sino da admin): tudo que a equipe ou o atleta faz chega aqui e por e-mail.
function sinoAvisos() {
  const n = h('span', { class: 'sino-n', style: 'display:none' });
  const a = h('a', { href: '#/avisos', class: 'sino', title: 'Avisos', 'aria-label': 'Avisos' }, '🔔', n);
  sb.from('avisos').select('id', { count: 'exact', head: true }).is('lido_em', null).then(({ count }) => {
    if (count > 0) { n.textContent = count > 99 ? '99+' : String(count); n.style.display = ''; }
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
    h('p', { class: 'mudo' }, 'Tudo que a equipe ou os atletas criam, alteram ou apagam. O que você mesma faz não gera aviso. Cada aviso também vai para o seu e-mail.'),
    lista.length ? h('div', { class: 'card' }, lista.map((x) => h('div', { class: 'aviso' + (x.lido_em ? '' : ' novo'), onclick: () => abrir(x) },
      h('div', { class: 'linha entre' }, h('strong', null, x.titulo), h('span', { class: 'mudo', style: 'font-size:.8rem' }, fmtDataHora(x.criado_em))),
      (x.detalhe || x.autor_nome) && h('div', { class: 'mudo', style: 'font-size:.88rem' }, [x.detalhe, x.autor_nome && `por ${x.autor_nome}`].filter(Boolean).join(' · '))))) : h('div', { class: 'card' }, vazio('Nenhum aviso ainda.')));
}

// ---- Mural da equipe: recados + o que aconteceu com o atleta, numa linha do tempo. O atleta não vê.
async function secaoMural(a, corpo) {
  const desde = new Date(Date.now() - 90 * 864e5).toISOString();
  const [recados, rels, docs, chks, provas] = await Promise.all([
    q(sb.from('recados').select('*').eq('atleta_id', a.id).order('criado_em', { ascending: false }).limit(100)),
    q(sb.from('relatorios').select('id,area,resumo,alertas,autor_nome,data_atendimento,criado_em').eq('atleta_id', a.id).gte('criado_em', desde)),
    q(sb.from('documentos').select('id,titulo,tipo,enviado_por_nome,criado_em').eq('atleta_id', a.id).gte('criado_em', desde)),
    q(sb.from('checkins').select('*').eq('atleta_id', a.id).gte('criado_em', desde)),
    q(sb.from('provas').select('id,nome,data,prioridade,funcao,resultado').eq('atleta_id', a.id)),
  ]);
  const itens = [
    ...recados.map((r) => ({ quando: r.criado_em, tipo: 'recado', r })),
    ...rels.map((r) => ({ quando: r.criado_em, tipo: 'relatorio', r })),
    ...docs.map((r) => ({ quando: r.criado_em, tipo: 'documento', r })),
    ...chks.map((r) => ({ quando: r.criado_em, tipo: 'checkin', r })),
    ...provas.filter((p) => p.data && p.data <= hoje() && p.data >= desde.slice(0, 10)).map((r) => ({ quando: r.data + 'T12:00:00', tipo: 'prova', r })),
  ].sort((x, y) => (x.quando < y.quando ? 1 : -1));
  const txt = h('textarea', { rows: 3, placeholder: 'Recado para a equipe: o que mudou, o que observar, o que combinar. Ex.: ajustei a carga da semana por causa do joelho esquerdo.' });
  const enviar = h('button', { onclick: async () => {
    const t = txt.value.trim(); if (!t) return toast('Escreva o recado.', true);
    if (!liberaTextoEquipe(t)) return;
    enviar.disabled = true;
    try { await q(sb.from('recados').insert({ atleta_id: a.id, texto: t })); toast('Recado publicado.'); secaoMural(a, corpo); } finally { enviar.disabled = false; }
  } }, 'Publicar no mural');
  const rotuloArea = (x) => (x === 'admin' ? 'Daiane' : AREAS[x] || '');
  const item = ({ tipo, r }) => {
    if (tipo === 'recado') {
      const meu = r.autor_id === S.perfil.id;
      const caixa = h('div', { class: 'mural-item recado' });
      const ver = () => poe(limpa(caixa),
        h('div', { class: 'linha entre' }, h('div', { class: 'linha' }, h('strong', null, r.autor_nome || '—'), r.autor_area && r.autor_area !== 'admin' && chipArea(r.autor_area)),
          h('span', { class: 'mudo', style: 'font-size:.8rem' }, fmtDataHora(r.criado_em) + (r.editado_em ? ' · editado' : ''))),
        h('div', { class: 'pre', style: 'margin-top:.3rem' }, r.texto),
        (meu || S.perfil.papel === 'admin') && h('div', { class: 'linha', style: 'margin-top:.3rem' },
          meu && h('button', { class: 'leve mini', onclick: editar }, 'Editar'),
          h('button', { class: 'leve mini', onclick: async () => { if (!confirm('Apagar este recado?')) return; await q(sb.from('recados').delete().eq('id', r.id)); secaoMural(a, corpo); } }, 'Apagar')));
      const editar = () => { const e = h('textarea', { rows: 3, value: r.texto });
        poe(limpa(caixa), e, h('div', { class: 'linha', style: 'margin-top:.4rem' },
          h('button', { class: 'mini', onclick: async () => { const t = e.value.trim(); if (!t) return; if (!liberaTextoEquipe(t)) return; await q(sb.from('recados').update({ texto: t }).eq('id', r.id)); r.texto = t; r.editado_em = new Date().toISOString(); ver(); } }, 'Salvar'),
          h('button', { class: 'leve mini', onclick: ver }, 'Cancelar'))); };
      ver(); return caixa;
    }
    const linha = (icone, titulo, texto, href) => h('a', { class: 'mural-item evento', href },
      h('div', { class: 'linha entre' }, h('span', null, icone, ' ', h('strong', null, titulo)), h('span', { class: 'mudo', style: 'font-size:.8rem' }, fmtDataHora(r.criado_em || r.data))),
      texto && h('div', { class: 'mudo', style: 'font-size:.88rem;margin-top:.2rem' }, texto));
    const base = `#/a/${a.id}/`;
    if (tipo === 'relatorio') return linha('📋', `Relatório de ${AREAS[r.area] || r.area}${r.autor_nome ? ' · ' + r.autor_nome : ''}`, [(r.resumo || '').slice(0, 180), r.alertas && '⚠ ' + r.alertas].filter(Boolean).join(' — '), base + 'relatorios');
    if (tipo === 'documento') return linha('📎', `Documento: ${r.titulo}`, r.enviado_por_nome && `enviado por ${r.enviado_por_nome}`, base + 'documentos');
    if (tipo === 'checkin') return linha((r.dor ?? 0) >= 5 ? '⚠️' : '✅', `Check-in do atleta${(r.dor ?? 0) >= 5 ? ' · dor ' + r.dor : ''}`, [`sono ${r.sono ?? '–'}`, `energia ${r.energia ?? '–'}`, `motivação ${r.motivacao ?? '–'}`, `dor ${r.dor ?? '–'}`, r.comentario].filter(Boolean).join(' · '), base + 'checkins');
    if (tipo === 'prova') return linha('🏁', `Prova: ${r.nome}${funcaoDe(r) ? ' (' + FUNCOES[funcaoDe(r)] + ')' : ''}`, r.resultado ? 'Resultado: ' + r.resultado : 'Resultado ainda não registrado', base + 'provas');
    return null;
  };
  poe(limpa(corpo),
    h('div', { class: 'card' }, h('h2', null, 'Mural da equipe'),
      h('p', { class: 'mudo' }, 'Espaço da equipe deste atleta: recados curtos e tudo o que aconteceu nos últimos 90 dias. Só a equipe vinculada e você veem. O atleta não vê. Sem tipo ou termos do Eneagrama.'),
      txt, h('div', { class: 'acoes' }, enviar)),
    h('div', { class: 'card' }, itens.length ? itens.map(item) : vazio('Nada por aqui ainda. O primeiro recado abre a conversa da equipe.')));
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
          h('button', { class: 'leve mini', onclick: async () => { if (!confirm('Apagar este item da história?')) return; await q(sb.from('historia_marcos').delete().eq('id', m.id)); secaoHistoria(a, corpo, admin); } }, 'Apagar'))),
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
      if (!liberaTextoEquipe(v.titulo, v.descricao, v.importancia)) return;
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
        if (!liberaTextoEquipe(v.resumo, v.importancia)) return;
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
function graficoLinhas(semanas, series, { min = 1, max = 5, passos = [1, 2, 3, 4, 5], titulo }) {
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
// Linha da temporada (manual de marca), em ziguezague vertical: lê bem no celular e no computador.
// Traço = prova do ciclo (marco M01, M02…), losango dourado = prova-alvo (A), círculo vermelho = hoje.
function linhaTemporada(provas) {
  const limite = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
  const lista = provas.filter((p) => p.data && p.data >= limite).sort((x, y) => (x.data < y.data ? -1 : 1));
  if (!lista.length) return null;
  const hj = hoje(), diasAte = (d) => Math.round((new Date(d + 'T12:00:00') - new Date(hj + 'T12:00:00')) / 864e5);
  let n = 0;
  const itens = lista.map((p) => ({ tipo: 'prova', p, marco: funcaoDe(p) === 'alvo' ? 'PROVA-ALVO' : `M${String(++n).padStart(2, '0')}` }));
  const pos = itens.findIndex((it) => it.p.data >= hj);
  itens.splice(pos < 0 ? itens.length : pos, 0, { tipo: 'hoje' });
  const quando = (d) => { const x = diasAte(d); return x === 0 ? 'hoje' : x > 0 ? (x < 14 ? `em ${x} dias` : `em ${Math.round(x / 7)} semanas`) : (x > -14 ? `há ${-x} dias` : `há ${Math.round(-x / 7)} semanas`); };
  return h('div', { class: 'temporada' }, itens.map((it) => {
    if (it.tipo === 'hoje') return h('div', { class: 't-item t-hoje' }, h('span', { class: 't-mk mk-hoje' }), h('div', { class: 't-card' }, h('strong', null, 'Hoje'), h('span', { class: 'mudo' }, ' · ' + fmtData(hj))));
    const p = it.p, alvo = funcaoDe(p) === 'alvo', passou = p.data < hj;
    return h('div', { class: 't-item' + (alvo ? ' alvo' : '') + (passou ? ' passou' : '') },
      h('span', { class: 't-mk ' + (alvo ? 'mk-alvo' : 'mk-marco') }),
      h('div', { class: 't-card' },
        h('div', { class: 't-rotulo' }, it.marco, funcaoDe(p) && !alvo ? ` · ${FUNCOES[funcaoDe(p)]}` : ''),
        h('strong', null, p.nome),
        h('div', { class: 'mudo' }, [fmtData(p.data), quando(p.data), p.distancia_km && `${String(p.distancia_km).replace('.', ',')} km`, p.altimetria_m && `${p.altimetria_m} m D+`].filter(Boolean).join(' · ')),
        passou && h('div', { style: 'font-size:.85rem;margin-top:.2rem' }, p.resultado ? 'Resultado: ' + p.resultado : h('span', { class: 'mudo' }, 'Resultado não registrado'))));
  }));
}
async function secaoEvolucao(a, corpo, quem) {
  const N = 12, semanas = semanasRecentes(N), desde = semanas[0];
  const [chks, sess, provas] = await Promise.all([
    q(sb.from('checkins').select('data,sono,energia,motivacao,dor').eq('atleta_id', a.id).gte('data', desde)),
    q(sb.from('sessoes_treino').select('data,feito').eq('atleta_id', a.id).gte('data', desde).lte('data', hoje())).then((l) => l.filter((r) => r.data < hoje() || r.feito != null)),
    q(sb.from('provas').select('nome,data,prioridade,funcao,resultado,distancia_km,altimetria_m').eq('atleta_id', a.id)),
  ]);
  const porSemana = (lista) => semanas.map((s) => lista.filter((r) => segunda(r.data) === s));
  const media = (arr, k) => { const v = arr.map((r) => r[k]).filter((n) => n != null); return v.length ? Math.round((v.reduce((x, y) => x + y, 0) / v.length) * 10) / 10 : null; };
  const cs = porSemana(chks), ss = porSemana(sess);
  const dorMax = cs.map((w) => (w.some((r) => r.dor != null) ? Math.max(...w.map((r) => r.dor ?? 0)) : null));
  const ader = ss.map((w) => (w.length ? (w.filter((r) => r.feito === true).length / w.length) * 100 : null));
  const semanasComCheckin = cs.filter((w) => w.length).length;
  const ultimas4 = (arr) => arr.slice(-4).filter((v) => v != null);
  const med4 = (arr) => { const v = ultimas4(arr); return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null; };
  const proxima = provas.filter((p) => p.data >= hoje()).sort((x, y) => (x.data < y.data ? -1 : 1))[0];
  const diasProva = proxima ? Math.round((new Date(proxima.data + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5) : null;
  const tile = (pilar, titulo, valor, sub) => h('div', { class: 'card tile-pilar' }, h('div', { class: 'linha' }, iconePilar(pilar, 20), h('span', { class: 'mudo' }, titulo)), h('div', { class: 'num' }, valor ?? '—'), sub && h('div', { class: 'mudo', style: 'font-size:.8rem' }, sub));
  const semDados = !chks.length && !sess.length;
  const tabela = h('details', { class: 'tabela-dados' }, h('summary', null, 'Ver os números em tabela'),
    h('table', { class: 'tabela' }, h('thead', null, h('tr', null, ['Semana', 'Sono', 'Energia', 'Motivação', 'Dor (máx.)', 'Treinos feitos'].map((t) => h('th', null, t)))),
      h('tbody', null, semanas.map((s, i) => h('tr', null, h('td', null, ddmm(s)), h('td', null, media(cs[i], 'sono') ?? '—'), h('td', null, media(cs[i], 'energia') ?? '—'), h('td', null, media(cs[i], 'motivacao') ?? '—'), h('td', null, dorMax[i] ?? '—'), h('td', null, ss[i].length ? `${ss[i].filter((r) => r.feito === true).length}/${ss[i].length}` : '—'))))));
  poe(limpa(corpo),
    h('div', { class: 'card' }, h('h2', null, quem === 'atleta' ? 'Minha evolução' : 'Evolução do atleta'),
      h('p', { class: 'mudo' }, 'Últimas 12 semanas. Os números vêm dos check-ins e da planilha de treino. Passe o dedo ou o mouse sobre um ponto para ver o valor.')),
    h('div', { class: 'grade numeros' },
      tile('direcao', 'Próxima prova', diasProva != null ? `${diasProva} dias` : null, proxima ? proxima.nome : 'Nenhuma no calendário'),
      tile('corpo', 'Treinos feitos (4 sem.)', med4(ader) != null ? `${med4(ader)}%` : null, 'do que estava na planilha'),
      tile('mente', 'Motivação (4 sem.)', media(cs.slice(-4).flat(), 'motivacao') != null ? String(media(cs.slice(-4).flat(), 'motivacao')).replace('.', ',') : null, 'média de 1 a 5'),
      tile('conexao', 'Constância', `${semanasComCheckin}/${N}`, 'semanas com check-in')),
    linhaTemporada(provas) && h('div', { class: 'card' }, h('h3', null, iconePilar('direcao', 18), ' Linha da temporada'),
      h('p', { class: 'mudo', style: 'font-size:.8rem' }, 'Traço: prova do ciclo (marco). Losango dourado: prova-alvo. Círculo vermelho: hoje. Mostra as provas dos últimos 60 dias em diante.'), linhaTemporada(provas)),
    semDados ? h('div', { class: 'card' }, vazio(quem === 'atleta' ? 'Os gráficos aparecem a partir dos seus primeiros check-ins e treinos registrados.' : 'Ainda sem check-ins ou treinos registrados nas últimas 12 semanas.')) : [
      h('div', { class: 'card' }, h('h3', null, iconePilar('mente', 18), ' Sono, energia e motivação'), h('p', { class: 'mudo', style: 'font-size:.85rem' }, 'Média semanal dos check-ins, de 1 a 5.'),
        graficoLinhas(semanas, [
          { nome: 'Sono', cor: '#1F8250', valores: cs.map((w) => media(w, 'sono')) },
          { nome: 'Energia', cor: '#C08A12', traco: '6 4', valores: cs.map((w) => media(w, 'energia')) },
          { nome: 'Motivação', cor: '#A81218', traco: '2 4', valores: cs.map((w) => media(w, 'motivacao')) },
        ], { titulo: 'Sono, energia e motivação por semana' }),
        h('div', { class: 'legenda' }, [['#1F8250', 'Sono', ''], ['#C08A12', 'Energia', '6 4'], ['#A81218', 'Motivação', '2 4']].map(([c, n, t]) => h('span', null, (() => { const sv = svgEl('svg', { width: 26, height: 10 }); sv.append(svgEl('line', { x1: 1, x2: 25, y1: 5, y2: 5, stroke: c, 'stroke-width': 2, 'stroke-dasharray': t || null })); return sv; })(), ' ', n)))),
      h('div', { class: 'card' }, h('h3', null, iconePilar('corpo', 18), ' Dor'), h('p', { class: 'mudo', style: 'font-size:.85rem' }, 'Maior dor informada em cada semana, de 0 a 10. Acima de 5 pede atenção da equipe.'),
        graficoBarras(semanas, dorMax, { max: 10, cor: '#8B5E3C', limite: 5, rotuloLimite: 'atenção', titulo: 'Dor máxima por semana', nome: 'Dor máxima' })),
      h('div', { class: 'card' }, h('h3', null, iconePilar('corpo', 18), ' Treinos feitos'), h('p', { class: 'mudo', style: 'font-size:.85rem' }, 'Percentual das sessões da planilha marcadas como feitas em cada semana.'),
        ader.some((v) => v != null) ? graficoBarras(semanas, ader, { max: 100, cor: '#2C7351', sufixo: '%', titulo: 'Treinos feitos por semana', nome: 'Treinos feitos' }) : vazio('Ainda sem planilha com sessões marcadas.')),
      h('div', { class: 'card' }, tabela),
    ]);
}

// ---- Visão geral da evolução de todos os atletas (admin): um olhar por pilar e os sinais de falha.
function miniLinha(vals, cor = '#1F8250', min = 1, max = 5) {
  const W = 84, H = 26, pts = vals.map((v, i) => (v == null ? null : [4 + (i * (W - 8)) / Math.max(1, vals.length - 1), H - 4 - ((v - min) / (max - min)) * (H - 8)]));
  const g = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'mini', role: 'img', 'aria-label': 'Tendência de bem-estar' });
  let d = ''; pts.forEach((p, i) => { if (!p) return; d += (d && pts[i - 1] ? ' L' : ' M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); });
  if (d) g.append(svgEl('path', { d, fill: 'none', stroke: cor, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  const ult = [...pts].reverse().find(Boolean); if (ult) g.append(svgEl('circle', { cx: ult[0], cy: ult[1], r: 3, fill: cor }));
  return g;
}
async function dadosEvolucao(ativos) {
  if (!ativos.length) return [];
  const ids = ativos.map((a) => a.id), semanas = semanasRecentes(8), desde = semanas[0], d30 = new Date(Date.now() - 30 * 864e5).toISOString();
  const [chks, sess, provas, rels, recs] = await Promise.all([
    q(sb.from('checkins').select('atleta_id,data,sono,energia,motivacao,dor').in('atleta_id', ids).gte('data', desde)),
    q(sb.from('sessoes_treino').select('atleta_id,data,feito').in('atleta_id', ids).gte('data', desde).lte('data', hoje())),
    q(sb.from('provas').select('atleta_id,nome,data,prioridade,funcao').in('atleta_id', ids).gte('data', hoje())),
    q(sb.from('relatorios').select('atleta_id,area,alertas,criado_em').in('atleta_id', ids).gte('criado_em', d30)),
    q(sb.from('checkins').select('atleta_id,data').in('atleta_id', ids).order('data', { ascending: false }).limit(500)),
  ]);
  return ativos.map((a) => {
    const c = chks.filter((r) => r.atleta_id === a.id), ss = sess.filter((r) => r.atleta_id === a.id && (r.data < hoje() || r.feito != null));
    const bem = semanas.map((w) => { const v = c.filter((r) => segunda(r.data) === w).flatMap((r) => [r.sono, r.energia, r.motivacao]).filter((n) => n != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; });
    const d14 = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10), d28 = new Date(Date.now() - 28 * 864e5).toISOString().slice(0, 10);
    const dorMax = Math.max(-1, ...c.filter((r) => r.data >= d14 && r.dor != null).map((r) => r.dor));
    const s28 = ss.filter((r) => r.data >= d28), ader = s28.length ? Math.round((s28.filter((r) => r.feito === true).length / s28.length) * 100) : null;
    const ultimo = recs.find((r) => r.atleta_id === a.id)?.data, diasSem = ultimo ? Math.round((new Date(hoje() + 'T12:00:00') - new Date(ultimo + 'T12:00:00')) / 864e5) : null;
    const prox = provas.filter((p) => p.atleta_id === a.id).sort((x, y) => (x.data < y.data ? -1 : 1))[0];
    const r30 = rels.filter((r) => r.atleta_id === a.id), alertas = r30.filter((r) => r.alertas).length;
    const motiv = c.filter((r) => r.motivacao != null).sort((x, y) => (x.data < y.data ? -1 : 1)).map((r) => r.motivacao);
    const caindo = motiv.length >= 4 && (motiv.slice(-2).reduce((x, y) => x + y, 0) / 2) <= (motiv.slice(0, 2).reduce((x, y) => x + y, 0) / 2) - 1;
    const sinais = [];
    if (diasSem == null) sinais.push(['alerta', 'nunca fez check-in']); else if (diasSem >= 8) sinais.push(['alerta', `sem check-in há ${diasSem} dias`]);
    if (dorMax >= 5) sinais.push(['critico', `dor ${dorMax} (14 dias)`]);
    if (ader != null && ader < 60) sinais.push(['alerta', `treinos feitos ${ader}%`]);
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
  return h('div', { class: 'card' }, h('div', { class: 'linha entre' }, h('h2', null, 'Como estão os atletas'), h('a', { href: '#/evolucao', class: 'mudo' }, 'Ver tudo →')),
    h('p', { class: 'mudo', style: 'font-size:.85rem' }, 'Quem tem sinal de atenção aparece primeiro. Toque no atleta para abrir os gráficos completos.'),
    h('table', { class: 'tabela' }, h('thead', null, h('tr', null, CABECALHO_EVOLUCAO.map((t) => h('th', null, t)))), h('tbody', null, dados.slice(0, 8).map(linhaEvolucao))));
}
async function telaEvolucaoGeral() {
  poe(limpa($app), h('p', { class: 'carregando' }, 'Carregando evolução…'));
  const atletas = await q(sb.from('atletas').select('id,nome,status').eq('status', 'ativo').order('nome'));
  const dados = await dadosEvolucao(atletas);
  const comSinal = dados.filter((x) => x.sinais.some((s) => s[0] !== 'info'));
  const media = (arr) => (arr.length ? Math.round(arr.reduce((x, y) => x + y, 0) / arr.length) : null);
  const aderMedia = media(dados.map((x) => x.ader).filter((v) => v != null));
  const cartaoPilar = (p, titulo, valor, sub) => h('div', { class: 'card tile-pilar' }, h('div', { class: 'linha' }, iconePilar(p, 20), h('span', { class: 'mudo' }, titulo)), h('div', { class: 'num' }, valor ?? '—'), sub && h('div', { class: 'mudo', style: 'font-size:.8rem' }, sub));
  dados.sort((x, y) => y.sinais.filter((s) => s[0] !== 'info').length - x.sinais.filter((s) => s[0] !== 'info').length || x.a.nome.localeCompare(y.a.nome));
  poe(limpa($app), h('h1', null, 'Evolução dos atletas'),
    h('p', { class: 'mudo' }, 'Um olhar por pilar e os sinais de falha de cada atleta ativo. Os números vêm dos check-ins, da planilha de treino, das provas e dos relatórios da equipe.'),
    h('div', { class: 'grade numeros' },
      cartaoPilar('conexao', 'Atletas com sinal de atenção', `${comSinal.length}/${dados.length}`, 'pedem uma conversa'),
      cartaoPilar('corpo', 'Treinos feitos (média, 4 sem.)', aderMedia != null ? `${aderMedia}%` : null, 'do que estava nas planilhas'),
      cartaoPilar('corpo', 'Com dor ≥ 5 (14 dias)', String(dados.filter((x) => x.dorMax >= 5).length), 'atletas'),
      cartaoPilar('direcao', 'Prova nos próximos 30 dias', String(dados.filter((x) => x.prox && (new Date(x.prox.data + 'T12:00:00') - Date.now()) / 864e5 <= 30).length), 'atletas')),
    h('div', { class: 'card' }, dados.length ? h('table', { class: 'tabela' }, h('thead', null, h('tr', null, CABECALHO_EVOLUCAO.map((t) => h('th', null, t)))), h('tbody', null, dados.map(linhaEvolucao))) : vazio('Nenhum atleta ativo.')),
    h('div', { class: 'card' }, h('h3', null, 'Como ler os sinais'), h('ul', { class: 'mudo', style: 'font-size:.88rem;margin:.3rem 0 0 1rem;padding:0' },
      h('li', null, 'Vermelho: dor 5 ou mais nos últimos 14 dias, ou relatório da equipe com alerta.'),
      h('li', null, 'Amarelo: 8 dias ou mais sem check-in, menos de 60% dos treinos feitos em 4 semanas, ou motivação caindo nos últimos check-ins.'),
      h('li', null, 'Azul: prova-alvo em até 3 semanas.'),
      h('li', null, 'Verde ("no eixo"): nenhum sinal.'))));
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

async function adminBriefings(a, corpo) {
  const [lista, dir] = await Promise.all([q(sb.from('briefings').select('*').eq('atleta_id', a.id)), q(sb.rpc('direitos', { p_atleta: a.id }))]);
  const areasB = AREAS_EQUIPE;
  const pe = await q(sb.from('perfil_equipe').select('*').eq('atleta_id', a.id).maybeSingle());
  poe(limpa(corpo), await slotPdf(a, 'ficha_tecnica'), h('div', { class: 'card' }, h('h2', null, 'Perfil para a equipe'),
    h('p', { class: 'mudo' }, 'A leitura comportamental compartilhada com todos os profissionais vinculados (a Ficha Técnica). O atleta e os parceiros externos não veem. Sem termos do Eneagrama.'),
    formulario([
      { k: 'foco_predominante', label: 'Foco predominante' },
      { k: 'estagio_consciencia', label: 'Estágio de consciência dos padrões' },
      { k: 'pacote_recomendado', label: 'Pacote recomendado' },
      { k: 'contexto', label: 'Contexto e histórico', tipo: 'textarea', linhas: 6 },
      { k: 'perfil_comportamental', label: 'Perfil comportamental', tipo: 'textarea', linhas: 8 },
      { k: 'pontos_atencao', label: 'Pontos de atenção para o acompanhamento', tipo: 'textarea', linhas: 5 },
      { k: 'proximos_passos', label: 'Próximos passos no acompanhamento', tipo: 'textarea', linhas: 4 },
      { k: 'instrucao_circulos', label: 'Instrução para os Círculos de Performance', tipo: 'textarea', linhas: 3, ajuda: 'Quem conduz o coletivo vê isto ao lado do nome do atleta na lista de inscritos.' },
    ], pe || {}, async (v) => {
      if (!liberaTextoEquipe(...Object.values(v).filter((x) => typeof x === 'string'))) return;
      await q(sb.from('perfil_equipe').upsert({ atleta_id: a.id, ...v }, { onConflict: 'atleta_id' })); toast('Perfil para a equipe salvo.');
    }, 'Salvar perfil para a equipe')),
    h('h2', { style: 'margin-top:1.4rem' }, 'Instruções específicas por profissional'),
    h('p', { class: 'mudo' }, 'Direcionamento que cada profissional vê antes de atender. Escreva a conduta (o que fazer e como lidar com o atleta), sem tipo, número ou termos do Eneagrama. O atleta não vê esta aba. Parceiros externos recebem o resumo na aba Equipe.'));
  for (const area of areasB) {
    const b = lista.find((x) => x.area === area);
    const contratado = (dir || []).includes(area);
    poe(corpo, h('div', { class: 'card' }, h('div', { class: 'linha entre' }, h('div', { class: 'linha' }, chipArea(area), !contratado && h('span', { class: 'chip' }, 'serviço ainda não contratado')), b && h('span', { class: 'mudo' }, `Atualizado em ${fmtDataHora(b.atualizado_em)}`)),
      formulario([{ k: 'conteudo', label: 'Briefing', tipo: 'textarea', linhas: 6, ph: 'Ex.: Treinos de alta exigência rendem mais em grupo. Explique o porquê de cada ajuste; ordem sem motivo gera resistência.' }],
        b || {}, async (v) => {
          if (!liberaTextoEquipe(v.conteudo)) return;
          await q(sb.from('briefings').upsert({ atleta_id: a.id, area, conteudo: v.conteudo || '' }, { onConflict: 'atleta_id,area' }));
          toast('Briefing salvo.');
        }, 'Salvar briefing')));
  }
}

async function adminDiagnostico(a, corpo) {
  const [d, pa] = await Promise.all([q(sb.from('diagnosticos').select('*').eq('atleta_id', a.id).maybeSingle()), q(sb.from('perfil_atleta').select('*').eq('atleta_id', a.id).maybeSingle())]);
  const paraAtleta = h('div', { class: 'card' }, h('h2', null, 'Para o atleta (aparece no app dele)'),
    h('p', { class: 'mudo' }, 'A Ficha rápida aparece em Meu perfil; as perguntas aparecem em Provas. Só descrição do comportamento, nunca o tipo.'),
    formulario([
      { k: 'motivacao', label: 'Motivação central', tipo: 'textarea', linhas: 2 },
      { k: 'tendencia_pressao', label: 'Tendência automática sob pressão', tipo: 'textarea', linhas: 2 },
      { k: 'recurso', label: 'Recurso mais elevado', tipo: 'textarea', linhas: 2 },
      { k: 'padrao_atencao', label: 'Padrão de atenção', tipo: 'textarea', linhas: 2 },
      { k: 'reacao_sobrecarga', label: 'Como tende a reagir sob sobrecarga', tipo: 'textarea', linhas: 2 },
      { k: 'sinal_abertura', label: 'Sinal de que está se abrindo', tipo: 'textarea', linhas: 2 },
      { k: 'perguntas_pre', label: 'Perguntas de autorreflexão antes da prova (uma por linha)', tipo: 'textarea', linhas: 4 },
      { k: 'perguntas_pos', label: 'Perguntas de autorreflexão depois da prova (uma por linha)', tipo: 'textarea', linhas: 4 },
    ], pa || {}, async (v) => {
      if (!liberaTextoAtleta(...Object.values(v).filter((x) => typeof x === 'string'))) return;
      await q(sb.from('perfil_atleta').upsert({ atleta_id: a.id, ...v }, { onConflict: 'atleta_id' })); toast('Parte do atleta salva.');
    }, 'Salvar parte do atleta'));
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
  poe(corpo, slotDiag, paraAtleta);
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
  poe(limpa($app), 
    h('h1', null, 'Equipe e acessos'),
    h('p', { class: 'mudo' }, 'Cada pessoa tem um papel (o que pode acessar) e as áreas que atende (o que faz). Os dois se somam: a admin também responde pelas suas áreas, e um profissional pode atender mais de uma.'),
    h('div', { class: 'card' }, h('h2', null, 'Convidar profissional ou parceiro'),
      h('p', { class: 'mudo' }, 'Cadastre o e-mail antes. Quando a pessoa entrar pela primeira vez com esse e-mail, o acesso já vem configurado. Atletas não passam por aqui: o cadastro deles fica em Atletas.'),
      formConvite),
    convites.some((c) => !c.usado_em) && h('div', { class: 'card rolar' }, h('h3', null, 'Convites aguardando primeiro acesso'),
      h('table', { class: 'tabela' }, h('tbody', null, convites.filter((c) => !c.usado_em).map((c) => h('tr', null,
        h('td', null, c.nome), h('td', null, c.email), h('td', null, areasDe(c).length ? areasDe(c).map(chipArea) : c.papel), h('td', null, c.organizacao || ''),
        h('td', null, h('div', { class: 'linha' },
          h('button', { class: 'leve mini', onclick: async () => { await q(sb.from('convites').delete().eq('email', c.email)); adminEquipe(); } }, 'Cancelar')))))))),
    h('div', { class: 'card rolar' }, h('h2', null, 'Pessoas com login'),
      h('table', { class: 'tabela' },
        h('thead', null, h('tr', null, ['Nome', 'E-mail', 'Papel', 'Áreas que atende', 'Organização', 'Ativo', ''].map((t) => h('th', null, t)))),
        h('tbody', null, perfis.map((p) => {
          const nome = h('input', { value: p.nome || '', style: 'min-width:9rem' });
          const papel = h('select', { style: 'min-width:9.5rem' }, papeis.map(([v, l]) => h('option', { value: v }, l))); papel.value = p.papel;
          const area = seletorAreas(areasDe(p));
          const org = h('input', { value: p.organizacao || '' });
          const ativo = h('input', { type: 'checkbox', checked: p.ativo });
          const eu = p.id === S.perfil.id;
          return h('tr', null, h('td', null, nome), h('td', { class: 'mudo' }, p.email), h('td', null, papel), h('td', null, ['atleta', 'pendente'].includes(p.papel) ? h('span', { class: 'mudo' }, '—') : area), h('td', null, org), h('td', null, ativo),
            h('td', null, h('button', { class: 'mini', onclick: async () => {
              if (eu && (papel.value !== 'admin' || !ativo.checked)) return toast('Você não pode tirar o seu próprio acesso de admin.', true);
              if (papel.value === 'atleta' && p.papel !== 'atleta') return toast('Para virar atleta, cadastre em Atletas com este e-mail.', true);
              const erro = validaAreas(papel.value, area.valor()); if (erro) return toast(erro, true);
              await q(sb.from('perfis').update({ nome: nome.value.trim(), papel: papel.value, areas: area.valor(), organizacao: org.value.trim() || null, ativo: ativo.checked }).eq('id', p.id));
              toast('Atualizado.');
              if (eu) { S.perfil = null; render(); }
            } }, 'Salvar')));
        })))));
}

// =====================================================================
// SEÇÕES COMPARTILHADAS
// =====================================================================
// ---- Eneagrama: o atleta nunca vê tipo, asa ou subtipo. Só a descrição comportamental.
// Antes de salvar um texto que o atleta vai ler, procura menções técnicas e pede confirmação.
const RX_ENEAGRAMA = /\beneagrama\b|\beneatipo|\btipo\s*[1-9]\b|\b[1-9]\s*w\s*[1-9]\b|\basa\s*[1-9]\b|\bsubtipo\b|\bsexual\s*[1-9]|\bsocial\s*[1-9]|\bconservação\s*[1-9]|\bautopreserva|\b(SX|SO|SP|AU)\s*[1-9]\b|\b[1-9]\s*(SX|SO|SP)\b|\bcontratipo/i;
function liberaTexto(quem, ...textos) {
  const achado = textos.filter(Boolean).join('\n').match(RX_ENEAGRAMA);
  if (!achado) return true;
  return confirm(`Este texto vai aparecer para ${quem} e cita "${achado[0]}".\n\nO perfil exato do Eneagrama (tipo, asa, subtipo) fica só com você. Para atleta e profissionais, só a descrição do comportamento.\n\nOK = salvar assim mesmo. Cancelar = voltar e ajustar.`);
}
const liberaTextoAtleta = (...t) => liberaTexto('o atleta', ...t);
const liberaTextoEquipe = (...t) => liberaTexto('a equipe', ...t);

async function secaoPlanos(a, corpo, admin) {
  const planos = await q(sb.from('planos').select('*').eq('atleta_id', a.id).order('periodo_inicio', { ascending: false, nullsFirst: false }));
  const marcos = planos.length ? await q(sb.from('planos_marcos').select('plano_id,chave,feito_em').in('plano_id', planos.map((p) => p.id))) : [];
  const podeMarcar = admin || S.perfil.papel === 'atleta';
  limpa(corpo);
  if (planos.length) poe(corpo, botaoImprimir(a, 'Planejamento'));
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
        if (v.visivel_atleta && !liberaTextoAtleta(v.titulo, v.conteudo)) return;
        await q(sb.from('planos').insert({ atleta_id: a.id, ...v })); toast('Planejamento criado.'); secaoPlanos(a, corpo, admin);
      }, 'Criar'));
    poe(corpo, h('div', { class: 'acoes', style: 'margin:0 0 1rem' }, h('button', { onclick: () => (novo.style.display = 'block') }, '+ Novo planejamento')), novo);
  }
  if (!planos.length) poe(corpo, vazio(admin ? 'Nenhum planejamento ainda.' : 'O planejamento ainda está sendo preparado.'));
  for (const p of planos) {
    const card = h('div', { class: 'card' });
    const ver = () => poe(limpa(card), 
      h('div', { class: 'linha entre' }, h('h2', { style: 'margin:0' }, p.titulo),
        h('div', { class: 'linha' }, h('span', { class: 'mudo' }, `${fmtData(p.periodo_inicio)} a ${fmtData(p.periodo_fim)}`),
          admin && !p.visivel_atleta && h('span', { class: 'chip' }, 'rascunho'),
          admin && h('button', { class: 'leve mini', onclick: editar }, 'Editar'))),
      planoLegivel(p, marcos.filter((m) => m.plano_id === p.id), podeMarcar),
      h('div', { class: 'mudo', style: 'margin-top:.5rem;font-size:.8rem' }, `Atualizado em ${fmtDataHora(p.atualizado_em)}`));
    const editar = () => poe(limpa(card), formulario(camposPlano, p, async (v) => {
      if (v.visivel_atleta && !liberaTextoAtleta(v.titulo, v.conteudo)) return;
      await q(sb.from('planos').update(v).eq('id', p.id)); Object.assign(p, v); toast('Salvo.'); ver();
    }, 'Salvar', h('span', null,
      h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar'), ' ',
      h('button', { type: 'button', class: 'perigo', onclick: async () => { if (!confirm('Apagar este planejamento?')) return; await q(sb.from('planos').delete().eq('id', p.id)); secaoPlanos(a, corpo, admin); } }, 'Apagar'))));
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
  if (provas.length) poe(corpo, botaoImprimir(a, "Provas e estratégia"));
  if (S.perfil.papel === 'atleta') {
    const pa = await q(sb.from('perfil_atleta').select('perguntas_pre,perguntas_pos').eq('atleta_id', a.id).maybeSingle());
    const lista = (t) => (t || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const pre = lista(pa?.perguntas_pre), pos = lista(pa?.perguntas_pos);
    if (pre.length || pos.length) poe(corpo, h('div', { class: 'card briefing-box' }, h('h2', { style: 'margin-top:0' }, 'Perguntas para cada prova'),
      h('div', { class: 'grade' },
        pre.length && h('div', null, h('strong', null, 'Antes da prova'), h('ul', null, pre.map((x) => h('li', null, x)))),
        pos.length && h('div', null, h('strong', null, 'Depois da prova'), h('ul', null, pos.map((x) => h('li', null, x)))))));
  }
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
    poe(corpo, h('div', { class: 'card' }, h('h2', null, 'Adicionar prova'),
      h('p', { class: 'mudo' }, 'Ao digitar, escolha uma prova já cadastrada para outros atletas: assim o Calendário agrupa todo mundo que vai na mesma prova.'),
      h('datalist', { id: 'provas-conhecidas' }, conhecidas.map((p) => h('option', { value: p.nome }))), fp));
  }
  poe(corpo, area);
  if (!provas.length) return poe(area, vazio('Nenhuma prova no calendário.'));
  for (const p of provas) {
    const card = h('div', { class: 'card' });
    const ver = () => poe(limpa(card), h('div', { class: 'linha entre' },
      h('div', null, h('div', { class: 'linha' }, chipFuncao(p), h('strong', null, p.nome)),
        h('div', { class: 'mudo' }, [fmtData(p.data), p.local, p.distancia_km && `${p.distancia_km} km`, p.altimetria_m && `${p.altimetria_m} m D+`].filter(Boolean).join(' · '))),
      admin && h('button', { class: 'leve mini', onclick: editar }, 'Editar')),
      p.meta && h('p', { class: 'pre', style: 'margin:.5rem 0 0' }, h('strong', null, 'Meta: '), p.meta),
      p.estrategia && h('div', { class: 'briefing-box pre', style: 'margin-top:.5rem' }, h('strong', null, 'Estratégia de prova'), '\n', p.estrategia),
      p.resultado && h('p', { class: 'pre', style: 'margin:.25rem 0 0' }, h('strong', null, 'Resultado: '), p.resultado));
    const editar = () => poe(limpa(card), formulario(campos, p, async (v) => { if (!(await confirmaMacro(a.id, v, p.id))) return; await q(sb.from('provas').update(v).eq('id', p.id)); Object.assign(p, v); ver(); }, 'Salvar',
      h('span', null, h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar'), ' ',
        h('button', { type: 'button', class: 'perigo', onclick: async () => { if (!confirm('Apagar prova?')) return; await q(sb.from('provas').delete().eq('id', p.id)); secaoProvas(a, corpo, admin); } }, 'Apagar'))));
    ver();
    poe(area, card);
  }
}

function cartaoRelatorio(r, { admin, aoMudar }) {
  const campos = CAMPOS_RELATORIO[r.area] || [];
  return h('div', { class: 'card' },
    h('div', { class: 'linha entre' },
      h('div', { class: 'linha' }, chipArea(r.area), h('strong', null, fmtData(r.data_atendimento)), h('span', { class: 'mudo' }, r.autor_nome || ''),
        admin && !r.lido_admin_em && h('span', { class: 'chip novo' }, 'novo')),
      h('div', { class: 'linha' },
        (admin || r.autor_id === S.perfil.id) && h('span', { class: 'mudo', style: 'font-size:.8rem' },
          [r.compartilhar_equipe ? 'equipe vê' : 'privado', r.visivel_atleta ? 'atleta vê' : 'atleta não vê'].join(' · ')),
        admin && !r.lido_admin_em && h('button', { class: 'sec mini', onclick: async () => { await q(sb.from('relatorios').update({ lido_admin_em: new Date().toISOString() }).eq('id', r.id)); aoMudar(); } }, 'Marcar como lido'),
        admin && h('button', { class: 'leve mini', onclick: async () => { if (!confirm('Apagar relatório?')) return; await q(sb.from('relatorios').delete().eq('id', r.id)); aoMudar(); } }, 'Apagar'))),
    r.resumo && h('p', { class: 'pre', style: 'margin:.6rem 0' }, r.resumo),
    campos.filter(([k]) => r.campos?.[k]).map(([k, l]) => h('div', { style: 'margin-top:.4rem' }, h('div', { class: 'mudo', style: 'font-size:.8rem;font-weight:600' }, l), h('div', { class: 'pre' }, r.campos[k]))),
    r.alertas && h('div', { class: 'alerta-box' }, h('strong', null, 'Alerta para a equipe: '), r.alertas));
}

async function secaoRelatorios(a, corpo, { podeEscrever, areas, admin = S.perfil.papel === 'admin', soVisiveis = false }) {
  let qr = sb.from('relatorios').select('*').eq('atleta_id', a.id).order('data_atendimento', { ascending: false }).order('criado_em', { ascending: false });
  const lista = await q(qr);
  limpa(corpo);
  if (lista.length) poe(corpo, botaoImprimir(a, 'Relatórios'));
  const recarregar = () => secaoRelatorios(a, corpo, { podeEscrever, areas, admin, soVisiveis });
  if (podeEscrever) {
    const caixa = h('div', { class: 'card' });
    const montar = (area) => {
      poe(limpa(caixa), h('div', { class: 'linha entre' }, h('h2', { style: 'margin:0' }, 'Novo relatório'),
        areas.length > 1 ? (() => { const s = h('select', { style: 'width:auto', onchange: (e) => montar(e.target.value) }, areas.map((x) => h('option', { value: x }, AREAS[x]))); s.value = area; return s; })() : chipArea(area)));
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
        if ((v.visivel_atleta || v.compartilhar_equipe) && !liberaTexto(v.visivel_atleta ? 'o atleta' : 'a equipe', v.resumo, v.alertas, ...Object.values(extra))) return;
        await q(sb.from('relatorios').insert({
          atleta_id: a.id, area, data_atendimento: v.data_atendimento, resumo: v.resumo, campos: extra,
          alertas: v.alertas, compartilhar_equipe: v.compartilhar_equipe, visivel_atleta: v.visivel_atleta,
        }));
        toast('Relatório enviado.');
        recarregar();
      }, 'Enviar relatório'));
    };
    const abrir = h('button', { onclick: () => { abrir.remove(); corpo.prepend(caixa); montar(areas[0]); } }, '+ Novo relatório');
    poe(corpo, h('div', { class: 'acoes', style: 'margin:0 0 1rem' }, abrir));
  }
  if (!lista.length) return poe(corpo, vazio('Nenhum relatório ainda.'));
  for (const r of lista) poe(corpo, cartaoRelatorio(r, { admin, aoMudar: recarregar }));
}

async function secaoDocumentos(a, corpo, { podeEnviar, admin = S.perfil.papel === 'admin' }) {
  const lista = await q(sb.from('documentos').select('*').eq('atleta_id', a.id).order('criado_em', { ascending: false }));
  limpa(corpo);
  const recarregar = () => secaoDocumentos(a, corpo, { podeEnviar, admin });
  const ehAtleta = S.perfil.papel === 'atleta';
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
      if (!ehAtleta && (v.visivel_atleta || v.visivel_equipe) && !liberaTexto(v.visivel_atleta ? 'o atleta' : 'a equipe', v.titulo, file?.name)) return;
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
    f.querySelector('.campos').prepend(h('div', { class: 'cheio' }, h('label', null, 'Arquivo (PDF, imagem, planilha — até 20 MB)'), arquivo));
    poe(corpo, h('div', { class: 'card' }, h('h2', null, ehAtleta ? 'Enviar exame ou documento' : 'Enviar documento'), f));
  }
  if (!lista.length) return poe(corpo, vazio('Nenhum documento.'));
  poe(corpo, h('div', { class: 'card rolar' }, h('table', { class: 'tabela' },
    h('thead', null, h('tr', null, ['Documento', 'Tipo', 'Área', 'Enviado por', 'Data', ''].map((t) => h('th', null, t)))),
    h('tbody', null, lista.map((d) => h('tr', null,
      h('td', null, h('strong', null, d.titulo), !ehAtleta && h('div', { class: 'mudo', style: 'font-size:.78rem' }, [d.visivel_atleta ? 'atleta vê' : 'atleta não vê', d.visivel_equipe ? 'equipe vê' : 'só admin'].join(' · '))),
      h('td', null, TIPOS_DOC[d.tipo] || d.tipo), h('td', null, d.area ? chipArea(d.area) : '—'), h('td', { class: 'mudo' }, d.enviado_por_nome || ''), h('td', { class: 'mudo' }, fmtData(d.criado_em)),
      h('td', null, h('div', { class: 'linha' },
        h('button', { class: 'sec mini', onclick: async () => {
          if (d.link) { const u = seguroHttps(d.link); if (u) window.open(u, '_blank', 'noopener'); return; }
          const { data, error } = await sb.storage.from('documentos').createSignedUrl(d.caminho, 120);
          if (error) return toast(traduzErro(error.message), true);
          window.open(data.signedUrl, '_blank', 'noopener');
        } }, 'Abrir'),
        (admin || d.enviado_por === S.perfil.id) && h('button', { class: 'leve mini', onclick: async () => {
          if (!confirm('Apagar documento?')) return;
          await q(sb.from('documentos').delete().eq('id', d.id));
          if (d.caminho) await sb.storage.from('documentos').remove([d.caminho]);
          recarregar();
        } }, 'Apagar')))))))));
}

async function secaoCheckins(a, corpo, podeEnviar) {
  const lista = await q(sb.from('checkins').select('*').eq('atleta_id', a.id).order('data', { ascending: false }).limit(60));
  limpa(corpo);
  if (podeEnviar) {
    const escala = (nome, min, max, rotulo, dica) => h('div', { class: 'cheio', style: 'margin-bottom:.75rem' }, h('label', null, rotulo), dica && h('div', { class: 'ajuda', style: 'margin:-.15rem 0 .35rem' }, dica),
      h('div', { class: 'escala' }, Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => h('label', null, h('input', { type: 'radio', name: nome, value: n }), h('span', null, n)))));
    const f = h('form', null,
      escala('sono', 1, 5, 'Sono', '1 = péssimo · 5 = excelente'),
      escala('energia', 1, 5, 'Energia', '1 = esgotado · 5 = cheio de energia'),
      escala('motivacao', 1, 5, 'Motivação', '1 = zero · 5 = máxima'),
      escala('carga', 1, 10, 'Esforço da semana', '1 = muito leve · 10 = máximo'),
      escala('dor', 0, 10, 'Dor ou desconforto', '0 = nenhuma · 10 = impede de treinar'),
      h('label', null, 'Comentário (opcional)'), h('textarea', { name: 'comentario', rows: 3, placeholder: 'Como foi a semana? Algo mudou na rotina, no corpo, na cabeça?' }),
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
    poe(corpo, h('div', { class: 'card' }, h('h2', null, 'Check-in da semana'), h('p', { class: 'mudo' }, 'Leva 1 minuto. A sua equipe usa isso para ajustar o plano.'), f));
  }
  if (!lista.length) return poe(corpo, vazio('Nenhum check-in ainda.'));
  poe(corpo, h('div', { class: 'card rolar' }, h('table', { class: 'tabela' },
    h('thead', null, h('tr', null, ['Data', 'Sono', 'Energia', 'Motivação', 'Esforço', 'Dor', 'Comentário'].map((t) => h('th', null, t)))),
    h('tbody', null, lista.map((c) => h('tr', null, h('td', null, fmtData(c.data)), h('td', null, c.sono), h('td', null, c.energia), h('td', null, c.motivacao), h('td', null, c.carga),
      h('td', null, (c.dor ?? 0) >= 5 ? h('span', { class: 'chip alerta' }, c.dor) : c.dor), h('td', { class: 'pre' }, c.comentario || '')))))));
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
  if (r0 === 'a' && id) return profAtleta(id, aba || 'visao');
  if (r0 === 'coletivos') return telaColetivos();
  if (r0 === 'ev' && id) return telaEvento(id);
  return profInicio();
}

async function profInicio() {
  const vinculos = await q(sb.from('vinculos').select('area,inicio,atleta_id,atletas(id,nome,modalidade,plano,status)').eq('profissional_id', S.perfil.id).eq('ativo', true));
  poe(limpa($app), h('h1', null, 'Meus atletas'),
    h('p', { class: 'mudo' }, minhasAreas().map((x) => AREAS[x]).join(' · ')),
    vinculos.length ? h('div', { class: 'grade' }, vinculos.filter((v) => v.atletas).map((v) => h('a', { class: 'card', href: `#/a/${v.atleta_id}/visao`, style: 'text-decoration:none;color:inherit;display:block' },
      h('h3', null, v.atletas.nome),
      h('div', { class: 'mudo' }, [MODALIDADES[v.atletas.modalidade], PLANOS[v.atletas.plano]].filter(Boolean).join(' · ') || '—'),
      h('div', { class: 'mudo', style: 'font-size:.8rem;margin-top:.4rem' }, `Na sua equipe desde ${fmtData(v.inicio)}`))))
      : h('div', { class: 'card' }, vazio('Nenhum atleta vinculado a você ainda. A Daiane faz o vínculo pelo painel.')));
}

async function profAtleta(id, aba) {
  const a = await q(sb.from('atletas').select('*').eq('id', id).maybeSingle());
  if (!a) { poe(limpa($app), vazio('Atleta não encontrado ou sem vínculo com você.')); return; }
  const corpo = h('div');
  poe(limpa($app), h('a', { href: '#/', class: 'mudo' }, '← Meus atletas'), h('h1', { style: 'margin-top:.4rem' }, a.nome),
    abas([['visao', 'Visão geral'], ['evolucao', 'Evolução'], ['mural', 'Mural da equipe'], ['historia', 'História no esporte'], ['treino', 'Planilha de treino'], ['relatorios', 'Relatórios'], ['plano', 'Planejamento'], ['provas', 'Provas'], ['avaliacao', 'Avaliação física'], ['documentos', 'Documentos'], ['checkins', 'Check-ins']], aba, `#/a/${id}`), corpo);
  if (aba === 'avaliacao') return secaoAvaliacoes(a, corpo, minhasAreas().some((x) => ['nutri', 'fisio'].includes(x)));
  if (aba === 'mural') return secaoMural(a, corpo);
  if (aba === 'evolucao') return secaoEvolucao(a, corpo, 'equipe');
  if (aba === 'historia') return secaoHistoria(a, corpo, false);
  if (aba === 'treino') return secaoTreino(a, corpo);
  if (aba === 'relatorios') {
    const vs = await q(sb.from('vinculos').select('area').eq('atleta_id', a.id).eq('profissional_id', S.perfil.id).eq('ativo', true));
    const areas = minhasAreas().filter((x) => vs.some((v) => v.area === x));
    return secaoRelatorios(a, corpo, { podeEscrever: areas.length > 0, areas, admin: false });
  }
  if (aba === 'plano') return secaoPlanos(a, corpo, false);
  if (aba === 'provas') return secaoProvas(a, corpo, false);
  if (aba === 'documentos') return secaoDocumentos(a, corpo, { podeEnviar: true, admin: false });
  if (aba === 'checkins') return secaoCheckins(a, corpo, false);
  const [bs, pe] = await Promise.all([
    q(sb.from('briefings').select('*').eq('atleta_id', a.id).in('area', minhasAreas())),
    q(sb.from('perfil_equipe').select('*').eq('atleta_id', a.id).maybeSingle()),
  ]);
  const fichaPdf = await cartaoPdf(a, 'ficha_tecnica', 'A leitura completa da atleta para a equipe, em PDF.');
  const info = (rot, val) => val && h('div', { style: 'margin-bottom:.6rem' }, h('div', { class: 'mudo', style: 'font-size:.8rem;font-weight:600' }, rot), h('div', { class: 'pre' }, val));
  poe(limpa(corpo), fichaPdf,
    h('div', { class: 'card' }, h('h2', null, 'Direcionamento para o seu atendimento'),
      bs.filter((b) => b.conteudo).length ? bs.filter((b) => b.conteudo).map((b) => h('div', { style: 'margin-bottom:.6rem' },
        minhasAreas().length > 1 && chipArea(b.area),
        h('div', { class: 'briefing-box pre' }, b.conteudo),
        h('div', { class: 'mudo', style: 'font-size:.8rem;margin-top:.4rem' }, `Atualizado em ${fmtDataHora(b.atualizado_em)}`)))
        : vazio('A Daiane ainda não publicou o direcionamento para a sua área.')),
    pe && h('div', { class: 'card' }, h('h2', null, 'Perfil do atleta para a equipe'),
      h('div', { class: 'linha', style: 'margin-bottom:.6rem' }, pe.foco_predominante && h('span', { class: 'chip' }, 'Foco: ' + pe.foco_predominante), pe.estagio_consciencia && h('span', { class: 'chip' }, 'Estágio: ' + pe.estagio_consciencia)),
      info('Contexto e histórico', pe.contexto), info('Perfil comportamental', pe.perfil_comportamental),
      pe.pontos_atencao && h('div', { class: 'alerta-box pre' }, h('strong', null, 'Pontos de atenção\n'), pe.pontos_atencao),
      info('Próximos passos', pe.proximos_passos)),
    resumoMarcas(a.marcas, undefined, a.marcas_cadastro),
    h('div', { class: 'grade' },
      h('div', { class: 'card' }, h('h3', null, 'Atleta'),
        info('Modalidade', MODALIDADES[a.modalidade]), info('Categoria CBAT', textoCategoria(a)), info('Tempo de corrida', tempoCorrida(a.inicio_corrida)), info('Plano', PLANOS[a.plano]),
        info('Objetivo', a.objetivo), info('Provas-alvo', a.provas_alvo), info('Histórico', a.historico), info('Como treina hoje', a.treino_atual), info('Saúde', a.saude), info('Rotina', a.rotina)),
      await cartaoEquipe(a)));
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
    poe(limpa($app), h('div', { class: 'card login' }, h('h2', null, 'Cadastro recebido'),
      h('p', null, `Obrigado, ${a.nome.split(' ')[0]}. Agora faltam dois passos antes da sua entrevista de perfil com a Daiane, que é onde o seu planejamento começa.`),
      h('ol', { class: 'passos' },
        h('li', { class: 'feito' }, 'Cadastro'),
        h('li', { class: qok ? 'feito' : 'atual' }, 'Questionários de perfil'),
        h('li', { class: qok ? 'atual' : '' }, 'Agendar a entrevista')),
      h('div', { class: 'acoes', style: 'justify-content:center' }, qok
        ? h('a', { class: 'botao', href: LINK_AGENDA, target: '_blank', rel: 'noopener' }, 'Agendar minha entrevista de perfil')
        : h('a', { class: 'botao', href: '#/eu/questionarios' }, 'Responder os questionários')),
      h('p', { class: 'mudo' }, qok ? 'Depois da entrevista, a Daiane libera o seu acesso completo.' : 'São dois questionários curtos. O agendamento aparece assim que você concluir os dois.'),
      h('p', { class: 'mudo' }, 'Dúvidas: WhatsApp (21) 96591-9904.'),
      h('div', { class: 'acoes', style: 'justify-content:center' }, h('button', { class: 'sec', onclick: () => { S.perfil = null; S.atleta = null; render(); } }, 'Atualizar'))));
    return;
  }
  const [, aba] = rota();
  const atual = aba || 'inicio';
  const corpo = h('div');
  poe(limpa($app), h('h1', null, `Olá, ${a.nome.split(' ')[0]}`),
    abas([['inicio', 'Início'], ['evolucao', 'Minha evolução'], ['perfil', 'Meu perfil'], ['treino', 'Meu treino'], ['plano', 'Meu planejamento'], ['provas', 'Provas'], ['checkin', 'Check-in'], ['coletivos', 'Coletivos'], ['avaliacao', 'Avaliação física'], ['relatorios', 'Relatórios'], ['documentos', 'Documentos']], atual, '#/eu'), corpo);
  if (atual === 'avaliacao') return secaoAvaliacoes(a, corpo, false);
  if (atual === 'evolucao') return secaoEvolucao(a, corpo, 'atleta');
  if (atual === 'treino') return secaoTreino(a, corpo);
  if (atual === 'perfil') return atletaMeuPerfil(a, corpo);
  if (atual === 'coletivos') return atletaColetivos(a, corpo);
  if (atual === 'plano') return secaoPlanos(a, corpo, false);
  if (atual === 'provas') return secaoProvas(a, corpo, false);
  if (atual === 'checkin') return secaoCheckins(a, corpo, true);
  if (atual === 'relatorios') return secaoRelatorios(a, corpo, { podeEscrever: false, areas: [], admin: false });
  if (atual === 'documentos') return secaoDocumentos(a, corpo, { podeEnviar: true, admin: false });
  const [provas, ultimo, planos] = await Promise.all([
    q(sb.from('provas').select('*').eq('atleta_id', a.id).gte('data', hoje()).order('data').limit(3)),
    q(sb.from('checkins').select('data').eq('atleta_id', a.id).order('data', { ascending: false }).limit(1)),
    q(sb.from('planos').select('titulo,periodo_inicio,periodo_fim').eq('atleta_id', a.id).order('periodo_inicio', { ascending: false, nullsFirst: false }).limit(1)),
  ]);
  const dias = ultimo[0] ? Math.floor((Date.now() - new Date(ultimo[0].data + 'T12:00:00')) / 864e5) : null;
  const diag = await cartaoPdf(a, 'diagnostico', 'O seu perfil de performance e as orientações para este ciclo.');
  const qok = await questionariosConcluidos(a);
  poe(limpa(corpo), diag,
    a.entrevista_em && !qok && h('div', { class: 'card briefing-box', style: 'display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap' },
      h('div', null, h('strong', null, 'Questionários de perfil'), h('div', { class: 'mudo' }, 'Faltam os dois questionários de perfil. Eles completam a leitura da sua entrevista.')),
      h('a', { class: 'botao', href: '#/eu/questionarios' }, 'Responder questionários')),
    !a.entrevista_em && h('div', { class: 'card briefing-box', style: 'display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap' },
      h('div', null, h('strong', null, 'Sua entrevista de perfil'), h('div', { class: 'mudo' }, qok ? 'É nela que o seu planejamento começa. Escolha um horário com a Daiane.' : 'Antes de agendar, responda os dois questionários de perfil.')),
      qok ? h('a', { class: 'botao', href: LINK_AGENDA, target: '_blank', rel: 'noopener' }, 'Agendar entrevista') : h('a', { class: 'botao', href: '#/eu/questionarios' }, 'Responder questionários')),
    (dias == null || dias >= 7) && h('div', { class: 'card briefing-box', style: 'display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap' },
      h('span', null, dias == null ? 'Faça o seu primeiro check-in. Leva 1 minuto.' : `Seu último check-in foi há ${dias} dias.`),
      h('a', { class: 'botao', href: '#/eu/checkin' }, 'Fazer check-in')),
    h('div', { class: 'grade' },
      h('div', { class: 'card' }, h('h3', null, 'Planejamento'),
        planos[0] ? [h('strong', null, planos[0].titulo), h('div', { class: 'mudo' }, `${fmtData(planos[0].periodo_inicio)} a ${fmtData(planos[0].periodo_fim)}`), h('div', { style: 'margin-top:.6rem' }, h('a', { href: '#/eu/plano' }, 'Ver planejamento →'))]
          : vazio('Em preparação.')),
      h('div', { class: 'card' }, h('h3', null, 'Próximas provas'),
        provas.length ? provas.map((p) => h('div', { style: 'margin-bottom:.4rem' }, h('strong', null, p.nome), h('div', { class: 'mudo' }, fmtData(p.data)))) : vazio('Nenhuma prova no calendário.')),
      await cartaoEquipe(a)),
    await cartaoServicos(a));
}

function atletaConsentimento(a) {
  const chk = h('input', { type: 'checkbox', id: 'aceite' });
  const bt = h('button', { onclick: async () => {
    if (!chk.checked) return toast('Marque a caixa para continuar.', true);
    bt.disabled = true;
    try {
      const agora = new Date().toISOString();
      await q(sb.from('atletas').update({ consentimento_lgpd_em: agora }).eq('id', a.id));
      a.consentimento_lgpd_em = agora;
      render();
    } finally { bt.disabled = false; }
  } }, 'Continuar');
  poe(limpa($app), h('div', { class: 'card', style: 'max-width:640px;margin:2rem auto' },
    h('h2', null, `Bem-vindo à Aprumo, ${a.nome.split(' ')[0]}`),
    h('p', null, 'Antes de começar, precisamos da sua autorização para usar os seus dados.'),
    h('div', { class: 'briefing-box pre', style: 'margin:1rem 0' }, TEXTO_LGPD),
    h('label', { class: 'check', for: 'aceite' }, chk, 'Li e autorizo o uso dos meus dados nas condições acima.'),
    h('div', { class: 'acoes' }, bt)));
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
      }, 'Adicionar') : h('p', null, 'Nenhum produto cadastrado. ', h('a', { href: '#/produtos' }, 'Cadastrar produtos →'))),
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
    ...Object.keys(DIREITOS).map((d) => ({ k: 'd_' + d, label: DIREITOS[d], tipo: 'check' })),
    { k: 'ativo', label: 'Ativo (aparece para venda)', tipo: 'check', padrao: true },
  ];
  const valores = (p) => ({ ...p, ...Object.fromEntries(Object.keys(DIREITOS).map((d) => ['d_' + d, (p.direitos || []).includes(d)])) });
  const montar = (v) => {
    const out = { nome: v.nome, tipo: v.tipo, preco: v.preco, ordem: v.ordem ?? 0, descricao: v.descricao, ativo: v.ativo, direitos: Object.keys(DIREITOS).filter((d) => v['d_' + d]) };
    return out;
  };
  const novo = h('div', { class: 'card', style: 'display:none' }, h('h2', null, 'Novo produto'),
    formulario(camposProd(), { tipo: 'pacote', ativo: true, d_planejamento: true }, async (v) => {
      const m = montar(v); if (!m.direitos.length) return toast('Marque ao menos um serviço.', true);
      await q(sb.from('produtos').insert(m)); toast('Produto criado.'); adminProdutos();
    }, 'Criar produto'));
  poe(limpa($app),
    h('div', { class: 'linha entre' }, h('h1', null, 'Produtos'), h('button', { onclick: () => (novo.style.display = 'block') }, '+ Novo produto')),
    h('p', { class: 'mudo' }, 'Pacotes (tiers) e avulsos. Cada produto libera serviços. Você altera aqui sem precisar de programador; o que mudar vale para todos os atletas com aquele produto.'),
    novo,
    ['pacote', 'avulso'].map((tipo) => h('div', null, h('h2', { style: 'margin-top:1.2rem' }, tipo === 'pacote' ? 'Pacotes' : 'Avulsos'),
      lista.filter((p) => p.tipo === tipo).map((p) => {
        const card = h('div', { class: 'card' });
        const ver = () => poe(limpa(card), h('div', { class: 'linha entre' },
          h('div', null, h('div', { class: 'linha' }, h('strong', null, p.nome), !p.ativo && h('span', { class: 'chip' }, 'inativo'), p.preco != null && h('span', { class: 'mudo' }, `R$ ${Number(p.preco).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`)),
            p.descricao && h('div', { class: 'mudo' }, p.descricao),
            h('div', { class: 'linha', style: 'margin-top:.4rem' }, (p.direitos || []).map(chipDireito))),
          h('button', { class: 'leve mini', onclick: editar }, 'Editar')));
        const editar = () => poe(limpa(card), formulario(camposProd(p), valores(p), async (v) => {
          const m = montar(v); if (!m.direitos.length) return toast('Marque ao menos um serviço.', true);
          await q(sb.from('produtos').update(m).eq('id', p.id)); Object.assign(p, m); toast('Salvo.'); ver();
        }, 'Salvar', h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar')));
        ver(); return card;
      }), !lista.some((p) => p.tipo === tipo) && vazio('Nenhum.'))));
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
        if (!liberaTexto('o parceiro externo', val.resumo)) return;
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
async function rotasParceiro() {
  const [lista, minhas] = await Promise.all([
    q(sb.rpc('parceiro_painel')),
    q(sb.from('atualizacoes_parceiro').select('*,atletas(nome)').order('criado_em', { ascending: false }).limit(30)),
  ]);
  poe(limpa($app), h('h1', null, 'Meus atletas'),
    h('p', { class: 'mudo' }, 'Atletas que você acompanha junto com a Aprumo. Envie suas atualizações por aqui: elas chegam direto para a Daiane.'),
    lista.length ? lista.map((x) => {
      const arquivo = h('input', { type: 'file' });
      const f = formulario([
        { k: 'texto', label: 'Atualização', tipo: 'textarea', linhas: 3, req: true, ph: 'O que mudou no seu acompanhamento: avaliação, conduta, plano, observações.' },
        { k: 'link', label: 'Ou link (https://…)', tipo: 'url' },
      ], {}, async (v, form) => {
        if (v.link && !seguroHttps(v.link)) return toast('O link precisa começar com https://', true);
        let caminho = null;
        if (arquivo.files[0]) { caminho = await enviarArquivo(`parceiro/${x.atleta_id}`, arquivo.files[0]); if (!caminho) return; }
        const { error } = await sb.from('atualizacoes_parceiro').insert({ atleta_id: x.atleta_id, texto: v.texto, caminho, link: caminho ? null : v.link });
        if (error) { if (caminho) await sb.storage.from('documentos').remove([caminho]); return toast(traduzErro(error.message), true); }
        toast('Enviado para a Aprumo. Obrigado.'); rotasParceiro();
      }, 'Enviar atualização');
      f.querySelector('.campos').prepend(h('div', { class: 'cheio' }, h('label', null, 'Anexo (PDF, imagem, planilha — até 20 MB)'), arquivo));
      return h('div', { class: 'card' }, h('h2', null, x.nome),
        h('div', { class: 'briefing-box pre' }, x.resumo || 'A Daiane ainda não escreveu o resumo deste atleta.'),
        (x.provas || []).length ? h('div', { style: 'margin-top:.75rem' }, h('strong', null, 'Próximas provas'),
          x.provas.map((p) => h('div', { class: 'mudo' }, [fmtData(p.data), p.nome, p.distancia_km && `${p.distancia_km} km`, funcaoDe(p) && FUNCOES[funcaoDe(p)]].filter(Boolean).join(' · ')))) : null,
        h('h3', { style: 'margin-top:1rem' }, 'Enviar atualização'), f);
    }) : h('div', { class: 'card' }, vazio('Nenhum atleta compartilhado com você ainda.')),
    minhas.length > 0 && h('div', { class: 'card' }, h('h2', null, 'Atualizações enviadas'), minhas.map((u) => cartaoAtualizacao(u, false))));
}

// ---- Coletivos (admin e condutor)
async function telaColetivos() {
  const admin = S.perfil.papel === 'admin';
  const eventos = await q(sb.from('eventos').select('*').order('data', { ascending: false }));
  let condutores = [];
  if (admin) condutores = await q(sb.from('perfis').select('id,nome,papel,area,areas,organizacao').eq('ativo', true).in('papel', ['admin', 'profissional']).order('nome'));
  const opcoesCondutor = condutores.filter((p) => p.papel === 'admin' || areasDe(p).includes('treino')).map((p) => [p.id, p.nome + (p.organizacao ? ` (${p.organizacao})` : '')]);
  const novo = admin && h('div', { class: 'card', style: 'display:none' }, h('h2', null, 'Novo treino coletivo'),
    formulario(camposEvento(opcoesCondutor), { publicado: true, condutor_id: S.perfil.id, ...(S.prefillEvento || {}) }, async (v) => {
      if (v.vagas != null && v.vagas < 1) return toast('Vagas precisa ser 1 ou mais.', true);
      const ev = await q(sb.from('eventos').insert(v).select().single()); toast('Coletivo criado.'); location.hash = `#/ev/${ev.id}`;
    }, 'Criar coletivo'));
  if (admin && S.prefillEvento) { novo.style.display = 'block'; S.prefillEvento = null; }
  const futuros = eventos.filter((e) => e.data >= hoje()).reverse();
  const passados = eventos.filter((e) => e.data < hoje());
  const linha = (e) => h('tr', { class: 'click', onclick: () => (location.hash = `#/ev/${e.id}`) },
    h('td', null, fmtData(e.data), e.hora && ` · ${e.hora.slice(0, 5)}`), h('td', null, h('strong', null, e.titulo), (e.tema || kmAlt(e)) && h('div', { class: 'mudo' }, [e.tema, kmAlt(e)].filter(Boolean).join(' · '))),
    h('td', { class: 'mudo' }, e.local || ''), h('td', null, !e.publicado && h('span', { class: 'chip' }, 'rascunho')));
  poe(limpa($app),
    h('div', { class: 'linha entre' }, h('h1', null, admin ? 'Treinos coletivos' : 'Coletivos que você conduz'), admin && h('button', { onclick: () => (novo.style.display = 'block') }, '+ Novo coletivo')),
    novo,
    h('div', { class: 'card rolar' }, h('h2', null, 'Próximos'), futuros.length ? h('table', { class: 'tabela' }, h('tbody', null, futuros.map(linha))) : vazio('Nenhum coletivo marcado.')),
    passados.length > 0 && h('div', { class: 'card rolar' }, h('h2', null, 'Realizados'), h('table', { class: 'tabela' }, h('tbody', null, passados.map(linha)))));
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
  const card = h('div', { class: 'card' });
  const ver = async () => {
    let condutor = e.condutor_nome || '';
    if (e.condutor_id && admin) { const c = await q(sb.from('perfis').select('nome').eq('id', e.condutor_id).maybeSingle()); condutor = c?.nome || condutor; }
    poe(limpa(card), h('div', { class: 'linha entre' }, h('div', null,
      h('div', { class: 'mudo' }, [fmtData(e.data), e.hora?.slice(0, 5), e.local].filter(Boolean).join(' · ')),
      e.tema && h('p', { style: 'margin:.3rem 0' }, h('strong', null, 'Tema: '), e.tema),
      kmAlt(e) && h('p', { style: 'margin:.3rem 0' }, h('strong', null, 'Percurso: '), kmAlt(e)),
      condutor && h('p', { style: 'margin:.3rem 0' }, h('strong', null, 'Conduz: '), condutor),
      h('p', { style: 'margin:.3rem 0' }, h('strong', null, 'Vagas: '), e.vagas ? `${confirmados.length} de ${e.vagas} (${restantes ?? 0} livres)` : `${confirmados.length} confirmados · sem limite`),
      e.descricao && h('p', { class: 'pre mudo' }, e.descricao)),
      admin && h('button', { class: 'leve mini', onclick: editar }, 'Editar')));
  };
  const editar = async () => {
    const cond = await q(sb.from('perfis').select('id,nome,papel,area,areas,organizacao').eq('ativo', true).in('papel', ['admin', 'profissional']).order('nome'));
    const ops = cond.filter((p) => p.papel === 'admin' || areasDe(p).includes('treino')).map((p) => [p.id, p.nome + (p.organizacao ? ` (${p.organizacao})` : '')]);
    poe(limpa(card), formulario(camposEvento(ops), e, async (v) => {
      await q(sb.from('eventos').update(v).eq('id', e.id)); Object.assign(e, v); toast('Salvo.'); ver();
    }, 'Salvar', h('span', null, h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar'), ' ',
      h('button', { type: 'button', class: 'perigo', onclick: async () => { if (!confirm('Apagar este coletivo e as inscrições?')) return; await q(sb.from('eventos').delete().eq('id', e.id)); location.hash = '#/coletivos'; } }, 'Apagar'))));
  };
  await ver();
  poe(limpa($app), h('a', { href: '#/coletivos', class: 'mudo' }, '← Coletivos'), h('h1', { style: 'margin-top:.4rem' }, e.titulo), card,
    h('div', { class: 'card rolar' }, h('h2', null, 'Inscritos e presença'),
      lista.length ? h('table', { class: 'tabela' }, h('thead', null, h('tr', null, ['Atleta', 'Inscrição', 'Presença'].map((t) => h('th', null, t)))),
        h('tbody', null, lista.map((i) => h('tr', null, h('td', null, i.nome, i.instrucao && h('div', { class: 'mudo pre', style: 'font-size:.8rem;max-width:28rem' }, i.instrucao)), h('td', null, i.status === 'confirmado' ? 'Confirmado' : h('span', { class: 'mudo' }, 'Cancelou')),
          h('td', null, i.status === 'confirmado' && h('div', { class: 'linha' },
            [[true, 'Veio'], [false, 'Faltou']].map(([val, rot]) => h('button', { class: i.presente === val ? 'mini' : 'leve mini', onclick: async () => {
              await q(sb.from('inscricoes').update({ presente: val }).eq('evento_id', e.id).eq('atleta_id', i.atleta_id)); telaEvento(id);
            } }, rot)))))))) : vazio('Ninguém inscrito ainda.')));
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
          ? h('div', { class: 'linha' }, h('span', { class: 'chip fisio' }, 'Você vai'), h('button', { class: 'leve mini', onclick: async () => { await q(sb.from('inscricoes').update({ status: 'cancelado' }).eq('evento_id', e.id).eq('atleta_id', a.id)); atletaColetivos(a, corpo); } }, 'Cancelar'))
          : h('button', { disabled: lotado, onclick: async () => {
              if (minha) await q(sb.from('inscricoes').update({ status: 'confirmado' }).eq('evento_id', e.id).eq('atleta_id', a.id));
              else await q(sb.from('inscricoes').insert({ evento_id: e.id, atleta_id: a.id }));
              toast('Presença confirmada.'); atletaColetivos(a, corpo);
            } }, lotado ? 'Lotado' : 'Confirmar presença'))),
        e.descricao && h('p', { class: 'pre mudo', style: 'margin:.5rem 0 0' }, e.descricao));
    }) : vazio('Nenhum coletivo marcado por enquanto.'));
}

async function cartaoServicos(a) {
  const [{ data: dir }, produtos] = await Promise.all([sb.rpc('direitos', { p_atleta: a.id }), q(sb.from('produtos').select('nome,tipo,direitos,descricao').eq('ativo', true).order('ordem'))]);
  const tem = dir || [];
  const falta = Object.keys(DIREITOS).filter((d) => !tem.includes(d) && produtos.some((p) => p.direitos.includes(d)));
  return h('div', { class: 'card' }, h('h3', null, 'Seus serviços'),
    tem.length ? h('div', { class: 'linha' }, Object.keys(DIREITOS).filter((d) => tem.includes(d)).map(chipDireito)) : vazio('Nenhum serviço ativo no momento.'),
    falta.length > 0 && h('div', { style: 'margin-top:1rem' }, h('h3', null, 'Disponível para você'),
      falta.map((d) => {
        const onde = produtos.filter((p) => p.direitos.includes(d));
        const avulso = onde.find((p) => p.tipo === 'avulso');
        return h('div', { class: 'linha entre', style: 'padding:.5rem 0;border-top:1px solid var(--linha)' },
          h('div', null, chipDireito(d), h('div', { class: 'mudo', style: 'font-size:.85rem;margin-top:.2rem' },
            avulso ? `Avulso: ${avulso.nome}` : `Nos pacotes: ${onde.map((p) => p.nome).join(', ')}`)),
          null);
      })));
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
  return h('div', { class: 'card nao-imprime roteiro', style: 'margin-top:.75rem' }, h('div', { class: 'mudo', style: 'font-size:.8rem;font-weight:600;margin-bottom:.4rem' }, 'ROTEIRO DO ATLETA'),
    h('div', { class: 'linha' }, passos.map(([aba, rot, ok], i) => h('a', { href: `#/a/${a.id}/${aba}`, class: 'chip', style: `text-decoration:none;${ok ? 'background:#E2EFE8;color:var(--verde)' : ''}` }, `${ok ? '✓' : i + 1 + '.'} ${rot}`))),
    !a.entrevista_em && h('div', { class: 'linha', style: 'margin-top:.6rem' }, h('span', { class: 'mudo', style: 'font-size:.85rem' }, 'Entrevista feita? Marque para tirar o convite de agendamento da tela do atleta.'),
      h('button', { class: 'sec mini', onclick: async () => { await q(sb.from('atletas').update({ entrevista_em: hoje() }).eq('id', a.id)); toast('Entrevista registrada.'); render(); } }, 'Marcar entrevista realizada')));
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
  poe(limpa($app), h('div', { class: 'card', style: 'max-width:760px;margin:1rem auto' },
    h('h1', null, 'Seu cadastro na Aprumo'),
    h('p', { class: 'mudo' }, 'Leva uns 3 minutos. O restante a gente conversa na sua entrevista de perfil. Só a Daiane e a sua equipe têm acesso.'),
    f));
}


// ---- Envia o link de acesso por e-mail (usa o e-mail de login do Supabase)
async function enviarAcessoPorEmail(email, botao) {
  if (botao) botao.disabled = true;
  try {
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: 'https://app.aprumoendurance.com.br/', shouldCreateUser: true } });
    if (error) return toast(traduzErro(error.message), true);
    toast(`Link de acesso enviado para ${email}.`);
    if (botao) botao.textContent = 'E-mail enviado ✓';
  } finally { if (botao) setTimeout(() => (botao.disabled = false), 4000); }
}

// ---- Calendário: todas as provas dos atletas, cruzadas
async function adminCalendario() {
  const provas = await q(sb.from('provas').select('*,atletas(nome,status)').order('data', { nullsFirst: false }));
  const futuras = provas.filter((p) => !p.data || p.data >= hoje());
  const grupos = new Map();
  for (const p of futuras) {
    const k = `${p.data || 'sem data'}|${p.nome.trim().toLowerCase()}`;
    if (!grupos.has(k)) grupos.set(k, { nome: p.nome.trim(), data: p.data, local: p.local, itens: [] });
    grupos.get(k).itens.push(p);
  }
  const lista = [...grupos.values()];
  const porMes = new Map();
  for (const g of lista) { const m = g.data ? g.data.slice(0, 7) : 'sem data'; if (!porMes.has(m)) porMes.set(m, []); porMes.get(m).push(g); }
  const nomeMes = (m) => m === 'sem data' ? 'Sem data definida' : new Date(m + '-15T12:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const coincidentes = lista.filter((g) => g.itens.length > 1).sort((a, b) => b.itens.length - a.itens.length);
  poe(limpa($app),
    h('h1', null, 'Calendário de provas'),
    h('p', { class: 'mudo' }, 'Todas as provas cadastradas nos planejamentos, cruzadas. Use para decidir coletivos, presença da equipe e logística.'),
    h('div', { class: 'grade' },
      h('div', { class: 'card' }, h('div', { class: 'num' }, lista.length), h('div', { class: 'mudo' }, 'provas no calendário')),
      h('div', { class: 'card' }, h('div', { class: 'num' }, new Set(futuras.map((p) => p.atleta_id)).size), h('div', { class: 'mudo' }, 'atletas com prova marcada')),
      h('div', { class: 'card' }, h('div', { class: 'num' }, coincidentes.length), h('div', { class: 'mudo' }, 'provas com 2 ou mais atletas'))),
    coincidentes.length > 0 && h('div', { class: 'card briefing-box' }, h('h2', null, 'Onde vale um coletivo'),
      coincidentes.map((g) => h('div', { class: 'linha entre', style: 'padding:.5rem 0;border-bottom:1px solid var(--linha)' },
        h('div', null, h('strong', null, `${g.nome} · ${g.itens.length} atletas`), h('div', { class: 'mudo' }, [fmtData(g.data), g.local].filter(Boolean).join(' · ')),
          h('div', { style: 'font-size:.9rem' }, g.itens.map((p) => p.atletas?.nome).join(', '))),
        h('button', { class: 'mini', onclick: () => { S.prefillEvento = { titulo: `Preparação ${g.nome}`, tema: `Treino específico para ${g.nome}`, descricao: `Atletas com esta prova: ${g.itens.map((p) => p.atletas?.nome).join(', ')}.` }; location.hash = '#/coletivos'; } }, 'Criar coletivo')))),
    lista.length ? [...porMes.entries()].map(([m, gs]) => h('div', { class: 'card rolar' }, h('h2', { style: 'text-transform:capitalize' }, nomeMes(m)),
      h('table', { class: 'tabela' }, h('thead', null, h('tr', null, ['Data', 'Prova', 'Atletas', 'Prioridade'].map((t) => h('th', null, t)))),
        h('tbody', null, gs.map((g) => h('tr', null,
          h('td', null, fmtData(g.data)),
          h('td', null, h('strong', null, g.nome), h('div', { class: 'mudo', style: 'font-size:.85rem' }, [g.local, [...new Set(g.itens.map((p) => p.distancia_km).filter(Boolean))].map((d) => d + ' km').join(' / ')].filter(Boolean).join(' · '))),
          h('td', null, g.itens.map((p) => h('div', null, h('a', { href: `#/a/${p.atleta_id}/provas` }, p.atletas?.nome || '—')))),
          h('td', null, g.itens.map((p) => h('div', null, chipFuncao(p) || '—')))))))))
      : h('div', { class: 'card' }, vazio('Nenhuma prova cadastrada ainda. As provas entram pela aba Provas de cada atleta.')),
    await secaoCatalogoProvas());
}


// Distâncias de uma prova do catálogo (km e altimetria), editáveis pela admin.
function editorDistancias(c) {
  const caixa = h('div', { style: 'margin-top:1rem' });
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
      return h('div', { class: 'linha', style: 'margin:.3rem 0' }, i.nome, i.km, i.dplus, i.fonte,
        h('button', { type: 'button', class: 'sec mini', onclick: salvar }, d ? 'Salvar' : 'Adicionar'),
        d && h('button', { type: 'button', class: 'leve mini', onclick: async () => { await q(sb.from('provas_distancias').delete().eq('id', d.id)); c.provas_distancias = lista.filter((x) => x !== d); desenha(); } }, 'Tirar'));
    };
    poe(limpa(caixa), h('strong', null, 'Distâncias desta prova'), h('div', { class: 'mudo', style: 'font-size:.85rem' }, 'Ao escolher a prova na aba Provas, a distância escolhida preenche km e altimetria sozinha.'),
      lista.map(linha), linha(null));
  };
  desenha();
  return caixa;
}

// ---- Catálogo de provas (aparece como lista de escolha para atleta e admin)
async function secaoCatalogoProvas() {
  const cat = await q(sb.from('provas_catalogo').select('*,provas_distancias(*)').order('data_proxima', { nullsFirst: false }).order('nome'));
  const campos = [
    { k: 'nome', label: 'Prova', req: true }, { k: 'local', label: 'Local' }, { k: 'distancias', label: 'Distâncias', ph: '21k · 42k' },
    { k: 'modalidade', label: 'Modalidade', tipo: 'select', opcoes: opcoes(MODALIDADES) }, { k: 'data_proxima', label: 'Próxima edição', tipo: 'date' },
    { k: 'ativo', label: 'Aparece na lista de escolha', tipo: 'check', padrao: true },
  ];
  const card = h('div', { class: 'card rolar' }, h('h2', null, 'Catálogo de provas'),
    h('p', { class: 'mudo' }, 'Provas frequentes que aparecem como opção para o atleta no cadastro e para você na aba Provas. Ele ainda pode escrever outra. Confira e preencha a data da próxima edição de cada uma.'));
  const tabelaDe = (lista) => h('table', { class: 'tabela', style: 'margin-bottom:1rem' }, h('thead', null, h('tr', null, ['Prova', 'Local', 'Distâncias', 'Próxima edição', ''].map((t) => h('th', null, t)))),
    h('tbody', null, lista.map((c) => {
      const tr = h('tr');
      const ver = () => poe(limpa(tr), h('td', null, h('strong', null, c.nome), !c.ativo && h('span', { class: 'chip', style: 'margin-left:.4rem' }, 'oculta')), h('td', { class: 'mudo' }, c.local || ''), h('td', { class: 'mudo' }, c.distancias || '', (c.provas_distancias || []).length > 0 && h('div', { style: 'font-size:.8rem' }, `${c.provas_distancias.length} distâncias · ${c.provas_distancias.filter((d) => d.dplus != null).length} com altimetria`)),
        h('td', null, c.data_proxima ? fmtData(c.data_proxima) : h('span', { class: 'chip alerta' }, 'sem data')), h('td', null, h('button', { class: 'leve mini', onclick: editar }, 'Editar')));
      const editar = () => { const { provas_distancias: _pd, ...dados } = c; poe(limpa(tr), h('td', { colspan: 5 }, formulario(campos, dados, async (v) => { await q(sb.from('provas_catalogo').update(v).eq('id', c.id)); Object.assign(c, v); toast('Salvo.'); ver(); }, 'Salvar',
        h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar')), editorDistancias(c))); };
      ver(); return tr;
    })));
  const grupos = [['asfalto', 'Asfalto'], ['trail', 'Trail'], [null, 'Outras']].map(([m, rot]) => {
    const lista = cat.filter((c) => (m ? c.modalidade === m : !['asfalto', 'trail'].includes(c.modalidade)));
    return lista.length ? [h('h3', { style: 'margin-top:1rem' }, `${rot} (${lista.length})`), tabelaDe(lista)] : null;
  });
  return poe(card, grupos, h('h3', { style: 'margin-top:1rem' }, 'Adicionar prova ao catálogo'),
    formulario(campos, { ativo: true }, async (v) => { await q(sb.from('provas_catalogo').insert(v)); toast('Prova adicionada ao catálogo.'); adminCalendario(); }, 'Adicionar'));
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
// ---- Fotos da avaliação física (autorização própria; veem atleta, admin, nutrição e treino)
const ANGULOS = { frente: 'Frente', costas: 'Costas', perfil_direito: 'Perfil direito', perfil_esquerdo: 'Perfil esquerdo', outro: 'Outro' };
const SEQ_ANGULOS = ['frente', 'costas', 'perfil_direito', 'perfil_esquerdo'];
const TEXTO_FOTOS = `Para acompanhar a evolução da sua composição corporal, a avaliação física pode incluir fotos padronizadas (frente, costas e os dois perfis), tiradas pela Daiane Santos.

Para que servem: exclusivamente para acompanhar a sua evolução dentro da Aprumo. As fotos nunca são usadas em redes sociais, divulgação, materiais de aula ou qualquer uso público, nem mesmo com o rosto coberto.

Quem vê: você, a Daiane e os profissionais de nutrição e de treino vinculados a você. Os demais profissionais da equipe não têm acesso.

Como ficam guardadas: em uma área privada do sistema, separada dos outros documentos. Elas só abrem por um link temporário para quem tem permissão. Antes do envio, o app reduz a foto e remove os dados do arquivo (como localização e modelo do aparelho). A foto é apagada do aparelho usado na captura depois do envio.

Como é feita: com roupa de treino (top e short ou bermuda), sem nudez, em local reservado.

Você escolhe: as fotos são opcionais, e a avaliação física pode ser feita sem elas. Você pode retirar a autorização a qualquer momento aqui no app. A equipe deixa de ver as fotos na hora, e a Daiane apaga os arquivos em até 7 dias.`;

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

async function secaoAvaliacoes(a, corpo, podeLancar) {
  const lista = await q(sb.from('avaliacoes_fisicas').select('*').eq('atleta_id', a.id).order('data', { ascending: false }));
  limpa(corpo);
  if (lista.length) poe(corpo, botaoImprimir(a, 'Avaliação física'));
  if (podeLancar) poe(corpo, h('div', { class: 'card' }, h('h2', null, 'Nova avaliação'),
    h('p', { class: 'mudo' }, 'Dobras em milímetros (protocolo de 9 dobras). Quem lança fica registrado. O nutricionista vê e interpreta. O percentual de gordura é uma estimativa provisória, pela fórmula de Jackson-Pollock com 7 das 9 dobras (Siri).'),
    formulario([
      { k: 'data', label: 'Data', tipo: 'date', req: true }, { k: 'peso_kg', label: 'Peso (kg)', tipo: 'number' }, { k: 'altura_cm', label: 'Altura (cm)', tipo: 'number' },
      ...DOBRAS.map(([k, l]) => ({ k, label: `${l} (mm)`, tipo: 'number' })),
      { k: 'cintura_cm', label: 'Cintura (cm)', tipo: 'number' }, { k: 'quadril_cm', label: 'Quadril (cm)', tipo: 'number' },
      { k: 'observacoes', label: 'Observações', tipo: 'textarea', linhas: 2 },
    ], { data: hoje() }, async (v) => { await q(sb.from('avaliacoes_fisicas').insert({ atleta_id: a.id, ...v })); toast('Avaliação registrada.'); secaoAvaliacoes(a, corpo, podeLancar); }, 'Registrar avaliação')));
  const boxFotos = h('div');
  if (modoFotos(a)) { poe(corpo, boxFotos); secaoFotos(a, boxFotos); }
  if (!lista.length) return poe(corpo, vazio('Nenhuma avaliação física registrada.'));
  poe(corpo, h('div', { class: 'card rolar' }, h('h2', null, 'Histórico'),
    h('table', { class: 'tabela' },
      h('thead', null, h('tr', null, ['Data', 'Peso', 'Σ 9 dobras', '% gordura (est.)', ...DOBRAS.map(([, l]) => l), 'Avaliador', ''].map((t) => h('th', null, t)))),
      h('tbody', null, lista.map((av) => { const g = gorduraJP7(av, a); return h('tr', null,
        h('td', null, fmtData(av.data)), h('td', null, av.peso_kg ? av.peso_kg + ' kg' : '—'), h('td', null, soma9(av) != null ? soma9(av).toFixed(1) + ' mm' : '—'), h('td', null, g ? h('strong', null, g.pct.toFixed(1) + '%') : '—'),
        DOBRAS.map(([k]) => h('td', { class: 'mudo' }, av[k] ?? '—')), h('td', { class: 'mudo' }, av.avaliador_nome || ''),
        h('td', null, (S.perfil.papel === 'admin' || av.avaliador_id === S.perfil.id) && h('button', { class: 'leve mini', onclick: async () => { if (!confirm('Apagar esta avaliação?')) return; await q(sb.from('avaliacoes_fisicas').delete().eq('id', av.id)); secaoAvaliacoes(a, corpo, podeLancar); } }, 'Apagar'))); })))),
    lista.some((x) => x.observacoes) && h('div', { class: 'card' }, h('h3', null, 'Observações'), lista.filter((x) => x.observacoes).map((x) => h('p', { class: 'pre' }, h('strong', null, fmtData(x.data) + ': '), x.observacoes))));
}


// ---- Planilha de treino semanal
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
  const tem = a.relogio || a.intervals_id;
  if (!tem && !ehDono) return null;
  return h('div', { class: 'card nao-imprime' },
    h('div', { class: 'linha entre' },
      h('div', null, h('h3', { style: 'margin:0' }, 'Relógio e atividades'),
        h('div', { class: 'mudo' }, tem ? [a.relogio ? RELOGIOS[a.relogio] || a.relogio : 'Relógio não informado', a.intervals_id ? ` · intervals.icu ${a.intervals_id}` : ' · sem intervals.icu'].join('') : 'Conecte o seu relógio para a equipe acompanhar o que você fez.')),
      h('div', { class: 'linha' }, a.intervals_id && h('a', { class: 'botao sec mini', href: linkIntervals(a.intervals_id), target: '_blank', rel: 'noopener' }, 'Ver atividades'),
        ehDono && h('a', { class: 'botao leve mini', href: '#/eu/perfil' }, tem ? 'Alterar' : 'Informar'))),
    ehDono && guiaRelogio());
}

// Imprimir / salvar PDF da seção atual (o navegador oferece "Salvar como PDF").
function botaoImprimir(a, titulo) {
  return h('div', { class: 'acoes nao-imprime', style: 'margin:0 0 .75rem;justify-content:flex-end' },
    h('button', { class: 'sec mini', onclick: () => imprimir(a, titulo) }, 'Imprimir / salvar PDF'));
}
function imprimir(a, titulo) {
  document.querySelectorAll('.cabecalho-impressao').forEach((x) => x.remove());
  const cab = h('div', { class: 'cabecalho-impressao' }, h('strong', null, 'Aprumo Endurance'), h('span', null, ` · ${titulo} · ${a.nome} · emitido em ${fmtData(hoje())}`));
  $app.prepend(cab);
  const antes = document.title; document.title = `Aprumo - ${titulo} - ${a.nome}`;
  setTimeout(() => { window.print(); document.title = antes; cab.remove(); }, 50);
}

async function secaoTreino(a, corpo) {
  const papel = S.perfil.papel;
  const ehDono = papel === 'atleta' && S.atleta?.id === a.id;
  const podeLancar = papel === 'admin' || (papel === 'profissional' && minhasAreas().includes('treino')) || (ehDono && a.treino_origem === 'autoprescrito');
  const semanas = await q(sb.from('semanas_treino').select('*').eq('atleta_id', a.id).order('inicio', { ascending: false }).limit(12));
  const sessoes = semanas.length ? await q(sb.from('sessoes_treino').select('*').in('semana_id', semanas.map((x) => x.id)).order('data')) : [];
  limpa(corpo);
  poe(corpo, cartaoRelogio(a, ehDono), semanas.length ? botaoImprimir(a, 'Planilha de treino') : null);
  const aviso = !a.treino_origem && papel === 'admin' ? h('div', { class: 'card briefing-box' }, 'Defina quem prescreve o treino deste atleta na aba ', h('a', { href: `#/a/${a.id}/equipe` }, 'Equipe'), '.') : null;
  if (aviso) poe(corpo, aviso);
  if (podeLancar) {
    const caixa = h('div', { class: 'card', style: 'display:none' });
    poe(corpo, h('div', { class: 'acoes', style: 'margin:0 0 1rem' }, h('button', { onclick: () => { caixa.style.display = 'block'; formSemana(a, caixa, null, [], () => secaoTreino(a, corpo)); } }, '+ Lançar semana')), caixa);
  } else if (ehDono) {
    poe(corpo, h('p', { class: 'mudo' }, a.treino_origem ? 'A sua planilha é prescrita pelo seu treinador. Marque o que fez e comente: a equipe acompanha por aqui.'
      : 'A forma como o seu treino entra aqui ainda está sendo definida com a Daiane.'));
  }
  if (!semanas.length) return poe(corpo, vazio('Nenhuma semana de treino lançada ainda.'));
  for (const sem of semanas) poe(corpo, cartaoSemana(a, sem, sessoes.filter((x) => x.semana_id === sem.id), { podeLancar, ehDono, recarregar: () => secaoTreino(a, corpo) }));
}

function cartaoSemana(a, sem, sessoes, { podeLancar, ehDono, recarregar }) {
  const card = h('div', { class: 'card rolar' });
  const ver = () => poe(limpa(card),
    h('div', { class: 'linha entre' },
      h('div', null, h('h2', { style: 'margin:0' }, `Semana de ${fmtData(sem.inicio)} a ${fmtData(somaDias(sem.inicio, 6))}`),
        h('div', { class: 'mudo', style: 'font-size:.85rem' }, `Prescrito por: ${sem.prescrito_por || '—'} · ${ORIGEM[sem.prescrito_tipo] || ''}${sem.lancado_por_nome && sem.lancado_por_nome !== sem.prescrito_por ? ` · lançado por ${sem.lancado_por_nome}` : ''}`)),
      h('div', { class: 'linha' }, (sem.caminho || sem.link) && h('button', { class: 'sec mini', onclick: () => abrirArquivo(sem) }, 'Ver original'),
        podeLancar && h('button', { class: 'leve mini', onclick: () => formSemana(a, card, sem, sessoes, recarregar) }, 'Editar'))),
    sem.observacoes && h('p', { class: 'pre', style: 'margin:.5rem 0' }, sem.observacoes),
    sessoes.length ? h('table', { class: 'tabela', style: 'margin-top:.5rem' },
      h('thead', null, h('tr', null, ['Dia', 'Treino', 'Volume', 'Intensidade', 'Feito', 'Comentário do atleta'].map((t) => h('th', null, t)))),
      h('tbody', null, sessoes.map((x) => {
        const dia = DIAS[(new Date(x.data + 'T12:00:00').getDay() + 6) % 7];
        const feito = h('input', { type: 'checkbox', checked: !!x.feito, disabled: !ehDono });
        const coment = ehDono ? h('input', { value: x.comentario_atleta || '', placeholder: 'Como foi?' }) : null;
        const salvar = async () => { await q(sb.from('sessoes_treino').update({ feito: feito.checked, comentario_atleta: coment ? coment.value.trim() || null : x.comentario_atleta }).eq('id', x.id)); x.feito = feito.checked; if (coment) x.comentario_atleta = coment.value.trim(); toast('Registrado.'); };
        if (ehDono) { feito.addEventListener('change', salvar); coment.addEventListener('change', salvar); }
        return h('tr', null, h('td', null, h('strong', null, dia), h('div', { class: 'mudo', style: 'font-size:.8rem' }, fmtData(x.data))),
          h('td', null, x.tipo && h('span', { class: 'chip treino' }, TIPOS_TREINO[x.tipo] || x.tipo), h('div', { class: 'pre' }, x.descricao || '')),
          h('td', null, x.volume || ''), h('td', null, x.intensidade || ''), h('td', null, feito), h('td', null, coment || h('span', { class: 'pre mudo' }, x.comentario_atleta || '')));
      }))) : vazio('Semana sem sessões.'));
  ver();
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
    return { d, i, tipo, desc: h('textarea', { rows: 2, value: ex?.descricao || '', placeholder: 'Ex.: 15 min aquecimento + 6×1 km forte / 2 min trote' }), vol: h('input', { value: ex?.volume || '', placeholder: '10 km / 60 min' }), int: h('input', { value: ex?.intensidade || '', placeholder: 'Z2, ritmo 5:00…' }) };
  });
  const bt = h('button', { type: 'submit' }, 'Salvar semana');
  const f = h('form', null,
    h('h2', null, sem ? 'Editar semana' : 'Lançar semana'),
    h('div', { class: 'campos' },
      h('div', null, h('label', null, 'Semana começando em (segunda)'), inicio),
      admin && a.treino_origem !== 'autoprescrito' ? h('div', null, h('label', null, 'Prescrito por'), prescritoPor, h('div', { class: 'ajuda' }, 'Quem passou o treino. Você aparece como quem lançou.')) : null,
      h('div', { class: 'cheio' }, h('label', null, 'Original (foto ou PDF da planilha enviada pelo treinador)'), arquivo, h('div', { class: 'ajuda' }, sem?.caminho ? 'Já existe um original anexado; envie outro só se quiser substituir.' : 'Recomendado sempre que você lança em nome de outra pessoa.')),
      h('div', { class: 'cheio' }, h('label', null, 'Link (opcional)'), link),
      h('div', { class: 'cheio' }, h('label', null, 'Observações'), obs)),
    h('div', { class: 'rolar', style: 'margin-top:1rem' }, h('table', { class: 'tabela' },
      h('thead', null, h('tr', null, ['Dia', 'Tipo', 'Treino', 'Volume', 'Intensidade'].map((t) => h('th', null, t)))),
      h('tbody', null, linhas.map((l) => h('tr', null, h('td', null, h('strong', null, l.d)), h('td', null, l.tipo), h('td', { style: 'min-width:240px' }, l.desc), h('td', null, l.vol), h('td', null, l.int)))))),
    h('div', { class: 'acoes' }, bt, h('button', { type: 'button', class: 'leve', onclick: aoSalvar }, 'Cancelar'),
      sem && h('button', { type: 'button', class: 'perigo', onclick: async () => { if (!confirm('Apagar esta semana?')) return; await q(sb.from('semanas_treino').delete().eq('id', sem.id)); aoSalvar(); } }, 'Apagar semana')));
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); bt.disabled = true;
    try {
      const ini = segundaDe(inicio.value);
      if (link.value && !seguroHttps(link.value)) return toast('O link precisa começar com https://', true);
      let caminho = sem?.caminho || null;
      if (arquivo.files[0]) { const c = await enviarArquivo(`${a.id}/treino`, arquivo.files[0]); if (!c) return; caminho = c; }
      const dados = { atleta_id: a.id, inicio: ini, observacoes: obs.value.trim() || null, link: link.value.trim() || null, caminho,
        prescrito_tipo: a.treino_origem === 'autoprescrito' ? 'autoprescrito' : 'externo', prescrito_por: admin ? (prescritoPor.value.trim() || null) : null };
      const salvo = sem ? await q(sb.from('semanas_treino').update(dados).eq('id', sem.id).select().single()) : await q(sb.from('semanas_treino').insert(dados).select().single());
      if (sem) await q(sb.from('sessoes_treino').delete().eq('semana_id', sem.id));
      const novas = linhas.filter((l) => l.tipo.value || l.desc.value.trim()).map((l) => {
        const data = somaDias(ini, l.i); const antes = sessoes.find((x) => x.data === data);   // preserva o que o atleta já marcou
        return { semana_id: salvo.id, atleta_id: a.id, data, tipo: l.tipo.value || null, descricao: l.desc.value.trim() || null, volume: l.vol.value.trim() || null, intensidade: l.int.value.trim() || null,
          feito: antes?.feito ?? null, comentario_atleta: antes?.comentario_atleta ?? null };
      });
      if (novas.length) await q(sb.from('sessoes_treino').insert(novas));
      toast('Semana salva.'); aoSalvar();
    } finally { bt.disabled = false; }
  });
  poe(limpa(onde), f);
  onde.style.display = 'block';
}


// Lista de provas do catálogo, separada em Asfalto e Trail, acima do campo "Próximas provas".
function anexaSeletorProvas(f) {
  sb.from('provas_catalogo').select('nome,data_proxima,distancias,modalidade,provas_distancias(nome,km,dplus,ordem)').eq('ativo', true).order('nome').then(({ data }) => {
    if (!data?.length || !f.elements.provas_alvo) return;
    const opc = (c, i) => h('option', { value: i }, c.nome + (c.distancias ? ` (${c.distancias})` : ''));
    const grupo = (rot, lista) => lista.length ? h('optgroup', { label: rot }, lista.map((c) => opc(c, data.indexOf(c)))) : null;
    const sel = h('select', { style: 'margin-bottom:.4rem' }, h('option', { value: '' }, 'Escolher uma prova da lista…'),
      grupo('Asfalto', data.filter((c) => c.modalidade === 'asfalto')),
      grupo('Trail', data.filter((c) => c.modalidade === 'trail')),
      grupo('Outras', data.filter((c) => !['asfalto', 'trail'].includes(c.modalidade))));
    const selD = h('select', { style: 'margin-bottom:.4rem;display:none' });
    let escolhida = null;
    const anota = (txt) => { const t = f.elements.provas_alvo; t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + txt; t.focus(); };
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
    f.elements.provas_alvo.before(sel, selD);
    const aj = f.elements.provas_alvo.parentElement.querySelector('label'); if (aj) aj.textContent = 'Próximas provas: escolha da lista ou escreva (nome, data, distância)';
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
  const el = h('div', { class: 'cheio editor-marcas', style: 'margin-top:.5rem' },
    h('h2', { style: 'margin-bottom:.2rem' }, 'Suas marcas'),
    h('p', { class: 'mudo', style: 'margin-top:0' }, 'Tudo opcional. Preencha o que você tiver, de preferência dos últimos 12 a 18 meses. Tempo no formato 4:05, 22:30 ou 1:45:10. Isso adianta o seu planejamento.'),
    sub('Testes', 'Já fez teste de 1 km ou de 3 km? Informe o último.'),
    tab(th('Teste', 'Tempo', 'Quando'), testes.map((r) => h('tr', null, h('td', null, h('strong', null, r.l)), h('td', null, r.tempo), h('td', null, r.data)))),
    sub('Melhores tempos de rua', 'Prova oficial ou treino com GPS: indique qual.'),
    tab(th('Distância', 'Tempo', 'Quando', 'Prova ou local', 'Oficial ou treino'), rua.map((r) => h('tr', null, h('td', null, h('strong', null, r.l)), h('td', null, r.tempo), h('td', null, r.data), h('td', null, r.prova), h('td', null, r.tipo)))),
    sub('Melhores provas de trail', 'Até três, as que melhor mostram o seu nível hoje.'),
    tab(th('Prova', 'Km', 'D+ (m)', 'Tempo', 'Colocação', 'Quando'), trail.map((r) => h('tr', null, h('td', { style: 'min-width:180px' }, r.prova), h('td', null, r.km), h('td', null, r.dplus), h('td', null, r.tempo), h('td', null, r.colocacao), h('td', null, r.data)))),
    sub('Índices e frequência cardíaca', 'Se souber. UTMB Index e ITRA aparecem no seu perfil em utmb.world e itra.run.'),
    h('div', { class: 'campos' },
      h('div', null, h('label', null, 'UTMB Index'), utmb), h('div', null, h('label', null, 'ITRA (performance index)'), itra),
      h('div', null, h('label', null, 'FC máxima'), fcMax), h('div', null, h('label', null, 'FC de limiar'), fcLim),
      h('div', null, h('label', null, 'Pace de limiar'), paceLim)));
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
  const fp = formulario(campos, ini, async (v) => {
      const rm = em.ler(); if (rm.erro) return toast(rm.erro, true);
      v.marcas = rm.valor;
      v.categoria = categoriaCBAT(v.nascimento, v.sexo)?.cat || null;
      if (v.inicio_corrida) v.inicio_corrida = v.inicio_corrida.slice(0, 7) + '-01';
      if (v.intervals_id !== undefined) { const id = normalizaIntervals(v.intervals_id); if (id === false) return toast('ID do intervals.icu inválido. Ex.: i123456', true); v.intervals_id = id; }
      await q(sb.from('atletas').update(v).eq('id', a.id));
      Object.assign(a, v); toast('Perfil atualizado.');
    }, 'Salvar alterações');
  fp.querySelector('.acoes').before(em.el);
  anexaSeletorProvas(fp);
  const pa = await q(sb.from('perfil_atleta').select('*').eq('atleta_id', a.id).maybeSingle());
  const itens = [['motivacao', 'Motivação central'], ['tendencia_pressao', 'Tendência automática sob pressão'], ['recurso', 'Recurso mais elevado'], ['padrao_atencao', 'Padrão de atenção'], ['reacao_sobrecarga', 'Como tende a reagir sob sobrecarga'], ['sinal_abertura', 'Sinal de que está se abrindo']].filter(([k]) => pa?.[k]);
  const ficha = itens.length ? h('div', { class: 'card' }, h('h2', null, 'Ficha rápida do seu perfil'),
    h('div', { class: 'ficha-rapida' }, itens.map(([k, l]) => h('div', null, h('div', { class: 'mudo', style: 'font-size:.75rem;font-weight:600;text-transform:uppercase;letter-spacing:.04em' }, l), h('div', { class: 'pre' }, pa[k]))))) : null;
  poe(limpa(corpo), ficha, h('div', { class: 'card' }, h('h2', null, 'Meu perfil'),
    h('p', { class: 'mudo' }, 'Mudou alguma coisa? Atualize aqui. A Daiane é avisada da alteração. Plano e serviços são ajustados com ela.'), fp));
}

iniciar();
