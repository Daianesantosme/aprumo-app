// Edge Function "agenda" — a agenda do atleta como assinatura (.ics), para o Google Agenda, iPhone e Outlook.
//
//   GET /agenda?t=<link secreto>   → text/calendar com provas, coletivos inscritos e treinos lançados
//
// O link secreto fica em public.agenda_links (migração 043). Quem chama não está logado (é o servidor do Google,
// da Apple ou da Microsoft), por isso a função usa a service_role e devolve só as datas daquele atleta.
// Publicar com --no-verify-jwt.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const FUNCOES: Record<string, string> = { alvo: 'Alvo', preparatoria: 'Preparatória', treino: 'Prova-treino', recuperacao: 'Recuperação', vivencia: 'Vivência' };
const TIPOS: Record<string, string> = { rodagem: 'Rodagem', intervalado: 'Intervalado', tempo: 'Ritmo / tempo', longao: 'Longão', subida: 'Subida / trilha', forca: 'Força', regenerativo: 'Regenerativo', descanso: 'Descanso', prova: 'Prova', outro: 'Outro' };
const funcaoDe = (p: any) => p.funcao || ({ A: 'alvo', B: 'preparatoria', C: 'treino' } as any)[p.prioridade] || null;
const km = (v: any) => (v ? `${String(v).replace('.', ',')} km` : null);
const kmAlt = (e: any) => [km(e.distancia_km), e.altimetria_m != null && e.altimetria_m !== '' && `${e.altimetria_m} m D+`].filter(Boolean).join(' · ');

const dia = (d: string) => d.replace(/-/g, '');
const somaDia = (d: string, n: number) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const esc = (t: unknown) => String(t ?? '').replace(/\\/g, '\\\\').replace(/[;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');
// linhas do .ics têm no máximo 75 bytes; o resto continua na linha seguinte, começando com espaço
const dobra = (l: string) => { const out: string[] = []; let s = l; while (new TextEncoder().encode(s).length > 74) { let i = 74; while (new TextEncoder().encode(s.slice(0, i)).length > 74) i--; out.push(s.slice(0, i)); s = ' ' + s.slice(i); } out.push(s); return out.join('\r\n'); };

type Ev = { uid: string; data: string; hora?: string | null; titulo: string; local?: string | null; desc?: string | null };

function ics(nome: string, eventos: Ev[]) {
  const agora = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Aprumo Endurance//Agenda//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(nome)}`, 'X-WR-TIMEZONE:America/Sao_Paulo', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H',
    'BEGIN:VTIMEZONE', 'TZID:America/Sao_Paulo', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0300', 'TZNAME:-03', 'END:STANDARD', 'END:VTIMEZONE'];
  for (const ev of eventos) {
    l.push('BEGIN:VEVENT', `UID:${ev.uid}@aprumoendurance.com.br`, `DTSTAMP:${agora}`);
    if (ev.hora) l.push(`DTSTART;TZID=America/Sao_Paulo:${dia(ev.data)}T${ev.hora.replace(':', '').slice(0, 4)}00`, 'DURATION:PT2H');
    else l.push(`DTSTART;VALUE=DATE:${dia(ev.data)}`, `DTEND;VALUE=DATE:${dia(somaDia(ev.data, 1))}`);
    l.push(`SUMMARY:${esc(ev.titulo)}`);
    if (ev.local) l.push(`LOCATION:${esc(ev.local)}`);
    if (ev.desc) l.push(`DESCRIPTION:${esc(ev.desc)}`);
    l.push('TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  l.push('END:VCALENDAR');
  return l.map(dobra).join('\r\n') + '\r\n';
}

Deno.serve(async (req) => {
  const u = new URL(req.url);
  const t = (u.searchParams.get('t') || '').replace(/\.ics$/i, '');
  if (!/^[a-f0-9]{32,80}$/.test(t)) return new Response('Link inválido', { status: 404 });
  const { data: link } = await admin.from('agenda_links').select('atleta_id').eq('token', t).maybeSingle();
  if (!link) return new Response('Link inválido ou trocado', { status: 404 });
  const id = link.atleta_id;
  const desde = somaDia(new Date().toISOString().slice(0, 10), -60);   // guarda 2 meses para trás

  const [{ data: atl }, { data: provas }, { data: insc }, { data: sess }] = await Promise.all([
    admin.from('atletas').select('nome').eq('id', id).maybeSingle(),
    admin.from('provas').select('*').eq('atleta_id', id).gte('data', desde),
    admin.from('inscricoes').select('evento_id,status').eq('atleta_id', id),
    admin.from('sessoes_treino').select('id,data,tipo,descricao,volume,intensidade,titulo_curto,faca').eq('atleta_id', id).gte('data', desde),
  ]);
  const ids = (insc || []).filter((i: any) => i.status !== 'cancelado').map((i: any) => i.evento_id);
  const { data: eventos } = ids.length ? await admin.from('eventos').select('*').in('id', ids).gte('data', desde) : { data: [] };

  const lista: Ev[] = [
    ...(provas || []).filter((p: any) => p.data).map((p: any) => ({ uid: 'prova-' + p.id, data: p.data, titulo: String(p.nome || 'Prova').trim(), local: p.local,
      desc: [funcaoDe(p) && FUNCOES[funcaoDe(p)], km(p.distancia_km), p.altimetria_m && `${p.altimetria_m} m D+`].filter(Boolean).join(' · ') })),
    ...(eventos || []).map((e: any) => ({ uid: 'coletivo-' + e.id, data: e.data, hora: e.hora ? String(e.hora).slice(0, 5) : null, titulo: `Coletivo Aprumo: ${e.titulo}`, local: e.local, desc: [e.tema, kmAlt(e)].filter(Boolean).join(' · ') })),
    ...(sess || []).filter((x: any) => x.tipo !== 'descanso').map((x: any) => ({ uid: 'treino-' + x.id, data: x.data,
            // treino estruturado (052): título curto e o "Faça"; o plano B fica só no app
      titulo: x.titulo_curto ? `Treino: ${x.titulo_curto}` : `Treino: ${(TIPOS[x.tipo] || x.tipo || 'treino').toLowerCase()}${x.volume ? ' ' + x.volume : ''}`,
      desc: (x.faca ? [x.faca, x.intensidade] : [x.descricao, x.intensidade]).filter(Boolean).join(' · ') })),
  ];
  const primeiro = String(atl?.nome || '').split(' ')[0];
  return new Response(ics(primeiro ? `Aprumo · ${primeiro}` : 'Aprumo', lista), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'private, max-age=900', 'Content-Disposition': 'inline; filename="aprumo.ics"' },
  });
});
