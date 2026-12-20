"""Entry point for a local scene.py. Run each era in a fresh bpy process."""
import sys
from pathlib import Path

import bpy
from mathutils import Vector

import kit
import scene

era=sys.argv[1]
assert era in ('old','modern')
samples=int(sys.argv[2]) if len(sys.argv)>2 else 4
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
s=bpy.context.scene
s.unit_settings.system='METRIC'
s.render.engine='CYCLES'
s.render.resolution_x,s.render.resolution_y=scene.size
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGB'
s.cycles.samples=samples
s.cycles.use_denoising=True
s.cycles.max_bounces=4
s.world=bpy.data.worlds.new('Daylight')
s.world.color=(.6,.71,.85)
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.render.filepath='//'+era+'.png'

def add(data):
    obj=bpy.data.objects.new(data.name,data)
    s.collection.objects.link(obj)
    return obj

w,h=scene.size
cx,cy=scene.principal
cam=add(bpy.data.cameras.new('Photo'))
s.camera=cam
cam.location=scene.origin
cam.rotation_euler=scene.rotation
cam.data.sensor_fit='HORIZONTAL'
cam.data.lens=scene.focal*cam.data.sensor_width/w
cam.data.shift_x=(w/2-cx)/w
cam.data.shift_y=(cy-h/2)/w
cam.data.clip_end=1000
sun=add(bpy.data.lights.new('Sun','SUN'))
sun.data.energy=3
sun.data.angle=.08
sun.rotation_euler=Vector((.5,1,-1.3)).to_track_quat('-Z','Y').to_euler()
scene.build(era)
kit.finish(era)
bpy.context.view_layer.update()
if samples>=8:
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(era+'.blend').resolve()),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(Path(era+'.glb').resolve()),export_format='GLB',
        export_yup=True,export_cameras=False,export_lights=False,export_apply=True,export_animations=False)
s.render.filepath=str(Path(era+'.png').resolve())
bpy.ops.render.render(write_still=True)
