# Browser tests

[Playwright](https://playwright.dev) tests of the Concord Map Book, using the installed Google Chrome. Google Analytics is blocked in every test.

- `npm test` builds the site, serves it on port 4173 and runs everything, in about 30 seconds.
- `npm run test:live` runs the short set marked `@live` against https://concordmapbook.org.
- `npx playwright test -g "1859"` runs only the tests with that text in their name.
- `npx playwright show-report` shows the last results, with a picture of every failure.

The map list is the published one. To test a list before it is published:

```sh
MAP_LIST=path/to/volume-extents.topojson npm test
```

Tiles, photographs and points come from the live data server. The place search is answered by the test itself, so it uses no geocoding requests.

Two maps can share a year, so a test names a map by its identifier, or by its year and name.

When a map is added, update the list of years in `maps.spec.js` and, if it is on the landing page, in `features.spec.js`.
