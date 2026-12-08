// Service worker: guarda só a "casca" do app para abrir rápido.
// Dados dos atletas NUNCA ficam em cache (requisições ao Supabase passam direto).
const VERSAO = 'aprumo-v0.35.0';
const CASCA = ['./', 'index.html', 'css/app.css?v=0.35.0', 'js/app.js?v=0.35.0', 'js/config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon.svg', 'icons/favicon-32.png', 'icons/apple-touch-icon.png', 'favicon.ico'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(CASCA.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Supabase e CDNs: rede direta
  // rede primeiro (sempre a versão nova); cache só se estiver sem internet
  e.respondWith(
    // no-cache: revalida com o servidor (resposta curta 304 quando nada mudou), sem pegar versão velha do cache HTTP
    fetch(new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })).then((r) => {
      const copia = r.clone();
      caches.open(VERSAO).then((c) => c.put(e.request, copia));
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
  );
});

// Notificações no celular (054): mostra o aviso e, no toque, abre o app na tela certa.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { titulo: 'Aprumo', corpo: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Aprumo', {
    body: d.corpo || '', icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png', tag: d.tag || undefined, data: { url: d.url || './' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) if (c.url.startsWith(self.registration.scope)) { c.focus(); return c.navigate(url); }
    return self.clients.openWindow(url);
  }));
});
