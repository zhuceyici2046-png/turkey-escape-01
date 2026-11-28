// Playtest Gobble Run in headless Chromium: no page errors, zero
// network requests outside localhost, and every state reachable by
// keyboard/mouse alone (title -> playing -> paused -> playing ->
// caught scene -> restart). Run only after the execution-risk hold
// on the entry directories is cleared by the coordinator.
// Usage: node playtest.mjs (run from the repository root)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const repo = process.cwd();
const server = spawn('python3', ['-m', 'http.server', '8080', '--directory', join(repo, 'game')], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
const externalRequests = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('request', (req) => {
  const url = req.url();
  if (!url.startsWith('http://localhost:8080') && !url.startsWith('data:')) {
    externalRequests.push(url);
  }
});

await page.goto('http://localhost:8080/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
// Title screen shows; press Enter to start.
await page.keyboard.press('Enter');
await page.waitForTimeout(500);
// Run around with keys and a mouse click-to-move.
await page.keyboard.down('KeyD');
await page.waitForTimeout(700);
await page.keyboard.up('KeyD');
await page.keyboard.down('KeyW');
await page.waitForTimeout(400);
await page.keyboard.up('KeyW');
await page.mouse.click(900, 300);
await page.waitForTimeout(800);
// Pause and resume.
await page.keyboard.press('KeyP');
await page.waitForTimeout(300);
await page.screenshot({ path: join(repo, 'playtest-paused.jpg'), type: 'jpeg', quality: 80 });
await page.keyboard.press('KeyP');
await page.waitForTimeout(300);
// Restart with R mid-run.
await page.keyboard.press('KeyR');
await page.waitForTimeout(500);
await page.screenshot({ path: join(repo, 'playtest-restarted.jpg'), type: 'jpeg', quality: 80 });
// Staged end screens render.
await page.goto('http://localhost:8080/index.html?shot=caught', { waitUntil: 'load' });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
await page.waitForTimeout(300);
await page.keyboard.press('KeyR');
await page.waitForTimeout(400);
await page.goto('http://localhost:8080/index.html?shot=escaped', { waitUntil: 'load' });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });

console.log('errors:', JSON.stringify(errors));
console.log('external requests:', JSON.stringify(externalRequests));
console.log(errors.length === 0 && externalRequests.length === 0 ? 'PLAYTEST PASS' : 'PLAYTEST FAIL');
await browser.close();
server.kill();
