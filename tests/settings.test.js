const test = require('node:test');
const assert = require('node:assert/strict');
const { createSettingsStore, planLegacyMigration, LEGACY_MIGRATED_KEY } = require('../src/lib/settings.js');

function fakeArea(initial) {
  const data = Object.assign({}, initial);
  const calls = [];
  return {
    data,
    calls,
    get: async (keys) => {
      const out = {};
      for (const key of keys) if (key in data) out[key] = data[key];
      return out;
    },
    set: async (items) => { calls.push(['set', items]); Object.assign(data, items); },
    remove: async (key) => { calls.push(['remove', key]); delete data[key]; },
  };
}

function fakeLegacy(initial) {
  const data = Object.assign({}, initial);
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = String(value); },
    removeItem: (key) => { delete data[key]; },
  };
}

const KEYS = ['grdc_a', 'grdc_b'];
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

test('planLegacyMigration copies only surviving values absent from extension storage', () => {
  const legacy = { grdc_a: 'old', grdc_b: 'kept' };
  assert.deepEqual(planLegacyMigration(KEYS, { grdc_a: 'new' }, (k) => legacy[k] ?? null), { grdc_b: 'kept' });
  assert.deepEqual(planLegacyMigration(KEYS, {}, () => { throw new Error('blocked'); }), {});
  assert.deepEqual(planLegacyMigration(null, {}, () => 'x'), {});
});

test('loads saved values before ready resolves and never overwrites them with legacy values', async () => {
  const area = fakeArea({ grdc_a: 'saved' });
  const store = createSettingsStore({ keys: KEYS, area, legacy: fakeLegacy({ grdc_a: 'stale', grdc_b: 'survived' }) });
  assert.equal(store.getItem('grdc_a'), null);
  await store.ready;
  assert.equal(store.getItem('grdc_a'), 'saved');
  assert.equal(store.getItem('grdc_b'), 'survived');
  await flush();
  assert.equal(area.data.grdc_a, 'saved');
  assert.equal(area.data.grdc_b, 'survived');
  assert.equal(area.data[LEGACY_MIGRATED_KEY], true);
});

test('migrates legacy values only once, so later removals are not undone', async () => {
  const legacy = fakeLegacy({ grdc_a: 'old' });
  const area = fakeArea({});
  const first = createSettingsStore({ keys: KEYS, area, legacy });
  await first.ready;
  await flush();
  first.removeItem('grdc_a');
  await flush();
  const second = createSettingsStore({ keys: KEYS, area, legacy });
  await second.ready;
  assert.equal(second.getItem('grdc_a'), null);
});

test('writes through to extension storage and skips unchanged writes', async () => {
  const area = fakeArea({ [LEGACY_MIGRATED_KEY]: true });
  const store = createSettingsStore({ keys: KEYS, area });
  await store.ready;
  store.setItem('grdc_a', 1);
  store.setItem('grdc_a', '1');
  store.removeItem('grdc_b');
  await flush();
  assert.equal(store.getItem('grdc_a'), '1');
  assert.deepEqual(area.calls, [['set', { grdc_a: '1' }]]);
});

test('notifies subscribers of changes from other tabs but not of its own writes', async () => {
  const store = createSettingsStore({ keys: KEYS, area: fakeArea({ [LEGACY_MIGRATED_KEY]: true }) });
  await store.ready;
  const seen = [];
  store.subscribe((event) => seen.push(event));
  store.setItem('grdc_a', 'x');
  store.setItem('grdc_a', 'y');
  store.applyChanges({ grdc_a: { newValue: 'x' } });
  assert.equal(store.getItem('grdc_a'), 'y', 'a late echo of an earlier own write must not revert the value');
  store.applyChanges({ grdc_a: { newValue: 'y' } });
  store.applyChanges({ grdc_b: { newValue: '1' }, unrelated: { newValue: 'z' } });
  store.applyChanges({ grdc_b: {} });
  assert.deepEqual(seen, [{ key: 'grdc_b', newValue: '1' }, { key: 'grdc_b', newValue: null }]);
  assert.equal(store.getItem('grdc_b'), null);
});

test('starts with defaults when extension storage cannot be read', async () => {
  const errors = [];
  const area = fakeArea({});
  area.get = async () => { throw new Error('unavailable'); };
  const store = createSettingsStore({ keys: KEYS, area, legacy: fakeLegacy({ grdc_a: 'old' }), onError: (e) => errors.push(e) });
  await store.ready;
  assert.equal(store.getItem('grdc_a'), null);
  assert.equal(errors.length, 1);
});

test('falls back to legacy page storage without an extension storage area', async () => {
  const legacy = fakeLegacy({ grdc_a: 'page' });
  const store = createSettingsStore({ keys: KEYS, legacy });
  await store.ready;
  assert.equal(store.getItem('grdc_a'), 'page');
  store.setItem('grdc_b', '1');
  assert.equal(legacy.data.grdc_b, '1');
  const seen = [];
  store.subscribe((event) => seen.push(event));
  store.applyChanges({ grdc_a: { newValue: 'other' } });
  assert.deepEqual(seen, [{ key: 'grdc_a', newValue: 'other' }]);
});
