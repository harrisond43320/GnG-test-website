// G'N'G app helper (service worker), 2026-10-06.
// Pages: always try the internet first (so a new push shows up right away), fall back to the saved copy,
// then to app/offline.html. Photos, CSS and fonts: show the saved copy fast, refresh it in the background.
// Bump VERSION if this file's rules change. Lives next to the homepage, so in the repo it covers the whole site.
const VERSION = 'gng-v91'; // 2026-12-25: v91 = Proud Partners number badge fixed to 3. Before: 2026-12-24: v90 = one partner taken off Proud Partners (3 partners again). Before: 2026-12-23 evening: v89 = Brandon video swapped for the wide full version (2:08), own wide card under the 3 tall cards. Before: 2026-12-23: v88 = Brandon (Bath) video review, 4th video card, 'Baron's dad. Baron works with us.' Before: 2026-12-23: v87 = Proud Partners one system (top bar phone + computer, phone cards, footer row). Before: 2026-12-22 night: v85 = Hardscaping page (our partner Bear, Bear's look, Call Bear + Visit, partner_tap count), Services menu = services only + Hardscaping, Hardscape last in the service row. Before: 2026-12-22 night: v84 = phone top round 2 (smaller Spring to Fall band with the button on the right, Proud partners all 3 in one row, roll only when the logos don't fit, tap holds the roll). Before: 2026-12-22 night: v83 = Olesia's Taverne of Richfield added to Proud partners (strip rolls with 3). Before: 2026-12-22 night: v82 = small letters easier to read (review letter badges darker, lime labels deeper pine, about Owner, step-card link). Before: 2026-12-22 late: v81 = phone top smaller: service drops on a vine with the logo leaf (row 94 -> 68px), smaller Spring to Fall Plan band, Proud partners on one line, Bear Landscaping and Design added, site-wide spacing pass. Before: 2026-12-22: v80 = Proud partners strip back on home + community with Long Event Rentals (white logo tile). Before: 2026-12-13: v79 = yard plan page cut to 3 steps, dark header fixes, phone menu clean (service drops hide under the open menu, full-width menu), fonts + conversion 1-3 + Five headline. Before: 2026-12-12 night: v78 = Christopher F. video review on home (3 video cards), partner strip off localhost. Before: 2026-12-12: v77 = bush-trimming page, phone service row spacing (5 even drops), home section buttons, home bottom bar off, partner strip held off live until signed, Spring to Fall Plan lines. Before: 2026-12-10 night: v76 = Build your yard plan in the menu (computer Services list + phone menu), HOA page Ask for a bid buttons go to the property plan builder. Before: 2026-12-10 later: v75 = two build-your-own plan pages live (free-yard-plan for homes, hoa-commercial-plan ends in Ask for a bid). Before: 2026-12-10: v74 = top service row round 2 (teardrop drops, taller row pictures on home + new chip pictures on every page, pre-sell band under the row on home, layout jump fix). Before: 2026-12-07 night: v73 =new look on every page (lettered headlines, the logo-parts scene above the footer), home phone header photo = white farmhouse, home + HOA + lawn-mowing loops re-cut. Before: v72 = why-gng speed (below-fold photos load late, smaller top photo on phones). Before: v71 = two video reviews on home (Mr. Altobelli, Clay T.) + header photo fetched once on phones + community card photos load late. Before: 2026-12-01: v70 = Community page + partner strip (home + community). Before: 2026-11-29: v69 = Google record 5.0 / 67 + Laura F., Erika B., Linda E. reviews. Before: v68 = tall mowing loop for phones from Dec 1 (home) + planting page video header (Sean's boxwood job). Before: v67 = new Five check-off animation, question line draft off, spring-cleanup gallery-8 swapped (house number). Before: v66 = home questions section (5) + call button says Have Harrison call me. Before: v65 = We call you card on the home header (computers only). Before: v64 = 6 service-in-town pages (mowing + mulch in Broadview Heights, Akron, Brecksville). Before: v63 = 3 HOA/commercial area pages. Before: // 2026-11-14 late: v62 = phone chip row + pages-only menu (round 2), menu button says Get my yard plan. Before: 2026-11-14: v61 = fall-cleanup header on solid pine with a lime slant (Harrison did not like the green), phone video tilt
const PAGES = VERSION + '-pages';
const FILES = VERSION + '-files';   // css + js: rotates with VERSION
const IMAGES = 'gng-img-v1';         // photos + fonts: never deleted on a version bump (they keep their names)
const isMedia = (u, sameSite) => !sameSite || /^\/(img|fonts)\//.test(u.pathname) || /\.(jpg|jpeg|png|webp|svg|woff2?)$/i.test(u.pathname);
const CORE = ['./', 'app/offline.html', 'app/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(PAGES).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== IMAGES && !k.startsWith(VERSION)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameSite = url.origin === self.location.origin;
  if (!sameSite && !FONT_HOSTS.includes(url.hostname)) return; // leave everything else alone

  // Pages: internet first.
  if (req.mode === 'navigate') {
    e.respondWith(
      Promise.race([
        fetch(req)
          .then(res => {
            if (res.ok) { const copy = res.clone(); caches.open(PAGES).then(c => c.put(req, copy)); }
            return res;
          })
          .catch(async () => (await caches.match(req, { ignoreSearch: true })) || (await caches.match('app/offline.html'))),
        // 2026-11-10: slow signal? after 4s show the saved copy of this page (if there is one); the network answer still refreshes the saved copy
        new Promise(resolve => setTimeout(async () => { const saved = await caches.match(req, { ignoreSearch: true }); if (saved) resolve(saved); }, 4000))
      ])
    );
    return;
  }

  // Photos, CSS, JS, fonts: saved copy first, refresh in the background.
  if (/\.(jpg|jpeg|png|webp|svg|css|js|woff2?)$/i.test(url.pathname) || !sameSite) {
    e.respondWith(
      caches.open(isMedia(url, sameSite) ? IMAGES : FILES).then(async c => {
        const saved = await c.match(req);
        const fresh = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => saved);
        return saved || fresh;
      })
    );
  }
});
