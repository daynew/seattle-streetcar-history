# Browser handoff

## Build and compare cameras

Use a Python environment with the same bpy version that wrote the files. Keep the archive crop as a single native raster and use it for the camera and both renders. In the scene directory run

```sh
python "$SKILL/scripts/camera.py" old.blend modern.blend camera.json
```

This reads both active cameras, requires the same raster, pose and intrinsics and maps Blender XYZ to glTF X,Z,−Y. Use Y-up GLB with the unmodified origin and dimensions. Keep transforms baked consistently. Pack fonts, textures and other dependencies in each Blender file. Export visible text as meshes if the exporter drops it. Reopen both files and inspect at least one close-up after loading the GLB.

For a Three.js site use the module [inspect.js](../assets/inspect.js) with Three.js and its examples from one version. Import it directly in a bundler or bundle with esbuild as an ES module. Call `await inspect(canvas, folder, era, signal, distance)` after making the canvas measurable. Supply a folder URL containing camera.json and both GLBs, era old or modern, an AbortController signal and the distance from camera to subject in meters. Abort and remove the canvas on any stage or dialog change. If loading fails retain the pre-rendered still and show a clear status. Verify the pose before input. The Home key resets the orbit. Inspect oblique views for exposed cutoffs and constrain travel accordingly. Adjust lighting to the shot. Different lighting does not excuse an angle jump.

## Verify a Seattle viewer

The [browser test](../scripts/browser.mjs) targets the existing Seattle comparison controls. Run from the project with Node and playwright-core installed. Set CHROME_BIN to a Chromium executable if needed. Pass a map URL with the desired `?scene=place-name` and without the auto-open fragment, plus a new screenshot directory. Set EXPECTED_LINES to independently expected comma-separated service IDs to assert proximity within two projected meters of a drawn polyline. Use an empty value for no nearby service or omit the variable for discovery. These IDs belong to the reference network, which may have a different date than the photo.

```sh
EXPECTED_LINES="$EXPECTED" node "$SKILL/scripts/browser.mjs" "$MAP_URL" "$OUTPUT"
```

For a different UI copy the test into the work area and adapt selectors and the location of the leader dots. The test uses #marker, .rail[data-line], #amount (0–300), #archive, #old, #modern, #recent, [data-stage], #photo, #run, #orbit, #hint, and a dialog. It saves screenshots at four widths. It checks stacked opacity, active accessible layer, keyboard scrubbing, playback, rotation, close and GLB failure. Review screenshots manually for actual content, focal point, overlay visibility, captions and overflow. It also saves native first frames and verifies drag. Check downloads separately. Preserve the real modern aspect ratio. Keep all inputs reversible.

Capture native-resolution still and first interactive frames at device scale 1 with no controls covering the sample. Compare at least three well-spaced shared edges visually and with the profile script. Verify legible typography and no objects lost in export. Record errors separately from historical alignment. Never compare differently scaled screenshots in pixels.

## Geography

Locate the photographed subject on the source street and check cross streets, block bounds, frontage and direction. Record the source node or estimated segment. Keep camera location distinct from subject and stop locations. Compare each expected line with the nearest point along the drawn polyline, including segment interiors, at multiple zooms. Verify against the source geometry and any companion simulation or export. If a simplifier shortcuts a documented intersection, preserve the vertex and regenerate. If evidence is inconclusive keep the pin and explain the discrepancy. Never move a pin to manufacture a match.

For repeatable comparisons between renderers run `python3 scripts/continuity.py old.png "$OUTPUT/old-first.png"` with Pillow. At device scale 1 use a separate page or temporarily size the unobscured canvas to camera.json size, then screenshot it before any user action. Repeat for modern. The script compares edge overlap in a 3×3 grid across ±5 px shifts. It exits nonzero for ambiguous regions or offsets over 2 px. Empty sky, repeated patterns and drastic lighting changes can be ambiguous. Inspect those tiles and record any unresolved ones. Check that a deliberate drag fails. This measures relative camera continuity only. Never use it to certify a match to the archival photograph.

Check for terrain cutting across the foreground, especially near the lower edge. Large faces crossing the camera plane can appear correct in the offline render but hide rails or people in WebGL. Split ground and deck faces into shorter spans and verify both the initial view and a drag. When the orbit swings below the road, move the orbit center nearer without shifting the camera. Compare the actual images again.
