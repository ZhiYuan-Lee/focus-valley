import { mkdtemp, cp, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { packager } from '@electron/packager';
const require = createRequire(import.meta.url);
const version = require('../package.json').version;
const intel = process.argv.includes('--intel');
const windows = process.argv.includes('--windows');
const arch = windows || intel ? 'x64' : 'arm64';
const stage = await mkdtemp(path.join(tmpdir(), 'focus-valley-'));
await cp('dist', path.join(stage, 'dist'), { recursive: true });
await mkdir(path.join(stage, 'desktop'));
for (const name of ['main.cjs', 'preload.cjs']) {
  await cp(path.join('desktop', name), path.join(stage, 'desktop', name));
}
if (!windows) {
  const headers = path.resolve(path.dirname(process.execPath), '../include/node');
  execFileSync('xcrun', ['clang', '-arch', intel ? 'x86_64' : 'arm64', '-mmacosx-version-min=13.0', '-bundle', '-fobjc-arc',
    '-framework', 'AppKit', '-undefined', 'dynamic_lookup', '-I', headers, 'desktop/minimize.m',
    '-o', path.join(stage, 'desktop/minimize.node')], {stdio:'inherit'});
}
await writeFile(path.join(stage,'package.json'), JSON.stringify({ name: 'focus-valley-desktop', productName:'专注山谷', version, main:'desktop/main.cjs' }));
const [folder] = await packager({ dir: stage, out:path.join('out',version), name:'专注山谷', platform: windows ? 'win32' : 'darwin', arch,
  appBundleId:'com.focusvalley.desktop', electronVersion: require('electron/package.json').version,
  ...(process.env.ELECTRON_ZIP_DIR && {electronZipDir:process.env.ELECTRON_ZIP_DIR}),
  overwrite:true, asar:{unpack:"**/*.node"}, osxSign:false });
if (windows) {
  const { buildInstaller } = await import('./windows-installer.mjs');
  await buildInstaller(path.resolve(folder), version, stage);
} else {
  const app = path.resolve(folder, '专注山谷.app');
  execFileSync('codesign', ['--force','--deep','--sign','-',app], {stdio:'inherit'});
  execFileSync('codesign', ['--verify','--strict','--deep',app], {stdio:'inherit'});
  await mkdir('out', {recursive:true});
  console.log(app);
}
