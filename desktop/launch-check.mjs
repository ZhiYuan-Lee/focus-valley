import { bundle } from './test-app.mjs';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const profile = await mkdtemp(path.join(tmpdir(),'valley-finder-'));
execFileSync('/usr/bin/open',['-n',bundle,'--args','--user-data-dir='+profile,'--remote-debugging-address=127.0.0.1','--remote-debugging-port=0']);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let port;
for(let i=0;i<150 && !port;i++) {
  const data=await readFile(path.join(profile,'DevToolsActivePort'),'utf8').catch(()=>null);
  if(data) port=Number(data.split('\n')[0]);
  else await delay(200);
}
assert.ok(port);
const browser=await chromium.connectOverCDP('http://127.0.0.1:'+port);
const client=await browser.newBrowserCDPSession();
const info=await client.send('SystemInfo.getProcessInfo');
const pid=info.processInfo.find(p=>p.type==='browser')?.id;
try {
  const page=browser.contexts()[0].pages()[0];
  await page.waitForFunction(()=>window.__tg?.focus?.state==='start',null,{timeout:60000});
  console.log('LaunchServices opened home',await page.title());
  assert.equal(await page.evaluate(()=>window.__tg.renderer.getContext().isContextLost()),false);

} finally {
  await client.send('Browser.close').catch(()=>{});
  await browser.close().catch(()=>{});
  if(pid) {
    await delay(800);
    try {
      const args=execFileSync('ps',['-p',String(pid),'-o','command='],{encoding:'utf8'});
      if(args.includes(profile)) process.kill(pid,'SIGTERM');
    } catch {}
  }
}
