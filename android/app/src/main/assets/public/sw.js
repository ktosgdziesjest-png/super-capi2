/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-5ccb27be'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "ec66604da673533ce432fe6184d1e776"
  }, {
    "url": "pwa-512x512.png",
    "revision": "bde6e7ee080bf881f3992c544fb93ed9"
  }, {
    "url": "pwa-192x192.png",
    "revision": "7f351596eabe0e97c1388dfeaa3abe0c"
  }, {
    "url": "index.html",
    "revision": "abccb96be6b3692250adb31791e11d32"
  }, {
    "url": "icon.svg",
    "revision": "7e18ae2d465f555a8f8e272977369339"
  }, {
    "url": "favicon.ico",
    "revision": "d3f9eae66ef1426c6c2e4e0b56277313"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "a7ff0224427e281e2a236ba568449908"
  }, {
    "url": "assets/index-Ke5E_E-j.js",
    "revision": null
  }, {
    "url": "assets/index-C1gMSqG7.css",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "a7ff0224427e281e2a236ba568449908"
  }, {
    "url": "icon.svg",
    "revision": "7e18ae2d465f555a8f8e272977369339"
  }, {
    "url": "pwa-192x192.png",
    "revision": "7f351596eabe0e97c1388dfeaa3abe0c"
  }, {
    "url": "pwa-512x512.png",
    "revision": "bde6e7ee080bf881f3992c544fb93ed9"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "ec66604da673533ce432fe6184d1e776"
  }, {
    "url": "manifest.webmanifest",
    "revision": "e66d93ca071125837feeac3b43c29e45"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.StaleWhileRevalidate({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
