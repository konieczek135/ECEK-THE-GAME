// Serwis gry: dokłada nagłówki COOP/COEP (bez nich przeglądarka nie włączy wątków) i trzyma pliki gry w pamięci.
const WERSJA = "dd113636a4";
const DUZE = /\.(bin|js|ttf|png)$/;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("ecek-") && k !== "ecek-" + WERSJA) await caches.delete(k);
  await self.clients.claim();
})()));
function naglowki(r) {
  if (r.status === 0 || r.type === "opaque") return r;
  const h = new Headers(r.headers);
  h.set("Cross-Origin-Opener-Policy", "same-origin");
  h.set("Cross-Origin-Embedder-Policy", "require-corp");
  h.set("Cross-Origin-Resource-Policy", "same-origin");
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const plik = DUZE.test(u.pathname) && !u.pathname.endsWith("sw.js");
    if (plik) {
      const c = await caches.open("ecek-" + WERSJA);
      const m = await c.match(u.pathname + u.search);
      if (m) return naglowki(m);
      const r = await fetch(e.request, { cache: "no-cache" });
      if (r.ok) e.waitUntil(c.put(u.pathname + u.search, r.clone()).catch(() => {}));
      return naglowki(r);
    }
    try { return naglowki(await fetch(e.request, { cache: "no-cache" })); }
    catch (err) { return Response.error(); }
  })());
});
