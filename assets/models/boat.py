"""GM-01: thuyền buồm đồ chơi, dài khoảng 3 đơn vị, mũi quay về +X, đáy ở y = 0.

Game đổi màu thuyền và buồm qua vật liệu boat_paint. Cờ boat_flag xoay quanh cột.
"""

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset()
wood = toy.material("boat_wood", "wood")
paint = toy.material("boat_paint", "red")
white = toy.material("boat_white", "white")
mast = toy.material("boat_mast", "wood_dark")


def quad(a, control, b, steps=10):
    """Đường Bézier bậc hai, bỏ điểm đầu."""
    return [
        tuple((1 - t) ** 2 * p + 2 * (1 - t) * t * c + t**2 * q for p, c, q in zip(a, control, b))
        for t in (i / steps for i in range(1, steps + 1))
    ]


deck_mat = toy.material("boat_deck", "#F3C27A")

# Mặt cắt dọc thân: (x, nửa bề ngang, cao mạn, cao đáy). Đuôi vuông, mũi nhọn hơi vểnh.
STATIONS = [(-1.4, 0.42, 0.74, 0.22), (-1.1, 0.54, 0.69, 0.06), (-0.6, 0.62, 0.64, 0.0),
            (0.0, 0.64, 0.63, 0.0), (0.6, 0.57, 0.66, 0.01), (1.1, 0.38, 0.73, 0.1),
            (1.45, 0.18, 0.81, 0.27), (1.68, 0.02, 0.9, 0.55)]
STEPS = 8


def side(sign, start, end):
    """Một dải mạn từ góc `start` tới `end` (0 là mép trên, 1 là sống đáy)."""
    rows = []
    for x, half, top, bottom in STATIONS:
        row = []
        for k in range(STEPS + 1):
            a = (start + (end - start) * k / STEPS) * math.pi / 2
            row.append((x, top - (top - bottom) * math.sin(a), sign * half * math.cos(a) ** 0.55))
        rows.append(row)
    return rows


def cap(x, half, top, bottom, mat, flip):
    """Bịt đuôi thuyền."""
    rows = side(1, 0, 1)[0], side(-1, 0, 1)[0]
    return toy.loft(rows, mat, flip=flip)


hull = []
for sign in (1, -1):
    hull.append(toy.loft(side(sign, 0.42, 1), wood, flip=sign > 0))
    hull.append(toy.loft(side(sign, 0, 0.42), paint, flip=sign > 0))
    # Mép mạn màu trắng.
    for (x0, w0, t0, _), (x1, w1, t1, _) in zip(STATIONS, STATIONS[1:]):
        a, b = (x0, t0, sign * w0), (x1, t1, sign * w1)
        d = [q - p for p, q in zip(a, b)]
        length = math.sqrt(sum(v * v for v in d))
        turn = (0, math.atan2(-d[2], d[0]), math.atan2(d[1], math.hypot(d[0], d[2])) - math.pi / 2)
        hull.append(toy.capsule(0.055, length, white,
                                tuple((p + q) / 2 for p, q in zip(a, b)), turn=turn, seg=8,
                                rings=2))
tail = STATIONS[0]
hull.append(cap(*tail, wood, True))
hull.append(toy.capsule(0.055, tail[1] * 2, white, (tail[0], tail[2], 0),
                        turn=(math.pi / 2, 0, 0), seg=8, rings=2))
# Sàn thuyền nằm thấp hơn mép mạn.
hull.append(toy.loft([[(x, top - 0.16, -half * 0.94), (x, top - 0.16, half * 0.94)]
                      for x, half, top, _ in STATIONS], deck_mat))
# Phao cứu sinh treo bên mạn.
hull.append(toy.torus(0.19, 0.065, white, (-0.05, 0.32, 0.64), seg=20, sides=8))
hull += [toy.torus(0.19, 0.072, paint, (-0.05, 0.32, 0.64), turn=(0, 0, k * math.pi / 2), arc=0.5,
                   seg=4, sides=8) for k in range(4)]

root = toy.empty("boat")
toy.mesh("boat_hull", hull, parent=root)

# Cột buồm đứng trên sàn.
lift = 0.47
sail = [(0, 0),
        *quad((0, 0), (1.35, 0.35), (0.05, 2.15), 14)]
jib = [(0, 0), *quad((0, 0), (-0.85, 0.25), (-0.05, 1.55), 12)]
toy.mesh(
    "boat_sail",
    [
        toy.cylinder(0.055, 0.06, 2.75, mast, (0.23, lift + 1.73, 0), seg=10),
        toy.sphere(0.085, paint, (0.23, lift + 3.12, 0), seg=10, rings=8),
        toy.extrude(sail, 0.07, paint, (0.3, lift + 0.95, 0), bevel=0.028, turn=(0, -0.18, 0)),
        toy.extrude(list(reversed(jib)), 0.06, white, (0.16, lift + 0.95, 0), bevel=0.024),
    ],
    parent=root,
)
toy.mesh(
    "boat_flag",
    [toy.extrude([(0, 0.13), (0, -0.13), (-0.5, 0)], 0.04, white, (0.2, lift + 2.93, 0),
                 bevel=0.012)],
    pivot=(0.23, lift + 2.93, 0),
    parent=root,
)
toy.export()
