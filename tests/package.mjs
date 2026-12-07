import { _electron as electron, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';

const tempRoot = path.join(os.tmpdir(), 'opencode');
await fs.mkdir(tempRoot, { recursive: true });
const profile = await fs.mkdtemp(path.join(tempRoot, 'humanchart-package-'));
let app;
let page;
const errors = [];
try {
  const executable = process.argv[2] || path.resolve('release/linux-unpacked/humanchart');
  app = await electron.launch({ executablePath: executable, args: ['--no-sandbox', '--disable-gpu'], env: { ...process.env, HUMAN_CHART_DATA_DIR: profile }, timeout: 30000 });
  page = await app.firstWindow();
  page.on('pageerror', error => errors.push(error.message));
  assert.equal(await app.evaluate(({ app }) => app.isPackaged), true);
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  await page.locator('.react-flow__node[data-id="maya"]').click();
  await expect(page.getByRole('complementary', { name: "Maya Chen's details" })).toBeVisible();
  await page.getByRole('button', { name: 'Edit person', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Notes', { exact: true }).fill('Verified in the packaged Linux application.');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.locator('.save-status')).toHaveText('Saved on this device');
  const saved = JSON.parse(await fs.readFile(path.join(profile, 'network.json'), 'utf8'));
  assert.equal(saved.people.find(person => person.id === 'maya').notes, 'Verified in the packaged Linux application.');
  assert.deepEqual(errors, []);
  await page.getByRole('button', { name: 'Close person details' }).click();
  await page.getByRole('button', { name: 'Groups', exact: true }).click();
  await expect(page.locator('.group-card')).toHaveCount(5);
  console.log('PASS: Packaged Linux binary launches, loads bundled graph/assets, opens profiles, and saves to its local file.');
} catch (error) {
  console.error('Renderer errors:', errors);
  if (page) {
    await page.screenshot({ path: '/tmp/opencode/humanchart-package-failure.png' });
    console.error('Dialogs:', await page.locator('dialog').evaluateAll(dialogs => dialogs.map(dialog => ({ open: dialog.open, title: dialog.querySelector('h2')?.textContent, labels: [...dialog.querySelectorAll('label')].map(label => label.textContent?.slice(0, 70)) }))));
  }
  throw error;
} finally {
  if (app) await app.close();
  await fs.rm(profile, { recursive: true, force: true });
}
