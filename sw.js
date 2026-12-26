// Keeps a complete copy of the app on the phone, so it opens instantly and without internet.
// Each version has its own copy. A new version is used only once every file of it has arrived. Books are not kept here: see js/store.js.
const VERSION = 'cdd266d123'; // set by: npm run stamp
const CACHE = `library-app-${VERSION}`;
const FILES = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'fonts/body-pixel.ttf', 'icons/icon-180.png', 'icons/icon-192.png',
  'js/app.js', 'js/cycle.js', 'js/daily.js', 'js/desk.js', 'js/garden.js', 'js/hall.js', 'js/kinds.js', 'js/library.js', 'js/lock.js', 'js/near.js', 'js/places.js', 'js/reveal.js', 'js/samples.js', 'js/saved.js', 'js/store.js', 'js/things.js', 'js/tome.js', 'js/ui.js',
  'art/pixel.js', 'art/colors.js', 'art/scene.js', 'art/books.js', 'art/shelf.js', 'art/extras.js', 'art/upstairs.js', 'art/dome.js', 'art/grand.js', 'art/room.js', 'art/closeup.js', 'art/outside.js', 'art/garden.js', 'art/scroll.js',
  'art/places.js', 'art/cafe.js', 'art/catalogue.js', 'art/gifts.js', 'art/nook.js', 'art/leaves.js', 'art/lending.js', 'art/librarian.js',
];
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map((f) => new Request(`${f}?v=${VERSION}`, { cache: 'reload' }))); // all or nothing
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('library-app') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => (await (await caches.open(CACHE)).match(e.request, { ignoreSearch: true })) ?? fetch(e.request))());
});
