"""Simplifica los límites departamentales y la tierra del Pacífico para incrustarlos en la página."""
import json, sys, math, re
from pathlib import Path
A = Path(sys.argv[1])

def dp(pts, tol):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]
    dmax, idx = 0, 0
    for i in range(1, len(pts)-1):
        x, y = pts[i]; ax, ay = a; bx, by = b
        dx, dy = bx-ax, by-ay
        n = math.hypot(dx, dy) or 1e-12
        d = abs(dy*x - dx*y + bx*ay - by*ax)/n if (dx or dy) else math.hypot(x-ax, y-ay)
        if d > dmax: dmax, idx = d, i
    if dmax > tol:
        return dp(pts[:idx+1], tol)[:-1] + dp(pts[idx:], tol)
    return [a, b]

def ring(r, tol, nd):
    r = dp(r, tol)
    return [[round(x, nd), round(y, nd)] for x, y in r] if len(r) >= 4 else None

# Perú: departamentos
g = json.load(open(A/'peru_dep.geojson'))
out = {}
for f in g['features']:
    geom = f['geometry']
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    rings = []
    for poly in polys:
        rr = ring(poly[0], 0.012, 3)
        if rr: rings.append(rr)
    out[f['properties']['NOMBDEP']] = rings
json.dump(out, open(A/'peru.min.json', 'w'), separators=(',', ':'))

# Tierra (world-atlas topojson) -> anillos en el recuadro del Pacífico
t = json.load(open(A/'land-110m.json'))
sx, sy = t['transform']['scale']; tx, ty = t['transform']['translate']
arcs = []
for arc in t['arcs']:
    x = y = 0; pts = []
    for dx, dy in arc:
        x += dx; y += dy; pts.append([x*sx+tx, y*sy+ty])
    arcs.append(pts)
def arcpts(i):
    return arcs[i] if i >= 0 else arcs[~i][::-1]
land = []
for geom in t['objects']['land']['geometries']:
    polys = geom['arcs'] if geom['type'] == 'MultiPolygon' else [geom['arcs']]
    for poly in polys:
        r = []
        for i in poly[0]:
            p = arcpts(i); r.extend(p if not r else p[1:])
        # longitudes 0..360 para no cortar en el antimeridiano
        r = [[x+360 if x < 0 else x, y] for x, y in r]
        xs = [p[0] for p in r]; ys = [p[1] for p in r]
        if max(xs) < 120 or min(xs) > 300 or max(ys) < -45 or min(ys) > 45: continue
        if max(xs) - min(xs) > 300: continue  # Antártida u otros anillos que dan la vuelta
        rr = ring(r, 0.25, 1)
        if rr: land.append(rr)
json.dump(land, open(A/'land.min.json', 'w'), separators=(',', ':'))

# Logos: quitar metadatos C2PA
for name in ['DRPERU_Logo_Color.svg', 'DRPERU_Logo_Blanco.svg', 'DRPERU_Isotipo_Color.svg']:
    s = open(A/name).read()
    s = re.sub(r'<metadata>.*?</metadata>', '', s, flags=re.S)
    open(A/name.replace('.svg', '.min.svg'), 'w').write(s)
print({p.name: p.stat().st_size for p in A.iterdir()})
print(sorted(out))
