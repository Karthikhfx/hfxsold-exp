# exp.hfxsold.com

Karthikeyan Baskaran's website with EXP Realty of Canada, Inc. This is separate from the hfxsold.com code.

Plain HTML pages, with no build step. Open `index.html` in a browser to see it.

- Add listings and reviews in the lists marked `EDIT HERE` near the end of `index.html`. Empty sections stay hidden.
- `first-time-buyers/index.html` is the first-time home buyer guide, at exp.hfxsold.com/first-time-buyers/. It uses the eXp palette and Roboto. Check its program figures and the date in its Sources section a few times a year.
- `first-time-sellers/index.html` is the first-time home seller guide, in the same format, with a sale proceeds calculator. Check its tax and form details and the date in its Sources section a few times a year.
- `presentations/` holds the slide viewer. `presentations/decks.js` lists every presentation and feeds the menus. To add one, copy the `first-time-buyers` folder, put the new PDF in it, change the wording and file names in its `index.html`, and set `live: true` in `decks.js`. `pdfjs/` is Mozilla's PDF viewer library, version 6.5.438.
- `banner/` holds the oceanfront house behind the page banners. It is a 3D render, not a real listing. `banner.js` moves the camera using the `-map` pictures (red is how near each point is, green is water and fire). Visitors who ask for less motion get the still picture. The 3D model is a Blender script kept in the project's files (`banner-source/`).
- `map/` holds the Nova Scotia map. `stats.js` has the figures. New months arrive by themselves: `.github/workflows/market-stats.yml` runs `map/update-stats.mjs` every day, which reads the reports linked on the Nova Scotia Association of REALTORS statistics page. A month is added only when its area figures add up to the report's own provincial figures. If a report can't be read, the site keeps its last good figures and the run shows as failed under Actions. `regions.js` holds the area outlines. `three/three.min.js` is the parts of three.js 0.188.0 the map uses, bundled with esbuild.
- Banner headings, gold buttons and the icon row are styled in `banner/banner.css`, to match hfxsold.com. `banner/icons.svg` holds the icons (keep fill and stroke as attributes on each icon, because Safari ignores a style block in that file), and `favicon.svg` is the same KB mark as hfxsold.com.
- `links/` is the contact page behind the QR code in every footer (`links/qr.svg`, which holds exp.hfxsold.com/links/). Change the links there and the printed or shared code keeps working. Visits to the site from it count as `qr` on the statistics page.
- `links/hfxsold.pkpass` is the signed Apple Wallet contact card behind the "Add to Apple Wallet" badge. Its QR code opens exp.hfxsold.com/links/. To change it, edit and re-sign it with the source and key in the project's files (`wallet-pass/`). The certificate expires on 2028-01-29; renew it and sign again before then. Never put the signing key in this repository, because it is public.
- The mobile number is not written on any page. The `call` buttons dial it, and show on phones and tablets only.
- `signup/` asks for a name, email and phone number before the 12 steps and the slides open, and counts visits. The database is the Firebase project `hfxsold-exp`, owned by karthik@hfxsold.com. Empty `projectId` in `signup/config.js` to turn sign-up off. The lock is a courtesy, not security: the guide's text and the PDF are public files.
- The contact form on the home page saves to the same database, and shows in the Requests tab of `stats/`. `signup/email-alerts.gs` is a copy of the Google Apps Script, owned by karthik@hfxsold.com, that emails each new request to that address.
- `firestore.rules` decides who can read sign-ups and requests. Publish it with `firebase deploy --only firestore:rules` after any change. Never put sign-up data in this repository, because it is public.
- `stats/` is the owner's private statistics page. It isn't linked from the site. Add `?from=instagram` (or another short word) to a shared link to see it as a source.
- `CNAME` holds the web address, for GitHub Pages (Settings, Pages, Deploy from a branch, `main`, `/ (root)`).
- The page asks search engines not to list it. Remove the `robots` line in `index.html` after eXp approves the site.
