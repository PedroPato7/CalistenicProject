// Perfis iniciais do casal (Pedro Pato & Gabiski), fichas personalizadas, baselines e regras da competição
(function (root) {
  'use strict';

  function getCurrentMonthBounds() {
    const now = new Date();
    const y = now.getFullYear();
    const mIndex = now.getMonth();
    const m = String(mIndex + 1).padStart(2, '0');
    const lastDay = String(new Date(y, mIndex + 1, 0).getDate()).padStart(2, '0');
    const monthKey = `${y}-${m}`;
    return {
      monthKey,
      startDate: `${monthKey}-01`,
      endDate: `${monthKey}-${lastDay}`
    };
  }

  const initialMonthBounds = getCurrentMonthBounds();

  const DEFAULT_DATA = {
    routineVersion: 3,
    baselineVersion: 3,
    coupleCodeDefault: 'PEDRO-GABI',
    profiles: {
      pedro: {
        id: 'pedro',
        routineVersion: 3,
        name: 'Pedro Pato',
        pin: '1234',
        avatar: '🦅',
        color: '#3b82f6',
        theme: 'tangolo-mango',
        age: 21,
        heightCm: 175,
        initialWeightKg: 79,
        goal: 'Definição / perda de gordura com força',
        weeklyGoal: 4,
        goalMode: 'sessions',
        defaultOffDays: [0, 3, 6],
        baseline: {
          ex_cali_flexao_padrao: { reps: 12, weight: 0 },
          ex_cali_flexao_declinada: { reps: 10, weight: 0 },
          ex_cali_flexao_pike: { reps: 8, weight: 0 },
          ex_cali_flexao_diamante: { reps: 8, weight: 0 },
          ex_cali_mergulho_cadeira: { reps: 12, weight: 0 },
          ex_cali_hollow_body_hold: { seconds: 30 },
          ex_cali_prancha_toque_ombro: { reps: 20, weight: 0 },
          ex_cali_remada_australiana_mesa: { reps: 10, weight: 0 },
          ex_cali_remada_toalha_porta: { reps: 12, weight: 0 },
          ex_cali_puxada_deslizante_chao: { reps: 10, weight: 0 },
          ex_cali_remada_chao_cotovelo: { reps: 12, weight: 0 },
          ex_cali_ytw_chao: { reps: 10, weight: 0 },
          ex_cali_superman_hold: { seconds: 35 },
          ex_cali_rosca_toalha_isometrica: { seconds: 25 },
          ex_cali_ponte_gluteo_unilateral: { reps: 10, weight: 0 },
          ex_cali_hamstring_slide: { reps: 10, weight: 0 },
          ex_cali_bulgaro_sofa: { reps: 10, weight: 0 },
          ex_cali_agachamento_tempo: { reps: 15, weight: 0 },
          ex_cali_afundo_reverso: { reps: 12, weight: 0 },
          ex_cali_wall_sit: { seconds: 45 },
          ex_cali_panturrilha_degrau: { reps: 16, weight: 0 },
          ex_cali_mountain_climber: { reps: 30, weight: 0 },
          ex_cali_burpee: { reps: 10, weight: 0 },
          ex_cali_flexao_arqueiro: { reps: 8, weight: 0 },
          ex_cali_pike_elevado: { reps: 6, weight: 0 },
          ex_cali_pistol_assistido: { reps: 6, weight: 0 },
          ex_cali_frog_stand: { seconds: 20 },
          ex_cali_prancha_rkc: { seconds: 30 },
          ex_cali_elevacao_pernas_chao: { reps: 12, weight: 0 }
        },
        routines: [
          {
            id: 'rt_pedro_cali_a',
            name: 'Cali A: Empurrar & Core',
            tag: 'Cali A',
            color: '#3b82f6',
            environment: 'casa',
            exercises: [
              { exerciseId: 'ex_cali_flexao_padrao', targetSets: 3, targetReps: '12 a 18', restSeconds: 75, focusNote: 'Cadência 3-1-1 (3s descida, 1s pausa) mantendo cotovelos a 45°' },
              { exerciseId: 'ex_cali_flexao_pike', targetSets: 3, targetReps: '6 a 10', restSeconds: 105, focusNote: 'Antes de fatigar ombros/tríceps; cabeça avança à frente das mãos' },
              { exerciseId: 'ex_cali_flexao_declinada', targetSets: 3, targetReps: '10 a 14', restSeconds: 90, focusNote: 'Pés no sofá, foco peitoral superior e core travado' },
              { exerciseId: 'ex_cali_flexao_diamante', targetSets: 3, targetReps: '6 a 10', restSeconds: 90, focusNote: 'Afaste 2-3cm se punho/tríceps pesar; cotovelos rentes ao corpo' },
              { exerciseId: 'ex_cali_mergulho_cadeira', targetSets: 3, targetReps: '15 a 20', restSeconds: 75, focusNote: 'Pernas estendidas (ou pés elevados) e descida lenta de 3s' },
              { exerciseId: 'ex_cali_hollow_body_hold', targetSets: 3, targetReps: '30s a 40s', restSeconds: 60, focusNote: 'Lombar 100% colada no chão' },
              { exerciseId: 'ex_cali_prancha_toque_ombro', targetSets: 3, targetReps: '20 a 24', restSeconds: 60, focusNote: 'Sem balançar o quadril' }
            ]
          },
          {
            id: 'rt_pedro_cali_b',
            name: 'Cali B: Puxar sem barra & Posterior',
            tag: 'Cali B',
            color: '#10b981',
            environment: 'casa',
            exercises: [
              { exerciseId: 'ex_cali_puxada_deslizante_chao', targetSets: 4, targetReps: '8 a 12', restSeconds: 90, focusNote: 'Deitado de bruços na toalha/meia, puxe pelos cotovelos com pausa 1s' },
              { exerciseId: 'ex_cali_remada_chao_cotovelo', targetSets: 4, targetReps: '10 a 14', restSeconds: 75, focusNote: 'Crave cotovelos no solo, erga o peito e esmague escápulas 2s' },
              { exerciseId: 'ex_cali_ytw_chao', targetSets: 3, targetReps: '8 a 10', restSeconds: 60, focusNote: 'Pausa 2s em Y, T e W sem tocar o chão; polegares p/ cima (ou toalha esticada)' },
              { exerciseId: 'ex_cali_superman_hold', targetSets: 3, targetReps: '35s a 45s', restSeconds: 60, focusNote: 'Tensão contínua em lombar e glúteo' },
              { exerciseId: 'ex_cali_rosca_toalha_isometrica', targetSets: 3, targetReps: '30s a 35s', restSeconds: 60, focusNote: 'Tração máxima contra a coxa/pé' },
              { exerciseId: 'ex_cali_ponte_gluteo_unilateral', targetSets: 3, targetReps: '12 a 15', restSeconds: 75, focusNote: 'Reps por perna, quadril nivelado' },
              { exerciseId: 'ex_cali_hamstring_slide', targetSets: 3, targetReps: '10 a 14', restSeconds: 75, focusNote: 'Deslize controlado na toalha/meia' }
            ]
          },
          {
            id: 'rt_pedro_cali_c',
            name: 'Cali C: Pernas & Queima Metabólica',
            tag: 'Cali C',
            color: '#f59e0b',
            environment: 'casa',
            exercises: [
              { exerciseId: 'ex_cali_bulgaro_sofa', targetSets: 4, targetReps: '10 a 12', restSeconds: 90, focusNote: 'Reps por perna, descida 3s' },
              { exerciseId: 'ex_cali_agachamento_tempo', targetSets: 4, targetReps: '12 a 15', restSeconds: 75, focusNote: 'Cadência 3-1-1 sem descanso no topo' },
              { exerciseId: 'ex_cali_afundo_reverso', targetSets: 3, targetReps: '12', restSeconds: 75, focusNote: '12 por perna, tronco firme' },
              { exerciseId: 'ex_cali_wall_sit', targetSets: 3, targetReps: '45s', restSeconds: 75, focusNote: 'Joelhos a 90°, mãos fora das coxas' },
              { exerciseId: 'ex_cali_panturrilha_degrau', targetSets: 4, targetReps: '15 a 20', restSeconds: 45, focusNote: 'Alongar 2s embaixo, pausa 1s em cima' },
              { exerciseId: 'ex_cali_mountain_climber', targetSets: 3, targetReps: '30', restSeconds: 45, focusNote: 'Ritmo alto, quadril baixo' },
              { exerciseId: 'ex_cali_burpee', targetSets: 3, targetReps: '10 a 12', restSeconds: 60, focusNote: 'Finalizador metabólico' }
            ]
          },
          {
            id: 'rt_pedro_cali_d',
            name: 'Cali D: Full Body Força/Skills/Core',
            tag: 'Cali D',
            color: '#a855f7',
            environment: 'casa',
            exercises: [
              { exerciseId: 'ex_cali_flexao_arqueiro', targetSets: 4, targetReps: '8 a 10', restSeconds: 90, focusNote: 'Reps totais alternando lados' },
              { exerciseId: 'ex_cali_pike_elevado', targetSets: 3, targetReps: '8 a 12', restSeconds: 90, focusNote: 'Pés no sofá, força vertical de ombro' },
              { exerciseId: 'ex_cali_puxada_deslizante_chao', targetSets: 3, targetReps: '10 a 12', restSeconds: 90, focusNote: 'Puxada no chão com toalha para equilibrar empurrada' },
              { exerciseId: 'ex_cali_pistol_assistido', targetSets: 3, targetReps: '6 a 8', restSeconds: 90, focusNote: 'Calço/livro 2-3cm sob o calcanhar (ou Box Pistol no sofá); reps por perna' },
              { exerciseId: 'ex_cali_frog_stand', targetSets: 4, targetReps: '15s a 20s', restSeconds: 75, focusNote: 'Vale tempo acumulado (ex: 2x10s); pressione pontas dos dedos para equilibrar' },
              { exerciseId: 'ex_cali_prancha_rkc', targetSets: 3, targetReps: '35s a 45s', restSeconds: 60, focusNote: 'Contração máxima de core e glúteo' },
              { exerciseId: 'ex_cali_elevacao_pernas_chao', targetSets: 3, targetReps: '15 a 18', restSeconds: 60, focusNote: 'Sem encostar calcanhar no chão' }
            ]
          }
        ],
        workoutHistory: [],
        calendarOverrides: {},
        bodyLogs: [],
        assessments: [],
        customExercises: [],
        exerciseNotes: {},
        settings: {
          autoRest: true,
          soundRest: true,
          defaultRest: 90
        }
      },

      gabi: {
        id: 'gabi',
        routineVersion: 3,
        name: 'Gabiski',
        pin: '1234',
        avatar: '🌸',
        color: '#ec4899',
        theme: 'tangolo-mango',
        age: 23,
        heightCm: 148,
        initialWeightKg: 53.5,
        goal: 'Perda de gordura e ganho de massa magra',
        weeklyGoal: 6,
        goalMode: 'sessions',
        defaultOffDays: [0, 3, 6],
        baseline: {
          ex_cali_flexao_inclinada: { reps: 10, weight: 0 },
          ex_cali_flexao_joelhos: { reps: 10, weight: 0 },
          ex_cali_mergulho_cadeira: { reps: 10, weight: 0 },
          ex_cali_prancha_rkc: { seconds: 25 },
          ex_cali_prancha_lateral: { seconds: 25 },
          ex_cali_dead_bug: { reps: 12, weight: 0 },
          ex_cali_remada_toalha_porta: { reps: 10, weight: 0 },
          ex_cali_ytw_chao: { reps: 10, weight: 0 },
          ex_cali_anjo_reverso_chao: { reps: 10, weight: 0 },
          ex_cali_superman_hold: { seconds: 30 },
          ex_cali_rosca_toalha_dinamica: { reps: 10, weight: 0 },
          ex_cali_hollow_body_hold: { seconds: 25 },
          ex_cali_agachamento_tempo: { reps: 12, weight: 0 },
          ex_cali_ponte_gluteo: { reps: 15, weight: 0 },
          ex_cali_wall_sit: { seconds: 35 },
          ex_cali_afundo_reverso: { reps: 10, weight: 0 },
          ex_cali_polichinelo_baixo_impacto: { seconds: 40 },
          ex_leg_press_45_hack: { weight: 60, reps: 10 },
          ex_agachamento_smith: { weight: 28, reps: 10 },
          ex_cadeira_extensora_bilateral: { weight: 25, reps: 12 },
          ex_agachamento_bulgaro: { weight: 8, reps: 10 },
          ex_cadeira_adutora: { weight: 30, reps: 12 },
          ex_panturrilha_hack_leg: { weight: 40, reps: 15 },
          ex_elevacao_pelvica: { weight: 40, reps: 10 },
          ex_stiff_halter: { weight: 12, reps: 10 },
          ex_cadeira_ou_mesa_flexora: { weight: 25, reps: 12 },
          ex_cadeira_flexora: { weight: 25, reps: 12 },
          ex_banco_abdutor_cadeira: { weight: 35, reps: 12 },
          ex_gluteo_polia: { weight: 10, reps: 12 },
          ex_puxada_alta_aberta_romana: { weight: 25, reps: 10 },
          ex_remada_maquina_apoio_peito: { weight: 25, reps: 12 },
          ex_remada_baixa_triangulo: { weight: 25, reps: 10 },
          ex_face_pull: { weight: 20, reps: 12 },
          ex_supino_inclinado_halter: { weight: 8, reps: 10 },
          ex_elevacao_lateral_maq_polia: { weight: 5, reps: 12 },
          ex_triceps_corda_polia_alta: { weight: 15, reps: 12 },
          ex_rosca_alternada_halter: { weight: 5, reps: 10 },
          ex_abdominal_polia: { weight: 15, reps: 12 }
        },
        routines: [
          {
            id: 'rt_gabi_cali_1',
            name: 'Cali 1: Empurrar & Core',
            tag: 'Cali 1',
            color: '#ec4899',
            environment: 'casa',
            exercises: [
              { exerciseId: 'ex_cali_flexao_inclinada', targetSets: 3, targetReps: '10 a 12', restSeconds: 60, focusNote: 'Mãos no sofá firme, controle 2s descendo' },
              { exerciseId: 'ex_cali_flexao_joelhos', targetSets: 3, targetReps: '8 a 12', restSeconds: 60, focusNote: 'Quadril alinhado, cotovelos a 45°' },
              { exerciseId: 'ex_cali_mergulho_cadeira', targetSets: 3, targetReps: '10 a 12', restSeconds: 75, focusNote: 'Joelhos dobrados se precisar facilitar' },
              { exerciseId: 'ex_cali_prancha_rkc', targetSets: 3, targetReps: '25s', restSeconds: 60, focusNote: 'Contraia abdômen e glúteos forte' },
              { exerciseId: 'ex_cali_prancha_lateral', targetSets: 3, targetReps: '25s', restSeconds: 45, focusNote: '25s por lado, quadril alto' },
              { exerciseId: 'ex_cali_dead_bug', targetSets: 3, targetReps: '12 a 16', restSeconds: 45, focusNote: 'Lombar sempre colada no chão' }
            ]
          },
          {
            id: 'rt_gabi_cali_2',
            name: 'Cali 2: Costas, Postura & Core',
            tag: 'Cali 2',
            color: '#f43f5e',
            environment: 'casa',
            exercises: [
              { exerciseId: 'ex_cali_remada_toalha_porta', targetSets: 4, targetReps: '10 a 12', restSeconds: 75, focusNote: 'Esmagar escápulas atrás' },
              { exerciseId: 'ex_cali_ytw_chao', targetSets: 3, targetReps: '10 a 12', restSeconds: 60, focusNote: 'Postura e ombros longe das orelhas' },
              { exerciseId: 'ex_cali_anjo_reverso_chao', targetSets: 3, targetReps: '10 a 12', restSeconds: 60, focusNote: 'Movimento lento e contínuo' },
              { exerciseId: 'ex_cali_superman_hold', targetSets: 3, targetReps: '30s', restSeconds: 60, focusNote: 'Ativar glúteos e costas' },
              { exerciseId: 'ex_cali_rosca_toalha_dinamica', targetSets: 3, targetReps: '10 a 12', restSeconds: 60, focusNote: 'Auto-resistência controlada na coxa' },
              { exerciseId: 'ex_cali_hollow_body_hold', targetSets: 3, targetReps: '25s', restSeconds: 60, focusNote: 'Pode dobrar os joelhos para manter lombar no chão' }
            ]
          },
          {
            id: 'rt_gabi_cali_3',
            name: 'Cali 3: Full Body & Metabólico (Baixo Impacto)',
            tag: 'Cali 3',
            color: '#fb923c',
            environment: 'casa',
            exercises: [
              { exerciseId: 'ex_cali_agachamento_tempo', targetSets: 3, targetReps: '12 a 15', restSeconds: 75, focusNote: 'Baixo impacto: sem saltos, descida 3s' },
              { exerciseId: 'ex_cali_ponte_gluteo', targetSets: 4, targetReps: '15', restSeconds: 60, focusNote: 'Segurar 2s no topo apertando glúteo' },
              { exerciseId: 'ex_cali_wall_sit', targetSets: 3, targetReps: '35s', restSeconds: 75, focusNote: 'Isometria sem sobrecarga no joelho' },
              { exerciseId: 'ex_cali_afundo_reverso', targetSets: 3, targetReps: '10', restSeconds: 75, focusNote: '10 por perna, passo para trás suave' },
              { exerciseId: 'ex_cali_flexao_inclinada', targetSets: 3, targetReps: '10 a 12', restSeconds: 60, focusNote: 'Peito e braços firmes' },
              { exerciseId: 'ex_cali_polichinelo_baixo_impacto', targetSets: 3, targetReps: '40s', restSeconds: 45, focusNote: 'Passo lateral (step jack) sem impacto' },
              { exerciseId: 'ex_cali_dead_bug', targetSets: 3, targetReps: '14', restSeconds: 45, focusNote: 'Respiração controlada' }
            ]
          },
          {
            id: 'rt_gabi_gym_1',
            name: 'Gym 1: Inferiores Quadríceps',
            tag: 'Gym 1',
            color: '#8b5cf6',
            environment: 'academia',
            exercises: [
              { exerciseId: 'ex_agachamento_smith', targetSets: 3, targetReps: '8 a 12', restSeconds: 120, focusNote: 'Pés ligeiramente à frente, controle na descida' },
              { exerciseId: 'ex_leg_press_45_hack', targetSets: 4, targetReps: '8 a 12', restSeconds: 120, focusNote: 'Amplitude boa sem tirar lombar do encosto' },
              { exerciseId: 'ex_cadeira_extensora_bilateral', targetSets: 4, targetReps: '10 a 12', restSeconds: 90, focusNote: 'Segurar 1s no topo' },
              { exerciseId: 'ex_agachamento_bulgaro', targetSets: 3, targetReps: '8 a 10', restSeconds: 90, focusNote: 'Reps por perna, foco quadríceps/glúteo' },
              { exerciseId: 'ex_cadeira_adutora', targetSets: 3, targetReps: '12 a 15', restSeconds: 75, focusNote: 'Amplitude máxima controlada' },
              { exerciseId: 'ex_panturrilha_hack_leg', targetSets: 4, targetReps: '12 a 15', restSeconds: 60, focusNote: 'Alongar 1s embaixo' }
            ]
          },
          {
            id: 'rt_gabi_gym_2',
            name: 'Gym 2: Inferiores Posterior/Glúteos',
            tag: 'Gym 2',
            color: '#a855f7',
            environment: 'academia',
            exercises: [
              { exerciseId: 'ex_elevacao_pelvica', targetSets: 4, targetReps: '8 a 12', restSeconds: 120, focusNote: 'Pausa 1s no topo com retroversão pélvica' },
              { exerciseId: 'ex_stiff_halter', targetSets: 4, targetReps: '8 a 12', restSeconds: 90, focusNote: 'Coluna neutra, alongar posterior' },
              { exerciseId: 'ex_cadeira_flexora', targetSets: 4, targetReps: '10 a 12', restSeconds: 90, focusNote: 'Controle na descida (3s)' },
              { exerciseId: 'ex_banco_abdutor_cadeira', targetSets: 4, targetReps: '12 a 15', restSeconds: 75, focusNote: 'Segurar 1s aberto' },
              { exerciseId: 'ex_gluteo_polia', targetSets: 3, targetReps: '12 a 15', restSeconds: 60, focusNote: 'Por perna, sem girar lombar' }
            ]
          },
          {
            id: 'rt_gabi_gym_3',
            name: 'Gym 3: Superiores & Cardio',
            tag: 'Gym 3',
            color: '#06b6d4',
            environment: 'academia',
            exercises: [
              { exerciseId: 'ex_puxada_alta_aberta_romana', targetSets: 3, targetReps: '10 a 12', restSeconds: 90, focusNote: 'Escápulas para baixo e para trás' },
              { exerciseId: 'ex_remada_maquina_apoio_peito', targetSets: 3, targetReps: '10 a 12', restSeconds: 90, focusNote: 'Apoio firme no peito, esmagar costas' },
              { exerciseId: 'ex_remada_baixa_triangulo', targetSets: 3, targetReps: '10 a 12', restSeconds: 90, focusNote: 'Esmagar meio das costas' },
              { exerciseId: 'ex_face_pull', targetSets: 3, targetReps: '12 a 15', restSeconds: 75, focusNote: 'Puxar corda em direção à testa, foco posterior de ombro' },
              { exerciseId: 'ex_supino_inclinado_halter', targetSets: 3, targetReps: '10 a 12', restSeconds: 90, focusNote: 'Descida controlada' },
              { exerciseId: 'ex_elevacao_lateral_maq_polia', targetSets: 3, targetReps: '12 a 15', restSeconds: 75, focusNote: 'Sem roubo de tronco' },
              { exerciseId: 'ex_triceps_corda_polia_alta', targetSets: 3, targetReps: '10 a 12', restSeconds: 75, focusNote: 'Cotovelo fixo' },
              { exerciseId: 'ex_rosca_alternada_halter', targetSets: 3, targetReps: '10 a 12', restSeconds: 75, focusNote: 'Sem balançar ombros' },
              { exerciseId: 'ex_abdominal_polia', targetSets: 3, targetReps: '12 a 15', restSeconds: 60, focusNote: 'Flexão real da coluna + 15-20min cardio pós-treino' }
            ]
          }
        ],
        workoutHistory: [],
        calendarOverrides: {},
        bodyLogs: [
          {
            id: 'eval_gabi_inicial',
            dateKey: '2026-12-01',
            title: 'Avaliação Inicial',
            weight: 53.5,
            waist: 70,
            hip: 84,
            arm: 27,
            glute: 94,
            thigh: 53,
            summaryText: 'Medidas iniciais cadastradas'
          }
        ],
        assessments: [
          {
            id: 'eval_gabi_inicial',
            dateKey: '2026-12-01',
            title: 'Avaliação Inicial',
            weight: 53.5,
            waist: 70,
            hip: 84,
            arm: 27,
            glute: 94,
            thigh: 53,
            summaryText: 'Medidas iniciais cadastradas'
          }
        ],
        customExercises: [],
        exerciseNotes: {},
        settings: {
          autoRest: true,
          soundRest: true,
          defaultRest: 75
        }
      }
    },
    shared: {
      competition: {
        rules: {
          disciplineEnabled: true,
          disciplineWeight: 50,
          evolutionEnabled: true,
          evolutionWeight: 40,
          togetherBonusEnabled: true,
          togetherBonusPoints: 10,
          bodyLogBonusEnabled: true,
          bodyLogBonusPoints: 5,
          scheduleTimeEnabled: false,
          scheduleTimePoints: 5
        },
        currentMonth: {
          monthKey: initialMonthBounds.monthKey,
          startDate: initialMonthBounds.startDate,
          endDate: initialMonthBounds.endDate,
          rewards: {
            pedro: 'Jantar escolhido pelo Pedro',
            gabi: 'Presente ou passeio escolhido pela Gabi'
          },
          history: []
        }
      }
    }
  };

  if (root) {
    root.DEFAULT_DATA = DEFAULT_DATA;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { DEFAULT_DATA };
  }
})(typeof window !== 'undefined' ? window : globalThis);
