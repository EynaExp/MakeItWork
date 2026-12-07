import { test, expect, type Page } from '@playwright/test';

async function startBlank(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start your network', exact: true }).click();
  await page.getByRole('button', { name: 'Start my network', exact: true }).click();
}

async function addPerson(page: Page, name: string, skills: string) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Full name').fill(name);
  await dialog.getByLabel('Role / what they do').fill('Engineer');
  await dialog.getByLabel('Skills & tags').fill(skills);
  await dialog.getByLabel('Notes', { exact: true }).fill('Met at the local workshop. Available for small projects.');
  await dialog.getByRole('button', { name: 'Add person', exact: true }).click();
  await expect(dialog).not.toBeVisible();
}

test('demo graph is usable, filters by skills, and has no page errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Network', exact: true })).toBeVisible();
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  await expect(page.locator('.person-panel')).not.toBeVisible();
  await page.locator('.react-flow__node[data-id="maya"]').click();
  await expect(page.getByRole('complementary', { name: "Maya Chen's details" })).toBeVisible();
  await page.getByRole('button', { name: 'Close person details' }).click();
  await page.getByRole('textbox', { name: 'Search people, skills, or notes' }).fill('branding');
  await expect(page.locator('.match-count')).toHaveText('1 match');
  await expect(page.locator('.node-highlighted')).toHaveCount(1);
  await page.getByRole('button', { name: 'People', exact: true }).click();
  await expect(page.locator('.person-list-card')).toHaveCount(1);
  await page.locator('.person-list-card').click();
  await expect(page.getByRole('complementary', { name: "Maya Chen's details" })).toBeVisible();
  expect(errors).toEqual([]);
});

test('create, connect, edit, reopen, export, and delete a personal network', async ({ page }) => {
  await startBlank(page);
  await addPerson(page, 'Ada Example', 'Rust, Robotics');
  await expect(page.getByRole('complementary', { name: "Ada Example's details" })).toBeVisible();
  await page.getByRole('button', { name: 'Add person', exact: true }).click();
  await addPerson(page, 'Ben Example', 'Woodwork, Robotics');
  await page.getByRole('button', { name: 'Add connection', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('First person').selectOption({ label: 'Ada Example' });
  await dialog.getByLabel('Second person').selectOption({ label: 'Ben Example' });
  await dialog.getByLabel('Relationship name', { exact: true }).fill('Builds with');
  await dialog.getByLabel('Connection notes').fill('Robot workshop in June.');
  await dialog.getByRole('button', { name: 'Add connection', exact: true }).click();
  await expect(page.locator('.react-flow__edge')).toHaveCount(1);
  await page.getByRole('button', { name: 'Edit person', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Location').fill('Berlin');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByText('Berlin', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add to favorites', exact: true }).click();
  await expect(page.locator('.save-status')).toHaveText('Saved on this device');
  await page.reload();
  await expect(page.locator('.react-flow__node')).toHaveCount(2);
  await expect(page.locator('.react-flow__edge')).toHaveCount(1);
  await page.getByRole('button', { name: /Favorites/ }).click();
  await page.getByRole('button', { name: 'People', exact: true }).click();
  await expect(page.locator('.person-list-card')).toHaveCount(1);
  await page.locator('.person-list-card').click();
  await expect(page.getByText('Berlin', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Builds with/ }).click();
  await expect(dialog.getByLabel('Relationship name', { exact: true })).toHaveValue('Builds with');
  await expect(dialog.locator('#relationship-labels option[value="Builds with"]')).toHaveCount(1);
  await expect(page.getByRole('dialog').getByLabel('Connection notes')).toHaveValue('Robot workshop in June.');
  await page.getByRole('dialog').getByRole('button', { name: 'Close dialog' }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^HumanChart-.*\.json$/);
  const path = await download.path();
  const fs = await import('node:fs/promises');
  const backup = JSON.parse(await fs.readFile(path!, 'utf8'));
  expect(backup.people).toHaveLength(2);
  expect(backup.relationships[0].label).toBe('Builds with');
  await page.getByRole('button', { name: 'Remove person', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove person', exact: true }).click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('humanchart.network.v1')!));
  expect(saved.people).toHaveLength(1);
  expect(saved.relationships).toHaveLength(0);
});

test('validates imports, confirms replacement, and preserves imported positions', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  await page.locator('input[type=file]').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{broken') });
  await expect(page.getByText('This file is not valid JSON. Choose a HumanChart backup.')).toBeVisible();
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  const { demoNetwork } = await import('../src/demo');
  const data = demoNetwork(); data.demo = false; data.people[0].position = { x: 999, y: 888 };
  await page.locator('input[type=file]').setInputFiles({ name: 'network.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await expect(page.getByRole('dialog', { name: 'Bring your network back.' })).toBeVisible();
  await page.getByRole('button', { name: 'Replace & import', exact: true }).click();
  await expect(page.locator('.example-bar')).not.toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('humanchart.network.v1')!));
  expect(saved.people[0].position).toEqual({ x: 999, y: 888 });
});

test('dialog supports keyboard navigation, escape, and narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  await page.getByRole('button', { name: 'Add person', exact: true }).click();
  await expect(page.getByRole('dialog').getByLabel('Full name')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Add person', exact: true })).toBeFocused();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('card dragging persists positions and connections can be edited and removed', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('humanchart.network.v1')!).people.find((p: { id: string }) => p.id === 'maya').position);
  const card = page.locator('.react-flow__node[data-id="maya"]');
  await expect(card).toBeVisible();
  const box = (await card.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 50, { steps: 12 });
  await page.mouse.up();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('humanchart.network.v1')!).people.find((p: { id: string }) => p.id === 'maya').position.x)).not.toBe(before.x);
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('humanchart.network.v1')!).people.find((p: { id: string }) => p.id === 'maya').position);
  await page.reload();
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  const reopened = await page.evaluate(() => JSON.parse(localStorage.getItem('humanchart.network.v1')!).people.find((p: { id: string }) => p.id === 'maya').position);
  expect(reopened).toEqual(after);
  await page.locator('.react-flow__node[data-id="maya"]').click();
  await page.getByRole('complementary', { name: "Maya Chen's details" }).getByRole('button', { name: 'Worked with', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Relationship name', { exact: true }).fill('Built a website together');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await page.getByRole('complementary', { name: "Maya Chen's details" }).getByRole('button', { name: 'Built a website together', exact: true }).click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove connection', exact: true }).click();
  await expect(page.locator('.react-flow__edge')).toHaveCount(9);
});

test('a save failure is visible and retry preserves changes', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  await page.locator('.react-flow__node[data-id="maya"]').click();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    let fail = true;
    Storage.prototype.setItem = function(key, value) {
      if (fail) { fail = false; throw new Error('Disk is full'); }
      return original.call(this, key, value);
    };
  });
  await page.getByRole('button', { name: 'Remove from favorites', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Your latest changes are not saved: Disk is full');
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.locator('.save-status')).toHaveText('Saved on this device');
  await expect(page.getByRole('alert')).not.toBeVisible();
  const favorite = await page.evaluate(() => JSON.parse(localStorage.getItem('humanchart.network.v1')!).people.find((p: { id: string }) => p.id === 'maya').favorite);
  expect(favorite).toBe(false);
});

test('unreadable saved data is preserved instead of being overwritten', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  await page.evaluate(() => localStorage.setItem('humanchart.network.v1', 'damaged-data'));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'We couldn’t open your network.' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('humanchart.network.v1'))).toBe('damaged-data');
});

test('settings and start actions remain visible on a small Linux desktop', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 640 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Settings & backups', exact: true })).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Start your network', exact: true })).toBeInViewport();
});

test('drawing between cards creates a labeled relationship', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  await page.getByRole('button', { name: 'Fit network to view', exact: true }).click();
  const source = page.locator('.react-flow__node[data-id="maya"] .react-flow__handle[data-handleid="right"]');
  const target = page.locator('.react-flow__node[data-id="sarah"] .react-flow__handle[data-handleid="left"]');
  // Wait for the fit transition to settle before using canvas coordinates.
  await page.locator('.react-flow__viewport').evaluate(element => new Promise(resolve => {
    let previous: string | null = '', stable = 0;
    const check = () => { const next = element.getAttribute('style'); stable = next === previous ? stable + 1 : 0; previous = next; if (stable > 20) resolve(null); else requestAnimationFrame(check); };
    requestAnimationFrame(check);
  }));
  const a = (await source.boundingBox())!, b = (await target.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 30 });
  await page.mouse.up();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('First person')).toHaveValue('maya');
  await expect(dialog.getByLabel('Second person')).toHaveValue('sarah');
  await dialog.getByLabel('Relationship name', { exact: true }).fill('Met at a conference');
  await dialog.getByRole('button', { name: 'Add connection', exact: true }).click();
  await expect(page.locator('.react-flow__edge')).toHaveCount(11);
});

test('groups show members and selecting one isolates its graph without deleting other people', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Groups', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Groups', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Groups overview', exact: true })).toHaveClass(/active/);
  await expect(page.locator('.group-card')).toHaveCount(5);
  const work = page.getByRole('region', { name: 'Work group', exact: true });
  await expect(work.locator('.group-member')).toHaveCount(4);
  await expect(work).toContainText('Maya Chen');
  await work.getByRole('button', { name: 'Show in graph', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Work', exact: true })).toBeVisible();
  await expect(page.locator('.react-flow__node')).toHaveCount(4);
  await expect(page.locator('.react-flow__edge')).toHaveCount(5);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('humanchart.network.v1')!));
  expect(saved.people).toHaveLength(7);
  expect(saved.relationships).toHaveLength(10);
  await page.getByRole('button', { name: 'People', exact: true }).click();
  await expect(page.locator('.person-list-card')).toHaveCount(4);
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(page.locator('.person-list-card')).toHaveCount(7);
});

test('a person can be opened and added directly from a group', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Groups', exact: true }).click();
  await page.getByRole('region', { name: 'Friends group', exact: true }).getByRole('button', { name: /Sarah Wilson/ }).click();
  await expect(page.getByRole('complementary', { name: "Sarah Wilson's details" })).toBeVisible();
  await page.getByRole('button', { name: 'Close person details', exact: true }).click();
  await page.getByRole('button', { name: 'Add person to Community', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Community', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await addPerson(page, 'Group Member', 'Events');
  await page.getByRole('button', { name: 'Close person details', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Community group', exact: true }).getByRole('button', { name: /Group Member/ })).toBeVisible();
});
