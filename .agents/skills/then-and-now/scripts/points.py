"""Score hand-checked 2D correspondences from an original and an actual rendered frame."""
from math import dist, isfinite
from statistics import median
import json
import argparse


def score(data):
    w,h=data['size']
    seen=set()
    if not data['points']:
        raise ValueError('No landmark records')
    for name,ref,actual in data['points']:
        if not name or name in seen:
            raise ValueError('Empty or repeated landmark')
        seen.add(name)
        for point in (ref,actual):
            if point is None and ref is not None:
                continue
            if len(point)!=2 or not all(isfinite(v) and 0<=v<bound for v,bound in zip(point,(w,h))):
                raise ValueError(f'Invalid coordinates for {name}')
    values=[]
    for name,ref,actual in data['points']:
        if actual is None:
            print(name,'unresolved')
        else:
            d=dist(ref,actual)
            dx,dy = (a-b for a,b in zip(ref,actual))
            print(name,ref,actual,f'{d:.2f} px   correction ({dx:+.2f},{dy:+.2f})')
            values.append(d)
    within=sum(x<=2 for x in values)
    print(f'{within}/{len(seen)} within 2 px, {len(seen)-len(values)} unresolved')
    if values:
        print(f'Median {median(values):.2f} px, maximum {max(values):.2f} px')
    return within==len(seen)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("measurements")
    parser.add_argument("--reference",help="Check the complete frozen reference list")
    args=parser.parse_args()
    with open(args.measurements) as fp:
        data=json.load(fp)
    if args.reference:
        with open(args.reference) as fp:
            frozen=json.load(fp)
        if frozen["size"] != data["size"] or [r[:2] for r in frozen["points"]] != [r[:2] for r in data["points"]]:
            raise ValueError("The reference dimensions, names, order or coordinates changed.")
    ok=score(data)
    raise SystemExit(0 if ok else 1)
