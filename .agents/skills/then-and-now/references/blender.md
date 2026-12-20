# Modeling starter

Copy the [Blender starter](../assets/blender/) to a new, empty work directory. It uses Python with bpy and requires no live Blender UI. Tested with bpy 4.5. Use the matching Python ABI for the Blender package. Use an isolated environment. Preserve the unmodified source photo nearby. Write scene.py in the copied directory. The minimal interface is shown below. Values are arbitrary test data and must come from camera calibration in a real project.

```python
from math import pi
import kit
from trams import streetcar

size = (960, 600)
principal = (480, 312)
focal = 1100
origin = (0, 0, 1.7)
rotation = (pi / 2, 0, 0)

def build(era):
    kit.group("Street")
    kit.box((0, 5, -0.1), (30, 120, 0.2), "89847a")
    streetcar(0, 14, "120", "L", "", "934126", 12, detail=True)
    if era == "modern":
        kit.group("Trees")
        kit.cyl((4, 18, 0), (4, 18, 4), 0.2, "634131")
        kit.ball((4, 18, 5), (2, 2, 2.5), "647b39")
```

- Camera looks along world +Y when rotation is (π/2, 0, 0). World +X goes right, +Z up. Set the actual Euler rotation in radians. The optical center is principal in native pixel coordinates. Set the focal length in pixels. Use registration.md to back-project pixels.
- `kit.py` batches primitive meshes by group. Hex material colors use six digits. Supply vertices and faces for custom surfaces. `text` takes height, color, a compass face or a Z rotation in radians and optional width. Use a suitable available licensed font when the default face is inadequate. Call `kit.finish(name)` to flush named collections before starting the next. The driver flushes the end of the scene.
- `trams.py` models one example streetcar with the front toward −Y. It is a starting shape. Substitute the observed class, signs, side count, undercarriage and collector geometry. Check wheel gauge against both rails and the pickup against the wire. `cars.py` has a touring car and a modern sedan. `crowd.py` uses heading in degrees and a height multiplier near 1. Vary dress, body, pose, silhouette, position and activity. Replace placeholder vehicles and people when the photograph calls for different ones.
- `build.py` defaults to CPU Cycles. For fast iteration use a supported local GPU if available. Adjust lighting after studying the photo. Keep previous images in versioned directories, since rerunning the same target overwrites it.

Run from the copied directory, once per era in fresh processes.

```sh
python build.py old 3
python build.py modern 3
# After review use at least 8 samples to also generate packed Blender files and glTF.
python build.py old 32
python build.py modern 32
python "$SKILL/scripts/camera.py" old.blend modern.blend camera.json
```

Run the registered view, continuity and browser checks on the delivered files. Test a second build with only the documented source and dependencies. Record fidelity and uncertainty before treating the output as ready.
