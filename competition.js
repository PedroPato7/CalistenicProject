// Motor determinístico de competição do casal e geração de relatório semanal
(function (root) {
  'use strict';

  const DEFAULT_RULES = {
    disciplineEnabled: true,
    disciplineWeight: 50,
    evolutionEnabled: true,
    evolutionWeight: 40,
    evolutionTargetPct: 20,
    togetherBonusEnabled: true,
    togetherBonusPoints: 10,
    bodyLogBonusEnabled: true,
    bodyLogBonusPoints: 5,
    scheduleTimeEnabled: false,
    scheduleTimePoints: 5
  };

  const WEEKDAY_NAMES_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  function round1(val) {
    return Math.round((Number(val) || 0) * 10) / 10;
  }

  function round2(val) {
    return Math.round((Number(val) || 0) * 100) / 100;
  }

  function parseLocalDate(input) {
    if (!input) return new Date();
    if (input instanceof Date) {
      return isNaN(input.getTime()) ? new Date() : new Date(input.getFullYear(), input.getMonth(), input.getDate(), 12, 0, 0);
    }
    const str = String(input).trim();
    const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    if (ymdMatch) {
      return new Date(Number(ymdMatch[1]), Number(ymdMatch[2]) - 1, Number(ymdMatch[3]), 12, 0, 0);
    }
    const parsed = new Date(str);
    if (isNaN(parsed.getTime())) return new Date();
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0);
  }

  function toDateKey(input) {
    if (!input) return '';
    if (typeof input === 'string') {
      const trimmed = input.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    }
    const d = parseLocalDate(input);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getEntryDateKey(entry) {
    if (!entry || typeof entry !== 'object') return '';
    if (entry.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(String(entry.dateKey))) {
      return String(entry.dateKey);
    }
    return toDateKey(entry.finishedAt || entry.startedAt || entry.date || entry.createdAt || '');
  }

  function addDays(dateObj, days) {
    const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 12, 0, 0);
    d.setDate(d.getDate() + days);
    return d;
  }

  function normalizeRange(weekStart, weekEnd) {
    if (!weekStart && !weekEnd) {
      const current = getWeekRange(new Date());
      return { startKey: current.weekStart, endKey: current.weekEnd };
    }
    if (weekStart && !weekEnd) {
      const range = getWeekRange(weekStart);
      return { startKey: range.weekStart, endKey: range.weekEnd };
    }
    const startKey = toDateKey(weekStart);
    const endKey = toDateKey(weekEnd);
    return startKey <= endKey
      ? { startKey, endKey }
      : { startKey: endKey, endKey: startKey };
  }

  function getWeekRange(dateInput) {
    const base = parseLocalDate(dateInput);
    const dayOfWeek = base.getDay(); // 0=Dom .. 6=Sab
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = addDays(base, diffToMonday);
    const sunday = addDays(monday, 6);

    const dates = [];
    for (let i = 0; i < 7; i++) {
      dates.push(toDateKey(addDays(monday, i)));
    }

    const weekStart = dates[0];
    const weekEnd = dates[6];
    return {
      weekStart,
      weekEnd,
      start: weekStart,
      end: weekEnd,
      dates,
      key: weekStart
    };
  }

  function getMonthWeeks(monthKey) {
    let year;
    let monthIndex;
    const match = /^(\d{4})-(\d{2})$/.exec(String(monthKey || '').trim());
    if (match) {
      year = Number(match[1]);
      monthIndex = Number(match[2]) - 1;
    } else {
      const now = new Date();
      year = now.getFullYear();
      monthIndex = now.getMonth();
    }

    const firstDay = new Date(year, monthIndex, 1, 12, 0, 0);
    const lastDay = new Date(year, monthIndex + 1, 0, 12, 0, 0);
    const firstKey = toDateKey(firstDay);
    const lastKey = toDateKey(lastDay);

    const weeks = [];
    const seen = new Set();
    let cursor = getWeekRange(firstDay);

    while (cursor.weekStart <= lastKey) {
      if (cursor.weekEnd >= firstKey && !seen.has(cursor.weekStart)) {
        seen.add(cursor.weekStart);
        const overlapDays = cursor.dates.filter((dk) => dk >= firstKey && dk <= lastKey).length;
        weeks.push({
          ...cursor,
          overlapDays
        });
      }
      cursor = getWeekRange(addDays(parseLocalDate(cursor.weekStart), 7));
    }

    return weeks;
  }

  function getWorkoutsInRange(profile, startKey, endKey) {
    const history = Array.isArray(profile?.workoutHistory) ? profile.workoutHistory : [];
    return history.filter((w) => {
      const dk = getEntryDateKey(w);
      return dk && dk >= startKey && dk <= endKey;
    });
  }

  function countWeekDiscipline(profile, weekStart, weekEnd) {
    const { startKey, endKey } = normalizeRange(weekStart, weekEnd);
    const workouts = getWorkoutsInRange(profile, startKey, endKey);

    const sessionsCount = workouts.length;
    const uniqueDays = new Set(workouts.map((w) => getEntryDateKey(w)).filter(Boolean));
    const daysCount = uniqueDays.size;

    const mode = profile?.goalMode === 'days' ? 'days' : 'sessions';
    const target = Math.max(1, Number(profile?.weeklyGoal) || 1);
    const achieved = mode === 'days' ? daysCount : sessionsCount;
    const ratio = Math.min(1, achieved / target);
    const completed = achieved >= target;

    return {
      sessionsCount,
      daysCount,
      achieved,
      target,
      mode,
      ratio: round2(ratio),
      completed
    };
  }

  function detectMetricMode(sets, baseEntry) {
    if (baseEntry && typeof baseEntry === 'object') {
      if (Number(baseEntry.seconds) > 0 && !(Number(baseEntry.reps) > 0)) {
        return 'time';
      }
      if (Number(baseEntry.weight) > 0 && Number(baseEntry.reps) > 0) {
        return 'volume';
      }
      if (Number(baseEntry.reps) > 0) {
        return 'reps';
      }
    }

    const validSets = (sets || []).filter((s) => s && s.completed !== false);
    if (validSets.some((s) => Number(s.seconds) > 0 || Number(s.durationSeconds) > 0)) {
      return 'time';
    }
    if (validSets.some((s) => Number(s.weight) > 0 && Number(s.reps) > 0)) {
      return 'volume';
    }
    return 'reps';
  }

  function computeSetMetric(setObj, mode) {
    if (!setObj || setObj.completed === false) return null;
    if (mode === 'time') {
      const sec = Number(setObj.seconds ?? setObj.durationSeconds ?? setObj.reps);
      return Number.isFinite(sec) && sec > 0 ? sec : null;
    }
    if (mode === 'volume') {
      const w = Number(setObj.weight);
      const r = Number(setObj.reps);
      if (Number.isFinite(w) && w > 0 && Number.isFinite(r) && r > 0) {
        return w * r;
      }
      return null;
    }
    const reps = Number(setObj.reps);
    return Number.isFinite(reps) && reps > 0 ? reps : null;
  }

  function getBaseMetricValue(baseEntry, mode) {
    if (baseEntry === null || baseEntry === undefined) return 0;
    if (typeof baseEntry === 'number') {
      return Number.isFinite(baseEntry) && baseEntry > 0 ? baseEntry : 0;
    }
    if (typeof baseEntry === 'object') {
      if (mode === 'time') {
        return Math.max(0, Number(baseEntry.seconds ?? baseEntry.durationSeconds ?? baseEntry.reps) || 0);
      }
      if (mode === 'volume') {
        const w = Number(baseEntry.weight) || 0;
        const r = Number(baseEntry.reps) || 0;
        if (w > 0 && r > 0) return w * r;
        return r > 0 ? r : 0;
      }
      return Math.max(0, Number(baseEntry.reps) || 0);
    }
    return 0;
  }

  function computeExerciseSetAverage(sets, mode) {
    const values = (sets || [])
      .map((s) => computeSetMetric(s, mode))
      .filter((v) => v !== null && v > 0);
    if (values.length === 0) return 0;
    const sum = values.reduce((acc, v) => acc + v, 0);
    return sum / values.length;
  }

  function calculateExerciseProgressDetails(profile, weekStart, weekEnd) {
    const { startKey, endKey } = normalizeRange(weekStart, weekEnd);
    const weekWorkouts = getWorkoutsInRange(profile, startKey, endKey);
    if (weekWorkouts.length === 0) return [];

    const baselineMap = (profile && profile.baseline && typeof profile.baseline === 'object')
      ? profile.baseline
      : {};

    const allHistory = Array.isArray(profile?.workoutHistory) ? profile.workoutHistory : [];
    const sortedHistory = [...allHistory]
      .filter((w) => getEntryDateKey(w) && getEntryDateKey(w) <= endKey)
      .sort((a, b) => {
        const da = getEntryDateKey(a);
        const db = getEntryDateKey(b);
        if (da !== db) return da < db ? -1 : 1;
        return String(a.startedAt || a.finishedAt || '').localeCompare(String(b.startedAt || b.finishedAt || ''));
      });

    // Agrupa todas as séries por exerciseId dentro da semana
    const weekSetsByExercise = new Map();
    weekWorkouts.forEach((w) => {
      const exercises = Array.isArray(w.exercises) ? w.exercises : [];
      exercises.forEach((ex) => {
        if (!ex || !ex.exerciseId) return;
        const sets = Array.isArray(ex.sets) ? ex.sets : [];
        if (!weekSetsByExercise.has(ex.exerciseId)) {
          weekSetsByExercise.set(ex.exerciseId, []);
        }
        weekSetsByExercise.get(ex.exerciseId).push(...sets);
      });
    });

    const details = [];
    weekSetsByExercise.forEach((weekSets, exerciseId) => {
      const baseEntry = baselineMap[exerciseId];
      let mode = detectMetricMode(weekSets, baseEntry);
      let baseVal = getBaseMetricValue(baseEntry, mode);

      // Se não estiver em baseline, busca a sessão mais antiga do histórico (preferencialmente anterior à semana)
      if (!(baseVal > 0)) {
        const priorSession = sortedHistory.find((w) => {
          const dk = getEntryDateKey(w);
          if (dk >= startKey) return false;
          return Array.isArray(w.exercises) && w.exercises.some((ex) => ex && ex.exerciseId === exerciseId && Array.isArray(ex.sets) && ex.sets.length > 0);
        });

        const fallbackSession = priorSession || sortedHistory.find((w) =>
          Array.isArray(w.exercises) && w.exercises.some((ex) => ex && ex.exerciseId === exerciseId && Array.isArray(ex.sets) && ex.sets.length > 0)
        );

        if (fallbackSession) {
          const matchedEx = fallbackSession.exercises.find((ex) => ex && ex.exerciseId === exerciseId);
          if (matchedEx && Array.isArray(matchedEx.sets)) {
            mode = detectMetricMode(matchedEx.sets, null);
            baseVal = computeExerciseSetAverage(matchedEx.sets, mode);
          }
        }
      }

      const weekAvg = computeExerciseSetAverage(weekSets, mode);
      if (baseVal > 0 && weekAvg > 0) {
        const pct = ((weekAvg - baseVal) / baseVal) * 100;
        details.push({
          exerciseId,
          mode,
          baselineAvg: round2(baseVal),
          weekAvg: round2(weekAvg),
          deltaPct: round1(pct)
        });
      }
    });

    return details;
  }

  function calculateProfileEvolutionPct(profile, weekStart, weekEnd) {
    const details = calculateExerciseProgressDetails(profile, weekStart, weekEnd);
    if (details.length === 0) return 0;
    const avgPct = details.reduce((acc, item) => acc + item.deltaPct, 0) / details.length;
    return Number.isFinite(avgPct) ? round1(avgPct) : 0;
  }

  function hasWeightOrAssessmentInRange(profile, startKey, endKey) {
    const bodyLogs = Array.isArray(profile?.bodyLogs) ? profile.bodyLogs : [];
    const assessments = Array.isArray(profile?.assessments) ? profile.assessments : [];
    const combined = [...bodyLogs, ...assessments];
    return combined.some((entry) => {
      const dk = getEntryDateKey(entry);
      return dk && dk >= startKey && dk <= endKey;
    });
  }

  function calculateWeeklyScore(profile, rules, weekStart, weekEnd) {
    const { startKey, endKey } = normalizeRange(weekStart, weekEnd);
    const mergedRules = { ...DEFAULT_RULES, ...(rules || {}) };

    const discipline = countWeekDiscipline(profile, startKey, endKey);
    const workouts = getWorkoutsInRange(profile, startKey, endKey);
    const evolutionPct = calculateProfileEvolutionPct(profile, startKey, endKey);

    const togetherCount = workouts.filter((w) => Boolean(w && w.trainedTogether)).length;
    const onTimeCount = workouts.filter((w) => Boolean(w && w.scheduledOnTime)).length;
    const hasBodyLogInWeek = hasWeightOrAssessmentInRange(profile, startKey, endKey);

    const disciplineScore = mergedRules.disciplineEnabled
      ? round2(discipline.ratio * (Number(mergedRules.disciplineWeight) || 0))
      : 0;

    const evoTarget = Math.max(1, Number(mergedRules.evolutionTargetPct) || 20);
    const evoRatio = Math.min(1, Math.max(0, evolutionPct) / evoTarget);
    const evolutionScore = mergedRules.evolutionEnabled
      ? round2(evoRatio * (Number(mergedRules.evolutionWeight) || 0))
      : 0;

    const togetherRatio = togetherCount > 0
      ? Math.min(1, togetherCount / Math.max(1, discipline.target))
      : 0;
    const togetherScore = mergedRules.togetherBonusEnabled
      ? round2(togetherRatio * (Number(mergedRules.togetherBonusPoints) || 0))
      : 0;

    const bodyLogScore = (mergedRules.bodyLogBonusEnabled && hasBodyLogInWeek)
      ? round2(Number(mergedRules.bodyLogBonusPoints) || 0)
      : 0;

    const onTimeRatio = onTimeCount > 0
      ? Math.min(1, onTimeCount / Math.max(1, discipline.target))
      : 0;
    const scheduleTimeScore = mergedRules.scheduleTimeEnabled
      ? round2(onTimeRatio * (Number(mergedRules.scheduleTimePoints) || 0))
      : 0;

    const total = round1(
      disciplineScore +
      evolutionScore +
      togetherScore +
      bodyLogScore +
      scheduleTimeScore
    );

    return {
      total,
      breakdown: {
        discipline: disciplineScore,
        evolution: evolutionScore,
        together: togetherScore,
        bodyLog: bodyLogScore,
        scheduleTime: scheduleTimeScore
      },
      metrics: {
        ...discipline,
        evolutionPct,
        togetherCount,
        hasBodyLogInWeek,
        onTimeCount
      }
    };
  }

  function aggregateProfileMonth(profile, rules, weeks) {
    const breakdown = {
      discipline: 0,
      evolution: 0,
      together: 0,
      bodyLog: 0,
      scheduleTime: 0
    };
    let sessionsCount = 0;
    let daysCount = 0;
    const weeklyScores = [];

    weeks.forEach((wk) => {
      const score = calculateWeeklyScore(profile, rules, wk.weekStart, wk.weekEnd);
      breakdown.discipline = round2(breakdown.discipline + score.breakdown.discipline);
      breakdown.evolution = round2(breakdown.evolution + score.breakdown.evolution);
      breakdown.together = round2(breakdown.together + score.breakdown.together);
      breakdown.bodyLog = round2(breakdown.bodyLog + score.breakdown.bodyLog);
      breakdown.scheduleTime = round2(breakdown.scheduleTime + score.breakdown.scheduleTime);
      sessionsCount += score.metrics.sessionsCount;
      daysCount += score.metrics.daysCount;
      weeklyScores.push({
        weekStart: wk.weekStart,
        weekEnd: wk.weekEnd,
        ...score
      });
    });

    const total = round1(
      breakdown.discipline +
      breakdown.evolution +
      breakdown.together +
      breakdown.bodyLog +
      breakdown.scheduleTime
    );

    return {
      total,
      breakdown,
      sessionsCount,
      daysCount,
      weeksCount: weeks.length,
      weeklyScores
    };
  }

  function calculateMonthScore(coupleData, monthKey) {
    const resolvedMonthKey = monthKey ||
      coupleData?.shared?.competition?.currentMonth?.monthKey ||
      toDateKey(new Date()).slice(0, 7);

    const rules = coupleData?.shared?.competition?.rules || DEFAULT_RULES;
    const weeks = getMonthWeeks(resolvedMonthKey);
    const pedroProfile = coupleData?.profiles?.pedro || {};
    const gabiProfile = coupleData?.profiles?.gabi || {};

    const pedro = aggregateProfileMonth(pedroProfile, rules, weeks);
    const gabi = aggregateProfileMonth(gabiProfile, rules, weeks);

    const diff = round1(Math.abs(pedro.total - gabi.total));
    let leader = 'tie';
    if (pedro.total > gabi.total) leader = 'pedro';
    else if (gabi.total > pedro.total) leader = 'gabi';

    return {
      monthKey: resolvedMonthKey,
      weeks,
      pedro,
      gabi,
      leader,
      diff
    };
  }

  function buildExerciseNameLookup(exercisesCatalog, profile) {
    const map = new Map();
    const lists = [
      Array.isArray(exercisesCatalog) ? exercisesCatalog : [],
      Array.isArray(profile?.customExercises) ? profile.customExercises : []
    ];
    lists.forEach((arr) => {
      arr.forEach((ex) => {
        if (ex && ex.id) {
          map.set(ex.id, ex.name || ex.id);
        }
      });
    });
    return map;
  }

  function getLatestEntry(entries) {
    if (!Array.isArray(entries) || entries.length === 0) return null;
    return [...entries].sort((a, b) => {
      const da = getEntryDateKey(a) || String(a.date || a.createdAt || '');
      const db = getEntryDateKey(b) || String(b.date || b.createdAt || '');
      return db.localeCompare(da);
    })[0];
  }

  function collectProfileFeedbacks(profile, startKey, endKey, nameMap) {
    const workouts = getWorkoutsInRange(profile, startKey, endKey);
    const feedbacks = [];

    workouts.forEach((w) => {
      const dateKey = getEntryDateKey(w);
      const routineName = w.routineName || w.routineId || 'Treino avulso';
      const exercises = Array.isArray(w.exercises) ? w.exercises : [];
      exercises.forEach((ex) => {
        if (!ex) return;
        const fb = ex.feedback;
        const note = ex.feedbackNote ? String(ex.feedbackNote).trim() : '';
        if (fb === 'pain' || fb === 'hard' || fb === 'easy' || note) {
          feedbacks.push({
            dateKey,
            workoutId: w.id || null,
            routineName,
            exerciseId: ex.exerciseId,
            exerciseName: nameMap.get(ex.exerciseId) || ex.exerciseId,
            feedback: fb || 'note',
            feedbackNote: note
          });
        }
      });
    });

    return feedbacks;
  }

  function collectOverridesInRange(profile, startKey, endKey) {
    const overrides = profile?.calendarOverrides && typeof profile.calendarOverrides === 'object'
      ? profile.calendarOverrides
      : {};
    const list = [];
    Object.keys(overrides).sort().forEach((dk) => {
      if (dk >= startKey && dk <= endKey) {
        list.push({ dateKey: dk, value: overrides[dk] });
      }
    });
    return list;
  }

  function formatOffDaysLabels(defaultOffDays) {
    if (!Array.isArray(defaultOffDays) || defaultOffDays.length === 0) return 'Nenhum';
    return defaultOffDays
      .map((d) => WEEKDAY_NAMES_PT[Number(d)] || String(d))
      .join(', ');
  }

  function summarizeProfileForReport(profileKey, profile, rules, exercisesCatalog, startKey, endKey) {
    const nameMap = buildExerciseNameLookup(exercisesCatalog, profile);
    const score = calculateWeeklyScore(profile, rules, startKey, endKey);
    const progress = calculateExerciseProgressDetails(profile, startKey, endKey).map((item) => ({
      ...item,
      exerciseName: nameMap.get(item.exerciseId) || item.exerciseId
    }));
    const feedbacks = collectProfileFeedbacks(profile, startKey, endKey, nameMap);
    const overridesInWeek = collectOverridesInRange(profile, startKey, endKey);
    const latestBodyLog = getLatestEntry(profile?.bodyLogs);
    const latestAssessment = getLatestEntry(profile?.assessments);

    return {
      profileId: profileKey,
      name: profile?.name || profileKey,
      avatar: profile?.avatar || '',
      goal: profile?.goal || '',
      discipline: {
        sessionsCount: score.metrics.sessionsCount,
        daysCount: score.metrics.daysCount,
        achieved: score.metrics.achieved,
        target: score.metrics.target,
        mode: score.metrics.mode,
        completed: score.metrics.completed,
        ratio: score.metrics.ratio
      },
      defaultOffDays: Array.isArray(profile?.defaultOffDays) ? profile.defaultOffDays : [],
      overridesInWeek,
      evolutionPct: score.metrics.evolutionPct,
      exerciseProgress: progress,
      feedbacks,
      latestBodyLog,
      latestAssessment,
      weeklyScore: score
    };
  }

  function feedbackLabelPt(fb) {
    if (fb === 'pain') return 'Dor / Desconforto';
    if (fb === 'hard') return 'Difícil / Pesado';
    if (fb === 'easy') return 'Fácil / Leve';
    return 'Observação';
  }

  function renderProfileMarkdownSection(summary) {
    const lines = [];
    lines.push(`### ${summary.avatar ? summary.avatar + ' ' : ''}${summary.name}`);
    if (summary.goal) lines.push(`- **Objetivo:** ${summary.goal}`);
    lines.push(
      `- **Frequência na semana:** ${summary.discipline.achieved}/${summary.discipline.target} ` +
      `(${summary.discipline.mode === 'days' ? 'dias' : 'sessões'}) — ` +
      `${summary.discipline.sessionsCount} sessões em ${summary.discipline.daysCount} dias ` +
      `[${summary.discipline.completed ? 'Meta batida' : 'Em andamento'}]`
    );
    lines.push(`- **Folgas padrão:** ${formatOffDaysLabels(summary.defaultOffDays)}`);

    if (summary.overridesInWeek.length > 0) {
      const ovTxt = summary.overridesInWeek
        .map((o) => `${o.dateKey}: ${typeof o.value === 'object' ? JSON.stringify(o.value) : o.value}`)
        .join('; ');
      lines.push(`- **Ajustes/Overrides na semana:** ${ovTxt}`);
    } else {
      lines.push('- **Ajustes/Overrides na semana:** Nenhum');
    }

    lines.push(
      `- **Pontuação semanal:** **${summary.weeklyScore.total} pts** ` +
      `(Disciplina ${summary.weeklyScore.breakdown.discipline} | Evolução ${summary.weeklyScore.breakdown.evolution} | ` +
      `Juntos ${summary.weeklyScore.breakdown.together} | Medidas ${summary.weeklyScore.breakdown.bodyLog} | ` +
      `Horário ${summary.weeklyScore.breakdown.scheduleTime})`
    );
    lines.push(`- **Evolução média vs baseline:** ${summary.evolutionPct >= 0 ? '+' : ''}${summary.evolutionPct}%`);

    if (summary.exerciseProgress.length > 0) {
      lines.push('- **Progresso por exercício:**');
      summary.exerciseProgress.forEach((p) => {
        const unit = p.mode === 'time' ? 's' : (p.mode === 'volume' ? ' vol' : ' reps');
        lines.push(`  - ${p.exerciseName}: baseline ${p.baselineAvg}${unit} → semana ${p.weekAvg}${unit} (${p.deltaPct >= 0 ? '+' : ''}${p.deltaPct}%)`);
      });
    } else {
      lines.push('- **Progresso por exercício:** Sem sessões suficientes nesta semana.');
    }

    if (summary.feedbacks.length > 0) {
      lines.push('- **Feedbacks de exercícios (dor/dificuldade/facilidade):**');
      summary.feedbacks.forEach((f) => {
        const noteStr = f.feedbackNote ? ` — "${f.feedbackNote}"` : '';
        lines.push(`  - [${f.dateKey} | ${f.routineName}] **${f.exerciseName}** — *${feedbackLabelPt(f.feedback)}*${noteStr}`);
      });
    } else {
      lines.push('- **Feedbacks de exercícios:** Nenhum exercício marcado com dor, difícil ou fácil.');
    }

    if (summary.latestBodyLog) {
      const bl = summary.latestBodyLog;
      const dk = getEntryDateKey(bl) || '—';
      lines.push(`- **Último registro corporal (${dk}):** Peso ${bl.weight ?? '—'} kg` +
        `${bl.waist ? ` | Cintura ${bl.waist} cm` : ''}` +
        `${bl.chest ? ` | Peito ${bl.chest} cm` : ''}` +
        `${bl.arm ? ` | Braço ${bl.arm} cm` : ''}`);
    } else {
      lines.push('- **Último registro corporal:** Nenhum registro ainda.');
    }

    if (summary.latestAssessment) {
      const as = summary.latestAssessment;
      const dk = getEntryDateKey(as) || '—';
      const note = as.notes || as.summary || as.bodyFatPct ? `BF ${as.bodyFatPct ?? '—'}% ${as.notes || ''}`.trim() : JSON.stringify(as);
      lines.push(`- **Última avaliação (${dk}):** ${note}`);
    } else {
      lines.push('- **Última avaliação:** Nenhuma avaliação registrada ainda.');
    }

    return lines.join('\n');
  }

  function generateWeeklyReport(coupleData, exercisesCatalog, weekStart, weekEnd) {
    const { startKey, endKey } = normalizeRange(weekStart, weekEnd);
    const rules = coupleData?.shared?.competition?.rules || DEFAULT_RULES;
    const monthKey = startKey.slice(0, 7);

    const pedroProfile = coupleData?.profiles?.pedro || { name: 'Pedro Pato' };
    const gabiProfile = coupleData?.profiles?.gabi || { name: 'Gabiski' };

    const pedroSummary = summarizeProfileForReport('pedro', pedroProfile, rules, exercisesCatalog, startKey, endKey);
    const gabiSummary = summarizeProfileForReport('gabi', gabiProfile, rules, exercisesCatalog, startKey, endKey);
    const monthScore = calculateMonthScore(coupleData, monthKey);

    let weekLeader = 'tie';
    if (pedroSummary.weeklyScore.total > gabiSummary.weeklyScore.total) weekLeader = 'pedro';
    else if (gabiSummary.weeklyScore.total > pedroSummary.weeklyScore.total) weekLeader = 'gabi';

    const weekLeaderLabel = weekLeader === 'tie'
      ? 'Empate na semana'
      : `${weekLeader === 'pedro' ? pedroSummary.name : gabiSummary.name} na liderança semanal`;

    const monthLeaderLabel = monthScore.leader === 'tie'
      ? 'Empate no mês'
      : `${monthScore.leader === 'pedro' ? pedroSummary.name : gabiSummary.name} na liderança mensal (+${monthScore.diff} pts)`;

    const markdown = [
      `# Relatório Semanal de Treino — ${startKey} a ${endKey}`,
      '',
      '## Placar da Competição',
      `- **Semana (${startKey} a ${endKey}):** ${pedroSummary.name} **${pedroSummary.weeklyScore.total} pts** × **${gabiSummary.weeklyScore.total} pts** ${gabiSummary.name} (${weekLeaderLabel})`,
      `- **Mês (${monthScore.monthKey}):** ${pedroSummary.name} **${monthScore.pedro.total} pts** × **${monthScore.gabi.total} pts** ${gabiSummary.name} (${monthLeaderLabel})`,
      '',
      renderProfileMarkdownSection(pedroSummary),
      '',
      renderProfileMarkdownSection(gabiSummary)
    ].join('\n');

    const jsonSummary = {
      weekStart: startKey,
      weekEnd: endKey,
      monthKey: monthScore.monthKey,
      competition: {
        weekLeader,
        pedroWeeklyTotal: pedroSummary.weeklyScore.total,
        gabiWeeklyTotal: gabiSummary.weeklyScore.total,
        monthScore
      },
      profiles: {
        pedro: pedroSummary,
        gabi: gabiSummary
      }
    };

    return {
      markdown,
      jsonSummary
    };
  }

  const CompetitionEngine = {
    DEFAULT_RULES,
    toDateKey,
    getWeekRange,
    getMonthWeeks,
    countWeekDiscipline,
    calculateProfileEvolutionPct,
    calculateWeeklyScore,
    calculateMonthScore,
    generateWeeklyReport
  };

  if (root) {
    root.CompetitionEngine = CompetitionEngine;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      CompetitionEngine,
      ...CompetitionEngine
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
