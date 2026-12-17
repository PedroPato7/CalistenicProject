// Biblioteca completa de exercícios: Academia (meu-treino-pwa) + Calistenia em Casa + Isometria & Core
(function (root) {
  'use strict';

  const CALISTENIA_CATEGORIES = [
    'Todos',
    'Calistenia Casa',
    'Academia',
    'Isometria & Core'
  ];

  const MUSCLE_GROUPS = [
    'Todos',
    'Costas',
    'Bíceps',
    'Peito',
    'Tríceps',
    'Quadríceps',
    'Posterior e Glúteos',
    'Panturrilha',
    'Ombros',
    'Abdômen',
    'Cardio / Outros'
  ];

  const EQUIPMENT_TYPES = [
    'Máquina',
    'Polia / Cabo',
    'Barra',
    'Halteres',
    'Peso do Corpo',
    'Móveis / Toalha',
    'Livre / Outros'
  ];

  // Exercícios de Academia preservados integralmente de meu-treino-pwa/exercises-data.js
  const GYM_EXERCISES = [
    // TREINO A — Costas e Bíceps
    { id: 'ex_puxada_alta_aberta_romana', name: 'Puxada Alta (Aberta ou Romana)', muscle: 'Costas', equipment: 'Polia / Cabo', defaultRest: 120, defaultNote: 'Carga alta (Força)' },
    { id: 'ex_remada_maquina_apoio_peito', name: 'Remada Máquina (Apoio no Peito)', muscle: 'Costas', equipment: 'Máquina', defaultRest: 120, defaultNote: 'Carga alta (Força)' },
    { id: 'ex_remada_baixa_triangulo', name: 'Remada Baixa com Triângulo', muscle: 'Costas', equipment: 'Polia / Cabo', defaultRest: 90, defaultNote: 'Esmagar escápulas' },
    { id: 'ex_pulldown_polia_alta', name: 'Pulldown na Polia Alta', muscle: 'Costas', equipment: 'Polia / Cabo', defaultRest: 75, defaultNote: '1 polia (Isolador)' },
    { id: 'ex_rosca_scott_aparelho', name: 'Rosca Scott no Aparelho', muscle: 'Bíceps', equipment: 'Máquina', defaultRest: 90, defaultNote: 'Falha na última' },
    { id: 'ex_rosca_unilateral_polia_baixa', name: 'Rosca Unilateral na Polia Baixa', muscle: 'Bíceps', equipment: 'Polia / Cabo', defaultRest: 75, defaultNote: 'Começar pelo Esq.' },

    // TREINO B — Peito e Tríceps
    { id: 'ex_supino_inclinado_articulado', name: 'Supino Inclinado Articulado', muscle: 'Peito', equipment: 'Máquina', defaultRest: 120, defaultNote: 'Carga alta (Força)' },
    { id: 'ex_supino_reto_maquina_smith', name: 'Supino Reto Máquina (ou Smith)', muscle: 'Peito', equipment: 'Máquina', defaultRest: 120, defaultNote: 'Carga alta (Força)' },
    { id: 'ex_crucifixo_voador_peck_deck', name: 'Crucifixo no Voador (Peck Deck)', muscle: 'Peito', equipment: 'Máquina', defaultRest: 90, defaultNote: 'Segurar 1s fechado' },
    { id: 'ex_paralela_maquina_barra_v', name: 'Paralela Máquina (ou Polia Barra V)', muscle: 'Tríceps', equipment: 'Máquina', defaultRest: 120, defaultNote: 'Carga alta (Força)' },
    { id: 'ex_triceps_corda_polia_alta', name: 'Tríceps Corda na Polia Alta', muscle: 'Tríceps', equipment: 'Polia / Cabo', defaultRest: 75, defaultNote: 'Cotovelo fixo' },

    // TREINO C — Perna em Máquinas
    { id: 'ex_leg_press_45_hack', name: 'Leg Press 45° (ou Hack Machine)', muscle: 'Quadríceps', equipment: 'Máquina', defaultRest: 120, defaultNote: 'Carga alta (Força)' },
    { id: 'ex_cadeira_extensora_bilateral', name: 'Cadeira Extensora (Bilateral)', muscle: 'Quadríceps', equipment: 'Máquina', defaultRest: 90, defaultNote: 'Segurar 1s no topo' },
    { id: 'ex_cadeira_ou_mesa_flexora', name: 'Cadeira ou Mesa Flexora', muscle: 'Posterior e Glúteos', equipment: 'Máquina', defaultRest: 90, defaultNote: 'Controle na descida' },
    { id: 'ex_cadeira_adutora', name: 'Cadeira Adutora', muscle: 'Quadríceps', equipment: 'Máquina', defaultRest: 75, defaultNote: 'Amplitude máxima' },
    { id: 'ex_banco_abdutor_cadeira', name: 'Banco Abdutor (Cadeira Abdutora)', muscle: 'Posterior e Glúteos', equipment: 'Máquina', defaultRest: 75, defaultNote: 'Segurar 1s aberto' },
    { id: 'ex_panturrilha_hack_leg', name: 'Panturrilha no Hack (ou Leg Press)', muscle: 'Panturrilha', equipment: 'Máquina', defaultRest: 60, defaultNote: 'Alongar 1s embaixo' },

    // TREINO D — Ombro e Braço
    { id: 'ex_desenvolvimento_aparelho', name: 'Desenvolvimento no Aparelho', muscle: 'Ombros', equipment: 'Máquina', defaultRest: 120, defaultNote: 'Carga alta (Força)' },
    { id: 'ex_elevacao_lateral_maq_polia', name: 'Elevação Lateral (Máquina ou Polia)', muscle: 'Ombros', equipment: 'Polia / Cabo', defaultRest: 75, defaultNote: 'Sem roubo de tronco' },
    { id: 'ex_voador_inverso_face_pull', name: 'Voador Inverso (ou Face Pull)', muscle: 'Ombros', equipment: 'Máquina', defaultRest: 75, defaultNote: 'Foco posterior ombro' },
    { id: 'ex_encolhimento_maq_smith', name: 'Encolhimento Máquina (ou Smith)', muscle: 'Ombros', equipment: 'Máquina', defaultRest: 75, defaultNote: 'Pausa 1s no topo' },
    { id: 'ex_triceps_testa_cross_1polia', name: 'Tríceps Testa no Cross (1 Polia)', muscle: 'Tríceps', equipment: 'Polia / Cabo', defaultRest: 75, defaultNote: 'Alongar bem atrás' },
    { id: 'ex_rosca_direta_polia_baixa', name: 'Rosca Direta na Polia Baixa', muscle: 'Bíceps', equipment: 'Polia / Cabo', defaultRest: 75, defaultNote: 'Carga progressiva' },

    // PEITO (Complementares)
    { id: 'ex_supino_reto_barra', name: 'Supino Reto com Barra', muscle: 'Peito', equipment: 'Barra', defaultRest: 120 },
    { id: 'ex_supino_reto_halter', name: 'Supino Reto com Halteres', muscle: 'Peito', equipment: 'Halteres', defaultRest: 90 },
    { id: 'ex_supino_inclinado_halter', name: 'Supino Inclinado com Halteres', muscle: 'Peito', equipment: 'Halteres', defaultRest: 90 },
    { id: 'ex_supino_inclinado_barra', name: 'Supino Inclinado com Barra', muscle: 'Peito', equipment: 'Barra', defaultRest: 120 },
    { id: 'ex_crucifixo_halter', name: 'Crucifixo Reto com Halteres', muscle: 'Peito', equipment: 'Halteres', defaultRest: 75 },
    { id: 'ex_crossover_polia_alta', name: 'Crossover na Polia Alta', muscle: 'Peito', equipment: 'Polia / Cabo', defaultRest: 75 },
    { id: 'ex_crossover_polia_baixa', name: 'Crossover na Polia Baixa', muscle: 'Peito', equipment: 'Polia / Cabo', defaultRest: 75 },
    { id: 'ex_flexao_braco', name: 'Flexão de Braços', muscle: 'Peito', equipment: 'Peso do Corpo', defaultRest: 60 },
    { id: 'ex_paralelas_peito', name: 'Paralelas (Peso do Corpo)', muscle: 'Peito', equipment: 'Peso do Corpo', defaultRest: 90 },

    // COSTAS (Complementares)
    { id: 'ex_puxada_supinada', name: 'Puxada Supinada no Pulley', muscle: 'Costas', equipment: 'Polia / Cabo', defaultRest: 90 },
    { id: 'ex_puxada_triangulo_alta', name: 'Puxada Alta com Triângulo', muscle: 'Costas', equipment: 'Polia / Cabo', defaultRest: 90 },
    { id: 'ex_remada_curvada_barra', name: 'Remada Curvada com Barra', muscle: 'Costas', equipment: 'Barra', defaultRest: 120 },
    { id: 'ex_remada_unilateral_halter', name: 'Remada Unilateral com Halter (Serrote)', muscle: 'Costas', equipment: 'Halteres', defaultRest: 90 },
    { id: 'ex_remada_cavalinho', name: 'Remada Cavalinho (Barra T / Máquina)', muscle: 'Costas', equipment: 'Máquina', defaultRest: 90 },
    { id: 'ex_barra_fixa', name: 'Barra Fixa (Pronada / Supinada)', muscle: 'Costas', equipment: 'Peso do Corpo', defaultRest: 120 },
    { id: 'ex_lombar_banco', name: 'Extensão Lombar no Banco', muscle: 'Costas', equipment: 'Peso do Corpo', defaultRest: 60 },

    // QUADRÍCEPS (Complementares)
    { id: 'ex_agachamento_livre', name: 'Agachamento Livre com Barra', muscle: 'Quadríceps', equipment: 'Barra', defaultRest: 150 },
    { id: 'ex_agachamento_smith', name: 'Agachamento no Smith', muscle: 'Quadríceps', equipment: 'Máquina', defaultRest: 120 },
    { id: 'ex_agachamento_hack', name: 'Agachamento Hack (Hack Machine)', muscle: 'Quadríceps', equipment: 'Máquina', defaultRest: 120 },
    { id: 'ex_leg_press_horizontal', name: 'Leg Press Horizontal', muscle: 'Quadríceps', equipment: 'Máquina', defaultRest: 90 },
    { id: 'ex_cadeira_extensora_unilateral', name: 'Cadeira Extensora Unilateral', muscle: 'Quadríceps', equipment: 'Máquina', defaultRest: 75 },
    { id: 'ex_afundo_halter', name: 'Afundo / Passada com Halteres', muscle: 'Quadríceps', equipment: 'Halteres', defaultRest: 90 },
    { id: 'ex_agachamento_bulgaro', name: 'Agachamento Búlgaro com Halteres', muscle: 'Quadríceps', equipment: 'Halteres', defaultRest: 120 },

    // POSTERIOR E GLÚTEOS (Complementares)
    { id: 'ex_mesa_flexora', name: 'Mesa Flexora (Isolada)', muscle: 'Posterior e Glúteos', equipment: 'Máquina', defaultRest: 90 },
    { id: 'ex_cadeira_flexora', name: 'Cadeira Flexora Sentado', muscle: 'Posterior e Glúteos', equipment: 'Máquina', defaultRest: 90 },
    { id: 'ex_flexora_em_pe', name: 'Flexora Vertical Unilateral', muscle: 'Posterior e Glúteos', equipment: 'Máquina', defaultRest: 60 },
    { id: 'ex_stiff_barra', name: 'Stiff com Barra', muscle: 'Posterior e Glúteos', equipment: 'Barra', defaultRest: 120 },
    { id: 'ex_stiff_halter', name: 'Stiff com Halteres', muscle: 'Posterior e Glúteos', equipment: 'Halteres', defaultRest: 90 },
    { id: 'ex_levantamento_terra', name: 'Levantamento Terra Convencional / Sumô', muscle: 'Posterior e Glúteos', equipment: 'Barra', defaultRest: 150 },
    { id: 'ex_elevacao_pelvica', name: 'Elevação Pélvica (Barra / Máquina)', muscle: 'Posterior e Glúteos', equipment: 'Barra', defaultRest: 120 },
    { id: 'ex_gluteo_polia', name: 'Coice na Polia / Glúteo Cabo', muscle: 'Posterior e Glúteos', equipment: 'Polia / Cabo', defaultRest: 60 },

    // OMBROS (Complementares)
    { id: 'ex_desenvolvimento_halter', name: 'Desenvolvimento com Halteres', muscle: 'Ombros', equipment: 'Halteres', defaultRest: 90 },
    { id: 'ex_desenvolvimento_barra', name: 'Desenvolvimento Militar com Barra', muscle: 'Ombros', equipment: 'Barra', defaultRest: 120 },
    { id: 'ex_elevacao_lateral_halter', name: 'Elevação Lateral com Halteres', muscle: 'Ombros', equipment: 'Halteres', defaultRest: 60 },
    { id: 'ex_elevacao_frontal_halter', name: 'Elevação Frontal (Halteres ou Polia)', muscle: 'Ombros', equipment: 'Halteres', defaultRest: 60 },
    { id: 'ex_crucifixo_inverso_halter', name: 'Crucifixo Inverso com Halteres', muscle: 'Ombros', equipment: 'Halteres', defaultRest: 75 },
    { id: 'ex_face_pull', name: 'Face Pull na Polia com Corda', muscle: 'Ombros', equipment: 'Polia / Cabo', defaultRest: 75 },
    { id: 'ex_remada_alta', name: 'Remada Alta na Polia / Barra', muscle: 'Ombros', equipment: 'Polia / Cabo', defaultRest: 75 },
    { id: 'ex_encolhimento_halter', name: 'Encolhimento com Halteres (Trapézio)', muscle: 'Ombros', equipment: 'Halteres', defaultRest: 60 },

    // BÍCEPS (Complementares)
    { id: 'ex_rosca_direta_barra', name: 'Rosca Direta com Barra (Reta ou W)', muscle: 'Bíceps', equipment: 'Barra', defaultRest: 75 },
    { id: 'ex_rosca_alternada_halter', name: 'Rosca Alternada com Halteres', muscle: 'Bíceps', equipment: 'Halteres', defaultRest: 75 },
    { id: 'ex_rosca_martelo_halter', name: 'Rosca Martelo (Halteres ou Corda)', muscle: 'Bíceps', equipment: 'Halteres', defaultRest: 75 },
    { id: 'ex_rosca_inclinada_halter', name: 'Rosca Bíceps no Banco Inclinado 45°', muscle: 'Bíceps', equipment: 'Halteres', defaultRest: 75 },
    { id: 'ex_rosca_concentrada', name: 'Rosca Concentrada Unilateral', muscle: 'Bíceps', equipment: 'Halteres', defaultRest: 60 },
    { id: 'ex_rosca_inversa', name: 'Rosca Inversa (Antebraço)', muscle: 'Bíceps', equipment: 'Polia / Cabo', defaultRest: 60 },

    // TRÍCEPS (Complementares)
    { id: 'ex_triceps_pulley_barra', name: 'Tríceps Pulley com Barra Reta / V', muscle: 'Tríceps', equipment: 'Polia / Cabo', defaultRest: 75 },
    { id: 'ex_triceps_testa_barra', name: 'Tríceps Testa (Barra W / Halteres)', muscle: 'Tríceps', equipment: 'Barra', defaultRest: 75 },
    { id: 'ex_triceps_frances_halter', name: 'Tríceps Francês (Halter ou Polia)', muscle: 'Tríceps', equipment: 'Halteres', defaultRest: 75 },
    { id: 'ex_triceps_coice', name: 'Tríceps Coice Unilateral na Polia', muscle: 'Tríceps', equipment: 'Polia / Cabo', defaultRest: 60 },

    // PANTURRILHA (Complementares)
    { id: 'ex_panturrilha_em_pe', name: 'Panturrilha em Pé na Máquina / Smith', muscle: 'Panturrilha', equipment: 'Máquina', defaultRest: 60 },
    { id: 'ex_panturrilha_sentado', name: 'Panturrilha Sentado (Gêmeos)', muscle: 'Panturrilha', equipment: 'Máquina', defaultRest: 60 },

    // ABDÔMEN
    { id: 'ex_abdominal_supra', name: 'Abdominal Supra no Solo / Banco', muscle: 'Abdômen', equipment: 'Peso do Corpo', defaultRest: 45 },
    { id: 'ex_abdominal_infra', name: 'Abdominal Infra (Elevação de Pernas)', muscle: 'Abdômen', equipment: 'Peso do Corpo', defaultRest: 45 },
    { id: 'ex_abdominal_polia', name: 'Abdominal Supra na Polia Alta (Corda)', muscle: 'Abdômen', equipment: 'Polia / Cabo', defaultRest: 60 },
    { id: 'ex_abdominal_maquina', name: 'Abdominal na Máquina', muscle: 'Abdômen', equipment: 'Máquina', defaultRest: 60 },
    { id: 'ex_prancha_abdominal', name: 'Prancha Isométrica (Segundos)', muscle: 'Abdômen', equipment: 'Peso do Corpo', defaultRest: 60 }
  ].map((ex) => ({
    ...ex,
    category: 'Academia',
    trackingType: 'reps_weight'
  }));

  // Biblioteca de Calistenia em Casa (sem barra / sem aparelhos) e Isometria & Core
  const CALISTHENICS_EXERCISES = [
    // =========================================================================
    // EMPURRAR (PUSH) — Calistenia Casa
    // =========================================================================
    {
      id: 'ex_cali_flexao_joelhos',
      name: 'Flexão de Braços (Joelhos no Chão)',
      muscle: 'Peito',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: 'Corpo alinhado do joelho ao ombro, cotovelo a 45°',
      progressionChain: ['Flexão na Parede', 'Flexão Joelhos', 'Flexão Inclinada', 'Flexão Padrão'],
      safetyTip: 'Não deixe o quadril cair; contraia abdômen e glúteos durante toda a descida.'
    },
    {
      id: 'ex_cali_flexao_inclinada',
      name: 'Flexão Inclinada (Mãos no Sofá/Cadeira)',
      muscle: 'Peito',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: 'Peito até a borda do apoio, controle de 2s na descida',
      progressionChain: ['Flexão Joelhos', 'Flexão Inclinada', 'Flexão Padrão', 'Flexão Diamante'],
      safetyTip: 'Apoie as mãos em móvel firme encostado na parede para não deslizar.'
    },
    {
      id: 'ex_cali_flexao_padrao',
      name: 'Flexão de Braços Padrão (Tempo 2-1-1)',
      muscle: 'Peito',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 75,
      defaultNote: '2s descendo, 1s pausa próximo ao chão, sobe explosivo',
      progressionChain: ['Flexão Inclinada', 'Flexão Padrão', 'Flexão Diamante', 'Flexão Declinada', 'Flexão Arqueiro'],
      safetyTip: 'Cotovelos em ângulo de ~45° em relação ao tronco (nunca abertos a 90°).'
    },
    {
      id: 'ex_cali_flexao_diamante',
      name: 'Flexão Diamante (Fechada)',
      muscle: 'Tríceps',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 90,
      defaultNote: 'Mãos próximas formando diamante abaixo do peito',
      progressionChain: ['Flexão Padrão', 'Flexão Diamante', 'Flexão Pseudo-Planche', 'Flexão Unilateral Assistida'],
      safetyTip: 'Se sentir desconforto nos punhos, afaste 2–3 cm as mãos mantendo foco no tríceps.'
    },
    {
      id: 'ex_cali_flexao_declinada',
      name: 'Flexão Declinada (Pés no Sofá/Cadeira)',
      muscle: 'Peito',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 90,
      defaultNote: 'Foco em peitoral superior e deltoide anterior',
      progressionChain: ['Flexão Padrão', 'Flexão Declinada', 'Flexão Pike', 'Pike Elevado'],
      safetyTip: 'Mantenha o core travado para não hiperextender a lombar quando os pés estiverem altos.'
    },
    {
      id: 'ex_cali_flexao_pike',
      name: 'Flexão Pike (Ombros)',
      muscle: 'Ombros',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 90,
      defaultNote: 'Quadril alto em V invertido, cabeça avança à frente das mãos',
      progressionChain: ['Flexão Declinada', 'Flexão Pike', 'Pike Elevado no Sofá', 'Flexão na Parada de Mão'],
      safetyTip: 'Desça formando um triângulo entre mãos e cabeça, sem dobrar a lombar.'
    },
    {
      id: 'ex_cali_pike_elevado',
      name: 'Pike Push-up Elevado (Pés no Sofá)',
      muscle: 'Ombros',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 90,
      defaultNote: 'Progressão direta para parada de mão (força vertical)',
      progressionChain: ['Flexão Pike', 'Pike Elevado no Sofá', 'Wall Handstand Hold', 'Handstand Push-up Parede'],
      safetyTip: 'Use um travesseiro no ponto de toque da cabeça caso esteja treinando amplitude máxima.'
    },
    {
      id: 'ex_cali_flexao_arqueiro',
      name: 'Flexão Arqueiro (Archer Push-up)',
      muscle: 'Peito',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 90,
      defaultNote: 'Desce concentrando peso em um braço; outro estendido ao lado',
      progressionChain: ['Flexão Padrão', 'Flexão Diamante', 'Flexão Arqueiro', 'Flexão Unilateral'],
      safetyTip: 'Alterne os lados de forma controlada e mantenha os ombros longe das orelhas.'
    },
    {
      id: 'ex_cali_pseudo_planche_pushup',
      name: 'Flexão Pseudo-Planche',
      muscle: 'Ombros',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 90,
      defaultNote: 'Dedos apontados para fora/trás, ombros projetados à frente dos punhos',
      progressionChain: ['Flexão Padrão', 'Planche Lean', 'Flexão Pseudo-Planche', 'Tuck Planche'],
      safetyTip: 'Aqueça bem punhos antes; ajuste a inclinação à frente gradualmente.'
    },
    {
      id: 'ex_cali_mergulho_cadeira',
      name: 'Mergulho no Banco / Cadeira (Tríceps)',
      muscle: 'Tríceps',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 75,
      defaultNote: 'Costas rentes à cadeira, descer até 90° no cotovelo',
      progressionChain: ['Mergulho Joelhos Dobrados', 'Mergulho Pernas Estendidas', 'Mergulho Pés Elevados'],
      safetyTip: 'Não deixe os ombros rolarem para frente; encoste a cadeira na parede para estabilidade.'
    },
    {
      id: 'ex_cali_extensao_triceps_chao',
      name: 'Extensão de Tríceps no Solo (Bodyweight Skullcrusher)',
      muscle: 'Tríceps',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 75,
      defaultNote: 'Posição de prancha alta, flexione os cotovelos levando antebraços ao chão',
      progressionChain: ['Extensão no Sofá', 'Extensão no Solo', 'Flexão Diamante'],
      safetyTip: 'Mantenha cotovelos apontados para trás e abdômen firme sem deixar o quadril ceder.'
    },

    // =========================================================================
    // PUXAR SEM BARRA (PULL) — Calistenia Casa
    // =========================================================================
    {
      id: 'ex_cali_remada_australiana_mesa',
      name: 'Remada Australiana sob Mesa Firme',
      muscle: 'Costas',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 90,
      defaultNote: 'Peito na direção da borda da mesa, segurar 1s no topo',
      progressionChain: ['Remada Joelhos Dobrados', 'Remada Pernas Estendidas', 'Remada Pés Elevados', 'Remada Unilateral'],
      safetyTip: 'Teste antes se a mesa não tomba nem desliza; puxe puxando na borda mais pesada ou com peso em cima.'
    },
    {
      id: 'ex_cali_remada_toalha_porta',
      name: 'Remada com Toalha na Porta / Maçaneta',
      muscle: 'Costas',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 75,
      defaultNote: 'Toalha firme na maçaneta dupla (porta travada), puxe levando cotovelos atrás',
      progressionChain: ['Inclinação Leve', 'Inclinação Média', 'Inclinação Baixa', 'Remada Unilateral na Toalha'],
      safetyTip: 'Puxe sempre no sentido em que a porta fecha contra o batente e use toalha grossa bem firme.'
    },
    {
      id: 'ex_cali_ytw_chao',
      name: 'Y-T-W Escapular no Chão (Prono)',
      muscle: 'Costas',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: '1 ciclo (Y + T + W) = 1 rep; segure 2s no topo de cada letra sem encostar os braços no chão entre elas',
      progressionChain: ['Y-T-W Sem Pausa', 'Y-T-W com Pausa 2s', 'Y-T-W com Toalha Tensionada', 'Y-T-W com Pausa 3s'],
      safetyTip: 'Apoie a testa numa toalha dobrada (pescoço neutro), polegares para o teto, braços 100% estendidos no Y e T. Só toque as mãos no chão ao fechar Y-2s → T-2s → W-2s.'
    },
    {
      id: 'ex_cali_puxada_deslizante_chao',
      name: 'Puxada Deslizante no Chão (Toalha/Meia)',
      muscle: 'Costas',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 90,
      defaultNote: 'Deitado de bruços em piso liso com toalha sob as mãos: empurre o chão e puxe o corpo à frente pelos cotovelos',
      progressionChain: ['Puxada Deslizante Joelhos Apoiados', 'Puxada Deslizante Corpo Estendido', 'Puxada Deslizante com Pausa 2s', 'Puxada Deslizante Unilateral'],
      safetyTip: 'Trave abdômen e glúteos para não arquear a lombar; puxe os cotovelos na direção do quadril.'
    },
    {
      id: 'ex_cali_remada_chao_cotovelo',
      name: 'Remada Supina no Chão (Elbow Drive Row)',
      muscle: 'Costas',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 75,
      defaultNote: 'Deitado de costas, joelhos flexionados, empurre os cotovelos contra o chão elevando o tronco e esmagando as escápulas 2s',
      progressionChain: ['Elbow Drive Joelhos Dobrados', 'Elbow Drive Pernas Estendidas', 'Elbow Drive Pausa 3s', 'Elbow Drive Unilateral'],
      safetyTip: 'Não impulsione com o pescoço ou quadril; toda a força vem de cravar cotovelos e ombros para trás no solo.'
    },
    {
      id: 'ex_cali_anjo_reverso_chao',
      name: 'Anjo Reverso / Swimmer no Chão',
      muscle: 'Costas',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: 'Deitado de bruços, deslize braços em arco completo sem encostar no chão',
      progressionChain: ['Anjo Curto', 'Anjo Completo Lento', 'Anjo com Pausa 2s'],
      safetyTip: 'Ative glúteos e abdômen para proteger a lombar; movimento lento e contínuo.'
    },
    {
      id: 'ex_cali_rosca_toalha_isometrica',
      name: 'Rosca Isométrica com Toalha (Contra a Perna)',
      muscle: 'Bíceps',
      equipment: 'Móveis / Toalha',
      category: 'Isometria & Core',
      trackingType: 'time',
      defaultRest: 60,
      defaultNote: 'Passe a toalha sob a coxa/pé e puxe com força máxima por segundos definidos',
      progressionChain: ['Isometria 15s', 'Isometria 25s', 'Isometria Unilateral 20s'],
      safetyTip: 'Mantenha os cotovelos colados ao tronco e respire normalmente sem prender o ar.'
    },
    {
      id: 'ex_cali_rosca_toalha_dinamica',
      name: 'Rosca Bíceps com Toalha (Auto-Resistência na Perna)',
      muscle: 'Bíceps',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: 'A perna oferece resistência controlada enquanto os braços puxam para cima',
      progressionChain: ['2 Braços na Coxa', 'Unilateral Controlada', 'Excêntrica Lenta 4s'],
      safetyTip: 'Dose a resistência da perna para completar a amplitude total sem compensar com a lombar.'
    },

    // =========================================================================
    // PERNAS E GLÚTEOS (LEGS) — Calistenia Casa
    // =========================================================================
    {
      id: 'ex_cali_agachamento_tempo',
      name: 'Agachamento Cadenciado (Tempo 3-1-1)',
      muscle: 'Quadríceps',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 75,
      defaultNote: '3s descendo, 1s embaixo sem perder tensão, sobe firme',
      progressionChain: ['Agachamento na Cadeira', 'Agachamento Padrão', 'Agachamento Tempo 3-1-1', 'Agachamento 1.5 Rep'],
      safetyTip: 'Joelhos alinhados à ponta dos pés e calcanhares firmes no solo.'
    },
    {
      id: 'ex_cali_agachamento_sumo',
      name: 'Agachamento Sumô Peso do Corpo (Pausa 2s)',
      muscle: 'Posterior e Glúteos',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: 'Pés afastados a ~45°, foco em adutores e glúteos com pausa embaixo',
      progressionChain: ['Sumô Curto', 'Sumô Completo', 'Sumô com Pausa 2s', 'Sumô Pulsado'],
      safetyTip: 'Empurre os joelhos para fora na direção dos dedos e mantenha o tronco ereto.'
    },
    {
      id: 'ex_cali_bulgaro_sofa',
      name: 'Agachamento Búlgaro no Sofá (Peso do Corpo)',
      muscle: 'Quadríceps',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 90,
      defaultNote: 'Peito do pé apoiado no sofá; reps por perna (descida controlada 3s)',
      progressionChain: ['Split Squat no Solo', 'Búlgaro Apoio Baixo', 'Búlgaro no Sofá', 'Búlgaro Tempo 3-2-1'],
      safetyTip: 'Não apoie o peso no pé de trás; 85% da força deve estar na perna da frente.'
    },
    {
      id: 'ex_cali_afundo_reverso',
      name: 'Afundo Reverso Controlado',
      muscle: 'Quadríceps',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 75,
      defaultNote: 'Passo para trás (menor impacto no joelho), conte reps por perna',
      progressionChain: ['Afundo Curto com Apoio', 'Afundo Reverso', 'Afundo Reverso com Pausa', 'Búlgaro no Sofá'],
      safetyTip: 'Excelente opção de baixo impacto articular; evite bater o joelho de trás no chão.'
    },
    {
      id: 'ex_cali_pistol_assistido',
      name: 'Pistol Squat Assistido (Apoio em Porta/Sofá)',
      muscle: 'Quadríceps',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 90,
      defaultNote: 'Apoio leve na porta ou Box Pistol no sofá; se o calcanhar sair do chão, coloque um livro fino (2-3cm) sob o calcanhar',
      progressionChain: ['Box Pistol (Sentar no Sofá)', 'Pistol Calcanhar Elevado (Livro)', 'Pistol Assistido na Porta', 'Shrimp Squat', 'Pistol Completo'],
      safetyTip: 'Mantenha o calcanhar 100% plantado (use calço/livro se faltar mobilidade de tornozelo). Faça 30s de mobilidade de tornozelo na parede antes.'
    },
    {
      id: 'ex_cali_ponte_gluteo',
      name: 'Ponte de Glúteo Bilateral (Pausa 2s no Topo)',
      muscle: 'Posterior e Glúteos',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: 'Contraia forte os glúteos no topo por 2s sem hiperextender a lombar',
      progressionChain: ['Ponte Bilateral', 'Ponte Pausa 2s', 'Ponte Pés Elevados (Sofá)', 'Ponte Unilateral'],
      safetyTip: 'Empurre pelo calcanhar e mantenha as costelas fechadas no topo do movimento.'
    },
    {
      id: 'ex_cali_ponte_gluteo_unilateral',
      name: 'Ponte de Glúteo Unilateral',
      muscle: 'Posterior e Glúteos',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 75,
      defaultNote: 'Uma perna estendida/elevada, quadril nivelado; reps por perna',
      progressionChain: ['Ponte Bilateral', 'Ponte Unilateral no Chão', 'Ponte Unilateral Pé no Sofá'],
      safetyTip: 'Não deixe o quadril rodar para o lado da perna elevada.'
    },
    {
      id: 'ex_cali_hamstring_slide',
      name: 'Flexora Deslizante no Chão (Toalha/Meia)',
      muscle: 'Posterior e Glúteos',
      equipment: 'Móveis / Toalha',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 75,
      defaultNote: 'Quadril elevado em ponte, deslize os calcanhares estendendo e puxando de volta',
      progressionChain: ['Deslize Excêntrico (Só Ida)', 'Flexora Deslizante Completa', 'Flexora Deslizante Unilateral'],
      safetyTip: 'Use meia ou pano em piso liso; mantenha o glúteo contraído para não sobrecarregar a lombar.'
    },
    {
      id: 'ex_cali_good_morning_unilateral',
      name: 'Stiff / Avião Unilateral Peso do Corpo',
      muscle: 'Posterior e Glúteos',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: 'Dobradiça de quadril em 1 perna, coluna neutra (reps por perna)',
      progressionChain: ['Good Morning Bilateral', 'Avião com Apoio Leve', 'Stiff Unilateral Livre'],
      safetyTip: 'Mantenha o joelho da perna de apoio levemente destravado e quadril alinhado.'
    },
    {
      id: 'ex_cali_panturrilha_degrau',
      name: 'Panturrilha no Degrau / Batente (Unilateral ou Bilateral)',
      muscle: 'Panturrilha',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 45,
      defaultNote: 'Amplitude máxima: alonga 2s embaixo e segura 1s no pico',
      progressionChain: ['Panturrilha no Chão', 'Panturrilha Degrau Bilateral', 'Panturrilha Degrau Unilateral'],
      safetyTip: 'Apoie uma mão na parede para equilíbrio e evite movimentos curtos e apressados.'
    },

    // =========================================================================
    // ISOMETRIA & CORE + CONDICIONAMENTO
    // =========================================================================
    {
      id: 'ex_cali_wall_sit',
      name: 'Wall Sit (Cadeira Isométrica na Parede)',
      muscle: 'Quadríceps',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'time',
      defaultRest: 75,
      defaultNote: 'Costas totalmente coladas na parede, joelhos a 90° (baixo impacto articular)',
      progressionChain: ['Wall Sit 30s', 'Wall Sit 45s', 'Wall Sit 60s', 'Wall Sit Unilateral Alternado'],
      safetyTip: 'Não apoie as mãos sobre as coxas; mantenha joelhos alinhados aos tornozelos.'
    },
    {
      id: 'ex_cali_superman_hold',
      name: 'Superman Hold (Isometria Lombar e Posterior)',
      muscle: 'Costas',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'time',
      defaultRest: 60,
      defaultNote: 'Braços e pernas elevados levemente do chão, foco em eretores e glúteos',
      progressionChain: ['Superman Alternado', 'Superman Hold 25s', 'Superman Hold 45s'],
      safetyTip: 'Olhe para o chão mantendo pescoço neutro; eleve mais pelo glúteo do que forçando a lombar.'
    },
    {
      id: 'ex_cali_prancha_rkc',
      name: 'Prancha RKC (Tensão Máxima)',
      muscle: 'Abdômen',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'time',
      defaultRest: 60,
      defaultNote: 'Contraia glúteos, coxas e puxe cotovelos em direção aos pés sem mover',
      progressionChain: ['Prancha nos Joelhos', 'Prancha Tradicional', 'Prancha RKC', 'Prancha Long-Lever'],
      safetyTip: 'Se a lombar começar a afundar, encerre a série imediatamente.'
    },
    {
      id: 'ex_cali_prancha_toque_ombro',
      name: 'Prancha Alta com Toque no Ombro',
      muscle: 'Abdômen',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: 'Toque alternado nos ombros tentando não balançar o quadril (reps totais)',
      progressionChain: ['Prancha Alta Parada', 'Prancha Toque Ombro (Pés Afastados)', 'Prancha Toque Ombro (Pés Juntos)'],
      safetyTip: 'Trave o abdômen como se fosse levar um soco para evitar rotação do tronco.'
    },
    {
      id: 'ex_cali_hollow_body_hold',
      name: 'Hollow Body Hold (Canoa Isométrica)',
      muscle: 'Abdômen',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'time',
      defaultRest: 60,
      defaultNote: 'Lombar 100% colada no chão; ajuste altura das pernas para manter contato',
      progressionChain: ['Tuck Hollow (Joelhos Flexionados)', 'Hollow 1 Perna Estendida', 'Hollow Body Completo'],
      safetyTip: 'A regra de ouro é a lombar colada ao solo: se descolar, suba mais as pernas ou dobre os joelhos.'
    },
    {
      id: 'ex_cali_prancha_lateral',
      name: 'Prancha Lateral (Por Lado)',
      muscle: 'Abdômen',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'time',
      defaultRest: 45,
      defaultNote: 'Cotovelo abaixo do ombro, quadril alinhado; marque os segundos por lado',
      progressionChain: ['Prancha Lateral Joelho Apoiado', 'Prancha Lateral Completa', 'Prancha Lateral com Abdução'],
      safetyTip: 'Empurre o chão com o antebraço para não afundar o ombro de apoio.'
    },
    {
      id: 'ex_cali_elevacao_pernas_chao',
      name: 'Elevação de Pernas no Solo (Leg Raises)',
      muscle: 'Abdômen',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: 'Descida controlada sem encostar calcanhares no chão nem arquear a lombar',
      progressionChain: ['Knee Raises Deitado', 'Leg Raises Joelhos Semidobrados', 'Leg Raises Estendidos', 'Dragon Flag Negativa'],
      safetyTip: 'Coloque as mãos levemente sob a borda do quadril se precisar estabilizar a pelve.'
    },
    {
      id: 'ex_cali_dead_bug',
      name: 'Dead Bug (Inseto Morto Controlado)',
      muscle: 'Abdômen',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'reps',
      defaultRest: 45,
      defaultNote: 'Lombar colada no solo enquanto estende braço e perna opostos lentamente',
      progressionChain: ['Dead Bug Só Pernas', 'Dead Bug Alternado', 'Dead Bug com Pausa 2s Estendido'],
      safetyTip: 'Expire enquanto estende perna e braço para manter as costelas abaixadas.'
    },
    {
      id: 'ex_cali_l_sit_chao',
      name: 'L-Sit Tuck / Chão (Apoio de Mãos)',
      muscle: 'Abdômen',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'time',
      defaultRest: 75,
      defaultNote: 'Empurre os ombros para baixo (depressão escapular) tirando o quadril do solo',
      progressionChain: ['Suporte Escapular Sentado', 'L-Sit 1 Pé no Chão', 'Tuck L-Sit', 'L-Sit Completo'],
      safetyTip: 'Use livros grossos ou apoios paralelos se tiver pouca mobilidade de ombro/punho.'
    },
    {
      id: 'ex_cali_frog_stand',
      name: 'Frog Stand / Crow Pose (Equilíbrio em Mãos)',
      muscle: 'Ombros',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'time',
      defaultRest: 75,
      defaultNote: 'Skill de calistenia: vale tempo acumulado com reajustes breves (ex: 2-3 holds de 8-12s até fechar a meta)',
      progressionChain: ['Frog Stand Joelhos Fora', 'Crow Pose Joelhos no Tríceps', 'Straight Arm Frog Stand'],
      safetyTip: 'Dobre levemente os cotovelos formando apoio firme para os joelhos; dedos abertos pressionando o chão com as pontas para frear quedas à frente e almofada à frente.'
    },
    {
      id: 'ex_cali_handstand_parede',
      name: 'Wall Handstand Hold (Parada de Mão na Parede)',
      muscle: 'Ombros',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'time',
      defaultRest: 90,
      defaultNote: 'Barriga voltada para a parede (chest-to-wall) para melhor alinhamento',
      progressionChain: ['Pike Hold no Sofá', 'Wall Walk 45°', 'Wall Handstand Chest-to-Wall', 'Shoulder Taps Parede'],
      safetyTip: 'Aprenda a sair pela lateral (pirueta) antes de subir muito próximo à parede.'
    },
    {
      id: 'ex_cali_mountain_climber',
      name: 'Mountain Climber (Alpinista)',
      muscle: 'Cardio / Outros',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 45,
      defaultNote: 'Ritmo firme sem subir o quadril; conte o total de joelhadas (ambos os lados)',
      progressionChain: ['Mountain Climber Lento', 'Mountain Climber Cadenciado', 'Mountain Climber Cruzado'],
      safetyTip: 'Mantenha os ombros alinhados acima dos punhos durante toda a série.'
    },
    {
      id: 'ex_cali_burpee',
      name: 'Burpee Clássico (ou Sem Salto)',
      muscle: 'Cardio / Outros',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'reps',
      defaultRest: 60,
      defaultNote: 'Condicionamento metabólico completo; versão sem salto se quiser menor impacto',
      progressionChain: ['Sprawl (Sem Flexão/Salto)', 'Burpee Sem Salto', 'Burpee Clássico', 'Burpee com Flexão Explosiva'],
      safetyTip: 'Desça agachando antes de apoiar as mãos para não sobrecarregar a lombar.'
    },
    {
      id: 'ex_cali_polichinelo_baixo_impacto',
      name: 'Polichinelo / Step Jack (Baixo Impacto)',
      muscle: 'Cardio / Outros',
      equipment: 'Peso do Corpo',
      category: 'Calistenia Casa',
      trackingType: 'time',
      defaultRest: 45,
      defaultNote: 'Cardio contínuo em casa; use passo lateral (step jack) para zerar impacto no joelho',
      progressionChain: ['Step Jack Lateral', 'Polichinelo Moderado', 'Polichinelo Intenso'],
      safetyTip: 'Aterrisse macio na ponta dos pés ou mantenha um pé sempre no chão na versão step.'
    },
    {
      id: 'ex_cali_prancha_reversa',
      name: 'Prancha Reversa (Cadeia Posterior & Ombros)',
      muscle: 'Posterior e Glúteos',
      equipment: 'Peso do Corpo',
      category: 'Isometria & Core',
      trackingType: 'time',
      defaultRest: 60,
      defaultNote: 'Apoio de mãos atrás do tronco, eleve o quadril alinhando ombros-quadril-tornozelos',
      progressionChain: ['Mesa Invertida (Joelhos 90°)', 'Prancha Reversa Completa', 'Prancha Reversa 1 Perna'],
      safetyTip: 'Abra bem o peito e aponte os dedos para os lados caso sinta tensão nos ombros.'
    }
  ];

  const DEFAULT_EXERCISES = [...GYM_EXERCISES, ...CALISTHENICS_EXERCISES];

  const DEFAULT_EXERCISE_NOTES = {
    // Notas originais da Academia (meu-treino-pwa)
    ex_puxada_alta_aberta_romana: 'Carga alta (Força)',
    ex_remada_maquina_apoio_peito: 'Carga alta (Força)',
    ex_remada_baixa_triangulo: 'Esmagar escápulas',
    ex_pulldown_polia_alta: '1 polia (Isolador)',
    ex_rosca_scott_aparelho: 'Falha na última',
    ex_rosca_unilateral_polia_baixa: 'Começar pelo Esq.',
    ex_supino_inclinado_articulado: 'Carga alta (Força)',
    ex_supino_reto_maquina_smith: 'Carga alta (Força)',
    ex_crucifixo_voador_peck_deck: 'Segurar 1s fechado',
    ex_paralela_maquina_barra_v: 'Carga alta (Força)',
    ex_triceps_corda_polia_alta: 'Cotovelo fixo',
    ex_leg_press_45_hack: 'Carga alta (Força)',
    ex_cadeira_extensora_bilateral: 'Segurar 1s no topo',
    ex_cadeira_ou_mesa_flexora: 'Controle na descida',
    ex_cadeira_adutora: 'Amplitude máxima',
    ex_banco_abdutor_cadeira: 'Segurar 1s aberto',
    ex_panturrilha_hack_leg: 'Alongar 1s embaixo',
    ex_desenvolvimento_aparelho: 'Carga alta (Força)',
    ex_elevacao_lateral_maq_polia: 'Sem roubo de tronco',
    ex_voador_inverso_face_pull: 'Foco posterior ombro',
    ex_encolhimento_maq_smith: 'Pausa 1s no topo',
    ex_triceps_testa_cross_1polia: 'Alongar bem atrás',
    ex_rosca_direta_polia_baixa: 'Carga progressiva'
  };

  // Adiciona também as notas padrão de todos os exercícios de Calistenia/Isometria
  CALISTHENICS_EXERCISES.forEach((ex) => {
    if (ex.defaultNote) {
      DEFAULT_EXERCISE_NOTES[ex.id] = ex.defaultNote;
    }
  });

  if (root) {
    root.CALISTENIA_CATEGORIES = CALISTENIA_CATEGORIES;
    root.MUSCLE_GROUPS = MUSCLE_GROUPS;
    root.EQUIPMENT_TYPES = EQUIPMENT_TYPES;
    root.DEFAULT_EXERCISES = DEFAULT_EXERCISES;
    root.DEFAULT_EXERCISE_NOTES = DEFAULT_EXERCISE_NOTES;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      CALISTENIA_CATEGORIES,
      MUSCLE_GROUPS,
      EQUIPMENT_TYPES,
      DEFAULT_EXERCISES,
      DEFAULT_EXERCISE_NOTES
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
