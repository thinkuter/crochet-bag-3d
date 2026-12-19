import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'fs';
import { resolve, isAbsolute } from 'path';

const [, , urlArg, outDir] = process.argv;
if (!urlArg || !outDir) {
  console.error('Usage: node test/e2e.mjs <url> <outDir>');
  process.exit(1);
}

const outPath = resolve(outDir);
mkdirSync(outPath, { recursive: true });

let url = urlArg;
if (isAbsolute(urlArg) && !urlArg.startsWith('http')) {
  url = `file://${urlArg}`;
}

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
const beats = ['fibre', 'bobbles', 'clasp', 'hero'];
let browser = null;

async function writeReport(report) {
  writeFileSync(`${outPath}/report.json`, JSON.stringify(report, null, 2));
}

async function main() {
  try {
    browser = await puppeteer.launch({
      executablePath: process.env.CHROME,
      headless: 'new',
      args: [
        '--no-sandbox',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    page.on('requestfailed', (req) => {
      failedRequests.push({ url: req.url(), error: req.failure()?.errorText });
    });

    const isFileUrl = url.startsWith('file://');
    const waitUntil = isFileUrl ? 'load' : 'networkidle0';
    await page.goto(url, { waitUntil, timeout: 180000 });

    await page.waitForFunction(() => window.__ready === true, { timeout: 180000 });

    const shots = [];

    for (let i = 0; i < beats.length; i++) {
      const beat = beats[i];
      await page.evaluate((idx) => window.__story.go(idx), i);
      await new Promise((r) => setTimeout(r, 500));
      const shotPath = `${outPath}/${i}-${beat}.png`;
      await page.screenshot({ path: shotPath, fullPage: false });
      shots.push(shotPath);
    }

    await new Promise((r) => setTimeout(r, 3000));
    const fps = await page.evaluate(() => window.__fps());

    const pass = consoleErrors.length === 0 && pageErrors.length === 0 && failedRequests.length === 0 && shots.length === 4 && fps > 0;

    const report = {
      pass,
      consoleErrors,
      pageErrors,
      failedRequests,
      fps,
      shots,
    };

    await writeReport(report);

    await browser.close();
    process.exit(pass ? 0 : 1);
  } catch (err) {
    const report = {
      pass: false,
      consoleErrors,
      pageErrors,
      failedRequests,
      fps: 0,
      shots: [],
      error: err.message,
      stack: err.stack,
    };
    await writeReport(report);
    if (browser) await browser.close();
    process.exit(1);
  }
}

main();
