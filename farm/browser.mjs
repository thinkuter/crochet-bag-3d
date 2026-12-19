import puppeteer from 'puppeteer-core';
export async function openPage(url, { w = 390, h = 844, dpr = 1 } = {}) {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push('http ' + r.status() + ': ' + r.url()); });
  page.on('requestfailed', q => errors.push('requestfailed: ' + q.url()));
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  return { browser, page, errors };
}
