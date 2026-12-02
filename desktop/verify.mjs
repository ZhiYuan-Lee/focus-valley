import { executablePath } from './test-app.mjs';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { _electron as electron } from 'playwright-core';

const profile = await mkdtemp(path.join(tmpdir(), 'valley-qa-'));
const errors = [];
let app, page;
const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
async function launch(state) {
  app = await electron.launch({executablePath, args:['--user-data-dir=' + profile, ...(process.argv.includes('--english') ? ['-AppleLanguages','(en-US)'] : [])], timeout:30000});
  page = await app.firstWindow();
  page.on('pageerror', e => errors.push(e.message));
  await page.addLocatorHandler(page.locator('dialog[open]'), async () => {
    await page.keyboard.press('Escape');
  });
  await page.waitForFunction(s => window.__tg?.focus?.state === s,state,{timeout:60000});
  assert.ok(await page.evaluate(() => window.__tg.renderer.getContext().getParameter(7938).includes('WebGL 2')));
  console.log('Ready',state);
}
async function snapshot() {
  return page.evaluate(() => ({frames:window.__tg.drawnFrames,
    hidden:document.hidden,state:window.__tg.focus.state, audio:window.__tg.sounds.context.state,
    audioTime:window.__tg.sounds.context.currentTime }));
}
try {
  await launch('start');
  await app.context().setOffline(true);
  await page.reload();
  await page.waitForFunction(()=>window.__tg?.focus?.state==='start',null,{timeout:60000});
  console.log('Offline reload ready');
  await page.locator('[data-act="configure"]').click();
  if (process.argv.includes('--short')) {
    const wheel = page.locator('.minute-wheel');
    await page.waitForFunction(()=>document.querySelector('.minute-wheel').offsetWidth && !document.querySelector('.minute-wheel').closest('[inert]'));
    await wheel.press('Home');
    await page.waitForFunction(()=>document.querySelector('.minute-wheel').getAttribute('aria-valuenow')==='1');
  }
  await page.locator('[data-act="go"]').click();
  await page.waitForFunction(() => window.__tg.focus.state === 'focus');
  console.log('Timer minutes', await page.evaluate(()=>window.__tg.focus.session.total/60000));
  console.log('Graphics', await app.evaluate(({ app })=>app.getGPUFeatureStatus().webgl));
  assert.equal(await page.evaluate(()=>window.__tg.focus.session.total),process.argv.includes('--short') ? 60000 : 1500000);
  const a = await snapshot();
  await delay(5000);
  const b = await snapshot();
  console.log('Foreground',a,b,'FPS', (b.frames-a.frames)/5);
  assert.ok(b.frames>a.frames);
  console.log('Window transitions', await app.evaluate(async ({BrowserWindow})=>{
    const w=BrowserWindow.getAllWindows()[0], events=[];
    for(const ev of ['minimize','restore','show','hide','focus','blur']) w.on(ev,()=>events.push(ev));
    w.minimize();
    await new Promise(r=>setTimeout(r,1600));
    return {events,minimized:w.isMinimized(),visible:w.isVisible(),fullscreen:w.isFullScreen(),canMin:w.isMinimizable()};
  }));
  const minimized = await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isMinimized());
  if (!minimized) {
    console.log('Window server did not minimize; testing native hide');
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].hide());
  }
  await delay(1500);
  const hidden = await snapshot();
  await delay(5000);
  const later = await snapshot();
  console.log(minimized ? 'Minimized' : 'Hidden',hidden,later);
  assert.ok(await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];return w.isMinimized() || !w.isVisible();}));
  assert.equal(hidden.frames,later.frames);
  assert.ok(later.audio === 'running' && later.audioTime-hidden.audioTime>4);
  console.log('Audible',await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.isCurrentlyAudible()));
  await app.evaluate(({ BrowserWindow }) => { const w=BrowserWindow.getAllWindows()[0];w.restore();w.showInactive(); });
  await page.waitForFunction(()=>!document.hidden);
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.__tg.focus.state==='paused');
  const pausedTime = await page.evaluate(()=>window.__tg.focus.session.pausedAt);
  await app.close();
  await launch('paused');
  assert.equal(await page.evaluate(()=>window.__tg.focus.session.pausedAt),pausedTime);
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.__tg.focus.state==='focus');
  await app.evaluate(({powerMonitor}) => powerMonitor.emit('suspend'));
  await page.waitForFunction(()=>window.__tg.focus.state==='paused');
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.__tg.focus.state==='focus');
  await app.close();
  await launch('paused');
  console.log('Restored active session after exit');
  await app.evaluate(({Notification})=>{
    globalThis.qaNotificationCount = 0;
    const show = Notification.prototype.show;
    Notification.prototype.show = function() {
      globalThis.qaNotificationCount++;
      globalThis.qaNotificationTitle = this.title;
      return show.call(this);
    };
  });
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.__tg.focus.state==='focus');
  const remaining = await page.evaluate(()=>{const s=window.__tg.focus.session;return s.total - (Date.now()-s.startAt-s.pausedMs);});
  console.log('Remaining real milliseconds',remaining);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].hide());
  const started = Date.now();
  while(Date.now()-started < remaining+15000) {
    await delay(Math.min(30000,Math.max(1000,remaining-(Date.now()-started))));
    if ((await snapshot()).state==='done') break;
  }
  assert.equal((await snapshot()).state,'done');
  const notifications = await app.evaluate(()=>globalThis.qaNotificationCount);
  assert.equal(notifications,1);
  console.log('Native notification requests', notifications);
  if (process.argv.includes('--english')) {
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await app.evaluate(()=>globalThis.qaNotificationTitle),'Focus Valley');
    console.log('PASS English native notification');
  }
  await app.evaluate(({ BrowserWindow }) => { const w=BrowserWindow.getAllWindows()[0];w.restore();w.showInactive(); });
  await page.locator('[data-act="card"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-f="save"]').href.startsWith('data:image/png'),null,{timeout:30000});
  const expected = process.argv.includes('--short') ? 1 : 25;
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('zsg-focus-stats')).totalMinutes),expected);
  const png = path.join(profile, 'share.png');
  await app.evaluate(({session},file)=>{
    session.defaultSession.once('will-download',(_event, item)=>item.setSavePath(file));
  }, png);
  await page.locator('[data-f="save"]').click();
  let bytes;
  for (let i=0;i<50;i++) {
    bytes=await readFile(png).catch(()=>null);
    if (bytes?.length>10000) break;
    await delay(200);
  }
  assert.equal(bytes?.subarray(1,4).toString(),'PNG');
  console.log('Saved PNG',bytes.length);
  assert.deepEqual(errors,[]);
  console.log('PASS');
} catch (error) {
  console.error('Application errors', errors);
  console.error('Window state', await page?.evaluate(()=>({
    state:window.__tg?.focus?.state,
    sharePanelHidden:document.querySelector('.share-face')?.hidden,
    visibleLayer:document.querySelector('.layer.on')?.dataset.l,
  })).catch(()=>null));
  throw error;
} finally { if(app) await app.close().catch(()=>{}); }
