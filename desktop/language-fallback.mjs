import { executablePath } from './test-app.mjs';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { _electron as electron } from 'playwright-core';
const profile = await mkdtemp(path.join(tmpdir(), 'valley-language-'));
const app = await electron.launch({executablePath,args:['--user-data-dir='+profile,'-AppleLanguages','(fr-FR,zh-Hans)']});
try {
  const page = await app.firstWindow();
  await page.waitForFunction(()=>window.__tg?.focus?.state==='start',null,{timeout:60000});
  console.log('macOS',await app.evaluate(({app})=>app.getPreferredSystemLanguages()));
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  await page.locator('[data-act="preferences"]').click();
  const select = value => page.locator('label').filter({has:page.locator('[name="language"][value="'+value+'"]')}).click();
  await select('zh');
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
  await select('auto');
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  for(const [tags,expected] of [[['zh-Hant','fr'],'zh-CN'],[['en-GB','zh'],'en'],[[],'en']]) {
    await app.evaluate(({app},list)=>{app.getPreferredSystemLanguages=()=>list;},tags);
    await page.evaluate(()=>window.dispatchEvent(new Event('languagechange')));
    assert.equal(await page.locator('html').getAttribute('lang'),expected);
  }
  console.log('PASS unsupported primary with Chinese secondary, manual override, Chinese/English and missing language');
} finally {await app.close();}
