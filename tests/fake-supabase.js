// Cliente Supabase falso para testar as telas sem servidor.
export const LOG = [];
const A1 = 'a1', A2 = 'a2';
export const DB = {
  perfis: [
    { id: 'u-adm', nome: 'Daiane', email: 'dai@x.com', papel: 'admin', area: null, ativo: true },
    { id: 'u-fis', nome: 'Linaldo', email: 'l@x.com', papel: 'profissional', area: 'fisio', organizacao: null, ativo: true },
    { id: 'u-nut', nome: 'Moacir', email: 'm@x.com', papel: 'profissional', area: 'nutri', ativo: true },
    { id: 'u-at1', nome: 'Atleta Um', email: 'um@x.com', papel: 'atleta', ativo: true },
    { id: 'u-pen', nome: '', email: 'p@x.com', papel: 'pendente', ativo: true },
  ],
  atletas: [
    { id: A1, usuario_id: 'u-at1', nome: 'Atleta Um', email: 'um@x.com', plano: 'temporada', condicao: 'probono', status: 'ativo', modalidade: 'trail', objetivo: 'Paraty 53k', consentimento_lgpd_em: null, treinador_nome: 'Gabriel', treinador_assessoria: 'Assessoria X' },
    { id: A2, usuario_id: null, nome: 'Atleta Dois', email: 'dois@x.com', plano: 'anual', condicao: 'pago', status: 'ativo' },
  ],
  vinculos: [{ id: 'v1', atleta_id: A1, profissional_id: 'u-fis', area: 'fisio', ativo: true, inicio: '2026-11-01', perfis: { nome: 'Linaldo' }, atletas: { id: A1, nome: 'Atleta Um', modalidade: 'trail', plano: 'temporada' } }],
  briefings: [{ id: 'b1', atleta_id: A1, area: 'fisio', conteudo: 'Treino desafiador em grupo.', atualizado_em: '2026-11-29T10:00:00Z' }],
  diagnosticos: [],
  planos: [{ id: 'p1', atleta_id: A1, titulo: 'Temporada 2027', periodo_inicio: '2026-12-01', periodo_fim: '2027-09-30', conteudo: 'Fase 1\nFase 2', visivel_atleta: true, atualizado_em: '2026-11-29T10:00:00Z' }],
  provas: [{ id: 'pr1', atleta_id: A1, nome: 'Paraty by UTMB', data: '2027-09-10', prioridade: 'A', distancia_km: 53, atletas: { nome: 'Atleta Um' } }],
  relatorios: [{ id: 'r1', atleta_id: A1, autor_id: 'u-fis', autor_nome: 'Linaldo', area: 'fisio', data_atendimento: '2026-11-28', resumo: 'Joelho ok', campos: { conduta: 'Liberação' }, alertas: 'Evitar descida forte', compartilhar_equipe: true, visivel_atleta: true, lido_admin_em: null, atletas: { nome: 'Atleta Um' } }],
  documentos: [{ id: 'd1', atleta_id: A1, titulo: 'Exame', tipo: 'exame', link: 'https://x.com/a', visivel_atleta: true, visivel_equipe: true, criado_em: '2026-11-28T10:00:00Z', enviado_por_nome: 'Daiane' }],
  checkins: [{ id: 'c1', atleta_id: A1, data: '2026-11-20', sono: 4, energia: 3, motivacao: 5, carga: 6, dor: 6, atletas: { nome: 'Atleta Um' } }],
  convites: [{ email: 'novo@x.com', nome: 'Novo', papel: 'profissional', area: 'sono', usado_em: null }],
};

function builder(tabela) {
  const filtros = []; let op = 'select'; let payload = null; let single = false;
  const b = {
    select() { return b; }, order() { return b; }, limit() { return b; }, gte() { return b; }, is(k, v) { filtros.push([k, v]); return b; },
    eq(k, v) { filtros.push([k, v]); return b; },
    insert(p) { op = 'insert'; payload = p; return b; }, update(p) { op = 'update'; payload = p; return b; },
    upsert(p) { op = 'upsert'; payload = p; return b; }, delete() { op = 'delete'; return b; },
    single() { single = true; return b; }, maybeSingle() { single = true; return b; },
    then(res, rej) {
      LOG.push({ tabela, op, filtros, payload });
      let linhas = (DB[tabela] || []).filter((r) => filtros.every(([k, v]) => (v === null ? r[k] == null : r[k] === v)));
      if (op === 'insert') { const n = { id: 'novo-' + Math.random(), ...payload }; DB[tabela].push(n); linhas = [n]; }
      if (op === 'update') linhas.forEach((r) => Object.assign(r, payload));
      const data = single ? linhas[0] || null : linhas;
      return Promise.resolve({ data, error: null }).then(res, rej);
    },
  };
  return b;
}

let sessao = null;
export function entrarComo(uid) { sessao = uid ? { user: { id: uid, email: DB.perfis.find((p) => p.id === uid)?.email } } : null; }

export function createClient() {
  return {
    auth: {
      getSession: async () => ({ data: { session: sessao } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithOtp: async () => ({ error: null }), signOut: async () => ({ error: null }),
    },
    from: builder,
    rpc: async () => ({ data: [{ area: 'fisio', nome: 'Linaldo', organizacao: null }], error: null }),
    storage: { from: () => ({ upload: async () => ({ error: null }), remove: async () => ({}), createSignedUrl: async () => ({ data: { signedUrl: 'https://x' } }) }) },
  };
}
