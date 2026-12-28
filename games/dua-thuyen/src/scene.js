/* Chép từ apps/web/src/art/mau/canh3d.js, chỉ phần cảnh đua thuyền cần dùng. */
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const C = {
  n: "#1B2A4A",
  do: "#F24B4B",
  va: "#FFC42E",
  xl: "#28B67E",
  xd: "#1F74E0",
  tr: "#3FB4F5",
  ca: "#FF8B2C",
  ho: "#FF9EB0",
  da: "#F7C197",
  go: "#B9743A",
  tg: "#FFFFFF",
  ke: "#FFF1D0",
};
const it = matchMedia("(prefers-reduced-motion:reduce)").matches;
const mat = (c, o = {}) =>
  new T.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0, ...o });
const M = (g, c, x = 0, y = 0, z = 0, o) => {
  const m = new T.Mesh(g, c.isMaterial ? c : mat(c, o));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const hop = (w, h, d, c, x, y, z, r = 0.08) =>
  M(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), c, x, y, z);
const cau = (r, c, x, y, z) => M(new T.SphereGeometry(r, 36, 24), c, x, y, z);
const tru = (a, b, h, c, x, y, z, n = 36) => M(new T.CylinderGeometry(a, b, h, n), c, x, y, z);
const que = (r, l, c, x, y, z) => M(new T.CapsuleGeometry(r, l, 6, 16), c, x, y, z);
const nhom = (...a) => {
  const g = new T.Group();
  for (const m of a.flat()) if (m) g.add(m);
  return g;
};
const dat = (g, x, y, z, s = 1, ry = 0) => {
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  g.rotation.y = ry;
  return g;
};
function chu(t, o = {}) {
  const c = document.createElement("canvas"),
    k = c.getContext("2d"),
    f = `800 ${o.px || 120}px "Baloo 2","Be Vietnam Pro",sans-serif`;
  k.font = f;
  const w = Math.max(k.measureText(t).width + (o.le ?? 70), o.min || 0),
    h = (o.px || 120) * 1.45;
  c.width = w;
  c.height = h;
  if (o.nen) {
    k.fillStyle = o.nen;
    k.beginPath();
    k.roundRect(0, 0, w, h, h * 0.36);
    k.fill();
  }
  k.font = f;
  k.fillStyle = o.mau || C.n;
  k.textAlign = "center";
  k.textBaseline = "middle";
  k.fillText(t, w / 2, h * 0.56);
  const x = new T.CanvasTexture(c);
  x.colorSpace = T.SRGBColorSpace;
  x.anisotropy = 8;
  const m = new T.Mesh(
    new T.PlaneGeometry((w / h) * (o.cao || 0.5), o.cao || 0.5),
    new T.MeshBasicMaterial({ map: x, transparent: true, toneMapped: false }),
  );
  m.userData.chu = 1;
  return m;
}
const matCuoi = (s = 1, mau = C.n, z = 0) => {
  const g = nhom(
    cau(0.085, mau, -0.2, 0.06, 0),
    cau(0.085, mau, 0.2, 0.06, 0),
    cau(0.028, "#fff", -0.175, 0.095, 0.07),
    cau(0.028, "#fff", 0.225, 0.095, 0.07),
  );
  const c = M(new T.TorusGeometry(0.13, 0.032, 10, 24, Math.PI), mau, 0, -0.06, 0);
  c.rotation.z = Math.PI;
  g.add(c);
  [-0.34, 0.34].forEach((x) => {
    const m = cau(0.07, "#FF8088", x, -0.07, -0.02);
    m.scale.z = 0.35;
    g.add(m);
  });
  g.scale.setScalar(s);
  g.position.z = z;
  return g;
};
/* nguoi do choi */
function be(o = {}) {
  const g = new T.Group(),
    ao = o.ao || C.tr,
    q = o.quan || C.n,
    toc = o.toc || "#3A2418";
  [-0.17, 0.17].forEach((x) => {
    g.add(que(0.12, 0.26, q, x, 0.27, 0));
    const s = cau(0.15, o.giay || C.do, x, 0.09, 0.06);
    s.scale.set(1, 0.65, 1.35);
    g.add(s);
  });
  const th = M(new T.CylinderGeometry(0.24, 0.36, 0.72, 32), ao, 0, 0.82, 0);
  g.add(th, cau(0.24, ao, 0, 1.16, 0));
  if (o.khan) {
    const k = M(new T.TorusGeometry(0.2, 0.055, 10, 28), C.do, 0, 1.27, 0.02);
    k.rotation.x = 1.45;
    const v = M(new T.ConeGeometry(0.1, 0.3, 4), C.do, 0, 1.08, 0.27);
    v.rotation.x = Math.PI - 0.2;
    v.scale.z = 0.4;
    g.add(k, v);
  }
  const tay = (v) => {
    const p = new T.Group();
    p.position.set(v * 0.27, 1.14, 0);
    const a = que(0.092, 0.34, ao, 0, -0.22, 0),
      h = cau(0.11, C.da, 0, -0.48, 0);
    p.add(a, h);
    p.rotation.z = v * (o.gio ? 2.5 : 0.5);
    return p;
  };
  const t1 = tay(-1),
    t2 = tay(1);
  g.add(t1, t2);
  const d = new T.Group();
  d.position.y = 1.82;
  const m = cau(0.56, C.da, 0, 0, 0);
  m.scale.set(1, 0.96, 0.95);
  d.add(m, cau(0.1, C.da, -0.55, -0.04, 0), cau(0.1, C.da, 0.55, -0.04, 0));
  const to = M(
    new T.SphereGeometry(0.6, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
    toc,
    0,
    0.05,
    -0.04,
  );
  to.rotation.x = -0.34;
  d.add(to);
  const ma = cau(0.2, toc, -0.2, 0.43, 0.33);
  ma.scale.set(1.5, 0.62, 0.7);
  ma.rotation.z = 0.35;
  d.add(ma);
  const ma2 = cau(0.17, toc, 0.2, 0.44, 0.32);
  ma2.scale.set(1.4, 0.6, 0.7);
  ma2.rotation.z = -0.35;
  d.add(ma2);
  if (o.toc2) {
    [-1, 1].forEach((v) => {
      const b = cau(0.2, toc, v * 0.66, -0.02, -0.12);
      b.scale.set(0.75, 1.35, 0.75);
      b.rotation.z = v * 0.25;
      d.add(b, cau(0.08, C.do, v * 0.56, 0.18, -0.1));
    });
  }
  if (o.mu) {
    d.add(
      tru(0.44, 0.4, 0.3, "#fff", 0, 0.62, 0),
      dat(
        nhom(
          cau(0.28, "#fff", -0.2, 0, 0),
          cau(0.3, "#fff", 0.2, 0, 0.05),
          cau(0.28, "#fff", 0, 0.05, -0.2),
        ),
        0,
        0.85,
        0,
      ),
    );
  }
  const f = matCuoi(0.98);
  f.position.set(0, -0.05, 0.52);
  d.add(f);
  g.add(d);
  g.userData = { t1, t2, d };
  return g;
}
const may = (x, y, z, s = 1) =>
  dat(
    nhom(
      cau(0.5, "#fff", 0, 0, 0),
      cau(0.38, "#fff", 0.52, -0.08, 0),
      cau(0.36, "#fff", -0.5, -0.1, 0),
      cau(0.3, "#fff", 0.2, 0.22, 0.1),
    ),
    x,
    y,
    z,
    s,
  );
const cay = (x, z, s = 1, c = C.xl) =>
  dat(
    nhom(
      tru(0.12, 0.16, 0.7, C.go, 0, 0.35, 0),
      cau(0.55, c, 0, 1.05, 0),
      cau(0.38, c, 0.35, 0.85, 0.1),
      cau(0.36, c, -0.34, 0.88, 0.05),
    ),
    x,
    0,
    z,
    s,
  );
function thuyen(c, o) {
  const s = new T.Shape();
  s.moveTo(-1.25, 0.42);
  s.lineTo(1.5, 0.55);
  s.quadraticCurveTo(1.15, -0.25, 0.7, -0.3);
  s.lineTo(-0.85, -0.3);
  s.quadraticCurveTo(-1.2, -0.2, -1.25, 0.42);
  const h = M(
    new T.ExtrudeGeometry(s, {
      depth: 0.72,
      bevelEnabled: true,
      bevelSize: 0.12,
      bevelThickness: 0.16,
      bevelSegments: 5,
    }),
    C.go,
    0,
    0,
    -0.36,
  );
  const b = M(
    new T.ExtrudeGeometry(s, {
      depth: 0.74,
      bevelEnabled: true,
      bevelSize: 0.14,
      bevelThickness: 0.17,
      bevelSegments: 4,
    }),
    c,
    0,
    0.13,
    -0.37,
  );
  b.scale.set(1, 0.52, 1);
  b.position.y = 0.24;
  const v = new T.Shape();
  v.moveTo(0, 0);
  v.quadraticCurveTo(1.35, 0.35, 0.05, 2.15);
  v.lineTo(0, 0);
  const bu = M(
    new T.ExtrudeGeometry(v, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    }),
    c,
    0.3,
    0.95,
    -0.02,
  );
  bu.rotation.y = -0.18;
  const v2 = new T.Shape();
  v2.moveTo(0, 0);
  v2.quadraticCurveTo(-0.85, 0.25, -0.05, 1.55);
  const bu2 = M(
    new T.ExtrudeGeometry(v2, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    }),
    "#fff",
    0.16,
    0.95,
    -0.02,
  );
  const g = nhom(h, b, tru(0.055, 0.055, 2.7, "#8A5226", 0.23, 1.75, 0), bu, bu2);
  const n = be(o);
  g.add(dat(n, -0.72, 0.22, 0.05, 0.68, 0.5));
  return g;
}
const LUOI = {
  thuyen(s, k) {
    k.nen("#A9E2FF");
    k.cam([0, 4.9, 12.2], [0, 1.55, 0], 34);
    const g = new T.PlaneGeometry(60, 34, 70, 40);
    g.rotateX(-Math.PI / 2);
    const b = M(g, mat("#2FA3E6", { flatShading: true, roughness: 0.35 }), 0, 0, -6);
    b.castShadow = false;
    s.add(b);
    const p0 = g.attributes.position.array.slice();
    const a = thuyen(C.do, { ao: "#fff", khan: 1, gio: 1 }),
      c = thuyen(C.va, { ao: C.tr, toc2: 1, gio: 1 });
    s.add(a, c);
    const dao = nhom(
      M(new T.SphereGeometry(2.2, 30, 12, 0, 6.3, 0, 1.2), "#F5D58A", 0, -1.35, 0),
      M(new T.SphereGeometry(1.5, 30, 12, 0, 6.3, 0, 1.2), C.xl, 0, -0.55, -0.2),
    );
    dao.position.set(-5.2, 0, -6.5);
    dao.add(dat(cay(0, 0, 1), -0.2, 0.75, 0), dat(cay(0, 0, 0.7, "#5BC98F"), 0.8, 0.5, 0.2));
    s.add(dao);
    const dich = nhom(
      tru(0.1, 0.1, 2.9, "#fff", 0, 1.2, -1.4),
      tru(0.1, 0.1, 2.9, "#fff", 0, 1.2, 2.2),
      hop(0.16, 0.62, 3.9, C.do, 0, 2.65, 0.4, 0.05),
    );
    const t = chu("ĐÍCH", { mau: "#fff", cao: 0.5, le: 20 });
    t.rotation.y = -Math.PI / 2;
    t.position.set(-0.12, 2.65, 0.4);
    dich.add(t);
    dich.position.set(4.3, 0, 0);
    s.add(dich);
    for (let i = 0; i < 8; i++) {
      s.add(cau(0.17, i % 2 ? C.do : "#fff", -5 + i * 1.35, 0.1, 3.15));
    }
    s.add(may(-3, 3.9, -11, 1.1), may(2.6, 4.3, -12, 1.3), may(7, 3.7, -11, 1));
    const mt = cau(
      1,
      mat("#FFD23E", { emissive: "#FFB300", emissiveIntensity: 0.35 }),
      -0.2,
      4.6,
      -13.5,
    );
    s.add(mt);
    const x = { a: -3.6, c: -3.4, ta: -3.6, tc: -3.4 };
    k.dat = (o) => {
      x.ta = -3.6 + (o.d || 0) * 1.75;
      x.tc = -3.4 + (o.c || 0) * 1.35;
      if (k.tinh) {
        x.a = x.ta;
        x.c = x.tc;
      }
    };
    if (k.anh) k.dat({ d: 2.55, c: 0.35 });
    k.chay = (t) => {
      const p = g.attributes.position.array;
      for (let i = 0; i < p.length; i += 3)
        p[i + 1] =
          p0[i + 1] + Math.sin(p0[i] * 0.9 + t * 1.3) * 0.11 + Math.cos(p0[i + 2] * 1.2 + t) * 0.1;
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
      x.a += (x.ta - x.a) * 0.05;
      x.c += (x.tc - x.c) * 0.05;
      a.position.set(x.a, 0.12 + Math.sin(t * 1.7) * 0.08, 1.5);
      a.rotation.set(Math.sin(t * 1.2) * 0.05, 0.08, Math.sin(t * 1.5) * 0.045);
      c.position.set(x.c, 0.12 + Math.sin(t * 1.7 + 2) * 0.08, -1.9);
      c.rotation.set(Math.sin(t * 1.1 + 1) * 0.05, 0.08, Math.sin(t * 1.4 + 1) * 0.045);
    };
  },
};

/** Dựng cảnh vào `el`. Trả null khi máy không có WebGL. */
export function mo(el) {
  // Thử trước để máy không có WebGL2 khỏi bị three.js ghi lỗi ra console.
  if (!document.createElement("canvas").getContext("webgl2")) return null;
  let r;
  try {
    r = new T.WebGLRenderer({ antialias: true });
  } catch {
    return null;
  }
  const s = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 0.1, 80);
  r.outputColorSpace = T.SRGBColorSpace;
  r.toneMapping = T.NoToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const pm = new T.PMREMGenerator(r);
  s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  s.environmentIntensity = 0.42;
  s.add(new T.HemisphereLight("#ffffff", "#FFE3BD", 0.75));
  const nang = new T.DirectionalLight("#FFF6E4", 1.75);
  nang.position.set(-4.5, 9, 7);
  nang.castShadow = true;
  nang.shadow.mapSize.set(2048, 2048);
  Object.assign(nang.shadow.camera, { left: -9, right: 9, top: 9, bottom: -7, near: 1, far: 30 });
  nang.shadow.bias = -0.0006;
  nang.shadow.normalBias = 0.03;
  nang.shadow.radius = 5;
  s.add(nang);
  let goc = [
    [0, 3, 10],
    [0, 1, 0],
  ];
  const k = {
    anh: false,
    tinh: it,
    nen: (c) => (s.background = new T.Color(c)),
    cam: (p, n, f) => {
      goc = [p, n];
      cam.fov = f;
    },
    chay() {},
    dat() {},
    bam: null,
  };
  LUOI.thuyen(s, k);
  const cv = r.domElement;
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "display:block;width:100%;height:100%";
  el.prepend(cv);
  const co = () => {
    const w = el.clientWidth || 1,
      h = el.clientHeight || 1;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    const f = Math.max(1, 1.45 / cam.aspect),
      [p, n] = goc;
    cam.position.set(n[0] + (p[0] - n[0]) * f, n[1] + (p[1] - n[1]) * f, n[2] + (p[2] - n[2]) * f);
    cam.lookAt(...n);
    cam.updateProjectionMatrix();
  };
  co();
  const ro = new ResizeObserver(() => {
    co();
    r.render(s, cam);
  });
  ro.observe(el);
  let id = 0,
    thay = true,
    dung = false;
  const io = new IntersectionObserver((a) => (thay = a[0].isIntersecting));
  io.observe(el);
  const t0 = performance.now();
  const vong = () => {
    if (dung) return;
    if (thay) {
      k.chay(k.tinh ? 1.2 : (performance.now() - t0) / 1000);
      r.render(s, cam);
    }
    id = requestAnimationFrame(vong);
  };
  vong();
  k.tamDung = () => {
    dung = true;
    cancelAnimationFrame(id);
  };
  k.chayTiep = () => {
    if (!dung) return;
    dung = false;
    vong();
  };
  k.huy = () => {
    k.tamDung();
    ro.disconnect();
    io.disconnect();
    r.dispose();
    cv.remove();
  };
  k.canvas = cv;
  return k;
}
