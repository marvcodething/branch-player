#!/usr/bin/env node
// Browser integration checks for the local voting prototype. Requires `npm run dev`.
import { chromium } from 'playwright';

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
const base = 'http://localhost:8080/?story=demo&voting=1';

async function setup() {
  await page.goto(base);
  await page.waitForSelector('#startBtn:not([disabled])', { timeout: 15000 });
  await page.click('#startBtn');
  await page.waitForFunction(() => window.__branch?.engine?.timeline?.some(e => e.node.choices.length > 1));
  await page.evaluate(() => {
    const video = document.querySelector('#video');
    const e = window.__branch.engine.timeline.find(entry => entry.node.choices.length > 1);
    Object.defineProperty(video, 'currentTime', { configurable: true, get: () => window.__voteTestTime ?? 0, set: value => { window.__voteTestTime = value; } });
    video.currentTime = e.start + 0.1;
    e.windowOpen = false;
  });
  const beforeWindow = await page.evaluate(() => window.__branch.engine.vote('too-early', 0));
  assert(beforeWindow === false, 'votes before the window opens are ignored');
  await page.evaluate(() => { window.__branch.engine.timeline.find(e => e.node.choices.length > 1).windowOpen = true; });
}
async function lock() { await page.evaluate(() => { const engine = window.__branch.engine; engine._lock(engine.timeline.find(entry => entry.node.choices.length > 1), 'test'); }); }
async function reset() { await setup(); }
function assert(condition, message) { if (!condition) throw new Error(message); console.log(`ok  ${message}`); }

try {
  await setup();
  await page.keyboard.press('Digit2');
  await page.keyboard.press('KeyW');
  await page.keyboard.press('KeyA');
  await lock();
  let result = await page.evaluate(() => window.__branch.engine.timeline.find(e => e.node.choices.length > 1).voteResult);
  assert(result?.winnerIndex === 1 && result.voters === 3, 'majority wins across key clusters');

  await reset();
  await page.keyboard.press('Digit1');
  await page.keyboard.press('KeyW');
  await page.evaluate(() => { window.__branch.engine.options.tieBreak = 'default'; });
  await lock();
  result = await page.evaluate(() => window.__branch.engine.timeline.find(e => e.node.choices.length > 1).voteResult);
  assert(result?.tied && result.winnerIndex === 0 && result.tieBreak === 'default', '1-1 tie resolves to tied default choice');

  await reset();
  await page.keyboard.press('Digit1');
  await page.keyboard.press('Digit2');
  await lock();
  result = await page.evaluate(() => window.__branch.engine.timeline.find(e => e.node.choices.length > 1).voteResult);
  assert(result?.voters === 1 && result.tally[1] === 1, 'changed vote counts once for the voter');

  await reset();
  await lock();
  result = await page.evaluate(() => { const e = window.__branch.engine.timeline.find(x => x.node.choices.length > 1); return { result: e.voteResult, choice: e.choice, fallback: e.defaultChoice }; });
  assert(result.result === undefined && result.choice === result.fallback, 'no votes use the default fallback');

  const afterLock = await page.evaluate(() => window.__branch.engine.vote('late-voter', 1));
  assert(afterLock === false, 'votes after lock are ignored');

  // Exercise natural playback with voting enabled and check that the MSE handoffs remain one frame.
  await page.goto(base);
  await page.waitForSelector('#startBtn:not([disabled])', { timeout: 15000 });
  await page.click('#startBtn');
  const until = Date.now() + 35000;
  while (Date.now() < until) {
    if (await page.isVisible('#choices') && await page.isEnabled('#choice-0')) await page.keyboard.press('Digit1');
    const count = await page.evaluate(() => window.__branch?.log?.length || 0);
    if (count >= 2) break;
    await page.waitForTimeout(100);
  }
  const seams = await page.evaluate(() => window.__branch.log.slice());
  assert(seams.length >= 2, 'voting playback produces at least two handoffs');
  assert(seams.every(h => h.stalls === 0 && Math.abs(h.gapMs / h.frameMs - 1) < 0.5), 'voting playback seams stay within one frame with no stalls');
  if (errors.length) throw new Error('page errors: ' + errors.join('; '));
} catch (err) {
  console.error('FAIL', err);
  process.exitCode = 1;
} finally {
  await browser.close();
}
