"""GM-06: nải ba quả chuối, đáy ở y = 0."""

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset()
peel = toy.material("banana_peel", "#FFD43B")
stem = toy.material("banana_stem", "#6B4A22")
tip = toy.material("banana_tip", "#8DA63A")


def point(t, a, b, c):
    return tuple((1 - t) ** 2 * p + 2 * (1 - t) * t * q + t**2 * r for p, q, r in zip(a, b, c))


def finger(dz, tilt):
    """Một quả cong: nối các vòng tròn dọc đường Bézier."""
    a, b, c = (-0.82, 0.86, dz), (-0.05, -0.28, dz * 1.5), (0.86, 0.66, dz)
    rows = []
    steps, sides = 16, 10
    for j in range(steps + 1):
        u = j / steps
        x, y, z = point(u, a, b, c)
        x2, y2, _ = point(min(1, u + 0.01), a, b, c)
        x1, y1, _ = point(max(0, u - 0.01), a, b, c)
        angle = math.atan2(y2 - y1, x2 - x1)
        r = 0.19 * math.sin(math.pi * (u * 0.86 + 0.07)) ** 0.42
        rows.append(
            [
                (
                    x - math.sin(angle) * r * math.cos(2 * math.pi * i / sides),
                    y + math.cos(angle) * r * math.cos(2 * math.pi * i / sides) + tilt,
                    z + r * math.sin(2 * math.pi * i / sides),
                )
                for i in range(sides + 1)
            ]
        )
    return [
        toy.loft(rows, peel, flip=True),
        toy.sphere(0.085, stem, (c[0] + 0.02, c[1] + tilt + 0.02, dz), seg=10, rings=8),
        toy.sphere(0.09, tip, (a[0] - 0.02, a[1] + tilt + 0.02, dz), seg=10, rings=8),
    ]


root = toy.empty("banana")
toy.mesh("banana_body", [*finger(0, 0), *finger(0.3, 0.06), *finger(-0.3, 0.06)], parent=root)
toy.export()
