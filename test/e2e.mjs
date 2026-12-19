#!/usr/bin/env node
// test/e2e.mjs — end-to-end check for crochet-bag-3d.
// Usage: node test/e2e.mjs <url> <outDir>
// Requires CHROME env var pointing at a Chrome/Chromium executable.
// Writes <outDir>/<i>-<beat>.png screenshots and <outDir>/report.json.
// Exits 0 only if the report passes.

import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const url = process.argv[2];
const outDir = process.argv[3];

if (!url || !outDir) {
  console.error('usage: node test/e2e.mjs <url> <outDir>');
  process.exit(1);
}
if (!process.env.CHROME) {
  console.error('CHROME env var must point to a Chrome/Chromium executable');
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
const shots = [];

let pass = false;
let fps = 0;
let browser = null;

try {
  fs.mkdirSync(outDir, { recursive: true });

  browser = await puppeteer.launch({
    executablePath: process.env.CHROME,
    headless: true,
    protocolTimeout: 200000, // slow software frames must not abort screenshots
    args: [
      '--no-sandbox',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(String(err && err.message ? err.message : err));
  });
  page.on('requestfailed', (req) => {
    const failure = req.failure();
    failedRequests.push(`${req.url()} ${failure ? failure.errorText : 'failed'}`);
  });

  // Software WebGL (swiftshader) keeps a render loop busy, so networkidle0
  // never settles. Wait for domcontentloaded, then poll for __ready.
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });

  await page.waitForFunction(
    () =>
      window.__ready === true &&
      !!window.__story &&
      typeof window.__story.go === 'function',
    { timeout: 150000, polling: 500 }
  );

  let beats = await page.evaluate(() =>
    window.__story && Array.isArray(window.__story.beats)
      ? window.__story.beats.slice()
      : null
  );
  if (!beats || beats.length === 0) beats = ['fibre', 'bobbles', 'clasp', 'hero'];

  const heroIndex = Math.max(0, beats.indexOf('hero'));

  for (let i = 0; i < beats.length; i++) {
    const beat = beats[i];

    // Resolves when that beat's camera has settled.
    await page.evaluate((idx) => window.__story.go(idx), i);

    // Small settle delay, then screenshot (keeps the whole run well under 220 s).
    await sleep(600);
    const file = path.join(outDir, `${i}-${beat}.png`);
    await page.screenshot({ path: file, captureBeyondViewport: false });
    shots.push(file);

    if (i === heroIndex) {
      // Measure average fps over the last 2 s after 3 s in the hero beat.
      await sleep(3000);
      try {
        const value = await page.evaluate(() =>
          typeof window.__fps === 'function' ? window.__fps() : 0
        );
        fps = typeof value === 'number' && Number.isFinite(value) ? value : 0;
      } catch {
        fps = 0;
      }
    }
  }

  pass =
    consoleErrors.length === 0 &&
    pageErrors.length === 0 &&
    failedRequests.length === 0 &&
    shots.length === 4 &&
    fps > 0;
} catch (err) {
  console.error('e2e failed:', err && err.message ? err.message : err);
  pass = false;
} finally {
  const report = { pass, consoleErrors, pageErrors, failedRequests, fps, shots };
  try {
    if (outDir) {
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(
        path.join(outDir, 'report.json'),
        JSON.stringify(report, null, 2)
      );
    }
  } catch (writeErr) {
    console.error('could not write report.json:', writeErr.message);
  }
  try {
    if (browser) await browser.close();
  } catch {
    // ignore close errors
  }
  console.log(
    JSON.stringify({
      pass,
      fps,
      consoleErrors: consoleErrors.length,
      pageErrors: pageErrors.length,
      failedRequests: failedRequests.length,
      shots: shots.length,
    })
  );
}

process.exit(pass ? 0 : 1);
