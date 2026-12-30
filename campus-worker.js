// Only versioned game resources under this installation. Navigation always
// goes to the current website, even while an older tab is still running.
const build = null; // stamped by build-edgeone
const base=self.registration.scope;
const prefix='kaiyuan:'+base;
const codeName=prefix+'code:'+build.release;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  try{
    for(const name of await caches.keys()){
      if(name.startsWith(prefix+'code:')&&name!==codeName)await caches.delete(name);
    }
  }catch{} // Private browsing and quota restrictions must not block play.
})()));
function allowed(url){
  if(!url.startsWith(base))return;
  const [path,query]=url.slice(base.length).split(/\?(.*)/s);
  if(!query)return;
  if(query==='v='+build.release&&/^(?:style\.css|(?:js|vendor)\/[\w.-]+\.js)$/.test(path))return codeName;

}
// Share one handle across the entire module graph, retry after transient errors.
let codeCache;
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.mode==='navigate'||req.headers.has('Range'))return;
  const name=allowed(req.url);
  if(!name)return;
  let write;
  const response=(async()=>{
    let store;
    try{
      store=await (codeCache??=caches.open(name));
      const hit=await store.match(req);
      if(hit)return hit;
    }catch{codeCache=null;}
    const result=await fetch(req);
    const type=result.headers.get('Content-Type')||'';
    if(store&&result.status===200&&!result.redirected&&!type.includes('text/html')&&
       !/no-store/i.test(result.headers.get('Cache-Control')||'')){
      try{write=store.put(req,result.clone()).catch(()=>{});}catch{}
    }
    return result;
  })();
  event.respondWith(response);
  event.waitUntil(response.then(()=>write,()=>{}));
});
