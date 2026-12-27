// Edge Function "intervals" — ponte entre a Aprumo e o intervals.icu (OAuth).
//
//   POST { acao: 'iniciar', volta? }          (atleta logado)  → { url } para o login do intervals.icu
//   GET  /intervals/callback?code&state        (o intervals.icu redireciona para cá) → grava a chave e volta ao app
//   POST { acao: 'atividades', atleta_id, de, ate }  (quem pode ver o atleta) → { atividades: [...] }
//   POST { acao: 'desconectar', atleta_id? }   (o próprio atleta ou a admin) → { ok: true }
//
// A chave de acesso de cada atleta fica em public.intervals_tokens, que só esta função lê (service_role).
// Quem pode ver as atividades é decidido pelas MESMAS regras do banco: a função tenta ler o atleta com o login
// de quem chamou; se as regras (RLS) não deixam ver o atleta, não deixam ver as atividades dele.
//
// Segredos (supabase secrets set ...): INTERVALS_CLIENT_ID, INTERVALS_CLIENT_SECRET, APP_URL.
// SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY já vêm do próprio Supabase.
// Publicar com --no-verify-jwt: a volta do login (GET callback) não traz o login do Supabase; as ações POST
// conferem o login aqui dentro.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const API = 'https://intervals.icu';
const ESCOPOS = 'ACTIVITY:READ';
const URL_SB = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CLIENT_ID = Deno.env.get('INTERVALS_CLIENT_ID') || '';
const CLIENT_SECRET = Deno.env.get('INTERVALS_CLIENT_SECRET') || '';
// Chave de API da Daiane no intervals.icu (Settings › Developer Settings). Como treinadora, ela lê os atletas que a
// adicionaram como coach. É o caminho usado enquanto o login de cada atleta (OAuth) estiver desligado.
const API_KEY = Deno.env.get('INTERVALS_API_KEY') || '';
const APP_URL = (Deno.env.get('APP_URL') || 'https://app.aprumoendurance.com.br/').replace(/#.*$/, '');
const VOLTA_LOGIN = `${URL_SB}/functions/v1/intervals/callback`;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};
// só o que a tela usa. Atividades que vieram do Strava chegam sem dados (o Strava não libera pela API) e ficam de fora.
const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : null);
const resumeAtividades = (lista: unknown) => (Array.isArray(lista) ? lista : []).filter((x) => x?.start_date_local && x?.type).map((x) => ({
  id: x.id, data: String(x.start_date_local).slice(0, 10), hora: String(x.start_date_local).slice(11, 16), tipo: x.type, nome: x.name || null,
  distancia_m: x.distance ?? null, tempo_s: x.moving_time ?? x.elapsed_time ?? null, total_s: x.elapsed_time ?? null,
  subida_m: x.total_elevation_gain ?? null, aparelho: x.device_name || null,
  // estatísticas para o cartão do treino (o que o relógio mandou; o que faltar vem nulo)
  velocidade: num(x.average_speed), fc_media: num(x.average_heartrate), fc_max: num(x.max_heartrate), cadencia: num(x.average_cadence),
  carga: num(x.icu_training_load), rpe: num(x.icu_rpe), sensacao: num(x.feel), calorias: num(x.calories),
  zonas_fc: Array.isArray(x.icu_hr_zone_times) ? x.icu_hr_zone_times : null, voltas: num(x.icu_lap_count),
}));
// Treino feito pelo relógio (Daiane, 27/12/2026): a corrida sincronizada marca o treino de corrida do dia; a musculação
// marca o de força. Só marca o que ninguém marcou (feito vazio e sem origem); se o atleta desfez, fica "desmarcado".
const TREINO_CORRIDA = ['rodagem', 'intervalado', 'tempo', 'longao', 'subida', 'regenerativo', 'prova', 'outro'];
const ATV_CORRIDA = ['Run', 'TrailRun', 'VirtualRun'];
// força: musculação ou "Cardio" do Garmin (chega como Workout), que a Daiane usa para o fortalecimento
const ATV_FORCA = ['WeightTraining', 'Workout'];
async function marcaPeloRelogio(atletaId: string, atividades: Array<Record<string, unknown>>) {
  const hojeBR = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const dias = [...new Set(atividades.map((x) => x.data as string))].filter((d) => d <= hojeBR);
  if (!dias.length) return 0;
  const { data: ses } = await admin.from('sessoes_treino').select('id,data,tipo').eq('atleta_id', atletaId).in('data', dias).is('feito', null).is('feito_origem', null);
  let n = 0;
  for (const x of ses || []) {
    const doDia = atividades.filter((a) => a.data === x.data);
    let dados: Record<string, unknown> | null = null;
    if (TREINO_CORRIDA.includes(x.tipo)) {
      const run = doDia.filter((a) => ATV_CORRIDA.includes(a.tipo as string)).sort((p, q) => ((q.distancia_m as number) || 0) - ((p.distancia_m as number) || 0))[0];
      if (run) dados = { feito_km: run.distancia_m ? Math.round((run.distancia_m as number) / 10) / 100 : null, feito_tempo_s: run.tempo_s ? Math.round(run.tempo_s as number) : null };
    } else if (x.tipo === 'forca' && doDia.some((a) => ATV_FORCA.includes(a.tipo as string))) dados = {};
    if (!dados) continue;
    const { error } = await admin.from('sessoes_treino').update({ feito: true, adaptado: false, feito_origem: 'relogio', ...dados }).eq('id', x.id).is('feito', null);
    if (!error) n++;
  }
  return n;
}
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const admin = createClient(URL_SB, SERVICE, { auth: { persistSession: false } });
// o ID do intervals.icu aparece como "i123456" no app; a API às vezes devolve só os números
const normalizaId = (x: unknown) => { const n = String(x ?? '').replace(/\D/g, ''); return n ? 'i' + n : null; };
// o resultado vai na query (?intervals=ok) e não no hash: o roteador do app lê só o hash, e a query some depois do aviso
const voltaApp = (resultado: string, hash = '#/eu/treino') => Response.redirect(`${APP_URL.replace(/\?.*$/, '')}?intervals=${resultado}${hash}`, 302);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);

  // ---- volta do login do intervals.icu
  if (req.method === 'GET' && url.pathname.endsWith('/callback')) {
    const code = url.searchParams.get('code'), estado = url.searchParams.get('state');
    if (!code || !estado) return voltaApp('cancelado');
    const { data: est } = await admin.from('intervals_oauth_estado').select('*').eq('estado', estado).maybeSingle();
    if (!est) return voltaApp('erro');
    await admin.from('intervals_oauth_estado').delete().eq('estado', estado);
    // o "state" vale 15 minutos
    if (Date.now() - new Date(est.criado_em).getTime() > 15 * 60e3) return voltaApp('erro');
    const r = await fetch(`${API}/api/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, code, redirect_uri: VOLTA_LOGIN }),
    });
    if (!r.ok) return voltaApp('erro');
    const tok = await r.json();
    const idIntervals = normalizaId(tok?.athlete?.id);
    if (!tok?.access_token || !idIntervals) return voltaApp('erro');
    await admin.from('intervals_tokens').upsert({ atleta_id: est.atleta_id, intervals_athlete_id: idIntervals, access_token: tok.access_token, escopos: tok.scope || ESCOPOS, criado_em: new Date().toISOString() });
    await admin.from('atletas').update({ intervals_id: idIntervals, intervals_conectado_em: new Date().toISOString() }).eq('id', est.atleta_id);
    return voltaApp('ok', est.volta || '#/eu/treino');
  }

  if (req.method !== 'POST') return json({ erro: 'metodo' }, 405);
  // ---- daqui para baixo: só com login da Aprumo
  const auth = req.headers.get('Authorization') || '';
  const comoQuemChamou = createClient(URL_SB, ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: u } = await comoQuemChamou.auth.getUser();
  if (!u?.user) return json({ erro: 'login' }, 401);
  const corpo = await req.json().catch(() => ({}));

  if (corpo.acao === 'iniciar') {
    if (!CLIENT_ID || !CLIENT_SECRET) return json({ erro: 'nao_configurado' }, 503);
    const { data: a } = await comoQuemChamou.from('atletas').select('id').eq('usuario_id', u.user.id).maybeSingle();
    if (!a) return json({ erro: 'so_atleta' }, 403);
    const estado = crypto.randomUUID();
    await admin.from('intervals_oauth_estado').insert({ estado, atleta_id: a.id, volta: typeof corpo.volta === 'string' && corpo.volta.startsWith('#/') ? corpo.volta : null });
    const q = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: VOLTA_LOGIN, scope: ESCOPOS, state: estado });
    return json({ url: `${API}/oauth/authorize?${q}` });
  }

  // as duas ações abaixo valem para um atleta que quem chamou PODE VER (as regras do banco decidem)
  const atletaId = corpo.atleta_id;
  const { data: visivel } = await comoQuemChamou.from('atletas').select('id,usuario_id').eq('id', atletaId).maybeSingle();
  if (!visivel) return json({ erro: 'sem_acesso' }, 403);
  const { data: t } = await admin.from('intervals_tokens').select('*').eq('atleta_id', atletaId).maybeSingle();

  if (corpo.acao === 'atividades') {
    const de = /^\d{4}-\d{2}-\d{2}$/.test(corpo.de) ? corpo.de : null, ate = /^\d{4}-\d{2}-\d{2}$/.test(corpo.ate) ? corpo.ate : null;
    if (!de || !ate) return json({ erro: 'datas' }, 400);
    // sem login do atleta (OAuth): lê como treinadora, com a chave da Daiane e o ID que o atleta informou no app
    if (!t) {
      if (!API_KEY) return json({ atividades: [], conectado: false, erro: 'sem_chave' });
      const { data: at } = await admin.from('atletas').select('intervals_id').eq('id', atletaId).maybeSingle();
      const idI = normalizaId(at?.intervals_id);
      if (!idI) return json({ atividades: [], conectado: false, erro: 'sem_id' });
      const rc = await fetch(`${API}/api/v1/athlete/${idI}/activities?oldest=${de}&newest=${ate}T23:59:59`, { headers: { Authorization: 'Basic ' + btoa('API_KEY:' + API_KEY) } });
      // 403/404: o atleta ainda não adicionou a Daiane como treinadora (ou o ID está errado)
      if (rc.status === 401 || rc.status === 403 || rc.status === 404) return json({ atividades: [], conectado: false, erro: 'sem_permissao', status: rc.status });
      if (!rc.ok) return json({ erro: 'intervals', status: rc.status }, 502);
      const atvs = resumeAtividades(await rc.json());
      const marcados = await marcaPeloRelogio(atletaId, atvs).catch(() => 0);
      return json({ atividades: atvs, conectado: true, via: 'treinadora', marcados });
    }
    // "0" = o atleta dono da chave
    const r = await fetch(`${API}/api/v1/athlete/0/activities?oldest=${de}&newest=${ate}T23:59:59`, { headers: { Authorization: `Bearer ${t.access_token}` } });
    if (r.status === 401 || r.status === 403) {
      // o atleta revogou o acesso no intervals.icu: limpa para o app voltar a mostrar "Conectar"
      await admin.from('intervals_tokens').delete().eq('atleta_id', atletaId);
      await admin.from('atletas').update({ intervals_conectado_em: null }).eq('id', atletaId);
      return json({ atividades: [], conectado: false });
    }
    if (!r.ok) return json({ erro: 'intervals', status: r.status }, 502);
    const atvs = resumeAtividades(await r.json());
    const marcados = await marcaPeloRelogio(atletaId, atvs).catch(() => 0);
    return json({ atividades: atvs, conectado: true, marcados });
  }

  // tiros e voltas de uma atividade (só se ela for mesmo deste atleta)
  if (corpo.acao === 'voltas') {
    const idAtv = String(corpo.atividade_id || '').replace(/[^\w-]/g, '');
    if (!idAtv) return json({ erro: 'atividade' }, 400);
    const { data: at } = await admin.from('atletas').select('intervals_id').eq('id', atletaId).maybeSingle();
    const cab = t ? { Authorization: `Bearer ${t.access_token}` } : (API_KEY ? { Authorization: 'Basic ' + btoa('API_KEY:' + API_KEY) } : null);
    if (!cab) return json({ voltas: [], erro: 'sem_chave' });
    const r = await fetch(`${API}/api/v1/activity/${idAtv}?intervals=true`, { headers: cab });
    if (!r.ok) return json({ voltas: [], erro: 'intervals', status: r.status });
    const atv = await r.json();
    const dono = normalizaId(atv?.icu_athlete_id), esperado = normalizaId(t?.intervals_athlete_id || at?.intervals_id);
    if (!dono || dono !== esperado) return json({ erro: 'sem_acesso' }, 403);
    const voltas = (Array.isArray(atv.icu_intervals) ? atv.icu_intervals : []).map((v: Record<string, unknown>) => ({
      tipo: v.type || null, rotulo: v.label || null, distancia_m: num(v.distance), tempo_s: num(v.moving_time) ?? num(v.elapsed_time),
      velocidade: num(v.average_speed), fc_media: num(v.average_heartrate), fc_max: num(v.max_heartrate), subida_m: num(v.total_elevation_gain),
    }));
    return json({ voltas });
  }

  if (corpo.acao === 'desconectar') {
    const ehAtleta = visivel.usuario_id === u.user.id;
    const { data: ehAdmin } = await comoQuemChamou.rpc('eh_admin');
    if (!ehAtleta && !ehAdmin) return json({ erro: 'sem_acesso' }, 403);
    if (t) await fetch(`${API}/api/v1/disconnect-app`, { method: 'DELETE', headers: { Authorization: `Bearer ${t.access_token}` } }).catch(() => null);
    await admin.from('intervals_tokens').delete().eq('atleta_id', atletaId);
    await admin.from('atletas').update({ intervals_conectado_em: null }).eq('id', atletaId);
    return json({ ok: true });
  }

  return json({ erro: 'acao' }, 400);
});
