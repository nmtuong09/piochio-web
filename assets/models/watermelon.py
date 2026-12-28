"""GM-06: một miếng dưa hấu bổ đôi vòng cung, đáy ở y = 0."""

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset()
rind = toy.material("melon_rind", "#1F9A69")
pith = toy.material("melon_pith", "#D8F5C8")
flesh = toy.material("melon_flesh", "red")
seed = toy.material("melon_seed", "navy")


def half_disc(radius, steps=20):
    """Nửa hình tròn, cung quay xuống."""
    return [(radius * math.cos(math.pi + math.pi * i / steps),
             radius * math.sin(math.pi + math.pi * i / steps)) for i in range(steps + 1)]


root = toy.empty("watermelon")
top = 1.05
parts = [
    toy.extrude(half_disc(1.05), 0.44, rind, (0, top, 0), bevel=0.05),
    toy.extrude(half_disc(0.93), 0.46, pith, (0, top, 0), bevel=0.02),
    toy.extrude(half_disc(0.82), 0.5, flesh, (0, top, 0), bevel=0.03),
]
for x, y in [(-0.45, -0.18), (-0.18, -0.48), (0.2, -0.45), (0.46, -0.2), (0.0, -0.2)]:
    for z in (0.26, -0.26):
        parts.append(toy.sphere(0.06, seed, (x, top + y, z), scale=(0.8, 1.3, 0.5), seg=8,
                                rings=6))
toy.mesh("watermelon_body", parts, parent=root)
toy.export()
