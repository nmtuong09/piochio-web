// Nhân vật có cử động: nhân bản, đổi màu theo tên vật liệu, chạy idle và happy.
import { AnimationMixer, LoopOnce, Mesh, type MeshStandardMaterial, type Object3D } from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

export interface Actor {
  object: Object3D;
  /** Chạy một lần cử động `happy` rồi trở lại `idle`. */
  cheer(): void;
  update(dt: number): void;
}

export interface Look {
  /** Màu thay cho vật liệu cùng tên, ví dụ { kid_shirt: "white" }. */
  colors?: Record<string, string>;
  /** Tên các vật cần giấu, ví dụ phụ kiện không dùng. */
  hide?: string[];
}

/** Đổi màu và giấu vật trên một bản sao của model. */
export function dress(object: Object3D, { colors = {}, hide = [] }: Look): Object3D {
  const changed = new Map<string, MeshStandardMaterial>();
  object.traverse((child) => {
    if (hide.includes(child.name)) child.visible = false;
    if (!(child instanceof Mesh)) return;
    const material = child.material as MeshStandardMaterial;
    const color = colors[material.name];
    if (!color) return;
    let copy = changed.get(material.name);
    if (!copy) {
      copy = material.clone();
      copy.color.set(color);
      changed.set(material.name, copy);
    }
    child.material = copy;
  });
  return object;
}

export function actor(model: GLTF, look: Look = {}): Actor {
  const object = dress(clone(model.scene), look);
  const mixer = new AnimationMixer(object);
  const clip = (name: string) => {
    const found = model.animations.find((item) => item.name === name);
    return found ? mixer.clipAction(found) : null;
  };
  const idle = clip("idle");
  const happy = clip("happy");
  idle?.play();
  happy?.setLoop(LoopOnce, 1);
  mixer.addEventListener("finished", () => {
    happy?.stop();
    idle?.reset().play();
  });
  // Đứng đúng dáng ngay cả khi không chạy vòng vẽ (giảm chuyển động).
  mixer.update(0);
  return {
    object,
    cheer() {
      if (!happy) return;
      idle?.stop();
      happy.reset().play();
    },
    update: (dt) => mixer.update(dt),
  };
}
