"""GM-05: cá đồ chơi, đầu quay về -X, gốc ở giữa thân. Game đổi màu qua fish_body."""

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset()
body = toy.material("fish_body", "yellow")
white = toy.material("fish_white", "white")
dark = toy.material("fish_dark", "navy")

root = toy.empty("fish")
parts = [
    toy.sphere(0.72, body, (0, 0, 0), scale=(1.28, 0.95, 0.72), seg=24, rings=16),
    # Vây lưng và vây bụng.
    toy.extrude([(-0.28, 0), (0.34, 0), (0.3, 0.42)], 0.1, body, (0.02, 0.6, 0), bevel=0.04),
    toy.sphere(0.22, white, (0.02, -0.12, 0.5), scale=(1.3, 0.6, 0.35), turn=(0, 0, -0.4),
               seg=14, rings=10),
    toy.sphere(0.22, white, (0.02, -0.12, -0.5), scale=(1.3, 0.6, 0.35), turn=(0, 0, -0.4),
               seg=14, rings=10),
]
for side in (1, -1):
    parts += [
        toy.sphere(0.17, white, (-0.5, 0.18, side * 0.42), seg=14, rings=10),
        toy.sphere(0.09, dark, (-0.55, 0.19, side * 0.56), seg=10, rings=8),
        toy.sphere(0.03, white, (-0.53, 0.23, side * 0.64), seg=8, rings=6),
        # Miệng cười hai bên, vì cá quay đầu thì lộ mặt kia.
        toy.torus(0.13, 0.032, dark, (-0.7, -0.14, side * 0.34), turn=(0, -side * 0.75, math.pi),
                  arc=math.pi, seg=10, sides=6),
    ]
toy.mesh("fish_body_part", parts, parent=root)
tail = toy.extrude([(0, 0.08), (0.62, 0.46), (0.5, 0), (0.62, -0.46), (0, -0.08)], 0.14, body,
                   (0.82, 0, 0), bevel=0.055)
toy.mesh("fish_tail", [tail], pivot=(0.84, 0, 0), parent=root)
toy.export()
