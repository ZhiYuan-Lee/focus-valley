import { executablePath } from './test-app.mjs';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { _electron as electron } from 'playwright-core';

const profile=await mkdtemp(path.join(os.tmpdir(),'valley-routes-'));
const app=await electron.launch({executablePath,args:['--user-data-dir='+profile]});
try {
  const page=await app.firstWindow();
  await page.waitForFunction(()=>window.__tg?.focus?.state==='start',null,{timeout:60000});
  const result=await page.evaluate(()=>{
    const roam=window.__tg.focus.roam;
    const failures=[];
    let checked=0;
    for(const from of roam.sights) for(const to of roam.sights) {
      if(from===to) continue;
      const route=roam.route(from.x,from.z,to);
      if(!route?.length || route.some((p,i)=>i && !roam.clearSegment(route[i-1],p))) failures.push(from.id+' to '+to.id);
      checked++;
    }
    const sequence=seed=>{
      const plan=roam.planner(seed,roam.sights[0]);
      return Array.from({length:roam.sights.length-1},()=>plan().id);
    };
    return {checked,failures,one:sequence(1234),same:sequence(1234),other:sequence(6789)};
  });
  assert.deepEqual(result.failures,[]);
  assert.deepEqual(result.one,result.same);
  assert.notDeepEqual(result.one,result.other);
  assert.equal(new Set(result.one).size,result.one.length);
  console.log('PASS directed routes',result.checked,'and deterministic planner');
  await page.locator('[data-act="configure"]').click();
  await page.locator('[data-act="go"]').click();
  await page.keyboard.press('i');
  await page.locator('#valley-about[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#valley-about').waitFor({state:'hidden'});
  const speeds=[];
  for(const pace of [50,150]) {
    await page.keyboard.press('s');
    await page.locator('#valley-preferences[open]').waitFor();
    await page.locator('[data-pace="'+pace+'"]').click();
    await page.locator('[data-act="close-preferences"]').click();
    const speed=await page.evaluate(async()=>{
      const samples=[];
      while(samples.length<24) {
        await new Promise(resolve=>setTimeout(resolve,120));
        const w=window.__tg.walker;
        if(w.mode==='move' && w.speed>0.1) samples.push(w.speed);
      }
      return samples.sort((a,b)=>a-b)[12];
    });
    speeds.push(speed);
  }
  console.log('Measured moving speeds',speeds);
  assert.ok(speeds[1]>speeds[0]*1.7);
  await page.waitForFunction(()=>window.__tg.focus.session.track.length>=6,null,{timeout:60000});
  await page.keyboard.press('Space');
  const start=await page.evaluate(()=>window.__tg.focus.session.track.length);
  await page.waitForTimeout(2000);
  assert.equal(await page.evaluate(()=>window.__tg.focus.session.track.length),start);
  console.log('PASS track accumulation and paused route');
} finally {await app.close();}
