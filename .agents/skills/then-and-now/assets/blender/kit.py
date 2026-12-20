from math import cos,sin,pi,tau
from mathutils import Vector,Euler
from collections import defaultdict
from functools import lru_cache
import bpy

part = 'Street'
queue = defaultdict(lambda:[[],[],[],[]])
labels = []

def group(name):
    global part
    part=name

def mesh(verts,faces,color,smooth=False):
    vs,fs,cs,sm=queue[part]
    k=len(vs)
    vs.extend(verts)
    for f in faces:
        fs.append(tuple(i+k for i in f))
        cs.append(color)
        sm.append(smooth)

cube=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
sides=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def box(center,size,color,rot=0):
    x,y,z=center
    a,b,c=[v*.5 for v in size]
    if rot:
        m=Euler(rot if isinstance(rot,(tuple,list)) else (0,0,rot),'XYZ').to_matrix()
        pts=[tuple(Vector(center)+m@Vector((a*i,b*j,c*k))) for i,j,k in cube]
    else:
        pts=[(x+a*i,y+b*j,z+c*k) for i,j,k in cube]
    mesh(pts,sides,color)

@lru_cache(None)
def ring(n):
    return [(cos(i*tau/n),sin(i*tau/n)) for i in range(n)]
@lru_cache(None)
def strip(n):
    return [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
def cyl(a,b,r,color,n=12,r2=None):
    axis=Vector(b)-Vector(a)
    if axis.length<1e-6:return
    i=axis.orthogonal().normalized()
    j=axis.normalized().cross(i)
    rays=[i*c+j*s for c,s in ring(n)]
    r2=r if r2 is None else max(.0001,r2)
    mesh([tuple(Vector(p)+k*vec) for p,k in [(a,r),(b,r2)] for vec in rays],strip(n)+[tuple(reversed(range(n))),tuple(range(n,2*n))],color)
def beam(a,b,r,color):
    cyl(a,b,r,color,8)

@lru_cache(None)
def sphere(n):
    pts=[(0,0,-1)]
    m=max(3,n//2)
    for k in range(1,m):
        ang=k*pi/m
        pts.extend((c*sin(ang),s*sin(ang),-cos(ang)) for c,s in ring(n))
    last=len(pts)
    pts.append((0,0,1))
    fs=[(0,1+(i+1)%n,i+1) for i in range(n)]
    for k in range(m-2):
        fs.extend(tuple(u+k*n+1 for u in f) for f in strip(n))
    fs.extend((last,last-n+i,last-n+(i+1)%n) for i in range(n))
    return pts,fs
def ball(center,radii,color,n=10):
    x,y,z=center
    a,b,c=(radii,)*3 if isinstance(radii,(int,float)) else radii
    pts,fs=sphere(n)
    mesh([(x+a*i,y+b*j,z+c*k) for i,j,k in pts],fs,color,True)

def text(label,center,height,color,face='S',width=None):
    labels.append((str(label),center,height,color,face,width))

@lru_cache(None)
def mat(color):
    rgb=[(float(v)/255)**2.2 for v in bytes.fromhex(color.strip('#'))[:3]]
    m=bpy.data.materials.new(color)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Roughness'].default_value=.66
    bs.inputs['Specular IOR Level'].default_value=.26
    return m

def finish(name):
    coll=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    for key,(verts,faces,colors,smooth) in queue.items():
        geo=bpy.data.meshes.new(key)
        geo.from_pydata(verts,[],faces)
        keys={color:i for i,color in enumerate(dict.fromkeys(colors))}
        for c in keys:
            geo.materials.append(mat(c))
        geo.polygons.foreach_set('material_index',[keys[c] for c in colors])
        geo.polygons.foreach_set('use_smooth',smooth)
        geo.update()
        obj=bpy.data.objects.new(key,geo)
        coll.objects.link(obj)
    queue.clear()
    if not labels:return
    font=bpy.data.fonts.get('Bfont Regular')
    pending=[]
    for label,center,h,col,face,width in labels:
        curve=bpy.data.curves.new(label,'FONT')
        curve.body=label
        if font: curve.font=font
        curve.align_x=curve.align_y='CENTER'
        curve.size=h*1.4
        curve.resolution_u=4
        curve.extrude=.002
        obj=bpy.data.objects.new(label,curve)
        coll.objects.link(obj)
        obj.location=center
        angle={'S':0,'W':-pi/2,'E':pi/2,'N':pi}.get(face,face)
        obj.rotation_euler=(pi/2,0,angle)
        curve.materials.append(mat(col))
        pending.append((obj,width,h))
    bpy.context.view_layer.update()
    for obj,width,h in pending:
        xs,ys,_=zip(*obj.bound_box)
        obj.scale.y=h/max(.0001,max(ys)-min(ys))
        obj.scale.x=width/max(.0001,max(xs)-min(xs)) if width else obj.scale.y
    labels.clear()
