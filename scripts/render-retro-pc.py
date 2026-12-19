"""Render the Lewis 2000 entrance. Run with Blender: blender -b -t 8 -P scripts/render-retro-pc.py."""
import json
import math
import os
from pathlib import Path
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

OUT = Path(os.environ.get('PC_RENDER_DIR', '/tmp/lewis-pc'))
OUT.mkdir(parents=True, exist_ok=True)
PREVIEW = os.environ.get('PC_PREVIEW') == '1'
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, rough=.44, metal=0, grain=0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    for key, value in [('Base Color', (*color, 1)), ('Roughness', rough), ('Metallic', metal),
                       ('Emission Color', (*color, 1)), ('Emission Strength', emission)]:
        bsdf.inputs[key].default_value = value
    if grain:
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 145
        noise.inputs['Detail'].default_value = 3
        links.new(nodes.new('ShaderNodeTexCoord').outputs['Object'], noise.inputs['Vector'])
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = grain
        bump.inputs['Distance'].default_value = .018
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat

shell = material('Warm ivory ABS', (.66, .59, .45), .38, grain=.19)
back = material('Slightly darker rear case', (.46, .40, .30), .48, grain=.2)
keys = material('Ivory key caps', (.78, .72, .58), .43, grain=.13)
modkeys = material('Gray-beige key caps', (.53, .48, .38), .45, grain=.13)
inner = material('Recessed inner bezel', (.33, .29, .21), .53)
seam = material('Warm graphite seams', (.082, .071, .052), .54)
ink = material('Pad printed charcoal', (.035, .033, .028), .58)
glass = material('Tinted CRT glass', (.018, .035, .024), .26)
led = material('Green status lamp', (.26, .7, .14), .28, emission=2.1)
led_amber = material('Amber disk light', (.84, .38, .075), .29, emission=.67)
rubber = material('Cable and feet', (.054, .048, .040), .64)
deskmat = material('Smoked oak desktop', (.23, .134, .079), .43)
world = material('Studio floor', (.20, .196, .178), .75)

# Long, subtle wood pores. All keys and case parts use geometry, not raster textures.
nds = deskmat.node_tree.nodes
lnk = deskmat.node_tree.links
tex = nds.new('ShaderNodeTexNoise')
tex.inputs['Scale'].default_value = 4.6
tex.inputs['Detail'].default_value = 4
scale = nds.new('ShaderNodeVectorMath')
scale.operation = 'MULTIPLY'
scale.inputs[1].default_value = (.12, 25, 2)
lnk.new(nds.new('ShaderNodeTexCoord').outputs['Object'], scale.inputs[0])
lnk.new(scale.outputs[0], tex.inputs['Vector'])
ramp = nds.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position = .16
ramp.color_ramp.elements[0].color = (.135, .075, .045, 1)
ramp.color_ramp.elements[1].position = .91
ramp.color_ramp.elements[1].color = (.30, .198, .116, 1)
lnk.new(tex.outputs['Fac'], ramp.inputs[0])
lnk.new(ramp.outputs[0], nds.get('Principled BSDF').inputs['Base Color'])


def finish(obj, name, mat):
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def bevel(obj, radius, segments=4):
    if radius:
        mod = obj.modifiers.new('Molded edges', 'BEVEL')
        mod.width = radius
        mod.segments = segments
        mod.limit_method = 'ANGLE'
        normals = obj.modifiers.new('Pack weighted normals', 'WEIGHTED_NORMAL')
        normals.keep_sharp = True
    return obj


def box(name, xyz, dims, mat, radius=.04, tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz)
    obj = bpy.context.object
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler.x = tilt
    finish(obj, name, mat)
    return bevel(obj, radius)


def mesh(name, verts, faces, mat, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    for face in data.polygons:
        face.use_smooth = smooth
    return finish(obj, name, mat)


def control(name, kind, value, parts):
    group = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(group)
    group['control'] = kind
    group['value'] = value
    for part in parts:
        part.parent = group
    return group


def rounded(w, h, r):
    points = []
    for k, (sx, sz) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for j in range(13):
            a = (k + j / 12) * math.pi / 2
            points.append((sx * (w / 2 - r) + r * math.cos(a), sz * (h / 2 - r) + r * math.sin(a)))
    return points


def loft(name, x, z, rings, mat, cap=False):
    verts = [(x + px, y, z + pz) for y, w, h, r in rings for px, pz in rounded(w, h, r)]
    n = len(verts) // len(rings)
    quads = [(k*n+i, k*n+(i+1)%n, (k+1)*n+(i+1)%n, (k+1)*n+i)
             for k in range(len(rings)-1) for i in range(n)]
    if cap:
        quads += [tuple(reversed(range(n))), tuple(range(len(verts)-n, len(verts)))]
    return mesh(name, verts, quads, mat, True)


def cable(name, coords, radius=.028):
    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions = '3D'
    data.resolution_u = 24
    data.bevel_depth = radius
    data.bevel_resolution = 4
    spline = data.splines.new('BEZIER')
    spline.bezier_points.add(len(coords) - 1)
    for p, xyz in zip(spline.bezier_points, coords):
        p.co = xyz
        p.handle_left_type = p.handle_right_type = 'AUTO'
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return finish(obj, name, rubber)


def badge(name, text, pos, size, mat=ink, top=False):
    data = bpy.data.curves.new(name, 'FONT')
    data.body = text
    data.size = size
    data.align_x = 'CENTER'
    data.align_y = 'CENTER'
    data.resolution_u = 3
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = pos
    obj.rotation_euler.x = 0 if top else math.pi/2
    return finish(obj, name, mat)


def sphere(name, xyz, dims, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=1, location=xyz)
    obj = bpy.context.object
    obj.dimensions = dims
    for p in obj.data.polygons:
        p.use_smooth = True
    return finish(obj, name, mat)


box('Desk slab', (0, .1, -.14), (19.4, 8.3, .28), deskmat, .12)
box('Desk lower stretcher', (0, .1, -.37), (18.2, 7.35, .2), seam, .10)
box('Backdrop', (0, 0, -1.9), (200, 200, .1), world)

# CRT. The stepped front bezel and the narrowing rear shell are separate molded pieces.
x, z = -1.31, 2.03
box('Stand foot', (x, .17, .10), (2.66, 2.09, .20), back, .096)
box('Swivel base', (x, .08, .23), (2.46, 1.94, .20), shell, .096)
box('Tilt hinge', (x, .20, .42), (1.65, 1.2, .34), inner, .13)
loft('CRT deep rear housing', x, z, [(-.89, 3.71, 2.94, .29), (-.73, 3.74, 2.95, .29),
     (.05, 3.64, 2.84, .28), (.93, 3.23, 2.61, .28), (1.73, 2.50, 2.16, .25), (1.85, 2.27, 1.99, .24)], back, True)
loft('Case seam', x, z, [(-.874, 3.77, 2.96, .29), (-.846, 3.76, 2.95, .29)], seam)
loft('Front bezel', x, z, [(-.865, 3.77, 2.98, .30), (-1.13, 3.82, 3.00, .30),
     (-1.216, 3.76, 2.94, .28), (-1.253, 3.64, 2.82, .26),
     (-1.254, 3.49, 2.65, .26), (-1.254, 3.23, 2.38, .24)], shell)
loft('Inner lip', x, z, [(-1.254, 3.233, 2.381, .24), (-1.21, 3.17, 2.32, .235),
     (-1.14, 3.095, 2.22, .22), (-1.105, 3.025, 2.17, .21)], inner)
screen_glass = loft('Curved phosphor glass', x, z, [(-1.112, 3.03, 2.18, .215), (-1.136, 2.82, 2.02, .207),
     (-1.158, 2.4, 1.72, .192), (-1.181, 1.68, 1.20, .165), (-1.191, .85, .61, .12), (-1.194, .035, .025, .008)], glass, True)
screen_glass['control'] = 'screen'
screen_uv = screen_glass.data.uv_layers.new(name='CRT projection')
for loop in screen_glass.data.loops:
    v = screen_glass.data.vertices[loop.vertex_index].co
    screen_uv.data[loop.index].uv = ((v.x-x)/3.03+.5, (v.z-z)/2.18+.5)
for i in range(16):
    xx = x - 1.03 + i * .13
    box('CRT top vent', (xx, -.34, 3.489), (.042, .55, .017), seam, .007, -.057)
for i in range(8):
    yy = -.57 + i * .112
    xx = x - 1.863 + max(0, yy+.25)*.15
    box('Left cooling slot', (xx, yy, 2.78), (.015, .047, .255), seam, .007)
for i in range(5):
    box('Monitor control', (x+.66+i*.136, -1.26, z-1.287), (.085, .025, .051), modkeys, .018)
control('CRT Switch', 'power', 'monitor', [sphere('CRT power button', (x+1.39, -1.266, z-1.283), (.162, .058, .155), keys)])
sphere('CRT power light', (x+1.57, -1.269, z-1.281), (.042, .032, .042), led)
badge('Monitor bezel mark', 'L / L   V I S I O N', (x-1.14, -1.257, z-1.29), .078)

# ATX tower, CD-ROM, floppy drive, vent holes and status lamps.
t = 1.56
box('Tower left foot', (t-.55, .2, .055), (.34, 2.47, .112), rubber)
box('Tower right foot', (t+.55, .2, .055), (.34, 2.47, .112), rubber)
box('Tower steel cover', (t, .33, 1.98), (1.53, 2.80, 3.73), back, .088)
box('Tower plastic fascia', (t, -1.08, 1.98), (1.56, .36, 3.69), shell, .098)
box('Fascia lower sculpting', (t, -1.247, 1.06), (1.34, .16, 1.44), keys, .079)
for i, zz in enumerate([3.40, 3.10, 2.80, 2.49]):
    box('Bay opening', (t, -1.27, zz), (1.20, .04, .256), seam, .025)
    box('Drive face' if i in (0,3) else 'Blank bay cover', (t, -1.298, zz), (1.16, .045, .217), shell if i in (0,3) else modkeys, .025)
    if i == 0:
        box('CD tray recess', (t-.034, -1.326, zz+.025), (.968, .014, .105), seam, .012)
        box('CD tray', (t-.034, -1.335, zz+.026), (.911, .022, .079), keys, .008)
        box('CD eject', (t+.44, -1.325, zz-.067), (.12, .022, .034), modkeys, .009)
        badge('CD legend', 'COMPACT DISC', (t-.295, -1.326, zz-.066), .04)
    if i == 3:
        box('Floppy disk slot', (t-.075, -1.326, zz+.017), (.90, .014, .066), seam, .012)
        box('Floppy eject', (t+.41, -1.341, zz-.055), (.135, .045, .05), keys, .008)
        sphere('Floppy status LED', (t-.43, -1.318, zz-.057), (.024,.019,.024), led_amber)
for i in range(9):
    zz = .54 + i*.062
    box('Tower fascia air intake', (t, -1.332, zz), (.86, .019, .027), inner, .011)
for i in range(12):
    yy = -.51+i*.125
    box('Steel side louver', (t-.768, yy, .79), (.02,.055,.52), seam, .012)
sphere('Tower power recess', (t, -1.321, 1.508), (.36,.055,.36), inner)
control('ATX Switch', 'power', 'tower', [sphere('Tower power', (t, -1.353, 1.508), (.286,.079,.286), shell), badge('Power glyph', 'I', (t, -1.397, 1.51), .13, inner)])
sphere('Tower power LED', (t-.28, -1.334, 1.49), (.038,.034,.038), led)
sphere('Tower drive LED', (t+.28, -1.334, 1.49), (.033,.030,.033), led_amber)
badge('Tower graphic badge', '2000', (t, -1.334, .371), .085, inner)

key_sites = []

# Full-width mechanical keyboard, with stepped rows, navigation cluster, and number pad.
kx, ky = -.65, -2.56
slope = .115
box('Keyboard lower shell', (kx, ky, .103), (4.41, 1.48, .195), back, .073, slope)
box('Keyboard upper shell', (kx, ky, .204), (4.39, 1.445, .147), shell, .071, slope)
box('Main key well', (kx-.79, ky-.04, .273), (2.58, 1.10, .035), seam, .028, slope)
box('Navigation key well', (kx+.88, ky-.06, .269), (.57, 1.06, .031), seam, .023, slope)
box('Numpad key well', (kx+1.62, ky-.06, .269), (.70, 1.06, .031), seam, .023, slope)


def key(xoff, yoff, label='', width=1, height=1, gray=False):
    px, py = kx+xoff, ky+yoff
    zz = .289 + slope*yoff + .034*yoff
    size_x, size_y = .167*width-.008, .169*height-.01
    top_x, top_y = size_x-.020, size_y-.024
    top_outline = [(px+sx*top_x/2, py+sy*top_y/2, zz+.075+slope*sy*top_y/2) for sx,sy in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    key_sites.append((label, top_outline))
    shellverts = [(px+sx*w,py+sy*d,zz+z+slope*sy*d) for w,d,z in
                  [(size_x/2,size_y/2,0), (top_x/2,top_y/2,.074)]
                  for sx,sy in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    faces = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    parts = [bevel(mesh('Key ' + label, shellverts, faces, modkeys if gray else keys), .011, 3)]
    if label:
        obj = badge('Legend ' + label, label, (px-.012, py+.010, zz+.075+slope*.01), .044 if len(label)<2 else .034, top=True)
        obj.rotation_euler.x = slope
        parts.append(obj)
    control(f'Keycap {len(key_sites):03d}', 'key', label, parts)


for i, row in enumerate([
    [('`', 1), *[(v,1) for v in '1234567890-='], ('Back', 2)],
    [('Tab', 1.5), *[(v,1) for v in 'QWERTYUIOP[]'], ('\\',1.5)],
    [('Caps', 1.75), *[(v,1) for v in "ASDFGHJKL;'"], ('Enter', 2.25)],
    [('Shift', 2.25), *[(v,1) for v in 'ZXCVBNM,./'], ('Shift', 2.75)],
    [('Ctrl', 1.25), ('', 1.25), ('Alt', 1.25), ('',6.25), ('Alt',1.25), ('',1.25), ('Menu',1.25), ('Ctrl',1.25)],
]):
    start = -2.05
    for label, w in row:
        key(start+.167*w/2, .322-.199*i, label, w, gray=w>1 and bool(label))
        start += .167*w
key(-1.945, .58, 'Esc', gray=True)
for i in range(12):
    key(-1.61 + i*.168 + .066*(i//4), .58, 'F'+str(i+1), gray=(i//4)%2==0)
for j, r in enumerate([['Ins','Home','PgUp'],['Del','End','PgDn'],['','^',''],['<','v','>']]):
    for i,label in enumerate(r):
        if label: key(.71+.169*i, [.322,.123,-.275,-.474][j], label, gray=True)
for j,r in enumerate(['N/*-', '789+', '456 ', '123E', '0 . ']):
    for i,label in enumerate(r):
        if label!=' ':
            key(1.36+.169*i+(.0845 if j==4 and i==0 else 0), .322-.199*j-(.10 if (j,i) in [(1,3),(3,3)] else 0), label,
                width=2 if label=='0' else 1, height=2 if label in '+E' else 1, gray=j==0)
for i in range(3):
    box('Keyboard lock LED', (kx+1.43+.205*i, ky+.535, .345), (.069,.026,.015), led if i==0 else inner, .008, slope)

# Two-button ball mouse, split buttons, small wheel, and trailing cables.
mx, my = 2.48, -2.29
outline = [(-.32,-.51),(-.20,-.60),(.13,-.60),(.29,-.52),(.35,-.23),(.36,.20),(.31,.44),(.20,.54),(-.20,.54),(-.31,.43),(-.345,.18),(-.347,-.23)]
mouseverts = [(mx+px*f, my+py*f, z) for f,z in [(1,.053),(1.015,.117),(.94,.21),(.79,.315),(.55,.386),(.13,.397)] for px,py in outline]
n = len(outline)
mousefaces = [(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(5) for i in range(n)]
mousefaces.extend([tuple(reversed(range(n))),tuple(range(5*n,6*n))])
mouse = mesh('Ball mouse body', mouseverts, mousefaces, shell, True)
sub = mouse.modifiers.new('Sculpted mouse shell', 'SUBSURF')
sub.levels = 2
sub.render_levels = 3
# Thin, separately hinged button shells over the sculpted body. Each is movable.
for side,name in [(-1,'left'),(1,'right')]:
    ring = [(.018,.425,.225),(.155,.428,.219),(.249,.331,.287),(.293,.226,.313),
            (.274,.091,.333),(.212,.023,.389),(.031,.038,.418),(.018,.193,.391)]
    btn_verts = [(mx+side*x, my+y, z+dz) for dz in (-.044,0) for x,y,z in ring]
    btn_faces = [(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]
    btn_faces += [tuple(reversed(range(8))),tuple(range(8,16))]
    cap = bevel(mesh(f'Mouse {name} cap', btn_verts, btn_faces, keys), .018)
    control(f'Mouse {name} switch', 'mouse', name, [cap])
sphere('Mouse scroll wheel', (mx,my+.253,.342), (.081,.143,.096), rubber)
for name, coords in [
    ('Mouse cord', [(mx,my+.48,.096),(2.69,-1.57,.035),(2.98,-1.11,.036),(2.90,-.39,.038),(2.65,.48,.035),(2.23,1.32,.09)]),
    ('Keyboard cord', [(kx+.35,ky+.71,.202),(-.18,-1.65,.085),(.05,-1.42,.035),(.44,-1.38,.034),(.73,-1.00,.04),(.75,.56,.041),(.95,1.77,.16)]),
    ('VGA cable', [(-1.45,1.79,1.49),(-1.1,2.09,.69),(-.63,2.12,.06),(.21,2.04,.05),(1.36,1.73,.53)]),
]:
    cable(name, coords)

# Broad softboxes show the curves of the glass and let the ivory plastic read as ivory.
scene = bpy.context.scene
scene.world = bpy.data.worlds.new('Muted studio ambience')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.46,.49,.49,1)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .40


def area(name, loc, aim, energy, color, size, size_y):
    data = bpy.data.lights.new(name, 'AREA')
    data.shape = 'RECTANGLE'
    data.energy = energy
    data.color = color
    data.size = size
    data.size_y = size_y
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (Vector(aim)-obj.location).to_track_quat('-Z','Y').to_euler()


area('Window key', (-5.7,-4.4,8.2), (-.4,-.3,1.4), 1900, (1,.89,.73), 6, 4)
area('Soft bounce', (4.4,-3.9,4.9), (0,-.6,1.35), 600, (.78,.87,1), 5, 5)
area('Warm edge', (2.6,4.5,7.2), (0,.1,1.5), 2400, (1,.87,.69), 4.3, 3)

bpy.ops.object.camera_add(location=(-4.35,-14.1,7.35))
cam = bpy.context.object
cam.rotation_euler = (Vector((-.27,-.28,1.46))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 56
cam.data.sensor_fit = 'VERTICAL'
cam.data.sensor_height = 25.2
scene.camera = cam
scene.render.engine = 'CYCLES'
scene.cycles.samples = 14 if PREVIEW else 52
scene.cycles.use_denoising = True
scene.render.threads_mode = 'FIXED'
scene.render.threads = int(os.environ.get('PC_RENDER_THREADS','8'))
scene.render.resolution_x = 1920 * int(os.environ.get('PC_RES_MULTIPLIER','1'))
scene.render.resolution_y = 1120 * int(os.environ.get('PC_RES_MULTIPLIER','1'))
scene.render.resolution_percentage = 45 if PREVIEW else 100
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.view_transform = 'AgX'
scene.render.filepath = str(OUT / ('draft.png' if PREVIEW else 'retro-pc.png'))
bpy.context.view_layer.update()


def project(v):
    p = world_to_camera_view(scene, cam, Vector(v))
    return [round(p.x*100, 3), round((1-p.y)*100, 3)]


screen = [project((x+sign_x*1.508,-1.113,z+sign_z*1.076)) for sign_x,sign_z in [(-1,1),(1,1),(1,-1),(-1,-1)]]
near, far = 9., 24.

def depth_at(v):
    return max(0, min(1, (-((cam.matrix_world.inverted() @ Vector(v)).z) - near) / (far - near)))

monitor_center = (x, -1.168, z)

def hotspot(points):
    depth = sum(depth_at(v) for v in points) / len(points)
    return {'shape':[project(v) for v in points], 'depth':round(depth,4)}

metadata = {
    'screen':screen,
    'pivot':round(depth_at(monitor_center),4),
    'power':project((x+1.39,-1.29,z-1.283)),
    'towerPower':project((t,-1.395,1.508)),
    'keys':[{'label':label, **hotspot(polygon)} for label,polygon in key_sites],
    'mouse':[
        hotspot([(mx-.265,my-.11,.32),(mx-.026,my-.11,.389),(mx-.025,my+.39,.268),(mx-.23,my+.40,.23)]),
        hotspot([(mx+.025,my-.11,.389),(mx+.265,my-.11,.32),(mx+.23,my+.40,.23),(mx+.025,my+.39,.268)]),
    ],
}
(OUT / 'hotspots.json').write_text(json.dumps(metadata, separators=(',',':'))+'\n')
if not PREVIEW and os.environ.get('PC_SAVE_SCENE') == '1':
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / 'retro-pc.blend'))
if os.environ.get('PC_GLB') == '1':
    # Small, unlit runtime scene. Join stationary parts by material without merging
    # the switches, CRT, or anything that needs its own transforms and shader.
    def export_web():
        batches = {}
        stationary = [obj for obj in scene.objects if obj.type in ('MESH','CURVE','FONT') and not obj.parent and
                      'control' not in obj and obj.name not in ('Desk slab','Desk lower stretcher','Backdrop')]
        for obj in stationary:
            batches.setdefault(obj.data.materials[0].name, []).append(obj)
        for name, objects in batches.items():
            bpy.ops.object.select_all(action='DESELECT')
            for obj in objects:
                obj.select_set(True)
            bpy.context.view_layer.objects.active = objects[0]
            bpy.ops.object.convert(target='MESH')
            bpy.ops.object.join()
            bpy.context.object.name = 'Hardware – ' + name
        bpy.ops.object.select_all(action='DESELECT')
        for obj in scene.objects:
            if obj.type in ('MESH','CURVE','FONT','EMPTY') and obj.name != 'Backdrop':
                obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(OUT/'retro-room.glb'), use_selection=True, export_format='GLB',
                                  export_apply=True, export_extras=True, export_yup=True, export_normals=True)
    export_web()
    # Replace only the web asset on export-only runs. Render the image in a fresh scene.
    if os.environ.get('PC_SKIP_BEAUTY') != '1':
        raise RuntimeError('Use PC_SKIP_BEAUTY=1 alongside PC_GLB=1')

if os.environ.get('PC_SKIP_BEAUTY') != '1':
    bpy.ops.render.render(write_still=True)
