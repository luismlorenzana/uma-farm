# The placeholder

What uma-farm.web.app serves until the new Uma Farm first goes live: one static page at every path, and a `sw.js` that
replaces the old game's service worker and removes itself. The page clears what the old game left on a device (its
service worker, caches, IndexedDB and local storage), and the hosting headers ask the browser to do the same.

Nothing here makes a network call or asks for a sign-in. It's already on the site, and nothing deploys it
any more. The first run of [Go live](../../infra/README.md#what-goes-where-and-when) puts the game in its place, and then this folder can go.
