// The Pages build replaces this suffix on every release.
const prefix = "parle-v2-" + self.registration.scope + "-";
const version = prefix + "BUILD_ID";
const assets = [
  "index.html", "config.js", "start.js", "hint.js", "wordle-it.js", "calendar.js", "solutions.js",
  "editoriale.css", "teams.css", "bacheca.js", "teams.js", "statistics.js", "pending.js", "manifest.json",
  "fonts/dm-sans.woff2", "fonts/fraunces.woff2", "guesses/4.txt", "guesses/5.txt", "guesses/6.txt",
].map(path => new URL(path, self.registration.scope).href);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(assets.map(url => new Request(url, { cache: "reload" })))));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  // Only the app shell. Never store invitation URLs, API results or credentials.
  url.search = "";
  url.hash = "";
  const key = url.href === self.registration.scope ? assets[0] : url.href;
  if (!assets.includes(key)) return;
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(key)) || fetch(event.request)));
});
