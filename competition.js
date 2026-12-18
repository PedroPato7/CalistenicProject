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

  function getCycleWeeks(startDate, endDate) {
    const { startKey, endKey } = normalizeRange(startDate, endDate);
    const weeks = [];
    const seen = new Set();
    let cursor = getWeekRange(parseLocalDate(startKey));

    while (cursor.weekStart <= endKey) {
      if (cursor.weekEnd >= startKey && !seen.has(cursor.weekStart)) {
        seen.add(cursor.weekStart);
        const overlapDates = cursor.dates.filter((dk) => dk >= startKey && dk <= endKey);
        const overlapDays = overlapDates.length;
        const effectiveStart = overlapDates[0] || startKey;
        const effectiveEnd = overlapDates[overlapDates.length - 1] || endKey;
        weeks.push({
          ...cursor,
          overlapDays,
          effectiveStart,
          effectiveEnd
        });
      }
      cursor = getWeekRange(addDays(parseLocalDate(cursor.weekStart), 7));
    }

    return weeks;
  }

  function getMonthBounds(monthKey) {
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
    return {
      startDate: toDateKey(firstDay),
      endDate: toDateKey(lastDay)
    };
  }

  function getMonthWeeks(monthKey) {
    const { startDate, endDate } = getMonthBounds(monthKey);
    return getCycleWeeks(startDate, endDate);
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
    const list = Array.isArray(sets) ? sets : [];
    const workingValues = list
      .filter((s) => s && s.type !== 'W')
      .map((s) => computeSetMetric(s, mode))
      .filter((v) => v !== null && v > 0);
    const values = workingValues.length > 0
      ? workingValues
      : list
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
        const isValidExerciseEntry = (ex) => {
          if (!ex || ex.exerciseId !== exerciseId || !Array.isArray(ex.sets) || ex.sets.length === 0) return false;
          return computeExerciseSetAverage(ex.sets, detectMetricMode(ex.sets, null)) > 0;
        };
        const hasValidSetsForExercise = (w) => Array.isArray(w.exercises) && w.exercises.some(isValidExerciseEntry);

        const priorSession = sortedHistory.find((w) => getEntryDateKey(w) < startKey && hasValidSetsForExercise(w));
        const fallbackSession = priorSession || sortedHistory.find(hasValidSetsForExercise);

        if (fallbackSession) {
          const matchedEx = fallbackSession.exercises.find(isValidExerciseEntry);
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

  function aggregateProfileCycle(profile, rules, weeks) {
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
      const evalStart = wk.effectiveStart || wk.weekStart;
      const evalEnd = wk.effectiveEnd || wk.weekEnd;
      const score = calculateWeeklyScore(profile, rules, evalStart, evalEnd);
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
        effectiveStart: evalStart,
        effectiveEnd: evalEnd,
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

  function filterProfileToRange(profile, startKey, endKey) {
    if (!profile || typeof profile !== 'object') return {};
    const inRange = (entry) => {
      const dk = getEntryDateKey(entry);
      return Boolean(dk && dk >= startKey && dk <= endKey);
    };
    return {
      ...profile,
      workoutHistory: Array.isArray(profile.workoutHistory) ? profile.workoutHistory.filter(inRange) : [],
      bodyLogs: Array.isArray(profile.bodyLogs) ? profile.bodyLogs.filter(inRange) : [],
      assessments: Array.isArray(profile.assessments) ? profile.assessments.filter(inRange) : []
    };
  }

  function calculateCycleScore(coupleData, startDate, endDate) {
    const { startKey, endKey } = normalizeRange(startDate, endDate);
    const rules = coupleData?.shared?.competition?.rules || DEFAULT_RULES;
    const weeks = getCycleWeeks(startKey, endKey);
    const pedroProfile = filterProfileToRange(coupleData?.profiles?.pedro, startKey, endKey);
    const gabiProfile = filterProfileToRange(coupleData?.profiles?.gabi, startKey, endKey);

    const pedro = aggregateProfileCycle(pedroProfile, rules, weeks);
    const gabi = aggregateProfileCycle(gabiProfile, rules, weeks);

    const diff = round1(Math.abs(pedro.total - gabi.total));
    let leader = 'tie';
    if (pedro.total > gabi.total) leader = 'pedro';
    else if (gabi.total > pedro.total) leader = 'gabi';

    return {
      startDate: startKey,
      endDate: endKey,
      weeks,
      pedro,
      gabi,
      leader,
      diff
    };
  }

  function calculateMonthScore(coupleData, monthKey) {
    const currentMonth = coupleData?.shared?.competition?.currentMonth;
    const resolvedMonthKey = monthKey ||
      currentMonth?.monthKey ||
      toDateKey(new Date()).slice(0, 7);

    const useCustomCycle = Boolean(
      currentMonth &&
      currentMonth.startDate &&
      currentMonth.endDate &&
      (!monthKey || !currentMonth.monthKey || monthKey === currentMonth.monthKey)
    );

    const { startDate, endDate } = useCustomCycle
      ? { startDate: currentMonth.startDate, endDate: currentMonth.endDate }
      : getMonthBounds(resolvedMonthKey);

    const cycleResult = calculateCycleScore(coupleData, startDate, endDate);

    return {
      monthKey: resolvedMonthKey,
      ...cycleResult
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

  const BODY_METRIC_FIELDS = [
    { key: 'weight', label: 'Peso', unit: 'kg' },
    { key: 'waist', label: 'Cintura', unit: 'cm' },
    { key: 'hip', label: 'Quadril', unit: 'cm' },
    { key: 'glute', label: 'Glúteo', unit: 'cm' },
    { key: 'thigh', label: 'Coxa', unit: 'cm' },
    { key: 'chest', label: 'Peito', unit: 'cm' },
    { key: 'arm', label: 'Braço', unit: 'cm' },
    { key: 'bodyFatPct', label: 'BF', unit: '%' }
  ];

  function sortEntriesByDate(entries, descending) {
    if (!Array.isArray(entries) || entries.length === 0) return [];
    return [...entries].sort((a, b) => {
      const da = getEntryDateKey(a) || String(a.date || a.createdAt || '');
      const db = getEntryDateKey(b) || String(b.date || b.createdAt || '');
      return descending ? db.localeCompare(da) : da.localeCompare(db);
    });
  }

  function getLatestEntry(entries) {
    return sortEntriesByDate(entries, true)[0] || null;
  }

  function getInitialEntry(entries) {
    return sortEntriesByDate(entries, false)[0] || null;
  }

  function computeBodyDeltas(initialEntry, latestEntry) {
    if (!initialEntry || !latestEntry || initialEntry === latestEntry) return [];
    const deltas = [];
    BODY_METRIC_FIELDS.forEach(({ key, label, unit }) => {
      const initVal = Number(initialEntry[key]);
      const latestVal = Number(latestEntry[key]);
      if (Number.isFinite(initVal) && initVal > 0 && Number.isFinite(latestVal) && latestVal > 0) {
        const delta = round1(latestVal - initVal);
        deltas.push({
          key,
          label,
          unit,
          initial: initVal,
          latest: latestVal,
          delta
        });
      }
    });
    return deltas;
  }

  function formatBodyMeasurements(entry, includeWeightFallback) {
    if (!entry || typeof entry !== 'object') return [];
    const parts = [];
    BODY_METRIC_FIELDS.forEach(({ key, label, unit }) => {
      const val = entry[key];
      if (val !== undefined && val !== null && val !== '' && Number.isFinite(Number(val))) {
        parts.push(`${label} ${val}${unit === '%' ? '%' : ' ' + unit}`);
      } else if (key === 'weight' && includeWeightFallback) {
        parts.push('Peso — kg');
      }
    });
    return parts;
  }

  function formatDeltasSummary(deltas) {
    return deltas
      .map((d) => `${d.label} ${d.delta > 0 ? '+' : ''}${d.delta}${d.unit === '%' ? '%' : ' ' + d.unit}`)
      .join(' | ');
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
    const initialBodyLog = getInitialEntry(profile?.bodyLogs);
    const latestBodyLog = getLatestEntry(profile?.bodyLogs);
    const bodyDeltas = computeBodyDeltas(initialBodyLog, latestBodyLog);
    const initialAssessment = getInitialEntry(profile?.assessments);
    const latestAssessment = getLatestEntry(profile?.assessments);
    const assessmentDeltas = computeBodyDeltas(initialAssessment, latestAssessment);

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
      initialBodyLog,
      latestBodyLog,
      bodyDeltas,
      initialAssessment,
      latestAssessment,
      assessmentDeltas,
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
      const measurements = formatBodyMeasurements(bl, true).join(' | ');
      lines.push(`- **Último registro corporal (${dk}):** ${measurements}`);
      if (Array.isArray(summary.bodyDeltas) && summary.bodyDeltas.length > 0) {
        const initDk = getEntryDateKey(summary.initialBodyLog) || 'inicial';
        lines.push(`- **Variação corporal (${dk} vs ${initDk}):** ${formatDeltasSummary(summary.bodyDeltas)}`);
      }
    } else {
      lines.push('- **Último registro corporal:** Nenhum registro ainda.');
    }

    if (summary.latestAssessment) {
      const as = summary.latestAssessment;
      const dk = getEntryDateKey(as) || '—';
      const parts = [];
      if (as.title) parts.push(as.title);
      parts.push(...formatBodyMeasurements(as, false));
      const textNote = as.notes || as.summary || as.summaryText || '';
      if (textNote) parts.push(textNote);
      const summaryText = parts.length > 0 ? parts.join(' | ') : JSON.stringify(as);
      lines.push(`- **Última avaliação (${dk}):** ${summaryText}`);
      if (Array.isArray(summary.assessmentDeltas) && summary.assessmentDeltas.length > 0) {
        const initDk = getEntryDateKey(summary.initialAssessment) || 'inicial';
        lines.push(`- **Deltas da avaliação (${dk} vs ${initDk}):** ${formatDeltasSummary(summary.assessmentDeltas)}`);
      }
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

  function explainProfileCycle(profileKey, rawProfile, rules, exercisesCatalog, weeks, startKey, endKey) {
    const scopedProfile = filterProfileToRange(rawProfile, startKey, endKey);
    const nameMap = buildExerciseNameLookup(exercisesCatalog, rawProfile);

    const breakdown = {
      discipline: 0,
      evolution: 0,
      together: 0,
      bodyLog: 0,
      scheduleTime: 0
    };
    let sessionsCount = 0;
    let daysCount = 0;
    const weeklyBreakdown = [];

    weeks.forEach((wk) => {
      const evalStart = wk.effectiveStart || wk.weekStart;
      const evalEnd = wk.effectiveEnd || wk.weekEnd;
      const score = calculateWeeklyScore(scopedProfile, rules, evalStart, evalEnd);
      const exerciseProgress = calculateExerciseProgressDetails(scopedProfile, evalStart, evalEnd).map((item) => ({
        exerciseId: item.exerciseId,
        exerciseName: nameMap.get(item.exerciseId) || item.exerciseId,
        mode: item.mode,
        baselineAvg: item.baselineAvg,
        weekAvg: item.weekAvg,
        deltaPct: item.deltaPct
      }));

      breakdown.discipline = round2(breakdown.discipline + score.breakdown.discipline);
      breakdown.evolution = round2(breakdown.evolution + score.breakdown.evolution);
      breakdown.together = round2(breakdown.together + score.breakdown.together);
      breakdown.bodyLog = round2(breakdown.bodyLog + score.breakdown.bodyLog);
      breakdown.scheduleTime = round2(breakdown.scheduleTime + score.breakdown.scheduleTime);
      sessionsCount += score.metrics.sessionsCount;
      daysCount += score.metrics.daysCount;

      weeklyBreakdown.push({
        weekStart: wk.weekStart,
        weekEnd: wk.weekEnd,
        effectiveStart: evalStart,
        effectiveEnd: evalEnd,
        total: score.total,
        breakdown: { ...score.breakdown },
        discipline: {
          sessionsCount: score.metrics.sessionsCount,
          daysCount: score.metrics.daysCount,
          achieved: score.metrics.achieved,
          target: score.metrics.target,
          mode: score.metrics.mode,
          ratio: score.metrics.ratio,
          completed: score.metrics.completed
        },
        evolutionPct: score.metrics.evolutionPct,
        exerciseProgress,
        togetherCount: score.metrics.togetherCount,
        hasBodyLogInWeek: score.metrics.hasBodyLogInWeek,
        onTimeCount: score.metrics.onTimeCount,
        metrics: { ...score.metrics }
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
      profileId: profileKey,
      name: rawProfile?.name || (profileKey === 'pedro' ? 'Pedro Pato' : 'Gabiski'),
      avatar: rawProfile?.avatar || '',
      total,
      breakdown,
      sessionsCount,
      daysCount,
      weeksCount: weeks.length,
      weeklyBreakdown
    };
  }

  function explainCycleScore(coupleData, exercisesCatalog, startDate, endDate) {
    const { startKey, endKey } = normalizeRange(startDate, endDate);
    const rules = { ...DEFAULT_RULES, ...(coupleData?.shared?.competition?.rules || {}) };
    const weeks = getCycleWeeks(startKey, endKey);

    const pedro = explainProfileCycle(
      'pedro',
      coupleData?.profiles?.pedro,
      rules,
      exercisesCatalog,
      weeks,
      startKey,
      endKey
    );
    const gabi = explainProfileCycle(
      'gabi',
      coupleData?.profiles?.gabi,
      rules,
      exercisesCatalog,
      weeks,
      startKey,
      endKey
    );

    const diff = round1(Math.abs(pedro.total - gabi.total));
    let leader = 'tie';
    if (pedro.total > gabi.total) leader = 'pedro';
    else if (gabi.total > pedro.total) leader = 'gabi';

    return {
      startDate: startKey,
      endDate: endKey,
      rules,
      pedro,
      gabi,
      weeks,
      leader,
      diff
    };
  }

  const CompetitionEngine = {
    DEFAULT_RULES,
    toDateKey,
    getWeekRange,
    getCycleWeeks,
    getMonthWeeks,
    countWeekDiscipline,
    computeExerciseSetAverage,
    calculateProfileEvolutionPct,
    calculateWeeklyScore,
    calculateCycleScore,
    calculateMonthScore,
    explainCycleScore,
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
