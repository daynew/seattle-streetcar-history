"""Inspect 3x3 tiles for integer drift between the same geometry in two renderers."""
from PIL import Image, ImageChops, ImageFilter, ImageStat
import sys


def edges(img):
    return img.convert('L').filter(ImageFilter.FIND_EDGES).point(lambda v: min(255, v*3))


def compare(still, initial, radius=5):
    if still.size != initial.size:
        raise ValueError('Both inputs must have the same native dimensions')
    a,b=edges(still),edges(initial)
    w,h=a.size
    margin=radius+2
    if min(w,h)<margin*12:
        raise ValueError('Use native resolution images')
    good=True
    for y in range(3):
        for x in range(3):
            box=(x*w//3+margin, y*h//3+margin, (x+1)*w//3-margin, (y+1)*h//3-margin)
            target=a.crop(box)
            scores=[]
            for dy in range(-radius,radius+1):
                for dx in range(-radius,radius+1):
                    candidate=b.crop(tuple(v+d for v,d in zip(box,[dx,dy]*2)))
                    overlap=ImageStat.Stat(ImageChops.multiply(target,candidate)).mean[0]
                    scores.append((overlap,dx,dy))
            best,dx,dy=max(scores)
            baseline=max(v for v,i,j in scores if (i-dx)**2+(j-dy)**2>4)
            gap=(best-baseline)/best if best else 0
            if best<.7 or gap<.025:
                verdict='ambiguous'
            elif dx*dx+dy*dy>4:
                verdict='drift'
            else:
                verdict='aligned'
            print(f'row {y+1}, col {x+1}   {dx:+d} {dy:+d} px   {verdict}   gap {gap:.3f}')
            good &= verdict=='aligned'
    return good


if __name__=='__main__':
    with Image.open(sys.argv[1]) as still, Image.open(sys.argv[2]) as orbit:
        ok=compare(still,orbit)
    raise SystemExit(0 if ok else 1)
