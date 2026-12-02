import { executablePath } from './test-app.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { _electron as electron } from 'playwright-core';

const temp = await mkdtemp(path.join(tmpdir(), 'valley-window-'));
const app = await electron.launch({
  executablePath,
  args:['--user-data-dir='+temp],
});
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
try {
  const page = await app.firstWindow();
  await page.waitForFunction(()=>window.__tg?.focus?.state==='start',null,{timeout:60000});
  await app.evaluate(async ({app, BrowserWindow})=>{
    await app.dock.show();
    const win=BrowserWindow.getAllWindows()[0];
    win.show();
    app.focus({steal:true});
    win.focus();
  });
  const metrics = () => app.evaluate(({app})=>app.getAppMetrics().map(({type,cpu,memory})=>({
    type,cpuPercent:cpu.percentCPUUsage,residentMiB:Math.round(memory.workingSetSize/1024),
  })));
  await metrics();
  await wait(5000);
  console.log('Foreground sample',await metrics());
  await page.screenshot({path:'out/Mac版启动画面.png'});
  const mini = await app.evaluate(async ({ BrowserWindow,Menu })=>{
    const w=BrowserWindow.getAllWindows()[0];
    await new Promise(r=>setTimeout(r,500));
    const first=w.isFocused();
    Menu.sendActionToFirstResponder('performMiniaturize:');
    await new Promise(r=>setTimeout(r,2000));
    return {wasFocused:first,minimized:w.isMinimized(),visible:w.isVisible()};
  });
  console.log('Native window-menu minimize',mini);
  if (!mini.minimized) await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].hide());
  await wait(1000);
  const before=await page.evaluate(()=>window.__tg.drawnFrames);
  await metrics();
  await wait(5000);
  console.log('Background sample',await metrics());
  const after=await page.evaluate(()=>window.__tg.drawnFrames);
  assert.equal(after,before);
  console.log('PASS',mini.minimized?'Minimized':'Hidden',after-before);
} finally {
  await app.close();
}
