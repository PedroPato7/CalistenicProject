(function (root) {
  'use strict';

  var DB_NAME = 'duocalistenia_media_v1';
  var DB_VERSION = 1;
  var STORE_NAME = 'photos';
  var PROFILE_INDEX = 'by_profile';
  var VALID_ANGLES = ['front', 'side', 'back', 'assessment'];
  var FALLBACK_STORAGE_KEY = 'duocalistenia_media_fallback_v1';

  var memoryStore = {};
  var dbPromise = null;

  function hasIndexedDB() {
    try {
      return typeof indexedDB !== 'undefined' && indexedDB !== null;
    } catch (_) {
      return false;
    }
  }

  function loadFallbackMap() {
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            memoryStore = Object.assign({}, parsed, memoryStore);
          }
        }
      }
    } catch (_) {}
    return memoryStore;
  }

  function persistFallbackMap() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(memoryStore));
      }
    } catch (_) {}
  }

  function openDatabase() {
    if (!hasIndexedDB()) {
      return Promise.resolve(null);
    }
    if (dbPromise) return dbPromise;

    dbPromise = new Promise(function (resolve) {
      try {
        var req = indexedDB.open(DB_NAME, DB_VERSION);

        req.onupgradeneeded = function (event) {
          var db = event.target.result;
          var store;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          } else {
            store = event.target.transaction.objectStore(STORE_NAME);
          }
          if (!store.indexNames.contains(PROFILE_INDEX)) {
            store.createIndex(PROFILE_INDEX, 'profileId', { unique: false });
          }
        };

        req.onsuccess = function () {
          resolve(req.result);
        };

        req.onerror = function () {
          dbPromise = null;
          resolve(null);
        };

        req.onblocked = function () {
          resolve(null);
        };
      } catch (_) {
        dbPromise = null;
        resolve(null);
      }
    });

    return dbPromise;
  }

  function normalizeAngle(angle) {
    if (typeof angle === 'string' && VALID_ANGLES.indexOf(angle) !== -1) {
      return angle;
    }
    return 'front';
  }

  function generateId() {
    return 'photo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  }

  function estimateDataUrlBytes(dataUrl) {
    if (typeof dataUrl !== 'string') return 0;
    var commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return dataUrl.length;
    var base64 = dataUrl.slice(commaIdx + 1);
    var padding = 0;
    if (base64.endsWith('==')) padding = 2;
    else if (base64.endsWith('=')) padding = 1;
    return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
  }

  function loadImageFromFile(file) {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(file).then(function (bitmap) {
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: function () {
            if (typeof bitmap.close === 'function') bitmap.close();
          }
        };
      });
    }

    return new Promise(function (resolve, reject) {
      if (typeof FileReader === 'undefined' || typeof Image === 'undefined') {
        reject(new Error('Image decoding is unavailable in this environment'));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          resolve({
            source: img,
            width: img.naturalWidth || img.width,
            height: img.naturalHeight || img.height,
            cleanup: function () {}
          });
        };
        img.onerror = function () {
          reject(new Error('Failed to load image'));
        };
        img.src = reader.result;
      };
      reader.onerror = function () {
        reject(new Error('Failed to read image file'));
      };
      reader.readAsDataURL(file);
    });
  }

  async function compressImageFile(file, options) {
    if (!file) {
      throw new Error('Image file is required');
    }
    var opts = options || {};
    var maxWidth = typeof opts.maxWidth === 'number' && opts.maxWidth > 0 ? opts.maxWidth : 900;
    var quality =
      typeof opts.quality === 'number' && opts.quality > 0 && opts.quality <= 1
        ? opts.quality
        : 0.72;

    if (typeof document === 'undefined') {
      throw new Error('HTMLCanvasElement unavailable');
    }

    var decoded = await loadImageFromFile(file);
    try {
      var origW = decoded.width || 1;
      var origH = decoded.height || 1;
      var targetW = origW > maxWidth ? maxWidth : origW;
      var targetH = Math.max(1, Math.round((origH * targetW) / origW));

      var canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;

      var ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas 2D context unavailable');
      }
      ctx.drawImage(decoded.source, 0, 0, targetW, targetH);

      var dataUrl = canvas.toDataURL('image/jpeg', quality);
      return {
        dataUrl: dataUrl,
        width: targetW,
        height: targetH,
        sizeBytes: estimateDataUrlBytes(dataUrl)
      };
    } finally {
      decoded.cleanup();
    }
  }

  function sortNewestFirst(items) {
    return items.slice().sort(function (a, b) {
      var timeDiff = (b.createdAt || 0) - (a.createdAt || 0);
      if (timeDiff !== 0) return timeDiff;
      return String(b.dateKey || '').localeCompare(String(a.dateKey || ''));
    });
  }

  async function savePhoto(photoInput) {
    var input = photoInput || {};
    var now = Date.now();
    var record = {
      id: input.id ? String(input.id) : generateId(),
      profileId: String(input.profileId || ''),
      dateKey: input.dateKey || new Date(now).toISOString().slice(0, 10),
      angle: normalizeAngle(input.angle),
      dataUrl: input.dataUrl || '',
      note: typeof input.note === 'string' ? input.note : '',
      synced: Boolean(input.synced),
      createdAt: typeof input.createdAt === 'number' ? input.createdAt : now,
      updatedAt: now
    };

    var db = await openDatabase();
    if (!db) {
      loadFallbackMap();
      memoryStore[record.id] = record;
      persistFallbackMap();
      return record;
    }

    return new Promise(function (resolve) {
      try {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        var store = tx.objectStore(STORE_NAME);
        store.put(record);
        tx.oncomplete = function () {
          resolve(record);
        };
        tx.onerror = function () {
          loadFallbackMap();
          memoryStore[record.id] = record;
          persistFallbackMap();
          resolve(record);
        };
      } catch (_) {
        loadFallbackMap();
        memoryStore[record.id] = record;
        persistFallbackMap();
        resolve(record);
      }
    });
  }

  async function listPhotos(profileId, angleFilter) {
    var filterByProfile = typeof profileId === 'string' && profileId.length > 0;
    var filterByAngle =
      typeof angleFilter === 'string' && angleFilter.length > 0 && angleFilter !== 'all';

    var applyFilter = function (rows) {
      var filtered = rows.filter(function (item) {
        if (!item) return false;
        if (filterByProfile && item.profileId !== profileId) return false;
        if (filterByAngle && item.angle !== angleFilter) return false;
        return true;
      });
      return sortNewestFirst(filtered);
    };

    var db = await openDatabase();
    if (!db) {
      var map = loadFallbackMap();
      return applyFilter(
        Object.keys(map).map(function (k) {
          return map[k];
        })
      );
    }

    return new Promise(function (resolve) {
      try {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var store = tx.objectStore(STORE_NAME);
        var req = filterByProfile
          ? store.index(PROFILE_INDEX).getAll(profileId)
          : store.getAll();

        req.onsuccess = function () {
          resolve(applyFilter(req.result || []));
        };
        req.onerror = function () {
          var map = loadFallbackMap();
          resolve(
            applyFilter(
              Object.keys(map).map(function (k) {
                return map[k];
              })
            )
          );
        };
      } catch (_) {
        var map = loadFallbackMap();
        resolve(
          applyFilter(
            Object.keys(map).map(function (k) {
              return map[k];
            })
          )
        );
      }
    });
  }

  async function getPhotoById(id) {
    if (!id) return null;
    var key = String(id);
    var db = await openDatabase();
    if (!db) {
      var map = loadFallbackMap();
      return map[key] || null;
    }

    return new Promise(function (resolve) {
      try {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = function () {
          resolve(req.result || null);
        };
        req.onerror = function () {
          var map = loadFallbackMap();
          resolve(map[key] || null);
        };
      } catch (_) {
        var map = loadFallbackMap();
        resolve(map[key] || null);
      }
    });
  }

  async function deletePhoto(id) {
    if (!id) return false;
    var key = String(id);
    var db = await openDatabase();
    if (!db) {
      loadFallbackMap();
      var existed = Boolean(memoryStore[key]);
      delete memoryStore[key];
      persistFallbackMap();
      return existed;
    }

    return new Promise(function (resolve) {
      try {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = function () {
          loadFallbackMap();
          delete memoryStore[key];
          persistFallbackMap();
          resolve(true);
        };
        tx.onerror = function () {
          resolve(false);
        };
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function markSynced(id, synced) {
    var existing = await getPhotoById(id);
    if (!existing) return null;
    var updated = Object.assign({}, existing, {
      synced: Boolean(synced),
      updatedAt: Date.now()
    });
    return savePhoto(updated);
  }

  var MediaStore = {
    compressImageFile: compressImageFile,
    savePhoto: savePhoto,
    listPhotos: listPhotos,
    getPhotoById: getPhotoById,
    deletePhoto: deletePhoto,
    markSynced: markSynced
  };

  root.MediaStore = MediaStore;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MediaStore;
  }
})(typeof window !== 'undefined' ? window : globalThis);
