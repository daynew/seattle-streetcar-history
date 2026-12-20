# Add a Seattle photograph to the shared map

Use the existing site serving `then-and-now.html`. In this project the local web root is `.pstack/state/photos/web`. Verify that it matches the live server. Do not put uncleared photos in the GitHub Pages tree. Use the same map, controls and viewer for every location.

## Attribute each photograph

Open the item record and compare the actual pixels with the chosen original. Trace a repost to its archive or first identifiable publication. For each photo record the original creator if known, collection or repository, item number if supplied, date or supported range, source record URL, image URL and license or rights status. If a publication supplied the only available copy, cite it and retain its courtesy line. A collector is not necessarily the photographer. Say when a name is unknown. Label publication dates when capture dates are uncertain.

Make separate **Then** and **Now** credits visible on the comparison, including on mobile. Link each to the item's record, even if both come from one essay. Keep a direct image link in the metadata. Credit additional visual references in the scene notes. Use different links for the source record and the image file whenever a record exists. Link to the specific scan on a long page if an anchor exists. Record the original filenames, hashes, any crops and camera assumptions. For a published detail, use sourceSha256 for the original, cropXYWH for the crop in original pixels and sha256 for the file served. Registration records and checks the served file's dimensions and SHA-256. Attribution alone does not settle publication rights.

## Prepare a scene

Each worker owns a separate folder outside the server root. Use a stable lowercase hyphenated slug. The words `compare` and `review` are reserved. Keep the full archival photograph and renders at the same native dimensions. If a crop is needed, supply that cropped comparison file and record its source. First and Pike has its own legacy crop. Supply `archive.jpg`, `recent.jpg` (or original image formats), `old.png`, `modern.png`, both .blend and .glb pairs, `camera.json` from the camera script, and `scene.json`. Keep modeling source and measurement logs alongside these files in the work area.

Use the following JSON structure. Replace the illustrative values, including the URLs. Coordinates are longitude first. Size is the historical comparison frame in pixels. Distance is the orbit center depth in meters.
```json
{
  "id":"place-name","title":"Street & Avenue","short":"Neighborhood",
  "subtitle":"Looking north along the street","point":[-122.34,47.61],
  "locationNote":"Approximate midblock location based on the archived caption.",
  "size":[1280,768],"distance":18,
  "then":{"file":"archive.jpg","date":"c. 1939","credit":"Photographer unknown, courtesy of Collection","source":"https://example.org/item","image":"https://example.org/old.jpg","rights":"Unknown"},
  "now":{"file":"recent.jpg","date":"2018","credit":"Photographer, publication","source":"https://example.org/repeat","image":"https://example.org/recent.jpg","rights":"Unknown"},
  "captions":["Identify the historic subject.","State what the model estimates.","Describe retained service.","Date and describe the real repeat."]
}
```

## Install and verify

Check the coordinates against streets, landmarks and the source. Use the photographed subject as the pin. Distinguish a depot or cable route from a stop on the reference network. Explain any mismatch with the 1919 network. Preserve unrelated map geometry.

From the project root run `python3 .agents/skills/then-and-now/scripts/register.py WORK_DIR .pstack/state/photos/web` for each approved scene. One integrator registers scenes sequentially after visual review. The script installs only runtime assets and rebuilds `portraits/catalog.json` from scene metadata. Do not generate another atlas, hand-edit the catalog or replace the existing viewer. Preserve legacy deep links.

Open `then-and-now.html` without parameters. Find the marker on the map and open it. Check the directory entry and the direct link `then-and-now.html?scene=place-name#compare`. Inspect both credit links against the original records, each stage and midpoint, orbit, downloads, close, Back and another scene in the same session. Repeat on a phone width. Check overlapping pins, zoom and reset. Reopen First and Pike, Wallingford and the Ave. Run the browser and camera checks before handoff.

Run the [gallery regression](../scripts/gallery.mjs) from the project with Node, playwright-core and Chrome. Use the bare map URL here. The last argument enables file comparisons against this web root.

```sh
SKILL=.agents/skills/then-and-now
WEB=.pstack/state/photos/web
node "$SKILL/scripts/gallery.mjs" http://myne:5174/then-and-now.html "$OUTPUT/gallery" "$WEB"
```

This checks all registered pins, directory entries, visible credits and links, four stages, download contents, legacy links, Back and Forward, and deliberate overlap cases. Test the new slug separately with the [browser and camera checks](browser.md). The photo archive page reads the same catalog. Check its card, two source links and two original image links. Keep the broader historical index separate from the verified pairs. In this project add unmodeled leads to `.pstack/state/photos/expansion/<area>/sources.tsv` with columns title, date, credit, source, image, location, status and run `python3 .pstack/state/photos/expansion/archive/index.py` after registration or research updates to refresh the CSV and map filter. Do not infer a match or a boarding stop from a catalog title.

For the local research download keep each generator folder at `.pstack/state/photos/expansion/<area>/<slug>/`, including notes.md and the score files. Refresh the downloadable bundles with `python3 .pstack/state/photos/expansion/release.py` from the project root after checks. Confirm that the new notes and both credits are present in the archive. Verify source URLs and hashes against the original records and downloads. Distinguish ambiguous still-to-orbit tiles from evidence about historical alignment. On portrait-format scenes check the side-by-side desktop layout and the stacked phone controls separately.

## Prepare a Pages update

Only publish when the user requests it. With the complete local collection and research download in place, run `python3 .agents/skills/then-and-now/scripts/publish_assets.py` from the project root. This refreshes public scene assets, metadata, the archive index and field notes. The published HTML and JavaScript live in `docs/`. The public catalog marks externally hosted photos and the viewer can display a labeled model if a source is unavailable. Check the original image URLs and crop metadata, including the South Alki scan. Review any change to the local-photo inclusion list. Do not copy the whole working directory. Run `node verify-photos.mjs` and the gallery regression with the Pages preview URL and `docs` as the web root.
