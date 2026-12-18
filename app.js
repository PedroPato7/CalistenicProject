// ============================================================================
// DUOCALISTENIA PWA: LÓGICA PRINCIPAL DO APLICATIVO
// ============================================================================
(function () {
  'use strict';

  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.classList.add('js');
  }

  const DATA_STORAGE_KEY = 'duocalistenia_data_v1';
  const DEVICE_STORAGE_KEY = 'duocalistenia_device_v1';
  const ACTIVE_WK_STORAGE_KEY = 'duocalistenia_active_wk_v1';

  const VALID_THEMES = [
    'tangolo-mango',
    'editorial-papel',
    'preto-roxo-41',
    'verde-menta',
    'black-friday-editorial'
  ];

  const THEME_META_COLORS = {
    'tangolo-mango': '#DCD7B8',
    'editorial-papel': '#EFE8D8',
    'preto-roxo-41': '#F7F5FB',
    'verde-menta': '#D9F2E6',
    'black-friday-editorial': '#0D0D0D'
  };

  const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const ANGLE_LABELS = {
    front: 'Frente',
    side: 'Lateral',
    back: 'Costas',
    assessment: 'Avaliação'
  };

  // Estado principal do casal
  let coupleData = null;

  // Sessão do dispositivo
  let deviceSession = {
    activeProfileId: 'pedro',
    unlocked: false,
    coupleCode: 'PEDRO-GABI'
  };

  // Estado de UI
  let selectedAuthProfileId = 'pedro';
  let currentMainTab = 'train';
  let currentProgressSubTab = 'charts'; // 'charts' | 'history' | 'body' | 'photos'
  let workoutsSearchQuery = '';
  let workoutsPeriodFilter = 'all'; // 'all' | 'week' | 'month' | 'prev_month'
  let currentChartMetric = 'weight';
  let selectedCatalogCategory = 'Todos';
  let selectedCatalogMuscle = 'Todos';
  let selectedPickerCategory = 'Todos';
  let selectedPickerMuscle = 'Todos';
  let pickerMode = 'activeWorkout'; // 'activeWorkout' | 'routineBuilder' | 'historyEdit'
  let editingRoutineId = null;
  let routineBuilderExercises = [];
  let openCustomExFromPicker = false;
  let sharedAudioCtx = null;

  let activeWorkout = null;
  let focusedSetByExercise = {};
  let holdStopwatch = null; // { exIndex, setIndex, startedAt, intervalId }

  let restTimerState = {
    active: false,
    endTime: 0,
    totalSeconds: 90,
    exerciseName: '',
    alerted: false
  };
  let restIntervalId = null;
  let elapsedIntervalId = null;

  let calendarViewDate = new Date();
  let selectedCalendarDateKey = null;
  let compViewMonthKey = null;
  let reportWeekOffset = 0; // 0 = semana atual, -1 = semana passada
  let editingHistoryWorkoutId = null;
  let editingHistoryDraft = null;

  let photoAngleFilter = 'all';
  let cachedPhotosList = [];
  let compareBeforePhotoId = '';
  let compareAfterPhotoId = '';

  let guideModalState = {
    exerciseId: null,
    poseKey: 'pushup',
    phase: 0,
    playing: false,
    intervalId: null,
    tick: 0
  };

  // ============================================================================
  // UTILITÁRIOS GERAIS, FORMATAÇÃO E SEGURANÇA
  // ============================================================================

  function deepClone(obj) {
    if (typeof structuredClone === 'function') {
      try {
        return structuredClone(obj);
      } catch (_) {}
    }
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseWeight(val) {
    if (val === null || val === undefined || val === '') return 0;
    const normalized = String(val).trim().replace(',', '.');
    const num = parseFloat(normalized);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }

  function parseReps(val) {
    if (val === null || val === undefined || val === '') return 0;
    const num = parseInt(String(val).trim(), 10);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }

  function parseTimeToSeconds(val) {
    if (val === null || val === undefined || val === '') return 0;
    if (typeof val === 'number') return Number.isFinite(val) && val >= 0 ? Math.round(val) : 0;
    const str = String(val).trim().toLowerCase();
    if (!str) return 0;
    if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(str)) {
      const parts = str.split(':').map((n) => parseInt(n, 10) || 0);
      if (parts.length === 2) return Math.max(0, parts[0] * 60 + parts[1]);
      return Math.max(0, parts[0] * 3600 + parts[1] * 60 + parts[2]);
    }
    const minMatch = /^(\d+(?:[.,]\d+)?)\s*(?:m|min|mins|minuto|minutos)$/.exec(str);
    if (minMatch) return Math.max(0, Math.round(parseFloat(minMatch[1].replace(',', '.')) * 60));
    const secMatch = /^(\d+(?:[.,]\d+)?)\s*(?:s|seg|segs|segundo|segundos)?$/.exec(str);
    if (secMatch) return Math.max(0, Math.round(parseFloat(secMatch[1].replace(',', '.'))));
    const num = parseInt(str.replace(/[^\d]/g, ''), 10);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }

  function formatNumber(n) {
    const num = parseWeight(n);
    return Number.isInteger(num) ? String(num) : num.toFixed(1).replace('.0', '');
  }

  function extractDefaultRepFromTarget(targetReps) {
    if (!targetReps) return '';
    const matches = String(targetReps).match(/\d+/g);
    if (!matches || matches.length === 0) return '';
    return matches[matches.length - 1];
  }

  function extractDefaultTimeSecondsFromTarget(targetReps) {
    if (!targetReps) return '';
    const raw = String(targetReps).trim();
    if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(raw) || /\d\s*(?:m|min|mins|minuto|minutos)\b/i.test(raw)) {
      const sec = parseTimeToSeconds(raw);
      return sec > 0 ? String(sec) : '';
    }
    return extractDefaultRepFromTarget(raw);
  }

  function formatDuration(totalSeconds) {
    const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatTimeHHMM(isoOrDate) {
    if (!isoOrDate) return '';
    const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
    if (isNaN(d.getTime())) return '';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function buildWorkoutTimestamps(dateKey, timeHHMM, durationSeconds) {
    const rawKey = String(dateKey || '').trim();
    const safeDateKey = /^\d{4}-\d{2}-\d{2}$/.test(rawKey)
      ? rawKey
      : toLocalDateKey(rawKey || new Date());
    const [y, m, day] = safeDateKey.split('-').map(Number);

    const now = new Date();
    let hh = now.getHours();
    let mm = now.getMinutes();
    const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(String(timeHHMM || '').trim());
    if (timeMatch) {
      hh = Math.max(0, Math.min(23, Number(timeMatch[1]) || 0));
      mm = Math.max(0, Math.min(59, Number(timeMatch[2]) || 0));
    }

    const dur = Math.max(1, Math.round(Number(durationSeconds) || 0));
    const finishDate = new Date(y, m - 1, day, hh, mm, 0, 0);
    const finishedAt = finishDate.toISOString();
    const startedAt = new Date(finishDate.getTime() - dur * 1000).toISOString();

    return {
      dateKey: toLocalDateKey(finishDate),
      startedAt,
      finishedAt,
      durationSeconds: dur
    };
  }

  function sortWorkoutHistoryList(historyArr) {
    if (!Array.isArray(historyArr)) return [];
    return historyArr.sort((a, b) => {
      const ka = toLocalDateKey(a?.dateKey || a?.finishedAt || a?.startedAt || '');
      const kb = toLocalDateKey(b?.dateKey || b?.finishedAt || b?.startedAt || '');
      if (kb !== ka) return kb.localeCompare(ka);
      const ta = new Date(a?.finishedAt || a?.startedAt || 0).getTime() || 0;
      const tb = new Date(b?.finishedAt || b?.startedAt || 0).getTime() || 0;
      if (tb !== ta) return tb - ta;
      return String(b?.id || '').localeCompare(String(a?.id || ''));
    });
  }

  function recalculateAllProfilePRs(prof) {
    if (!prof || !Array.isArray(prof.workoutHistory)) return;
    sortWorkoutHistoryList(prof.workoutHistory);

    const bestByExercise = {};
    const chronological = [...prof.workoutHistory].reverse();

    chronological.forEach((wk) => {
      let wkPrs = 0;
      (wk.exercises || []).forEach((ex) => {
        if (!ex || !ex.exerciseId) return;
        const type = getExerciseTrackingType(ex.exerciseId);
        const best = bestByExercise[ex.exerciseId] || {
          hasPrev: false,
          maxSeconds: 0,
          maxReps: 0,
          maxRepsExtraWeight: 0,
          maxWeight: 0,
          maxE1RM: 0
        };
        const prior = { ...best };
        let sessionHasValid = false;

        (ex.sets || []).forEach((s) => {
          if (!s || s.completed === false) {
            if (s) s.isPR = false;
            return;
          }
          const isWarmup = s.type === 'W';

          if (type === 'time') {
            const sec = parseTimeToSeconds(s.seconds ?? s.durationSeconds ?? s.reps);
            if (sec > 0) {
              sessionHasValid = true;
              const isPR = !isWarmup && prior.hasPrev && sec > prior.maxSeconds;
              s.isPR = isPR;
              if (isPR) wkPrs++;
              if (!isWarmup && sec > best.maxSeconds) best.maxSeconds = sec;
            } else {
              s.isPR = false;
            }
          } else if (type === 'reps') {
            const r = parseReps(s.reps);
            const w = parseWeight(s.weight);
            if (r > 0) {
              sessionHasValid = true;
              const isPR = !isWarmup && prior.hasPrev && (r > prior.maxReps || (r === prior.maxReps && w > prior.maxRepsExtraWeight));
              s.isPR = isPR;
              if (isPR) wkPrs++;
              if (!isWarmup && (r > best.maxReps || (r === best.maxReps && w > best.maxRepsExtraWeight))) {
                best.maxReps = r;
                best.maxRepsExtraWeight = w;
              }
            } else {
              s.isPR = false;
            }
          } else {
            const w = parseWeight(s.weight);
            const r = parseReps(s.reps);
            const e1rm = calculateE1RM(w, r);
            if (w > 0 && r > 0) {
              sessionHasValid = true;
              const isPR = !isWarmup && prior.hasPrev && (w > prior.maxWeight || e1rm > prior.maxE1RM);
              s.isPR = isPR;
              if (isPR) wkPrs++;
              if (!isWarmup && w > best.maxWeight) best.maxWeight = w;
              if (!isWarmup && e1rm > best.maxE1RM) best.maxE1RM = e1rm;
            } else {
              s.isPR = false;
            }
          }
        });

        if (sessionHasValid) {
          best.hasPrev = true;
        }
        bestByExercise[ex.exerciseId] = best;
      });
      wk.prsCount = wkPrs;
    });
  }

  function toLocalDateKey(input) {
    if (window.CompetitionEngine && typeof window.CompetitionEngine.toDateKey === 'function') {
      return window.CompetitionEngine.toDateKey(input || new Date());
    }
    const d = input ? new Date(input) : new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatShortDate(isoOrTimestamp) {
    if (!isoOrTimestamp) return '-';
    const d = /^\d{4}-\d{2}-\d{2}$/.test(String(isoOrTimestamp))
      ? new Date(isoOrTimestamp + 'T12:00:00')
      : new Date(isoOrTimestamp);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
  }

  function formatFullDate(isoOrTimestamp) {
    if (!isoOrTimestamp) return '-';
    const d = /^\d{4}-\d{2}-\d{2}$/.test(String(isoOrTimestamp))
      ? new Date(isoOrTimestamp + 'T12:00:00')
      : new Date(isoOrTimestamp);
    if (isNaN(d.getTime())) return '-';
    const weekday = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    const datePart = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timePart = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `${weekday}, ${datePart} às ${timePart}`;
  }

  function formatRelativeDays(isoOrTimestamp) {
    if (!isoOrTimestamp) return 'Ainda não realizado';
    const targetKey = toLocalDateKey(isoOrTimestamp);
    const todayKey = toLocalDateKey(new Date());
    if (targetKey === todayKey) return 'Treinado hoje';
    const diffMs = new Date(todayKey + 'T12:00:00').getTime() - new Date(targetKey + 'T12:00:00').getTime();
    const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
    if (days === 1) return 'Último: ontem';
    if (days > 1) return `Último: há ${days} dias`;
    return `Em ${formatShortDate(targetKey)}`;
  }

  function calculateE1RM(weight, reps) {
    const w = parseWeight(weight);
    const r = parseReps(reps);
    if (w <= 0 || r <= 0) return 0;
    if (r === 1) return w;
    return w * (1 + r / 30);
  }

  function showToast(message, icon = '✓') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>${escapeHtml(icon)}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 2600);
  }

  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('open');
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('open');
  }

  // ============================================================================
  // PERSISTÊNCIA, MERGE REMOTO & CLOUD SYNC
  // ============================================================================

  function getMonthBoundsLocal(monthKey) {
    const match = /^(\d{4})-(\d{2})$/.exec(String(monthKey || '').trim());
    let year;
    let monthIdx;
    if (match) {
      year = Number(match[1]);
      monthIdx = Number(match[2]) - 1;
    } else {
      const now = new Date();
      year = now.getFullYear();
      monthIdx = now.getMonth();
    }
    const first = new Date(year, monthIdx, 1, 12, 0, 0);
    const last = new Date(year, monthIdx + 1, 0, 12, 0, 0);
    return {
      startDate: toLocalDateKey(first),
      endDate: toLocalDateKey(last)
    };
  }

  function mergeInitialEntriesSafely(existingList, defaultList, deletedSeedIds) {
    const existing = Array.isArray(existingList) ? existingList.slice() : [];
    const defaults = Array.isArray(defaultList) ? defaultList : [];
    const deleted = new Set(Array.isArray(deletedSeedIds) ? deletedSeedIds : []);
    let added = false;

    defaults.forEach((seed) => {
      if (!seed || !seed.id) return;
      if (deleted.has(seed.id)) return;
      if (!existing.some((item) => item && item.id === seed.id)) {
        existing.push(deepClone(seed));
        added = true;
      }
    });

    if (added) {
      existing.sort((a, b) => {
        const ka = String(a?.dateKey || a?.date || '').slice(0, 10);
        const kb = String(b?.dateKey || b?.date || '').slice(0, 10);
        return kb.localeCompare(ka);
      });
    }

    return existing;
  }

  function normalizeProfile(prof, fallback, parentRoutineVersion) {
    const base = deepClone(fallback);
    if (!prof || typeof prof !== 'object') return base;
    const deletedSeedIds = Array.isArray(prof.deletedSeedIds) ? prof.deletedSeedIds : [];
    const rawBodyLogs = Array.isArray(prof.bodyLogs) ? prof.bodyLogs : base.bodyLogs;
    const rawAssessments = Array.isArray(prof.assessments) ? prof.assessments : base.assessments;
    const mergedBodyLogs = prof.id === 'gabi' || base.id === 'gabi'
      ? mergeInitialEntriesSafely(rawBodyLogs, base.bodyLogs, deletedSeedIds)
      : (Array.isArray(rawBodyLogs) ? rawBodyLogs : []);
    const mergedAssessments = prof.id === 'gabi' || base.id === 'gabi'
      ? mergeInitialEntriesSafely(rawAssessments, base.assessments, deletedSeedIds)
      : (Array.isArray(rawAssessments) ? rawAssessments : []);

    const hasExistingData = Boolean(
      Array.isArray(prof.routines) ||
      Array.isArray(prof.workoutHistory) ||
      prof.updatedAt
    );
    const resolvedRoutineVersion = Number(prof.routineVersion) ||
      (hasExistingData ? (Number(parentRoutineVersion) || 2) : (Number(base.routineVersion) || 3));

    return {
      ...base,
      ...prof,
      routineVersion: resolvedRoutineVersion,
      theme: VALID_THEMES.includes(prof.theme) ? prof.theme : (base.theme || 'tangolo-mango'),
      avatarImage: isSafeImageDataUrl(prof.avatarImage) ? prof.avatarImage : '',
      appIconImage: isSafeImageDataUrl(prof.appIconImage) ? prof.appIconImage : '',
      defaultOffDays: Array.isArray(prof.defaultOffDays) ? prof.defaultOffDays : base.defaultOffDays,
      baseline: { ...(base.baseline || {}), ...(prof.baseline || {}) },
      routines: Array.isArray(prof.routines) ? prof.routines : base.routines,
      workoutHistory: Array.isArray(prof.workoutHistory) ? prof.workoutHistory : [],
      calendarOverrides: (prof.calendarOverrides && typeof prof.calendarOverrides === 'object') ? prof.calendarOverrides : {},
      bodyLogs: mergedBodyLogs,
      assessments: mergedAssessments,
      deletedSeedIds,
      deletedWorkoutIds: Array.isArray(prof.deletedWorkoutIds) ? prof.deletedWorkoutIds.slice(-200) : [],
      customExercises: Array.isArray(prof.customExercises) ? prof.customExercises : [],
      exerciseNotes: { ...(base.exerciseNotes || {}), ...(prof.exerciseNotes || {}) },
      settings: {
        autoRest: prof.settings?.autoRest ?? base.settings.autoRest,
        soundRest: prof.settings?.soundRest ?? base.settings.soundRest,
        defaultRest: Number(prof.settings?.defaultRest) || base.settings.defaultRest
      }
    };
  }

  function normalizeCoupleData(rawObj) {
    const def = deepClone(window.DEFAULT_DATA);
    if (!rawObj || typeof rawObj !== 'object') return def;

    const pedro = normalizeProfile(rawObj.profiles?.pedro, def.profiles.pedro, rawObj.routineVersion);
    const gabi = normalizeProfile(rawObj.profiles?.gabi, def.profiles.gabi, rawObj.routineVersion);

    const defComp = def.shared.competition;
    const rawComp = rawObj.shared?.competition || {};
    const rules = { ...defComp.rules, ...(window.CompetitionEngine?.DEFAULT_RULES || {}), ...(rawComp.rules || {}) };
    const resolvedMonthKey = rawComp.currentMonth?.monthKey || defComp.currentMonth.monthKey;
    const fallbackBounds = resolvedMonthKey === defComp.currentMonth.monthKey && defComp.currentMonth.startDate && defComp.currentMonth.endDate
      ? { startDate: defComp.currentMonth.startDate, endDate: defComp.currentMonth.endDate }
      : getMonthBoundsLocal(resolvedMonthKey);
    const currentMonth = {
      monthKey: resolvedMonthKey,
      startDate: rawComp.currentMonth?.startDate || fallbackBounds.startDate,
      endDate: rawComp.currentMonth?.endDate || fallbackBounds.endDate,
      rewards: {
        pedro: rawComp.currentMonth?.rewards?.pedro ?? defComp.currentMonth.rewards.pedro,
        gabi: rawComp.currentMonth?.rewards?.gabi ?? defComp.currentMonth.rewards.gabi
      },
      history: Array.isArray(rawComp.currentMonth?.history) ? rawComp.currentMonth.history : []
    };

    return {
      routineVersion: Number(rawObj.routineVersion) || def.routineVersion,
      baselineVersion: Number(rawObj.baselineVersion) || def.baselineVersion || 2,
      coupleCodeDefault: rawObj.coupleCodeDefault || def.coupleCodeDefault,
      profiles: { pedro, gabi },
      shared: {
        ...(rawObj.shared || {}),
        competition: { rules, currentMonth }
      }
    };
  }

  function loadLocalData() {
    try {
      const raw = localStorage.getItem(DATA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        coupleData = normalizeCoupleData(parsed);
        const hadGabiSeed = Array.isArray(parsed?.profiles?.gabi?.assessments) &&
          parsed.profiles.gabi.assessments.some((a) => a && a.id === 'eval_gabi_inicial');
        const hasGabiSeedNow = coupleData.profiles.gabi.assessments.some((a) => a && a.id === 'eval_gabi_inicial');
        if ((!hadGabiSeed && hasGabiSeedNow) || !parsed?.shared?.competition?.currentMonth?.startDate) {
          saveCoupleDataLocal();
        }
      } else {
        coupleData = normalizeCoupleData(null);
      }
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
      coupleData = normalizeCoupleData(null);
    }

    try {
      const devRaw = localStorage.getItem(DEVICE_STORAGE_KEY);
      if (devRaw) {
        const parsedDev = JSON.parse(devRaw);
        if (parsedDev && (parsedDev.activeProfileId === 'pedro' || parsedDev.activeProfileId === 'gabi')) {
          deviceSession.activeProfileId = parsedDev.activeProfileId;
          deviceSession.unlocked = Boolean(parsedDev.unlocked);
          deviceSession.coupleCode = parsedDev.coupleCode || getCloudCfgSafe().coupleCode;
        }
      }
    } catch (_) {}

    selectedAuthProfileId = deviceSession.activeProfileId || 'pedro';
    loadActiveWorkoutForCurrentProfile();
  }

  function saveCoupleDataLocal() {
    try {
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(coupleData));
      return true;
    } catch (err) {
      console.error('Erro ao salvar coupleData:', err);
      const isQuota = err && (
        err.name === 'QuotaExceededError' ||
        err.code === 22 ||
        err.code === 1014 ||
        String(err.message || '').toLowerCase().includes('quota')
      );
      if (isQuota) {
        showToast('Armazenamento cheio! Exporte backup ou libere espaço em Fotos.', '⚠️');
        if (typeof alert === 'function') {
          alert('Erro ao salvar: espaço de armazenamento do navegador cheio (QuotaExceededError). Exporte um backup em Ajustes ou remova fotos antigas para liberar espaço.');
        }
      } else {
        showToast('Erro ao salvar dados localmente!', '⚠️');
      }
      return false;
    }
  }

  function saveDeviceSession() {
    try {
      localStorage.setItem(DEVICE_STORAGE_KEY, JSON.stringify(deviceSession));
    } catch (_) {}
  }

  function saveActiveWorkoutLocal() {
    try {
      const raw = localStorage.getItem(ACTIVE_WK_STORAGE_KEY);
      const map = raw ? JSON.parse(raw) : {};
      if (activeWorkout) {
        map[deviceSession.activeProfileId] = activeWorkout;
      } else {
        delete map[deviceSession.activeProfileId];
      }
      localStorage.setItem(ACTIVE_WK_STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function loadActiveWorkoutForCurrentProfile() {
    try {
      const raw = localStorage.getItem(ACTIVE_WK_STORAGE_KEY);
      const map = raw ? JSON.parse(raw) : {};
      activeWorkout = map[deviceSession.activeProfileId] || null;
    } catch (_) {
      activeWorkout = null;
    }
  }

  function getActiveProfile() {
    return coupleData.profiles[deviceSession.activeProfileId];
  }

  function getPartnerProfileId() {
    return deviceSession.activeProfileId === 'pedro' ? 'gabi' : 'pedro';
  }

  function getPartnerProfile() {
    return coupleData.profiles[getPartnerProfileId()];
  }

  function persistProfileChanges(pushToCloud = true) {
    const prof = getActiveProfile();
    prof.updatedAt = Date.now();
    const saved = saveCoupleDataLocal();
    if (pushToCloud && window.CloudSync && window.CloudSync.isConfigured()) {
      window.CloudSync.pushProfile(prof.id, prof);
    }
    return saved;
  }

  function persistSharedChanges(pushToCloud = true) {
    coupleData.shared.updatedAt = Date.now();
    const saved = saveCoupleDataLocal();
    if (pushToCloud && window.CloudSync && window.CloudSync.isConfigured()) {
      window.CloudSync.pushShared(coupleData.shared);
    }
    return saved;
  }

  function getCloudCfgSafe() {
    if (typeof window.getCloudConfig === 'function') {
      return window.getCloudConfig();
    }
    return { databaseURL: '', coupleCode: 'PEDRO-GABI', pollIntervalMs: 12000 };
  }

  function mergeIdList(localIds, remoteIds, maxCap = 200) {
    const set = new Set();
    (Array.isArray(localIds) ? localIds : []).forEach((id) => {
      if (id) set.add(String(id));
    });
    (Array.isArray(remoteIds) ? remoteIds : []).forEach((id) => {
      if (id) set.add(String(id));
    });
    const list = Array.from(set);
    return maxCap > 0 && list.length > maxCap ? list.slice(-maxCap) : list;
  }

  function mergeEntryArraysById(localArr, remoteArr, deletedIds, remoteIsNewer) {
    const deletedSet = new Set(Array.isArray(deletedIds) ? deletedIds : []);
    const byId = new Map();
    const anon = [];

    (Array.isArray(localArr) ? localArr : []).forEach((item) => {
      if (!item || typeof item !== 'object') return;
      if (!item.id) {
        anon.push(deepClone(item));
        return;
      }
      if (deletedSet.has(item.id)) return;
      byId.set(item.id, deepClone(item));
    });

    (Array.isArray(remoteArr) ? remoteArr : []).forEach((item) => {
      if (!item || typeof item !== 'object') return;
      if (!item.id) return;
      if (deletedSet.has(item.id)) return;
      const existing = byId.get(item.id);
      if (!existing) {
        byId.set(item.id, deepClone(item));
        return;
      }
      const rTs = Number(item.updatedAt) || 0;
      const lTs = Number(existing.updatedAt) || 0;
      if (rTs > lTs || (rTs === lTs && remoteIsNewer)) {
        byId.set(item.id, deepClone(item));
      }
    });

    return [...byId.values(), ...anon];
  }

  function handleRemoteUpdate(remoteData) {
    if (!remoteData || typeof remoteData !== 'object') return;
    let changed = false;

    ['pedro', 'gabi'].forEach((pid) => {
      const remoteProf = remoteData.profiles?.[pid];
      if (!remoteProf || typeof remoteProf !== 'object') return;
      const localProf = coupleData.profiles[pid];
      const localNorm = normalizeProfile(localProf, window.DEFAULT_DATA.profiles[pid], coupleData.routineVersion);
      const remoteNorm = normalizeProfile(remoteProf, window.DEFAULT_DATA.profiles[pid], coupleData.routineVersion);
      const remoteTs = Number(remoteProf.updatedAt) || 0;
      const localTs = Number(localProf.updatedAt) || 0;
      const remoteIsNewer = remoteTs > localTs;
      const acceptScalarFromRemote = pid !== deviceSession.activeProfileId || remoteIsNewer;

      const mergedDeletedWorkouts = mergeIdList(localNorm.deletedWorkoutIds, remoteNorm.deletedWorkoutIds, 200);
      const mergedDeletedSeeds = mergeIdList(localNorm.deletedSeedIds, remoteNorm.deletedSeedIds, 200);

      const mergedWorkouts = mergeEntryArraysById(localNorm.workoutHistory, remoteNorm.workoutHistory, mergedDeletedWorkouts, remoteIsNewer);
      sortWorkoutHistoryList(mergedWorkouts);

      const mergedBodyLogs = mergeEntryArraysById(localNorm.bodyLogs, remoteNorm.bodyLogs, mergedDeletedSeeds, remoteIsNewer);
      mergedBodyLogs.sort((a, b) => String(b?.dateKey || b?.date || '').localeCompare(String(a?.dateKey || a?.date || '')));

      const mergedAssessments = mergeEntryArraysById(localNorm.assessments, remoteNorm.assessments, mergedDeletedSeeds, remoteIsNewer);
      mergedAssessments.sort((a, b) => String(b?.dateKey || b?.date || '').localeCompare(String(a?.dateKey || a?.date || '')));

      const mergedCustomExercises = mergeEntryArraysById(localNorm.customExercises, remoteNorm.customExercises, [], remoteIsNewer);

      const baseProfile = acceptScalarFromRemote ? remoteNorm : localNorm;
      const mergedProfile = {
        ...baseProfile,
        workoutHistory: mergedWorkouts,
        bodyLogs: mergedBodyLogs,
        assessments: mergedAssessments,
        customExercises: mergedCustomExercises,
        deletedWorkoutIds: mergedDeletedWorkouts,
        deletedSeedIds: mergedDeletedSeeds,
        updatedAt: Math.max(localTs, remoteTs) || Date.now()
      };

      const prevSnap = JSON.stringify({ ...localNorm, updatedAt: 0 });
      const nextSnap = JSON.stringify({ ...mergedProfile, updatedAt: 0 });
      if (prevSnap !== nextSnap || (acceptScalarFromRemote && remoteTs !== localTs)) {
        coupleData.profiles[pid] = mergedProfile;
        changed = true;
      }
    });

    if (remoteData.shared && typeof remoteData.shared === 'object') {
      const remoteSharedTs = Number(remoteData.shared.updatedAt) || 0;
      const localSharedTs = Number(coupleData.shared.updatedAt) || 0;
      if (remoteSharedTs > localSharedTs || localSharedTs === 0) {
        const merged = normalizeCoupleData({ ...coupleData, shared: remoteData.shared });
        coupleData.shared = merged.shared;
        coupleData.shared.updatedAt = remoteSharedTs || Date.now();
        changed = true;
      }
    }

    if (changed) {
      saveCoupleDataLocal();
      if (deviceSession.unlocked) {
        refreshAllVisibleViews();
      } else {
        renderAuthProfiles();
      }
    }
  }

  function handleSyncStatusChange(status) {
    const badge = document.getElementById('header-sync-badge');
    const textEl = document.getElementById('header-sync-text');
    const descEl = document.getElementById('cloud-sync-status-desc');
    if (!badge || !textEl) return;

    badge.className = 'sync-badge';
    const mode = status?.mode || 'local';
    if (mode === 'synced') {
      badge.classList.add('sync-synced');
      textEl.textContent = 'Synced';
    } else if (mode === 'syncing') {
      badge.classList.add('sync-syncing');
      textEl.textContent = 'Syncing';
    } else if (mode === 'offline') {
      badge.classList.add('sync-offline');
      textEl.textContent = 'Offline';
    } else if (mode === 'error') {
      badge.classList.add('sync-error');
      textEl.textContent = 'Erro';
    } else {
      badge.classList.add('sync-local');
      textEl.textContent = 'Local';
    }

    if (descEl && status?.message) {
      const timeStr = status.lastSyncAt ? ` (último: ${new Date(status.lastSyncAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})` : '';
      descEl.textContent = `${status.message}${timeStr}`;
    }
  }

  function initCloudSync() {
    if (!window.CloudSync) return;
    const status = window.CloudSync.init({
      onRemoteUpdate: handleRemoteUpdate,
      onStatusChange: handleSyncStatusChange
    });
    handleSyncStatusChange(status);
    if (window.CloudSync.isConfigured()) {
      window.CloudSync.startLiveSync();
      window.CloudSync.pullAll();
    }
  }

  // ============================================================================
  // ENTRY / PROFILE SWITCHER + PIN LOCK
  // ============================================================================

  // ============================================================================
  // AVATAR DO PERFIL & IMAGEM/LOGO DO APP
  // ============================================================================

  function isSafeImageDataUrl(val) {
    return typeof val === 'string' && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(val);
  }

  function renderAvatarHtml(profile, sizeClass = 'avatar-circle-sm') {
    const prof = profile || {};
    if (isSafeImageDataUrl(prof.avatarImage)) {
      const alt = escapeHtml(prof.name || 'Avatar');
      return `<span class="avatar-inline ${sizeClass}"><img src="${prof.avatarImage}" alt="${alt}" class="avatar-img" /></span>`;
    }
    const emoji = escapeHtml(prof.avatar || '👤');
    return `<span class="avatar-inline ${sizeClass}">${emoji}</span>`;
  }

  function applyAppIcon(profile) {
    const prof = profile || (coupleData ? getActiveProfile() : null);
    const customIcon = prof && isSafeImageDataUrl(prof.appIconImage) ? prof.appIconImage : '';
    const iconHref = customIcon || './icon-192.png';
    const largeIconHref = customIcon || './icon-512.png';

    const authImg = document.querySelector('.auth-brand-icon');
    if (authImg) authImg.setAttribute('src', iconHref);

    document.querySelectorAll('link[rel="icon"]').forEach((lnk) => {
      const sizes = lnk.getAttribute('sizes') || '';
      const nextHref = sizes.includes('512') ? largeIconHref : iconHref;
      lnk.setAttribute('href', nextHref);
      if (customIcon) {
        const mimeMatch = /^data:(image\/(?:jpeg|jpg|png|webp));base64,/i.exec(customIcon);
        if (mimeMatch) lnk.setAttribute('type', mimeMatch[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeMatch[1].toLowerCase());
      } else {
        lnk.setAttribute('type', 'image/png');
      }
    });
    const appleIcon = document.querySelector('link[rel="apple-touch-icon"]');
    if (appleIcon) appleIcon.setAttribute('href', iconHref);
  }

  function compressSquareImageFile(file, sizePx = 192, quality = 0.8) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('Selecione um arquivo de imagem válido.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Erro ao ler imagem.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Não foi possível carregar a imagem.'));
        img.onload = () => {
          if (!img.width || !img.height) {
            reject(new Error('Imagem inválida ou sem dimensões.'));
            return;
          }
          const canvas = document.createElement('canvas');
          canvas.width = sizePx;
          canvas.height = sizePx;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Não foi possível processar a imagem neste navegador.'));
            return;
          }
          const minSide = Math.min(img.width, img.height);
          const sx = Math.max(0, (img.width - minSide) / 2);
          const sy = Math.max(0, (img.height - minSide) / 2);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, sizePx, sizePx);
          let out = '';
          try {
            out = canvas.toDataURL('image/webp', quality);
            if (!isSafeImageDataUrl(out)) out = canvas.toDataURL('image/jpeg', quality);
          } catch (_) {
            out = canvas.toDataURL('image/jpeg', quality);
          }
          if (!isSafeImageDataUrl(out)) {
            reject(new Error('Formato de imagem não suportado após conversão.'));
            return;
          }
          resolve(out);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function syncAvatarCustomizerUI(profile) {
    const prof = profile || getActiveProfile();
    if (!prof) return;
    const avatarPrev = document.getElementById('settings-avatar-preview');
    if (avatarPrev) {
      avatarPrev.innerHTML = renderAvatarHtml(prof, 'avatar-circle-lg');
    }
    const emojiInput = document.getElementById('prof-avatar-emoji-input');
    if (emojiInput && document.activeElement !== emojiInput) {
      emojiInput.value = prof.avatar || '';
    }
    const appIconPrev = document.getElementById('settings-appicon-preview');
    if (appIconPrev) {
      const src = isSafeImageDataUrl(prof.appIconImage) ? prof.appIconImage : './icon-192.png';
      appIconPrev.innerHTML = `<img src="${src}" alt="Logo do app" />`;
    }
  }

  async function handleAvatarImageUpload(event) {
    const file = event?.target?.files?.[0];
    if (event?.target) event.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressSquareImageFile(file, 192, 0.78);
      const prof = getActiveProfile();
      prof.avatarImage = dataUrl;
      persistProfileChanges(true);
      updateHeaderProfile();
      syncAvatarCustomizerUI(prof);
      renderAuthProfiles();
      refreshAllVisibleViews();
      showToast('Foto de perfil atualizada!', '📷');
    } catch (err) {
      alert(err?.message || 'Erro ao processar foto de perfil.');
    }
  }

  function setProfileAvatarEmoji(rawEmoji) {
    const emoji = String(rawEmoji || '').trim();
    if (!emoji) {
      showToast('Digite ou escolha um emoji primeiro.', '⚠️');
      return;
    }
    const prof = getActiveProfile();
    prof.avatar = emoji.slice(0, 8);
    prof.avatarImage = '';
    persistProfileChanges(true);
    updateHeaderProfile();
    syncAvatarCustomizerUI(prof);
    renderAuthProfiles();
    refreshAllVisibleViews();
    showToast('Emoji do perfil atualizado!', prof.avatar);
  }

  function resetProfileAvatar() {
    const prof = getActiveProfile();
    const defAvatar = window.DEFAULT_DATA?.profiles?.[prof.id]?.avatar || (prof.id === 'gabi' ? '🌸' : '🦅');
    prof.avatar = defAvatar;
    prof.avatarImage = '';
    persistProfileChanges(true);
    updateHeaderProfile();
    syncAvatarCustomizerUI(prof);
    renderAuthProfiles();
    refreshAllVisibleViews();
    showToast('Avatar restaurado para o padrão.', defAvatar);
  }

  async function handleAppIconUpload(event) {
    const file = event?.target?.files?.[0];
    if (event?.target) event.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressSquareImageFile(file, 192, 0.8);
      const prof = getActiveProfile();
      prof.appIconImage = dataUrl;
      persistProfileChanges(true);
      applyAppIcon(prof);
      syncAvatarCustomizerUI(prof);
      showToast('Imagem do app atualizada!', '🖼️');
    } catch (err) {
      alert(err?.message || 'Erro ao processar imagem do app.');
    }
  }

  function resetAppIcon() {
    const prof = getActiveProfile();
    prof.appIconImage = '';
    persistProfileChanges(true);
    applyAppIcon(prof);
    syncAvatarCustomizerUI(prof);
    showToast('Logo padrão restaurada.', '🔄');
  }

  function copyAppUrl() {
    const appUrl = window.location.origin && window.location.origin !== 'null'
      ? `${window.location.origin}${window.location.pathname}`
      : String(window.location.href || '').split('#')[0].split('?')[0];

    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = appUrl;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        const ok = document.execCommand('copy');
        if (ok) {
          showToast('Link do app copiado!', '🔗');
        } else {
          window.prompt('Copie o link do app:', appUrl);
        }
      } catch (_) {
        window.prompt('Copie o link do app:', appUrl);
      } finally {
        ta.remove();
      }
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(appUrl).then(
        () => showToast('Link do app copiado!', '🔗'),
        fallback
      );
    } else {
      fallback();
    }
  }

  function renderAuthProfiles() {
    const grid = document.getElementById('auth-profile-grid');
    if (!grid) return;

    const profiles = [coupleData.profiles.pedro, coupleData.profiles.gabi];
    grid.innerHTML = profiles
      .map((p) => {
        const isSelected = p.id === selectedAuthProfileId;
        const wkCount = (p.workoutHistory || []).length;
        return `
          <div class="auth-profile-card ${p.id} ${isSelected ? 'selected' : ''}" onclick="selectAuthProfile('${p.id}')">
            <div class="auth-profile-avatar">${renderAvatarHtml(p, 'avatar-circle-lg')}</div>
            <div class="auth-profile-name">${escapeHtml(p.name)}</div>
            <div class="auth-profile-meta">Meta: ${p.weeklyGoal}/${p.goalMode === 'days' ? 'dias' : 'sem'} • ${wkCount} treinos</div>
          </div>
        `;
      })
      .join('');
    applyAppIcon(coupleData.profiles[selectedAuthProfileId] || coupleData.profiles.pedro);
  }

  function selectAuthProfile(pid) {
    selectedAuthProfileId = pid === 'gabi' ? 'gabi' : 'pedro';
    renderAuthProfiles();
    const errEl = document.getElementById('auth-error-msg');
    if (errEl) errEl.style.display = 'none';
  }

  function showAuthOverlay(preselectId) {
    selectedAuthProfileId = preselectId || deviceSession.activeProfileId || 'pedro';
    const cfg = getCloudCfgSafe();
    const codeInput = document.getElementById('auth-couple-code');
    if (codeInput) codeInput.value = deviceSession.coupleCode || cfg.coupleCode || 'PEDRO-GABI';
    const pinInput = document.getElementById('auth-pin-input');
    if (pinInput) pinInput.value = '';
    const errEl = document.getElementById('auth-error-msg');
    if (errEl) errEl.style.display = 'none';
    renderAuthProfiles();
    document.getElementById('auth-overlay').classList.add('open');
  }

  function submitAuthLogin() {
    const codeInput = document.getElementById('auth-couple-code');
    const pinInput = document.getElementById('auth-pin-input');
    const errEl = document.getElementById('auth-error-msg');

    const coupleCode = (codeInput?.value || '').trim() || 'PEDRO-GABI';
    const enteredPin = (pinInput?.value || '').trim();
    const targetProfile = coupleData.profiles[selectedAuthProfileId];
    const expectedPin = String(targetProfile?.pin || '1234').trim();

    if (enteredPin !== expectedPin) {
      if (errEl) {
        errEl.textContent = `PIN incorreto para ${targetProfile.name}. (Padrão: 1234)`;
        errEl.style.display = 'block';
      }
      return;
    }

    deviceSession.activeProfileId = selectedAuthProfileId;
    deviceSession.unlocked = true;
    deviceSession.coupleCode = coupleCode;
    saveDeviceSession();

    const cfg = getCloudCfgSafe();
    if (window.CloudSync && coupleCode !== cfg.coupleCode) {
      window.CloudSync.setConfig({ coupleCode });
      if (window.CloudSync.isConfigured()) {
        window.CloudSync.pullAll();
      }
    }

    document.getElementById('auth-overlay').classList.remove('open');
    loadActiveWorkoutForCurrentProfile();
    updateHeaderProfile();
    refreshAllVisibleViews();
    if (activeWorkout) {
      startElapsedWorkoutTimer();
      updateActiveWorkoutIndicators();
    }
    showToast(`Bem-vindo(a), ${targetProfile.name}!`, targetProfile.avatar);
  }

  function lockAndSwitchProfile() {
    deviceSession.unlocked = false;
    saveDeviceSession();
    showAuthOverlay(deviceSession.activeProfileId);
  }

  function applyProfileTheme(profile) {
    const prof = profile || (coupleData ? getActiveProfile() : null);
    const rawTheme = prof?.theme || 'tangolo-mango';
    const themeId = VALID_THEMES.includes(rawTheme) ? rawTheme : 'tangolo-mango';
    if (document.body) {
      document.body.dataset.theme = themeId;
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme && THEME_META_COLORS[themeId]) {
      metaTheme.setAttribute('content', THEME_META_COLORS[themeId]);
    }
    syncThemePickerUI(themeId);
  }

  function syncThemePickerUI(activeThemeId) {
    const currentTheme = activeThemeId || getActiveProfile()?.theme || 'tangolo-mango';
    document.querySelectorAll('#theme-preset-grid .theme-swatch-card').forEach((btn) => {
      const isActive = btn.dataset.theme === currentTheme;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function selectProfileTheme(themeId) {
    const resolved = VALID_THEMES.includes(themeId) ? themeId : 'tangolo-mango';
    const prof = getActiveProfile();
    if (!prof) return;
    prof.theme = resolved;
    applyProfileTheme(prof);
    persistProfileChanges(true);
    showToast('Tema atualizado!', '🎨');
  }

  function updateHeaderProfile() {
    const prof = getActiveProfile();
    const avatarEl = document.getElementById('header-profile-avatar');
    const nameEl = document.getElementById('header-profile-name');
    const pillEl = document.getElementById('header-profile-pill');
    if (avatarEl) {
      if (isSafeImageDataUrl(prof.avatarImage)) {
        avatarEl.innerHTML = `<img src="${prof.avatarImage}" alt="${escapeHtml(prof.name || 'Avatar')}" class="avatar-img" />`;
      } else {
        avatarEl.textContent = prof.avatar || '👤';
      }
    }
    if (nameEl) nameEl.textContent = prof.name || prof.id;
    if (pillEl) pillEl.style.borderColor = `${prof.color || '#10b981'}66`;
    applyProfileTheme(prof);
    applyAppIcon(prof);
  }

  function openSwitchOrSpyModal(mode = 'spy') {
    const partner = getPartnerProfile();
    const active = getActiveProfile();
    const titleEl = document.getElementById('modal-switch-spy-title');
    const bodyEl = document.getElementById('modal-switch-spy-body');
    if (!bodyEl) return;

    titleEl.textContent = mode === 'switch' ? '🔄 Trocar Perfil / Espiar' : `👀 Espiando ${partner.name}`;

    const todayKey = toLocalDateKey(new Date());
    const partnerTodayWks = (partner.workoutHistory || []).filter((w) => toLocalDateKey(w.dateKey || w.finishedAt) === todayKey);
    const weekRange = window.CompetitionEngine.getWeekRange(new Date());
    const partnerDisc = window.CompetitionEngine.countWeekDiscipline(partner, weekRange.weekStart, weekRange.weekEnd);
    const monthScore = window.CompetitionEngine.calculateMonthScore(coupleData);
    const partnerMonth = partner.id === 'pedro' ? monthScore.pedro : monthScore.gabi;

    const todayHtml = partnerTodayWks.length > 0
      ? partnerTodayWks.map((w) => `<div style="font-size:0.84rem;color:#6ee7b7;font-weight:700;">✅ ${escapeHtml(w.routineName)} (${w.totalSets} séries • ${formatDuration(w.durationSeconds)})</div>`).join('')
      : `<div style="font-size:0.82rem;color:var(--text-secondary);">Ainda não registrou treino hoje (${todayKey}).</div>`;

    const recentFeedbacks = [];
    (partner.workoutHistory || []).slice(0, 5).forEach((w) => {
      (w.exercises || []).forEach((ex) => {
        if (ex.feedback && ex.feedback !== 'ideal') {
          const info = getExerciseById(ex.exerciseId);
          recentFeedbacks.push(`${info.name}: ${feedbackBadgeText(ex.feedback)}${ex.feedbackNote ? ` ("${ex.feedbackNote}")` : ''}`);
        }
      });
    });

    const routinesPreview = (partner.routines || [])
      .map((r) => `<span class="badge">${escapeHtml(r.tag || r.name)} (${(r.exercises || []).length})</span>`)
      .join(' ');

    bodyEl.innerHTML = `
      <div class="settings-card" style="margin-bottom: 12px;">
        <h3 style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">${renderAvatarHtml(partner, 'avatar-circle-sm')} <span>${escapeHtml(partner.name)}</span> <span class="badge" style="margin-left:auto;">Somente leitura</span></h3>
        <p style="margin-bottom: 8px;">${escapeHtml(partner.goal || '')}</p>
        <div class="stats-strip" style="margin-bottom: 10px;">
          <div class="stat-box">
            <span class="stat-value">${partnerDisc.achieved}/${partnerDisc.target}</span>
            <span class="stat-label">${partnerDisc.mode === 'days' ? 'Dias sem.' : 'Sessões sem.'}</span>
          </div>
          <div class="stat-box">
            <span class="stat-value">${partnerMonth.total}</span>
            <span class="stat-label">Pts no mês</span>
          </div>
          <div class="stat-box">
            <span class="stat-value">${(partner.workoutHistory || []).length}</span>
            <span class="stat-label">Treinos totais</span>
          </div>
        </div>
        <div style="margin-bottom: 8px;">
          <div class="form-label">Hoje</div>
          ${todayHtml}
        </div>
        <div style="margin-bottom: 8px;">
          <div class="form-label">Fichas de ${escapeHtml(partner.name)}</div>
          <div class="catalog-badges">${routinesPreview || '<span class="badge">Sem fichas</span>'}</div>
        </div>
        ${recentFeedbacks.length > 0 ? `
          <div>
            <div class="form-label">Últimos Feedbacks</div>
            <div style="font-size:0.77rem;color:var(--text-secondary);display:flex;flex-direction:column;gap:3px;">
              ${recentFeedbacks.slice(0, 4).map((f) => `<div>• ${escapeHtml(f)}</div>`).join('')}
            </div>
          </div>
        ` : ''}
      </div>

      <div class="settings-card" style="margin-bottom: 0;">
        <h3>🔐 Trocar para o perfil de ${escapeHtml(partner.name)}</h3>
        <p>Você está logado como <strong>${renderAvatarHtml(active, 'avatar-circle-xs')} ${escapeHtml(active.name)}</strong>. Digite o PIN de ${escapeHtml(partner.name)} para entrar:</p>
        <div style="display:flex;gap:8px;">
          <input type="password" inputmode="numeric" maxlength="4" id="quick-switch-pin-input" class="form-input auth-pin-input" style="flex:1;" placeholder="PIN" />
          <button type="button" class="btn btn-primary" onclick="quickSwitchToPartner('${partner.id}')">Entrar</button>
        </div>
      </div>
    `;
    openModal('modal-switch-spy');
  }

  function quickSwitchToPartner(partnerId) {
    const partner = coupleData.profiles[partnerId];
    const entered = (document.getElementById('quick-switch-pin-input')?.value || '').trim();
    if (entered !== String(partner?.pin || '1234').trim()) {
      showToast('PIN incorreto!', '⚠️');
      return;
    }
    deviceSession.activeProfileId = partnerId;
    deviceSession.unlocked = true;
    saveDeviceSession();
    loadActiveWorkoutForCurrentProfile();
    closeModal('modal-switch-spy');
    updateHeaderProfile();
    refreshAllVisibleViews();
    updateActiveWorkoutIndicators();
    showToast(`Perfil trocado para ${partner.name}!`, partner.avatar);
  }

  // ============================================================================
  // BIBLIOTECA DE EXERCÍCIOS HELPERS
  // ============================================================================

  function getAllExercises() {
    const prof = getActiveProfile();
    return [...(prof.customExercises || []), ...(window.DEFAULT_EXERCISES || [])];
  }

  function getExerciseById(exerciseId) {
    const all = getAllExercises();
    return (
      all.find((e) => e.id === exerciseId) || {
        id: exerciseId,
        name: 'Exercício Personalizado',
        muscle: 'Cardio / Outros',
        equipment: 'Livre / Outros',
        category: 'Calistenia Casa',
        trackingType: 'reps_weight',
        defaultRest: getActiveProfile().settings.defaultRest || 90
      }
    );
  }

  function getExerciseTrackingType(exOrId) {
    const ex = typeof exOrId === 'string' ? getExerciseById(exOrId) : exOrId;
    if (ex?.trackingType === 'time' || ex?.trackingType === 'reps' || ex?.trackingType === 'reps_weight') {
      return ex.trackingType;
    }
    return 'reps_weight';
  }

  // ============================================================================
  // NAVEGAÇÃO ENTRE ABAS
  // ============================================================================

  function refreshAllVisibleViews() {
    updateHeaderProfile();
    updateWorkoutsCountBadge();
    renderDashboard();
    if (currentMainTab === 'workouts') renderWorkoutsTab();
    if (currentMainTab === 'competition') renderCompetitionTab();
    if (currentMainTab === 'progress') {
      populateProgressExerciseSelect();
      renderExerciseProgress();
      renderFrequencyCalendar();
      renderWeeklyReportCard();
      renderWorkoutHistoryList();
      renderBodyTracker();
      if (currentProgressSubTab === 'photos') renderPhotosTab();
    }
    if (currentMainTab === 'exercises') renderExercisesTab();
    if (currentMainTab === 'settings') renderSettingsTab();
  }

  function switchMainTab(tabName) {
    currentMainTab = tabName;
    document.querySelectorAll('.view-section').forEach((sec) => sec.classList.remove('active'));
    const target = document.getElementById(`view-${tabName}`);
    if (target) target.classList.add('active');

    const navHighlightTab = tabName === 'exercises' ? 'train' : tabName;
    document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
      const isActive = btn.dataset.tab === navHighlightTab;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    if (tabName === 'train') {
      renderDashboard();
    } else if (tabName === 'workouts') {
      renderWorkoutsTab();
    } else if (tabName === 'competition') {
      renderCompetitionTab();
    } else if (tabName === 'progress') {
      populateProgressExerciseSelect();
      renderExerciseProgress();
      renderFrequencyCalendar();
      renderWeeklyReportCard();
      renderWorkoutHistoryList();
      renderBodyTracker();
      if (currentProgressSubTab === 'photos') renderPhotosTab();
    } else if (tabName === 'exercises') {
      renderExercisesTab();
    } else if (tabName === 'settings') {
      renderSettingsTab();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function switchProgressSubTab(subTab) {
    currentProgressSubTab = subTab;
    ['charts', 'history', 'body', 'photos'].forEach((t) => {
      const btn = document.getElementById(`seg-btn-${t}`);
      const panel = document.getElementById(`progress-sub-${t}`);
      const isActive = t === subTab;
      if (btn) {
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      }
      if (panel) panel.style.display = isActive ? 'block' : 'none';
    });

    if (subTab === 'charts') {
      populateProgressExerciseSelect();
      renderExerciseProgress();
    } else if (subTab === 'history') {
      renderFrequencyCalendar();
      renderWeeklyReportCard();
      renderWorkoutHistoryList();
    } else if (subTab === 'body') {
      renderBodyTracker();
    } else if (subTab === 'photos') {
      renderPhotosTab();
    }
  }

  // ============================================================================
  // CONSULTA DE HISTÓRICO, PRs & SUGESTÃO DE PROGRESSÃO
  // ============================================================================

  function getLastSessionForExercise(exerciseId) {
    const history = getActiveProfile().workoutHistory || [];
    for (let i = 0; i < history.length; i++) {
      const workout = history[i];
      const foundEx = (workout.exercises || []).find((e) => e.exerciseId === exerciseId);
      if (foundEx && foundEx.sets && foundEx.sets.some((s) => s.completed !== false)) {
        return {
          date: workout.finishedAt || workout.startedAt,
          workoutName: workout.routineName,
          sets: foundEx.sets.filter((s) => s.completed !== false)
        };
      }
    }
    return null;
  }

  function getProgressionSuggestion(exerciseId, targetReps, targetSets = 3) {
    const type = getExerciseTrackingType(exerciseId);
    const lastSession = getLastSessionForExercise(exerciseId);
    if (!lastSession || !lastSession.sets || lastSession.sets.length === 0) return null;

    const upperTarget = parseReps(extractDefaultRepFromTarget(targetReps || '10')) || 10;
    const normalSets = lastSession.sets.filter((s) => s.type !== 'W');
    if (normalSets.length === 0) return null;

    const minSetsRequired = Math.max(1, Math.min(parseInt(targetSets, 10) || 3, normalSets.length));

    if (type === 'time') {
      const topSec = Math.max(...normalSets.map((s) => parseTimeToSeconds(s.seconds ?? s.durationSeconds ?? s.reps)));
      if (topSec <= 0) return null;
      const allHit = normalSets.length >= minSetsRequired && normalSets.every((s) => parseTimeToSeconds(s.seconds ?? s.reps) >= upperTarget);
      return allHit
        ? { shouldIncrease: false, text: `🔥 Você segurou ${upperTarget}s+ em todas as séries! Tente +5s hoje.` }
        : { shouldIncrease: false, text: `⏱️ Meta hoje: segurar ${upperTarget}s por série (último pico: ${topSec}s).` };
    }

    if (type === 'reps') {
      const topReps = Math.max(...normalSets.map((s) => parseReps(s.reps)));
      const allHit = normalSets.length >= minSetsRequired && normalSets.every((s) => parseReps(s.reps) >= upperTarget);
      return allHit
        ? { shouldIncrease: false, text: `💡 Bateu ${upperTarget}+ reps em todas! Evolua a variação ou adicione carga extra.` }
        : { shouldIncrease: false, text: `🎯 Meta hoje: buscar ${upperTarget} reps (último pico: ${topReps} reps).` };
    }

    const weightedSets = normalSets.filter((s) => parseWeight(s.weight) > 0);
    if (weightedSets.length === 0) return null;
    const topWeight = Math.max(...weightedSets.map((s) => parseWeight(s.weight)));
    const allHitTarget = weightedSets.length >= minSetsRequired && weightedSets.every((s) => parseReps(s.reps) >= upperTarget);

    if (allHitTarget) {
      return {
        shouldIncrease: true,
        topWeight,
        upperTarget,
        text: `💡 Você bateu ${upperTarget}+ reps em todas (${formatNumber(topWeight)}kg)! Tente subir a carga hoje.`
      };
    }
    return {
      shouldIncrease: false,
      topWeight,
      upperTarget,
      text: `🎯 Meta hoje: buscar ${upperTarget} reps com ${formatNumber(topWeight)}kg.`
    };
  }

  function getSuggestedNextRoutineId() {
    const prof = getActiveProfile();
    if (!prof.routines || prof.routines.length === 0) return null;
    const history = prof.workoutHistory || [];
    for (let i = 0; i < history.length; i++) {
      const lastRoutineId = history[i].routineId;
      if (lastRoutineId) {
        const idx = prof.routines.findIndex((r) => r.id === lastRoutineId);
        if (idx >= 0) {
          return prof.routines[(idx + 1) % prof.routines.length].id;
        }
      }
    }
    return prof.routines[0].id;
  }

  function getExercisePRs(exerciseId) {
    const prof = getActiveProfile();
    const trackingType = getExerciseTrackingType(exerciseId);

    let maxWeight = 0;
    let maxWeightReps = 0;
    let maxWeightDate = null;
    let bestSetWeight = 0;
    let bestSetReps = 0;
    let maxE1RM = 0;
    let maxE1RMDate = null;
    let maxSessionVolume = 0;
    let maxSessionVolumeDate = null;

    let maxReps = 0;
    let maxRepsExtraWeight = 0;
    let maxRepsDate = null;
    let maxSessionReps = 0;
    let maxSessionRepsDate = null;
    let totalRepsAll = 0;
    let totalRepsSets = 0;

    let maxSeconds = 0;
    let maxSecondsDate = null;
    let maxSessionSeconds = 0;
    let maxSessionSecondsDate = null;
    let totalSecAll = 0;
    let totalSecSets = 0;

    const sessions = [];
    const chronological = [...(prof.workoutHistory || [])].reverse();

    chronological.forEach((workout) => {
      const exEntry = (workout.exercises || []).find((e) => e.exerciseId === exerciseId);
      if (!exEntry || !exEntry.sets) return;

      const completedSets = exEntry.sets.filter((s) => s.completed !== false);
      if (completedSets.length === 0) return;

      let sessionMaxWeight = 0;
      let sessionMaxE1RM = 0;
      let sessionVolume = 0;
      let sessionMaxReps = 0;
      let sessionTotalReps = 0;
      let sessionMaxSeconds = 0;
      let sessionTotalSeconds = 0;

      completedSets.forEach((s) => {
        const w = parseWeight(s.weight);
        const r = parseReps(s.reps);
        const sec = parseTimeToSeconds(s.seconds ?? s.durationSeconds ?? s.reps);

        if (trackingType === 'time') {
          if (sec > 0) {
            sessionTotalSeconds += sec;
            totalSecAll += sec;
            totalSecSets++;
            if (sec > sessionMaxSeconds) sessionMaxSeconds = sec;
            if (sec > maxSeconds) {
              maxSeconds = sec;
              maxSecondsDate = workout.finishedAt || workout.startedAt;
            }
          }
        } else if (trackingType === 'reps') {
          if (r > 0) {
            sessionTotalReps += r;
            totalRepsAll += r;
            totalRepsSets++;
            if (r > sessionMaxReps) sessionMaxReps = r;
            if (w > sessionMaxWeight) sessionMaxWeight = w;
            if (r > maxReps || (r === maxReps && w > maxRepsExtraWeight)) {
              maxReps = r;
              maxRepsExtraWeight = w;
              maxRepsDate = workout.finishedAt || workout.startedAt;
            }
          }
        } else {
          if (w > 0 || r > 0) {
            const vol = w * r;
            const e1rm = calculateE1RM(w, r);
            sessionVolume += vol;
            if (w > sessionMaxWeight) sessionMaxWeight = w;
            if (e1rm > sessionMaxE1RM) sessionMaxE1RM = e1rm;

            if (w > maxWeight || (w === maxWeight && r > maxWeightReps)) {
              maxWeight = w;
              maxWeightReps = r;
              maxWeightDate = workout.finishedAt || workout.startedAt;
            }
            if (e1rm > maxE1RM) {
              maxE1RM = e1rm;
              bestSetWeight = w;
              bestSetReps = r;
              maxE1RMDate = workout.finishedAt || workout.startedAt;
            }
          }
        }
      });

      if (sessionVolume > maxSessionVolume) {
        maxSessionVolume = sessionVolume;
        maxSessionVolumeDate = workout.finishedAt || workout.startedAt;
      }
      if (sessionTotalReps > maxSessionReps) {
        maxSessionReps = sessionTotalReps;
        maxSessionRepsDate = workout.finishedAt || workout.startedAt;
      }
      if (sessionTotalSeconds > maxSessionSeconds) {
        maxSessionSeconds = sessionTotalSeconds;
        maxSessionSecondsDate = workout.finishedAt || workout.startedAt;
      }

      sessions.push({
        workoutId: workout.id,
        workoutName: workout.routineName,
        date: workout.finishedAt || workout.startedAt,
        sets: completedSets,
        maxWeight: sessionMaxWeight,
        maxE1RM: sessionMaxE1RM,
        volume: sessionVolume,
        maxReps: sessionMaxReps,
        totalReps: sessionTotalReps,
        maxSeconds: sessionMaxSeconds,
        totalSeconds: sessionTotalSeconds
      });
    });

    return {
      trackingType,
      maxWeight,
      maxWeightReps,
      maxWeightDate,
      bestSetWeight,
      bestSetReps,
      maxE1RM,
      maxE1RMDate,
      maxSessionVolume,
      maxSessionVolumeDate,
      maxReps,
      maxRepsExtraWeight,
      maxRepsDate,
      maxSessionReps,
      maxSessionRepsDate,
      avgRepsPerSet: totalRepsSets > 0 ? Math.round((totalRepsAll / totalRepsSets) * 10) / 10 : 0,
      maxSeconds,
      maxSecondsDate,
      maxSessionSeconds,
      maxSessionSecondsDate,
      avgSecondsPerSet: totalSecSets > 0 ? Math.round(totalSecAll / totalSecSets) : 0,
      sessions
    };
  }

  // ============================================================================
  // ABA 1: TREINAR (SAUDAÇÃO, META SEMANAL, MINI PLACAR, PARCEIRO, FICHAS)
  // ============================================================================

  function renderDashboard() {
    const prof = getActiveProfile();
    const partner = getPartnerProfile();
    const weekRange = window.CompetitionEngine.getWeekRange(new Date());
    const disc = window.CompetitionEngine.countWeekDiscipline(prof, weekRange.weekStart, weekRange.weekEnd);
    const todayKey = toLocalDateKey(new Date());

    // Greeting & Weekly Goal Card
    const greetEl = document.getElementById('train-greeting-card');
    if (greetEl) {
      const pct = Math.round(disc.ratio * 100);
      const unitLabel = disc.mode === 'days' ? 'dias' : 'sessões';
      const remaining = Math.max(0, disc.target - disc.achieved);
      const statusText = disc.completed
        ? '🏆 Meta semanal batida!'
        : `Falta${remaining === 1 ? '' : 'm'} ${remaining} ${unitLabel}`;

      const trainedKeys = new Set((prof.workoutHistory || []).map((w) => toLocalDateKey(w.dateKey || w.finishedAt)));
      const offDays = Array.isArray(prof.defaultOffDays) ? prof.defaultOffDays : [];
      const dotsHtml = weekRange.dates
        .map((dk) => {
          const dObj = new Date(dk + 'T12:00:00');
          const wd = dObj.getDay();
          const isTrained = trainedKeys.has(dk);
          const isOff = offDays.includes(wd) || prof.calendarOverrides?.[dk]?.status === 'off';
          const isToday = dk === todayKey;
          return `<div class="week-day-pill ${isTrained ? 'trained' : ''} ${isOff && !isTrained ? 'off' : ''} ${isToday ? 'today' : ''}">${WEEKDAY_SHORT[wd]}</div>`;
        })
        .join('');

      greetEl.innerHTML = `
        <div class="greeting-top">
          <div>
            <div class="greeting-title" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">Olá, ${renderAvatarHtml(prof, 'avatar-circle-sm')} <span>${escapeHtml(prof.name)}</span></div>
            <div class="greeting-sub">${escapeHtml(prof.goal || '')}</div>
          </div>
          <span class="badge ${disc.completed ? 'badge-cali' : ''}">${escapeHtml(statusText)}</span>
        </div>
        <div class="goal-progress-wrap">
          <div class="goal-progress-header">
            <span>Meta Semanal (${disc.mode === 'days' ? 'Dias' : 'Sessões'})</span>
            <span style="color:var(--accent);">${disc.achieved} / ${disc.target} ${unitLabel} (${pct}%)</span>
          </div>
          <div class="goal-progress-track">
            <div class="goal-progress-fill" style="width:${pct}%;"></div>
          </div>
          <div class="week-dots-row">${dotsHtml}</div>
        </div>
      `;
    }

    // Mini Monthly Scoreboard
    const miniScoreEl = document.getElementById('train-mini-scoreboard');
    if (miniScoreEl) {
      const cm = coupleData.shared.competition.currentMonth || {};
      const defaultBounds = getMonthBoundsLocal(cm.monthKey);
      const cycleStart = cm.startDate || defaultBounds.startDate;
      const cycleEnd = cm.endDate || defaultBounds.endDate;
      const mScore = window.CompetitionEngine.calculateCycleScore(coupleData, cycleStart, cycleEnd);
      const leaderTxt = mScore.leader === 'tie'
        ? 'Empate técnico!'
        : `${mScore.leader === 'pedro' ? coupleData.profiles.pedro.name : coupleData.profiles.gabi.name} na frente (+${mScore.diff} pts)`;
      miniScoreEl.innerHTML = `
        <div class="mini-score-row" style="margin-bottom:6px;">
          <span style="font-size:0.74rem;font-weight:800;color:var(--text-secondary);">🏆 PLACAR (${escapeHtml(formatShortDate(mScore.startDate))} a ${escapeHtml(formatShortDate(mScore.endDate))})</span>
          <button type="button" class="metric-pill active" onclick="switchMainTab('competition')">Ver Competição →</button>
        </div>
        <div class="mini-score-row">
          <div class="mini-score-player">
            ${renderAvatarHtml(coupleData.profiles.pedro, 'avatar-circle-xs')}
            <span>${escapeHtml(coupleData.profiles.pedro.name)}</span>
            <span class="mini-score-pts" style="color:var(--blue);">${mScore.pedro.total}</span>
          </div>
          <span style="font-size:0.75rem;color:var(--text-muted);font-weight:800;">×</span>
          <div class="mini-score-player">
            <span class="mini-score-pts" style="color:var(--pink);">${mScore.gabi.total}</span>
            <span>${escapeHtml(coupleData.profiles.gabi.name)}</span>
            ${renderAvatarHtml(coupleData.profiles.gabi, 'avatar-circle-xs')}
          </div>
        </div>
        <div style="font-size:0.73rem;color:var(--amber);font-weight:700;text-align:center;margin-top:4px;">${escapeHtml(leaderTxt)}</div>
      `;
    }

    // Partner Today Summary
    const partnerEl = document.getElementById('train-partner-today');
    if (partnerEl) {
      const partnerToday = (partner.workoutHistory || []).filter((w) => toLocalDateKey(w.dateKey || w.finishedAt) === todayKey);
      const partnerDisc = window.CompetitionEngine.countWeekDiscipline(partner, weekRange.weekStart, weekRange.weekEnd);
      const partnerSummaryTxt = partnerToday.length > 0
        ? `✅ Treinou hoje: ${partnerToday.map((w) => w.routineName).join(' + ')}`
        : `Semana: ${partnerDisc.achieved}/${partnerDisc.target} ${partnerDisc.mode === 'days' ? 'dias' : 'sessões'} • Ainda não treinou hoje`;

      partnerEl.innerHTML = `
        <div style="min-width:0;">
          <div style="font-size:0.84rem;font-weight:800;display:flex;align-items:center;gap:6px;">${renderAvatarHtml(partner, 'avatar-circle-xs')} <span>${escapeHtml(partner.name)}</span></div>
          <div style="font-size:0.75rem;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(partnerSummaryTxt)}</div>
        </div>
        <button type="button" class="btn btn-sm btn-secondary" onclick="openSwitchOrSpyModal('spy')">👀 Ver</button>
      `;
    }

    const histBadge = document.getElementById('history-count-badge');
    if (histBadge) histBadge.textContent = String((prof.workoutHistory || []).length);

    updateActiveWorkoutIndicators();
    renderGroupedRoutines(prof);
  }

  function renderRoutineCardHtml(routine, prof, nextRoutineId) {
    const lastWorkout = (prof.workoutHistory || []).find((w) => w.routineId === routine.id);
    const lastDateText = lastWorkout ? formatRelativeDays(lastWorkout.finishedAt || lastWorkout.dateKey) : 'Ainda não treinado';
    const color = routine.color || '#10b981';
    const isNextUp = routine.id === nextRoutineId;

    const previewHtml = (routine.exercises || [])
      .map((item) => {
        const ex = getExerciseById(item.exerciseId);
        const type = getExerciseTrackingType(ex);
        const lastSess = getLastSessionForExercise(item.exerciseId);
        const focusNote = item.focusNote || prof.exerciseNotes?.[item.exerciseId] || ex.defaultNote || '';
        const prog = getProgressionSuggestion(item.exerciseId, item.targetReps, item.targetSets);

        let lastBestStr = `${item.targetSets || 3}× ${item.targetReps || '10'}`;
        if (lastSess && lastSess.sets.length > 0) {
          if (type === 'time') {
            const topSec = Math.max(...lastSess.sets.map((s) => parseTimeToSeconds(s.seconds ?? s.reps)));
            if (topSec > 0) lastBestStr = `${item.targetSets || 3}× (Últ: ${topSec}s)`;
          } else if (type === 'reps') {
            const topRep = Math.max(...lastSess.sets.map((s) => parseReps(s.reps)));
            if (topRep > 0) lastBestStr = `${item.targetSets || 3}× (Últ: ${topRep} reps)`;
          } else {
            const topSet = lastSess.sets.reduce((best, cur) => (parseWeight(cur.weight) >= parseWeight(best.weight) ? cur : best), lastSess.sets[0]);
            if (parseWeight(topSet.weight) > 0) {
              lastBestStr = `${item.targetSets || 3}× (${formatNumber(topSet.weight)}kg × ${topSet.reps})`;
            }
          }
        }

        return `
          <div class="routine-ex-item" style="align-items: flex-start; padding: 3px 0;">
            <div>
              <div>
                • ${escapeHtml(ex.name)}
                <button type="button" class="routine-ex-guide-btn" title="Como fazer" onclick="openExerciseGuide('${escapeHtml(ex.id)}')">📖 Como fazer</button>
                ${prog?.shouldIncrease ? `<span class="badge" style="color:#fcd34d;border-color:rgba(245,158,11,0.4);background:var(--amber-soft);margin-left:4px;">⬆️ Subir carga</span>` : ''}
              </div>
              ${focusNote ? `<div style="font-size: 0.71rem; color: #34d399; padding-left: 10px;">🎯 ${escapeHtml(focusNote)}</div>` : ''}
            </div>
            <span class="ex-sets-badge">${escapeHtml(lastBestStr)}</span>
          </div>
        `;
      })
      .join('');

    return `
      <div class="routine-card ${isNextUp ? 'next-up' : ''}">
        <div class="routine-card-bar" style="background: ${escapeHtml(color)};"></div>
        <div class="routine-header">
          <div>
            <div style="display: flex; align-items: center; flex-wrap: wrap; margin-bottom: 5px;">
              <span class="routine-tag" style="color: ${escapeHtml(color)}; background: ${escapeHtml(color)}22;">
                ${escapeHtml(routine.tag || 'Ficha')}
              </span>
              ${isNextUp ? `<span class="next-up-badge">🔥 Próximo da Fila</span>` : ''}
            </div>
            <h3 class="routine-title">${escapeHtml(routine.name)}</h3>
            <div class="routine-meta">${(routine.exercises || []).length} exercícios • ${escapeHtml(lastDateText)}</div>
          </div>
        </div>
        <div class="routine-exercises-preview">
          ${previewHtml || '<span style="color: var(--text-muted); font-size: 0.8rem;">Sem exercícios nesta ficha</span>'}
        </div>
        <div class="routine-footer">
          <button type="button" class="btn btn-primary" onclick="startWorkoutFromRoutine('${escapeHtml(routine.id)}')">▶ Iniciar Treino</button>
          <button type="button" class="icon-btn" title="Editar Ficha" onclick="openRoutineModal('${escapeHtml(routine.id)}')">✏️</button>
          <button type="button" class="icon-btn" title="Duplicar Ficha" onclick="duplicateRoutine('${escapeHtml(routine.id)}')">📋</button>
          <button type="button" class="icon-btn" title="Excluir Ficha" onclick="deleteRoutine('${escapeHtml(routine.id)}')">🗑️</button>
        </div>
      </div>
    `;
  }

  function renderGroupedRoutines(prof) {
    const container = document.getElementById('routines-container');
    if (!container) return;
    const routines = prof.routines || [];
    if (routines.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>Nenhuma ficha cadastrada</h4>
          <p>Crie suas fichas de Calistenia ou Academia para começar.</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="openRoutineModal()">+ Criar Primeira Ficha</button>
        </div>
      `;
      return;
    }

    const nextRoutineId = getSuggestedNextRoutineId();
    const caliRoutines = routines.filter((r) => r.environment !== 'academia');
    const gymRoutines = routines.filter((r) => r.environment === 'academia');
    const syncPlan = getRoutineSyncPlan(prof);

    let html = '';
    if (syncPlan.missingRoutines.length > 0 || syncPlan.updatedRoutines.length > 0) {
      const totalChanges = syncPlan.missingRoutines.length + syncPlan.updatedRoutines.length;
      html += `
        <div class="card" style="border-color: var(--accent); margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
          <div style="min-width: 200px; flex: 1;">
            <div style="font-size: 0.86rem; font-weight: 800; color: var(--accent);">🔄 Atualização de Fichas Disponível (v${syncPlan.defVer})</div>
            <div style="font-size: 0.76rem; color: var(--text-secondary); margin-top: 2px;">${totalChanges} ficha(s) com ajustes pós-treino. Seu histórico e fichas próprias são preservados.</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" onclick="checkRoutineVersionSync()">Atualizar Fichas</button>
        </div>
      `;
    }
    if (caliRoutines.length > 0) {
      html += `<div class="routine-group-header"><span>🏠 Calistenia em Casa</span><span>${caliRoutines.length} ficha(s)</span></div>`;
      html += caliRoutines.map((r) => renderRoutineCardHtml(r, prof, nextRoutineId)).join('');
    }
    if (gymRoutines.length > 0) {
      html += `<div class="routine-group-header" style="margin-top:12px;"><span>🏋️ Academia</span><span>${gymRoutines.length} ficha(s)</span></div>`;
      html += gymRoutines.map((r) => renderRoutineCardHtml(r, prof, nextRoutineId)).join('');
    }
    container.innerHTML = html;
  }

  function duplicateRoutine(routineId) {
    const prof = getActiveProfile();
    const orig = prof.routines.find((r) => r.id === routineId);
    if (!orig) return;
    const copy = deepClone(orig);
    copy.id = 'rt_' + Date.now();
    copy.name = `${orig.name} (Cópia)`;
    prof.routines.push(copy);
    persistProfileChanges();
    renderDashboard();
    showToast('Ficha duplicada!', '📋');
  }

  // ============================================================================
  // MOTOR DE TREINO ATIVO (REPS, TEMPO/CRONÔMETRO, CARGA×REPS, FEEDBACKS)
  // ============================================================================

  function startWorkoutFromRoutine(routineId) {
    if (activeWorkout) {
      if (confirm(`Você já tem "${activeWorkout.routineName}" em andamento. Deseja abrir o treino atual?`)) {
        maximizeActiveWorkout();
        return;
      }
    }
    const prof = getActiveProfile();
    const routine = prof.routines.find((r) => r.id === routineId);
    if (!routine) return;

    focusedSetByExercise = {};
    stopHoldStopwatch(false);

    const workoutExercises = (routine.exercises || []).map((item) => {
      const exInfo = getExerciseById(item.exerciseId);
      const trackingType = getExerciseTrackingType(exInfo);
      const lastSession = getLastSessionForExercise(item.exerciseId);
      const numSets = Math.max(1, parseInt(item.targetSets, 10) || 3);
      const defaultRepHint = extractDefaultRepFromTarget(item.targetReps || '10');

      if (item.focusNote && !prof.exerciseNotes[item.exerciseId]) {
        prof.exerciseNotes[item.exerciseId] = item.focusNote;
      }

      const sets = [];
      for (let i = 0; i < numSets; i++) {
        const prevSet = lastSession?.sets?.[i] || lastSession?.sets?.[lastSession.sets.length - 1] || null;
        let prevText = `Meta: ${item.targetReps || '10'}`;
        if (prevSet) {
          if (trackingType === 'time') {
            prevText = `${prevSet.seconds ?? prevSet.durationSeconds ?? prevSet.reps ?? 0}s`;
          } else if (trackingType === 'reps') {
            const extra = parseWeight(prevSet.weight) > 0 ? ` (+${formatNumber(prevSet.weight)}kg)` : '';
            prevText = `${prevSet.reps || 0} reps${extra}`;
          } else {
            prevText = `${formatNumber(prevSet.weight)}kg × ${prevSet.reps}`;
          }
        }

        sets.push({
          type: 'N',
          weight: prevSet && prevSet.weight !== undefined ? String(prevSet.weight) : '',
          reps: prevSet && prevSet.reps !== undefined ? String(prevSet.reps) : '',
          seconds: prevSet && (prevSet.seconds ?? prevSet.durationSeconds) !== undefined
            ? String(prevSet.seconds ?? prevSet.durationSeconds)
            : '',
          prevText,
          prevWeight: prevSet ? String(prevSet.weight || '') : '',
          prevReps: prevSet ? String(prevSet.reps || defaultRepHint) : defaultRepHint,
          prevSeconds: prevSet ? String(prevSet.seconds ?? prevSet.durationSeconds ?? defaultRepHint) : defaultRepHint,
          completed: false,
          isPR: false
        });
      }

      return {
        exerciseId: item.exerciseId,
        targetSets: numSets,
        targetReps: item.targetReps || '10',
        restSeconds: Number(item.restSeconds) || exInfo.defaultRest || prof.settings.defaultRest,
        feedback: '',
        feedbackNote: '',
        sets
      };
    });

    activeWorkout = {
      id: 'wk_' + Date.now(),
      routineId: routine.id,
      routineName: routine.name,
      environment: routine.environment || 'casa',
      startedAt: Date.now(),
      minimized: false,
      trainedTogether: false,
      scheduledOnTime: false,
      exercises: workoutExercises
    };

    saveActiveWorkoutLocal();
    openActiveWorkoutOverlay();
  }

  function startFreeWorkout() {
    if (activeWorkout) {
      maximizeActiveWorkout();
      return;
    }
    focusedSetByExercise = {};
    stopHoldStopwatch(false);

    activeWorkout = {
      id: 'wk_' + Date.now(),
      routineId: null,
      routineName: 'Treino Livre',
      environment: 'casa',
      startedAt: Date.now(),
      minimized: false,
      trainedTogether: false,
      scheduledOnTime: false,
      exercises: []
    };

    saveActiveWorkoutLocal();
    openActiveWorkoutOverlay();
    openExercisePickerForActiveWorkout();
  }

  function openActiveWorkoutOverlay() {
    if (!activeWorkout) return;
    activeWorkout.minimized = false;
    saveActiveWorkoutLocal();
    document.getElementById('active-workout-overlay').classList.add('open');
    renderActiveWorkout();
    startElapsedWorkoutTimer();
    updateActiveWorkoutIndicators();
  }

  function minimizeActiveWorkout() {
    if (!activeWorkout) return;
    activeWorkout.minimized = true;
    saveActiveWorkoutLocal();
    document.getElementById('active-workout-overlay').classList.remove('open');
    updateActiveWorkoutIndicators();
    renderDashboard();
  }

  function maximizeActiveWorkout() {
    openActiveWorkoutOverlay();
  }

  function countCompletedSetsInActive() {
    if (!activeWorkout) return 0;
    return activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.completed).length, 0);
  }

  function updateActiveWorkoutIndicators() {
    const pill = document.getElementById('header-active-pill');
    const banner = document.getElementById('resume-workout-banner');
    if (!pill || !banner) return;

    if (!activeWorkout) {
      pill.style.display = 'none';
      banner.style.display = 'none';
      return;
    }
    pill.style.display = 'flex';
    if (activeWorkout.minimized) {
      banner.style.display = 'flex';
      document.getElementById('resume-banner-title').textContent = activeWorkout.routineName;
      document.getElementById('resume-banner-sub').textContent = `${countCompletedSetsInActive()} séries concluídas • Toque para voltar`;
    } else {
      banner.style.display = 'none';
    }
  }

  function startElapsedWorkoutTimer() {
    if (elapsedIntervalId) clearInterval(elapsedIntervalId);
    const updateClock = () => {
      if (!activeWorkout) {
        clearInterval(elapsedIntervalId);
        return;
      }
      const formatted = formatDuration(Math.floor((Date.now() - activeWorkout.startedAt) / 1000));
      const el1 = document.getElementById('active-workout-timer');
      const el2 = document.getElementById('header-active-timer');
      if (el1) el1.textContent = formatted;
      if (el2) el2.textContent = formatted;
    };
    updateClock();
    elapsedIntervalId = setInterval(updateClock, 1000);
  }

  function getTargetSetIndexForQuickAdjust(exIndex) {
    const exItem = activeWorkout?.exercises[exIndex];
    if (!exItem || !exItem.sets || exItem.sets.length === 0) return 0;
    const remembered = focusedSetByExercise[exIndex];
    if (remembered !== undefined && exItem.sets[remembered]) return remembered;
    const firstIncomplete = exItem.sets.findIndex((s) => !s.completed);
    return firstIncomplete >= 0 ? firstIncomplete : exItem.sets.length - 1;
  }

  function setFocusedSetRow(exIndex, setIndex) {
    focusedSetByExercise[exIndex] = setIndex;
    const card = document.getElementById(`ex-card-${exIndex}`);
    if (!card) return;
    card.querySelectorAll('.set-row').forEach((row, idx) => row.classList.toggle('focused-row', idx === setIndex));
    const indicator = document.getElementById(`quick-target-label-${exIndex}`);
    if (indicator) indicator.textContent = `${setIndex + 1}ª Série:`;
  }

  function quickStepExerciseSet(exIndex, field, delta) {
    const exItem = activeWorkout?.exercises[exIndex];
    if (!exItem) return;
    const setIndex = getTargetSetIndexForQuickAdjust(exIndex);
    focusedSetByExercise[exIndex] = setIndex;
    const setObj = exItem.sets[setIndex];
    if (!setObj) return;

    if (field === 'weight') {
      const base = String(setObj.weight).trim() !== '' ? parseWeight(setObj.weight) : parseWeight(setObj.prevWeight);
      setObj.weight = formatNumber(Math.max(0, Math.round((base + delta) * 10) / 10));
    } else if (field === 'reps') {
      const fallback = parseReps(setObj.prevReps) || parseReps(extractDefaultRepFromTarget(exItem.targetReps)) || 10;
      const base = String(setObj.reps).trim() !== '' ? parseReps(setObj.reps) : fallback;
      setObj.reps = String(Math.max(1, base + Math.round(delta)));
    } else if (field === 'seconds') {
      const fallback = parseTimeToSeconds(setObj.prevSeconds) || parseTimeToSeconds(extractDefaultTimeSecondsFromTarget(exItem.targetReps)) || 30;
      const base = String(setObj.seconds).trim() !== '' ? parseTimeToSeconds(setObj.seconds) : fallback;
      setObj.seconds = String(Math.max(1, base + Math.round(delta)));
    }

    saveActiveWorkoutLocal();
    renderActiveWorkout();
  }

  function applyProgressionBumpToExercise(exIndex, bumpKg = 2) {
    const exItem = activeWorkout?.exercises[exIndex];
    if (!exItem) return;
    exItem.sets.forEach((s) => {
      if (!s.completed) {
        const base = parseWeight(s.weight) || parseWeight(s.prevWeight);
        if (base > 0) s.weight = formatNumber(base + bumpKg);
      }
    });
    saveActiveWorkoutLocal();
    renderActiveWorkout();
    showToast(`+${bumpKg}kg aplicado nas séries de hoje!`, '🔥');
  }

  // Cronômetro embutido por série para exercícios isométricos (trackingType === 'time')
  function toggleHoldStopwatch(exIndex, setIndex) {
    const isSameRunning = holdStopwatch && holdStopwatch.exIndex === exIndex && holdStopwatch.setIndex === setIndex;
    if (isSameRunning) {
      stopHoldStopwatch(true);
      return;
    }

    stopHoldStopwatch(true);
    const setObj = activeWorkout?.exercises[exIndex]?.sets[setIndex];
    if (!setObj) return;

    holdStopwatch = {
      exIndex,
      setIndex,
      startedAt: Date.now(),
      intervalId: null
    };

    const updateWatchUi = () => {
      if (!holdStopwatch) return;
      const elapsedSec = Math.max(0, Math.floor((Date.now() - holdStopwatch.startedAt) / 1000));
      const btn = document.getElementById(`stopwatch-btn-${exIndex}-${setIndex}`);
      const inp = document.getElementById(`sec-input-${exIndex}-${setIndex}`);
      if (btn) {
        btn.classList.add('running');
        btn.textContent = `⏹ ${elapsedSec}s`;
      }
      if (inp) {
        inp.value = String(elapsedSec);
      }
      if (activeWorkout?.exercises[exIndex]?.sets[setIndex]) {
        activeWorkout.exercises[exIndex].sets[setIndex].seconds = String(elapsedSec);
      }
    };

    updateWatchUi();
    holdStopwatch.intervalId = setInterval(updateWatchUi, 200);
  }

  function stopHoldStopwatch(saveValue = true) {
    if (!holdStopwatch) return;
    clearInterval(holdStopwatch.intervalId);
    const { exIndex, setIndex, startedAt } = holdStopwatch;
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    holdStopwatch = null;

    if (saveValue && activeWorkout?.exercises[exIndex]?.sets[setIndex]) {
      activeWorkout.exercises[exIndex].sets[setIndex].seconds = String(elapsedSec);
      saveActiveWorkoutLocal();
    }
    const btn = document.getElementById(`stopwatch-btn-${exIndex}-${setIndex}`);
    if (btn) {
      btn.classList.remove('running');
      btn.textContent = '▶ Hold';
    }
  }

  function feedbackBadgeText(fb) {
    if (fb === 'easy') return '😄 Fácil';
    if (fb === 'ideal') return '💪 Ideal';
    if (fb === 'hard') return '🥵 Difícil';
    if (fb === 'pain') return '⚠️ Doeu';
    return '';
  }

  function setExerciseFeedback(exIndex, fbValue) {
    const exItem = activeWorkout?.exercises[exIndex];
    if (!exItem) return;
    exItem.feedback = exItem.feedback === fbValue ? '' : fbValue;
    saveActiveWorkoutLocal();
    renderActiveWorkout();
  }

  function updateExerciseFeedbackNote(exIndex, noteVal) {
    const exItem = activeWorkout?.exercises[exIndex];
    if (!exItem) return;
    exItem.feedbackNote = noteVal;
    saveActiveWorkoutLocal();
  }

  function updateActiveWorkoutFlag(flagName, checked) {
    if (!activeWorkout) return;
    activeWorkout[flagName] = Boolean(checked);
    saveActiveWorkoutLocal();
  }

  function updateActiveWorkoutField(fieldName, value) {
    if (!activeWorkout) return;
    activeWorkout[fieldName] = String(value ?? '');
    saveActiveWorkoutLocal();
  }

  function renderActiveWorkout() {
    const wk = activeWorkout;
    if (!wk) return;
    const prof = getActiveProfile();

    const scrollBody = document.getElementById('active-workout-scroll-body');
    const prevScrollTop = scrollBody ? scrollBody.scrollTop : 0;

    document.getElementById('active-workout-title').textContent = wk.routineName;

    const togetherCheck = document.getElementById('active-trained-together-check');
    if (togetherCheck) togetherCheck.checked = Boolean(wk.trainedTogether);

    const onTimeRow = document.getElementById('active-ontime-row');
    const onTimeCheck = document.getElementById('active-scheduled-ontime-check');
    const scheduleEnabled = Boolean(coupleData.shared.competition.rules?.scheduleTimeEnabled);
    if (onTimeRow) onTimeRow.style.display = scheduleEnabled ? 'flex' : 'none';
    if (onTimeCheck) onTimeCheck.checked = Boolean(wk.scheduledOnTime);

    const customDurInput = document.getElementById('active-custom-duration-input');
    if (customDurInput && document.activeElement !== customDurInput) {
      customDurInput.value = wk.customDuration || '';
    }
    const finishTimeInput = document.getElementById('active-finish-time-input');
    if (finishTimeInput && document.activeElement !== finishTimeInput) {
      finishTimeInput.value = wk.customFinishTime || '';
    }

    const container = document.getElementById('active-workout-exercises');
    if (!wk.exercises || wk.exercises.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>Nenhum exercício adicionado ainda</h4>
          <p>Toque em "+ Adicionar Exercício Extra" abaixo para começar.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = wk.exercises
      .map((exItem, exIndex) => {
        const exInfo = getExerciseById(exItem.exerciseId);
        const trackingType = getExerciseTrackingType(exInfo);
        const noteValue = prof.exerciseNotes?.[exItem.exerciseId] ?? exInfo.defaultNote ?? '';
        const defaultRepHint = extractDefaultRepFromTarget(exItem.targetReps || '10');
        const prog = getProgressionSuggestion(exItem.exerciseId, exItem.targetReps, exItem.targetSets || exItem.sets.length);
        const targetQuickSetIdx = getTargetSetIndexForQuickAdjust(exIndex);

        const progBannerHtml = prog
          ? `
            <div class="progression-banner ${prog.shouldIncrease ? '' : 'keep'}">
              <span>${escapeHtml(prog.text)}</span>
              ${prog.shouldIncrease ? `<button type="button" class="step-btn plus" style="flex-shrink:0;" onclick="applyProgressionBumpToExercise(${exIndex}, 2)">+2kg</button>` : ''}
            </div>
          `
          : '';

        const headerCols = trackingType === 'time'
          ? '<span>Série</span><span>Anterior</span><span>Tempo (s)</span><span>Hold</span><span>Feito</span>'
          : trackingType === 'reps'
            ? '<span>Série</span><span>Anterior</span><span>Extra kg</span><span>Reps</span><span>Feito</span>'
            : '<span>Série</span><span>Anterior</span><span>Carga kg</span><span>Reps</span><span>Feito</span>';

        const setsHtml = exItem.sets
          .map((setObj, setIndex) => {
            const typeLabel = setObj.type === 'W' ? 'A' : setObj.type === 'D' ? 'D' : setObj.type === 'F' ? 'F' : String(setIndex + 1);
            const typeClass = setObj.type !== 'N' ? `type-${setObj.type}` : '';
            const prBadge = setObj.isPR ? `<span class="pr-inline">🏆 PR</span>` : '';
            const isFocusedRow = setIndex === targetQuickSetIdx;
            const isRunningWatch = holdStopwatch && holdStopwatch.exIndex === exIndex && holdStopwatch.setIndex === setIndex;

            let middleInputs = '';
            if (trackingType === 'time') {
              middleInputs = `
                <input
                  type="text"
                  inputmode="text"
                  id="sec-input-${exIndex}-${setIndex}"
                  class="set-input"
                  placeholder="seg ou 1:30"
                  value="${escapeHtml(setObj.seconds)}"
                  onfocus="setFocusedSetRow(${exIndex}, ${setIndex})"
                  oninput="updateSetField(${exIndex}, ${setIndex}, 'seconds', this.value)"
                />
                <button
                  type="button"
                  id="stopwatch-btn-${exIndex}-${setIndex}"
                  class="stopwatch-btn ${isRunningWatch ? 'running' : ''}"
                  onclick="toggleHoldStopwatch(${exIndex}, ${setIndex})"
                >${isRunningWatch ? '⏹ Parar' : '▶ Hold'}</button>
              `;
            } else {
              const repPlaceholder = setObj.prevReps || defaultRepHint || 'reps';
              const weightPlaceholder = trackingType === 'reps' ? (setObj.prevWeight || '0') : (setObj.prevWeight || 'kg');
              middleInputs = `
                <input
                  type="text"
                  inputmode="decimal"
                  class="set-input"
                  placeholder="${escapeHtml(weightPlaceholder)}"
                  value="${escapeHtml(setObj.weight)}"
                  onfocus="setFocusedSetRow(${exIndex}, ${setIndex})"
                  oninput="updateSetField(${exIndex}, ${setIndex}, 'weight', this.value)"
                />
                <input
                  type="text"
                  inputmode="numeric"
                  class="set-input"
                  placeholder="${escapeHtml(repPlaceholder)}"
                  value="${escapeHtml(setObj.reps)}"
                  onfocus="setFocusedSetRow(${exIndex}, ${setIndex})"
                  oninput="updateSetField(${exIndex}, ${setIndex}, 'reps', this.value)"
                />
              `;
            }

            return `
              <div class="set-row ${trackingType === 'time' ? 'mode-time' : ''} ${setObj.completed ? 'completed' : ''} ${isFocusedRow ? 'focused-row' : ''}" id="set-row-${exIndex}-${setIndex}">
                <button type="button" class="set-num-btn ${typeClass}" onclick="cycleSetType(${exIndex}, ${setIndex})">${typeLabel}</button>
                <button type="button" class="set-prev-btn" onclick="applyPreviousToSet(${exIndex}, ${setIndex})">${escapeHtml(setObj.prevText || '-')}${prBadge}</button>
                ${middleInputs}
                <button type="button" class="set-check-btn" onclick="toggleSetComplete(${exIndex}, ${setIndex})">✓</button>
              </div>
            `;
          })
          .join('');

        let quickAdjustHtml = '';
        if (trackingType === 'time') {
          quickAdjustHtml = `
            <div class="quick-adjust-group">
              <span class="quick-adjust-label" id="quick-target-label-${exIndex}">${targetQuickSetIdx + 1}ª Série:</span>
              <button type="button" class="step-btn" onclick="quickStepExerciseSet(${exIndex}, 'seconds', -10)">-10s</button>
              <button type="button" class="step-btn" onclick="quickStepExerciseSet(${exIndex}, 'seconds', -5)">-5s</button>
              <button type="button" class="step-btn plus" onclick="quickStepExerciseSet(${exIndex}, 'seconds', 5)">+5s</button>
              <button type="button" class="step-btn plus" onclick="quickStepExerciseSet(${exIndex}, 'seconds', 10)">+10s</button>
            </div>
          `;
        } else if (trackingType === 'reps') {
          quickAdjustHtml = `
            <div class="quick-adjust-group">
              <span class="quick-adjust-label" id="quick-target-label-${exIndex}">${targetQuickSetIdx + 1}ª Série:</span>
              <button type="button" class="step-btn" onclick="quickStepExerciseSet(${exIndex}, 'reps', -2)">-2</button>
              <button type="button" class="step-btn" onclick="quickStepExerciseSet(${exIndex}, 'reps', -1)">-1</button>
              <button type="button" class="step-btn plus" onclick="quickStepExerciseSet(${exIndex}, 'reps', 1)">+1</button>
              <button type="button" class="step-btn plus" onclick="quickStepExerciseSet(${exIndex}, 'reps', 2)">+2</button>
            </div>
            <div class="quick-adjust-group">
              <button type="button" class="step-btn plus" onclick="quickStepExerciseSet(${exIndex}, 'weight', 2)">+2kg</button>
              <button type="button" class="step-btn plus" onclick="quickStepExerciseSet(${exIndex}, 'weight', 5)">+5kg</button>
            </div>
          `;
        } else {
          quickAdjustHtml = `
            <div class="quick-adjust-group">
              <span class="quick-adjust-label" id="quick-target-label-${exIndex}">${targetQuickSetIdx + 1}ª Série:</span>
              <button type="button" class="step-btn" onclick="quickStepExerciseSet(${exIndex}, 'weight', -2.5)">-2.5</button>
              <button type="button" class="step-btn" onclick="quickStepExerciseSet(${exIndex}, 'weight', -1)">-1</button>
              <button type="button" class="step-btn plus" onclick="quickStepExerciseSet(${exIndex}, 'weight', 1)">+1</button>
              <button type="button" class="step-btn plus" onclick="quickStepExerciseSet(${exIndex}, 'weight', 2.5)">+2.5</button>
            </div>
            <div class="quick-adjust-group">
              <button type="button" class="step-btn" onclick="quickStepExerciseSet(${exIndex}, 'reps', -1)">-1 rep</button>
              <button type="button" class="step-btn plus" onclick="quickStepExerciseSet(${exIndex}, 'reps', 1)">+1 rep</button>
            </div>
          `;
        }

        const fb = exItem.feedback || '';
        return `
          <div class="workout-ex-card" id="ex-card-${exIndex}">
            <div class="workout-ex-header">
              <div>
                <div class="workout-ex-title">${exIndex + 1}. ${escapeHtml(exInfo.name)}</div>
                <div class="workout-ex-sub">
                  ${escapeHtml(exInfo.muscle)} • ${escapeHtml(exInfo.equipment)}
                  ${exItem.targetReps ? ` • Meta: <strong>${escapeHtml(exItem.targetReps)}</strong>` : ''}
                </div>
              </div>
              <div class="workout-ex-tools">
                <button type="button" class="rest-chip-btn" title="Como fazer este exercício" onclick="openExerciseGuide('${escapeHtml(exItem.exerciseId)}')">📖 Guia</button>
                <button type="button" class="rest-chip-btn" onclick="cycleExerciseRestTime(${exIndex})">⏱ ${exItem.restSeconds}s</button>
                <button type="button" class="rest-chip-btn" onclick="openQuickExerciseHistory('${escapeHtml(exItem.exerciseId)}')">📊</button>
                <button type="button" class="rest-chip-btn" onclick="moveActiveExercise(${exIndex}, -1)">↑</button>
                <button type="button" class="rest-chip-btn" onclick="moveActiveExercise(${exIndex}, 1)">↓</button>
                <button type="button" class="rest-chip-btn" style="color: #fca5a5;" onclick="removeExerciseFromActiveWorkout(${exIndex})">✕</button>
              </div>
            </div>

            ${progBannerHtml}
            ${exInfo.safetyTip ? `<div class="safety-tip-box" style="margin-bottom:8px;">🛡️ ${escapeHtml(exInfo.safetyTip)}</div>` : ''}

            <input
              type="text"
              class="ex-note-input"
              placeholder="📝 Foco / Observação..."
              value="${escapeHtml(noteValue)}"
              oninput="updateExerciseNote('${escapeHtml(exItem.exerciseId)}', this.value)"
            />

            <div class="sets-header ${trackingType === 'time' ? 'mode-time' : ''}">${headerCols}</div>
            <div class="sets-list">${setsHtml}</div>

            <div class="quick-adjust-bar">${quickAdjustHtml}</div>

            <div class="feedback-box">
              <div class="feedback-pills-row">
                <button type="button" class="feedback-pill fb-easy ${fb === 'easy' ? 'active' : ''}" aria-pressed="${fb === 'easy' ? 'true' : 'false'}" onclick="setExerciseFeedback(${exIndex}, 'easy')">😄 Fácil</button>
                <button type="button" class="feedback-pill fb-ideal ${fb === 'ideal' ? 'active' : ''}" aria-pressed="${fb === 'ideal' ? 'true' : 'false'}" onclick="setExerciseFeedback(${exIndex}, 'ideal')">💪 Ideal</button>
                <button type="button" class="feedback-pill fb-hard ${fb === 'hard' ? 'active' : ''}" aria-pressed="${fb === 'hard' ? 'true' : 'false'}" onclick="setExerciseFeedback(${exIndex}, 'hard')">🥵 Difícil</button>
                <button type="button" class="feedback-pill fb-pain ${fb === 'pain' ? 'active' : ''}" aria-pressed="${fb === 'pain' ? 'true' : 'false'}" onclick="setExerciseFeedback(${exIndex}, 'pain')">⚠️ Doeu</button>
              </div>
              <input
                type="text"
                class="ex-note-input"
                style="margin-bottom:0;"
                placeholder="💬 Comentário de sensação / dor / ajuste para IA..."
                value="${escapeHtml(exItem.feedbackNote || '')}"
                oninput="updateExerciseFeedbackNote(${exIndex}, this.value)"
              />
            </div>

            <div class="workout-ex-footer">
              <button type="button" class="btn btn-sm btn-secondary" onclick="removeLastSetFromActive(${exIndex})">− Série</button>
              <button type="button" class="btn btn-sm btn-accent-outline" onclick="addSetToActive(${exIndex})">+ Série</button>
            </div>
          </div>
        `;
      })
      .join('');

    if (scrollBody) scrollBody.scrollTop = prevScrollTop;
  }

  function moveActiveExercise(exIndex, dir) {
    if (!activeWorkout?.exercises) return;
    const target = exIndex + dir;
    if (target < 0 || target >= activeWorkout.exercises.length) return;
    const temp = activeWorkout.exercises[exIndex];
    activeWorkout.exercises[exIndex] = activeWorkout.exercises[target];
    activeWorkout.exercises[target] = temp;
    saveActiveWorkoutLocal();
    renderActiveWorkout();
  }

  function updateExerciseNote(exerciseId, value) {
    const prof = getActiveProfile();
    prof.exerciseNotes[exerciseId] = value;
    saveCoupleDataLocal();
  }

  function updateSetField(exIndex, setIndex, field, value) {
    if (!activeWorkout?.exercises[exIndex]?.sets[setIndex]) return;
    focusedSetByExercise[exIndex] = setIndex;
    activeWorkout.exercises[exIndex].sets[setIndex][field] = value;
    saveActiveWorkoutLocal();
  }

  function applyPreviousToSet(exIndex, setIndex) {
    const exItem = activeWorkout?.exercises[exIndex];
    const setObj = exItem?.sets[setIndex];
    if (!setObj) return;
    const type = getExerciseTrackingType(exItem.exerciseId);
    focusedSetByExercise[exIndex] = setIndex;

    if (type === 'time') {
      const sec = setObj.prevSeconds || extractDefaultRepFromTarget(exItem.targetReps);
      if (sec) setObj.seconds = String(sec);
    } else {
      if (setObj.prevWeight) setObj.weight = String(setObj.prevWeight);
      const rep = setObj.prevReps || extractDefaultRepFromTarget(exItem.targetReps);
      if (rep) setObj.reps = String(rep);
    }
    saveActiveWorkoutLocal();
    renderActiveWorkout();
  }

  function cycleSetType(exIndex, setIndex) {
    const setObj = activeWorkout?.exercises[exIndex]?.sets[setIndex];
    if (!setObj) return;
    const order = ['N', 'W', 'D', 'F'];
    setObj.type = order[(order.indexOf(setObj.type || 'N') + 1) % order.length];
    const labels = { N: 'Série Normal', W: 'Aquecimento (A)', D: 'Drop-set (D)', F: 'Falha (F)' };
    showToast(labels[setObj.type], '🏷️');
    saveActiveWorkoutLocal();
    renderActiveWorkout();
  }

  function cycleExerciseRestTime(exIndex) {
    const exItem = activeWorkout?.exercises[exIndex];
    if (!exItem) return;
    const options = [45, 60, 75, 90, 120, 150, 180];
    const idx = options.indexOf(Number(exItem.restSeconds));
    exItem.restSeconds = options[(idx + 1) % options.length];
    saveActiveWorkoutLocal();
    renderActiveWorkout();
    showToast(`Descanso: ${exItem.restSeconds}s`, '⏱️');
  }

  function unlockAudioContextOnGesture() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
      if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume();
    } catch (_) {}
  }

  function toggleSetComplete(exIndex, setIndex) {
    const prof = getActiveProfile();
    const exItem = activeWorkout?.exercises[exIndex];
    const setObj = exItem?.sets[setIndex];
    if (!setObj) return;

    if (holdStopwatch && holdStopwatch.exIndex === exIndex && holdStopwatch.setIndex === setIndex) {
      stopHoldStopwatch(true);
    }

    unlockAudioContextOnGesture();
    const trackingType = getExerciseTrackingType(exItem.exerciseId);
    const defaultHint = trackingType === 'time'
      ? extractDefaultTimeSecondsFromTarget(exItem.targetReps)
      : extractDefaultRepFromTarget(exItem.targetReps);

    if (!setObj.completed) {
      if (trackingType === 'time') {
        if (String(setObj.seconds).trim() === '') {
          setObj.seconds = String(setObj.prevSeconds || (setIndex > 0 ? exItem.sets[setIndex - 1].seconds : '') || defaultHint || '30');
        }
      } else {
        if (String(setObj.weight).trim() === '' && setObj.prevWeight !== '') {
          setObj.weight = String(setObj.prevWeight);
        } else if (String(setObj.weight).trim() === '' && setIndex > 0 && exItem.sets[setIndex - 1].weight !== '') {
          setObj.weight = String(exItem.sets[setIndex - 1].weight);
        }
        if (String(setObj.reps).trim() === '') {
          setObj.reps = String(setObj.prevReps || (setIndex > 0 ? exItem.sets[setIndex - 1].reps : '') || defaultHint || '10');
        }
      }

      setObj.completed = true;
      const nextIncomplete = exItem.sets.findIndex((s) => !s.completed);
      focusedSetByExercise[exIndex] = nextIncomplete >= 0 ? nextIncomplete : setIndex;

      // Verifica PR por trackingType
      const histPR = getExercisePRs(exItem.exerciseId);
      const exInfo = getExerciseById(exItem.exerciseId);
      let isNewPR = false;
      if (histPR.sessions.length > 0 && setObj.type !== 'W') {
        if (trackingType === 'time') {
          const sec = parseTimeToSeconds(setObj.seconds);
          if (sec > histPR.maxSeconds) {
            isNewPR = true;
            showToast(`Novo Recorde em ${exInfo.name}: ${sec}s!`, '🏆');
          }
        } else if (trackingType === 'reps') {
          const r = parseReps(setObj.reps);
          if (r > histPR.maxReps) {
            isNewPR = true;
            showToast(`Novo Recorde em ${exInfo.name}: ${r} reps!`, '🏆');
          }
        } else {
          const w = parseWeight(setObj.weight);
          const r = parseReps(setObj.reps);
          const curE1RM = calculateE1RM(w, r);
          if (w > 0 && r > 0 && (w > histPR.maxWeight || curE1RM > histPR.maxE1RM)) {
            isNewPR = true;
            showToast(`Novo Recorde em ${exInfo.name}: ${formatNumber(w)}kg × ${r}!`, '🏆');
          }
        }
      }
      setObj.isPR = isNewPR;

      if (prof.settings.autoRest) {
        startRestTimer(exItem.restSeconds || prof.settings.defaultRest, exInfo.name);
      }
    } else {
      setObj.completed = false;
      setObj.isPR = false;
      focusedSetByExercise[exIndex] = setIndex;
    }

    saveActiveWorkoutLocal();
    renderActiveWorkout();
    updateActiveWorkoutIndicators();
  }

  function addSetToActive(exIndex) {
    const exItem = activeWorkout?.exercises[exIndex];
    if (!exItem) return;
    const lastSet = exItem.sets[exItem.sets.length - 1];
    const defaultHint = extractDefaultRepFromTarget(exItem.targetReps || '10');

    exItem.sets.push({
      type: 'N',
      weight: lastSet ? String(lastSet.weight || '') : '',
      reps: lastSet ? String(lastSet.reps || '') : '',
      seconds: lastSet ? String(lastSet.seconds || '') : '',
      prevText: lastSet?.prevText || `Meta: ${exItem.targetReps || '10'}`,
      prevWeight: lastSet?.prevWeight || '',
      prevReps: lastSet?.prevReps || defaultHint,
      prevSeconds: lastSet?.prevSeconds || defaultHint,
      completed: false,
      isPR: false
    });
    focusedSetByExercise[exIndex] = exItem.sets.length - 1;
    saveActiveWorkoutLocal();
    renderActiveWorkout();
  }

  function removeLastSetFromActive(exIndex) {
    const exItem = activeWorkout?.exercises[exIndex];
    if (!exItem || exItem.sets.length <= 1) {
      showToast('O exercício precisa ter pelo menos 1 série.', '⚠️');
      return;
    }
    exItem.sets.pop();
    focusedSetByExercise[exIndex] = Math.max(0, exItem.sets.length - 1);
    saveActiveWorkoutLocal();
    renderActiveWorkout();
  }

  function removeExerciseFromActiveWorkout(exIndex) {
    if (!activeWorkout?.exercises[exIndex]) return;
    const exInfo = getExerciseById(activeWorkout.exercises[exIndex].exerciseId);
    if (!confirm(`Remover "${exInfo.name}" deste treino?`)) return;
    activeWorkout.exercises.splice(exIndex, 1);
    saveActiveWorkoutLocal();
    renderActiveWorkout();
  }

  function isSetFilled(setObj, trackingType) {
    if (!setObj) return false;
    if (trackingType === 'time') {
      return parseTimeToSeconds(setObj.seconds) > 0;
    }
    return parseWeight(setObj.weight) > 0 || parseReps(setObj.reps) > 0;
  }

  function collectUncheckedFilledSets(wk) {
    const items = [];
    if (!wk || !Array.isArray(wk.exercises)) return items;
    wk.exercises.forEach((ex) => {
      const type = getExerciseTrackingType(ex.exerciseId);
      (ex.sets || []).forEach((setObj) => {
        if (!setObj.completed && isSetFilled(setObj, type)) {
          items.push({ ex, setObj, type });
        }
      });
    });
    return items;
  }

  function finishActiveWorkout() {
    const wk = activeWorkout;
    if (!wk) return;
    stopHoldStopwatch(true);

    const completedCount = countCompletedSetsInActive();
    const uncheckedFilled = collectUncheckedFilledSets(wk);

    if (uncheckedFilled.length > 0) {
      const msg = completedCount === 0
        ? `Nenhuma série marcada com check (✓), mas há ${uncheckedFilled.length} série(s) preenchida(s). Deseja incluir todas e salvar o treino?`
        : `Você tem ${uncheckedFilled.length} série(s) preenchida(s) sem check (✓) além das ${completedCount} marcada(s). Deseja incluí-las também?\n(OK = incluir todas | Cancelar = salvar apenas as marcadas)`;

      if (completedCount === 0) {
        if (!confirm(msg)) return;
        uncheckedFilled.forEach(({ ex, setObj, type }) => {
          if (type !== 'time' && parseReps(setObj.reps) === 0) {
            setObj.reps = String(parseReps(setObj.prevReps) || parseReps(extractDefaultRepFromTarget(ex.targetReps)) || 10);
          }
          setObj.completed = true;
        });
      } else if (confirm(msg)) {
        uncheckedFilled.forEach(({ ex, setObj, type }) => {
          if (type !== 'time' && parseReps(setObj.reps) === 0) {
            setObj.reps = String(parseReps(setObj.prevReps) || parseReps(extractDefaultRepFromTarget(ex.targetReps)) || 10);
          }
          setObj.completed = true;
        });
      }
    } else if (completedCount === 0) {
      const hasAnySet = (wk.exercises || []).some((ex) => Array.isArray(ex.sets) && ex.sets.length > 0);
      if (!hasAnySet) {
        alert('Adicione pelo menos um exercício e conclua uma série (✓) antes de salvar, ou toque em "Cancelar e Descartar".');
        return;
      }
      if (!confirm('Nenhuma série foi preenchida ou marcada (✓). Deseja usar as metas/valores anteriores como padrão e salvar o treino?')) {
        return;
      }
      wk.exercises.forEach((ex) => {
        const type = getExerciseTrackingType(ex.exerciseId);
        (ex.sets || []).forEach((s) => {
          if (type === 'time') {
            const defSec = parseTimeToSeconds(s.prevSeconds) || parseTimeToSeconds(extractDefaultTimeSecondsFromTarget(ex.targetReps)) || 30;
            s.seconds = String(defSec);
            s.completed = true;
          } else {
            if (String(s.weight).trim() === '' && s.prevWeight !== '') {
              s.weight = String(s.prevWeight);
            }
            const defRep = parseReps(s.prevReps) || parseReps(extractDefaultRepFromTarget(ex.targetReps)) || 10;
            if (String(s.reps).trim() === '') {
              s.reps = String(defRep);
            }
            s.completed = true;
          }
        });
      });
    }

    let totalVolume = 0;
    let totalSets = 0;

    const cleanedExercises = wk.exercises
      .map((ex) => {
        const type = getExerciseTrackingType(ex.exerciseId);
        const doneSets = ex.sets.filter((s) => s.completed);
        doneSets.forEach((s) => {
          totalSets++;
          if (type !== 'time') {
            totalVolume += parseWeight(s.weight) * parseReps(s.reps);
          }
        });
        return {
          exerciseId: ex.exerciseId,
          restSeconds: ex.restSeconds,
          feedback: ex.feedback || '',
          feedbackNote: (ex.feedbackNote || '').trim(),
          sets: doneSets.map((s) => {
            if (type === 'time') {
              return { type: s.type || 'N', seconds: parseTimeToSeconds(s.seconds), completed: true, isPR: Boolean(s.isPR) };
            }
            return {
              type: s.type || 'N',
              weight: parseWeight(s.weight),
              reps: parseReps(s.reps),
              completed: true,
              isPR: Boolean(s.isPR)
            };
          })
        };
      })
      .filter((ex) => ex.sets.length > 0);

    if (cleanedExercises.length === 0) {
      alert('Conclua pelo menos uma série (✓) antes de salvar, ou toque em "Cancelar e Descartar".');
      return;
    }

    const rawCustomDur = (document.getElementById('active-custom-duration-input')?.value || wk.customDuration || '').trim();
    const customDurSec = rawCustomDur ? parseTimeToSeconds(rawCustomDur) : 0;
    const liveDurSec = Math.max(1, Math.floor((Date.now() - wk.startedAt) / 1000));
    const durationSeconds = customDurSec > 0 ? customDurSec : liveDurSec;

    const rawFinishTime = (document.getElementById('active-finish-time-input')?.value || wk.customFinishTime || '').trim();
    let ts;
    if (rawFinishTime) {
      ts = buildWorkoutTimestamps(toLocalDateKey(new Date()), rawFinishTime, durationSeconds);
    } else {
      const finishedIso = new Date().toISOString();
      const startedIso = customDurSec > 0
        ? new Date(Date.now() - durationSeconds * 1000).toISOString()
        : new Date(wk.startedAt).toISOString();
      ts = {
        dateKey: toLocalDateKey(finishedIso),
        startedAt: startedIso,
        finishedAt: finishedIso,
        durationSeconds
      };
    }

    const finishedRecord = {
      id: wk.id,
      routineId: wk.routineId,
      routineName: wk.routineName,
      environment: wk.environment || 'casa',
      dateKey: ts.dateKey,
      startedAt: ts.startedAt,
      finishedAt: ts.finishedAt,
      durationSeconds: ts.durationSeconds,
      updatedAt: Date.now(),
      totalVolume: Math.round(totalVolume),
      totalSets,
      prsCount: 0,
      trainedTogether: Boolean(wk.trainedTogether),
      scheduledOnTime: Boolean(wk.scheduledOnTime),
      exercises: cleanedExercises
    };

    const prof = getActiveProfile();
    prof.workoutHistory.unshift(finishedRecord);
    recalculateAllProfilePRs(prof);

    activeWorkout = null;
    saveActiveWorkoutLocal();
    stopRestTimer();
    persistProfileChanges();

    const customDurEl = document.getElementById('active-custom-duration-input');
    const finishTimeEl = document.getElementById('active-finish-time-input');
    if (customDurEl) customDurEl.value = '';
    if (finishTimeEl) finishTimeEl.value = '';

    document.getElementById('active-workout-overlay').classList.remove('open');
    updateActiveWorkoutIndicators();
    renderDashboard();
    renderFrequencyCalendar();
    renderWorkoutHistoryList();
    renderExerciseProgress();
    renderWeeklyReportCard();
    renderCompetitionTab();
    showWorkoutSummaryModal(finishedRecord);
  }

  function discardActiveWorkout() {
    if (!confirm('Cancelar e descartar o treino em andamento?')) return;
    stopHoldStopwatch(false);
    activeWorkout = null;
    saveActiveWorkoutLocal();
    stopRestTimer();
    document.getElementById('active-workout-overlay').classList.remove('open');
    updateActiveWorkoutIndicators();
    renderDashboard();
    showToast('Treino descartado', '🗑️');
  }

  function showWorkoutSummaryModal(record) {
    const body = document.getElementById('modal-workout-summary-body');
    const exLines = record.exercises
      .map((ex) => {
        const info = getExerciseById(ex.exerciseId);
        const type = getExerciseTrackingType(info);
        let bestTxt = '';
        if (type === 'time') {
          const best = Math.max(...ex.sets.map((s) => parseTimeToSeconds(s.seconds)));
          bestTxt = `Melhor: ${best}s`;
        } else if (type === 'reps') {
          const best = Math.max(...ex.sets.map((s) => parseReps(s.reps)));
          bestTxt = `Melhor: ${best} reps`;
        } else {
          const bestSet = ex.sets.reduce((b, c) => (parseWeight(c.weight) >= parseWeight(b.weight) ? c : b), ex.sets[0]);
          bestTxt = `Melhor: ${formatNumber(bestSet.weight)}kg × ${bestSet.reps}`;
        }
        return `
          <div class="routine-ex-item" style="padding: 4px 0;">
            <span><strong>${ex.sets.length}×</strong> ${escapeHtml(info.name)} ${ex.feedback ? escapeHtml(feedbackBadgeText(ex.feedback)) : ''}</span>
            <span class="ex-sets-badge">${escapeHtml(bestTxt)}</span>
          </div>
        `;
      })
      .join('');

    body.innerHTML = `
      <div style="text-align: center; margin-bottom: 14px;">
        <h2 style="font-size: 1.15rem; color: var(--accent);">${escapeHtml(record.routineName)}</h2>
        <p style="font-size: 0.78rem; color: var(--text-secondary);">${escapeHtml(formatFullDate(record.finishedAt))}</p>
        ${record.trainedTogether ? `<span class="badge badge-cali" style="margin-top:6px;">🤝 Treino Juntos registrado!</span>` : ''}
      </div>
      <div class="stats-strip" style="margin-bottom: 14px;">
        <div class="stat-box"><span class="stat-value">${formatDuration(record.durationSeconds)}</span><span class="stat-label">Duração</span></div>
        <div class="stat-box"><span class="stat-value">${record.totalSets}</span><span class="stat-label">Séries Feitas</span></div>
        <div class="stat-box"><span class="stat-value">${record.totalVolume} kg</span><span class="stat-label">Volume Carga</span></div>
      </div>
      ${record.prsCount > 0 ? `<div style="background: var(--amber-soft); border: 1px solid rgba(245,158,11,0.4); color: #fcd34d; padding: 9px 12px; border-radius: 10px; font-weight: 700; font-size: 0.84rem; margin-bottom: 12px; text-align: center;">🏆 ${record.prsCount} novo(s) recorde(s) pessoal(is)!</div>` : ''}
      <div class="routine-exercises-preview">${exLines}</div>
    `;
    openModal('modal-workout-summary');
  }

  // ============================================================================
  // CRONÔMETRO DE DESCANSO (WEBAUDIO + VIBRAÇÃO + TIMESTAMP)
  // ============================================================================

  function startRestTimer(seconds, exerciseName = 'Próxima série') {
    const dur = Math.max(5, parseInt(seconds, 10) || 90);
    restTimerState = {
      active: true,
      endTime: Date.now() + dur * 1000,
      totalSeconds: dur,
      exerciseName,
      alerted: false
    };

    const bar = document.getElementById('rest-timer-bar');
    bar.classList.add('active');
    bar.classList.remove('finished');
    document.getElementById('rest-status-title').textContent = 'Descansando';
    document.getElementById('rest-exercise-label').textContent = exerciseName;

    if (restIntervalId) clearInterval(restIntervalId);
    tickRestTimer();
    restIntervalId = setInterval(tickRestTimer, 250);
  }

  function tickRestTimer() {
    if (!restTimerState.active) return;
    const remainingMs = restTimerState.endTime - Date.now();
    const remainingSec = Math.ceil(remainingMs / 1000);
    const fill = document.getElementById('rest-progress-fill');
    const text = document.getElementById('rest-countdown-text');
    const bar = document.getElementById('rest-timer-bar');

    if (remainingSec <= 0) {
      text.textContent = '00:00';
      fill.style.width = '0%';
      bar.classList.add('finished');
      document.getElementById('rest-status-title').textContent = '🔥 Descanso Finalizado!';
      if (!restTimerState.alerted) {
        restTimerState.alerted = true;
        if (getActiveProfile().settings.soundRest) playTimerFinishAlert();
      }
      return;
    }

    text.textContent = formatDuration(remainingSec);
    const pct = Math.max(0, Math.min(100, (remainingMs / (restTimerState.totalSeconds * 1000)) * 100));
    fill.style.width = `${pct}%`;
  }

  function adjustRestTimer(deltaSeconds) {
    if (!restTimerState.active) return;
    const baseTime = Math.max(Date.now(), restTimerState.endTime);
    restTimerState.endTime = baseTime + deltaSeconds * 1000;
    restTimerState.totalSeconds = Math.max(15, restTimerState.totalSeconds + deltaSeconds);
    restTimerState.alerted = false;
    document.getElementById('rest-timer-bar').classList.remove('finished');
    document.getElementById('rest-status-title').textContent = 'Descansando';
    tickRestTimer();
  }

  function stopRestTimer() {
    restTimerState.active = false;
    if (restIntervalId) clearInterval(restIntervalId);
    document.getElementById('rest-timer-bar').classList.remove('active', 'finished');
  }

  function playTimerFinishAlert() {
    if (navigator.vibrate) {
      try { navigator.vibrate([220, 100, 220, 100, 350]); } catch (_) {}
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
      if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume();
      const ctx = sharedAudioCtx;
      [587.33, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.16);
        gain.gain.setValueAtTime(0.28, ctx.currentTime + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.16);
        osc.stop(ctx.currentTime + idx * 0.16 + 0.3);
      });
    } catch (_) {}
  }

  function testTimerAlert() {
    unlockAudioContextOnGesture();
    playTimerFinishAlert();
    showToast('Alerta sonoro e vibração testados!', '🔔');
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && restTimerState.active) tickRestTimer();
  });

  // ============================================================================
  // ABA 2: COMPETIÇÃO (PLACAR AO VIVO, BREAKDOWN, PRÊMIOS, FECHAR MÊS, REGRAS)
  // ============================================================================

  function getActiveCompetitionMonthKey() {
    if (!compViewMonthKey) {
      compViewMonthKey = coupleData.shared.competition.currentMonth?.monthKey || toLocalDateKey(new Date()).slice(0, 7);
    }
    return compViewMonthKey;
  }

  function getActiveCompetitionCycleRange() {
    const cm = coupleData.shared.competition.currentMonth || {};
    const monthKey = getActiveCompetitionMonthKey();
    const monthBounds = getMonthBoundsLocal(monthKey);
    const isCurrentCycle = !cm.monthKey || monthKey === cm.monthKey;
    const startDate = isCurrentCycle && cm.startDate ? cm.startDate : monthBounds.startDate;
    const endDate = isCurrentCycle && cm.endDate ? cm.endDate : monthBounds.endDate;
    return { monthKey, startDate, endDate, isCurrentCycle };
  }

  function changeCompetitionMonth(delta) {
    const cur = getActiveCompetitionMonthKey();
    const [y, m] = cur.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1, 12, 0, 0);
    compViewMonthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    renderCompetitionTab();
  }

  function saveCompetitionDates() {
    const startInput = document.getElementById('comp-start-date');
    const endInput = document.getElementById('comp-end-date');
    const startDate = (startInput?.value || '').trim();
    const endDate = (endInput?.value || '').trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      alert('Informe datas válidas de início e fim do ciclo.');
      return;
    }
    if (startDate > endDate) {
      alert('A data de início não pode ser posterior à data de fim.');
      return;
    }

    const cm = coupleData.shared.competition.currentMonth;
    cm.startDate = startDate;
    cm.endDate = endDate;
    cm.monthKey = startDate.slice(0, 7);
    compViewMonthKey = cm.monthKey;

    persistSharedChanges(true);
    renderCompetitionTab();
    renderDashboard();
    showToast(`Ciclo salvo: ${formatShortDate(startDate)} a ${formatShortDate(endDate)}`, '🗓️');
  }

  function renderCompetitionTab() {
    const { monthKey, startDate, endDate } = getActiveCompetitionCycleRange();
    const score = window.CompetitionEngine.calculateCycleScore(coupleData, startDate, endDate);

    const monthLabel = document.getElementById('comp-month-label');
    if (monthLabel) {
      monthLabel.textContent = `${formatShortDate(score.startDate)} · ${formatShortDate(score.endDate)}`;
    }

    const startInput = document.getElementById('comp-start-date');
    const endInput = document.getElementById('comp-end-date');
    if (startInput) startInput.value = score.startDate;
    if (endInput) endInput.value = score.endDate;

    const cycleRangeLabel = document.getElementById('comp-cycle-range-label');
    if (cycleRangeLabel) {
      cycleRangeLabel.textContent = `Período ativo: ${formatShortDate(score.startDate)} até ${formatShortDate(score.endDate)} (${score.weeks.length} sem.)`;
    }

    const pedro = coupleData.profiles.pedro;
    const gabi = coupleData.profiles.gabi;

    // Hero
    const heroEl = document.getElementById('comp-scoreboard-hero');
    if (heroEl) {
      const leaderMsg = score.leader === 'tie'
        ? '🤝 Empate técnico até agora!'
        : `👑 ${score.leader === 'pedro' ? pedro.name : gabi.name} lidera por +${score.diff} pts!`;

      heroEl.innerHTML = `
        <div style="text-align:center;font-size:0.75rem;font-weight:700;color:var(--text-secondary);margin-bottom:8px;">
          🗓️ Ciclo ativo: ${escapeHtml(formatShortDate(score.startDate))} até ${escapeHtml(formatShortDate(score.endDate))}
        </div>
        <div class="comp-vs-grid">
          <div class="comp-player-box ${score.leader === 'pedro' ? 'leader' : ''}">
            <div style="display:flex;justify-content:center;margin-bottom:4px;">${renderAvatarHtml(pedro, 'avatar-circle-md')}</div>
            <div style="font-weight:800;font-size:0.86rem;">${escapeHtml(pedro.name)}</div>
            <div class="comp-player-score" style="color:var(--blue);">${score.pedro.total}</div>
            <div style="font-size:0.7rem;color:var(--text-secondary);">${score.pedro.sessionsCount} sessões • ${score.pedro.daysCount} dias</div>
          </div>
          <div class="comp-vs-badge">VS</div>
          <div class="comp-player-box ${score.leader === 'gabi' ? 'leader' : ''}">
            <div style="display:flex;justify-content:center;margin-bottom:4px;">${renderAvatarHtml(gabi, 'avatar-circle-md')}</div>
            <div style="font-weight:800;font-size:0.86rem;">${escapeHtml(gabi.name)}</div>
            <div class="comp-player-score" style="color:var(--pink);">${score.gabi.total}</div>
            <div style="font-size:0.7rem;color:var(--text-secondary);">${score.gabi.sessionsCount} sessões • ${score.gabi.daysCount} dias</div>
          </div>
        </div>
        <div style="text-align:center;font-size:0.82rem;font-weight:800;color:var(--amber);margin-top:10px;">${escapeHtml(leaderMsg)}</div>
      `;
    }

    // Breakdown Bars
    const barsEl = document.getElementById('comp-breakdown-bars');
    if (barsEl) {
      const rows = [
        { key: 'discipline', label: '📅 Disciplina (% meta semanal)' },
        { key: 'evolution', label: '📈 Evolução % (vs baseline)' },
        { key: 'together', label: '🤝 Treino Juntos' },
        { key: 'bodyLog', label: '⚖️ Registro Corporal' },
        { key: 'scheduleTime', label: '⏰ Horário Combinado' }
      ];
      barsEl.innerHTML = rows
        .map((r) => {
          const pVal = score.pedro.breakdown[r.key] || 0;
          const gVal = score.gabi.breakdown[r.key] || 0;
          const maxVal = Math.max(1, pVal, gVal);
          const pPct = Math.round((pVal / maxVal) * 100);
          const gPct = Math.round((gVal / maxVal) * 100);
          return `
            <div class="comp-breakdown-row">
              <div class="comp-breakdown-top">
                <span>${r.label}</span>
                <span><strong style="color:var(--blue);">${pVal}</strong> × <strong style="color:var(--pink);">${gVal}</strong></span>
              </div>
              <div class="comp-dual-bars">
                <div class="comp-bar-track"><div class="comp-bar-fill pedro" style="width:${pPct}%;"></div></div>
                <div class="comp-bar-track"><div class="comp-bar-fill gabi" style="width:${gPct}%;"></div></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Weekly Breakdown
    const wkEl = document.getElementById('comp-weekly-breakdown');
    if (wkEl) {
      wkEl.innerHTML = (score.weeks || [])
        .map((wk, idx) => {
          const pWk = score.pedro.weeklyScores[idx];
          const gWk = score.gabi.weeklyScores[idx];
          const wkStartLabel = formatShortDate(wk.effectiveStart || wk.weekStart);
          const wkEndLabel = formatShortDate(wk.effectiveEnd || wk.weekEnd);
          return `
            <div class="comp-week-row">
              <div>
                <strong>Sem ${idx + 1}</strong>
                <span style="color:var(--text-muted);font-size:0.72rem;margin-left:4px;">${wkStartLabel} a ${wkEndLabel}</span>
              </div>
              <div>
                <span style="color:var(--blue);font-weight:800;">${pWk?.total ?? 0}</span>
                <span style="color:var(--text-muted);margin:0 4px;">×</span>
                <span style="color:var(--pink);font-weight:800;">${gWk?.total ?? 0}</span>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Rewards
    const rewards = coupleData.shared.competition.currentMonth?.rewards || {};
    const rewPedro = document.getElementById('reward-pedro-input');
    const rewGabi = document.getElementById('reward-gabi-input');
    if (rewPedro) rewPedro.value = rewards.pedro || '';
    if (rewGabi) rewGabi.value = rewards.gabi || '';

    // Champions history
    const histEl = document.getElementById('comp-champions-history');
    if (histEl) {
      const hist = coupleData.shared.competition.currentMonth?.history || [];
      if (hist.length === 0) {
        histEl.innerHTML = `<div style="font-size:0.78rem;color:var(--text-muted);text-align:center;">Nenhum mês fechado ainda.</div>`;
      } else {
        histEl.innerHTML = hist
          .map((item) => {
            const winName = item.winner === 'tie' ? 'Empate' : item.winner === 'pedro' ? `🦅 ${pedro.name}` : `🌸 ${gabi.name}`;
            const periodLabel = item.startDate && item.endDate
              ? `${formatShortDate(item.startDate)} a ${formatShortDate(item.endDate)}`
              : item.monthKey;
            return `
              <div class="comp-week-row">
                <div>
                  <strong>${escapeHtml(periodLabel)} · ${escapeHtml(winName)}</strong>
                  ${item.rewardClaimed ? `<div style="font-size:0.72rem;color:var(--accent);">🎁 ${escapeHtml(item.rewardClaimed)}</div>` : ''}
                </div>
                <div style="font-size:0.78rem;font-weight:700;">${item.pedroScore} × ${item.gabiScore}</div>
              </div>
            `;
          })
          .join('');
      }
    }

    // Rules panel
    renderCompetitionRulesPanel();
  }

  function renderCompetitionRulesPanel() {
    const panel = document.getElementById('comp-rules-panel');
    if (!panel) return;
    const rules = coupleData.shared.competition.rules || {};

    const ruleDefs = [
      { toggle: 'disciplineEnabled', weight: 'disciplineWeight', label: 'Disciplina Semanal', sub: 'Pontos proporcionais à meta semanal' },
      { toggle: 'evolutionEnabled', weight: 'evolutionWeight', label: 'Evolução % vs Baseline', sub: 'Progressão média de reps/carga/tempo' },
      { toggle: 'togetherBonusEnabled', weight: 'togetherBonusPoints', label: 'Bônus Treino Juntos', sub: 'Pontos extras ao treinar presencial/call' },
      { toggle: 'bodyLogBonusEnabled', weight: 'bodyLogBonusPoints', label: 'Bônus Registro Corporal', sub: 'Pesar ou registrar avaliação na semana' },
      { toggle: 'scheduleTimeEnabled', weight: 'scheduleTimePoints', label: 'Bônus Horário Combinado', sub: 'Treinar no horário planejado' }
    ];

    panel.innerHTML = ruleDefs
      .map((r) => `
        <div class="setting-row">
          <div style="flex:1;">
            <div class="setting-row-label">${r.label}</div>
            <div class="setting-row-sub">${r.sub}</div>
          </div>
          <input
            type="number"
            min="0"
            max="200"
            id="rule-num-${r.weight}"
            class="form-input"
            style="width:68px;min-height:36px;padding:4px 6px;text-align:center;"
            value="${Number(rules[r.weight] ?? 0)}"
          />
          <label class="toggle-switch">
            <input type="checkbox" id="rule-chk-${r.toggle}" ${rules[r.toggle] ? 'checked' : ''} />
            <span class="toggle-slider"></span>
          </label>
        </div>
      `)
      .join('') + `
        <div class="setting-row">
          <div style="flex:1;">
            <div class="setting-row-label">Alvo de Evolução (%)</div>
            <div class="setting-row-sub">Percentual para pontuar 100% no quesito Evolução</div>
          </div>
          <input
            type="number"
            min="1"
            max="100"
            id="rule-num-evolutionTargetPct"
            class="form-input"
            style="width:68px;min-height:36px;padding:4px 6px;text-align:center;"
            value="${Number(rules.evolutionTargetPct ?? 20)}"
          />
        </div>
      `;
  }

  function saveCompetitionRules() {
    const rules = coupleData.shared.competition.rules;
    [
      ['disciplineEnabled', 'disciplineWeight'],
      ['evolutionEnabled', 'evolutionWeight'],
      ['togetherBonusEnabled', 'togetherBonusPoints'],
      ['bodyLogBonusEnabled', 'bodyLogBonusPoints'],
      ['scheduleTimeEnabled', 'scheduleTimePoints']
    ].forEach(([chkId, numId]) => {
      const chk = document.getElementById(`rule-chk-${chkId}`);
      const num = document.getElementById(`rule-num-${numId}`);
      if (chk) rules[chkId] = chk.checked;
      if (num) rules[numId] = Math.max(0, Number(num.value) || 0);
    });
    const evoTarget = document.getElementById('rule-num-evolutionTargetPct');
    if (evoTarget) rules.evolutionTargetPct = Math.max(1, Number(evoTarget.value) || 20);

    persistSharedChanges();
    renderCompetitionTab();
    renderDashboard();
    showToast('Regras da competição atualizadas!', '⚖️');
  }

  function saveCompetitionRewards() {
    const pRew = (document.getElementById('reward-pedro-input')?.value || '').trim();
    const gRew = (document.getElementById('reward-gabi-input')?.value || '').trim();
    coupleData.shared.competition.currentMonth.rewards = { pedro: pRew, gabi: gRew };
    persistSharedChanges();
    showToast('Prêmios do mês salvos!', '🎁');
  }

  function closeCompetitionMonth() {
    const { monthKey, startDate, endDate } = getActiveCompetitionCycleRange();
    const score = window.CompetitionEngine.calculateCycleScore(coupleData, startDate, endDate);
    const pedroName = coupleData.profiles.pedro.name;
    const gabiName = coupleData.profiles.gabi.name;
    const winnerLabel = score.leader === 'tie' ? 'Empate' : score.leader === 'pedro' ? pedroName : gabiName;
    const rangeLabel = `${formatShortDate(score.startDate)} a ${formatShortDate(score.endDate)}`;

    if (!confirm(`Fechar o ciclo ${rangeLabel} (${pedroName} ${score.pedro.total} × ${score.gabi.total} ${gabiName}, Campeão: ${winnerLabel})?`)) {
      return;
    }

    const rewards = coupleData.shared.competition.currentMonth.rewards || {};
    const rewardClaimed = score.leader === 'pedro' ? rewards.pedro : score.leader === 'gabi' ? rewards.gabi : 'Empate: ambos escolhem!';

    const entry = {
      id: 'cmp_' + Date.now(),
      monthKey,
      startDate: score.startDate,
      endDate: score.endDate,
      closedAt: new Date().toISOString(),
      winner: score.leader,
      pedroScore: score.pedro.total,
      gabiScore: score.gabi.total,
      diff: score.diff,
      rewardClaimed: rewardClaimed || ''
    };

    const history = coupleData.shared.competition.currentMonth.history || [];
    const existingIdx = history.findIndex((h) => h.startDate === score.startDate && h.endDate === score.endDate || (!h.startDate && h.monthKey === monthKey));
    if (existingIdx >= 0) history[existingIdx] = entry;
    else history.unshift(entry);

    coupleData.shared.competition.currentMonth.history = history;
    persistSharedChanges();
    renderCompetitionTab();
    showToast(`Ciclo ${rangeLabel} fechado! Campeão: ${winnerLabel}`, '🏅');
  }

  function formatExplainerMetricMode(mode) {
    if (mode === 'time') return 'tempo (s)';
    if (mode === 'volume') return 'carga×reps';
    return 'reps';
  }

  function renderExplainerPlayerBlock(playerWeek, playerMeta, rules) {
    const bd = playerWeek?.breakdown || {};
    const disc = playerWeek?.discipline || {};
    const evoPct = Number(playerWeek?.evolutionPct) || 0;
    const exList = Array.isArray(playerWeek?.exerciseProgress) ? playerWeek.exerciseProgress : [];
    const discUnit = disc.mode === 'days' ? 'dias' : 'sessões';

    const exHtml = exList.length > 0
      ? exList.map((ex) => {
          const delta = Number(ex.deltaPct) || 0;
          const deltaClass = delta > 0 ? 'points-delta-pos' : delta < 0 ? 'points-delta-neg' : 'points-delta-flat';
          const deltaPrefix = delta > 0 ? '+' : '';
          const hint = delta > 0 ? 'subiu média' : delta < 0 ? 'puxou p/ baixo' : 'estável';
          return `
            <div class="points-ex-row">
              <div style="min-width:0;flex:1;">
                <div class="points-ex-name">${escapeHtml(ex.exerciseName || ex.exerciseId)}</div>
                <div class="points-ex-meta">${escapeHtml(formatExplainerMetricMode(ex.mode))}: ${escapeHtml(String(ex.baselineAvg))} → ${escapeHtml(String(ex.weekAvg))}</div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <div class="${deltaClass}">${deltaPrefix}${delta}%</div>
                <div style="font-size:0.68rem;color:var(--gs-muted);">${escapeHtml(hint)}</div>
              </div>
            </div>
          `;
        }).join('')
      : `<div style="font-size:0.74rem;color:var(--gs-muted);">Sem exercícios com baseline ou sessão anterior nesta semana.</div>`;

    return `
      <div class="points-player-block">
        <div class="points-player-head">
          <span>${renderAvatarHtml(playerMeta, 'avatar-circle-xs')} <span>${escapeHtml(playerMeta.name || '')}</span></span>
          <span style="color:${escapeHtml(playerMeta.color || 'var(--accent)')};">${playerWeek?.total ?? 0} pts</span>
        </div>
        <div class="points-metrics-row">
          <span>📅 Disciplina: <strong>${disc.achieved ?? 0}/${disc.target ?? 1} ${discUnit}</strong> (${bd.discipline ?? 0} pts)</span>
          <span>📈 Evolução: <strong>${evoPct > 0 ? '+' : ''}${evoPct}%</strong> (${bd.evolution ?? 0} pts)</span>
          <span>🤝 Juntos: <strong>${playerWeek?.togetherCount ?? 0}×</strong> (${bd.together ?? 0} pts)</span>
          <span>⚖️ Corporal: <strong>${playerWeek?.hasBodyLogInWeek ? 'Sim ✓' : 'Não'}</strong> (${bd.bodyLog ?? 0} pts)</span>
          ${rules?.scheduleTimeEnabled ? `<span>⏰ Horário: <strong>${playerWeek?.onTimeCount ?? 0}×</strong> (${bd.scheduleTime ?? 0} pts)</span>` : ''}
        </div>
        <div class="points-ex-list">${exHtml}</div>
      </div>
    `;
  }

  function openPointsExplainerModal() {
    const bodyEl = document.getElementById('modal-points-explainer-body');
    const titleEl = document.getElementById('points-explainer-title');
    if (!bodyEl || !window.CompetitionEngine?.explainCycleScore) return;

    const { startDate, endDate } = getActiveCompetitionCycleRange();
    const combinedCatalog = [
      ...(coupleData.profiles.pedro?.customExercises || []),
      ...(coupleData.profiles.gabi?.customExercises || []),
      ...(window.DEFAULT_EXERCISES || [])
    ];
    const info = window.CompetitionEngine.explainCycleScore(coupleData, combinedCatalog, startDate, endDate);
    const rules = info.rules || {};

    if (titleEl) {
      titleEl.textContent = `📊 Entender Pontos (${formatShortDate(info.startDate)} a ${formatShortDate(info.endDate)})`;
    }

    const weeksCount = (info.weeks || []).length;
    const ruleChips = [
      rules.disciplineEnabled ? `📅 Disciplina: ${rules.disciplineWeight} pts/sem` : null,
      rules.evolutionEnabled ? `📈 Evolução: ${rules.evolutionWeight} pts/sem (alvo +${rules.evolutionTargetPct}%)` : null,
      rules.togetherBonusEnabled ? `🤝 Juntos: ${rules.togetherBonusPoints} pts/sem` : null,
      rules.bodyLogBonusEnabled ? `⚖️ Corporal: ${rules.bodyLogBonusPoints} pts/sem` : null,
      rules.scheduleTimeEnabled ? `⏰ Horário: ${rules.scheduleTimePoints} pts/sem` : null
    ].filter(Boolean);

    const weeksHtml = (info.weeks || []).map((wk, idx) => {
      const pWk = info.pedro?.weeklyBreakdown?.[idx] || {};
      const gWk = info.gabi?.weeklyBreakdown?.[idx] || {};
      const startLbl = formatShortDate(wk.effectiveStart || wk.weekStart);
      const endLbl = formatShortDate(wk.effectiveEnd || wk.weekEnd);
      return `
        <div class="points-week-card">
          <div class="points-week-header">
            <div>
              <strong>Semana ${idx + 1}</strong>
              <span style="font-size:0.75rem;color:var(--gs-muted);margin-left:6px;">${escapeHtml(startLbl)} a ${escapeHtml(endLbl)}</span>
            </div>
            <div style="font-size:0.84rem;font-weight:800;">
              <span style="color:var(--blue);">${pWk.total ?? 0}</span>
              <span style="color:var(--gs-muted);margin:0 4px;">×</span>
              <span style="color:var(--pink);">${gWk.total ?? 0}</span>
            </div>
          </div>
          <div class="points-player-grid">
            ${renderExplainerPlayerBlock(pWk, { name: info.pedro.name, avatar: info.pedro.avatar, avatarImage: coupleData.profiles.pedro?.avatarImage, color: 'var(--blue)' }, rules)}
            ${renderExplainerPlayerBlock(gWk, { name: info.gabi.name, avatar: info.gabi.avatar, avatarImage: coupleData.profiles.gabi?.avatarImage, color: 'var(--pink)' }, rules)}
          </div>
        </div>
      `;
    }).join('');

    bodyEl.innerHTML = `
      <div class="points-rules-summary">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <strong>Placar do Ciclo (${weeksCount} sem.)</strong>
          <span style="display:inline-flex;align-items:center;gap:4px;">
            ${renderAvatarHtml(coupleData.profiles.pedro, 'avatar-circle-xs')} <strong style="color:var(--blue);">${info.pedro.total}</strong> ×
            <strong style="color:var(--pink);">${info.gabi.total}</strong> ${renderAvatarHtml(coupleData.profiles.gabi, 'avatar-circle-xs')}
          </span>
        </div>
        <div class="points-rules-chips">
          ${ruleChips.map((c) => `<span class="badge">${escapeHtml(c)}</span>`).join('')}
        </div>
        <div style="margin-top:6px;font-size:0.74rem;color:var(--gs-muted);">
          A evolução compara a média das séries válidas da semana (sem aquecimento A) com o baseline ou sessão anterior.
        </div>
      </div>
      ${weeksHtml || '<div class="empty-state"><h4>Sem semanas neste ciclo</h4></div>'}
    `;

    openModal('modal-points-explainer');
  }

  // ============================================================================
  // ABA 3: EVOLUÇÃO · SUB-ABA A (CARGAS / REPS / TEMPO & PRs + GRÁFICO SVG)
  // ============================================================================

  function populateProgressExerciseSelect() {
    const select = document.getElementById('progress-exercise-select');
    if (!select) return;
    const currentVal = select.value;
    const allEx = getAllExercises();
    const counts = {};

    (getActiveProfile().workoutHistory || []).forEach((wk) => {
      (wk.exercises || []).forEach((e) => {
        if (e.sets && e.sets.some((s) => s.completed !== false)) {
          counts[e.exerciseId] = (counts[e.exerciseId] || 0) + 1;
        }
      });
    });

    const sorted = [...allEx].sort((a, b) => {
      const ca = counts[a.id] || 0;
      const cb = counts[b.id] || 0;
      if (cb !== ca) return cb - ca;
      return a.name.localeCompare(b.name, 'pt-BR');
    });

    select.innerHTML = sorted
      .map((ex) => {
        const c = counts[ex.id] || 0;
        const suffix = c > 0 ? ` (${c} ${c === 1 ? 'treino' : 'treinos'})` : '';
        return `<option value="${escapeHtml(ex.id)}">${escapeHtml(ex.name)}${suffix}</option>`;
      })
      .join('');

    if (currentVal && sorted.some((e) => e.id === currentVal)) select.value = currentVal;
  }

  function setChartMetric(metric) {
    currentChartMetric = metric;
    renderExerciseProgress();
  }

  function renderExerciseProgress() {
    const select = document.getElementById('progress-exercise-select');
    if (!select || !select.value) return;
    const exerciseId = select.value;
    const pr = getExercisePRs(exerciseId);
    const type = pr.trackingType;

    const prGrid = document.getElementById('pr-cards-grid');
    const pillsEl = document.getElementById('progress-metric-pills');

    if (type === 'time') {
      if (!['maxSeconds', 'totalSeconds'].includes(currentChartMetric)) currentChartMetric = 'maxSeconds';
      if (prGrid) {
        prGrid.innerHTML = `
          <div class="pr-card"><div class="pr-card-label">⏱️ Maior Tempo</div><div class="pr-card-value">${pr.maxSeconds > 0 ? pr.maxSeconds + 's' : '-'}</div><div class="pr-card-sub">${pr.maxSecondsDate ? formatShortDate(pr.maxSecondsDate) : 'Sem registros'}</div></div>
          <div class="pr-card"><div class="pr-card-label">📊 Média / Série</div><div class="pr-card-value">${pr.avgSecondsPerSet > 0 ? pr.avgSecondsPerSet + 's' : '-'}</div><div class="pr-card-sub">Histórico geral</div></div>
          <div class="pr-card"><div class="pr-card-label">📦 Máx Tempo Sessão</div><div class="pr-card-value">${pr.maxSessionSeconds > 0 ? pr.maxSessionSeconds + 's' : '-'}</div><div class="pr-card-sub">${pr.maxSessionSecondsDate ? formatShortDate(pr.maxSessionSecondsDate) : 'Soma das séries'}</div></div>
          <div class="pr-card"><div class="pr-card-label">🔁 Sessões</div><div class="pr-card-value">${pr.sessions.length}</div><div class="pr-card-sub">Isometria</div></div>
        `;
      }
      if (pillsEl) {
        pillsEl.innerHTML = `
          <button type="button" class="metric-pill ${currentChartMetric === 'maxSeconds' ? 'active' : ''}" aria-pressed="${currentChartMetric === 'maxSeconds' ? 'true' : 'false'}" onclick="setChartMetric('maxSeconds')">Pico (s)</button>
          <button type="button" class="metric-pill ${currentChartMetric === 'totalSeconds' ? 'active' : ''}" aria-pressed="${currentChartMetric === 'totalSeconds' ? 'true' : 'false'}" onclick="setChartMetric('totalSeconds')">Total (s)</button>
        `;
      }
    } else if (type === 'reps') {
      if (!['maxReps', 'totalReps'].includes(currentChartMetric)) currentChartMetric = 'maxReps';
      if (prGrid) {
        prGrid.innerHTML = `
          <div class="pr-card"><div class="pr-card-label">🏆 Máx Reps (Série)</div><div class="pr-card-value">${pr.maxReps > 0 ? pr.maxReps + ' reps' : '-'}</div><div class="pr-card-sub">${pr.maxRepsDate ? formatShortDate(pr.maxRepsDate) : 'Sem registros'}</div></div>
          <div class="pr-card"><div class="pr-card-label">📈 Média / Série</div><div class="pr-card-value">${pr.avgRepsPerSet > 0 ? pr.avgRepsPerSet + ' reps' : '-'}</div><div class="pr-card-sub">Consistência</div></div>
          <div class="pr-card"><div class="pr-card-label">📦 Máx Reps Sessão</div><div class="pr-card-value">${pr.maxSessionReps > 0 ? pr.maxSessionReps + ' reps' : '-'}</div><div class="pr-card-sub">${pr.maxSessionRepsDate ? formatShortDate(pr.maxSessionRepsDate) : 'Volume total'}</div></div>
          <div class="pr-card"><div class="pr-card-label">🎒 Maior Carga Extra</div><div class="pr-card-value">${pr.maxRepsExtraWeight > 0 ? formatNumber(pr.maxRepsExtraWeight) + ' kg' : 'Peso corpo'}</div><div class="pr-card-sub">${pr.sessions.length} sessões</div></div>
        `;
      }
      if (pillsEl) {
        pillsEl.innerHTML = `
          <button type="button" class="metric-pill ${currentChartMetric === 'maxReps' ? 'active' : ''}" aria-pressed="${currentChartMetric === 'maxReps' ? 'true' : 'false'}" onclick="setChartMetric('maxReps')">Máx Reps</button>
          <button type="button" class="metric-pill ${currentChartMetric === 'totalReps' ? 'active' : ''}" aria-pressed="${currentChartMetric === 'totalReps' ? 'true' : 'false'}" onclick="setChartMetric('totalReps')">Total Reps</button>
        `;
      }
    } else {
      if (!['weight', 'e1rm', 'volume'].includes(currentChartMetric)) currentChartMetric = 'weight';
      if (prGrid) {
        prGrid.innerHTML = `
          <div class="pr-card"><div class="pr-card-label">🏆 Maior Carga</div><div class="pr-card-value">${pr.maxWeight > 0 ? formatNumber(pr.maxWeight) + ' kg' : '-'}</div><div class="pr-card-sub">${pr.maxWeight > 0 ? pr.maxWeightReps + ' reps em ' + formatShortDate(pr.maxWeightDate) : 'Sem registros'}</div></div>
          <div class="pr-card"><div class="pr-card-label">🔥 Melhor Série</div><div class="pr-card-value">${pr.bestSetWeight > 0 ? formatNumber(pr.bestSetWeight) + 'kg × ' + pr.bestSetReps : '-'}</div><div class="pr-card-sub">${pr.bestSetWeight > 0 ? 'Em ' + formatShortDate(pr.maxE1RMDate) : 'Carga × Reps'}</div></div>
          <div class="pr-card"><div class="pr-card-label">💪 1RM Estimado</div><div class="pr-card-value">${pr.maxE1RM > 0 ? pr.maxE1RM.toFixed(1) + ' kg' : '-'}</div><div class="pr-card-sub">Fórmula de Epley</div></div>
          <div class="pr-card"><div class="pr-card-label">📦 Maior Volume</div><div class="pr-card-value">${pr.maxSessionVolume > 0 ? Math.round(pr.maxSessionVolume) + ' kg' : '-'}</div><div class="pr-card-sub">${pr.maxSessionVolume > 0 ? 'Em ' + formatShortDate(pr.maxSessionVolumeDate) : 'Em uma sessão'}</div></div>
        `;
      }
      if (pillsEl) {
        pillsEl.innerHTML = `
          <button type="button" class="metric-pill ${currentChartMetric === 'weight' ? 'active' : ''}" aria-pressed="${currentChartMetric === 'weight' ? 'true' : 'false'}" onclick="setChartMetric('weight')">Carga Máx</button>
          <button type="button" class="metric-pill ${currentChartMetric === 'e1rm' ? 'active' : ''}" aria-pressed="${currentChartMetric === 'e1rm' ? 'true' : 'false'}" onclick="setChartMetric('e1rm')">1RM Est.</button>
          <button type="button" class="metric-pill ${currentChartMetric === 'volume' ? 'active' : ''}" aria-pressed="${currentChartMetric === 'volume' ? 'true' : 'false'}" onclick="setChartMetric('volume')">Volume</button>
        `;
      }
    }

    renderSvgChart('evolution-chart-box', pr.sessions, currentChartMetric);

    const listEl = document.getElementById('exercise-sessions-list');
    if (!listEl) return;
    if (pr.sessions.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <h4>Sem histórico para este exercício</h4>
          <p>Conclua um treino com este exercício para acompanhar seu gráfico e PRs.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = [...pr.sessions]
      .reverse()
      .map((sess) => {
        const setsBadges = sess.sets
          .map((s, idx) => {
            let txt = '';
            if (type === 'time') txt = `${parseTimeToSeconds(s.seconds ?? s.reps)}s`;
            else if (type === 'reps') txt = `${s.reps} reps${parseWeight(s.weight) > 0 ? ` (+${formatNumber(s.weight)}kg)` : ''}`;
            else txt = `${formatNumber(s.weight)}kg × ${s.reps}`;
            return `<span class="badge ${s.isPR ? 'badge-pr' : ''}">${idx + 1}ª: <strong>${escapeHtml(txt)}</strong>${s.isPR ? ' 🏆' : ''}</span>`;
          })
          .join(' ');
        const summaryRight = type === 'time' ? `${sess.totalSeconds}s` : type === 'reps' ? `${sess.totalReps} reps` : `${Math.round(sess.volume)} kg`;
        return `
          <div class="catalog-item" style="flex-direction: column; align-items: flex-start;">
            <div style="display: flex; justify-content: space-between; width: 100%; font-size: 0.78rem;">
              <strong style="color: var(--accent);">${escapeHtml(formatFullDate(sess.date))}</strong>
              <span style="color: var(--text-secondary);">Total: ${escapeHtml(summaryRight)}</span>
            </div>
            <div class="catalog-badges" style="margin-top: 6px;">${setsBadges}</div>
          </div>
        `;
      })
      .join('');
  }

  function renderSvgChart(containerId, sessions, metric) {
    const box = document.getElementById(containerId);
    if (!box) return;

    if (!sessions || sessions.length === 0) {
      box.innerHTML = `
        <div style="height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-muted); font-size: 0.82rem; text-align: center; padding: 16px;">
          Registre dados para visualizar o gráfico de evolução.
        </div>
      `;
      return;
    }

    const recent = sessions.slice(-12);
    const values = recent.map((s) => {
      if (metric === 'e1rm') return Number((s.maxE1RM || 0).toFixed(1));
      if (metric === 'volume') return Math.round(s.volume || 0);
      if (metric === 'maxReps') return Number(s.maxReps || 0);
      if (metric === 'totalReps') return Number(s.totalReps || 0);
      if (metric === 'maxSeconds') return Number(s.maxSeconds || 0);
      if (metric === 'totalSeconds') return Number(s.totalSeconds || 0);
      return Number(s.maxWeight || 0);
    });

    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const paddingVal = maxVal === minVal ? Math.max(2, maxVal * 0.1) : (maxVal - minVal) * 0.22;
    const low = Math.max(0, minVal - paddingVal);
    const high = maxVal + paddingVal;

    const width = 440;
    const height = 200;
    const padLeft = 38;
    const padRight = 22;
    const padTop = 26;
    const padBottom = 32;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const points = recent.map((s, idx) => {
      const x = recent.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (recent.length - 1)) * plotW;
      const val = values[idx];
      const ratio = high === low ? 0.5 : (val - low) / (high - low);
      const y = padTop + plotH - ratio * plotH;
      const d = new Date(s.date);
      const labelDate = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      return { x, y, val, labelDate };
    });

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaPath = points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

    const gridLines = [0, 0.5, 1]
      .map((step) => {
        const y = padTop + plotH - step * plotH;
        const gVal = Math.round(low + step * (high - low));
        return `
          <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="#1e293b" stroke-dasharray="4 4" stroke-width="1" />
          <text x="${padLeft - 6}" y="${y + 4}" text-anchor="end" fill="#64748b" font-size="10" font-weight="600">${gVal}</text>
        `;
      })
      .join('');

    const circlesAndLabels = points
      .map((p) => `
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#10b981" stroke="#0b0f19" stroke-width="2" />
        <text x="${p.x.toFixed(1)}" y="${(p.y - 9).toFixed(1)}" text-anchor="middle" fill="#f8fafc" font-size="10" font-weight="800">${formatNumber(p.val)}</text>
        <text x="${p.x.toFixed(1)}" y="${height - 10}" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-weight="600">${p.labelDate}</text>
      `)
      .join('');

    box.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="100%" preserveAspectRatio="none">
        <defs>
          <linearGradient id="chartAreaGrad_${escapeHtml(containerId)}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10b981" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#10b981" stop-opacity="0.0" />
          </linearGradient>
        </defs>
        ${gridLines}
        ${areaPath ? `<path d="${areaPath}" fill="url(#chartAreaGrad_${escapeHtml(containerId)})" />` : ''}
        ${points.length > 1 ? `<path d="${linePath}" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />` : ''}
        ${circlesAndLabels}
      </svg>
    `;
  }

  // ============================================================================
  // ABA 3: SUB-ABA B (CALENDÁRIO MULTI-TREINOS + OVERRIDES + RESUMO IA + HISTÓRICO)
  // ============================================================================

  function changeCalendarMonth(delta) {
    calendarViewDate = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() + delta, 1);
    renderFrequencyCalendar();
  }

  function renderFrequencyCalendar() {
    const gridEl = document.getElementById('calendar-days-grid');
    const labelEl = document.getElementById('calendar-month-label');
    const summaryEl = document.getElementById('calendar-month-summary');
    if (!gridEl || !labelEl) return;

    const prof = getActiveProfile();
    const year = calendarViewDate.getFullYear();
    const month = calendarViewDate.getMonth();
    labelEl.textContent = calendarViewDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

    const firstDayWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const workoutsByDate = {};
    let totalSessionsMonth = 0;
    (prof.workoutHistory || []).forEach((wk) => {
      const dk = toLocalDateKey(wk.dateKey || wk.finishedAt || wk.startedAt);
      const [wy, wm] = dk.split('-').map(Number);
      if (wy === year && wm === month + 1) {
        if (!workoutsByDate[dk]) workoutsByDate[dk] = [];
        workoutsByDate[dk].push(wk);
        totalSessionsMonth++;
      }
    });

    const trainedDays = Object.keys(workoutsByDate).length;
    if (summaryEl) {
      summaryEl.textContent = `${totalSessionsMonth} sessões em ${trainedDays} dias`;
    }

    const todayKey = toLocalDateKey(new Date());
    const offDays = Array.isArray(prof.defaultOffDays) ? prof.defaultOffDays : [];
    const overrides = prof.calendarOverrides || {};

    let cellsHtml = '';
    for (let i = 0; i < firstDayWeek; i++) {
      cellsHtml += `<div class="cal-day empty"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dk = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const wks = workoutsByDate[dk] || [];
      const ov = overrides[dk];
      const weekday = new Date(year, month, day, 12, 0, 0).getDay();
      const isOffDefault = offDays.includes(weekday);
      const isToday = dk === todayKey;

      let ovClass = '';
      let ovBadge = '';
      if (ov && typeof ov === 'object') {
        if (ov.status === 'off') { ovClass = 'override-off'; ovBadge = `<span class="cal-day-tag" style="background:#475569;color:#f8fafc;">Folga</span>`; }
        else if (ov.status === 'missed') { ovClass = 'override-missed'; ovBadge = `<span class="cal-day-tag" style="background:#ef4444;color:#fff;">Falta</span>`; }
        else if (ov.status === 'rescheduled') { ovClass = 'override-rescheduled'; ovBadge = `<span class="cal-day-tag" style="background:#f59e0b;color:#1c1917;">Reag.</span>`; }
      }

      const tagsHtml = wks.slice(0, 2).map((wk) => {
        const rt = prof.routines.find((r) => r.id === wk.routineId);
        const tagText = rt?.tag ? rt.tag : (wk.routineName || 'Treino').slice(0, 6);
        const bgColor = rt?.color || '#10b981';
        return `<span class="cal-day-tag" style="background:${escapeHtml(bgColor)};color:#041f16;">${escapeHtml(tagText)}</span>`;
      }).join('') + (wks.length > 2 ? `<span class="cal-day-tag" style="background:#334155;color:#fff;">+${wks.length - 2}</span>` : '');

      cellsHtml += `
        <div
          class="cal-day ${wks.length > 0 ? 'trained' : ''} ${isOffDefault ? 'off-default' : ''} ${ovClass} ${isToday ? 'today' : ''}"
          onclick="openCalendarDayModal('${dk}')"
        >
          <span>${day}</span>
          <div class="cal-day-tags">${tagsHtml}${ovBadge}</div>
        </div>
      `;
    }
    gridEl.innerHTML = cellsHtml;
  }

  function openCalendarDayModal(dateKey) {
    selectedCalendarDateKey = dateKey;
    const prof = getActiveProfile();
    const matches = (prof.workoutHistory || []).filter((w) => toLocalDateKey(w.dateKey || w.finishedAt) === dateKey);
    const ov = prof.calendarOverrides?.[dateKey] || { status: '', note: '' };

    document.getElementById('modal-cal-day-title').textContent = `📅 ${formatShortDate(dateKey)} (${WEEKDAY_SHORT[new Date(dateKey + 'T12:00:00').getDay()]})`;

    const wksHtml = matches.length > 0
      ? matches.map((w) => `
          <div class="catalog-item" style="margin-bottom:8px;">
            <div>
              <div class="catalog-item-title">${escapeHtml(w.routineName)}</div>
              <div style="font-size:0.75rem;color:var(--text-secondary);">${w.totalSets} séries • ${formatDuration(w.durationSeconds)}${w.trainedTogether ? ' • 🤝 Juntos' : ''}</div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" onclick="closeModal('modal-calendar-day');openEditHistoryWorkoutModal('${escapeHtml(w.id)}')">✏️</button>
          </div>
        `).join('')
      : `<div style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:12px;">Nenhum treino registrado nesta data.</div>`;

    document.getElementById('modal-cal-day-body').innerHTML = `
      <button type="button" class="btn btn-sm btn-primary btn-block" style="margin-bottom:10px;" onclick="closeModal('modal-calendar-day');openManualWorkoutModal('${escapeHtml(dateKey)}')">
        + Registrar Treino Manual neste Dia
      </button>
      <div class="form-label">Treinos do Dia (${matches.length})</div>
      ${wksHtml}
      <div class="form-group" style="margin-top:12px;">
        <label class="form-label" for="cal-override-status">Status / Justificativa do Dia</label>
        <select id="cal-override-status" class="form-select">
          <option value="" ${!ov.status ? 'selected' : ''}>Padrão (sem marcação)</option>
          <option value="off" ${ov.status === 'off' ? 'selected' : ''}>🌴 Folga / Descanso</option>
          <option value="missed" ${ov.status === 'missed' ? 'selected' : ''}>❌ Falta / Não treinou</option>
          <option value="rescheduled" ${ov.status === 'rescheduled' ? 'selected' : ''}>🔄 Reagendado para outro dia</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="cal-override-note">Observação (opcional)</label>
        <input type="text" id="cal-override-note" class="form-input" value="${escapeHtml(ov.note || '')}" placeholder="Ex: Viagem, dor no ombro, trocado com quinta..." />
      </div>
    `;
    openModal('modal-calendar-day');
  }

  function saveCalendarDayOverride() {
    if (!selectedCalendarDateKey) return;
    const prof = getActiveProfile();
    const status = document.getElementById('cal-override-status')?.value || '';
    const note = (document.getElementById('cal-override-note')?.value || '').trim();

    if (!prof.calendarOverrides) prof.calendarOverrides = {};
    if (!status && !note) {
      delete prof.calendarOverrides[selectedCalendarDateKey];
    } else {
      prof.calendarOverrides[selectedCalendarDateKey] = { status: status || 'off', note };
    }

    persistProfileChanges();
    closeModal('modal-calendar-day');
    renderFrequencyCalendar();
    renderWeeklyReportCard();
    showToast('Status do dia atualizado!', '📅');
  }

  function getSelectedReportWeekRange() {
    const base = new Date();
    base.setDate(base.getDate() + reportWeekOffset * 7);
    return window.CompetitionEngine.getWeekRange(base);
  }

  function renderWeeklyReportCard() {
    const card = document.getElementById('weekly-ai-report-card');
    if (!card) return;
    const wk = getSelectedReportWeekRange();
    const report = window.CompetitionEngine.generateWeeklyReport(coupleData, getAllExercises(), wk.weekStart, wk.weekEnd);
    const pSum = report.jsonSummary.profiles.pedro;
    const gSum = report.jsonSummary.profiles.gabi;
    const fbCount = (pSum.feedbacks?.length || 0) + (gSum.feedbacks?.length || 0);

    card.innerHTML = `
      <div class="section-header" style="margin-bottom:6px;">
        <h3 style="margin:0;">🤖 Resumo Semanal IA</h3>
        <div class="metric-pills">
          <button type="button" class="metric-pill ${reportWeekOffset === 0 ? 'active' : ''}" aria-pressed="${reportWeekOffset === 0 ? 'true' : 'false'}" onclick="setReportWeekOffset(0)">Atual</button>
          <button type="button" class="metric-pill ${reportWeekOffset === -1 ? 'active' : ''}" aria-pressed="${reportWeekOffset === -1 ? 'true' : 'false'}" onclick="setReportWeekOffset(-1)">Passada</button>
        </div>
      </div>
      <p style="margin-bottom:8px;">Semana ${formatShortDate(wk.weekStart)} a ${formatShortDate(wk.weekEnd)} • ${fbCount} feedback(s) de dificuldade/dor.</p>
      <div style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:10px;">
        🦅 ${escapeHtml(pSum.name)}: <strong>${pSum.weeklyScore.total} pts</strong> (${pSum.discipline.achieved}/${pSum.discipline.target}) •
        🌸 ${escapeHtml(gSum.name)}: <strong>${gSum.weeklyScore.total} pts</strong> (${gSum.discipline.achieved}/${gSum.discipline.target})
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn-sm btn-primary" style="flex:1;" onclick="copyWeeklyReportMarkdown()">📋 Copiar Relatório (IA)</button>
        <button type="button" class="btn btn-sm btn-secondary" onclick="openWeeklyReportPreview()">👁️ Ver</button>
        <button type="button" class="btn btn-sm btn-accent-outline" onclick="openImportAdjustmentModal()">📥 Importar Ajuste</button>
      </div>
    `;
  }

  function setReportWeekOffset(offset) {
    reportWeekOffset = offset;
    renderWeeklyReportCard();
  }

  function copyWeeklyReportMarkdown() {
    const wk = getSelectedReportWeekRange();
    const report = window.CompetitionEngine.generateWeeklyReport(coupleData, getAllExercises(), wk.weekStart, wk.weekEnd);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(report.markdown).then(
        () => showToast('Relatório Markdown copiado para a área de transferência!', '📋'),
        () => fallbackCopyText(report.markdown)
      );
    } else {
      fallbackCopyText(report.markdown);
    }
  }

  function fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Relatório copiado!', '📋');
    } catch (_) {
      openWeeklyReportPreview();
    }
    ta.remove();
  }

  function openWeeklyReportPreview() {
    const wk = getSelectedReportWeekRange();
    const report = window.CompetitionEngine.generateWeeklyReport(coupleData, getAllExercises(), wk.weekStart, wk.weekEnd);
    const pre = document.getElementById('report-markdown-pre');
    if (pre) pre.textContent = report.markdown;
    openModal('modal-report-preview');
  }

  function openImportAdjustmentModal() {
    const ta = document.getElementById('import-adjustment-textarea');
    if (ta) ta.value = '';
    openModal('modal-import-adjustment');
  }

  function applyWeeklyAdjustmentJson() {
    const raw = (document.getElementById('import-adjustment-textarea')?.value || '').trim();
    if (!raw) {
      alert('Cole um JSON válido de ajuste.');
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      const prof = getActiveProfile();
      const targetBlock = parsed.profiles?.[prof.id] || parsed;

      if (Array.isArray(targetBlock.routines)) {
        prof.routines = targetBlock.routines;
      }
      if (targetBlock.baseline && typeof targetBlock.baseline === 'object') {
        prof.baseline = { ...(prof.baseline || {}), ...targetBlock.baseline };
      }
      if (targetBlock.exerciseNotes && typeof targetBlock.exerciseNotes === 'object') {
        prof.exerciseNotes = { ...(prof.exerciseNotes || {}), ...targetBlock.exerciseNotes };
      }
      if (targetBlock.weeklyGoal) prof.weeklyGoal = Number(targetBlock.weeklyGoal) || prof.weeklyGoal;
      if (targetBlock.goalMode === 'days' || targetBlock.goalMode === 'sessions') prof.goalMode = targetBlock.goalMode;

      persistProfileChanges();
      closeModal('modal-import-adjustment');
      renderDashboard();
      renderWeeklyReportCard();
      showToast('Ajuste semanal aplicado sem perder histórico!', '🎉');
    } catch (_) {
      alert('JSON inválido. Verifique a formatação e tente novamente.');
    }
  }

  function updateWorkoutsCountBadge() {
    const prof = coupleData ? getActiveProfile() : null;
    const count = prof ? (prof.workoutHistory || []).length : 0;
    const navBadge = document.getElementById('workouts-count-badge');
    if (navBadge) {
      navBadge.textContent = String(count);
      navBadge.style.display = count > 0 ? 'inline-block' : 'none';
    }
    const histBadge = document.getElementById('history-count-badge');
    if (histBadge) histBadge.textContent = String(count);
  }

  function onWorkoutsSearchInput(value) {
    workoutsSearchQuery = String(value || '');
    renderWorkoutsTab();
  }

  function setWorkoutsPeriodFilter(period) {
    workoutsPeriodFilter = period || 'all';
    document.querySelectorAll('#workouts-period-chips .chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.period === workoutsPeriodFilter);
    });
    renderWorkoutsTab();
  }

  function getFilteredWorkoutsHistory(history) {
    const list = Array.isArray(history) ? history : [];
    const query = workoutsSearchQuery.trim().toLowerCase();
    const now = new Date();
    const weekRange = window.CompetitionEngine && typeof window.CompetitionEngine.getWeekRange === 'function'
      ? window.CompetitionEngine.getWeekRange(now)
      : null;
    const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthKey = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;

    return list.filter((wk) => {
      const dateKey = toLocalDateKey(wk.dateKey || wk.finishedAt);
      if (workoutsPeriodFilter === 'week' && weekRange) {
        if (dateKey < weekRange.weekStart || dateKey > weekRange.weekEnd) return false;
      } else if (workoutsPeriodFilter === 'month') {
        if (!dateKey.startsWith(thisMonthKey)) return false;
      } else if (workoutsPeriodFilter === 'prev_month') {
        if (!dateKey.startsWith(prevMonthKey)) return false;
      }

      if (query) {
        const nameMatch = String(wk.routineName || '').toLowerCase().includes(query);
        if (nameMatch) return true;
        const exMatch = (wk.exercises || []).some((ex) => {
          const info = getExerciseById(ex.exerciseId);
          return String(info?.name || ex.exerciseId || '').toLowerCase().includes(query);
        });
        if (!exMatch) return false;
      }
      return true;
    });
  }

  function buildWorkoutHistoryCardHtml(wk) {
    const exSummary = (wk.exercises || [])
      .map((ex) => {
        const info = getExerciseById(ex.exerciseId);
        const type = getExerciseTrackingType(info);
        const setsText = (ex.sets || [])
          .map((s) => {
            if (type === 'time') return `${parseTimeToSeconds(s.seconds ?? s.reps)}s`;
            if (type === 'reps') return `${s.reps}r${parseWeight(s.weight) > 0 ? `+${formatNumber(s.weight)}kg` : ''}`;
            return `${formatNumber(s.weight)}kg×${s.reps}`;
          })
          .join(', ');
        const fbStr = ex.feedback ? ` • ${feedbackBadgeText(ex.feedback)}` : '';
        return `<div>• <strong>${escapeHtml(info.name)}:</strong> <span style="color: var(--text-secondary);">${escapeHtml(setsText)}${escapeHtml(fbStr)}</span></div>`;
      })
      .join('');

    return `
      <div class="history-card">
        <div class="history-card-top">
          <div style="min-width: 0; flex: 1;">
            <div class="history-date">${escapeHtml(formatFullDate(wk.finishedAt || wk.dateKey))}</div>
            <div class="history-title" style="overflow-wrap: anywhere;">${escapeHtml(wk.routineName)}</div>
          </div>
          <div class="history-card-actions">
            <button type="button" class="icon-btn" style="width: 32px; height: 32px;" title="Repetir treino" aria-label="Repetir treino" onclick="repeatWorkoutFromHistory('${escapeHtml(wk.id)}')">🔁</button>
            <button type="button" class="icon-btn" style="width: 32px; height: 32px;" title="Editar treino" aria-label="Editar treino" onclick="openEditHistoryWorkoutModal('${escapeHtml(wk.id)}')">✏️</button>
            <button type="button" class="icon-btn" style="width: 32px; height: 32px;" title="Excluir treino" aria-label="Excluir treino" onclick="deleteWorkoutFromHistory('${escapeHtml(wk.id)}')">🗑️</button>
          </div>
        </div>
        <div class="history-stats-row">
          <span>⏱ <strong>${formatDuration(wk.durationSeconds)}</strong></span>
          <span>🏋️ <strong>${wk.totalSets || 0}</strong> séries</span>
          <span>📦 <strong>${wk.totalVolume || 0} kg</strong></span>
          ${wk.trainedTogether ? `<span style="color: var(--accent);">🤝 <strong>Juntos</strong></span>` : ''}
          ${wk.prsCount > 0 ? `<span style="color: var(--amber);">🏆 <strong>${wk.prsCount} PR</strong></span>` : ''}
        </div>
        <div class="history-ex-summary">${exSummary}</div>
      </div>
    `;
  }

  function renderWorkoutsTab() {
    updateWorkoutsCountBadge();
    const container = document.getElementById('workouts-tab-list');
    if (!container) return;

    const prof = getActiveProfile();
    const allHistory = prof.workoutHistory || [];
    const filtered = getFilteredWorkoutsHistory(allHistory);

    const totalSets = filtered.reduce((acc, w) => acc + (Number(w.totalSets) || 0), 0);
    const totalSec = filtered.reduce((acc, w) => acc + (Number(w.durationSeconds) || 0), 0);
    const countEl = document.getElementById('workouts-stat-count');
    const setsEl = document.getElementById('workouts-stat-sets');
    const timeEl = document.getElementById('workouts-stat-time');
    if (countEl) countEl.textContent = String(filtered.length);
    if (setsEl) setsEl.textContent = String(totalSets);
    if (timeEl) {
      const mins = Math.round(totalSec / 60);
      timeEl.textContent = mins >= 60 ? `${Math.floor(mins / 60)}h${String(mins % 60).padStart(2, '0')}` : `${mins}m`;
    }

    document.querySelectorAll('#workouts-period-chips .chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.period === workoutsPeriodFilter);
    });

    if (allHistory.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>Nenhum treino concluído ainda</h4>
          <p>Inicie uma ficha na aba "Treinar" ou use "+ Registrar Manual" acima.</p>
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>Nenhum treino encontrado</h4>
          <p>Tente limpar a busca ou mudar o filtro de período.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(buildWorkoutHistoryCardHtml).join('');
  }

  function repeatWorkoutFromHistory(workoutId) {
    if (activeWorkout) {
      if (confirm(`Você já tem "${activeWorkout.routineName}" em andamento. Deseja abrir o treino atual?`)) {
        maximizeActiveWorkout();
        return;
      }
    }
    const prof = getActiveProfile();
    const wk = (prof.workoutHistory || []).find((w) => w.id === workoutId);
    if (!wk) return;

    focusedSetByExercise = {};
    stopHoldStopwatch(false);

    const workoutExercises = (wk.exercises || []).map((ex) => {
      const exInfo = getExerciseById(ex.exerciseId);
      const trackingType = getExerciseTrackingType(exInfo);
      const srcSets = Array.isArray(ex.sets) && ex.sets.length > 0 ? ex.sets : [{ type: 'N', weight: 0, reps: 10, seconds: 30 }];
      const sets = srcSets.map((prevSet) => {
        let prevText = 'Anterior';
        if (trackingType === 'time') {
          prevText = `${prevSet.seconds ?? prevSet.durationSeconds ?? prevSet.reps ?? 0}s`;
        } else if (trackingType === 'reps') {
          const extra = parseWeight(prevSet.weight) > 0 ? ` (+${formatNumber(prevSet.weight)}kg)` : '';
          prevText = `${prevSet.reps || 0} reps${extra}`;
        } else {
          prevText = `${formatNumber(prevSet.weight)}kg × ${prevSet.reps || 0}`;
        }
        const rawWeight = prevSet.weight != null ? String(prevSet.weight) : '';
        const rawReps = prevSet.reps != null ? String(prevSet.reps) : '';
        const rawSecVal = prevSet.seconds ?? prevSet.durationSeconds;
        const rawSeconds = rawSecVal != null ? String(rawSecVal) : '';
        return {
          type: prevSet.type || 'N',
          weight: rawWeight,
          reps: rawReps,
          seconds: rawSeconds,
          prevText,
          prevWeight: rawWeight,
          prevReps: rawReps,
          prevSeconds: rawSeconds,
          completed: false,
          isPR: false
        };
      });

      return {
        exerciseId: ex.exerciseId,
        targetSets: sets.length,
        targetReps: trackingType === 'time'
          ? `${sets[0].seconds || 30}s`
          : `${sets[0].reps || 10}`,
        restSeconds: Number(ex.restSeconds) || exInfo.defaultRest || prof.settings.defaultRest || 90,
        feedback: '',
        feedbackNote: '',
        sets
      };
    });

    activeWorkout = {
      id: 'wk_' + Date.now(),
      routineId: wk.routineId || null,
      routineName: wk.routineName || 'Treino Repetido',
      environment: wk.environment || 'casa',
      startedAt: Date.now(),
      minimized: false,
      trainedTogether: false,
      scheduledOnTime: false,
      exercises: workoutExercises
    };

    saveActiveWorkoutLocal();
    openActiveWorkoutOverlay();
    showToast(`Repetindo: ${activeWorkout.routineName}`, '🔁');
  }

  function renderWorkoutHistoryList() {
    updateWorkoutsCountBadge();
    const container = document.getElementById('workout-history-list');
    if (container) {
      const history = getActiveProfile().workoutHistory || [];
      if (history.length === 0) {
        container.innerHTML = `
          <div class="empty-state" style="padding: 14px;">
            <h4 style="margin-bottom: 4px;">Nenhum treino concluído ainda</h4>
            <p>Inicie uma ficha em "Treinar" para começar seu histórico.</p>
          </div>
        `;
      } else {
        const recent = history.slice(0, 3);
        container.innerHTML = `
          <div class="history-compact-preview">
            ${recent.map((wk) => `
              <div class="history-compact-item">
                <div class="history-compact-item-main">
                  <div class="history-compact-item-title">${escapeHtml(wk.routineName)}</div>
                  <div class="history-compact-item-meta">${escapeHtml(formatShortDate(wk.dateKey || wk.finishedAt))} • ⏱ ${formatDuration(wk.durationSeconds)} • ${wk.totalSets || 0} séries</div>
                </div>
                <button type="button" class="icon-btn" style="width: 30px; height: 30px; flex-shrink: 0;" title="Editar treino" onclick="openEditHistoryWorkoutModal('${escapeHtml(wk.id)}')">✏️</button>
              </div>
            `).join('')}
            ${history.length > 3 ? `<div style="font-size:0.75rem;color:var(--gs-muted);text-align:center;">+ ${history.length - 3} treinos anteriores na aba Feitos</div>` : ''}
          </div>
        `;
      }
    }
    if (currentMainTab === 'workouts') renderWorkoutsTab();
  }

  function deleteWorkoutFromHistory(workoutId) {
    if (!confirm('Excluir este treino do histórico?')) return;
    const prof = getActiveProfile();
    if (!Array.isArray(prof.deletedWorkoutIds)) prof.deletedWorkoutIds = [];
    if (workoutId && !prof.deletedWorkoutIds.includes(workoutId)) {
      prof.deletedWorkoutIds.push(workoutId);
      if (prof.deletedWorkoutIds.length > 200) {
        prof.deletedWorkoutIds = prof.deletedWorkoutIds.slice(-200);
      }
    }
    prof.workoutHistory = prof.workoutHistory.filter((w) => w.id !== workoutId);
    recalculateAllProfilePRs(prof);
    persistProfileChanges();
    renderFrequencyCalendar();
    renderWorkoutHistoryList();
    renderWorkoutsTab();
    renderExerciseProgress();
    renderWeeklyReportCard();
    renderDashboard();
    if (currentMainTab === 'competition') renderCompetitionTab();
    showToast('Treino excluído', '🗑️');
  }

  function buildHistoryDraftExerciseFromRoutineItem(item) {
    const exInfo = getExerciseById(item.exerciseId);
    const type = getExerciseTrackingType(exInfo);
    const lastSession = getLastSessionForExercise(item.exerciseId);
    const numSets = Math.max(1, parseInt(item.targetSets, 10) || 3);
    const defaultRepHint = parseReps(extractDefaultRepFromTarget(item.targetReps || '10')) || 10;
    const defaultSecHint = parseTimeToSeconds(extractDefaultTimeSecondsFromTarget(item.targetReps || '30s')) || 30;
    const sets = [];
    for (let i = 0; i < numSets; i++) {
      const prevSet = lastSession?.sets?.[i] || lastSession?.sets?.[lastSession.sets.length - 1] || null;
      if (type === 'time') {
        const secVal = prevSet ? parseTimeToSeconds(prevSet.seconds ?? prevSet.durationSeconds ?? prevSet.reps) : defaultSecHint;
        sets.push({ type: 'N', seconds: secVal || defaultSecHint, completed: true, isPR: false });
      } else {
        sets.push({
          type: 'N',
          weight: prevSet?.weight !== undefined ? parseWeight(prevSet.weight) : 0,
          reps: prevSet?.reps !== undefined ? parseReps(prevSet.reps) : defaultRepHint,
          completed: true,
          isPR: false
        });
      }
    }
    return {
      exerciseId: item.exerciseId,
      restSeconds: Number(item.restSeconds) || exInfo.defaultRest || getActiveProfile().settings.defaultRest || 90,
      feedback: '',
      feedbackNote: '',
      sets
    };
  }

  function openManualWorkoutModal(prefillDateKey = '') {
    const dk = (prefillDateKey && /^\d{4}-\d{2}-\d{2}$/.test(String(prefillDateKey).trim()))
      ? String(prefillDateKey).trim()
      : toLocalDateKey(new Date());
    const nowTime = formatTimeHHMM(new Date()) || '18:00';

    editingHistoryWorkoutId = '__NEW__';
    editingHistoryDraft = {
      id: 'wk_' + Date.now(),
      routineId: null,
      routineName: 'Treino Manual',
      environment: 'casa',
      dateKey: dk,
      timeHHMM: nowTime,
      durationText: '45:00',
      durationSeconds: 2700,
      trainedTogether: false,
      scheduledOnTime: false,
      exercises: []
    };

    const titleEl = document.getElementById('modal-edit-history-title');
    const saveBtn = document.getElementById('modal-edit-history-save-btn');
    if (titleEl) titleEl.textContent = '➕ Registrar Treino Manual';
    if (saveBtn) saveBtn.textContent = 'Salvar Treino Manual';

    renderEditHistoryModalBody();
    openModal('modal-edit-history');
  }

  function applyRoutineTemplateToHistoryDraft(routineId) {
    if (!editingHistoryDraft) return;
    const prof = getActiveProfile();
    if (!routineId) {
      editingHistoryDraft.routineId = null;
      if (!editingHistoryDraft.routineName || editingHistoryDraft.routineName === 'Treino Manual') {
        editingHistoryDraft.routineName = 'Treino Livre';
      }
      renderEditHistoryModalBody();
      return;
    }
    const rt = (prof.routines || []).find((r) => r.id === routineId);
    if (!rt) return;
    editingHistoryDraft.routineId = rt.id;
    editingHistoryDraft.routineName = rt.name;
    editingHistoryDraft.environment = rt.environment || 'casa';
    editingHistoryDraft.exercises = (rt.exercises || []).map((item) => buildHistoryDraftExerciseFromRoutineItem(item));
    renderEditHistoryModalBody();
  }

  function openEditHistoryWorkoutModal(workoutId) {
    const prof = getActiveProfile();
    const wk = prof.workoutHistory.find((w) => w.id === workoutId);
    if (!wk) return;
    editingHistoryWorkoutId = workoutId;
    editingHistoryDraft = deepClone(wk);
    editingHistoryDraft.dateKey = toLocalDateKey(wk.dateKey || wk.finishedAt || wk.startedAt);
    editingHistoryDraft.timeHHMM = formatTimeHHMM(wk.finishedAt || wk.startedAt) || '12:00';
    editingHistoryDraft.durationSeconds = Math.max(1, Number(wk.durationSeconds) || 1800);
    editingHistoryDraft.durationText = formatDuration(editingHistoryDraft.durationSeconds);

    const titleEl = document.getElementById('modal-edit-history-title');
    const saveBtn = document.getElementById('modal-edit-history-save-btn');
    if (titleEl) titleEl.textContent = '✏️ Editar Treino Realizado';
    if (saveBtn) saveBtn.textContent = 'Salvar Alterações';

    renderEditHistoryModalBody();
    openModal('modal-edit-history');
  }

  function setHistoryDraftDurationPreset(minutes) {
    if (!editingHistoryDraft) return;
    const sec = Math.max(60, Math.round(Number(minutes) * 60));
    editingHistoryDraft.durationSeconds = sec;
    editingHistoryDraft.durationText = formatDuration(sec);
    const inp = document.getElementById('history-draft-duration-input');
    if (inp) inp.value = editingHistoryDraft.durationText;
  }

  function cycleHistoryDraftSetType(exIdx, sIdx) {
    const setObj = editingHistoryDraft?.exercises?.[exIdx]?.sets?.[sIdx];
    if (!setObj) return;
    const order = ['N', 'W', 'D', 'F'];
    setObj.type = order[(order.indexOf(setObj.type || 'N') + 1) % order.length];
    renderEditHistoryModalBody();
  }

  function setHistoryDraftFeedback(exIdx, fbValue) {
    const ex = editingHistoryDraft?.exercises?.[exIdx];
    if (!ex) return;
    ex.feedback = ex.feedback === fbValue ? '' : fbValue;
    renderEditHistoryModalBody();
  }

  function updateHistoryDraftFeedbackNote(exIdx, noteVal) {
    const ex = editingHistoryDraft?.exercises?.[exIdx];
    if (!ex) return;
    ex.feedbackNote = noteVal;
  }

  function removeHistoryDraftExercise(exIdx) {
    if (!editingHistoryDraft?.exercises?.[exIdx]) return;
    editingHistoryDraft.exercises.splice(exIdx, 1);
    renderEditHistoryModalBody();
  }

  function openExercisePickerForHistoryEdit() {
    pickerMode = 'historyEdit';
    const saveBox = document.getElementById('picker-save-to-routine-box');
    if (saveBox) saveBox.style.display = 'none';
    openExercisePickerCommon();
  }

  function renderEditHistoryModalBody() {
    const body = document.getElementById('modal-edit-history-body');
    if (!body || !editingHistoryDraft) return;
    const prof = getActiveProfile();
    const isNew = editingHistoryWorkoutId === '__NEW__';

    const templatePickerHtml = isNew
      ? `
        <div class="form-group">
          <label class="form-label" for="history-draft-routine-select">Ficha Base (opcional)</label>
          <select id="history-draft-routine-select" class="form-select" onchange="applyRoutineTemplateToHistoryDraft(this.value)">
            <option value="" ${!editingHistoryDraft.routineId ? 'selected' : ''}>⚡ Treino Livre (escolher exercícios abaixo)</option>
            ${(prof.routines || []).map((r) => `
              <option value="${escapeHtml(r.id)}" ${editingHistoryDraft.routineId === r.id ? 'selected' : ''}>${escapeHtml(r.name)} (${escapeHtml(r.tag || 'Ficha')})</option>
            `).join('')}
          </select>
        </div>
      `
      : '';

    const exBlocks = (editingHistoryDraft.exercises || [])
      .map((ex, exIdx) => {
        const info = getExerciseById(ex.exerciseId);
        const type = getExerciseTrackingType(info);
        const fb = ex.feedback || '';
        const setsRows = (ex.sets || [])
          .map((s, sIdx) => {
            const sType = s.type || 'N';
            const typeLabel = sType === 'W' ? 'A' : sType === 'D' ? 'D' : sType === 'F' ? 'F' : String(sIdx + 1);
            const typeClass = sType !== 'N' ? `type-${sType}` : '';

            if (type === 'time') {
              return `
                <div class="history-set-row mode-time">
                  <button type="button" class="set-num-btn ${typeClass}" title="Alternar tipo (Normal/Aquecimento/Drop/Falha)" onclick="cycleHistoryDraftSetType(${exIdx}, ${sIdx})">${typeLabel}</button>
                  <input type="text" inputmode="text" class="set-input" placeholder="seg ou 1:30" value="${escapeHtml(s.seconds ?? s.reps ?? '')}" oninput="updateHistoryDraftSet(${exIdx}, ${sIdx}, 'seconds', this.value)" />
                  <button type="button" class="rest-chip-btn" style="color:var(--gs-danger);height:44px;" onclick="removeHistoryDraftSet(${exIdx}, ${sIdx})">✕</button>
                </div>
              `;
            }
            const weightPh = type === 'reps' ? 'extra kg' : 'kg';
            return `
              <div class="history-set-row">
                <button type="button" class="set-num-btn ${typeClass}" title="Alternar tipo (Normal/Aquecimento/Drop/Falha)" onclick="cycleHistoryDraftSetType(${exIdx}, ${sIdx})">${typeLabel}</button>
                <input type="text" inputmode="decimal" class="set-input" placeholder="${weightPh}" value="${escapeHtml(s.weight ?? '')}" oninput="updateHistoryDraftSet(${exIdx}, ${sIdx}, 'weight', this.value)" />
                <input type="text" inputmode="numeric" class="set-input" placeholder="reps" value="${escapeHtml(s.reps ?? '')}" oninput="updateHistoryDraftSet(${exIdx}, ${sIdx}, 'reps', this.value)" />
                <button type="button" class="rest-chip-btn" style="color:var(--gs-danger);height:44px;" onclick="removeHistoryDraftSet(${exIdx}, ${sIdx})">✕</button>
              </div>
            `;
          })
          .join('');

        return `
          <div class="builder-ex-row" style="margin-bottom: 10px;">
            <div class="builder-ex-top">
              <span style="color: var(--accent);">${escapeHtml(info.name)}</span>
              <div style="display:flex;gap:4px;">
                <button type="button" class="rest-chip-btn" onclick="addHistoryDraftSet(${exIdx})">+ Série</button>
                <button type="button" class="rest-chip-btn" style="color:var(--gs-danger);" onclick="removeHistoryDraftExercise(${exIdx})">🗑️</button>
              </div>
            </div>
            ${setsRows}
            <div class="history-feedback-box">
              <div class="feedback-pills-row">
                <button type="button" class="feedback-pill fb-easy ${fb === 'easy' ? 'active' : ''}" aria-pressed="${fb === 'easy' ? 'true' : 'false'}" onclick="setHistoryDraftFeedback(${exIdx}, 'easy')">😄 Fácil</button>
                <button type="button" class="feedback-pill fb-ideal ${fb === 'ideal' ? 'active' : ''}" aria-pressed="${fb === 'ideal' ? 'true' : 'false'}" onclick="setHistoryDraftFeedback(${exIdx}, 'ideal')">💪 Ideal</button>
                <button type="button" class="feedback-pill fb-hard ${fb === 'hard' ? 'active' : ''}" aria-pressed="${fb === 'hard' ? 'true' : 'false'}" onclick="setHistoryDraftFeedback(${exIdx}, 'hard')">🥵 Difícil</button>
                <button type="button" class="feedback-pill fb-pain ${fb === 'pain' ? 'active' : ''}" aria-pressed="${fb === 'pain' ? 'true' : 'false'}" onclick="setHistoryDraftFeedback(${exIdx}, 'pain')">⚠️ Doeu</button>
              </div>
              <input
                type="text"
                class="ex-note-input"
                style="margin-bottom:0;"
                placeholder="💬 Observação do exercício..."
                value="${escapeHtml(ex.feedbackNote || '')}"
                oninput="updateHistoryDraftFeedbackNote(${exIdx}, this.value)"
              />
            </div>
          </div>
        `;
      })
      .join('');

    const durDisplay = editingHistoryDraft.durationText ?? formatDuration(editingHistoryDraft.durationSeconds || 1800);
    const timeDisplay = editingHistoryDraft.timeHHMM || formatTimeHHMM(editingHistoryDraft.finishedAt || editingHistoryDraft.startedAt) || '12:00';

    body.innerHTML = `
      ${templatePickerHtml}
      <div class="two-col-grid">
        <div class="form-group">
          <label class="form-label" for="history-draft-name-input">Nome do Treino</label>
          <input type="text" id="history-draft-name-input" class="form-input" value="${escapeHtml(editingHistoryDraft.routineName)}" oninput="updateHistoryDraftField('routineName', this.value)" />
        </div>
        <div class="form-group">
          <label class="form-label" for="history-draft-date-input">Data</label>
          <input type="date" id="history-draft-date-input" class="form-input" value="${escapeHtml(toLocalDateKey(editingHistoryDraft.dateKey || editingHistoryDraft.finishedAt))}" oninput="updateHistoryDraftField('dateKey', this.value)" />
        </div>
      </div>
      <div class="two-col-grid">
        <div class="form-group">
          <label class="form-label" for="history-draft-time-input">Horário (HH:mm)</label>
          <input type="time" id="history-draft-time-input" class="form-input" value="${escapeHtml(timeDisplay)}" oninput="updateHistoryDraftField('timeHHMM', this.value)" />
        </div>
        <div class="form-group">
          <label class="form-label" for="history-draft-duration-input">Duração (mm:ss ou min)</label>
          <input type="text" inputmode="text" id="history-draft-duration-input" class="form-input" placeholder="Ex: 45:00 ou 45m" value="${escapeHtml(durDisplay)}" oninput="updateHistoryDraftField('durationText', this.value)" />
          <div class="duration-presets-row">
            <button type="button" class="duration-preset-btn" onclick="setHistoryDraftDurationPreset(15)">15m</button>
            <button type="button" class="duration-preset-btn" onclick="setHistoryDraftDurationPreset(30)">30m</button>
            <button type="button" class="duration-preset-btn" onclick="setHistoryDraftDurationPreset(45)">45m</button>
            <button type="button" class="duration-preset-btn" onclick="setHistoryDraftDurationPreset(60)">60m</button>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label class="finish-check-row">
          <input type="checkbox" ${editingHistoryDraft.trainedTogether ? 'checked' : ''} onchange="updateHistoryDraftField('trainedTogether', this.checked)" />
          <span>🤝 Treinamos juntos</span>
        </label>
        <label class="finish-check-row">
          <input type="checkbox" ${editingHistoryDraft.scheduledOnTime ? 'checked' : ''} onchange="updateHistoryDraftField('scheduledOnTime', this.checked)" />
          <span>⏰ Treinei no horário combinado</span>
        </label>
      </div>
      ${exBlocks || '<div class="empty-state" style="margin-bottom:10px;"><p style="margin:0;">Nenhum exercício ainda. Toque em "+ Adicionar Exercício" abaixo.</p></div>'}
      <button type="button" class="btn btn-accent-outline btn-block" onclick="openExercisePickerForHistoryEdit()">
        + Adicionar Exercício
      </button>
    `;
  }

  function updateHistoryDraftField(field, val) {
    if (!editingHistoryDraft) return;
    editingHistoryDraft[field] = val;
  }

  function updateHistoryDraftSet(exIdx, sIdx, field, val) {
    if (!editingHistoryDraft?.exercises?.[exIdx]?.sets?.[sIdx]) return;
    editingHistoryDraft.exercises[exIdx].sets[sIdx][field] = val;
  }

  function addHistoryDraftSet(exIdx) {
    const ex = editingHistoryDraft?.exercises?.[exIdx];
    if (!ex) return;
    const type = getExerciseTrackingType(ex.exerciseId);
    const last = ex.sets[ex.sets.length - 1] || (type === 'time' ? { seconds: 30 } : { weight: 0, reps: 10 });
    ex.sets.push({
      type: 'N',
      weight: last.weight ?? 0,
      reps: last.reps ?? 10,
      seconds: last.seconds ?? 30,
      completed: true,
      isPR: false
    });
    renderEditHistoryModalBody();
  }

  function removeHistoryDraftSet(exIdx, sIdx) {
    const ex = editingHistoryDraft?.exercises?.[exIdx];
    if (!ex) return;
    ex.sets.splice(sIdx, 1);
    if (ex.sets.length === 0) editingHistoryDraft.exercises.splice(exIdx, 1);
    renderEditHistoryModalBody();
  }

  function saveEditedHistoryWorkout() {
    if (!editingHistoryWorkoutId || !editingHistoryDraft) return;
    const prof = getActiveProfile();
    const isNew = editingHistoryWorkoutId === '__NEW__';
    const idx = isNew ? -1 : prof.workoutHistory.findIndex((w) => w.id === editingHistoryWorkoutId);
    if (!isNew && idx < 0) return;

    let totalVolume = 0;
    let totalSets = 0;
    const cleanedExercises = (editingHistoryDraft.exercises || [])
      .map((ex) => {
        const type = getExerciseTrackingType(ex.exerciseId);
        const validSets = (ex.sets || []).map((s) => {
          totalSets++;
          if (type === 'time') {
            return {
              type: s.type || 'N',
              seconds: parseTimeToSeconds(s.seconds ?? s.reps),
              completed: true,
              isPR: Boolean(s.isPR)
            };
          }
          const w = parseWeight(s.weight);
          const r = parseReps(s.reps);
          totalVolume += w * r;
          return {
            type: s.type || 'N',
            weight: w,
            reps: r,
            completed: true,
            isPR: Boolean(s.isPR)
          };
        });
        return {
          exerciseId: ex.exerciseId,
          restSeconds: Number(ex.restSeconds) || 90,
          feedback: ex.feedback || '',
          feedbackNote: (ex.feedbackNote || '').trim(),
          sets: validSets
        };
      })
      .filter((ex) => ex.sets.length > 0);

    if (cleanedExercises.length === 0) {
      alert('Adicione pelo menos 1 exercício com 1 série antes de salvar.');
      return;
    }

    const parsedDur = parseTimeToSeconds(editingHistoryDraft.durationText);
    const durSec = parsedDur > 0 ? parsedDur : Math.max(1, Number(editingHistoryDraft.durationSeconds) || 1800);
    const ts = buildWorkoutTimestamps(
      editingHistoryDraft.dateKey || editingHistoryDraft.finishedAt,
      editingHistoryDraft.timeHHMM || formatTimeHHMM(editingHistoryDraft.finishedAt),
      durSec
    );

    const record = {
      ...editingHistoryDraft,
      id: editingHistoryDraft.id || ('wk_' + Date.now()),
      routineName: (editingHistoryDraft.routineName || 'Treino').trim() || 'Treino',
      dateKey: ts.dateKey,
      startedAt: ts.startedAt,
      finishedAt: ts.finishedAt,
      durationSeconds: ts.durationSeconds,
      updatedAt: Date.now(),
      totalVolume: Math.round(totalVolume),
      totalSets,
      trainedTogether: Boolean(editingHistoryDraft.trainedTogether),
      scheduledOnTime: Boolean(editingHistoryDraft.scheduledOnTime),
      exercises: cleanedExercises
    };
    delete record.timeHHMM;
    delete record.durationText;

    if (isNew) {
      prof.workoutHistory.unshift(record);
    } else {
      prof.workoutHistory[idx] = record;
    }

    recalculateAllProfilePRs(prof);
    persistProfileChanges();
    closeModal('modal-edit-history');
    renderFrequencyCalendar();
    renderWorkoutHistoryList();
    renderExerciseProgress();
    renderWeeklyReportCard();
    renderDashboard();
    renderCompetitionTab();
    showToast(isNew ? 'Treino manual registrado!' : 'Treino atualizado!', isNew ? '🎉' : '✏️');
  }

  // ============================================================================
  // ABA 3: SUB-ABA C (CORPORAL & AVALIAÇÕES FÍSICAS)
  // ============================================================================

  function saveBodyLogEntry() {
    const weightVal = parseWeight(document.getElementById('bw-weight-input')?.value);
    const armVal = parseWeight(document.getElementById('bw-arm-input')?.value);
    const chestVal = parseWeight(document.getElementById('bw-chest-input')?.value);
    const waistVal = parseWeight(document.getElementById('bw-waist-input')?.value);
    const gluteVal = parseWeight(document.getElementById('bw-glute-input')?.value);

    if (weightVal <= 0) {
      alert('Informe seu peso corporal atual (em kg).');
      return;
    }

    const nowIso = new Date().toISOString();
    const entry = {
      id: 'bw_' + Date.now(),
      date: nowIso,
      dateKey: toLocalDateKey(nowIso),
      weight: weightVal,
      arm: armVal || null,
      chest: chestVal || null,
      waist: waistVal || null,
      glute: gluteVal || null
    };

    const prof = getActiveProfile();
    prof.bodyLogs.unshift(entry);
    persistProfileChanges();

    ['bw-weight-input', 'bw-arm-input', 'bw-chest-input', 'bw-waist-input', 'bw-glute-input'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    renderBodyTracker();
    renderDashboard();
    showToast(`Peso (${formatNumber(weightVal)} kg) salvo!`, '⚖️');
  }

  function deleteBodyLogEntry(entryId) {
    if (!confirm('Excluir este registro corporal?')) return;
    const prof = getActiveProfile();
    prof.bodyLogs = prof.bodyLogs.filter((b) => b.id !== entryId);
    if (entryId === 'eval_gabi_inicial') {
      if (!Array.isArray(prof.deletedSeedIds)) prof.deletedSeedIds = [];
      if (!prof.deletedSeedIds.includes(entryId)) prof.deletedSeedIds.push(entryId);
    }
    persistProfileChanges();
    renderBodyTracker();
    showToast('Registro removido', '🗑️');
  }

  function openAssessmentModal() {
    document.getElementById('as-date').value = toLocalDateKey(new Date());
    ['as-weight', 'as-bf', 'as-lean', 'as-fat', 'as-bmr', 'as-arm', 'as-chest', 'as-waist', 'as-hip', 'eval-glute-input', 'as-thigh', 'as-calf', 'as-summary'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const photoInp = document.getElementById('as-photo-input');
    if (photoInp) photoInp.value = '';
    openModal('modal-assessment');
  }

  async function saveAssessmentEntry() {
    const prof = getActiveProfile();
    const dateKey = document.getElementById('as-date')?.value || toLocalDateKey(new Date());
    const weight = parseWeight(document.getElementById('as-weight')?.value);
    const bodyFatPct = parseWeight(document.getElementById('as-bf')?.value);
    const leanMassKg = parseWeight(document.getElementById('as-lean')?.value);
    const fatMassKg = parseWeight(document.getElementById('as-fat')?.value);
    const bmrKcal = parseReps(document.getElementById('as-bmr')?.value);
    const arm = parseWeight(document.getElementById('as-arm')?.value);
    const chest = parseWeight(document.getElementById('as-chest')?.value);
    const waist = parseWeight(document.getElementById('as-waist')?.value);
    const hip = parseWeight(document.getElementById('as-hip')?.value);
    const glute = parseWeight(document.getElementById('eval-glute-input')?.value);
    const thigh = parseWeight(document.getElementById('as-thigh')?.value);
    const calf = parseWeight(document.getElementById('as-calf')?.value);
    const summary = (document.getElementById('as-summary')?.value || '').trim();
    const photoFile = document.getElementById('as-photo-input')?.files?.[0];

    let photoId = null;
    if (photoFile && window.MediaStore) {
      try {
        const compressed = await window.MediaStore.compressImageFile(photoFile, { maxWidth: 900, quality: 0.75 });
        const saved = await window.MediaStore.savePhoto({
          profileId: prof.id,
          dateKey,
          angle: 'assessment',
          dataUrl: compressed.dataUrl,
          note: summary || `Avaliação Física (${dateKey})`,
          synced: false
        });
        photoId = saved.id;
      } catch (err) {
        console.warn('Falha ao anexar foto na avaliação:', err);
      }
    }

    const record = {
      id: 'as_' + Date.now(),
      date: dateKey + 'T12:00:00.000Z',
      dateKey,
      weight: weight || null,
      bodyFatPct: bodyFatPct || null,
      leanMassKg: leanMassKg || null,
      fatMassKg: fatMassKg || null,
      bmrKcal: bmrKcal || null,
      arm: arm || null,
      chest: chest || null,
      waist: waist || null,
      hip: hip || null,
      glute: glute || null,
      thigh: thigh || null,
      calf: calf || null,
      summary,
      summaryText: summary,
      notes: summary,
      photoId
    };

    if (!prof.assessments) prof.assessments = [];
    prof.assessments.unshift(record);
    persistProfileChanges();
    closeModal('modal-assessment');
    renderBodyTracker();
    showToast('Avaliação física salva!', '🩺');
  }

  function deleteAssessmentEntry(asId) {
    if (!confirm('Excluir esta avaliação física?')) return;
    const prof = getActiveProfile();
    prof.assessments = (prof.assessments || []).filter((a) => a.id !== asId);
    if (asId === 'eval_gabi_inicial') {
      if (!Array.isArray(prof.deletedSeedIds)) prof.deletedSeedIds = [];
      if (!prof.deletedSeedIds.includes(asId)) prof.deletedSeedIds.push(asId);
    }
    persistProfileChanges();
    renderBodyTracker();
    showToast('Avaliação removida', '🗑️');
  }

  async function renderBodyTracker() {
    const prof = getActiveProfile();
    const logs = prof.bodyLogs || [];
    const assessments = prof.assessments || [];

    const curEl = document.getElementById('bw-current-val');
    const curSub = document.getElementById('bw-current-sub');
    const diffEl = document.getElementById('bw-diff-val');
    const diffSub = document.getElementById('bw-diff-sub');
    const minMaxEl = document.getElementById('bw-minmax-val');
    const measEl = document.getElementById('bw-measures-val');
    const listEl = document.getElementById('bodyweight-history-list');
    const asListEl = document.getElementById('assessments-history-list');

    if (curEl) {
      if (logs.length === 0) {
        curEl.textContent = prof.initialWeightKg ? `${formatNumber(prof.initialWeightKg)} kg` : '-';
        curSub.textContent = prof.initialWeightKg ? 'Peso inicial' : 'Sem registros';
        diffEl.textContent = '-';
        diffSub.textContent = 'Desde o início';
        minMaxEl.textContent = '-';
        measEl.textContent = '-';
        renderSvgChart('bodyweight-chart-box', [], 'weight');
      } else {
        const latest = logs[0];
        const baseWeight = prof.initialWeightKg || logs[logs.length - 1].weight;
        const weights = logs.map((l) => parseWeight(l.weight)).filter((w) => w > 0);
        const diff = latest.weight - baseWeight;
        curEl.textContent = `${formatNumber(latest.weight)} kg`;
        curSub.textContent = `Em ${formatShortDate(latest.dateKey || latest.date)}`;
        diffEl.textContent = `${diff > 0 ? '+' : ''}${diff.toFixed(1)} kg`;
        diffSub.textContent = `Base: ${formatNumber(baseWeight)} kg`;
        minMaxEl.textContent = `${formatNumber(Math.min(...weights))} / ${formatNumber(Math.max(...weights))} kg`;

        const measParts = [];
        if (latest.arm) measParts.push(`B:${formatNumber(latest.arm)}`);
        if (latest.waist) measParts.push(`C:${formatNumber(latest.waist)}`);
        if (latest.glute) measParts.push(`G:${formatNumber(latest.glute)}`);
        if (latest.chest) measParts.push(`P:${formatNumber(latest.chest)}`);
        measEl.textContent = measParts.length > 0 ? measParts.join(' • ') : 'Só peso';

        const chartSessions = [...logs].reverse().map((l) => ({
          date: l.date || (l.dateKey ? `${l.dateKey}T12:00:00` : ''),
          maxWeight: parseWeight(l.weight)
        }));
        renderSvgChart('bodyweight-chart-box', chartSessions, 'weight');
      }
    }

    if (asListEl) {
      if (assessments.length === 0) {
        asListEl.innerHTML = `<div style="font-size:0.78rem;color:var(--text-muted);">Nenhuma avaliação física registrada ainda.</div>`;
      } else {
        const renderedAs = await Promise.all(
          assessments.map(async (as) => {
            let thumbHtml = '';
            if (as.photoId && window.MediaStore) {
              const ph = await window.MediaStore.getPhotoById(as.photoId);
              if (ph?.dataUrl) {
                thumbHtml = `<img src="${escapeHtml(ph.dataUrl)}" alt="Avaliação" style="width:64px;height:64px;object-fit:cover;border-radius:8px;margin-top:6px;" />`;
              }
            }
            const badges = [];
            if (as.weight) badges.push(`<span class="badge badge-pr">⚖️ ${formatNumber(as.weight)}kg</span>`);
            if (as.bodyFatPct) badges.push(`<span class="badge">🔥 BF ${formatNumber(as.bodyFatPct)}%</span>`);
            if (as.leanMassKg) badges.push(`<span class="badge">💪 MM ${formatNumber(as.leanMassKg)}kg</span>`);
            if (as.fatMassKg) badges.push(`<span class="badge">📉 MG ${formatNumber(as.fatMassKg)}kg</span>`);
            if (as.bmrKcal) badges.push(`<span class="badge">⚡ TMB ${as.bmrKcal}</span>`);
            if (as.arm) badges.push(`<span class="badge">Braço ${formatNumber(as.arm)}cm</span>`);
            if (as.chest) badges.push(`<span class="badge">Peito ${formatNumber(as.chest)}cm</span>`);
            if (as.waist) badges.push(`<span class="badge">Cintura ${formatNumber(as.waist)}cm</span>`);
            if (as.hip) badges.push(`<span class="badge">Quadril ${formatNumber(as.hip)}cm</span>`);
            if (as.glute) badges.push(`<span class="badge">Glúteo ${formatNumber(as.glute)}cm</span>`);
            if (as.thigh) badges.push(`<span class="badge">Coxa ${formatNumber(as.thigh)}cm</span>`);
            if (as.calf) badges.push(`<span class="badge">Panturrilha ${formatNumber(as.calf)}cm</span>`);

            const titlePrefix = as.title ? `${as.title} · ` : '';
            const summaryText = as.summary || as.summaryText || as.notes || '';

            return `
              <div class="catalog-item" style="margin-top:8px;">
                <div style="flex:1;min-width:0;">
                  <div style="font-size:0.76rem;color:var(--accent);font-weight:700;">${escapeHtml(titlePrefix + formatShortDate(as.dateKey || as.date))}</div>
                  <div class="catalog-badges">${badges.join('')}</div>
                  ${summaryText ? `<div style="font-size:0.78rem;color:var(--text-secondary);margin-top:5px;">${escapeHtml(summaryText)}</div>` : ''}
                  ${thumbHtml}
                </div>
                <button type="button" class="icon-btn" style="width:32px;height:32px;" onclick="deleteAssessmentEntry('${escapeHtml(as.id)}')">🗑️</button>
              </div>
            `;
          })
        );
        asListEl.innerHTML = renderedAs.join('');
      }
    }

    if (listEl) {
      if (logs.length === 0) {
        listEl.innerHTML = `<div class="empty-state"><h4>Sem registros corporais</h4><p>Adicione seu peso acima para ver o gráfico.</p></div>`;
      } else {
        listEl.innerHTML = logs
          .map((l) => {
            const badges = [`<span class="badge badge-pr">⚖️ ${formatNumber(l.weight)} kg</span>`];
            if (l.arm) badges.push(`<span class="badge">Braço: ${formatNumber(l.arm)}cm</span>`);
            if (l.chest) badges.push(`<span class="badge">Peito: ${formatNumber(l.chest)}cm</span>`);
            if (l.waist) badges.push(`<span class="badge">Cintura: ${formatNumber(l.waist)}cm</span>`);
            if (l.hip) badges.push(`<span class="badge">Quadril: ${formatNumber(l.hip)}cm</span>`);
            if (l.glute) badges.push(`<span class="badge">Glúteo: ${formatNumber(l.glute)}cm</span>`);
            if (l.thigh) badges.push(`<span class="badge">Coxa: ${formatNumber(l.thigh)}cm</span>`);
            const dateLabel = l.title
              ? `${l.title} · ${formatShortDate(l.dateKey || l.date)}`
              : formatFullDate(l.date || l.dateKey);
            return `
              <div class="catalog-item" style="margin-bottom:8px;">
                <div>
                  <div style="font-size:0.76rem;color:var(--accent);font-weight:700;">${escapeHtml(dateLabel)}</div>
                  <div class="catalog-badges">${badges.join('')}</div>
                </div>
                <button type="button" class="icon-btn" style="width:32px;height:32px;" onclick="deleteBodyLogEntry('${escapeHtml(l.id)}')">🗑️</button>
              </div>
            `;
          })
          .join('');
      }
    }
  }

  // ============================================================================
  // ABA 3: SUB-ABA D (FOTOS ANTES × DEPOIS + MEDIASTORE + CLOUDSYNC)
  // ============================================================================

  async function handlePhotoUpload(event) {
    const file = event.target.files?.[0];
    if (!file || !window.MediaStore) return;

    const prof = getActiveProfile();
    const angle = document.getElementById('photo-angle-select')?.value || 'front';
    const dateKey = document.getElementById('photo-date-input')?.value || toLocalDateKey(new Date());
    const note = (document.getElementById('photo-note-input')?.value || '').trim();
    const syncCloud = Boolean(document.getElementById('photo-cloud-toggle')?.checked);

    try {
      showToast('Comprimindo e salvando foto...', '📸');
      const compressed = await window.MediaStore.compressImageFile(file, { maxWidth: 900, quality: 0.72 });
      const saved = await window.MediaStore.savePhoto({
        profileId: prof.id,
        dateKey,
        angle,
        dataUrl: compressed.dataUrl,
        note,
        synced: false
      });

      if (syncCloud && window.CloudSync && window.CloudSync.isConfigured()) {
        const res = await window.CloudSync.pushPhoto(prof.id, saved);
        if (res?.ok) {
          await window.MediaStore.markSynced(saved.id, true);
          showToast('Foto salva localmente e na nuvem!', '☁️');
        } else {
          showToast('Foto salva no aparelho (nuvem indisponível).', '📱');
        }
      } else {
        showToast('Foto salva no aparelho!', '📸');
      }

      const noteInp = document.getElementById('photo-note-input');
      if (noteInp) noteInp.value = '';
      renderPhotosTab();
    } catch (err) {
      alert('Não foi possível processar a foto: ' + (err?.message || err));
    } finally {
      event.target.value = '';
    }
  }

  async function pullPhotosFromCloud() {
    if (!window.CloudSync || !window.CloudSync.isConfigured()) {
      alert('Configure o Firebase em Ajustes para baixar fotos da nuvem.');
      return;
    }
    const prof = getActiveProfile();
    showToast('Buscando fotos na nuvem...', '☁️');
    const remotePhotos = await window.CloudSync.pullPhotos(prof.id);
    let added = 0;
    for (const ph of remotePhotos) {
      if (!ph?.id || !ph?.dataUrl) continue;
      const existing = await window.MediaStore.getPhotoById(ph.id);
      if (!existing) {
        await window.MediaStore.savePhoto({ ...ph, profileId: prof.id, synced: true });
        added++;
      }
    }
    renderPhotosTab();
    showToast(added > 0 ? `${added} foto(s) baixada(s) da nuvem!` : 'Nenhuma foto nova na nuvem.', '☁️');
  }

  async function deletePhotoEntry(photoId) {
    if (!confirm('Excluir esta foto do aparelho?')) return;
    await window.MediaStore.deletePhoto(photoId);
    if (compareBeforePhotoId === photoId) compareBeforePhotoId = '';
    if (compareAfterPhotoId === photoId) compareAfterPhotoId = '';
    renderPhotosTab();
    showToast('Foto removida', '🗑️');
  }

  function setPhotoAngleFilter(angle) {
    photoAngleFilter = angle;
    renderPhotosTab();
  }

  function updatePhotoCompareSelection() {
    compareBeforePhotoId = document.getElementById('compare-before-select')?.value || '';
    compareAfterPhotoId = document.getElementById('compare-after-select')?.value || '';
    renderPhotoCompareStage();
  }

  function assignPhotoToCompare(slot, photoId) {
    if (slot === 'before') compareBeforePhotoId = photoId;
    else compareAfterPhotoId = photoId;
    renderPhotosTab();
  }

  function renderPhotoCompareStage() {
    const stageEl = document.getElementById('photos-compare-stage');
    if (!stageEl) return;

    const renderSlot = (photoId, label) => {
      const ph = cachedPhotosList.find((p) => p.id === photoId);
      if (!ph) {
        return `<div class="compare-slot" style="align-items:center;justify-content:center;color:var(--text-muted);font-size:0.78rem;padding:10px;text-align:center;">Selecione "${escapeHtml(label)}"</div>`;
      }
      return `
        <div class="compare-slot">
          <img src="${escapeHtml(ph.dataUrl)}" alt="${escapeHtml(label)}" />
          <div class="compare-slot-meta">
            <strong>${escapeHtml(label)}</strong> • ${escapeHtml(formatShortDate(ph.dateKey))}<br/>
            <span>${escapeHtml(ANGLE_LABELS[ph.angle] || ph.angle)}</span>
          </div>
        </div>
      `;
    };

    stageEl.innerHTML = renderSlot(compareBeforePhotoId, 'Antes') + renderSlot(compareAfterPhotoId, 'Depois');
  }

  async function renderPhotosTab() {
    const prof = getActiveProfile();
    const dateInp = document.getElementById('photo-date-input');
    if (dateInp && !dateInp.value) dateInp.value = toLocalDateKey(new Date());

    if (!window.MediaStore) return;
    const allPhotos = await window.MediaStore.listPhotos(prof.id, 'all');
    cachedPhotosList = allPhotos;

    if (!compareBeforePhotoId && allPhotos.length > 0) compareBeforePhotoId = allPhotos[allPhotos.length - 1].id;
    if (!compareAfterPhotoId && allPhotos.length > 0) compareAfterPhotoId = allPhotos[0].id;

    // Filter chips
    const chipsEl = document.getElementById('photo-angle-filter-chips');
    if (chipsEl) {
      const angles = [
        ['all', 'Todas'],
        ['front', 'Frente'],
        ['side', 'Lateral'],
        ['back', 'Costas'],
        ['assessment', 'Avaliação']
      ];
      chipsEl.innerHTML = angles
        .map(([val, lbl]) => `<button type="button" class="chip ${photoAngleFilter === val ? 'active' : ''}" aria-pressed="${photoAngleFilter === val ? 'true' : 'false'}" onclick="setPhotoAngleFilter('${val}')">${lbl}</button>`)
        .join('');
    }

    // Compare dropdowns
    const controlsEl = document.getElementById('photos-compare-controls');
    if (controlsEl) {
      const optionsHtml = allPhotos
        .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(formatShortDate(p.dateKey))} (${escapeHtml(ANGLE_LABELS[p.angle] || p.angle)})</option>`)
        .join('');
      controlsEl.innerHTML = `
        <div>
          <label class="form-label" for="compare-before-select">Foto Antes</label>
          <select id="compare-before-select" class="form-select" onchange="updatePhotoCompareSelection()">
            <option value="">Selecionar...</option>
            ${optionsHtml}
          </select>
        </div>
        <div>
          <label class="form-label" for="compare-after-select">Foto Depois</label>
          <select id="compare-after-select" class="form-select" onchange="updatePhotoCompareSelection()">
            <option value="">Selecionar...</option>
            ${optionsHtml}
          </select>
        </div>
      `;
      const bSel = document.getElementById('compare-before-select');
      const aSel = document.getElementById('compare-after-select');
      if (bSel && compareBeforePhotoId) bSel.value = compareBeforePhotoId;
      if (aSel && compareAfterPhotoId) aSel.value = compareAfterPhotoId;
    }

    renderPhotoCompareStage();

    // Gallery
    const filtered = photoAngleFilter === 'all' ? allPhotos : allPhotos.filter((p) => p.angle === photoAngleFilter);
    const gridEl = document.getElementById('photos-gallery-grid');
    if (!gridEl) return;

    if (filtered.length === 0) {
      gridEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h4>Nenhuma foto encontrada</h4><p>Adicione sua primeira foto acima para acompanhar sua transformação.</p></div>`;
      return;
    }

    gridEl.innerHTML = filtered
      .map((ph) => `
        <div class="photo-card">
          <img src="${escapeHtml(ph.dataUrl)}" alt="Foto evolução" />
          <div class="photo-card-body">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="color:var(--accent);">${escapeHtml(formatShortDate(ph.dateKey))}</strong>
              <span>${ph.synced ? '☁️' : '📱'}</span>
            </div>
            <div style="color:var(--text-secondary);margin:2px 0;">${escapeHtml(ANGLE_LABELS[ph.angle] || ph.angle)}</div>
            ${ph.note ? `<div style="color:#cbd5e1;font-size:0.71rem;margin-bottom:5px;">${escapeHtml(ph.note)}</div>` : ''}
            <div style="display:flex;gap:4px;margin-top:4px;">
              <button type="button" class="rest-chip-btn" style="flex:1;" onclick="assignPhotoToCompare('before', '${escapeHtml(ph.id)}')">Antes</button>
              <button type="button" class="rest-chip-btn" style="flex:1;" onclick="assignPhotoToCompare('after', '${escapeHtml(ph.id)}')">Depois</button>
              <button type="button" class="rest-chip-btn" style="color:#fca5a5;" onclick="deletePhotoEntry('${escapeHtml(ph.id)}')">🗑️</button>
            </div>
          </div>
        </div>
      `)
      .join('');
  }

  // ============================================================================
  // ABA 4: CATÁLOGO DE EXERCÍCIOS + CRIAR PERSONALIZADO
  // ============================================================================

  function renderChipBar(containerId, items, activeItem, onClickFnName) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = (items || [])
      .map((item, idx) => `<button type="button" class="chip ${item === activeItem ? 'active' : ''}" aria-pressed="${item === activeItem ? 'true' : 'false'}" onclick="${onClickFnName}(${idx})">${escapeHtml(item)}</button>`)
      .join('');
  }

  function onSelectCatalogCategoryIdx(idx) {
    selectedCatalogCategory = (window.CALISTENIA_CATEGORIES || ['Todos'])[idx] || 'Todos';
    renderExercisesTab();
  }

  function onSelectCatalogMuscleIdx(idx) {
    selectedCatalogMuscle = (window.MUSCLE_GROUPS || ['Todos'])[idx] || 'Todos';
    renderExercisesTab();
  }

  function onSelectPickerCategoryIdx(idx) {
    selectedPickerCategory = (window.CALISTENIA_CATEGORIES || ['Todos'])[idx] || 'Todos';
    renderPickerChips();
    renderPickerExerciseList();
  }

  function onSelectPickerMuscleIdx(idx) {
    selectedPickerMuscle = (window.MUSCLE_GROUPS || ['Todos'])[idx] || 'Todos';
    renderPickerChips();
    renderPickerExerciseList();
  }

  function renderExercisesTab() {
    renderChipBar('catalog-category-chips', window.CALISTENIA_CATEGORIES, selectedCatalogCategory, 'onSelectCatalogCategoryIdx');
    renderChipBar('catalog-muscle-chips', window.MUSCLE_GROUPS, selectedCatalogMuscle, 'onSelectCatalogMuscleIdx');
    renderExerciseCatalog();
  }

  function renderExerciseCatalog() {
    const search = (document.getElementById('catalog-search-input')?.value || '').trim().toLowerCase();
    const listEl = document.getElementById('catalog-list');
    if (!listEl) return;

    const filtered = getAllExercises().filter((ex) => {
      const catMatch = selectedCatalogCategory === 'Todos' || ex.category === selectedCatalogCategory;
      const muscMatch = selectedCatalogMuscle === 'Todos' || ex.muscle === selectedCatalogMuscle;
      const searchMatch = !search ||
        ex.name.toLowerCase().includes(search) ||
        (ex.muscle || '').toLowerCase().includes(search) ||
        (ex.equipment || '').toLowerCase().includes(search);
      return catMatch && muscMatch && searchMatch;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <h4>Nenhum exercício encontrado</h4>
          <p>Ajuste os filtros ou crie um exercício personalizado.</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="openCustomExerciseModal()">+ Criar Exercício</button>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map((ex) => {
        const pr = getExercisePRs(ex.id);
        const isCustom = ex.id.startsWith('custom_');
        const type = getExerciseTrackingType(ex);
        const typeLabel = type === 'time' ? 'Tempo (s)' : type === 'reps' ? 'Reps' : 'Carga × Reps';
        const catClass = ex.category === 'Calistenia Casa' ? 'badge-cali' : ex.category === 'Isometria & Core' ? 'badge-iso' : '';

        let prBadgeHtml = '';
        if (type === 'time' && pr.maxSeconds > 0) prBadgeHtml = `<span class="badge badge-pr">🏆 PR: ${pr.maxSeconds}s</span>`;
        else if (type === 'reps' && pr.maxReps > 0) prBadgeHtml = `<span class="badge badge-pr">🏆 PR: ${pr.maxReps} reps</span>`;
        else if (pr.maxWeight > 0) prBadgeHtml = `<span class="badge badge-pr">🏆 PR: ${formatNumber(pr.maxWeight)}kg × ${pr.maxWeightReps}</span>`;

        const trailHtml = Array.isArray(ex.progressionChain) && ex.progressionChain.length > 0
          ? `<div class="progression-trail">${ex.progressionChain.map((step) => `<span class="progression-step">${escapeHtml(step)}</span>`).join('<span>→</span>')}</div>`
          : '';

        return `
          <div class="catalog-item">
            <div style="flex:1;min-width:0;">
              <div class="catalog-item-title">${escapeHtml(ex.name)}</div>
              <div class="catalog-badges">
                <span class="badge ${catClass}">${escapeHtml(ex.category || 'Academia')}</span>
                <span class="badge badge-muscle">${escapeHtml(ex.muscle)}</span>
                <span class="badge">${escapeHtml(ex.equipment)}</span>
                <span class="badge">${escapeHtml(typeLabel)}</span>
                ${prBadgeHtml}
              </div>
              ${trailHtml}
              ${ex.safetyTip ? `<div class="safety-tip-box">🛡️ ${escapeHtml(ex.safetyTip)}</div>` : ''}
            </div>
            <div style="display:flex;gap:5px;flex-shrink:0;">
              <button type="button" class="icon-btn" style="width:34px;height:34px;" title="Como fazer" onclick="openExerciseGuide('${escapeHtml(ex.id)}')">📖</button>
              <button type="button" class="icon-btn" style="width:34px;height:34px;" onclick="openQuickExerciseHistory('${escapeHtml(ex.id)}')">📊</button>
              ${isCustom ? `<button type="button" class="icon-btn" style="width:34px;height:34px;" onclick="deleteCustomExercise('${escapeHtml(ex.id)}')">🗑️</button>` : ''}
            </div>
          </div>
        `;
      })
      .join('');
  }

  function openCustomExerciseModal(fromPicker = false) {
    openCustomExFromPicker = fromPicker;
    document.getElementById('custom-ex-name').value = '';
    document.getElementById('custom-ex-safety').value = '';

    const catSel = document.getElementById('custom-ex-category');
    catSel.innerHTML = (window.CALISTENIA_CATEGORIES || []).filter((c) => c !== 'Todos')
      .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join('');

    const muscSel = document.getElementById('custom-ex-muscle');
    muscSel.innerHTML = (window.MUSCLE_GROUPS || []).filter((m) => m !== 'Todos')
      .map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`)
      .join('');

    const eqSel = document.getElementById('custom-ex-equipment');
    eqSel.innerHTML = (window.EQUIPMENT_TYPES || [])
      .map((eq) => `<option value="${escapeHtml(eq)}">${escapeHtml(eq)}</option>`)
      .join('');

    openModal('modal-custom-exercise');
  }

  function saveCustomExercise() {
    const name = document.getElementById('custom-ex-name').value.trim();
    const category = document.getElementById('custom-ex-category').value;
    const trackingType = document.getElementById('custom-ex-tracking').value;
    const muscle = document.getElementById('custom-ex-muscle').value;
    const equipment = document.getElementById('custom-ex-equipment').value;
    const defaultRest = parseInt(document.getElementById('custom-ex-rest').value, 10) || 90;
    const safetyTip = document.getElementById('custom-ex-safety').value.trim();

    if (!name) {
      alert('Digite o nome do exercício.');
      return;
    }

    const newEx = {
      id: 'custom_' + Date.now(),
      name,
      category,
      trackingType,
      muscle,
      equipment,
      defaultRest,
      safetyTip
    };

    const prof = getActiveProfile();
    prof.customExercises.unshift(newEx);
    persistProfileChanges();
    closeModal('modal-custom-exercise');
    showToast(`Exercício "${name}" criado!`, '💪');

    if (openCustomExFromPicker) {
      renderPickerExerciseList();
      selectExerciseFromPicker(newEx.id);
    } else {
      renderExerciseCatalog();
    }
  }

  function deleteCustomExercise(exId) {
    if (!confirm('Remover este exercício personalizado?')) return;
    const prof = getActiveProfile();
    prof.customExercises = prof.customExercises.filter((e) => e.id !== exId);
    persistProfileChanges();
    renderExerciseCatalog();
  }

  function openQuickExerciseHistory(exerciseId) {
    const ex = getExerciseById(exerciseId);
    const pr = getExercisePRs(exerciseId);
    const type = pr.trackingType;
    document.getElementById('modal-ex-history-title').textContent = ex.name;

    const body = document.getElementById('modal-ex-history-body');
    if (pr.sessions.length === 0) {
      body.innerHTML = `<div class="empty-state"><h4>Ainda sem registros</h4><p>Você ainda não concluiu séries para <strong>${escapeHtml(ex.name)}</strong>.</p></div>`;
    } else {
      const sessionsHtml = [...pr.sessions].reverse().slice(0, 10).map((s) => {
        const setsStr = s.sets.map((st, idx) => {
          if (type === 'time') return `${idx + 1}ª: ${parseTimeToSeconds(st.seconds ?? st.reps)}s`;
          if (type === 'reps') return `${idx + 1}ª: ${st.reps}r`;
          return `${idx + 1}ª: ${formatNumber(st.weight)}kg×${st.reps}`;
        }).join(' | ');
        return `
          <div style="padding: 9px 0; border-bottom: 1px solid var(--border-subtle);">
            <div style="font-size: 0.75rem; color: var(--accent); font-weight: 700;">${escapeHtml(formatFullDate(s.date))}</div>
            <div style="font-size: 0.84rem; color: var(--text-primary); margin-top: 2px;">${escapeHtml(setsStr)}</div>
          </div>
        `;
      }).join('');
      body.innerHTML = `<div>${sessionsHtml}</div>`;
    }
    openModal('modal-exercise-history');
  }

  // ============================================================================
  // BUILDER DE FICHAS & SELETOR DE EXERCÍCIOS
  // ============================================================================

  function openRoutineModal(routineId = null) {
    editingRoutineId = routineId;
    const prof = getActiveProfile();
    const routine = routineId ? prof.routines.find((r) => r.id === routineId) : null;

    document.getElementById('modal-routine-title').textContent = routine ? 'Editar Ficha' : 'Nova Ficha de Treino';
    document.getElementById('routine-name-input').value = routine ? routine.name : '';
    document.getElementById('routine-tag-input').value = routine ? routine.tag : 'Treino';
    document.getElementById('routine-color-input').value = routine?.color || '#10b981';
    document.getElementById('routine-env-input').value = routine?.environment || 'casa';

    routineBuilderExercises = routine ? deepClone(routine.exercises || []) : [];
    renderRoutineBuilderExercises();
    openModal('modal-routine');
  }

  function renderRoutineBuilderExercises() {
    const container = document.getElementById('routine-builder-exercises');
    if (routineBuilderExercises.length === 0) {
      container.innerHTML = `<div class="empty-state" style="padding: 16px;"><p style="margin: 0;">Toque em "+ Adicionar Exercício" acima.</p></div>`;
      return;
    }

    const prof = getActiveProfile();
    container.innerHTML = routineBuilderExercises
      .map((item, idx) => {
        const ex = getExerciseById(item.exerciseId);
        const focusVal = item.focusNote ?? prof.exerciseNotes?.[item.exerciseId] ?? ex.defaultNote ?? '';
        return `
          <div class="builder-ex-row">
            <div class="builder-ex-top">
              <span>${idx + 1}. ${escapeHtml(ex.name)}</span>
              <div style="display: flex; gap: 4px;">
                <button type="button" class="rest-chip-btn" onclick="moveBuilderExercise(${idx}, -1)">↑</button>
                <button type="button" class="rest-chip-btn" onclick="moveBuilderExercise(${idx}, 1)">↓</button>
                <button type="button" class="rest-chip-btn" style="color: #fca5a5;" onclick="removeBuilderExercise(${idx})">✕</button>
              </div>
            </div>
            <div class="builder-ex-inputs">
              <div><label>Séries Alvo</label><input type="number" min="1" max="15" value="${item.targetSets || 3}" oninput="updateBuilderExField(${idx}, 'targetSets', this.value)" /></div>
              <div><label>Reps / Tempo</label><input type="text" value="${escapeHtml(item.targetReps || '10')}" oninput="updateBuilderExField(${idx}, 'targetReps', this.value)" /></div>
              <div><label>Descanso (s)</label><input type="number" step="15" value="${item.restSeconds || 90}" oninput="updateBuilderExField(${idx}, 'restSeconds', this.value)" /></div>
            </div>
            <div style="margin-top: 6px;">
              <input type="text" class="ex-note-input" style="margin-bottom: 0;" placeholder="🎯 Foco / Observação..." value="${escapeHtml(focusVal)}" oninput="updateBuilderExField(${idx}, 'focusNote', this.value)" />
            </div>
          </div>
        `;
      })
      .join('');
  }

  function updateBuilderExField(idx, field, val) {
    if (!routineBuilderExercises[idx]) return;
    if (field === 'targetReps' || field === 'focusNote') routineBuilderExercises[idx][field] = val;
    else routineBuilderExercises[idx][field] = parseInt(val, 10) || 1;
  }

  function moveBuilderExercise(idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= routineBuilderExercises.length) return;
    const temp = routineBuilderExercises[idx];
    routineBuilderExercises[idx] = routineBuilderExercises[target];
    routineBuilderExercises[target] = temp;
    renderRoutineBuilderExercises();
  }

  function removeBuilderExercise(idx) {
    routineBuilderExercises.splice(idx, 1);
    renderRoutineBuilderExercises();
  }

  function saveRoutineFromModal() {
    const name = document.getElementById('routine-name-input').value.trim();
    const tag = document.getElementById('routine-tag-input').value.trim() || 'Ficha';
    const color = document.getElementById('routine-color-input').value;
    const environment = document.getElementById('routine-env-input').value || 'casa';

    if (!name) { alert('Digite um nome para a ficha.'); return; }
    if (routineBuilderExercises.length === 0) { alert('Adicione pelo menos 1 exercício.'); return; }

    const prof = getActiveProfile();
    routineBuilderExercises.forEach((item) => {
      if (typeof item.focusNote === 'string' && item.focusNote.trim() !== '') {
        prof.exerciseNotes[item.exerciseId] = item.focusNote.trim();
      }
    });

    if (editingRoutineId) {
      const idx = prof.routines.findIndex((r) => r.id === editingRoutineId);
      if (idx >= 0) {
        prof.routines[idx] = { ...prof.routines[idx], name, tag, color, environment, exercises: routineBuilderExercises };
      }
    } else {
      prof.routines.push({ id: 'rt_' + Date.now(), name, tag, color, environment, exercises: routineBuilderExercises });
    }

    persistProfileChanges();
    closeModal('modal-routine');
    renderDashboard();
    showToast('Ficha salva!', '💾');
  }

  function deleteRoutine(routineId) {
    const prof = getActiveProfile();
    const rt = prof.routines.find((r) => r.id === routineId);
    if (!rt) return;
    if (!confirm(`Excluir a ficha "${rt.name}"? (Seu histórico não será apagado)`)) return;
    prof.routines = prof.routines.filter((r) => r.id !== routineId);
    persistProfileChanges();
    renderDashboard();
    showToast('Ficha removida', '🗑️');
  }

  function openExercisePickerForRoutine() {
    pickerMode = 'routineBuilder';
    document.getElementById('picker-save-to-routine-box').style.display = 'none';
    openExercisePickerCommon();
  }

  function openExercisePickerForActiveWorkout() {
    pickerMode = 'activeWorkout';
    const hasOrigin = Boolean(activeWorkout?.routineId);
    document.getElementById('picker-save-to-routine-box').style.display = hasOrigin ? 'block' : 'none';
    document.getElementById('picker-save-to-routine-check').checked = false;
    openExercisePickerCommon();
  }

  function renderPickerChips() {
    renderChipBar('picker-category-chips', window.CALISTENIA_CATEGORIES, selectedPickerCategory, 'onSelectPickerCategoryIdx');
    renderChipBar('picker-muscle-chips', window.MUSCLE_GROUPS, selectedPickerMuscle, 'onSelectPickerMuscleIdx');
  }

  function openExercisePickerCommon() {
    selectedPickerCategory = 'Todos';
    selectedPickerMuscle = 'Todos';
    document.getElementById('picker-search-input').value = '';
    renderPickerChips();
    renderPickerExerciseList();
    openModal('modal-exercise-picker');
  }

  function renderPickerExerciseList() {
    const search = (document.getElementById('picker-search-input')?.value || '').trim().toLowerCase();
    const listEl = document.getElementById('picker-exercise-list');
    const filtered = getAllExercises().filter((ex) => {
      const catMatch = selectedPickerCategory === 'Todos' || ex.category === selectedPickerCategory;
      const muscMatch = selectedPickerMuscle === 'Todos' || ex.muscle === selectedPickerMuscle;
      const searchMatch = !search || ex.name.toLowerCase().includes(search) || (ex.muscle || '').toLowerCase().includes(search);
      return catMatch && muscMatch && searchMatch;
    });

    listEl.innerHTML = filtered
      .map((ex) => `
        <div class="catalog-item" style="cursor: pointer;" onclick="selectExerciseFromPicker('${escapeHtml(ex.id)}')">
          <div>
            <div class="catalog-item-title">${escapeHtml(ex.name)}</div>
            <div class="catalog-badges">
              <span class="badge">${escapeHtml(ex.category || 'Academia')}</span>
              <span class="badge badge-muscle">${escapeHtml(ex.muscle)}</span>
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;align-items:center;">
            <button type="button" class="icon-btn" style="width:34px;height:34px;" title="Como fazer" onclick="event.stopPropagation(); openExerciseGuide('${escapeHtml(ex.id)}')">📖</button>
            <button type="button" class="btn btn-sm btn-primary">+ Escolher</button>
          </div>
        </div>
      `)
      .join('');
  }

  function selectExerciseFromPicker(exerciseId) {
    const exInfo = getExerciseById(exerciseId);
    const prof = getActiveProfile();
    const type = getExerciseTrackingType(exInfo);
    const defaultTarget = type === 'time' ? '30s' : '10 a 12';

    if (pickerMode === 'routineBuilder') {
      routineBuilderExercises.push({
        exerciseId,
        targetSets: 3,
        targetReps: defaultTarget,
        restSeconds: exInfo.defaultRest || prof.settings.defaultRest,
        focusNote: prof.exerciseNotes?.[exerciseId] || exInfo.defaultNote || ''
      });
      renderRoutineBuilderExercises();
      closeModal('modal-exercise-picker');
      showToast(`${exInfo.name} adicionado na ficha!`, '✓');
    } else if (pickerMode === 'activeWorkout' && activeWorkout) {
      const lastSession = getLastSessionForExercise(exerciseId);
      const sets = [0, 1, 2].map((i) => {
        const prevSet = lastSession?.sets?.[i] || lastSession?.sets?.[lastSession.sets.length - 1] || null;
        return {
          type: 'N',
          weight: prevSet?.weight ? String(prevSet.weight) : '',
          reps: prevSet?.reps ? String(prevSet.reps) : '',
          seconds: prevSet?.seconds ? String(prevSet.seconds) : '',
          prevText: prevSet
            ? (type === 'time' ? `${prevSet.seconds || 30}s` : `${formatNumber(prevSet.weight)}kg × ${prevSet.reps}`)
            : `Meta: ${defaultTarget}`,
          prevWeight: prevSet?.weight ? String(prevSet.weight) : '',
          prevReps: prevSet?.reps ? String(prevSet.reps) : '12',
          prevSeconds: prevSet?.seconds ? String(prevSet.seconds) : '30',
          completed: false,
          isPR: false
        };
      });

      activeWorkout.exercises.push({
        exerciseId,
        targetSets: 3,
        targetReps: defaultTarget,
        restSeconds: exInfo.defaultRest || prof.settings.defaultRest,
        feedback: '',
        feedbackNote: '',
        sets
      });

      const saveToRoutine = document.getElementById('picker-save-to-routine-check')?.checked;
      if (saveToRoutine && activeWorkout.routineId) {
        const rt = prof.routines.find((r) => r.id === activeWorkout.routineId);
        if (rt && !rt.exercises.some((e) => e.exerciseId === exerciseId)) {
          rt.exercises.push({
            exerciseId,
            targetSets: 3,
            targetReps: defaultTarget,
            restSeconds: exInfo.defaultRest || prof.settings.defaultRest,
            focusNote: prof.exerciseNotes?.[exerciseId] || exInfo.defaultNote || ''
          });
          persistProfileChanges();
        }
      }

      saveActiveWorkoutLocal();
      renderActiveWorkout();
      closeModal('modal-exercise-picker');
      showToast(`${exInfo.name} adicionado!`, '💪');
    } else if (pickerMode === 'historyEdit' && editingHistoryDraft) {
      editingHistoryDraft.exercises = editingHistoryDraft.exercises || [];
      editingHistoryDraft.exercises.push(buildHistoryDraftExerciseFromRoutineItem({
        exerciseId,
        targetSets: 3,
        targetReps: defaultTarget,
        restSeconds: exInfo.defaultRest || prof.settings.defaultRest || 90
      }));
      renderEditHistoryModalBody();
      closeModal('modal-exercise-picker');
      showToast(`${exInfo.name} adicionado ao treino!`, '💪');
    }
  }

  // ============================================================================
  // ABA 5: AJUSTES (PERFIL, FIREBASE CLOUD SYNC, CRONÔMETRO, BACKUP, VERSION CHECK)
  // ============================================================================

  function renderSettingsTab() {
    const prof = getActiveProfile();
    document.getElementById('prof-name-input').value = prof.name || '';
    document.getElementById('prof-pin-input').value = prof.pin || '1234';
    document.getElementById('prof-height-input').value = prof.heightCm || '';
    document.getElementById('prof-init-weight-input').value = prof.initialWeightKg || '';
    document.getElementById('prof-goal-input').value = prof.goal || '';
    document.getElementById('prof-weekly-goal-input').value = prof.weeklyGoal || 4;
    document.getElementById('prof-goal-mode-select').value = prof.goalMode === 'days' ? 'days' : 'sessions';

    const offGrid = document.getElementById('prof-offdays-grid');
    const offDays = Array.isArray(prof.defaultOffDays) ? prof.defaultOffDays : [];
    if (offGrid) {
      offGrid.innerHTML = WEEKDAY_SHORT.map((lbl, idx) => `
        <label class="offday-chip">
          <input type="checkbox" id="offday-chk-${idx}" ${offDays.includes(idx) ? 'checked' : ''} />
          <span>${lbl}</span>
        </label>
      `).join('');
    }

    const cfg = getCloudCfgSafe();
    document.getElementById('cloud-db-url-input').value = cfg.databaseURL || '';
    document.getElementById('cloud-couple-code-input').value = cfg.coupleCode || 'PEDRO-GABI';

    document.getElementById('setting-auto-rest').checked = Boolean(prof.settings.autoRest);
    document.getElementById('setting-sound-rest').checked = Boolean(prof.settings.soundRest);
    document.getElementById('setting-default-rest').value = String(prof.settings.defaultRest || 90);

    const verEl = document.getElementById('settings-routine-version');
    if (verEl) verEl.textContent = String(prof.routineVersion || coupleData.routineVersion || 1);

    syncThemePickerUI(prof.theme || 'tangolo-mango');
    syncAvatarCustomizerUI(prof);
    updateBackupSummary();
    if (window.CloudSync) handleSyncStatusChange(window.CloudSync.getStatus());
  }

  function saveProfileSettings() {
    const prof = getActiveProfile();
    const name = document.getElementById('prof-name-input').value.trim();
    const pin = document.getElementById('prof-pin-input').value.trim();
    const heightCm = parseInt(document.getElementById('prof-height-input').value, 10) || prof.heightCm;
    const initialWeightKg = parseWeight(document.getElementById('prof-init-weight-input').value) || prof.initialWeightKg;
    const goal = document.getElementById('prof-goal-input').value.trim();
    const weeklyGoal = Math.max(1, Math.min(14, parseInt(document.getElementById('prof-weekly-goal-input').value, 10) || 4));
    const goalMode = document.getElementById('prof-goal-mode-select').value === 'days' ? 'days' : 'sessions';

    if (pin && !/^\d{4}$/.test(pin)) {
      alert('O PIN deve conter exatamente 4 dígitos numéricos.');
      return;
    }

    const defaultOffDays = [];
    for (let i = 0; i < 7; i++) {
      if (document.getElementById(`offday-chk-${i}`)?.checked) defaultOffDays.push(i);
    }

    prof.name = name || prof.name;
    if (pin) prof.pin = pin;
    prof.heightCm = heightCm;
    prof.initialWeightKg = initialWeightKg;
    prof.goal = goal;
    prof.weeklyGoal = weeklyGoal;
    prof.goalMode = goalMode;
    prof.defaultOffDays = defaultOffDays;

    persistProfileChanges();
    updateHeaderProfile();
    renderDashboard();
    showToast('Configurações do perfil salvas!', '👤');
  }

  async function saveAndConnectCloud() {
    const databaseURL = (document.getElementById('cloud-db-url-input')?.value || '').trim().replace(/\/+$/, '');
    const coupleCode = (document.getElementById('cloud-couple-code-input')?.value || '').trim() || 'PEDRO-GABI';

    if (databaseURL && !/^https:\/\/.+/.test(databaseURL)) {
      alert('A URL do Firebase deve começar com https://');
      return;
    }

    deviceSession.coupleCode = coupleCode;
    saveDeviceSession();

    if (window.CloudSync) {
      window.CloudSync.setConfig({ databaseURL, coupleCode });
      if (window.CloudSync.isConfigured()) {
        window.CloudSync.startLiveSync();
        await window.CloudSync.pullAll();
        showToast('Conectado ao Firebase!', '☁️');
      } else {
        showToast('Modo local ativado.', '📱');
      }
    }
  }

  async function syncNowManual() {
    if (!window.CloudSync || !window.CloudSync.isConfigured()) {
      alert('Preencha a URL do Firebase e toque em "Salvar & Conectar" primeiro.');
      return;
    }
    const prof = getActiveProfile();
    await window.CloudSync.flushQueue();
    await window.CloudSync.pushProfile(prof.id, prof);
    await window.CloudSync.pushShared(coupleData.shared);
    await window.CloudSync.pullAll();
    showToast('Sincronização manual concluída!', '🔄');
  }

  function saveUserSettings() {
    const prof = getActiveProfile();
    prof.settings.autoRest = document.getElementById('setting-auto-rest').checked;
    prof.settings.soundRest = document.getElementById('setting-sound-rest').checked;
    prof.settings.defaultRest = parseInt(document.getElementById('setting-default-rest').value, 10) || 90;
    persistProfileChanges();
    showToast('Preferências salvas!', '⚙️');
  }

  function updateBackupSummary() {
    const el = document.getElementById('backup-summary-text');
    if (!el) return;
    const p = coupleData.profiles.pedro;
    const g = coupleData.profiles.gabi;
    el.innerHTML = `Pedro: <strong>${p.workoutHistory.length}</strong> treinos • Gabi: <strong>${g.workoutHistory.length}</strong> treinos • Regras &amp; histórico salvos localmente.`;
  }

  function getBackupPayloadString() {
    return JSON.stringify({
      app: 'duocalistenia-pwa',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: coupleData
    }, null, 2);
  }

  function exportBackupData() {
    const jsonStr = getBackupPayloadString();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `duocalistenia-backup-${toLocalDateKey(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup baixado!', '📤');
  }

  async function shareBackupData() {
    const jsonStr = getBackupPayloadString();
    const dateStr = toLocalDateKey(new Date());
    const fileName = `duocalistenia-backup-${dateStr}.json`;
    if (navigator.share) {
      try {
        const file = new File([jsonStr], fileName, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: 'Backup DuoCalistenia', text: `Backup do casal (${dateStr})`, files: [file] });
          showToast('Backup compartilhado!', '📲');
          return;
        }
      } catch (_) {}
    }
    exportBackupData();
  }

  function importBackupData(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        const source = parsed.data || parsed;
        if (!source.profiles?.pedro || !source.profiles?.gabi) {
          alert('Arquivo inválido: não parece ser um backup do DuoCalistenia.');
          return;
        }
        if (!confirm('Restaurar backup completo do casal? Isso substituirá os dados atuais neste aparelho.')) return;
        coupleData = normalizeCoupleData(source);
        saveCoupleDataLocal();
        if (window.CloudSync && window.CloudSync.isConfigured()) {
          window.CloudSync.pushProfile('pedro', coupleData.profiles.pedro);
          window.CloudSync.pushProfile('gabi', coupleData.profiles.gabi);
          window.CloudSync.pushShared(coupleData.shared);
        }
        refreshAllVisibleViews();
        showToast('Backup restaurado com sucesso!', '🎉');
      } catch (_) {
        alert('Erro ao ler arquivo JSON de backup.');
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  }

  function areRoutineDefinitionsEqual(a, b) {
    if (!a || !b) return false;
    if ((a.name || '') !== (b.name || '') || (a.tag || '') !== (b.tag || '') || (a.environment || 'casa') !== (b.environment || 'casa')) {
      return false;
    }
    const exA = Array.isArray(a.exercises) ? a.exercises : [];
    const exB = Array.isArray(b.exercises) ? b.exercises : [];
    if (exA.length !== exB.length) return false;
    for (let i = 0; i < exA.length; i++) {
      const ia = exA[i] || {};
      const ib = exB[i] || {};
      if (
        ia.exerciseId !== ib.exerciseId ||
        Number(ia.targetSets) !== Number(ib.targetSets) ||
        String(ia.targetReps || '') !== String(ib.targetReps || '') ||
        Number(ia.restSeconds) !== Number(ib.restSeconds) ||
        String(ia.focusNote || '') !== String(ib.focusNote || '')
      ) {
        return false;
      }
    }
    return true;
  }

  function getRoutineSyncPlan(prof) {
    const defVer = Number(window.DEFAULT_DATA?.routineVersion) || 1;
    const defProf = window.DEFAULT_DATA?.profiles?.[prof?.id] || { routines: [], baseline: {} };
    const curVer = Number(prof?.routineVersion) || Number(coupleData?.routineVersion) || 1;
    const profRoutines = Array.isArray(prof?.routines) ? prof.routines : [];
    const defRoutines = Array.isArray(defProf.routines) ? defProf.routines : [];

    const missingRoutines = defRoutines.filter((dr) => !profRoutines.some((r) => r.id === dr.id));
    const updatedRoutines = curVer < defVer
      ? defRoutines.filter((dr) => {
          const existing = profRoutines.find((r) => r.id === dr.id);
          return existing && !areRoutineDefinitionsEqual(existing, dr);
        })
      : [];

    return {
      defVer,
      curVer,
      defProf,
      missingRoutines,
      updatedRoutines,
      hasPending: curVer < defVer || missingRoutines.length > 0 || updatedRoutines.length > 0
    };
  }

  function checkRoutineVersionSync() {
    const prof = getActiveProfile();
    const plan = getRoutineSyncPlan(prof);
    const { defVer, curVer, defProf, missingRoutines, updatedRoutines } = plan;

    if (curVer >= defVer && missingRoutines.length === 0 && updatedRoutines.length === 0) {
      showToast(`Fichas já estão atualizadas (v${curVer})!`, '✓');
      return;
    }

    const parts = [];
    if (missingRoutines.length > 0) {
      parts.push(`• Adicionar ${missingRoutines.length} ficha(s) nova(s): ${missingRoutines.map((r) => r.tag || r.name).join(', ')}`);
    }
    if (updatedRoutines.length > 0) {
      parts.push(`• Atualizar ${updatedRoutines.length} ficha(s) padrão: ${updatedRoutines.map((r) => r.tag || r.name).join(', ')}`);
    }

    const confirmMsg = parts.length > 0
      ? `Atualização segura de fichas (v${curVer} → v${defVer}):\n\n${parts.join('\n')}\n\nSeu histórico de treinos, medidas e fichas personalizadas serão preservados. Continuar?`
      : `Sincronizar versão de fichas (v${curVer} → v${defVer}) e atualizar baselines padrão sem apagar histórico?`;

    if (!confirm(confirmMsg)) {
      return;
    }

    if (!prof.exerciseNotes || typeof prof.exerciseNotes !== 'object') {
      prof.exerciseNotes = {};
    }

    updatedRoutines.forEach((dr) => {
      const idx = prof.routines.findIndex((r) => r.id === dr.id);
      if (idx !== -1) {
        prof.routines[idx] = deepClone(dr);
      }
      (dr.exercises || []).forEach((item) => {
        if (item.exerciseId && item.focusNote) {
          prof.exerciseNotes[item.exerciseId] = item.focusNote;
        }
      });
    });

    missingRoutines.forEach((dr) => {
      prof.routines.push(deepClone(dr));
      (dr.exercises || []).forEach((item) => {
        if (item.exerciseId && item.focusNote && !prof.exerciseNotes[item.exerciseId]) {
          prof.exerciseNotes[item.exerciseId] = item.focusNote;
        }
      });
    });

    prof.baseline = { ...(defProf.baseline || {}), ...(prof.baseline || {}) };
    prof.routineVersion = defVer;
    const pedroVer = Number(coupleData.profiles.pedro?.routineVersion) || defVer;
    const gabiVer = Number(coupleData.profiles.gabi?.routineVersion) || defVer;
    coupleData.routineVersion = Math.min(pedroVer, gabiVer);

    persistProfileChanges();
    renderDashboard();
    renderSettingsTab();
    showToast(`Fichas padrão atualizadas para v${defVer}!`, '🔄');
  }

  // ============================================================================
  // GUIA VISUAL "COMO FAZER" (POSE A <-> POSE B + PASSO A PASSO)
  // ============================================================================

  function stopGuideAnimationTimer() {
    if (guideModalState.intervalId) {
      clearInterval(guideModalState.intervalId);
      guideModalState.intervalId = null;
    }
    guideModalState.playing = false;
  }

  function updateGuidePoseVisual(tVal) {
    const guidesApi = window.ExerciseGuides;
    if (!guidesApi) return;
    const poseBox = document.getElementById('guide-pose-box');
    const captionEl = document.getElementById('guide-phase-caption');
    const tpl = guidesApi.POSE_TEMPLATES?.[guideModalState.poseKey];
    if (poseBox) {
      poseBox.innerHTML = guidesApi.renderPoseSvg(guideModalState.poseKey, tVal);
    }
    if (captionEl && tpl) {
      captionEl.textContent = tVal >= 0.5 ? tpl.labelB : tpl.labelA;
    }
  }

  function syncGuideControlButtons() {
    const btnPlay = document.getElementById('guide-btn-play');
    const btnA = document.getElementById('guide-btn-phase-a');
    const btnB = document.getElementById('guide-btn-phase-b');
    if (btnPlay) {
      btnPlay.textContent = guideModalState.playing ? '⏸ Pausar' : '▶ Animar';
      btnPlay.classList.toggle('active', guideModalState.playing);
    }
    if (btnA) {
      const activeA = !guideModalState.playing && guideModalState.phase < 0.5;
      btnA.classList.toggle('active', activeA);
    }
    if (btnB) {
      const activeB = !guideModalState.playing && guideModalState.phase >= 0.5;
      btnB.classList.toggle('active', activeB);
    }
  }

  function startGuideAnimationTimer() {
    stopGuideAnimationTimer();
    guideModalState.playing = true;
    guideModalState.tick = guideModalState.phase >= 0.5 ? Math.PI : 0;
    guideModalState.intervalId = setInterval(() => {
      guideModalState.tick += 0.11;
      const tVal = 0.5 - 0.5 * Math.cos(guideModalState.tick);
      guideModalState.phase = tVal;
      updateGuidePoseVisual(tVal);
    }, 45);
    syncGuideControlButtons();
  }

  function setGuidePosePhase(phaseVal) {
    stopGuideAnimationTimer();
    guideModalState.phase = Number(phaseVal) >= 0.5 ? 1 : 0;
    updateGuidePoseVisual(guideModalState.phase);
    syncGuideControlButtons();
  }

  function toggleGuideAnimation() {
    if (guideModalState.playing) {
      stopGuideAnimationTimer();
      syncGuideControlButtons();
    } else {
      startGuideAnimationTimer();
    }
  }

  function openExerciseGuide(exerciseId) {
    const ex = getExerciseById(exerciseId);
    const guidesApi = window.ExerciseGuides;
    const guide = guidesApi ? guidesApi.getExerciseGuide(ex) : null;
    const titleEl = document.getElementById('guide-modal-title');
    const bodyEl = document.getElementById('guide-modal-body');
    const ytEl = document.getElementById('guide-youtube-link');

    stopGuideAnimationTimer();
    guideModalState.exerciseId = ex.id;
    guideModalState.poseKey = guide?.pose || 'pushup';
    guideModalState.phase = 0;

    if (titleEl) {
      titleEl.textContent = `📖 ${ex.name}`;
    }

    if (ytEl) {
      const query = encodeURIComponent(`como fazer ${ex.name} execução correta`);
      ytEl.href = `https://www.youtube.com/results?search_query=${query}`;
    }

    if (bodyEl && guide) {
      const tpl = guide.template || { labelA: '1. Início', labelB: '2. Execução' };
      const stepsHtml = (guide.steps || [])
        .map((step) => `<li>${escapeHtml(step)}</li>`)
        .join('');
      const trailHtml = Array.isArray(ex.progressionChain) && ex.progressionChain.length > 0
        ? `<div class="progression-trail" style="margin-top:8px;">${ex.progressionChain.map((s) => `<span class="progression-step">${escapeHtml(s)}</span>`).join('<span>→</span>')}</div>`
        : '';

      bodyEl.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
          <span class="badge">${escapeHtml(ex.category || 'Academia')}</span>
          <span class="badge badge-muscle">${escapeHtml(ex.muscle || '')}</span>
          <span class="badge">${escapeHtml(ex.equipment || '')}</span>
        </div>

        <div class="guide-stage-card">
          <div id="guide-pose-box" class="guide-pose-box">
            ${guidesApi.renderPoseSvg(guideModalState.poseKey, 0)}
          </div>
          <div id="guide-phase-caption" class="guide-phase-caption">${escapeHtml(tpl.labelA)}</div>
          <div class="guide-phase-controls">
            <button type="button" id="guide-btn-phase-a" class="metric-pill" onclick="setGuidePosePhase(0)">1. Início</button>
            <button type="button" id="guide-btn-phase-b" class="metric-pill" onclick="setGuidePosePhase(1)">2. Pico</button>
            <button type="button" id="guide-btn-play" class="metric-pill" onclick="toggleGuideAnimation()">▶ Animar</button>
          </div>
        </div>

        <div style="font-size:0.82rem;font-weight:800;color:var(--text-primary);margin-bottom:6px;">Passo a passo de execução</div>
        <ol class="guide-steps-list">${stepsHtml}</ol>

        <div class="guide-avoid-box">
          <strong>⚠️ Erro comum a evitar:</strong> ${escapeHtml(guide.avoid || '')}
        </div>

        ${guide.breathing ? `<div class="guide-breathing-row"><strong>🌬️ Respiração:</strong> ${escapeHtml(guide.breathing)}</div>` : ''}
        ${ex.safetyTip ? `<div class="safety-tip-box" style="margin-bottom:8px;">🛡️ <strong>Segurança:</strong> ${escapeHtml(ex.safetyTip)}</div>` : ''}
        ${trailHtml}
      `;
    }

    openModal('modal-exercise-guide');

    const prefersReducedMotion = typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReducedMotion) {
      startGuideAnimationTimer();
    } else {
      syncGuideControlButtons();
    }
  }

  function closeExerciseGuideModal() {
    stopGuideAnimationTimer();
    closeModal('modal-exercise-guide');
  }

  // ============================================================================
  // REGISTRO DO SERVICE WORKER & EXPOSIÇÃO GLOBAL
  // ============================================================================

  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => reg.update()).catch(() => {});
    });
  }

  // Expõe handlers chamados pelo HTML inline
  Object.assign(window, {
    selectAuthProfile,
    submitAuthLogin,
    lockAndSwitchProfile,
    openSwitchOrSpyModal,
    quickSwitchToPartner,
    switchMainTab,
    switchProgressSubTab,
    renderDashboard,
    startWorkoutFromRoutine,
    startFreeWorkout,
    minimizeActiveWorkout,
    maximizeActiveWorkout,
    finishActiveWorkout,
    discardActiveWorkout,
    openRoutineModal,
    saveRoutineFromModal,
    duplicateRoutine,
    deleteRoutine,
    moveBuilderExercise,
    removeBuilderExercise,
    updateBuilderExField,
    openExercisePickerForRoutine,
    openExercisePickerForActiveWorkout,
    renderPickerExerciseList,
    selectExerciseFromPicker,
    onSelectCatalogCategoryIdx,
    onSelectCatalogMuscleIdx,
    onSelectPickerCategoryIdx,
    onSelectPickerMuscleIdx,
    openCustomExerciseModal,
    saveCustomExercise,
    deleteCustomExercise,
    renderExerciseCatalog,
    openQuickExerciseHistory,
    setFocusedSetRow,
    quickStepExerciseSet,
    applyProgressionBumpToExercise,
    toggleHoldStopwatch,
    setExerciseFeedback,
    updateExerciseFeedbackNote,
    updateActiveWorkoutFlag,
    updateActiveWorkoutField,
    moveActiveExercise,
    updateExerciseNote,
    updateSetField,
    applyPreviousToSet,
    cycleSetType,
    cycleExerciseRestTime,
    toggleSetComplete,
    addSetToActive,
    removeLastSetFromActive,
    removeExerciseFromActiveWorkout,
    adjustRestTimer,
    stopRestTimer,
    testTimerAlert,
    changeCompetitionMonth,
    saveCompetitionDates,
    saveCompetitionRewards,
    closeCompetitionMonth,
    saveCompetitionRules,
    openPointsExplainerModal,
    renderExerciseProgress,
    setChartMetric,
    changeCalendarMonth,
    openCalendarDayModal,
    saveCalendarDayOverride,
    setReportWeekOffset,
    copyWeeklyReportMarkdown,
    openWeeklyReportPreview,
    openImportAdjustmentModal,
    applyWeeklyAdjustmentJson,
    openManualWorkoutModal,
    applyRoutineTemplateToHistoryDraft,
    setHistoryDraftDurationPreset,
    cycleHistoryDraftSetType,
    setHistoryDraftFeedback,
    updateHistoryDraftFeedbackNote,
    removeHistoryDraftExercise,
    openExercisePickerForHistoryEdit,
    openEditHistoryWorkoutModal,
    deleteWorkoutFromHistory,
    updateHistoryDraftField,
    updateHistoryDraftSet,
    addHistoryDraftSet,
    removeHistoryDraftSet,
    saveEditedHistoryWorkout,
    saveBodyLogEntry,
    deleteBodyLogEntry,
    openAssessmentModal,
    saveAssessmentEntry,
    deleteAssessmentEntry,
    handlePhotoUpload,
    pullPhotosFromCloud,
    deletePhotoEntry,
    setPhotoAngleFilter,
    updatePhotoCompareSelection,
    assignPhotoToCompare,
    saveProfileSettings,
    selectProfileTheme,
    handleAvatarImageUpload,
    setProfileAvatarEmoji,
    resetProfileAvatar,
    handleAppIconUpload,
    copyAppUrl,
    resetAppIcon,
    onWorkoutsSearchInput,
    setWorkoutsPeriodFilter,
    repeatWorkoutFromHistory,
    saveAndConnectCloud,
    syncNowManual,
    saveUserSettings,
    exportBackupData,
    shareBackupData,
    importBackupData,
    checkRoutineVersionSync,
    openExerciseGuide,
    closeExerciseGuideModal,
    setGuidePosePhase,
    toggleGuideAnimation,
    closeModal,
    showToast
  });

  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.classList.add('js');
    loadLocalData();
    applyProfileTheme(getActiveProfile());
    initCloudSync();

    if (!deviceSession.unlocked) {
      showAuthOverlay(deviceSession.activeProfileId);
    } else {
      updateHeaderProfile();
      refreshAllVisibleViews();
      if (activeWorkout) {
        startElapsedWorkoutTimer();
        if (!activeWorkout.minimized) openActiveWorkoutOverlay();
        else updateActiveWorkoutIndicators();
      }
    }
  });
})();
