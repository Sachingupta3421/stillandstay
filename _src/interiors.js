/* Still & Stay: walk-in miniature interiors. Loaded only when a visitor steps into a property.
   Only the space being looked at is ever built; it is thrown away when the visitor moves on. */
import * as T from "./three.module.js";

/* ---------- the properties ----------
   Every property here is invented. To give a real hotel its own interior, add an entry with its
   colours and spaces; a space can also name a custom builder registered in SPACES below. */
const ROOMS = {
  standard: ["Standard room", "A compact, calm room with everything within reach."],
  deluxe: ["Deluxe room", "More space, a bathtub and a place to sit."],
  premium: ["Premium room", "A wider bed, a window bench and softer light."],
  suite: ["Suite", "Sleeping and living areas side by side."],
  balcony: ["Balcony room", "Doors that open to a private balcony."]
};
const FACILITIES = {
  restaurant: ["Restaurant", "Laid tables and an open kitchen counter."],
  pool: ["Swimming pool", "Water, loungers and shade."],
  rooftop: ["Rooftop", "Evening seating under strings of light."],
  garden: ["Garden", "Paths, a fountain and quiet benches."],
  spa: ["Spa", "Treatment beds, warm light and a plunge bath."],
  lounge: ["Lounge", "Deep chairs, books and a fireside."],
  bar: ["Bar", "A counter, high stools and a back shelf."],
  terrace: ["Outdoor seating", "Small tables in the open air."]
};
const LOOK = {
  sand:  { wall: 0xe6c9a4, trim: 0xf6f1e6, accent: 0xb9763f, cloth: 0x8f3f3a, floor: "marble", arch: true },
  azure: { wall: 0xf2efe8, trim: 0xffffff, accent: 0x2f6d80, cloth: 0x35607a, floor: "oak" },
  sun:   { wall: 0xf1ddc0, trim: 0xfbf7ee, accent: 0xc4694a, cloth: 0x2f6d80, floor: "tile", arch: true },
  palm:  { wall: 0xe9dcc2, trim: 0xf6f1e6, accent: 0x7a5a3a, cloth: 0x4e7a5c, floor: "oak" },
  olive: { wall: 0xe3dac4, trim: 0xf6f1e6, accent: 0x6d7a48, cloth: 0x8a7a3c, floor: "marble", arch: true },
  sea:   { wall: 0xfbf7ee, trim: 0xffffff, accent: 0xbd7050, cloth: 0x4a8a94, floor: "tile" },
  amber: { wall: 0xe8c79a, trim: 0xf6f1e6, accent: 0x8a4a30, cloth: 0xb0803c, floor: "oak" }
};
/* name: [look, welcome area, rooms, facilities] */
export const HOTELS = {
  "The Heritage Palace":  ["sand",  "reception", ["standard", "deluxe", "premium", "suite", "balcony"], ["restaurant", "lounge", "garden", "spa"]],
  "The Azure House":      ["azure", "reception", ["standard", "deluxe", "suite"], ["rooftop", "bar"]],
  "Casa Marisol":         ["sun",   "reception", ["standard", "deluxe", "balcony"], ["terrace", "pool"]],
  "The Palm Pavilion":    ["palm",  "reception", ["deluxe", "premium", "suite", "balcony"], ["pool", "spa", "bar", "restaurant"]],
  "The Terrace Hotel":    ["azure", "reception", ["standard", "deluxe", "balcony", "suite"], ["rooftop", "lounge"]],
  "The Fig Tree Inn":     ["amber", "reception", ["standard", "deluxe"], ["garden", "lounge"]],
  "The Sky Table":        ["azure", "host",      [], ["restaurant", "bar", "rooftop"]],
  "Olive Court":          ["olive", "reception", ["standard", "premium", "suite"], ["garden", "restaurant", "spa"]],
  "Villa Coralie":        ["sea",   "hall",      ["deluxe", "suite", "balcony"], ["pool", "garden"]],
  "The Lantern House":    ["amber", "reception", ["standard", "deluxe"], ["lounge", "terrace"]],
  "Café Meridian":        ["sun",   "cafe",      [], ["lounge", "terrace"]],
  "The Tide Villas":      ["sea",   "hall",      ["premium", "balcony"], ["pool", "terrace"]],
  "Sandpiper Beach Club": ["sea",   "deck",      [], ["bar", "terrace", "pool", "restaurant"]],
  "The Lagoon Resort":    ["palm",  "reception", ["standard", "deluxe", "premium", "suite", "balcony"], ["pool", "spa", "restaurant", "bar"]]
};
const WELCOME = {
  reception: ["Reception", "The front desk, lobby seating and the way to everything else.", "Front desk"],
  hall: ["Entrance hall", "Where arrivals are welcomed and bags are set down.", "Welcome desk"],
  host: ["Host desk", "Where guests are greeted and shown to a table.", "Host desk"],
  cafe: ["Café counter", "Coffee, cakes and a few tables indoors.", "Counter"],
  deck: ["Welcome desk", "Towels, day beds and a word of welcome.", "Welcome desk"]
};

const CSS = `
.inx{position:fixed;inset:0;z-index:2000;display:flex;flex-direction:column;background:#f1ece1;color:var(--ink,#221d16);opacity:0;transition:opacity .15s ease;overscroll-behavior:contain}
.inx.on{opacity:1}
.inx button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.inx-top{display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;background:#fff;border-bottom:1px solid rgba(0,0,0,.08)}
.inx-btn{flex:none;min-height:42px;padding:0 15px;border:1px solid rgba(0,0,0,.16);border-radius:22px;background:#fff;white-space:nowrap}
.inx-btn.primary{background:#221d16;border-color:#221d16;color:#fff}
.inx-where{flex:1;min-width:0;text-align:right;line-height:1.25}
.inx-where small{display:block;font-size:.6rem;letter-spacing:.18em;text-transform:uppercase;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.inx-where strong{display:block;font-family:var(--display,Georgia,serif);font-style:italic;font-weight:400;font-size:1.2rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.inx-view{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;user-select:none;background:linear-gradient(#efe6d6,#d8ccb4)}
.inx-view.sky{background:linear-gradient(#a9cde6,#fbeed8 62%,#d9c9a6)}
.inx-view.dusk{background:linear-gradient(#5d6f9c,#e8a98a 58%,#f6d7a8)}
.inx-view canvas{position:absolute;inset:0;display:block;width:100%;height:100%;cursor:grab;transition:opacity .1s ease}
.inx-view canvas:active{cursor:grabbing}
.inx-view.swap canvas,.inx-view.swap .inx-spot{opacity:0}
.inx-spot{position:absolute;left:0;top:0;min-height:34px;padding:0 12px;border:0;border-radius:18px;background:rgba(255,255,255,.93);box-shadow:0 3px 12px rgba(40,25,10,.22);font-size:.8rem!important;white-space:nowrap}
.inx-spot::before{content:"";display:inline-block;width:7px;height:7px;margin-right:7px;border-radius:50%;background:#b4925c;vertical-align:1px}
.inx-tools{position:absolute;right:10px;bottom:10px;display:flex;gap:6px}
.inx-tools button{width:42px;height:42px;border:0;border-radius:50%;background:rgba(255,255,255,.94);box-shadow:0 2px 10px rgba(40,25,10,.2);font-size:1.15rem;line-height:1}
.inx-eye{position:absolute;left:10px;bottom:10px;max-width:calc(100% - 220px);min-height:42px;padding:0 14px;border:0;border-radius:22px;background:rgba(255,255,255,.94);box-shadow:0 2px 10px rgba(40,25,10,.2);font-size:.82rem!important;text-align:left;line-height:1.2}
.inx-nav{background:#fff;border-top:1px solid rgba(0,0,0,.08);padding:8px 0 calc(6px + env(safe-area-inset-bottom))}
.inx-list{display:flex;gap:6px;overflow-x:auto;padding:0 12px 4px;scrollbar-width:thin}
.inx-list>:first-child{margin-left:auto}.inx-list>:last-child{margin-right:auto}
.inx-list .inx-btn{min-height:40px;font-size:.88rem}
.inx-list .inx-btn[aria-current="true"]{background:#221d16;border-color:#221d16;color:#fff}
.inx-gap{flex:none;width:1px;margin:6px 4px;background:rgba(0,0,0,.16)}
.inx-note{margin:2px 12px 0;text-align:center;font-size:.72rem;opacity:.62}
.inx-sheet{position:absolute;inset:0;z-index:3;overflow-y:auto;padding:22px 16px 30px;background:rgba(246,242,233,.97);touch-action:pan-y}
.inx-sheet[hidden]{display:none}
.inx-sheet>div{max-width:760px;margin:0 auto}
.inx-sheet h2{font-family:var(--display,Georgia,serif);font-weight:400;font-size:1.9rem;margin:0 0 4px}
.inx-sheet h3{font-size:.66rem;font-weight:400;letter-spacing:.2em;text-transform:uppercase;opacity:.6;margin:20px 0 8px}
.inx-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.inx-cards button{text-align:left;padding:12px 14px;border:1px solid rgba(0,0,0,.12);border-radius:12px;background:#fff}
.inx-cards b{display:block;font-weight:500}.inx-cards span{display:block;font-size:.85rem;opacity:.7;line-height:1.35}
.inx-cover{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:20px;background:#f6f2e9;transition:opacity .15s ease}
.inx-cover small{font-size:.66rem;letter-spacing:.22em;text-transform:uppercase;opacity:.6}
.inx-cover strong{font-family:var(--display,Georgia,serif);font-style:italic;font-weight:400;font-size:2rem}
.inx-cover i{width:54px;height:76px;margin-bottom:10px;border:1px solid #b4925c;border-bottom:0;border-radius:27px 27px 0 0;background:linear-gradient(#fff3d6,#f0d49a)}
.inx-cover.off{opacity:0;pointer-events:none}
@media (max-width:620px){
  .inx-btn{padding:0 11px;font-size:.85rem}
  .inx-top{flex-wrap:wrap}
  .inx-top .inx-btn{flex:1}
  .inx-where{flex-basis:100%;display:flex;justify-content:center;align-items:baseline;gap:8px;text-align:center}
  .inx-where small{min-width:0}
  .inx-where strong{font-size:1.1rem;flex:none}
  .inx-list>:first-child{margin-left:0}
  .inx-eye{bottom:60px;max-width:calc(100% - 20px)}
  .inx-spot{font-size:.74rem!important;padding:0 9px}
}
@media (max-height:520px){
  .inx-top{padding-block:4px}.inx-note{display:none}.inx-nav{padding-top:4px}
  .inx-btn{min-height:36px}.inx-list .inx-btn{min-height:34px}
  .inx-eye{bottom:10px}
}
@media (prefers-reduced-motion:reduce){.inx,.inx-cover,.inx-view canvas{transition-duration:.2s}}
`;

/* the shared building blocks, for a scene (the courtyard) that does not hand over its own */
function basics() {
  const canvas = (size, draw) => { const c = Object.assign(document.createElement("canvas"), { width: size, height: size }); draw(c.getContext("2d")); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const plaster = canvas(128, g => { g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { g.fillStyle = "rgba(120,100,70,.08)"; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } });
  plaster.wrapS = plaster.wrapT = T.RepeatWrapping;
  const blob = canvas(64, g => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, "rgba(35,28,15,.55)"); r.addColorStop(0.55, "rgba(35,28,15,.28)"); r.addColorStop(1, "rgba(35,28,15,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const blobMat = new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false });
  const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const MAT = {
    stone: new T.MeshStandardMaterial({ color: 0xd9cbb0, map: plaster, roughness: 0.85 }),
    brass: new T.MeshStandardMaterial({ color: 0xb4925c, roughness: 0.3, metalness: 0.75 }),
    metal: new T.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.35, metalness: 0.6 })
  };
  const bucket = () => new Map();
  const into = (b, geo, material) => { if (!b.has(material)) b.set(material, []); b.get(material).push(geo.index ? geo.toNonIndexed() : geo); };
  const flush = (b, parent) => {
    for (const [material, list] of b) {
      const geo = new T.BufferGeometry();
      for (const [attr, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
        const data = new Float32Array(list.reduce((n, g) => n + g.attributes.position.count * size, 0));
        let at = 0;
        for (const g of list) { if (g.attributes[attr]) data.set(g.attributes[attr].array, at); at += g.attributes.position.count * size; }
        geo.setAttribute(attr, new T.BufferAttribute(data, size));
      }
      list.forEach(g => g.dispose());
      const m = new T.Mesh(geo, material);
      m.castShadow = !material.transparent;
      m.receiveShadow = true;
      parent.add(m);
    }
  };
  const slabGeo = (w, h, d, x, y, z, ry = 0) => { const g = new T.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); return g.translate(x, y + h / 2, z); };
  const dispose = () => [plaster, blob, blobMat, blobGeo, ...Object.values(MAT)].forEach(x => x.dispose());
  return { MAT, plaster, blobGeo, blobMat, bucket, into, flush, slabGeo, dispose };
}

/* ---------- how the work happens: one place per service, in the order of the buttons on the page ---------- */
const WORK = [
  ["Photography", "A room being photographed: camera, soft light and a screen to check each frame."],
  ["Film & reels", "A breakfast table set up to be filmed, with a monitor to watch the take."],
  ["Drone", "The pool and gardens seen from the ground and the air."],
  ["Your website", "A website built around the photographs and films, on desktop and phone."],
  ["Google listing", "The listing and booking pages, read the way a guest sees them."],
  ["Social media", "A month of posts planned on the wall, with a phone ready for the next one."],
  ["Campaigns", "Ad-ready pictures and short cuts for a season or a launch."],
  ["Booking pages", "Photos put in order, cover images picked and descriptions rewritten."]
];

export function open(kit, index, name, category, onClose, work) {
  const own = kit.bucket ? null : basics();
  if (own) kit = { ...own, ...kit };
  const { renderer, env, MAT, plaster, blobGeo, blobMat, calm } = kit;
  const [lookName, welcome, rooms, facilities] = work ? ["azure", "reception", [], []] : HOTELS[name] || ["sand", "reception", ["standard"], []];
  const L = LOOK[lookName];
  const spaces = work ? WORK.map(([label, about], i) => ({ id: "w" + i, label, about, group: "welcome" })) : [
    { id: "welcome", label: WELCOME[welcome][0], about: WELCOME[welcome][1], group: "welcome" },
    ...rooms.map(id => ({ id, label: ROOMS[id][0], about: ROOMS[id][1], group: "rooms" })),
    ...facilities.map(id => ({ id, label: FACILITIES[id][0], about: FACILITIES[id][1], group: "facilities" }))
  ];

  /* ---------- materials (everything made here is freed on leaving) ---------- */
  const mats = new Map(), textures = [];
  const std = (color, o = {}) => {
    const key = color + JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v));
    if (!mats.has(key)) mats.set(key, new T.MeshStandardMaterial({ color, roughness: 0.85, ...o }));
    return mats.get(key);
  };
  const tex = (w, h, draw, repeat) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    textures.push(t);
    return t;
  };
  let seed = 5;
  const rand = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const hex = c => "#" + c.toString(16).padStart(6, "0");

  const wallM = std(L.wall, { map: plaster }), trim = std(L.trim), accent = std(L.accent, { roughness: 0.6 }), cloth = std(L.cloth, { roughness: 0.95 });
  const wood = std(0xa87a50, { roughness: 0.6 }), darkwood = std(0x6a4a31, { roughness: 0.55 }), linen = std(0xfaf6ee, { roughness: 0.95 });
  const green = std(0x5f7f42), green2 = std(0x7d9a50), pot = std(0xb56a4a), black = std(0x2b2a2c, { roughness: 0.4 });
  const marble = std(0xece6da, { roughness: 0.25 }), tileM = std(0xcfe0df, { roughness: 0.3 });
  const glass = std(0xcfe3e6, { roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.32 });
  const glowM = std(0xffedc6, { emissive: 0xffb24a, emissiveIntensity: 1.1, roughness: 0.6 });
  const flame = std(0xffc070, { emissive: 0xff7a1a, emissiveIntensity: 2 });
  const mirror = std(0xdfe8ea, { roughness: 0.04, metalness: 0.95 });
  const ripple = tex(128, 128, g => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "rgba(20,90,110,.22)"; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const x = rand(0, 128), y = rand(0, 128); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9, y - 6, x + 20, y); g.stroke(); }
  }, [3, 2]);
  const water = std(0x55b3b4, { map: ripple, roughness: 0.08, metalness: 0.15 });
  const SKIN = [0xf0c8a4, 0xd9a178, 0xb47a52, 0x8a5a3c, 0xe7b890], HAIR = [0x2a1c12, 0x4a2f1b, 0x7a5230, 0x1c1a19];

  const floorTex = (kind, w, d) => tex(128, 128, g => {
    const base = { marble: "#e9e2d3", oak: "#bd8f60", tile: "#d9a883", stone: "#d3c4a6", deck: "#b58a5e", grass: "#8fa263" }[kind];
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    if (kind === "marble") { g.fillStyle = "rgba(140,110,70,.2)"; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }
    if (kind === "oak" || kind === "deck") for (let y = 0; y < 128; y += 16) {
      g.fillStyle = `rgba(80,45,15,${rand(0.03, 0.16)})`; g.fillRect(0, y, 128, 16);
      g.fillStyle = "rgba(60,35,10,.35)"; g.fillRect(0, y, 128, 1.5); g.fillRect(rand(0, 128), y, 1.5, 16);
    }
    if (kind === "tile" || kind === "stone") { g.fillStyle = "rgba(255,255,255,.45)"; for (let i = 0; i <= 128; i += 32) { g.fillRect(i, 0, 2, 128); g.fillRect(0, i, 128, 2); } }
    for (let i = 0; i < 700; i++) { g.fillStyle = kind === "grass" ? "rgba(60,90,30,.35)" : "rgba(90,70,40,.08)"; g.fillRect(rand(0, 128), rand(0, 128), 2, 2); }
  }, [w / 2, d / 2]);
  const rugTex = color => tex(256, 160, g => {
    g.fillStyle = hex(color); g.fillRect(0, 0, 256, 160);
    g.strokeStyle = "#f3e8d0"; g.lineWidth = 5; g.strokeRect(12, 12, 232, 136);
    g.lineWidth = 2; g.strokeRect(24, 24, 208, 112);
    for (let x = 52; x < 220; x += 38) { g.beginPath(); g.moveTo(x, 80); g.lineTo(x + 12, 62); g.lineTo(x + 24, 80); g.lineTo(x + 12, 98); g.closePath(); g.stroke(); }
  });
  const painting = () => tex(128, 96, g => {
    const hue = rand(0, 1) > 0.5;
    g.fillStyle = hue ? "#f0d9b0" : "#cfe0e4"; g.fillRect(0, 0, 128, 96);
    g.fillStyle = "#e8a46a"; g.beginPath(); g.arc(rand(30, 100), 32, 12, 0, 7); g.fill();
    g.fillStyle = hex(L.cloth); g.fillRect(0, 56, 128, 40);
    g.fillStyle = hex(L.accent); g.beginPath(); g.moveTo(0, 66); g.quadraticCurveTo(50, 36, 90, 68); g.quadraticCurveTo(110, 58, 128, 70); g.lineTo(128, 96); g.lineTo(0, 96); g.fill();
  });
  /* the island's hour, if we came from the island */
  const hourNow = kit.day ? kit.day() : null;
  const css = c => "#" + c.getHexString();
  const seaView = () => tex(256, 192, g => {
    const s = g.createLinearGradient(0, 0, 0, 120); s.addColorStop(0, hourNow ? css(hourNow.top) : "#8fc0e4"); s.addColorStop(1, hourNow ? css(hourNow.low) : "#fbead0");
    g.fillStyle = s; g.fillRect(0, 0, 256, 192);
    if (hourNow && hourNow.stars > 0.1) {
      g.fillStyle = `rgba(255,255,255,${hourNow.stars})`;
      for (let i = 0; i < 36; i++) g.fillRect((i * 71) % 256, (i * 43) % 90, 1.6, 1.6);
      g.beginPath(); g.arc(196, 34, 11, 0, 7); g.fill();
    } else if (hourNow && hourNow.hour > 16.8) {
      g.fillStyle = css(hourNow.sun); g.beginPath(); g.arc(170, 40 + (hourNow.hour - 16.8) * 26, 15, 0, 7); g.fill();
    }
    const dim = hourNow ? Math.min(0.78, hourNow.stars * 0.5 + hourNow.lamps * 0.3) : 0;
    g.fillStyle = "#4f9fae"; g.fillRect(0, 112, 256, 50);
    g.fillStyle = "rgba(255,255,255,.5)"; for (let i = 0; i < 40; i++) g.fillRect(rand(0, 256), rand(118, 158), rand(6, 22), 1.5);
    g.fillStyle = "#e5cfa0"; g.fillRect(0, 160, 256, 32);
    g.fillStyle = "#4e6b3c"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(rand(0, 256), 174, rand(9, 17), 0, 7); g.fill(); }
    if (dim) { g.fillStyle = `rgba(8,16,48,${dim})`; g.fillRect(0, 112, 256, 80); }
    if (hourNow && hourNow.glintPower > 0.5) { g.globalAlpha = 0.5; g.fillStyle = css(hourNow.glint); for (let i = 0; i < 16; i++) g.fillRect(150 + (i % 5) * 6, 116 + i * 2.7, 26 - i, 1.4); g.globalAlpha = 1; }
  });
  const signTex = (line, sub) => tex(1024, 256, g => {
    g.fillStyle = "#2b241b"; g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = "#c9a86a"; g.lineWidth = 6; g.strokeRect(18, 18, 988, 220);
    g.fillStyle = "#f3e5c2"; g.textAlign = "center"; g.textBaseline = "middle";
    let size = 100;
    do { g.font = `400 ${size}px "Bodoni Moda", Georgia, serif`; size -= 4; } while (g.measureText(line).width > 920 && size > 40);
    g.fillText(line, 512, sub ? 110 : 128);
    if (sub) { g.font = '400 36px "Jost", sans-serif'; g.fillText(sub.toUpperCase().split("").join(" "), 512, 192); }
  });

  /* ---------- geometry: gathered per material and merged, as on the island ---------- */
  let room = null, buckets = null, current = "main", matrix = new T.Matrix4();
  let backZ = -1e9;
  const add = (geo, m) => {
    geo.applyMatrix4(matrix);
    let to = current;
    if (to === "main") { geo.computeBoundingBox(); if (geo.boundingBox.max.z < backZ) to = "back"; }
    kit.into(buckets[to], geo, m);
  };
  const box = (m, w, h, d, x, y, z, ry = 0) => add(kit.slabGeo(w, h, d, x, y, z, ry), m);
  const cyl = (m, rt, rb, h, x, y, z, seg = 20) => add(new T.CylinderGeometry(rt, rb, h, seg).translate(x, y + h / 2, z), m);
  const ball = (m, r, x, y, z, sx = 1, sy = 1, sz = 1) => add(new T.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z), m);
  /* a box with softened corners, for anything upholstered */
  const soft = (m, w, h, d, x, y, z, ry = 0, r = 0.07) => {
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const g = new T.BoxGeometry(w, h, d, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal;
    const v = new T.Vector3(), c = new T.Vector3(), half = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r), neg = half.clone().negate();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); c.copy(v).clamp(neg, half); v.sub(c).normalize();
      n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z);
    }
    if (ry) g.rotateY(ry);
    add(g.translate(x, y + h / 2, z), m);
  };
  /* draw something in its own coordinates, then set it down */
  const set = (x, z, ry, fn, y = 0) => {
    const keep = matrix.clone();
    matrix.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ry), new T.Vector3(1, 1, 1)));
    fn();
    matrix.copy(keep);
  };
  const into = (wall, fn) => { const keep = current; current = wall; fn(); current = keep; };
  const panel = (map, w, h, x, y, z, ry = 0, o = {}) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), o.lit ? new T.MeshBasicMaterial({ map }) : new T.MeshStandardMaterial({ map, roughness: 0.8 }));
    m.position.set(x, y, z); m.rotation.y = ry; m.userData.own = true;
    const to = current === "main" && z < backZ ? "back" : current;
    (to === "main" ? room.group : room[to]).add(m);
    return m;
  };
  const shadow = (x, z, w, d, y = 0.012) => {
    const m = new T.Mesh(blobGeo, blobMat);
    m.position.set(x, y, z); m.scale.set(w, 1, d); m.userData.shared = true;
    room.group.add(m);
  };

  /* ---------- furniture ---------- */
  const rug = (x, z, w, d, color = L.cloth) => box(std(0xffffff, { map: rugTex(color) }), w, 0.02, d, x, 0, z);
  const art = (w, h, x, y, z, ry = 0) => {
    set(x, z, ry, () => box(MAT.brass, w + 0.1, h + 0.1, 0.04, 0, -h / 2 - 0.05, 0), y);
    panel(painting(), w, h, x + Math.sin(ry) * 0.025, y, z + Math.cos(ry) * 0.025, ry);
  };
  const plant = (x, z, s = 1) => set(x, z, 0, () => {
    cyl(pot, 0.2 * s, 0.14 * s, 0.34 * s, 0, 0, 0);
    for (let i = 0; i < 9; i++) ball(i % 2 ? green : green2, 0.14 * s, rand(-0.15, 0.15) * s, (0.46 + rand(0, 0.45)) * s, rand(-0.15, 0.15) * s, 1, 1.35, 1);
    shadow(x, z, 0.8 * s, 0.8 * s);
  });
  const palm = (x, z, s = 1) => set(x, z, rand(0, 6), () => {
    cyl(darkwood, 0.06 * s, 0.1 * s, 2.1 * s, 0, 0, 0, 8);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      add(new T.SphereGeometry(0.5 * s, 8, 6).scale(1.3, 0.08, 0.28).translate(0.6 * s, 0, 0).rotateZ(-0.35).rotateY(a).translate(0, 2.15 * s, 0), i % 2 ? green : green2);
    }
    shadow(x, z, 1.4 * s, 1.4 * s);
  });
  const vase = (x, y, z, color = 0xe58fa0) => {
    cyl(tileM, 0.07, 0.1, 0.26, x, y, z, 12);
    for (let i = 0; i < 12; i++) ball(i % 3 ? std(color) : green, 0.05, x + rand(-0.13, 0.13), y + 0.34 + rand(0, 0.16), z + rand(-0.13, 0.13));
  };
  const lamp = (x, y, z) => {
    cyl(MAT.brass, 0.07, 0.09, 0.04, x, y, z, 12);
    cyl(MAT.brass, 0.014, 0.014, 0.28, x, y, z, 8);
    cyl(glowM, 0.09, 0.15, 0.19, x, y + 0.25, z, 16);
  };
  const pendant = (x, z, y, top) => {
    cyl(black, 0.008, 0.008, top - y - 0.14, x, y + 0.14, z, 6);
    cyl(MAT.brass, 0.05, 0.19, 0.16, x, y, z, 16);
    ball(glowM, 0.075, x, y, z);
  };
  const chandelier = (x, y, z, r = 0.6) => {
    cyl(MAT.brass, 0.015, 0.015, 0.5, x, y, z, 6);
    add(new T.TorusGeometry(r, 0.025, 8, 36).rotateX(Math.PI / 2).translate(x, y, z), MAT.brass);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ball(glowM, 0.055, x + Math.cos(a) * r, y + 0.07, z + Math.sin(a) * r); }
  };
  const chair = (x, z, ry = 0, fabric = cloth) => set(x, z, ry, () => {
    for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) cyl(darkwood, 0.022, 0.018, 0.43, a, 0, b, 6);
    soft(fabric, 0.5, 0.09, 0.5, 0, 0.42, 0);
    soft(fabric, 0.48, 0.45, 0.08, 0, 0.55, -0.23);
    for (const s of [-0.2, 0.2]) cyl(darkwood, 0.018, 0.018, 0.2, s, 0.45, -0.23, 6);
  });
  const armchair = (x, z, ry = 0, fabric = cloth) => set(x, z, ry, () => {
    soft(fabric, 0.9, 0.3, 0.82, 0, 0.1, 0);
    soft(fabric, 0.9, 0.55, 0.22, 0, 0.35, -0.31, 0, 0.1);
    for (const s of [-1, 1]) soft(fabric, 0.18, 0.28, 0.78, s * 0.37, 0.36, 0.02);
    soft(linen, 0.54, 0.12, 0.55, 0, 0.38, 0.08);
    for (const [a, b] of [[-0.36, -0.3], [0.36, -0.3], [-0.36, 0.3], [0.36, 0.3]]) cyl(darkwood, 0.03, 0.02, 0.1, a, 0, b, 6);
  });
  const sofa = (x, z, ry = 0, w = 2.1, fabric = cloth) => set(x, z, ry, () => {
    soft(fabric, w, 0.3, 0.9, 0, 0.1, 0);
    soft(fabric, w, 0.55, 0.24, 0, 0.35, -0.34, 0, 0.1);
    for (const s of [-1, 1]) soft(fabric, 0.2, 0.3, 0.86, s * (w / 2 - 0.1), 0.36, 0.02);
    const n = w > 1.8 ? 3 : 2, cw = (w - 0.42) / n;
    for (let i = 0; i < n; i++) soft(fabric, cw - 0.03, 0.14, 0.62, -w / 2 + 0.21 + cw * (i + 0.5), 0.38, 0.1);
    soft(linen, 0.36, 0.32, 0.14, -w / 2 + 0.42, 0.52, -0.16, 0.2);
    soft(accent, 0.34, 0.3, 0.14, w / 2 - 0.42, 0.52, -0.16, -0.2);
    for (const s of [-1, 1]) cyl(darkwood, 0.03, 0.02, 0.1, s * (w / 2 - 0.15), 0, 0.34, 6);
  });
  const table = (x, z, r = 0.42, h = 0.72, top = darkwood) => {
    cyl(top, r, r, 0.045, x, h - 0.045, z);
    cyl(MAT.brass, 0.035, 0.035, h - 0.05, x, 0, z, 8);
    cyl(MAT.brass, r * 0.55, r * 0.62, 0.03, x, 0, z);
    shadow(x, z, r * 2.6, r * 2.6);
  };
  const dining = (x, z, seats = 2, ry = 0) => set(x, z, ry, () => {
    table(0, 0, 0.46, 0.74, linen);
    for (let i = 0; i < seats; i++) {
      const a = i / seats * Math.PI * 2 + Math.PI / 2;
      chair(Math.cos(a) * 0.74, Math.sin(a) * 0.74, Math.atan2(-Math.cos(a), -Math.sin(a)));
      cyl(trim, 0.11, 0.11, 0.012, Math.cos(a) * 0.27, 0.74, Math.sin(a) * 0.27, 16);
      cyl(glass, 0.035, 0.02, 0.11, Math.cos(a + 0.5) * 0.24, 0.745, Math.sin(a + 0.5) * 0.24, 8);
    }
    cyl(glowM, 0.025, 0.03, 0.09, 0, 0.74, 0, 8);
  });
  const stool = (x, z) => { cyl(cloth, 0.19, 0.19, 0.09, x, 0.7, z); cyl(MAT.brass, 0.025, 0.025, 0.7, x, 0, z, 8); cyl(MAT.brass, 0.18, 0.2, 0.03, x, 0, z); };
  const lounger = (x, z, ry = 0) => set(x, z, ry, () => {
    box(wood, 0.74, 0.1, 1.8, 0, 0.2, 0);
    for (const [a, b] of [[-0.3, -0.8], [0.3, -0.8], [-0.3, 0.8], [0.3, 0.8]]) box(wood, 0.07, 0.2, 0.07, a, 0, b);
    soft(linen, 0.68, 0.12, 1.2, 0, 0.3, 0.27);
    add(new T.BoxGeometry(0.68, 0.11, 0.75).translate(0, 0, -0.36).rotateX(0.7).translate(0, 0.37, -0.3), linen);
    soft(cloth, 0.5, 0.06, 0.34, 0, 0.42, 0.55);
  });
  const umbrella = (x, z, color = L.accent) => {
    cyl(wood, 0.03, 0.03, 2.15, x, 0, z, 8);
    add(new T.ConeGeometry(1.05, 0.42, 10, 1, true).translate(x, 2.2, z), std(color, { side: T.DoubleSide }));
    ball(MAT.brass, 0.05, x, 2.44, z);
  };
  const planter = (x, z, w = 1.2, ry = 0) => set(x, z, ry, () => {
    box(pot, w, 0.36, 0.34, 0, 0, 0);
    for (let i = 0; i < w * 9; i++) ball(i % 3 ? green : green2, 0.13, rand(-w / 2 + 0.1, w / 2 - 0.1), 0.45 + rand(0, 0.14), rand(-0.08, 0.08));
    for (let i = 0; i < w * 6; i++) ball(std(0xd9708a), 0.035, rand(-w / 2 + 0.1, w / 2 - 0.1), 0.6 + rand(0, 0.08), rand(-0.14, 0.14));
  });
  const shelves = (w, h, kind) => {
    if (current === "main" && matrix.elements[14] < backZ) return into("back", () => shelves(w, h, kind));
    box(darkwood, w, h, 0.1, 0, 0, 0);
    for (let row = 0; row < Math.floor((h - 0.1) / 0.45); row++) {
      box(wood, w, 0.04, 0.26, 0, 0.12 + row * 0.45, 0.13);
      for (let x = -w / 2 + 0.12; x < w / 2 - 0.08; x += kind === "books" ? 0.085 : 0.18) {
        const c = std([0x8f3f3a, 0x2f5f7a, 0xd9b36a, 0x4e6b3c, 0xf0e6d2][Math.floor(rand(0, 5))], { roughness: 0.4 });
        if (kind === "books") box(c, 0.065, rand(0.24, 0.34), 0.18, x, 0.16 + row * 0.45, 0.14);
        else { cyl(c, 0.045, 0.05, 0.2, x, 0.16 + row * 0.45, 0.14, 8); cyl(c, 0.017, 0.017, 0.09, x, 0.36 + row * 0.45, 0.14, 6); }
      }
    }
  };
  const suitcase = (x, y, z, w, h, d, color, ry = 0) => set(x, z, ry, () => {
    soft(std(color, { roughness: 0.55 }), w, h, d, 0, 0, 0, 0, 0.05);
    for (const s of [-0.28, 0.28]) box(darkwood, 0.04, h + 0.006, d + 0.006, s * w, -0.003, 0);
    box(black, w * 0.28, 0.05, 0.03, 0, h, 0);
  }, y);

  /* a guest or member of staff, built like the people on the island */
  const lathe = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 12).scale(1, 1, 0.68);
  const person = (x, z, ry, o = {}) => {
    const skin = std(SKIN[Math.floor(rand(0, 5))]), hair = std(HAIR[Math.floor(rand(0, 4))]);
    const top = std(o.top ?? L.cloth), legs = std(o.legs ?? 0x3a4358), sit = !!o.sit;
    set(x, z, ry, () => {
      const hipY = sit ? 0.5 : 0.82;
      const k = 2.2;
      const part = (geo, m, px, py, pz) => add(geo.translate(px, py, pz), m);
      part(lathe([[0.001, 0], [0.058, 0.005], [0.054, 0.07], [0.076, 0.16], [0.075, 0.2], [0.028, 0.232], [0.001, 0.235]]).scale(k, k, k), top, 0, hipY, 0);
      part(lathe([[0.001, -0.035], [0.052, -0.02], [0.062, 0.015], [0.056, 0.045], [0.001, 0.047]]).scale(k, k, k), legs, 0, hipY, 0);
      part(new T.SphereGeometry(0.124, 16, 12).scale(0.92, 1.08, 0.95), skin, 0, hipY + 0.63, 0);
      part(new T.SphereGeometry(0.137, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56).rotateX(-0.35), hair, 0, hipY + 0.65, -0.012);
      for (const s of [-1, 1]) {
        part(new T.CapsuleGeometry(0.048, 0.44, 3, 8).rotateZ(s * 0.09), top, s * 0.225, hipY + 0.24, 0);
        part(new T.SphereGeometry(0.045, 8, 8), skin, s * 0.25, hipY - 0.03, 0);
        if (sit) {
          part(new T.CapsuleGeometry(0.07, 0.3, 3, 8).rotateX(Math.PI / 2), legs, s * 0.095, hipY, 0.2);
          part(new T.CapsuleGeometry(0.055, 0.38, 3, 8), legs, s * 0.095, hipY - 0.23, 0.38);
        } else part(new T.CapsuleGeometry(0.063, 0.66, 3, 8), legs, s * 0.09, 0.42, 0);
        box(darkwood, 0.1, 0.055, 0.2, s * 0.095, sit ? hipY - 0.5 : 0, sit ? 0.43 : 0.035);
      }
    }, o.y || 0);
    if (!sit) shadow(x, z, 0.7, 0.7, (o.y || 0) + 0.014);
  };

  /* ---------- architecture ---------- */
  const floor = (W, D, kind, x = 0, z = 0) => {
    box(MAT.stone, W + 0.3, 0.3, D + 0.3, x, -0.32, z);
    box(std(0xffffff, { map: floorTex(kind, W, D), roughness: kind === "marble" ? 0.28 : 0.75 }), W, 0.05, D, x, -0.05, z);
  };
  /* back wall, plus two side walls that step aside when the view comes round to them */
  const shell = (W, D, H, gap) => {
    const z = -D / 2 - 0.1;
    backZ = -D / 2 + 0.2;
    const run = (x0, x1) => {
      if (x1 - x0 < 0.01) return;
      box(wallM, x1 - x0, H, 0.2, (x0 + x1) / 2, 0, z);
      box(trim, x1 - x0, 0.14, 0.06, (x0 + x1) / 2, 0, -D / 2 + 0.03);
      box(trim, x1 - x0, 0.12, 0.28, (x0 + x1) / 2, H - 0.06, z);
    };
    if (gap) {
      run(-W / 2 - 0.2, gap[0] - gap[1] / 2); run(gap[0] + gap[1] / 2, W / 2 + 0.2);
      box(wallM, gap[1], H - 2.45, 0.2, gap[0], 2.45, z);
      box(trim, gap[1], 0.12, 0.28, gap[0], H - 0.06, z);
    } else run(-W / 2 - 0.2, W / 2 + 0.2);
    for (const [name, s] of [["left", -1], ["right", 1]]) into(name, () => {
      box(wallM, 0.2, H, D, s * (W / 2 + 0.1), 0, 0);
      box(trim, 0.06, 0.14, D, s * (W / 2 - 0.03), 0, 0);
      box(trim, 0.28, 0.12, D, s * (W / 2 + 0.1), H - 0.06, 0);
    });
  };
  const column = (x, z, H) => {
    box(trim, 0.42, 0.14, 0.42, x, 0, z);
    cyl(marble, 0.13, 0.16, H - 0.36, x, 0.14, z, 18);
    box(trim, 0.42, 0.12, 0.42, x, H - 0.22, z);
    cyl(MAT.brass, 0.17, 0.14, 0.07, x, H - 0.29, z, 18);
  };
  /* a doorway in the back wall with a short lit corridor painted behind it */
  const doorway = (x, D, label, arched = L.arch) => {
    const z = -D / 2;
    const corridor = tex(128, 224, g => {
      g.fillStyle = "#3d2e20"; g.fillRect(0, 0, 128, 224);
      for (let i = 0; i < 4; i++) {
        const k = i * 13;
        g.fillStyle = `rgb(${96 + i * 34},${74 + i * 30},${50 + i * 24})`; g.fillRect(k + 4, k * 1.4 + 4, 120 - k * 2, 220 - k * 2.4);
        g.fillStyle = "#ffe7b0"; g.fillRect(k + 10, k * 1.4 + 56, 4, 14); g.fillRect(114 - k, k * 1.4 + 56, 4, 14);
      }
      g.fillStyle = "#7a4a30"; g.fillRect(52, 96, 24, 56);
    });
    panel(corridor, 1.1, 2.2, x, 1.1, z + 0.015, 0, { lit: true });
    for (const s of [-1, 1]) box(trim, 0.11, 2.26, 0.12, x + s * 0.6, 0, z + 0.05);
    box(trim, 1.31, 0.11, 0.12, x, 2.21, z + 0.05);
    if (arched) add(new T.TorusGeometry(0.6, 0.055, 8, 28, Math.PI).translate(x, 2.32, z + 0.07), accent);
    panel(signTex(label), 1.0, 0.25, x, arched ? 3.1 : 2.52, z + 0.03);
  };
  const windowAt = (x, D, w = 1.7, h = 1.6, y = 0.8) => {
    const z = -D / 2;
    box(trim, w + 0.14, h + 0.14, 0.06, x, y - 0.07, z + 0.01);
    panel(seaView(), w, h, x, y + h / 2, z + 0.045, 0, { lit: true });
    box(trim, 0.05, h, 0.03, x, y, z + 0.06);
    box(trim, w + 0.25, 0.07, 0.18, x, y - 0.1, z + 0.08);
    curtains(x, z + 0.12, w, y + h);
  };
  const curtains = (x, z, w, top) => {
    /* curtains on the back wall go away with it */
    if (current === "main" && z < backZ + 0.1) return into("back", () => curtains(x, z, w, top));
    cyl(MAT.brass, 0.02, 0.02, 0.01, x, top + 0.14, z, 6);
    box(MAT.brass, w + 0.9, 0.035, 0.035, x, top + 0.13, z);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) cyl(cloth, 0.06, 0.085, top + 0.1, x + s * (w / 2 + 0.02 + i * 0.1), 0.04, z + (i % 2) * 0.05, 8);
  };
  const railing = (x0, x1, z, y = 0) => {
    const w = x1 - x0;
    box(glass, w, 0.82, 0.03, (x0 + x1) / 2, y + 0.08, z);
    box(MAT.brass, w, 0.05, 0.07, (x0 + x1) / 2, y + 0.92, z);
    for (let x = x0; x <= x1 + 0.01; x += w / Math.max(1, Math.round(w / 1.1))) cyl(MAT.brass, 0.025, 0.025, 0.92, x, y, z, 8);
  };

  /* ---------- the spaces ----------
     each returns its size, viewpoints [label, x, z, zoom, turn, height] and hotspots [label, x, y, z, target] */
  const first = (group, fallback) => (spaces.find(s => s.group === group) || {}).id || fallback;

  const welcomeSpace = () => {
    const W = 11, D = 7.4, H = 3.5, outdoors = welcome === "deck";
    floor(W, D, outdoors ? "deck" : L.floor);
    if (outdoors) {
      for (const x of [-5.3, -2.6, 2.6, 5.3]) for (const z of [-3.5, -0.9]) cyl(wood, 0.07, 0.08, 3, x, 0, z, 8);
      for (let z = -3.5; z <= -0.9; z += 0.52) box(wood, 11, 0.07, 0.12, 0, 3.0, z);
      box(wallM, W, 1.5, 0.2, 0, 0, -D / 2 - 0.1);
    } else shell(W, D, H);

    /* sign, shelf and desk */
    box(accent, 3.6, outdoors ? 1.4 : 2.9, 0.08, 0, 0, -D / 2 + 0.03);
    panel(signTex(name, category), 3.0, 0.75, 0, outdoors ? 2.0 : 2.45, -D / 2 + 0.09);
    const dineIn = welcome === "cafe" || welcome === "host";
    if (dineIn) set(0, -D / 2 + 0.1, 0, () => shelves(3.0, 1.9, "bottles"));
    else {
      box(darkwood, 1.7, 0.8, 0.07, 0, 0.9, -D / 2 + 0.08);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) { box(wood, 0.17, 0.19, 0.03, -0.66 + c * 0.22, 0.96 + r * 0.23, -D / 2 + 0.12); ball(MAT.brass, 0.022, -0.66 + c * 0.22, 1.04 + r * 0.23, -D / 2 + 0.15); }
    }
    const dz = -1.75;
    box(darkwood, 3.2, 1.02, 0.7, 0, 0, dz);
    box(marble, 3.4, 0.07, 0.86, 0, 1.02, dz);
    box(MAT.brass, 3.22, 0.04, 0.72, 0, 0.1, dz);
    for (let x = -1.35; x <= 1.4; x += 0.45) box(wood, 0.28, 0.66, 0.03, x, 0.22, dz + 0.36);
    shadow(0, dz, 4.4, 1.6);
    if (welcome === "cafe") {
      box(glass, 1.1, 0.36, 0.5, -0.9, 1.09, dz);
      for (let i = 0; i < 8; i++) { cyl(std(0xd9a15a), 0.08, 0.09, 0.07, -1.3 + (i % 4) * 0.27, 1.09, dz - 0.1 + Math.floor(i / 4) * 0.22, 12); ball(std(0xb4485a), 0.025, -1.3 + (i % 4) * 0.27, 1.18, dz - 0.1 + Math.floor(i / 4) * 0.22); }
      box(MAT.metal, 0.62, 0.42, 0.4, 0.85, 1.09, dz - 0.08);
      for (let i = 0; i < 3; i++) cyl(trim, 0.055, 0.04, 0.09, 0.2 + i * 0.17, 1.09, dz + 0.15, 10);
    } else {
      box(black, 0.46, 0.3, 0.03, -0.75, 1.15, dz - 0.15); box(black, 0.1, 0.07, 0.08, -0.75, 1.09, dz - 0.15);
      cyl(MAT.brass, 0.04, 0.08, 0.07, 0.35, 1.09, dz + 0.2, 14); ball(MAT.brass, 0.02, 0.35, 1.18, dz + 0.2);
      box(trim, 0.34, 0.025, 0.25, -0.1, 1.09, dz + 0.18, 0.15);
      lamp(1.35, 1.09, dz);
    }
    vase(welcome === "cafe" ? 1.5 : 0.95, 1.09, dz + 0.05);
    person(welcome === "cafe" ? -0.1 : 0.15, dz - 0.72, 0, { top: 0xf4f0e8 });
    person(-0.55, dz + 0.9, Math.PI + 0.15, { top: 0xc4694a, legs: 0xd8c9a8 });
    if (!dineIn) suitcase(-0.05, 0, dz + 0.95, 0.42, 0.55, 0.24, 0x2f5f7a, 0.2);
    if (!outdoors) for (const x of [-1.1, 0, 1.1]) pendant(x, dz, 2.35, H);

    const rooms1 = first("rooms"), fac = spaces.filter(s => s.group === "facilities");
    if (!outdoors) {
      doorway(-4.1, D, rooms1 ? "Rooms" : fac[0].label);
      doorway(4.1, D, rooms1 ? (fac[0] ? fac[0].label : "Lift") : (fac[1] || fac[0]).label);
      for (const s of [-1, 1]) column(s * 2.55, -2.9, H);
      chandelier(0, 2.85, 1.0, 0.55);
      into("left", () => { set(-W / 2 + 0.05, 0.6, Math.PI / 2, () => { box(darkwood, 1.4, 0.82, 0.36, 0, 0, 0.2); vase(0.4, 0.82, 0.2, 0xf0c060); lamp(-0.4, 0.82, 0.2); }); art(1.2, 0.85, -W / 2 + 0.04, 1.8, 0.6, Math.PI / 2); });
      into("right", () => { art(0.8, 1.0, W / 2 - 0.04, 1.75, -0.6, -Math.PI / 2); art(0.8, 1.0, W / 2 - 0.04, 1.75, 1.0, -Math.PI / 2); });
    } else { umbrella(-4.3, -2.4); umbrella(4.3, -2.4); }

    /* seating */
    rug(-2.9, 1.5, 3.4, 2.7);
    if (dineIn) { dining(-3.6, 0.9, 2); dining(-2.2, 2.3, 2, 0.9); }
    else {
      sofa(-2.9, 0.45, 0, 2.2, linen);
      armchair(-4.35, 1.8, Math.PI / 2); armchair(-1.45, 1.8, -Math.PI / 2);
      table(-2.9, 1.75, 0.55, 0.45, marble); vase(-2.9, 0.45, 1.75);
      box(darkwood, 0.3, 0.04, 0.22, -3.2, 0.45, 1.9, 0.4);
    }
    /* luggage trolley and porter, or a few more tables where nobody arrives with bags */
    if (dineIn) { dining(2.9, 0.9, 2, 0.5); dining(3.8, 2.4, 2, -0.6); person(1.9, 2.3, -0.6, { top: 0x7f9a7a }); }
    else {
    set(3.2, 1.5, -0.35, () => {
      box(accent, 1.15, 0.08, 0.62, 0, 0.17, 0);
      for (const s of [-1, 1]) { cyl(MAT.brass, 0.025, 0.025, 1.5, s * 0.55, 0.2, 0, 8); ball(black, 0.07, s * 0.45, 0.08, 0.2); ball(black, 0.07, s * 0.45, 0.08, -0.2); }
      add(new T.TorusGeometry(0.55, 0.025, 8, 24, Math.PI).translate(0, 1.7, 0), MAT.brass);
      suitcase(-0.15, 0.25, 0, 0.7, 0.42, 0.45, 0x8f3f3a);
      suitcase(-0.12, 0.67, 0, 0.55, 0.32, 0.38, 0xd9b36a, 0.12);
      suitcase(0.36, 0.25, 0.05, 0.22, 0.5, 0.34, 0x4a3d30, -0.1);
    });
    shadow(3.2, 1.5, 1.9, 1.3);
    if (welcome === "reception") person(4.35, 1.2, -0.8, { top: L.accent, legs: 0x2b2a2c });
    }
    plant(-5.0, -3.1, 1.35); plant(5.0, -3.1, 1.35); plant(5.05, 2.9, 1.1); plant(-5.05, 3.0, 0.9); plant(1.95, -2.9, 0.9);
    if (!outdoors) rug(0, 0.9, 1.6, 3.6, L.accent);

    const spots = [];
    if (rooms1) spots.push([ROOMS[rooms1][0] + " →", -4.1, 1.5, -D / 2 + 0.2, rooms1]);
    else spots.push([fac[0].label + " →", -4.1, 1.5, -D / 2 + 0.2, fac[0].id]);
    const other = rooms1 ? fac[0] : fac[1];
    if (other) spots.push([other.label + " →", 4.1, 1.5, -D / 2 + 0.2, other.id]);
    return {
      W, D, H, sky: outdoors ? "sky" : "", spots,
      views: [["Whole space", 0, 0, 1, 0.3], [WELCOME[welcome][2], 0, -1.7, 2.1, 0.1, 1.1], ["Seating", -2.9, 1.3, 2.2, 0.55, 0.5], [dineIn ? "Tables" : "Luggage and details", 3.2, 1.4, 2.3, -0.45, 0.7], ["Sign", 0, -3.4, 2.4, 0, 2.0]]
    };
  };

  const bedroom = tier => {
    const W = { standard: 8.4, deluxe: 9.2, premium: 9.6, suite: 12.4, balcony: 9.4 }[tier], D = 6.4, H = 3.1;
    const bw = { standard: 1.45, deluxe: 1.7, premium: 1.9, suite: 1.95, balcony: 1.7 }[tier];
    const L0 = -W / 2, bx = L0 + 2.1, wx = bx + 2.75, bath = W / 2 - 2.5;
    const open_ = tier === "balcony";
    floor(W, D, tier === "standard" || L.floor === "tile" ? L.floor : "oak");
    shell(W, D, H, open_ ? [wx, 2.3] : null);

    /* bed */
    set(bx, -D / 2 + 0.06, 0, () => {
      soft(accent, bw + 0.24, 1.25, 0.14, 0, 0.05, 0.07, 0, 0.07);
      box(darkwood, bw + 0.08, 0.28, 2.14, 0, 0.06, 1.2);
      soft(linen, bw, 0.28, 2.08, 0, 0.3, 1.2, 0, 0.1);
      soft(trim, bw + 0.1, 0.12, 1.42, 0, 0.53, 1.54, 0, 0.06);
      soft(cloth, bw + 0.13, 0.07, 0.46, 0, 0.62, 1.95, 0, 0.03);
      const n = bw > 1.5 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const px = n === 1 ? 0 : (i - 0.5) * bw * 0.5;
        soft(linen, n === 1 ? 0.8 : bw * 0.44, 0.19, 0.4, px, 0.57, 0.42, 0, 0.09);
        soft(accent, 0.42, 0.16, 0.24, px, 0.59, 0.66, i ? -0.12 : 0.12, 0.07);
      }
      for (const [a, b] of [[-1, 0.2], [1, 0.2], [-1, 2.2], [1, 2.2]]) cyl(MAT.brass, 0.03, 0.02, 0.07, a * bw / 2, 0, b, 6);
      for (const s of [-1, 1]) {
        const tx = s * (bw / 2 + 0.38);
        box(darkwood, 0.46, 0.5, 0.42, tx, 0.04, 0.28);
        box(wood, 0.4, 0.17, 0.02, tx, 0.3, 0.5); ball(MAT.brass, 0.022, tx, 0.385, 0.52);
        lamp(tx, 0.54, 0.26);
      }
    });
    shadow(bx, -D / 2 + 1.3, bw + 1, 2.9);
    art(1.1, 0.7, bx, 1.95, -D / 2 + 0.03);
    rug(bx, -D / 2 + 2.15, bw + 1.2, 1.9);
    if (tier === "premium" || tier === "suite") { soft(cloth, bw * 0.75, 0.16, 0.42, bx, 0.3, -D / 2 + 2.55); for (const s of [-1, 1]) cyl(MAT.brass, 0.025, 0.02, 0.3, bx + s * bw * 0.33, 0, -D / 2 + 2.55, 6); }

    /* window or balcony */
    if (open_) {
      const bz = -D / 2 - 1.15;
      floor(3.4, 1.8, "deck", wx, bz);
      railing(wx - 1.7, wx + 1.7, bz - 0.86);
      for (const s of [-1, 1]) {
        set(wx + s * 1.7, bz, Math.PI / 2, () => railing(-0.86, 0.86, 0));
        box(trim, 0.1, 2.45, 0.16, wx + s * 1.16, 0, -D / 2);
        box(glass, 0.5, 2.3, 0.04, wx + s * 0.88, 0.05, -D / 2 - 0.04);
      }
      curtains(wx, -D / 2 + 0.12, 2.3, 2.45);
      chair(wx - 0.85, bz - 0.1, 0.7, linen); chair(wx + 0.85, bz - 0.1, -0.7, linen);
      table(wx, bz - 0.15, 0.3, 0.55, marble); cyl(trim, 0.045, 0.035, 0.08, wx - 0.1, 0.55, bz - 0.15, 10); vase(wx + 0.08, 0.55, bz - 0.15);
      plant(wx - 1.35, bz - 0.55, 0.8); plant(wx + 1.35, bz - 0.55, 0.8);
    } else {
      windowAt(wx, D, tier === "standard" ? 1.2 : 1.6, 1.55, 0.8);
      if (tier === "premium") { soft(wood, 1.7, 0.4, 0.5, wx, 0.04, -D / 2 + 0.34); soft(linen, 1.66, 0.12, 0.48, wx, 0.43, -D / 2 + 0.34); soft(accent, 0.34, 0.3, 0.13, wx - 0.6, 0.53, -D / 2 + 0.24); soft(cloth, 0.34, 0.3, 0.13, wx + 0.6, 0.53, -D / 2 + 0.24); }
    }

    /* wardrobe and writing desk along the left wall */
    set(L0 + 0.34, 0.3, Math.PI / 2, () => {
      box(darkwood, 1.4, 2.2, 0.56, 0, 0, 0);
      for (const s of [-1, 1]) { box(wood, 0.64, 2.0, 0.03, s * 0.34, 0.1, 0.295); cyl(MAT.brass, 0.015, 0.015, 0.34, s * 0.07, 0.95, 0.33, 8); }
      box(trim, 1.48, 0.08, 0.62, 0, 2.2, 0);
    });
    set(L0 + 0.4, 2.15, Math.PI / 2, () => {
      box(wood, 1.15, 0.05, 0.58, 0, 0.74, 0);
      for (const [a, b] of [[-0.52, -0.24], [0.52, -0.24], [-0.52, 0.24], [0.52, 0.24]]) cyl(darkwood, 0.022, 0.018, 0.74, a, 0, b, 6);
      lamp(-0.38, 0.79, -0.08);
      box(trim, 0.3, 0.02, 0.22, 0.15, 0.79, 0.05, 0.2);
    });
    chair(L0 + 1.1, 2.15, -Math.PI / 2);
    into("left", () => art(0.6, 0.8, L0 + 0.04, 1.8, 2.15, Math.PI / 2));

    /* sitting corner */
    if (tier !== "suite") {
      const sx = bx + 2.7;
      armchair(sx - 0.1, 1.6, -0.55, tier === "standard" ? cloth : linen);
      table(sx + 0.85, 1.35, 0.28, 0.52, marble); vase(sx + 0.85, 0.52, 1.35, 0xf0c060);
      if (tier !== "standard") { armchair(sx + 1.8, 1.7, -2.2 + Math.PI * 1.55, cloth); rug(sx + 0.8, 1.7, 3.0, 1.9, L.accent); }
    } else {
      const lx = 0.9;
      rug(lx, 1.2, 3.6, 3.0, L.accent);
      sofa(lx, 2.35, Math.PI, 2.3, linen);
      armchair(lx - 1.75, 1.0, Math.PI / 2);
      table(lx, 1.15, 0.52, 0.42, marble); vase(lx - 0.15, 0.42, 1.15); box(darkwood, 0.28, 0.04, 0.2, lx + 0.22, 0.42, 1.25, 0.5);
      box(darkwood, 1.7, 0.45, 0.42, lx, 0, -0.55); box(black, 1.35, 0.78, 0.05, lx, 0.62, -0.62); box(black, 0.3, 0.18, 0.1, lx, 0.45, -0.62);
      plant(lx + 1.75, 0.0, 1.0);
      chandelier(lx, 2.55, 1.2, 0.42);
    }

    /* bathroom */
    const bd = 2.9, bz = -D / 2 + bd;
    box(std(0xffffff, { map: floorTex("tile", 2.5, bd), color: 0xbcd6d8, roughness: 0.3 }), 2.5, 0.012, bd, bath + 1.25, 0, -D / 2 + bd / 2);
    box(wallM, 0.12, 1.5, 1.9, bath, 0, -D / 2 + 0.95); box(trim, 0.16, 0.06, 1.9, bath, 1.5, -D / 2 + 0.95);
    box(glass, 0.04, 0.8, 1.9, bath, 1.56, -D / 2 + 0.95);
    box(wallM, 1.0, 1.05, 0.12, bath + 2.0, 0, bz); box(trim, 1.0, 0.06, 0.16, bath + 2.0, 1.05, bz);
    if (tier === "standard") {
      box(marble, 1.0, 0.08, 1.0, bath + 0.6, 0, -D / 2 + 0.55);
      box(glass, 1.0, 1.9, 0.03, bath + 0.6, 0.08, -D / 2 + 1.06); box(MAT.brass, 1.04, 0.04, 0.05, bath + 0.6, 1.98, -D / 2 + 1.06);
      cyl(MAT.brass, 0.018, 0.018, 1.0, bath + 0.6, 1.1, -D / 2 + 0.06, 8); cyl(MAT.brass, 0.13, 0.13, 0.025, bath + 0.6, 2.1, -D / 2 + 0.18, 16);
    } else {
      soft(linen, 1.8, 0.55, 0.82, bath + 1.1, 0.05, -D / 2 + 0.5, 0, 0.2);
      soft(water, 1.5, 0.04, 0.55, bath + 1.1, 0.575, -D / 2 + 0.5, 0, 0.02);
      for (const s of [-0.7, 0.7]) for (const t of [-0.25, 0.25]) ball(MAT.brass, 0.05, bath + 1.1 + s, 0.05, -D / 2 + 0.5 + t);
      cyl(MAT.brass, 0.018, 0.018, 0.34, bath + 0.18, 0.55, -D / 2 + 0.5, 8); box(MAT.brass, 0.18, 0.03, 0.03, bath + 0.27, 0.88, -D / 2 + 0.5);
    }
    set(W / 2 - 0.32, -D / 2 + 1.8, -Math.PI / 2, () => {
      box(darkwood, 0.9, 0.78, 0.46, 0, 0, 0); box(marble, 0.96, 0.06, 0.52, 0, 0.78, 0);
      cyl(linen, 0.2, 0.14, 0.11, 0, 0.84, 0.02, 20); cyl(MAT.brass, 0.015, 0.015, 0.2, 0, 0.84, -0.18, 8);
      add(new T.CircleGeometry(0.34, 28).translate(0, 1.55, -0.2), mirror); add(new T.TorusGeometry(0.34, 0.022, 8, 32).translate(0, 1.55, -0.19), MAT.brass);
      soft(cloth, 0.2, 0.09, 0.28, 0.33, 0.84, 0.03);
    });
    set(bath + 1.15, bz - 0.4, Math.PI, () => { soft(linen, 0.4, 0.4, 0.52, 0, 0, 0, 0, 0.14); soft(linen, 0.44, 0.45, 0.18, 0, 0.35, -0.3, 0, 0.06); });
    plant(W / 2 - 0.35, 0.2, 0.8); plant(W / 2 - 0.5, D / 2 - 0.45, 1.1);

    const views = [["Whole room", 0, 0, 1, 0.32], ["Bed", bx, -1.8, 2.1, 0.12, 0.7], [open_ ? "Balcony" : "Window", wx, open_ ? -4.1 : -2.9, 2.2, open_ ? -0.2 : 0, open_ ? 0.8 : 1.4], ["Bathroom", bath + 1.2, -2.0, 2.2, -0.4, 0.7], ["Wardrobe and desk", L0 + 0.8, 1.3, 2.2, 0.85, 0.9]];
    if (tier === "suite") views.splice(2, 0, ["Living area", 0.9, 1.2, 2.0, 0.15, 0.6]);
    return { W, D: D + (open_ ? 1.6 : 0), H, cz: open_ ? -0.8 : 0, sky: "", views, spots: [["← " + spaces[0].label, -0.2 + (tier === "suite" ? -1 : 0), 0.35, D / 2 - 0.25, "welcome"]] };
  };

  const SPACES = {
    welcome: welcomeSpace,
    standard: () => bedroom("standard"), deluxe: () => bedroom("deluxe"), premium: () => bedroom("premium"), suite: () => bedroom("suite"), balcony: () => bedroom("balcony"),

    restaurant() {
      const W = 11.4, D = 7.4, H = 3.3;
      floor(W, D, L.floor); shell(W, D, H);
      for (const x of [-3.6, -1.4]) windowAt(x, D, 1.1, 1.6, 0.8);
      set(3.0, -2.75, 0, () => {
        box(darkwood, 3.6, 1.0, 0.65, 0, 0, 0); box(marble, 3.8, 0.07, 0.8, 0, 1.0, 0);
        for (let x = -1.4; x <= 1.5; x += 0.55) { cyl(trim, 0.15, 0.12, 0.05, x, 1.07, 0.1, 16); ball(std([0xc4694a, 0x7f9a4a, 0xd9b36a][Math.floor(rand(0, 3))]), 0.07, x, 1.14, 0.1); }
      });
      box(std(0xffffff, { map: floorTex("tile", 3.8, 2) }), 3.8, 2.0, 0.04, 3.0, 0.8, -D / 2 + 0.03);
      into("back", () => { for (const x of [2.2, 3.8]) { cyl(MAT.metal, 0.2, 0.2, 0.2, x, 1.5, -D / 2 + 0.28); box(wood, 0.7, 0.05, 0.42, x, 1.45, -D / 2 + 0.25); } });
      person(3.1, -3.35, 0, { top: 0xffffff }); cyl(trim, 0.13, 0.1, 0.2, 3.1, 1.6, -3.35, 12);
      for (const x of [2.1, 3.0, 3.9]) pendant(x, -2.75, 2.2, H);
      const spots_ = [[-3.9, -1.0, 2], [-1.5, 0.0, 4], [-3.8, 1.9, 4], [1.2, 1.7, 2], [3.8, 0.6, 4]];
      spots_.forEach(([x, z, n], i) => { dining(x, z, n, i * 0.4); pendant(x, z, 2.1, H); });
      person(-3.9, -0.28, Math.PI, { sit: true, top: 0xa8485a }); person(-3.9, -1.72, 0, { sit: true });
      person(0.2, 0.5, -0.9, { top: 0xf4f0e8 });
      rug(0, 3.0, 2.2, 1.2, L.accent);
      plant(-5.2, -3.2, 1.3); plant(0.4, -3.2, 1.2); plant(5.2, 3.0, 1.1); plant(-5.2, 3.1, 0.9);
      into("left", () => { art(1.1, 0.8, -W / 2 + 0.04, 1.8, -0.9, Math.PI / 2); art(1.1, 0.8, -W / 2 + 0.04, 1.8, 1.1, Math.PI / 2); });
      into("right", () => set(W / 2 - 0.08, 1.4, -Math.PI / 2, () => shelves(2.4, 2.0, "bottles")));
      return { W, D, H, sky: "", views: [["Whole room", 0, 0, 1, 0.3], ["A table for two", -3.9, -1.0, 2.5, 0.3, 0.8], ["Open kitchen", 3.0, -2.8, 2.0, -0.15, 1.2], ["Dining floor", -0.8, 1.0, 1.7, 0.6, 0.6]], spots: [["← " + spaces[0].label, 0, 0.5, D / 2 - 0.25, "welcome"]] };
    },

    lounge() {
      const W = 10, D = 6.8, H = 3.2;
      floor(W, D, "oak"); shell(W, D, H);
      box(marble, 2.1, 1.35, 0.4, 0, 0, -D / 2 + 0.2); box(black, 1.1, 0.8, 0.06, 0, 0.1, -D / 2 + 0.4); box(darkwood, 2.4, 0.1, 0.55, 0, 1.35, -D / 2 + 0.26);
      for (let i = 0; i < 9; i++) cyl(flame, 0.004, 0.06, rand(0.16, 0.4), -0.36 + i * 0.09, 0.18, -D / 2 + 0.45, 6);
      box(darkwood, 0.9, 0.07, 0.09, 0, 0.14, -D / 2 + 0.47, 0.15);
      vase(-0.85, 1.45, -D / 2 + 0.25); cyl(MAT.brass, 0.16, 0.16, 0.05, 0.75, 1.45, -D / 2 + 0.25, 20);
      art(1.2, 0.85, 0, 2.3, -D / 2 + 0.03);
      for (const x of [-3.5, 3.5]) set(x, -D / 2 + 0.07, 0, () => shelves(2.2, 2.4, "books"));
      rug(0, 0.2, 4.4, 3.4);
      sofa(0, 1.5, Math.PI, 2.5, linen); armchair(-2.0, -0.4, 1.15); armchair(2.0, -0.4, -1.15);
      table(0, 0.1, 0.6, 0.42, marble); vase(0.1, 0.42, 0.1); box(darkwood, 0.3, 0.05, 0.22, -0.25, 0.42, 0.2, 0.3);
      person(-2.0, -0.4, 1.15, { sit: true, top: 0x7f9a7a });
      table(-3.9, 1.7, 0.45, 0.72); chair(-3.9, 2.45, Math.PI); chair(-3.9, 0.95, 0); box(trim, 0.42, 0.02, 0.42, -3.9, 0.72, 1.7); for (let i = 0; i < 10; i++) cyl(i % 2 ? black : trim, 0.018, 0.026, 0.07, -3.9 + rand(-0.18, 0.18), 0.74, 1.7 + rand(-0.18, 0.18), 8);
      table(3.7, 1.5, 0.3, 0.6); lamp(3.7, 0.6, 1.5);
      chandelier(0, 2.65, 0.2, 0.5);
      plant(-4.6, 3.0, 1.2); plant(4.6, 3.0, 1.1); plant(4.6, -1.0, 1.0);
      into("left", () => art(0.8, 1.0, -W / 2 + 0.04, 1.8, -0.8, Math.PI / 2));
      into("right", () => windowAtSide(W / 2, -0.2, -1));
      return { W, D, H, sky: "", views: [["Whole room", 0, 0, 1, 0.3], ["Fireside", 0, -2.3, 2.1, 0.1, 1.0], ["Seating", 0, 0.5, 2.0, 0.55, 0.5], ["Games table", -3.9, 1.7, 2.5, 0.5, 0.7]], spots: [["← " + spaces[0].label, 2.4, 0.4, D / 2 - 0.25, "welcome"]] };
    },

    bar() {
      const W = 9.6, D = 6.4, H = 3.2;
      floor(W, D, "oak"); shell(W, D, H);
      box(accent, 5.6, 2.9, 0.06, 0, 0, -D / 2 + 0.02);
      set(0, -D / 2 + 0.1, 0, () => shelves(4.6, 2.3, "bottles"));
      panel(signTex("The Bar"), 1.8, 0.45, 0, 2.65, -D / 2 + 0.08);
      box(darkwood, 4.8, 1.04, 0.7, 0, 0, -1.55); box(marble, 5.0, 0.08, 0.9, 0, 1.04, -1.55); box(MAT.brass, 4.9, 0.04, 0.04, 0, 0.18, -1.14);
      for (let x = -2.2; x <= 2.25; x += 0.4) box(wood, 0.12, 0.78, 0.03, x, 0.16, -1.19);
      for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) stool(x, -0.75);
      for (const x of [-1.5, -0.4, 1.4]) { cyl(glass, 0.06, 0.02, 0.09, x, 1.2, -1.4, 10); cyl(glass, 0.008, 0.04, 0.09, x, 1.12, -1.4, 8); }
      cyl(MAT.metal, 0.07, 0.055, 0.24, 0.5, 1.12, -1.65, 14); vase(2.2, 1.12, -1.55);
      person(0.2, -2.35, 0, { top: 0x2b2a2c }); person(-1.8, -0.72, Math.PI + 0.3, { sit: true, top: 0xe7a9a0, y: 0.24 });
      for (const x of [-1.4, 0, 1.4]) pendant(x, -1.55, 2.25, H);
      for (const [x, z] of [[-3.2, 1.5], [3.2, 1.5], [0, 2.1]]) { table(x, z, 0.4, 0.62, marble); armchair(x - 0.95, z, Math.PI / 2); if (x) armchair(x + 0.95, z, -Math.PI / 2); cyl(glowM, 0.03, 0.035, 0.08, x, 0.62, z, 8); }
      plant(-4.3, -2.7, 1.3); plant(4.3, -2.7, 1.3);
      into("left", () => art(1.0, 0.75, -W / 2 + 0.04, 1.8, 0, Math.PI / 2));
      into("right", () => windowAtSide(W / 2, 0, -1));
      return { W, D, H, sky: "", views: [["Whole bar", 0, 0, 1, 0.3], ["Counter", 0, -1.5, 2.0, 0.2, 1.1], ["Back shelf", 0, -3.0, 2.3, -0.1, 1.7], ["Corner table", -3.2, 1.5, 2.3, 0.6, 0.6]], spots: [["← " + spaces[0].label, 1.9, 0.4, D / 2 - 0.25, "welcome"]] };
    },

    spa() {
      const W = 10, D = 6.8, H = 3.1;
      floor(W, D, "stone"); shell(W, D, H);
      for (let x = -4.6; x <= -1.2; x += 0.2) cyl(wood, 0.045, 0.05, 2.2, x, 0, -D / 2 + 0.12, 8);
      for (const x of [-3.5, -1.2]) set(x, -0.9, 0, () => {
        box(darkwood, 0.8, 0.6, 1.9, 0, 0, 0); soft(linen, 0.86, 0.18, 1.96, 0, 0.6, 0); soft(cloth, 0.88, 0.05, 0.6, 0, 0.77, 0.45);
        cyl(linen, 0.11, 0.11, 0.6, 0, 0, 0); add(new T.CylinderGeometry(0.1, 0.1, 0.55, 14).rotateZ(Math.PI / 2).translate(0, 0.86, -0.7), linen);
        shadow(x, -0.9, 1.4, 2.5);
      });
      box(marble, 3.1, 0.5, 2.5, 3.0, 0, -1.9); box(water, 2.7, 0.04, 2.1, 3.0, 0.5, -1.9);
      box(marble, 0.9, 0.24, 0.5, 3.0, 0, -0.4);
      for (let i = 0; i < 14; i++) ball(std(0xe58fa0), 0.035, 3.0 + rand(-1.2, 1.2), 0.56, -1.9 + rand(-0.9, 0.9), 1, 0.4, 1);
      for (const [x, z] of [[1.55, -0.75], [4.4, -0.75], [1.55, -3.0], [-2.35, -2.2], [-2.35, -1.7]]) { const y = x > 0 ? 0.5 : 0; cyl(linen, 0.05, 0.05, 0.14, x, y, z, 10); ball(flame, 0.028, x, y + 0.18, z, 1, 1.6, 1); }
      for (const x of [-0.1, 0.35]) windowAt(x * 0.5, D, 0.9, 1.4, 0.9);
      box(wood, 1.6, 0.05, 0.5, -3.2, 0.55, 2.3); box(wood, 1.6, 0.05, 0.5, -3.2, 0.15, 2.3); for (const x of [-3.95, -2.45]) box(wood, 0.06, 0.6, 0.5, x, 0, 2.3);
      for (let i = 0; i < 4; i++) add(new T.CylinderGeometry(0.1, 0.1, 0.42, 14).rotateX(Math.PI / 2).translate(-3.8 + i * 0.4, 0.7, 2.3), i % 2 ? cloth : linen);
      lounger(2.2, 1.7, 0.3); lounger(3.5, 1.9, 0.1); table(1.3, 2.0, 0.26, 0.45, wood); vase(1.3, 0.45, 2.0, 0xf6f1e6);
      for (let i = 0; i < 4; i++) ball(black, 0.16 - i * 0.025, -0.2, 0.08 + i * 0.1, 1.6, 1.2, 0.5, 1);
      for (const x of [-3.5, -1.2, 3.0]) pendant(x, -0.9, 2.25, H);
      plant(-4.6, 0.6, 1.3); plant(4.6, 0.4, 1.1); plant(0.9, -3.0, 1.2); plant(4.6, 3.0, 0.9);
      into("left", () => art(0.7, 0.95, -W / 2 + 0.04, 1.7, 0.9, Math.PI / 2));
      return { W, D, H, sky: "", views: [["Whole spa", 0, 0, 1, 0.3], ["Treatment beds", -2.35, -0.9, 2.0, 0.5, 0.8], ["Plunge bath", 3.0, -1.8, 2.2, -0.4, 0.5], ["Rest corner", 2.8, 1.8, 2.2, 0.2, 0.5]], spots: [["← " + spaces[0].label, 0.2, 0.4, D / 2 - 0.25, "welcome"]] };
    },

    pool() {
      const W = 12, D = 8.4, H = 2.6;
      floor(W, D, "stone");
      box(marble, 6.8, 0.1, 4.1, -0.6, 0, 0); box(water, 6.4, 0.02, 3.7, -0.6, 0.095, 0);
      for (const z of [-1.2, 0, 1.2]) box(tileM, 5.6, 0.006, 0.07, -0.6, 0.116, z);
      for (const s of [-0.25, 0.25]) { cyl(MAT.metal, 0.025, 0.025, 0.55, -3.7, 0.1, 0.9 + s, 8); box(MAT.metal, 0.5, 0.03, 0.03, -3.5, 0.62, 0.9 + s); }
      ball(std(0xf0ece2), 0.14, -1.9, 0.17, 0.6); ball(std(L.accent), 0.11, -1.9, 0.25, 0.6, 1.3, 0.5, 1.3);
      add(new T.TorusGeometry(0.33, 0.11, 10, 24).rotateX(Math.PI / 2).translate(1.1, 0.17, -0.7), std(0xe58f6a));
      for (const z of [-1.3, 0.2, 1.7]) { lounger(4.1, z, -Math.PI / 2); table(4.2, z + 0.7, 0.18, 0.42, marble); cyl(glass, 0.04, 0.03, 0.11, 4.2, 0.42, z + 0.7, 8); }
      umbrella(5.2, -0.55); umbrella(5.2, 2.45);
      person(3.1, -2.6, -0.5, { top: 0x5c8f93, legs: 0xf0c8a4 });
      box(wallM, W, 0.9, 0.2, 0, 0, -D / 2 - 0.05); box(trim, W + 0.1, 0.07, 0.28, 0, 0.9, -D / 2 - 0.05);
      for (const x of [-5, -2.4, 0.3, 3, 5.2]) palm(x, -3.5, rand(0.95, 1.25));
      for (const x of [-3.7, -1.1, 1.7]) planter(x, -3.6, 1.5);
      set(-4.9, -1.4, Math.PI / 2, () => { box(wood, 1.4, 0.9, 0.5, 0, 0, 0); for (let i = 0; i < 6; i++) add(new T.CylinderGeometry(0.09, 0.09, 0.4, 12).rotateX(Math.PI / 2).translate(-0.5 + (i % 3) * 0.48, 1.0 + Math.floor(i / 3) * 0.19, 0), i % 2 ? cloth : linen); });
      dining(-4.5, 2.9, 2, 0.4); planter(0, 3.9, 2.4); palm(-5.5, 3.6, 0.9);
      return { W, D, H, sky: "sky", views: [["Whole pool", 0, 0, 1, 0.28], ["The water", -0.6, 0, 1.8, -0.1, 0.1], ["Loungers", 4.1, 0.2, 2.1, -0.55, 0.4], ["Towels and shade", -4.6, 0.6, 2.2, 0.7, 0.6]], spots: [["← " + spaces[0].label, -2.6, 0.4, D / 2 - 0.2, "welcome"]] };
    },

    rooftop() {
      const W = 11, D = 7.6, H = 2.8;
      floor(W, D, "deck");
      box(wallM, W + 0.4, 1.8, D + 0.4, 0, -2.12, 0);
      for (let x = -4.6; x <= 4.7; x += 1.15) for (let y = -1.8; y < -0.6; y += 0.75) box(glowM, 0.4, 0.42, 0.03, x, y, D / 2 + 0.21);
      railing(-W / 2, W / 2, -D / 2 + 0.08);
      for (const s of [-1, 1]) set(s * (W / 2 - 0.08), 0, Math.PI / 2, () => railing(-D / 2, D / 2, 0));
      for (const x of [-5.2, 0, 5.2]) for (const z of [-3.5, 3.4]) cyl(black, 0.03, 0.03, 2.7, x, 0, z, 8);
      for (const z of [-3.5, 3.4]) for (let x = -5.2; x <= 5.21; x += 0.4) { const sag = Math.abs(Math.sin((x + 5.2) / 5.2 * Math.PI)) * 0.3; ball(glowM, 0.045, x, 2.65 - sag, z); }
      set(-3.3, -2.5, 0, () => { box(darkwood, 3.0, 1.04, 0.6, 0, 0, 0); box(marble, 3.15, 0.07, 0.75, 0, 1.04, 0); for (let x = -1.2; x < 1.3; x += 0.3) cyl(std([0x2f5f7a, 0x4e6b3c, 0x8f3f3a][Math.floor(rand(0, 3))], { roughness: 0.3 }), 0.045, 0.05, 0.28, x, 1.11, -0.18, 8); });
      for (const x of [-4.2, -3.3, -2.4]) stool(x, -1.8);
      person(-3.3, -3.1, 0, { top: 0xf4f0e8 });
      rug(2.7, -1.3, 3.6, 3.0, L.accent);
      sofa(2.7, -2.7, 0, 2.4, linen); sofa(4.35, -1.1, -Math.PI / 2, 1.7, linen); table(2.7, -1.35, 0.5, 0.4, wood); cyl(glowM, 0.08, 0.08, 0.2, 2.7, 0.4, -1.35, 10);
      person(2.2, -2.62, 0, { sit: true, top: 0xa8485a });
      dining(-2.8, 1.3, 2, 0.3); dining(0.3, 2.0, 2, -0.4); dining(3.4, 1.8, 2, 0.8);
      for (const [x, z] of [[-4.9, 3.1], [4.9, 3.1], [4.9, -3.2], [0, -3.2]]) plant(x, z, 1.2);
      planter(-1.2, 3.45, 1.8); planter(2.0, 3.45, 1.8);
      return { W, D, H, sky: "dusk", views: [["Whole rooftop", 0, 0, 1, 0.3], ["Rooftop bar", -3.3, -2.4, 2.1, 0.35, 1.0], ["Sofas", 2.9, -1.7, 2.1, -0.3, 0.5], ["Tables", 0.3, 1.8, 2.0, 0.1, 0.7]], spots: [["← " + spaces[0].label, -2.2, 0.4, D / 2 - 0.5, "welcome"]] };
    },

    garden() {
      const W = 11.4, D = 8, H = 2.4;
      floor(W, D, "grass");
      const path = std(0xe3d6b8, { map: plaster });
      box(path, 1.3, 0.02, D, 0, 0, 0); box(path, W, 0.022, 1.2, 0, 0, 0);
      cyl(path, 1.7, 1.7, 0.03, 0, 0, 0, 36);
      cyl(marble, 1.05, 1.15, 0.34, 0, 0, 0, 28); cyl(water, 0.92, 0.92, 0.02, 0, 0.33, 0, 28);
      cyl(marble, 0.13, 0.18, 0.72, 0, 0.3, 0); cyl(marble, 0.46, 0.18, 0.14, 0, 1.0, 0, 22); cyl(water, 0.4, 0.4, 0.015, 0, 1.135, 0, 22); cyl(glass, 0.015, 0.09, 0.4, 0, 1.15, 0, 10);
      const hedge = (x, z, w, d) => soft(green, w, 0.6, d, x, 0, z, 0, 0.18);
      for (const s of [-1, 1]) { hedge(s * 3.25, -3.7, 4.6, 0.4); hedge(s * 5.45, -1.9, 0.4, 3.2); hedge(s * 5.45, 2.2, 0.4, 2.8); }
      for (const [x, z] of [[-4.4, -2.6], [4.4, -2.6], [-4.5, 2.7]]) { cyl(darkwood, 0.08, 0.13, 1.3, x, 0, z, 8); for (let i = 0; i < 7; i++) ball(i % 2 ? green : green2, 0.46, x + rand(-0.45, 0.45), 1.5 + rand(0, 0.55), z + rand(-0.45, 0.45)); shadow(x, z, 2.2, 2.2); }
      for (const [x, z, c] of [[-2.2, -2.1, 0xd9708a], [2.2, -2.1, 0xf0c060], [-2.4, 2.2, 0xf6f1e6], [2.4, 2.4, 0xb470c4]]) {
        soft(std(0x6a4a31), 1.7, 0.1, 1.0, x, 0, z, 0, 0.04);
        for (let i = 0; i < 34; i++) { const px = x + rand(-0.75, 0.75), pz = z + rand(-0.4, 0.4), h = rand(0.12, 0.3); cyl(green2, 0.008, 0.008, h, px, 0.08, pz, 5); ball(std(c), 0.06, px, 0.1 + h, pz); }
      }
      const bench = (x, z, ry) => set(x, z, ry, () => { for (let i = 0; i < 3; i++) { box(wood, 1.5, 0.05, 0.13, 0, 0.44, -0.15 + i * 0.15); box(wood, 1.5, 0.11, 0.04, 0, 0.58 + i * 0.14, -0.25); } for (const s of [-0.68, 0.68]) box(black, 0.07, 0.44, 0.44, s, 0, 0); });
      bench(-2.6, -0.95, 0); bench(2.6, 0.95, Math.PI);
      person(-2.8, -0.95, 0, { sit: true, top: 0xe7a9a0 });
      umbrella(4.2, 2.4, 0xf5efe2); dining(4.0, 2.2, 3, 0.2);
      for (const s of [-1, 1]) { cyl(black, 0.03, 0.04, 1.5, s * 0.95, 0, -2.6, 8); ball(glowM, 0.11, s * 0.95, 1.6, -2.6); }
      for (const s of [-1, 1]) cyl(trim, 0.09, 0.1, 2.0, s * 0.85, 0, -3.7, 10);
      add(new T.TorusGeometry(0.85, 0.08, 8, 28, Math.PI).translate(0, 2.0, -3.7), trim);
      for (let i = 0; i < 40; i++) { const a = rand(0, Math.PI); ball(i % 3 ? green : std(0xd9708a), 0.09, Math.cos(a) * 0.85, 2.0 + Math.sin(a) * 0.85, -3.7 + rand(-0.1, 0.1)); }
      return { W, D, H, sky: "sky", views: [["Whole garden", 0, 0, 1, 0.28], ["Fountain", 0, 0, 2.2, 0.15, 0.7], ["Quiet bench", -2.5, -1.1, 2.3, 0.45, 0.6], ["Flower arch", 0, -3.4, 2.1, 0, 1.4]], spots: [["← " + spaces[0].label, 0, 0.35, D / 2 - 0.2, "welcome"]] };
    },

    terrace() {
      const W = 10.4, D = 7, H = 2.8;
      floor(W, D, "tile");
      box(wallM, W, 2.7, 0.2, 0, 0, -D / 2 - 0.1);
      for (const x of [-3.4, 3.4]) windowAt(x, D, 1.1, 1.3, 0.9);
      doorway(0, D, "Inside");
      for (let i = 0; i < 20; i++) add(new T.BoxGeometry(0.3, 0.04, 1.0).rotateX(0.35).translate(-2.85 + i * 0.3, 2.62, -D / 2 + 0.45), i % 2 ? trim : accent);
      for (const [x, z, u] of [[-3.4, -0.9, 1], [0, 0.2, 0], [3.4, -0.9, 1], [-2.0, 2.0, 0], [2.2, 2.0, 1]]) { dining(x, z, 2, rand(0, 3)); if (u) umbrella(x, z, u && x > 0 ? L.accent : 0xf5efe2); }
      person(-3.4, -0.16, Math.PI, { sit: true, top: 0x2f5f7a }); person(0.9, -1.3, 0.5, { top: 0xf4f0e8 });
      for (const x of [-3.6, -1.2, 1.2, 3.6]) planter(x, 3.35, 1.7);
      for (const s of [-1, 1]) { planter(s * 5.0, -0.9, 1.6, Math.PI / 2); planter(s * 5.0, 1.4, 1.6, Math.PI / 2); plant(s * 1.1, -3.1, 1.2); palm(s * 4.7, -2.9, 0.95); }
      return { W, D, H, sky: "sky", views: [["Whole terrace", 0, 0, 1, 0.3], ["A table outside", -3.4, -0.9, 2.5, 0.35, 0.8], ["Shade", 3.4, -0.9, 2.0, -0.4, 1.2], ["Planting", 0, 3.1, 2.0, 0.15, 0.5]], spots: [["← " + spaces[0].label, 0, 1.4, -D / 2 + 0.2, "welcome"]] };
    }
  };
  /* ---------- the work: equipment and screens ---------- */
  const screen = (kind, W_ = 256, H_ = 160) => tex(W_, H_, g => {
    const block = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * W_, y * H_, w * W_, h * H_); };
    const words = (s, x, y, size, c = "#141820") => { g.fillStyle = c; g.font = `${size * H_}px "Jost", sans-serif`; g.fillText(s, x * W_, y * H_); };
    const photo = (x, y, w, h, n) => { block(x, y, w, h * 0.55, ["#9cc4e0", "#f0d9b0", "#cfe0e4"][n % 3]); block(x, y + h * 0.55, w, h * 0.45, ["#4f9fae", "#c4694a", "#7f9a4a", "#b9763f"][n % 4]); };
    block(0, 0, 1, 1, "#fbf8f2");
    if (kind === "frame") { photo(0, 0, 1, 1, 0); g.strokeStyle = "#fff"; g.lineWidth = 2; for (const k of [1, 2]) { g.beginPath(); g.moveTo(W_ * k / 3, 0); g.lineTo(W_ * k / 3, H_); g.moveTo(0, H_ * k / 3); g.lineTo(W_, H_ * k / 3); g.stroke(); } }
    if (kind === "film") { photo(0, 0, 1, 1, 1); block(0, 0, 1, 0.12, "#141820"); block(0, 0.88, 1, 0.12, "#141820"); block(0.05, 0.03, 0.05, 0.06, "#e0483c"); words("REC", 0.12, 0.1, 0.08, "#fff"); }
    if (kind === "site") { block(0, 0, 1, 0.1, "#141820"); words("Your property", 0.04, 0.075, 0.065, "#fff"); photo(0, 0.1, 1, 0.46, 0); for (let i = 0; i < 3; i++) { photo(0.04 + i * 0.32, 0.6, 0.28, 0.22, i + 1); block(0.04 + i * 0.32, 0.85, 0.2, 0.025, "#8a8478"); } block(0.38, 0.91, 0.24, 0.07, "#b4925c"); }
    if (kind === "listing") { words("Listing review", 0.05, 0.13, 0.1); photo(0.05, 0.2, 0.42, 0.4, 0); ["Cover photo", "Room photos", "Description", "Opening hours", "Contact"].forEach((s, i) => { block(0.54, 0.2 + i * 0.15, 0.06, 0.08, i % 2 ? "#c4694a" : "#4e7a5c"); words(s, 0.63, 0.27 + i * 0.15, 0.075); }); for (let i = 0; i < 3; i++) block(0.05, 0.68 + i * 0.08, 0.42 - i * 0.07, 0.035, "#b8b2a6"); }
    if (kind === "plan") { words("Content plan", 0.04, 0.12, 0.1); for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { block(0.04 + c * 0.134, 0.18 + r * 0.2, 0.12, 0.18, "#efe8da"); if ((r * 7 + c) % 3 === 0) photo(0.05 + c * 0.134, 0.2 + r * 0.2, 0.1, 0.13, r + c); } }
    if (kind === "post") { photo(0.06, 0.16, 0.88, 0.5, 1); block(0.06, 0.04, 0.14, 0.07, "#b4925c"); for (let i = 0; i < 3; i++) block(0.06, 0.72 + i * 0.07, 0.8 - i * 0.18, 0.028, "#8a8478"); }
    if (kind === "poster") { photo(0, 0, 1, 0.74, Math.floor(rand(0, 3))); words("The season", 0.08, 0.86, 0.09); block(0.08, 0.91, 0.5, 0.025, "#b4925c"); }
    if (kind === "gallery") { words("Photo order", 0.04, 0.12, 0.1); for (let i = 0; i < 8; i++) { const x = 0.04 + (i % 4) * 0.24, y = 0.18 + Math.floor(i / 4) * 0.4; if (!i) block(x - 0.012, y - 0.018, 0.236, 0.386, "#b4925c"); photo(x, y, 0.212, 0.3, i); words(String(i + 1), x, y + 0.36, 0.07); } }
  });
  const monitor = (x, y, z, w, kind, ry = 0) => {
    const h = w * 0.62;
    set(x, z, ry, () => { box(black, w + 0.07, h + 0.07, 0.045, 0, 0.18, 0); box(black, 0.08, 0.2, 0.05, 0, 0, -0.04); box(black, w * 0.35, 0.02, 0.22, 0, 0, 0); }, y);
    panel(screen(kind), w, h, x + Math.sin(ry) * 0.028, y + 0.215 + h / 2, z + Math.cos(ry) * 0.028, ry, { lit: true });
  };
  const laptop = (x, y, z, kind, ry = 0) => {
    set(x, z, ry, () => { box(MAT.metal, 0.5, 0.025, 0.34, 0, 0, 0.1); box(black, 0.5, 0.33, 0.02, 0, 0.02, -0.08); }, y);
    panel(screen(kind), 0.46, 0.29, x + Math.sin(ry) * -0.068, y + 0.185, z + Math.cos(ry) * -0.068, ry, { lit: true });
  };
  const desk = (x, z, w = 2.4) => { box(wood, w, 0.06, 0.95, x, 0.74, z); for (const s of [-1, 1]) for (const t of [-1, 1]) cyl(black, 0.03, 0.03, 0.74, x + s * (w / 2 - 0.1), 0, z + t * 0.36, 8); shadow(x, z, w + 0.8, 1.9); };
  const tripod = (x, z, h) => { for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; add(new T.CylinderGeometry(0.016, 0.016, Math.hypot(h, 0.34), 6).rotateZ(Math.atan2(0.34, h)).rotateY(-a).translate(x + Math.cos(a) * 0.17, h / 2, z + Math.sin(a) * 0.17), black); } shadow(x, z, 0.9, 0.9); };
  const camera_ = (x, z, ry, h = 1.3) => { tripod(x, z, h); set(x, z, ry, () => { box(black, 0.26, 0.18, 0.16, 0, h, 0); box(black, 0.1, 0.06, 0.1, 0, h + 0.18, 0); add(new T.CylinderGeometry(0.068, 0.075, 0.2, 16).rotateX(Math.PI / 2).translate(0, h + 0.09, 0.17), black); add(new T.CircleGeometry(0.05, 16).translate(0, h + 0.09, 0.275), mirror); add(new T.TorusGeometry(0.066, 0.008, 8, 20).translate(0, h + 0.09, 0.25), MAT.brass); }); };
  const softbox = (x, z, ry) => { tripod(x, z, 1.7); set(x, z, ry, () => { box(black, 0.72, 0.9, 0.16, 0, 1.55, 0); box(glowM, 0.64, 0.82, 0.02, 0, 1.59, 0.085); }); };
  const pins = (x, y, D, w, h, kinds, cols) => { box(darkwood, w + 0.12, h + 0.12, 0.05, x, y - 0.06, -D / 2 + 0.025); box(std(0xd9c39a, { map: plaster }), w, h, 0.02, x, y, -D / 2 + 0.06); const rows = Math.ceil(kinds.length / cols), cw = w / cols, ch = h / rows; kinds.forEach((k, i) => { const px = x - w / 2 + cw * (i % cols + 0.5), py = y + h - ch * (Math.floor(i / cols) + 0.5); panel(screen(k, 160, 120), cw * 0.8, Math.min(ch * 0.8, cw * 0.6), px, py, -D / 2 + 0.075); ball(MAT.brass, 0.025, px, py + Math.min(ch * 0.4, cw * 0.3), -D / 2 + 0.08); }); };
  const prints = (x, y, z, w, d, n) => { for (let i = 0; i < n; i++) { const px = x + rand(-w / 2, w / 2), pz = z + rand(-d / 2, d / 2), a = rand(-0.6, 0.6); box(linen, 0.27, 0.008, 0.2, px, y + i * 0.002, pz, a); box([cloth, accent, tileM, green2][i % 4], 0.22, 0.004, 0.15, px, y + 0.009 + i * 0.002, pz, a); } };
  const workRoom = (W, D, H) => { floor(W, D, "oak"); shell(W, D, H); };
  const around = (i, spec) => {
    const next = (i + 1) % WORK.length;
    return { ...spec, spots: [["Next: " + WORK[next][0] + " →", spec.W / 2 - 1.4, 0.4, spec.D / 2 - 0.3, "w" + next]] };
  };

  Object.assign(SPACES, {
    w0() { /* photography */
      const W = 9.6, D = 7, H = 3.2; workRoom(W, D, H);
      set(-1.6, -D / 2 + 0.06, 0, () => { soft(accent, 1.9, 1.2, 0.14, 0, 0.05, 0.07); box(darkwood, 1.75, 0.28, 2.1, 0, 0.06, 1.18); soft(linen, 1.68, 0.28, 2.04, 0, 0.3, 1.18, 0, 0.1); soft(trim, 1.78, 0.12, 1.4, 0, 0.53, 1.5); soft(cloth, 1.8, 0.07, 0.45, 0, 0.62, 1.9, 0, 0.03); for (const s of [-1, 1]) { soft(linen, 0.72, 0.19, 0.4, s * 0.42, 0.57, 0.4, 0, 0.09); box(darkwood, 0.46, 0.5, 0.42, s * 1.28, 0.04, 0.28); lamp(s * 1.28, 0.54, 0.26); } });
      art(1.1, 0.7, -1.6, 1.95, -D / 2 + 0.03); windowAt(1.6, D, 1.6, 1.6, 0.8); rug(-1.6, -1.2, 3.2, 2.0); armchair(2.9, -1.6, -0.7, linen); table(1.9, -1.2, 0.3, 0.52, marble); vase(1.9, 0.52, -1.2);
      camera_(0.2, 1.9, Math.PI + 0.45); softbox(-3.5, 0.9, 1.9); softbox(3.2, 0.5, -1.9);
      person(0.45, 2.55, Math.PI + 0.45, { top: 0x2b2a2c });
      desk(3.0, 2.2, 1.5); monitor(3.0, 0.8, 2.05, 0.9, "frame", -0.25);
      suitcase(-2.8, 0, 2.6, 0.8, 0.32, 0.5, 0x2b2a2c, 0.3); for (let i = 0; i < 3; i++) cyl(black, 0.09, 0.09, 0.14 + i * 0.03, -1.9 + i * 0.25, 0, 2.7, 14);
      plant(-4.4, -3.0, 1.2); plant(4.4, -3.0, 1.0);
      return around(0, { W, D, H, sky: "", views: [["The set", 0, 0, 1, 0.3], ["Camera", 0.2, 1.9, 2.5, 0.6, 1.2], ["The room being photographed", -1.4, -1.8, 1.9, 0.1, 0.8], ["Checking frames", 3.0, 2.1, 2.7, -0.2, 1.1]] });
    },
    w1() { /* film and reels */
      const W = 9.6, D = 7, H = 3.2; workRoom(W, D, H);
      for (const x of [-2.6, 0.2]) windowAt(x, D, 1.4, 1.7, 0.75);
      rug(-1.2, -0.7, 3.4, 2.6, L.accent); dining(-1.2, -0.7, 2, 0);
      for (let i = 0; i < 5; i++) ball(std(0xe8a13c), 0.05, -1.35 + (i % 3) * 0.09, 0.8 + Math.floor(i / 3) * 0.07, -0.9); vase(-0.95, 0.74, -0.95);
      person(-1.2, 0.04, Math.PI, { sit: true, top: 0xe7a9a0 }); person(-1.2, -1.44, 0, { sit: true, top: 0x7f9a7a });
      box(black, 1.5, 0.04, 0.14, 1.3, 0.9, 0.9, -0.55); tripod(0.75, 0.55, 0.9); tripod(1.85, 1.25, 0.9); box(black, 0.24, 0.17, 0.16, 1.3, 0.96, 0.9, -2.1); add(new T.CylinderGeometry(0.065, 0.07, 0.18, 14).rotateX(Math.PI / 2).rotateY(-2.1).translate(1.15, 1.04, 0.81), black);
      person(2.0, 1.75, Math.PI + 0.9, { top: 0x2b2a2c });
      softbox(-3.9, 0.8, 2.0); desk(3.0, -1.7, 1.7); monitor(3.0, 0.8, -1.8, 1.1, "film", -0.35); laptop(3.55, 0.8, -1.45, "gallery", -0.7);
      set(2.0, -1.3, 0.2, () => { box(black, 0.36, 0.26, 0.03, 0, 0.8, 0); for (let i = 0; i < 5; i++) box(i % 2 ? linen : black, 0.072, 0.06, 0.035, -0.144 + i * 0.072, 1.06, 0); });
      suitcase(-2.9, 0, 2.5, 0.85, 0.34, 0.5, 0x4a3d30, -0.2); plant(-4.4, -3.0, 1.3); plant(4.4, 2.9, 1.1);
      return around(1, { W, D, H, sky: "", views: [["The set", 0, 0, 1, 0.3], ["Camera on its slider", 1.3, 0.9, 2.5, 0.5, 1.0], ["The scene", -1.2, -0.7, 2.3, 0.25, 0.8], ["Watching the take", 3.0, -1.7, 2.6, -0.4, 1.2]] });
    },
    w2() { /* drone */
      const W = 11, D = 7.8, H = 3.4; floor(W, D, "stone");
      box(marble, 4.6, 0.1, 2.9, -1.9, 0, -1.2); box(water, 4.2, 0.02, 2.5, -1.9, 0.095, -1.2);
      for (const z of [-2.1, -0.7]) lounger(1.4, z, -Math.PI / 2); umbrella(2.3, -1.4);
      for (const x of [-4.6, -2.2, 0.3, 4.6]) palm(x, -3.3, rand(0.9, 1.15)); for (const x of [-3.4, -0.9, 3.2]) planter(x, -3.35, 1.5); planter(-1.5, 3.55, 2.6);
      person(2.3, 1.9, -2.3, { top: 0x2b2a2c });
      set(2.3, 1.9, -2.3, () => { box(black, 0.3, 0.05, 0.17, 0, 1.05, 0.3); box(black, 0.2, 0.12, 0.015, 0, 1.1, 0.36); });
      cyl(accent, 0.55, 0.55, 0.015, 3.8, 0, 2.2, 30); cyl(linen, 0.35, 0.35, 0.018, 3.8, 0, 2.2, 30); suitcase(4.4, 0, 0.9, 0.7, 0.3, 0.5, 0x2b2a2c, 0.5);
      const drone = new T.Group(), rotors = [];
      const piece = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; drone.add(o); return o; };
      piece(new T.BoxGeometry(0.34, 0.12, 0.42), linen, 0, 0, 0); piece(new T.SphereGeometry(0.07, 12, 10), black, 0, -0.1, 0.16);
      for (const [x, z] of [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]]) { piece(new T.BoxGeometry(0.48, 0.03, 0.04), black, x / 2, 0.02, z / 2).rotation.y = -Math.atan2(z, x); piece(new T.CylinderGeometry(0.035, 0.035, 0.07, 10), black, x, 0.04, z); rotors.push(piece(new T.BoxGeometry(0.42, 0.008, 0.035), black, x, 0.09, z)); }
      drone.position.set(0, 2.5, 0.3); room.group.add(drone);
      return around(2, { W, D, H, sky: "sky", tick: t => { drone.position.set(Math.cos(t * 0.35) * 1.8, 2.4 + Math.sin(t * 1.4) * 0.08, Math.sin(t * 0.35) * 1.0); drone.rotation.y = -t * 0.35; rotors.forEach((r, i) => { r.rotation.y = t * 31 + i; }); }, views: [["The whole shoot", 0, 0, 1, 0.28], ["In the air", 0, 0, 1.7, 0.1, 2.2], ["On the controller", 2.3, 1.8, 2.6, -0.6, 1.1], ["The pool", -1.9, -1.2, 2.0, 0.3, 0.2]] });
    },
    w3() { /* your website */
      const W = 8.6, D = 6.4, H = 3.1; workRoom(W, D, H);
      windowAt(-2.8, D, 1.3, 1.6, 0.8); pins(1.2, 1.05, D, 3.0, 1.6, ["site", "frame", "post", "site", "gallery", "frame"], 3);
      rug(0.2, 0.2, 3.8, 2.6); desk(0.2, -0.4, 2.8); monitor(-0.1, 0.8, -0.6, 1.5, "site"); laptop(1.2, 0.8, -0.35, "site", -0.4);
      box(black, 0.62, 0.025, 0.2, -0.1, 0.8, -0.14); box(black, 0.16, 0.3, 0.02, -1.05, 0.8, -0.3, 0.3); panel(screen("post", 96, 192), 0.13, 0.26, -1.047, 0.955, -0.288, 0.3, { lit: true });
      lamp(-1.1, 0.8, -0.65); cyl(trim, 0.05, 0.04, 0.1, 0.65, 0.8, -0.15, 12);
      person(0, 0.55, Math.PI, { sit: true, top: 0x2b2a2c }); chair(0, 0.55, Math.PI);
      set(-3.7, -0.4, Math.PI / 2, () => shelves(2.0, 2.0, "books")); armchair(2.9, 1.7, -2.2, linen); table(2.0, 2.2, 0.3, 0.5); plant(3.8, -2.7, 1.3); plant(-3.8, 2.6, 1.1);
      return around(3, { W, D, H, sky: "", views: [["The studio", 0, 0, 1, 0.3], ["On the screen", -0.1, -0.6, 3.0, 0.05, 1.3], ["Page ideas on the wall", 1.2, -3.0, 2.4, 0, 1.8], ["Desk", 0.2, -0.3, 2.2, 0.7, 1.0]] });
    },
    w4() { /* Google listing */
      const W = 8.6, D = 6.4, H = 3.1; workRoom(W, D, H);
      windowAt(2.6, D, 1.3, 1.6, 0.8); pins(-1.4, 1.05, D, 2.8, 1.6, ["listing", "frame", "listing", "gallery"], 2);
      rug(0, 0.1, 3.6, 2.5, L.accent); desk(0, -0.4, 2.6); monitor(-0.3, 0.8, -0.6, 1.4, "listing"); box(linen, 0.34, 0.02, 0.46, 0.85, 0.8, -0.3, -0.2); for (let i = 0; i < 4; i++) box(i % 2 ? accent : green, 0.05, 0.004, 0.05, 0.76, 0.821, -0.43 + i * 0.09, -0.2);
      add(new T.TorusGeometry(0.1, 0.014, 8, 24).rotateX(-Math.PI / 2).translate(-0.95, 0.83, -0.15), MAT.brass); box(darkwood, 0.04, 0.025, 0.18, -0.87, 0.805, 0.0, 0.5);
      lamp(1.15, 0.8, -0.65); person(-0.15, 0.55, Math.PI, { sit: true, top: 0x35607a }); chair(-0.15, 0.55, Math.PI);
      set(3.7, 0.2, -Math.PI / 2, () => shelves(2.0, 1.8, "books")); table(-2.8, 1.6, 0.45, 0.7, marble); prints(-2.8, 0.7, 1.6, 0.4, 0.4, 5); chair(-2.8, 2.35, Math.PI); plant(-3.8, -2.7, 1.3); plant(3.8, 2.6, 1.0);
      return around(4, { W, D, H, sky: "", views: [["The review desk", 0, 0, 1, 0.3], ["On the screen", -0.3, -0.6, 3.0, 0.05, 1.3], ["Notes on the wall", -1.4, -3.0, 2.4, 0, 1.8], ["Checklist", 0.6, -0.3, 3.0, -0.4, 0.8]] });
    },
    w5() { /* social media */
      const W = 8.6, D = 6.4, H = 3.1; workRoom(W, D, H);
      box(darkwood, 3.7, 1.9, 0.05, -0.8, 0.9, -D / 2 + 0.025); panel(screen("plan", 512, 280), 3.5, 1.75, -0.8, 1.85, -D / 2 + 0.06);
      windowAt(2.9, D, 1.1, 1.6, 0.8);
      table(1.6, 0.2, 0.75, 0.74, marble); prints(1.2, 0.74, 0.4, 0.4, 0.4, 4); cyl(trim, 0.16, 0.13, 0.04, 1.75, 0.74, 0.05, 20); ball(std(0xd9a15a), 0.09, 1.75, 0.82, 0.05, 1, 0.6, 1); cyl(trim, 0.06, 0.045, 0.1, 2.0, 0.74, 0.35, 12);
      tripod(1.6, 1.4, 1.15); box(black, 0.2, 0.36, 0.025, 1.6, 1.15, 1.4); panel(screen("frame", 96, 176), 0.17, 0.32, 1.6, 1.33, 1.415, 0, { lit: true });
      tripod(2.8, 1.1, 1.35); add(new T.TorusGeometry(0.27, 0.045, 10, 30).rotateY(-0.7).translate(2.8, 1.62, 1.1), glowM);
      person(0.55, 0.9, 1.9, { top: 0xc4694a });
      rug(-2.4, 1.0, 2.6, 2.2); desk(-2.4, -0.7, 1.8); laptop(-2.4, 0.8, -0.75, "plan"); person(-2.4, 0.15, Math.PI, { sit: true, top: 0x2b2a2c }); chair(-2.4, 0.15, Math.PI);
      plant(-3.8, -2.7, 1.3); plant(3.8, -2.7, 1.2); plant(3.8, 2.6, 1.0); pendant(1.6, 0.2, 2.2, H);
      return around(5, { W, D, H, sky: "", views: [["The planning room", 0, 0, 1, 0.3], ["The month on the wall", -0.8, -3.0, 2.2, 0, 1.8], ["Next post", 1.7, 0.7, 2.6, 0.2, 1.1], ["Writing captions", -2.4, -0.5, 2.6, 0.5, 1.0]] });
    },
    w6() { /* campaigns */
      const W = 9, D = 6.4, H = 3.2; workRoom(W, D, H);
      for (let i = 0; i < 4; i++) { const x = -3.0 + i * 1.45; box(black, 1.06, 1.5, 0.04, x, 0.95, -D / 2 + 0.02); panel(screen("poster", 160, 232), 0.98, 1.42, x, 1.7, -D / 2 + 0.05); pendant(x, -2.6, 2.65, H); }
      rug(0, 0.5, 4.2, 2.6, L.accent); desk(-0.3, 0.3, 3.0); prints(-0.9, 0.8, 0.35, 1.2, 0.5, 9); laptop(0.65, 0.8, 0.2, "poster", -0.3);
      for (let i = 0; i < 3; i++) add(new T.CylinderGeometry(0.05, 0.05, 0.7, 12).rotateZ(Math.PI / 2).translate(-0.5, 0.86, -0.08 + i * 0.1), i % 2 ? linen : accent);
      person(-1.1, 1.15, Math.PI - 0.25, { top: 0x2b2a2c });
      desk(3.2, -0.6, 1.4); monitor(3.2, 0.8, -0.7, 0.95, "film", -0.5);
      set(-3.5, 1.2, 0.8, () => { tripod(0, 0, 0.9); box(black, 0.92, 1.12, 0.03, 0, 0.8, 0); }); panel(screen("poster", 160, 200), 0.86, 1.06, -3.488, 1.36, 1.211, 0.8);
      plant(-4.0, -2.7, 1.2); plant(4.0, -2.7, 1.2); plant(4.0, 2.6, 1.0);
      return around(6, { W, D, H, sky: "", views: [["The layout room", 0, 0, 1, 0.3], ["Poster wall", -0.8, -3.0, 2.1, 0, 1.7], ["Prints on the table", -0.6, 0.35, 2.7, 0.1, 0.8], ["Short cuts", 3.2, -0.6, 2.7, -0.4, 1.2]] });
    },
    w7() { /* booking pages */
      const W = 8.6, D = 6.4, H = 3.1; workRoom(W, D, H);
      windowAt(-2.8, D, 1.3, 1.6, 0.8); pins(1.2, 1.05, D, 3.1, 1.65, ["frame", "post", "frame", "frame", "post", "frame", "post", "frame"], 4);
      rug(0, 0.2, 3.8, 2.6); desk(0, -0.4, 3.0); monitor(-0.55, 0.8, -0.6, 1.35, "gallery"); monitor(0.85, 0.8, -0.55, 0.95, "listing", -0.4); prints(0.9, 0.8, -0.12, 0.6, 0.2, 5);
      box(black, 0.6, 0.025, 0.2, -0.55, 0.8, -0.14); lamp(-1.35, 0.8, -0.65);
      person(-0.45, 0.55, Math.PI, { sit: true, top: 0x4e6b3c }); chair(-0.45, 0.55, Math.PI);
      table(2.8, 1.5, 0.6, 0.72, marble); prints(2.8, 0.72, 1.5, 0.7, 0.6, 8); chair(2.8, 2.4, Math.PI);
      set(-3.7, 0.6, Math.PI / 2, () => shelves(2.0, 1.4, "books")); plant(-3.8, -2.7, 1.2); plant(3.8, -2.7, 1.3); plant(-3.8, 2.6, 1.1);
      return around(7, { W, D, H, sky: "", views: [["The editing desk", 0, 0, 1, 0.3], ["Photo order", -0.55, -0.6, 3.0, 0.05, 1.3], ["Choosing the cover", 2.8, 1.5, 2.8, -0.3, 0.8], ["Prints on the wall", 1.2, -3.0, 2.4, 0, 1.8]] });
    }
  });

  function windowAtSide(x, z, s) {
    set(x + s * 0.04, z, s * Math.PI / 2, () => { box(trim, 1.8, 1.6, 0.05, 0, 0.8, 0); curtains(0, 0.14, 1.65, 2.32); });
    panel(seaView(), 1.65, 1.46, x + s * 0.075, 1.6, z, s * Math.PI / 2, { lit: true });
  }

  /* ---------- the stage on the page ---------- */
  if (!document.getElementById("inx-css")) document.head.append(Object.assign(document.createElement("style"), { id: "inx-css", textContent: CSS }));
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const button = (cls, text, fn, label) => { const b = el("button", cls, text); b.type = "button"; if (label) b.setAttribute("aria-label", label); b.addEventListener("click", fn); return b; };

  const stage = el("div", "inx");
  stage.setAttribute("role", "dialog");
  stage.setAttribute("aria-modal", "true");
  stage.setAttribute("aria-label", work ? "Inside " + name : "Inside " + name + ", an invented property");
  const title = work ? "All services" : "Hotel overview";
  const top = el("div", "inx-top"), where = el("div", "inx-where"), place = el("small", "", name), here = el("strong");
  where.setAttribute("aria-live", "polite");
  where.append(place, here);
  const back = button("inx-btn primary", work ? "← Back" : "← Back to Island", () => onClose.request());
  const home = button("inx-btn", title, () => showSheet(sheet.hidden));
  top.append(back, home, where);
  const view = el("div", "inx-view");
  view.tabIndex = 0;
  view.setAttribute("aria-label", "3D view. Drag or use the arrow keys to look around, plus and minus to zoom.");
  const tools = el("div", "inx-tools");
  tools.append(
    button("", "⟲", () => turn(-0.35), "Turn left"), button("", "⟳", () => turn(0.35), "Turn right"),
    button("", "−", () => zoomBy(1 / 1.35), "Zoom out"), button("", "+", () => zoomBy(1.35), "Zoom in"));
  const eye = button("inx-eye", "", () => lookAt((viewIndex + 1) % info.views.length));
  const sheet = el("div", "inx-sheet");
  sheet.hidden = true;
  const cover = el("div", "inx-cover");
  cover.append(el("i"), el("small", "", "Stepping inside"), el("strong", "", name), el("small", "", category));
  view.append(eye, tools, sheet);
  const nav = el("div", "inx-nav"), list = el("div", "inx-list");
  nav.setAttribute("role", "navigation");
  nav.setAttribute("aria-label", "Places inside " + name);
  nav.append(list, el("p", "inx-note", (work ? "An illustration of how the work happens." : "An invented property with sample rooms.") + " Drag to look around · tap the floor to move closer."));
  stage.append(top, view, nav, cover);

  let group = "welcome";
  for (const s of spaces) {
    if (s.group !== group) { group = s.group; list.append(el("span", "inx-gap")); }
    s.button = button("inx-btn", s.label, () => go(s.id));
    list.append(s.button);
  }
  if (work) list.append(el("span", "inx-gap"), button("inx-btn", "See this service →", () => work.service(+spaceId.slice(1))));
  const inner = el("div");
  inner.append(el("h2", "", name), el("p", "", work ? "Pick a part of the work to step into it." : category + ". An invented property, made to show how a stay can be explored."));
  for (const [key, heading] of [["welcome", work ? "The work" : "Arrive"], ["rooms", "Rooms"], ["facilities", "Facilities"]]) {
    const items = spaces.filter(s => s.group === key);
    if (!items.length) continue;
    const cards = el("div", "inx-cards");
    for (const s of items) {
      const b = button("", "", () => go(s.id));
      b.append(el("b", "", s.label), el("span", "", s.about));
      cards.append(b);
    }
    inner.append(el("h3", "", heading), cards);
  }
  sheet.append(inner);
  const showSheet = on => {
    sheet.hidden = !on;
    home.setAttribute("aria-expanded", on);
    home.textContent = on ? "Close overview" : title;
    if (on) sheet.querySelector("button").focus({ preventScroll: true });
  };

  /* ---------- scene and camera ---------- */
  const scene = new T.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.34;
  const hemi = new T.HemisphereLight(0xfff3df, 0x8f7a54, 1.0);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffe4b8, 1.9);
  sun.position.set(-5, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 2, far: 40 });
  scene.add(sun);
  /* the same three lamps in every space, so shaders never need rebuilding */
  const lights = [0, 1, 2].map(() => { const p = new T.PointLight(0xffbf74, 3, 7, 1.8); scene.add(p); return p; });
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 120);

  let info = null, spaceId = "", portrait = false, viewIndex = 0, spots = [], closed = false, base = 8, moved = true;
  const goal = { az: 0.3, el: 0.62, zoom: 1, t: new T.Vector3() }, now_ = { az: 0.3, el: 0.62, zoom: 1, t: new T.Vector3() };
  const clamp = T.MathUtils.clamp;

  const fit = () => {
    if (!info) return;
    const w = view.clientWidth || 1, h = view.clientHeight || 1;
    renderer.setSize(w, h, false);
    /* tall phone screens look from higher and squarer, so the whole space fits without cropping */
    portrait = w / h < 0.9;
    const az = portrait ? 0.08 : 0.3, el_ = portrait ? 0.9 : 0.62;
    const dir = new T.Vector3(Math.sin(az) * Math.cos(el_), Math.sin(el_), Math.cos(az) * Math.cos(el_));
    const right = new T.Vector3(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right);
    let mx = 0, my = 0;
    for (const x of [-info.W / 2, info.W / 2]) for (const y of [-0.3, info.H]) for (const z of [-info.D / 2, info.D / 2]) {
      const v = new T.Vector3(x, y - info.H * 0.36, z);
      mx = Math.max(mx, Math.abs(v.dot(right))); my = Math.max(my, Math.abs(v.dot(up)));
    }
    base = Math.max(mx * 1.02, my * 1.08 * w / h);
    Object.assign(camera, { left: -base, right: base, top: base * h / w, bottom: -base * h / w });
    camera.updateProjectionMatrix();
  };

  const bound = () => {
    goal.el = clamp(goal.el, 0.3, 1.2);
    goal.zoom = clamp(goal.zoom, 0.8, 4.5);
    goal.t.x = clamp(goal.t.x, -info.W / 2, info.W / 2);
    goal.t.z = clamp(goal.t.z, -info.D / 2 + (info.cz || 0), info.D / 2 + (info.cz || 0));
    goal.t.y = clamp(goal.t.y, 0, info.H);
  };
  const turn = d => { goal.az += d; bound(); };
  const zoomBy = f => { goal.zoom *= f; bound(); };
  const lookAt = i => {
    viewIndex = i;
    const [label, x, z, zoom, az, y] = info.views[i];
    /* take the short way round to the new viewpoint */
    const turnTo = !i && portrait ? 0.08 : az, round = Math.PI * 2;
    Object.assign(goal, { az: turnTo + Math.round((now_.az - turnTo) / round) * round, el: i ? 0.55 : portrait ? 0.9 : 0.64, zoom: i && portrait ? zoom * 1.15 : zoom });
    goal.t.set(x, i ? y : info.H * 0.36, i ? z : info.cz || 0);
    eye.textContent = `View ${i + 1} of ${info.views.length}: ${label} ›`;
  };

  const clear = () => {
    if (!room) return;
    scene.remove(room.group);
    room.group.traverse(o => {
      if (!o.isMesh || o.userData.shared) return;
      o.geometry.dispose();
      if (o.userData.own) o.material.dispose();
    });
    spots.forEach(s => s.button.remove());
    spots = [];
    room = null;
  };

  const build = id => {
    clear();
    /* textures and materials belong to one space at a time */
    textures.splice(0).forEach(t => { if (t !== ripple) t.dispose(); });
    textures.push(ripple);
    seed = 5 + id.length * 97;
    room = { group: new T.Group(), left: new T.Group(), right: new T.Group(), back: new T.Group() };
    room.group.add(room.left, room.right, room.back);
    backZ = -1e9;
    buckets = { main: kit.bucket(), left: kit.bucket(), right: kit.bucket(), back: kit.bucket() };
    current = "main";
    matrix = new T.Matrix4();
    info = SPACES[id]();
    kit.flush(buckets.main, room.group);
    kit.flush(buckets.left, room.left);
    kit.flush(buckets.right, room.right);
    kit.flush(buckets.back, room.back);
    scene.add(room.group);
    const dusk = info.sky === "dusk";
    sun.intensity = dusk ? 1.0 : 1.9;
    glowM.emissiveIntensity = dusk ? 1.8 : 1.1;
    lights.forEach((p, i) => {
      p.position.set((i - 1) * info.W * 0.3, 2.3, i === 1 ? -info.D * 0.25 : info.D * 0.1);
      p.intensity = info.sky === "sky" ? 0 : dusk ? 5 : 3.2;
    });
    view.className = "inx-view " + info.sky;
    if (hourNow) {
      /* the same sky, sun and lamps as outside */
      const h = hourNow, outdoors = info.sky !== "", evening = h.lamps;
      view.style.background = `linear-gradient(${css(h.top)}, ${css(h.low)} 70%)`;
      scene.environmentIntensity = Math.max(0.16, h.env);
      sun.color.copy(h.sun);
      sun.intensity = 0.25 + h.sunPower * (outdoors ? 0.85 : 0.62);
      hemi.color.set(0xfff3df).lerp(h.above, outdoors ? 0.85 : 0.5);
      hemi.intensity = 1.0 - evening * (outdoors ? 0.2 : 0.35);
      glowM.emissiveIntensity = 0.5 + evening * 1.4;
      lights.forEach(p => { p.intensity = outdoors ? evening * 5 : 1.6 + evening * 2.6; });
    }
    spots = info.spots.map(([label, x, y, z, target]) => {
      const b = button("inx-spot", label, () => go(target));
      view.insertBefore(b, eye);
      return { button: b, at: new T.Vector3(x, y, z) };
    });
    fit();
    renderer.shadowMap.needsUpdate = true;
  };

  let swapping = 0;
  const arrive = id => {
    spaceId = id;
    build(id);
    const s = spaces.find(x => x.id === id);
    here.textContent = s.label;
    spaces.forEach(x => x.button.setAttribute("aria-current", x === s));
    list.scrollTo({ left: s.button.offsetLeft - list.clientWidth / 2 + s.button.offsetWidth / 2, behavior: calm ? "auto" : "smooth" });
    lookAt(0);
    /* start a step back and glide in */
    Object.assign(now_, { az: calm ? goal.az : goal.az - 0.28, el: calm ? goal.el : goal.el + 0.12, zoom: calm ? goal.zoom : 0.78 });
    now_.t.copy(goal.t);
  };
  const go = id => {
    showSheet(false);
    if (id === spaceId) { lookAt(0); return; }
    clearTimeout(swapping);
    view.classList.add("swap");
    swapping = setTimeout(() => {
      if (closed) return;
      arrive(id);
      place_();
      requestAnimationFrame(() => view.classList.remove("swap"));
      view.focus({ preventScroll: true });
    }, calm ? 40 : 90);
  };

  /* ---------- looking around: mouse, touch and keys ---------- */
  const fingers = new Map();
  let travelled = 0, pinch = 0;
  const canvas = renderer.domElement;
  const panBy = (dx, dy) => {
    const k = 2 * base / (view.clientWidth * now_.zoom);
    const right = new T.Vector3(Math.cos(now_.az), 0, -Math.sin(now_.az)), ahead = new T.Vector3(Math.sin(now_.az), 0, Math.cos(now_.az));
    goal.t.addScaledVector(right, -dx * k).addScaledVector(ahead, -dy * k / Math.max(0.45, Math.sin(now_.el)));
    bound();
  };
  view.addEventListener("pointerdown", e => {
    if (e.target !== canvas) return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button > 0 || e.shiftKey });
    if (fingers.size === 1) travelled = 0;
    pinch = 0;
  });
  view.addEventListener("pointermove", e => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    f.x = e.clientX; f.y = e.clientY;
    travelled += Math.abs(dx) + Math.abs(dy);
    if (fingers.size === 1) {
      if (f.pan) panBy(dx, dy);
      else { goal.az -= dx * 0.006; goal.el += dy * 0.004; bound(); }
    } else {
      const [a, b] = [...fingers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoomBy(d / pinch);
      pinch = d;
      panBy(dx / 2, dy / 2);
      travelled += 20;
    }
  });
  const ray = new T.Raycaster(), ndc = new T.Vector2(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
  const lift = e => {
    if (!fingers.delete(e.pointerId)) return;
    pinch = 0;
    if (e.type === "pointerup" && travelled < 8 && !fingers.size) {
      /* a tap moves the visitor to that spot on the floor */
      const r = canvas.getBoundingClientRect();
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(ground, hit) && Math.abs(hit.x) <= info.W / 2 && Math.abs(hit.z - (info.cz || 0)) <= info.D / 2) {
        goal.t.set(hit.x, 0.7, hit.z);
        goal.zoom = Math.max(goal.zoom, 1.9);
        bound();
      }
    }
  };
  view.addEventListener("pointerup", lift);
  view.addEventListener("pointercancel", lift);
  view.addEventListener("contextmenu", e => e.preventDefault());
  view.addEventListener("wheel", e => {
    if (!sheet.hidden) return;
    e.preventDefault();
    zoomBy(Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });
  const keys = e => {
    if (e.key === "Escape") { e.preventDefault(); sheet.hidden ? onClose.request() : showSheet(false); return; }
    if (!sheet.hidden || e.metaKey || e.ctrlKey) return;
    const act = { ArrowLeft: () => turn(-0.18), ArrowRight: () => turn(0.18), ArrowUp: () => { goal.el += 0.1; bound(); }, ArrowDown: () => { goal.el -= 0.1; bound(); }, "+": () => zoomBy(1.2), "=": () => zoomBy(1.2), "-": () => zoomBy(1 / 1.2) }[e.key];
    if (act) { e.preventDefault(); act(); }
    else if (/^[1-9]$/.test(e.key) && info.views[e.key - 1]) lookAt(e.key - 1);
  };

  /* ---------- drawing ---------- */
  let previous = 0, clock = 0;
  const v = new T.Vector3();
  const place_ = () => {
    camera.position.set(Math.sin(now_.az) * Math.cos(now_.el), Math.sin(now_.el), Math.cos(now_.az) * Math.cos(now_.el)).multiplyScalar(40).add(now_.t);
    camera.lookAt(now_.t);
    camera.zoom = now_.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  const step = time => {
    if (closed || !room) return;
    const dt = Math.max(0, Math.min(0.05, (time - (previous || time)) / 1000));
    previous = time;
    if (!calm) clock += dt;
    const k = calm ? 1 : 1 - Math.exp(-dt * 4.5);
    now_.az += (goal.az - now_.az) * k;
    now_.el += (goal.el - now_.el) * k;
    now_.zoom += (goal.zoom - now_.zoom) * k;
    now_.t.lerp(goal.t, k);
    place_();
    /* whichever walls stand between the visitor and the room step aside */
    room.left.visible = Math.sin(now_.az) > -0.09;
    room.right.visible = Math.sin(now_.az) < 0.09;
    room.back.visible = Math.cos(now_.az) > -0.09;
    ripple.offset.set(clock * 0.025, -clock * 0.05);
    if (info.tick) info.tick(clock);
    renderer.render(scene, camera);
    const w = view.clientWidth, h = view.clientHeight;
    for (const s of spots) {
      v.copy(s.at).project(camera);
      const bw = s.button.offsetWidth, bh = s.button.offsetHeight;
      /* markers stay on screen, so there is always a way onward */
      const x = clamp((v.x + 1) / 2 * w - bw / 2, 8, w - bw - 8), y = clamp((1 - v.y) / 2 * h - bh / 2, 8, h - bh - (w < 620 ? 118 : 62));
      s.button.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  };

  /* ---------- in and out ---------- */
  const others = [...document.body.children].filter(n => !n.inert);
  const watcher = new ResizeObserver(() => { fit(); });
  const mount = () => {
    document.body.append(stage);
    view.prepend(canvas);
    others.forEach(n => { n.inert = true; });
    document.documentElement.style.overflow = "hidden";
    document.addEventListener("keydown", keys);
    requestAnimationFrame(() => stage.classList.add("on"));
    setTimeout(() => stage.classList.add("on"), 60);
  };
  const reveal = () => {
    if (closed) return;
    arrive(work ? "w" + index : "welcome");
    place_();
    watcher.observe(view);
    cover.classList.add("off");
    back.focus({ preventScroll: true });
  };
  mount();
  setTimeout(reveal, 20);

  const close = () => {
    closed = true;
    clearTimeout(swapping);
    watcher.disconnect();
    document.removeEventListener("keydown", keys);
    others.forEach(n => { n.inert = false; });
    document.documentElement.style.overflow = "";
    clear();
    textures.splice(0).forEach(t => t.dispose());
    mats.forEach(m => m.dispose());
    mats.clear();
    sun.dispose();
    lights.forEach(p => p.dispose());
    if (own) own.dispose();
    stage.classList.remove("on");
    stage.style.pointerEvents = "none";
    setTimeout(() => stage.remove(), 160);
  };

  return {
    step, close, go,
    cover: () => { cover.classList.remove("off"); },
    /* test helpers */
    spaces: spaces.map(s => s.id), lookAt, camera, scene,
    get info() { return info; }, get space() { return spaceId; }
  };
}
