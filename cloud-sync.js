(function (root) {
  'use strict';

  var CONFIG_STORAGE_KEY = root.CLOUD_CONFIG_STORAGE_KEY || 'duocalistenia_cloud_cfg_v1';
  var QUEUE_STORAGE_KEY = 'duocalistenia_sync_queue_v1';

  var state = {
    coupleCode: 'PEDRO-GABI',
    databaseURL: '',
    pollIntervalMs: 12000,
    onRemoteUpdate: null,
    onStatusChange: null,
    status: {
      mode: 'local',
      lastSyncAt: null,
      message: 'Modo local ativo'
    },
    eventSource: null,
    pollTimer: null,
    liveDesired: false,
    onlineListenerBound: false,
    cachedRemoteData: null,
    flushingQueue: false,
    flushPromise: null
  };

  function getConfigHelper() {
    if (typeof root.getCloudConfig === 'function') {
      return root.getCloudConfig();
    }
    var base = root.CLOUD_CONFIG || {};
    var overrides = {};
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(CONFIG_STORAGE_KEY);
        if (raw) overrides = JSON.parse(raw) || {};
      }
    } catch (_) {}
    return {
      databaseURL: String(
        typeof overrides.databaseURL === 'string' ? overrides.databaseURL : base.databaseURL || ''
      )
        .trim()
        .replace(/\/+$/, ''),
      coupleCode: String(overrides.coupleCode || base.coupleCode || 'PEDRO-GABI').trim() || 'PEDRO-GABI',
      pollIntervalMs:
        typeof overrides.pollIntervalMs === 'number' && overrides.pollIntervalMs >= 2000
          ? overrides.pollIntervalMs
          : typeof base.pollIntervalMs === 'number' && base.pollIntervalMs >= 2000
            ? base.pollIntervalMs
            : 12000
    };
  }

  function isValidHttpsUrl(urlStr) {
    if (typeof urlStr !== 'string' || !urlStr.trim()) return false;
    try {
      var parsed = new URL(urlStr.trim());
      return parsed.protocol === 'https:' && Boolean(parsed.hostname);
    } catch (_) {
      return false;
    }
  }

  function sanitizeCoupleCode(code) {
    return encodeURIComponent(String(code || 'PEDRO-GABI').trim().replace(/[.#$\[\]/]/g, '-'));
  }

  function isNavigatorOffline() {
    return typeof navigator !== 'undefined' && navigator.onLine === false;
  }

  function isTransientError(err) {
    return !err || !err.status || err.status >= 500 || err.status === 429 || isNavigatorOffline();
  }

  function emitStatus(mode, message, extra) {
    state.status = Object.assign(
      {},
      state.status,
      {
        mode: mode,
        message: message || ''
      },
      extra || {}
    );
    if (typeof state.onStatusChange === 'function') {
      try {
        state.onStatusChange(getStatus());
      } catch (_) {}
    }
  }

  function getStatus() {
    return Object.assign({}, state.status);
  }

  function isConfigured() {
    return isValidHttpsUrl(state.databaseURL) && Boolean(state.coupleCode);
  }

  function getBasePath() {
    var cleanUrl = String(state.databaseURL || '').trim().replace(/\/+$/, '');
    return cleanUrl + '/couples/' + sanitizeCoupleCode(state.coupleCode);
  }

  function readQueue() {
    try {
      if (typeof localStorage === 'undefined') return [];
      var raw = localStorage.getItem(QUEUE_STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeQueue(queue) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    } catch (_) {}
  }

  function enqueuePush(entry) {
    var queue = readQueue();
    var dedupeKey = entry.kind + ':' + (entry.target || '');
    var filtered = queue.filter(function (item) {
      return item.kind + ':' + (item.target || '') !== dedupeKey;
    });
    filtered.push(Object.assign({}, entry, { queuedAt: Date.now() }));
    writeQueue(filtered);
  }

  async function requestJson(url, options) {
    if (typeof fetch !== 'function') {
      throw new Error('fetch API unavailable');
    }
    var res = await fetch(url, options);
    if (!res.ok) {
      var errText = '';
      try {
        errText = await res.text();
      } catch (_) {}
      var err = new Error('HTTP ' + res.status + (errText ? ': ' + errText.slice(0, 140) : ''));
      err.status = res.status;
      throw err;
    }
    var text = await res.text();
    if (!text) return null;
    return JSON.parse(text);
  }

  async function putJson(pathSuffix, payload) {
    var url = getBasePath() + pathSuffix;
    return requestJson(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  }

  async function flushQueue() {
    if (!isConfigured() || isNavigatorOffline()) {
      return { flushed: 0, remaining: readQueue().length };
    }
    if (state.flushPromise) {
      return state.flushPromise;
    }
    var queue = readQueue();
    if (!queue.length) return { flushed: 0, remaining: 0 };

    state.flushingQueue = true;
    state.flushPromise = (async function () {
      var remaining = [];
      var flushed = 0;

      try {
        emitStatus('syncing', 'Sincronizando alterações pendentes...');
        for (var i = 0; i < queue.length; i++) {
          var item = queue[i];
          try {
            if (item.kind === 'profile' && item.target) {
              await putJson(
                '/profiles/' + encodeURIComponent(item.target) + '.json',
                item.payload
              );
              flushed++;
            } else if (item.kind === 'shared') {
              await putJson('/shared.json', item.payload);
              flushed++;
            } else if (item.kind === 'photo' && item.target && item.photoId) {
              await putJson(
                '/photos/' +
                  encodeURIComponent(item.target) +
                  '/' +
                  encodeURIComponent(item.photoId) +
                  '.json',
                item.payload
              );
              flushed++;
            }
          } catch (err) {
            remaining.push(item);
            if (!err || !err.status) {
              for (var j = i + 1; j < queue.length; j++) {
                remaining.push(queue[j]);
              }
              break;
            }
          }
        }
        writeQueue(remaining);
        if (remaining.length === 0) {
          emitStatus('synced', 'Sincronizado', { lastSyncAt: Date.now() });
        } else if (isNavigatorOffline()) {
          emitStatus('offline', 'Offline (' + remaining.length + ' pendente(s))');
        } else {
          emitStatus('error', 'Falha parcial ao sincronizar fila');
        }
      } finally {
        state.flushingQueue = false;
        state.flushPromise = null;
      }

      return { flushed: flushed, remaining: remaining.length };
    })();

    return state.flushPromise;
  }

  function handlePushFailure(kind, target, payload, err, nonTransientPrefix) {
    if (isTransientError(err)) {
      enqueuePush({ kind: kind, target: target, payload: payload });
      if (!err || !err.status || isNavigatorOffline()) {
        emitStatus('offline', 'Sem conexão - salvo na fila local');
      } else {
        emitStatus('error', 'Erro temporário (' + err.status + ') - salvo na fila local');
      }
      return { ok: false, queued: true, error: err && err.message ? err.message : 'network_error' };
    }
    var msg = err && err.message ? err.message : 'unknown_error';
    emitStatus('error', nonTransientPrefix + msg);
    return { ok: false, error: msg };
  }

  async function pushProfile(profileId, profileData) {
    if (!profileId || !profileData) {
      return { ok: false, reason: 'invalid_args' };
    }
    var payload = Object.assign({}, profileData, {
      updatedAt: profileData.updatedAt || Date.now()
    });

    if (!isConfigured()) {
      return { ok: false, localOnly: true, reason: 'not_configured' };
    }

    if (isNavigatorOffline()) {
      enqueuePush({ kind: 'profile', target: String(profileId), payload: payload });
      emitStatus('offline', 'Offline - alteração salva na fila');
      return { ok: false, queued: true, offline: true };
    }

    emitStatus('syncing', 'Enviando perfil...');
    try {
      await putJson('/profiles/' + encodeURIComponent(String(profileId)) + '.json', payload);
      emitStatus('synced', 'Sincronizado', { lastSyncAt: Date.now() });
      return { ok: true, data: payload };
    } catch (err) {
      return handlePushFailure('profile', String(profileId), payload, err, 'Erro ao enviar perfil: ');
    }
  }

  async function pushShared(sharedData) {
    if (!sharedData || typeof sharedData !== 'object') {
      return { ok: false, reason: 'invalid_args' };
    }
    var payload = Object.assign({}, sharedData, {
      updatedAt: sharedData.updatedAt || Date.now()
    });

    if (!isConfigured()) {
      return { ok: false, localOnly: true, reason: 'not_configured' };
    }

    if (isNavigatorOffline()) {
      enqueuePush({ kind: 'shared', target: 'shared', payload: payload });
      emitStatus('offline', 'Offline - dados compartilhados na fila');
      return { ok: false, queued: true, offline: true };
    }

    emitStatus('syncing', 'Enviando dados compartilhados...');
    try {
      await putJson('/shared.json', payload);
      emitStatus('synced', 'Sincronizado', { lastSyncAt: Date.now() });
      return { ok: true, data: payload };
    } catch (err) {
      return handlePushFailure('shared', 'shared', payload, err, 'Erro ao enviar compartilhados: ');
    }
  }

  async function pushPhoto(profileId, photoObj) {
    if (!profileId || !photoObj || !photoObj.id) {
      return { ok: false, reason: 'invalid_args' };
    }
    var payload = Object.assign({}, photoObj, {
      profileId: String(profileId),
      updatedAt: photoObj.updatedAt || Date.now()
    });

    if (!isConfigured()) {
      return { ok: false, localOnly: true, reason: 'not_configured' };
    }

    if (isNavigatorOffline()) {
      emitStatus('offline', 'Offline - foto não enviada');
      return { ok: false, offline: true };
    }

    emitStatus('syncing', 'Enviando foto...');
    try {
      await putJson(
        '/photos/' +
          encodeURIComponent(String(profileId)) +
          '/' +
          encodeURIComponent(String(photoObj.id)) +
          '.json',
        payload
      );
      emitStatus('synced', 'Foto sincronizada', { lastSyncAt: Date.now() });
      return { ok: true, data: payload };
    } catch (err) {
      emitStatus(isNavigatorOffline() ? 'offline' : 'error', 'Erro ao enviar foto: ' + err.message);
      return { ok: false, error: err.message };
    }
  }

  async function pullPhotos(profileId) {
    if (!profileId || !isConfigured()) return [];
    if (isNavigatorOffline()) {
      emitStatus('offline', 'Offline - usando fotos locais');
      return [];
    }

    try {
      var data = await requestJson(
        getBasePath() + '/photos/' + encodeURIComponent(String(profileId)) + '.json',
        { method: 'GET' }
      );
      if (!data || typeof data !== 'object') return [];
      return Object.keys(data)
        .map(function (key) {
          return data[key];
        })
        .filter(Boolean)
        .sort(function (a, b) {
          return (b.createdAt || b.updatedAt || 0) - (a.createdAt || a.updatedAt || 0);
        });
    } catch (err) {
      emitStatus(isNavigatorOffline() ? 'offline' : 'error', 'Erro ao baixar fotos: ' + err.message);
      return [];
    }
  }

  async function pullAll() {
    if (!isConfigured()) {
      emitStatus('local', 'Modo local ativo');
      return null;
    }

    if (isNavigatorOffline()) {
      emitStatus('offline', 'Sem conexão com a internet');
      return null;
    }

    emitStatus('syncing', 'Sincronizando dados...');
    try {
      var data = await requestJson(getBasePath() + '/.json', { method: 'GET' });
      state.cachedRemoteData = data && typeof data === 'object' ? data : {};
      emitStatus('synced', 'Sincronizado', { lastSyncAt: Date.now() });
      if (data && typeof data === 'object' && typeof state.onRemoteUpdate === 'function') {
        state.onRemoteUpdate(data);
      }
      return data;
    } catch (err) {
      if (isNavigatorOffline() || !err || !err.status) {
        emitStatus('offline', 'Sem conexão - modo offline');
      } else {
        emitStatus('error', 'Erro ao sincronizar: ' + err.message);
      }
      return null;
    }
  }

  function applyRemotePathUpdate(pathStr, data, isPatch) {
    var segments = String(pathStr || '/')
      .split('/')
      .filter(Boolean);

    if (segments.length === 0) {
      if (isPatch && data && typeof data === 'object') {
        state.cachedRemoteData = Object.assign({}, state.cachedRemoteData || {}, data);
      } else {
        state.cachedRemoteData = data && typeof data === 'object' ? data : {};
      }
      return state.cachedRemoteData;
    }

    if (!state.cachedRemoteData || typeof state.cachedRemoteData !== 'object') {
      state.cachedRemoteData = {};
    }

    var cursor = state.cachedRemoteData;
    for (var i = 0; i < segments.length - 1; i++) {
      var seg = segments[i];
      if (!cursor[seg] || typeof cursor[seg] !== 'object') {
        cursor[seg] = {};
      }
      cursor = cursor[seg];
    }

    var leaf = segments[segments.length - 1];
    if (data === null || typeof data === 'undefined') {
      delete cursor[leaf];
    } else if (isPatch && typeof data === 'object' && cursor[leaf] && typeof cursor[leaf] === 'object') {
      cursor[leaf] = Object.assign({}, cursor[leaf], data);
    } else {
      cursor[leaf] = data;
    }

    return state.cachedRemoteData;
  }

  function stopPolling() {
    if (state.pollTimer !== null) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  function stopEventSource() {
    if (state.eventSource) {
      try {
        state.eventSource.close();
      } catch (_) {}
      state.eventSource = null;
    }
  }

  function startPollingFallback() {
    stopPolling();
    if (!isConfigured()) return;
    var interval = state.pollIntervalMs || 12000;
    state.pollTimer = setInterval(function () {
      if (!isNavigatorOffline()) {
        flushQueue().then(function () {
          return pullAll();
        });
      }
    }, interval);
  }

  function bindOnlineListeners() {
    if (state.onlineListenerBound || typeof root.addEventListener !== 'function') return;
    state.onlineListenerBound = true;

    root.addEventListener('online', function () {
      if (!isConfigured()) return;
      flushQueue().then(function () {
        return pullAll();
      });
      if (state.liveDesired && !state.eventSource && !state.pollTimer) {
        startLiveSync();
      }
    });

    root.addEventListener('offline', function () {
      if (!isConfigured()) return;
      emitStatus('offline', 'Sem conexão com a internet');
    });
  }

  function connectLiveChannel() {
    if (!state.liveDesired || !isConfigured()) return;

    stopEventSource();
    stopPolling();

    if (isNavigatorOffline()) {
      emitStatus('offline', 'Sem conexão - aguardando rede');
      startPollingFallback();
      return;
    }

    if (typeof EventSource !== 'undefined') {
      try {
        var sseUrl = getBasePath() + '/.json?accept=text/event-stream';
        var es = new EventSource(sseUrl);
        state.eventSource = es;

        var handleStreamEvent = function (evt, isPatch) {
          try {
            if (!evt || !evt.data) return;
            var parsed = JSON.parse(evt.data);
            if (!parsed || typeof parsed !== 'object') return;
            var merged = applyRemotePathUpdate(parsed.path, parsed.data, isPatch);
            emitStatus('synced', 'Sincronizado em tempo real', { lastSyncAt: Date.now() });
            if (merged && Object.keys(merged).length > 0 && typeof state.onRemoteUpdate === 'function') {
              state.onRemoteUpdate(merged);
            }
          } catch (_) {}
        };

        es.addEventListener('put', function (evt) {
          handleStreamEvent(evt, false);
        });

        es.addEventListener('patch', function (evt) {
          handleStreamEvent(evt, true);
        });

        es.addEventListener('cancel', function () {
          stopEventSource();
          emitStatus('error', 'Stream cancelado pelo servidor');
          startPollingFallback();
        });

        es.addEventListener('auth_revoked', function () {
          stopEventSource();
          emitStatus('error', 'Permissão de stream revogada');
          startPollingFallback();
        });

        es.onopen = function () {
          stopPolling();
          emitStatus('synced', 'Conectado em tempo real', { lastSyncAt: Date.now() });
        };

        es.onerror = function () {
          if (isNavigatorOffline()) {
            emitStatus('offline', 'Sem conexão - modo offline');
          } else {
            emitStatus('error', 'Stream indisponível - usando polling');
          }
          if (es.readyState === 2 || isNavigatorOffline()) {
            stopEventSource();
            startPollingFallback();
          } else if (!state.pollTimer) {
            startPollingFallback();
          }
        };

        return;
      } catch (_) {
        stopEventSource();
      }
    }

    pullAll();
    startPollingFallback();
  }

  function startLiveSync() {
    state.liveDesired = true;
    bindOnlineListeners();

    if (!isConfigured()) {
      emitStatus('local', 'Modo local ativo');
      return Promise.resolve();
    }

    stopEventSource();
    stopPolling();

    if (isNavigatorOffline()) {
      emitStatus('offline', 'Sem conexão - aguardando rede');
      startPollingFallback();
      return Promise.resolve();
    }

    if (readQueue().length > 0) {
      return flushQueue().then(connectLiveChannel, connectLiveChannel);
    }

    connectLiveChannel();
    return Promise.resolve();
  }

  function stopLiveSync() {
    state.liveDesired = false;
    stopEventSource();
    stopPolling();
  }

  function init(options) {
    var opts = options || {};
    var cfg = getConfigHelper();

    state.databaseURL =
      typeof opts.databaseURL === 'string'
        ? opts.databaseURL.trim().replace(/\/+$/, '')
        : cfg.databaseURL;
    state.coupleCode =
      typeof opts.coupleCode === 'string' && opts.coupleCode.trim()
        ? opts.coupleCode.trim()
        : cfg.coupleCode;
    state.pollIntervalMs =
      typeof opts.pollIntervalMs === 'number' && opts.pollIntervalMs >= 2000
        ? opts.pollIntervalMs
        : cfg.pollIntervalMs;

    if (typeof opts.onRemoteUpdate === 'function') {
      state.onRemoteUpdate = opts.onRemoteUpdate;
    }
    if (typeof opts.onStatusChange === 'function') {
      state.onStatusChange = opts.onStatusChange;
    }

    bindOnlineListeners();

    if (!isConfigured()) {
      stopEventSource();
      stopPolling();
      emitStatus('local', 'Modo local ativo (Firebase não configurado)');
    } else if (isNavigatorOffline()) {
      emitStatus('offline', 'Modo offline');
    } else {
      emitStatus('synced', 'Pronto para sincronizar', {
        lastSyncAt: state.status.lastSyncAt
      });
    }

    return getStatus();
  }

  function setConfig(newConfig) {
    var input = newConfig || {};
    var current = getConfigHelper();
    var merged = {
      databaseURL:
        typeof input.databaseURL === 'string'
          ? input.databaseURL.trim().replace(/\/+$/, '')
          : current.databaseURL,
      coupleCode:
        typeof input.coupleCode === 'string' && input.coupleCode.trim()
          ? input.coupleCode.trim()
          : current.coupleCode,
      pollIntervalMs:
        typeof input.pollIntervalMs === 'number' && input.pollIntervalMs >= 2000
          ? input.pollIntervalMs
          : current.pollIntervalMs
    };

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(merged));
      }
    } catch (_) {}

    var shouldRestartLive = state.liveDesired;
    stopEventSource();
    stopPolling();
    state.cachedRemoteData = null;

    init({
      databaseURL: merged.databaseURL,
      coupleCode: merged.coupleCode,
      pollIntervalMs: merged.pollIntervalMs
    });

    if (shouldRestartLive && isConfigured()) {
      startLiveSync();
    }

    return merged;
  }

  var CloudSync = {
    init: init,
    isConfigured: isConfigured,
    getStatus: getStatus,
    setConfig: setConfig,
    pushProfile: pushProfile,
    pushShared: pushShared,
    pullAll: pullAll,
    startLiveSync: startLiveSync,
    stopLiveSync: stopLiveSync,
    pushPhoto: pushPhoto,
    pullPhotos: pullPhotos,
    flushQueue: flushQueue
  };

  root.CloudSync = CloudSync;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CloudSync;
  }
})(typeof window !== 'undefined' ? window : globalThis);
