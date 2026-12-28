"""GM-06: quả chanh vàng, hai đầu nhọn."""

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset()
skin = toy.material("lemon_skin", "#F7E04B", roughness=0.4)
leaf = toy.material("lemon_leaf", "green")

root = toy.empty("lemon")
profile = toy.curve([(0.0, -0.88), (0.12, -0.8), (0.42, -0.62), (0.6, -0.2), (0.6, 0.2),
                     (0.42, 0.62), (0.12, 0.8), (0.0, 0.88)], steps=4)
toy.mesh(
    "lemon_body",
    [
        toy.lathe([(max(0, r), y) for r, y in profile], skin, at=(0, 0.6, 0),
                  turn=(0, 0, math.pi / 2), seg=24),
        toy.sphere(0.25, leaf, (0.5, 1.2, 0), scale=(1.2, 0.26, 0.62), turn=(0, 0, 0.45),
                   seg=14, rings=10),
    ],
    parent=root,
)
toy.export()
