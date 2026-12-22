/* 烟火新年：网络优先、失败回退缓存的简单离线壳 */
var CACHE = 'xinnian-2027-v1';
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function(e){
  if (e.request.method !== 'GET') return;
  var url;
  try { url = new URL(e.request.url); } catch(err){ return; }
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(function(res){
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      }
      return res;
    }).catch(function(){ return caches.match(e.request); })
  );
});
