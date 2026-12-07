import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';

const server = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4175', '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] });
let browser;
try {
  await new Promise((resolve, reject) => {
    server.stdout.on('data', data => { if (data.toString().includes('4175')) resolve(); });
    server.stderr.on('data', data => reject(new Error(data.toString())));
    server.on('error', reject);
  });
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1480, height: 940 }, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:4175');
  await page.locator('.react-flow__node').first().waitFor();
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  // Wait for the graph's fit animation before capturing the final map.
  await page.locator('.react-flow__viewport').evaluate(element => new Promise(resolve => {
    let previous = '', stable = 0;
    const check = () => { const next = element.getAttribute('style'); stable = next === previous ? stable + 1 : 0; previous = next; if (stable > 30) resolve(); else requestAnimationFrame(check); };
    requestAnimationFrame(check);
  }));
  await fs.mkdir('docs', { recursive: true });
  await page.screenshot({ path: 'docs/humanchart.png', animations: 'disabled' });
  await page.getByRole('button', { name: 'Groups', exact: true }).click();
  await page.locator('.group-card').first().waitFor();
  await page.screenshot({ path: 'docs/groups.png', animations: 'disabled' });
  console.log('docs/humanchart.png — Minimal graph view.\ndocs/groups.png — Groups and their members.');
} finally { await browser?.close(); server.kill(); }
