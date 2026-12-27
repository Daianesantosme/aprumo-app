// ===== Cliente Supabase simulado (prévia com dados fictícios) =====
const DEMO = (() => {
const hojeISO = new Date().toISOString().slice(0, 10);
const dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const segundaDeDemo = (n) => { const x = new Date(); x.setDate(x.getDate() - ((x.getDay() + 6) % 7) + n); return x.toISOString().slice(0, 10); };
const DB = {
  perfis: [
    { id: 'u-adm', nome: 'Daiane Santos', email: 'falecom@daianesantos.com.br', papel: 'admin', area: 'planejamento', areas: ['planejamento', 'mentoria', 'perfil'], ativo: true },
    { id: 'u-fis', nome: 'Linaldo Nascimento', email: 'linaldo@exemplo.com', papel: 'profissional', area: 'fisio', organizacao: null, ativo: true },
    { id: 'u-nut', nome: 'Moacir Almeida', email: 'moacir@exemplo.com', papel: 'profissional', area: 'nutri', organizacao: null, ativo: true },
    { id: 'u-son', nome: 'Ernesto Loureiro', email: 'ernesto@exemplo.com', papel: 'profissional', area: 'sono', organizacao: null, ativo: true },
    { id: 'u-tre', nome: 'Bruno Lima', email: 'bruno@assessoria.com', papel: 'profissional', area: 'treino', organizacao: 'Assessoria Ritmo', ativo: true },
    { id: 'u-at1', nome: 'Carolina Mendes', email: 'carolina@exemplo.com', papel: 'atleta', ativo: true },
    { id: 'u-par', nome: 'Renata Lopes', email: 'renata@nutriassessoria.com', papel: 'parceiro', area: 'nutri', organizacao: 'Nutri da Assessoria Ritmo', ativo: true },
    { id: 'u-at4', nome: 'Lucas Ribeiro', email: 'lucas@exemplo.com', papel: 'atleta', ativo: true },
    { id: 'u-pen', nome: '', email: 'curioso@exemplo.com', papel: 'pendente', ativo: true },
  ],
  semanas_treino: [{ id: 'sw1', atleta_id: 'a1', inicio: '2026-11-23', prescrito_tipo: 'treinador', prescrito_por: 'Bruno Lima', lancado_por: 'u-tre', lancado_por_nome: 'Bruno Lima', observacoes: 'Semana 1 do bloco de base. Sem descidas técnicas (orientação do fisio).' }],
  sessoes_treino: [
    { id: 'ss1', semana_id: 'sw1', atleta_id: 'a1', data: '2026-11-23', tipo: 'rodagem', descricao: 'Rodagem leve', volume: '8 km', intensidade: 'Z2', feito: true, feito_km: 8.2, feito_tempo_s: 2730, comentario_atleta: 'Tranquilo.', exercicios: [{ nome: 'Elevação pélvica', series: 3, reps: '12', carga: 'peso do corpo' }, { nome: 'Sóleo sentado', series: 3, reps: '15', carga: 'halter 10 kg no joelho' }] },
    { id: 'ss2', semana_id: 'sw1', atleta_id: 'a1', data: '2026-11-25', tipo: 'intervalado', observacao: 'Se a dor no joelho passar de 2, troque por 40 min leves.', descricao: "15' leve + 6 × 1 km com 2' de trote + 10' leve", volume: '11 km', intensidade: 'Z4 · 4:50/km', feito: true, adaptado: true, adaptacao_tipo: 'mais', comentario_atleta: 'Fiz 8 tiros em vez de 6, estava bem.' },
    { id: 'ss3', semana_id: 'sw1', atleta_id: 'a1', data: '2026-11-27', tipo: 'forca', descricao: 'Agachamento búlgaro 3×10, stiff unilateral 3×8, panturrilha em pé 3×15, prancha lateral 3×30 s', volume: '45 min', intensidade: '', feito: null, exercicios: [{ nome: 'Agachamento búlgaro', series: 3, reps: '10', carga: 'halter 8 kg', como_fazer: 'Joelho da frente alinhado com o pé; desça em 3 s.' }, { nome: 'Descida lenta do degrau', series: 3, reps: '8 cada perna', carga: 'peso do corpo', como_fazer: 'Em pé no degrau, desça o outro pé em 3 s até tocar o chão.', adaptacao: 'Degrau mais baixo enquanto o joelho estiver sensível.' }] },
    { id: 'ss4', semana_id: 'sw1', atleta_id: 'a1', data: '2026-11-28', tipo: 'longao', descricao: 'Longão em trilha leve, sem descida técnica', volume: '14 km', intensidade: 'Z2', feito: null },
  ],
  provas_catalogo: [
    { id: 'pc1', nome: 'Maratona do Rio', local: 'Rio de Janeiro/RJ', distancias: '5k · 10k · 21k · 42k', modalidade: 'asfalto', data_proxima: null, ativo: true },
    { id: 'pc2', nome: 'Paraty Brazil by UTMB', local: 'Paraty/RJ', distancias: '25k · 53k · 108k', modalidade: 'trail', data_proxima: null, ativo: true },
    { id: 'pc3', nome: 'XTerra Ilhabela', local: 'Ilhabela/SP', distancias: '21k · 50k · 80k', modalidade: 'trail', data_proxima: null, ativo: true },
  ],
  recados: [{ id: 'rc1', atleta_id: 'a1', autor_id: 'u-fis', autor_nome: 'Linaldo Nascimento', autor_area: 'fisio', texto: 'Joelho esquerdo respondeu bem. Liberado para subida leve esta semana.', criado_em: '2026-11-28T14:00:00Z' }],
  historia_atleta: [{ atleta_id: 'a1', resumo: 'Corre desde 2017 (fictício). Voltou em 2024 depois de uma pausa longa.', importancia: 'É onde ela se reconhece. Treinar é identidade, não só saúde.' }],
  historia_marcos: [{ id: 'hm1', atleta_id: 'a1', tipo: 'marco', quando: '2025', titulo: 'Quebra no último terço de uma prova longa', descricao: 'Saiu com o grupo da frente.', impacto: 'negativo', intensidade: 5, importancia: 'Ainda teme repetir; largada forte é gatilho.', areas: ['fisio', 'treino'], ordem: 0 }, { id: 'hm2', atleta_id: 'a1', tipo: 'fase', quando: '2017–2023', titulo: 'Corrida recreativa', descricao: '', impacto: 'positivo', intensidade: 3, importancia: '', areas: [], ordem: 0 }],
  avisos: [{ id: 'av1', destinatario: 'u-adm', atleta_id: 'a1', tabela: 'recados', operacao: 'INSERT', titulo: 'Novo recado no mural — Carolina Mendes', detalhe: 'Joelho esquerdo respondeu bem.', link: '#/a/a1/mural', autor_nome: 'Linaldo Nascimento', lido_em: null, criado_em: '2026-11-28T14:00:00Z' }],
  provas_distancias: [{ id: 'pd1', catalogo_id: 'pc2', nome: 'PTR 55', km: 53, dplus: 3200, fonte: 'site oficial, edição 2027', ordem: 2 }, { id: 'pd2', catalogo_id: 'pc2', nome: 'PTR 25', km: 25, dplus: 750, fonte: 'site oficial, edição 2027', ordem: 4 }],
  prescricoes: [
    { id: 'pr-f1', atleta_id: 'a1', area: 'fisio', titulo: 'Protocolo excêntrico — tibial posterior', inicio: '2026-11-28', fim: null, ativa: true, autor_id: 'u-fis', autor_nome: 'Linaldo Nascimento', documento_id: null,
      texto: 'Fazer depois do treino leve ou em dia de descanso. Dor até 3 de 10 é aceitável; acima disso, pare e me avise.',
      itens: [{ nome: 'Elevação de panturrilha excêntrica (unilateral, degrau)', series: '3', reps: '15', carga: 'peso do corpo', frequencia: 3, obs: 'Descida em 3 segundos', video: 'https://exemplo.com' },
        { nome: 'Ponte unilateral', series: '3', reps: '12 cada lado', carga: '', frequencia: 3, obs: 'Lado esquerdo primeiro' },
        { nome: 'Equilíbrio unipodal em superfície instável', series: '3', reps: '40 s', carga: '', frequencia: 3, obs: '' }] },
    { id: 'pr-n1', atleta_id: 'a1', area: 'nutri', titulo: 'Plano alimentar — fase de base', inicio: '2026-11-22', fim: null, ativa: true, autor_id: 'u-nut', autor_nome: 'Moacir Almeida', documento_id: 'd2', texto: null,
      itens: { refeicoes: [{ horario: '5h30', nome: 'Pré-treino', conteudo: '1 banana + 1 fatia de pão com mel' }, { horario: '8h', nome: 'Café da manhã', conteudo: '2 ovos, pão integral, fruta, café' }, { horario: '12h30', nome: 'Almoço', conteudo: 'Prato: metade legumes, 1/4 proteína, 1/4 carboidrato' }],
        treino: { pre: 'Carboidrato simples 30 a 60 min antes.', durante: 'Acima de 75 min: 30 a 60 g de carboidrato por hora (gel ou bebida).', pos: 'Proteína + carboidrato em até 1 h.', hidratacao: '500 ml por hora de treino; mais no calor.' },
        suplementos: [{ nome: 'Creatina', dose: '3 g', quando: 'Diário, qualquer horário' }] } }],
  prescricao_registros: [{ id: 'prr1', prescricao_id: 'pr-f1', atleta_id: 'a1', data: segundaDeDemo(0) }, { id: 'prr2', prescricao_id: 'pr-f1', atleta_id: 'a1', data: segundaDeDemo(-5) }, { id: 'prr3', prescricao_id: 'pr-f1', atleta_id: 'a1', data: segundaDeDemo(-3) }, { id: 'prr4', prescricao_id: 'pr-n1', atleta_id: 'a1', data: new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10), item: 0, feito: true, obs: 'Comi na padaria: pão na chapa com manteiga e café com leite. Sem a fruta.' }],
  prescricao_comentarios: [{ id: 'pc1', prescricao_id: 'pr-n1', atleta_id: 'a1', data: '2026-11-29', evento: 'Longão 22 km na Tijuca', texto: 'Gel a cada 40 min funcionou bem. Faltou água no último terço e o estômago pesou no final.', autor_id: 'u-at1', criado_em: '2026-11-29T15:00:00Z' }],
  notas_profissionais: [{ id: 'np1', atleta_id: 'a1', alvo_tipo: 'exame_sono', alvo_id: 'es1', para: 'equipe', texto: 'Sono é ponto forte. Atenção à véspera de prova: ansiedade encurta o sono. Treino forte cedo, só com 7 h dormidas.', autor_id: 'u-son', autor_nome: 'Ernesto Loureiro' }],
  recuperacao_sessoes: [{ id: 'rs1', atleta_id: 'a1', data: new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10), tipo: 'liberacao', regioes: 'panturrilhas e posterior de coxa', duracao_min: 50, origem: 'profissional', autor_id: 'u-fis', autor_nome: 'Linaldo Nascimento' }, { id: 'rs2', atleta_id: 'a1', data: new Date(Date.now() - 9 * 864e5).toISOString().slice(0, 10), tipo: 'massagem', obs: 'Massagem no clube, depois do longão.', origem: 'atleta', autor_id: 'u-at1', autor_nome: 'Carolina Mendes' }],
  avaliacoes_fisio: [
    { id: 'af1', atleta_id: 'a1', data: '2026-10-20', tipo: 'avaliacao', queixa: 'Dor na lateral do joelho direito no fim dos longões.', dor_local: 'Lateral do joelho direito', dor_nivel: 4, dor_piora: 'descida e depois de 15 km', achados: 'Teste de Ober positivo à direita. Queda de pelve no agachamento unipodal direito.', forca: [{ teste: 'Panturrilha unilateral até a falha', dir: 18, esq: 24, un: 'reps' }, { teste: 'Ponte unilateral', dir: 15, esq: 20, un: 'reps' }, { teste: 'Prancha lateral', dir: 35, esq: 45, un: 's' }], hipotese: 'Sobrecarga da banda iliotibial por fraqueza de glúteo médio direito.', conduta: 'Fortalecimento de glúteo médio 3x/semana; liberação semanal.', liberacao: 'restricoes', restricoes: 'Sem descida técnica; longão até 14 km.', reavaliar_em: '2026-11-25', autor_id: 'u-fis', autor_nome: 'Linaldo Nascimento' },
    { id: 'af2', atleta_id: 'a1', data: '2026-11-25', tipo: 'reavaliacao', queixa: 'Sem dor nos últimos 10 dias.', dor_local: 'Lateral do joelho direito', dor_nivel: 1, achados: 'Ober negativo. Agachamento unipodal estável.', forca: [{ teste: 'Panturrilha unilateral até a falha', dir: 23, esq: 25, un: 'reps' }, { teste: 'Ponte unilateral', dir: 19, esq: 21, un: 'reps' }, { teste: 'Prancha lateral', dir: 44, esq: 47, un: 's' }], hipotese: 'Quadro resolvido; manter prevenção.', conduta: 'Fortalecimento 2x/semana; reavaliação antes do pico.', liberacao: 'liberado', restricoes: 'Voltar a descida técnica aos poucos nas próximas 2 semanas.', reavaliar_em: '2027-02-04', autor_id: 'u-fis', autor_nome: 'Linaldo Nascimento' }],
  ciclo_perfil: [{ atleta_id: 'a1', situacao: 'regular', duracao_ciclo: 28, duracao_menstruacao: 5, contraceptivo: 'Nenhum', sintomas_habituais: 'Cólica forte no 1º e 2º dia; fico sem energia. Do 3º dia em diante treino normal.', compartilhar: true }],
  ciclo_registros: [
    { id: 'cr1', atleta_id: 'a1', inicio: new Date(Date.now() - 24 * 864e5).toISOString().slice(0, 10), fim: new Date(Date.now() - 20 * 864e5).toISOString().slice(0, 10), colica: 7, sintomas: ['colica', 'cansaco', 'fluxo_intenso'], impacto: 'reduzir', obs: 'Cortei o intervalado de terça.' },
    { id: 'cr2', atleta_id: 'a1', inicio: new Date(Date.now() - 51 * 864e5).toISOString().slice(0, 10), fim: new Date(Date.now() - 46 * 864e5).toISOString().slice(0, 10), colica: 8, sintomas: ['colica', 'dor_lombar'], impacto: 'reduzir', obs: null },
    { id: 'cr3', atleta_id: 'a1', inicio: new Date(Date.now() - 80 * 864e5).toISOString().slice(0, 10), fim: new Date(Date.now() - 76 * 864e5).toISOString().slice(0, 10), colica: 1, sintomas: ['tudo_bem'], impacto: 'normal', obs: null }],
  exames_sono: [{ id: 'es1', atleta_id: 'a1', data: '2026-11-10', tipo: 'polissonografia', autor_id: 'u-son', autor_nome: 'Ernesto Loureiro', documento_id: null,
    indicadores: { ido: 3.1, spo2_90: 0, spo2_min: 91, spo2_media: 95, dessaturacoes: 22, carga_hipoxica: 17, sono_total: 388.5, latencia: 14.5, acordado: 29.5, eficiencia: 89, fc_min: 41, fc_media: 64, fc_max: 116, risco_fa: 'Baixo', ronco: 6, ronco_baixo: 4, ronco_medio: 1.5, ronco_alto: 0.5, fc_hist: { lt50: 1, f50: 17, f60: 64, f70: 16, f80: 1, f90: 0.5, f100: 0.3, gt109: 0.2 } },
    conclusao: 'Exame normal (IDO 3,1/hora), nas condições descritas.', leitura: 'Seu sono não tem apneia: a respiração e o oxigênio ficaram normais a noite toda. Você dorme cerca de 6h30 e acorda pouco. Para a fase de volume, o ponto a ganhar é dormir mais 30 a 45 minutos por noite.' }],
  avaliacao_fotos: [
    { id: 'fo1', atleta_id: 'a1', data: '2026-11-20', angulo: 'frente', caminho: 'a1/f1.jpg' }, { id: 'fo2', atleta_id: 'a1', data: '2026-11-20', angulo: 'costas', caminho: 'a1/f2.jpg' },
    { id: 'fo3', atleta_id: 'a1', data: '2026-11-20', angulo: 'perfil_direito', caminho: 'a1/f3.jpg' }, { id: 'fo4', atleta_id: 'a1', data: '2026-11-20', angulo: 'perfil_esquerdo', caminho: 'a1/f4.jpg' }],
  avaliacoes_fisicas: [{ id: 'av0', atleta_id: 'a1', data: '2026-09-15', peso_kg: 60.9, altura_cm: 165, cintura_cm: 74, triceps: 17, biceps: 8, panturrilha: 12, subescapular: 13, peitoral: 9, axilar_media: 11, suprailiaca: 15, abdominal: 20, coxa: 24, avaliador_id: 'u-adm', avaliador_nome: 'Daiane Santos' }, { id: 'av1', atleta_id: 'a1', data: '2026-11-20', peso_kg: 58.4, altura_cm: 165, triceps: 14, biceps: 6, panturrilha: 10, subescapular: 11, peitoral: 7, axilar_media: 9, suprailiaca: 12, abdominal: 16, coxa: 21, cintura_cm: 71, avaliador_id: 'u-adm', avaliador_nome: 'Daiane Santos', observacoes: 'Avaliação inicial, feita no Rio.' }],
  produtos: [
    { id: 'pr-pil', nome: 'Piloto pro bono', tipo: 'pacote', descricao: 'Pacote da fase de testes: todos os serviços.', direitos: ['planejamento','mentoria','perfil','treino','fisio','nutri','sono','recuperacao','coletivo'], ativo: true, ordem: 1 },
    { id: 'pr-ess', nome: 'Essencial (exemplo)', tipo: 'pacote', descricao: 'Planejamento + treino + coletivos.', direitos: ['planejamento','treino','coletivo'], ativo: true, ordem: 2, preco: null },
    { id: 'pr-pla', nome: 'Planejamento anual', tipo: 'avulso', descricao: 'Planejamento da temporada completa.', direitos: ['planejamento'], ativo: true, ordem: 10 },
    { id: 'pr-prv', nome: 'Planejamento de prova', tipo: 'avulso', descricao: 'Estratégia para uma prova específica.', direitos: ['planejamento'], ativo: true, ordem: 11 },
    { id: 'pr-ene', nome: 'Identificação de perfil (Eneagrama)', tipo: 'avulso', descricao: 'Identificação e devolutiva do perfil.', direitos: ['perfil'], ativo: true, ordem: 12 },
    { id: 'pr-fis', nome: 'Sessão de fisioterapia', tipo: 'avulso', descricao: 'Atendimento com o fisioterapeuta parceiro.', direitos: ['fisio'], ativo: true, ordem: 13 },
    { id: 'pr-son', nome: 'Exame do sono', tipo: 'avulso', descricao: 'Avaliação de sono e miofuncional.', direitos: ['sono'], ativo: true, ordem: 14 },
  ],
  atleta_produtos: [
    { id: 'ap1', atleta_id: 'a1', produto_id: 'pr-ess', inicio: '2026-11-01', fim: null, observacao: 'Pro bono (teste)' },
    { id: 'ap2', atleta_id: 'a1', produto_id: 'pr-fis', inicio: '2026-11-01', fim: null },
    { id: 'ap3', atleta_id: 'a1', produto_id: 'pr-ene', inicio: '2026-11-15', fim: null },
    { id: 'ap4', atleta_id: 'a2', produto_id: 'pr-pil', inicio: '2026-11-01', fim: null },
    { id: 'ap5', atleta_id: 'a3', produto_id: 'pr-pla', inicio: '2026-11-01', fim: null },
  ],
  parceiros_atleta: [{ id: 'pa1', atleta_id: 'a1', parceiro_id: 'u-par', resumo: 'Objetivo: Paraty 53k em setembro. Fase de base até fevereiro, volume subindo. Preciso que você observe a ingestão de carboidrato nos longões de sábado.', ativo: true, atualizado_em: '2026-11-29T10:00:00Z' }],
  atualizacoes_parceiro: [{ id: 'up1', atleta_id: 'a1', parceiro_id: 'u-par', parceiro_nome: 'Renata Lopes', texto: 'Ajustei o café da manhã de sábado: +40 g de carboidrato antes do longão.', link: 'https://exemplo.com', lido_em: null, criado_em: new Date(Date.now() - 864e5).toISOString() }],
  eventos: [
    { id: 'e1', titulo: 'In-trail Floresta da Tijuca', tema: 'Técnica de descida', distancia_km: 12.5, altimetria_m: 650, data: dia(6), hora: '06:30:00', local: 'Estacionamento da Cascatinha', condutor_id: 'u-adm', vagas: 12, publicado: true, descricao: 'Levar 500 ml de água e lanterna. Nível intermediário. 2h.' },
    { id: 'e2', titulo: 'Treino de subida', tema: 'Força em rampa', data: dia(13), hora: '07:00:00', local: 'Vista Chinesa', condutor_id: 'u-tre', vagas: null, publicado: true },
    { id: 'e0', titulo: 'Longão coletivo', data: dia(-7), local: 'Aterro do Flamengo', condutor_id: 'u-tre', vagas: 20, publicado: true },
  ],
  inscricoes: [
    { evento_id: 'e1', atleta_id: 'a2', status: 'confirmado', presente: null },
    { evento_id: 'e0', atleta_id: 'a1', status: 'confirmado', presente: true },
  ],
  convites: [{ email: 'treinador.novo@assessoria.com', nome: 'Paula Reis', papel: 'profissional', area: 'treino', organizacao: 'Assessoria Trilha Alta', usado_em: null }],
  atletas: [
    { id: 'a1', usuario_id: 'u-at1', nome: 'Carolina Mendes', email: 'carolina@exemplo.com', telefone: '21 90000-0001', nascimento: '1989-04-12', sexo: 'F', cidade: 'Rio de Janeiro', modalidade: 'trail', categoria: 'F35', plano: 'temporada', condicao: 'probono', status: 'ativo', inicio: '2026-12-01', fim: '2027-09-30',
      objetivo: 'Completar o Paraty 53k (set/2027) forte no último terço, sem repetir a quebra da prova de 2026.', historico: 'Tendinopatia no tibial posterior esquerdo em 2025, tratada. Três provas de 21 a 30 km em trilha.', rotina: 'Trabalha 9h às 18h. Treina cedo; sábado é o dia do longão. Dois filhos.',
      treinador_nome: null, treinador_assessoria: null, treino_origem: 'treinador', consentimento_lgpd_em: '2026-11-29T15:00:00Z', consentimento_fotos_em: '2026-11-29T15:05:00Z', indicado_por: 'Renata Lopes (Nutri da Assessoria Ritmo)', outros_profissionais: 'Ana Souza — liberação miofascial — (21) 90000-0000',
      marcas: { testes: { '3k': { tempo: '13:05', data: '2026-10' } }, rua: { '10k': { tempo: '49:40', data: '2026-06', prova: 'Corrida Night Run', tipo: 'oficial' }, '21k': { tempo: '1:52:30', data: '2024-08', prova: 'Meia do Rio', tipo: 'oficial' } }, trail: [{ prova: 'XTerra Mangaratiba', km: 21, dplus: 900, tempo: '3:05:00', colocacao: '8ª geral', data: '2026-10' }], indices: { utmb: '480 (20K)' }, fisio: { fc_max: 186 }, atualizado_em: '2026-11-29T15:00:00Z' },
      marcas_cadastro: { rua: { '10k': { tempo: '51:20', data: '2026-03', tipo: 'oficial' } }, atualizado_em: '2026-11-20T15:00:00Z' } },
    { id: 'a2', usuario_id: null, nome: 'Rafael Torres', email: 'rafael@exemplo.com', nascimento: '1984-08-20', sexo: 'M', modalidade: 'asfalto', categoria: 'M40', plano: 'anual', condicao: 'probono', status: 'ativo', inicio: '2026-12-01',
      objetivo: 'Baixar a maratona de 3h28 para sub 3h15 na Maratona do Rio.', historico: 'Sem lesões recentes. Platô há 2 anos.', treinador_nome: 'Gustavo Faria', treinador_assessoria: 'Equipe Pace 42', treinador_contato: 'via Instagram' },
    { id: 'a4', usuario_id: 'u-at4', nome: 'lucas', email: 'lucas@exemplo.com', status: 'pre_cadastro', condicao: 'pago', consentimento_lgpd_em: null },
    { id: 'a5', usuario_id: null, nome: 'Marina Costa', email: 'marina@exemplo.com', status: 'em_analise', condicao: 'pago', nascimento: '1979-03-10', sexo: 'F', modalidade: 'trail', cadastro_enviado_em: new Date(Date.now()-36e5).toISOString(),
      objetivo: 'Completar a primeira ultra (50k) em 2027.', provas_alvo: 'XTerra Ilhabela 50k — novembro/2027', historico: 'Corre há 6 anos; 4 meias e 1 maratona (4h12).', treino_atual: '4x por semana, ~45 km, planilha da assessoria.', saude: 'Fascite plantar em 2024, resolvida.', rotina: 'Advogada, horários flexíveis de manhã.', como_conheceu: 'Instagram' },
    { id: 'a3', usuario_id: null, nome: 'Juliana Prado', email: 'juliana@exemplo.com', modalidade: 'ambos', plano: 'continuo', condicao: 'probono', status: 'ativo', inicio: '2026-12-01', objetivo: 'Organizar a temporada e voltar a correr sem dor.' },
  ],
  vinculos: [
    { id: 'v1', atleta_id: 'a1', profissional_id: 'u-tre', area: 'treino', ativo: true, inicio: '2026-12-01' },
    { id: 'v2', atleta_id: 'a1', profissional_id: 'u-fis', area: 'fisio', ativo: true, inicio: '2026-12-01' },
    { id: 'v3', atleta_id: 'a1', profissional_id: 'u-nut', area: 'nutri', ativo: true, inicio: '2026-12-01' },
    { id: 'v4', atleta_id: 'a1', profissional_id: 'u-son', area: 'sono', ativo: true, inicio: '2026-12-01' },

    { id: 'v5', atleta_id: 'a2', profissional_id: 'u-fis', area: 'fisio', ativo: true, inicio: '2026-12-02' },

  ],
  briefings: [
    { id: 'b1', atleta_id: 'a1', area: 'fisio', conteudo: 'Ela tende a esconder dor para não "atrasar o plano". Pergunte de forma objetiva (0 a 10) e registre. Explique o porquê de cada restrição: ordem sem motivo gera resistência.', atualizado_em: '2026-11-29T10:00:00Z' },
    { id: 'b2', atleta_id: 'a1', area: 'treino', conteudo: 'Rende mais em treinos desafiadores em grupo. Evite planilha genérica: ela precisa ver a lógica do bloco. Sinal de alerta: quando para de comentar os treinos.', atualizado_em: '2026-11-29T10:00:00Z' },
    { id: 'b4', atleta_id: 'a1', area: 'sono', conteudo: '', atualizado_em: '2026-12-01T10:00:00Z', campos: {
      prioridade: 'Avaliar a qualidade do sono nas semanas de maior volume (jan–mar) e na véspera da WTR Tijuca. Ela relata despertares às 4h.',
      comunicacao: 'Explique em duas frases o impacto do sono na recuperação. Ela segue quando entende o porquê e vê o número melhorar.',
      evitar: 'Mudar várias coisas na rotina ao mesmo tempo. Uma orientação por vez, com duas semanas para testar.',
      avisar: 'Menos de 6 h por 3 noites seguidas, suspeita de apneia ou sono ruim na semana da prova.' } },
    { id: 'b3', atleta_id: 'a1', area: 'nutri', conteudo: 'Estratégia simples e escrita. Ela abandona protocolos com muitas regras.', atualizado_em: '2026-11-29T10:00:00Z' },
  ],
  questionario_itens: [{"questionario": "investigando", "ordem": 1, "rotulo": "Escolha a opção com que você mais se identifica:", "letra": "A", "texto": "Frase fictícia A da pergunta 1 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 1, "rotulo": "Escolha a opção com que você mais se identifica:", "letra": "B", "texto": "Frase fictícia B da pergunta 1 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 1, "rotulo": "Escolha a opção com que você mais se identifica:", "letra": "C", "texto": "Frase fictícia C da pergunta 1 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 1, "rotulo": "Escolha a opção com que você mais se identifica:", "letra": "D", "texto": "Frase fictícia D da pergunta 1 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 1, "rotulo": "Escolha a opção com que você mais se identifica:", "letra": "E", "texto": "Frase fictícia E da pergunta 1 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 1, "rotulo": "Escolha a opção com que você mais se identifica:", "letra": "F", "texto": "Frase fictícia F da pergunta 1 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 1, "rotulo": "Escolha a opção com que você mais se identifica:", "letra": "G", "texto": "Frase fictícia G da pergunta 1 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 1, "rotulo": "Escolha a opção com que você mais se identifica:", "letra": "H", "texto": "Frase fictícia H da pergunta 1 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 1, "rotulo": "Escolha a opção com que você mais se identifica:", "letra": "I", "texto": "Frase fictícia I da pergunta 1 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 2, "rotulo": "Concordo que...", "letra": "A", "texto": "Frase fictícia A da pergunta 2 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 2, "rotulo": "Concordo que...", "letra": "B", "texto": "Frase fictícia B da pergunta 2 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 2, "rotulo": "Concordo que...", "letra": "C", "texto": "Frase fictícia C da pergunta 2 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 2, "rotulo": "Concordo que...", "letra": "D", "texto": "Frase fictícia D da pergunta 2 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 2, "rotulo": "Concordo que...", "letra": "E", "texto": "Frase fictícia E da pergunta 2 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 2, "rotulo": "Concordo que...", "letra": "F", "texto": "Frase fictícia F da pergunta 2 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 2, "rotulo": "Concordo que...", "letra": "G", "texto": "Frase fictícia G da pergunta 2 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 2, "rotulo": "Concordo que...", "letra": "H", "texto": "Frase fictícia H da pergunta 2 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 2, "rotulo": "Concordo que...", "letra": "I", "texto": "Frase fictícia I da pergunta 2 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 3, "rotulo": "Em geral...", "letra": "A", "texto": "Frase fictícia A da pergunta 3 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 3, "rotulo": "Em geral...", "letra": "B", "texto": "Frase fictícia B da pergunta 3 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 3, "rotulo": "Em geral...", "letra": "C", "texto": "Frase fictícia C da pergunta 3 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 3, "rotulo": "Em geral...", "letra": "D", "texto": "Frase fictícia D da pergunta 3 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 3, "rotulo": "Em geral...", "letra": "E", "texto": "Frase fictícia E da pergunta 3 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 3, "rotulo": "Em geral...", "letra": "F", "texto": "Frase fictícia F da pergunta 3 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 3, "rotulo": "Em geral...", "letra": "G", "texto": "Frase fictícia G da pergunta 3 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 3, "rotulo": "Em geral...", "letra": "H", "texto": "Frase fictícia H da pergunta 3 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 3, "rotulo": "Em geral...", "letra": "I", "texto": "Frase fictícia I da pergunta 3 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 4, "rotulo": "Sinto que...", "letra": "A", "texto": "Frase fictícia A da pergunta 4 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 4, "rotulo": "Sinto que...", "letra": "B", "texto": "Frase fictícia B da pergunta 4 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 4, "rotulo": "Sinto que...", "letra": "C", "texto": "Frase fictícia C da pergunta 4 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 4, "rotulo": "Sinto que...", "letra": "D", "texto": "Frase fictícia D da pergunta 4 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 4, "rotulo": "Sinto que...", "letra": "E", "texto": "Frase fictícia E da pergunta 4 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 4, "rotulo": "Sinto que...", "letra": "F", "texto": "Frase fictícia F da pergunta 4 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 4, "rotulo": "Sinto que...", "letra": "G", "texto": "Frase fictícia G da pergunta 4 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 4, "rotulo": "Sinto que...", "letra": "H", "texto": "Frase fictícia H da pergunta 4 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 4, "rotulo": "Sinto que...", "letra": "I", "texto": "Frase fictícia I da pergunta 4 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 5, "rotulo": "Percebo que...", "letra": "A", "texto": "Frase fictícia A da pergunta 5 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 5, "rotulo": "Percebo que...", "letra": "B", "texto": "Frase fictícia B da pergunta 5 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 5, "rotulo": "Percebo que...", "letra": "C", "texto": "Frase fictícia C da pergunta 5 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 5, "rotulo": "Percebo que...", "letra": "D", "texto": "Frase fictícia D da pergunta 5 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 5, "rotulo": "Percebo que...", "letra": "E", "texto": "Frase fictícia E da pergunta 5 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 5, "rotulo": "Percebo que...", "letra": "F", "texto": "Frase fictícia F da pergunta 5 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 5, "rotulo": "Percebo que...", "letra": "G", "texto": "Frase fictícia G da pergunta 5 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 5, "rotulo": "Percebo que...", "letra": "H", "texto": "Frase fictícia H da pergunta 5 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 5, "rotulo": "Percebo que...", "letra": "I", "texto": "Frase fictícia I da pergunta 5 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 6, "rotulo": "Sei que...", "letra": "A", "texto": "Frase fictícia A da pergunta 6 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 6, "rotulo": "Sei que...", "letra": "B", "texto": "Frase fictícia B da pergunta 6 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 6, "rotulo": "Sei que...", "letra": "C", "texto": "Frase fictícia C da pergunta 6 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 6, "rotulo": "Sei que...", "letra": "D", "texto": "Frase fictícia D da pergunta 6 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 6, "rotulo": "Sei que...", "letra": "E", "texto": "Frase fictícia E da pergunta 6 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 6, "rotulo": "Sei que...", "letra": "F", "texto": "Frase fictícia F da pergunta 6 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 6, "rotulo": "Sei que...", "letra": "G", "texto": "Frase fictícia G da pergunta 6 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 6, "rotulo": "Sei que...", "letra": "H", "texto": "Frase fictícia H da pergunta 6 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 6, "rotulo": "Sei que...", "letra": "I", "texto": "Frase fictícia I da pergunta 6 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 7, "rotulo": "Na verdade...", "letra": "A", "texto": "Frase fictícia A da pergunta 7 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 7, "rotulo": "Na verdade...", "letra": "B", "texto": "Frase fictícia B da pergunta 7 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 7, "rotulo": "Na verdade...", "letra": "C", "texto": "Frase fictícia C da pergunta 7 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 7, "rotulo": "Na verdade...", "letra": "D", "texto": "Frase fictícia D da pergunta 7 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 7, "rotulo": "Na verdade...", "letra": "E", "texto": "Frase fictícia E da pergunta 7 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 7, "rotulo": "Na verdade...", "letra": "F", "texto": "Frase fictícia F da pergunta 7 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 7, "rotulo": "Na verdade...", "letra": "G", "texto": "Frase fictícia G da pergunta 7 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 7, "rotulo": "Na verdade...", "letra": "H", "texto": "Frase fictícia H da pergunta 7 (o texto real fica só no banco)."}, {"questionario": "investigando", "ordem": 7, "rotulo": "Na verdade...", "letra": "I", "texto": "Frase fictícia I da pergunta 7 (o texto real fica só no banco)."}, {"questionario": "riso", "ordem": 0, "rotulo": "Instruções", "letra": "-", "texto": "Escolha o parágrafo que melhor descreve suas atitudes até hoje.\nNão precisa concordar com cada palavra: vale o tom geral.\nNão analise demais: siga a primeira impressão."}, {"questionario": "riso", "ordem": 1, "rotulo": "Grupo I", "letra": "A", "texto": "Parágrafo fictício A. Aqui entra um parágrafo de umas cinco linhas descrevendo um jeito de ser, com atitudes e motivações; o texto real fica só no banco e não vai para o repositório público."}, {"questionario": "riso", "ordem": 1, "rotulo": "Grupo I", "letra": "B", "texto": "Parágrafo fictício B. Aqui entra um parágrafo de umas cinco linhas descrevendo um jeito de ser, com atitudes e motivações; o texto real fica só no banco e não vai para o repositório público."}, {"questionario": "riso", "ordem": 1, "rotulo": "Grupo I", "letra": "C", "texto": "Parágrafo fictício C. Aqui entra um parágrafo de umas cinco linhas descrevendo um jeito de ser, com atitudes e motivações; o texto real fica só no banco e não vai para o repositório público."}, {"questionario": "riso", "ordem": 2, "rotulo": "Grupo II", "letra": "X", "texto": "Parágrafo fictício X. Aqui entra um parágrafo de umas cinco linhas descrevendo um jeito de ser, com atitudes e motivações; o texto real fica só no banco e não vai para o repositório público."}, {"questionario": "riso", "ordem": 2, "rotulo": "Grupo II", "letra": "Y", "texto": "Parágrafo fictício Y. Aqui entra um parágrafo de umas cinco linhas descrevendo um jeito de ser, com atitudes e motivações; o texto real fica só no banco e não vai para o repositório público."}, {"questionario": "riso", "ordem": 2, "rotulo": "Grupo II", "letra": "Z", "texto": "Parágrafo fictício Z. Aqui entra um parágrafo de umas cinco linhas descrevendo um jeito de ser, com atitudes e motivações; o texto real fica só no banco e não vai para o repositório público."}],
  questionario_chave: [{ questionario: 'riso', chave: 'AX', perfil: 7 }, { questionario: 'investigando', chave: 'A', perfil: 9 }],
  eneagrama_tipos: [{ perfil: 7, nome: 'Tipo fictício sete', caracteristicas: 'traço a, traço b, traço c', resumo: 'Resumo fictício do tipo 7.', investigar: [9, 3, 2] }, { perfil: 9, nome: 'Tipo fictício nove', caracteristicas: 'traço x', resumo: 'Resumo fictício do tipo 9.', investigar: [6, 2, 7] }],
  questionario_respostas: [{ atleta_id: 'a1', questionario: 'investigando', respostas: { 1: ['A'], 2: ['A'] }, concluido_em: null }, { atleta_id: 'a1', questionario: 'riso', respostas: { 1: ['A'], 2: ['X'] }, concluido_em: '2026-11-20T10:00:00Z' }],
  perfil_atleta: [{ atleta_id: 'a1', quem_voce_e: "Você é alguém que entra inteira no que escolhe. A corrida não é um hobby que ocupa o fim de semana: é o lugar onde você se reconhece, onde o corpo e a cabeça trabalham juntos e a vida fica mais simples por algumas horas.\n\nVocê decide rápido e confia no que sente. Isso é uma força enorme na trilha, onde o terreno muda a cada curva e quem trava na dúvida perde o ritmo. O mesmo impulso, sem um plano combinado antes, vira pressa: você entra no ritmo dos outros, aceita convite para prova fora do ciclo e só percebe o custo dias depois.\n\n**O que mais ajuda você:** estrutura combinada com antecedência, um motivo claro para cada treino e espaço para viver a experiência sem transformar tudo em teste. Quando essas três coisas estão no lugar, você rende acima do que imagina.", voce_na_prova: "Na largada, a energia do grupo puxa você para frente. Os primeiros quilômetros parecem fáceis e é justamente aí que mora o risco: o ritmo de conversa some sem você perceber.\n\n- Antes da largada, combine com você mesma o ritmo dos primeiros 5 km e escreva no braço.\n- Do km 5 ao km 15, corra pelo esforço, não pelo relógio: Z2 dá para conversar.\n- Depois do meio da prova, sim, você pode escolher acelerar.\n\nQuando aperta, você tende a esconder a dor e acelerar para acabar logo. Nessas horas, troque a pergunta \"quanto falta?\" por \"o que eu preciso agora: água, comida ou caminhar 1 minuto?\". Essa pergunta devolve você ao plano.", pontos_cegos: 'Aceitar convite para prova fora do ciclo no impulso, e só depois somar a conta no corpo.', motivacao: 'Viver a experiência por inteiro, em movimento e em companhia.', recurso: 'Presença e profundidade: um ciclo de cada vez.', perguntas_pre: 'Esse ritmo é o meu plano ou é a energia da largada?\nEssa prova serve à prova-alvo?', perguntas_pos: 'Eu terminei o que comecei neste ciclo antes de abrir o próximo?' }],
  perfil_equipe: [{ atleta_id: 'a1', perfil_terceira: { quem_voce_e: 'Entra inteira no que escolhe. A corrida é o lugar onde ela se reconhece, onde corpo e cabeça trabalham juntos.\n\nDecide rápido e confia no que sente: força na trilha, onde o terreno muda a cada curva. Sem plano combinado antes, o impulso vira pressa: entra no ritmo dos outros e aceita prova fora do ciclo.\n\n**O que mais ajuda:** estrutura combinada com antecedência e um motivo claro para cada treino.', pontos_cegos: 'Aceita convite para prova fora do ciclo no impulso e só depois soma a conta no corpo.', voce_na_prova: 'Na largada, a energia do grupo puxa ela para frente e o ritmo de conversa some sem ela perceber. Quando aperta, tende a esconder a dor e acelerar para acabar logo. Pergunte o que ela precisa agora: água, comida ou caminhar 1 minuto.' }, padrao_adesao: 'faz_mais', padrao_adesao_obs: 'Em semana boa, acrescenta km no longão sem avisar. Confira o volume real toda segunda e explique o porquê do limite.', por_fase: '**Base (dez–jan):** quer volume antes da hora; segure o longão no combinado.\n**Específico (fev):** responde bem a treino de subida com objetivo claro.\n**Polimento (mar):** ansiedade sobe; reduza mudanças de última hora.', como_funciona: 'Decide rápido e pelo impulso. Rende mais com estrutura combinada antes; mudança de última hora vira ansiedade.', como_trabalhar: 'Explique o porquê de cada ajuste e combine o plano com antecedência. Feedback direto, sem rodeio.', como_lidar: 'Sob pressão tende a esconder dor e acelerar com o grupo. Pergunte de forma objetiva (0 a 10) e traga de volta para o plano.', instrucao_circulos: 'Rende mais em grupo; cuidar para o ritmo do grupo não substituir o plano.', foco_predominante: 'Grupo e conexão', estagio_consciencia: 'Moderado-saudável', pacote_recomendado: 'Essencial',
    contexto: 'Treina para completar forte o Paraty 53k. Já quebrou no último terço de uma prova de 2026 por sair rápido demais com o grupo da frente.',
    perfil_comportamental: 'Decide pelo impulso e processa depois. Funciona muito bem com estrutura antecipada; mudança de última hora vira ansiedade.',
    pontos_atencao: '▸ Tende a esconder dor para não atrasar o plano.\n▸ Ação sem reserva calculada em prova.\n▸ Precisa entender o porquê de cada orientação.',
    proximos_passos: 'Revisar este perfil após o primeiro bloco de base e após a prova B de maio.', atualizado_em: '2026-11-29T10:00:00Z' }],
  diagnosticos: [{ atleta_id: 'a1', data_entrevista: '2026-11-20', auto_observacao_inicio: '2026-11-21', devolutiva_data: '2026-11-28', hipoteses: '(exemplo fictício)', eixo_prova: 'Sai rápido demais quando está no grupo da frente.', notas_internas: 'Campo visível só para a administração.' }],
  planos: [{ id: 'p1', atleta_id: 'a1', titulo: 'Temporada 2027', periodo_inicio: '2026-12-01', periodo_fim: '2027-09-30', visivel_atleta: true, atualizado_em: '2026-11-29T10:00:00Z',
    conteudo: "1. OBJETIVO\nParaty 53k em setembro, com o último terço mais forte que o primeiro.\n\n2. PROVAS DA TEMPORADA\n13/03 · WTR Floresta da Tijuca · Preparatória · 21 km · 1090 m D+\n01/05 · WTR Arraial do Cabo · Prova-treino · 21 km\n10/09 · Paraty by UTMB 53k · Alvo · 53 km · 2900 m D+\n\n3. SEMANA-TIPO\nSeg · Descanso ou mobilidade\nTer · Intervalado na subida\nQua · Força com o Linaldo\nQui · Rodagem leve\nSáb · Longão na trilha\nDom · Regenerativo\n\n4. FASES\nBASE — dezembro a fevereiro\n• Volume progressivo e força 2x por semana.\n• Check-in semanal obrigatório.\nESPECÍFICO — março a maio\n• Subidas longas e técnica de descida.\n\n5. CALENDÁRIO\nDEZ/26 · Teste de 3 km · Avaliação física\nJAN/27 · Primeiro longão de 2h · Revisão de nutrição\nFEV/27 · Revisão da fase de base\nMAR/27 · WTR FLORESTA 13/03 · Ajuste de tênis de trilha" }],
  provas: [
    { id: 'pr1', atleta_id: 'a1', nome: 'Paraty by UTMB 53k', data: '2027-09-10', local: 'Paraty/RJ', distancia_km: 53, altimetria_m: 2900, prioridade: 'A', meta: 'Terminar forte; ritmo controlado até o km 35.', estrategia: 'Até o km 35: frequência cardíaca abaixo de 150 nas subidas, caminhada ativa acima de 12% de inclinação.\nNutrição: 60 g de carboidrato por hora, gel a cada 40 min.\nPlano B: se a panturrilha travar, reduzir para caminhada nas descidas técnicas.' },
    { id: 'pr6', atleta_id: 'a1', nome: 'WTR Floresta da Tijuca', data: '2027-03-13', distancia_km: 21.28, altimetria_m: 1090, prioridade: 'B' },
    { id: 'pr7', atleta_id: 'a1', nome: 'WTR Arraial do Cabo', data: '2027-05-01', distancia_km: 21, altimetria_m: 740, prioridade: 'C' },
    { id: 'pr8', atleta_id: 'a1', nome: 'La Misión Brasil 35k', data: '2027-08-14', distancia_km: 38.06, altimetria_m: 2520, prioridade: 'B' },
    { id: 'pr2', atleta_id: 'a1', nome: 'Desafio da Serra 25k', data: '2027-05-16', local: 'Petrópolis/RJ', distancia_km: 25, altimetria_m: 1300, prioridade: 'B', meta: 'Testar nutrição e descida.' },
    { id: 'pr4', atleta_id: 'a2', nome: 'Paraty by UTMB 53k', data: '2027-09-10', local: 'Paraty/RJ', distancia_km: 53, prioridade: 'B' },
    { id: 'pr5', atleta_id: 'a3', nome: 'Paraty by UTMB 53k', data: '2027-09-10', local: 'Paraty/RJ', distancia_km: 53, prioridade: 'A' },
    { id: 'pr3', atleta_id: 'a2', nome: 'Maratona do Rio', data: '2027-06-20', local: 'Rio de Janeiro', distancia_km: 42.2, prioridade: 'A', meta: 'Sub 3h15' },
  ],
  relatorios: [
    { id: 'r1', atleta_id: 'a1', autor_id: 'u-fis', autor_nome: 'Linaldo Nascimento', area: 'fisio', data_atendimento: dia(-3), resumo: 'Avaliação inicial. Boa mobilidade de quadril; déficit de força excêntrica no tibial posterior esquerdo.', campos: { avaliacao: 'Teste de ponte unilateral assimétrico (E < D).', conduta: 'Protocolo excêntrico 3x/semana.', restricoes: 'Evitar descidas técnicas longas nas próximas 2 semanas.', proximo: 'Reavaliação em 15 dias.' }, alertas: 'Sem descidas técnicas longas por 2 semanas.', compartilhar_equipe: true, visivel_atleta: true, lido_admin_em: null },
    { id: 'r2', atleta_id: 'a1', autor_id: 'u-tre', autor_nome: 'Bruno Lima', area: 'treino', data_atendimento: dia(-1), resumo: 'Semana 1 do bloco de base concluída.', campos: { fase: 'Base, semana 1 de 6', volume: '38 km; longão de 14 km', execucao: 'Cumpriu 5 de 5 sessões.', ajustes: 'Longão sem descidas técnicas, conforme fisio.' }, compartilhar_equipe: true, visivel_atleta: false, lido_admin_em: null },
    { id: 'r3', atleta_id: 'a1', autor_id: 'u-nut', autor_nome: 'Moacir Almeida', area: 'nutri', data_atendimento: dia(-8), resumo: 'Anamnese alimentar e plano da fase de base.', campos: { estrategia: 'Café da manhã antes do treino cedo; proteína distribuída.', proximo: 'Retorno em 30 dias.' }, compartilhar_equipe: true, visivel_atleta: true, lido_admin_em: '2026-11-25T10:00:00Z' },
  ],
  documentos: [
    { id: 'd9', atleta_id: 'a1', area: 'perfil', tipo: 'relatorio', titulo: 'Relatório de Personalidade', link: 'https://exemplo.com', visivel_atleta: false, visivel_equipe: false, criado_em: '2026-12-02T10:00:00Z', enviado_por: 'u-adm', enviado_por_nome: 'Daiane Santos' },
    { id: 'd1', atleta_id: 'a1', area: 'treino', tipo: 'planilha', titulo: 'Planilha — bloco de base (dez)', link: 'https://exemplo.com', visivel_atleta: true, visivel_equipe: true, criado_em: '2026-11-28T10:00:00Z', enviado_por: 'u-tre', enviado_por_nome: 'Bruno Lima' },
    { id: 'd2', atleta_id: 'a1', area: 'nutri', tipo: 'dieta', titulo: 'Plano alimentar — fase base', link: 'https://exemplo.com', visivel_atleta: true, visivel_equipe: true, criado_em: '2026-11-22T10:00:00Z', enviado_por: 'u-nut', enviado_por_nome: 'Moacir Almeida' },
    { id: 'd3', atleta_id: 'a1', area: 'mental', tipo: 'relatorio', titulo: 'Seu relatório de perfil', link: 'https://exemplo.com', visivel_atleta: true, visivel_equipe: false, criado_em: '2026-11-21T10:00:00Z', enviado_por: 'u-adm', enviado_por_nome: 'Daiane Santos' },
  ],
  checkins: [
    { id: 'c1', atleta_id: 'a1', data: dia(-2), sono: 3, energia: 4, motivacao: 4, carga: 6, dor: 3, comentario: 'Semana boa. Panturrilha esquerda um pouco pesada no sábado.' },
    { id: 'c2', atleta_id: 'a1', data: dia(-9), sono: 2, energia: 3, motivacao: 4, carga: 5, dor: 5, comentario: 'Dormi mal, trabalho pesado.' },
  ],
};
// a prévia recarrega a página na volta do login do intervals.icu: a conexão fica guardada na aba
try { if (sessionStorage.getItem('demo_intervals')) { const c = DB.atletas.find((x) => x.id === 'a1'); c.intervals_id = 'i482913'; c.intervals_conectado_em = sessionStorage.getItem('demo_intervals'); } } catch { /* sem sessionStorage */ }
let uid = 'u-adm';
const eu = () => DB.perfis.find((p) => p.id === uid);
const nomeDe = (id) => DB.perfis.find((p) => p.id === id)?.nome || '';
const atletaDe = (id) => DB.atletas.find((a) => a.id === id);
const direitosDe = (a) => [...new Set(DB.atleta_produtos.filter((x) => x.atleta_id === a && x.inicio <= hojeISO && (!x.fim || x.fim >= hojeISO)).flatMap((x) => DB.produtos.find((p) => p.id === x.produto_id)?.direitos || []))].sort();
function embed(tabela, r) {
  const o = { ...r };
  if ('atleta_id' in r && tabela !== 'atletas') o.atletas = { ...(atletaDe(r.atleta_id) || {}) };
  if (tabela === 'provas_catalogo') o.provas_distancias = (DB.provas_distancias || []).filter((d) => d.catalogo_id === r.id).map((d) => ({ ...d }));
  if (tabela === 'atleta_produtos') o.produtos = { ...(DB.produtos.find((p) => p.id === r.produto_id) || {}) };
  if (tabela === 'parceiros_atleta') { const pp = DB.perfis.find((p) => p.id === r.parceiro_id) || {}; o.perfis = { nome: pp.nome, organizacao: pp.organizacao, area: pp.area }; }
  if (tabela === 'vinculos') o.perfis = { nome: nomeDe(r.profissional_id), organizacao: DB.perfis.find((p) => p.id === r.profissional_id)?.organizacao };
  return o;
}
function visivel(tabela, r) {
  const p = eu(); if (!p) return false;
  if (p.papel === 'admin') return true;
  const meu = DB.atletas.find((a) => a.usuario_id === p.id)?.id;
  const vinc = (a) => DB.vinculos.some((v) => v.ativo && v.atleta_id === a && v.profissional_id === p.id);
  if (tabela === 'notas_profissionais' && p.papel === 'atleta') return r.para === 'atleta' && DB.atletas.some((a) => a.id === r.atleta_id && a.usuario_id === p.id);
  if (tabela === 'avaliacao_fotos') { const at = DB.atletas.find((a) => a.id === r.atleta_id); return !!at?.consentimento_fotos_em && (at.usuario_id === p.id || DB.vinculos.some((v) => v.ativo && v.atleta_id === r.atleta_id && v.profissional_id === p.id && ['nutri', 'treino'].includes(v.area))); }
  if (tabela === 'produtos' || tabela === 'provas_catalogo' || tabela === 'provas_distancias' || tabela === 'questionario_itens') return true;
  if (tabela === 'questionario_chave' || tabela === 'eneagrama_tipos') return false;
  if (tabela === 'planos_marcos') { const pl = DB.planos.find((x) => x.id === r.plano_id); return !!pl && (p.papel !== 'parceiro') && (DB.atletas.find((a) => a.usuario_id === p.id)?.id === pl.atleta_id || DB.vinculos.some((v) => v.ativo && v.atleta_id === pl.atleta_id && v.profissional_id === p.id)); }
  if (p.papel === 'parceiro') return tabela === 'atualizacoes_parceiro' ? r.parceiro_id === p.id : tabela === 'perfis' ? r.id === p.id : false;
  if (p.papel === 'atleta') {
    if (['briefings', 'diagnosticos', 'convites', 'questionario_chave', 'vinculos', 'parceiros_atleta', 'atualizacoes_parceiro', 'perfil_equipe', 'historia_atleta', 'historia_marcos', 'recados', 'avisos'].includes(tabela)) return false;
    if (tabela === 'eventos') return r.publicado;
    if (tabela === 'atletas') return r.id === meu;
    if (tabela === 'perfis') return r.id === p.id;
    if (r.atleta_id !== meu) return false;
    if (tabela === 'relatorios' || tabela === 'documentos' || tabela === 'planos') return r.visivel_atleta || r.enviado_por === p.id;
    return true;
  }
  if (p.papel === 'profissional') {
    if (['diagnosticos', 'convites', 'parceiros_atleta', 'atualizacoes_parceiro', 'atleta_produtos', 'questionario_respostas', 'perfil_atleta', 'avisos'].includes(tabela)) return false;
    if (tabela === 'eventos') return r.condutor_id === p.id;
    if (tabela === 'inscricoes') return DB.eventos.some((e) => e.id === r.evento_id && e.condutor_id === p.id);
    if (tabela === 'perfis') return r.id === p.id;
    if (tabela === 'vinculos') return r.profissional_id === p.id;
    if (tabela === 'atletas') return vinc(r.id);
    if (!vinc(r.atleta_id)) return tabela === 'relatorios' && r.autor_id === p.id;
    if (tabela === 'briefings') return r.area === p.area;
    if (tabela === 'relatorios') return r.compartilhar_equipe || r.autor_id === p.id;
    if (tabela === 'documentos') return r.visivel_equipe || r.enviado_por === p.id;
    return true;
  }
  return false;
}
function builder(tabela) {
  const f = []; let op = 'select', payload = null, single = false, conflito = null, contar = false;
  const b = {
    select(_c, o) { if (o?.count) contar = true; return b; }, order() { return b; }, limit() { return b; }, gte() { return b; }, lte() { return b; },
    is(k, v) { f.push([k, v]); return b; }, eq(k, v) { f.push([k, v]); return b; },
    in(k, vs) { f.push([k, { in: vs }]); return b; },
    insert(p) { op = 'insert'; payload = p; return b; }, update(p) { op = 'update'; payload = p; return b; },
    upsert(p, o) { op = 'upsert'; payload = p; conflito = o?.onConflict; return b; }, delete() { op = 'delete'; return b; },
    single() { single = true; return b; }, maybeSingle() { single = true; return b; },
    then(res, rej) {
      const t = DB[tabela] ||= [];
      let linhas = t.filter((r) => f.every(([k, v]) => (v === null ? r[k] == null : v && v.in ? v.in.includes(r[k]) : r[k] === v)) && visivel(tabela, r));
      if (op === 'insert') {
        const n = { id: 'n' + Math.random().toString(36).slice(2), criado_em: new Date().toISOString(), atualizado_em: new Date().toISOString(), ...payload };
        if (tabela === 'relatorios') Object.assign(n, { autor_id: uid, autor_nome: eu().nome, lido_admin_em: eu().papel === 'admin' ? new Date().toISOString() : null });
        if (tabela === 'documentos') Object.assign(n, { enviado_por: uid, enviado_por_nome: eu().nome });
        if (tabela === 'semanas_treino') Object.assign(n, { lancado_por: uid, lancado_por_nome: eu().nome });
        if (tabela === 'avaliacoes_fisicas') Object.assign(n, { avaliador_id: uid, avaliador_nome: eu().nome });
        if (tabela === 'prescricoes') Object.assign(n, { autor_id: uid, autor_nome: eu().nome, ativa: n.ativa ?? true });
        if (tabela === 'atualizacoes_parceiro') Object.assign(n, { parceiro_id: uid, parceiro_nome: eu().nome, lido_em: null });
        if (tabela === 'inscricoes') { n.status = n.status || 'confirmado'; delete n.id; }
        if (tabela === 'recados') Object.assign(n, { autor_id: uid, autor_nome: eu().nome, autor_area: eu().papel === 'admin' ? 'admin' : eu().area });
        t.push(n); linhas = [n];
      } else if (op === 'upsert') {
        const ks = (conflito || 'id').split(',');
        let ex = t.find((r) => ks.every((k) => r[k] === payload[k]));
        if (ex) Object.assign(ex, payload, { atualizado_em: new Date().toISOString() }); else { ex = { id: 'n' + Math.random(), atualizado_em: new Date().toISOString(), ...payload }; t.push(ex); }
        linhas = [ex];
      } else if (op === 'update') linhas.forEach((r) => Object.assign(r, payload));
      else if (op === 'delete') linhas.forEach((r) => t.splice(t.indexOf(r), 1));
      linhas = linhas.map((r) => embed(tabela, r));
      return Promise.resolve({ data: single ? linhas[0] || null : linhas, error: null, count: contar ? linhas.length : null }).then(res, rej);
    },
  };
  return b;
}
const client = {
  auth: {
    getSession: async () => ({ data: { session: uid ? { user: { id: uid, email: eu()?.email } } : null } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithOtp: async () => ({ error: null }),
    verifyOtp: async ({ token }) => ({ error: token === '123456' ? null : { message: 'Token has expired or is invalid' } }),
    signInWithPassword: async ({ password }) => ({ error: password === 'certa123' ? null : { message: 'Invalid login credentials' } }),
    updateUser: async () => ({ error: null }),
    signOut: async () => { uid = null; return { error: null }; },
  },
  from: builder,
  rpc: async (nome, args = {}) => {
    const { p_atleta, p_evento } = args;
    if (nome === 'direitos') return { data: direitosDe(p_atleta), error: null };
    if (nome === 'minha_historia') { const eu = DB.atletas.find((x) => x.usuario_id === uid); if (!eu) return { data: null, error: null };
      const hs = DB.historia_atleta.find((x) => x.atleta_id === eu.id);
      return { data: { resumo: hs?.resumo || null, marcos: DB.historia_marcos.filter((m) => m.atleta_id === eu.id).map(({ tipo, quando, titulo, descricao }) => ({ tipo, quando, titulo, descricao })) }, error: null }; }
    if (nome === 'link_agenda') { if (!DB.__agenda || args.p_novo) DB.__agenda = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join(''); return { data: DB.__agenda, error: null }; }
    if (nome === 'parceiro_painel') return { data: DB.parceiros_atleta.filter((x) => x.parceiro_id === uid && x.ativo).map((x) => ({ atleta_id: x.atleta_id, nome: atletaDe(x.atleta_id)?.nome, resumo: x.resumo, provas: DB.provas.filter((p) => p.atleta_id === x.atleta_id && p.data >= hojeISO) })), error: null };
    if (nome === 'vagas_restantes') { const e = DB.eventos.find((x) => x.id === p_evento); return { data: e?.vagas ? e.vagas - DB.inscricoes.filter((i) => i.evento_id === p_evento && i.status === 'confirmado').length : null, error: null }; }
    if (nome === 'lista_inscritos') return { data: DB.inscricoes.filter((i) => i.evento_id === p_evento).map((i) => ({ ...i, nome: atletaDe(i.atleta_id)?.nome })), error: null };
    const dir = direitosDe(p_atleta);
    const adm = DB.perfis.filter((p) => p.papel === 'admin' && p.ativo).flatMap((p) => (p.areas || []).filter((x) => dir.includes(x)).map((x) => ({ area: x, nome: p.nome, organizacao: null, desde: null })));
    return { data: [...adm, ...DB.vinculos.filter((v) => v.ativo && v.atleta_id === p_atleta).map((v) => ({ area: v.area, nome: nomeDe(v.profissional_id), organizacao: DB.perfis.find((p) => p.id === v.profissional_id)?.organizacao, desde: v.inicio }))], error: null };
  },
  // a função "intervals" de mentira: conectar liga na hora; as atividades saem dos treinos da semana
  functions: { invoke: async (nome, { body } = {}) => {
    const eu = DB.atletas.find((x) => x.usuario_id === uid);
    if (body?.acao === 'iniciar') { if (!eu) return { data: null, error: { message: 'so_atleta' } }; eu.intervals_id = eu.intervals_id || 'i482913'; eu.intervals_conectado_em = new Date().toISOString(); try { sessionStorage.setItem('demo_intervals', eu.intervals_conectado_em); } catch { /* sem sessionStorage */ } return { data: { url: location.pathname + '?intervals=ok#/eu/treino' }, error: null }; }
    if (body?.acao === 'desconectar') { const at = DB.atletas.find((x) => x.id === body.atleta_id); if (at) at.intervals_conectado_em = null; try { sessionStorage.removeItem('demo_intervals'); } catch { /* sem sessionStorage */ } return { data: { ok: true }, error: null }; }
    if (body?.acao === 'atividades') {
      const at = DB.atletas.find((x) => x.id === body.atleta_id);
      if (!at?.intervals_conectado_em) return { data: { atividades: [], conectado: false }, error: null };
      const tipo = { rodagem: 'Run', intervalado: 'Run', longao: 'TrailRun', forca: 'WeightTraining' };
      const ses = DB.sessoes_treino.filter((x) => x.atleta_id === at.id && x.data >= body.de && x.data <= body.ate && x.data <= new Date().toISOString().slice(0, 10));
      const atividades = ses.map((x, i) => ({ id: 'act' + i, data: x.data, tipo: tipo[x.tipo] || 'Workout', distancia_m: x.tipo === 'forca' ? null : (parseFloat(x.volume) || 8) * 1000 + 230, tempo_s: x.tipo === 'forca' ? 2760 : (parseFloat(x.volume) || 8) * 330, subida_m: x.tipo === 'longao' ? 480 : null, aparelho: 'Garmin Forerunner 265', hora: '06:12', ...(x.tipo === 'forca' ? { fc_media: 112, fc_max: 141 } : { fc_media: x.tipo === 'intervalado' ? 158 : 146, fc_max: x.tipo === 'intervalado' ? 181 : 164, cadencia: 86, carga: x.tipo === 'longao' ? 128 : 64, rpe: 6, calorias: 640, voltas: x.tipo === 'intervalado' ? 12 : 1, zonas_fc: x.tipo === 'intervalado' ? [300, 600, 420, 900, 480] : i % 2 ? [240, 1500, 900, 300, 0] : [420, 2100, 240, 0, 0] }) }));
      let marcados = 0;
      ses.forEach((x, i) => { if (x.feito == null && !x.feito_origem && x.tipo !== 'descanso') { x.feito = true; x.adaptado = false; x.feito_origem = 'relogio'; x.feito_km = atividades[i].distancia_m ? Math.round(atividades[i].distancia_m / 10) / 100 : null; x.feito_tempo_s = x.tipo === 'forca' ? null : atividades[i].tempo_s; if (x.tipo === 'forca') x.feito_km = null; marcados++; } });
      return { data: { atividades, conectado: true, marcados }, error: null };
    }
    if (body?.acao === 'voltas') return { data: { voltas: [{ tipo: 'WARMUP', distancia_m: 2000, tempo_s: 690, velocidade: 2.9, fc_media: 138 }, ...[1, 2, 3, 4, 5].flatMap(() => [{ tipo: 'WORK', distancia_m: 1000, tempo_s: 262, velocidade: 3.82, fc_media: 171 }, { tipo: 'RECOVERY', distancia_m: 300, tempo_s: 120, velocidade: 2.5, fc_media: 150 }]), { tipo: 'COOLDOWN', distancia_m: 1500, tempo_s: 540, velocidade: 2.78, fc_media: 140 }] }, error: null };
    return { data: null, error: { message: 'acao' } };
  } },
  storage: { from: (balde) => balde === 'avatares' ? ({
    upload: async (cam, blob) => { (window.__avatares ||= {})[cam] = URL.createObjectURL(blob); return { error: null }; },
    remove: async (cs) => { cs.forEach((c) => delete (window.__avatares || {})[c]); return {}; },
    createSignedUrls: async (ps) => ({ data: ps.map((path) => (window.__avatares || {})[path] ? { path, signedUrl: window.__avatares[path] } : { path, error: 'Object not found', signedUrl: null }) }),
  }) : ({ list: async () => ({ data: [] }), upload: async () => ({ error: null }), remove: async () => ({}), createSignedUrl: async () => ({ data: { signedUrl: 'https://exemplo.com' } }), createSignedUrls: async (ps) => ({ data: ps.map((path) => ({ path, signedUrl: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="#e8e2d4"/><text x="150" y="200" text-anchor="middle" font-size="18" fill="#6b6255">foto</text></svg>') })) }) }) },
};
return { client, entrar: (id) => { uid = id; } };
})();
const createClient = () => DEMO.client;
