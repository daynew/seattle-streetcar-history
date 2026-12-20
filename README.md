# Seattle Streetcar History

[Explore Seattle Streetcar History](https://daynew.github.io/seattle-streetcar-history/)

The [Seattle Streetcar Map](https://daynew.github.io/seattle-streetcar-history/map.html) follows 17 routes through a simulated day in 1919. Explore the stops, compare ridership estimates and see which details come from historical records.

[Streetcars, then and now](https://daynew.github.io/seattle-streetcar-history/then-and-now.html) pairs archival and later photographs at 14 locations. Move the slider between the photograph, historical 3D reconstruction, imagined streetcar service and the later view. Choose **Explore in 3D** on either model to rotate it. The reconstructed colors, details and positions are estimates. The photo locations span several eras and services beyond the selected 1919 lines.

The [photo archive](https://daynew.github.io/seattle-streetcar-history/streetcar-sources.html) links both photographs to their sources and includes a searchable collection of 2,046 records. The research download contains generators and measurements. Each viewer offers two editable Blender files. Most photographs load from their original publishers. If a publisher is unavailable, the viewer labels the substitute model and keeps the source link accessible.

The homepage photograph is [Traffic at First and Pike, 1919](https://commons.wikimedia.org/wiki/File:Traffic_at_First_and_Pike,_1919_(MOHAI_6183).jpg) by Webster & Stevens, MOHAI 6183, public domain in the United States. [David B. Williams](https://streetsmartnaturalist.substack.com/p/a-streetcar-named-seattle) describes peak ridership and automobile competition. [HistoryLink](https://historylink.org/File/2536) documents the change to buses and rail removal in 1941.

Open `Seattle-1919.html` for the standalone Seattle Streetcar Map. It includes the OpenStreetMap background, simulation and downloads. External links require a connection. The map logo links back to the homepage in the served version.

## Explore the network

- Choose a line or stop. On a phone, the arrow beside the title opens the list. Tap empty map space to clear the selection.
- Drag to pan. Scroll or pinch to zoom. The corners button restores the network view.
- Pause with the round button or the space bar. Seeking pauses playback. The timer opens the day length slider. A day takes 60 minutes by default. Choose 1 to 60 minutes or move one step past 60 to Real Time. This advances the selected time at one simulated minute per real minute. Reduced motion starts paused.
- The map fades to daylight between 5 and 7:30 AM. It fades to night between 5:30 and 8 PM. These times illustrate a typical day and do not follow a specific date.
- Open Data confidence below History & sources to compare documented totals with estimates. Select any estimate to see the evidence or method. Real Time changes the playback speed only. The simulation still shows sample trips.
- Open History & sources for the evidence, population weights, line calculations, CSV and GeoJSON. The year describes peak usage. The map simplifies the late 1919 network using a January 1920 plan. A stop record can describe a junction or an operating stop. Check each location’s evidence before treating it as a passenger platform.

## Run locally and publish

Run `npm start` to serve `docs/` at `http://localhost:5173/`. Add future projects to the Projects list in `docs/index.html`. Keep each project’s styles separate from `docs/history.css`.

GitHub Pages publishes `docs/` from the `main` branch. Commit the updated site files and push to `main` to publish changes. The offline map and development files stay outside the published folder.

## Rebuild and verify

Run `npm ci` with Node 24. Run `npm run vendor` if the D3 imports change. Run `npm run build` after edits to refresh the offline page, `docs/night.svg`, `docs/research.csv`, `docs/network.geojson` and both copies of the simulated timetable. The code uses local fonts and D3. The license files are in `docs/`.

With the web server running, use `npm test`. Set `CHROME` to the Chrome executable if it differs from `/usr/bin/google-chrome`. The test follows the map link from the homepage on desktop and phone, checks marker placement, lighting and clock speed, validates all three downloads and compares paused screenshots against `reference/`. Compare any changed views in `.shots/` before replacing the reference images. Text rasterization can vary by platform. Run `URL="file://$PWD/Seattle-1919.html" npm test` to repeat the checks against the offline copy.

Run `npm run replay` to check the simulation clock for one minute in Chrome. To test the published site, run `URL=https://daynew.github.io/seattle-streetcar-history/ npm test`.

## Verify the photo map

From a checkout with the local server running, run `node verify-photos.mjs` for a browser smoke test. Pass the full Pages homepage URL with its trailing slash to check the deployed site. For a complete walkthrough of every map pin, directory row and Blender download, run the following command.

```sh
node .agents/skills/then-and-now/scripts/gallery.mjs http://localhost:5173/then-and-now.html .shots/gallery docs
```

All required viewer assets are committed in `docs/`. The [Then and Now skill](.agents/skills/then-and-now/SKILL.md) covers new reconstructions, source attribution and the private working directory used to prepare new assets. The local photo collection is outside Git. The public viewer uses the same catalog with external image references where redistribution is uncertain.

## Service evidence

The operating figures in History & sources come from the printed [1919 report by Thomas F. Murphine](https://archive.org/download/electricrailwayj54mcgrrich/page/897.jpg). His 540 streetcars count the purchase. He reported 33,015,082 passengers and 4,146,850 car-miles for the first three months under city ownership. The [April 22 bulletin transcription](https://www.zombiezodiac.com/rob/hplb/content/history/seattle_municipal_railway_news_13.html) lists the first and last Division C cars. It covers service to Burien, outside the map. The other dated service examples and their limits appear with the sources inside the map and research CSV.

Neither the trip spacing nor the 17 travel times are verified 1919 schedules. The animation and `Simulated-timetable.csv` use the same sample trip generator. The comparison schedules from other years do not change the simulation.

## Revise a source

Edit `docs/data.js` for stops, service corridors, population weights and the ridership model. Each stop references a modern OpenStreetMap node. A route lists stop IDs in travel order. Regenerate geography after changing either. The line letters are modern keys. The time model in `docs/service.js` uses sample cars with illustrative dwell times at stops. Each car matches its line color. Update the evidence and calculation notes in `docs/sources.js` when changing historical inputs. Run the build and both browser checks again.

## Regenerate the local map

The source is [Geofabrik’s Washington extract](https://download.geofabrik.de/north-america/us/washington.html) at 21:21 UTC on December 18, 2026. The files derived from OpenStreetMap data are © OpenStreetMap contributors and distributed under the [Open Database License 1.0](https://www.openstreetmap.org/copyright). The public geographic data lives in `docs/geo.js`, `docs/streets.js` and `docs/network.geojson`. The basemap is `docs/osm.svg`.

Run these commands from the project root with Python 3.12 or newer and Node 24. Compare the extract against SHA-256 `dc0674d3b191541ea54802c1590d12fb28577500c1b22829d2bcd630eb40f3bd`. Geofabrik rotates its dated extracts. With another snapshot, review node IDs and alignments before replacing the checked data.

```sh
work=$(mktemp -d)
python3 -m venv "$work/venv"
source "$work/venv/bin/activate"
python -m pip install -r geo/requirements.txt
curl -fL https://download.geofabrik.de/north-america/us/washington/washington-261218.osm.pbf -o "$work/wa.osm.pbf"
sha256sum "$work/wa.osm.pbf"
python geo/read_osm.py "$work/wa.osm.pbf" > "$work/wa.jsonl"
python geo/base.py "$work/wa.jsonl"
python geo/tracks.py "$work/wa.jsonl"
npm run build
npm test
```

The projection uses 75,000 metres per degree of longitude and 111,200 per degree of latitude around 122.34° W, 47.61° N. All layers share this local scale. The SVG covers 51 by 48.5 km. Smaller streets appear only around Seattle. Zooming reveals road names.

`geo/tracks.py` fits each distinct stop pair to an undirected road graph. It favors main streets and follows selected intermediate nodes. A `None` entry marks an inferred straight connection across a gap in the modern network. Review the street names and distances it prints, particularly around the Duwamish crossings. The reconstruction approximates the 1919 corridors. It cannot establish the exact path of a demolished railway or the exact position of a passenger platform.
