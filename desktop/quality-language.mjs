import { executablePath } from './test-app.mjs';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { _electron as electron } from 'playwright-core';

const profile = await mkdtemp(path.join(os.tmpdir(),'valley-quality-'));
const app = await electron.launch({executablePath,args:['--user-data-dir='+profile,'-AppleLanguages','(fr-FR,zh-Hans)']});
try {
  const page = await app.firstWindow();
  const languages = await app.evaluate(({app})=>app.getPreferredSystemLanguages());
  const expected=languages[0]?.toLowerCase().split('-')[0] === 'zh' ? 'zh' : 'en';
  await page.addInitScript(opposite=>{
    Object.defineProperty(navigator,'languages',{get:()=>[opposite]});
    Object.defineProperty(navigator,'language',{get:()=>opposite});
    // Limit animation callbacks for a deterministic low-frame-rate scene.
    const nativeRAF=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=callback=>nativeRAF(time=>setTimeout(()=>callback(performance.now()),90));
  },expected==='en'?'zh-CN':'en-US');
  await page.reload();
  const start = () => page.waitForFunction(()=>window.__tg?.focus?.state==='start',null,{timeout:90000});
  await start();
  assert.equal(await page.locator('html').getAttribute('lang'),expected==='en'?'en':'zh-CN');
  console.log('System vs browser:',languages,await page.evaluate(()=>navigator.languages),'UI',expected);
  const notice=page.locator('.quality-notice');
  await notice.waitFor({state:'visible',timeout:60000});
  await page.locator('[data-quality-dismiss]').click();
  assert.ok(await notice.isHidden());
  await page.reload(); await start();
  await page.waitForTimeout(23500);
  assert.ok(await notice.isHidden());
  assert.ok(await page.evaluate(()=>Date.now()-JSON.parse(localStorage.getItem('zsg-quality-dismissed-at'))<86400000));
  await page.evaluate(()=>localStorage.setItem('zsg-quality-dismissed-at',JSON.stringify(Date.now()-8*86400000)));
  await page.reload(); await start(); await notice.waitFor({state:'visible',timeout:60000});
  await page.locator('[data-quality-accept]').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('zsg-quality')),'low');
  assert.equal(await page.evaluate(()=>window.__tg.frame.paint),0);
  console.log('PASS low FPS prompt, cooldown across restart, expired cooldown and switch to smooth');
} finally { await app.close(); }
