'use strict';

const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { EXT_ROOT, injectAdoExtension, setupAdoExtensionPage, waitForAdoReady } = require('./_helpers');
const fixtures = require('./fixtures/sources');

async function expectSidebarAtTopCenter(page, sidebar) {
  const box = await sidebar.boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(4);
  expect(box.y).toBeLessThanOrEqual(6);
  expect(box.x + box.width / 2).toBeCloseTo(page.viewportSize().width / 2, 0);
}

test('opens the sidebar expanded at the top center with no saved layout', async ({ page }) => {
  await setupAdoExtensionPage(page, { sidebarState: false });
  const sidebar = page.locator('.adrc-sidebar');
  await expect(sidebar.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
  await expectSidebarAtTopCenter(page, sidebar);
});

test.describe('ADO sidebar and keyboard navigation', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdoExtensionPage(page);
  });

  test('switches all panes, keeps navigation while collapsed, and resets layout', async ({ page }) => {
    const sidebar = page.locator('.adrc-sidebar');
    await expect(sidebar.locator('.adrc-sidebar-tab[data-tab="changes"]')).toHaveClass(/adrc-sidebar-tab-active/);
    await expect(sidebar).toHaveCSS('left', '744px');

    await page.keyboard.press('3');
    await expect(sidebar.locator('.adrc-sidebar-tab[data-tab="outline"]')).toHaveClass(/adrc-sidebar-tab-active/);
    await page.keyboard.press('2');
    await expect(sidebar.locator('.adrc-sidebar-tab[data-tab="threads"]')).toHaveClass(/adrc-sidebar-tab-active/);

    await page.keyboard.press('t');
    await expect(sidebar).toHaveClass(/adrc-sidebar-collapsed/);
    await expect(sidebar.locator('.adrc-sidebar-changes-nav')).toBeVisible();
    await expect(sidebar.locator('.adrc-sidebar-thread-nav')).toBeVisible();
    await expect(sidebar.locator('.adrc-sidebar-diff-icon')).toBeVisible();
    await expect(sidebar.locator('.adrc-sidebar-thread-icon')).toBeVisible();
    await expect(sidebar.locator('.adrc-sidebar-collapse')).toHaveAttribute('aria-expanded', 'false');

    await page.keyboard.press('Shift+T');
    await expect(sidebar).not.toHaveClass(/adrc-sidebar-collapsed/);
    await expect(sidebar.locator('.adrc-sidebar-tab[data-tab="threads"]')).toHaveClass(/adrc-sidebar-tab-active/);
    await expectSidebarAtTopCenter(page, sidebar);
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('adrc-sidebar-state-v1')));
    expect(state.visible).toBe(true);
    expect(state.collapsed).toBe(false);
    expect(state.tab).toBe('threads');
    expect(state.width).toBe(520);
    expect(state.height).toBe(480);
  });

  test('the b shortcut still expands a collapsed sidebar and shows Outline', async ({ page }) => {
    const sidebar = page.locator('.adrc-sidebar');
    const toggle = sidebar.getByRole('button', { name: 'Collapse sidebar' });
    await toggle.click();
    await expect(sidebar.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();

    await page.keyboard.press('b');

    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(sidebar.getByRole('tab', { name: /^Outline/, selected: true })).toBeVisible();
  });

  test('does not hijack sidebar shortcuts while the user is typing', async ({ page }) => {
    const sidebar = page.locator('.adrc-sidebar');
    const before = await page.evaluate(() => window.ADORC_probe.sidebar().state);
    const h1 = page.locator('.markdown-preview-container h1', { hasText: 'Design Review' });
    await h1.hover();
    await h1.locator('.adrc-comment-btn').dispatchEvent('click');

    const textarea = page.locator('.adrc-compose-editor textarea');
    await textarea.press('t');
    await textarea.press('1');
    await expect(textarea).toHaveValue('t1');

    const after = await page.evaluate(() => window.ADORC_probe.sidebar().state);
    expect(after.collapsed).toBe(before.collapsed);
    expect(after.tab).toBe(before.tab);
    await expect(sidebar.locator('.adrc-sidebar-tab[data-tab="changes"]')).toHaveClass(/adrc-sidebar-tab-active/);
  });

  test('walks current-file threads with j/k and boundary keys', async ({ page }) => {
    await page.keyboard.press('3');
    await page.keyboard.press('h');
    await expect.poll(() => page.evaluate(() => window.ADORC_probe.sidebar().activeThreadId)).toBe('101');

    await page.keyboard.press('j');
    await expect.poll(() => page.evaluate(() => window.ADORC_probe.sidebar().activeThreadId)).toBe('102');
    await expect(page.locator('.adrc-sidebar-thread-count span')).toHaveText('2/2 (3)');
    await expect(page.locator('.adrc-thread-panel[data-thread-id="102"]')).toBeVisible();

    await page.keyboard.press('k');
    await expect.poll(() => page.evaluate(() => window.ADORC_probe.sidebar().activeThreadId)).toBe('101');
    await expect(page.locator('.adrc-sidebar-thread-count span')).toHaveText('1/2 (3)');
    // Thread navigation preserves the pane the reviewer was using.
    await expect(page.locator('.adrc-sidebar-tab[data-tab="outline"]')).toHaveClass(/adrc-sidebar-tab-active/);
  });

  test('filters resolved threads without changing the PR-wide total', async ({ page }) => {
    await page.keyboard.press('2');
    const filter = page.locator('.adrc-sidebar-filter');
    await filter.click();

    await expect(page.locator('.adrc-sidebar-thread-card')).toHaveCount(2);
    await expect(page.locator('.adrc-sidebar-thread-card[data-thread-id="102"]')).toHaveCount(0);
    await expect(page.locator('[data-count="threads"]')).toHaveText('3');
    await expect(filter).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.adrc-sidebar-thread-count span')).toHaveText('1/1 (2)');
    const filtered = await page.evaluate(() => window.ADORC_probe.sidebar());
    expect(filtered.visibleThreadCount).toBe(2);

    await filter.click();
    await expect(page.locator('.adrc-sidebar-thread-card')).toHaveCount(3);
    await expect(filter).toHaveAttribute('aria-pressed', 'false');
  });

  test('keeps thread groups in stable file order while highlighting the current file', async ({ page }) => {
    await page.keyboard.press('2');
    const groups = page.locator('.adrc-sidebar-thread-list > .adrc-sidebar-file-group');
    await expect(groups).toHaveText(['docs/design.md', 'docs/other.md']);

    await page.locator('.adrc-sidebar-thread-card[data-thread-id="103"]').click();
    await expect.poll(() => new URL(page.url()).searchParams.get('path')).toBe('/docs/other.md');
    await expect(groups).toHaveText(['docs/design.md', 'docs/other.md']);
    await expect(groups.nth(0)).not.toHaveClass(/adrc-sidebar-file-current/);
    await expect(groups.nth(1)).toHaveClass(/adrc-sidebar-file-current/);
    await expect(page.locator('.adrc-sidebar-thread-count span')).toHaveText('1/1 (3)');
  });

  test('shows a dimmed file-scoped Threads zero while preserving the PR total', async ({ page }) => {
    await page.evaluate((path) => window.__ADO_FIXTURE__.openPath(path), fixtures.NEW_PATH);
    await waitForAdoReady(page, fixtures.NEW_PATH, 3);
    const counter = page.locator('.adrc-sidebar-thread-count');
    await expect(counter.locator('span')).toHaveText('0/0 (3)');
    await expect(counter).toHaveClass(/adrc-sidebar-count-empty/);
    await expect(counter).toHaveAttribute('aria-label', '0 of 0 threads in this file · 3 threads in this pull request');

    await page.locator('.adrc-sidebar-thread-icon').click();
    await waitForAdoReady(page, fixtures.DESIGN_PATH, 3);
    await expect.poll(() => page.evaluate(() => window.ADORC_probe.sidebar().activeThreadId)).toBe('101');
    await expect(counter.locator('span')).toHaveText('1/2 (3)');
    await expect(counter).not.toHaveClass(/adrc-sidebar-count-empty/);
  });

  test('header icons jump to the first item in the current file without changing tabs', async ({ page }) => {
    const sidebar = page.locator('.adrc-sidebar');
    await page.keyboard.press('3');

    await page.keyboard.press(']');
    await page.keyboard.press(']');
    await expect.poll(() => page.evaluate(() => window.ADORC_probe.sidebar().activeChangeIndex)).toBe(2);
    await sidebar.locator('.adrc-sidebar-diff-icon').click();
    await expect.poll(() => page.evaluate(() => window.ADORC_probe.sidebar().activeChangeIndex)).toBe(0);
    await expect(sidebar.locator('.adrc-sidebar-changes-count span')).toHaveText('1/4 (10)');

    await page.keyboard.press('h');
    await page.keyboard.press('j');
    await expect.poll(() => page.evaluate(() => window.ADORC_probe.sidebar().activeThreadId)).toBe('102');
    await sidebar.locator('.adrc-sidebar-thread-icon').click();
    await expect.poll(() => page.evaluate(() => window.ADORC_probe.sidebar().activeThreadId)).toBe('101');
    await expect(sidebar.locator('.adrc-sidebar-thread-count span')).toHaveText('1/2 (3)');
    await expect(sidebar.locator('.adrc-sidebar-tab[data-tab="outline"]')).toHaveClass(/adrc-sidebar-tab-active/);
  });

  test('same-file change cards scroll the nested ADO content surface', async ({ page }) => {
    const changeCount = await page.evaluate(() => window.ADORC_probe.sidebar().changeCount);
    expect(changeCount).toBeGreaterThanOrEqual(2);

    const designCards = page.locator('.adrc-sidebar-change-card[data-path="/docs/design.md"]');
    await expect(designCards).toHaveCount(4);
    await designCards.nth(2).click();
    await expect.poll(() => page.evaluate(() => window.ADORC_probe.sidebar().activeChangeIndex))
      .toBe(2);
    await expect(page.locator('.adrc-sidebar-changes-count span')).toHaveText(`3/4 (${changeCount})`);
    await expect.poll(() => page.locator('#preview-scroll').evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);
    await expect(page.locator('.markdown-preview-container .adrc-change-target-pulse')).toHaveCount(1);
  });

  test('folds heading sections and navigates through the Outline pane', async ({ page }) => {
    const architecture = page.locator('.markdown-preview-container h2', { hasText: 'Architecture' });
    const toggle = architecture.locator('.adrc-collapse-toggle');
    await toggle.dispatchEvent('click');
    await expect(architecture).toHaveClass(/adrc-section-collapsed/);
    await expect(page.locator('.markdown-preview-container p', { hasText: 'The worker uses a durable queue.' }))
      .toHaveClass(/adrc-collapsed-hidden/);

    await toggle.dispatchEvent('click');
    await expect(architecture).not.toHaveClass(/adrc-section-collapsed/);

    await page.keyboard.press('3');
    const implementation = page.locator('.adrc-outline-row', { hasText: 'Implementation' });
    await implementation.click();
    await expect(implementation).toHaveClass(/adrc-outline-active/);
    await expect.poll(() => page.locator('#preview-scroll').evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);
  });

  test('drags the sidebar header and persists the resulting position', async ({ page }) => {
    const sidebar = page.locator('.adrc-sidebar');
    const spacer = sidebar.locator('.adrc-sidebar-header-spacer');
    const [before, spacerBox] = await Promise.all([sidebar.boundingBox(), spacer.boundingBox()]);
    expect(before).not.toBeNull();
    expect(spacerBox).not.toBeNull();

    await page.mouse.move(spacerBox.x + spacerBox.width / 2, spacerBox.y + spacerBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(spacerBox.x + spacerBox.width / 2 - 70, spacerBox.y + spacerBox.height / 2 + 35, { steps: 5 });
    await page.mouse.up();

    const after = await sidebar.boundingBox();
    expect(after.x).toBeLessThan(before.x - 40);
    expect(after.y).toBeGreaterThan(before.y + 20);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('adrc-sidebar-state-v1')));
    expect(stored.left).toBeCloseTo(after.x, 0);
    expect(stored.top).toBeCloseTo(after.y, 0);
  });
});

test('remembers a smaller expanded sidebar after collapsing and reloading', async ({ page }) => {
  await setupAdoExtensionPage(page, {
    sidebarState: { left: 100, top: 80, width: 520, height: 340 },
  });
  const sidebar = page.locator('.adrc-sidebar');
  const toggle = sidebar.locator('.adrc-sidebar-collapse');
  const savedSize = () => page.evaluate(() => {
    const { width, height } = JSON.parse(localStorage.getItem('adrc-sidebar-state-v1'));
    return { width, height };
  });
  const resizeBy = async (dx, dy) => {
    const box = await sidebar.boundingBox();
    const x = box.x + box.width - 3;
    const y = box.y + box.height - 3;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 5 });
    await page.mouse.up();
  };

  await resizeBy(240, 120);
  await expect.poll(savedSize).toEqual({ width: 760, height: 460 });
  await resizeBy(-320, -160);
  expect(await sidebar.boundingBox()).toMatchObject({ width: 480, height: 300 });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(sidebar).toHaveCSS('width', '480px');
  await expect(sidebar).toHaveCSS('height', '300px');

  // Reload straight after another resize, without first collapsing the sidebar.
  await resizeBy(0, -70);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ path: path.join(EXT_ROOT, 'styles.css') });
  await injectAdoExtension(page);
  await expect(sidebar).toHaveCSS('width', '480px');
  await expect(sidebar).toHaveCSS('height', '230px');
});

test.describe('ADO sidebar always stays reachable', () => {
  test('a previously hidden sidebar comes back collapsed with no dismiss button or launcher', async ({ page }) => {
    await setupAdoExtensionPage(page, { sidebarState: { visible: false, collapsed: false, tab: 'threads' } });
    const sidebar = page.locator('.adrc-sidebar');
    await expect(sidebar).toBeVisible();
    await expect(sidebar).toHaveClass(/adrc-sidebar-collapsed/);
    await expect(page.locator('.adrc-sidebar-hide')).toHaveCount(0);
    await expect(page.locator('.adrc-sidebar-launcher')).toHaveCount(0);

    await page.keyboard.press('t');
    await expect(sidebar).not.toHaveClass(/adrc-sidebar-collapsed/);
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('adrc-sidebar-state-v1')));
    expect(state.visible).toBe(true);
    expect(state.collapsed).toBe(false);
    expect(state.tab).toBe('threads');
  });

  test('the collapsed bar only makes room for the loading hint while it is visible', async ({ page }) => {
    await setupAdoExtensionPage(page, { sidebarState: { collapsed: true, left: 400 } });
    const sidebar = page.locator('.adrc-sidebar');
    const hint = sidebar.locator('.adrc-sidebar-loading-hint');
    const measure = () => page.evaluate(() => {
      const panel = document.querySelector('.adrc-sidebar');
      const header = panel.querySelector('.adrc-sidebar-header');
      return {
        width: panel.getBoundingClientRect().width,
        overflow: header.scrollWidth - header.clientWidth,
        spacer: panel.querySelector('.adrc-sidebar-header-spacer').getBoundingClientRect().width,
      };
    });
    await expect(hint).toBeHidden();
    const idle = await measure();
    expect(idle.overflow).toBeLessThanOrEqual(0);
    expect(idle.width).toBeLessThan(520);
    expect(idle.spacer).toBeLessThanOrEqual(2);

    await page.evaluate(() => document.querySelector('.adrc-sidebar-loading-hint')
      .classList.add('adrc-sidebar-loading-hint-visible'));
    await expect(hint).toBeVisible();
    const loading = await measure();
    const hintBox = await hint.boundingBox();
    expect(loading.width - idle.width).toBeGreaterThanOrEqual(hintBox.width - 4);
    expect(loading.overflow).toBeLessThanOrEqual(0);
    expect(loading.spacer).toBeGreaterThanOrEqual(hintBox.width - 4);

    await page.evaluate(() => document.querySelector('.adrc-sidebar-loading-hint')
      .classList.remove('adrc-sidebar-loading-hint-visible'));
    await expect(hint).toBeHidden();
    expect((await measure()).width).toBe(idle.width);

    await page.evaluate(() => document.querySelectorAll('.adrc-sidebar-nav-count span')
      .forEach((span) => { span.textContent = '123/456 (7890)'; }));
    const large = await measure();
    expect(large.overflow).toBeLessThanOrEqual(0);
    expect(large.width).toBeGreaterThan(idle.width);
  });
});
