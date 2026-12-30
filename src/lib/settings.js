// src/lib/settings.js
//
// Extension preferences with synchronous reads. In the extension, values live
// in extension-owned storage so clearing a site's data (which GitHub account
// switching can do) no longer resets them. The store loads once before the UI
// starts, then serves reads from memory and writes through asynchronously.
//
// Without an extension storage area (the browser test harness injects scripts
// into the page), the store reads and writes the legacy page storage directly.

(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  } else {
    root.GRDC = root.GRDC || {};
    Object.assign(root.GRDC, api);
  }
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  const LEGACY_MIGRATED_KEY = 'grdc_legacy_settings_migrated';

  // Values that survived in legacy storage and are absent from extension
  // storage. Existing extension values always win.
  function planLegacyMigration(keys, stored, readLegacy) {
    const result = {};
    if (!Array.isArray(keys) || typeof readLegacy !== 'function') return result;
    const existing = stored && typeof stored === 'object' ? stored : {};
    for (const key of keys) {
      if (typeof existing[key] === 'string') continue;
      let value = null;
      try { value = readLegacy(key); } catch (_) { value = null; }
      if (typeof value === 'string') result[key] = value;
    }
    return result;
  }

  // area: promise-based { get(keys), set(items), remove(keys) } or null.
  // legacy: a Storage-like object ({ getItem, setItem, removeItem }) or null.
  function createSettingsStore(options) {
    const opts = options || {};
    const keys = Array.isArray(opts.keys) ? opts.keys.slice() : [];
    const keySet = new Set(keys);
    const area = opts.area || null;
    const legacy = opts.legacy || null;
    const onError = typeof opts.onError === 'function' ? opts.onError : () => {};
    const cache = new Map();
    // Values this tab wrote whose change notifications have not arrived yet.
    const pending = new Map();
    const listeners = [];

    function safeLegacy(method, ...args) {
      if (!legacy) return null;
      try { return legacy[method](...args); } catch (error) { onError(error); return null; }
    }

    function load() {
      if (!area) return Promise.resolve();
      return Promise.resolve()
        .then(() => area.get(keys.concat(LEGACY_MIGRATED_KEY)))
        .then((stored) => {
          const values = stored && typeof stored === 'object' ? stored : {};
          for (const key of keys) {
            if (typeof values[key] === 'string') cache.set(key, values[key]);
          }
          if (values[LEGACY_MIGRATED_KEY]) return;
          const migrated = planLegacyMigration(keys, values, (key) => (legacy ? legacy.getItem(key) : null));
          for (const key of Object.keys(migrated)) cache.set(key, migrated[key]);
          Promise.resolve()
            .then(() => area.set(Object.assign({}, migrated, { [LEGACY_MIGRATED_KEY]: true })))
            .catch(onError);
        })
        .catch((error) => {
          // Start with defaults rather than blocking the extension.
          onError(error);
        });
    }

    const ready = load();

    function getItem(key) {
      if (!area) return safeLegacy('getItem', key);
      return cache.has(key) ? cache.get(key) : null;
    }

    function track(key, value) {
      if (!pending.has(key)) pending.set(key, []);
      pending.get(key).push(value);
    }

    function setItem(key, value) {
      const text = String(value);
      if (!area) { safeLegacy('setItem', key, text); return; }
      if (cache.get(key) === text) return;
      cache.set(key, text);
      track(key, text);
      Promise.resolve().then(() => area.set({ [key]: text })).catch(onError);
    }

    function removeItem(key) {
      if (!area) { safeLegacy('removeItem', key); return; }
      if (!cache.has(key)) return;
      cache.delete(key);
      track(key, null);
      Promise.resolve().then(() => area.remove(key)).catch(onError);
    }

    function subscribe(listener) {
      if (typeof listener === 'function') listeners.push(listener);
    }

    function notify(key, newValue) {
      for (const listener of listeners) {
        try { listener({ key, newValue }); } catch (error) { onError(error); }
      }
    }

    // changes: { [key]: { newValue } }, matching extension storage change events.
    function applyChanges(changes) {
      if (!changes || typeof changes !== 'object') return;
      for (const key of Object.keys(changes)) {
        if (!keySet.has(key)) continue;
        const change = changes[key] || {};
        const newValue = typeof change.newValue === 'string' ? change.newValue : null;
        if (!area) { notify(key, newValue); continue; }
        const queue = pending.get(key);
        if (queue && queue.length && queue[0] === newValue) {
          queue.shift();
          continue;
        }
        if (getItem(key) === newValue) continue;
        if (newValue === null) cache.delete(key);
        else cache.set(key, newValue);
        notify(key, newValue);
      }
    }

    return { ready, getItem, setItem, removeItem, subscribe, applyChanges };
  }

  return { createSettingsStore, planLegacyMigration, LEGACY_MIGRATED_KEY };
});
