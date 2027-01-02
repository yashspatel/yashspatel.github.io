const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const arrow = '<svg aria-hidden="true"><use href="#arrow"/></svg>';
document.documentElement.classList.toggle("no-writing", !WRITING.length);
const byId = (id) => PROJECTS.find((p) => p.id === id);
const OUT = "cubic-bezier(.23,1,.32,1)", OVER = "cubic-bezier(.34,1.4,.64,1)";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const press = (b, group) => $$("button", group).forEach((x) => x.setAttribute("aria-pressed", x === b));
// Animates from a start state to the element's normal look, so content is never left hidden.
const enter = (el, from, duration = 700, delay = 0, easing = OUT) => { if (!still.matches) el.animate([from, {}], { duration, delay, easing, fill: "backwards" }); };
const onScreen = (el, fn, opts) => new IntersectionObserver((es) => fn(es.at(-1).isIntersecting), opts).observe(el);
const once = (el, fn, opts = { threshold: 0.3 }) => { const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); fn(); } }, opts); o.observe(el); };
// Calls fn(true/false) as the mouse enters and leaves. Without a mouse, a card is live while it sits in the middle of the screen.
function liveCard(card, fn) {
  if (matchMedia("(hover: hover)").matches) { card.addEventListener("pointerenter", () => fn(true)); card.addEventListener("pointerleave", () => fn(false)); }
  else onScreen(card, fn, { rootMargin: "-22% 0px -22% 0px", threshold: 0.35 });
}
// Runs a frame loop only while the element is on screen.
function whileVisible(el, frame) {
  if (still.matches) return frame(0, 0);
  let id = 0, last = 0; const step = (now) => { frame(now, Math.min(40, now - last)); last = now; id = requestAnimationFrame(step); };
  onScreen(el, (on) => { cancelAnimationFrame(id); if (on) { last = performance.now(); id = requestAnimationFrame(step); } });
}

/* ---------- sound: a small built-in player, ready as soon as the page opens ----------
   The six recipes are adapted from Cuelume 0.2.10, MIT License, Copyright (c) 2026 Daniel Belyi. https://www.npmjs.com/package/cuelume
   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files, to deal in the
   software without restriction, subject to including this notice. The software is provided "as is", without warranty of any kind. */
// tone: [level, frequency, glide to, glide time, attack, decay, peak]; noise adds [filter, width]. Level 1 plays only on clicks, not on soft hovers.
const SOUNDS = {
  tap: [0.39, 0.012, [[1, 4500, 0, 0, 0.001, 0.00242, 0.03, "bandpass", 1.2], [0, 1174.66, 0, 0, 0.001, 0.18, 0.0135], [0, 1180, 0, 0, 0.001, 0.164, 0.008], [0, 3242, 0, 0, 0.001, 0.0827, 0.0055], [1, 480, 300, 0.018, 0.001, 0.0261, 0.02]]],
  type: [0.375, 0.07, [[0, 3900, 0, 0, 0.001, 0.00517, 0.08, "bandpass", 0.8], [1, 1550, 0, 0, 0.001, 0.0144, 0.22, "bandpass", 3.5], [0, 310, 0, 0, 0.002, 0.0254, 0.35, "bandpass", 2.5]]],
  select: [0.306, 0, [[1, 2800, 0, 0, 0.001, 0.00749, 0.16, "bandpass", 2.2], [0, 664, 415, 0.018, 0.001, 0.0194, 0.03]]],
  toggle: [0.24, 0, [[0, 1830, 0, 0, 0.001, 0.0156, 0.12, "bandpass", 1.6], [0, 528, 330, 0.018, 0.001, 0.0339, 0.045], [1, 3150, 0, 0, 0.001, 0.0124, 0.08, "bandpass", 1.6]]],
  open: [0.335, 0, [[0, 600, 1500, 0.1, 0.05, 0.0558, 0.168, "bandpass", 1.4], [0, 659.25, 0, 0, 0.05, 0.165, 0.015], [1, 1318.51, 0, 0, 0.05, 0.0883, 0.005]]],
  close: [0.258, 0, [[0, 1400, 540, 0.07, 0.02, 0.054, 0.216, "bandpass", 1.4], [0, 261.63, 0, 0, 0.003, 0.104, 0.02], [1, 350, 0, 0, 0.001, 0.0273, 0.2, "bandpass", 2]]]
};
let soundOn = true, audio = null, master = null, hiss = null;
try { soundOn = localStorage.getItem("p2-sound") !== "off"; } catch {}
function wake() { // some browsers allow sound at once; the others need one click or key press first, a rule no website can skip
  if (!soundOn) return;
  if (!audio) {
    const A = window.AudioContext ?? window.webkitAudioContext; if (!A) return;
    audio = new A({ latencyHint: "interactive" }); master = audio.createGain(); master.gain.value = 5.8;
    const guard = audio.createDynamicsCompressor(); guard.threshold.value = -6; master.connect(guard).connect(audio.destination);
    hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    audio.onstatechange = () => { if (audio.state === "running") $("#sound-tip").hidden = true; };
  }
  if (audio.state !== "running") audio.resume().catch(() => {});
}
function cue(name, { emphasis = "normal", volume = 1 } = {}) {
  if (!soundOn || audio?.state !== "running") return;
  const [gain, vary, layers] = SOUNDS[name], soft = emphasis === "subtle", t = audio.currentTime + 0.003, bus = audio.createGain(), pitch = 1 + (Math.random() * 2 - 1) * vary; bus.gain.value = gain * volume; bus.connect(master);
  for (const [level, f, to, glide, attack, decay, peak, filter, q] of layers) {
    if (level && soft) continue;
    const long = decay * (soft ? 0.85 : 1), g = audio.createGain(), src = filter ? audio.createBufferSource() : audio.createOscillator(); let freq = src.frequency, out = src;
    if (filter) { src.buffer = hiss; src.loop = true; const b = audio.createBiquadFilter(); b.type = filter; b.Q.value = q; freq = b.frequency; out = src.connect(b); }
    freq.setValueAtTime(f * pitch, t); if (to) freq.exponentialRampToValueAtTime(to * pitch, t + glide);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak * (soft ? 0.8 : 1), t + attack); g.gain.setTargetAtTime(0, t + attack, long / 6.9);
    out.connect(g).connect(bus); if (filter) src.start(t, Math.random() * 0.8); else src.start(t); src.stop(t + attack + long + 0.05);
  }
  setTimeout(() => bus.disconnect(), 900);
}
const showSound = () => { $("#sound").setAttribute("aria-pressed", soundOn); $("#sound").textContent = soundOn ? "Sound on" : "Sound off"; };
const buzz = (ms = 8) => { if (soundOn && navigator.userActivation?.hasBeenActive && matchMedia("(pointer: coarse)").matches) navigator.vibrate?.(ms); }; // a tiny tap you can feel, on phones that support it
async function toggleSound() {
  soundOn = !soundOn; showSound(); $("#sound-tip").hidden = true; try { localStorage.setItem("p2-sound", soundOn ? "on" : "off"); } catch {}
  if (soundOn) { wake(); await audio?.resume(); cue("toggle"); }
}
showSound(); $("#sound").onclick = toggleSound; wake();
["pointerdown", "pointerup", "touchend", "keydown"].forEach((t) => addEventListener(t, wake, { capture: true, passive: true }));
document.addEventListener("visibilitychange", () => { if (document.hidden) audio?.suspend().catch(() => {}); else wake(); });
addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && soundOn && audio) setTimeout(() => { if (soundOn && audio.state !== "running") { $("#sound-tip").hidden = false; setTimeout(() => { $("#sound-tip").hidden = true; }, 6000); } }, 500); }, { once: true, passive: true });
{
  const target = (e) => e.target instanceof Element ? e.target.closest("a, button, .app") : null; let last = 0;
  document.addEventListener("pointerover", (e) => {
    const el = target(e); if (e.pointerType !== "mouse" || !el || el.id === "chip" || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return;
    const now = performance.now(); if (now - last < 60) return; last = now;
    cue(el.matches(".cta, .goo, [href='#contact']") ? "open" : "tap", { emphasis: "subtle", volume: 0.6 });
  });
  document.addEventListener("click", (e) => {
    const el = target(e); if (!el || el.id === "sound" || el.matches(".app")) return;
    buzz(); cue(el.matches("[data-close]") ? "close" : el.closest(".chips") ? "toggle" : el.matches("a") ? "select" : "tap");
  });
}

/* ---------- opening screen ---------- */
document.documentElement.classList.add("inked");
$("#chip-art").innerHTML = keyboardArt();
{
  const cells = $$(".cell"), hit = { x: -9, y: -9 }, chip = $("#chip");
  const strike = (k) => { const c = cells.find((x) => x.dataset.k.toLowerCase() === k.toLowerCase()); if (!c) return; c.classList.add("down"); setTimeout(() => c.classList.remove("down"), 150); };
  const lean = () => cells.forEach((c) => { const d = Math.hypot(c.dataset.x - hit.x, c.dataset.y - hit.y); c.style.translate = hit.x < 0 ? "" : `0 ${d < 0.01 ? 5 : Math.max(0, 2.4 - d).toFixed(1)}px`; c.classList.toggle("lit", d < 0.01); });
  chip.onpointermove = (e) => { const c = e.target.closest(".cell"); if (!c || (hit.x === +c.dataset.x && hit.y === +c.dataset.y)) return; cue("type", { emphasis: "subtle", volume: 0.5 }); if (e.pointerType !== "mouse") buzz(4); hit.x = +c.dataset.x; hit.y = +c.dataset.y; lean(); }; // a key sound for each new key
  chip.onpointerleave = chip.onpointercancel = () => { hit.x = -9; lean(); };
  chip.onpointerdown = (e) => { const c = e.target.closest(".cell"); if (c) { strike(c.dataset.k); if (e.pointerType !== "mouse") cue("type"); } };
  let inView = false; onScreen(chip, (v) => { inView = v; });
  const touch = matchMedia("(pointer: coarse)").matches, type = (k) => { strike(k); if (touch && inView && !$("dialog[open]")) cue("type", { volume: k === "Enter" ? 0.55 : 0.38 }); }; // on phones and tablets the typing can be heard
  addEventListener("keydown", (e) => { if (scrollY < innerHeight && !e.repeat) strike(e.key); }); // your own keyboard presses the same keys
  const LINES = ["Ask this site", "Try me", "What does Yash do?"]; let n = 0;
  if (!still.matches) (async () => { for (;;) { await wait(3600); while (document.hidden || scrollY > innerHeight) await wait(800); const el = $("#typed"); while (el.textContent.length) { type("Backspace"); el.textContent = el.textContent.slice(0, -1); await wait(46); } await wait(200); const next = LINES[++n % 3]; for (let i = 1; i <= next.length; i++) { type(next[i - 1]); el.textContent = next.slice(0, i); await wait(95); } type("Enter"); } })(); // the keyboard types the words beside it
}

/* ---------- menu bar ---------- */
const bar = $("#bar"), panel = $("#panel");
onScreen($(".hero"), (v) => $(".logo").classList.toggle("past", !v), { rootMargin: "-90px 0px 0px 0px" });
{
  const hr = new Date().getHours(), sun = hr >= 6 && hr < 18;
  $("#greet").innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${sun ? '<circle cx="12" cy="12" r="5" fill="#ffb35c"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="#ffb35c" stroke-width="2" stroke-linecap="round"/>' : '<path d="M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z" fill="#ffc98a"/>'}</svg>Good ${hr < 5 ? "evening" : hr < 12 ? "morning" : hr < 18 ? "afternoon" : "evening"}`;
  if (!still.matches && innerWidth > 1023 && scrollY < 200) {
    bar.classList.add("hello"); bar.style.width = "200px";
    document.fonts.ready.then(() => wait(1700)).then(async () => {
      const full = $("nav", bar).offsetWidth; bar.classList.remove("hello"); bar.classList.add("arrive");
      $$("nav > *:not(i)", bar).forEach((x, i) => { x.style.animationDelay = `${180 + i * 45}ms`; });
      bar.style.width = ""; bar.animate([{ width: "200px" }, { width: `${full}px` }], { duration: 600, easing: OUT }); await wait(560); bar.classList.add("jelly"); movePill();
    });
  }
}
const MORE = [["Experience", "Where I learned it", "#experience", "#ffb35c", "#c2541c"], ["Explore", "Ask, or leave a note", "#explore", "#ff7fa6", "#a32857"], ["Ask this site", "Answers with a source", "ask", "#58c8e2", "#125a86"]];
panel.innerHTML = `<div class="m-links">${[["Home", "#top"], ["Work", "#work"], ["About", "#about"], ...(WRITING.length ? [["Writing", "#writing"]] : []), ["Contact", "#contact"]].map(([t, h]) => `<a class="item" href="${h}">${t}</a>`).join("")}</div>
  <div class="menu-two"><div>${MORE.map(([t, d, h, a, b], i) => `<${h === "ask" ? "button" : "a"} class="item" data-m="${i}" ${h === "ask" ? "data-ask" : `href="${h}"`} style="--a:${a};--b:${b}"><i></i><span>${t}<small>${d}</small></span></${h === "ask" ? "button" : "a"}>`).join("")}</div><div class="shot"></div></div>
  <button class="item srch" data-search><svg width="17" height="17" aria-hidden="true"><use href="#glass"/></svg>Search projects and sections<kbd>Ctrl K</kbd></button>`;
const showMore = (i) => { const m = MORE[i], s = $(".shot", panel); s.style.cssText = `--a:${m[3]};--b:${m[4]}`; s.textContent = m[0]; };
showMore(0);
panel.onpointerover = panel.onfocusin = (e) => { const i = e.target.closest("[data-m]"); if (i) showMore(i.dataset.m); };
function setPanel(open, focus) {
  if (open === !panel.hidden) return;
  [$("#more"), $("#tap")].forEach((b) => b.setAttribute("aria-expanded", open));
  const small = `inset(7px ${Math.max(0, (panel.offsetWidth - bar.offsetWidth) / 2)}px calc(100% - 57px) round 26px)`, big = "inset(0 0 0 0 round 24px)";
  if (open) { panel.hidden = false; const s = `inset(7px ${Math.max(0, (panel.offsetWidth - bar.offsetWidth) / 2)}px calc(100% - 57px) round 26px)`; if (!still.matches) { panel.animate([{ clipPath: s }, { clipPath: big }], { duration: 480, easing: "cubic-bezier(.32,.72,0,1)" }); $$(".item, .shot", panel).forEach((x, i) => enter(x, { opacity: 0, translate: "0 6px" }, 420, 90 + i * 30)); } if (focus) $$(".item", panel).find((x) => x.offsetParent)?.focus(); }
  else if (still.matches) panel.hidden = true; else panel.animate([{ clipPath: big }, { clipPath: small, opacity: 0 }], { duration: 260, easing: OUT }).onfinish = () => { panel.hidden = true; };
}
[$("#more"), $("#tap")].forEach((b) => { b.onclick = (e) => setPanel(panel.hidden, e.detail === 0); });
document.addEventListener("pointerdown", (e) => { if (!e.target.closest("#dock")) setPanel(false); });
panel.onclick = (e) => { const x = e.target.closest(".item"); if (!x) return; setPanel(false); if ("ask" in x.dataset) openAsk(); if ("search" in x.dataset) openMenu(); };
addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { setPanel(false); ($("#tap").offsetParent ? $("#tap") : $("#more")).focus(); } });

let here = "#top";
const NAMES = { "#top": "Yash Patel", "#work": "Work", "#about": "About", "#writing": "Writing", "#explore": "Explore", "#contact": "Contact" };
function movePill() {
  const a = $(`nav a[href="${here}"]:not(.cta)`, bar), pill = $(".pill"); $$("nav a, nav button", bar).forEach((x) => x.classList.toggle("here", x === a));
  pill.style.width = a ? `${a.offsetWidth}px` : "0"; if (a) pill.style.left = `${a.offsetLeft}px`;
  const t = scrollY < 120 ? "Tap to explore" : NAMES[here], s = $("#tap span"); if (s.textContent !== t) { s.textContent = t; enter(s, { opacity: 0, translate: "0 8px" }, 350); }
}
const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { here = e.target.dataset.nav; movePill(); } }), { rootMargin: "-45% 0px -54% 0px" });
$$("[data-nav]").forEach((s) => spy.observe(s)); movePill(); document.fonts?.ready.then(movePill); addEventListener("resize", movePill);

/* ---------- tiles ---------- */
{ // the ribbon rolls, the checks draw and the last bar fills while the card is hovered (or on screen, without a mouse)
  const draw = ribbon($("#ribbon")), card = $("#t-evals"); let x = 0, v = 0, goal = 0, id = 0, last = 0;
  const step = (now) => { const dt = Math.min(0.032, (now - last) / 1000); last = now; v += ((goal - x) * 70 - v * 11) * dt; x += v * dt; if (Math.abs(goal - x) < 0.002 && Math.abs(v) < 0.01) { x = goal; id = 0; } else id = requestAnimationFrame(step); draw(x); };
  const go = (on) => { card.classList.toggle("live", on); goal = on ? 1 : 0; if (still.matches) return draw(goal); if (!id) { last = performance.now(); id = requestAnimationFrame(step); } };
  draw(0); liveCard(card, go);
}
{
  const lanes = [0, 1, 2, 3].map((n) => TOOLS.filter((_, i) => i % 4 === n)), T = [50, 60, 80, 85];
  $("#rows").innerHTML = lanes.map((l, n) => { const one = l.map(([t, g, f]) => `<span data-g="${g}"><img src="logos/${f.replace("!", "")}.svg" alt="" width="17" height="17"${f[0] === "!" ? ' class="mono"' : ""}>${esc(t)}</span>`).join(""); return `<div class="row" style="--t:${T[n]}s">${one}<div style="display:flex" aria-hidden="true">${one + one}</div></div>`; }).join("");
  const f = $("#tool-filter"); f.innerHTML = ["All", "Agents", "Models", "Data", "Backend"].map((g, i) => `<button aria-pressed="${!i}">${g}</button>`).join("");
  f.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; press(b, f); $$(".row span").forEach((s) => s.classList.toggle("dim", b.textContent !== "All" && s.dataset.g !== b.textContent)); };
}
$("#stack").innerHTML = stackArt();
liveCard($("#t-stack"), (on) => $("#t-stack").classList.toggle("live", on));
{ // the sky: one day in the visitor's time. The thick part of the path is when Yash is at the desk.
  const mine = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC", sky = $("#sky"), input = $("#when"), sun = $("#sun"), local = (tz) => new Date(new Date().toLocaleString("en-US", { timeZone: tz }));
  const gap = Math.round((local(SITE.timezone) - local(mine)) / 60000), day = 1440, wrap = (m) => ((m % day) + day) % day;
  const say = (m) => { const t = wrap(m), h = Math.floor(t / 60); return `${h % 12 || 12}:${String(t % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
  const desk = (m) => { const t = wrap(m + gap) / 60; return t >= SITE.hours[0] && t < SITE.hours[1]; }, y = (m) => 82 - 60 * Math.abs(Math.sin(((m / 60 - 6) / 12) * Math.PI)), dot = (m) => `${((m / day) * 100).toFixed(2)} ${y(m).toFixed(2)}`;
  const line = (test) => { let d = "", on = false; for (let m = 0; m <= day; m += 10) { const t = test(Math.min(m, day - 1)); if (t) d += `${on ? "L" : "M"}${dot(m)}`; else if (on) d += `L${dot(m)}`; on = t; } return d; };
  $(".s-all", sky).setAttribute("d", line(() => true)); $(".s-mine", sky).setAttribute("d", line(desk));
  $(".stars", sky).innerHTML = Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37.7) % 100}%;top:${(i * 23.3) % 66}%"></i>`).join("");
  // sky colours through the day: [hour, top, bottom]
  const SKY = [[0, [10, 14, 34], [27, 34, 74]], [4.5, [18, 22, 54], [62, 50, 104]], [6.3, [58, 62, 122], [226, 132, 92]], [8.5, [44, 104, 170], [134, 180, 210]], [12, [32, 98, 176], [110, 168, 212]], [16, [46, 98, 164], [158, 168, 184]], [18.2, [66, 52, 112], [232, 112, 70]], [20, [24, 26, 64], [78, 52, 104]], [24, [10, 14, 34], [27, 34, 74]]];
  const paint = (m) => {
    const hr = m / 60, k = Math.max(1, SKY.findIndex((s) => s[0] >= hr)), [h0, a0, b0] = SKY[k - 1], [h1, a1, b1] = SKY[k], t = (hr - h0) / (h1 - h0), mix = (p, q) => `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join()})`;
    sky.style.background = `linear-gradient(${mix(a0, a1)}, ${mix(b0, b1)})`; sky.style.setProperty("--night", Math.max(0, Math.min(1, hr < 12 ? 6 - hr : hr - 18.5))); sun.className = hr >= 6 && hr < 18 ? "" : "moon"; sun.style.left = `${(m / day) * 100}%`; sun.style.top = `${y(m)}%`;
  };
  const show = (m) => {
    paint(m); const me = m + gap, h = m / 60, off = Math.floor(me / day), ok = desk(m); $("#t-you").textContent = say(m); $("#t-me").innerHTML = `${say(me)}${off ? `<small>${off > 0 ? "next day" : "day before"}</small>` : ""}`;
    $("#t-say").textContent = ok ? (h >= 8 && h < 20 ? "Good for both of us." : "I'm at my desk, if you're awake.") : "I'm usually away from my desk.";
    input.setAttribute("aria-valuetext", `${say(m)} for you, ${say(me)} in India`); $("#t-ask").textContent = `Ask for ${say(m)}`; $("#t-ask").classList.toggle("dim", !ok);
    $("#t-ask").href = `mailto:${SITE.email}?subject=${encodeURIComponent("Time to talk")}&body=${encodeURIComponent(`Hi Yash,\n\nCould we talk at ${say(m)} my time (${mine.replace(/_/g, " ")})? That is ${say(me)} in India.\n\nDay that suits me: \nWhat I'm working on: `)}`;
  };
  const slots = Array.from({ length: 48 }, (_, i) => i * 30), good = slots.filter((m) => desk(m) && m >= 540 && m < 1080), best = good.length ? good[Math.floor(good.length / 2)] : slots.find((m) => desk(m) && m >= 420 && m < 1320) ?? slots.find(desk) ?? 720, now = Math.floor((local(mine).getHours() * 60 + local(mine).getMinutes()) / 30) * 30;
  let touched = false; input.value = best / 30; show(best);
  input.oninput = () => { touched = true; show(input.value * 30); cue("select", { emphasis: "subtle", volume: 0.4 }); buzz(4); };
  if (!still.matches) once(sky, () => { const t0 = performance.now(), run = (t) => { if (touched) return; const p = Math.min(1, Math.max(0, t - t0) / 1700), e = 1 - (1 - p) ** 3; paint(now + (best - now) * e); if (p < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); }, { threshold: 0.6 }); // the sun travels from now to a good time
  const foot = () => { $("#clock").textContent = `${new Date().toLocaleTimeString("en-US", { timeZone: SITE.timezone, hour: "numeric", minute: "2-digit" })} IST, ${SITE.place}`; }; foot(); setInterval(foot, 10000);
}
$("#apps").innerHTML = DOCK.map(([name, file, colors, white]) => { const [a, b] = colors.split(","); return `<div class="app" style="--a:${a};--b:${b}" role="img" aria-label="${name}"><img src="logos/${file}.svg" alt="" draggable="false"${white ? ' class="white"' : ""}><span>${name}</span></div>`; }).join("");
{
  const box = $("#apps"), apps = $$(".app"), near = (x) => { let best = null, bd = 40; apps.forEach((a) => { const d = Math.abs(x - (box.getBoundingClientRect().left + a.offsetLeft + a.offsetWidth / 2)); a.style.transform = `scale(${1 + Math.max(0, 0.5 - d * 0.0095)})`; if (d < bd) { bd = d; best = a; } }); apps.forEach((a) => a.classList.toggle("near", a === best)); };
  let was = null; box.onpointermove = (e) => { near(e.clientX); const n = $(".near", box); if (n !== was) { was = n; if (e.pointerType !== "mouse") { buzz(5); cue("tap", { emphasis: "subtle", volume: 0.5 }); } } }; box.onpointerdown = box.onpointermove; if (matchMedia("(hover: none)").matches) $("#apps + .foot").textContent = "Slide your finger across"; box.onpointerleave = () => { apps.forEach((a, i) => { a.style.transform = ""; a.classList.toggle("near", i === 2); }); }; box.onpointerleave();
}

/* ---------- Stillpath: one film holds the shaky and the steady version, one above the other, so they can't drift apart ---------- */
const filmHTML = (split) => `<span class="ba" style="--x:${split}%"><video src="projects/stillpath/before-after.mp4" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video><canvas></canvas><i></i><span class="ba-tag">As filmed</span><span class="ba-tag r">Steady</span></span>`;
function film(box, split) { // returns { to(percent), pause(yes) }
  const v = $("video", box), c = $("canvas", box), pen = c.getContext("2d"); let x = split, goal = split, seen = false, held = still.matches; v.muted = true;
  const paint = () => {
    box.style.setProperty("--x", `${x}%`); if (v.readyState < 2 || !c.clientWidth) return;
    const k = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(c.clientWidth * k), H = Math.round(c.clientHeight * k); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const vw = v.videoWidth, vh = v.videoHeight / 2, sw = Math.min(vw, (vh * W) / H), sh = (sw * H) / W, sx = (vw - sw) / 2, sy = (vh - sh) / 2, cut = x / 100;
    pen.drawImage(v, sx, vh + sy, sw, sh, 0, 0, W, H); if (cut > 0) pen.drawImage(v, sx, sy, sw * cut, sh, 0, 0, W * cut, H);
    box.classList.add("ready");
  };
  const loop = () => { if (v.paused) return; x += (goal - x) * 0.09; if (Math.abs(goal - x) < 0.1) x = goal; paint(); requestAnimationFrame(loop); };
  const run = () => { if (seen && !held) v.play().catch(() => {}); else v.pause(); };
  v.onplay = loop; v.onloadeddata = paint; new ResizeObserver(paint).observe(box);
  onScreen(box, (on) => { seen = on; if (on && v.preload !== "auto") v.preload = "auto"; run(); });
  return { to(n, now) { goal = n; if (now || v.paused) { x = n; paint(); } }, pause(yes) { held = yes; run(); } };
}
const CAMERA = ["M0 55.9L8 39.5L17 41.2L25 57.1L33 49.3L42 51.8L50 44.2L59 44.8L67 50.4L75 31.8L84 41.2L92 58.5L100 76.1L109 88.6L117 66.9L126 64.7L134 62.8L142 53.1L151 56.6L159 49.6L167 68.2L176 78.8L184 65.1L192 66.9L201 65.1L209 83.9L218 93.1L226 75.4L234 75.7L243 65.3L251 60.3L259 56.5L268 47.3L276 75.0L285 89.4L293 89.8L301 83.9L310 65.9L318 76.7L326 73.1L335 62.0L343 66.4L351 60.5L360 69.4L368 58.8L377 46.0L385 65.4L393 75.5L402 88.6L410 78.5L418 58.0L427 61.6L435 46.4L444 40.0L452 41.4L460 46.1L469 70.9L477 62.0L485 51.2L494 51.5L502 50.6L510 65.5L519 52.2L527 41.7L536 44.9L544 31.3L552 29.5L561 19.2L569 28.8L577 58.6L586 57.0L594 54.2L603 38.8L611 30.5L619 37.4L628 19.7L636 21.3L644 28.3L653 30.7L661 36.9L669 16.9L678 22.6L686 40.7L695 44.4L703 49.2L711 28.6L720 24.8L728 24.4L736 6.0L745 11.5L753 17.4L762 39.2L770 53.6L778 34.6L787 34.4L795 32.3L803 36.2L812 40.2L820 23.3L828 32.8L837 33.4L845 24.3L854 24.9L862 21.5L870 50.5L879 66.1L887 57.3L895 54.3L904 38.6L912 42.0L921 37.1L929 25.6L937 45.0L946 53.5L954 62.9L962 58.0L971 44.5L979 64.6L987 70.2L996 71.5L1000 73.1", "M0 44.2L33 48.5L67 53.4L100 58.0L134 62.4L167 66.9L201 69.7L234 71.2L268 72.7L301 71.7L335 69.7L368 66.7L402 62.6L435 58.6L469 54.3L502 49.0L536 44.0L569 40.0L603 35.7L636 32.8L669 30.4L703 28.5L736 28.9L770 29.9L803 31.5L837 34.4L870 38.8L904 43.9L937 51.5L971 59.3L1000 66.4"]; // up and down movement of the demo clip, as filmed and planned

/* ---------- project scenes: each one is a small looping demo ---------- */
const BILLS = [["Italian Restaurant", "$367 (R, Y, H) - H", "Harsh paid", "$122.33 each"], ["Groceries", "$579 (Y, S, H) - Y", "You paid", "$193.00 each"], ["Uber to airport", "$64.50 (R, Y) - R", "Riya paid", "$32.25 each"], ["Pharmacy", "$38.20 (S) - Y", "You paid", "$38.20 for Sara"]];
const RESUME = [["Name", "Elena Brooks"], ["Email", "elena@example.com"], ["Phone", "+1 303 555 0141"], ["Experience", "2 years"]];
const SCENES = {
  splitwise: { steps: 9, html: `<span class="sw"><span class="paper">${BILLS.map(([a, b]) => `<span>${a}: ${b}</span>`).join("")}<span>and 8 more</span></span><span class="sw-out"><span class="sw-rows">${BILLS.map(([a, , c, d]) => `<span class="st"><b>${a}</b><span class="m">${c}</span><span class="amt">${d}</span></span>`).join("")}</span><span class="sw-bal">${[["R", "You owe Riya", "$63.80", "#ff8a5c"], ["H", "Harsh owes you", "$23.72", "#66cfe6"], ["S", "Sara owes you", "$223.20", "#ff8fb8"]].map(([l, t, v, c]) => `<span><i style="background:${c}">${l}</i>${t}<span class="amt">${v}</span></span>`).join("")}</span></span></span><span class="gate st"><span><b>Save 12 expenses?</b><span class="m">$1,888.45 in total. Nothing is saved yet.</span></span><span class="yes">Save</span></span>`,
    draw(el, n) { $$(".paper > span", el).forEach((x, i) => x.classList.toggle("read", n === i + 1)); $$(".sw-rows > span", el).forEach((x, i) => x.classList.toggle("on", n > i)); $(".gate", el).classList.toggle("on", n >= 5); const y = $(".yes", el); y.classList.toggle("done", n >= 6); y.textContent = n >= 6 ? "Saved" : "Save"; $(".gate b", el).textContent = n >= 6 ? "12 expenses saved" : "Save 12 expenses?"; $(".gate .m", el).textContent = n >= 6 ? "Exactly what you saw, once." : "$1,888.45 in total. Nothing is saved yet."; $(".sw", el).classList.toggle("end", n >= 7); } },
  hireflow: { steps: 9, html: `<span class="sw hf"><span class="paper">${RESUME.map(([a, b]) => `<span>${a}: ${b}</span>`).join("")}<span class="ghost">Experience: 25 years</span></span><span class="sw-out"><span class="sw-rows">${RESUME.map(([a, b]) => `<span class="st"><b>${b}</b><span class="m">${a}</span><span class="amt">Page 1</span></span>`).join("")}</span></span></span><span class="gate st"><span><b></b><span class="m"></span></span><span class="yes"></span></span>`,
    draw(el, n) { const ok = n >= 7; $$(".paper > span", el).forEach((x, i) => x.classList.toggle("read", i < 4 && n === i + 1)); $$(".sw-rows > span", el).forEach((x, i) => x.classList.toggle("on", n > i)); $(".ghost", el).classList.toggle("found", n >= 5); $(".gate", el).classList.toggle("on", n >= 5); $(".gate b", el).textContent = ok ? "Checked by a person" : "Hidden text found"; $(".gate .m", el).textContent = ok ? "Ready for the report." : "Left out. Please check before approving."; const y = $(".yes", el); y.classList.toggle("done", ok); y.textContent = ok ? "Approved" : "Approve"; } },
  weed: { steps: 6, html: `<span class="wd"><span class="wd-pic"><img src="projects/weed/frame.webp" alt="" loading="lazy"></span><span class="wd-log">${[["Upload", "lawn.mp4"], ["Read", "One frame at a time"], ["Outline", "Each weed gets a shape"], ["Download", "The marked-up video"]].map(([a, b]) => `<span class="st"><b>${a}</b><span class="m">${b}</span></span>`).join("")}</span></span>`,
    draw(el, n) { $$(".wd-log > span", el).forEach((x, i) => { x.classList.toggle("on", n > i); x.classList.toggle("live", n === i + 1); }); $(".wd", el).classList.toggle("seen", n >= 3); } },
  stillpath: { steps: 8, html: `<span class="sp">${filmHTML(100)}<span class="sp-plot">${CAMERA.map((d) => `<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="${d}"/></svg>`).join("")}</span><span class="sp-log">${[["Measure", "Find the camera's path"], ["Plan", "Smooth it out"], ["Draw", "Move every frame"]].map(([a, b]) => `<span class="st"><b>${a}</b><span class="m">${b}</span></span>`).join("")}</span></span>`,
    draw(el, n) { const s = $(".sp", el); s.film ??= film($(".ba", s), 100); s.classList.toggle("measured", n >= 1); s.classList.toggle("planned", n >= 3); s.classList.toggle("drawn", n >= 5); s.film.to(n >= 5 ? 50 : 100); $$(".sp-log > span", el).forEach((x, i) => x.classList.toggle("on", n >= 1 + i * 2)); } },
  relay: { steps: 8, html: `<span class="ag">${[["Planner", "Split into 3 steps"], ["Researcher", "Read 4 sources"], ["Writer", "Drafted the reply"], ["Reviewer", "Found nothing risky"]].map(([a, b]) => `<span class="st"><b>${a}</b><span class="m">${b}</span></span>`).join("")}</span><span class="gate st"><span><b>Send the reply to the customer?</b><span class="m">This leaves the system, so it needs you.</span></span><span class="yes">Approve</span></span><span class="m st" style="margin-top:13px">Sent once. The run is saved and closed.</span>`,
    draw(el, n) { $$(".ag > .st", el).forEach((x, i) => { x.classList.toggle("on", n > i); x.classList.toggle("live", n === i + 1); }); $(".gate", el).classList.toggle("on", n >= 5); const y = $(".yes", el); y.classList.toggle("done", n >= 6); y.textContent = n >= 6 ? "Approved" : "Approve"; el.querySelector(".win > .m").classList.toggle("on", n >= 7); } },
  footnote: { steps: 6, html: `<span class="qa"></span><span class="src">${[["Leave policy, p. 4", "Unused days carry over. ", "Up to 10 days move to the next year."], ["Handbook, p. 12", "Requests go to your manager. ", "Ask two weeks ahead."], ["Travel policy, p. 2", "Book through the portal. ", "Keep receipts."]].map(([t, a, b]) => `<span class="st"><b>${t}</b><br>${a}<mark>${b}</mark></span>`).join("")}</span><span class="qa st ans">You can carry over up to 10 days <span class="cite">[1]</span>. Ask your manager two weeks ahead <span class="cite">[2]</span>.</span>`,
    draw(el, n) { $(".qa", el).textContent = "How many leave days can I carry over?".slice(0, n ? 99 : 14); $$(".src > span", el).forEach((x, i) => { x.classList.toggle("on", n >= 2 && (n < 3 || i < 2)); x.classList.toggle("hit", n >= 3 && i < 2); }); $(".ans", el).classList.toggle("on", n >= 4); } },
  tripwire: { steps: 7, html: `<span><b>support-reply, version 8</b> <span class="m" style="display:inline">against version 7</span></span><span class="tests">${"<i></i>".repeat(48)}</span><span class="verdict st"><b>Release held.</b> Two answers got worse: refund wording and a missing greeting.</span>`,
    draw(el, n) { $$(".tests i", el).forEach((x, i) => { const done = (i * 7) % 48 < n * 10; x.className = done ? (i === 17 || i === 34 ? "bad" : "ok") : ""; }); $(".verdict", el).classList.toggle("on", n >= 5); } },
  switchyard: { steps: 6, html: `<svg class="yard" viewBox="0 0 560 290"><path pathLength="100" data-p="0" d="M170 145C290 145 270 50 380 50"/><path pathLength="100" data-p="1" d="M170 145H380"/><path pathLength="100" data-p="2" d="M170 145C290 145 270 240 380 240"/><rect x="6" y="104" width="164" height="82" rx="12"/><text x="22" y="138" class="ask"></text><text x="22" y="162" class="s hard"></text>${["Small", "Medium", "Large"].map((t, i) => `<rect data-r="${i}" x="380" y="${16 + i * 95}" width="172" height="68" rx="12"/><text x="398" y="${46 + i * 95}">${t} model</text><text x="398" y="${68 + i * 95}" class="s" data-c="${i}"></text>`).join("")}<path class="go2" pathLength="100"/></svg>`,
    draw(el, n) { const R = [["Fix this typo", "Easy", 0], ["Tag this ticket", "Easy", 0], ["Compare 2 plans", "Medium", 1], ["Translate a line", "Easy", 0], ["Plan a migration", "Hard", 2], ["Sum up a call", "Medium", 1]], r = R[n]; $(".ask", el).textContent = r[0]; $(".hard", el).textContent = `Difficulty: ${r[1]}`; $$("[data-r]", el).forEach((x, i) => { x.classList.toggle("lit", i === r[2]); const k = R.slice(0, n + 1).filter((q) => q[2] === i).length; $(`[data-c="${i}"]`, el).textContent = `${k} ${k === 1 ? "request" : "requests"}`; }); const g = $(".go2", el), c = g.cloneNode(); c.setAttribute("d", $(`[data-p="${r[2]}"]`, el).getAttribute("d")); g.replaceWith(c); } },
  earshot: { steps: 6, html: `<span class="wavef">${"<i></i>".repeat(44)}</span><span class="say st">Sure. Your order left the warehouse on Monday, and it should</span><span class="say me st">Wait, can I change the address?</span><span class="say st">Yes. Where should it go instead?</span>`,
    draw(el, n) { const you = n === 2 || n === 3; $(".wavef", el).classList.toggle("you", you); $$(".wavef i", el).forEach((x, i) => x.style.setProperty("--h", n === 0 ? 5 : 8 + Math.abs(Math.sin(i * 0.55 + n * 2) * Math.sin(i * 0.17 + n)) * 88)); $$(".say", el).forEach((x, i) => x.classList.toggle("on", n >= [1, 2, 4][i])); if (n >= 2) $(".say", el).textContent = "Sure. Your order left the warehouse on Monday"; else $(".say", el).textContent = "Sure. Your order left the warehouse on Monday, and it should"; } }
};
const sceneHTML = (p) => `<span class="scene" style="--t1:${p.tint[0]};--t2:${p.tint[1]};--a:${p.accent}"><span class="cap" aria-label="${esc(p.title)}">${[...p.title].map((c, i) => `<i style="--i:${i}" aria-hidden="true">${c}</i>`).join("")}</span><span class="win" aria-hidden="true">${SCENES[p.id].html}</span><span class="dots" aria-hidden="true">${"<i></i>".repeat(3)}</span></span>`;
function play(el, id) { // returns a function that stops the loop
  const s = SCENES[id], show = (n) => { s.draw(el, n); $$(".dots i", el).forEach((d, i) => d.classList.toggle("on", i === Math.min(2, Math.floor((n / s.steps) * 3)))); };
  if (still.matches) { show(s.steps - 1); return () => {}; }
  let n = 0, timer; show(0);
  const o = new IntersectionObserver((es) => { clearInterval(timer); if (!es.at(-1).isIntersecting) return; $(".cap", el).classList.add("in"); timer = setInterval(() => { if (document.hidden) return; n = (n + 1) % (s.steps + 2); if (n < s.steps) show(n); }, 1250); }, { threshold: 0.35 }); o.observe(el);
  return () => { o.disconnect(); clearInterval(timer); };
}

/* ---------- curated work ---------- */
const info = (p, i) => `<div class="info" style="--a:${p.accent}"><div class="ruler" aria-hidden="true">${PROJECTS.map((_, k) => `<i class="${k === i ? "on" : ""}" style="--d:${Math.min(4, Math.abs(k - i))}"></i>`).join("")}</div><h3>${esc(p.name)} <span class="k">${esc(p.kind)}</span><span class="tag concept${p.sample ? "" : " real"}">${p.sample ? "Concept" : esc(p.label)}</span></h3><div class="tags">${p.stack.map((s) => `<span class="tag">${esc(s)}</span>`).join("")}</div><p>${esc(p.blurb)}</p><ul>${p.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><div class="acts"><button class="arrowed" data-open="${p.id}" aria-label="Read case study: ${esc(p.name)}">Read case study ${arrow}</button>${p.links ? `<a class="arrowed" href="${p.links[0][1]}" target="_blank" rel="noopener">${esc(p.links[0][0])}</a>` : ""}</div></div>`;
$("#cases").innerHTML = PROJECTS.map((p, i) => `<article data-i="${i}"><button class="shell" data-open="${p.id}" aria-label="${esc(p.name)}: ${esc(p.title)}">${sceneHTML(p)}</button><div class="inline">${info(p, i)}</div></article>`).join("");
$$("#cases .scene").forEach((el, i) => play(el, PROJECTS[i].id));
let at = -1;
function showCase(i) { if (i === at) return; const dir = i > at ? 20 : -20; at = i; $("#details").innerHTML = info(PROJECTS[i], i); [...$("#details .info").children].slice(1).forEach((c, k) => enter(c, { opacity: 0, transform: `translateY(${dir}px)`, filter: "blur(5px)" }, 520, k * 40)); }
showCase(0);
{ const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) showCase(+e.target.dataset.i); }), { rootMargin: "-45% 0px -54% 0px" }); $$("#cases article").forEach((a) => o.observe(a)); }
{ // the inverting cursor: only for a real mouse, and only once it has moved
  const c = $("#cursor"), tag = $("#cursor-tag"), root = document.documentElement; let x = 0, y = 0;
  const lift = () => { try { if (c.matches(":popover-open")) c.hidePopover(); c.showPopover(); } catch {} }; // keeps it above open dialogs
  const look = () => {
    const el = document.elementFromPoint(x, y), view = !!el?.closest("#cases .shell");
    c.classList.toggle("view", view); tag.classList.toggle("show", view);
    c.classList.toggle("big", !view && !!el?.closest("a, button, h1, h2, h3, .app, #badge, input[type=range]"));
    c.classList.toggle("off", !el || !!el.closest("input:not([type=range])"));
  };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || matchMedia("(forced-colors: active)").matches) { root.classList.remove("has-cursor"); return; }
    if (!root.classList.contains("has-cursor")) { root.classList.add("has-cursor"); lift(); }
    x = e.clientX; y = e.clientY; c.style.transform = tag.style.transform = `translate(${x}px, ${y}px)`; look();
  }, { passive: true });
  addEventListener("scroll", () => { if (root.classList.contains("has-cursor")) look(); }, { passive: true });
  addEventListener("pointerdown", () => c.classList.add("down")); ["pointerup", "pointercancel"].forEach((t) => addEventListener(t, () => c.classList.remove("down")));
  root.addEventListener("pointerleave", () => { c.classList.add("off"); tag.classList.remove("show"); });
  $$("dialog").forEach((d) => new MutationObserver(() => { if (d.open && root.classList.contains("has-cursor")) lift(); }).observe(d, { attributes: true, attributeFilter: ["open"] }));
}

/* ---------- case studies ---------- */
let stop = () => {};
function tryFilm(box) { // the before and after slider
  if (!box) return; const f = film($(".ba", box), 50), b = $("button", box); let held = still.matches;
  const label = () => { b.textContent = held ? "Play" : "Pause"; }; label(); b.removeAttribute("aria-pressed");
  $("input", box).oninput = (e) => f.to(+e.target.value, true); b.onclick = () => { held = !held; label(); f.pause(held); };
}
function openCase(id) {
  const p = byId(id), i = PROJECTS.indexOf(p), next = PROJECTS[(i + 1) % PROJECTS.length], sheet = $("#sheet"), from = $(`#cases [data-i="${i}"] .shell .scene`), swap = sheet.open;
  const fill = () => {
    stop(); sheet.dataset.id = id; $("#cursor-tag").classList.remove("show");
    sheet.innerHTML = `<div class="crumb"><span class="note">Work / ${esc(p.name)}</span><button class="btn" data-close autofocus>Close</button></div><div class="s-head"><h2 id="sheet-title">${esc(p.name)}</h2><p>${esc(p.blurb)}</p>${p.links ? `<div class="s-links">${p.links.map(([t, u], i) => `<a class="btn${i ? "" : " main"}" href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join("")}</div>` : ""}</div>${p.sample ? '<p class="banner">This is a concept, not a finished product. It shows how I would design and test the system.</p>' : ""}
      <div class="facts"><div><p class="k">Type</p>${esc(p.kind)}</div><div><p class="k">Status</p>${p.sample ? "Concept" : `Built, ${esc(p.label.toLowerCase())}`}</div><div><p class="k">Tech stack</p><div class="tags">${p.stack.map((s) => `<span class="tag">${esc(s)}</span>`).join("")}</div></div></div>
      <div class="media in">${sceneHTML(p)}</div>
      <div class="story"><h3>The problem</h3><p>${esc(p.problem)}</p>${p.demo ? `<h3>See it run</h3><figure class="pic"><picture><source media="(prefers-reduced-motion: reduce)" srcset="${p.demo[1]}"><img src="${p.demo[0]}" width="${p.demo[2]}" height="${p.demo[3]}" loading="lazy" alt="${esc(p.demo[4])}"></picture></figure>` : ""}${p.compare ? `<h3>See it run</h3><div class="try"><div role="group" aria-label="${esc(p.compare)}">${filmHTML(50)}<input type="range" min="0" max="100" step="0.5" value="50" aria-label="Slide between the shaky and the steady video"></div><p class="note"><button class="btn" aria-pressed="false">Pause</button>Drag across the picture.</p></div>` : ""}<h3>How it works</h3><ol>${p.steps.map(([a, b]) => `<li><div><strong>${esc(a)}</strong><p>${esc(b)}</p></div></li>`).join("")}</ol>${p.diagram ? `<h3>${esc(p.diagramTitle || "Where it runs")}</h3><figure class="pic wide" tabindex="0" role="group" aria-label="Picture, scrolls sideways on small screens"><img src="${p.diagram[0]}" width="${p.diagram[1]}" height="${p.diagram[2]}" loading="lazy" alt="${esc(p.diagram[3])}"></figure>` : ""}<h3>Choices, and what they cost</h3><dl>${p.choices.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>${p.gallery ? `<h3>${esc(p.galleryTitle || "What else you can ask")}</h3><div class="shots">${p.gallery.map(([s, t, a, h = 700]) => `<figure class="pic"><img src="${s}" width="1120" height="${h}" loading="lazy" alt="${esc(a)}"><figcaption>${esc(t)}</figcaption></figure>`).join("")}</div>` : ""}${p.results ? `<h3>How I tested it</h3><div><p>${esc(p.results.intro)}</p><table class="res"><thead><tr>${p.results.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${p.results.rows.map(([a, ...b]) => `<tr><th scope="row">${esc(a)}</th>${b.map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table><p class="note">${esc(p.results.note)}</p></div>` : `<h3>What I would measure${p.sample ? "" : " next"}</h3><p>${esc(p.measure)}</p>`}${p.fine ? `<p class="note fine">${esc(p.fine)}</p>` : ""}</div><button class="next" data-open="${next.id}"><span><small>Next project<span class="swipe"> · or swipe</span></small>${esc(next.name)}</span><svg width="34" height="34" aria-hidden="true"><use href="#arrow"/></svg></button>`;
    if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; stop = play($(".scene", sheet), id); tryFilm($(".try", sheet));
  };
  if (!document.startViewTransition || still.matches || swap) { fill(); if (swap) enter($(".s-head", sheet), { opacity: 0, transform: "translateY(6px)" }, 500); return; }
  from.style.viewTransitionName = "media";
  const vt = document.startViewTransition(() => { from.style.viewTransitionName = ""; fill(); $(".media", sheet).style.viewTransitionName = "media"; });
  vt.ready.catch(() => {}); vt.finished.catch(() => {}).then(() => { const m = $(".media", sheet); if (m) m.style.viewTransitionName = ""; });
}
$("#sheet").addEventListener("close", () => stop());

/* ---------- about: the badge ---------- */
$(".strap span").textContent = "YASH PATEL  ·  AI ENGINEER  ·  ".repeat(3);
if (SITE.portrait) $("#face").innerHTML = `<img draggable="false" src="${SITE.portrait}" alt="Portrait of ${SITE.name}">`;
else { $("#face").innerHTML = '<canvas width="420" height="480" role="img" aria-label="Placeholder where a portrait will go"></canvas>'; const c = $("#face canvas").getContext("2d"), g = c.createLinearGradient(0, 0, 0, 480); [["#ffb35c", 0], ["#ff6a45", 0.55], ["#8a2f6b", 1]].forEach(([k, s]) => g.addColorStop(s, k)); c.fillStyle = g; c.fillRect(0, 0, 420, 480); c.fillStyle = "#1a0f14"; for (let y = 5; y < 480; y += 10) for (let x = 5; x < 420; x += 10) { const head = Math.hypot((x - 210) / 82, (y - 190) / 104), body = Math.hypot((x - 210) / 178, (y - 500) / 190), d = Math.min(head, body); if (d < 1) { c.beginPath(); c.arc(x, y, 1.6 + (1 - d) * 3.6 + (x < 210 ? 0.9 : 0), 0, 7); c.fill(); } } }
$("#b-rows").innerHTML = BADGE.map(([k, v]) => `<span><small>${esc(k)}</small>${esc(v)}</span>`).join("");
$("#gh").href = $("#gh2").href = SITE.github; $("#li").href = $("#li2").href = SITE.linkedin; $$("#gh, #gh2, #li, #li2").forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
{
  addEventListener("dragstart", (e) => { if (e.target.closest?.("img, #badge")) e.preventDefault(); }); // no ghost copy of the photo
  const badge = $("#badge"), hang = $("#hang"); let angle = 0, speed = 0, grab = null, moved = false, begun = false;
  const aim = (e) => { const b = hang.getBoundingClientRect(); return Math.max(-50, Math.min(50, (-Math.atan2(e.clientX - b.left - b.width / 2, Math.max(80, e.clientY - b.top)) * 180) / Math.PI)); };
  if (!still.matches) {
    badge.onpointerdown = (e) => { grab = { off: aim(e) - angle, x: e.clientX, id: e.pointerId }; moved = false; };
    addEventListener("pointermove", (e) => { if (!grab || e.pointerId !== grab.id) return; if (Math.abs(e.clientX - grab.x) > 6) moved = true; if (moved) { const a = aim(e) - grab.off; speed = (a - angle) * 14; angle = a; } });
    const drop = () => { if (grab && moved) { badge.classList.remove("jig"); void badge.offsetWidth; badge.classList.add("jig"); } grab = null; }; addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
    whileVisible(hang, (now, dt) => { if (!begun) { begun = true; angle = 15; } if (!grab) { const s = dt / 1000; speed += (-angle * 24 - speed * 1.1) * s; angle += speed * s; } badge.style.transform = `rotate(${angle.toFixed(3)}deg)`; });
  }
  let touched = false; if (SITE.portrait) once($("#flip"), () => setTimeout(() => { if (!touched) { badge.classList.add("flipped"); speed += 45; } }, 700)); // turns to the photo by itself, once
  $("#flip").onclick = () => { touched = true; if (moved) { moved = false; return; } badge.classList.toggle("flipped"); speed += 45; };
}

/* ---------- about: temperature, using the softmax a language model uses ---------- */
{
  const el = $("#sampled"), slots = SENTENCE.filter(Array.isArray); let words = slots.map((s) => s[0][0]);
  const sample = (s, T) => { if (T < 0.05) return s[0][0]; const w = s.map(([, v]) => Math.exp((v - 5) / (T * 1.5))); let r = Math.random() * w.reduce((a, b) => a + b); return s[w.findIndex((x) => (r -= x) <= 0)]?.[0] ?? s[0][0]; };
  const draw = (T) => { const old = words; words = slots.map((s) => sample(s, T)); let k = 0; el.innerHTML = SENTENCE.map((x) => (Array.isArray(x) ? `<i class="${words[k] === x[0][0] ? "" : "odd"}">${words[k++]}</i>` : x)).join(" ") + "."; $$("i", el).forEach((x, i) => { if (old[i] !== words[i]) enter(x, { opacity: 0, filter: "blur(8px)", transform: "translateY(.3em)" }, 450, i * 40); }); };
  draw(0); $("#temp").oninput = (e) => { const T = +e.target.value; $("#temp-out").textContent = T.toFixed(1); $(".tube").style.setProperty("--v", T / 2); draw(T); cue("select", { emphasis: "subtle", volume: 0.5 }); };
  onScreen($(".gauge"), (on) => { clearInterval(el.timer); if (on && !still.matches) el.timer = setInterval(() => { if (+$("#temp").value > 0.4) draw(+$("#temp").value); }, 2600); });
}

/* ---------- experience and writing ---------- */
$("#jobs").innerHTML = EXPERIENCE.map((j) => `<article class="job"><div><h3>${esc(j.role)}</h3><p>${esc(j.org)}</p><p class="note">${esc(j.place)}</p><p class="note">${esc(j.dates)}</p></div><div><p>${esc(j.text)}</p><ul>${j.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div><p class="fig"><b>${esc(j.figure[0])}</b><span class="note">${esc(j.figure[1])}</span></p></article>`).join("") + `<div class="edu">${EDUCATION.map(([a, b]) => `<p>${esc(a)}<span>${esc(b)}</span></p>`).join("")}</div>`;
const COVER = ['<rect x="20" y="70" width="120" height="70" rx="12"/><rect x="170" y="40" width="110" height="60" rx="12"/><rect x="170" y="125" width="110" height="60" rx="12"/><path d="M140 105C160 105 150 70 170 70M140 105C160 105 150 155 170 155" fill="none"/><path d="M196 155l14 14 28-28" fill="none" stroke-width="5"/>', [0, 1, 2, 3, 4].map((i) => `<rect x="${40 + i * 34}" y="${36 + i * 22}" width="120" height="${36 + (i % 2) * 16}" rx="7"/>`).join(""), Array.from({ length: 24 }, (_, i) => `<circle cx="${50 + (i % 6) * 40}" cy="${50 + Math.floor(i / 6) * 38}" r="${i === 9 || i === 16 ? 15 : 11}" ${i === 9 || i === 16 ? 'style="fill:#fff"' : ""}/>`).join(""), '<rect x="70" y="20" width="170" height="190" rx="8"/><rect x="86" y="36" width="138" height="24"/><rect x="86" y="72" width="62" height="64"/><rect x="160" y="72" width="64" height="64"/><rect x="86" y="148" width="138" height="40"/>'];
$("#posts").innerHTML = WRITING.map((w, i) => `<article class="post" style="--a:${w.colors[0]};--b:${w.colors[1]}"><div class="cover" aria-hidden="true">${esc(w.word)}<svg viewBox="0 0 300 210">${COVER[i % 4]}</svg></div><p class="k">${esc(w.topic)}${w.sample ? " · Sample" : ""}</p><h3>${esc(w.title)}</h3></article>`).join("");

/* ---------- explore: the wall. Notes are public GitHub issues that carry the "wall" label, which only Yash can add. ---------- */
{
  const box = $("#notes"), text = $("#sign-text"), who = $("#sign-who"), role = $("#sign-role"), sign = $("#sign"), by = (w) => `<footer>${w}</footer>`, split = (w = "") => { const [n, ...r] = w.trim().split(","); return [n.trim(), r.join(",").trim()]; }; let notes = [];
  const moved = new Map(), tidy = $("#tidy"); let top = 1; // where each note was dragged to, so typing a new one does not reset the rest
  const note = (n, i) => { const key = `${n.who}${i}`, m = moved.get(key) || { x: 0, y: 0, z: 0 }; return `<article class="slip" data-key="${esc(key)}" style="--tilt:${[-1.8, 1.5, -1, 2][i % 4]}deg;--x:${m.x}px;--y:${m.y}px;z-index:${m.z}"><p>${esc(n.text)}</p>${by(`<b>${esc(n.who)}</b>${n.role ? `<small>${esc(n.role)}</small>` : ""}`)}</article>`; };
  const draw = () => { $$("article", box).forEach((x) => x.remove()); sign.insertAdjacentHTML("beforebegin", [...RECS, ...notes].map(note).join("")); }; // the blank note you write on always stays last
  // pick a note up and put it anywhere on the card
  let hold = null;
  box.onpointerdown = (e) => {
    const el = e.target.closest(".slip"); if (!el || e.button || e.target.closest("textarea, input, button")) return; const m = moved.get(el.dataset.key) || { x: 0, y: 0, z: 0 }, a = el.getBoundingClientRect(), b = $("#t-wall").getBoundingClientRect();
    hold = { el, m, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: m.x, y: m.y, min: [m.x + b.left - a.left + 8, m.y + b.top - a.top + 8], max: [m.x + b.right - a.right - 8, m.y + b.bottom - a.bottom - 8] };
    m.z = el.style.zIndex = ++top; moved.set(el.dataset.key, m); el.setPointerCapture(e.pointerId); el.classList.add("held"); cue("tap"); buzz();
  };
  box.onpointermove = (e) => {
    if (hold?.id !== e.pointerId) return; const { el, m } = hold, fit = (v, k) => Math.max(Math.min(hold.min[k], hold.max[k]), Math.min(Math.max(hold.min[k], hold.max[k]), v));
    m.x = fit(hold.x + e.clientX - hold.sx, 0); m.y = fit(hold.y + e.clientY - hold.sy, 1); el.style.setProperty("--x", `${m.x}px`); el.style.setProperty("--y", `${m.y}px`); el.style.setProperty("--swing", `${Math.max(-5, Math.min(5, e.movementX * 0.5))}deg`); tidy.hidden = false;
  };
  box.onpointerup = box.onpointercancel = (e) => { if (hold?.id !== e.pointerId) return; hold.el.classList.remove("held"); hold.el.style.setProperty("--swing", "0deg"); hold = null; };
  tidy.onclick = () => { moved.clear(); tidy.hidden = true; $$(".slip", box).forEach((el) => { el.style.setProperty("--x", "0px"); el.style.setProperty("--y", "0px"); el.style.zIndex = 0; }); cue("select"); };
  const body = () => `${text.value.trim()}\n\n— ${[who.value.replace(/\s*,\s*/g, " ").trim(), role.value.trim()].filter(Boolean).join(", ")}`, ready = () => { for (const f of [text, who]) f.setCustomValidity(f.value.trim() ? "" : "Please fill this in"); return sign.reportValidity(); };
  sign.oninput = (e) => e.target.setCustomValidity(""); draw();
  sign.onsubmit = (e) => { e.preventDefault(); if (ready()) open(`https://github.com/${WALL.repo}/issues/new?title=${encodeURIComponent("A note for the wall")}&body=${encodeURIComponent(body())}`, "_blank", "noopener"); };
  $("#sign-mail").onclick = () => { if (ready()) location.href = `mailto:${SITE.email}?subject=${encodeURIComponent("A note for your wall")}&body=${encodeURIComponent(body())}`; };
  once($("#t-wall"), async () => {
    try {
      const r = await fetch(`https://api.github.com/repos/${WALL.repo}/issues?labels=${WALL.label}&state=all&per_page=12`); if (!r.ok) return;
      notes = (await r.json()).filter((i) => !i.pull_request && i.body?.trim()).map((i) => { const [, t, w] = i.body.trim().match(/^([\s\S]*?)(?:\n+— (.{1,120}))?$/); return { text: t.trim().slice(0, 240), who: split(w)[0] || "A visitor", role: split(w)[1] }; }); draw();
    } catch {} // offline or blocked: the recommendations still show
  }, { rootMargin: "600px 0px" });
}

/* ---------- the story: scroll moves one chatbot from demo to shipped ---------- */
{
  const sum = (a) => a.reduce((n, x) => n + x[1], 0), max = sum(STORY.before), fmt = (n) => Math.round(n).toLocaleString("en-US");
  const bill = (name, list, cls) => `<div class="st-bill ${cls}"><p><span>${name}</span><b data-to="${sum(list)}">${fmt(sum(list))}</b></p><div class="st-bar" style="--w:${(sum(list) / max) * 100}%">${list.map(([, n]) => `<i style="flex:${n}"></i>`).join("")}</div><ul>${list.map(([t, n]) => `<li><i></i>${t}<span>${fmt(n)}</span></li>`).join("")}</ul></div>`;
  const markup = `<div class="st-head"><svg width="20" height="20"><use href="#logo"/></svg><b>Shop assistant</b><span class="k">Example</span></div>
    <div class="st-body">
      <div class="st-pane st-demo"><p class="st-q">Where is my order?</p><p class="st-a">It's on the way. It arrives on Tuesday.</p><p class="st-wow">“Wow, it works! Let's launch.”</p></div>
      <div class="st-pane st-real">${STORY.rows.map(([q, bad, bt, ok, ot], i) => `<div class="st-row" style="--i:${i}"><p class="st-q">${q}</p><div class="st-swap"><p class="st-bad">${bad}<b>${bt}</b></p><p class="st-ok">${ok}<b>${ot}</b></p></div></div>`).join("")}<span class="st-scan"></span></div>
      <div class="st-pane st-cost"><p class="k">Tokens for one message</p>${bill("Without a plan", STORY.before, "was")}${bill("With a plan", STORY.after, "now")}</div>
    </div>
    <div class="st-foot"><span class="st-dot"></span><span class="st-status"></span></div>`;
  const set = (el, s) => {
    if (el.dataset.at === String(s)) return; el.dataset.at = s;
    const t = $(".st-status", el); t.textContent = STORY.status[s]; enter(t, { opacity: 0, transform: "translateY(6px)" }, 350);
    if (s === 3 && !still.matches) { const b = $(".now [data-to]", el), t0 = performance.now(), to = +b.dataset.to; const tick = (now) => { const p = Math.min(1, Math.max(0, now - t0 - 350) / 1100); b.textContent = fmt(max + (to - max) * (1 - (1 - p) ** 3)); if (p < 1 && el.dataset.at === "3") requestAnimationFrame(tick); else b.textContent = fmt(to); }; requestAnimationFrame(tick); }
  };
  const main = $("#st-main"), list = $$(".st-step"); $$(".st-stage").forEach((el) => { el.innerHTML = markup; }); set(main, 0); list[0].classList.add("on");
  list.forEach((step) => {
    const s = +step.dataset.s, small = $(".st-stage", step); set(small, s === 2 ? 1 : 0);
    onScreen(step, (v) => { if (v) { list.forEach((x) => x.classList.toggle("on", x === step)); set(main, s); } }, { rootMargin: "-50% 0px -50% 0px" }); // whichever step crosses the middle
    once(small, () => setTimeout(() => set(small, s), s === 2 ? 700 : 150), { threshold: 0.45 });
  });
}

/* ---------- ask this site: a small search engine (TF-IDF) over the page's own content ---------- */
const CHUNKS = [
  ["About", "#about", "Yash Patel is an AI Engineer who builds agents, retrieval systems and evals. Yash started in data and machine learning, then moved into AI agents.", "who what does do yash about job role"],
  ["Tools: agents", "#top", `For agents and LLMs, Yash works with ${TOOLS.filter((t) => t[1] === "Agents").map((t) => t[0]).join(", ")}.`, "skills know stack tools llm agent rag retrieval"],
  ["Tools: models", "#top", `For machine learning, Yash uses ${TOOLS.filter((t) => t[1] === "Models").map((t) => t[0]).join(", ")}.`, "skills know stack tools ml deep learning vision"],
  ["Tools: data", "#top", `For storage and vector search, Yash uses ${TOOLS.filter((t) => t[1] === "Data").map((t) => t[0]).join(", ")}.`, "skills know stack tools database sql vector"],
  ["Tools: backend", "#top", `For backend and cloud work, Yash uses ${TOOLS.filter((t) => t[1] === "Backend").map((t) => t[0]).join(", ")}.`, "skills know stack tools cloud deploy api"],
  ...EXPERIENCE.map((j) => [j.org, "#experience", `${j.role} at ${j.org}, ${j.place}, ${j.dates}. ${j.text}`, `experience work worked job company intern where ${j.points.join(" ")}`]),
  ["Education", "#experience", EDUCATION.map((e) => e.join(", ")).join(". ") + ".", "study studied degree college university education school"],
  ...PROJECTS.map((p) => [`${p.name}${p.sample ? " (concept)" : ""}`, p.id, `${p.name}: ${p.blurb}`, `project ${p.kind} ${p.title} ${p.problem} ${p.points.join(" ")}`]),
  ["Why an engineer", "#story", "Starting with AI is easy, but shipping it needs guardrails, tests and cost control. Yash limits what the AI can see and do, grounds answers in your documents, tests it with attacks, and cuts wasted tokens.", "why hire expert security secure safe guardrails limits cost cheap token tokens money bill risk"],
  ["Contact", "#contact", `Yash is open to AI Engineer roles and project work. Email ${SITE.email}.`, "contact hire available availability email reach touch open freelance"],
  ["Location", "#top", `Yash is based in ${SITE.place} and is open to remote work.`, "where live based location timezone country remote"]
];
const STOP = new Set("a an the is are was he she they his her their of to in on for and or with you your i me my it this that how at from has have can by be what who where when did does do how many much know tell about".split(" "));
const stem = (w) => w.replace(/(ing|ed|es|s)$/, (m, _, o) => (o > 2 ? "" : m)), words = (s) => (s.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => !STOP.has(w)).map(stem);
const DOCS = CHUNKS.map((c) => { const m = new Map(); words(`${c[0]} ${c[0]} ${c[2]} ${c[3]}`).forEach((w) => m.set(w, (m.get(w) || 0) + 1)); return m; }), idf = (w) => Math.log((DOCS.length + 1) / (DOCS.filter((d) => d.has(w)).length + 0.5));
const NORMS = DOCS.map((d) => Math.sqrt([...d].reduce((a, [w, n]) => a + ((1 + Math.log(n)) * idf(w)) ** 2, 0)));
const search = (q) => { const qs = [...new Set(words(q.replace(/\b(worked|job|jobs|compan(y|ies)|employers?|internships?)\b/gi, "experience intern")))].filter((w) => w !== "yash" && w !== "patel"); if (!qs.length) return [{ i: 0, s: 1 }]; // "Who is Yash?"
  return DOCS.map((d, i) => ({ i, s: qs.reduce((a, w) => a + (d.has(w) ? (1 + Math.log(d.get(w))) * idf(w) ** 2 : 0), 0) / NORMS[i] })).filter((x) => x.s > 0.12).sort((a, b) => b.s - a.s); };
async function answer(q) {
  const chat = $("#chat"), me = document.createElement("p"), it = document.createElement("div"); me.className = "me"; me.textContent = q; it.className = "it"; chat.append(me, it); chat.scrollTop = 1e6;
  const hits = search(q), top = hits.filter((h) => h.s > hits[0].s * 0.6).slice(0, 2), text = top.length ? top.map((h, k) => `${CHUNKS[h.i][2]} [${k + 1}]`).join(" ") : `I couldn't find that on this page. You can ask Yash directly at ${SITE.email}.`, p = document.createElement("p"); it.append(p);
  if (still.matches) p.textContent = text; else for (const w of text.split(" ")) { p.textContent += `${w} `; chat.scrollTop = 1e6; await wait(26); }
  if (top.length) { it.insertAdjacentHTML("beforeend", `<div class="cites">${top.map((h, k) => `<button data-go="${CHUNKS[h.i][1]}">[${k + 1}] ${esc(CHUNKS[h.i][0])}</button>`).join("")}</div>`); chat.scrollTop = 1e6; }
}
function openAsk(q) { if (!$("#chat").children.length) $("#chat").innerHTML = '<p class="it">Ask me about Yash\'s skills, work or projects. I\'ll show where each answer comes from.</p>'; if (!$("#ask").open) $("#ask").showModal(); $("#ask-q").focus(); if (q) answer(q); }
$("#chip").onclick = $("#open-ask").onclick = () => openAsk();
$("#ask-form").onsubmit = (e) => { e.preventDefault(); const q = $("#ask-q").value.trim(); if (q) { $("#ask-q").value = ""; answer(q); } };
$("#chat").onclick = (e) => { const g = e.target.closest("[data-go]")?.dataset.go; if (!g) return; $("#ask").close(); if (g[0] === "#") $(g).scrollIntoView(); else openCase(g); };

/* ---------- opening screen: ask the graph. Label the question, follow that edge, read the section, answer. ---------- */
const nodeOf = (label, id) => label === "Education" ? "education" : label === "Contact" ? "contact" : label.startsWith("Tools") ? "skills" : EXPERIENCE.some((j) => j.org === label) ? "experience" : PROJECTS.some((p) => p.id === id) ? "projects" : "about";
const HINTS = [["education", /\b(stud(y|ied|ies)|degree|college|university|educat|school|diploma|graduat)/i], ["experience", /\b(experience|work(ed)? (at|for|before)|worked|intern|compan|employ|career|job)/i], ["projects", /\b(project|built|build|made|portfolio|case stud)/i], ["contact", /\b(contact|hire|hiring|email|reach|available|availability|freelance|touch|call|phone|linkedin)/i], ["skills", /\b(skill|tool|stack|tech|know|language|framework|librar)/i]];
function classify(q) { // the label decides the edge: a clear name on the page wins, then the kind of question, then the best text match
  const hits = search(q), named = CHUNKS.findIndex(([l, id]) => nodeOf(l, id) !== "about" && !/^(Tools|Education|Contact)/.test(l) && new RegExp(`\\b${l.split(" ")[0]}\\b`, "i").test(q));
  if (named > -1) return { node: nodeOf(CHUNKS[named][0], CHUNKS[named][1]), hit: named };
  const tool = TOOLS.find(([t]) => new RegExp(`(^|\\W)${t.replace(/[^\w ]/g, ".")}(\\W|$)`, "i").test(q)); if (tool) return { node: "skills", tool };
  const hint = HINTS.find(([, r]) => r.test(q)); if (hint) return { node: hint[0] };
  return hits.length ? { node: nodeOf(CHUNKS[hits[0].i][0], CHUNKS[hits[0].i][1]), hit: hits[0].i } : { node: "contact", miss: true };
}
const READ = {
  about: () => ["#about", CHUNKS[0][2]],
  education: () => ["#experience", EDUCATION.map((e) => e.join(", ")).join(". ") + "."],
  experience: () => ["#experience", EXPERIENCE.map((j) => `${j.role} at ${j.org}, ${j.dates}`).join(". ") + "."],
  projects: () => ["#work", `Built: ${PROJECTS.filter((p) => !p.sample).map((p) => p.name).join(", ")}. Concepts: ${PROJECTS.filter((p) => p.sample).map((p) => `${p.name} (${p.kind})`).join(", ")}.`],
  skills: () => ["#top", `For agents and LLMs: ${TOOLS.filter((t) => t[1] === "Agents").slice(0, 6).map((t) => t[0]).join(", ")}. Also machine learning, data and backend tools.`],
  contact: () => ["#contact", `Yash is open to AI Engineer roles and project work. Email ${SITE.email}.`]
};
function readSection({ node, hit, tool, miss }) {
  if (miss) return ["#contact", `That isn't on this page. You can ask Yash directly: ${SITE.email}.`];
  if (tool) return ["#top", `Yes, ${tool[0]} is in Yash's toolkit, under ${tool[1].toLowerCase()}.`];
  return hit === undefined || CHUNKS[hit][0].startsWith("Tools") ? READ[node]() : [CHUNKS[hit][1], CHUNKS[hit][2]];
}
{
  const box = $("#graph"), out = $("#g-ans"), field = $("#g-q"), phone = matchMedia("(max-width: 767px)"); let seen = false, turn = 0, mine = false;
  const DEMO = ["Where did Yash study?", "Where has Yash worked?", "Do you know LangGraph?", "What have you built?", "How do I hire you?"], ASK = { about: "Who is Yash?", education: DEMO[0], experience: DEMO[1], projects: DEMO[3], skills: "What tools do you use?", contact: DEMO[4] };
  const light = (n) => $(`[data-n="${n}"]`, box).classList.add("on");
  const flow = (e, ms) => { const p = $(`[data-e="${e}"]`, box); if (still.matches) { p.style.cssText = "stroke-dashoffset:0;opacity:1"; return; } return p.animate([{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: ms, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" }).finished.catch(() => {}); };
  const clear = () => { $$(".on", box).forEach((g) => g.classList.remove("on")); $$(".g-run", box).forEach((p) => { p.getAnimations().forEach((x) => x.cancel()); p.style.cssText = ""; }); };
  async function run(q, id) { // one trip through the graph; a newer trip stops this one
    const old = () => id !== turn, r = classify(q), [go, text] = readSection(r), pause = (ms) => still.matches ? null : wait(ms); clear(); out.textContent = "";
    light("start"); await pause(160); if (old()) return; await flow("in", 260); if (old()) return;
    light("classify"); await pause(420); if (old()) return; await flow(`to-${r.node}`, 480); if (old()) return;
    light(r.node); await pause(300); if (old()) return; await flow(`from-${r.node}`, 420); if (old()) return;
    light("answer"); out.innerHTML = `<b>${r.node[0].toUpperCase() + r.node.slice(1)}</b><span></span>`; const s = $("span", out);
    if (still.matches || mine) s.textContent = text; else for (const w of text.split(" ")) { s.textContent += `${w} `; await wait(28); if (old()) return; }
    out.insertAdjacentHTML("beforeend", ` <a href="${go[0] === "#" ? go : "#work"}"${go[0] === "#" ? "" : ` data-case="${go}"`}>${go[0] === "#" ? "See the section" : "Open the project"}</a>`);
  }
  async function demo() {
    const id = ++turn; if (still.matches) { field.placeholder = DEMO[0]; return run(DEMO[0], id); }
    for (let i = 0; id === turn; i = (i + 1) % DEMO.length) {
      while (!seen && id === turn) await wait(300);
      field.placeholder = ""; for (const c of DEMO[i]) { if (id !== turn) return; field.placeholder += c; await wait(34); }
      await wait(250); if (id !== turn) return; await run(DEMO[i], id); await wait(3400);
    }
  }
  const ask = (q) => { mine = true; out.setAttribute("aria-live", "polite"); field.value = q; run(q, ++turn); };
  const stop = () => { if (!mine) { mine = true; turn++; clear(); out.textContent = "Type a question, or choose a topic."; field.placeholder = "Ask anything about me"; } };
  field.onfocus = stop; $("#g-form").onsubmit = (e) => { e.preventDefault(); const q = field.value.trim(); if (q) ask(q); else field.focus(); };
  box.onclick = (e) => { const n = e.target.closest("[data-ask]"); if (n) ask(ASK[n.dataset.ask]); };
  box.onkeydown = (e) => { const n = e.target.closest("[data-ask]"); if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); ask(ASK[n.dataset.ask]); } };
  out.onclick = (e) => { const c = e.target.closest("[data-case]"); if (c) { e.preventDefault(); openCase(c.dataset.case); } };
  const draw = () => { turn++; box.innerHTML = graphArt(phone.matches); if (mine) { if (field.value) run(field.value, turn); } else demo(); };
  onScreen(box, (v) => { seen = v; }, { threshold: 0.4 }); phone.addEventListener("change", draw); still.addEventListener("change", draw); draw(); enter($("#route"), { opacity: 0, transform: "translateY(24px)" }, 900, 150);
}

/* ---------- search window ---------- */
const jump = (id) => () => $(id).scrollIntoView();
const ACTIONS = [
  ...PROJECTS.map((p) => ({ g: "Projects", t: p.name, k: p.kind, d: p.blurb, c: p.tint[0] === "#0f3f4c" ? ["#58c8e2", "#0f3f4c"] : [p.accent, p.tint[0]], run: () => openCase(p.id) })),
  ...[["Home", "#top", "Back to the opening screen"], ["Why an engineer", "#story", "From an easy demo to a safe product"], ["Work", "#work", "Projects I built, and concepts I'm exploring"], ["About", "#about", "Who I am, with a badge to flip"], ["Experience", "#experience", "Internships and education"], ...(WRITING.length ? [["Writing", "#writing", "Engineering notes"]] : []), ["Explore", "#explore", "Ask a question, or leave a note"], ["Contact", "#contact", "Start a conversation"]].map(([t, h, d]) => ({ g: "Sections", t, k: "Section", d, c: ["#8d8a86", "#2b2b2f"], run: jump(h) })),
  { g: "Actions", t: "Ask this site", k: "Action", d: "Search the page with a question", c: ["#58c8e2", "#125a86"], run: () => openAsk() }, { g: "Actions", t: "Copy email", k: "Action", d: SITE.email, c: ["#ff7fa6", "#a32857"], run: () => copyMail() },
  { g: "Actions", t: "Switch theme", k: "Action", d: "Swap light and dark", c: ["#ffb35c", "#5a2f12"], run: () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark") }, { g: "Actions", t: "Toggle sound", k: "Action", d: "Soft clicks as you use the site", c: ["#c9dc5e", "#4f7a1c"], run: toggleSound }
];
let hits = [], sel = 0;
function drawMenu() {
  const q = $("#q").value.trim().toLowerCase(); hits = ACTIONS.filter((a) => `${a.t} ${a.k} ${a.d}`.toLowerCase().includes(q)); sel = Math.max(0, Math.min(sel, hits.length - 1)); let g = "";
  $("#hits").innerHTML = hits.map((a, i) => `${a.g !== g ? `<h4>${(g = a.g)}</h4>` : ""}<button data-hit="${i}" class="${i === sel ? "sel" : ""}">${esc(a.t)}<small>${esc(a.k)}</small></button>`).join("") || "<p>Nothing matches. Try a project name or a section.</p>"; peek(); $("#hits .sel")?.scrollIntoView({ block: "nearest" });
}
const peek = () => { const a = hits[sel]; $("#peek").innerHTML = a ? `<div class="shot" style="--a:${a.c[0]};--b:${a.c[1]}">${esc(a.t)}</div><p>${esc(a.d)}</p>` : ""; };
function openMenu() { $("#q").value = ""; sel = 0; drawMenu(); if (!$("#menu").open) $("#menu").showModal(); $("#q").focus(); }
const choose = (i) => { const a = hits[i]; if (a) { $("#menu").close(); a.run(); } };
$("#search").onclick = openMenu; $("#q").oninput = () => { sel = 0; drawMenu(); };
$("#q").onkeydown = (e) => { if (e.key === "ArrowDown") sel++; else if (e.key === "ArrowUp") sel--; else if (e.key === "Enter") { e.preventDefault(); return choose(sel); } else return; e.preventDefault(); drawMenu(); };
$("#hits").onclick = (e) => { const b = e.target.closest("[data-hit]"); if (b) choose(+b.dataset.hit); };
$("#hits").onpointermove = (e) => { const b = e.target.closest("[data-hit]"); if (b && +b.dataset.hit !== sel) { $("#hits .sel")?.classList.remove("sel"); b.classList.add("sel"); sel = +b.dataset.hit; peek(); } };
addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (!$("dialog[open]")) openMenu(); } });

/* ---------- contact, footer, theme ---------- */
$("#core").innerHTML = coreArt(); whileVisible($("#field"), neurons($("#field"), $("#core"))); $("#year").textContent = new Date().getFullYear();
$("#mail").href = `mailto:${SITE.email}`; $("#copy").textContent = SITE.email;
async function copyMail() { const b = $("#copy"); try { await navigator.clipboard.writeText(SITE.email); b.textContent = "Copied"; } catch { b.textContent = SITE.email; getSelection().selectAllChildren(b); return; } setTimeout(() => { b.textContent = SITE.email; }, 1800); }
$("#copy").onclick = copyMail;
const light = matchMedia("(prefers-color-scheme: light)");
let theme = "dark"; try { theme = localStorage.getItem("p2-theme") || "dark"; } catch {}
const markTheme = () => $$("#theme button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.t === theme)), applyTheme = () => { document.documentElement.dataset.theme = theme === "system" ? (light.matches ? "light" : "dark") : theme; markTheme(); };
function setTheme(t) { theme = t; try { localStorage.setItem("p2-theme", t); } catch {} if (document.startViewTransition && !still.matches && !document.hidden) document.startViewTransition(applyTheme).ready.catch(() => {}); else applyTheme(); }
$("#theme").onclick = (e) => { const t = e.target.dataset.t; if (t) setTheme(t); }; light.addEventListener("change", applyTheme); markTheme();
$("#giant").innerHTML = [...SITE.name].map((c) => `<span>${c}</span>`).join("");
$("#footer").addEventListener("focusin", () => { if (scrollY + innerHeight < document.documentElement.scrollHeight - 8) scrollTo(0, document.documentElement.scrollHeight); });
if (!still.matches) { // the giant name rises letter by letter with the scroll
  const L = $$("#giant span"); let q = false; const rise = () => { q = false; const left = document.documentElement.scrollHeight - innerHeight - scrollY; if (left > innerHeight) return; const p = 1 - Math.min(1, left / 380); L.forEach((s, i) => { const t = Math.max(0, Math.min(1, p * 1.7 - i * 0.075)); s.style.transform = `translateY(${(1 - t) ** 2 * 105}%)`; }); };
  addEventListener("scroll", () => { if (!q) { q = true; requestAnimationFrame(rise); } }, { passive: true }); addEventListener("resize", rise); rise();
}

/* ---------- phones and tablets: a thumb bar, and swiping between case studies ---------- */
if (matchMedia("(pointer: coarse)").matches) {
  const bar = $("#thumb"), page = "https://yashpatel.work/"; document.documentElement.classList.add("touch"); bar.hidden = false; let hero = true, end = false; const set = () => bar.classList.toggle("up", !hero && !end);
  onScreen($(".hero"), (v) => { hero = v; set(); }, { rootMargin: "-40% 0px 0px 0px" }); onScreen($("#contact"), (v) => { end = v || $("#contact").getBoundingClientRect().top < 0; set(); });
  $("#th-ask").onclick = () => openAsk();
  $("#th-save").onclick = () => { // a contact card the phone can add to its address book
    const [first, last] = SITE.name.split(" "), card = ["BEGIN:VCARD", "VERSION:3.0", `N:${last};${first};;;`, `FN:${SITE.name}`, `TITLE:${SITE.role}`, `EMAIL;TYPE=INTERNET:${SITE.email}`, `URL:${page}`, `URL:${SITE.linkedin}`, "END:VCARD"].join("\r\n"), a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([card], { type: "text/vcard" })); a.download = "Yash-Patel.vcf"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  $("#th-share").onclick = async () => { const t = $("#th-share span"); try { if (navigator.share) return await navigator.share({ title: `${SITE.name}, ${SITE.role}`, url: page }); await navigator.clipboard.writeText(page); t.textContent = "Link copied"; setTimeout(() => { t.textContent = "Share"; }, 1800); } catch {} };
  const sheet = $("#sheet"); let from = null;
  sheet.addEventListener("touchstart", (e) => { const p = e.touches[0]; from = e.touches.length > 1 || e.target.closest(".try, .pic.wide, input") || p.clientX < 28 || p.clientX > innerWidth - 28 ? null : [p.clientX, p.clientY, performance.now()]; }, { passive: true });
  sheet.addEventListener("touchend", (e) => { if (!from) return; const p = e.changedTouches[0], dx = p.clientX - from[0], dy = p.clientY - from[1]; if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2 || performance.now() - from[2] > 700) return; const i = PROJECTS.findIndex((x) => x.id === sheet.dataset.id), n = PROJECTS.length; buzz(12); openCase(PROJECTS[(i + (dx < 0 ? 1 : n - 1)) % n].id); enter($(".media", sheet), { transform: `translateX(${dx < 0 ? 60 : -60}px)`, opacity: 0 }, 420); });
}

/* ---------- shared clicks and scroll reveals ---------- */
document.addEventListener("click", (e) => { const o = e.target.closest("[data-open]"), a = e.target.closest("[data-q]"); if (o) openCase(o.dataset.open); else if (a) openAsk(a.dataset.q); else if (e.target.closest("[data-close]")) e.target.closest("dialog").close(); else if (e.target.matches("dialog")) e.target.close(); });
$$(".toys, #contact").forEach((s) => once(s, () => s.classList.add("seen")));
{ const o = new IntersectionObserver((es) => es.filter((e) => e.isIntersecting).forEach((e, i) => { o.unobserve(e.target); enter(e.target, { opacity: 0, transform: "translateY(14px)" }, 750, i * 70); }), { rootMargin: "0px 0px -6% 0px" }); $$(".tile, .title, .shell, .copy > *, .job, .post, #contact > :not(canvas)").forEach((x) => { if (x.getBoundingClientRect().top > innerHeight) o.observe(x); }); }
