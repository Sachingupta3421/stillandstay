/* The page's own day: one clock for the whole site.
   The time slider, "Play the whole day" and the island all read and set the hour here,
   and every colour on the page follows it through CSS custom properties.
   Hours run from 5.5 (05:30) to 29.5 (05:30 next morning), as in daylight.js. */
(() => {
  "use strict";
  const doc = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- the seven palettes (plus the dawn they wrap through) ----------
     bg page · band alternating sections · card raised surfaces · field form inputs
     ink headings/body · grey secondary text · hair rules · brass accent text
     navy buttons/links · onNavy text on buttons · sky1/sky2 top-of-page wash
     glow sun or moon light, ga its strength, gx/gy where it sits (%)
     cloud tint, ca cloud strength · sa star strength · shade image shadow strength · rain tint */
  const P = {
    dawn:      { bg:"#FBF7F3", band:"#F4ECE6", card:"#FFFFFF", field:"#FFFFFF", ink:"#1B1A22", grey:"#4F4C58", hair:"#E6DCD5", brass:"#86643F", navy:"#2A2F4F", onNavy:"#FFFFFF", sky1:"#E9D6DA", sky2:"#FBF7F3", glow:"#FFC9A8", ga:.32, gx:8,  gy:30, cloud:"#FFFFFF", ca:.55, sa:.12, shade:.16, rain:"#9AA6BE" },
    morning:   { bg:"#FCFBF7", band:"#F3F2EC", card:"#FFFFFF", field:"#FFFFFF", ink:"#141820", grey:"#4B505C", hair:"#E3E1D9", brass:"#836A41", navy:"#1E2B47", onNavy:"#FFFFFF", sky1:"#DCE9F3", sky2:"#FCFBF7", glow:"#FFF1D2", ga:.38, gx:18, gy:6,  cloud:"#FFFFFF", ca:.7,  sa:0,   shade:.14, rain:"#8E9BB4" },
    afternoon: { bg:"#FFFFFF", band:"#F6F4F0", card:"#FFFFFF", field:"#FFFFFF", ink:"#141820", grey:"#4F5461", hair:"#E4E1DA", brass:"#836A41", navy:"#1E2B47", onNavy:"#FFFFFF", sky1:"#E4EFF8", sky2:"#FFFFFF", glow:"#FFF6E0", ga:.3,  gx:50, gy:-6, cloud:"#FFFFFF", ca:.6,  sa:0,   shade:.14, rain:"#8E9BB4" },
    golden:    { bg:"#FCF6EC", band:"#F5EADA", card:"#FFFCF6", field:"#FFFDF8", ink:"#1E1811", grey:"#56493A", hair:"#E9DCC6", brass:"#80592B", navy:"#2B2538", onNavy:"#FFF8EC", sky1:"#F8E3C2", sky2:"#FCF6EC", glow:"#FFC771", ga:.42, gx:84, gy:12, cloud:"#FFF1DC", ca:.6,  sa:0,   shade:.18, rain:"#A7957D" },
    sunset:    { bg:"#F8EAE2", band:"#F0DCD2", card:"#FDF4EF", field:"#FFF8F4", ink:"#241519", grey:"#5B4146", hair:"#E6CDC2", brass:"#844F33", navy:"#352040", onNavy:"#FFF4EE", sky1:"#F2C4B4", sky2:"#F8EAE2", glow:"#FF946A", ga:.44, gx:92, gy:30, cloud:"#FFD9CB", ca:.5,  sa:.05, shade:.2,  rain:"#A98A92" },
    blue:      { bg:"#1E2944", band:"#24304D", card:"#26324F", field:"#28344F", ink:"#EEF0F6", grey:"#BAC2D5", hair:"#3A4764", brass:"#DDBE8E", navy:"#E8D6B4", onNavy:"#1E2944", sky1:"#34407A", sky2:"#1E2944", glow:"#8C9FE0", ga:.3,  gx:90, gy:22, cloud:"#9AA7CF", ca:.22, sa:.28, shade:.42, rain:"#8EA0C8" },
    night:     { bg:"#121A2E", band:"#172038", card:"#1A2440", field:"#1C2642", ink:"#EDE9E0", grey:"#B0B5C4", hair:"#2C3651", brass:"#D7B786", navy:"#E5D4B1", onNavy:"#121A2E", sky1:"#1B2752", sky2:"#121A2E", glow:"#BFD2FF", ga:.2,  gx:80, gy:10, cloud:"#7E8BB0", ca:.14, sa:.62,  shade:.5,  rain:"#7F90B8" },
    late:      { bg:"#0B1020", band:"#10162A", card:"#121A30", field:"#141C33", ink:"#E6E3DB", grey:"#A6ABB9", hair:"#232B42", brass:"#CDAD7C", navy:"#DECDA8", onNavy:"#0B1020", sky1:"#121A3D", sky2:"#0B1020", glow:"#AABCF0", ga:.14, gx:70, gy:6,  cloud:"#69759A", ca:.1,  sa:.72, shade:.55, rain:"#6D7DA3" }
  };
  /* where each palette sits in the day; golden hour and sunset get the most room, as on the slider */
  const KEYS = [[5.5, P.dawn], [8.5, P.morning], [13.5, P.afternoon], [17.3, P.golden], [18.9, P.sunset], [19.95, P.blue], [21.5, P.night], [24.5, P.late], [28.6, P.late], [29.5, P.dawn]];

  /* ---------- the same hour helpers as daylight.js (keep STOPS in step with it) ---------- */
  const wrap = h => ((h - 5.5) % 24 + 24) % 24 + 5.5;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const STOPS = [[0, 5.5], [0.24, 10], [0.46, 15], [0.58, 17.8], [0.68, 19.2], [0.8, 21], [1, 24]];
  const along = (v, from, to) => {
    let i = 0;
    while (i < STOPS.length - 2 && v > STOPS[i + 1][from]) i++;
    const a = STOPS[i], b = STOPS[i + 1];
    return a[to] + (b[to] - a[to]) * clamp((v - a[from]) / (b[from] - a[from]), 0, 1);
  };
  const hourAt = u => along(u, 0, 1);
  const placeOf = h => along(Math.min(24, wrap(h)), 1, 0);
  const clockText = h => { const m = Math.round(wrap(h) * 60 / 5) * 5 % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  const phaseName = hour => {
    const h = wrap(hour);
    return h < 6.2 ? "Early morning" : h < 7.4 ? "Sunrise" : h < 11.9 ? "Morning" : h < 16.8 ? "Afternoon" : h < 18.4 ? "Golden hour"
      : h < 19.6 ? "Sunset" : h < 20.4 ? "Blue hour" : h < 22.5 ? "Night" : h < 29 ? "Late night" : "Early morning";
  };

  /* ---------- colour arithmetic ---------- */
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const hex = c => "#" + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /* nudge a text colour toward black or white until it reads on every surface it sits on */
  const legible = (fg, surfaces, min) => {
    const worst = c => Math.min(...surfaces.map(s => contrast(c, s)));
    if (worst(fg) >= min) return fg;
    const toward = worst([0, 0, 0]) > worst([255, 255, 255]) ? [0, 0, 0] : [255, 255, 255];
    let best = toward;
    for (let u = 0.05; u <= 1.0001; u += 0.05) { const c = mix(fg, toward, u); if (worst(c) >= min) { best = c; break; } }
    return best;
  };
  const smooth = u => u * u * (3 - 2 * u);
  const KEYRGB = KEYS.map(([h, p]) => [h, Object.fromEntries(Object.entries(p).map(([k, v]) => [k, typeof v === "string" ? rgb(v) : v]))]);

  /* every colour for an hour, with text checked against WCAG: 7:1 body text, 4.5:1 secondary and accent text */
  const paletteAt = hour => {
    const h = wrap(hour);
    let i = 0;
    while (i < KEYRGB.length - 2 && h > KEYRGB[i + 1][0]) i++;
    const [ha, a] = KEYRGB[i], [hb, b] = KEYRGB[i + 1], u = smooth(clamp((h - ha) / (hb - ha), 0, 1));
    const p = {};
    for (const k in a) p[k] = Array.isArray(a[k]) ? mix(a[k], b[k], u) : a[k] + (b[k] - a[k]) * u;
    /* while the page passes between light and dark, the sky layers fade back so the text always has a clear choice */
    const settle = clamp(Math.abs(lum(p.bg) - 0.18) / 0.12, 0, 1);
    p.ga *= settle; p.ca *= settle; p.skyA = 0.55 * settle;
    /* text can sit on the plain page, a band, a card, or where the sky wash, sun glow or a cloud lies over the page */
    const surfaces = [p.bg, p.band, p.card, mix(p.bg, p.sky1, p.skyA), mix(p.bg, p.glow, p.ga), mix(p.bg, p.cloud, p.ca * 0.55)];
    p.ink = legible(p.ink, surfaces, 7);
    p.fieldInk = legible(p.ink, [p.field], 7);
    p.grey = legible(p.grey, surfaces, 4.5);
    p.brass = legible(p.brass, surfaces, 4.5);
    p.navy = legible(p.navy, [p.bg, p.band], 4.5);
    p.onNavy = legible(p.onNavy, [p.navy], 4.5);
    p.dark = lum(p.bg) < 0.18;
    return p;
  };

  /* ---------- writing the palette to the page ---------- */
  let lastKey = "";
  const meta = document.querySelector('meta[name="theme-color"]');
  const apply = hour => {
    const key = wrap(hour).toFixed(3);
    if (key === lastKey) return;
    lastKey = key;
    const p = paletteAt(hour), s = doc.style;
    const set = (name, c) => s.setProperty(name, hex(c));
    set("--white", p.bg); set("--linen", p.band); set("--card", p.card); set("--field", p.field);
    set("--ink", p.ink); set("--field-ink", p.fieldInk); set("--grey", p.grey); set("--hair", p.hair); set("--brass", p.brass);
    set("--navy", p.navy); set("--on-navy", p.onNavy);
    set("--sky-1", p.sky1); set("--sky-2", p.sky2); set("--glow", p.glow); set("--cloud", p.cloud); set("--rain", p.rain);
    s.setProperty("--glow-a", p.ga.toFixed(3));
    s.setProperty("--glow-x", p.gx.toFixed(1) + "%");
    s.setProperty("--glow-y", p.gy.toFixed(1) + "%");
    s.setProperty("--cloud-a", p.ca.toFixed(3));
    s.setProperty("--sky-a", p.skyA.toFixed(3));
    s.setProperty("--star-a", p.sa.toFixed(3));
    s.setProperty("--shade", "rgba(6,9,20," + p.shade.toFixed(3) + ")");
    s.setProperty("color-scheme", p.dark ? "dark" : "light");
    doc.classList.toggle("is-dark", p.dark);
    if (meta) meta.content = hex(p.bg);
  };

  /* ---------- the clock ---------- */
  const store = (() => { try { return sessionStorage; } catch (e) { return null; } })();
  const saved = store && parseFloat(store.getItem("ss-hour"));
  const GOLDEN = 17.4; /* the page opens in golden hour */
  let hour = saved >= 5.5 && saved <= 29.5 ? saved : GOLDEN, goal = hour, follow = 5, auto = false, raf = 0, prev = 0;
  const listeners = new Set();
  const tell = () => listeners.forEach(f => f(state()));
  const state = () => ({ hour, clock: clockText(hour), phase: phaseName(hour), place: placeOf(hour), auto });

  const tick = now => {
    raf = 0;
    const dt = Math.min(0.05, prev ? (now - prev) / 1000 : 0);
    prev = now;
    if (auto) {
      /* the same pace as the island: about a minute and a half for the day, the small hours pass quickly */
      goal += dt * (goal < 24 ? 18.5 / 95 : 5.5 / 8);
      if (goal >= 29.5) { goal -= 24; hour -= 24; }
      follow = 4;
    }
    hour += (goal - hour) * (1 - Math.exp(-dt * follow));
    if (Math.abs(goal - hour) < 0.002) hour = goal;
    apply(hour);
    tell();
    if (auto || hour !== goal) raf = requestAnimationFrame(tick);
    else { prev = 0; if (store) store.setItem("ss-hour", String(hour)); }
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

  const api = {
    get hour() { return hour; },
    get auto() { return auto; },
    wrap, hourAt, placeOf, clockText, phaseName,
    setHour(h, speed = 5) { auto = false; goal = h; follow = calm ? 60 : speed; wake(); },
    setPlace(u) { api.setHour(hourAt(clamp(u, 0, 1))); },
    jump(h) { auto = false; hour = goal = h; apply(hour); tell(); },
    toggleAuto() { auto = !auto; goal = hour = wrap(hour); prev = 0; wake(); tell(); return auto; },
    onChange(f) { listeners.add(f); f(state()); return () => listeners.delete(f); }
  };
  window.SSAtmos = api;
  apply(hour);

  /* ---------- the controls: the island's time bar is the only one, and it docks when scrolled past ---------- */
  const ready = () => {
    const bar = document.querySelector("#world .timebar");
    if (!bar) return;
    const range = bar.querySelector(".time-range"), clock = bar.querySelector(".time-clock"), phase = bar.querySelector(".time-phase"), play = bar.querySelector(".t-auto");
    const pill = bar.querySelector(".time-pill"), pillText = pill && pill.querySelector(".time-pill-text");
    const rainBtn = bar.querySelector(".t-rain");
    let dragging = false;
    range.addEventListener("pointerdown", () => { dragging = true; });
    addEventListener("pointerup", () => { dragging = false; });
    range.addEventListener("input", () => api.setPlace(range.value / 1000));
    if (play) play.addEventListener("click", () => api.toggleAuto());
    api.onChange(d => {
      clock.textContent = d.clock;
      phase.textContent = d.phase;
      if (pillText) pillText.textContent = d.clock + " · " + d.phase;
      if (!dragging || d.auto) range.value = Math.round(d.place * 1000);
      range.setAttribute("aria-valuetext", d.clock + ", " + d.phase);
      if (play) play.setAttribute("aria-pressed", d.auto);
    });

    /* light rain: off unless asked for; remembered for the visit */
    if (rainBtn) {
      const setRain = on => { doc.classList.toggle("rain-on", on); rainBtn.setAttribute("aria-pressed", on); if (store) store.setItem("ss-rain", on ? "1" : ""); };
      setRain(!!(store && store.getItem("ss-rain")));
      rainBtn.addEventListener("click", () => setRain(!doc.classList.contains("rain-on")));
    }

    /* docking: once the bar has scrolled off the top, the same bar waits in the corner as a small clock;
       tap the clock to open the slider */
    const slot = bar.parentElement;
    if (!pill || !slot) return;
    const setOpen = open => { bar.classList.toggle("open", open); pill.setAttribute("aria-expanded", open); };
    pill.addEventListener("click", () => setOpen(!bar.classList.contains("open")));
    document.addEventListener("pointerdown", e => { if (bar.classList.contains("docked") && !bar.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && bar.classList.contains("open")) { setOpen(false); pill.focus(); } });
    let queued = false;
    const check = () => {
      queued = false;
      const past = slot.offsetParent !== null && slot.getBoundingClientRect().bottom < 0;
      if (past === bar.classList.contains("docked")) return;
      if (past) slot.style.minHeight = slot.offsetHeight + "px";
      else { slot.style.minHeight = ""; setOpen(false); }
      bar.classList.toggle("docked", past);
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    check();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
