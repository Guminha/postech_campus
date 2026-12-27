import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const srcs=[...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
const seen=new Set();
const code=[];
for(const src of srcs){
 if(seen.has(src))throw Error('Duplicate script: '+src);
 seen.add(src);
 if(!fs.existsSync(path.join(root,src)))throw Error('Missing script: '+src);
 if(src.startsWith('vendor/'))continue;
 const text=fs.readFileSync(path.join(root,src),'utf8');
 new vm.Script(text,{filename:src});
 code.push(text);
}
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?walk(path.join(dir,d.name)):[path.join(dir,d.name)])}
for(const file of walk(path.join(root,'js')).filter(f=>f.endsWith('.js'))){
 const rel=path.relative(root,file).split(path.sep).join('/');
 if(!seen.has(rel))throw Error('Unloaded JS file: '+rel+' (remove obsolete JS or add it to index.html)');
}
new vm.Script(code.join('\n;\n'),{filename:'all-project-scripts.js'});
console.log('PASS: script paths, syntax, and duplicate global lexical declarations ('+srcs.length+' scripts)');
