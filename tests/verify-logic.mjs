import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const exercisesModule = require('../exercises-data.js');
const guidesModule = require('../exercise-guides.js');
const profilesModule = require('../default-profiles.js');
const competitionModule = require('../competition.js');

const { DEFAULT_EXERCISES, CALISTENIA_CATEGORIES, MUSCLE_GROUPS } = exercisesModule;
const { POSE_TEMPLATES, EXERCISE_GUIDES, renderPoseSvg, getExerciseGuide } = guidesModule;
const { DEFAULT_DATA } = profilesModule;
const { CompetitionEngine, DEFAULT_RULES } = competitionModule;

let testsPassed = 0;
let testsFailed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    testsPassed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(err);
    testsFailed++;
  }
}

console.log('=== Running DuoCalistenia Logic & Integrity Tests ===\n');

// 1. DATA INTEGRITY
console.log('Group 1: Data Integrity & Catalogs');
test('DEFAULT_EXERCISES is a non-empty array with valid categories and tracking types', () => {
  assert.ok(Array.isArray(DEFAULT_EXERCISES), 'DEFAULT_EXERCISES must be an array');
  assert.ok(DEFAULT_EXERCISES.length >= 30, `Expected at least 30 exercises, got ${DEFAULT_EXERCISES.length}`);
  const validTypes = new Set(['reps', 'time', 'reps_weight']);
  
  DEFAULT_EXERCISES.forEach((ex, idx) => {
    assert.ok(ex.id, `Exercise at index ${idx} must have an id`);
    assert.ok(ex.name, `Exercise ${ex.id} must have a name`);
    assert.ok(validTypes.has(ex.trackingType), `Exercise ${ex.id} has invalid trackingType: ${ex.trackingType}`);
  });
});

test('Every exerciseId in Pedro and Gabi routines exists in DEFAULT_EXERCISES', () => {
  const catalogIds = new Set(DEFAULT_EXERCISES.map((e) => e.id));
  const missingIds = [];

  ['pedro', 'gabi'].forEach((userKey) => {
    const profile = DEFAULT_DATA.profiles[userKey];
    assert.ok(profile, `Profile ${userKey} must exist`);
    assert.ok(Array.isArray(profile.routines), `${userKey} must have routines array`);

    profile.routines.forEach((routine) => {
      assert.ok(Array.isArray(routine.exercises), `Routine ${routine.name} must have exercises`);
      routine.exercises.forEach((ex) => {
        if (!catalogIds.has(ex.exerciseId)) {
          missingIds.push({ user: userKey, routine: routine.name, id: ex.exerciseId });
        }
      });
    });
  });

  assert.deepEqual(missingIds, [], `Missing exercise IDs in routines: ${JSON.stringify(missingIds)}`);
});

test('Every baseline key in Pedro and Gabi baselines exists in DEFAULT_EXERCISES', () => {
  const catalogIds = new Set(DEFAULT_EXERCISES.map((e) => e.id));
  const missingBaseline = [];

  ['pedro', 'gabi'].forEach((userKey) => {
    const profile = DEFAULT_DATA.profiles[userKey];
    if (profile.baseline && typeof profile.baseline === 'object') {
      Object.keys(profile.baseline).forEach((exId) => {
        if (!catalogIds.has(exId)) {
          missingBaseline.push({ user: userKey, exId });
        }
      });
    }
  });

  assert.deepEqual(missingBaseline, [], `Missing baseline IDs: ${JSON.stringify(missingBaseline)}`);
});

// 2. COMPETITION ENGINE FAIRNESS
console.log('\nGroup 2: CompetitionEngine Fairness & Multiple Sessions/Day');
test('Pedro (weeklyGoal 4, 4 sessions) and Gabiski (weeklyGoal 6, 6 sessions with 2 on SAME day) both achieve 100% discipline score', () => {
  const weekStart = '2026-11-23'; // Monday
  const weekEnd = '2026-11-29';   // Sunday

  // Pedro profile with 4 sessions on 4 distinct days
  const pedroProfile = {
    weeklyGoal: 4,
    goalMode: 'sessions',
    workoutHistory: [
      { id: 'p1', dateKey: '2026-11-23', exercises: [] },
      { id: 'p2', dateKey: '2026-11-24', exercises: [] },
      { id: 'p3', dateKey: '2026-11-26', exercises: [] },
      { id: 'p4', dateKey: '2026-11-27', exercises: [] }
    ]
  };

  // Gabiski profile with 6 sessions across 5 days (e.g., Gym + Cali on 2026-11-25)
  const gabiProfile = {
    weeklyGoal: 6,
    goalMode: 'sessions',
    workoutHistory: [
      { id: 'g1', dateKey: '2026-11-23', exercises: [] },
      { id: 'g2', dateKey: '2026-11-24', exercises: [] },
      { id: 'g3', dateKey: '2026-11-25', routineName: 'Gym 1', exercises: [] },
      { id: 'g4', dateKey: '2026-11-25', routineName: 'Cali 1', exercises: [] }, // Same dateKey!
      { id: 'g5', dateKey: '2026-11-27', exercises: [] },
      { id: 'g6', dateKey: '2026-11-28', exercises: [] }
    ]
  };

  const pedroDiscipline = CompetitionEngine.countWeekDiscipline(pedroProfile, weekStart, weekEnd);
  assert.equal(pedroDiscipline.sessionsCount, 4);
  assert.equal(pedroDiscipline.target, 4);
  assert.equal(pedroDiscipline.ratio, 1);
  assert.equal(pedroDiscipline.completed, true);

  const gabiDiscipline = CompetitionEngine.countWeekDiscipline(gabiProfile, weekStart, weekEnd);
  assert.equal(gabiDiscipline.sessionsCount, 6);
  assert.equal(gabiDiscipline.daysCount, 5, 'Gabi trained on 5 unique days');
  assert.equal(gabiDiscipline.target, 6);
  assert.equal(gabiDiscipline.ratio, 1);
  assert.equal(gabiDiscipline.completed, true);

  const pedroScore = CompetitionEngine.calculateWeeklyScore(pedroProfile, DEFAULT_RULES, weekStart, weekEnd);
  const gabiScore = CompetitionEngine.calculateWeeklyScore(gabiProfile, DEFAULT_RULES, weekStart, weekEnd);

  assert.equal(pedroScore.breakdown.discipline, DEFAULT_RULES.disciplineWeight);
  assert.equal(gabiScore.breakdown.discipline, DEFAULT_RULES.disciplineWeight);
});

// 3. GOAL MODE 'DAYS' VS 'SESSIONS'
console.log('\nGroup 3: goalMode "days" vs "sessions" counting');
test('goalMode "days" requires unique dateKeys while "sessions" counts workouts', () => {
  const weekStart = '2026-11-23';
  const weekEnd = '2026-11-29';

  // 4 workouts on only 2 distinct days (2 per day)
  const profileSessions = {
    weeklyGoal: 4,
    goalMode: 'sessions',
    workoutHistory: [
      { id: 'w1', dateKey: '2026-11-24' },
      { id: 'w2', dateKey: '2026-11-24' },
      { id: 'w3', dateKey: '2026-11-26' },
      { id: 'w4', dateKey: '2026-11-26' }
    ]
  };

  const profileDays = {
    ...profileSessions,
    goalMode: 'days'
  };

  const resSessions = CompetitionEngine.countWeekDiscipline(profileSessions, weekStart, weekEnd);
  assert.equal(resSessions.mode, 'sessions');
  assert.equal(resSessions.achieved, 4);
  assert.equal(resSessions.ratio, 1);
  assert.equal(resSessions.completed, true);

  const resDays = CompetitionEngine.countWeekDiscipline(profileDays, weekStart, weekEnd);
  assert.equal(resDays.mode, 'days');
  assert.equal(resDays.achieved, 2);
  assert.equal(resDays.target, 4);
  assert.equal(resDays.ratio, 0.5);
  assert.equal(resDays.completed, false);
});

// 4. RELATIVE % EVOLUTION ACROSS REPS, TIME, AND REPS_WEIGHT
console.log('\nGroup 4: Relative % evolution across reps, time, and reps_weight');
test('calculateProfileEvolutionPct computes relative % improvement accurately across modes', () => {
  const weekStart = '2026-11-23';
  const weekEnd = '2026-11-29';

  const profile = {
    baseline: {
      ex_cali_flexao_padrao: { reps: 10 },               // mode: reps. Baseline = 10
      ex_cali_prancha_rkc: { seconds: 30 },              // mode: time. Baseline = 30s
      ex_supino_reto_barra: { weight: 50, reps: 10 }     // mode: volume. Baseline = 50*10 = 500
    },
    workoutHistory: [
      {
        id: 'w1',
        dateKey: '2026-11-24',
        exercises: [
          {
            exerciseId: 'ex_cali_flexao_padrao',
            sets: [
              { reps: 12, completed: true },
              { reps: 12, completed: true }
            ] // avg = 12 reps -> (12 - 10) / 10 = +20%
          },
          {
            exerciseId: 'ex_cali_prancha_rkc',
            sets: [
              { seconds: 45, completed: true },
              { seconds: 45, completed: true }
            ] // avg = 45s -> (45 - 30) / 30 = +50%
          },
          {
            exerciseId: 'ex_supino_reto_barra',
            sets: [
              { weight: 55, reps: 10, completed: true }
            ] // vol = 550 -> (550 - 500) / 500 = +10%
          }
        ]
      }
    ]
  };

  const evoPct = CompetitionEngine.calculateProfileEvolutionPct(profile, weekStart, weekEnd);
  // Expected average: (20% + 50% + 10%) / 3 = 80 / 3 = 26.666... -> rounded to 26.7
  assert.equal(evoPct, 26.7);
});

// 5. CUSTOMIZABLE RULES & WEIGHT BREAKDOWN
console.log('\nGroup 5: Customizable rules and weight updates');
test('calculateWeeklyScore honors custom enabled flags and weights', () => {
  const weekStart = '2026-11-23';
  const weekEnd = '2026-11-29';

  const profile = {
    weeklyGoal: 4,
    goalMode: 'sessions',
    baseline: { ex1: { reps: 10 } },
    workoutHistory: [
      {
        id: 'w1',
        dateKey: '2026-11-24',
        trainedTogether: true,
        scheduledOnTime: true,
        exercises: [{ exerciseId: 'ex1', sets: [{ reps: 12, completed: true }] }] // +20%
      },
      {
        id: 'w2',
        dateKey: '2026-11-25',
        trainedTogether: true,
        scheduledOnTime: true,
        exercises: []
      }
    ],
    bodyLogs: [{ dateKey: '2026-11-24', weight: 70 }]
  };

  // Test 1: Default rules
  // Discipline: 2/4 = 0.5 * 50 = 25
  // Evolution: +20% with target 20% -> ratio 1 * 40 = 40
  // Together: 2 together / target 4 = 0.5 * 10 = 5
  // BodyLog: enabled, has log -> 5
  // ScheduleTime: default disabled -> 0
  // Total = 25 + 40 + 5 + 5 + 0 = 75
  const defaultScore = CompetitionEngine.calculateWeeklyScore(profile, DEFAULT_RULES, weekStart, weekEnd);
  assert.equal(defaultScore.breakdown.discipline, 25);
  assert.equal(defaultScore.breakdown.evolution, 40);
  assert.equal(defaultScore.breakdown.together, 5);
  assert.equal(defaultScore.breakdown.bodyLog, 5);
  assert.equal(defaultScore.breakdown.scheduleTime, 0);
  assert.equal(defaultScore.total, 75);

  // Test 2: Custom rules (Discipline only with weight 100, others disabled)
  const customRules = {
    disciplineEnabled: true,
    disciplineWeight: 100,
    evolutionEnabled: false,
    evolutionWeight: 0,
    togetherBonusEnabled: false,
    togetherBonusPoints: 0,
    bodyLogBonusEnabled: false,
    bodyLogBonusPoints: 0,
    scheduleTimeEnabled: true,
    scheduleTimePoints: 20
  };

  // Discipline: 0.5 * 100 = 50
  // ScheduleTime: 2/4 = 0.5 * 20 = 10
  // Total = 60
  const customScore = CompetitionEngine.calculateWeeklyScore(profile, customRules, weekStart, weekEnd);
  assert.equal(customScore.breakdown.discipline, 50);
  assert.equal(customScore.breakdown.evolution, 0);
  assert.equal(customScore.breakdown.together, 0);
  assert.equal(customScore.breakdown.bodyLog, 0);
  assert.equal(customScore.breakdown.scheduleTime, 10);
  assert.equal(customScore.total, 60);
});

// 6. GENERATE WEEKLY REPORT
console.log('\nGroup 6: generateWeeklyReport coverage');
test('generateWeeklyReport includes pain/hard/easy feedbacks, feedbackNotes, calendarOverrides, assessments, and competition standing', () => {
  const weekStart = '2026-11-23';
  const weekEnd = '2026-11-29';

  const coupleData = {
    profiles: {
      pedro: {
        name: 'Pedro Pato',
        avatar: '🦅',
        goal: 'Perder gordura com força',
        weeklyGoal: 4,
        goalMode: 'sessions',
        defaultOffDays: [0, 3, 6],
        calendarOverrides: {
          '2026-11-25': 'Treino remarcado para quarta'
        },
        baseline: {
          ex_cali_flexao_padrao: { reps: 10 }
        },
        bodyLogs: [{ dateKey: '2026-11-24', weight: 78.5, waist: 82 }],
        assessments: [{ dateKey: '2026-11-25', bodyFatPct: 15.5, notes: 'Avaliação física pós-ciclo calistenia' }],
        workoutHistory: [
          {
            id: 'p_w1',
            dateKey: '2026-11-24',
            routineName: 'Cali A',
            exercises: [
              {
                exerciseId: 'ex_cali_flexao_padrao',
                feedback: 'hard',
                feedbackNote: 'Última série queimou bastante os tríceps',
                sets: [{ reps: 12, completed: true }]
              },
              {
                exerciseId: 'ex_cali_agachamento_tempo',
                feedback: 'pain',
                feedbackNote: 'Leve pontada no joelho direito na descida lenta',
                sets: [{ reps: 15, completed: true }]
              }
            ]
          },
          {
            id: 'p_w2',
            dateKey: '2026-11-26',
            routineName: 'Cali B',
            exercises: [
              {
                exerciseId: 'ex_cali_prancha_rkc',
                feedback: 'easy',
                feedbackNote: 'Prancha foi bem tranquila hoje',
                sets: [{ seconds: 40, completed: true }]
              }
            ]
          }
        ]
      },
      gabi: {
        name: 'Gabiski',
        avatar: '🌸',
        goal: 'Hipertrofia e definição',
        weeklyGoal: 6,
        goalMode: 'sessions',
        defaultOffDays: [0, 3, 6],
        calendarOverrides: {},
        baseline: {},
        bodyLogs: [{ dateKey: '2026-11-23', weight: 53.0 }],
        assessments: [],
        workoutHistory: [
          {
            id: 'g_w1',
            dateKey: '2026-11-23',
            routineName: 'Gym 1',
            exercises: []
          }
        ]
      }
    },
    shared: {
      competition: {
        rules: DEFAULT_RULES,
        currentMonth: {
          monthKey: '2026-11',
          rewards: { pedro: 'Jantar', gabi: 'Passeio' }
        }
      }
    }
  };

  const report = CompetitionEngine.generateWeeklyReport(coupleData, DEFAULT_EXERCISES, weekStart, weekEnd);

  assert.ok(report.markdown, 'Report must have markdown output');
  assert.ok(report.jsonSummary, 'Report must have jsonSummary');

  // Verify markdown contains critical pieces
  const md = report.markdown;
  assert.ok(md.includes('Relatório Semanal de Treino — 2026-11-23 a 2026-11-29'), 'Must contain title with dates');
  assert.ok(md.includes('Placar da Competição'), 'Must contain competition heading');
  assert.ok(md.includes('Pedro Pato'), 'Must contain Pedro');
  assert.ok(md.includes('Gabiski'), 'Must contain Gabi');
  
  // Feedbacks check
  assert.ok(md.includes('Dor / Desconforto'), 'Must contain pain feedback');
  assert.ok(md.includes('Leve pontada no joelho direito'), 'Must contain pain feedbackNote');
  assert.ok(md.includes('Difícil / Pesado'), 'Must contain hard feedback');
  assert.ok(md.includes('queimou bastante os tríceps'), 'Must contain hard feedbackNote');
  assert.ok(md.includes('Fácil / Leve'), 'Must contain easy feedback');
  assert.ok(md.includes('Prancha foi bem tranquila'), 'Must contain easy feedbackNote');

  // Overrides check
  assert.ok(md.includes('Treino remarcado para quarta'), 'Must contain calendar override');

  // Assessment check
  assert.ok(md.includes('Avaliação física pós-ciclo calistenia') || md.includes('BF 15.5%'), 'Must contain assessment details');

  // Standing / competition check
  assert.ok(report.jsonSummary.competition, 'jsonSummary must have competition data');
  assert.ok(report.jsonSummary.competition.weekLeader, 'jsonSummary must identify week leader');
});

console.log('\nGroup 6: Gabiski Initial Evaluation, Glute Delta & Cycle Score');
test('Gabiski initial evaluation (eval_gabi_inicial) exists in DEFAULT_DATA.profiles.gabi.assessments & bodyLogs', () => {
  const gabi = DEFAULT_DATA.profiles.gabi;
  assert.ok(Array.isArray(gabi.assessments), 'gabi.assessments must be an array');
  assert.ok(Array.isArray(gabi.bodyLogs), 'gabi.bodyLogs must be an array');

  const evalItem = gabi.assessments.find((a) => a.id === 'eval_gabi_inicial');
  assert.ok(evalItem, 'eval_gabi_inicial must exist in gabi.assessments');
  assert.equal(evalItem.glute, 94);
  assert.equal(evalItem.waist, 70);
  assert.equal(evalItem.hip, 84);
  assert.equal(evalItem.arm, 27);
  assert.equal(evalItem.thigh, 53);
  assert.equal(evalItem.weight, 53.5);

  const logItem = gabi.bodyLogs.find((b) => b.id === 'eval_gabi_inicial');
  assert.ok(logItem, 'eval_gabi_inicial must exist in gabi.bodyLogs');
  assert.equal(logItem.glute, 94);
  assert.equal(logItem.waist, 70);
  assert.equal(logItem.hip, 84);
  assert.equal(logItem.arm, 27);
  assert.equal(logItem.thigh, 53);
  assert.equal(logItem.weight, 53.5);
});

test('CompetitionEngine.generateWeeklyReport includes glute and initial-vs-latest delta', () => {
  const weekStart = '2026-11-23';
  const weekEnd = '2026-11-29';

  const coupleData = {
    profiles: {
      pedro: {
        name: 'Pedro Pato',
        weeklyGoal: 4,
        goalMode: 'sessions',
        workoutHistory: [],
        bodyLogs: [],
        assessments: [],
        calendarOverrides: {}
      },
      gabi: {
        name: 'Gabiski',
        weeklyGoal: 6,
        goalMode: 'sessions',
        workoutHistory: [],
        bodyLogs: [
          { id: 'eval_gabi_inicial', dateKey: '2026-11-01', weight: 53.5, waist: 70, hip: 84, glute: 94, arm: 27, thigh: 53 },
          { id: 'eval_gabi_latest', dateKey: '2026-11-28', weight: 53.0, waist: 68, hip: 83, glute: 96, arm: 27.5, thigh: 54 }
        ],
        assessments: [
          { id: 'eval_gabi_inicial', dateKey: '2026-11-01', weight: 53.5, waist: 70, hip: 84, glute: 94, arm: 27, thigh: 53 },
          { id: 'eval_gabi_latest', dateKey: '2026-11-28', weight: 53.0, waist: 68, hip: 83, glute: 96, arm: 27.5, thigh: 54 }
        ],
        calendarOverrides: {}
      }
    },
    shared: {
      competition: {
        rules: DEFAULT_RULES,
        currentMonth: {
          monthKey: '2026-11',
          rewards: { pedro: 'Jantar', gabi: 'Passeio' }
        }
      }
    }
  };

  const report = CompetitionEngine.generateWeeklyReport(coupleData, DEFAULT_EXERCISES, weekStart, weekEnd);
  const md = report.markdown;
  assert.ok(md.toLowerCase().includes('glúteo') || md.toLowerCase().includes('glute'), 'Markdown must mention glute/glúteo');
  assert.ok(md.includes('96'), 'Markdown must include latest glute value (96)');
  assert.ok(md.includes('+2') || md.includes('2.0'), 'Markdown must include initial-vs-latest delta (+2 / 2.0)');
});

test('CompetitionEngine.calculateCycleScore strictly filters workouts/logs to [startDate, endDate]', () => {
  const startDate = '2026-11-10';
  const endDate = '2026-11-20';

  const makeData = (pedroWorkouts, gabiWorkouts) => ({
    profiles: {
      pedro: {
        name: 'Pedro Pato',
        weeklyGoal: 4,
        goalMode: 'sessions',
        workoutHistory: pedroWorkouts,
        bodyLogs: [
          { id: 'b_before', dateKey: '2026-11-05', weight: 70 },
          { id: 'b_in', dateKey: '2026-11-15', weight: 71 }
        ]
      },
      gabi: {
        name: 'Gabiski',
        weeklyGoal: 6,
        goalMode: 'sessions',
        workoutHistory: gabiWorkouts,
        bodyLogs: []
      }
    },
    shared: {
      competition: {
        rules: DEFAULT_RULES
      }
    }
  });

  const inRangePedro = [
    { id: 'p_in1', dateKey: '2026-11-10', exercises: [{ exerciseId: 'push_ups', sets: [{ reps: 12 }] }] },
    { id: 'p_in2', dateKey: '2026-11-20', exercises: [{ exerciseId: 'push_ups', sets: [{ reps: 15 }] }] }
  ];
  const withOutOfRangePedro = [
    { id: 'p_before', dateKey: '2026-11-09', exercises: [{ exerciseId: 'push_ups', sets: [{ reps: 10 }] }] },
    ...inRangePedro,
    { id: 'p_after', dateKey: '2026-11-21', exercises: [{ exerciseId: 'push_ups', sets: [{ reps: 20 }] }] }
  ];

  const inRangeGabi = [{ id: 'g_in1', dateKey: '2026-11-12', exercises: [] }];
  const withOutOfRangeGabi = [
    { id: 'g_before', dateKey: '2026-11-01', exercises: [] },
    ...inRangeGabi,
    { id: 'g_after', dateKey: '2026-11-25', exercises: [] }
  ];

  const cycleOnlyInRange = CompetitionEngine.calculateCycleScore(makeData(inRangePedro, inRangeGabi), startDate, endDate);
  const cycleWithOutOfRange = CompetitionEngine.calculateCycleScore(makeData(withOutOfRangePedro, withOutOfRangeGabi), startDate, endDate);

  assert.equal(cycleWithOutOfRange.pedro.total, cycleOnlyInRange.pedro.total, 'Out-of-range Pedro workouts must not affect cycle score');
  assert.equal(cycleWithOutOfRange.gabi.total, cycleOnlyInRange.gabi.total, 'Out-of-range Gabi workouts must not affect cycle score');
});

console.log('\nGroup 7: Post-Feedback Routine & Baseline Updates (v3)');
test('Pedro Cali B/D use bodyweight/floor-towel pulls instead of table/door rows', () => {
  const pedro = DEFAULT_DATA.profiles.pedro;
  const caliB = pedro.routines.find((r) => r.id === 'rt_pedro_cali_b');
  const caliD = pedro.routines.find((r) => r.id === 'rt_pedro_cali_d');
  assert.ok(caliB && caliD, 'Pedro Cali B and Cali D must exist');

  const caliBIds = caliB.exercises.map((e) => e.exerciseId);
  const caliDIds = caliD.exercises.map((e) => e.exerciseId);

  assert.ok(!caliBIds.includes('ex_cali_remada_australiana_mesa'), 'Cali B must not use table row');
  assert.ok(!caliBIds.includes('ex_cali_remada_toalha_porta'), 'Cali B must not use door towel row');
  assert.ok(caliBIds.includes('ex_cali_puxada_deslizante_chao'), 'Cali B must include floor sliding pull');
  assert.ok(caliBIds.includes('ex_cali_remada_chao_cotovelo'), 'Cali B must include supine elbow drive row');

  assert.ok(!caliDIds.includes('ex_cali_remada_australiana_mesa'), 'Cali D must not use table row');
  assert.ok(caliDIds.includes('ex_cali_puxada_deslizante_chao'), 'Cali D must include floor sliding pull');
});

test('Gabi routines and baselines include real gym exercises from reports', () => {
  const gabi = DEFAULT_DATA.profiles.gabi;
  const allGabiRoutineExIds = new Set(
    gabi.routines.flatMap((r) => (r.exercises || []).map((e) => e.exerciseId))
  );
  const expectedIds = [
    'ex_agachamento_smith',
    'ex_cadeira_flexora',
    'ex_remada_maquina_apoio_peito',
    'ex_face_pull'
  ];

  expectedIds.forEach((id) => {
    assert.ok(allGabiRoutineExIds.has(id), `Gabi routines must include ${id}`);
    assert.ok(gabi.baseline[id] && gabi.baseline[id].weight > 0 && gabi.baseline[id].reps > 0, `Gabi baseline must include ${id}`);
  });
});

console.log('\nGroup 8: Exercise Visual Guides & Step-by-Step Coverage');
test('Every exercise in DEFAULT_EXERCISES has a guide, valid pose template, and renders SVG for start and peak', () => {
  const missing = [];
  const invalidPose = [];
  const emptySteps = [];

  DEFAULT_EXERCISES.forEach((ex) => {
    const guide = getExerciseGuide(ex);
    if (!guide || guide.isFallback || !EXERCISE_GUIDES[ex.id]) {
      missing.push(ex.id);
    }
    if (!guide || !POSE_TEMPLATES[guide.pose]) {
      invalidPose.push(ex.id);
    }
    if (!guide || !Array.isArray(guide.steps) || guide.steps.length < 2) {
      emptySteps.push(ex.id);
    }
  });

  assert.deepEqual(missing, [], `Missing explicit guides: ${missing.join(', ')}`);
  assert.deepEqual(invalidPose, [], `Invalid pose keys: ${invalidPose.join(', ')}`);
  assert.deepEqual(emptySteps, [], `Insufficient steps: ${emptySteps.join(', ')}`);

  const svgStart = renderPoseSvg('floor_slide_pull', 0);
  const svgPeak = renderPoseSvg('floor_slide_pull', 1);
  assert.ok(svgStart.includes('<svg') && svgStart.includes('</svg>'), 'Start SVG must be valid');
  assert.ok(svgPeak.includes('<svg') && svgPeak.includes('</svg>'), 'Peak SVG must be valid');
  assert.notEqual(svgStart, svgPeak, 'Start and Peak pose SVGs must differ');
});

test('Custom exercises safely receive an inferred visual guide fallback', () => {
  const custom = {
    id: 'custom_123',
    name: 'Remada com Toalha Custom',
    muscle: 'Costas',
    equipment: 'Peso do Corpo'
  };
  const guide = getExerciseGuide(custom);
  assert.equal(guide.isFallback, true);
  assert.equal(guide.pose, 'floor_slide_pull');
  assert.ok(Array.isArray(guide.steps) && guide.steps.length >= 2);
});

console.log('\nGroup 9: Warm-up "W" Exclusion, explainCycleScore & Cycle Isolation');
test('computeExerciseSetAverage excludes warm-up "W" sets unless all valid sets are warm-up', () => {
  // reps: ignore 'W' 4 reps, average working 12 + 14 = 13
  assert.equal(
    CompetitionEngine.computeExerciseSetAverage(
      [
        { type: 'W', reps: 4, completed: true },
        { type: 'N', reps: 12, completed: true },
        { type: 'N', reps: 14, completed: true }
      ],
      'reps'
    ),
    13
  );

  // time: ignore 'W' 10s, average working 40s + 50s = 45s
  assert.equal(
    CompetitionEngine.computeExerciseSetAverage(
      [
        { type: 'W', seconds: 10, completed: true },
        { type: 'N', seconds: 40, completed: true },
        { type: 'N', seconds: 50, completed: true }
      ],
      'time'
    ),
    45
  );

  // volume: ignore 'W' 20x10=200, average working (60x10=600) + (60x8=480) = 540
  assert.equal(
    CompetitionEngine.computeExerciseSetAverage(
      [
        { type: 'W', weight: 20, reps: 10, completed: true },
        { type: 'N', weight: 60, reps: 10, completed: true },
        { type: 'F', weight: 60, reps: 8, completed: true }
      ],
      'volume'
    ),
    540
  );

  // fallback when every valid completed set is 'W'
  assert.equal(
    CompetitionEngine.computeExerciseSetAverage(
      [
        { type: 'W', reps: 8, completed: true },
        { type: 'W', reps: 10, completed: true }
      ],
      'reps'
    ),
    9
  );

  // incomplete working set must not block fallback to completed 'W' set
  assert.equal(
    CompetitionEngine.computeExerciseSetAverage(
      [
        { type: 'W', reps: 5, completed: true },
        { type: 'N', reps: 12, completed: false }
      ],
      'reps'
    ),
    5
  );
});

test('Warm-up "W" exclusion prevents evolution % drop and calculateWeeklyScore resolves valid prior sessions', () => {
  const profileWithBaseline = {
    weeklyGoal: 4,
    goalMode: 'sessions',
    baseline: {
      ex_cali_flexao_padrao: { reps: 10 }
    },
    workoutHistory: [
      {
        id: 'w_curr',
        dateKey: '2026-11-24',
        exercises: [
          {
            exerciseId: 'ex_cali_flexao_padrao',
            sets: [
              { type: 'W', reps: 4, completed: true },
              { type: 'N', reps: 12, completed: true }
            ]
          }
        ]
      }
    ]
  };

  assert.equal(
    CompetitionEngine.calculateProfileEvolutionPct(profileWithBaseline, '2026-11-23', '2026-11-29'),
    20,
    'Warm-up 4 reps must be excluded so working 12 reps vs baseline 10 gives +20%'
  );

  const profileWithPriorHistory = {
    weeklyGoal: 4,
    goalMode: 'sessions',
    baseline: {},
    workoutHistory: [
      {
        id: 'w_invalid_prior',
        dateKey: '2026-11-01',
        exercises: [{ exerciseId: 'ex_cali_flexao_padrao', sets: [{ type: 'N', reps: 0, completed: true }] }]
      },
      {
        id: 'w_prior',
        dateKey: '2026-11-03',
        exercises: [
          {
            exerciseId: 'ex_cali_flexao_padrao',
            sets: [
              { type: 'W', reps: 5, completed: true },
              { type: 'N', reps: 10, completed: true }
            ]
          }
        ]
      },
      {
        id: 'w_target_week',
        dateKey: '2026-11-10',
        exercises: [
          {
            exerciseId: 'ex_cali_flexao_padrao',
            sets: [
              { type: 'W', reps: 6, completed: true },
              { type: 'N', reps: 12, completed: true }
            ]
          }
        ]
      }
    ]
  };

  const weekScore = CompetitionEngine.calculateWeeklyScore(
    profileWithPriorHistory,
    DEFAULT_RULES,
    '2026-11-09',
    '2026-11-15'
  );
  assert.equal(weekScore.metrics.evolutionPct, 20, 'Prior valid session working average (10) must be used as baseline');
  assert.equal(weekScore.breakdown.evolution, DEFAULT_RULES.evolutionWeight);
});

test('CompetitionEngine.explainCycleScore returns complete weekly/exercise breakdown matching calculateCycleScore', () => {
  const startDate = '2026-11-09';
  const endDate = '2026-11-22'; // 2 full weeks: Nov 9-15, Nov 16-22

  const coupleData = {
    profiles: {
      pedro: {
        name: 'Pedro Pato',
        avatar: '🦅',
        weeklyGoal: 2,
        goalMode: 'sessions',
        baseline: {
          ex_cali_flexao_padrao: { reps: 10 },
          custom_ex_bar: { weight: 40, reps: 10 }
        },
        customExercises: [{ id: 'custom_ex_bar', name: 'Barra Customizada', trackingType: 'reps_weight' }],
        bodyLogs: [{ id: 'bl_p1', dateKey: '2026-11-10', weight: 78 }],
        assessments: [],
        workoutHistory: [
          {
            id: 'pw1',
            dateKey: '2026-11-10',
            trainedTogether: true,
            scheduledOnTime: true,
            exercises: [
              {
                exerciseId: 'ex_cali_flexao_padrao',
                sets: [
                  { type: 'W', reps: 5, completed: true },
                  { type: 'N', reps: 12, completed: true }
                ]
              }
            ]
          },
          {
            id: 'pw2',
            dateKey: '2026-11-12',
            trainedTogether: false,
            scheduledOnTime: true,
            exercises: [
              {
                exerciseId: 'custom_ex_bar',
                sets: [{ type: 'N', weight: 44, reps: 10, completed: true }]
              }
            ]
          },
          {
            id: 'pw3',
            dateKey: '2026-11-18',
            trainedTogether: true,
            scheduledOnTime: false,
            exercises: [
              {
                exerciseId: 'ex_cali_flexao_padrao',
                sets: [{ type: 'N', reps: 11, completed: true }]
              }
            ]
          }
        ]
      },
      gabi: {
        name: 'Gabiski',
        avatar: '🌸',
        weeklyGoal: 2,
        goalMode: 'days',
        baseline: {
          ex_cali_prancha_rkc: { seconds: 30 }
        },
        bodyLogs: [],
        assessments: [],
        workoutHistory: [
          {
            id: 'gw1',
            dateKey: '2026-11-11',
            trainedTogether: true,
            scheduledOnTime: false,
            exercises: [
              {
                exerciseId: 'ex_cali_prancha_rkc',
                sets: [
                  { type: 'W', seconds: 10, completed: true },
                  { type: 'N', seconds: 45, completed: true }
                ]
              }
            ]
          }
        ]
      }
    },
    shared: {
      competition: {
        rules: {
          ...DEFAULT_RULES,
          scheduleTimeEnabled: true,
          scheduleTimePoints: 10
        }
      }
    }
  };

  const cycle = CompetitionEngine.calculateCycleScore(coupleData, startDate, endDate);
  const explained = CompetitionEngine.explainCycleScore(coupleData, DEFAULT_EXERCISES, startDate, endDate);

  assert.equal(explained.startDate, startDate);
  assert.equal(explained.endDate, endDate);
  assert.ok(explained.rules && explained.rules.scheduleTimeEnabled === true);
  assert.equal(explained.weeks.length, 2);
  assert.equal(explained.pedro.weeksCount, 2);
  assert.equal(explained.gabi.weeksCount, 2);
  assert.equal(explained.pedro.total, cycle.pedro.total);
  assert.equal(explained.gabi.total, cycle.gabi.total);
  assert.deepEqual(explained.pedro.breakdown, cycle.pedro.breakdown);
  assert.deepEqual(explained.gabi.breakdown, cycle.gabi.breakdown);
  assert.equal(explained.leader, cycle.leader);
  assert.equal(explained.diff, cycle.diff);

  // Week 1 Pedro details
  const pedroW1 = explained.pedro.weeklyBreakdown[0];
  assert.equal(pedroW1.discipline.achieved, 2);
  assert.equal(pedroW1.discipline.target, 2);
  assert.equal(pedroW1.discipline.mode, 'sessions');
  assert.equal(pedroW1.discipline.ratio, 1);
  assert.equal(pedroW1.togetherCount, 1);
  assert.equal(pedroW1.hasBodyLogInWeek, true);
  assert.equal(pedroW1.onTimeCount, 2);
  assert.equal(pedroW1.exerciseProgress.length, 2);

  const flexaoItem = pedroW1.exerciseProgress.find((e) => e.exerciseId === 'ex_cali_flexao_padrao');
  assert.ok(flexaoItem, 'Week 1 must include ex_cali_flexao_padrao progress');
  assert.equal(flexaoItem.exerciseName, 'Flexão de Braços Padrão (Tempo 2-1-1)');
  assert.equal(flexaoItem.mode, 'reps');
  assert.equal(flexaoItem.baselineAvg, 10);
  assert.equal(flexaoItem.weekAvg, 12);
  assert.equal(flexaoItem.deltaPct, 20);

  const customItem = pedroW1.exerciseProgress.find((e) => e.exerciseId === 'custom_ex_bar');
  assert.ok(customItem, 'Week 1 must include custom exercise progress');
  assert.equal(customItem.exerciseName, 'Barra Customizada');
  assert.equal(customItem.mode, 'volume');
  assert.equal(customItem.baselineAvg, 400);
  assert.equal(customItem.weekAvg, 440);
  assert.equal(customItem.deltaPct, 10);

  // Week 1 Gabi details
  const gabiW1 = explained.gabi.weeklyBreakdown[0];
  assert.equal(gabiW1.discipline.mode, 'days');
  assert.equal(gabiW1.discipline.achieved, 1);
  assert.equal(gabiW1.discipline.ratio, 0.5);
  assert.equal(gabiW1.hasBodyLogInWeek, false);
  assert.equal(gabiW1.exerciseProgress[0].mode, 'time');
  assert.equal(gabiW1.exerciseProgress[0].weekAvg, 45);
  assert.equal(gabiW1.exerciseProgress[0].deltaPct, 50);
});

test('CompetitionEngine.explainCycleScore also strictly isolates workouts/logs to [startDate, endDate]', () => {
  const startDate = '2026-11-10';
  const endDate = '2026-11-20';

  const makeData = (pedroWorkouts, pedroBodyLogs) => ({
    profiles: {
      pedro: {
        name: 'Pedro Pato',
        weeklyGoal: 4,
        goalMode: 'sessions',
        workoutHistory: pedroWorkouts,
        bodyLogs: pedroBodyLogs
      },
      gabi: {
        name: 'Gabiski',
        weeklyGoal: 6,
        goalMode: 'sessions',
        workoutHistory: [],
        bodyLogs: []
      }
    },
    shared: { competition: { rules: DEFAULT_RULES } }
  });

  const inRangeWorkouts = [
    { id: 'p1', dateKey: '2026-11-11', exercises: [{ exerciseId: 'ex_cali_flexao_padrao', sets: [{ reps: 12 }] }] },
    { id: 'p2', dateKey: '2026-11-18', exercises: [{ exerciseId: 'ex_cali_flexao_padrao', sets: [{ reps: 15 }] }] }
  ];
  const outOfRangeWorkouts = [
    { id: 'p_before', dateKey: '2026-11-05', exercises: [{ exerciseId: 'ex_cali_flexao_padrao', sets: [{ reps: 5 }] }] },
    ...inRangeWorkouts,
    { id: 'p_after', dateKey: '2026-11-25', exercises: [{ exerciseId: 'ex_cali_flexao_padrao', sets: [{ reps: 25 }] }] }
  ];

  const inRangeLogs = [{ id: 'b_in', dateKey: '2026-11-12', weight: 75 }];
  const outOfRangeLogs = [
    { id: 'b_before', dateKey: '2026-11-08', weight: 74 },
    ...inRangeLogs,
    { id: 'b_after', dateKey: '2026-11-22', weight: 76 }
  ];

  const resIn = CompetitionEngine.explainCycleScore(makeData(inRangeWorkouts, inRangeLogs), DEFAULT_EXERCISES, startDate, endDate);
  const resWithOut = CompetitionEngine.explainCycleScore(makeData(outOfRangeWorkouts, outOfRangeLogs), DEFAULT_EXERCISES, startDate, endDate);

  assert.equal(resWithOut.pedro.total, resIn.pedro.total);
  assert.deepEqual(resWithOut.pedro.weeklyBreakdown, resIn.pedro.weeklyBreakdown);
  assert.equal(resWithOut.gabi.total, resIn.gabi.total);
});

console.log(`\n========================================`);
console.log(`Tests finished: ${testsPassed} passed, ${testsFailed} failed.`);
console.log(`========================================`);

if (testsFailed > 0) {
  process.exit(1);
}
