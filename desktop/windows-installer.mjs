import { execFileSync } from 'node:child_process';
import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Uninstall only the files shipped by this version, leaving user data alone.
async function removalCommands(folder, relative = '') {
  const commands = [];
  for (const entry of await readdir(path.join(folder, relative), { withFileTypes: true })) {
    const name = path.join(relative, entry.name);
    const target = '$INSTDIR\\' + name.split(path.sep).join('\\').replaceAll('$', '$$$$');
    if (entry.isDirectory()) {
      commands.push(...await removalCommands(folder, name));
      commands.push(`RMDir "${target}"`);
    } else {
      commands.push(`Delete "${target}"`);
    }
  }
  return commands;
}

export async function buildInstaller(folder, version, temp) {
  const manifest = path.join(temp, 'uninstall-files.nsh');
  await writeFile(manifest, (await removalCommands(folder)).join('\n'));
  const output = path.resolve('out', `专注山谷-${version}-Windows-x64-Setup.exe`);
  execFileSync('makensis', ['-V2', `-DAPPDIR=${folder}`, `-DOUTPUT=${output}`,
    `-DVERSION=${version}`, `-DREMOVAL=${manifest}`, path.resolve('desktop/windows.nsi')], { stdio: 'inherit' });
  console.log(output);
}
