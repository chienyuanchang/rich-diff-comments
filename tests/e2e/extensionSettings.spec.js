'use strict';

const { test, expect } = require('@playwright/test');
const { setupFixture, gotoPRPage, injectExtension, waitForInit } = require('./_helpers');
const notes = require('../../extensions/github/releaseNotes');

// Stands in for extension storage. It is backed by sessionStorage so it
// survives reloads in the same tab while being independent of github.com's
// localStorage, which GitHub can clear when switching accounts.
async function installExtensionStorage(page, initial) {
  await page.addInitScript((seed) => {
    if (seed && !sessionStorage.getItem('__grdc_ext')) sessionStorage.setItem('__grdc_ext', JSON.stringify(seed));
    const read = () => JSON.parse(sessionStorage.getItem('__grdc_ext') || '{}');
    const write = (data) => sessionStorage.setItem('__grdc_ext', JSON.stringify(data));
    const listeners = [];
    window.__grdcStorageListeners = listeners;
    const emit = (changes) => setTimeout(() => listeners.forEach((listener) => listener(changes, 'local')), 0);
    window.chrome = window.chrome || {};
    window.chrome.runtime = window.chrome.runtime || {};
    window.chrome.storage = {
      local: {
        // Delayed so the test can tell whether startup waits for saved settings.
        get(keys, callback) {
          const data = read();
          const out = {};
          for (const key of [].concat(keys)) if (key in data) out[key] = data[key];
          setTimeout(() => callback(out), 100);
        },
        set(items, callback) {
          const data = read();
          const changes = {};
          for (const key of Object.keys(items)) {
            changes[key] = { oldValue: data[key], newValue: items[key] };
            data[key] = items[key];
          }
          write(data);
          setTimeout(() => callback && callback(), 0);
          emit(changes);
        },
        remove(keys, callback) {
          const data = read();
          const changes = {};
          for (const key of [].concat(keys)) {
            changes[key] = { oldValue: data[key] };
            delete data[key];
          }
          write(data);
          setTimeout(() => callback && callback(), 0);
          emit(changes);
        },
      },
      onChanged: { addListener: (listener) => listeners.push(listener) },
    };
  }, initial);
}

const extensionData = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('__grdc_ext') || '{}'));

async function setup(page, legacy) {
  await setupFixture(page, 'removed-content', {
    rawSource: { 'docs/visibility.md': '# Visibility example\n\nKept new words ending.\n', 'docs/deleted.md': '' },
    routeData: {
      headOid: 'a'.repeat(40),
      comparison: { headOid: 'a'.repeat(40), baseOid: 'b'.repeat(40) },
      diffSummaries: [
        { path: 'docs/visibility.md', pathDigest: 'visibility', changeType: 'MODIFIED', markersMap: {} },
        { path: 'docs/deleted.md', pathDigest: 'deleted', changeType: 'REMOVED', markersMap: {} },
      ],
      markers: { threads: {} },
    },
  });
  await gotoPRPage(page, { unreadReleaseNotes: true });
  if (legacy) await page.evaluate((values) => { for (const [k, v] of Object.entries(values)) localStorage.setItem(k, v); }, legacy);
  // The first sidebar frame must already use saved settings, not defaults.
  await page.evaluate(() => {
    window.__grdcFirstSidebar = null;
    new MutationObserver((_, observer) => {
      const sidebar = document.querySelector('.grdc-sidebar');
      if (!sidebar) return;
      window.__grdcFirstSidebar = { left: sidebar.style.left, collapsed: sidebar.classList.contains('grdc-sidebar-collapsed') };
      observer.disconnect();
    }).observe(document.documentElement, { childList: true, subtree: true });
  });
  await injectExtension(page);
  await waitForInit(page);
}

test('settings survive GitHub clearing its site data, and saved values beat legacy ones', async ({ page }) => {
  await installExtensionStorage(page, { grdc_sidebar_pos: JSON.stringify({ left: 640, top: 24 }) });
  await setup(page, { grdc_sidebar_collapsed: '1' });

  expect(await page.evaluate(() => window.__grdcFirstSidebar)).toEqual({ left: '640px', collapsed: true });
  await expect.poll(() => extensionData(page)).toMatchObject({
    grdc_sidebar_pos: JSON.stringify({ left: 640, top: 24 }),
    grdc_sidebar_collapsed: '1',
    grdc_legacy_settings_migrated: true,
  });

  await page.getByRole('button', { name: "What's new — unread" }).click();
  await page.getByRole('button', { name: "Close What's new" }).click();
  await expect.poll(async () => (await extensionData(page)).grdc_release_notes_seen).toBe(notes.announcementVersion);

  // Simulate an account switch: GitHub's localStorage is wiped, then the
  // harness seeds a different legacy position that must not be migrated again.
  await page.evaluate(() => localStorage.clear());
  await setup(page);

  expect(await page.evaluate(() => window.__grdcFirstSidebar)).toEqual({ left: '640px', collapsed: true });
  await expect(page.getByRole('button', { name: "What's new", exact: true })).toBeVisible();
});

test('settings changed in another tab update this tab', async ({ page }) => {
  await installExtensionStorage(page, {});
  await setup(page);
  await expect(page.getByRole('button', { name: "What's new — unread" })).toBeVisible();

  await page.evaluate((version) => {
    for (const listener of window.__grdcStorageListeners) {
      listener({ grdc_release_notes_seen: { newValue: version }, grdc_show_release_notes: { newValue: '0' } }, 'local');
    }
  }, notes.announcementVersion);

  await expect(page.locator('.grdc-sidebar-release-notes')).toHaveAttribute('data-unread', 'false');
  await expect(page.locator('.grdc-sidebar-release-notes')).toBeHidden();
});
