"""Bake a reusable low-poly shell from the user's farm teaching stair photo.

Local X is across the strip, local Y is vertical displacement from the stair
slope, local Z is a fraction of the run. Blender depth maps to game +Z;
the generated winding is reversed when mapping Blender Z-up to game Y-up.
Run with: blender -b --python scripts/bake-farm-planter.py
"""
import json
from pathlib import Path
import bpy

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bins = {}
def block(color, x0, x1, y0, y1, z0, z1, bevel=0.013):
    # Work in design units: roughly 5.64m depth. Export fractional run below.
    x, y, z = (x0+x1)/2, (y0+y1)/2, (z0+z1)/2
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,z,y))
    ob=bpy.context.object
    ob.scale=(x1-x0,z1-z0,y1-y0)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=ob.modifiers.new("Stone edge break","BEVEL")
    mod.width=bevel
    mod.segments=1
    bpy.ops.object.modifier_apply(modifier=mod.name)
    target=bins.setdefault(color,[[],[]])
    verts, inds=target
    offset=len(verts)//3
    for v in ob.data.vertices:
        X,Z,Y=ob.matrix_world@v.co
        verts.extend([round(X,4),round(Y,4),round(Z/5.64,5)])
    ob.data.calc_loop_triangles()
    for t in ob.data.loop_triangles:
        inds.extend(offset+k for k in reversed(t.vertices))
    bpy.data.objects.remove(ob,do_unlink=True)

# Continuous concrete trough with two beveled sloping rims.
block(0xbab3a5,-1.235,1.235,-.40,-.13,0,5.64,.016)
for s in [-1,1]:
    ends=sorted([s*.99,s*1.235])
    block(0xc7c0b2,*ends,-.17,.39,0,5.64,.022)
    block(0xd5cfc1,*ends,.389,.417,.012,5.628,.009)
# Distinct bands of recessed soil separated by low stone ribs. The photo
# establishes the inset beds, not their exact number or dimensions.
for i,(z0,z1) in enumerate(zip([0,1.43,2.86,4.29],[1.43,2.86,4.29,5.64])):
    block([0x7a7662,0x706c5a,0x787666,0x716c5a][i],-.991,.991,-.155,-.015,z0+.09,z1-.09,.012)
for z in [.035,1.43,2.86,4.29,5.605]:
    block(0xc1baac,-.999,.999,-.16,.33,z-.035,z+.035,.013)
path=Path.cwd()/'js'/'farm-planter-baked.js'
path.write_text('// Generated with Blender by scripts/bake-farm-planter.py. Static visual only.\n'
    'export const FARM_PLANTER_MESH='+json.dumps([[color,*data] for color,data in bins.items()],separators=(',',':'))+';\n')
print('FARM_PLANER_MESH',len(bins),sum(len(a[1])//3 for a in bins.values()))
