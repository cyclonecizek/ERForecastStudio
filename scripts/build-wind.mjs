import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const source = readFileSync('src/wind.ts','utf8');
writeFileSync('docs/wind.js', stripTypeScriptTypes(source).replace(/ +$/gm, ''));
