import {cp,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';import path from 'node:path';
import {scenarios,tickets,policies} from '../src/fixtures.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
await writeFile(path.join(root,'public/demo-data.json'),JSON.stringify({scenarios:scenarios.map(({gold,...s})=>s),tickets,policies,expectations:Object.fromEntries(scenarios.map(s=>[s.id,s.gold]))}));
await mkdir(path.join(root,'website/lib'),{recursive:true});
for(const file of ['engine.mjs','fixtures.mjs','replay.mjs'])await cp(path.join(root,'src',file),path.join(root,'website/lib',file));
await cp(path.join(root,'public'),path.join(root,'website/public'),{recursive:true});
