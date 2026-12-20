"""Copy the reviewed Seattle scene assets into the GitHub Pages tree."""
from pathlib import Path
import hashlib
import json
import shutil
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[4]
source = root / '.pstack/state/photos/web'
dest = root / 'docs'

# New photographs are linked from the original publisher unless reviewed here.
included = {('first-and-pike', 'then'), ('rainier-pilgrim', 'then'), ('rainier-pilgrim', 'now')}


def copy(path):
    target = dest / path.relative_to(source)
    target.parent.mkdir(exist_ok=True, parents=True)
    shutil.copyfile(path, target)


def publish():
    scenes = json.loads((source / 'portraits/catalog.json').read_text())
    for scene in scenes:
        slug = scene['id']
        if not slug or not slug.replace('-', '').isalnum():
            raise ValueError(slug)
        folder = source / 'portraits' / slug
        if scene != json.loads((folder / 'scene.json').read_text()):
            raise ValueError(f'Stale catalog for {slug}')
        legacy = slug == 'first-and-pike'
        runtime = source if legacy else folder
        for era in ('then', 'now'):
            photo = scene[era]
            path = runtime / photo['file']
            if path.parent != runtime or hashlib.sha256(path.read_bytes()).hexdigest() != photo['sha256']:
                raise ValueError(f'Check {slug} {era}')
            if (slug, era) in included:
                copy(path)
            else:
                photo['external'] = True
                if (dest / path.relative_to(source)).exists():
                    raise ValueError(f'Check for an unreviewed photo at {slug} {era}')
        if not legacy:
            copy(folder / 'camera.json')
        for base in (('first-pike-1919', 'first-pike-2023') if legacy else ('old', 'modern')):
            for ext in ('.glb', '.blend', '.png'):
                copy(runtime / (base + ext))
        target = dest / 'portraits' / slug
        target.mkdir(exist_ok=True, parents=True)
        (target / 'scene.json').write_text(json.dumps(scene, ensure_ascii=False, indent=2) + '\n')
    (dest / 'portraits/catalog.json').write_text(json.dumps(scenes, ensure_ascii=False, indent=2)+'\n')
    for ext in ('csv', 'json'):
        copy(source / ('archive-index.'+ext))
    field_notes = Path('portraits/review/field-notes.zip')
    (dest / field_notes).parent.mkdir(exist_ok=True, parents=True)
    with ZipFile(source / field_notes) as notes, ZipFile(dest / field_notes, 'w', ZIP_DEFLATED) as out:
        for name in notes.namelist():
            data = notes.read(name).replace(str(root).encode(), b'$(git rev-parse --show-toplevel)')
            data = data.replace(b'http://myne:5174', b'http://localhost:5174')
            out.writestr(name, data)
    print(f'Prepared {len(scenes)} comparisons in {dest}')


if __name__ == '__main__':
    publish()
