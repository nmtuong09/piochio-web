"""GM-06: quả dâu tây có hạt và đài lá."""

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset()
skin = toy.material("strawberry_skin", "red", roughness=0.4)
seed = toy.material("strawberry_seed", "#FFE08A")
leaf = toy.material("strawberry_leaf", "green")

root = toy.empty("strawberry")
outline = [(0.0, 0.0), (0.22, 0.08), (0.52, 0.42), (0.72, 0.86), (0.68, 1.17), (0.4, 1.34),
           (0.0, 1.3)]
profile = [(max(0, r), y) for r, y in toy.curve(outline, steps=4)]
parts = [toy.lathe(profile, skin, seg=24)]


def radius_at(y):
    for (r0, y0), (r1, y1) in zip(profile, profile[1:]):
        if y0 <= y <= y1:
            return r0 + (r1 - r0) * (y - y0) / (y1 - y0 or 1)
    return 0


for row, y in enumerate((0.35, 0.62, 0.9, 1.12)):
    count = 6 + row
    r = radius_at(y)
    for i in range(count):
        a = 2 * math.pi * (i + row * 0.5) / count
        parts.append(toy.sphere(0.04, seed, (math.sin(a) * r, y, math.cos(a) * r),
                                scale=(1, 1.4, 1), seg=6, rings=4))
for i in range(5):
    a = 2 * math.pi * i / 5
    parts.append(toy.sphere(0.24, leaf, (math.sin(a) * 0.26, 1.35, math.cos(a) * 0.26),
                            scale=(0.5, 0.22, 1.3), turn=(0, a, 0), seg=10, rings=8))
parts.append(toy.capsule(0.05, 0.14, leaf, (0, 1.48, 0), seg=8, rings=3))
toy.mesh("strawberry_body", parts, parent=root)
toy.export()
