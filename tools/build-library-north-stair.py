"""Build the original north-library stair detail: blender -b -t 2 -P tools/build-library-north-stair.py."""
import bpy
import random
import re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
dest = root / 'assets/models/library-north-stair.glb'
facade = (root / 'js/library-facade.js').read_text()
spec = re.search(r'libraryNorthWell=Object.freeze\(\{([^}]+)\}', facade)[1]
st = dict((k, float(v)) for k, v in (part.split(':') for part in spec.split(',')))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
rng = random.Random(4804)
stone = bpy.data.materials.new('North-stair limestone')
stone.use_nodes = True
nodes = stone.node_tree.nodes
base = nodes.get('Principled BSDF')
base.inputs['Roughness'].default_value = .91
base.inputs['Metallic'].default_value = 0
color = nodes.new('ShaderNodeVertexColor')
color.layer_name = 'COLOR_0'
stone.node_tree.links.new(color.outputs['Color'], base.inputs['Base Color'])

def linear(c):
    return (c / 12.92) if c <= .04045 else ((c + .055)/1.055)**2.4

def stone_box(name,x,z,bottom,width,run,height,tint,bevel=0.):
    # Blender exports +Y to glTF -Z. The datum in game is x=stair midpoint, z=n.
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,-z,bottom+height/2))
    ob = bpy.context.object
    ob.name = name
    ob.dimensions = (width,run,height)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod=ob.modifiers.new('Worn limestone arris','BEVEL')
        mod.width=bevel
        mod.segments=1
        bpy.ops.object.modifier_apply(modifier=mod.name)
    ob.data.materials.append(stone)
    attr = ob.data.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    ob.data.color_attributes.active_color = attr
    for face in ob.data.polygons:
        factor=1 if face.normal.z>.8 else (.90 if face.normal.z>.05 else .84)
        for i in face.loop_indices:
            grain = rng.uniform(-.016,.016)
            attr.data[i].color = tuple(linear((c/255+grain)*factor) for c in tint) + (1,)

width=st['r']-st['l']
run=(st['s']-st['n'])/st['steps']
for i in range(int(st['steps'])):
    z=(i+.5)*run
    h=(i+1-int(i>=8)-int(i>=16))*st['top']/(st['steps']-2)
    shade=rng.randint(-4,4)
    stone_box('Step core %02d'%i,0,z,0,width,run,h-.041,(168+shade,163+shade,153+shade))
    cuts=[-width/2]
    cuts+=sorted([p + (.33 if i%2 else -.31) for p in [-7.25,-3.65,0,3.65,7.25]])
    cuts+=[width/2]
    for n,(a,b) in enumerate(zip(cuts,cuts[1:])):
        variation=rng.randint(-6,6)+shade
        stone_box('Tread course %02d.%02d'%(i,n),(a+b)/2,z,h-.044,b-a-.006,run-.005,.044,
                  (194+variation,189+variation,178+variation))
    if i not in (8,16):
        stone_box('Inset nosing %02d'%i,0,z-.44*run,h-.002,width-.08,.037,.003,(147,143,135))
    for jc,x in enumerate((-width/6,width/6)):
        stone_box('Stone stair divider %02d.%d'%(i,jc),x,z,h,.22,run-.002,.21,(205,200,188),.011)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
bpy.context.object.name='图书馆北侧石阶 · Blender细节'
bpy.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_texcoords=False,
    export_normals=True, export_animations=False, export_extras=False)
