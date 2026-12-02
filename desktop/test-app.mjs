import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
export const version = require('../package.json').version;
export const bundle = path.resolve(process.env.VALLEY_APP || path.join('out', version, '专注山谷-darwin-arm64', '专注山谷.app'));
export const executablePath = path.join(bundle, 'Contents', 'MacOS', '专注山谷');
