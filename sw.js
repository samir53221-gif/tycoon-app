/* Tycoon service worker v5: NETWORK-FIRST (cache:'no-store', bypasses the browser HTTP cache) for pages, JS, CSS and the manifest;
   CACHE-FIRST only for the immutable /audio/*.mp3 voice notes (served with Range support so iOS Safari can play them). */
var VERSION="v10",CACHE="tycoon-shell-v10";
var SHELL=["./","./index.html","./engine.js","./app.js","./audio-manifest.js","./manifest.json","./icons/icon-180.png","./icons/icon-192.png","./icons/icon-512.png"];
self.addEventListener("install",function(e){
 self.skipWaiting();
 e.waitUntil(caches.open(CACHE).then(function(c){return Promise.all(SHELL.map(function(u){return fetch(new Request(u,{cache:"no-store"})).then(function(r){if(r&&r.ok)return c.put(u,r);}).catch(function(){});}));}));
});
self.addEventListener("activate",function(e){
 e.waitUntil(caches.keys().then(function(keys){
  var upgraded=keys.some(function(k){return /^tycoon-shell-v[1-6]$/.test(k);});
  return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);})).then(function(){return self.clients.claim();}).then(function(){
   /* An old (v1-v4) page cannot reload itself: reload every open window once so the Home Screen app shows the new version immediately. */
   if(!upgraded)return;
   return self.clients.matchAll({type:"window"}).then(function(cs){cs.forEach(function(c){try{c.navigate(c.url);}catch(x){}});});
  });
 }));
});
function isAudio(u){return /\/audio\/.+\.mp3$/i.test(u.pathname);}
function netFirst(req){
 var ctl=new AbortController(),t=setTimeout(function(){ctl.abort();},8000);
 return fetch(req,{cache:"no-store",signal:ctl.signal}).then(function(r){clearTimeout(t);
  if(r&&r.ok&&r.type==="basic"){var c=r.clone();caches.open(CACHE).then(function(ca){ca.put(req,c);}).catch(function(){});}
  return r;
 }).catch(function(){clearTimeout(t);return caches.match(req,{ignoreSearch:true}).then(function(r){return r||(req.mode==="navigate"?caches.match("./index.html"):Response.error());});});
}
function rangeOf(resp,range){
 return resp.arrayBuffer().then(function(buf){
  var m=/bytes=(\d*)-(\d*)/.exec(range||"");if(!m)return resp;
  var size=buf.byteLength,s=m[1]===""?Math.max(0,size-parseInt(m[2],10)):parseInt(m[1],10),en=(m[1]===""||m[2]==="")?size-1:Math.min(parseInt(m[2],10),size-1);
  if(isNaN(s)||s>en||s>=size)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+size}});
  return new Response(buf.slice(s,en+1),{status:206,statusText:"Partial Content",headers:{"Content-Type":resp.headers.get("Content-Type")||"audio/mpeg","Content-Length":String(en-s+1),"Content-Range":"bytes "+s+"-"+en+"/"+size,"Accept-Ranges":"bytes"}});
 });
}
function audioFirst(e){
 var req=e.request,url=req.url,range=req.headers.get("range");
 return caches.open(CACHE).then(function(c){return c.match(url).then(function(hit){
  if(hit)return range?rangeOf(hit.clone(),range):hit;
  return fetch(new Request(url)).then(function(r){
   if(!r||!r.ok)return r;c.put(url,r.clone()).catch(function(){});
   return range?rangeOf(r,range):r;
  });
 });}).catch(function(){return fetch(req);});
}
self.addEventListener("fetch",function(e){
 var req=e.request;if(req.method!=="GET")return;
 var u=new URL(req.url);if(u.origin!==self.location.origin)return;
 if(isAudio(u)){e.respondWith(audioFirst(e));return;}
 e.respondWith(netFirst(req));
});
