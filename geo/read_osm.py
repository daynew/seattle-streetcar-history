"""Read the roads and land cover needed for a local Seattle map."""

import sys, osmium, json
from shapely.geometry import mapping
from shapely import from_wkb, box

bounds = box(-122.72, 47.37, -122.03, 47.84)

roads = {
    "trunk",
    "primary",
    "secondary",
    "tertiary",
    "unclassified",
    "residential",
    "living_street",
    "pedestrian",
    "motorway",
}
factory = osmium.geom.WKBFactory()
file = sys.argv[1]
print(
    osmium.io.Reader(file).header().get("osmosis_replication_timestamp"),
    file=sys.stderr,
)
processor = osmium.FileProcessor(file).with_locations().with_areas()
processor = processor.with_filter(
    osmium.filter.EntityFilter(osmium.osm.WAY | osmium.osm.AREA)
)
processor = processor.with_filter(
    osmium.filter.KeyFilter("highway", "natural", "landuse", "leisure", "waterway")
)
for obj in processor:
    if obj.is_way():
        road = obj.tags.get("highway")
        coast = obj.tags.get("natural") == "coastline"
        if not coast and road not in roads:
            continue
        first = obj.nodes[0]
        if not first.location.valid():
            continue
        if not coast and not (
            -122.72 < first.lon < -122.03 and 47.37 < first.lat < 47.84
        ):
            continue
        coords = [(n.lon, n.lat) for n in obj.nodes if n.location.valid()]
        if len(coords) < 2:
            continue
        if coast:
            print(json.dumps(["coast", coords]))
        else:
            detail = -122.45 < first.lon < -122.24 and 47.48 < first.lat < 47.71
            if not detail and road in (
                "residential",
                "living_street",
                "pedestrian",
                "unclassified",
            ):
                continue
            print(
                json.dumps(
                    [
                        "road",
                        obj.id,
                        road,
                        obj.tags.get("name", ""),
                        coords,
                        [n.ref for n in obj.nodes],
                    ]
                )
            )
    else:
        if (
            obj.tags.get("natural") == "water"
            or obj.tags.get("waterway") == "riverbank"
        ):
            kind = "water"
        elif (
            obj.tags.get("leisure") in ("park", "golf_course", "nature_reserve")
            or obj.tags.get("landuse") in ("forest", "cemetery", "recreation_ground")
            or obj.tags.get("natural") == "wood"
        ):
            kind = "park"
        else:
            continue
        if not obj.num_rings()[0]:
            continue
        start = next(iter(next(obj.outer_rings())))
        if not (-122.85 < start.lon < -121.97 and 47.26 < start.lat < 47.94):
            continue
        poly = from_wkb(factory.create_multipolygon(obj))
        if not poly.is_valid:
            poly = poly.buffer(0)
        if poly.area > 0.0000004 and bounds.intersects(poly):
            print(json.dumps([kind, obj.tags.get("name", ""), mapping(poly)]))
