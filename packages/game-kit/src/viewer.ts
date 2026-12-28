// Trang xem một model để chụp ảnh kiểm (shots.mjs). Không nằm trong game.
import {
  AnimationMixer,
  Box3,
  CircleGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  Scene,
  Vector3,
} from "three";
import { VIEWER } from "./art/light.ts";
import { loadModel } from "./models.ts";
import { createStage } from "./stage.ts";

declare const __MODEL__: string;

interface Viewer {
  /** Chụp từ góc `angle` (độ, 0 là trước mặt); `clip` và `at` (giây) chọn khung cử động. */
  show(angle: number, lift: number, clip?: string, at?: number): void;
  clips: string[];
  calls: number;
}

async function start() {
  const host = document.body;
  const scene = new Scene();
  scene.background = new Color(VIEWER.background);
  const model = await loadModel(__MODEL__);
  scene.add(model.scene);
  const box = new Box3().setFromObject(model.scene);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const span = Math.max(size.x, size.y, size.z);
  const floor = new Mesh(
    new CircleGeometry(span * 0.9, 48),
    new MeshStandardMaterial({ color: VIEWER.floor }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = box.min.y - 0.001;
  floor.receiveShadow = true;
  scene.add(floor);
  const mixer = new AnimationMixer(model.scene);
  const stage = createStage({ host, scene, frame() {}, pick() {}, lost() {} });
  if (!stage) throw new Error("Máy chụp không có WebGL.");
  const viewer: Viewer = {
    clips: model.animations.map((clip) => clip.name),
    calls: 0,
    show(angle, lift, clip, at = 0) {
      mixer.stopAllAction();
      const found = model.animations.find((item) => item.name === clip);
      if (found) {
        mixer.clipAction(found).play();
        mixer.setTime(at);
      }
      const distance = span * 2.6;
      const turn = (angle * Math.PI) / 180;
      stage.setView({
        position: [
          center.x + Math.sin(turn) * distance,
          center.y + distance * lift,
          center.z + Math.cos(turn) * distance,
        ],
        target: [center.x, center.y, center.z],
        fov: 30,
        minAspect: 1,
      });
    },
  };
  viewer.show(0, 0.25);
  Object.assign(window, { viewer });
}

void start();
