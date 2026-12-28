// Cảnh đua thuyền. Chỉ vẽ theo số chặng nhận từ rules.ts.
import {
  actor,
  COLORS,
  confetti,
  dress,
  type GameContext,
  label,
  loadModel,
  shapes,
} from "@piochio/game-kit";
import { type BufferAttribute, Color, type Object3D, PlaneGeometry } from "three";
import boatGlb from "../../../assets/build/boat.glb?inline";
import buoyGlb from "../../../assets/build/buoy.glb?inline";
import kidGlb from "../../../assets/build/kid.glb?inline";
import { SEA, SUN } from "./art/colors.ts";

const { ball, box, cloud, cylinder, group, material, mesh, place, tree } = shapes;

/** Vị trí xuất phát và độ dài một chặng của thuyền mình và thuyền bạn. */
const TRACK = {
  own: { start: -3.3, leg: 1.65, z: 1.5 },
  rival: { start: -3.1, leg: 1.3, z: -1.9 },
};

export async function buildBoatScene({ scene, reducedMotion, setView }: GameContext) {
  const [boatModel, buoyModel, kidModel] = await Promise.all([
    loadModel(boatGlb),
    loadModel(buoyGlb),
    loadModel(kidGlb),
  ]);
  scene.background = new Color(SEA.sky);
  setView({ position: [0, 4.9, 12.2], target: [0, 1.55, 0], fov: 34, minAspect: 1.55 });

  const water = new PlaneGeometry(60, 34, 70, 40);
  water.rotateX(-Math.PI / 2);
  const sea = mesh(water, SEA.water, 0, 0, -6);
  sea.material = material(SEA.water, 0.35);
  sea.material.flatShading = true;
  sea.castShadow = false;
  const points = water.getAttribute("position") as BufferAttribute;
  const flat = Float32Array.from(points.array);
  scene.add(sea);

  const crew = (paint: string, shirt: string, hidden: string) => {
    const hull = dress(boatModel.scene.clone(), { colors: { boat_paint: paint } });
    const kid = actor(kidModel, { colors: { kid_shirt: shirt }, hide: [hidden] });
    place(kid.object, [-0.72, 0.48, 0], 1.3, 0.45);
    const boat = group(hull, kid.object);
    scene.add(boat);
    return { boat, kid };
  };
  const own = crew(COLORS.red, COLORS.white, "kid_pigtails");
  const rival = crew(COLORS.yellow, COLORS.sky, "kid_scarf");

  const island = group(
    place(ball(2.2, SEA.sand), [0, -1.35, 0]),
    place(ball(1.5, COLORS.green), [0, -0.75, -0.2]),
    place(tree(), [-0.2, 0.6, 0]),
    place(tree(SEA.leaf), [0.9, 0.35, 0.2], 0.7),
  );
  island.children[0]?.scale.set(1, 0.7, 1);
  scene.add(place(island, [-5.2, 0, -6.5]));

  const word = label("ĐÍCH", { color: COLORS.white });
  word.rotation.y = -Math.PI / 2;
  word.position.set(-0.12, 2.65, 0.4);
  scene.add(
    place(
      group(
        place(cylinder(0.1, 0.1, 2.9, COLORS.white, 16), [0, 1.2, -1.4]),
        place(cylinder(0.1, 0.1, 2.9, COLORS.white, 16), [0, 1.2, 2.2]),
        place(box(0.16, 0.62, 3.9, COLORS.red, 0.05), [0, 2.65, 0.4]),
        word,
      ),
      [4.3, 0, 0],
    ),
  );

  const buoys: Object3D[] = [];
  for (let i = 0; i < 8; i++) {
    const colors: Record<string, string> = i % 2 ? {} : { buoy_red: COLORS.yellow };
    const buoy = place(
      dress(buoyModel.scene.clone(), { colors }),
      [-5 + i * 1.35, -0.12, 3.15],
      0.8,
    );
    buoys.push(buoy);
    scene.add(buoy);
  }
  scene.add(
    place(cloud(), [-3, 3.9, -11], 1.1),
    place(cloud(), [2.6, 4.3, -12], 1.3),
    place(cloud(), [7, 3.7, -11]),
  );
  const sun = place(ball(1, SUN.body), [-0.2, 4.6, -13.5]);
  sun.material = material(SUN.body);
  sun.material.emissive.set(SUN.glow);
  sun.material.emissiveIntensity = 0.35;
  scene.add(sun);
  const paper = confetti(6, 10);
  scene.add(paper.object);

  const at = { own: TRACK.own.start, rival: TRACK.rival.start };
  const target = { ...at };

  const draw = (dt: number, t: number) => {
    for (let i = 0; i < points.count; i++) {
      const x = flat[i * 3] as number;
      const z = flat[i * 3 + 2] as number;
      points.setY(i, Math.sin(x * 0.9 + t * 1.3) * 0.11 + Math.cos(z * 1.2 + t) * 0.1);
    }
    points.needsUpdate = true;
    water.computeVertexNormals();
    const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 3);
    at.own += (target.own - at.own) * ease;
    at.rival += (target.rival - at.rival) * ease;
    own.boat.position.set(at.own, -0.08 + Math.sin(t * 1.7) * 0.08, TRACK.own.z);
    own.boat.rotation.set(Math.sin(t * 1.2) * 0.05, 0.08, Math.sin(t * 1.5) * 0.045);
    rival.boat.position.set(at.rival, -0.08 + Math.sin(t * 1.7 + 2) * 0.08, TRACK.rival.z);
    rival.boat.rotation.set(Math.sin(t * 1.1 + 1) * 0.05, 0.08, Math.sin(t * 1.4 + 1) * 0.045);
    buoys.forEach((buoy, i) => {
      buoy.position.y = -0.12 + Math.sin(t * 1.6 + i) * 0.07;
    });
  };
  draw(0, 0);

  return {
    /** Số chặng mỗi thuyền đã đi. */
    setLegs(legs: { own: number; rival: number }) {
      target.own = TRACK.own.start + legs.own * TRACK.own.leg;
      target.rival = TRACK.rival.start + legs.rival * TRACK.rival.leg;
    },
    reset() {
      paper.stop();
    },
    cheer() {
      if (!reducedMotion) own.kid.cheer();
    },
    finish(allRight: boolean) {
      if (!allRight || reducedMotion) return;
      own.kid.cheer();
      paper.burst();
    },
    update(dt: number, t: number) {
      draw(dt, t);
      if (reducedMotion) return;
      own.kid.update(dt);
      rival.kid.update(dt);
      paper.update(dt);
    },
  };
}

export type BoatScene = Awaited<ReturnType<typeof buildBoatScene>>;
