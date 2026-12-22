/* 一度ひらけば、電波が弱くても動くようにするしくみ（サービスワーカー）。
   ページや部品を書きかえたら、下の VERSION の数字を1つ上げてください（古い保存分が入れかわります）。
   - ページ（html）… まずネットから。つながらない・遅いとき（3秒）は保存してある分を出す
   - 部品（js・画像）… 保存してある分をすぐ出して、うしろで新しくしておく
   - 記録の送り先（Googleのウェブアプリ）など、ほかのサイトへの通信にはさわらない */
const VERSION = 44;
const CACHE = "minmachi-v3-app-" + VERSION;   // 公開中のページ（minmachi-app-…）と別の名前にして、おたがいの保存を消さない
const CORE = [
  "./", "index.html", "stamp.html", "nazo.html", "extra.html", "omikuji.html", "board.html",
  "tree.html", "card.html", "mukashi.html",
  "js/tabbar.js?v=73", "js/inapp.js?v=1", "js/log.js?v=73", "js/qrscan.js?v=4",
  "js/booths.js?v=73", "js/share.js?v=73", "js/tree.js?v=73", "js/kirie.js?v=73", "js/sodatsu.js?v=73", "js/flow.js?v=73", "js/card.js?v=73", "js/shake.js?v=73", "js/oto.js?v=73", "img/mukashi-old.svg?v=1", "img/mukashi-now.svg?v=1",
  "img/logo.png", "img/icon-192.png", "manifest.webmanifest"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache:"reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("minmachi-v3-app-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function timeout(ms){ return new Promise((_, ng) => setTimeout(() => ng(new Error("timeout")), ms)); }

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === "navigate"){
    // ?s=… や ?p=…（QRの合言葉）が付いていても、保存してあるページを使えるように ignoreSearch
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      // ブラウザが10分おぼえている古いページではなく、新しいか確かめてから出す
      const net = fetch(req.url, { cache:"no-cache" }).then(res => {
        if (res.redirected) return fetch(req);
        if (res.ok){ const u = new URL(req.url); u.search = ""; cache.put(u.href, res.clone()); }
        return res;
      });
      try { return await Promise.race([net, timeout(3000)]); }
      catch(err){
        const hit = await cache.match(req, { ignoreSearch:true });
        if (hit) return hit;
        return net;   // 保存もない → ネットの返事をそのまま待つ
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit){ e.waitUntil(net); return hit; }
    const res = await net;
    return res || new Response("", { status: 504 });
  })());
});
