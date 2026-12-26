/* Offline shell for Lab Results Monitor. Data always comes from Supabase over the network. */
var CACHE = "labmon-v36";
var SHELL = ["./", "./index.html", "./jspdf.min.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(SHELL); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener("fetch", function(e){
  var url = new URL(e.request.url);
  if(e.request.method !== "GET") return;                 // never cache writes
  if(url.hostname.indexOf("supabase.co") >= 0) return;   // always live data
  if(/\/sw\.js$/.test(url.pathname)) return;            // the version check must see the server
  e.respondWith(
    // always ask the server whether our own files changed, or an update can hide for minutes
    fetch(url.origin === location.origin ? new Request(e.request.url, { cache:"no-cache", credentials:"same-origin" }) : e.request).then(function(res){
      if(!res.ok && url.origin === location.origin) throw new Error("bad response");
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      return res;
    }).catch(function(){ return caches.match(e.request).then(function(m){ return m || caches.match("./index.html"); }); })
  );
});
