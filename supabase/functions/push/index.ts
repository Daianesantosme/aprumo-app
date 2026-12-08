// Edge Function "push" — notificações no celular (Web Push), migração 054.
//
//   POST { acao: 'chave' }                          (qualquer um) → { chave } pública para o aparelho se inscrever
//   POST { acao: 'enviar', aviso_id, segredo }      (o banco, pelo gatilho dos avisos) → manda para os aparelhos do destinatário
//   POST { acao: 'teste' }                          (pessoa logada) → manda uma notificação de teste para os aparelhos dela
//
// As chaves de envio (VAPID) são criadas aqui na primeira chamada e guardadas em public.push_config, que só a chave de
// serviço lê. Ninguém precisa copiar nem colar chave nenhuma. Publicar com --no-verify-jwt (o gatilho do banco não manda
// login); cada ação confere quem pode chamar.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import webpush from 'npm:web-push@3.6.7';

const URL_SB = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const APP_URL = 'https://app.aprumoendurance.com.br/';
const admin = createClient(URL_SB, SERVICE, { auth: { persistSession: false } });

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function config() {
  const { data } = await admin.from('push_config').select('*').eq('id', 1).maybeSingle();
  if (data?.vapid_publica && data?.vapid_privada) return data;
  const k = webpush.generateVAPIDKeys();
  await admin.from('push_config').upsert({ id: 1, vapid_publica: k.publicKey, vapid_privada: k.privateKey });
  const { data: d2 } = await admin.from('push_config').select('*').eq('id', 1).single();
  return d2;
}

async function mandar(usuario: string, carga: { titulo: string; corpo?: string; link?: string; tag?: string }) {
  const cfg = await config();
  webpush.setVapidDetails('mailto:falecom@daianesantos.com.br', cfg.vapid_publica, cfg.vapid_privada);
  const { data: subs } = await admin.from('push_inscricoes').select('*').eq('usuario_id', usuario);
  let ok = 0;
  for (const s of subs || []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ titulo: carga.titulo, corpo: carga.corpo || '', url: APP_URL + (carga.link || ''), tag: carga.tag || undefined }), { TTL: 86400 });
      ok++;
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) await admin.from('push_inscricoes').delete().eq('id', s.id);   // aparelho desinscrito
    }
  }
  return ok;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ erro: 'metodo' }, 405);
  let corpo: Record<string, string> = {};
  try { corpo = await req.json(); } catch { return json({ erro: 'corpo' }, 400); }

  if (corpo.acao === 'chave') return json({ chave: (await config()).vapid_publica });

  if (corpo.acao === 'enviar') {
    const cfg = await config();
    if (!corpo.segredo || corpo.segredo !== cfg.segredo) return json({ erro: 'segredo' }, 401);
    const { data: av } = await admin.from('avisos').select('*').eq('id', corpo.aviso_id).maybeSingle();
    if (!av) return json({ erro: 'aviso' }, 404);
    const n = await mandar(av.destinatario, { titulo: av.titulo, corpo: av.detalhe || (av.autor_nome ? `Por ${av.autor_nome}` : ''), link: av.link || '', tag: `${av.atleta_id || ''}-${av.tabela}` });
    return json({ enviados: n });
  }

  if (corpo.acao === 'teste') {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const eu = createClient(URL_SB, ANON, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
    const { data: { user } } = await eu.auth.getUser(token);
    if (!user) return json({ erro: 'login' }, 401);
    const n = await mandar(user.id, { titulo: 'Notificações ligadas', corpo: 'É assim que os avisos da Aprumo vão chegar neste aparelho.', link: '' });
    return json({ enviados: n });
  }
  return json({ erro: 'acao' }, 400);
});
