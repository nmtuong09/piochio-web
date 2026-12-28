"""Hàm Blender dùng chung cho các model kiểu đồ chơi nhựa mềm.

Mọi tọa độ viết theo hệ của three.js: X sang phải, Y lên trên, +Z là mặt trước.
Hàm tự đổi sang hệ của Blender (Z lên trên), lúc xuất glTF đổi ngược lại.
"""

import math
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

# Bảng màu của bản giao diện mẫu. Không có màu tím.
COLORS = {
    "navy": "#1B2A4A",
    "red": "#F24B4B",
    "yellow": "#FFC42E",
    "green": "#28B67E",
    "blue": "#1F74E0",
    "sky": "#3FB4F5",
    "orange": "#FF8B2C",
    "pink": "#FF8088",
    "skin": "#F7C197",
    "wood": "#B9743A",
    "wood_dark": "#8A5226",
    "white": "#FFFFFF",
    "hair": "#3A2418",
}


# Số mét ứng với một đơn vị viết trong script (nhân vật dựng theo số của bản mẫu rồi thu lại).
unit = 1.0


def reset(scale=1.0):
    global unit
    unit = scale
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def material(name, color, roughness=0.55, metallic=0.0):
    """Vật liệu chỉ có màu, độ nhám, độ kim loại."""
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    hex_color = COLORS.get(color, color).lstrip("#")
    rgb = [_linear(int(hex_color[i : i + 2], 16) / 255) for i in (0, 2, 4)]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return mat


def _blender(point):
    x, y, z = point
    return Vector((x, -z, y)) * unit


class Part:
    """Một mảnh lưới đang dựng, tọa độ three.js, chưa thành vật trong Blender."""

    def __init__(self, bm, mat, bone=None):
        self.bm = bm
        self.mat = mat
        self.bone = bone

    def move(self, at=(0, 0, 0), turn=(0, 0, 0), scale=(1, 1, 1)):
        """Co, xoay rồi dời, đúng thứ tự của three.js (góc Euler XYZ, radian)."""
        matrix = (
            Matrix.Translation(at)
            @ Euler(turn, "ZYX").to_matrix().to_4x4()
            @ Matrix.Diagonal((*scale, 1))
        )
        self.bm.transform(matrix)
        if matrix.determinant() < 0:
            bmesh.ops.reverse_faces(self.bm, faces=self.bm.faces)
        return self


def sphere(r, mat, at, scale=(1, 1, 1), turn=(0, 0, 0), seg=20, rings=14, cap=None):
    """Khối cầu; `cap` (radian) giữ phần chỏm tính từ đỉnh."""
    bm = bmesh.new()
    top = math.pi if cap is None else cap
    rows = []
    for j in range(rings + 1):
        phi = top * j / rings
        if j == 0 or (cap is None and j == rings):
            rows.append([bm.verts.new((0, r * math.cos(phi), 0))])
            continue
        rows.append(
            [
                bm.verts.new(
                    (
                        r * math.sin(phi) * math.sin(2 * math.pi * i / seg),
                        r * math.cos(phi),
                        r * math.sin(phi) * math.cos(2 * math.pi * i / seg),
                    )
                )
                for i in range(seg)
            ]
        )
    _stitch(bm, rows, seg)
    return Part(bm, mat).move(at, turn, scale)


def _stitch(bm, rows, seg):
    """Nối các vòng điểm thành mặt; vòng một điểm là chóp."""
    for upper, lower in zip(rows, rows[1:]):
        for i in range(seg):
            k = (i + 1) % seg
            if len(upper) == 1:
                bm.faces.new((upper[0], lower[i], lower[k]))
            elif len(lower) == 1:
                bm.faces.new((upper[k], upper[i], lower[0]))
            else:
                bm.faces.new((upper[i], lower[i], lower[k], upper[k]))


def lathe(profile, mat, at=(0, 0, 0), scale=(1, 1, 1), turn=(0, 0, 0), seg=24):
    """Tiện tròn quanh trục Y. `profile` là các cặp (bán kính, cao) đi từ dưới lên."""
    bm = bmesh.new()
    rows = []
    for radius, y in reversed(profile):
        if radius <= 1e-6:
            rows.append([bm.verts.new((0, y, 0))])
        else:
            rows.append(
                [
                    bm.verts.new(
                        (
                            radius * math.sin(2 * math.pi * i / seg),
                            y,
                            radius * math.cos(2 * math.pi * i / seg),
                        )
                    )
                    for i in range(seg)
                ]
            )
    _stitch(bm, rows, seg)
    for end in (rows[0], rows[-1]):
        if len(end) > 1:
            face = bm.faces.new(end if end is rows[0] else list(reversed(end)))
            face.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return Part(bm, mat).move(at, turn, scale)


def cylinder(r_top, r_bottom, height, mat, at, turn=(0, 0, 0), seg=20, bevel=0.0):
    half = height / 2
    b = min(bevel, half, r_top, r_bottom)
    if b > 0:
        profile = [(0, -half), (r_bottom - b, -half), (r_bottom, -half + b),
                   (r_top, half - b), (r_top - b, half), (0, half)]
    else:
        profile = [(0, -half), (r_bottom, -half), (r_top, half), (0, half)]
    return lathe(profile, mat, at=at, turn=turn, seg=seg)


def capsule(r, length, mat, at, turn=(0, 0, 0), scale=(1, 1, 1), seg=14, rings=4):
    half = length / 2
    profile = []
    for j in range(rings + 1):
        a = -math.pi / 2 + math.pi / 2 * j / rings
        profile.append((r * math.cos(a), -half + r * math.sin(a)))
    for j in range(rings + 1):
        a = math.pi / 2 * j / rings
        profile.append((r * math.cos(a), half + r * math.sin(a)))
    profile[0] = (0, profile[0][1])
    profile[-1] = (0, profile[-1][1])
    return lathe(profile, mat, at=at, turn=turn, scale=scale, seg=seg)


def box(size, mat, at, bevel=0.08, turn=(0, 0, 0), steps=3):
    """Hộp bo cạnh."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bm.transform(Matrix.Diagonal((*size, 1)))
    radius = min(bevel, *(side / 2.1 for side in size))
    if radius > 0:
        bmesh.ops.bevel(
            bm, geom=bm.edges[:], offset=radius, segments=steps, profile=0.5,
            affect="EDGES", clamp_overlap=True,
        )
    return Part(bm, mat).move(at, turn)


def torus(radius, tube, mat, at, turn=(0, 0, 0), arc=2 * math.pi, seg=20, sides=8):
    """Vành hoặc cung tròn nằm trong mặt phẳng XY, như TorusGeometry của three.js."""
    bm = bmesh.new()
    full = arc >= 2 * math.pi - 1e-6
    count = seg if full else seg + 1
    rows = []
    for i in range(count):
        u = arc * i / seg
        rows.append(
            [
                bm.verts.new(
                    (
                        (radius + tube * math.cos(2 * math.pi * j / sides)) * math.cos(u),
                        (radius + tube * math.cos(2 * math.pi * j / sides)) * math.sin(u),
                        tube * math.sin(2 * math.pi * j / sides),
                    )
                )
                for j in range(sides)
            ]
        )
    pairs = list(zip(rows, rows[1:]))
    if full:
        pairs.append((rows[-1], rows[0]))
    for a, b in pairs:
        for j in range(sides):
            k = (j + 1) % sides
            bm.faces.new((a[j], b[j], b[k], a[k]))
    if not full:
        bm.faces.new(rows[0])
        bm.faces.new(list(reversed(rows[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return Part(bm, mat).move(at, turn)


def extrude(outline, depth, mat, at=(0, 0, 0), bevel=0.0, turn=(0, 0, 0), steps=2):
    """Đùn một đường viền (x, y) theo trục Z, giữa dày là z = 0."""
    bm = bmesh.new()
    front = [bm.verts.new((x, y, depth / 2)) for x, y in outline]
    back = [bm.verts.new((x, y, -depth / 2)) for x, y in outline]
    count = len(outline)
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    for i in range(count):
        k = (i + 1) % count
        bm.faces.new((front[i], back[i], back[k], front[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel > 0:
        rim = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(
            bm, geom=rim, offset=bevel, segments=steps, profile=0.5,
            affect="EDGES", clamp_overlap=True,
        )
    return Part(bm, mat).move(at, turn)


def curve(points, steps=8):
    """Đường cong mượt (Catmull-Rom) qua các điểm (x, y)."""
    pts = [points[0], *points, points[-1]]
    out = []
    for p0, p1, p2, p3 in zip(pts, pts[1:], pts[2:], pts[3:]):
        for s in range(steps):
            t = s / steps
            out.append(
                tuple(
                    0.5
                    * (
                        2 * b
                        + (c - a) * t
                        + (2 * a - 5 * b + 4 * c - d) * t * t
                        + (3 * b - 3 * c + d - a) * t**3
                    )
                    for a, b, c, d in zip(p0, p1, p2, p3)
                )
            )
    out.append(points[-1])
    return out


def on(bone, *parts):
    """Gán các mảnh cho một xương."""
    for part in parts:
        part.bone = bone
    return parts


def face(mats, size, at):
    """Mặt cười: mắt, đốm sáng, miệng, má. `mats` = (mắt và miệng, đốm sáng, má)."""
    dark, glint, cheek = mats
    x0, y0, z0 = at

    def place(x, y, z):
        return (x0 + x * size, y0 + y * size, z0 + z * size)

    def round_(r, mat, x, y, z, flat=1.0, seg=12):
        return sphere(r * size, mat, place(x, y, z), scale=(1, 1, flat), seg=seg, rings=8)

    return [
        round_(0.085, dark, -0.2, 0.06, 0),
        round_(0.085, dark, 0.2, 0.06, 0),
        round_(0.03, glint, -0.175, 0.095, 0.07, seg=8),
        round_(0.03, glint, 0.225, 0.095, 0.07, seg=8),
        torus(0.13 * size, 0.032 * size, dark, place(0, -0.06, 0), turn=(0, 0, math.pi),
              arc=math.pi, seg=12, sides=8),
        round_(0.075, cheek, -0.34, -0.07, -0.02, flat=0.35),
        round_(0.075, cheek, 0.34, -0.07, -0.02, flat=0.35),
    ]


def loft(rows, mat, flip=False):
    """Mặt nối qua các hàng điểm (mỗi hàng cùng số điểm), dùng cho thân cong như vỏ thuyền."""
    bm = bmesh.new()
    verts = [[bm.verts.new(point) for point in row] for row in rows]
    for a, b in zip(verts, verts[1:]):
        for i in range(len(a) - 1):
            quad = (a[i], b[i], b[i + 1], a[i + 1])
            bm.faces.new(tuple(reversed(quad)) if flip else quad)
    return Part(bm, mat)


def mesh(name, parts, pivot=(0, 0, 0), parent=None):
    """Gộp các mảnh thành một vật; `pivot` là gốc tọa độ (trục quay) của vật."""
    data = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    whole = bmesh.new()
    mats = []
    groups = {}
    origin = Vector(pivot)
    for part in parts:
        if part.mat not in mats:
            mats.append(part.mat)
        slot = mats.index(part.mat)
        verts = {}
        for v in part.bm.verts:
            verts[v] = whole.verts.new(_blender(v.co - origin))
        whole.verts.index_update()
        for v in verts.values():
            if part.bone:
                groups.setdefault(part.bone, []).append(v)
        for face in part.bm.faces:
            new = whole.faces.new([verts[v] for v in face.verts])
            new.material_index = slot
            new.smooth = True
        part.bm.free()
    whole.verts.index_update()
    indices = {bone: [v.index for v in verts] for bone, verts in groups.items()}
    whole.to_mesh(data)
    whole.free()
    data.set_sharp_from_angle(angle=math.radians(40))
    for mat in mats:
        data.materials.append(mat)
    for bone, ids in indices.items():
        obj.vertex_groups.new(name=bone).add(ids, 1.0, "REPLACE")
    location = _blender(origin)
    if parent:
        obj.parent = parent
        location -= parent.matrix_world.translation
    obj.location = location
    bpy.context.view_layer.update()
    return obj


def empty(name, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def rig(name, bones):
    """Bộ xương. `bones` là {tên: (gốc, ngọn, tên xương cha hoặc None)}."""
    data = bpy.data.armatures.new(name)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    for bone_name, (head, tail, parent) in bones.items():
        bone = data.edit_bones.new(bone_name)
        bone.head = _blender(head)
        bone.tail = _blender(tail)
        if parent:
            bone.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    return obj


def skin(obj, armature):
    obj.parent = armature
    obj.modifiers.new("skin", "ARMATURE").object = armature
    return obj


def animate(armature, name, frames):
    """Một cử động tên `name`.

    `frames` là danh sách (khung, {xương: {"turn": (x, y, z), "move": (x, y, z)}}), góc và
    khoảng dời tính theo trục của three.js. Khung đầu nên trùng khung cuối để lặp được.
    """
    action = bpy.data.actions.new(name)
    armature.animation_data_create()
    armature.animation_data.action = action
    bones = sorted({bone for _, pose in frames for bone in pose})
    for frame, pose in frames:
        for bone_name in bones:
            bone = armature.pose.bones[bone_name]
            value = pose.get(bone_name, {})
            # Đổi phép xoay và dời từ trục thế giới sang trục riêng của xương.
            rest = bone.bone.matrix_local.to_3x3()
            to_blender = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
            turn = Euler(value.get("turn", (0, 0, 0)), "ZYX").to_matrix()
            local = rest.inverted() @ to_blender @ turn @ to_blender.inverted() @ rest
            bone.rotation_mode = "QUATERNION"
            bone.rotation_quaternion = local.to_quaternion()
            bone.location = rest.inverted() @ _blender(value.get("move", (0, 0, 0)))
            bone.keyframe_insert("rotation_quaternion", frame=frame)
            bone.keyframe_insert("location", frame=frame)
    track = armature.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, int(frames[0][0]), action)
    armature.animation_data.action = None
    for bone in armature.pose.bones:
        bone.rotation_quaternion = (1, 0, 0, 0)
        bone.location = (0, 0, 0)


def export():
    """Xuất GLB ra đường dẫn đứng sau `--` trên dòng lệnh."""
    path = sys.argv[sys.argv.index("--") + 1]
    bpy.context.scene.render.fps = 30
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_skins=True,
    )
