import { executablePath, version } from './test-app.mjs';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { _electron as electron } from 'playwright-core';

const profile=await mkdtemp(path.join(os.tmpdir(),'valley-display-'));
const app=await electron.launch({executablePath,args:['--user-data-dir='+profile]});
try {
  const page=await app.firstWindow();
  await page.addInitScript(()=>{
    const request=navigator.wakeLock.request.bind(navigator.wakeLock);
    navigator.wakeLock.request=async type=>{
      const sentinel=await request(type);
      window.qaWakeLock=sentinel;
      return sentinel;
    };
  });
  await page.reload();
  await page.waitForFunction(()=>window.__tg?.focus?.state==='start',null,{timeout:60000});
  const press=key=>page.keyboard.press(key);
  const click=act=>page.locator('[data-act="'+act+'"]').click();
  const language=lang=>page.locator('label').filter({has:page.locator('[name="language"][value="'+lang+'"]')}).click();
  const set=async(key,value)=> {
    const el=page.locator('#slider-'+key);
    await el.press(value===0?'Home':'End');
  };
  const css=key=>page.locator('#focus').evaluate((root,property)=>root.style.getPropertyValue(property),key);
  await press('s');
  for(const [value,want] of [[0,0.6],[100,1.8]]) {
    await set('clockSize',value);
    assert.ok(Math.abs(Number(await css('--timer-scale'))-want)<0.0001);
    await set('opacity',value);
    assert.match(await css('--valley-card-tint'),new RegExp('/ '+value+'%'));
    assert.equal(await css('--valley-card-tint'),await css('--valley-dock-tint'));
  }
  const screenshotDir = path.join('out', version, '回归截图');
  await mkdir(screenshotDir, {recursive:true});
  for(const [mode,label] of [['auto','跟随系统'],['en','English']]) {
    await language(mode);
    await page.locator('[data-language-options]').scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(screenshotDir, '设置-'+label+'.png')});
  }
  await click('close-preferences'); await click('configure'); await click('go');
  await page.waitForFunction(()=>window.qaWakeLock && !window.qaWakeLock.released);
  await press('s'); await page.locator('[data-show-timer]').uncheck();
  assert.ok(await page.locator('#slider-clockSize').isDisabled());
  await click('close-preferences');
  assert.ok(await page.locator('#focus').evaluate(el=>el.classList.contains('hide-session-clock')));
  await press('s'); await page.locator('[data-show-timer]').check();
  await language('zh'); await click('close-preferences');
  await press('Space'); await page.waitForFunction(()=>window.__tg.focus.state==='paused');
  assert.equal(await page.locator('[data-l="paused"] .big').innerText(),'暂停中');
  await press('s'); await language('en'); await click('close-preferences');
  assert.equal(await page.locator('[data-l="paused"] .big').innerText(),'Paused');
  assert.equal(await page.locator('[data-dock-clock]').innerText(),'Resume');
  const end=page.locator('[data-act="end"]');
  await end.focus(); await page.keyboard.down('Enter');
  await page.waitForFunction(()=>window.__tg.focus.state==='done');
  await page.keyboard.up('Enter');
  await page.waitForFunction(()=>window.qaWakeLock?.released);
  await click('card'); await page.waitForFunction(()=>window.__tg.focus.state==='card');
  const first=await page.locator('.share-save').getAttribute('href');
  await press('s'); await language('zh'); await click('close-preferences');
  assert.equal(await page.locator('.share-save').getAttribute('download'),'专注山谷.png');
  assert.notEqual(await page.locator('.share-save').getAttribute('href'),first);
  console.log('PASS display CSS, timer switch in session, live bilingual paused UI and regenerated share image');
} finally { await app.close(); }
