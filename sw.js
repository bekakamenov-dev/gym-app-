// Кэш для работы без интернета в зале. При изменении файлов увеличь номер версии.
const CACHE = "zal-v26";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "supabase.js",
  "badges/arm.webp", "badges/bolt.webp", "badges/compass.webp", "badges/crown.webp", "badges/cup1.webp", "badges/cup2.webp", "badges/cup3.webp", "badges/dumb.webp", "badges/eleph.webp", "badges/fire.webp", "badges/fire2.webp", "badges/goal.webp", "badges/hands.webp", "badges/home.webp", "badges/snow.webp"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => fetch(new Request(f, { cache: "reload" })).then(r => { if (!r.ok) throw new Error(f + " " + r.status); return c.put(f, r); })))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  // Облако, видео и шрифты идут мимо: здесь только файлы самого приложения
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // Сначала сеть без браузерного кэша (чтобы обновления приходили сразу). Если сети нет или она
  // не ответила за 3 секунды (картинки и скрипты за 1) (подвал, слабый сигнал в зале), отдаём из кэша, ответ сети сохраняем на следующий раз.
  const net = fetch(e.request, { cache: "no-store" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  });
  const slow = new Promise(res => setTimeout(res, e.request.mode === "navigate" ? 3000 : 1000));
  e.respondWith((async () => {
    const first = await Promise.race([net.catch(() => null), slow]);
    if (first) return first;
    return (await caches.match(e.request)) || (e.request.mode === "navigate" && (await caches.match("index.html"))) || net;
  })());
});
// Пуши (этап 6): сервер присылает {title, body, tag, url}
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Зал", { body: d.body || "", tag: d.tag || "zal", icon: "icon-192.png", badge: "icon-192.png", data: { url: d.url || "./" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.startsWith(self.registration.scope) && "focus" in c) return c.focus();
    return self.clients.openWindow(url);
  }));
});
