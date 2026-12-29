// AS-03: cây, mây, bục tròn, cờ, sao, giấy màu, và các khối cơ bản viết thẳng bằng three.js.
import {
  type BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const COLORS = {
  navy: "#1B2A4A",
  red: "#F24B4B",
  yellow: "#FFC42E",
  green: "#28B67E",
  blue: "#1F74E0",
  sky: "#3FB4F5",
  orange: "#FF8B2C",
  pink: "#FF8088",
  wood: "#B9743A",
  white: "#FFFFFF",
};

export const material = (color: string, roughness = 0.55) =>
  new MeshStandardMaterial({ color, roughness });

export function mesh(
  geometry: BufferGeometry,
  color: string,
  x = 0,
  y = 0,
  z = 0,
): Mesh<BufferGeometry, MeshStandardMaterial> {
  const result = new Mesh(geometry, material(color));
  result.position.set(x, y, z);
  result.castShadow = result.receiveShadow = true;
  return result;
}

export const box = (w: number, h: number, d: number, color: string, radius = 0.08) =>
  mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(radius, w / 2.1, h / 2.1, d / 2.1)), color);
export const ball = (r: number, color: string) => mesh(new SphereGeometry(r, 28, 20), color);
export const cylinder = (top: number, bottom: number, height: number, color: string, sides = 36) =>
  mesh(new CylinderGeometry(top, bottom, height, sides), color);

/** Đặt vật vào chỗ: vị trí, cỡ, góc quay quanh trục đứng. */
export function place<T extends Object3D>(
  object: T,
  [x, y, z]: [number, number, number],
  scale = 1,
  turn = 0,
): T {
  object.position.set(x, y, z);
  object.scale.setScalar(scale);
  object.rotation.y = turn;
  return object;
}

export function group(...children: Object3D[]): Group {
  const result = new Group();
  if (children.length) result.add(...children);
  return result;
}

export function tree(leaf = COLORS.green): Group {
  return group(
    place(cylinder(0.12, 0.16, 0.7, COLORS.wood, 16), [0, 0.35, 0]),
    place(ball(0.55, leaf), [0, 1.05, 0]),
    place(ball(0.38, leaf), [0.35, 0.85, 0.1]),
    place(ball(0.36, leaf), [-0.34, 0.88, 0.05]),
  );
}

export function cloud(): Group {
  return group(
    ball(0.5, COLORS.white),
    place(ball(0.38, COLORS.white), [0.52, -0.08, 0]),
    place(ball(0.36, COLORS.white), [-0.5, -0.1, 0]),
    place(ball(0.3, COLORS.white), [0.2, 0.22, 0.1]),
  );
}

/** Bục tròn hai tầng, mặt trên ở y = 0. */
export function podium(radius: number, top = "#FFE08A", base = "#1F9A69"): Group {
  return group(
    place(cylinder(radius, radius * 1.04, 0.4, top, 60), [0, -0.2, 0]),
    place(cylinder(radius * 1.22, radius * 1.26, 0.3, base, 60), [0, -0.5, 0]),
  );
}

export function flag(color = COLORS.red): Group {
  return group(
    place(cylinder(0.045, 0.045, 1.7, COLORS.white, 12), [0, 0.85, 0]),
    place(box(0.75, 0.42, 0.05, color, 0.02), [0.4, 1.45, 0]),
  );
}

export function star(radius = 0.4, color = COLORS.yellow): Mesh {
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? radius * 0.48 : radius;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geometry = new ExtrudeGeometry(shape, {
    depth: radius * 0.25,
    bevelSize: radius * 0.08,
    bevelThickness: radius * 0.08,
    bevelSegments: 2,
  });
  geometry.center();
  return mesh(geometry, color);
}

/** Giấy màu rơi trong cảnh. `burst` thả lại từ đầu; `update` gọi mỗi khung hình. */
export function confetti(height = 6, width = 8, count = 80) {
  const pieces = new InstancedMesh(
    new PlaneGeometry(0.12, 0.2),
    new MeshBasicMaterial({ side: DoubleSide, toneMapped: false }),
    count,
  );
  const colors = [COLORS.red, COLORS.yellow, COLORS.green, COLORS.sky, COLORS.pink];
  const color = new Color();
  for (let i = 0; i < count; i++) pieces.setColorAt(i, color.set(colors[i % 5] as string));
  pieces.visible = false;
  pieces.frustumCulled = false;
  let age = 0;
  const at = new Vector3();
  const turn = new Quaternion();
  const axis = new Vector3(1, 1, 0.4).normalize();
  const one = new Vector3(1, 1, 1);
  const matrix = new Matrix4();
  return {
    object: pieces,
    burst() {
      age = 0;
      pieces.visible = true;
    },
    stop() {
      pieces.visible = false;
    },
    update(dt: number) {
      if (!pieces.visible) return;
      age += dt;
      for (let i = 0; i < count; i++) {
        // Số giả ngẫu nhiên cố định theo thứ tự mảnh để mỗi lần rơi giống nhau.
        const a = (i * 0.618) % 1;
        const b = (i * 0.414) % 1;
        at.set((a - 0.5) * width, height + b * 2 - age * (2.4 + a * 1.6), (b - 0.5) * 3);
        turn.setFromAxisAngle(axis, age * (4 + b * 6) + i);
        pieces.setMatrixAt(i, matrix.compose(at, turn, one));
      }
      pieces.instanceMatrix.needsUpdate = true;
      if (age > 3) pieces.visible = false;
    },
  };
}

/** Chữ vẽ lên mặt phẳng trong cảnh. Phông phải nạp xong trước. */
export function label(
  text: string,
  { color = COLORS.navy, background = "", height = 0.5 } = {},
): Mesh {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
  const size = 120;
  const font = `800 ${size}px "Baloo 2","Be Vietnam Pro",sans-serif`;
  pen.font = font;
  canvas.width = pen.measureText(text).width + 70;
  canvas.height = size * 1.45;
  if (background) {
    pen.fillStyle = background;
    pen.beginPath();
    pen.roundRect(0, 0, canvas.width, canvas.height, canvas.height * 0.36);
    pen.fill();
  }
  pen.font = font;
  pen.fillStyle = color;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(text, canvas.width / 2, canvas.height * 0.56);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new Mesh(
    new PlaneGeometry((canvas.width / canvas.height) * height, height),
    new MeshBasicMaterial({ map, transparent: true, toneMapped: false }),
  );
}

/** Mặt cười gắn lên mặt trước của một khối. */
export function face(scale = 1): Group {
  const at = (r: number, color: string, x: number, y: number, z: number, flat = 1) => {
    const part = place(ball(r, color), [x, y, z]);
    part.scale.z = flat;
    part.castShadow = false;
    return part;
  };
  const smile = mesh(new TorusGeometry(0.13, 0.032, 10, 24, Math.PI), COLORS.navy, 0, -0.06, 0);
  smile.rotation.z = Math.PI;
  const result = group(
    at(0.085, COLORS.navy, -0.2, 0.06, 0),
    at(0.085, COLORS.navy, 0.2, 0.06, 0),
    at(0.028, COLORS.white, -0.175, 0.095, 0.07),
    at(0.028, COLORS.white, 0.225, 0.095, 0.07),
    smile,
    at(0.07, COLORS.pink, -0.34, -0.07, -0.02, 0.35),
    at(0.07, COLORS.pink, 0.34, -0.07, -0.02, 0.35),
  );
  result.scale.setScalar(scale);
  return result;
}

/** Mũi tên lực có chữ. `set` đặt gốc, hướng (độ dài = độ lớn đã nhân tỉ lệ) và chữ đi kèm. */
export function arrow(color: string) {
  const shaft = mesh(new CylinderGeometry(0.07, 0.07, 1, 12), color);
  const head = mesh(new ConeGeometry(0.18, 0.34, 16), color);
  shaft.castShadow = head.castShadow = false;
  const stem = group(shaft, head);
  const object = group(stem);
  let tag: Mesh | null = null;
  let written = "";
  const up = new Vector3(0, 1, 0);
  const free = () => {
    if (!tag) return;
    tag.geometry.dispose();
    const old = tag.material as MeshBasicMaterial;
    old.map?.dispose();
    old.dispose();
    tag.removeFromParent();
    tag = null;
  };
  return {
    object,
    set(
      from: [number, number, number],
      vector: [number, number, number],
      text: string,
      /** Chỗ đặt chữ so với ngọn mũi tên. */
      shift: [number, number, number] = [0, 0.3, 0],
    ) {
      const direction = new Vector3(...vector);
      const length = direction.length();
      object.visible = length > 0.001;
      if (!object.visible) return;
      object.position.set(...from);
      const tip = Math.min(0.34, length);
      stem.quaternion.setFromUnitVectors(up, direction.clone().normalize());
      shaft.scale.y = Math.max(0.001, length - tip);
      shaft.position.y = (length - tip) / 2;
      head.scale.y = tip / 0.34;
      head.position.y = length - tip / 2;
      if (text !== written) {
        free();
        written = text;
      }
      // Không có chữ thì không dựng nhãn, kẻo hiện một đốm trắng.
      if (!text) return;
      if (!tag) {
        tag = label(text, { background: COLORS.white, height: 0.42 });
        object.add(tag);
      }
      tag.position.copy(direction).add(new Vector3(...shift));
      // Chữ luôn nổi trước vật.
      tag.position.z += 0.6;
    },
  };
}
