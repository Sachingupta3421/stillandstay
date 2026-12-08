/* Still & Stay: a living coastal hospitality destination (three.js, no other assets) */
import * as T from "./three.module.js";
import { sample, makeState, createSky, clockText, phaseName, hourAt, placeOf, wrap } from "./daylight.js?v=1";

/* ---- Edit property names and categories here ----
   name, category, architecture style, x, z, turn (radians) */
export const PROPERTIES = [
  ["The Heritage Palace",   "Heritage stay",    "heritage", -4.2, -5.0,  0.06],
  ["The Azure House",       "Boutique hotel",   "modern",    3.6, -5.2, -0.05],
  ["Casa Marisol",          "Mediterranean stay","medit",    8.4, -4.4, -0.14],
  ["The Palm Pavilion",     "Tropical resort",  "tropical", -10.2, -4.4, 0.16],
  ["The Terrace Hotel",     "Boutique hotel",   "terraced", 13.2, -3.9, -0.2],
  ["The Fig Tree Inn",      "Independent stay", "inn",     -14.6, -3.2,  0.24],
  ["The Sky Table",         "Rooftop restaurant","rooftop",  0.2, -3.2,  0],
  ["Olive Court",           "Heritage stay",    "court",    -8.0, -1.5,  0.08],
  ["Villa Coralie",         "Coastal villa",    "villa",     5.6, -1.3, -0.08],
  ["The Lantern House",     "Guest house",      "house",    10.4, -1.0, -0.12],
  ["Café Meridian",         "Café",             "cafe",     -3.2, -1.2,  0.06],
  ["The Tide Villas",       "Coastal villa",    "villa2",  -13.2,  0.5,  0.2],
  ["Sandpiper Beach Club",  "Beach club",       "club",     11.6,  2.3, -0.12],
  ["The Lagoon Resort",     "Coastal resort",   "lagoon",  -9.0,   1.9,  0.1]
];

const AZIMUTH = 0.2, ELEVATION = 0.6;

export async function mount(root) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const label = root.querySelector(".city-label");
  /* the sign is painted on a canvas, so the page fonts must be ready first */
  try {
    await Promise.race([Promise.all([document.fonts.load('400 120px "Bodoni Moda"'), document.fonts.load('400 60px "Jost"')]), new Promise(done => setTimeout(done, 600))]);
  } catch (e) { /* fall back to a serif */ }

  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const small = Math.min(innerWidth, innerHeight) < 620;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  const canvas = renderer.domElement;
  root.prepend(canvas);

  const scene = new T.Scene();
  scene.fog = new T.Fog(0xf1efe8, 96, 142);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 220);
  const time = { value: 0 };
  /* the hour of the day drives everything that follows; the animation clock is separate and never stops for it */
  const day = sample(10, makeState());
  const sky = createSky();
  const seaLight = { uGlint: { value: new T.Color() }, uGlintX: { value: 0 }, uFlash: { value: new T.Color() }, uFlashX: { value: 0 } };

  /* a small painted sky gives glass and water something soft to reflect */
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
  const hemi = new T.HemisphereLight(0xdde9f8, 0x8f7a54, 0.85);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffe4b8, 2.6);
  sun.position.set(-18, 24, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, near: 2, far: 90 });
  scene.add(sun);

  const world = new T.Group();
  scene.add(world);
  let signFace;

  /* ---------- helpers ---------- */
  let seed = 11;
  const rand = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const canvasTex = (w, h, draw, repeat) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };
  const speckle = (base, dots, n) => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      g.fillStyle = dots[i % dots.length];
      g.fillRect(rand(0, w), rand(0, h), rand(1, 3), rand(1, 3));
    }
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
  const planks = canvasTex(64, 64, g => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 64);
    for (let x = 0; x < 64; x += 8) { g.fillStyle = "rgba(60,35,10,.3)"; g.fillRect(x, 0, 1.2, 64); }
  }, true);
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
    stone: std(0xd9cbb0, { map: plaster }), paving: std(0xd3c4a6, { map: plaster }), wood: std(0xa87a50, { map: planks, roughness: 0.75 }),
    dark: std(0x4a3d30), metal: std(0xcfc6b4, { roughness: 0.35, metalness: 0.6 }), white: std(0xf6f1e6), brass: std(0xb4925c, { roughness: 0.3, metalness: 0.75 }),
    rail: std(0xcfe3e6, { roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.38 }),
    hedge: std(0x4e6b3c, { map: plaster }), lawn: std(0x8a9e61, { map: plaster }), cushion: std(0xf3ead8), terracotta: std(0xb56a4a)
  };

  /* geometry is gathered per material and merged, which keeps draw calls low */
  const bucket = () => new Map();
  const into = (b, geo, material) => {
    if (!b.has(material)) b.set(material, []);
    b.get(material).push(geo.index ? geo.toNonIndexed() : geo);
  };
  const flush = (b, parent, cast = true) => {
    for (const [material, list] of b) {
      const geo = new T.BufferGeometry();
      for (const [attr, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
        const data = new Float32Array(list.reduce((n, g) => n + g.attributes.position.count * size, 0));
        let at = 0;
        for (const g of list) {
          if (g.attributes[attr]) data.set(g.attributes[attr].array, at);
          at += g.attributes.position.count * size;
        }
        geo.setAttribute(attr, new T.BufferAttribute(data, size));
      }
      list.forEach(g => g.dispose());
      const m = new T.Mesh(geo, material);
      m.castShadow = cast && !material.transparent;
      m.receiveShadow = true;
      parent.add(m);
    }
  };
  const scenery = bucket();
  const at = (geo, x, y, z, ry = 0) => { if (ry) geo.rotateY(ry); return geo.translate(x, y, z); };
  const slabGeo = (w, h, d, x, y, z, ry = 0) => at(new T.BoxGeometry(w, h, d), x, y + h / 2, z, ry);
  const sbox = (material, w, h, d, x, y, z, ry = 0) => into(scenery, slabGeo(w, h, d, x, y, z, ry), material);
  const decals = [];
  const decal = (x, z, w, d, y = 0.034) => decals.push([x, y, z, w, d]);

  /* ---------- ground ---------- */
  const outline = (x0, x1, z0, z1, r, wobble = 0) => {
    const pts = [], corners = [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]];
    for (const [cx, cz, q] of corners) for (let i = 0; i <= 10; i++) {
      const a = (q + i / 10) * Math.PI / 2, k = r + (wobble ? Math.sin(a * 7 + q * 2) * wobble : 0);
      pts.push(new T.Vector2(cx + Math.cos(a) * k, -(cz + Math.sin(a) * k)));
    }
    return new T.Shape(pts);
  };
  const slab = (shape, top, depth, material) => {
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.08, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2).translate(0, top - depth - 0.08, 0);
    const m = new T.Mesh(g, material);
    m.receiveShadow = true;
    world.add(m);
  };
  const grassTex = speckle("#8fa263", ["rgba(60,90,30,.35)", "rgba(200,200,120,.3)", "rgba(80,110,40,.25)"], 1400);
  grassTex.repeat.set(0.18, 0.18);
  const earth = std(0x9a7c5a, { map: plaster });
  slab(outline(-18, 18, -9.6, 11, 4.5), -0.42, 0.8, std(0x2b6675, { roughness: 0.5 }));
  slab(outline(-18, 18, -9.6, 4.4, 3.4, 0.12), 0, 0.42, [std(0xffffff, { map: grassTex, roughness: 0.95 }), earth]);

  /* the shoreline curve, shared by the sand, the water shader and the walkers */
  const shore = x => 6.7 + Math.sin(x * 0.2) * 0.75 + Math.sin(x * 0.55 + 1.3) * 0.22;
  const SHORE_GLSL = "float shoreZ(float x){return 6.7+sin(x*0.2)*0.75+sin(x*0.55+1.3)*0.22;}";
  const sandTop = x => 3.25 + Math.sin(x * 0.31 + 2) * 0.35;
  const sandY = (x, z) => 0.035 - 0.3 * T.MathUtils.smoothstep(z, shore(x) - 1.1, shore(x) + 0.7);
  {
    const NX = 150, NZ = 16, pos = [], col = [], uv = [], idx = [];
    const dry = new T.Color(0xe7d3ab), wet = new T.Color(0xb79a70), c = new T.Color();
    for (let i = 0; i <= NX; i++) {
      const x = -17.7 + i / NX * 35.4;
      const end = Math.min(1, (17.7 - Math.abs(x)) / 2.2);
      for (let j = 0; j <= NZ; j++) {
        const z = sandTop(x) + (shore(x) + 0.9 - sandTop(x)) * (j / NZ) * (0.55 + 0.45 * Math.sqrt(Math.max(0, end)));
        pos.push(x, sandY(x, z), z);
        c.copy(dry).lerp(wet, T.MathUtils.smoothstep(z, shore(x) - 0.9, shore(x) - 0.15));
        col.push(c.r, c.g, c.b);
        uv.push(x * 0.35, z * 0.35);
      }
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const a = i * (NZ + 1) + j, b = a + NZ + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const sandTex = speckle("#ffffff", ["rgba(150,115,60,.2)", "rgba(255,255,255,.6)"], 1600);
    const m = new T.Mesh(g, std(0xffffff, { map: sandTex, vertexColors: true, roughness: 1 }));
    m.receiveShadow = true;
    world.add(m);
  }

  /* ---------- ocean: waves, depth colour and foam on the GPU ---------- */
  {
    const geo = new T.PlaneGeometry(36.2, 6.6, 200, 60).rotateX(-Math.PI / 2).translate(0, 0, 7.8);
    const sea = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.05, transparent: true });
    sea.envMapIntensity = 1.5;
    sea.onBeforeCompile = s => {
      s.uniforms.uTime = time;
      Object.assign(s.uniforms, seaLight);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", `#include <common>
          uniform float uTime; varying vec3 vP; varying float vD; ${SHORE_GLSL}
          float waveH(vec2 p){
            float d=p.y-shoreZ(p.x), k=smoothstep(0.1,2.2,d);
            return k*(sin(d*3.1+uTime*1.5+sin(p.x*0.5)*1.2)*0.055+sin(p.x*1.7+p.y*2.3-uTime*1.1)*0.025+sin(p.x*3.9-p.y*1.4+uTime*1.9)*0.012);
          }`)
        .replace("#include <beginnormal_vertex>", `vec2 wp=position.xz; float e=0.08;
          vec3 objectNormal=normalize(vec3(waveH(wp-vec2(e,0.))-waveH(wp+vec2(e,0.)), 2.*e, waveH(wp-vec2(0.,e))-waveH(wp+vec2(0.,e))));`)
        .replace("#include <begin_vertex>", `vec3 transformed=position; transformed.y=-0.19+waveH(position.xz);
          vP=transformed; vD=position.z-shoreZ(position.x);`);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>
          uniform float uTime, uGlintX, uFlashX; uniform vec3 uGlint, uFlash; varying vec3 vP; varying float vD;
          float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
          float nz(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
        .replace("#include <color_fragment>", `
          /* the water's edge runs up the sand and draws back */
          float run=sin(uTime*0.85+vP.x*0.35)*0.22+sin(uTime*0.47+vP.x*1.1)*0.07-0.2;
          float d=vD-run;
          if(d<0.0) discard;
          /* rounded front corners, matching the base */
          vec2 q=vec2(abs(vP.x)-13.6, vP.z-6.6);
          if(q.x>0. && q.y>0. && length(q)>4.5) discard;
          vec3 shallow=vec3(0.30,0.66,0.64), mid=vec3(0.055,0.36,0.46), deep=vec3(0.012,0.14,0.27);
          vec3 w=mix(shallow,mid,smoothstep(0.1,1.7,vD)); w=mix(w,deep,smoothstep(1.4,4.0,vD));
          w*=0.92+0.16*nz(vP.xz*0.9+vec2(uTime*0.05,0.));
          float n=nz(vP.xz*5.+vec2(uTime*0.35,-uTime*0.22))*0.65+nz(vP.xz*12.-uTime*0.3)*0.35;
          float edge=(1.-smoothstep(0.02,0.34,d))*smoothstep(0.18,0.55,n+0.25*(1.-d*3.));
          float phase=fract(vD*0.62+uTime*0.17+nz(vec2(vP.x*0.45,0.))*0.35);
          float crest=smoothstep(0.80,0.93,phase)*(1.-smoothstep(0.93,1.0,phase));
          crest*=(1.-smoothstep(0.7,2.5,vD))*smoothstep(0.36,0.66,n);
          float glint=pow(nz(vP.xz*7.+vec2(uTime*0.5,uTime*0.3))*nz(vP.xz*11.-uTime*0.4),5.)*smoothstep(0.8,2.5,vD);
          float foam=clamp(edge+crest,0.,1.);
          diffuseColor.rgb=mix(w,vec3(0.96,0.97,0.95),foam)+glint*1.6;
          diffuseColor.a=mix(0.62,1.0,smoothstep(0.0,0.9,d))+foam*0.4;`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          float spark=smoothstep(0.52,0.82,nz(vP.xz*vec2(2.6,8.)+vec2(uTime*0.6,-uTime*0.5))*0.6+nz(vP.xz*vec2(6.,17.)-uTime*0.7)*0.4);
          float wide=0.7+vD*0.55;
          float lane=exp(-pow((vP.x-uGlintX)/wide,2.)), burst=exp(-pow((vP.x-uFlashX)/(wide*1.8),2.));
          totalEmissiveRadiance+=(uGlint*lane+uFlash*burst)*(spark+0.06)*smoothstep(0.05,0.9,vD);`);
    };
    const m = new T.Mesh(geo, sea);
    m.receiveShadow = true;
    world.add(m);
  }

  /* ---------- river, pools and ripples ---------- */
  const ripple = canvasTex(128, 128, g => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "rgba(0,70,90,.28)"; g.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = rand(0, 128), y = rand(0, 128);
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 5, x + 18, y); g.stroke();
    }
  }, true);
  const waterMat = std(0x55b3b4, { map: ripple, roughness: 0.1, metalness: 0.15 });
  const poolMat = waterMat.clone();
  poolMat.emissive.setHex(0x2fc4d4);
  poolMat.emissiveIntensity = 0;
  const poolSpots = [];
  const ribbon = (curve, width, y, material, steps = 90, yAt) => {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, p = curve.getPoint(u), t = curve.getTangent(u), w = width / 2;
      for (const s of [-1, 1]) {
        const x = p.x + t.z * w * s, z = p.z - t.x * w * s;
        pos.push(x, yAt ? yAt(x, z) : y, z);
        uv.push(s > 0 ? 1 : 0, u * curve.getLength() / width);
      }
      if (i < steps) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const first = g.attributes.normal.getY(0);
    if (first < 0) { g.setIndex(idx.reverse()); g.computeVertexNormals(); }
    const m = new T.Mesh(g, material);
    m.receiveShadow = true;
    world.add(m);
    return m;
  };
  const V = (x, z) => new T.Vector3(x, 0, z);
  const spline = pts => new T.CatmullRomCurve3(pts.map(p => V(...p)));
  const river = spline([[-6.4, -8.4], [-7.2, -5.6], [-5.8, -3], [-6.1, -0.4], [-5.2, 1.6], [-5.6, 3.6], [-5.2, 5.2], [-5.3, 6.4]]);
  ribbon(river, 0.92, 0.012, MAT.stone, 90, (x, z) => z > sandTop(x) ? sandY(x, z) + 0.008 : 0.012);
  ribbon(river, 0.66, 0.026, waterMat, 90, (x, z) => z > sandTop(x) ? sandY(x, z) + 0.022 : 0.026);

  /* promenade, boardwalk and garden paths */
  const promZ = x => 0.55 + Math.sin(x * 0.17) * 0.4;
  const prom = spline(Array.from({ length: 13 }, (_, i) => [-16.8 + i * 2.8, promZ(-16.8 + i * 2.8)]));
  ribbon(prom, 0.82, 0.032, std(0xc9b692, { map: plaster }));
  const board = spline(Array.from({ length: 13 }, (_, i) => [-16.2 + i * 2.7, sandTop(-16.2 + i * 2.7) - 0.05]));
  ribbon(board, 0.52, 0.05, MAT.wood);
  for (const [, , style, x, z] of PROPERTIES) if (z < -0.5 && style !== "rooftop")
    ribbon(spline([[x, z + 0.9], [x * 0.98 + 0.15, (z + promZ(x)) / 2 + 0.4], [x, promZ(x)]]), 0.34, 0.028, MAT.paving, 20);
  for (const x of [-13, -3.4, 2.6, 8.2, 14.2])
    ribbon(spline([[x, promZ(x)], [x + 0.15, sandTop(x) - 0.05]]), 0.34, 0.03, MAT.paving, 12);
  /* footbridges over the river */
  for (const z of [promZ(-5.8), sandTop(-5.5) - 0.05]) {
    const x = river.getPoints(200).reduce((a, p) => Math.abs(p.z - z) < Math.abs(a.z - z) ? p : a).x;
    sbox(MAT.wood, 1.3, 0.06, 0.72, x, 0.07, z);
    for (const s of [-0.36, 0.36]) {
      sbox(MAT.dark, 1.3, 0.035, 0.035, x, 0.3, z + s);
      for (let i = -2; i <= 2; i++) sbox(MAT.dark, 0.035, 0.2, 0.035, x + i * 0.31, 0.12, z + s);
    }
  }

  /* the central plaza */
  sbox(MAT.stone, 6.8, 0.04, 2.5, 0.2, 0.012, 1.9);
  for (let i = -3; i <= 3; i++) sbox(MAT.paving, 0.06, 0.006, 2.4, 0.2 + i * 0.9, 0.052, 1.9);

  /* ---------- brand monument ---------- */
  const signGroup = new T.Group();
  signGroup.position.set(0.2, 0.05, 2.35);
  signGroup.rotation.y = AZIMUTH;
  world.add(signGroup);
  {
    const art = canvasTex(1536, 448, (g, w, h) => {
      g.fillStyle = "#1e2b47"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#c9ab74"; g.lineWidth = 5; g.strokeRect(22, 22, w - 44, h - 44);
      g.textAlign = "center"; g.textBaseline = "alphabetic";
      g.fillStyle = "#ecd6a4";
      g.font = '400 208px "Bodoni Moda", Didot, Georgia, serif';
      const fit = Math.min(1, (w - 140) / g.measureText("STILL & STAY").width);
      g.save(); g.translate(w / 2, 258); g.scale(fit, 1); g.fillText("STILL & STAY", 0, 0); g.restore();
      g.font = '400 82px "Jost", Futura, sans-serif';
      if ("letterSpacing" in g) g.letterSpacing = "12px";
      g.fillStyle = "#f4ead4";
      g.fillText("stillandstay.in", w / 2, 380);
    });
    signFace = new T.MeshBasicMaterial({ map: art, toneMapped: false, fog: false });
    const face = new T.Mesh(new T.PlaneGeometry(6, 1.75), signFace);
    face.position.set(0, 1.16, 0.13);
    const stone = new T.Mesh(new T.BoxGeometry(6.22, 1.97, 0.22), MAT.brass);
    stone.position.y = 1.16;
    const plinth = new T.Mesh(new T.BoxGeometry(6.7, 0.2, 0.7), MAT.stone);
    plinth.position.y = 0.1;
    stone.castShadow = plinth.castShadow = true;
    const reverse = face.clone();
    reverse.position.z = -0.13;
    reverse.rotation.y = Math.PI;
    signGroup.add(plinth, stone, face, reverse);
  }

  /* ---------- instanced planting and furniture ---------- */
  const kits = {};
  const inst = (name, geo, material, o = {}) => (kits[name] = { geo, material, list: [], ...o });
  const put = (name, x, y, z, ry = 0, s = 1, color) => kits[name].list.push([x, y, z, ry, s, color]);
  const sway = (material, amount) => {
    material.onBeforeCompile = s => {
      s.uniforms.uTime = time;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;
          float k=max(position.y,0.0)*${amount.toFixed(3)};
          transformed.x+=(sin(uTime*1.15+ph)+sin(uTime*2.3+ph*1.4)*0.35)*k;
          transformed.z+=cos(uTime*0.9+ph)*k*0.6;`);
    };
    return material;
  };
  const merge = list => {
    const b = bucket(), g = new T.Group(), key = MAT.white;
    list.forEach(x => into(b, x, key));
    flush(b, g);
    return g.children[0].geometry;
  };
  /* palm: curved trunk with drooping fronds */
  {
    const trunk = [];
    for (let i = 0; i < 6; i++) trunk.push(at(new T.CylinderGeometry(0.052 - i * 0.004, 0.062 - i * 0.004, 0.24, 7), 0.012 * i * i * 0.35, 0.12 + i * 0.22, 0));
    inst("palmTrunk", merge(trunk), std(0x8d6c4a, { map: planks }));
    const fronds = [];
    for (let f = 0; f < 9; f++) {
      const g = new T.PlaneGeometry(0.82, 0.24, 8, 2).rotateX(-Math.PI / 2).translate(0.41, 0, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / 0.82, edge = Math.abs(p.getZ(i)) > 0.01;
        p.setZ(i, p.getZ(i) * Math.sin(Math.PI * Math.min(0.95, u * 0.85 + 0.1)) * (edge && Math.round(u * 8) % 2 ? 0.45 : 1));
        p.setY(i, Math.sin(u * 2.2) * 0.2 - u * u * 0.24 - (edge ? 0.035 : 0));
      }
      g.computeVertexNormals();
      fronds.push(g.rotateY(f * 0.698 + (f % 2) * 0.2).translate(0.15, 1.36 + (f % 3) * 0.03, 0));
    }
    inst("palmLeaves", merge(fronds), sway(new T.MeshStandardMaterial({ color: 0x6f8c45, roughness: 0.75, side: T.DoubleSide }), 0.028));
  }
  const crown = (r, detail) => {
    const g = new T.IcosahedronGeometry(r, detail), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + Math.sin(v.x * 23) * Math.sin(v.y * 19) * Math.sin(v.z * 29) * 0.28;
      v.multiplyScalar(k);
      p.setXYZ(i, v.x, v.y, v.z);
      v.normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  };
  inst("trunk", new T.CylinderGeometry(0.03, 0.045, 0.34, 6).translate(0, 0.17, 0), std(0x7a5b3d));
  inst("leaf", merge([crown(0.25, 2).translate(0, 0.5, 0), crown(0.17, 2).translate(0.17, 0.4, 0.04), crown(0.16, 2).translate(-0.15, 0.42, -0.05)]),
    sway(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), 0.016));
  inst("hill", merge([crown(0.25, 1).translate(0, 0.5, 0), crown(0.17, 0).translate(0.17, 0.4, 0.04)]),
    new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), { shadow: false });
  inst("cypress", new T.LatheGeometry([[0.001, 0.06], [0.13, 0.22], [0.16, 0.48], [0.1, 0.86], [0.001, 1.15]].map(p => new T.Vector2(...p)), 10),
    sway(new T.MeshStandardMaterial({ color: 0x49633f, roughness: 0.95 }), 0.012));
  inst("shrub", crown(0.13, 1).translate(0, 0.08, 0), std(0xffffff, { roughness: 1 }));
  inst("flower", new T.IcosahedronGeometry(0.036, 0), std(0xffffff), { shadow: false });
  inst("rock", crown(0.16, 0).scale(1.3, 0.6, 1), std(0xa89d8a, { flatShading: true }));
  {
    const canopy = new T.ConeGeometry(0.5, 0.2, 12, 1, true).translate(0, 0.88, 0);
    inst("umbrella", canopy, std(0xffffff, { side: T.DoubleSide }));
    inst("pole", new T.CylinderGeometry(0.014, 0.014, 0.86, 6).translate(0, 0.43, 0), MAT.metal);
    inst("lounger", merge([slabGeo(0.24, 0.05, 0.56, 0, 0.1, 0.04), at(new T.BoxGeometry(0.24, 0.05, 0.28).rotateX(0.75), 0, 0.21, -0.32),
      ...[-0.09, 0.09].flatMap(x => [-0.18, 0.26].map(z => slabGeo(0.025, 0.1, 0.025, x, 0, z)))]), MAT.cushion);
    inst("towel", new T.BoxGeometry(0.2, 0.012, 0.28).translate(0, 0.158, 0.14), std(0xffffff));
    inst("table", merge([at(new T.CylinderGeometry(0.17, 0.17, 0.025, 14), 0, 0.27, 0), at(new T.CylinderGeometry(0.016, 0.016, 0.27, 6), 0, 0.135, 0),
      at(new T.CylinderGeometry(0.03, 0.025, 0.06, 8), 0.05, 0.31, 0)]), MAT.white);
    inst("chair", merge([slabGeo(0.15, 0.03, 0.15, 0, 0.15, 0), slabGeo(0.15, 0.2, 0.025, 0, 0.17, -0.075),
      ...[-0.06, 0.06].flatMap(x => [-0.06, 0.06].map(z => slabGeo(0.018, 0.15, 0.018, x, 0, z)))]), std(0x8a6844));
    inst("lamp", new T.SphereGeometry(0.045, 10, 8).translate(0, 0.62, 0), new T.MeshBasicMaterial({ color: 0xffe2a0 }), { shadow: false });
    inst("lampPost", new T.CylinderGeometry(0.014, 0.02, 0.6, 6).translate(0, 0.3, 0), MAT.dark);
  }
  const GREEN = [0x5f7f42, 0x77904c, 0x4c6e45, 0x8c9a55];
  const CANVAS = [0xf5efe2, 0xc9764f, 0xf5efe2, 0x2f6d80, 0xd9bd84];
  const palm = (x, z, s = rand(0.8, 1.05), y = 0) => { const r = rand(0, 6.3); put("palmTrunk", x, y, z, r, s); put("palmLeaves", x, y, z, r, s); decal(x, z, 0.7 * s, 0.7 * s, y + 0.036); };
  const tree = (x, z, s = rand(0.8, 1.25), y = 0) => { put("trunk", x, y, z, 0, s); put("leaf", x, y, z, rand(0, 6.3), s, GREEN[Math.floor(rand(0, 4))]); decal(x, z, 0.75 * s, 0.7 * s, y + 0.036); };
  const shrub = (x, z, s = rand(0.7, 1.2), y = 0) => put("shrub", x, y, z, rand(0, 6.3), s, GREEN[Math.floor(rand(0, 4))]);
  const flowers = (x, z, color, n = 14, y = 0.05, rx = 0.36, rz = 0.22) => { for (let i = 0; i < n; i++) put("flower", x + rand(-rx, rx), y, z + rand(-rz, rz), 0, rand(0.7, 1.2), color); };
  const lamp = (x, z) => { put("lampPost", x, 0, z); put("lamp", x, 0, z); };
  const cafeSet = (x, z, y = 0.03, shade) => {
    put("table", x, y, z, 0, 1.2);
    put("chair", x - 0.3, y, z, Math.PI / 2, 1.25);
    put("chair", x + 0.3, y, z, -Math.PI / 2, 1.25);
    if (shade !== undefined) { put("pole", x, y, z); put("umbrella", x, y, z, 0, 0.9, shade); }
  };

  /* ---------- hills behind the town ---------- */
  const hills = [[-13.6, -7.2, 3.2, 1.7], [-9.4, -7.7, 3.0, 2.3], [-2.6, -8.1, 3.8, 1.9], [2.4, -8.2, 3.4, 2.6], [7.8, -7.8, 3.6, 1.9], [13, -7.0, 3.1, 1.5]];
  const hillY = (x, z) => Math.max(0, ...hills.map(([hx, hz, r, h]) => {
    const d = Math.hypot((x - hx) / r, (z - hz) / (r * 0.52));
    return d < 1 ? h * Math.pow(1 - d * d, 1.5) : 0;
  }));
  {
    const g = new T.PlaneGeometry(33, 5, 200, 40).rotateX(-Math.PI / 2).translate(0, 0, -7.2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = hillY(x, z);
      p.setY(i, h > 0 ? h * (1 + Math.sin(x * 2.7) * Math.sin(z * 3.1) * 0.07) - 0.01 : -0.6);
    }
    g.computeVertexNormals();
    const m = new T.Mesh(g, std(0x7f935c, { map: grassTex }));
    m.castShadow = m.receiveShadow = true;
    world.add(m);
  }
  for (let i = 0; i < 520; i++) {
    const x = rand(-16, 16), z = rand(-9.2, -5.9), y = hillY(x, z);
    if (y < 0.05 && (Math.abs(x + 6.4) < 0.8)) continue;
    const s = rand(0.55, 1);
    if (rand() < 0.22) put("cypress", x, y - 0.05, z, 0, s * 0.8);
    else put("hill", x, y - 0.22 * s, z, rand(0, 6.3), s, [0x4f6f38, 0x66823f, 0x3f5f3b, 0x778645][Math.floor(rand(0, 4))]);
  }

  /* ---------- hotels ---------- */
  const buildings = [], hits = [];
  const roofSpots = {};

  function architecture([name, category, style, x, z, turn], index) {
    const group = new T.Group();
    group.position.set(x, 0, z);
    group.rotation.y = turn;
    world.add(group);
    const b = bucket();
    const glass = new T.MeshStandardMaterial({ color: 0x4d6b7a, roughness: 0.06, metalness: 0.55, emissive: 0xffb64d, emissiveIntensity: 0 });
    glass.envMapIntensity = 1.8;
    const glow = new T.MeshStandardMaterial({ color: 0xf5e3bd, emissive: 0xffb24a, emissiveIntensity: 0.22, roughness: 0.6 });
    let top = 0, wide = 0, deep = 0;
    const add = (geo, m) => {
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      top = Math.max(top, bb.max.y);
      wide = Math.max(wide, Math.abs(bb.min.x), bb.max.x);
      deep = Math.max(deep, Math.abs(bb.min.z), bb.max.z);
      into(b, geo, m);
    };
    const box = (m, w, h, d, px, py, pz, ry = 0) => add(slabGeo(w, h, d, px, py, pz, ry), m);
    const cyl = (m, rt, rb, h, px, py, pz, seg = 24) => add(at(new T.CylinderGeometry(rt, rb, h, seg), px, py + h / 2, pz), m);
    const dome = (m, r, px, py, pz, squash = 1) => {
      add(at(new T.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, squash, 1), px, py, pz), m);
      cyl(MAT.brass, 0.012, 0.024, r * 0.7, px, py + r * squash * 0.95, pz, 8);
    };
    const wallM = c => std(c, { map: plaster });
    const roofM = c => std(c, { map: tiles, roughness: 0.7 });
    /* pitched (hip) roof with eaves */
    const hip = (m, w, d, h, px, py, pz) => {
      const o = 0.14, a = w / 2 + o, c = d / 2 + o, r = Math.max(0.01, a - c);
      const P = [[-a, 0, -c], [a, 0, -c], [a, 0, c], [-a, 0, c], [-r, h, 0], [r, h, 0]];
      const F = [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [2, 1, 5], [0, 3, 4]];
      const pos = [], uv = [];
      for (const f of F) for (const i of f) { pos.push(P[i][0] + px, P[i][1] + py, P[i][2] + pz); uv.push((P[i][0] + P[i][2] * 0.3) * 0.5, (P[i][1] + Math.abs(P[i][2]) * 0.5) * 0.7); }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      add(g, m);
      box(MAT.stone, w + o * 2, 0.05, d + o * 2, px, py - 0.05, pz);
    };
    /* framed windows on the front and both sides */
    const windows = (w, h, d, px, py, pz, floors, nx, nz, o = {}) => {
      const fh = h / floors;
      const one = (cx, cy, cz, ww, wh, ry) => {
        const place = (m, gw, gh, gd, off, dy) => add(slabGeo(gw, gh, gd, 0, 0, off).rotateY(ry).translate(cx, cy + dy, cz), m);
        place(o.frame || MAT.white, ww + 0.07, wh + 0.07, 0.04, 0.012, -0.035);
        place(glass, ww, wh, 0.03, 0.032, 0);
        place(MAT.white, 0.016, wh, 0.012, 0.05, 0);
        place(MAT.stone, ww + 0.1, 0.03, 0.09, 0.045, -0.065);
        if (o.arch) add(new T.CircleGeometry(ww / 2, 14, 0, Math.PI).translate(0, 0, 0.052).rotateY(ry).translate(cx, cy + wh, cz), glass);
        if (o.shutters) for (const s of [-1, 1]) place0(o.shutters, ww * 0.36, wh, s * (ww * 0.72), ry, cx, cy, cz);
      };
      const place0 = (m, gw, gh, offX, ry, cx, cy, cz) => add(slabGeo(gw, gh, 0.025, offX, 0, 0.035).rotateY(ry).translate(cx, cy, cz), m);
      for (let f = 0; f < floors; f++) {
        const wy = py + f * fh + fh * 0.2, wh = fh * (o.tall ? 0.66 : 0.52);
        for (let i = 0; i < nx; i++) for (const [side, ry] of [[1, 0], [-1, Math.PI]]) one(px - w / 2 + (i + 0.5) * w / nx, wy, pz + side * d / 2, w / nx * (o.wide || 0.46), wh, ry);
        for (let i = 0; i < nz; i++) for (const s of [-1, 1])
          one(px + s * w / 2, wy, pz - d / 2 + (i + 0.5) * d / nz, d / nz * (o.wide || 0.46), wh, s * Math.PI / 2);
      }
    };
    const block = (m, w, h, d, px, py, pz, floors, nx, nz, o = {}) => {
      box(m, w, h, d, px, py, pz);
      windows(w, h, d, px, py, pz, floors, nx, nz, o);
      box(MAT.stone, w + 0.09, 0.07, d + 0.09, px, py + h, pz);
    };
    const balcony = (w, px, py, pz) => {
      box(MAT.stone, w, 0.05, 0.3, px, py, pz + 0.15);
      box(MAT.rail, w, 0.17, 0.015, px, py + 0.05, pz + 0.29);
      box(MAT.brass, w, 0.018, 0.028, px, py + 0.22, pz + 0.29);
      for (const s of [-1, 1]) box(MAT.rail, 0.015, 0.17, 0.28, px + s * w / 2, py + 0.05, pz + 0.15);
    };
    const door = (px, py, pz, w = 0.34, h = 0.46, canopy) => {
      box(MAT.stone, w + 0.12, h + 0.08, 0.06, px, py, pz);
      box(glow, w, h, 0.04, px, py, pz + 0.03);
      box(MAT.dark, 0.018, h, 0.012, px, py, pz + 0.055);
      box(MAT.stone, w + 0.35, 0.05, 0.28, px, 0.0, pz + 0.16);
      if (canopy) add(at(new T.BoxGeometry(w + 0.34, 0.035, 0.36).rotateX(0.2), px, py + h + 0.14, pz + 0.18), canopy);
    };
    const parapet = (m, w, d, px, py, pz) => {
      for (const s of [-1, 1]) { box(m, w, 0.14, 0.07, px, py, pz + s * (d / 2 - 0.035)); box(m, 0.07, 0.14, d, px + s * (w / 2 - 0.035), py, pz); }
    };
    const pool = (w, d, px, pz, py = 0) => {
      box(MAT.stone, w + 0.34, 0.07, d + 0.34, px, py, pz);
      box(poolMat, w, 0.022, d, px, py + 0.065, pz);
      const [gx, gz] = local(px, pz); poolSpots.push([gx, py + 0.1, gz, Math.max(w, d)]);
    };
    const pergola = (w, d, px, py, pz) => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(MAT.wood, 0.045, 0.42, 0.045, px + sx * w / 2, py, pz + sz * d / 2);
      for (let i = 0; i <= 6; i++) box(MAT.wood, 0.035, 0.03, d + 0.18, px - w / 2 + i * w / 6, py + 0.42, pz);
    };
    /* world position of a point on this building, for planting and people */
    const local = (px, pz) => [x + px * Math.cos(turn) + pz * Math.sin(turn), z - px * Math.sin(turn) + pz * Math.cos(turn)];
    const garden = (px, pz, kind, s) => { const [a, c] = local(px, pz); kind(a, c, s); };
    const rooftopSet = (px, py, pz, shade) => { const [a, c] = local(px, pz); roofSpots[style] ||= []; roofSpots[style].push([a, py, c, index]);
      const place = (m, geo) => add(geo.translate(px, py, pz), m);
      place(MAT.white, new T.CylinderGeometry(0.16, 0.16, 0.025, 14).translate(0, 0.26, 0));
      place(MAT.metal, new T.CylinderGeometry(0.014, 0.014, 0.26, 6).translate(0, 0.13, 0));
      if (shade) { place(MAT.metal, new T.CylinderGeometry(0.012, 0.012, 0.82, 6).translate(0, 0.41, 0)); place(shade, new T.ConeGeometry(0.42, 0.17, 12).translate(0, 0.86, 0)); } };

    switch (style) {
      case "heritage": {
        const w = wallM(0xe6c9a4), r = std(0xb9763f, { roughness: 0.55, map: plaster });
        box(MAT.stone, 5.0, 0.22, 2.5, 0, 0, 0);
        block(w, 3.0, 1.9, 1.7, 0, 0.22, 0, 3, 6, 3, { arch: true });
        for (const s of [-1, 1]) {
          block(w, 0.95, 1.4, 1.6, s * 1.97, 0.22, -0.05, 2, 2, 3, { arch: true });
          cyl(w, 0.3, 0.33, 2.35, s * 1.5, 0.22, 0.78, 10);
          cyl(MAT.stone, 0.37, 0.37, 0.09, s * 1.5, 2.57, 0.78, 10);
          dome(r, 0.33, s * 1.5, 2.66, 0.78, 1.15);
          dome(r, 0.34, s * 1.97, 1.69, -0.05, 0.8);
          parapet(w, 0.95, 1.6, s * 1.97, 1.69, -0.05);
        }
        parapet(w, 3.0, 1.7, 0, 2.19, 0);
        cyl(w, 0.74, 0.74, 0.46, 0, 2.19, -0.05, 28);
        dome(r, 0.74, 0, 2.65, -0.05, 1.05);
        for (let i = -3; i <= 3; i++) cyl(MAT.white, 0.045, 0.05, 0.62, i * 0.32, 0.22, 1.12, 10);
        box(MAT.stone, 2.2, 0.1, 0.45, 0, 0.84, 1.03);
        balcony(1.4, 0, 1.52, 0.85);
        door(0, 0.22, 0.86, 0.42, 0.52);
        for (const s of [-1, 1]) { garden(s * 2.3, 1.45, palm, 1.05); garden(s * 1.5, 1.5, (a, c) => flowers(a, c, 0xc4607a, 20)); }
        break;
      }
      case "modern": {
        const w = wallM(0xf4efe4);
        box(MAT.stone, 3.7, 0.16, 2.4, 0, 0, 0);
        for (let f = 0; f < 5; f++) {
          const y = 0.16 + f * 0.7, wd = 2.5 - (f > 3 ? 0.7 : 0), off = f > 3 ? -0.35 : 0;
          box(w, wd, 0.7, 1.5, off, y, -0.15);
          windows(wd, 0.62, 1.5, off, y, -0.15, 1, f > 3 ? 4 : 6, 3, { tall: true, wide: 0.82, frame: MAT.dark });
          box(MAT.white, wd + 0.16, 0.07, 1.7, off, y + 0.66, -0.12);
          if (f > 0 && f < 4) balcony(wd, off, y - 0.01, 0.6);
        }
        box(MAT.wood, 0.34, 3.5, 1.62, 1.44, 0.16, -0.15);
        parapet(MAT.white, 0.9, 1.5, 0.8, 2.96, -0.15);
        pergola(0.7, 0.9, 0.82, 2.96, -0.15);
        door(-0.4, 0.16, 0.6, 0.6, 0.44, MAT.brass);
        pool(1.0, 0.45, 1.2, 1.45);
        garden(-1.6, 1.4, palm); garden(-2.0, 0.3, tree); garden(2.15, 0.4, palm, 0.9);
        break;
      }
      case "medit": {
        const w = wallM(0xfaf5ea), r = roofM(0xbc6b48), sh = std(0x3f7488);
        block(w, 2.1, 1.7, 1.5, -0.35, 0, -0.2, 3, 4, 2, { shutters: sh });
        hip(r, 2.1, 1.5, 0.55, -0.35, 1.8, -0.2);
        block(w, 1.2, 2.4, 1.2, 1.15, 0, -0.35, 4, 2, 2, { arch: true });
        hip(r, 1.2, 1.2, 0.5, 1.15, 2.5, -0.35);
        block(w, 1.1, 0.7, 0.9, -0.85, 0, 0.9, 1, 2, 1, { arch: true });
        parapet(w, 1.1, 0.9, -0.85, 0.77, 0.9);
        pergola(0.8, 0.6, -0.85, 0.77, 0.9);
        balcony(0.9, 0.15, 0.62, 0.55);
        door(0.2, 0, 0.55, 0.32, 0.42, std(0x3f7488));
        for (const [a, c] of [[0.8, 0.5], [1.5, 0.45]]) { cyl(MAT.terracotta, 0.1, 0.07, 0.14, a, 0, c, 12); garden(a, c, (p, q) => flowers(p, q, 0xb8467f, 10, 0.2, 0.1, 0.1)); }
        flowers(...local(-0.2, 0.62), 0xb8467f, 22, 1.2, 0.5, 0.04);
        garden(2.1, 0.3, (a, c) => put("cypress", a, 0, c, 0, 1.4)); garden(2.35, -0.4, (a, c) => put("cypress", a, 0, c, 0, 1.2)); garden(-1.9, 0.2, tree, 1.1);
        break;
      }
      case "tropical": {
        const w = wallM(0xd9b58b), r = roofM(0x8c7248);
        box(MAT.wood, 4.3, 0.2, 2.5, 0, 0, 0);
        block(w, 2.0, 0.85, 1.3, 0, 0.2, -0.35, 1, 5, 2, { tall: true, wide: 0.7, frame: MAT.wood });
        hip(r, 2.4, 1.7, 0.65, 0, 1.12, -0.35);
        block(w, 1.1, 0.5, 0.8, 0, 1.45, -0.35, 1, 3, 1, { frame: MAT.wood });
        hip(r, 1.3, 1.0, 0.55, 0, 2.02, -0.35);
        for (const s of [-1, 1]) {
          block(w, 0.95, 0.65, 0.95, s * 1.6, 0.2, 0.05, 1, 2, 2, { tall: true, wide: 0.6, frame: MAT.wood });
          hip(r, 1.15, 1.15, 0.55, s * 1.6, 0.92, 0.05);
        }
        for (let i = -4; i <= 4; i++) cyl(MAT.wood, 0.028, 0.028, 0.85, i * 0.25, 0.2, 0.5, 8);
        door(0, 0.2, 0.3, 0.4, 0.48);
        pool(1.5, 0.5, 0, 1.45);
        for (const [a, c] of [[-2.3, 1.1], [2.3, 1.0], [-1.3, 1.5], [1.35, 1.55], [-2.5, -0.5], [2.55, -0.6]]) garden(a, c, palm);
        break;
      }
      case "terraced": {
        const w = wallM(0xefe2cb);
        [[3.0, 2.0, 0], [2.3, 1.6, 1], [1.5, 1.2, 2], [0.85, 0.85, 3]].forEach(([bw, bd, i]) => {
          const y = i * 0.68, px = -i * 0.28, pz = -i * 0.2;
          block(w, bw, 0.62, bd, px, y, pz, 1, Math.round(bw * 2.2), Math.round(bd * 1.8), { tall: true, wide: 0.66 });
          if (i < 3) {
            balcony(bw * 0.9, px, y + 0.64, pz + bd / 2 - 0.3);
            for (let k = 0; k < 4; k++) add(crown(0.085, 1).translate(px + bw / 2 - 0.14, y + 0.76, pz - bd / 2 + 0.2 + k * bd / 4.4), MAT.hedge);
          }
        });
        pergola(0.55, 0.55, -0.84, 2.72, -0.6);
        rooftopSet(0.95, 0.69, 0.45, std(0xc9764f)); rooftopSet(0.75, 1.37, 0.1);
        door(0.3, 0, 1.0, 0.5, 0.42, MAT.brass);
        garden(-1.9, 1.0, palm); garden(2.05, 0.7, tree); garden(1.9, -0.7, palm);
        break;
      }
      case "inn": {
        const w = wallM(0xd8a984), r = roofM(0x8e4a38);
        block(w, 2.2, 1.2, 1.3, 0, 0, -0.2, 2, 5, 2, { shutters: std(0x5f7458) });
        hip(r, 2.2, 1.3, 0.75, 0, 1.3, -0.2);
        for (const s of [-0.55, 0.55]) { block(w, 0.42, 0.36, 0.4, s, 1.42, 0.35, 1, 1, 0); hip(r, 0.42, 0.4, 0.24, s, 1.84, 0.35); }
        box(wallM(0xc4b19a), 0.24, 0.7, 0.24, 0.75, 1.6, -0.45);
        block(w, 0.8, 0.8, 0.9, -1.35, 0, 0.35, 1, 1, 2, { arch: true });
        hip(r, 0.8, 0.9, 0.42, -1.35, 0.88, 0.35);
        door(0, 0, 0.45, 0.32, 0.44, std(0x5f7458));
        garden(1.45, 0.7, tree, 1.5); garden(-0.8, 1.15, (a, c) => flowers(a, c, 0xe0b34a, 18)); garden(0.8, 1.1, (a, c) => flowers(a, c, 0xf2efe6, 18)); garden(-2.1, -0.2, tree);
        break;
      }
      case "rooftop": {
        const w = wallM(0xcf8f6c);
        block(w, 3.0, 1.35, 1.5, 0, 0, -0.15, 2, 7, 3, { tall: true, wide: 0.6, frame: MAT.stone });
        box(MAT.wood, 2.96, 0.04, 1.46, 0, 1.42, -0.15);
        for (const s of [-1, 1]) { box(MAT.rail, 3.0, 0.2, 0.02, 0, 1.45, -0.15 + s * 0.75); box(MAT.brass, 3.0, 0.02, 0.03, 0, 1.65, -0.15 + s * 0.75); box(MAT.rail, 0.02, 0.2, 1.5, s * 1.5, 1.45, -0.15); }
        rooftopSet(-0.95, 1.46, 0.2, std(0xf5efe2)); rooftopSet(0.05, 1.46, 0.2, std(0xc9764f)); rooftopSet(1.0, 1.46, 0.2, std(0xf5efe2));
        pergola(1.6, 0.4, -0.4, 1.46, -0.6);
        for (let i = 0; i < 14; i++) add(new T.SphereGeometry(0.026, 8, 6).translate(-1.2 + i * 0.13, 1.84 - Math.sin(i / 13 * Math.PI) * 0.07, -0.38), glow);
        door(0, 0, 0.6, 0.5, 0.46, std(0x2f5a66));
        break;
      }
      case "court": {
        const w = wallM(0xead7b2), r = roofM(0xa96344);
        block(w, 2.7, 1.05, 0.7, 0, 0, -0.75, 2, 7, 1, { arch: true });
        hip(r, 2.7, 0.7, 0.35, 0, 1.15, -0.75);
        for (const s of [-1, 1]) {
          block(w, 0.7, 0.85, 1.2, s * 1.0, 0, 0.2, 2, 2, 3, { arch: true });
          hip(r, 0.7, 1.2, 0.32, s * 1.0, 0.95, 0.2);
        }
        cyl(w, 0.28, 0.3, 0.5, 0, 1.1, -0.75, 8); dome(std(0xb9763f, { roughness: 0.55 }), 0.3, 0, 1.6, -0.75);
        cyl(MAT.stone, 0.3, 0.32, 0.12, 0, 0, 0.3, 18); cyl(waterMat, 0.25, 0.25, 0.015, 0, 0.12, 0.3, 18); cyl(MAT.stone, 0.035, 0.05, 0.25, 0, 0.12, 0.3, 10);
        door(0, 0, -0.4, 0.36, 0.5);
        for (const s of [-1, 1]) { garden(s * 0.5, 0.75, shrub, 1.1); garden(s * 1.75, 0.6, (a, c) => put("cypress", a, 0, c, 0, 1.1)); }
        break;
      }
      case "villa": case "villa2": {
        const w = wallM(0xfbf7ee), accent = style === "villa" ? roofM(0xbd7050) : wallM(0xe9dcc2);
        block(w, 1.9, 0.72, 1.0, -0.2, 0, -0.45, 1, 4, 2, { tall: true, wide: 0.7, frame: MAT.wood });
        if (style === "villa") hip(accent, 1.9, 1.0, 0.42, -0.2, 0.84, -0.45);
        else { block(accent, 1.1, 0.6, 0.85, -0.55, 0.79, -0.5, 1, 3, 2, { tall: true, wide: 0.7 }); balcony(1.1, -0.55, 0.78, -0.2); pergola(0.55, 0.65, 0.4, 0.79, -0.45); }
        block(w, 0.75, 0.62, 0.9, -1.0, 0, 0.35, 1, 1, 2, { arch: true });
        parapet(w, 0.75, 0.9, -1.0, 0.69, 0.35);
        box(MAT.wood, 1.8, 0.05, 0.95, 0.35, 0, 0.5);
        pool(0.95, 0.45, 0.45, 0.55, 0.01);
        door(0.2, 0, 0.05, 0.3, 0.42);
        garden(1.55, -0.3, palm); garden(-1.65, -0.4, palm, 0.85); garden(1.45, 0.85, shrub, 1.3); garden(-0.7, 1.1, (a, c) => flowers(a, c, 0xc4607a, 14));
        break;
      }
      case "house": {
        const w = wallM(0xe9c477), r = roofM(0x9a5540);
        block(w, 1.2, 1.7, 1.05, 0, 0, -0.1, 3, 3, 2, { shutters: std(0xf4efe4) });
        hip(r, 1.2, 1.05, 0.62, 0, 1.82, -0.1);
        block(w, 0.7, 0.7, 0.9, 0.95, 0, -0.1, 1, 1, 2, { arch: true }); hip(r, 0.7, 0.9, 0.32, 0.95, 0.8, -0.1);
        balcony(0.9, 0, 0.58, 0.43); balcony(0.9, 0, 1.15, 0.43);
        door(0, 0, 0.45, 0.3, 0.42);
        for (const s of [-0.35, 0.35]) add(new T.SphereGeometry(0.045, 8, 8).translate(s, 0.46, 0.52), glow);
        garden(-1.1, 0.5, tree); garden(1.4, 0.7, palm, 0.8); garden(-0.75, 0.9, (a, c) => flowers(a, c, 0xe58a56, 16));
        break;
      }
      case "cafe": {
        const w = wallM(0x9fbab0), awn = std(0xc9764f), cream = std(0xf5efe2);
        block(w, 1.7, 0.85, 0.85, 0, 0, -0.45, 1, 4, 1, { tall: true, wide: 0.75, frame: MAT.white });
        hip(roofM(0x4f6870), 1.7, 0.85, 0.4, 0, 0.97, -0.45);
        for (let i = 0; i < 10; i++) add(at(new T.BoxGeometry(0.175, 0.025, 0.48).rotateX(0.34), -0.79 + i * 0.175, 0.72, 0.2), i % 2 ? cream : awn);
        box(MAT.brass, 0.8, 0.14, 0.04, 0, 0.83, -0.01);
        break;
      }
      case "club": {
        const w = wallM(0xf6f1e6);
        box(MAT.wood, 3.6, 0.14, 1.9, 0, 0, 0);
        block(w, 1.5, 0.7, 0.8, -0.8, 0.14, -0.4, 1, 3, 2, { tall: true, wide: 0.75, frame: MAT.wood });
        box(MAT.wood, 1.75, 0.06, 1.05, -0.8, 0.92, -0.4);
        parapet(w, 1.5, 0.8, -0.8, 0.98, -0.4);
        pergola(1.2, 0.55, -0.8, 0.98, -0.4);
        for (const px of [0.25, 1.0, 1.65]) for (const pz of [-0.75, 0.35]) cyl(MAT.wood, 0.028, 0.032, 0.72, px, 0.14, pz, 8);
        for (let i = 0; i < 7; i++) add(at(new T.BoxGeometry(0.2, 0.02, 1.25), 0.3 + i * 0.22, 0.88 + Math.sin(i * 1.4) * 0.015, -0.2), i % 2 ? std(0xf5efe2) : std(0x2f6d80));
        box(MAT.wood, 1.1, 0.34, 0.22, 0.95, 0.14, -0.55); box(MAT.white, 1.18, 0.04, 0.3, 0.95, 0.48, -0.55);
        for (let i = 0; i < 6; i++) cyl(i % 2 ? MAT.brass : MAT.rail, 0.02, 0.025, 0.12, 0.55 + i * 0.15, 0.52, -0.55, 8);
        break;
      }
      case "lagoon": {
        const w = wallM(0xf7ecd8), r = roofM(0xc27a52);
        box(MAT.stone, 4.3, 0.08, 2.1, 0, 0, 0);
        for (const s of [-1, 1]) {
          block(w, 0.9, 1.05, 1.5, s * 1.65, 0.08, -0.2, 2, 2, 3, { shutters: std(0x4b8188) });
          hip(r, 0.9, 1.5, 0.45, s * 1.65, 1.2, -0.2);
        }
        block(w, 1.5, 0.6, 0.5, 0, 0.08, -0.7, 1, 4, 1, { arch: true });
        hip(r, 1.5, 0.5, 0.28, 0, 0.75, -0.7);
        pool(1.7, 0.75, 0, 0.25, 0.08);
        cyl(MAT.stone, 0.14, 0.14, 0.03, 0.55, 0.17, 0.25, 18);
        for (const s of [-1, 1]) { garden(s * 2.45, 0.8, palm); garden(s * 1.55, 1.0, palm, 0.75); garden(s * 0.75, 1.2, shrub, 1.1); }
        break;
      }
    }

    flush(b, group);
    const hit = new T.Mesh(new T.BoxGeometry(Math.min(4.6, wide * 1.8), top, Math.min(2.4, deep * 1.7)), new T.MeshBasicMaterial({ visible: false }));
    hit.position.set(x, top / 2, z);
    hit.rotation.y = turn;
    world.add(hit);
    hit.userData.index = index;
    hits.push(hit);
    const halo = new T.Mesh(blobGeo, new T.MeshBasicMaterial({
      map: canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, "rgba(255,196,96,.85)"); r.addColorStop(1, "rgba(255,196,96,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }),
      transparent: true, depthWrite: false, opacity: 0 }));
    halo.position.set(x, 0.07, z + 0.2);
    halo.scale.set(wide * 3, 1, deep * 3.2);
    world.add(halo);
    decal(x + 0.25, z + 0.15, wide * 2.7, deep * 2.8);
    buildings.push({ name, type: category, group, glass, glow, halo, top, x, z, on: 0 });
  }
  PROPERTIES.forEach(architecture);

  /* ---------- gardens, café terrace, beach furniture ---------- */
  for (const [x, z] of [[-3.9, -0.1], [-3.0, 0.0], [-2.1, -0.15]]) cafeSet(x, z, 0.03, CANVAS[Math.floor(rand(0, 5))]);
  for (const [x, z] of [[12.2, 3.4], [13.0, 3.0]]) cafeSet(x, z, 0.05);
  for (let x = -15.6; x <= 16; x += 2.15) {
    if (Math.abs(x + 5.7) < 0.9) continue;
    lamp(x, promZ(x) - 0.55);
    if (Math.abs(x - 0.2) > 3.8 && Math.round((x + 15.6) / 2.15) % 2 === 0) palm(x + 0.9, promZ(x + 0.9) + 0.65, rand(0.9, 1.15));
  }
  for (const x of [-3.2, 3.6]) { palm(x, 1.2, 1.25); palm(x + (x < 0 ? -0.3 : 0.3), 2.6, 1.0); }
  for (let i = 0; i < 24; i++) shrub(-2.9 + i * 0.27, 0.95 + (i % 2) * 0.03, 0.8);
  for (const x of [-1.9, 2.3]) for (let i = 0; i < 8; i++) shrub(x - 0.8 + i * 0.23, 3.02, 0.75);
  flowers(0.2, 3.05, 0xb4606e, 36, 0.07, 0.9, 0.09);
  /* small parks and planting wherever there is open ground */
  const taken = (x, z) => PROPERTIES.some(p => Math.abs(p[3] - x) < 2.2 && Math.abs(p[4] - z) < 1.35)
    || Math.abs(z - promZ(x)) < 0.75 || (Math.abs(x - 0.2) < 3.8 && z > 0) || river.getPoints(60).some(p => Math.hypot(p.x - x, p.z - z) < 0.75);
  for (let i = 0, n = 0; i < 1400 && n < 190; i++) {
    const x = rand(-16.9, 16.9), z = rand(-5.8, 2.7);
    if (taken(x, z) || z > sandTop(x) - 0.45) continue;
    const k = rand();
    n++;
    if (k < 0.3) tree(x, z, rand(0.65, 1.1));
    else if (k < 0.35) palm(x, z, rand(0.7, 0.95));
    else if (k < 0.48) put("cypress", x, 0, z, 0, rand(0.7, 1.1));
    else if (k < 0.82) shrub(x, z);
    else flowers(x, z, [0xc4607a, 0xe0b34a, 0xf2efe6, 0x8f79b0, 0xe58a56][Math.floor(rand(0, 5))], 10, 0.05, 0.25, 0.18);
  }
  const beds = [];
  for (const x of [-15, -13.8, -3.6, -2.4, 2.6, 3.8, 5.0, 8.4, 14.2, 15.4]) {
    const z = sandTop(x) + 0.85;
    put("pole", x, sandY(x, z), z);
    put("umbrella", x, sandY(x, z), z, 0, 1, CANVAS[beds.length % 5]);
    for (const s of [-0.3, 0.3]) {
      put("lounger", x + s, sandY(x + s, z + 0.2), z + 0.2, 0);
      put("towel", x + s, sandY(x + s, z + 0.2), z + 0.2, 0, 1, [0xf5efe2, 0x2f6d80, 0xc9764f][Math.floor(rand(0, 3))]);
    }
    beds.push([x, z + 0.2]);
    decal(x + 0.15, z, 1.1, 0.8, sandY(x, z) + 0.012);
  }
  for (let i = 0; i < 26; i++) { const x = rand(-16, 16), z = shore(x) - rand(0.5, 0.9); if (i % 3 === 0 && Math.abs(x - 0.4) > 4) put("rock", x < 0 ? -16.4 + rand(0, 1.2) : 15.2 + rand(0, 1.2), 0, rand(3.4, 5.4), rand(0, 6), rand(0.6, 1.2)); }

  /* ---------- people: one jointed figure, drawn with instancing ---------- */
  const people = [];
  const SKIN = [0xf0c8a4, 0xd9a178, 0xb47a52, 0x8a5a3c, 0xe7b890];
  const HAIR = [0x2a1c12, 0x4a2f1b, 0x7a5230, 0xc59a5a, 0x1c1a19];
  const CLOTH = [0xf4f0e8, 0x2f5f7a, 0xc4694a, 0x7f9a7a, 0xd9b36a, 0x3c4456, 0xe7a9a0, 0x5c8f93, 0xa8485a];
  const PANTS = [0x3a4358, 0xd8c9a8, 0x4f5461, 0x7a6248, 0xf0ece2, 0x2f5f7a];
  const node = (parent, x = 0, y = 0, z = 0) => { const o = new T.Object3D(); o.position.set(x, y, z); parent && parent.add(o); return o; };
  let shift = null; /* the hours the next people are out and about */
  function person(o = {}) {
    const i = people.length;
    const p = {
      i, hours: o.hours || shift, here: 1, build: 0.86 + ((i * 37) % 11) * 0.03,
      scale: (o.scale || rand(0.97, 1.06)) * 1.3, skin: o.skin ?? SKIN[(i * 3) % 5], hair: HAIR[(i * 7) % 5], top: o.top ?? CLOTH[(i * 5) % 9], legs: o.legs ?? PANTS[i % 6],
      dress: o.dress ?? i % 3 === 1, swim: !!o.swim, building: o.building, seed: rand(0, 6.3)
    };
    p.root = node(null);
    p.hips = node(p.root, 0, 0.37, 0);
    p.spine = node(p.hips, 0, 0.02, 0);
    p.head = node(p.spine, 0, 0.26, 0);
    p.arm = [-1, 1].map(s => { const sh = node(p.spine, s * 0.093 * p.build, 0.2, 0), el = node(sh, 0, -0.125, 0), hand = node(el, 0, -0.14, 0); return { sh, el, hand, s }; });
    p.leg = [-1, 1].map(s => { const hip = node(p.hips, s * 0.043, 0, 0), knee = node(hip, 0, -0.175, 0); return { hip, knee, s }; });
    people.push(p);
    return p;
  }
  const rest = p => {
    p.hips.position.set(0, 0.37, 0); p.hips.rotation.set(0, 0, 0); p.spine.rotation.set(0, 0, 0); p.head.rotation.set(0, 0, 0);
    for (const a of p.arm) { a.sh.rotation.set(0, 0, a.s * 0.1); a.el.rotation.set(-0.12, 0, 0); }
    for (const l of p.leg) { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); }
  };
  /* negative x rotation swings a limb forward */
  const POSE = {
    walk(p, t, pace = 1) {
      const a = t * 5.2 * pace + p.seed;
      p.leg.forEach((l, i) => { const s = Math.sin(a + i * Math.PI); l.hip.rotation.x = -s * 0.5; l.knee.rotation.x = Math.max(0, Math.sin(a + i * Math.PI + 1.7)) * 0.75; });
      p.arm.forEach((m, i) => { m.sh.rotation.x = Math.sin(a + i * Math.PI) * 0.4; m.el.rotation.x = -0.3; });
      p.hips.position.y = 0.368 + Math.abs(Math.cos(a)) * 0.012;
      p.spine.rotation.x = 0.05;
    },
    stand(p, t) {
      p.spine.rotation.y = Math.sin(t * 0.4 + p.seed) * 0.18;
      p.head.rotation.y = Math.sin(t * 0.7 + p.seed * 2) * 0.45;
      p.arm[1].sh.rotation.x = -Math.max(0, Math.sin(t * 0.9 + p.seed)) * 0.7;
      p.arm[1].el.rotation.x = -0.4 - Math.max(0, Math.sin(t * 0.9 + p.seed)) * 0.9;
    },
    sit(p, t, h = 0.19) {
      p.hips.position.y = h;
      p.leg.forEach(l => { l.hip.rotation.x = -1.5; l.knee.rotation.x = 1.45; });
      const lift = Math.max(0, Math.sin(t * 0.8 + p.seed * 3) - 0.55) * 2.2;
      p.arm[0].sh.rotation.x = -0.45; p.arm[0].el.rotation.x = -0.9;
      p.arm[1].sh.rotation.x = -0.45 - lift * 0.6; p.arm[1].el.rotation.x = -0.9 - lift;
      p.head.rotation.y = Math.sin(t * 0.5 + p.seed) * 0.4;
      p.spine.rotation.x = Math.sin(t * 0.37 + p.seed) * 0.07;
    },
    photo(p, t) {
      const up = T.MathUtils.smoothstep(Math.sin(t * 0.55 + p.seed), -0.3, 0.2);
      p.arm.forEach(a => { a.sh.rotation.x = -1.15 * up; a.el.rotation.x = -0.12 - 1.25 * up; a.sh.rotation.z = a.s * (0.1 - 0.35 * up); });
      p.spine.rotation.y = Math.sin(t * 0.25 + p.seed) * 0.3;
    }
  };
  const face = (p, dx, dz) => { p.root.rotation.y = Math.atan2(dx, dz); };
  const stand = (p, x, y, z, ry = 0) => { p.root.position.set(x, y, z); p.root.rotation.set(0, ry, 0); p.root.scale.setScalar(p.scale); };
  const actors = [];
  const act = (p, fn) => { actors.push(t => { if (p.here <= 0) return; rest(p); fn(p, t); }); return p; };

  /* strollers on the promenade and boardwalk */
  for (let i = 0; i < 16; i++) {
    shift = i % 3 === 0 ? null : i % 3 === 1 ? [6.4, 22.6] : [8, 20.4];
    const onBoard = i > 10, dir = i % 2 ? -1 : 1, speed = rand(0.28, 0.42), start = i * 5.3;
    act(person({ scale: i % 6 === 5 ? 0.72 : undefined }), (p, t) => {
      const x = (((start + dir * speed * t) % 31) + 31) % 31 - 15.5;
      const z = (onBoard ? sandTop(x) - 0.05 : promZ(x)) + (i % 3 - 1) * 0.15;
      const bridge = Math.abs(x + (onBoard ? 5.5 : 6)) < 0.7;
      stand(p, x, bridge ? 0.13 : 0.06, z, dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      POSE.walk(p, t, speed * 3);
    });
  }
  /* couples and families along the water */
  [[-15, 1, [1, 1]], [4, -1, [1.05, 0.98, 0.66]], [-3, 1, [1, 1.02]], [11, 1, [1.04, 0.62, 0.98, 0.55]], [8, -1, [1, 0.97]]].forEach(([start, dir, sizes], g) => {
    shift = sizes.length > 2 ? [8.2, 19.8] : [7, 25];
    sizes.forEach((s, k) => act(person({ scale: s, legs: s > 0.8 && k % 2 === 0 ? undefined : 0x2f5f7a }), (p, t) => {
      const speed = 0.2 + g * 0.018;
      const x = (((start + dir * speed * t) % 30) + 30) % 30 - 15 + k * 0.02;
      const z = shore(x) - 0.4 - k * 0.15;
      stand(p, x, sandY(x, z), z, 0);
      face(p, dir, (shore(x + dir * 0.2) - shore(x)) * 5);
      POSE.walk(p, t, speed * 3.4);
      if (k < 2) p.arm[k ? 0 : 1].sh.rotation.x = 0; /* walking hand in hand */
    }));
  });
  /* café guests and rooftop diners */
  const seatPair = (x, y, z, building) => {
    for (const s of [-1, 1]) act(person({ building, dress: s > 0 }), (p, t) => {
      stand(p, x + s * 0.3, y, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      POSE.sit(p, t);
    });
  };
  shift = [7, 22.8];
  seatPair(-3.9, 0.03, -0.1); seatPair(-2.1, 0.03, -0.15); seatPair(-3.0, 0.03, 0.0); seatPair(12.2, 0.05, 3.4);
  shift = [7.4, 24.6];
  for (const spots of Object.values(roofSpots)) for (const [x, y, z, building] of spots) seatPair(x, y, z, building);
  shift = [6, 23];
  act(person({ top: 0xf4f0e8, legs: 0x22252c, dress: false }), (p, t) => {
    const x = -3 + Math.sin(t * 0.3) * 1.2;
    stand(p, x, 0.03, 0.22, Math.cos(t * 0.3) > 0 ? Math.PI / 2 : -Math.PI / 2);
    POSE.walk(p, t, 0.9);
    p.arm[1].sh.rotation.x = -0.5; p.arm[1].el.rotation.x = -1.3;
  });
  /* guests walking up to hotel doors */
  shift = null;
  [[-4.2, -3.9], [3.2, -4.4], [8.6, -3.7], [-0.1, -2.4], [10.4, -0.4]].forEach(([x, z], i) => act(person(), (p, t) => {
    const u = ((t * 0.09 + i * 0.37) % 1);
    const from = promZ(x) - 0.1;
    stand(p, x + 0.1, 0.04, from + (z - from) * u, Math.PI);
    p.root.scale.setScalar(p.scale * Math.min(1, (1 - u) * 6, u * 6));
    POSE.walk(p, t, 0.85);
  }));
  /* guests on sunbeds */
  shift = [9.4, 17.9];
  beds.forEach(([x, z], i) => {
    if (i % 3 === 2) return;
    act(person({ swim: true, scale: 0.96 }), (p, t) => {
      p.root.position.set(x + (i % 2 ? 0.3 : -0.3), sandY(x, z) + 0.12, z + 0.2);
      p.root.rotation.set(-1.3, 0, 0, "YXZ");
      p.root.scale.setScalar(p.scale);
      p.hips.position.set(0, 0.16, 0.03);
      p.leg[0].hip.rotation.x = -0.25; p.leg[0].knee.rotation.x = 0.4;
      p.arm[1].sh.rotation.x = -0.5; p.arm[1].el.rotation.x = -1.2;
      p.head.rotation.y = Math.sin(t * 0.3 + i) * 0.35;
    });
  });
  /* swimmers in the pools and the sea */
  const swimmer = (cx, cz, rx, rz, y, speed, building) => act(person({ swim: true, building, scale: 0.9 }), (p, t) => {
    const a = t * speed + p.seed;
    p.root.position.set(cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz);
    p.root.rotation.set(1.35, Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz), 0, "YXZ");
    p.root.scale.setScalar(p.scale);
    p.hips.position.set(0, 0.05, 0);
    p.arm.forEach((m, k) => { m.sh.rotation.x = ((t * 3 + k * Math.PI) % (Math.PI * 2)) - Math.PI * 2; });
    p.leg.forEach((l, k) => { l.hip.rotation.x = Math.sin(t * 6 + k * Math.PI) * 0.3; });
    p.head.rotation.x = -1.0;
  });
  shift = [6.8, 21.4];
  swimmer(-9.0, 2.1, 0.55, 0.14, 0.12, 0.45, 13);
  swimmer(-9.3, 2.15, 0.35, 0.18, 0.12, -0.35, 13);
  shift = [7.4, 18.4];
  swimmer(-1.8, 8.0, 0.5, 0.2, -0.2, 0.3);
  swimmer(6.4, 8.4, 0.6, 0.25, -0.2, -0.25);
  /* photographers */
  shift = [6.5, 19.9];
  const cameras = [];
  [[3.9, 2.95, -2.6], [-12, 4.3, 2.6], [7.0, 0.55, Math.PI]].forEach(([x, z, ry]) => {
    cameras.push(act(person({ dress: false, top: 0x3c4456 }), (p, t) => { stand(p, x, z > 3.3 ? sandY(x, z) : 0.05, z, ry); POSE.photo(p, t); }));
  });
  shift = [8, 23.6];
  /* people chatting on the plaza */
  [[-2.6, 2.9, 1.3], [-2.2, 3.0, -1.7], [3.2, 1.3, 0.6], [14.0, 0.2, -1]].forEach(([x, z, ry]) => act(person(), (p, t) => { stand(p, x, 0.06, z, ry); POSE.stand(p, t); }));
  /* a child building a sandcastle, with a parent kneeling beside */
  {
    shift = [8, 18];
    const x = 6.9, z = shore(6.9) - 1.0, y = sandY(x, z);
    const sand = std(0xd2b57f);
    for (const [dx, dz] of [[0, 0], [-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) {
      const h = dx ? 0.13 : 0.2;
      into(scenery, new T.CylinderGeometry(0.05, 0.065, h, 8).translate(x + dx, y + h / 2, z + dz), sand);
      into(scenery, new T.ConeGeometry(0.062, 0.08, 8).translate(x + dx, y + h + 0.04, z + dz), sand);
    }
    for (const [dx, s, scale] of [[-0.38, 1, 0.68], [0.4, -1, 0.98]]) act(person({ swim: true, scale }), (p, t) => {
      stand(p, x + dx, y, z, s * Math.PI / 2);
      POSE.sit(p, t, 0.17);
      p.arm.forEach((a, k) => { a.sh.rotation.x = -0.9 + Math.sin(t * 2.4 + k * 2 + p.seed) * 0.25; a.el.rotation.x = -0.35; });
    });
  }

  /* two children throwing a beach ball: wind up, throw, run to meet it, catch */
  const ballGeo = new T.SphereGeometry(0.15, 24, 16);
  const ball = new T.Mesh(ballGeo, new T.MeshStandardMaterial({ roughness: 0.4, map: canvasTex(192, 32, (g, w, h) => {
    ["#c4553d", "#f7f3ea", "#d9a83f", "#f7f3ea", "#2f6d80", "#f7f3ea"].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 6, 0, w / 6 + 1, h); });
  }) }));
  world.add(ball);
  const THROW = 2.4, WIND = 0.45, FLY = 1.25;
  shift = [7, 18.8];
  const kids = [[-1.45, 1], [1.45, -1]].map(([dx, dir], i) => {
    const p = person({ scale: 0.8, swim: i === 0, dress: i === 1, top: i ? 0xc4694a : 0x2f5f7a });
    return { p, home: 0.4 + dx, dir };
  });
  const hands = new T.Vector3(), tmp = new T.Vector3(), release = new T.Vector3();
  const holdPoint = p => {
    p.root.updateMatrixWorld(true);
    p.arm[0].hand.getWorldPosition(hands);
    p.arm[1].hand.getWorldPosition(tmp);
    return world.worldToLocal(hands.add(tmp).multiplyScalar(0.5));
  };
  let ballState = { flying: false, catcher: 1 };
  const playBall = t => {
    const turn = Math.floor(t / THROW), s = t - turn * THROW;
    const from = turn % 2, to = 1 - from;
    const u = T.MathUtils.clamp((s - WIND) / FLY, 0, 1);
    const reach = n => Math.sin(n * 2.4) * 0.32; /* where this throw lands */
    kids.forEach((k, i) => {
      const p = k.p;
      rest(p);
      const prev = Math.sin(((turn - 1) - ((turn - 1 - i) % 2 ? 1 : 0)) * 2.4) * 0.32;
      const was = turn > 0 && i === from ? reach(turn - 1) : 0;
      let off = 0, moving = false;
      if (i === to) { off = reach(turn) * T.MathUtils.smoothstep(u, 0, 0.8); moving = u > 0.02 && u < 0.8; }
      else { off = was * (1 - T.MathUtils.smoothstep(s, WIND + 0.35, WIND + 1.3)); moving = s > WIND + 0.35 && s < WIND + 1.3 && Math.abs(was) > 0.05; }
      const x = k.home + Math.abs(off) * k.dir * 0.5, z = shore(0.4) - 1.6 + off;
      stand(p, x, sandY(x, z), z, k.dir * Math.PI / 2);
      if (moving) POSE.walk(p, t, 1.8);
      let lift;
      if (i === from) lift = s < WIND ? -1.7 - Math.sin(s / WIND * Math.PI * 0.5) * 1.1 : T.MathUtils.lerp(-2.8, -0.2, T.MathUtils.smoothstep(s, WIND, WIND + 0.7));
      else lift = T.MathUtils.lerp(-0.2, -1.55, T.MathUtils.smoothstep(u, 0.15, 0.8));
      p.arm.forEach(a => { a.sh.rotation.x = lift; a.sh.rotation.z = -a.s * 0.2; a.el.rotation.x = -0.3; });
      p.head.rotation.x = i === to ? -Math.sin(u * Math.PI) * 0.45 : -Math.sin(u * Math.PI) * 0.25;
      p.hips.position.y -= i === from && s < WIND ? Math.sin(s / WIND * Math.PI) * 0.03 : 0;
      p.root.updateMatrixWorld(true);
    });
    if (s < WIND) { ball.position.copy(holdPoint(kids[from].p)); release.copy(ball.position); ballState = { flying: false, catcher: from }; }
    else if (u < 1) {
      const a = holdPoint(kids[from].p);
      if (!ballState.flying) release.copy(ball.position);
      const target = holdPoint(kids[to].p);
      ball.position.copy(release).lerp(target, u);
      ball.position.y += Math.sin(u * Math.PI) * 1.25;
      ballState = { flying: true, catcher: to, u };
    } else { ball.position.copy(holdPoint(kids[to].p)); ballState = { flying: false, catcher: to }; }
    ball.rotation.set(t * 1.3, t * 2.1, 0);
  };


  /* ---------- people who belong to particular hours ---------- */
  const keptSeed = seed;
  seed = 911;
  const nightThings = []; /* [group, from, to] */
  const lantern = new T.MeshStandardMaterial({ color: 0xffe9bf, emissive: 0xffa94a, emissiveIntensity: 0 });
  const glowSpots = []; /* warm light lying on the ground: [x, y, z, size, from, to] */
  /* poses ease into one another instead of snapping */
  const joints = p => [p.hips, p.spine, p.head, p.arm[0].sh, p.arm[0].el, p.arm[1].sh, p.arm[1].el, p.leg[0].hip, p.leg[0].knee, p.leg[1].hip, p.leg[1].knee];
  let ease = 1, bursting = 0;
  const blend = p => {
    const list = joints(p);
    if (!p.memory || p.here < 0.6) p.memory = list.map(j => [j.rotation.x, j.rotation.y, j.rotation.z, j.position.y]);
    list.forEach((j, n) => {
      const m = p.memory[n];
      m[0] += (j.rotation.x - m[0]) * ease; m[1] += (j.rotation.y - m[1]) * ease; m[2] += (j.rotation.z - m[2]) * ease; m[3] += (j.position.y - m[3]) * ease;
      j.rotation.set(m[0], m[1], m[2]); j.position.y = m[3];
    });
  };
  const onGround = (p, x, z, ry) => stand(p, x, sandY(x, z), z, ry);
  const lowSit = (p, t) => {
    p.hips.position.y = 0.075;
    p.leg.forEach(l => { l.hip.rotation.x = -1.5; l.knee.rotation.x = 0.55; });
    p.arm.forEach(a => { a.sh.rotation.x = -0.55; a.el.rotation.x = -0.5; });
    p.spine.rotation.x = -0.08 + Math.sin(t * 0.5 + p.seed) * 0.03;
  };
  const pointUp = p => { p.arm[1].sh.rotation.x = -2.5; p.arm[1].el.rotation.x = -0.1; p.head.rotation.x = -0.55; };

  /* early joggers on the boardwalk */
  shift = [5.7, 9.8];
  for (let i = 0; i < 3; i++) {
    const dir = i % 2 ? -1 : 1, speed = 0.85 + i * 0.1;
    act(person({ swim: false, dress: false, top: [0xc4553d, 0x2f6d80, 0xd9a83f][i], legs: 0x2a2f3a }), (p, t) => {
      const x = (((i * 10.3 + dir * speed * t) % 31) + 31) % 31 - 15.5;
      stand(p, x, Math.abs(x + 5.5) < 0.7 ? 0.13 : 0.06, sandTop(x) - 0.12, dir * Math.PI / 2);
      POSE.walk(p, t, 1.7);
      p.spine.rotation.x = 0.16;
      p.arm.forEach(a => { a.el.rotation.x = -1.4; a.sh.rotation.x *= 1.8; });
    });
  }
  /* someone setting out the café tables */
  shift = [5.6, 8.6];
  act(person({ top: 0xf4f0e8, legs: 0x22252c, dress: false }), (p, t) => {
    const u = Math.sin(t * 0.35), bend = Math.max(0, Math.sin(t * 1.3));
    stand(p, -3 + u * 1.1, 0.03, 0.3, Math.PI);
    p.spine.rotation.x = bend * 0.55;
    p.arm.forEach(a => { a.sh.rotation.x = -0.4 - bend * 0.7; a.el.rotation.x = -0.5; });
  });

  /* friends and couples who gather on the sand for the sunset, then stay for the stars */
  shift = [16.8, 25.6];
  [-12.7, -12.25, -8.1, -7.65, -1.5, 9.7, 10.15, 12.4, 12.9].forEach((x, i) => {
    const z = shore(x) - 1.18 - (i % 3) * 0.07;
    act(person({ scale: i === 4 ? 0.72 : undefined }), (p, t) => {
      const sitting = day.hour > 20.4 && i % 3 !== 2;
      onGround(p, x, z, (i % 2 ? -0.12 : 0.12));
      if (bursting) {
        if (i % 3 === 0) pointUp(p);
        else if (i % 3 === 1) { POSE.photo(p, 3); p.head.rotation.x = -0.3; }
        else { p.head.rotation.x = -0.5; p.spine.rotation.x = -0.06; }
      } else if (sitting) {
        lowSit(p, t);
        p.head.rotation.x = -0.3 - Math.max(0, Math.sin(t * 0.23 + p.seed)) * 0.25;
        p.head.rotation.y = Math.sin(t * 0.31 + p.seed * 2) * 0.35;
      } else if (day.hour < 20 && i % 4 === 1) POSE.photo(p, t);
      else POSE.stand(p, t);
      blend(p);
    });
  });
  /* guests lying back to watch the stars */
  shift = [20.7, 28.2];
  for (const [x, turn] of [[-6.9, 0.25], [8.4, -0.2]]) {
    const z = shore(x) - 1.3;
    for (const s of [-1, 1]) act(person({ swim: false, dress: false }), (p, t) => {
      p.root.position.set(x + s * 0.17, sandY(x, z) + 0.07, z + 0.15);
      p.root.rotation.set(-1.45, turn, 0, "YXZ");
      p.root.scale.setScalar(p.scale);
      p.hips.position.set(0, 0.12, 0);
      p.leg[0].hip.rotation.x = -0.35; p.leg[0].knee.rotation.x = 0.7;
      p.arm.forEach(a => { a.sh.rotation.z = a.s * 0.35; });
      if (s > 0 && (bursting || Math.sin(t * 0.17 + x) > 0.8)) { p.arm[1].sh.rotation.x = -1.6; p.arm[1].el.rotation.x = -0.1; }
    });
  }
  /* a couple on a blanket: they look out, turn to each other, lean in, kiss, and settle again */
  const couple = { x: 3.5, z: shore(3.5) - 1.22, from: 17.4, to: 26.5 };
  couple.y = sandY(couple.x, couple.z);
  shift = [couple.from, couple.to];
  for (const s of [-1, 1]) act(person({ scale: s < 0 ? 1.05 : 0.98, dress: s > 0, swim: false, top: s < 0 ? 0xf4f0e8 : 0xc4694a, legs: 0x3a4358 }), (p, t) => {
    const u = (t % 18) / 18;
    const look = T.MathUtils.smoothstep(u, 0.2, 0.32) * (1 - T.MathUtils.smoothstep(u, 0.82, 0.93));
    const lean = T.MathUtils.smoothstep(u, 0.34, 0.48) * (1 - T.MathUtils.smoothstep(u, 0.76, 0.88));
    const kiss = T.MathUtils.smoothstep(u, 0.52, 0.6) * (1 - T.MathUtils.smoothstep(u, 0.66, 0.74));
    onGround(p, couple.x + s * (0.155 - lean * 0.012), couple.z, 0);
    lowSit(p, t);
    p.spine.rotation.z = s * (0.05 + lean * 0.1 + kiss * 0.09);
    p.head.rotation.y = -s * (look * 0.75 + kiss * 0.55);
    p.head.rotation.z = s * (lean * 0.12) - s * kiss * (s > 0 ? 0.22 : 0.05);
    p.head.rotation.x = kiss * (s > 0 ? -0.18 : 0.14) - (1 - look) * 0.12;
    /* the hands nearest each other stay clasped between them */
    const near = p.arm[s < 0 ? 1 : 0];
    near.sh.rotation.set(-0.35, 0, -s * 0.42); near.el.rotation.set(-0.45, 0, 0);
    blend(p);
  });
  {
    const g = new T.Group();
    const rug = new T.Mesh(new T.BoxGeometry(0.85, 0.012, 0.55), std(0x8d3f4c));
    rug.position.set(couple.x, couple.y + 0.012, couple.z + 0.1);
    const lamp1 = new T.Mesh(new T.SphereGeometry(0.045, 10, 8), lantern);
    lamp1.position.set(couple.x + 0.5, couple.y + 0.05, couple.z + 0.2);
    g.add(rug, lamp1);
    nightThings.push([g, couple.from, couple.to]);
    glowSpots.push([couple.x + 0.3, couple.y + 0.03, couple.z + 0.15, 1.3, couple.from, couple.to]);
  }
  /* dinner by candlelight on the sand */
  for (const x of [-10.9, -9.4, 11.2]) {
    const z = sandTop(x) + 1.15, y = sandY(x, z), g = new T.Group();
    const top = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.02, 18), MAT.white); top.position.set(x, y + 0.27, z);
    const leg = new T.Mesh(new T.CylinderGeometry(0.018, 0.03, 0.27, 8), MAT.dark); leg.position.set(x, y + 0.135, z);
    const candle = new T.Mesh(new T.SphereGeometry(0.035, 8, 8), lantern); candle.position.set(x, y + 0.32, z);
    g.add(top, leg, candle);
    nightThings.push([g, 18.2, 25.5]);
    glowSpots.push([x, y + 0.03, z, 1.7, 18.2, 25.5]);
    shift = [18.4, 25.2];
    for (const s of [-1, 1]) act(person({ dress: s > 0, swim: false }), (p, t) => { stand(p, x + s * 0.33, y, z, -s * Math.PI / 2); POSE.sit(p, t, 0.2); });
  }
  /* small groups talking into the evening */
  shift = [19, 25.8];
  for (const [cx, cz] of [[-1.2, 2.55], [6.2, 2.7]]) {
    glowSpots.push([cx, 0.05, cz, 2.0, 19, 25.8]);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + cx;
      act(person({ swim: false }), (p, t) => {
        stand(p, cx + Math.sin(a) * 0.27, 0.06, cz + Math.cos(a) * 0.27, a + Math.PI);
        if (bursting) { p.root.rotation.y = 0; pointUp(p); if (i) p.arm[1].sh.rotation.x = 0; }
        else POSE.stand(p, t + i * 2.3);
        blend(p);
      });
    }
  }
  shift = null;
  seed = keptSeed;

  /* body parts, one instanced mesh each */
  const capsule = (r, len) => new T.CapsuleGeometry(r, len, 3, 8).translate(0, -len / 2, 0);
  const lathe = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 16).scale(1, 1, 0.68);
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
    torso: part(lathe([[0.001, 0], [0.056, 0.005], [0.049, 0.065], [0.07, 0.145], [0.078, 0.19], [0.066, 0.215], [0.026, 0.232], [0.001, 0.235]]), N),
    hips: part(lathe([[0.001, -0.035], [0.05, -0.022], [0.062, 0.012], [0.054, 0.045], [0.001, 0.047]]), N),
    skirt: part(lathe([[0.001, -0.15], [0.092, -0.15], [0.072, -0.07], [0.056, 0.04], [0.001, 0.045]]), N),
    neck: part(new T.CylinderGeometry(0.017, 0.02, 0.06, 10).translate(0, -0.005, 0), N),
    head: part(new T.SphereGeometry(0.046, 16, 14).scale(0.9, 1.14, 0.96).translate(0, 0.06, 0), N),
    hair: part(new T.SphereGeometry(0.0505, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.94, 1.08, 1).rotateX(-0.38).translate(0, 0.07, -0.004), N),
    longHair: part(new T.CapsuleGeometry(0.036, 0.07, 3, 10).scale(1.15, 1, 0.6).translate(0, 0.028, -0.033), N),
    bun: part(new T.SphereGeometry(0.023, 10, 8).translate(0, 0.098, -0.038), N),
    upper: part(capsule(0.023, 0.115), N * 2),
    fore: part(capsule(0.018, 0.12), N * 2),
    hand: part(new T.SphereGeometry(0.021, 8, 8), N * 2),
    thigh: part(capsule(0.033, 0.165), N * 2),
    shin: part(capsule(0.025, 0.17), N * 2),
    foot: part(new T.CapsuleGeometry(0.017, 0.05, 3, 8).rotateX(Math.PI / 2).scale(1.2, 0.8, 1).translate(0, -0.185, 0.02), N * 2),
    shadow: (() => { const m = new T.InstancedMesh(blobGeo, blobMat, N); m.frustumCulled = false; world.add(m); return m; })()
  };
  const cameraProps = cameras.map(() => { const m = new T.Mesh(new T.BoxGeometry(0.1, 0.065, 0.045), MAT.dark); world.add(m); return m; });
  const colour = new T.Color(), ZERO = new T.Matrix4().makeScale(0, 0, 0), mtx = new T.Matrix4(), pos = new T.Vector3(), quat = new T.Quaternion(), scl = new T.Vector3();
  people.forEach((p, i) => {
    const set = (mesh, k, hex) => mesh.setColorAt(k, colour.setHex(hex));
    set(body.torso, i, p.swim && !p.dress ? p.skin : p.top);
    set(body.hips, i, p.dress ? p.top : p.swim ? 0x2f5f7a : p.legs);
    set(body.skirt, i, p.top); set(body.neck, i, p.skin); set(body.head, i, p.skin); set(body.hair, i, p.hair); set(body.longHair, i, p.hair); set(body.bun, i, p.hair);
    for (let s = 0; s < 2; s++) {
      const k = i * 2 + s;
      set(body.upper, k, p.swim ? p.skin : p.top); set(body.fore, k, p.skin); set(body.hand, k, p.skin);
      set(body.thigh, k, p.dress || p.swim ? p.skin : p.legs); set(body.shin, k, p.dress || p.swim ? p.skin : p.legs);
      set(body.foot, k, p.swim ? p.skin : 0x4a3d30);
    }
  });
  const girth = new T.Vector3(), headSize = new T.Vector3();
  const drawPeople = () => {
    people.forEach((p, i) => {
      if (p.here <= 0) {
        for (const k in body) {
          if (body[k].count === N * 2) { body[k].setMatrixAt(i * 2, ZERO); body[k].setMatrixAt(i * 2 + 1, ZERO); }
          else body[k].setMatrixAt(i, ZERO);
        }
        return;
      }
      /* arriving and leaving */
      if (p.here < 1) p.root.scale.multiplyScalar(p.here);
      /* guests on a rooftop rise with their building */
      const lift = p.building !== undefined ? buildings[p.building].group.position.y : 0;
      p.root.position.y += lift;
      p.root.updateMatrixWorld(true);
      p.root.position.y -= lift;
      girth.set(p.build, 1, p.build);
      headSize.setScalar(p.scale < 1.05 ? 1.14 : 1);
      body.torso.setMatrixAt(i, mtx.copy(p.spine.matrixWorld).scale(girth));
      body.hips.setMatrixAt(i, mtx.copy(p.hips.matrixWorld).scale(girth));
      body.skirt.setMatrixAt(i, p.dress && !p.swim && p.hips.position.y > 0.3 ? mtx.copy(p.hips.matrixWorld).scale(girth) : ZERO);
      body.neck.setMatrixAt(i, p.head.matrixWorld);
      mtx.copy(p.head.matrixWorld).scale(headSize);
      body.head.setMatrixAt(i, mtx);
      body.hair.setMatrixAt(i, mtx);
      body.longHair.setMatrixAt(i, p.dress && i % 4 !== 1 ? mtx : ZERO);
      body.bun.setMatrixAt(i, p.dress && i % 4 === 1 ? mtx : ZERO);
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
      /* a soft contact shadow under each person on the ground */
      pos.copy(p.root.position);
      const ground = p.building === undefined && Math.abs(p.root.rotation.x) < 0.1;
      mtx.compose(pos.setY(pos.y + 0.012), quat.identity(), scl.setScalar(ground ? 0.34 * p.root.scale.x : 0));
      body.shadow.setMatrixAt(i, mtx);
    });
    for (const k in body) body[k].instanceMatrix.needsUpdate = true;
    cameras.forEach((p, i) => {
      const c = holdPoint(p);
      cameraProps[i].visible = p.here > 0.5;
      cameraProps[i].position.copy(c);
      cameraProps[i].rotation.y = p.root.rotation.y;
    });
  };

  /* ---------- boats and birds ---------- */
  const makeBoat = (sails, length) => {
    const g = new T.Group(), l = length / 2;
    const hull = new T.Shape([[-l, -0.14], [l * 0.45, -0.19], [l, 0], [l * 0.45, 0.19], [-l, 0.14]].map(p => new T.Vector2(...p)));
    const h = new T.Mesh(new T.ExtrudeGeometry(hull, { depth: 0.13, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.05, bevelSegments: 3 }).rotateX(-Math.PI / 2), MAT.white);
    const deck = new T.Mesh(new T.ShapeGeometry(hull).rotateX(-Math.PI / 2).translate(0, 0.186, 0), MAT.wood);
    g.add(h, deck);
    if (sails) {
      const mast = new T.Mesh(new T.CylinderGeometry(0.012, 0.016, 1.35, 6).translate(0.05, 0.85, 0), MAT.metal);
      const tri = (pts) => { const s = new T.Mesh(new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p)))), std(0xf8f3e8, { side: T.DoubleSide })); s.rotation.y = 0.18; return s; };
      g.add(mast, tri([[0.02, 0.35], [0.02, 1.48], [-l * 0.9, 0.36]]), tri([[0.09, 0.4], [0.09, 1.3], [l * 0.8, 0.34]]));
    } else {
      const cabin = new T.Mesh(new T.BoxGeometry(length * 0.4, 0.16, 0.22).translate(-0.08, 0.27, 0), MAT.white);
      const glassBand = new T.Mesh(new T.BoxGeometry(length * 0.41, 0.06, 0.23).translate(-0.08, 0.29, 0), std(0x2c4757, { roughness: 0.1, metalness: 0.6 }));
      g.add(cabin, glassBand);
    }
    const wake = new T.Mesh(blobGeo, new T.MeshBasicMaterial({ map: blobTex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    const foamTex = canvasTex(128, 32, (c, w, hh) => {
      for (let i = 0; i < 260; i++) { const u = Math.random(); c.fillStyle = `rgba(255,255,255,${0.75 * u})`; c.fillRect(u * w, hh / 2 + (Math.random() - 0.5) * hh * (1 - u * 0.8), 2, 2); }
    });
    wake.material = new T.MeshBasicMaterial({ map: foamTex, transparent: true, depthWrite: false });
    wake.scale.set(1.8, 1, 0.5);
    wake.position.set(-l - 0.85, 0.07, 0);
    g.add(wake);
    world.add(g);
    return g;
  };
  const boats = [
    { g: makeBoat(true, 0.95), z: 9.3, x: -12, speed: 0.16 },
    { g: makeBoat(true, 0.8), z: 10.0, x: 3, speed: -0.11 },
    { g: makeBoat(false, 1.3), z: 9.6, x: 11, speed: 0.3 },
    { g: makeBoat(false, 0.7), z: 8.7, x: -6, speed: -0.22 }
  ];
  const birds = [0, 1, 2].map(i => {
    const bird = new T.Group();
    const wings = [-1, 1].map(s => {
      const w = new T.Mesh(new T.PlaneGeometry(0.06, 0.2).rotateX(-Math.PI / 2).translate(0, 0, s * 0.1), std(0xf6f3ec, { side: T.DoubleSide }));
      bird.add(w);
      return w;
    });
    world.add(bird);
    return { bird, wings, i };
  });

  /* ---------- assemble static things ---------- */
  flush(scenery, world);
  for (const name in kits) {
    const k = kits[name];
    if (!k.list.length) continue;
    const m = new T.InstancedMesh(k.geo, k.material, k.list.length);
    const q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    k.list.forEach(([x, y, z, ry, s, c], i) => {
      m.setMatrixAt(i, mtx.compose(pos.set(x, y, z), q.setFromAxisAngle(up, ry), scl.setScalar(s)));
      if (c !== undefined) m.setColorAt(i, colour.setHex(c));
    });
    m.castShadow = k.shadow !== false;
    m.receiveShadow = !["flower", "lamp"].includes(name);
    world.add(m);
  }
  {
    const m = new T.InstancedMesh(blobGeo, blobMat, decals.length);
    const q = new T.Quaternion();
    decals.forEach(([x, y, z, w, d], i) => m.setMatrixAt(i, mtx.compose(pos.set(x, y, z), q, scl.set(w, 1, d))));
    world.add(m);
  }
  {
    const floor = new T.Mesh(new T.PlaneGeometry(44, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.6, fog: false }));
    floor.position.set(0, -1.75, 0.7);
    world.add(floor);
  }

  /* ---------- camera that fits the land, and interaction ---------- */
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  let stirred = false;
  let active = -1, down = null, mouse = null, yaw = 0, yawGoal = 0, pan = 0, panGoal = 0, tiltX = 0, tiltY = 0, entered = 0;
  const view = { half: 18, hh: 8, cx: 0, cy: 0, w: 2, h: 1, narrow: false, maxPan: 0 };

  const door = new T.Vector3();
  let dive = 0, diving = 0, inside = null, busy = false, onScreen = true;

  const resize = () => {
    if (inside) return;
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setSize(w, h, false);
    sky.size(w, h);
    view.narrow = w < 620;
    view.w = w; view.h = h;
    framed = null;
    fit(AZIMUTH + yaw);
    draw = true;
  };
  let draw = true, framed = null;
  /* the frame follows the island as it turns, so no side is ever cut off */
  function fit(az) {
    if (framed !== null && Math.abs(az - framed) < 0.002) return;
    framed = az;
    const dir = new T.Vector3(Math.sin(az) * Math.cos(ELEVATION), Math.sin(ELEVATION), Math.cos(az) * Math.cos(ELEVATION));
    const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), dir).normalize();
    const up = new T.Vector3().crossVectors(dir, right);
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const [x, y, z] of [[-18, -1.2, 6.5], [-14, -1.2, 11], [14, -1.2, 11], [18, -1.2, 6.5], [-17, 0, -8], [17, 0, -8], [-18, -1.2, -7], [18, -1.2, -7], [-14, -1.2, -9], [14, -1.2, -9], [-9, 2.6, -8], [2.4, 3.0, -8.2], [3.6, 4.2, -5.2]]) {
      const v = new T.Vector3(x, y, z), a = v.dot(right), b = v.dot(up);
      minX = Math.min(minX, a); maxX = Math.max(maxX, a); minY = Math.min(minY, b); maxY = Math.max(maxY, b);
    }
    view.cx = (minX + maxX) / 2;
    view.half = Math.max((maxX - minX) / 2 + (view.narrow ? 0.8 : 0.3), ((maxY - minY) / 2 + 0.75) * view.w / view.h);
    view.hh = view.half * view.h / view.w;
    /* any spare height goes to the sky above, not below the sea */
    view.cy = (minY + maxY) / 2 - 0.35 + Math.max(0, view.hh - ((maxY - minY) / 2 + 0.75)) * 0.8;
    Object.assign(camera, { left: -view.half, right: view.half, top: view.hh, bottom: -view.hh });
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(root);

  /* closer looks, so small moments can be seen on any screen */
  let closer = 0, near = 0;
  const focus = new T.Vector3(), focusGoal = new T.Vector3();
  let focusSpan = 7, mid = new T.Vector3();
  const aim = k => {
    const az = AZIMUTH + yaw + tiltX * 0.025, el = ELEVATION + tiltY * 0.025;
    fit(AZIMUTH + yaw);
    const d = dive * dive * (3 - 2 * dive);
    near += ((closer && !diving && !dive ? 1 : 0) - near) * k;
    if (near < 0.002 && !closer) near = 0;
    focus.lerp(focusGoal, k);
    const f = near * (1 - d);
    camera.position.set(Math.sin(az) * Math.cos(el) * 95, Math.sin(el) * 95, Math.cos(az) * Math.cos(el) * 95);
    /* turn towards the door first, then close in, so the building never leaves the frame */
    const m = 1 - Math.pow(1 - d, 3);
    mid.copy(focus).multiplyScalar(f).lerp(door, m);
    camera.position.add(mid);
    camera.lookAt(mid);
    camera.updateMatrixWorld();
    const away = (1 - f) * (1 - m);
    camera.translateY(view.cy * away);
    camera.translateX(view.cx * away);
    camera.updateMatrixWorld();
    const zoom = (1 + d * d * (Math.max(5, view.half / 2.2) - 1)) * (1 + f * (Math.max(1, view.half / focusSpan) - 1));
    if (Math.abs(camera.zoom - zoom) > 1e-4) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
  };
  const lookCloser = () => {
    const spots = [["Whole island"], ["Beach life", 0.6, shore(0.6) - 1.5, 6.5]];
    if (day.hour >= couple.from && day.hour < couple.to) spots.push(["A quiet moment", couple.x, couple.z, 1.5]);
    spots.push(["Café and pool", -5.8, 0.8, 5]);
    closer = (closer + 1) % spots.length;
    if (closer) {
      const [, x, z, span] = spots[closer];
      focusGoal.set(x, 0.25, z); focusSpan = span;
      if (!near) focus.copy(focusGoal);
      yawGoal = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
    }
    select(-1);
    return spots[(closer + 1) % spots.length][0];
  };

  const tap = new T.Vector3();
  const pick = e => {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (view.narrow && e.pointerType !== "mouse") {
      /* fingers are wider than a small hotel: take the nearest one within reach */
      let best = -1, near = 26;
      buildings.forEach((b, i) => {
        for (const y of [0.3, b.top * 0.5, b.top * 0.85]) {
          tap.set(b.x, y, b.z).project(camera);
          const d = Math.hypot(r.left + (tap.x + 1) / 2 * r.width - e.clientX, r.top + (1 - tap.y) / 2 * r.height - e.clientY);
          if (d < near) { near = d; best = i; }
        }
      });
      if (best >= 0) return best;
    }
    const found = ray.intersectObjects(hits, false)[0];
    return found ? found.object.userData.index : -1;
  };
  const select = i => {
    if (i === active) return;
    active = i;
    label.classList.toggle("show", i >= 0);
    canvas.style.cursor = i >= 0 ? "pointer" : "";
    if (i < 0) return;
    label.querySelector(".city-type").textContent = buildings[i].type;
    label.querySelector(".city-name").textContent = buildings[i].name;
    root.dispatchEvent(new CustomEvent("city:select", { detail: { index: i, name: buildings[i].name, type: buildings[i].type } }));
  };
  canvas.addEventListener("pointerdown", e => { if (!busy) down = { x: e.clientX, y: e.clientY, last: e.clientX, moved: false }; });
  canvas.addEventListener("pointermove", e => {
    if (busy) return;
    if (down) {
      if (Math.abs(e.clientX - down.x) > 7) down.moved = true;
      if (down.moved) {
        const dx = e.clientX - down.last;
        down.last = e.clientX;
        /* all the way round: a drag across the picture is most of a full turn */
        yawGoal -= dx / root.clientWidth * Math.PI * 1.6;
        canvas.setPointerCapture(e.pointerId);
        select(-1);
      }
    }
    if (e.pointerType === "mouse") { mouse = e; if (!down) stirred = true; }
  });
  canvas.addEventListener("pointerup", e => {
    if (!busy && down && !down.moved) {
      const i = pick(e);
      /* a mouse click steps inside; a finger first shows the name, then a second tap steps inside */
      if (i >= 0 && (e.pointerType === "mouse" || i === active)) { select(i); enter(i); }
      else select(i);
    }
    down = null;
  });
  canvas.addEventListener("pointercancel", () => { down = null; });
  canvas.addEventListener("pointerleave", e => { if (!busy && e.pointerType === "mouse") { mouse = null; select(-1); } });
  document.addEventListener("pointerdown", e => { if (!busy && !(root.closest(".world") || root).contains(e.target)) select(-1); });
  root.addEventListener("keydown", e => {
    if (busy) return;
    if (e.key === "Enter" && active >= 0) { e.preventDefault(); enter(active); return; }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      select((active + step + buildings.length) % buildings.length);
      panGoal = T.MathUtils.clamp(buildings[active].x, -view.maxPan, view.maxPan);
    }
    if (e.key === "Escape") select(-1);
  });
  root.addEventListener("blur", () => { if (!busy) select(-1); });
  /* used by the arrows under the island */
  root.cityCount = buildings.length;
  root.cityTurn = d => { select(-1); yawGoal += d; };
  root.cityPick = i => { select(i); panGoal = T.MathUtils.clamp(buildings[i].x, -view.maxPan, view.maxPan); };

  /* ---------- stepping inside a property ---------- */
  const kit = { renderer, env: scene.environment, MAT, plaster, blobGeo, blobMat, calm, bucket, into, flush, slabGeo, day: () => day };
  const loop = () => renderer.setAnimationLoop(inside ? inside.step : onScreen ? frame : null);
  const leave = () => {
    if (!busy) return;
    const was = inside;
    inside = null;
    if (was) {
      was.close();
      renderer.autoClear = false;
      root.prepend(canvas);
      resize();
    }
    previous = 0;
    renderer.shadowMap.needsUpdate = true;
    diving = -1;
    busy = false;
    loop();
    root.focus({ preventScroll: true });
  };
  const onClose = { request: () => { history.state && history.state.inside !== undefined ? history.back() : leave(); } };
  addEventListener("popstate", () => leave());
  async function enter(i) {
    if (busy) return;
    busy = true;
    mouse = null; down = null; stirred = false; closer = 0;
    canvas.style.cursor = "";
    select(i);
    const b = buildings[i], turn = PROPERTIES[i][5];
    door.set(b.x + Math.sin(turn) * 0.9, 0.55, b.z + Math.cos(turn) * 0.9);
    /* swing back to the front first, so the camera heads for the entrance and not a rear wall */
    yawGoal = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
    diving = 1;
    history.pushState({ inside: i }, "");
    try {
      root.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
      const [module] = await Promise.all([import("./interiors.js?v=3"), new Promise(done => setTimeout(done, calm ? 0 : 260))]);
      /* the visitor may have pressed Back while it was loading */
      if (!busy || !history.state || history.state.inside !== i) return;
      renderer.autoClear = true;
      inside = module.open(kit, i, b.name, b.type, onClose);
      if (window.__CITY_TEST) root.interior = inside;
      loop();
    } catch (e) {
      console.warn("Interior unavailable", e);
      onClose.request();
    }
  }
  root.cityEnter = enter;

  /* ---------- the camera drone ---------- */
  const drone = new T.Group(), rotors = [];
  const dark = std(0x252a33, { roughness: 0.35, metalness: 0.5 });
  drone.add(new T.Mesh(new T.BoxGeometry(0.3, 0.11, 0.2), MAT.white), new T.Mesh(new T.SphereGeometry(0.06, 12, 8).translate(0.1, -0.08, 0), dark));
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const arm = new T.Mesh(new T.BoxGeometry(0.32, 0.025, 0.03), dark);
    arm.position.set(sx * 0.16, 0.02, sz * 0.13); arm.rotation.y = -sx * sz * 0.7;
    const blade = new T.Mesh(new T.BoxGeometry(0.28, 0.008, 0.03), dark);
    blade.position.set(sx * 0.28, 0.08, sz * 0.23);
    drone.add(arm, blade); rotors.push(blade);
  }
  drone.scale.setScalar(2);
  world.add(drone);
  const fly = t => {
    const a = t * 0.22;
    drone.position.set(1.5 + Math.sin(a) * 5.5, 3.4 + Math.sin(t * 1.7) * 0.07, 2.6 + Math.cos(a) * 1.8);
    drone.rotation.set(0, a, Math.sin(a * 2) * 0.08);
    rotors.forEach((r, i) => { r.rotation.y = t * 23 + i * 1.6; });
  };
  fly(3);


  /* ---------- the day itself ---------- */
  renderer.autoClear = false;
  const warm = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const spill = (list, color) => {
    const m = new T.InstancedMesh(blobGeo, new T.MeshBasicMaterial({ map: warm, color, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false }), list.length);
    const q = new T.Quaternion();
    list.forEach(([x, y, z, w], i) => m.setMatrixAt(i, mtx.compose(pos.set(x, y, z), q, scl.set(w, 1, w))));
    m.frustumCulled = false;
    world.add(m);
    return m;
  };
  const lampList = kits.lamp.list;
  const streetSpill = spill(lampList.map(([x, , z]) => [x, 0.075, z, 1.5]), 0xffb25a);
  const doorSpill = spill(buildings.map(b => [b.x, 0.08, b.z + 0.75, 2.3]), 0xffa84c);
  const poolSpill = spill(poolSpots.map(([x, y, z, w]) => [x, y, z, w * 1.9]), 0x35c8e0);
  const tableSpill = spill(glowSpots.map(([x, y, z, w]) => [x, y, z, w]), 0xffa145);
  const halos = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(lampList.flatMap(([x, y, z]) => [x, y + 0.62, z]), 3)),
    new T.PointsMaterial({ map: warm, color: 0xffc46a, size: 18, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  halos.frustumCulled = false;
  world.add(halos);
  nightThings.forEach(([g]) => world.add(g));
  const lampBulbs = kits.lamp.material, bulbDay = new T.Color(0xded6c2), bulbNight = new T.Color(0xffe2a0).multiplyScalar(1.7);

  /* the page keeps the one clock (atmos.js); the island follows it */
  const atmos = window.SSAtmos;
  let hour = atmos ? atmos.hour : 10, goalHour = hour, auto = false, moving = true, follow = 4, shown = "", skyCss = "", shadowAt = new T.Vector3(), shadowWait = 0;
  const presence = (from, to, h) => T.MathUtils.smoothstep(h, from - 0.12, from + 0.12) * (1 - T.MathUtils.smoothstep(h, to - 0.12, to + 0.12));
  const announce = () => {
    const text = clockText(hour);
    if (text === shown) return;
    shown = text;
    root.dispatchEvent(new CustomEvent("city:time", { detail: { clock: text, phase: phaseName(hour), place: placeOf(hour), auto: atmos ? atmos.auto : auto, hour } }));
  };
  const applyDay = dt => {
    sample(hour, day);
    const h = day.hour, late = 1 - 0.35 * T.MathUtils.smoothstep(h, 22.8, 24.5);
    sun.color.copy(day.sun);
    sun.intensity = day.sunPower;
    sun.position.copy(day.from).setLength(34);
    shadowWait -= dt;
    if (shadowWait <= 0 && shadowAt.distanceTo(sun.position) > 0.35) { shadowAt.copy(sun.position); renderer.shadowMap.needsUpdate = true; shadowWait = 0.1; }
    hemi.color.copy(day.above);
    hemi.groundColor.copy(day.ground);
    hemi.intensity = day.ambient * (1 + day.stars * 0.22) + sky.flash.value * 0.35;
    scene.environmentIntensity = day.env;
    scene.fog.color.copy(day.low);
    poolMat.emissiveIntensity = day.lamps * 0.75;
    lantern.emissiveIntensity = 0.2 + day.lamps * 2.4;
    streetSpill.material.opacity = day.lamps * 0.5;
    doorSpill.material.opacity = day.lamps * 0.46 * late;
    poolSpill.material.opacity = day.lamps * 0.4;
    tableSpill.material.opacity = day.lamps * 0.55;
    halos.material.opacity = day.lamps * 0.85;
    halos.material.size = Math.max(7, root.clientWidth / 62) * camera.zoom ** 0.6;
    halos.visible = streetSpill.visible = doorSpill.visible = poolSpill.visible = tableSpill.visible = day.lamps > 0.01;
    lampBulbs.color.lerpColors(bulbDay, bulbNight, day.lamps);
    nightThings.forEach(([g, from, to]) => { g.visible = h > from - 0.1 && h < to; });
    glowSpots.forEach(([x, y, z, w, from, to], i) => {
      const s = w * presence(from, to, h);
      tableSpill.setMatrixAt(i, mtx.compose(pos.set(x, y, z), quat.identity(), scl.set(s, 1, s)));
    });
    tableSpill.instanceMatrix.needsUpdate = true;
    signFace.color.setScalar(1 - day.lamps * 0.14);
    seaLight.uGlint.value.copy(day.glint).multiplyScalar(day.glintPower);
    seaLight.uGlintX.value = T.MathUtils.clamp(day.from.x * 0.34, -11, 11);
    seaLight.uFlash.value.copy(sky.flash.color).multiplyScalar(sky.flash.value * 1.5);
    seaLight.uFlashX.value = (sky.flash.x - 0.5) * 30;
    for (const p of people) p.here = p.hours ? presence(p.hours[0] + (p.i % 5) * 0.07, p.hours[1] - (p.i % 7) * 0.05, h) : 1;
    ball.visible = kids[0].p.here > 0.5;
    const css = "#" + day.top.getHexString() + " #" + day.low.getHexString();
    if (css !== skyCss) {
      skyCss = css;
      const [a, b] = css.split(" ");
      root.style.setProperty("--sky-top", a);
      root.style.setProperty("--sky-low", b);
    }
    announce();
  };
  const passTime = dt => {
    if (atmos) { hour = goalHour = atmos.hour; return; }
    if (auto) {
      /* the day takes about a minute and a half, and the small hours pass quickly */
      goalHour += dt * (goalHour < 24 ? 18.5 / 95 : 5.5 / 8);
      if (goalHour >= 29.5) { goalHour -= 24; hour -= 24; }
      follow = 4;
    }
    hour += (goalHour - hour) * (1 - Math.exp(-dt * follow));
    if (Math.abs(goalHour - hour) < 0.002) hour = goalHour;
  };
  const setHour = (h, speed = 5) => { if (atmos) return atmos.setHour(h, speed); auto = false; goalHour = h; follow = speed; shown = ""; };
  root.cityTime = u => setHour(hourAt(u));
  if (atmos) root.cityAuto = () => atmos.toggleAuto(); else
  root.cityAuto = () => {
    auto = !auto;
    if (auto) goalHour = hour = wrap(hour);
    else goalHour = hour;
    shown = "";
    return auto;
  };
  root.cityMotion = () => (moving = !moving);
  root.cityCloser = () => lookCloser();

  /* ---------- the loop ---------- */
  const point = new T.Vector3();
  let previous = 0, clock = 3, shadowDirty = 0;
  const frame = now => {
    const dt = Math.max(0, Math.min(0.05, (now - (previous || now)) / 1000));
    previous = now;
    if (moving) clock += dt;
    ease = 1 - Math.exp(-dt * 5);
    entered = calm ? 9 : entered + dt;
    const k = calm ? 1 : 1 - Math.exp(-dt * 6);
    const t = clock;
    time.value = t;

    if (mouse && !(down && down.moved)) select(pick(mouse));
    if (stirred && !(atmos ? atmos.auto : auto) && mouse && !down && !closer && active < 0 && !diving) {
      const box = canvas.getBoundingClientRect();
      setHour(hourAt(T.MathUtils.clamp((mouse.clientX - box.left) / box.width * 1.1 - 0.05, 0, 1)), 2.2);
    }
    stirred = false;
    passTime(dt);
    yaw += (yawGoal - yaw) * k;
    pan += (panGoal - pan) * k;
    const r = root.getBoundingClientRect();
    const mx = mouse && !calm ? (mouse.clientX - r.left) / r.width - 0.5 : 0;
    const my = mouse && !calm ? (mouse.clientY - r.top) / r.height - 0.5 : 0;
    tiltX += (mx - tiltX) * k * 0.35;
    tiltY += (my - tiltY) * k * 0.35;
    if (diving) {
      dive = calm ? (diving > 0 ? 1 : 0) : T.MathUtils.clamp(dive + diving * dt / 0.3, 0, 1);
      if (dive === (diving > 0 ? 1 : 0)) { if (diving < 0) select(-1); diving = 0; }
    }
    aim(k);

    buildings.forEach((b, i) => {
      const goal = i === active ? 1 : 0;
      if (Math.abs(goal - b.on) > 0.004) shadowDirty = 2;
      b.on += (goal - b.on) * k;
      b.group.position.y = b.on * 0.42;
      const lit = day.lamps * (day.hour > 22.8 && i % 3 === 0 ? 0.35 : 1);
      b.glass.emissiveIntensity = b.on * 0.75 + lit * (0.34 + ((i * 7) % 5) * 0.1);
      b.glow.emissiveIntensity = 0.22 + b.on * 1.0 + lit * 1.25;
      b.halo.material.opacity = b.on * 0.9;
    });
    if (shadowDirty > 0) { renderer.shadowMap.needsUpdate = true; shadowDirty--; }

    ripple.offset.set(t * 0.018, -t * 0.09);
    sky.update(day, t, moving ? dt : 0, !calm && moving && day.hour > 20.3 && day.hour < 23.8);
    bursting = sky.flash.value > 0.03 ? 1 : 0;
    applyDay(dt);
    for (const a of actors) a(t);
    if (kids[0].p.here > 0) playBall(t);
    drawPeople();
    fly(t);
    drone.visible = day.hour < 20.4;
    birds.forEach(b => { b.bird.visible = day.hour < 19.8; });
    boats.forEach((b, i) => {
      const x = (((b.x + t * b.speed + 15) % 30) + 30) % 30 - 15;
      b.g.position.set(x, -0.24 + Math.sin(t * 1.3 + i * 2) * 0.025, b.z + Math.sin(t * 0.21 + i) * 0.2);
      b.g.rotation.set(Math.sin(t * 1.1 + i) * 0.04, b.speed > 0 ? 0 : Math.PI, Math.sin(t * 0.8 + i * 3) * 0.025);
      b.g.scale.setScalar(Math.min(1, (15 - Math.abs(x)) * 0.8));
    });
    birds.forEach(({ bird, wings, i }) => {
      const a = t * 0.16 - i * 0.35;
      bird.position.set(-3 + Math.cos(a) * 9 + i * 0.3, 3.6 + i * 0.2 + Math.sin(t + i) * 0.1, 5 + Math.sin(a) * 3);
      bird.rotation.y = -a - Math.PI / 2;
      wings.forEach((w, s) => { w.rotation.x = (s ? 1 : -1) * Math.sin(t * 6 + i * 2) * 0.45; });
    });

    renderer.clear();
    renderer.render(sky.scene, sky.camera);
    renderer.clearDepth();
    renderer.render(scene, camera);

    if (active >= 0) {
      const b = buildings[active];
      point.set(b.x, b.top + b.group.position.y + 0.1, b.z).project(camera);
      const px = (point.x + 1) / 2 * root.clientWidth, py = (1 - point.y) / 2 * root.clientHeight;
      const w = label.offsetWidth, h = label.offsetHeight;
      const left = Math.max(0, Math.min(root.clientWidth - w, px - w / 2)), topPx = Math.max(0, py - h - 20);
      label.style.transform = `translate(${left.toFixed(1)}px,${topPx.toFixed(1)}px)`;
      label.style.setProperty("--stem", Math.max(4, Math.min(w - 4, px - left)) + "px");
      label.style.setProperty("--drop", Math.max(4, py - topPx - h) + "px");
    }
  };

  resize();
  /* only draw while the scene is on screen */
  new IntersectionObserver(entries => {
    onScreen = entries[entries.length - 1].isIntersecting;
    if (inside) return;
    previous = 0;
    renderer.shadowMap.needsUpdate = true;
    loop();
  }).observe(root);
  /* phones may take the graphics memory back; show the still picture until it returns */
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); root.classList.remove("ready"); });
  canvas.addEventListener("webglcontextrestored", () => { root.classList.add("ready"); previous = 0; renderer.shadowMap.needsUpdate = true; loop(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { previous = 0; loop(); } });
  root.classList.add("ready");
  /* fetch the interior code while the browser is quiet, so the first step inside is instant; nothing is built until then */
  setTimeout(() => import("./interiors.js?v=3").catch(() => {}), 1500);

  if (window.__CITY_TEST) root.city = {
    step: frame, renderer, camera, select, enter, leave, buildings, people, kids, ball, signGroup, world, view,
    get ball_state() { return ballState; }, setHour: h => { if (atmos) atmos.jump(h); auto = false; hour = goalHour = h; shown = ""; renderer.shadowMap.needsUpdate = true; shadowAt.set(0, 0, 0); }, get hour() { return hour; }, get clock() { return clock; }, sky, couple, holdPoint, pan: v => { panGoal = pan = v; }
  };
}
