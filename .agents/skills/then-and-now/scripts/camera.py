"""Run using Blender Python (bpy). Pass old.blend modern.blend camera.json in order."""
from pathlib import Path
import json
import math
import sys

import bpy
from mathutils import Matrix


def extract(path):
    bpy.ops.wm.open_mainfile(filepath=str(Path(path).resolve()))
    scene = bpy.context.scene
    camera = scene.camera
    r = scene.render
    if not camera or camera.data.type != 'PERSP' or r.use_border or r.use_compositing and scene.use_nodes:
        raise ValueError("Use perspective camera with no render border or compositor")
    if r.pixel_aspect_x != r.pixel_aspect_y:
        raise ValueError("Require square output pixels")
    w, h = [k * r.resolution_percentage // 100 for k in (r.resolution_x, r.resolution_y)]
    graph = bpy.context.evaluated_depsgraph_get()
    obj = camera.evaluated_get(graph)
    view = Matrix.Rotation(-math.pi/2, 4, 'X') @ obj.matrix_world.normalized()
    projection = obj.calc_matrix_camera(graph, x=w, y=h)
    return {
        'size': [w,h],
        'position': list(view.translation),
        'quaternion': list(view.to_quaternion()),  # w,x,y,z
        'principal': [w*(1-projection[0][2])/2, h*(1+projection[1][2])/2],
        'focal': h*projection[1][1]/2,
        'near': obj.data.clip_start, 'far': obj.data.clip_end,
    }


def export(old, modern, out):
    a, b = extract(old), extract(modern)
    for field, value in a.items():
        if field == 'size' and value != b[field]:
            raise ValueError('Raster sizes differ')
        for x,y in zip(*[v if isinstance(v,list) else [v] for v in (value,b[field])]):
            if abs(x-y)>1e-6:
                raise ValueError(f'Camera mismatch at {field} {value} vs {b[field]}')
    Path(out).write_text(json.dumps(a,indent=2)+'\n')


if __name__ == '__main__':
    export(*sys.argv[-3:])
