"""Export only Ender's original roof geometry to the game's lightweight mesh module.
Run with Blender 5.3.1: blender -b --disable-autoexec HAUST-Kaiyuan-M7.blend -P scripts/export-m7-qian-roof.py -- js/qian-roof-m7-data.js
Source: https://github.com/Enderingit/HAUST-Kaiyuan/releases/tag/sources-v1
CC BY 4.0 for the author's original geometry. No textures or third-party objects.
"""
import bpy
import json
import math
import sys
from pathlib import Path

building = bpy.data.objects["14_乾园餐厅"]
trim = bpy.data.objects["M7_乾园餐厅·屋面折边及采光顶压条"]
allowed = {"M7 zinc | metal", "M7 deck | olive", "M7 light | sky", "M7 porch | metal", "M7 edge | olive", "M7 edge | sky"}
# Source campus axes are rotated ~9.3 degrees from Blender world axes.
angle = math.radians(9.3)
c, s = math.cos(angle), math.sin(angle)

def local(o, v):
    p = o.matrix_world @ v.co
    return (c*p.x+s*p.y, -s*p.x+c*p.y, p.z)

buckets = {}
for obj in (building, trim):
    mesh = obj.data
    mesh.calc_loop_triangles()
    pts = [local(obj, v) for v in mesh.vertices]
    for tri in mesh.loop_triangles:
        mat = mesh.materials[mesh.polygons[tri.polygon_index].material_index]
        if mat.name not in allowed:
            continue
        if min(pts[j][2] for j in tri.vertices) < 14.45:
            continue
        bucket = buckets.setdefault(mat.name, {"color": list(mat.diffuse_color[:3]), "positions": [], "indices": [], "lookup": {}})
        for j in tri.vertices:
            xyz = pts[j]
            if xyz not in bucket["lookup"]:
                bucket["lookup"][xyz] = len(bucket["positions"])
                bucket["positions"].append(xyz)
            bucket["indices"].append(bucket["lookup"][xyz])

allp = [p for b in buckets.values() for p in b["positions"]]
lo = [min(p[i] for p in allp) for i in range(3)]
hi = [max(p[i] for p in allp) for i in range(3)]
assert 14.45 <= lo[2] < hi[2] <= 16
print("SOURCE ROOF BOUNDS", lo, hi)
for b in buckets.values():
    b["positions"] = [round(v,5) for u,n,h in b["positions"] for v in
                      (2*(u-(lo[0]+hi[0])/2)/(hi[0]-lo[0]),
                       h-lo[2],
                       -2*(n-(lo[1]+hi[1])/2)/(hi[1]-lo[1]))]
    b["color"] = [round(v,5) for v in b["color"]]
    del b["lookup"]
out = Path(sys.argv[sys.argv.index("--")+1])
out.write_text("// Ender / HAUST-Kaiyuan M7 · CC BY 4.0. Adapted geometry, roof only.\n"
               "// https://github.com/Enderingit/HAUST-Kaiyuan/blob/main/CREDITS.md\n"
               "// Normalized, rotated to game axes, triangulated; textures omitted.\n"
               "export const roofParts = "+json.dumps(list(buckets.values()),separators=(",",":"))+";\n", encoding="utf-8")
print("ROOF", sum(len(b["positions"])//3 for b in buckets.values()),"vertices",
      sum(len(b["indices"])//3 for b in buckets.values()),"triangles",out.stat().st_size,"bytes")
