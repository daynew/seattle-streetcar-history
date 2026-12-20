"""Read luminance profiles at fixed landmarks on two unscaled rasters. Requires Pillow."""
from PIL import Image
from statistics import median
import argparse
import json
import math


def locate(img, profile):
    name, axis, fixed, lo, hi, polarity = profile
    if axis not in ('x','y') or polarity not in ('up','down','trough') or hi-lo < 5:
        raise ValueError(profile)
    def intensity(t):
        points = [(t, fixed+i) if axis == "x" else (fixed+i, t) for i in (-1, 0, 1)]
        if any(x < 0 or y < 0 or x >= img.width or y >= img.height for x, y in points):
            raise ValueError(f'{name} exceeds image bounds')
        return median(img.getpixel(p) for p in points)
    row = [intensity(i) for i in range(lo, hi)]
    if polarity == 'trough':
        values = [(row[i-2]+row[i+2])/2-row[i] for i in range(2,len(row)-2)]
        start = lo+2.5
    else:
        sign = 1 if polarity == 'up' else -1
        values = [sign*(b-a) for a,b in zip(row,row[1:])]
        start = lo+1
    idx = values.index(max(values))
    if values[idx] < 12 or idx == 0 or idx == len(values)-1:
        return None
    return start+idx


def report(checks, reference, rendered):
    size = tuple(checks['size'])
    if reference.size != size or rendered.size != size:
        raise ValueError(f'Expected native {size}, got {reference.size} & {rendered.size}')
    rows = checks['profiles']
    if not rows or len({p[0] for p in rows}) != len(rows):
        raise ValueError('Need uniquely named probes')
    images = [img.convert('L') for img in (reference,rendered)]
    errors = []
    print('Feature | axis | reference | candidate | absolute offset')
    for row in rows:
        a,b = (locate(img,row) for img in images)
        err = None if None in (a,b) else abs(a-b)
        if err is not None:
            errors.append(err)
        print(row[0],row[1],a,b,err,sep=' | ')
    print(f'{len(rows)} probes, {len(rows)-len(errors)} unresolved, {sum(v<=2 for v in errors)} within 2 px')
    if errors:
        print(f'Median {median(errors):g}   RMS {math.sqrt(sum(e*e for e in errors)/len(errors)):.2f}   max {max(errors):g} px')
    print('One-axis candidates only. Inspect corresponding features and reject false matches.')
    return len(errors)==len(rows) and max(errors)<=2


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for key in ('spec','original','candidate'):
        parser.add_argument(key)
    args=parser.parse_args()
    with open(args.spec) as fp, Image.open(args.original) as a, Image.open(args.candidate) as b:
        ok=report(json.load(fp),a,b)
    raise SystemExit(0 if ok else 1)
