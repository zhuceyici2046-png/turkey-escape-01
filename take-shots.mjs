// Take Gobble Run's screenshots in headless Chromium: serve game/
// locally, open each ?shot= scene from shots.json, wait for
// window.__shotReady, save a JPEG. Run only after the execution-risk
// hold on the entry directories is cleared by the coordinator.
// Usage: node take-shots.mjs (run from the repository root)
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const repo = process.cwd();
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
const outDir = join(repo, 'screenshots');

const server = spawn('python3', ['-m', 'http.server', '8080', '--directory', join(repo, 'game')], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
page.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text());
});

for (const shot of shots) {
  await page.goto(`http://localhost:8080/index.html${shot.query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(outDir, shot.name), type: 'jpeg', quality: 82 });
  console.log('saved', shot.name);
}
await browser.close();
server.kill();
