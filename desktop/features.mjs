import { executablePath } from './test-app.mjs';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { _electron as electron } from 'playwright-core';

const profile = await mkdtemp(path.join(tmpdir(), 'valley-features-'));
const app = await electron.launch({ executablePath, args: ['--user-data-dir=' + profile] });
const page = await app.firstWindow();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (/配乐播放失败/.test(message.text())) errors.push(message.text()); });
const action = name => page.locator('[data-act="'+name+'"]').click();
const state = value => page.waitForFunction(v=>window.__tg?.focus?.state===v,value,{timeout:60000});
const radio = (name,value) => page.locator('label').filter({has:page.locator('input[name="'+name+'"][value="'+value+'"]')}).click();
const settings = () => page.evaluate(()=>JSON.parse(localStorage.getItem('zsg-controls')));
async function pick(key,index) {
  const wheel=page.locator('[data-key="'+key+'"]');
  await wheel.focus();
  const current=Number(await wheel.getAttribute('aria-valuenow'));
  for(let i=current;i!==index+1;i+=Math.sign(index+1-current)) {
    await wheel.press(current>index+1?'ArrowLeft':'ArrowRight');
    await page.waitForFunction(({key,expected})=>Number(document.querySelector('[data-key="'+key+'"]').getAttribute('aria-valuenow'))===expected,
      {key,expected:i+Math.sign(index+1-current)});
  }
}
try {
  await page.addInitScript(() => {
    const names = new WeakMap();
    window.qaTrackStarts = [];
    window.qaVolume = {};
    // Observe the real gain nodes changed by each user input without replacing their output.
    let adjusting;
    document.addEventListener('input', event => {
      adjusting = event.target.dataset.preference;
    }, true);
    // Stop observing at the end of this input event, before the ambient animation updates its own gains.
    document.addEventListener('input', () => { adjusting = undefined; });
    const setTarget = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (...args) {
      if (['music', 'environment', 'steps'].includes(adjusting)) window.qaVolume[adjusting] = this;
      return setTarget.apply(this, args);
    };
    const read = Response.prototype.arrayBuffer;
    Response.prototype.arrayBuffer = async function (...args) {
      const bytes = await read.apply(this,args);
      names.set(bytes,this.url);
      return bytes;
    };
    const decode = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = async function (bytes,...rest) {
      const buffer = await decode.call(this,bytes,...rest);
      names.set(buffer,names.get(bytes));
      return buffer;
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this,args);
      const url = names.get(this.buffer);
      if (url?.includes('/music/')) window.qaTrackStarts.push(url.split('/').pop());
      return result;
    };
  });
  await page.reload();
  await state('start');
  await page.emulateMedia({reducedMotion:'reduce'});
  if (!process.argv.includes('--roaming')) {
    const system = await app.evaluate(({app})=>app.getPreferredSystemLanguages());
    const expected=system[0]?.toLowerCase().split('-')[0] === 'zh' ? 'zh' : 'en';
    assert.equal(await page.locator('html').getAttribute('lang'),expected==='zh'?'zh-CN':'en');
    await action('preferences');
    const autoText=page.locator('label').filter({has:page.locator('[name="language"][value="auto"]')});
    assert.match(await autoText.innerText(),/跟随系统|Follow system/);
    for(const [ids,lang] of [[['fr','en-GB','zh'],'en'],[['de','zh-Hant'],'en'],[['zh-Hant','en'],'zh-CN'],[[],'en'],[['ja'],'en']]) {
      await app.evaluate(({app},tags)=>{app.getPreferredSystemLanguages=()=>tags;},ids);
      await page.evaluate(()=>window.dispatchEvent(new Event('languagechange')));
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
    }
    await radio('language','zh');
    await page.reload(); await state('start');
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
    await action('preferences'); await radio('language','en');
    assert.equal(await page.locator('#preferences-title').innerText(),'Settings');
    await radio('language','auto');
    await app.evaluate(({app},tags)=>{app.getPreferredSystemLanguages=()=>tags;},system);
    await page.evaluate(()=>window.dispatchEvent(new Event('languagechange')));
    console.log('PASS system preference order, fallback, manual overrides and restart',system);
    for(const value of [50,75,100,125,150]) {
      await page.locator('[data-pace="'+value+'"]').click();
      assert.equal((await settings()).pace,value);
    }
    for(const key of ['pace','music','environment','steps','clockSize','opacity']) {
      const slider=page.locator('#slider-'+key);
      for(const move of ['Home','End','ArrowLeft']) {
        await slider.press(move);
        const value=Number(await slider.inputValue());
        assert.equal((await settings())[key],value);
        assert.ok((await page.locator('output[for="slider-'+key+'"]').innerText()).includes(key==='pace'?(value/100).toFixed(2):String(value)));
      }
    }
    assert.equal(await page.evaluate(()=>new Set(Object.values(window.qaVolume)).size),3);
    for(const checked of [false,true]) {
      await page.locator('[data-show-timer]').setChecked(checked);
      assert.equal(await page.locator('#slider-clockSize').isEnabled(),checked);
      assert.equal(await page.locator('#focus').evaluate(r=>r.classList.contains('hide-session-clock')),!checked);
    }
    for(const color of ['rose','mist','moss','slate']) {
      await page.locator('[data-color="'+color+'"]').click();
      assert.equal((await settings()).color,color);
      assert.equal(await page.locator('html').getAttribute('data-interface-color'),color);
    }
    for(const [quality,paint] of [['high',3],['low',0],['medium',2]]) {
      await radio('quality',quality);
      assert.equal(await page.evaluate(()=>window.__tg.frame.paint),paint);
    }
    const before=await settings();
    await page.reload(); await state('start'); await action('preferences');
    assert.deepEqual(await settings(),before);
    assert.equal(await page.locator('#slider-music').inputValue(),String(before.music));
    assert.equal(await page.locator('[name="quality"]:checked').inputValue(),'medium');
    console.log('PASS speed presets, slider endpoints and intermediate values, timer switch, four colors, three graphics levels, persistence');
    for (const lang of ['zh','en']) {
      await radio('language',lang); await action('close-preferences'); await action('about');
      for(const pane of ['range','licenses','music']) {
        await page.locator('[data-reading="'+pane+'"]').click();
        assert.ok(await page.locator('#about-'+pane).isVisible());
        if(pane==='range') {
          await page.waitForFunction(()=>document.querySelector('.range-map img').naturalWidth>0);
          assert.equal(await page.locator('.range-map img').getAttribute('src'),lang==='en'?'./roaming-valley-en.webp':'./roaming-valley.webp');
        }
        if(pane==='licenses') assert.match(await page.locator('[data-mit]').innerText(),/Permission is hereby granted/);
        if(pane==='music') assert.equal(await page.locator('#about-music li').count(),4);
        await page.locator('[data-reading="'+pane+'"]').click();
      }
      await action('close-about'); await action('preferences');
    }
    await action('close-preferences');
    await action('full'); await page.waitForFunction(()=>Boolean(document.fullscreenElement));
    // macOS animates the Space after Chromium sets fullscreenElement.
    await page.waitForTimeout(1500);
    await action('full'); await page.waitForFunction(()=>!document.fullscreenElement);
    await page.waitForTimeout(1200);
    await page.keyboard.press('m');
    assert.equal(await page.locator('[data-act="mute"]').getAttribute('aria-pressed'),'false');
    await page.keyboard.press('m');
    await action('configure');
    const minutes=page.locator('.minute-wheel');
    for(const [key,value] of [['Home','1'],['End','180'],['ArrowLeft','179']]) {
      await minutes.press(key); assert.equal(await minutes.getAttribute('aria-valuenow'),value);
    }
    await action('welcome'); await action('configure');
    await page.locator('.goal').fill('QA goal'); await action('go'); await state('focus');
    await action('preferences');
    await radio('music-mode','custom');
    for (const [season,file] of [['春','spring'],['夏','summer'],['秋','autumn'],['冬','winter']]) {
      await radio('music-track',season);
      await page.waitForFunction(f=>window.qaTrackStarts.at(-1)===f+'.m4a',file);
      assert.equal((await settings()).musicTrack,season);
    }
    await radio('music-mode','season');
    await page.waitForFunction(()=>window.qaTrackStarts.at(-1)==='summer.m4a');
    for (const [key,move] of [['music','Home'],['environment','End'],['steps','Home']]) {
      await page.locator('#slider-'+key).press(move);
      await page.waitForFunction(({key,level})=>Math.abs(window.qaVolume[key].value-level)<0.005,
        {key,level:move==='Home'?0:1});
    }
    assert.ok(await page.locator('[data-track-options]').isHidden());
    await action('close-preferences');
    await page.keyboard.press('Space'); await state('paused');
    await page.keyboard.press('Space'); await state('focus');
    const end=page.locator('[data-act="end"]');
    await end.press('Enter'); await state('focus');
    await end.focus(); await page.keyboard.down('Enter'); await state('done'); await page.keyboard.up('Enter');
    assert.match(await page.locator('[data-f="done-goal"]').innerText(),/QA goal/);
    await action('card'); await state('card');
    assert.equal(await page.locator('.share-save').getAttribute('download'),'Focus Valley.png');
    await page.keyboard.press('Escape'); await state('done'); await action('again'); await state('start');
    console.log('PASS bilingual about, maps, licenses, music list, fullscreen, mute, duration boundaries, four custom tracks, follow-season, early finish and English share');
  } else {
    const roles=['兔子','狐狸','旅人','奶牛猫','柴犬'];
    const seasons=['春','夏','秋','冬'];
    let total=0;
    for(let role=0;role<roles.length;role++) {
      for(let season=0;season<4;season++) for(let hour=0;hour<4;hour++) {
        if (await page.locator('.settings-face').isHidden()) await action('configure');
        await pick('role',role); await pick('season',season); await pick('hour',hour);
        await action('go'); await state('focus');
        assert.equal(await page.evaluate(()=>window.__tg.companions.role),roles[role]);
        assert.equal(await page.evaluate(()=>window.__tg.focus.session.season),seasons[season]);
        assert.equal(await page.evaluate(()=>window.__tg.field.uniforms.uPlantSeason.value),[1,0,2,3][season]);
        await page.waitForFunction(h=>Math.abs(window.__tg.sky.hour-h)<0.25,[7,15.5,19.5,22][hour],{timeout:15000});
        await page.waitForFunction(()=>{const t=window.__tg.focus.session.track; const p=window.__tg.walker.feet; return Math.hypot(p.x-t[0][0],p.z-t[0][1])>0.4;},null,{timeout:20000});
        await page.locator('[data-act="end"]').focus(); await page.keyboard.down('Enter'); await state('done'); await page.keyboard.up('Enter');
        assert.ok(await page.evaluate(()=>window.__tg.focus.session.early));
        await action('again');
        total++;
      }
      console.log('PASS roaming',roles[role],total+'/80');
    }
  }
  assert.deepEqual(errors,[]);
} catch (error) {
  console.error('Audio starts / errors',await page.evaluate(()=>window.qaTrackStarts),errors);
  throw error;
} finally {await app.close();}
