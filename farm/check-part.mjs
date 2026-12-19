// usage: node farm/check-part.mjs <workdir> <part> <outdir>
import { serve } from './serve.mjs';
import { openPage } from './browser.mjs';
const [, , dir, part, out] = process.argv;
const { port, close } = await serve(dir);
const { browser, page, errors } = await openPage(`http://127.0.0.1:${port}/checks/part.html?part=${part}`, { w: 600, h: 600 });
let r;
try { await page.waitForFunction('window.__check', { timeout: 120000 }); r = await page.evaluate('window.__check'); }
catch (e) { r = { pass: false, msgs: ['no result: ' + e.message] }; }
await page.screenshot({ path: `${out}/${part}.png` }).catch(() => {});
await browser.close(); close();
const pass = r.pass && errors.length === 0;
console.log(JSON.stringify({ part, pass, msgs: r.msgs, errors }, null, 1));
process.exit(pass ? 0 : 1);
