"""GM-06: quả cam có cuống và lá."""

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset()
skin = toy.material("orange_skin", "orange", roughness=0.4)
leaf = toy.material("orange_leaf", "green")
stem = toy.material("orange_stem", "#6B4A22")

root = toy.empty("orange")
toy.mesh(
    "orange_body",
    [
        toy.sphere(0.72, skin, (0, 0.7, 0), scale=(1, 0.96, 1), seg=28, rings=18),
        toy.capsule(0.045, 0.14, stem, (0, 1.43, 0), seg=8, rings=3),
        toy.sphere(0.24, leaf, (0.24, 1.46, 0), scale=(1.2, 0.26, 0.62), turn=(0, 0, 0.3),
                   seg=14, rings=10),
    ],
    parent=root,
)
toy.export()
