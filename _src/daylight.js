/* One day on the island: what the sky, sun, moon and lamps are doing at any hour.
   Hours run from 5.5 (05:30) to 29.5 (05:30 next morning), so the cycle joins up. */
import * as T from "./three.module.js";

/* hour, sky top, sky low, sun colour, sun strength, ambient sky, ambient ground, ambient strength, reflections, lamps, stars, sea glint, glint strength */
const KEYS = [
  [5.5, 0x34426f, 0xc99aa2, 0xff9a72, 0.55, 0x8e9cc8, 0x514858, 0.78, 0.17, 0.65, 0.3, 0xffb9a0, 0.35],
  [6.6, 0x7f9ecb, 0xffc79c, 0xffb06a, 1.7, 0xc2cdea, 0x7d6650, 0.8, 0.26, 0.18, 0, 0xffc58a, 0.9],
  [9, 0x93c2e8, 0xf3eee0, 0xffe4b8, 2.6, 0xdde9f8, 0x8f7a54, 0.85, 0.34, 0, 0, 0xfff1cf, 0.35],
  [13, 0x74b2e8, 0xe4f0f6, 0xfff1d6, 2.85, 0xe2eeff, 0x97825a, 0.88, 0.36, 0, 0, 0xffffff, 0.25],
  [16.4, 0x86b3de, 0xf8e2bc, 0xffd18a, 2.65, 0xd9ddee, 0x94744a, 0.84, 0.33, 0, 0, 0xffe2a8, 0.55],
  [17.8, 0x869ac6, 0xffbe70, 0xff962e, 2.75, 0xe8bfb4, 0x92602f, 0.66, 0.28, 0.12, 0, 0xffa54a, 1.3],
  [19, 0x554f8d, 0xf98a6c, 0xff7442, 1.5, 0xa796c8, 0x6d4a4a, 0.74, 0.2, 0.55, 0.08, 0xff7a46, 1.25],
  [19.9, 0x1d2c63, 0x6270ab, 0x8c9fe0, 0.6, 0x6a81c0, 0x33364f, 0.9, 0.13, 0.92, 0.55, 0x9db4ff, 0.55],
  [21.2, 0x0a1333, 0x26356a, 0xa3bcf2, 0.85, 0x4f69ad, 0x272c44, 0.92, 0.1, 1, 1, 0xbfd2ff, 0.9],
  [24, 0x060c25, 0x192650, 0x98b0ea, 0.72, 0x435b9b, 0x20253a, 0.86, 0.085, 0.82, 1, 0xb4c8ff, 0.8],
  [28.4, 0x0a1130, 0x2a305c, 0x8fa4dc, 0.55, 0x455890, 0x25273a, 0.82, 0.09, 0.7, 0.9, 0xaabcf0, 0.55]
];
KEYS.push([29.5, ...KEYS[0].slice(1)]);
const COLOURS = [1, 2, 3, 5, 6, 11];
const NAMES = ["", "top", "low", "sun", "sunPower", "above", "ground", "ambient", "env", "lamps", "stars", "glint", "glintPower"];
const keys = KEYS.map(k => k.map((v, i) => (COLOURS.includes(i) ? new T.Color(v) : v)));
const smooth = u => u * u * (3 - 2 * u);
const step = (a, b, v) => T.MathUtils.smoothstep(v, a, b);

export const wrap = h => ((h - 5.5) % 24 + 24) % 24 + 5.5;

export const makeState = () => Object.fromEntries(NAMES.slice(1).map((n, i) => [n, COLOURS.includes(i + 1) ? new T.Color() : 0]).concat([["from", new T.Vector3()], ["hour", 10]]));

/* fills `s` for the hour; nothing is allocated, so it can run every frame */
export function sample(hour, s) {
  const h = wrap(hour);
  let i = 0;
  while (i < keys.length - 2 && h > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], u = smooth(T.MathUtils.clamp((h - a[0]) / (b[0] - a[0]), 0, 1));
  for (let n = 1; n < NAMES.length; n++) {
    if (COLOURS.includes(n)) s[NAMES[n]].lerpColors(a[n], b[n], u);
    else s[NAMES[n]] = a[n] + (b[n] - a[n]) * u;
  }
  /* the sun crosses from east to west, then the one light becomes the moon */
  const day = T.MathUtils.clamp((h - 5.6) / 13.9, 0, 1) * Math.PI;
  const night = step(19.2, 20.6, h) * (1 - step(28.6, 29.5, h));
  const east = 1 - step(28.6, 29.5, h);
  s.from.set(-Math.cos(day) * 30, 3.6 + Math.sin(day) * 25, 14);
  if (east < 1 && h > 24) s.from.set(-30, 3.6, 14).lerp(MOON, east);
  else s.from.lerp(MOON, night);
  s.hour = h;
  return s;
}
const MOON = new T.Vector3(13, 21, 9);

export const clockText = hour => {
  const m = Math.round(wrap(hour) * 60 / 5) * 5 % 1440;
  return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
};
export const phaseName = hour => {
  const h = wrap(hour);
  return h < 6.2 ? "Early morning" : h < 7.4 ? "Sunrise" : h < 11.9 ? "Morning" : h < 16.8 ? "Afternoon" : h < 18.4 ? "Golden hour"
    : h < 19.6 ? "Sunset" : h < 20.4 ? "Blue hour" : h < 22.5 ? "Night" : h < 29 ? "Late night" : "Early morning";
};

/* the slider gives golden hour and sunset more room than a flat clock would */
const STOPS = [[0, 5.5], [0.24, 10], [0.46, 15], [0.58, 17.8], [0.68, 19.2], [0.8, 21], [1, 24]];
const along = (v, from, to) => {
  let i = 0;
  while (i < STOPS.length - 2 && v > STOPS[i + 1][from]) i++;
  const a = STOPS[i], b = STOPS[i + 1];
  return a[to] + (b[to] - a[to]) * T.MathUtils.clamp((v - a[from]) / (b[from] - a[from]), 0, 1);
};
export const hourAt = u => along(u, 0, 1);
export const placeOf = hour => along(Math.min(24, wrap(hour)), 1, 0);

/* ---------- everything in the sky, drawn flat behind the island ---------- */
export function createSky() {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0, 1, 1, 0, -1, 1);
  let seed = 41;
  const rand = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const round = (inner, outer) => {
    const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
    const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(inner, "rgba(255,255,255,1)"); r.addColorStop(outer, "rgba(255,255,255,.18)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  };
  const flat = (map, o = {}) => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, ...o });
  const quad = new T.PlaneGeometry(1, 1);

  /* stars: two sets that twinkle out of step */
  const dot = round(0.2, 0.5);
  const stars = [0, 1].map(k => {
    const pos = [];
    for (let i = 0; i < 130; i++) pos.push(rand(), 1 - rand() ** 1.7 * 0.7, 0);
    const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    const p = new T.Points(g, new T.PointsMaterial({ map: dot, color: k ? 0xcfdcff : 0xfff3dc, size: k ? 2.2 : 3.2, sizeAttenuation: false, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    scene.add(p);
    return p;
  });

  const body = (map, color) => { const m = new T.Mesh(quad, flat(map, { color })); scene.add(m); return m; };
  const halo = body(round(0, 0.25), 0xffc27a);
  const disc = body(round(0.62, 0.7), 0xfff0cc);
  const moonTex = (() => {
    const c = Object.assign(document.createElement("canvas"), { width: 96, height: 96 }), g = c.getContext("2d");
    g.fillStyle = "#eef1fa"; g.beginPath(); g.arc(48, 48, 40, 0, 7); g.fill();
    for (const [x, y, r] of [[36, 36, 9], [58, 52, 13], [44, 66, 6], [62, 30, 5]]) { g.fillStyle = "rgba(150,160,190,.35)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  const moonGlow = body(round(0, 0.3), 0x9fb6ff);
  const moon = body(moonTex, 0xffffff);

  const cloudTex = (() => {
    const c = Object.assign(document.createElement("canvas"), { width: 256, height: 96 }), g = c.getContext("2d");
    for (let i = 0; i < 26; i++) {
      const x = rand(40, 216), y = rand(42, 68), r = rand(14, 34);
      const f = g.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, "rgba(255,255,255,.5)"); f.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return new T.CanvasTexture(c);
  })();
  const clouds = Array.from({ length: 7 }, (_, i) => {
    const m = body(cloudTex, 0xffffff);
    m.userData = { x: rand(), y: 0.99 - rand(0, 0.3), w: rand(0.13, 0.27), v: rand(0.0016, 0.0048) * (i % 3 ? 1 : 0.55) };
    return m;
  });

  /* fireworks: a rising spark, then a slow bloom that falls and fades */
  const MAX = 270;
  const shells = Array.from({ length: 3 }, () => {
    const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(new Float32Array(MAX * 3), 3));
    const p = new T.Points(g, new T.PointsMaterial({ map: dot, size: 4, sizeAttenuation: false, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending }));
    p.visible = false; p.frustumCulled = false;
    const glow = new T.Mesh(quad, flat(round(0, 0.3), { blending: T.AdditiveBlending }));
    glow.visible = false;
    scene.add(glow, p);
    return { p, glow, age: -1, dirs: new Float32Array(MAX * 2), x: 0, y: 0 };
  });
  const TINTS = [0xffd27a, 0xff7f8f, 0x8fd0ff, 0xb9f28f, 0xf2f0ff, 0xd79bff];
  let wait = 2.5, count = 0;
  const flash = { value: 0, x: 0.5, color: new T.Color() };
  const launch = (shell, aspect) => {
    shell.age = 0;
    const left = count % 2 === 0;
    shell.x = left ? 0.1 + (count * 0.071) % 0.22 : 0.9 - (count * 0.093) % 0.22;
    shell.y = 0.8 + (count * 0.037) % 0.1;
    shell.p.material.color.setHex(TINTS[count % TINTS.length]);
    const ring = count % 3 === 2;
    for (let i = 0; i < MAX; i++) {
      /* each spark is drawn three times along its path, which reads as a short trail */
      const n = Math.floor(i / 3), a = n * 2.39996, r = (ring && n % 4 ? 0.2 : 0.07 + 0.14 * Math.sqrt((n + 0.5) / (MAX / 3))) * (1 - (i % 3) * 0.14);
      shell.dirs[i * 2] = Math.cos(a) * r / aspect; shell.dirs[i * 2 + 1] = Math.sin(a) * r;
    }
    count++;
  };

  let W = 2, H = 1;
  const place = (m, x, y, size) => { m.position.set(x, y, 0); m.scale.set(size * H / W, size, 1); };

  const update = (s, t, dt, fireworks) => {
    const h = s.hour, aspect = W / H;
    stars.forEach((p, k) => { p.material.opacity = s.stars * (0.72 + 0.28 * Math.sin(t * (k ? 1.9 : 1.1) + k * 2)); p.visible = p.material.opacity > 0.02; });
    /* the sun: rises on the left, sinks on the right */
    const day = (h - 5.9) / 13.6;
    disc.visible = halo.visible = day > 0 && day < 1;
    if (disc.visible) {
      const x = 0.05 + day * 0.9, y = 0.8 + Math.sin(day * Math.PI) * 0.12;
      const low = 1 - Math.min(1, Math.sin(day * Math.PI) * 2.2);
      place(disc, x, y, 0.085 + low * 0.04);
      place(halo, x, y, 0.4 + low * 0.5);
      disc.material.color.setHex(0xfff4d6).lerp(s.sun, low);
      halo.material.color.copy(s.sun);
      halo.material.opacity = 0.35 + low * 0.45;
      disc.material.opacity = Math.min(1, day * 14, (1 - day) * 14);
    }
    const lunar = step(19.3, 20.4, h) * (1 - step(28.4, 29.3, h));
    moon.visible = moonGlow.visible = lunar > 0.01;
    if (moon.visible) {
      const u = T.MathUtils.clamp((h - 19.3) / 9.5, 0, 1);
      const x = 0.7 + u * 0.22, y = 0.85 + Math.sin(u * Math.PI) * 0.08;
      place(moon, x, y, 0.105); place(moonGlow, x, y, 0.36);
      moon.material.opacity = lunar; moonGlow.material.opacity = lunar * 0.4;
    }
    for (const c of clouds) {
      const d = c.userData, x = ((d.x + t * d.v) % 1.35) - 0.17;
      c.position.set(x, d.y, 0);
      c.scale.set(d.w, d.w * aspect * 0.34, 1);
      c.material.color.copy(s.low).lerp(WHITE, 0.45 * (1 - s.stars));
      c.material.opacity = 0.9 - s.stars * 0.62;
    }
    /* fireworks come as short displays with long quiet gaps */
    flash.value *= Math.exp(-dt * 2.4);
    if (fireworks) {
      wait -= dt;
      if (wait <= 0) {
        const free = shells.find(sh => sh.age < 0);
        if (free) { launch(free, aspect); wait = count % 4 ? 0.9 : 70; }
      }
    } else wait = Math.min(wait, 2.5);
    for (const sh of shells) {
      if (sh.age < 0) { sh.p.visible = sh.glow.visible = false; continue; }
      const before = sh.age;
      sh.age += dt;
      const pos = sh.p.geometry.attributes.position, rise = 1.1;
      sh.p.visible = true;
      if (sh.age < rise) {
        const u = sh.age / rise, y = 0.45 + (sh.y - 0.45) * (1 - (1 - u) ** 2);
        for (let i = 0; i < MAX; i++) pos.setXYZ(i, sh.x, i < 12 ? y - i * 0.007 * (1 - u) : -1, 0);
        sh.p.material.opacity = 0.9; sh.p.material.size = 4;
        sh.glow.visible = false;
      } else {
        if (before < rise) { flash.value = 1; flash.x = sh.x; flash.color.copy(sh.p.material.color); }
        const a = sh.age - rise, out = 1 - Math.exp(-a * 2.6);
        for (let i = 0; i < MAX; i++) pos.setXYZ(i, sh.x + sh.dirs[i * 2] * out, sh.y + sh.dirs[i * 2 + 1] * out - a * a * 0.022, 0);
        sh.p.material.opacity = Math.max(0, 1 - a / 2.3);
        sh.p.material.size = Math.max(3, 8 - a * 2);
        sh.glow.visible = true;
        place(sh.glow, sh.x, sh.y, 0.5);
        sh.glow.material.color.copy(sh.p.material.color);
        sh.glow.material.opacity = Math.max(0, 0.55 - a * 0.6);
        if (a > 2.3) sh.age = -1;
      }
      pos.needsUpdate = true;
    }
  };
  return { scene, camera, update, flash, size: (w, h) => { W = w; H = h; } };
}
const WHITE = new T.Color(0xffffff);
