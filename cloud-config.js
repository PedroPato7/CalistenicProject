(function (root) {
  'use strict';

  var STORAGE_KEY = 'duocalistenia_cloud_cfg_v1';

  var DEFAULT_CLOUD_CONFIG = {
    databaseURL: 'https://calistenic-84024-default-rtdb.firebaseio.com',
    coupleCode: 'PEDRO-GABI',
    pollIntervalMs: 12000
  };

  function normalizeDatabaseURL(url) {
    if (typeof url !== 'string') return '';
    return url.trim().replace(/\/+$/, '');
  }

  function normalizeCoupleCode(code, fallback) {
    if (typeof code !== 'string') return fallback;
    var trimmed = code.trim();
    return trimmed || fallback;
  }

  function readOverrides() {
    try {
      if (typeof localStorage === 'undefined') return {};
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function getCloudConfig() {
    var base = root.CLOUD_CONFIG || DEFAULT_CLOUD_CONFIG;
    var overrides = readOverrides();

    var hasUrlOverride = typeof overrides.databaseURL === 'string';
    var databaseURL = normalizeDatabaseURL(
      hasUrlOverride ? overrides.databaseURL : base.databaseURL
    );

    var baseCoupleCode = normalizeCoupleCode(base.coupleCode, DEFAULT_CLOUD_CONFIG.coupleCode);
    var coupleCode = normalizeCoupleCode(overrides.coupleCode, baseCoupleCode);

    var pollIntervalMs =
      typeof overrides.pollIntervalMs === 'number' &&
      isFinite(overrides.pollIntervalMs) &&
      overrides.pollIntervalMs >= 2000
        ? overrides.pollIntervalMs
        : typeof base.pollIntervalMs === 'number' &&
            isFinite(base.pollIntervalMs) &&
            base.pollIntervalMs >= 2000
          ? base.pollIntervalMs
          : DEFAULT_CLOUD_CONFIG.pollIntervalMs;

    return {
      databaseURL: databaseURL,
      coupleCode: coupleCode,
      pollIntervalMs: pollIntervalMs
    };
  }

  root.CLOUD_CONFIG = Object.assign({}, DEFAULT_CLOUD_CONFIG, root.CLOUD_CONFIG || {});
  root.getCloudConfig = getCloudConfig;
  root.CLOUD_CONFIG_STORAGE_KEY = STORAGE_KEY;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      CLOUD_CONFIG: root.CLOUD_CONFIG,
      getCloudConfig: getCloudConfig,
      CLOUD_CONFIG_STORAGE_KEY: STORAGE_KEY
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
