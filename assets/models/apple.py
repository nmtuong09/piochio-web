"""Quả táo: model thử của dây chuyền (GA.2), dùng lại ở game Thẻ từ trái cây."""

import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1] / "lib"))
import toy  # noqa: E402

toy.reset()
red = toy.material("apple_red", "red", roughness=0.32)
green = toy.material("leaf_green", "green")
brown = toy.material("stem_brown", "wood_dark")

# Đường viền thân táo (bán kính, cao), đáy chạm mặt đất ở y = 0.
profile = [(0, 0.10), (0.35, 0.0), (0.78, 0.30), (0.98, 0.92), (0.86, 1.47),
           (0.45, 1.74), (0.12, 1.58), (0, 1.50)]
body = [(max(0.0, x), y) for x, y in toy.curve(profile, steps=4)]
body[0] = (0, 0.10)
body[-1] = (0, 1.50)
root = toy.empty("apple")
toy.mesh("apple_body", [toy.lathe(body, red, seg=28)], parent=root)
toy.mesh(
    "apple_stem",
    [toy.capsule(0.05, 0.32, brown, (0.02, 1.68, 0), turn=(0, 0, -0.18), seg=10, rings=3)],
    pivot=(0, 1.5, 0),
    parent=root,
)
toy.mesh(
    "apple_leaf",
    [toy.sphere(0.27, green, (0.31, 1.80, 0), scale=(1.2, 0.28, 0.62), turn=(0, 0, 0.4),
                seg=16, rings=8)],
    pivot=(0.02, 1.7, 0),
    parent=root,
)
toy.export()
