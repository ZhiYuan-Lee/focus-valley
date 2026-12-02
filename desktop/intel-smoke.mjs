import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { _electron as electron } from 'playwright-core';
import { executablePath } from './test-app.mjs';

const profile = await mkdtemp(path.join(tmpdir(), 'valley-intel-smoke-'));
const app = await electron.launch({executablePath, args:['--user-data-dir='+profile], timeout:120000});
try {
  const runtime = await app.evaluate(({app})=>({arch:process.arch, translated:app.runningUnderARM64Translation}));
  assert.equal(runtime.arch,'x64');
  console.log('Runtime',runtime);
  const page = await app.firstWindow();
  await page.waitForFunction(()=>window.__tg?.focus?.state==='start',null,{timeout:300000});
  assert.equal(await page.evaluate(()=>window.__tg.renderer.getContext().isContextLost()),false);
  console.log('Valley ready');
  await page.locator('[data-act="configure"]').click();
  const wheel=page.locator('.minute-wheel');
  await page.waitForFunction(()=>document.querySelector('.minute-wheel').offsetWidth && !document.querySelector('.minute-wheel').closest('[inert]'));
  await wheel.press('Home');
  await page.waitForFunction(()=>document.querySelector('.minute-wheel').getAttribute('aria-valuenow')==='1');
  await page.locator('[data-act="go"]').click();
  await page.waitForFunction(()=>window.__tg.focus.state==='focus' && window.__tg.focus.session.total===60000);
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.__tg.focus.state==='paused');
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.__tg.focus.state==='focus');
  await page.waitForFunction(()=>window.__tg.focus.state==='done',null,{timeout:100000});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('zsg-focus-stats'))?.totalMinutes===1);
  console.log('PASS one real minute, pause, resume and saved completion');
} finally {await app.close();}
