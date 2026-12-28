"""GM-06: chùm nho đỏ (bảng màu không dùng tím)."""

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset()
berry = toy.material("grape_berry", "#C2314E", roughness=0.35)
leaf = toy.material("grape_leaf", "green")
stem = toy.material("grape_stem", "#6B4A22")

root = toy.empty("grapes")
parts = []
# (cao, số quả hàng trước, lùi sau)
for y, count, z in [(1.15, 4, 0.0), (0.87, 3, 0.12), (0.59, 2, 0.06), (0.31, 1, 0.0),
                    (1.13, 3, -0.3), (0.85, 2, -0.24), (0.57, 1, -0.2)]:
    for i in range(count):
        parts.append(toy.sphere(0.21, berry, ((i - (count - 1) / 2) * 0.35, y, z), seg=11,
                                rings=8))
parts += [
    toy.capsule(0.045, 0.26, stem, (0.02, 1.45, -0.08), turn=(0, 0, -0.2), seg=8, rings=3),
    toy.sphere(0.3, leaf, (-0.3, 1.45, -0.05), scale=(1.2, 0.25, 0.75), turn=(0.3, 0, -0.35),
               seg=14, rings=10),
]
toy.mesh("grapes_body", parts, parent=root)
toy.export()
