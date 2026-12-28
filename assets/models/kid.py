"""AS-01: nhân vật trẻ em, cao khoảng 1,2m, có xương, cử động idle, happy, move.

Game đổi màu qua vật liệu kid_shirt, kid_hair, kid_accent; phụ kiện kid_scarf và
kid_pigtails là vật riêng để bật tắt.
"""

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset(scale=0.5)
skin = toy.material("kid_skin", "skin")
shirt = toy.material("kid_shirt", "sky")
hair = toy.material("kid_hair", "hair")
pants = toy.material("kid_pants", "navy")
accent = toy.material("kid_accent", "#F9646A")
white = toy.material("kid_white", "white")

bones = {
    "root": ((0, 0, 0), (0, 0.25, 0), None),
    "torso": ((0, 0.5, 0), (0, 1.2, 0), "root"),
    "head": ((0, 1.3, 0), (0, 2.3, 0), "torso"),
    "arm_l": ((0.27, 1.14, 0), (0.27, 0.64, 0), "torso"),
    "arm_r": ((-0.27, 1.14, 0), (-0.27, 0.64, 0), "torso"),
    "leg_l": ((0.17, 0.55, 0), (0.17, 0.1, 0), "root"),
    "leg_r": ((-0.17, 0.55, 0), (-0.17, 0.1, 0), "root"),
}

parts = []
for side, x in (("l", 0.17), ("r", -0.17)):
    parts += toy.on(
        f"leg_{side}",
        toy.capsule(0.12, 0.26, pants, (x, 0.27, 0)),
        toy.sphere(0.15, accent, (x, 0.098, 0.06), scale=(1, 0.65, 1.35), seg=16, rings=10),
    )
parts += toy.on(
    "torso",
    toy.cylinder(0.24, 0.36, 0.72, shirt, (0, 0.82, 0), seg=24, bevel=0.06),
    toy.sphere(0.24, shirt, (0, 1.16, 0), seg=20, rings=12),
)
for side, x in (("l", 0.27), ("r", -0.27)):
    lean = math.copysign(0.45, x)
    at = lambda d, x=x, lean=lean: (x + math.sin(lean) * d, 1.14 - math.cos(lean) * d, 0)
    parts += toy.on(
        f"arm_{side}",
        toy.capsule(0.092, 0.34, shirt, at(0.22), turn=(0, 0, lean), seg=12),
        toy.sphere(0.11, skin, at(0.48), seg=14, rings=10),
    )

# Đầu to thân ngắn.
top = 1.82
head = [
    toy.sphere(0.56, skin, (0, top, 0), scale=(1, 0.96, 0.95), seg=28, rings=20),
    toy.sphere(0.1, skin, (-0.55, top - 0.04, 0), seg=10, rings=8),
    toy.sphere(0.1, skin, (0.55, top - 0.04, 0), seg=10, rings=8),
    toy.sphere(0.6, hair, (0, top + 0.05, -0.04), turn=(-0.34, 0, 0), cap=math.pi / 2,
               seg=28, rings=10),
    toy.sphere(0.52, hair, (0, top - 0.04, -0.12), scale=(1.03, 0.94, 0.92), seg=24, rings=16),
    toy.sphere(0.2, hair, (-0.2, top + 0.43, 0.33), scale=(1.5, 0.62, 0.7), turn=(0, 0, 0.35),
               seg=14, rings=10),
    toy.sphere(0.17, hair, (0.2, top + 0.44, 0.32), scale=(1.4, 0.6, 0.7), turn=(0, 0, -0.35),
               seg=14, rings=10),
    *toy.face((pants, white, accent), 0.98, (0, top - 0.05, 0.52)),
]
parts += toy.on("head", *head)

pigtails = []
for v in (-1, 1):
    pigtails += [
        toy.sphere(0.2, hair, (v * 0.66, top - 0.02, -0.12), scale=(0.75, 1.35, 0.75),
                   turn=(0, 0, v * 0.25), seg=14, rings=10),
        toy.sphere(0.085, accent, (v * 0.56, top + 0.18, -0.1), seg=10, rings=8),
    ]
toy.on("head", *pigtails)

scarf = [
    toy.torus(0.2, 0.055, accent, (0, 1.29, 0.02), turn=(1.45, 0, 0), seg=20, sides=8),
    toy.extrude([(-0.11, 0.08), (0.11, 0.08), (0, -0.2)], 0.04, accent, (0, 1.12, 0.29),
                bevel=0.012, turn=(-0.2, 0, 0)),
]
toy.on("torso", *scarf)

armature = toy.rig("kid", bones)
for name, group in (("kid_body", parts), ("kid_pigtails", pigtails), ("kid_scarf", scarf)):
    toy.skin(toy.mesh(name, group), armature)


def arms(left, right):
    """Góc giơ tay: 0 là buông, số dương là đưa ra ngoài và lên."""
    return {"arm_l": {"turn": (0, 0, left)}, "arm_r": {"turn": (0, 0, -right)}}


still = {"root": {}, "torso": {}, "head": {}, "leg_l": {}, "leg_r": {}, **arms(0, 0)}
toy.animate(armature, "idle", [
    (1, still),
    (30, {**still, "torso": {"move": (0, 0.02, 0)}, "head": {"turn": (0, 0, 0.06)},
          **arms(0.1, 0.1)}),
    (60, still),
])
up = {**still, "root": {"move": (0, 0.32, 0)}, **arms(2.2, 2.2), "head": {"turn": (-0.12, 0, 0)}}
toy.animate(armature, "happy", [
    (1, still),
    (5, {**still, "root": {"move": (0, -0.04, 0)}}),
    (11, up),
    (19, {**still, **arms(2.0, 2.0)}),
    (25, up),
    (33, still),
])


def step(sign):
    return {
        **still,
        "leg_l": {"turn": (0.6 * sign, 0, 0)},
        "leg_r": {"turn": (-0.6 * sign, 0, 0)},
        "arm_l": {"turn": (-0.6 * sign, 0, 0)},
        "arm_r": {"turn": (0.6 * sign, 0, 0)},
    }


bob = {**still, "root": {"move": (0, 0.06, 0)}}
toy.animate(armature, "move", [(1, step(1)), (7, bob), (13, step(-1)), (19, bob), (25, step(1))])
toy.export()
