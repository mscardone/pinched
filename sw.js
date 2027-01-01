/*
 * Pinched: offline support.
 *
 * The cache is named "pinched-" plus the version number in version.js. On
 * activation this worker deletes only caches whose names begin with
 * "pinched-", because other apps share this web address.
 */
importScripts("version.js");

var PREFIX = "pinched-";
var CACHE = PREFIX + self.PINCHED_VERSION;
var FILES = [
  "./",
  "index.html",
  "app.js",
  "stories.js",
  "levels.js",
  "scene.js",
  "version.js",
  "site.webmanifest",
  "favicon.ico",
  "favicon.svg",
  "favicon-192.png",
  "favicon-512.png",
  "apple-touch-icon.png",
  "icon-maskable-512.png",
  "brand/pinched-symbol-ivory.svg",
  "brand/cardone-horizontal-white.svg",
  "brand/fonts/nunito-bold.ttf"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(FILES.map(function (file) { return new Request(file, { cache: "reload" }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        if (name.indexOf(PREFIX) === 0 && name !== CACHE) { return caches.delete(name); }
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") { return; }
  /* Only this app's own files are handled. Everything else is left alone. */
  if (request.url.indexOf(self.registration.scope) !== 0) { return; }
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(request, { ignoreSearch: true }).then(function (hit) {
        if (hit) { return hit; }
        return fetch(request).catch(function () {
          if (request.mode === "navigate") { return cache.match("index.html"); }
          return Response.error();
        });
      });
    })
  );
});
