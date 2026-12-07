import { _electron as electron, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';

const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'humanchart-desktop-test-'));
const backup = path.join(profile, 'export-test.json');
let app;
const launch = () => electron.launch({ args: ['--no-sandbox', '--disable-gpu', '.'], env: { ...process.env, HUMAN_CHART_DATA_DIR: profile }, timeout: 30000 });
try {
  app = await launch();
  let page = await app.firstWindow();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  assert.equal(await page.evaluate(() => typeof window.humanChart?.save), 'function');
  assert.equal(await page.evaluate(() => typeof window.require), 'undefined');
  await page.getByRole('button', { name: 'Start your network', exact: true }).click();
  await page.getByRole('button', { name: 'Start my network', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Full name').fill('Desktop Persistence Test');
  await page.getByRole('dialog').getByLabel('Notes', { exact: true }).fill('Saved by the actual Electron filesystem bridge.');
  await page.getByRole('dialog').getByRole('button', { name: 'Add person', exact: true }).click();
  await expect(page.locator('.save-status')).toHaveText('Saved on this device');
  const data = JSON.parse(await fs.readFile(path.join(profile, 'network.json'), 'utf8'));
  assert.equal(data.people[0].name, 'Desktop Persistence Test');
  assert.equal(data.demo, false);
  assert.equal((await fs.stat(path.join(profile, 'network.json'))).mode & 0o777, 0o600);
  await app.evaluate(({ dialog }, exportPath) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: exportPath }); }, backup);
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await expect(page.getByText('Your network backup has been exported.')).toBeVisible();
  assert.equal(JSON.parse(await fs.readFile(backup, 'utf8')).people.length, 1);
  await app.close(); app = null;
  app = await launch(); page = await app.firstWindow();
  await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await expect(page.locator('.person-node')).toContainText('Desktop Persistence Test');
  await app.evaluate(({ dialog }, importPath) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [importPath] }); }, backup);
  await page.getByRole('button', { name: 'Settings & backups', exact: true }).click();
  await page.getByRole('button', { name: 'Import backup', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Bring your network back.' })).toBeVisible();
  await page.getByRole('button', { name: 'Replace & import', exact: true }).click();
  await expect(page.getByText('Your network has been imported.')).toBeVisible();
  assert.deepEqual(errors, []);
  console.log('PASS: Linux Electron launch, isolated preload, file permissions, real save, export, reopen, and native import.');
} finally {
  if (app) await app.close();
  await fs.rm(profile, { recursive: true, force: true });
}
