import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, lstatSync, statSync, copyFileSync } from 'node:fs';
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
for(const file of ['index.html','style.css','manifest.json']){
  copyFileSync(join(root,file),join(out,file));count++;
}
for(const dir of ['assets','js','vendor'])put(join(root,dir),join(out,dir));
for(const file of ['index.html','js/main.js','js/jing-dorm-new.js','assets/data/haust_real_map.json','vendor/three.module.min.js']){
  if(!statSync(join(out,file)).size)throw new Error('Empty build item: '+file);
}
// Cache one coherent module graph, even if parallel work keeps the same source release.
const hash=createHash('sha256');
for(const path of ['style.css','assets/audio/npc/voices.json',...['js','vendor'].flatMap(dir=>
  readdirSync(join(out,dir)).filter(name=>name.endsWith('.js')).sort().map(name=>dir+'/'+name)
)]){
  hash.update(path).update('\0').update(readFileSync(join(out,path))).update('\0');
}
const entry=join(out,'index.html'), html=readFileSync(entry,'utf8');
const startupHashes={};
for(const subdir of ['data','models/npc','textures']){
  const dir=join(out,'assets',subdir);
  for(const name of readdirSync(dir).sort()){
    if(!/\.(?:json|bin|glb|jpg)$/.test(name))continue;
    const file=subdir+'/'+name;
    startupHashes[file]=createHash('sha256').update(readFileSync(join(dir,name))).digest('hex').slice(0,16);
  }
}
hash.update(JSON.stringify(startupHashes));
const worker=readFileSync(join(root,'campus-worker.js'),'utf8');
hash.update(worker);
const release=hash.digest('hex').slice(0,12);
const stamped=html.replace(/(const release\s*=\s*['"])([^'"]+)(['"])/,(_,prefix,id,quote)=>prefix+id+'-'+release+quote);
if(stamped===html)throw Error('Missing client release marker');
const versioned=stamped.replace('const startupHashes = {};','const startupHashes = '+JSON.stringify(startupHashes)+';');
if(versioned===stamped)throw Error('Missing startup asset manifest');
writeFileSync(entry,versioned);
const config={release:versioned.match(/const release = '([^']+)'/)[1]};
const cachedWorker=worker.replace('const build = null;', 'const build = '+JSON.stringify(config)+';');
if(cachedWorker===worker)throw Error('Worker version missing');
writeFileSync(join(out,'campus-worker.js'),cachedWorker);
count++;
console.log('Client revision: '+release);
console.log('Static bundle ready: '+count+' public files');
