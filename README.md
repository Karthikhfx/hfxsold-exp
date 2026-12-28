# exp.hfxsold.com

Karthikeyan Baskaran's website with EXP Realty of Canada, Inc. This is separate from the hfxsold.com code.

Plain HTML pages, with no build step. Open `index.html` in a browser to see it.

- Add listings, reviews and areas in the lists marked `EDIT HERE` near the end of `index.html`. Empty sections stay hidden.
- `first-time-buyers/index.html` is the first-time home buyer guide, at exp.hfxsold.com/first-time-buyers/. It uses the eXp palette and Roboto. Check its program figures and the date in its Sources section a few times a year.
- `presentations/` holds the slide viewer. `presentations/decks.js` lists every presentation and feeds the menus. To add one, copy the `first-time-buyers` folder, put the new PDF in it, change the wording and file names in its `index.html`, and set `live: true` in `decks.js`. `pdfjs/` is Mozilla's PDF viewer library, version 6.5.438.
- `CNAME` holds the web address, for GitHub Pages (Settings, Pages, Deploy from a branch, `main`, `/ (root)`).
- The page asks search engines not to list it. Remove the `robots` line in `index.html` after eXp approves the site.
