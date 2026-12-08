/* Still & Stay: the production world. A boutique hotel with the work going on around it.
   Separate from city3d.js on purpose. Titles and text live in the page, on the buttons. */
import * as T from "./three.module.js";

const AZIMUTH = 0.2, ELEVATION = 0.56;

export async function mount(root) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stage = root.querySelector(".studio-stage");
  const tag = root.querySelector(".studio-tag");

  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  const canvas = renderer.domElement;
  stage.prepend(canvas);

  const scene = new T.Scene();
  scene.fog = new T.Fog(0xf1efe8, 96, 142);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 220);
  {
    const sky = new T.Scene();
    const dome = new T.SphereGeometry(30, 32, 16);
    const colors = [], c = new T.Color(), hi = new T.Color(0x9fc3e0), mid = new T.Color(0xfff4e2), lo = new T.Color(0x8d7f68);
    for (let i = 0; i < dome.attributes.position.count; i++) {
      const y = dome.attributes.position.getY(i) / 30;
      y > 0 ? c.copy(mid).lerp(hi, Math.min(1, y * 1.6)) : c.copy(mid).lerp(lo, Math.min(1, -y * 3));
      colors.push(c.r, c.g, c.b);
    }
    dome.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    sky.add(new T.Mesh(dome, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(sky, 0.02).texture;
    pm.dispose();
    scene.environmentIntensity = 0.34;
  }
  scene.add(new T.HemisphereLight(0xdde9f8, 0x8f7a54, 0.85));
  const sun = new T.DirectionalLight(0xffe4b8, 2.6);
  sun.position.set(-12, 16, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 4, far: 50 });
  scene.add(sun);
  const world = new T.Group();
  scene.add(world);

  /* ---------- materials and merged geometry ---------- */
  let seed = 29;
  const rand = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const canvasTex = (w, h, draw, repeat) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const g = c.getContext("2d");
    draw(g, w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    t.redraw = (...a) => { draw(g, w, h, ...a); t.needsUpdate = true; };
    return t;
  };
  const speckle = (base, dots, n) => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(rand(0, w), rand(0, h), rand(1, 3), rand(1, 3)); }
  }, true);
  const plaster = speckle("#ffffff", ["rgba(120,100,70,.10)", "rgba(255,255,255,.5)", "rgba(120,100,70,.05)"], 900);
  const tiles = canvasTex(64, 64, g => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) {
      g.fillStyle = "rgba(60,25,10,.28)"; g.fillRect(0, y, 64, 1.6);
      for (let x = (y % 16 ? 4 : 0); x < 64; x += 8) { g.fillStyle = "rgba(60,25,10,.16)"; g.fillRect(x, y, 1.2, 8); }
    }
  }, true);
  tiles.repeat.set(3, 3);
  const paveTex = canvasTex(128, 128, g => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) {
      g.fillStyle = `rgba(120,95,60,${rand(0.03, 0.14)})`; g.fillRect(x + 1, y + 1, 30, 30);
      g.strokeStyle = "rgba(110,90,60,.28)"; g.strokeRect(x + 0.5, y + 0.5, 31, 31);
    }
  }, true);
  paveTex.repeat.set(0.55, 0.55);
  const blobTex = canvasTex(64, 64, g => {
    const r = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    r.addColorStop(0, "rgba(35,28,15,.55)"); r.addColorStop(0.55, "rgba(35,28,15,.28)"); r.addColorStop(1, "rgba(35,28,15,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  });
  const blobMat = new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
  const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  const cache = new Map();
  const std = (color, o = {}) => {
    const key = color + JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v));
    if (!cache.has(key)) cache.set(key, new T.MeshStandardMaterial({ color, roughness: 0.85, ...o }));
    return cache.get(key);
  };
  const MAT = {
    wall: std(0xf0e4cc, { map: plaster }), wing: std(0xd9a884, { map: plaster }), stone: std(0xd9cbb0, { map: plaster }),
    roof: std(0xb5664a, { map: tiles, roughness: 0.8 }), wood: std(0xa87a50), dark: std(0x3f3a36, { roughness: 0.55 }),
    white: std(0xf6f1e6), brass: std(0xb4925c, { roughness: 0.3, metalness: 0.75 }), navy: std(0x1e2b47),
    glass: std(0x6f93a3, { roughness: 0.08, metalness: 0.55 }), shutter: std(0x6d8478), hedge: std(0x4e6b3c, { map: plaster }),
    leaf: std(0x7d9160, { map: plaster }), cypress: std(0x3f5c3c, { map: plaster }), terracotta: std(0xb56a4a),
    linen: std(0xf3ead8), flower: std(0xc9567a), metal: std(0xb9b6ae, { roughness: 0.35, metalness: 0.7 })
  };
  const bucket = new Map();
  const add = (geo, material) => {
    if (!bucket.has(material)) bucket.set(material, []);
    bucket.get(material).push(geo.index ? geo.toNonIndexed() : geo);
  };
  /* box standing on y, turned about its own centre */
  const box = (m, w, h, d, x, y, z, ry = 0) => add(new T.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z), m);
  const cyl = (m, r0, r1, h, x, y, z, n = 14) => add(new T.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z), m);
  const ball = (m, r, x, y, z, sy = 1) => add(new T.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z), m);
  const rod = (m, a, b, r = 0.014) => {
    const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), len = d.length();
    const g = new T.CylinderGeometry(r, r, len, 6).translate(0, len / 2, 0);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())).translate(...a);
    add(g, m);
  };

  /* ---------- the ground: a stone courtyard on a rounded base ---------- */
  const outline = (hw, hd, r) => {
    const pts = [];
    [[hw - r, hd - r], [r - hw, hd - r], [r - hw, r - hd], [hw - r, r - hd]].forEach(([cx, cz], q) => {
      for (let i = 0; i <= 10; i++) { const a = (q + i / 10) * Math.PI / 2; pts.push(new T.Vector2(cx + Math.cos(a) * r, -(cz + Math.sin(a) * r))); }
    });
    return new T.Shape(pts);
  };
  const slab = (hw, hd, r, top, depth, material) => {
    const g = new T.ExtrudeGeometry(outline(hw, hd, r), { depth, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.05, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2).translate(0, top - depth - 0.05, 0);
    const m = new T.Mesh(g, material);
    m.receiveShadow = true;
    world.add(m);
  };
  slab(6.8, 4, 1.4, 0, 0.3, [std(0xdccdae, { map: paveTex, roughness: 0.9 }), std(0xcbb894, { map: plaster })]);
  slab(6.65, 3.85, 1.3, -0.36, 0.34, std(0x1e2b47, { roughness: 0.6 }));
  /* planted borders */
  box(MAT.hedge, 0.35, 0.28, 3.4, -6.35, 0, -1.2);
  box(MAT.hedge, 0.35, 0.28, 3.4, 6.35, 0, -1.2);

  /* ---------- the boutique hotel ---------- */
  const windowAt = (x, y, z, shutters = true) => {
    box(MAT.white, 0.4, 0.56, 0.05, x, y, z);
    box(MAT.glass, 0.3, 0.46, 0.05, x, y + 0.05, z + 0.012);
    box(MAT.white, 0.025, 0.46, 0.05, x, y + 0.05, z + 0.02);
    if (shutters) for (const s of [-1, 1]) box(MAT.shutter, 0.13, 0.54, 0.045, x + s * 0.28, y + 0.01, z + 0.005);
  };
  const hip = (w, d, h, x, y, z) => {
    const g = new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed();
    g.computeVertexNormals();
    add(g.scale(w, h, d).translate(x, y + h / 2, z), MAT.roof);
  };
  const front = -1.75;
  /* windows on the back of the villa, now that the courtyard turns all the way round */
  for (const [cx, rear, levels] of [[-1.05, 1.7, [0.35, 1.38]], [0, 1.7, [0.35, 1.38]], [1.05, 1.7, [0.35, 1.38]], [-2.71, 1.7, [0.2, 0.9]], [-1.99, 1.7, [0.2, 0.9]], [1.99, 1.7, [0.2, 0.9]], [2.71, 1.7, [0.2, 0.9]]]) for (const y of levels) {
    box(MAT.white, 0.44, 0.6, 0.04, cx, y - 0.04, front - rear - 0.01);
    box(MAT.glass, 0.34, 0.5, 0.04, cx, y + 0.01, front - rear - 0.025);
  }
  /* centre house */
  box(MAT.wall, 3.2, 2.2, 1.7, 0, 0, front - 0.85);
  box(MAT.white, 3.34, 0.1, 1.84, 0, 2.2, front - 0.85);
  hip(3.5, 2.0, 0.75, 0, 2.3, front - 0.85);
  box(MAT.white, 0.2, 0.45, 0.2, 0.9, 2.55, front - 1.1);
  for (const x of [-1.05, 0, 1.05]) windowAt(x, 1.38, front, x !== 0);
  /* balcony */
  box(MAT.stone, 1.1, 0.07, 0.34, 0, 1.22, front + 0.17);
  for (let i = 0; i <= 8; i++) box(MAT.dark, 0.018, 0.24, 0.018, -0.52 + i * 0.13, 1.29, front + 0.32);
  box(MAT.brass, 1.1, 0.03, 0.04, 0, 1.53, front + 0.32);
  /* arched entrance and side arches */
  for (const [x, w, h] of [[0, 0.62, 0.68], [-1.05, 0.46, 0.55], [1.05, 0.46, 0.55]]) {
    add(new T.CylinderGeometry(w / 2 + 0.06, w / 2 + 0.06, 0.05, 24, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(x, h, front + 0.005), MAT.white);
    box(MAT.white, w + 0.12, h, 0.05, x, 0, front + 0.005);
    add(new T.CylinderGeometry(w / 2, w / 2, 0.05, 24, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(x, h, front + 0.022), MAT.glass);
    box(MAT.glass, w, h, 0.05, x, 0, front + 0.022);
    box(MAT.brass, 0.02, h + 0.15, 0.05, x, 0, front + 0.035);
  }
  /* wings */
  for (const s of [-1, 1]) {
    box(MAT.wing, 1.5, 1.55, 1.5, s * 2.35, 0, front - 0.95);
    box(MAT.white, 1.62, 0.09, 1.62, s * 2.35, 1.55, front - 0.95);
    hip(1.72, 1.72, 0.5, s * 2.35, 1.64, front - 0.95);
    for (const dx of [-0.36, 0.36]) { windowAt(s * 2.35 + dx, 0.2, front - 0.2, false); windowAt(s * 2.35 + dx, 0.9, front - 0.2, false); }
    box(MAT.terracotta, 0.7, 0.14, 0.16, s * 2.35, 0, front - 0.08);
    for (let i = 0; i < 12; i++) ball(i % 3 ? MAT.hedge : MAT.flower, rand(0.05, 0.08), s * 2.35 + rand(-0.32, 0.32), 0.18, front - 0.08 + rand(-0.03, 0.04));
  }
  /* steps, pool and loungers */
  box(MAT.stone, 1.2, 0.07, 0.34, 0, 0, front + 0.18);
  box(MAT.white, 2.3, 0.07, 1.08, 0, 0, -0.5);
  const ripple = canvasTex(128, 128, g => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "rgba(30,110,130,.28)"; g.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const x = rand(0, 128), y = rand(0, 128); g.beginPath(); g.arc(x, y, rand(5, 16), 0.3, 2.2); g.stroke(); }
  }, true);
  const water = new T.Mesh(new T.PlaneGeometry(2.08, 0.86).rotateX(-Math.PI / 2), std(0x55b3b4, { map: ripple, roughness: 0.1, metalness: 0.15 }));
  water.position.set(0, 0.078, -0.5);
  water.receiveShadow = true;
  world.add(water);
  for (const s of [-1, 1]) {
    box(MAT.wood, 0.34, 0.07, 0.72, s * 1.55, 0.06, -0.55);
    box(MAT.linen, 0.3, 0.06, 0.5, s * 1.55, 0.13, -0.45);
    add(new T.BoxGeometry(0.3, 0.05, 0.3).rotateX(0.7).translate(s * 1.55, 0.22, -0.82), MAT.linen);
  }
  /* trees, cypresses and pots */
  const cypress = (x, z, s = 1) => { cyl(MAT.wood, 0.05, 0.07, 0.2 * s, x, 0, z); add(new T.ConeGeometry(0.24 * s, 1.5 * s, 10).translate(x, 0.18 * s + 0.75 * s, z), MAT.cypress); };
  const olive = (x, z, s = 1) => {
    cyl(MAT.wood, 0.05 * s, 0.09 * s, 0.6 * s, x, 0, z, 7);
    for (let i = 0; i < 6; i++) ball(i % 2 ? MAT.leaf : MAT.hedge, rand(0.2, 0.32) * s, x + rand(-0.26, 0.26) * s, 0.75 * s + rand(-0.1, 0.2) * s, z + rand(-0.2, 0.2) * s, 0.85);
  };
  const pot = (x, z) => { cyl(MAT.terracotta, 0.13, 0.09, 0.22, x, 0, z); ball(MAT.hedge, 0.16, x, 0.34, z); ball(MAT.flower, 0.06, x + 0.08, 0.4, z + 0.07); };
  for (const [x, z, s] of [[-3.6, -2.9, 1.15], [3.6, -2.9, 1.15], [-4.2, -3.1, 0.9], [4.2, -3.1, 0.9], [-1.9, -3.55, 1.3], [1.9, -3.55, 1.3]]) cypress(x, z, s);
  olive(-5.3, -2.5, 1.2); olive(5.4, -2.6, 1.1); olive(-6, 1.9, 0.75); olive(6.05, 1.5, 0.75);
  for (const [x, z] of [[-0.62, -1.45], [0.62, -1.45], [-6.05, 0.7], [6.1, 0.4], [0.15, 3.55], [-2.35, 3.55], [2.65, 3.55]]) pot(x, z);

  /* ---------- people: one jointed figure, drawn with instancing ---------- */
  const people = [];
  const node = (parent, x = 0, y = 0, z = 0) => { const o = new T.Object3D(); o.position.set(x, y, z); parent && parent.add(o); return o; };
  function person(o) {
    const p = { scale: 1.45, skin: o.skin, hair: o.hair, top: o.top, legs: o.legs, dress: !!o.long, seed: rand(0, 6.3) };
    p.root = node(null);
    p.hips = node(p.root, 0, 0.37, 0);
    p.spine = node(p.hips, 0, 0.02, 0);
    p.head = node(p.spine, 0, 0.26, 0);
    p.arm = [-1, 1].map(s => { const sh = node(p.spine, s * 0.093, 0.2, 0), el = node(sh, 0, -0.125, 0), hand = node(el, 0, -0.14, 0); return { sh, el, hand, s }; });
    p.leg = [-1, 1].map(s => { const hip = node(p.hips, s * 0.043, 0, 0), knee = node(hip, 0, -0.175, 0); return { hip, knee, s }; });
    people.push(p);
    return p;
  }
  const rest = p => {
    p.hips.position.set(0, 0.37, 0); p.hips.rotation.set(0, 0, 0); p.spine.rotation.set(0, 0, 0); p.head.rotation.set(0, 0, 0);
    for (const a of p.arm) { a.sh.rotation.set(0, 0, a.s * 0.1); a.el.rotation.set(-0.12, 0, 0); }
    for (const l of p.leg) { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); }
  };
  const put = (p, x, z, ry) => { p.root.position.set(x, 0, z); p.root.rotation.y = ry; p.root.scale.setScalar(p.scale); };
  const actors = [];
  /* negative x rotation swings a limb forward */
  const act = (p, fn) => actors.push(t => { rest(p); fn(p, t); });
  /* both arms: shoulder swing, elbow bend, and inward turn */
  const arms = (p, sh, el, inward = 0) => p.arm.forEach(a => { a.sh.rotation.x = sh; a.el.rotation.x = el; a.sh.rotation.z = a.s * (0.1 - inward); });
  const sit = p => { p.hips.position.y = 0.23; p.leg.forEach(l => { l.hip.rotation.x = -1.5; l.knee.rotation.x = 1.45; }); };

  /* ---------- stations, in the same order as the buttons in the page ---------- */
  const stations = [];
  const rug = (x, z, r, color) => cyl(std(color, { map: plaster }), r, r, 0.012, x, 0.001, z, 36);
  const station = (x, z, top, r, color, parts) => {
    rug(x, z, r, color);
    const halo = new T.Mesh(new T.RingGeometry(r + 0.02, r + 0.09, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xa2865a, transparent: true, opacity: 0, depthWrite: false }));
    halo.position.set(x, 0.03, z);
    const mark = new T.Mesh(new T.OctahedronGeometry(0.075).scale(1, 1.4, 1), new T.MeshStandardMaterial({ color: 0xc8a96a, emissive: 0x6a5020, roughness: 0.3, metalness: 0.6 }));
    mark.position.set(x, top, z);
    world.add(halo, mark);
    stations.push({ x, z, top, halo, mark, on: 0, ...parts });
  };
  const hitMat = new T.MeshBasicMaterial({ visible: false }), hits = [];
  const hit = (i, w, h, d, x, y, z) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), hitMat);
    m.position.set(x, y, z);
    m.userData.index = i;
    world.add(m);
    hits.push(m);
    return m;
  };
  const heading = ry => [Math.sin(ry), Math.cos(ry)];

  /* 0: photographer with a tripod and a softbox, facing the house */
  const flashMat = new T.MeshStandardMaterial({ color: 0xfffaf0, emissive: 0xfff1d0, emissiveIntensity: 0.25 });
  {
    const x = -2.45, z = 0.65, ry = Math.atan2(1.9, -2.4), [fx, fz] = heading(ry);
    const p = person({ skin: 0xd9a178, hair: 0x2a1c12, top: 0x2f3a4c, legs: 0xd8c9a8 });
    put(p, x, z, ry);
    const cx = x + fx * 0.36, cz = z + fz * 0.36;
    for (const a of [0, 2.1, 4.2]) rod(MAT.dark, [cx + Math.sin(a) * 0.2, 0, cz + Math.cos(a) * 0.2], [cx, 0.66, cz]);
    box(MAT.dark, 0.2, 0.13, 0.12, cx, 0.66, cz, ry);
    add(new T.CylinderGeometry(0.04, 0.045, 0.1, 12).rotateX(Math.PI / 2).rotateY(ry).translate(cx + fx * 0.1, 0.72, cz + fz * 0.1), MAT.dark);
    rod(MAT.dark, [x - 0.62, 0, z + 0.05], [x - 0.62, 0.95, z + 0.05], 0.018);
    box(MAT.dark, 0.36, 0.42, 0.1, x - 0.62, 0.9, z + 0.05, ry);
    const soft = new T.Mesh(new T.PlaneGeometry(0.31, 0.36), flashMat);
    soft.position.set(x - 0.62 + fx * 0.056, 1.11, z + 0.05 + fz * 0.056);
    soft.rotation.y = ry;
    world.add(soft);
    act(p, (p, t) => {
      arms(p, -0.75, -1.25, 0.28);
      p.spine.rotation.x = 0.16 + Math.sin(t * 0.6) * 0.04;
      p.head.rotation.x = 0.1;
    });
    station(x - 0.1, z - 0.02, 1.62, 0.82, 0xcdb48c, {});
    hit(0, 1.35, 1.35, 1.0, x - 0.1, 0.68, z);
  }

  /* 1: videographer with a gimbal, moving slowly past the pool */
  {
    const x = 2.5, z = 0.6;
    const p = person({ skin: 0xb47a52, hair: 0x1c1a19, top: 0xc4694a, legs: 0x3a4358 });
    const rig = new T.Group();
    const part = (m, w, h, d, px, py, pz) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); o.castShadow = false; rig.add(o); };
    part(MAT.dark, 0.035, 0.2, 0.035, 0, -0.1, 0);
    part(MAT.dark, 0.22, 0.02, 0.025, 0, 0.0, 0);
    part(MAT.dark, 0.15, 0.1, 0.1, 0, 0.065, 0);
    part(MAT.glass, 0.05, 0.05, 0.04, 0, 0.065, 0.065);
    part(MAT.brass, 0.15, 0.012, 0.1, 0, 0.122, 0);
    world.add(rig);
    act(p, (p, t) => {
      const u = Math.sin(t * 0.28);
      const px = x + u * 0.55, pz = z + Math.cos(t * 0.28) * 0.14;
      put(p, px, pz, Math.atan2(-px * 0.8, -2.2 - pz));
      arms(p, -0.7, -1.15, 0.26);
      const walking = Math.abs(Math.cos(t * 0.28));
      p.leg.forEach((l, i) => { const s = Math.sin(t * 3.2 + i * Math.PI) * walking; l.hip.rotation.x = -s * 0.28; l.knee.rotation.x = Math.max(0, s) * 0.4 + 0.08; });
      p.hips.position.y = 0.362;
      const [fx, fz] = heading(p.root.rotation.y);
      rig.position.set(px + fx * 0.27, 0.78, pz + fz * 0.27);
      rig.rotation.y = p.root.rotation.y;
    });
    station(x, z, 1.5, 0.85, 0xc9b294, {});
    hit(1, 1.6, 1.25, 0.9, x, 0.65, z);
  }

  /* 2: drone pilot and the drone above the house */
  const drone = new T.Group(), rotors = [], droneShadow = new T.Mesh(blobGeo, blobMat);
  let droneHit;
  {
    const x = -4.7, z = 0.15;
    const p = person({ skin: 0xf0c8a4, hair: 0x7a5230, top: 0x7f9a7a, legs: 0x4f5461 });
    const control = new T.Mesh(new T.BoxGeometry(0.2, 0.06, 0.1), MAT.dark);
    world.add(control);
    const add3 = (geo, m, px, py, pz, parent = drone) => { const o = new T.Mesh(geo, m); o.position.set(px, py, pz); parent.add(o); return o; };
    add3(new T.SphereGeometry(0.17, 18, 12).scale(1.25, 0.55, 1), MAT.white, 0, 0, 0);
    add3(new T.SphereGeometry(0.065, 12, 10), MAT.dark, 0, -0.11, 0.09);
    for (const a of [0.78, 2.36, 3.93, 5.5]) {
      const ax = Math.sin(a) * 0.34, az = Math.cos(a) * 0.34;
      add3(new T.BoxGeometry(0.035, 0.03, 0.36).rotateY(a), MAT.dark, ax / 2, 0.01, az / 2);
      add3(new T.CylinderGeometry(0.035, 0.035, 0.08, 8), MAT.dark, ax, 0.04, az);
      const rotor = add3(new T.BoxGeometry(0.34, 0.008, 0.035), MAT.dark, ax, 0.092, az);
      add3(new T.CircleGeometry(0.17, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x39404c, transparent: true, opacity: 0.16, depthWrite: false }), ax, 0.09, az);
      rotors.push(rotor);
    }
    add3(new T.SphereGeometry(0.025, 8, 8), new T.MeshBasicMaterial({ color: 0xff6a4d }), 0, 0.06, -0.19);
    drone.scale.setScalar(1.25);
    droneShadow.scale.set(0.7, 1, 0.7);
    world.add(drone, droneShadow);
    act(p, (p, t) => {
      put(p, x, z, Math.atan2(drone.position.x - x, drone.position.z - z));
      arms(p, -0.55, -1.1, 0.24);
      p.head.rotation.x = -0.45;
      p.arm.forEach((a, i) => { a.el.rotation.x += Math.sin(t * 2.3 + i * 2) * 0.05; });
      const [fx, fz] = heading(p.root.rotation.y);
      control.position.set(x + fx * 0.25, 0.7, z + fz * 0.25);
      control.rotation.y = p.root.rotation.y;
    });
    station(x, z, 1.45, 0.62, 0xb9c0a4, {});
    hit(2, 1.0, 1.25, 0.9, x, 0.65, z);
    droneHit = hit(2, 1.1, 0.6, 1.1, 0, 3.5, -1.5);
  }

  /* screens are painted on small canvases and some of them keep changing */
  const text = (g, s, x, y, size, color = "#141820", font = "Jost, sans-serif") => { g.fillStyle = color; g.font = `${size}px ${font}`; g.fillText(s, x, y); };
  const base = (g, w, h, title) => {
    g.fillStyle = "#fbf9f4"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1e2b47"; g.fillRect(0, 0, w, 24);
    text(g, title, 9, 17, 15, "#fbf9f4");
  };
  const screens = {
    web: canvasTex(256, 160, (g, w, h) => {
      base(g, w, h, "your hotel website");
      const sky = g.createLinearGradient(0, 24, 0, 100);
      sky.addColorStop(0, "#9fc3e0"); sky.addColorStop(1, "#f3dcb8");
      g.fillStyle = sky; g.fillRect(0, 24, w, 80);
      g.fillStyle = "#f0e4cc"; g.fillRect(70, 62, 116, 42);
      g.fillStyle = "#b5664a"; g.beginPath(); g.moveTo(62, 62); g.lineTo(128, 40); g.lineTo(194, 62); g.fill();
      g.fillStyle = "#55b3b4"; g.fillRect(40, 96, 176, 8);
      g.fillStyle = "#141820"; g.fillRect(12, 114, 130, 9); g.fillStyle = "#c9c4b8"; g.fillRect(12, 130, 100, 6); g.fillRect(12, 142, 116, 6);
      g.fillStyle = "#a2865a"; g.fillRect(168, 118, 76, 28); text(g, "Book", 188, 137, 17, "#fff");
    }),
    listing: canvasTex(256, 160, (g, w, h) => {
      base(g, w, h, "listing & reviews");
      g.fillStyle = "#e4ead9"; g.fillRect(0, 24, 110, h - 24);
      g.strokeStyle = "#fff"; g.lineWidth = 6;
      for (const [a, b, c, d] of [[0, 60, 110, 90], [30, 24, 55, 160], [0, 130, 110, 115]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      g.fillStyle = "#c4533d"; g.beginPath(); g.arc(58, 72, 13, 0, 7); g.fill(); g.beginPath(); g.moveTo(47, 78); g.lineTo(58, 100); g.lineTo(69, 78); g.fill();
      for (let r = 0; r < 3; r++) {
        const y = 36 + r * 40;
        for (let i = 0; i < 5; i++) text(g, "★", 120 + i * 15, y + 12, 16, "#c89a3c");
        g.fillStyle = "#c9c4b8"; g.fillRect(121, y + 18, 118 - r * 14, 6); g.fillRect(121, y + 28, 80 + r * 9, 5);
      }
    }),
    bookings: canvasTex(256, 160, (g, w, h, step = 0) => {
      base(g, w, h, "bookings by channel");
      for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) {
        const full = (c * 7 + r * 5) % 11 < 4 + step % 5;
        g.fillStyle = full ? ["#2f6d80", "#a2865a", "#7f9a7a", "#c4694a"][r] : "#e8e4da";
        g.fillRect(10 + c * 24, 34 + r * 30, 21, 24);
      }
    }),
    campaign: canvasTex(256, 192, (g, w, h, step = 0) => {
      base(g, w, h, "campaign performance");
      for (let i = 0; i < 6; i++) {
        const bar = 30 + i * 16 + 12 * Math.sin(step * 0.9 + i * 1.7);
        g.fillStyle = i === 5 ? "#a2865a" : "#2f6d80"; g.fillRect(18 + i * 38, h - 16 - bar, 25, bar);
      }
      g.strokeStyle = "#c4694a"; g.lineWidth = 4; g.beginPath();
      for (let i = 0; i < 6; i++) g[i ? "lineTo" : "moveTo"](30 + i * 38, 96 - i * 9 - 8 * Math.sin(step * 0.9 + i));
      g.stroke();
    }),
    phone: canvasTex(64, 112, (g, w, h, step = 0) => {
      g.fillStyle = "#141820"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#f3dcb8"; g.fillRect(4, 8, 56, 82);
      g.fillStyle = "#55b3b4"; g.fillRect(4, 62, 56, 28);
      g.fillStyle = "#b5664a"; g.fillRect(16, 38, 32, 24);
      text(g, "♥", 8, 105, 17, step % 2 ? "#ff6a7a" : "#fff");
    })
  };
  const screenMat = tex => new T.MeshBasicMaterial({ map: tex, toneMapped: false });
  const panel = (tex, w, h, x, y, z, ry, tilt = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z); g.rotation.set(tilt, ry, 0, "YXZ");
    const frame = new T.Mesh(new T.BoxGeometry(w + 0.05, h + 0.05, 0.035), MAT.dark);
    const face = new T.Mesh(new T.PlaneGeometry(w, h), screenMat(tex));
    face.position.z = 0.019;
    g.add(frame, face);
    frame.castShadow = true;
    world.add(g);
  };

  /* a desk, a chair and a big screen; the seated person turns three-quarters away so the screen shows */
  const desk = (i, x, z, turn, tex, look, rugColor) => {
    const ry = Math.PI + turn, [fx, fz] = heading(ry), rx = fz, rz = -fx;
    const at = (f, s) => [x + fx * f + rx * s, z + fz * f + rz * s];
    const [dx, dz] = at(0.36, 0);
    box(MAT.wood, 1.0, 0.04, 0.46, dx, 0.46, dz, ry);
    for (const s of [-0.45, 0.45]) for (const f of [-0.17, 0.17]) { const [px, pz] = at(0.36 + f, s); box(MAT.dark, 0.035, 0.46, 0.035, px, 0, pz, ry); }
    const [mx, mz] = at(0.5, -0.04);
    box(MAT.dark, 0.05, 0.14, 0.05, mx, 0.5, mz, ry);
    /* the screen sits to the sitter's side so their head does not hide it */
    panel(tex, 0.8, 0.5, mx + rx * (turn > 0 ? -0.16 : 0.16), 0.89, mz + rz * (turn > 0 ? -0.16 : 0.16), ry + Math.PI);
    const [kx, kz] = at(0.24, 0); box(MAT.metal, 0.3, 0.018, 0.12, kx, 0.5, kz, ry);
    const [ux, uz] = at(0.28, turn > 0 ? 0.34 : -0.34); cyl(MAT.white, 0.035, 0.03, 0.08, ux, 0.5, uz);
    const [cx, cz] = at(-0.04, 0);
    cyl(MAT.dark, 0.025, 0.025, 0.24, cx, 0, cz);
    box(MAT.navy, 0.28, 0.06, 0.28, cx, 0.22, cz, ry);
    const [bx, bz] = at(-0.17, 0); box(MAT.navy, 0.28, 0.32, 0.05, bx, 0.28, bz, ry);
    const p = person(look);
    put(p, cx, cz, ry);
    act(p, (p, t) => {
      sit(p);
      const glance = Math.max(0, Math.sin(t * 0.33 + p.seed) - 0.75) * 4;
      p.spine.rotation.x = 0.12;
      p.head.rotation.y = glance * 0.6 * Math.sign(turn);
      p.arm.forEach((a, k) => { a.sh.rotation.x = -0.62; a.el.rotation.x = -0.85 + Math.max(0, Math.sin(t * 7 + k * 2.2 + p.seed)) * 0.12; a.sh.rotation.z = -a.s * 0.05; });
    });
    station(x + fx * 0.2, z + fz * 0.2, 1.38, 0.78, rugColor, {});
    hit(i, 1.2, 1.25, 0.9, x + fx * 0.2, 0.65, z + fz * 0.2);
  };
  /* 3: website, 4: Google listing, 7: bookings */
  desk(3, -3.7, 2.55, 0.62, screens.web, { skin: 0xe7b890, hair: 0x4a2f1b, top: 0xe7a9a0, legs: 0x3a4358, long: true }, 0xbfae9a);
  desk(4, -1.15, 2.7, 0.62, screens.listing, { skin: 0x8a5a3c, hair: 0x1c1a19, top: 0xf4f0e8, legs: 0x2f5f7a }, 0xc2b9a0);

  /* 5: social content: phone held up over a styled breakfast table */
  {
    const x = 4.7, z = -0.25;
    const p = person({ skin: 0xf0c8a4, hair: 0xc59a5a, top: 0xd9b36a, legs: 0xf0ece2, long: true });
    const ry = -0.55, [fx, fz] = heading(ry);
    const tx = x + fx * 0.52, tz = z + fz * 0.52;
    cyl(MAT.dark, 0.03, 0.12, 0.44, tx, 0, tz);
    cyl(MAT.linen, 0.33, 0.33, 0.04, tx, 0.44, tz, 28);
    cyl(MAT.white, 0.12, 0.12, 0.02, tx - 0.07, 0.48, tz, 20); ball(MAT.terracotta, 0.06, tx - 0.07, 0.52, tz, 0.6);
    cyl(MAT.white, 0.05, 0.04, 0.09, tx + 0.14, 0.48, tz + 0.07); cyl(MAT.glass, 0.035, 0.03, 0.14, tx + 0.1, 0.48, tz - 0.14);
    ball(MAT.flower, 0.05, tx + 0.0, 0.54, tz - 0.17);
    /* ring light */
    rod(MAT.dark, [x + 0.62, 0, z - 0.2], [x + 0.62, 0.92, z - 0.2], 0.018);
    add(new T.TorusGeometry(0.2, 0.035, 8, 28).translate(x + 0.62, 1.1, z - 0.2), std(0xfff6e2, { emissive: 0xffeecb, emissiveIntensity: 0.7 }));
    const phone = new T.Group();
    const shell = new T.Mesh(new T.BoxGeometry(0.17, 0.29, 0.02), MAT.dark);
    const faceB = new T.Mesh(new T.PlaneGeometry(0.15, 0.27), screenMat(screens.phone));
    faceB.position.z = -0.012; faceB.rotation.y = Math.PI;
    const faceF = faceB.clone(); faceF.position.z = 0.012; faceF.rotation.y = 0;
    phone.add(shell, faceB, faceF);
    world.add(phone);
    put(p, x, z, ry);
    act(p, (p, t) => {
      const up = 0.85 + Math.sin(t * 0.7) * 0.15;
      arms(p, -1.05 * up, -0.9, 0.25);
      p.head.rotation.x = 0.22;
      phone.position.set(x + fx * 0.34, 0.8 + up * 0.06, z + fz * 0.34);
      phone.rotation.set(0.15, 0, Math.sin(t * 0.5) * 0.08);
    });
    station(x + 0.1, z + 0.12, 1.65, 0.85, 0xd3b9a4, {});
    hit(5, 1.5, 1.35, 1.1, x + 0.12, 0.68, z + 0.1);
  }

  /* 6: campaigns: reading results off a large board */
  {
    const x = 4.15, z = 2.35;
    panel(screens.campaign, 0.96, 0.72, x + 0.35, 0.92, z - 0.35, -0.12);
    for (const s of [-0.4, 0.4]) rod(MAT.dark, [x + 0.35 + s, 0, z - 0.38], [x + 0.35 + s * 0.7, 0.62, z - 0.37], 0.018);
    const p = person({ skin: 0xd9a178, hair: 0x1c1a19, top: 0x3c4456, legs: 0xd8c9a8 });
    put(p, x - 0.42, z + 0.12, 2.35);
    act(p, (p, t) => {
      const point = T.MathUtils.smoothstep(Math.sin(t * 0.55), -0.2, 0.4);
      p.arm[0].sh.rotation.x = -1.35 * point; p.arm[0].el.rotation.x = -0.15 - (1 - point) * 0.3;
      p.arm[1].sh.rotation.x = -0.35; p.arm[1].el.rotation.x = -1.2;
      p.head.rotation.y = Math.sin(t * 0.4) * 0.35;
    });
    station(x + 0.08, z - 0.05, 1.62, 0.9, 0xb7b9ad, {});
    hit(6, 1.7, 1.35, 1.0, x + 0.08, 0.68, z - 0.1);
  }
  desk(7, 1.55, 2.7, -0.62, screens.bookings, { skin: 0xb47a52, hair: 0x2a1c12, top: 0x5c8f93, legs: 0x4f5461, long: true }, 0xc6b390);

  const order = stations; /* built in button order */

  for (const [material, list] of bucket) {
    const geo = new T.BufferGeometry();
    for (const [attr, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
      const data = new Float32Array(list.reduce((n, g) => n + g.attributes.position.count * size, 0));
      let at = 0;
      for (const g of list) { if (g.attributes[attr]) data.set(g.attributes[attr].array, at); at += g.attributes.position.count * size; }
      geo.setAttribute(attr, new T.BufferAttribute(data, size));
    }
    list.forEach(g => g.dispose());
    const m = new T.Mesh(geo, material);
    m.castShadow = true;
    m.receiveShadow = true;
    world.add(m);
  }

  /* ---------- body parts, one instanced mesh each ---------- */
  const capsule = (r, len) => new T.CapsuleGeometry(r, len, 3, 8).translate(0, -len / 2, 0);
  const lathe = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 12).scale(1, 1, 0.68);
  const bodyMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const part = (geo, count) => {
    const m = new T.InstancedMesh(geo, bodyMat, count);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    world.add(m);
    return m;
  };
  const N = people.length;
  const body = {
    torso: part(lathe([[0.001, 0], [0.058, 0.005], [0.054, 0.07], [0.076, 0.16], [0.075, 0.2], [0.028, 0.232], [0.001, 0.235]]), N),
    hips: part(lathe([[0.001, -0.035], [0.052, -0.02], [0.062, 0.015], [0.056, 0.045], [0.001, 0.047]]), N),
    head: part(new T.SphereGeometry(0.056, 14, 12).scale(0.92, 1.08, 0.95).translate(0, 0.055, 0), N),
    hair: part(new T.SphereGeometry(0.062, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56).rotateX(-0.35).translate(0, 0.064, -0.006), N),
    longHair: part(new T.CapsuleGeometry(0.043, 0.07, 3, 8).scale(1.15, 1, 0.6).translate(0, 0.02, -0.04), N),
    upper: part(capsule(0.023, 0.115), N * 2), fore: part(capsule(0.018, 0.12), N * 2), hand: part(new T.SphereGeometry(0.021, 8, 8), N * 2),
    thigh: part(capsule(0.033, 0.165), N * 2), shin: part(capsule(0.025, 0.17), N * 2),
    foot: part(new T.BoxGeometry(0.046, 0.026, 0.092).translate(0, -0.185, 0.022), N * 2),
    shadow: (() => { const m = new T.InstancedMesh(blobGeo, blobMat, N); m.frustumCulled = false; world.add(m); return m; })()
  };
  const colour = new T.Color(), ZERO = new T.Matrix4().makeScale(0, 0, 0), mtx = new T.Matrix4(), pos = new T.Vector3(), quat = new T.Quaternion(), scl = new T.Vector3();
  people.forEach((p, i) => {
    const set = (mesh, k, hex) => mesh.setColorAt(k, colour.setHex(hex));
    set(body.torso, i, p.top); set(body.hips, i, p.legs); set(body.head, i, p.skin); set(body.hair, i, p.hair); set(body.longHair, i, p.hair);
    for (let s = 0; s < 2; s++) {
      const k = i * 2 + s;
      set(body.upper, k, p.top); set(body.fore, k, p.skin); set(body.hand, k, p.skin);
      set(body.thigh, k, p.legs); set(body.shin, k, p.legs); set(body.foot, k, 0x4a3d30);
    }
  });
  const drawPeople = () => {
    people.forEach((p, i) => {
      p.root.updateMatrixWorld(true);
      body.torso.setMatrixAt(i, p.spine.matrixWorld);
      body.hips.setMatrixAt(i, p.hips.matrixWorld);
      body.head.setMatrixAt(i, p.head.matrixWorld);
      body.hair.setMatrixAt(i, p.head.matrixWorld);
      body.longHair.setMatrixAt(i, p.dress ? p.head.matrixWorld : ZERO);
      p.arm.forEach((a, s) => {
        body.upper.setMatrixAt(i * 2 + s, a.sh.matrixWorld);
        body.fore.setMatrixAt(i * 2 + s, a.el.matrixWorld);
        body.hand.setMatrixAt(i * 2 + s, a.hand.matrixWorld);
      });
      p.leg.forEach((l, s) => {
        body.thigh.setMatrixAt(i * 2 + s, l.hip.matrixWorld);
        body.shin.setMatrixAt(i * 2 + s, l.knee.matrixWorld);
        body.foot.setMatrixAt(i * 2 + s, l.knee.matrixWorld);
      });
      mtx.compose(pos.copy(p.root.position).setY(0.016), quat.identity(), scl.setScalar(0.34 * p.root.scale.x));
      body.shadow.setMatrixAt(i, mtx);
    });
    for (const k in body) body[k].instanceMatrix.needsUpdate = true;
  };

  /* ---------- camera, pointer and the loop ---------- */
  const view = { half: 7, hh: 3, cy: 0.8, maxPan: 0, el: ELEVATION, narrow: false };
  let yaw = 0, yawGoal = 0, pan = 0, panGoal = 0, active = -1, down = null, mouse = null;
  const target = new T.Vector3();
  let dive = 0, diving = 0, inside = null, busy = false, onScreen = true;
  let framed = null;
  /* the frame follows the courtyard as it turns, so no side is ever cut off */
  function fit(az) {
    if (framed !== null && Math.abs(az - framed) < 0.002) return;
    framed = az;
    const right = new T.Vector3(Math.cos(az), 0, -Math.sin(az));
    const up = new T.Vector3(-Math.sin(az) * Math.sin(view.el), Math.cos(view.el), -Math.cos(az) * Math.sin(view.el));
    /* what has to stay in frame: the base, the roofline and the drone */
    const points = [];
    for (const x of [-6.6, 6.6]) for (const z of [-3.7, 3.9]) points.push([x, -0.75, z], [x, 0.4, z]);
    points.push([0, 3.15, -2.6], [-3, 3.9, -1.5], [3, 3.9, -1.5], [4.6, 1.75, -0.2]);
    let x0 = 99, x1 = -99, y0 = 99, y1 = -99;
    for (const q of points) {
      const v = new T.Vector3(...q), a = v.dot(right), b = v.dot(up);
      x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b);
    }
    view.half = Math.max(Math.max(-x0, x1) + 0.1, ((y1 - y0) / 2 + 0.12) * view.w / view.h);
    view.hh = view.half * view.h / view.w;
    view.cy = (y0 + y1) / 2;
    Object.assign(camera, { left: -view.half, right: view.half, top: view.hh, bottom: -view.hh });
    camera.updateProjectionMatrix();
  }
  const resize = () => {
    if (inside) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    /* phones look down a little more, which makes the whole courtyard taller on screen */
    view.narrow = w < 620;
    view.el = view.narrow ? 0.72 : ELEVATION;
    view.w = w; view.h = h;
    framed = null;
    fit(AZIMUTH + yaw);
    if (calm) requestAnimationFrame(frame);
  };
  const aim = () => {
    const az = AZIMUTH + yaw;
    fit(az);
    const d = dive * dive * (3 - 2 * dive), m = 1 - Math.pow(1 - d, 3);
    camera.position.set(Math.sin(az) * Math.cos(view.el) * 95, Math.sin(view.el) * 95, Math.cos(az) * Math.cos(view.el) * 95);
    if (d) camera.position.addScaledVector(target, m);
    camera.lookAt(target.x * m, target.y * m, target.z * m);
    camera.updateMatrixWorld();
    camera.translateY(view.cy * (1 - m));
    camera.translateX(pan * (1 - m));
    camera.updateMatrixWorld();
    const zoom = 1 + d * d * (Math.max(4, view.half / 1.5) - 1);
    if (camera.zoom !== zoom) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
  };
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  const pick = e => {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const found = ray.intersectObjects(hits, false)[0];
    return found ? found.object.userData.index : -1;
  };

  root.addEventListener("studio:select", e => {
    active = e.detail.i;
    tag.classList.toggle("show", active >= 0);
    if (active < 0) return;
    tag.textContent = e.detail.title;
    panGoal = e.detail.from === "scene" ? panGoal : T.MathUtils.clamp(order[active].x * Math.cos(AZIMUTH), -view.maxPan, view.maxPan);
  });
  canvas.addEventListener("pointerdown", e => { if (!busy) down = { x: e.clientX, y: e.clientY, last: e.clientX, moved: false }; });
  canvas.addEventListener("pointermove", e => {
    if (busy) return;
    if (down) {
      if (Math.abs(e.clientX - down.x) > 7) down.moved = true;
      if (down.moved) {
        const dx = e.clientX - down.last;
        down.last = e.clientX;
        yawGoal -= dx / stage.clientWidth * Math.PI * 1.6;
        canvas.setPointerCapture(e.pointerId);
        mouse = null;
        return;
      }
    }
    if (e.pointerType === "mouse") {
      mouse = e;
      const i = pick(e);
      canvas.style.cursor = i >= 0 ? "pointer" : "";
      /* the choice stays put after the pointer leaves, so the link below can be reached */
      if (i >= 0 && i !== active) root.studioSelect(i, "scene");
    }
  });
  canvas.addEventListener("pointerup", e => {
    if (!busy && down && !down.moved) {
      const i = pick(e);
      if (i >= 0) {
        /* a mouse click steps inside; a finger first shows the description, then a second tap steps inside */
        const go = e.pointerType === "mouse" || i === active;
        root.studioSelect(i, "scene");
        if (go) enter(i);
      }
    }
    down = null;
  });
  canvas.addEventListener("pointercancel", () => { down = null; });
  canvas.addEventListener("pointerleave", () => { if (!busy) mouse = null; });

  /* ---------- stepping inside a part of the work ---------- */
  const loop = () => {
    if (inside) renderer.setAnimationLoop(inside.step);
    else if (calm || busy) { renderer.setAnimationLoop(busy ? frame : null); requestAnimationFrame(frame); }
    else renderer.setAnimationLoop(onScreen ? frame : null);
  };
  const leave = () => {
    if (!busy) return;
    const was = inside;
    inside = null;
    busy = false;
    if (was) { was.close(); stage.prepend(canvas); resize(); }
    previous = 0;
    dive = 0; diving = 0;
    renderer.shadowMap.needsUpdate = true;
    loop();
  };
  const onClose = { request: () => { history.state && history.state.work !== undefined ? history.back() : leave(); } };
  addEventListener("popstate", () => leave());
  /* leaving for a service waits until the page is back in place before gliding to it */
  const work = { service: i => { addEventListener("popstate", () => setTimeout(() => { root.studioSelect(i, "list"); root.studioGo(); }, 60), { once: true }); onClose.request(); } };
  async function enter(i) {
    if (busy) return;
    busy = true;
    down = null; mouse = null;
    root.studioSelect(i, "scene");
    target.set(order[i].x, 0.6, order[i].z);
    /* swing back to the front first, so the camera heads for the entrance and not a rear wall */
    yawGoal = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
    diving = 1;
    history.pushState({ work: i }, "");
    loop();
    try {
      const [module] = await Promise.all([import("./interiors.js?v=1"), new Promise(done => setTimeout(done, calm ? 0 : 1300))]);
      if (!busy || !history.state || history.state.work !== i) return;
      inside = module.open({ renderer, env: scene.environment, calm }, i, "How the work happens", "Still & Stay", onClose, work);
      if (window.__CITY_TEST) root.interior = inside;
      loop();
    } catch (e) {
      console.warn("Work scene unavailable", e);
      onClose.request();
    }
  }
  root.studioEnter = enter;
  root.studioTurn = d => { yawGoal += d; if (calm) requestAnimationFrame(frame); };
  canvas.addEventListener("webglcontextlost", () => root.classList.add("no3d"));

  const point = new T.Vector3();
  let previous = 0, clock = 4, painted = -1;
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - (previous || now)) / 1000));
    previous = now;
    if (!calm) clock += dt;
    const t = clock, k = calm ? 1 : 1 - Math.exp(-dt * 6);
    yaw += (yawGoal - yaw) * k;
    pan += (panGoal - pan) * k;
    if (diving) { dive = calm ? 1 : Math.min(1, dive + dt / 1.4); if (dive === 1) diving = 0; }
    aim();

    drone.position.set(Math.cos(t * 0.26) * 2.6, 3.5 + Math.sin(t * 1.3) * 0.08, -1.5 + Math.sin(t * 0.26) * 0.8);
    drone.rotation.set(Math.sin(t * 0.9) * 0.05, -t * 0.26, Math.sin(t * 1.1) * 0.06);
    rotors.forEach((r, i) => { r.rotation.y = t * 34 + i; });
    droneShadow.position.set(drone.position.x + 0.4, 0.09, drone.position.z + 0.5);
    droneHit.position.copy(drone.position);

    for (const a of actors) a(t);
    drawPeople();
    ripple.offset.set(t * 0.015, -t * 0.05);
    flashMat.emissiveIntensity = !calm && (t % 3.4) < 0.12 ? 2.6 : 0.25;
    const step = Math.floor(t / 1.4);
    if (step !== painted) {
      painted = step;
      screens.bookings.redraw(step); screens.campaign.redraw(step); screens.phone.redraw(step);
    }
    order.forEach((s, i) => {
      s.on += ((i === active ? 1 : 0) - s.on) * k;
      s.halo.material.opacity = s.on * 0.95;
      s.mark.position.y = s.top + Math.sin(t * 2 + i) * 0.035 + s.on * 0.1;
      s.mark.rotation.y = t * 1.2 + i;
      s.mark.scale.setScalar(1 + s.on * 0.7);
    });
    renderer.render(scene, camera);

    if (active >= 0) {
      const s = order[active];
      point.set(s.x, s.top, s.z).project(camera);
      const px = (point.x + 1) / 2 * stage.clientWidth, py = (1 - point.y) / 2 * stage.clientHeight;
      const w = tag.offsetWidth, h = tag.offsetHeight;
      const left = Math.max(0, Math.min(stage.clientWidth - w, px - w / 2)), top = Math.max(0, py - h - 8);
      tag.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`;
    }
  }

  new ResizeObserver(resize).observe(stage);
  resize();
  if (calm) root.addEventListener("studio:select", () => requestAnimationFrame(frame));
  /* only draw while the scene is on screen */
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (inside) return;
    previous = 0;
    renderer.shadowMap.needsUpdate = true;
    loop();
  }).observe(stage);
  if (calm) canvas.addEventListener("pointermove", () => requestAnimationFrame(frame));
  root.classList.add("ready");

  if (window.__CITY_TEST) root.studio3d = { step: frame, enter, leave, renderer, camera, stations: order, hits, people, drone, view, world };
}
