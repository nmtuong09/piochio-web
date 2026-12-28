"""AS-02: Bạn Vở, quyển vở biết đi, cao khoảng 1m. Cử động idle, happy, move."""

import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset(scale=0.55)
cover = toy.material("notebook_cover", "blue")
spine = toy.material("notebook_spine", "yellow")
paper = toy.material("notebook_paper", "white")
dark = toy.material("notebook_dark", "navy")
shoe = toy.material("notebook_shoe", "red")
cheek = toy.material("notebook_cheek", "pink")

bones = {
    "root": ((0, 0, 0), (0, 0.3, 0), None),
    "body": ((0, 0.38, 0), (0, 1.8, 0), "root"),
    "arm_l": ((0.55, 1.2, 0), (0.95, 1.2, 0), "body"),
    "arm_r": ((-0.55, 1.2, 0), (-0.95, 1.2, 0), "body"),
    "leg_l": ((0.24, 0.45, 0), (0.24, 0.08, 0), "root"),
    "leg_r": ((-0.24, 0.45, 0), (-0.24, 0.08, 0), "root"),
}

parts = list(toy.on(
    "body",
    toy.box((1.1, 1.45, 0.36), cover, (0, 1.1, 0), bevel=0.13),
    toy.box((0.13, 1.47, 0.38), spine, (-0.36, 1.1, 0), bevel=0.03, steps=2),
    toy.box((0.7, 0.86, 0.06), paper, (0.1, 1.2, 0.18), bevel=0.03, steps=2),
    *toy.face((dark, paper, cheek), 0.72, (0.1, 1.2, 0.23)),
))
for side, v in (("l", 1), ("r", -1)):
    parts += toy.on(
        f"arm_{side}",
        toy.capsule(0.06, 0.34, dark, (v * 0.68, 1.09, 0), turn=(0, 0, v * 0.75), seg=10),
        toy.sphere(0.095, paper, (v * 0.83, 0.93, 0), seg=12, rings=8),
    )
    parts += toy.on(
        f"leg_{side}",
        toy.capsule(0.06, 0.2, dark, (v * 0.24, 0.24, 0), seg=10),
        toy.sphere(0.15, shoe, (v * 0.24, 0.09, 0.07), scale=(1, 0.6, 1.4), seg=16, rings=10),
    )

armature = toy.rig("notebook", bones)
toy.skin(toy.mesh("notebook_body", parts), armature)


def arms(left, right):
    return {"arm_l": {"turn": (0, 0, left)}, "arm_r": {"turn": (0, 0, -right)}}


still = {"root": {}, "body": {}, "leg_l": {}, "leg_r": {}, **arms(0, 0)}
toy.animate(armature, "idle", [
    (1, still),
    (30, {**still, "body": {"move": (0, 0.03, 0), "turn": (0, 0, 0.04)}, **arms(0.15, 0.15)}),
    (60, still),
])
up = {**still, "root": {"move": (0, 0.35, 0)}, **arms(1.7, 1.7)}
toy.animate(armature, "happy", [
    (1, still),
    (5, {**still, "root": {"move": (0, -0.04, 0)}}),
    (11, up),
    (19, {**still, **arms(1.5, 1.5)}),
    (25, up),
    (33, still),
])


def step(sign):
    return {
        **still,
        "body": {"turn": (0, 0, 0.07 * sign)},
        "leg_l": {"turn": (0.55 * sign, 0, 0)},
        "leg_r": {"turn": (-0.55 * sign, 0, 0)},
        **arms(0.35 * sign, -0.35 * sign),
    }


bob = {**still, "root": {"move": (0, 0.07, 0)}}
toy.animate(armature, "move", [(1, step(1)), (7, bob), (13, step(-1)), (19, bob), (25, step(1))])
toy.export()
