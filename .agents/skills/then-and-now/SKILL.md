---
name: then-and-now
description: Reconstruct a historical photograph in 3D, create a matched imagined present with heritage transit retained, and verify a four-stage Then and Now street scene. Use for new photo comparisons, camera alignment, precision review, photo credits, or adding a historical location to the shared Seattle streetcar map.
---

# Then and Now

Tell the history of a place through four views. Preserve documentary evidence, distinguish hypotheses and measure what changes. Use the [quality checklist](references/quality.md) throughout. For a scoped role finish the relevant steps and identify which checks remain for the next person.

## 1. Select and locate the subject

Inspect both original photographs at full resolution. Prefer a legible vehicle, street life, visible rails, several recognizable buildings and a repeat view with enough shared geography. Use archive records, maps, directories and contemporary accounts to cross-check the street, direction, dates, car number, signs and known dimensions. Distinguish vehicle direction from camera direction. If evidence conflicts, describe the alternatives and state which assumption the model uses. Keep the original files. Record URLs, credits, rights, dimensions, source dates and hashes.

Credit both original images separately in the viewer. Link each credit to the verified archive or first identifiable publication. Distinguish the photographer from the collector. Record the repository, item ID, date basis, direct image URL and rights for each image. For this project read [Seattle map and credit requirements](references/seattle-map.md) before collecting sources.

## 2. Agree on the four frames

Write an object-by-object list of what survives, changes use, disappears or is invented. Record the source, confidence and uncertainty for each decision. Apply each viewpoint requirement only where it belongs.

1. **Archive photograph.** Use the full frame unless the user requests a crop or a border needs removal. Define the crop once in source pixels for every tool.
2. **Historical model.** Reconstruct that instant in dimensional geometry. Match the actual car class, proportions, identifier, legible route, glazing, trim, overhead equipment, rail spacing, people, vehicles and atmosphere. Account for silhouettes, asymmetries, shadows, lettering, window rhythms and objects partly outside the frame.
3. **Imagined present.** Use the historical camera, scale, tracks, streetcars and surviving structures. Borrow changed uses, signs, seasonal foliage, cars and street activity from the newer picture. Adapt these observations to a plausible working railway. Check lanes, wheel clearance, curb access, wire contact and pedestrian paths. Avoid erasing buildings when only a tenant changed. Explain substitutions.
4. **Real repeat photograph.** Preserve its aspect ratio. Letterbox if needed. Allow a different angle and label the capture date or publication year accurately. Never present the imagined frame as documentary evidence.

## 3. Freeze the measurements

Read [registration](references/registration.md) before fitting. Use the [landmark picker](assets/landmarks.html) or equivalent native pixel measurements. Record the top-left origin, right and down axes, dimensions, feature definitions and picking uncertainty.

- Build a development inventory of two-dimensional corners and centers on every principal object. Include near and far ends, roof and foot, glass and frame, signs, foreground vehicles and distant structures. Inspect every occupied third of the frame. Measure both sides of ambiguous rail grooves.
- Reserve at least six other identifiable 2D landmarks spanning depth and frame edges. Lock their definitions and reference coordinates separately. When independent review is available the reviewer keeps this list concealed. Prepare a second reserve before revisions.
- Use directional profiles to detect local drift. They cannot certify a 2D match. Fit residuals, projected vertices, visual estimates and measurements on the actual rendered pixels are separate kinds of evidence.

## 4. Build and revise

For a new scene use the [Blender starter](references/blender.md). Replace the sample dimensions and details. Use one deterministic generator with explicit era branches and seeded variation. Infer vanishing directions, roll, principal point, focal length, eye height, camera pose and grade. Intersect rays with street and facade planes. Check metric size and occlusion. Log uncertain depth. Avoid photo billboards, pixel warping and screen-space substitutes for physical objects.

Render a blockout before detailing. Inspect the historical model and photograph side by side and half blended. Resolve global drift through camera and plane corrections before local modeling. Inspect at native resolution, zoom into the subject and edges, then orbit slightly. Address floating signs, missing sides, implausible joints, generic repeated objects, lettering, traffic and background detail. Aim for a carefully crafted architectural miniature.

Re-render both eras after changes. At the midpoint between the models verify a single stable car, track and surviving shell. Inspect every transition against the change list. Check the real repeat independently.

## 5. Score and decide

Run the [two-dimensional scorer](scripts/points.py) with the frozen reference. Report the before-feedback results, every unresolved point, the count within tolerance, median and maximum Euclidean error at native resolution. Use the user's tolerance, ordinarily 1–2 pixels here. Repair large outliers even when the median looks good. Once revealed for correction a point becomes a development target. Record it as fitted and use fresh checks for independent claims.

Repeat until the declared primary landmarks and visual checks pass or a specific limitation prevents improvement. Keep unsuccessful readings in the record. Never claim whole-image precision from spot checks. If the last pass used all available checks for fitting, state that explicitly. Report inconclusive cases and residual errors.

## 6. Deliver and verify

Supply old.blend and modern.blend with active perspective cameras and packed assets, Y-up old.glb and modern.glb with typography and materials, and old.png and modern.png at the reference resolution. Reopen the files. Rebuild from clean source and document dependencies.

For Seattle, install the reviewed scene on the shared `then-and-now.html` map using the [registration workflow](references/seattle-map.md). Verify the pin and directory open the correct scene. Check both photo credits and their destination pages.

Follow the [browser handoff](references/browser.md). Expose the four views on one accessible slider. Provide interactive inspection and editable downloads. Extract a single camera from the saved files. Test still-to-orbit continuity before rotating. Check fallback, keyboard, phone, desktop, transitions, pin location, expected line proximity and downloads. Do not infer a boarding stop or service date solely from tracks.

Deliver the viewer, sources, editable generator, measurements and reproduction steps. Explain which details are estimates. Keep photos local if redistribution rights are unclear and identify what remains outside the published site.
