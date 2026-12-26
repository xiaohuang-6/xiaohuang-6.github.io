// Render directly into the active canvases. No GPU-to-CPU copy in the animation loop.
import * as T from "./assets/three.module.js";
import { threeBody } from "./orbit-physics.js";
const tau = 2 * Math.PI;
const V = (...xyz) => new T.Vector3(...xyz);
const vec = (p) => (p.isVector3 ? p : V(...p));
const color = {
  teal: 0x43e2cb,
  blue: 0x5e9dff,
  ice: 0x97efff,
  gold: 0xffab42,
  white: 0xeafaff,
  violet: 0xb898ff,
};
const sphere = new T.SphereGeometry(1, 16, 12),
  cylinder = new T.CylinderGeometry(1, 1, 1, 9);
const surface = new T.MeshPhongMaterial({ color: 0xffffff, shininess: 58, specular: 0x779bca });
const glowCanvas = document.createElement("canvas");
glowCanvas.width = glowCanvas.height = 96;
const gc = glowCanvas.getContext("2d"),
  gradient = gc.createRadialGradient(48, 48, 0, 48, 48, 48);
for (const [s, a] of [
  [0, 0.96],
  [0.22, 0.55],
  [0.55, 0.12],
  [1, 0],
])
  gradient.addColorStop(s, "rgba(255,255,255," + a + ")");
gc.fillStyle = gradient;
gc.fillRect(0, 0, 96, 96);
const halo = new T.CanvasTexture(glowCanvas);
function glow(root, p, r, c, alpha = 0.55) {
  const disc = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color: c,
      transparent: true,
      opacity: alpha,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  disc.scale.set(r, r, 1);
  disc.position.copy(vec(p));
  root.add(disc);
  return disc;
}
function orb(root, p, r, c, brightness = 0.15) {
  const ball = new T.Mesh(
    sphere,
    new T.MeshPhongMaterial({
      color: c,
      emissive: c,
      emissiveIntensity: brightness,
      shininess: 68,
      specular: 0xffffff,
    }),
  );
  ball.scale.setScalar(r);
  ball.position.copy(vec(p));
  root.add(ball);
  return ball;
}
function path(root, pts, r, col, alpha = 1, closed = false) {
  const line = new T.CatmullRomCurve3(pts.map(vec), closed);
  const geo = new T.TubeGeometry(line, Math.max(32, pts.length * 2), r, 7, closed);
  const obj = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ color: col, transparent: alpha < 1, opacity: alpha, depthWrite: alpha === 1 }),
  );
  root.add(obj);
  return obj;
}
function segments(root, pairs, col, alpha = 1) {
  const geometry = new T.BufferGeometry().setFromPoints(pairs.flat().map(vec));
  const obj = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({ color: col, opacity: alpha, transparent: alpha < 1, depthWrite: alpha === 1 }),
  );
  root.add(obj);
  return obj;
}
// Use smaller meshes for sub-pixel orbital trails and the solvent shell.
const trailSphere = new T.SphereGeometry(1, 6, 4);
const waterSphere = new T.SphereGeometry(1, 10, 8);
// Batch many spheres or cylinders into a single draw call.
function batch(root, atoms, bonds = []) {
  const group = new T.Group();
  root.add(group);
  const m = new T.Matrix4(),
    q = new T.Quaternion();
  for (const [geometry, list] of [
    [sphere, atoms],
    [cylinder, bonds],
  ]) {
    if (!list.length) continue;
    const mesh =
      geometry === sphere && list.every(([, radius]) => radius < 0.1)
        ? trailSphere
        : geometry === sphere && list.every(([, radius]) => radius < 0.18)
          ? waterSphere
          : geometry;
    const obj = new T.InstancedMesh(mesh, surface, list.length);
    list.forEach((entry, i) => {
      if (geometry === sphere) {
        const [position, radius, shade] = entry;
        m.makeScale(radius, radius, radius).setPosition(vec(position));
        obj.setColorAt(i, new T.Color(shade));
      } else {
        const [a, b, radius, shade] = entry;
        const dir = vec(b).clone().sub(vec(a)),
          length = dir.length();
        q.setFromUnitVectors(V(0, 1, 0), dir.normalize());
        m.compose(vec(a).clone().lerp(vec(b), 0.5), q, V(radius, length, radius));
        obj.setColorAt(i, new T.Color(shade));
      }
      obj.setMatrixAt(i, m);
    });
    group.add(obj);
  }
  return group;
}
function frame(width) {
  const scene = new T.Scene(),
    root = new T.Group(),
    body = new T.Group();
  const h = (width * 9) / 16;
  const camera = new T.OrthographicCamera(-width / 2, width / 2, h / 2, -h / 2, 0.1, 140);
  camera.position.z = 50;
  scene.add(root);
  root.add(body);
  scene.add(new T.HemisphereLight(0xe7f6ff, 0x4c649b, 1.13));
  for (const [x, y, z, c, i] of [
    [-4, 7, 6, 0xffffff, 2],
    [5, 1, 2, 0x93bafa, 1.1],
    [-1, -2, -4, 0x68bcff, 2.15],
  ]) {
    const l = new T.DirectionalLight(c, i);
    l.position.set(x, y, z);
    scene.add(l);
  }
  return { scene, camera, root, body };
}
function peakModel() {
  const view = frame(13.8),
    g = view.body;
  const f = (x, z) =>
    0.65 * Math.exp(-0.53 * ((x + 2.2) ** 2 + (z - 0.55) ** 2)) +
    Math.exp(-0.69 * ((x - 2.15) ** 2 + (z + 0.65) ** 2));
  const at = (x, z, off = 0) => V(x, 3.4 * f(x, z) - 1.44 + off, z);
  const geo = new T.PlaneGeometry(11, 6, 92, 54),
    pos = geo.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = -pos.getY(i);
    pos.setXYZ(i, ...at(x, z).toArray());
    const c = new T.Color(0x191740)
      .lerp(new T.Color(0x4933ae), Math.min(1, f(x, z) * 1.45))
      .lerp(new T.Color(0x1e68c7), Math.max(0, (f(x, z) - 0.6) * 2.5));
    colors.push(...c.toArray());
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  g.add(
    new T.Mesh(
      geo,
      new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 27, specular: 0x151b48 }),
    ),
  );
  const grid = [];
  for (let j = 0; j < pos.count; j++) {
    const point = V().fromBufferAttribute(pos, j);
    point.y += 0.012;
    const end = (k) => {
      const p = V().fromBufferAttribute(pos, k);
      p.y += 0.012;
      return p;
    };
    if (Math.floor(j / 93) % 2 === 0 && j % 93 < 92) grid.push([point, end(j + 1)]);
    if ((j % 93) % 2 === 0 && j < 93 * 54) grid.push([point, end(j + 93)]);
  }
  segments(g, grid, 0x9393ff, 0.52);
  const left = at(-2.2, 0.55, 0.19),
    right = at(2.15, -0.65, 0.19);
  orb(g, left, 0.19, color.gold, 0.48);
  glow(g, left, 1.35, color.gold);
  orb(g, right, 0.2, color.teal, 0.38);
  glow(g, right, 1.5, color.teal);
  const cross = new T.Group();
  g.add(cross);
  const self = new T.Group();
  g.add(self);
  const routes = [];
  for (const [parent, stop, radius] of [
    [self, left, 1.2],
    [cross, right, 0.88],
  ]) {
    const pts = [];
    for (let i = 0; i <= 110; i++) {
      const u = i / 110,
        angle = u * 9.2,
        r = radius * (1 - u);
      const x = stop.x + r * Math.cos(angle) + (parent === cross ? -5.65 : -1.6) * (1 - u) ** 2;
      const z = stop.z + r * Math.sin(angle) + 2.1 * (1 - u);
      pts.push(at(x, z, 0.085));
    }
    const tint = parent === self ? color.gold : color.teal;
    path(parent, pts, 0.034, tint);
    const probe = orb(parent, pts[0], 0.105, color.white, 0.51);
    const light = glow(parent, pts[0], 0.82, tint);
    routes.push({ pts, probe, light });
    const ring = new T.Mesh(
      new T.TorusGeometry(0.36, 0.017, 8, 48),
      new T.MeshBasicMaterial({ color: tint }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.copy(stop);
    parent.add(ring);
  }
  view.select = (i) => {
    self.visible = !i;
    cross.visible = !!i;
  };
  view.select(0);
  view.tick = (t) => {
    g.rotation.set(0.44 + 0.045 * Math.sin(0.7 * t), -0.19 + 0.17 * Math.sin(0.5 * t), 0.018);
    for (const { pts, probe, light } of routes) {
      const q = Math.min(109.99, ((t % 5) / 4) * 110);
      probe.position.copy(pts[Math.floor(q)]).lerp(pts[Math.floor(q) + 1], q % 1);
      light.position.copy(probe.position);
    }
  };
  return view;
}
function orbitModel() {
  const view = frame(12.9),
    g = view.body;
  const orbit = threeBody(),
    count = orbit.length - 1;
  const at = (index, body) => {
    const [x, y] = orbit[(index + count) % count][body];
    return V(x * 4.5, y * 4.5, 0);
  };
  const pts = Array.from({ length: 240 }, (_, i) => at(i * 20, 0));
  path(g, pts, 0.012, 0x82c5ff, 0.6, true);
  const bodies = [color.ice, color.gold, color.violet].map((col, j) => {
    const p = at(0, j);
    const ball = orb(g, p, 0.295, col, 0.22);
    const haze = glow(g, p, 1.9, col, 0.6);
    const tail = Array.from({ length: 75 }, (_, i) => [p, 0.088 * (1 - i / 76), col]);
    const trail = batch(g, tail).children[0];
    return { ball, haze, trail };
  });
  const lines = [];
  for (let i = -10; i <= 10; i++) {
    lines.push(
      [
        [-6, i * 0.5, -0.3],
        [6, i * 0.5, -0.3],
      ],
      [
        [i * 0.5, -3, -0.3],
        [i * 0.5, 3, -0.3],
      ],
    );
  }
  segments(g, lines, 0x83cafe, 0.095);
  view.tick = (t) => {
    g.rotation.set(0.23 + 0.25 * Math.sin(0.43 * t), 0.31 * Math.sin(t * 0.24), 0.21);
    const idx = Math.floor((t / 10) * count) % count;
    bodies.forEach(({ ball, haze, trail }, j) => {
      const p = at(idx, j);
      ball.position.copy(p);
      haze.position.copy(p);
      const m = new T.Matrix4();
      for (let k = 0; k < 75; k++) {
        const r = 0.094 * (1 - k / 76);
        trail.setMatrixAt(k, m.makeScale(r, r, r).setPosition(at(idx - 4 * k, j)));
      }
      trail.frustumCulled = false;
      trail.instanceMatrix.needsUpdate = true;
    });
  };
  return view;
}
async function sheetModel() {
  const view = frame(19.2),
    g = view.body;
  const frames = await (await fetch("assets/sheets.json")).json();
  const groups = {};
  for (const [id, frame] of Object.entries(frames)) {
    const atoms = [],
      bonds = [];
    for (const [e, x, y, z] of frame) {
      const p = V(x, y - 1.28, z);
      for (const [o, ox, oy, oz] of frame) {
        if (o === "Li" || e === "Li" || x <= ox) continue;
        const other = V(ox, oy - 1.28, oz);
        if (p.distanceTo(other) < (e === "Si" || o === "Si" ? 2.5 : 1.79))
          bonds.push([p, other, 0.066, 0x90b8dd]);
      }
      atoms.push([p, { Li: 0.56, C: 0.31, Si: 0.455 }[e], { Li: color.gold, C: 0x375e96, Si: color.ice }[e]]);
    }
    groups[id] = batch(g, atoms, bonds);
  }
  view.select = (code) => {
    for (const key of Object.keys(groups)) groups[key].visible = key === code;
  };
  view.select("D");
  view.tick = (t) => g.rotation.set(0.4 + 0.1 * Math.sin(t * 0.55), t * 0.14, 0.09);
  return view;
}
async function pocketModel() {
  const view = frame(22.1),
    g = view.body;
  const data = await (await fetch("assets/pocket.json")).json();
  const nodes = data.map(([el, x, y, z, res]) => ({ el, p: V(x, y, z), ligand: res.startsWith("AQ4") }));
  const atoms = [],
    protein = [],
    bonds = [],
    links = [];
  nodes.forEach(({ el, p, ligand }, i) => {
    const col = ligand
      ? color.gold
      : { C: 0x72b5ca, O: 0xf17c80, N: 0x688dff, S: 0xcab489 }[el] || color.white;
    (ligand ? atoms : protein).push([p, ligand ? 0.39 : 0.22, col]);
    for (let j = 0; j < i; j++) {
      const other = nodes[j];
      if (ligand !== other.ligand) continue;
      const d = p.distanceTo(other.p);
      if (d < (el === "S" || other.el === "S" ? 1.95 : 1.78))
        (ligand ? bonds : links).push([p, other.p, ligand ? 0.18 : 0.065, ligand ? color.gold : 0x6195aa]);
    }
  });
  batch(g, atoms, bonds);
  const pocket = batch(g, protein, links);
  view.select = (show) => (pocket.visible = show);
  view.tick = (t) =>
    g.rotation.set(
      0.61 + 0.31 * Math.sin(0.34 * t),
      0.16 + 0.38 * Math.cos(0.32 * t),
      -0.024 + 0.1 * Math.sin(t * 0.4),
    );
  return view;
}
function kineticsModel() {
  const view = frame(14.7),
    g = view.body;
  const nodes = [[3, 3]],
    points = [],
    links = [],
    atoms = [];
  for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) nodes.push([a, b]);
  const seq = [
    [3, 3],
    [2, 3],
    [1, 3],
    [0, 3],
    [0, 4],
    [0, 5],
    [0, 6],
  ];
  nodes.forEach(([a, b], i) => {
    const p = V(a + b - 6, (b - a - 2.65) * 0.86, Math.sin(a * 0.84) * 1.1 + Math.cos(b * 0.83) * 0.67);
    points.push(p);
    atoms.push([p, i === 0 ? 0.28 : 0.19, i === 0 ? color.gold : a < 3 && b > 3 ? color.teal : color.blue]);
    for (let j = 0; j < i; j++)
      if (Math.abs(a - nodes[j][0]) + Math.abs(b - nodes[j][1]) === 1)
        links.push([p, points[j], 0.037, 0x5088d5]);
  });
  batch(g, atoms, links);
  const route = seq.map((pair) => points[nodes.findIndex(([a, b]) => a === pair[0] && b === pair[1])]);
  const pathLinks = route.slice(1).map((p, j) => [p, route[j], 0.056, 0xffc254]);
  batch(g, [], pathLinks);
  const tracer = orb(g, route[0], 0.235, color.gold, 0.62);
  const halo = glow(g, route[0], 1.5, color.gold);
  view.tick = (t) => {
    g.rotation.set(-0.31 + 0.1 * Math.sin(t * 0.5), 0.6 * Math.sin(0.32 * t), -0.07);
    const s = Math.min(5.999, t % 7),
      j = Math.floor(s);
    tracer.position.copy(route[j]).lerp(route[j + 1], Math.min(1, (s - j) * 1.6));
    halo.position.copy(tracer.position);
  };
  return view;
}
function cycleModel() {
  const view = frame(13.4),
    g = view.body,
    atoms = [],
    bonds = [],
    guides = [];
  for (const y of [-1.57, 1.57])
    for (const x of [-3.08, 3.08]) {
      const points = Array.from({ length: 6 }, (_, k) =>
        V(x + Math.cos((k * tau) / 6) * 0.7, y + Math.sin((k * tau) / 6) * 0.7, 0),
      );
      const colorA = x < 0 ? color.ice : color.gold;
      for (const [i, P] of points.entries()) {
        atoms.push([P, 0.195, colorA]);
        bonds.push([P, points[(i + 1) % 6], 0.084, 0xd1e9ff]);
      }
      const substitute = V(x + 1.32, y + 0.14, 0.39);
      atoms.push([substitute, x < 0 ? 0.23 : 0.32, x < 0 ? 0xee5a49 : 0x7deeaa]);
      bonds.push([points[0], substitute, 0.08, color.white]);
      if (y > 0) {
        // An abstract binding pocket, not a specific protein structure.
        for (let row = 0; row < 4; row++)
          for (let i = 0; i < 10; i++) {
            const angle = i * 0.357 + row * 0.08 + 1.15;
            const r = 1.14 + 0.19 * row;
            atoms.push([
              V(x + r * Math.cos(angle), y + 0.71 * r * Math.sin(angle), -1 + row * 0.42),
              0.36,
              [0x3069ad, 0x477cca, 0x4885ca, 0x83b2e4][row],
            ]);
          }
        bonds.push([points[3], V(x - 1.48, y, 0), 0.09, 0xffd69c]);
      } else {
        for (let i = 0; i < 12; i++) {
          const a = (i * tau) / 12;
          atoms.push([
            V(x + 1.84 * Math.cos(a), y + 1.1 * Math.sin(a), Math.sin(a * 3) * 0.35),
            0.105,
            0x57accb,
          ]);
        }
      }
    }
  batch(g, atoms, bonds);
  for (const y of [-1.57, 1.57]) {
    const a = V(-1.25, y, 0),
      b = V(1.12, y, 0);
    segments(
      g,
      [
        [a, b],
        [b, [0.84, y - 0.18, 0]],
        [b, [0.84, y + 0.18, 0]],
      ],
      0x85e7ff,
    );
    guides.push(orb(g, a, 0.098, color.gold, 0.46));
  }
  for (const x of [-3.08, 3.08])
    segments(
      g,
      [
        [
          [x, -0.58, 0],
          [x, 0.73, 0],
        ],
      ],
      0xffffff,
      0.48,
    );
  view.tick = (t) => {
    g.rotation.set(0.2 * Math.sin(0.72 * t), 0.36 * Math.cos(0.55 * t), 0.035 * Math.sin(t * 0.35));
    guides.forEach((m) => {
      m.position.x = -1.25 + 2.36 * ((t * 0.38) % 1);
    });
  };
  return view;
}
function solventModel() {
  const view = frame(14.1),
    g = view.body;
  const atoms = [],
    bonds = [];
  const p = V(0, 0, 0);
  for (const [x, y, z, r, c] of [
    [0, 1.18, 0, 0.35, 0xff655f],
    [-1.15, -0.65, 0.32, 0.33, color.white],
    [1.15, -0.65, -0.32, 0.33, color.white],
  ]) {
    const pt = V(x, y, z);
    atoms.push([pt, r, c]);
    bonds.push([p, pt, 0.115, 0xe3f8ff]);
  }
  atoms.push([p, 0.41, color.gold]);
  batch(g, atoms, bonds);
  const box = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(5.85, 5.85, 5.85)),
    new T.LineBasicMaterial({ color: 0x7dd7fb, transparent: true, opacity: 0.62 }),
  );
  g.add(box);
  let seed = 732;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const groups = [[], []],
    ls = [[], []],
    waters = [];
  for (let i = 0; i < 280 && waters.length < 84; i++) {
    const center = V(...Array.from({ length: 3 }, () => 5.5 * (random() - 0.5)));
    if (
      center.length() < 1.61 ||
      waters.some((pt) => pt.distanceTo(center) < 0.83) ||
      atoms.some(([pt]) => pt.distanceTo(center) < 0.95)
    )
      continue;
    waters.push(center);
    const group = center.length() < 2.66 ? 0 : 1;
    groups[group].push([center, 0.157, group ? 0x488ebf : color.teal]);
    const rotation = new T.Quaternion().setFromAxisAngle(
      V(random(), random(), random()).normalize(),
      random() * tau,
    );
    for (const i of [-1, 1]) {
      const a = (i * 52.25 * Math.PI) / 180;
      const h = V(0.286 * Math.sin(a), 0.286 * Math.cos(a), 0)
        .applyQuaternion(rotation)
        .add(center);
      groups[group].push([h, 0.085, 0xe1f5ff]);
      ls[group].push([center, h, 0.036, 0xaedaff]);
    }
  }
  batch(g, groups[0], ls[0]);
  const outer = batch(g, groups[1], ls[1]);
  const shell = new T.Mesh(
    new T.SphereGeometry(2.66, 32, 24),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.105, color: 0x63fbea, depthWrite: false }),
  );
  g.add(shell);
  view.select = (inner) => {
    outer.visible = !inner;
    box.visible = !inner;
    shell.visible = inner;
  };
  view.tick = (t) => {
    g.rotation.set(0.34 + 0.12 * Math.sin(t * 0.62), 0.65 + t * 0.22, 0.1);
    g.scale.setScalar(shell.visible ? 1.16 : 0.83);
  };
  return view;
}
const factories = {
  frontierphysics: peakModel,
  "openphysics-bench": orbitModel,
  "battery-mlip": sheetModel,
  "egfr-rl": pocketModel,
  "agentic-mekinetics": kineticsModel,
  "deep-potential-internship": cycleModel,
  autosolvate: solventModel,
};

export async function createScene(id, canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const view = await factories[id]();

  let yaw = 0,
    pitch = 0;
  let maxRatio = 1.8;
  const resize = () => {
    const w = Math.min(
      1152,
      Math.max(320, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, maxRatio))),
    );
    if (canvas.width !== w) renderer.setSize(w, Math.round((w * 9) / 16), false);
  };
  resize();
  return {
    draw(t) {
      resize();
      view.tick(t);
      view.root.rotation.set(pitch, yaw, 0);
      renderer.render(view.scene, view.camera);
    },
    conserve() {
      maxRatio = 1.05;
    },
    select: view.select,
    rotate(x, y) {
      pitch += y;
      yaw += x;
    },
    reset() {
      pitch = yaw = 0;
    },
  };
}
