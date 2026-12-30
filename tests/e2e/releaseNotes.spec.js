'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { REPO_ROOT, setupFixture, gotoPRPage, injectExtension, waitForInit } = require('./_helpers');
const { recentChangelog } = require('../../src/lib/changelog');
const notes = require('../../extensions/github/releaseNotes');
const releases = recentChangelog(fs.readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8'), notes.announcementVersion);

async function setup(page, { collapsed = false, editing = false, patchRelease = false, badChangelog = false, imageChangelog = false, seen } = {}) {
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
  await page.evaluate(({ collapsed, editing, patchRelease, badChangelog, imageChangelog, seen, announcementVersion }) => {
    if (collapsed) localStorage.setItem('grdc_sidebar_collapsed', '1');
    if (seen) localStorage.setItem('grdc_release_notes_seen', seen);
    if (patchRelease || badChangelog || imageChangelog) {
      Object.defineProperty(window, 'GRDC_CHANGELOG', {
        configurable: true,
        set(value) {
          if (patchRelease) {
            value = [
              '# Changelog',
              '## [Unreleased]',
              '## [99.0.1] - 2026-12-01',
              '### Fixed',
              '- A small fix.',
              `## [${announcementVersion}] - 2026-11-25`,
              '### Added',
              '- Feature update.',
              '## [1.0.0]',
              '- Older release.',
              '## [0.9.0]',
              '- Older release.',
              '## [0.8.0]',
              '- Older release.',
            ].join('\n\n');
          } else if (badChangelog) {
            value = '# Changelog';
          } else {
            value = value.replace(/### Added\r?\n/, '$&\n- ![Screenshot](https://changelog.invalid/example.png)\n');
          }
          Object.defineProperty(window, 'GRDC_CHANGELOG', { value, configurable: true });
        },
      });
    }
    if (editing) {
      const textarea = document.createElement('textarea');
      textarea.className = 'grdc-editor-textarea';
      textarea.value = 'Draft';
      document.body.appendChild(textarea);
      textarea.focus();
    }
  }, { collapsed, editing, patchRelease, badChangelog, imageChangelog, seen, announcementVersion: notes.announcementVersion });
  await injectExtension(page);
  await waitForInit(page);
}

async function openReleaseNotes(page) {
  await page.locator('.grdc-sidebar-release-notes').click();
  const panel = page.getByRole('region', { name: "What's new" });
  await expect(panel).toBeVisible();
  return panel;
}

test('unread feature notes show a dot without opening and can be reopened after dismissal', async ({ page }) => {
  await setup(page, { seen: '1.15.0' });
  const button = page.getByRole('button', { name: "What's new — unread" });
  const panel = page.getByRole('region', { name: "What's new", includeHidden: true });
  await expect(button.locator('.grdc-release-notes-indicator')).toBeVisible();
  await expect(panel).toBeHidden();
  const selectedTab = await page.locator('.grdc-sidebar-tab[aria-selected="true"]').getAttribute('data-grdc-tab');
  await button.click();
  await expect(panel).toBeVisible();
  await expect(page.getByRole('button', { name: "What's new", exact: true })).toBeVisible();
  const headings = panel.getByRole('heading', { level: 3 });
  await expect(headings).toHaveCount(5);
  await expect(headings).toHaveText(releases.map((release) => release.title));
  const sections = panel.locator('.grdc-release-notes-history > section');
  for (let i = 0; i < releases.length; i++) {
    const bullets = releases[i].body.split('\n')
      .filter((line) => line.startsWith('- '))
      .map((line) => line.slice(2).replace(/\*\*|`/g, ''));
    await expect(sections.nth(i).locator('li')).toHaveText(bullets);
  }
  await panel.getByRole('button', { name: "Close What's new" }).click();
  await expect(panel).toBeHidden();
  await expect(page.locator('.grdc-sidebar-tab[aria-selected="true"]')).toHaveAttribute('data-grdc-tab', selectedTab);
  await expect(page.getByRole('tab', { name: 'Threads', exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('grdc_release_notes_seen'))).toBe(notes.announcementVersion);

  await gotoPRPage(page, { unreadReleaseNotes: true });
  await injectExtension(page);
  await waitForInit(page);
  await expect(page.getByRole('region', { name: "What's new", includeHidden: true })).toBeHidden();
  await page.getByRole('button', { name: "What's new", exact: true }).click();
  await expect(page.getByRole('region', { name: "What's new" })).toBeVisible();
});

test('all five releases remain scrollable while the close button stays available', async ({ page }) => {
  await setup(page);
  const sidebar = page.locator('.grdc-sidebar');
  const panel = await openReleaseNotes(page);
  const history = panel.locator('.grdc-release-notes-history');
  const close = panel.getByRole('button', { name: "Close What's new" });
  await sidebar.evaluate((element) => { element.style.height = '180px'; });
  await expect.poll(() => history.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  const closeBox = await close.boundingBox();
  expect(closeBox.width).toBeGreaterThanOrEqual(24);
  expect(closeBox.height).toBeGreaterThanOrEqual(24);
  await history.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await expect(history.locator('li').last()).toBeInViewport();
  await panel.getByRole('heading', { name: releases.at(-1).title }).scrollIntoViewIfNeeded();
  await expect(panel.getByRole('heading', { name: releases.at(-1).title })).toBeInViewport();
  expect((await close.boundingBox()).y).toBe(closeBox.y);
  await close.click();
  await expect(panel).toBeHidden();
});

test('a bug-fix-only release appears in history without another announcement', async ({ page }) => {
  await setup(page, { seen: notes.announcementVersion, patchRelease: true });
  const panel = page.getByRole('region', { name: "What's new", includeHidden: true });
  await expect(panel).toBeHidden();
  await page.getByRole('button', { name: "What's new", exact: true }).click();
  await expect(panel.getByRole('heading', { level: 3 })).toHaveCount(5);
  await expect(panel.getByRole('heading', { level: 3 }).first()).toContainText('Version 99.0.1');
  expect(await page.evaluate(() => localStorage.getItem('grdc_release_notes_seen'))).toBe(notes.announcementVersion);
});

test('a missing changelog is reported without breaking the sidebar', async ({ page }) => {
  await setup(page, { badChangelog: true });
  const panel = await openReleaseNotes(page);
  await expect(panel.getByRole('alert')).toContainText('Could not load the changelog');
  await panel.getByRole('button', { name: "Close What's new" }).click();
  await expect(page.getByRole('tab', { name: 'Changes', exact: true })).toBeVisible();
});

test('opening changelog images never triggers an external request', async ({ page }) => {
  const requests = [];
  await page.route('https://changelog.invalid/**', (route) => {
    requests.push(route.request().url());
    return route.abort();
  });
  await setup(page, { imageChangelog: true });
  const panel = await openReleaseNotes(page);
  await expect(panel).toContainText('Screenshot (https://changelog.invalid/example.png)');
  await expect(panel.locator('img')).toHaveCount(0);
  expect(requests).toEqual([]);
});

test('a fresh installation shows only the unread dot', async ({ page }) => {
  await setup(page);
  const panel = page.getByRole('region', { name: "What's new", includeHidden: true });
  await expect(page.getByRole('button', { name: "What's new — unread" })).toBeVisible();
  await expect(panel).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('grdc_release_notes_seen'))).toBeNull();
  await openReleaseNotes(page);
  await page.locator('.grdc-sidebar-collapse').click();
  await expect(panel).toBeHidden();
  await expect(page.getByRole('button', { name: "What's new", exact: true })).toHaveAttribute('aria-expanded', 'false');
});

test('opening What\'s new from the collapsed sidebar expands it only until the notes are closed', async ({ page }) => {
  await setup(page, { collapsed: true });
  const sidebar = page.locator('.grdc-sidebar');
  const savedCollapse = () => page.evaluate(() => localStorage.getItem('grdc_sidebar_collapsed'));
  await expect(page.getByRole('region', { name: "What's new", includeHidden: true })).toBeHidden();
  await page.getByRole('button', { name: "What's new — unread" }).click();
  const panel = page.getByRole('region', { name: "What's new", includeHidden: true });
  await expect(panel).toBeVisible();
  expect(await savedCollapse()).toBe('1');

  // Changing the filter rebuilds the sidebar without ending this preview.
  await page.getByRole('button', { name: /^View options/ }).click();
  await page.getByRole('checkbox', { name: 'Show resolved comments' }).uncheck();
  await page.keyboard.press('Escape');
  await expect(panel).toBeVisible();

  await panel.getByRole('button', { name: "Close What's new" }).click();
  await expect(panel).toBeHidden();
  await expect(sidebar).toHaveClass(/grdc-sidebar-collapsed/);
  await expect(page.getByRole('button', { name: "What's new", exact: true })).toBeFocused();
  expect(await savedCollapse()).toBe('1');
});

test('clicking the help button again closes What\'s new like the close button', async ({ page }) => {
  await setup(page, { collapsed: true });
  const sidebar = page.locator('.grdc-sidebar');
  const panel = page.getByRole('region', { name: "What's new", includeHidden: true });
  await page.getByRole('button', { name: "What's new — unread" }).click();
  await expect(panel).toBeVisible();
  await expect(sidebar).not.toHaveClass(/grdc-sidebar-collapsed/);

  const help = page.getByRole('button', { name: "What's new", exact: true });
  await expect(help).toHaveAttribute('aria-expanded', 'true');
  await help.click();
  await expect(panel).toBeHidden();
  await expect(help).toHaveAttribute('aria-expanded', 'false');
  await expect(sidebar).toHaveClass(/grdc-sidebar-collapsed/);
  expect(await page.evaluate(() => localStorage.getItem('grdc_sidebar_collapsed'))).toBe('1');

  // An already-expanded sidebar stays expanded after toggling the notes closed.
  await page.locator('.grdc-sidebar-collapse').click();
  await expect(sidebar).not.toHaveClass(/grdc-sidebar-collapsed/);
  await help.click();
  await expect(panel).toBeVisible();
  await help.click();
  await expect(panel).toBeHidden();
  await expect(sidebar).not.toHaveClass(/grdc-sidebar-collapsed/);
  await expect(page.getByRole('button', { name: "What's new — unread" })).toHaveCount(0);
});

test('a tab shortcut still expands the sidebar after opening What\'s new from collapsed', async ({ page }) => {
  await setup(page, { collapsed: true });
  const panel = await openReleaseNotes(page);
  await page.keyboard.press('2');
  await expect(panel).toBeHidden();
  await expect(page.getByRole('tab', { name: 'Threads', exact: true })).toHaveAttribute('aria-selected', 'true');
  expect(await page.evaluate(() => localStorage.getItem('grdc_sidebar_collapsed'))).toBe('0');
});

test('opening What\'s new keeps an active draft', async ({ page }) => {
  await setup(page, { editing: true });
  await openReleaseNotes(page);
  await expect(page.locator('.grdc-editor-textarea')).toHaveValue('Draft');
});

test('dismissal clears the unread indicator in another open PR tab', async ({ page }) => {
  await setup(page);
  const other = await page.context().newPage();
  await setup(other);
  await page.getByRole('button', { name: "What's new — unread" }).click();
  await expect(other.getByRole('button', { name: "What's new", exact: true })).toBeVisible();
  await expect(other.getByRole('button', { name: "What's new — unread" })).toHaveCount(0);
});

test('the Show What\'s new setting hides the help control without marking notes read', async ({ page }) => {
  await setup(page);
  const other = await page.context().newPage();
  await setup(other);
  const help = page.locator('.grdc-sidebar-release-notes');
  const panel = await openReleaseNotes(page);
  await other.locator('.grdc-sidebar-collapse').click();
  const otherPanel = await openReleaseNotes(other);
  await page.evaluate(() => localStorage.removeItem('grdc_release_notes_seen'));
  await page.getByRole('button', { name: /^View options/ }).click();
  const menu = page.getByRole('dialog', { name: 'View options', exact: true });
  const setting = menu.getByRole('checkbox', { name: "Show What's new" });
  const restore = menu.getByRole('button', { name: 'Restore defaults' });
  await expect(setting).toBeChecked();
  await expect(restore).toBeDisabled();
  await setting.uncheck();
  await expect(help).toBeHidden();
  await expect(panel).toBeHidden();
  await expect(restore).toBeEnabled();
  await expect(other.locator('.grdc-sidebar-release-notes')).toBeHidden();
  await expect(otherPanel).toBeHidden();
  await expect(other.locator('.grdc-sidebar')).toHaveClass(/grdc-sidebar-collapsed/);

  await gotoPRPage(page, { unreadReleaseNotes: true });
  await injectExtension(page);
  await waitForInit(page);
  await expect(help).toBeHidden();
  await page.getByRole('button', { name: /^View options/ }).click();
  await expect(setting).not.toBeChecked();
  await restore.click();
  await expect(setting).toBeChecked();
  await expect(page.getByRole('button', { name: "What's new — unread" })).toBeVisible();
  await expect(page.getByRole('region', { name: "What's new", includeHidden: true })).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('grdc_release_notes_seen'))).toBeNull();
  await expect(other.getByRole('button', { name: "What's new — unread" })).toBeVisible();
});

test('hiding What\'s new shrinks the sidebar to fit and showing it widens it again', async ({ page }) => {
  await setup(page);
  const sidebar = page.locator('.grdc-sidebar');
  // Space between the last visible header button and the bar's right edge.
  const fit = () => page.evaluate(() => {
    const header = document.querySelector('.grdc-sidebar-header');
    const last = [...header.querySelectorAll(':scope > button')].filter((button) => !button.hidden).at(-1);
    return {
      width: parseFloat(getComputedStyle(document.querySelector('.grdc-sidebar')).width),
      trailing: Math.round(header.getBoundingClientRect().right - last.getBoundingClientRect().right),
    };
  });
  const shown = await fit();
  expect(shown.width).toBe(462);

  await page.getByRole('button', { name: /^View options/ }).click();
  const menu = page.getByRole('dialog', { name: 'View options', exact: true });
  await menu.getByRole('checkbox', { name: "Show What's new" }).uncheck();
  await expect.poll(fit).toEqual({ width: 434, trailing: shown.trailing });
  await menu.getByRole('checkbox', { name: 'Enable Listening', exact: true }).check();
  await expect.poll(async () => (await fit()).width).toBe(468);
  await menu.getByRole('checkbox', { name: 'Enable Listening', exact: true }).uncheck();
  await page.keyboard.press('Escape');
  await page.locator('.grdc-sidebar-collapse').click();
  await expect.poll(fit).toEqual({ width: 434, trailing: shown.trailing });
  await page.locator('.grdc-sidebar-collapse').click();

  // A size saved at the old default width must not pin the bar wide.
  await page.evaluate(() => localStorage.setItem('grdc_sidebar_size', JSON.stringify({ width: 462, height: 300 })));
  await gotoPRPage(page, { unreadReleaseNotes: true });
  await injectExtension(page);
  await waitForInit(page);
  await expect.poll(fit).toEqual({ width: 434, trailing: shown.trailing });
  await expect(sidebar).toHaveCSS('height', '300px');

  await page.getByRole('button', { name: /^View options/ }).click();
  await menu.getByRole('checkbox', { name: "Show What's new" }).check();
  await expect.poll(fit).toEqual(shown);
});
