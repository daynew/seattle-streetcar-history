# Registration checklist

Before first render, freeze disjoint fit and validation lists. A reviewer can keep an unseen set. Include slim posts and secondary details, such as rail intersections, trim thickness, wheel contact, or where a roof disappears behind a pole. Give every check a unique physical definition. Use high contrast, a unique edge within the search window, and samples at least a few pixels from crossings. For each point estimate uncertainty from blur width or repeated picks. Label low confidence observations.

For lens shift with horizontal sensor fit in Blender, f = lens_mm × width / sensor_mm. At square pixel aspect and no border the projected axis is (width/2 − shift_x × width, height/2 + shift_y × width). A pixel (u,v) has camera ray ((u−cx)/f, (cy−v)/f, −1). Rotate into world space and intersect a plane by solving n·(C+tD)=h. For near-parallel rays use a different constraint. Keep the principal point distinct from the street vanishing point. Use a road plane and two side facades plus actual grade where appropriate. Verify the vanishing-point fit against an object of known size. Document deviations from an ideal pinhole model. Never stretch the whole photo to fix a local error.

## Read actual pixels

Run `python3 scripts/profiles.py checks.json archival.jpg old.png` with Pillow. A minimal input is
```json
{"size":[1000,700],"profiles":[["tower left","x",250,390,410,"down"],["right rail","y",310,610,640,"trough"]]}
```
Use your own raster size. Each row gives name, varying axis, fixed pixel, start inclusive, end exclusive, polarity along the positive axis. Down means light to dark, up means dark to light. Trough looks for a thin dark line. Uses median across three parallel profiles. Integer coordinates denote pixel boundaries. Exit 1 means offsets exceed 2 px or a match failed. Run against the original twice to catch ambiguous probes before seeing a render. Review both images to confirm the same physical edge was detected. Discard false detections as unresolved in the denominator. One-axis residuals alone cannot certify 2D accuracy. Also measure corners or centroids in two dimensions. Score at the archive resolution, never on a reduced preview.

Compare before and after each substantial change. Common offsets suggest a crop or shift. Errors expanding toward edges suggest lens or distortion. Depth-dependent errors suggest camera position or grade. A single drifting facade usually indicates a wrong plane. Fix the cause and reassess affected areas. For dark paint that loses the contrast needed for measurement, use an independent manual reading or a clearly labeled material-ID diagnostic. Inspect final color output as well.

For true 2D landmarks use `python3 scripts/points.py measurements.json`. Prepare the reference half before fitting. Duplicate that record and fill the third field with measured coordinates from the final render. Preserve nulls for hidden or unidentified points. A minimal example follows.

```json
{"size":[1000,700],"points":[["outer jamb top right",[180,212],[181,211]],["lamp center",[21,63],null]]}
```

The script returns nonzero for an unresolved or out-of-tolerance point. Keep distinct files for development, validation and still-to-orbit checks. Never copy a design coordinate or projected vertex into a rendered measurement column. Identify fitted points explicitly, even if a different sample along the same contour is held back. A neighboring sample tests interpolation and cannot establish scene-wide independence.

## Review under magnification

Inspect all outer thirds as well as the subject. Compare left and right returns of buildings, skylines, near and far rails, depth of wheel contact, curb occlusion, trolley wheel contact with wire, and supports beneath every sign, basket and display. Read the glyphs in the output. Fit font curves using their local bounding boxes before rotating, since a world-axis dimension may be only the extrusion thickness. Inspect lettering and display shelves again in the GLB. A dark trim strip or a sunlit bevel can displace an intensity peak. Identify the physical boundary first.

For ambiguous features keep the original check and explain the problem. Pair a contrasting silhouette sample with a 2D anchor on the same object. Where tonal changes defeat a probe, use a local manual measurement and disclose the change in method. A background edge in the right window cannot pass as an absent object. Do not average unresolved checks away.

## Landmark picker

Open [landmarks.html](../assets/landmarks.html) locally to measure against native image coordinates. Right-click a feature before locking to inspect it at high magnification. Give the exact feature a unique name, click its center or corner, and repeat. Lock and save before fitting. Restore that JSON for an independent measurement pass with the final render. Pick visible features at the same scale or keep them unresolved. Run the result through points.py. For independent grading keep the reference file outside the modeler's working directory. Keep a copy of the pixels being scored, the original landmark list and any uncertainty notes.

Use `python3 scripts/points.py measurements.json --reference reference.json` to reject changed reference coordinates or omitted records. A printed correction is the image-space displacement needed to take the measured point to its target. A positive Y correction moves down. Decide whether to change an object, a camera parameter, or the definition of a poorly identified feature. Record the original outcome before revising a definition.

During the final review divide the image into thirds horizontally and vertically. Inspect each occupied region at 100% or higher, including objects cut by the frame. Trace the largest object silhouette and identify at least one extremity, interior feature and support on each side where visible. Account for curved car bodies, steps, wheels, running boards, awning supports, projecting bay windows and diagonal signs. Check the boundaries between components. For distant or soft-edged objects record the range of defensible readings. Repair high-impact outliers first, even when the overall median looks good. Keep independent measurements distinct from this review.
