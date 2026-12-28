// Renderer, ánh sáng, co theo khung, vòng vẽ và chạm vào vật.
import {
  DirectionalLight,
  HemisphereLight,
  NoToneMapping,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  type Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { LIGHT } from "./art/light.ts";

export interface View {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  /** Khung hẹp hơn tỉ lệ này thì máy quay lùi ra. */
  minAspect?: number;
}

export interface Stage {
  setView(view: View): void;
  pickable(objects: Object3D[]): void;
  pause(): void;
  resume(): void;
  destroy(): void;
}

export interface StageOptions {
  host: HTMLElement;
  scene: Scene;
  frame(dt: number, t: number): void;
  pick(index: number): void;
  lost(): void;
}

/** Trả null khi máy không có WebGL. */
export function createStage({ host, scene, frame, pick, lost }: StageOptions): Stage | null {
  // Thử trước để máy không có WebGL2 khỏi bị three.js ghi lỗi ra console.
  if (!document.createElement("canvas").getContext("webgl2")) return null;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true });
  } catch {
    return null;
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  let ratio = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);

  const generator = new PMREMGenerator(renderer);
  const environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.42;
  const sun = new DirectionalLight(LIGHT.sun, 1.75);
  sun.position.set(-4.5, 9, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -7, near: 1, far: 30 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(new HemisphereLight(LIGHT.sky, LIGHT.ground, 0.75), sun);

  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  host.prepend(canvas);

  const camera = new PerspectiveCamera(34, 1, 0.1, 80);
  let view: View = { position: [0, 3, 10], target: [0, 1, 0], fov: 34 };
  const fit = () => {
    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = view.fov;
    const back = Math.max(1, (view.minAspect ?? 1.45) / camera.aspect);
    const target = new Vector3(...view.target);
    camera.position
      .set(...view.position)
      .sub(target)
      .multiplyScalar(back)
      .add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  };
  fit();
  const resized = new ResizeObserver(() => {
    fit();
    renderer.render(scene, camera);
  });
  resized.observe(host);
  let visible = true;
  const seen = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
  });
  seen.observe(host);

  let id = 0;
  let paused = false;
  let started = performance.now();
  let last = started;
  // Đo tốc độ từng 2 giây; dưới 30 hình mỗi giây thì hạ độ phân giải và tắt bóng.
  let measured = 0;
  let frames = 0;
  const govern = (elapsed: number) => {
    // Khoảng nghỉ dài là do trang bị che, không tính.
    if (elapsed > 500) return;
    measured += elapsed;
    frames++;
    if (measured < 2000) return;
    if ((frames * 1000) / measured < 30) {
      ratio = Math.max(0.75, ratio > 1 ? 1 : 0.75);
      renderer.setPixelRatio(ratio);
      sun.castShadow = false;
      fit();
    }
    measured = 0;
    frames = 0;
  };
  const loop = () => {
    if (paused) return;
    const now = performance.now();
    const elapsed = now - last;
    last = now;
    if (visible) {
      govern(elapsed);
      frame(Math.min(elapsed / 1000, 0.1), (now - started) / 1000);
      renderer.render(scene, camera);
    }
    id = requestAnimationFrame(loop);
  };

  let targets: Object3D[] = [];
  const ray = new Raycaster();
  const pointer = new Vector2();
  /** Số `userData.pick` của vật dưới con trỏ. */
  const hit = (event: MouseEvent): number | null => {
    if (!targets.length) return null;
    const box = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      -((event.clientY - box.top) / box.height) * 2 + 1,
    );
    ray.setFromCamera(pointer, camera);
    let found: Object3D | null = ray.intersectObjects(targets, true)[0]?.object ?? null;
    while (found && found.userData.pick === undefined) found = found.parent;
    return found ? (found.userData.pick as number) : null;
  };
  canvas.addEventListener("click", (event) => {
    const index = hit(event);
    if (index !== null) pick(index);
  });
  canvas.addEventListener("pointermove", (event) => {
    canvas.style.cursor = hit(event) === null ? "" : "pointer";
  });

  const stage: Stage = {
    setView(next) {
      view = next;
      fit();
    },
    pickable(objects) {
      targets = objects;
    },
    pause() {
      paused = true;
      cancelAnimationFrame(id);
    },
    resume() {
      if (!paused) return;
      paused = false;
      last = performance.now();
      loop();
    },
    destroy() {
      stage.pause();
      resized.disconnect();
      seen.disconnect();
      environment.dispose();
      generator.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
  canvas.addEventListener("webglcontextlost", lost);
  started = performance.now();
  last = started;
  loop();
  return stage;
}
