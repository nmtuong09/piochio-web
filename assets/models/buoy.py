"""GM-01: phao tiêu nổi trên mặt nước, cao khoảng 0,6 đơn vị, đáy ở y = 0."""

import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset()
red = toy.material("buoy_red", "red")
white = toy.material("buoy_white", "white")

root = toy.empty("buoy")


def band(points, mat):
    return toy.lathe(toy.curve(points, steps=4), mat, seg=24)


toy.mesh(
    "buoy_body",
    [
        band([(0, 0), (0.18, 0.02), (0.27, 0.13), (0.255, 0.24)], red),
        band([(0.255, 0.24), (0.2, 0.37), (0.1, 0.45)], white),
        band([(0.1, 0.45), (0.055, 0.5), (0, 0.51)], red),
        toy.sphere(0.075, red, (0, 0.56, 0), seg=12, rings=8),
    ],
    parent=root,
)
toy.export()
