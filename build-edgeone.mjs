import { mkdirSync, readdirSync, lstatSync, statSync, copyFileSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const out=resolve(root,'dist');
const web=new Set(['.js','.json','.bin','.glb','.gltf','.jpg','.jpeg','.png','.webp','.svg','.ogg','.wav','.mp3','.woff2']);
let count=0;
function put(src,to){
  const entry=lstatSync(src);
  if(entry.isSymbolicLink()) throw new Error('Unexpected symlink in the public bundle');
  if(entry.isDirectory()){
    mkdirSync(to);
    for(const name of readdirSync(src)) if(!name.startsWith('.')) put(join(src,name),join(to,name));
  }else if(entry.isFile()&&(web.has(extname(src).toLowerCase())||src.endsWith('.LICENSE'))){
    copyFileSync(src,to); count++;
  }
}
mkdirSync(out);
for(const file of ['index.html','style.css','manifest.json','sandbox-lab.html','sandbox-lab.css']){
  copyFileSync(join(root,file),join(out,file));count++;
}
for(const dir of ['assets','js','vendor'])put(join(root,dir),join(out,dir));
for(const file of ['index.html','sandbox-lab.html','sandbox-lab.css','js/sandbox-lab.js','js/main.js','js/jing-dorm-new.js','assets/data/haust_real_map.json','vendor/three.module.min.js']){
  if(!statSync(join(out,file)).size)throw new Error('Empty build item: '+file);
}
console.log('Static bundle ready: '+count+' public files');
