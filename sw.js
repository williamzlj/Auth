/* Service Worker：网络优先 + 离线回退缓存（缓存版本号由构建脚本写入 CACHE）
 * 策略：同源同作用域的 GET 请求先走网络，成功就回写缓存；断网时回退缓存。
 * 页面导航额外以作用域根地址存一份，保证主屏启动地址断网也能打开。 */
var CACHE = 'ga-shell-pages-c9eb7f1d';
var ROOT = new URL('./', self.location.href).href;
var SCOPE_PATH = new URL('./', self.location.href).pathname;

self.addEventListener('install', function (event) {
  self.skipWaiting();
  // 首次安装时预缓存入口页与模板引用的 hashed 资源，保证在线访问一次后即可离线打开
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return fetch(ROOT, { cache: 'reload' }).then(function (res) {
      if (!res || !res.ok) return;
      var pageCopy = res.clone();
      return res.text().then(function (html) {
        var jobs = [cache.put(ROOT, pageCopy)];
        var seen = {};
        var re = /res\.php\?f=[A-Za-z0-9._-]+/g;
        var m;
        while ((m = re.exec(html))) {
          if (seen[m[0]]) continue;
          seen[m[0]] = 1;
          let assetUrl = new URL(m[0], ROOT).href;
          jobs.push(fetch(assetUrl).then(function (r) {
            if (r && r.ok) return cache.put(assetUrl, r);
          }).catch(function () {}));
        }
        return Promise.all(jobs);
      });
    });
  }).catch(function () {}));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE && key.indexOf('ga-shell-') === 0) return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;

  var network = fetch(req);
  var cacheWrite = network.then(function (res) {
    if (!res || !res.ok || res.type !== 'basic') return;
    var forReq = res.clone();
    var forRoot = req.mode === 'navigate' ? res.clone() : null;
    return caches.open(CACHE).then(function (cache) {
      return cache.put(req, forReq).then(function () {
        if (forRoot) return cache.put(ROOT, forRoot);
      });
    });
  }).catch(function () {});
  event.waitUntil(cacheWrite);

  event.respondWith(network.catch(function () {
    return caches.open(CACHE).then(function (cache) {
      return cache.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') {
          return cache.match(ROOT).then(function (rootHit) {
            return rootHit || new Response('', { status: 504, statusText: 'Offline' });
          });
        }
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    });
  }));
});
