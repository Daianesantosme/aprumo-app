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
  mental: 'Mental e estratégia',
  fisio: 'Fisioterapia e fortalecimento',
  nutri: 'Nutrição',
  sono: 'Sono e miofuncional',
  treino: 'Treino',
};
const AREAS_EQUIPE = ['treino', 'fisio', 'nutri', 'sono'];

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
  mental: [
    ['leitura', 'Leitura do momento'],
    ['ajustes', 'Ajustes de direção'],
    ['proximo', 'Próximo passo'],
  ],
};

const PLANOS = { temporada: 'Planejamento de temporada', anual: 'Planejamento anual', continuo: 'Acompanhamento contínuo' };
const CONDICOES = { pago: 'Pago', probono: 'Pro bono', cortesia: 'Cortesia' };
const STATUS = { ativo: 'Ativo', pausado: 'Pausado', encerrado: 'Encerrado' };
const MODALIDADES = { asfalto: 'Asfalto', trail: 'Trail', ambos: 'Asfalto e trail' };
const TIPOS_DOC = { planilha: 'Planilha de treino', dieta: 'Dieta', laudo: 'Laudo', exame: 'Exame', relatorio: 'Relatório', plano_prova: 'Plano de prova', outro: 'Outro' };

const TEXTO_LGPD = `Autorizo a Aprumo Endurance a tratar os meus dados pessoais, inclusive dados de saúde, com a finalidade de planejar e acompanhar a minha preparação esportiva.

Os profissionais da minha equipe recebem apenas as informações necessárias para o meu atendimento. Os dados não são vendidos nem cedidos a terceiros fora do ecossistema.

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
  return m;
}

const fmtData = (d) => (d ? new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR') : '—');
const fmtDataHora = (d) => (d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const hoje = () => new Date().toISOString().slice(0, 10);
const chipArea = (a) => h('span', { class: 'chip ' + a }, AREAS[a] || a);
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
  return h('div', { class: 'abas' }, lista.map(([k, l]) => h('a', { href: `${base}/${k}`, class: k === atual ? 'ativo' : '' }, l)));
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
    if (!p || p.papel === 'pendente' || !p.ativo) return telaPendente();
    if (p.papel === 'admin') return rotasAdmin();
    if (p.papel === 'profissional') return rotasProfissional();
    if (p.papel === 'atleta') return rotasAtleta();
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
  if (p?.papel === 'admin') links.push(['', 'Painel'], ['atletas', 'Atletas'], ['equipe', 'Equipe']);
  if (p?.papel === 'profissional') links.push(['', 'Meus atletas']);
  if (p?.papel === 'atleta') links.push(['', 'Início']);
  $topo.append(h('div', { class: 'barra' },
    h('a', { class: 'marca', href: '#/' }, h('span', null, '[ '), 'aprumo', h('span', null, ' ]')),
    h('nav', null, links.map(([k, l]) => h('a', { href: '#/' + k, class: r === k || (k === '' && (r === '' || r === 'a')) ? 'ativo' : '' }, l))),
    S.session && h('div', { class: 'quem' },
      h('span', null, p?.nome || S.session.user.email),
      h('button', { class: 'mini', onclick: async () => { await sb.auth.signOut(); location.hash = '#/'; } }, 'Sair'))));
}

// ---------------------------------------------------------------------
// Login e telas de acesso
// ---------------------------------------------------------------------
function telaLogin() {
  const barras = h('div', { class: 'barras' }, [46, 70, 32, 58].map((w) => h('i', { style: `width:${w}px` })));
  const msg = h('p', { class: 'mudo' });
  const f = formulario([{ k: 'email', label: 'Seu e-mail', tipo: 'email', req: true, cheio: true, ph: 'nome@email.com' }], {}, async ({ email }) => {
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true },
    });
    if (error) return toast(traduzErro(error.message), true);
    poe(limpa(msg), 'Enviamos um link de acesso para ', h('strong', null, email), '. Abra no mesmo aparelho. Se não chegar em alguns minutos, olhe o spam.');
  }, 'Receber link de acesso');
  poe(limpa($app), h('div', { class: 'login card' }, barras,
    h('div', { class: 'marca-grande' }, h('span', null, '[ '), 'aprumo', h('span', null, ' ]')),
    h('p', { class: 'mudo' }, 'Entre uma conquista e outra, existe um plano.'), f, msg));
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
  return adminPainel();
}

async function adminPainel() {
  poe(limpa($app), h('p', { class: 'carregando' }, 'Carregando painel…'));
  const [atletas, naoLidos, checkins, provas] = await Promise.all([
    q(sb.from('atletas').select('id,nome,status,plano,condicao').order('nome')),
    q(sb.from('relatorios').select('id,area,resumo,alertas,autor_nome,data_atendimento,atleta_id,atletas(nome)').is('lido_admin_em', null).order('criado_em', { ascending: false }).limit(30)),
    q(sb.from('checkins').select('*,atletas(nome)').gte('data', new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10)).order('data', { ascending: false }).limit(30)),
    q(sb.from('provas').select('*,atletas(nome)').gte('data', hoje()).order('data').limit(10)),
  ]);
  const ativos = atletas.filter((a) => a.status === 'ativo');
  poe(limpa($app), 
    h('h1', null, 'Painel'),
    h('div', { class: 'grade' },
      h('div', { class: 'card' }, h('div', { class: 'num' }, ativos.length), h('div', { class: 'mudo' }, 'atletas ativos')),
      h('div', { class: 'card' }, h('div', { class: 'num' }, naoLidos.length), h('div', { class: 'mudo' }, 'relatórios para ler')),
      h('div', { class: 'card' }, h('div', { class: 'num' }, checkins.filter((c) => (c.dor ?? 0) >= 5).length), h('div', { class: 'mudo' }, 'check-ins com dor ≥ 5 (14 dias)'))),
    h('div', { class: 'card' }, h('h2', null, 'Relatórios novos da equipe'),
      naoLidos.length ? naoLidos.map((r) => h('div', { class: 'linha entre', style: 'padding:.5rem 0;border-bottom:1px solid var(--linha)' },
        h('div', null, h('div', { class: 'linha' }, chipArea(r.area), h('strong', null, r.atletas?.nome || ''), h('span', { class: 'mudo' }, `${r.autor_nome || ''} · ${fmtData(r.data_atendimento)}`), r.alertas && h('span', { class: 'chip alerta' }, 'alerta')),
          h('div', { class: 'mudo' }, (r.resumo || '').slice(0, 160))),
        h('a', { class: 'botao', href: `#/a/${r.atleta_id}/relatorios` }, 'Abrir'))) : vazio('Nada pendente.')),
    h('div', { class: 'grade' },
      h('div', { class: 'card' }, h('h2', null, 'Próximas provas'),
        provas.length ? h('table', { class: 'tabela' }, h('tbody', null, provas.map((p) => h('tr', { class: 'click', onclick: () => (location.hash = `#/a/${p.atleta_id}/provas`) },
          h('td', null, fmtData(p.data)), h('td', null, p.atletas?.nome), h('td', null, p.nome, ' ', p.prioridade && h('span', { class: 'chip' }, p.prioridade)))))) : vazio('Nenhuma prova cadastrada.')),
      h('div', { class: 'card' }, h('h2', null, 'Check-ins recentes'),
        checkins.length ? h('table', { class: 'tabela' }, h('tbody', null, checkins.slice(0, 12).map((c) => h('tr', { class: 'click', onclick: () => (location.hash = `#/a/${c.atleta_id}/checkins`) },
          h('td', null, fmtData(c.data)), h('td', null, c.atletas?.nome), h('td', null, `Sono ${c.sono ?? '—'} · Energia ${c.energia ?? '—'} · Dor ${c.dor ?? '—'}`))))) : vazio('Nenhum check-in nos últimos 14 dias.'))),
  );
}

async function adminAtletas() {
  const lista = await q(sb.from('atletas').select('*').order('nome'));
  const novo = h('div', { class: 'card', style: 'display:none' }, h('h2', null, 'Novo atleta'),
    h('p', { class: 'mudo' }, 'O e-mail cadastrado aqui é o que o atleta usa para entrar. No primeiro acesso, a conta dele se conecta sozinha a este cadastro.'),
    formulario(camposFicha(), { status: 'ativo', condicao: 'pago', inicio: hoje() }, async (v) => {
      if (v.email) v.email = v.email.toLowerCase();
      const a = await q(sb.from('atletas').insert(v).select().single());
      toast('Atleta cadastrado.');
      location.hash = `#/a/${a.id}/equipe`;
    }, 'Cadastrar atleta'));
  poe(limpa($app), 
    h('div', { class: 'linha entre' }, h('h1', null, 'Atletas'), h('button', { onclick: () => (novo.style.display = novo.style.display === 'none' ? 'block' : 'none') }, '+ Novo atleta')),
    novo,
    h('div', { class: 'card rolar' }, lista.length ? h('table', { class: 'tabela' },
      h('thead', null, h('tr', null, ['Nome', 'Plano', 'Condição', 'Modalidade', 'Status', 'Acesso'].map((t) => h('th', null, t)))),
      h('tbody', null, lista.map((a) => h('tr', { class: 'click', onclick: () => (location.hash = `#/a/${a.id}/ficha`) },
        h('td', null, h('strong', null, a.nome)), h('td', null, PLANOS[a.plano] || '—'), h('td', null, CONDICOES[a.condicao] || '—'),
        h('td', null, MODALIDADES[a.modalidade] || '—'), h('td', null, STATUS[a.status]),
        h('td', null, a.usuario_id ? (a.consentimento_lgpd_em ? 'Ativo' : 'Sem aceite LGPD') : 'Não entrou ainda')))))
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
    { k: 'categoria', label: 'Categoria (CBAT / faixa)' },
    { k: 'plano', label: 'Plano', tipo: 'select', opcoes: opcoes(PLANOS) },
    { k: 'condicao', label: 'Condição', tipo: 'select', opcoes: opcoes(CONDICOES), vazio: false },
    { k: 'status', label: 'Status', tipo: 'select', opcoes: opcoes(STATUS), vazio: false },
    { k: 'inicio', label: 'Início', tipo: 'date' },
    { k: 'fim', label: 'Fim previsto', tipo: 'date' },
    { k: 'objetivo', label: 'Objetivo principal', tipo: 'textarea', linhas: 3 },
    { k: 'historico', label: 'Histórico esportivo e de saúde relevante', tipo: 'textarea' },
    { k: 'rotina', label: 'Rotina (trabalho, família, horários disponíveis)', tipo: 'textarea', linhas: 3 },
  ];
}

async function adminAtleta(id, aba) {
  const a = await q(sb.from('atletas').select('*').eq('id', id).maybeSingle());
  if (!a) { poe(limpa($app), vazio('Atleta não encontrado.')); return; }
  const corpo = h('div');
  poe(limpa($app), 
    h('a', { href: '#/atletas', class: 'mudo' }, '← Atletas'),
    h('div', { class: 'linha entre' }, h('h1', { style: 'margin-top:.4rem' }, a.nome),
      h('div', { class: 'linha' }, a.plano && h('span', { class: 'chip' }, PLANOS[a.plano]), h('span', { class: 'chip' }, CONDICOES[a.condicao]), h('span', { class: 'chip' }, STATUS[a.status]))),
    abas([['ficha', 'Ficha'], ['plano', 'Planejamento'], ['provas', 'Provas'], ['equipe', 'Equipe'], ['briefings', 'Briefings'], ['diagnostico', 'Diagnóstico'], ['relatorios', 'Relatórios'], ['documentos', 'Documentos'], ['checkins', 'Check-ins']], aba, `#/a/${id}`),
    corpo);
  const mapa = {
    ficha: () => adminFicha(a, corpo),
    plano: () => secaoPlanos(a, corpo, true),
    provas: () => secaoProvas(a, corpo, true),
    equipe: () => adminEquipeAtleta(a, corpo),
    briefings: () => adminBriefings(a, corpo),
    diagnostico: () => adminDiagnostico(a, corpo),
    relatorios: () => secaoRelatorios(a, corpo, { podeEscrever: true, areas: Object.keys(AREAS) }),
    documentos: () => secaoDocumentos(a, corpo, { podeEnviar: true }),
    checkins: () => secaoCheckins(a, corpo, false),
  };
  await (mapa[aba] || mapa.ficha)();
}

function adminFicha(a, corpo) {
  poe(limpa(corpo), 
    h('div', { class: 'card' },
      h('div', { class: 'linha entre' }, h('h2', null, 'Ficha'),
        h('span', { class: 'mudo' }, a.usuario_id ? (a.consentimento_lgpd_em ? `Aceite LGPD em ${fmtDataHora(a.consentimento_lgpd_em)}` : 'Entrou, mas ainda não deu o aceite LGPD') : 'Ainda não fez o primeiro acesso')),
      formulario(camposFicha(), a, async (v) => {
        if (v.email) v.email = v.email.toLowerCase();
        await q(sb.from('atletas').update(v).eq('id', a.id));
        toast('Ficha salva.');
        render();
      }, 'Salvar ficha',
      h('button', { type: 'button', class: 'perigo', onclick: async () => {
        if (!confirm(`Apagar ${a.nome} e TODO o histórico (relatórios, documentos, check-ins)? Não dá para desfazer.`)) return;
        await q(sb.from('atletas').delete().eq('id', a.id));
        toast('Atleta apagado.'); location.hash = '#/atletas';
      } }, 'Apagar atleta'))));
}

async function adminEquipeAtleta(a, corpo) {
  const [vinculos, profs] = await Promise.all([
    q(sb.from('vinculos').select('*,perfis(nome,organizacao)').eq('atleta_id', a.id).order('criado_em', { ascending: false })),
    q(sb.from('perfis').select('id,nome,area,organizacao').eq('papel', 'profissional').eq('ativo', true).order('nome')),
  ]);
  limpa(corpo);
  for (const area of AREAS_EQUIPE) {
    const atual = vinculos.find((v) => v.area === area && v.ativo);
    const daArea = profs.filter((p) => p.area === area && p.id !== atual?.profissional_id);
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
  poe(corpo, h('div', { class: 'card' }, h('h2', null, 'Treinador ou assessoria fora do sistema'),
    h('p', { class: 'mudo' }, 'Use quando o treino é feito com um treinador ou assessoria que ainda não tem login na Aprumo.'),
    formulario([
      { k: 'treinador_nome', label: 'Treinador' },
      { k: 'treinador_assessoria', label: 'Assessoria' },
      { k: 'treinador_contato', label: 'Contato' },
    ], a, async (v) => { await q(sb.from('atletas').update(v).eq('id', a.id)); Object.assign(a, v); toast('Salvo.'); }, 'Salvar')));
  const antigos = vinculos.filter((v) => !v.ativo);
  if (antigos.length) poe(corpo, h('div', { class: 'card' }, h('h3', null, 'Histórico de vínculos'),
    h('table', { class: 'tabela' }, h('tbody', null, antigos.map((v) => h('tr', null, h('td', null, chipArea(v.area)), h('td', null, v.perfis?.nome),
      h('td', { class: 'mudo' }, `${fmtData(v.inicio)} a ${fmtData(v.fim)}`), h('td', { class: 'mudo' }, v.motivo_troca || '')))))));
}

async function adminBriefings(a, corpo) {
  const lista = await q(sb.from('briefings').select('*').eq('atleta_id', a.id));
  poe(limpa(corpo), h('p', { class: 'mudo' }, 'Direcionamento que cada profissional vê antes de atender. Escreva a conduta (o que fazer e como lidar com o atleta), sem tipo, número ou termos do Eneagrama. O atleta não vê esta aba.'));
  for (const area of AREAS_EQUIPE) {
    const b = lista.find((x) => x.area === area);
    poe(corpo, h('div', { class: 'card' }, h('div', { class: 'linha entre' }, chipArea(area), b && h('span', { class: 'mudo' }, `Atualizado em ${fmtDataHora(b.atualizado_em)}`)),
      formulario([{ k: 'conteudo', label: 'Briefing', tipo: 'textarea', linhas: 6, ph: 'Ex.: Treinos de alta exigência rendem mais em grupo. Explique o porquê de cada ajuste; ordem sem motivo gera resistência.' }],
        b || {}, async (v) => {
          await q(sb.from('briefings').upsert({ atleta_id: a.id, area, conteudo: v.conteudo || '' }, { onConflict: 'atleta_id,area' }));
          toast('Briefing salvo.');
        }, 'Salvar briefing')));
  }
}

async function adminDiagnostico(a, corpo) {
  const d = await q(sb.from('diagnosticos').select('*').eq('atleta_id', a.id).maybeSingle());
  poe(limpa(corpo), h('div', { class: 'card' }, h('h2', null, 'Diagnóstico'),
    h('p', { class: 'mudo' }, 'Visível só para a administração. Profissionais e atleta não acessam esta aba em nenhuma hipótese. O relatório do atleta vai em Documentos, marcado como visível para ele.'),
    formulario([
      { k: 'data_entrevista', label: 'Data da entrevista', tipo: 'date' },
      { k: 'tipo', label: 'Tipo' }, { k: 'asa', label: 'Asa' }, { k: 'subtipo', label: 'Subtipo' }, { k: 'nivel', label: 'Nível de consciência' },
      { k: 'sabotadores', label: 'Sabotadores e padrões de risco', tipo: 'textarea' },
      { k: 'notas_internas', label: 'Notas internas', tipo: 'textarea', linhas: 8 },
    ], d || {}, async (v) => {
      await q(sb.from('diagnosticos').upsert({ atleta_id: a.id, ...v }, { onConflict: 'atleta_id' }));
      toast('Diagnóstico salvo.');
    }, 'Salvar diagnóstico')));
}

async function adminEquipe() {
  const [perfis, convites] = await Promise.all([
    q(sb.from('perfis').select('*').order('papel').order('nome')),
    q(sb.from('convites').select('*').order('criado_em', { ascending: false })),
  ]);
  const papeis = [['admin', 'Admin'], ['profissional', 'Profissional'], ['atleta', 'Atleta'], ['pendente', 'Pendente']];
  const areasSel = opcoes(AREAS);
  poe(limpa($app), 
    h('h1', null, 'Equipe e acessos'),
    h('div', { class: 'card' }, h('h2', null, 'Convidar profissional'),
      h('p', { class: 'mudo' }, 'Cadastre o e-mail antes. Quando a pessoa entrar pela primeira vez com esse e-mail, o acesso já vem configurado. Atletas não passam por aqui: o cadastro deles fica em Atletas.'),
      formulario([
        { k: 'email', label: 'E-mail', tipo: 'email', req: true },
        { k: 'nome', label: 'Nome', req: true },
        { k: 'papel', label: 'Papel', tipo: 'select', opcoes: [['profissional', 'Profissional'], ['admin', 'Admin']], vazio: false },
        { k: 'area', label: 'Área', tipo: 'select', opcoes: areasSel, ajuda: 'Obrigatória para profissional.' },
        { k: 'organizacao', label: 'Assessoria / clínica', ajuda: 'Ex.: nome da assessoria parceira.' },
      ], { papel: 'profissional' }, async (v) => {
        if (v.papel === 'profissional' && !v.area) return toast('Escolha a área do profissional.', true);
        v.email = v.email.toLowerCase();
        await q(sb.from('convites').insert(v));
        toast('Convite registrado. Avise a pessoa para entrar com esse e-mail.');
        adminEquipe();
      }, 'Registrar convite')),
    convites.some((c) => !c.usado_em) && h('div', { class: 'card rolar' }, h('h3', null, 'Convites aguardando primeiro acesso'),
      h('table', { class: 'tabela' }, h('tbody', null, convites.filter((c) => !c.usado_em).map((c) => h('tr', null,
        h('td', null, c.nome), h('td', null, c.email), h('td', null, c.area ? chipArea(c.area) : c.papel), h('td', null, c.organizacao || ''),
        h('td', null, h('button', { class: 'leve mini', onclick: async () => { await q(sb.from('convites').delete().eq('email', c.email)); adminEquipe(); } }, 'Cancelar'))))))),
    h('div', { class: 'card rolar' }, h('h2', null, 'Pessoas com login'),
      h('table', { class: 'tabela' },
        h('thead', null, h('tr', null, ['Nome', 'E-mail', 'Papel', 'Área', 'Organização', 'Ativo', ''].map((t) => h('th', null, t)))),
        h('tbody', null, perfis.map((p) => {
          const nome = h('input', { value: p.nome || '' });
          const papel = h('select', null, papeis.map(([v, l]) => h('option', { value: v }, l))); papel.value = p.papel;
          const area = h('select', null, h('option', { value: '' }, '—'), areasSel.map(([v, l]) => h('option', { value: v }, l))); area.value = p.area || '';
          const org = h('input', { value: p.organizacao || '' });
          const ativo = h('input', { type: 'checkbox', checked: p.ativo });
          const eu = p.id === S.perfil.id;
          return h('tr', null, h('td', null, nome), h('td', { class: 'mudo' }, p.email), h('td', null, papel), h('td', null, area), h('td', null, org), h('td', null, ativo),
            h('td', null, h('button', { class: 'mini', onclick: async () => {
              if (eu && (papel.value !== 'admin' || !ativo.checked)) return toast('Você não pode tirar o seu próprio acesso de admin.', true);
              if (papel.value === 'atleta' && p.papel !== 'atleta') return toast('Para virar atleta, cadastre em Atletas com este e-mail.', true);
              await q(sb.from('perfis').update({ nome: nome.value.trim(), papel: papel.value, area: area.value || null, organizacao: org.value.trim() || null, ativo: ativo.checked }).eq('id', p.id));
              toast('Atualizado.');
              if (eu) { S.perfil = null; }
            } }, 'Salvar')));
        })))));
}

// =====================================================================
// SEÇÕES COMPARTILHADAS
// =====================================================================
async function secaoPlanos(a, corpo, admin) {
  const planos = await q(sb.from('planos').select('*').eq('atleta_id', a.id).order('periodo_inicio', { ascending: false, nullsFirst: false }));
  limpa(corpo);
  const camposPlano = [
    { k: 'titulo', label: 'Título', req: true, ph: 'Temporada 2027' },
    { k: 'periodo_inicio', label: 'Início', tipo: 'date' },
    { k: 'periodo_fim', label: 'Fim', tipo: 'date' },
    { k: 'conteudo', label: 'Planejamento', tipo: 'textarea', linhas: 14, ph: 'Objetivo, provas-alvo, fases do ciclo, prioridades por pilar (Corpo, Mente, Direção, Conexão), marcos de revisão.' },
    { k: 'visivel_atleta', label: 'Visível para o atleta', tipo: 'check', padrao: true },
  ];
  if (admin) {
    const novo = h('div', { class: 'card', style: 'display:none' }, h('h2', null, 'Novo planejamento'),
      formulario(camposPlano, { visivel_atleta: true, titulo: PLANOS[a.plano] || '' }, async (v) => {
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
      h('div', { class: 'pre', style: 'margin-top:.75rem' }, p.conteudo || ''),
      h('div', { class: 'mudo', style: 'margin-top:.5rem;font-size:.8rem' }, `Atualizado em ${fmtDataHora(p.atualizado_em)}`));
    const editar = () => poe(limpa(card), formulario(camposPlano, p, async (v) => {
      await q(sb.from('planos').update(v).eq('id', p.id)); Object.assign(p, v); toast('Salvo.'); ver();
    }, 'Salvar', h('span', null,
      h('button', { type: 'button', class: 'leve', onclick: ver }, 'Cancelar'), ' ',
      h('button', { type: 'button', class: 'perigo', onclick: async () => { if (!confirm('Apagar este planejamento?')) return; await q(sb.from('planos').delete().eq('id', p.id)); secaoPlanos(a, corpo, admin); } }, 'Apagar'))));
    ver();
    poe(corpo, card);
  }
}

async function secaoProvas(a, corpo, admin) {
  const provas = await q(sb.from('provas').select('*').eq('atleta_id', a.id).order('data', { nullsFirst: false }));
  const campos = [
    { k: 'nome', label: 'Prova', req: true }, { k: 'data', label: 'Data', tipo: 'date' }, { k: 'local', label: 'Local' },
    { k: 'distancia_km', label: 'Distância (km)', tipo: 'number' }, { k: 'altimetria_m', label: 'Altimetria (m D+)', tipo: 'number' },
    { k: 'prioridade', label: 'Prioridade', tipo: 'select', opcoes: [['A', 'A — prova-alvo'], ['B', 'B — preparatória'], ['C', 'C — treino']] },
    { k: 'meta', label: 'Meta', tipo: 'textarea', linhas: 2 }, { k: 'resultado', label: 'Resultado', tipo: 'textarea', linhas: 2 },
  ];
  limpa(corpo);
  const area = h('div');
  if (admin) poe(corpo, h('div', { class: 'card' }, h('h2', null, 'Adicionar prova'),
    formulario(campos, {}, async (v, f) => { await q(sb.from('provas').insert({ atleta_id: a.id, ...v })); toast('Prova adicionada.'); secaoProvas(a, corpo, admin); }, 'Adicionar')));
  poe(corpo, area);
  if (!provas.length) return poe(area, vazio('Nenhuma prova no calendário.'));
  for (const p of provas) {
    const card = h('div', { class: 'card' });
    const ver = () => poe(limpa(card), h('div', { class: 'linha entre' },
      h('div', null, h('div', { class: 'linha' }, p.prioridade && h('span', { class: 'chip' }, p.prioridade), h('strong', null, p.nome)),
        h('div', { class: 'mudo' }, [fmtData(p.data), p.local, p.distancia_km && `${p.distancia_km} km`, p.altimetria_m && `${p.altimetria_m} m D+`].filter(Boolean).join(' · '))),
      admin && h('button', { class: 'leve mini', onclick: editar }, 'Editar')),
      p.meta && h('p', { class: 'pre', style: 'margin:.5rem 0 0' }, h('strong', null, 'Meta: '), p.meta),
      p.resultado && h('p', { class: 'pre', style: 'margin:.25rem 0 0' }, h('strong', null, 'Resultado: '), p.resultado));
    const editar = () => poe(limpa(card), formulario(campos, p, async (v) => { await q(sb.from('provas').update(v).eq('id', p.id)); Object.assign(p, v); ver(); }, 'Salvar',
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
        { k: 'compartilhar_equipe', label: 'A equipe do atleta pode ver', tipo: 'check', padrao: true },
        { k: 'visivel_atleta', label: 'O atleta pode ver', tipo: 'check', padrao: false },
      ];
      poe(caixa, formulario(campos, { data_atendimento: hoje(), compartilhar_equipe: true, visivel_atleta: false }, async (v) => {
        const extra = {};
        for (const [k] of CAMPOS_RELATORIO[area]) if (v['c_' + k]) extra[k] = v['c_' + k];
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
    const f = formulario(campos, { tipo: ehAtleta ? 'exame' : 'outro', area: S.perfil.area || '', visivel_atleta: true, visivel_equipe: true }, async (v) => {
      const file = arquivo.files[0];
      if (!file && !v.link) return toast('Escolha um arquivo ou cole um link.', true);
      if (v.link && !seguroHttps(v.link)) return toast('O link precisa começar com https://', true);
      if (file && file.size > 20 * 1024 * 1024) return toast('Arquivo maior que 20 MB.', true);
      let caminho = null;
      if (file) {
        const nome = file.name.normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(-80);
        caminho = `${a.id}/${crypto.randomUUID()}-${nome}`;
        const { error } = await sb.storage.from('documentos').upload(caminho, file, { upsert: false, contentType: file.type || undefined });
        if (error) return toast('Falha no envio: ' + traduzErro(error.message), true);
      }
      const reg = { atleta_id: a.id, titulo: v.titulo, tipo: v.tipo, area: ehAtleta ? null : (v.area || S.perfil.area || null), caminho, link: file ? null : v.link,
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
    h('div', { class: 'linha', style: 'margin-bottom:.4rem' }, chipArea('mental'), h('span', null, 'Daiane Santos')),
    lista.map((m) => h('div', { class: 'linha', style: 'margin-bottom:.4rem' }, chipArea(m.area), h('span', null, m.nome, m.organizacao ? ` · ${m.organizacao}` : ''))),
    externo && !lista.some((m) => m.area === 'treino') && h('div', { class: 'linha' }, chipArea('treino'), h('span', null, [a.treinador_nome, a.treinador_assessoria].filter(Boolean).join(' · '))));
}

// =====================================================================
// PROFISSIONAL
// =====================================================================
async function rotasProfissional() {
  const [r0, id, aba] = rota();
  if (r0 === 'a' && id) return profAtleta(id, aba || 'visao');
  return profInicio();
}

async function profInicio() {
  const vinculos = await q(sb.from('vinculos').select('area,inicio,atleta_id,atletas(id,nome,modalidade,plano,status)').eq('profissional_id', S.perfil.id).eq('ativo', true));
  poe(limpa($app), h('h1', null, 'Meus atletas'),
    h('p', { class: 'mudo' }, AREAS[S.perfil.area] || ''),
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
    abas([['visao', 'Visão geral'], ['relatorios', 'Relatórios'], ['plano', 'Planejamento'], ['provas', 'Provas'], ['documentos', 'Documentos'], ['checkins', 'Check-ins']], aba, `#/a/${id}`), corpo);
  if (aba === 'relatorios') return secaoRelatorios(a, corpo, { podeEscrever: !!S.perfil.area, areas: [S.perfil.area], admin: false });
  if (aba === 'plano') return secaoPlanos(a, corpo, false);
  if (aba === 'provas') return secaoProvas(a, corpo, false);
  if (aba === 'documentos') return secaoDocumentos(a, corpo, { podeEnviar: true, admin: false });
  if (aba === 'checkins') return secaoCheckins(a, corpo, false);
  const b = await q(sb.from('briefings').select('*').eq('atleta_id', a.id).eq('area', S.perfil.area).maybeSingle());
  const info = (rot, val) => val && h('div', { style: 'margin-bottom:.6rem' }, h('div', { class: 'mudo', style: 'font-size:.8rem;font-weight:600' }, rot), h('div', { class: 'pre' }, val));
  poe(limpa(corpo), 
    h('div', { class: 'card' }, h('h2', null, 'Direcionamento para o seu atendimento'),
      b?.conteudo ? h('div', { class: 'briefing-box pre' }, b.conteudo) : vazio('A Daiane ainda não publicou o briefing para a sua área.'),
      b && h('div', { class: 'mudo', style: 'font-size:.8rem;margin-top:.4rem' }, `Atualizado em ${fmtDataHora(b.atualizado_em)}`)),
    h('div', { class: 'grade' },
      h('div', { class: 'card' }, h('h3', null, 'Atleta'),
        info('Modalidade', MODALIDADES[a.modalidade]), info('Categoria', a.categoria), info('Plano', PLANOS[a.plano]),
        info('Objetivo', a.objetivo), info('Histórico', a.historico), info('Rotina', a.rotina)),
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
  const [, aba] = rota();
  const atual = aba || 'inicio';
  const corpo = h('div');
  poe(limpa($app), h('h1', null, `Olá, ${a.nome.split(' ')[0]}`),
    abas([['inicio', 'Início'], ['plano', 'Meu planejamento'], ['provas', 'Provas'], ['checkin', 'Check-in'], ['relatorios', 'Relatórios'], ['documentos', 'Documentos']], atual, '#/eu'), corpo);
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
  poe(limpa(corpo), 
    (dias == null || dias >= 7) && h('div', { class: 'card briefing-box', style: 'display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap' },
      h('span', null, dias == null ? 'Faça o seu primeiro check-in. Leva 1 minuto.' : `Seu último check-in foi há ${dias} dias.`),
      h('a', { class: 'botao', href: '#/eu/checkin' }, 'Fazer check-in')),
    h('div', { class: 'grade' },
      h('div', { class: 'card' }, h('h3', null, 'Planejamento'),
        planos[0] ? [h('strong', null, planos[0].titulo), h('div', { class: 'mudo' }, `${fmtData(planos[0].periodo_inicio)} a ${fmtData(planos[0].periodo_fim)}`), h('div', { style: 'margin-top:.6rem' }, h('a', { href: '#/eu/plano' }, 'Ver planejamento →'))]
          : vazio('Em preparação.')),
      h('div', { class: 'card' }, h('h3', null, 'Próximas provas'),
        provas.length ? provas.map((p) => h('div', { style: 'margin-bottom:.4rem' }, h('strong', null, p.nome), h('div', { class: 'mudo' }, fmtData(p.data)))) : vazio('Nenhuma prova no calendário.')),
      await cartaoEquipe(a)));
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

iniciar();
