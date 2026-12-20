"""Register one reviewed comparison in the local Seattle atlas. Requires Pillow."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import shutil
import tempfile
from urllib.parse import urlparse

from PIL import Image

PIKE = 'first-and-pike'


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def validate(scene):
    def text(obj, key):
        value = obj.get(key)
        require(isinstance(value, str) and value.strip(), f'Missing {key}')
        return value

    require(re.fullmatch('[a-z0-9]+(-[a-z0-9]+)*', text(scene, 'id')), 'Invalid slug')
    require(scene['id'] not in ('compare','review'),'Reserved slug')
    for key in ('title', 'short', 'subtitle', 'locationNote'):
        text(scene, key)
    x, y = scene['point']
    require(-122.5 < x < -122.2 and 47.45 < y < 47.8, 'Check Seattle longitude and latitude')
    require(len(scene['size']) == 2 and all(type(n) is int and n>0 for n in scene['size']), 'Invalid size')
    require(math.isfinite(scene['distance']) and scene['distance'] > 0, 'Invalid orbit distance')
    require(isinstance(scene['captions'], list) and len(scene['captions']) == 4 and
            all(isinstance(s,str) and s.strip() for s in scene['captions']), 'Need four captions')
    for era in ('then','now'):
        photo = scene[era]
        for key in ('credit', 'date', 'rights'):
            text(photo, key)
        for key in ('source', 'image'):
            link = urlparse(text(photo, key))
            require(link.scheme in ('https','http') and link.hostname and
                    link.hostname not in ('example.org','example.com'), f'Unverified {era} {key}')
        require(re.fullmatch(r'[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp)',text(photo,'file'),re.I),
                f'Invalid photo name in {era}')
    require(scene['then']['file'] != scene['now']['file'] and
            scene['then']['image'] != scene['now']['image'], 'Duplicate photo')


def check_assets(folder, scene):
    photos = [scene[e]['file'] for e in ('then','now')]
    for era in ('then','now'):
        photo=scene[era]
        file=folder/photo['file']
        digest=hashlib.sha256(file.read_bytes()).hexdigest()
        require(photo.setdefault('sha256',digest)==digest,f'Wrong {era} photo hash')
        with Image.open(file) as img:
            require(photo.setdefault('dimensions',list(img.size))==list(img.size),f'Wrong {era} photo size')
            img.verify()
    require(scene['then']['sha256']!=scene['now']['sha256'],'Identical source files')
    if scene['id']==PIKE:
        return []
    require(scene['then']['dimensions']==scene['size'],'Native archive and model dimensions differ')
    require(not {'old.png','modern.png'}.intersection(photos),'Photo collides with model')
    camera=json.loads((folder/'camera.json').read_text())
    require(camera['size']==scene['size'], 'Camera and reference dimensions differ')
    require(camera['focal']>0 and len(camera['principal'])==2 and len(camera['position'])==3
            and len(camera['quaternion'])==4, 'Invalid camera')
    files=photos+['camera.json']
    for era in ('old','modern'):
        with Image.open(folder/(era+'.png')) as img:
            require(list(img.size)==scene['size'] and img.format=='PNG',f'Wrong {era} raster')
            img.verify()
        with (folder/(era+'.glb')).open('rb') as f:
            require(f.read(4)==b'glTF',f'Invalid {era} GLB')
        require((folder/(era+'.blend')).stat().st_size>1024,f'Invalid {era} Blender file')
        files.extend(era+ext for ext in ('.blend','.png','.glb'))
    return files


def register(src, web):
    require((web/'then-and-now.html').is_file(), 'Expected Seattle local web root')
    root=web/'portraits'
    entry=json.loads((src/'scene.json').read_text())
    validate(entry)
    slug=entry['id']
    dest=root/slug
    require(not dest.is_symlink(),'Unsafe destination')
    files=check_assets(web if slug==PIKE else src,entry)
    scenes={slug:entry}
    for path in sorted(root.glob('*/scene.json')):
        if path.parent==dest:
            continue
        other=json.loads(path.read_text())
        validate(other)
        require(other['id']==path.parent.name,'Scene ID and directory differ')
        require(other['then']['image']!=entry['then']['image'] and
                other['then'].get('sha256')!=entry['then']['sha256'],'Archival image already registered')
        scenes[other['id']]=other
    ordered=sorted(scenes.values(),key=lambda s:(s['id']!=PIKE,s['short'].casefold()))
    with tempfile.TemporaryDirectory(dir=web.parent) as work:
        stage=Path(work)
        for name in files:
            if src.resolve()!=dest.resolve():
                shutil.copyfile(src/name,stage/name)
        for name,obj in [('scene.json',entry),('catalog.json',ordered)]:
            (stage/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
        dest.mkdir(parents=True,exist_ok=True)
        for path in stage.iterdir():
            if path.name!='catalog.json':
                path.replace(dest/path.name)
        (stage/'catalog.json').replace(root/'catalog.json')
    print(slug, 'registered.', len(ordered), 'scenes.')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('workspace',type=Path)
    cli.add_argument('web',type=Path)
    args=cli.parse_args()
    register(args.workspace,args.web)
