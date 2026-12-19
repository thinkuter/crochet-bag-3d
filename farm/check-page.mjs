// usage: node farm/check-page.mjs <workdir> <outdir> [path]  : loads the page, runs the 4 story beats, fps, errors
import { serve } from './serve.mjs';
import { openPage } from './browser.mjs';
const [, , dir, out, path = '/index.html'] = process.argv;
const { port, close } = await serve(dir);
const { browser, page, errors } = await openPage(`http://127.0.0.1:${port}${path}`, { dpr: 2 });
const rep = { ready: false, beats: [], fps: 0, errors };
try {
  await page.waitForFunction('window.__ready === true', { timeout: 120000 }); rep.ready = true;
  const beats = await page.evaluate('window.__story.beats');
  for (let i = 0; i < beats.length; i++) {
    await page.evaluate(i => window.__story.go(i), i);
    await page.screenshot({ path: `${out}/${i}-${beats[i]}.png` }); rep.beats.push(beats[i]);
  }
  await new Promise(s => setTimeout(s, 3000));
  rep.fps = await page.evaluate('window.__fps()');
} catch (e) { rep.err = e.message; }
await browser.close(); close();
rep.pass = rep.ready && rep.beats.length === 4 && errors.length === 0 && rep.fps > 0;
console.log(JSON.stringify(rep, null, 1));
process.exit(rep.pass ? 0 : 1);
