// Every picture on the site is drawn here. No image files.
const still = matchMedia("(prefers-reduced-motion: reduce)");
const rand = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const iso = (x, y, z = 0, s = 20) => [(x - y) * 0.866 * s, (x + y) * 0.5 * s - z * s];
const poly = (pts, cls) => `<path class="${cls}" d="M${pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}Z"/>`;
// A box standing on (x, y) with its base at height z.
function box(x, y, z, w, d, h, s, cls = "") {
  const p = (a, b, c) => iso(x + a, y + b, z + c, s);
  return poly([p(0, d, 0), p(w, d, 0), p(w, d, h), p(0, d, h)], `f l ${cls}`) + poly([p(w, 0, 0), p(w, d, 0), p(w, d, h), p(w, 0, h)], `f r ${cls}`) + poly([p(0, 0, h), p(w, 0, h), p(w, d, h), p(0, d, h)], `f t ${cls}`);
}

/* ---------- opening screen: a question travels to the part of the page that answers it. Solid lines always run, dashed lines are a choice. ---------- */
const NODES = ["about", "education", "experience", "projects", "skills", "contact"];
const NODE_ICON = {
  about: '<circle cx="8" cy="5" r="2.8"/><path d="M2.500 14c.6-3 2.600-4.400 5.500-4.400s4.900 1.400 5.500 4.400"/>',
  education: '<path d="M1 6l7-3.200L15 6l-7 3.200zM4 7.600v3.600c2.400 1.700 5.600 1.700 8 0V7.600"/>',
  experience: '<rect x="1.800" y="5" width="12.400" height="8.600" rx="1.800"/><path d="M5.600 5V3.400h4.800V5M1.800 9h12.400"/>',
  projects: '<path d="M8 1.600l6 3.200v6.400l-6 3.200-6-3.200V4.800zM2 4.800l6 3.200 6-3.200M8 8v6.400"/>',
  skills: '<path d="M8 1.500l1.700 4.800L14.500 8l-4.800 1.700L8 14.500l-1.700-4.800L1.500 8l4.800-1.700z"/>',
  contact: '<rect x="1.500" y="3.200" width="13" height="9.800" rx="1.800"/><path d="M2 4.400l6 4.600 6-4.600"/>'
};
function graphArt(phone) {
  const step = phone ? 46 : 38, h = phone ? 38 : 31, mid = (step * 5 + h) / 2 + 1, H = step * 5 + h + 6;
  // [x, y centre, width, height]
  const B = phone
    ? { start: [1, mid - 84, 84, 36], classify: [1, mid, 84, 52], answer: [284, mid, 75, 40] }
    : { start: [1, mid, 96, 40], classify: [158, mid, 128, 48], answer: [648, mid, 110, 44] };
  const nx = phone ? 124 : 372, nw = phone ? 126 : 158;
  const right = (k) => [B[k][0] + B[k][2], B[k][1]];
  const curve = ([x0, y0], [x1, y1]) => { const m = (x0 + x1) / 2; return y0 === y1 ? `M${x0} ${y0}H${x1}` : `M${x0} ${y0}C${m} ${y0} ${m} ${y1} ${x1} ${y1}`; };
  const edges = [["in", phone ? `M43 ${mid - 66}V${mid - 32}` : curve(right("start"), [B.classify[0] - 6, mid])]];
  NODES.forEach((n, i) => { const y = i * step + h / 2 + 1; edges.push([`to-${n}`, curve(right("classify"), [nx - 6, y]), 1], [`from-${n}`, curve([nx + nw, y], [B.answer[0] - 6, mid])]); });
  const key = (x, y, w, hh, r) => `<rect class="g-lip" x="${x}" y="${y + 3}" width="${w}" height="${hh}" rx="${r}"/><rect class="g-top" x="${x}" y="${y}" width="${w}" height="${hh}" rx="${r}"/><path class="g-shine" d="M${x + r} ${y + 0.8}H${x + w - r}"/>`;
  const node = (k, lines) => { const [x, y, w, hh] = B[k]; return `<g class="g-node g-main" data-n="${k}">${key(x, y - hh / 2, w, hh, k === "classify" ? 15 : hh / 2)}${lines.map((t, i) => `<text x="${x + w / 2}" y="${y + 5 + (i - (lines.length - 1) / 2) * 17}" text-anchor="middle">${t}</text>`).join("")}</g>`; };
  return `<svg viewBox="0 0 ${phone ? 360 : 760} ${H}">${edges.map(([, p, cond]) => `<path class="g-edge${cond ? " g-cond" : ""}" d="${p}"/>`).join("")}${edges.map(([k, p]) => `<path class="g-run" data-e="${k}" pathLength="1" d="${p}"/>`).join("")}
    ${node("start", ["You ask"])}${node("classify", phone ? ["Finds", "the topic"] : ["Finds the topic"])}${node("answer", ["Answer"])}
    ${NODES.map((n, i) => { const y = i * step + 1; return `<g class="g-node g-pick" data-n="${n}" data-ask="${n}" role="button" tabindex="0" aria-label="Ask about ${n}">${key(nx, y, nw, h, h / 2)}<g class="g-icon" transform="translate(${nx + 15} ${y + h / 2 - 8})">${NODE_ICON[n]}</g><text x="${nx + 40}" y="${y + h / 2 + 5}">${n[0].toUpperCase() + n.slice(1)}</text></g>`; }).join("")}</svg>`;
}

/* ---------- isometric drawings ---------- */
// A small keyboard. Rows run down to the right; each key is [label, width, what it types].
const KEYS = [
  [0, ..."QWERTYUIOP"], [0.3, ..."ASDFGHJKL", ["", 0.9, "Backspace"]], [0, ["", 1.25, "Shift"], ..."ZXCVBNM", ["", 1.95, "Enter"]], [0, ["", 1.25, "Control"], ["", 1, "Alt"], ["", 5.15, " "], ["", 1, "AltGraph"], ["", 1.95, "ArrowRight"]]
];
function keyboardArt() {
  const s = 20.5, M = (x, y, z) => { const [X, Y] = iso(x, y, z, s); return `matrix(.866 .5 -.866 .5 ${X.toFixed(2)} ${Y.toFixed(2)})`; }, pts = (...p) => "M" + p.map(([x, y, z]) => iso(x, y, z, s).map((n) => n.toFixed(1)).join(" ")).join("L") + "Z";
  const plate = (x, y, z, w, d, r, c) => `<rect class="${c}" width="${(w * s).toFixed(1)}" height="${(d * s).toFixed(1)}" rx="${r}" transform="${M(x, y, z)}"/>`;
  let keys = "";
  KEYS.forEach(([off, ...row], j) => { let x = off; row.forEach((k) => {
    const [t, w, code] = Array.isArray(k) ? k : [k, 1, k.toLowerCase()], g = 0.07, i = 0.12, h = 0.36, a = x + g, b = j + g, W = w - 2 * g, D = 1 - 2 * g, top = [a + i, b + i, h, W - 2 * i, D - 2 * i];
    keys += `<g class="cell${code === "Enter" ? " enter" : ""}" data-k="${esc2(code)}" data-x="${(x + w / 2).toFixed(2)}" data-y="${j + 0.5}"><path class="kb-side" d="${pts([a, b + D, 0], [a + W, b + D, 0], [a + W, b, 0], [top[0] + top[3], top[1], h], [top[0], top[1], h], [top[0], top[1] + top[4], h])}"/>${plate(...top, 4, "kb-top")}${code === "Enter" ? `<path class="kb-ret" transform="${M(top[0], top[1], h)}" d="M${top[3] * s - 9} 3.500v5H9m4-3.500L9 8.500l4 3.500"/>` : ""}</g>`; x += w;
  }); });
  const L = 10.36, D = 4, e = 0.34; // the case
  return `${plate(-e, -e, -0.62, L + 2 * e, D + 2 * e, 9, "kb-case low")}<path class="kb-wall" d="${pts([-e + 0.15, D + e - 0.1, -0.62], [L + e - 0.1, D + e - 0.1, -0.62], [L + e - 0.1, -e + 0.15, -0.62], [L + e - 0.1, -e + 0.15, 0], [L + e - 0.1, D + e - 0.1, 0], [-e + 0.15, D + e - 0.1, 0])}"/>${plate(-e, -e, 0, L + 2 * e, D + 2 * e, 9, "kb-case")}${plate(-0.06, -0.06, 0, L + 0.12, D + 0.12, 4, "kb-well")}${keys}`;
}
const esc2 = (t) => t.replace(/"/g, "&quot;");
// "How I work": one strip of paper with a rolling fold. Brief at the far end, evals over the fold, results at the near end.
// u runs along the strip, v across it. `t` goes from 0 (resting) to 1 (hovered).
function ribbon(svg) {
  const S = 29, U = 13.6, V = 4.7, N = 68, f = (n) => n.toFixed(1), C = Math.cos(Math.PI / 6);
  let mid = 7, amp = 1.9; const W = 5.4;
  const z = (u) => { const k = (u - mid) / W + 0.5; return (k > 0 && k < 1 ? amp * Math.sin(Math.PI * k) ** 2 : 0) + 0.75 * Math.min(1, Math.max(0, (u - mid + 1) / 3.6)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (u - mid + 1) / 3.6))); };
  const P = (u, v, h = 0) => [42 + (u + v) * C * S, 236 + (v - u) * 0.5 * S - (z(u) + h) * S], M = (...p) => "M" + p.map((q) => q.map(f).join(" ")).join("L");
  const along = (u0, u1, v) => { const n = Math.max(2, Math.ceil((u1 - u0) * 5)); return M(...Array.from({ length: n + 1 }, (_, i) => P(u0 + (u1 - u0) * i / n, v))); };
  const LINES = [[10.3, 12.7, 1.75], [10.3, 12.3, 2.2], [10.3, 12.6, 2.65], [10.3, 11.6, 3.1], [5.0, 5.75, 1.15], [5.0, 5.6, 2.05], [5.0, 5.75, 2.95]], TICKS = [1.15, 2.05, 2.95], BARS = [[0.75, 0.95], [1.95, 1.65], [3.15, 2.6]];
  const words = [["SPEC", 10.3, 4.05], ["EVALS", 5.15, 4.15], ["SHIPPED", 1.6, 4.2], ["V1", 0.95, 2.75], ["V2", 2.15, 2.75], ["V3", 3.35, 2.75]];
  svg.innerHTML = `<path class="under"/>${Array.from({ length: N }, () => '<path class="strip"/>').join("")}<path class="hem"/><path class="brief"/>${LINES.map(() => '<path class="ln"/>').join("")}${TICKS.map((_, i) => `<path class="tk" pathLength="1" style="--i:${i}"/>`).join("")}${words.map(([w]) => `<text>${w}</text>`).join("")}<g class="mark"><use href="#logo" width="26" height="26"/></g><defs><clipPath id="fill"><rect class="lv" x="0" y="0" width="560" height="330"/></clipPath></defs>${BARS.map(([, h], i) => `<g class="b">${"<path/>".repeat(3)}</g>`).join("")}<g class="b hot" clip-path="url(#fill)">${"<path/>".repeat(3)}</g>`;
  const all = (q) => [...svg.querySelectorAll(q)], strips = all(".strip"), lines = all(".ln"), ticks = all(".tk"), texts = all("text"), bars = all(".b"), under = svg.querySelector(".under"), hem = svg.querySelector(".hem"), brief = svg.querySelector(".brief"), mark = svg.querySelector(".mark");
  const tilt = (u, v, k = 1) => { const p = P(u, v), dz = (z(u + 0.05) - z(u - 0.05)) / 0.1; return `matrix(${(C * k).toFixed(3)} ${(-(0.5 + dz) * k).toFixed(3)} ${(C * k).toFixed(3)} ${(0.5 * k).toFixed(3)} ${f(p[0])} ${f(p[1])})`; };
  const cube = (g, u, v, h) => { const w = 0.78, q = (a, b, c) => { const p = P(u, v); return [p[0] + (a + b) * C * S, p[1] + (b - a) * 0.5 * S - c * S]; }, set = (i, ...p) => g.children[i].setAttribute("d", M(...p) + "Z"); set(0, q(0, 0, 0), q(0, w, 0), q(0, w, h), q(0, 0, h)); set(1, q(0, w, 0), q(w, w, 0), q(w, w, h), q(0, w, h)); set(2, q(0, 0, h), q(0, w, h), q(w, w, h), q(w, 0, h)); };
  return (t) => {
    mid = 7 - t * 0.55; amp = 1.9 + t * 0.3;
    for (let i = 0; i < N; i++) { const u1 = U - U * i / N, u0 = U - U * (i + 1) / N, dz = (z(u1) - z(u0)) / (u1 - u0); strips[i].setAttribute("d", M(P(u0 - 0.03, 0), P(u1, 0), P(u1, V), P(u0 - 0.03, V)) + "Z"); strips[i].style.setProperty("--l", `${f(Math.max(4, Math.min(100, 46 + dz * 40)))}%`); }
    const edge = Array.from({ length: 61 }, (_, i) => P(U * i / 60, V)), low = (u) => [P(u, V)[0], 236 + (V - u) * 0.5 * S + 7];
    under.setAttribute("d", M(...edge, low(U), low(0)) + "Z"); hem.setAttribute("d", M(...edge));
    brief.setAttribute("d", M(P(10.3, 0.65), P(12.9, 0.65), P(12.9, 1.15), P(10.3, 1.15)) + "Z");
    lines.forEach((l, i) => l.setAttribute("d", along(...LINES[i])));
    ticks.forEach((k, i) => k.setAttribute("d", M(P(5.92, TICKS[i] - 0.06), P(5.98, TICKS[i] + 0.2), P(6.42, TICKS[i] + 0.02))));
    texts.forEach((e, i) => e.setAttribute("transform", tilt(words[i][1], words[i][2])));
    mark.setAttribute("transform", tilt(0.35, 3.1));
    BARS.forEach(([u, h], i) => cube(bars[i], u, 1.15, h)); cube(bars[3], ...[BARS[2][0], 1.15, BARS[2][1]]);
  };
}

const LAYERS = ["Monitoring", "Guardrails", "Evals", "Retrieval", "Agent design"];
// "What you get": a closed chip that opens into five floating layers. CSS moves the layers; see #stack in style.css.
function stackArt() {
  const A = 66, R = 17, T = 9, X = 0.866 * (2 * (A - R) + R * Math.SQRT2), M = "matrix(.866 .5 -.866 .5 0 0)";
  const slab = (cls = "", k = 1) => { const r = (c, y, a = A, q = R) => `<g transform="translate(0 ${y}) scale(${k})"><rect class="${c}" x="${-a}" y="${-a}" width="${a * 2}" height="${a * 2}" rx="${q}" transform="${M}"/></g>`; return `${r("side", T)}<rect class="side rim" x="${-X * k}" y="0" width="${X * 2 * k}" height="${T}"/>${r("face " + cls, 0)}${r("inner", 0, A - 9, R - 5)}`; };
  return LAYERS.map((n, i) => [n, i]).reverse().map(([n, i]) => {
    const right = i % 2 === 0, d = right ? 1 : -1;
    return `<g class="layer${i === 2 ? " seam" : ""}" style="--o:${i - 2};--d:${4 - i}"><g class="lift">${slab()}${i === 0 ? `<g transform="scale(1.22 .71)"><use href="#logo" x="-25" y="-25" width="50" height="50"/></g>` : ""}</g><g class="tagged" style="--x:${-d * 14}px"><path class="lead-l" d="M${d * 74} 4h${d * 20}"/><circle cx="${d * 74}" cy="4" r="2.2"/><text x="${d * 100}" y="9" text-anchor="${right ? "start" : "end"}">${n}</text></g></g>`;
  }).join("");
}
function coreArt() { // only the mark is drawn here; the living cell around it is painted on the canvas
  return `<g class="c-logo" transform="translate(-24 -24) scale(1.5)"><path d="M5.500 5.500l6.800 6.800" style="--n:var(--n0)"/><path d="M26.500 5.500l-6.800 6.800" style="--n:var(--n1)"/><path d="M16 21.500V27" style="--n:var(--n2)"/><path d="M16 10.200l5.800 5.800-5.800 5.800-5.800-5.800z"/><circle cx="5" cy="5" r="3.500" style="--n:var(--n0)"/><circle cx="27" cy="5" r="3.500" style="--n:var(--n1)"/><circle cx="16" cy="27.800" r="3.500" style="--n:var(--n2)"/></g>`;
}

/* ---------- contact: one living nerve cell, with the logo as its nucleus, and the web of cells that feeds it ---------- */
function neurons(canvas, heart) {
  const c = canvas.getContext("2d"), mouse = { x: -999, y: -999 }, TAU = Math.PI * 2, pace = 30; // about 30 redraws a second: plenty for a slow breath, and light on the graphics chip
  let w, h, R, dpr = 1, cells = [], links = [], roots = [], twigs = [], sparks = [], hits = [], energy = 0, next = 0, push = 0, pull = 0, last = -99, since = 9;
  canvas.parentElement.addEventListener("pointermove", (e) => { const b = canvas.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; });
  canvas.parentElement.addEventListener("pointerleave", () => { mouse.x = -999; });
  const halo = document.createElement("canvas"); halo.width = halo.height = 256; // one soft glow, reused everywhere
  const soften = () => { const g = halo.getContext("2d"), f = g.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 0.9], [0.18, 0.55], [0.42, 0.2], [0.7, 0.05], [1, 0]].forEach(([s, a]) => f.addColorStop(s, `rgba(255,118,62,${a})`)); g.fillStyle = f; g.clearRect(0, 0, 256, 256); g.fillRect(0, 0, 256, 256); }; soften(); halo.addEventListener("contextrestored", soften);
  const glow = (x, y, r, a) => { c.globalAlpha = Math.max(0, Math.min(1, a)); c.drawImage(halo, x - r, y - r, r * 2, r * 2); };
  const mix = (p, q, t) => `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * Math.max(0, Math.min(1, t)))).join()})`, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // a resting breath: in, a short hold, a slower way out, a pause
  const breathAt = (t) => { const p = (t % 5.4) / 5.4, s = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x); return p < 0.36 ? s(p / 0.36) : p < 0.44 ? 1 : p < 0.9 ? s(1 - (p - 0.44) / 0.46) : 0; };
  const bez = (a, m, b, u) => { const v = 1 - u; return [v * v * a[0] + 2 * v * u * m[0] + u * u * b[0], v * v * a[1] + 2 * v * u * m[1] + u * u * b[1]]; };

  function grow() {
    dpr = Math.min(2, devicePixelRatio); const box = canvas.getBoundingClientRect(), at = heart.getBoundingClientRect(), r = rand(29); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const gap = w < 760 ? 88 : 122, X = at.left + at.width / 2 - box.left, Y = at.top + at.height / 2 - box.top, text = [...canvas.parentElement.querySelectorAll("h2, .duo, .serif")].map((e) => { const b = e.getBoundingClientRect(); return [b.left - box.left, b.top - box.top, b.right - box.left, b.bottom - box.top]; });
    R = heart.clientWidth * 0.27; cells = [{ core: true, x: X, y: Y, px: X, py: Y, hit: 0, near: 0, dim: 1 }]; links = []; roots = []; sparks = []; hits = [];
    for (let n = 0; n < 1100; n++) {
      const x = -20 + r() * (w + 40), y = -10 + r() * (h + 20); if (cells.some((q) => Math.hypot(q.x - x, q.y - y) < (q.core ? R + gap * 0.62 : gap))) continue;
      const z = 0.6 + r() * 0.75, count = 5 + Math.floor(r() * 3), first = r() * TAU;
      const arms = Array.from({ length: count }, (_, i) => { const a = first + (i / count) * TAU + (r() - 0.5) * 0.5, l = (18 + r() * 20) * z, b = a + (r() - 0.5) * 0.9, tip = [Math.cos(b) * l, Math.sin(b) * l]; return { a, tip, mid: [Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.5], ends: [0.6, -0.5].map((s) => { const k = b + s + (r() - 0.5) * 0.4, m = (7 + r() * 9) * z; return [tip[0] + Math.cos(k) * m, tip[1] + Math.sin(k) * m]; }) }; });
      cells.push({ x, y, z, size: (3 + r() * 1.8) * z, arms, p: r() * TAU, v: 0.5 + r() * 0.5, px: x, py: y, hit: 0, near: 0, dim: text.some(([l, t, R2, b]) => x > l - 26 && x < R2 + 26 && y > t - 22 && y < b + 22) ? 0.3 : 1 });
    }
    cells.forEach((a, i) => !a.core && cells.map((b, j) => [Math.hypot(a.x - b.x, a.y - b.y), j]).filter(([, j]) => j && j !== i).sort((p, q) => p[0] - q[0]).slice(0, 3).forEach(([len, j]) => { if (len < gap * 1.9 && !links.some((l) => (l.a === i && l.b === j) || (l.a === j && l.b === i))) links.push({ a: i, b: j, bend: (r() - 0.5) * 0.5, p: r() * TAU }); }));
    // branches of the big cell: to the sides and up, so none of them crosses the words below
    cells.map((b, j) => [Math.hypot(b.x - X, b.y - Y), j, Math.atan2(b.y - Y, b.x - X)]).filter(([len, j, a]) => j && len < gap * 3.4 && Math.sin(a) < 0.42).sort((p, q) => p[0] - q[0]).forEach(([, j, a]) => { if (roots.length > 6 || roots.some((l) => Math.abs(turn(l.angle - a)) < 0.5)) return; const l = { a: j, b: 0, root: true, angle: a, bend: (r() - 0.5) * 0.36, p: r() * TAU }; roots.push(l); links.push(l); });
    twigs = Array.from({ length: 13 }, (_, i) => ({ a: (i / 13) * TAU + r() * 0.3, l: R * (0.34 + r() * 0.42), b: (r() - 0.5) * 0.8, p: r() * TAU })).filter((q) => roots.every((l) => Math.abs(turn(l.angle - q.a)) > 0.3));
    const queue = [0]; cells.forEach((q) => { q.to = null; q.far = -1; }); cells[0].far = 0; // the shortest way from every cell to the logo
    while (queue.length) { const i = queue.shift(); for (const l of links) { const j = l.a === i ? l.b : l.b === i ? l.a : -1; if (j > 0 && cells[j].far < 0) { cells[j].far = cells[i].far + 1; cells[j].to = l; queue.push(j); } } }
  }
  const fire = (i) => { if (cells[i]?.to && sparks.length < 12) { sparks.push({ at: i, l: cells[i].to, u: 0, hold: 0 }); cells[i].hit = 1; } };
  if (!still.matches) canvas.parentElement.addEventListener("pointerdown", (e) => { // tap anywhere to send a signal
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; cells.map((q, i) => [Math.hypot(q.x - x, q.y - y), i]).filter(([, i]) => cells[i].to).sort((p, q) => p[0] - q[0]).slice(0, 3).forEach(([, i], k) => setTimeout(() => fire(i), k * 120));
  });
  grow();

  function body(t, B) { // the soft outline of the big cell
    const X = cells[0].x, Y = cells[0].y, N = 84, size = R * (1 + B * 0.125 + push * 0.1), P = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU; let r = size * (1 + 0.03 * Math.sin(3 * a + t * 0.6) + 0.022 * Math.sin(5 * a - t * 0.8 + 1));
      for (const l of roots) { const d = turn(a - l.dir); r += R * 0.24 * Math.exp((-d * d) / 0.028); }
      for (const q of hits) { const d = turn(a - q.a); r += R * 0.13 * Math.exp((-d * d) / 0.3) * Math.sin(q.age * 10) * Math.exp(-q.age * 3.2); }
      P.push([X + Math.cos(a) * r, Y + Math.sin(a) * r]);
    }
    const path = new Path2D(), m = (i) => { const p = P[i % N], q = P[(i + 1) % N]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }; path.moveTo(...m(N - 1)); for (let i = 0; i < N; i++) path.quadraticCurveTo(...P[i], ...m(i)); path.closePath(); return path;
  }
  function branch(l) { // a branch that leaves the body thick and thins out as it reaches the next cell
    const q = cells[l.a], A = [cells[0].x, cells[0].y], C = [q.px, q.py], M = [l.mx, l.my], L = [], Q = [];
    for (let i = 0; i <= 26; i++) { const u = i / 26, p = bez(A, M, C, u), n = bez(A, M, C, Math.min(1, u + 0.01)), o = bez(A, M, C, Math.max(0, u - 0.01)), dx = n[0] - o[0], dy = n[1] - o[1], s = Math.hypot(dx, dy) || 1, far = Math.max(0, Math.hypot(p[0] - A[0], p[1] - A[1]) - R), k = 0.9 + R * 0.19 * Math.exp(-far / (R * 0.62)) + Math.sin(far * 0.11 + l.p) * 0.35; L.push([p[0] - (dy / s) * k, p[1] + (dx / s) * k]); Q.push([p[0] + (dy / s) * k, p[1] - (dx / s) * k]); }
    const path = new Path2D(); [...L, ...Q.reverse()].forEach((p, i) => (i ? path.lineTo(...p) : path.moveTo(...p))); path.closePath(); return path;
  }

  const paint = (now) => {
    if (now && now > last && now - last < pace) return; const dt = Math.min(0.06, Math.max(0, (now - last) / 1000)); last = now; if (dpr !== Math.min(2, devicePixelRatio)) grow();
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, canvas.width, canvas.height); c.setTransform(dpr, 0, 0, dpr, 0, 0); // set every frame: the browser forgets it when graphics restart or the page moves to another screen
    c.lineCap = c.lineJoin = "round";
    const t = now / 1000, light = document.documentElement.dataset.theme === "light", ink = light ? "#4b4843" : "#c9c5bb", hot = light ? "#c2441a" : "#ff8a58", add = light ? "source-over" : "lighter", B = now ? breathAt(t) : 0.5, X = cells[0].x, Y = cells[0].y;
    if (now && now > next) { const far = cells.map((_, i) => i).filter((i) => cells[i].far > 1); if (far.length) fire(far[Math.floor(Math.random() * far.length)]); next = now + 700 + Math.random() * 900; }
    energy *= Math.exp(-dt * 0.95); pull += (-push * 120 - pull * 9) * dt; push += pull * dt; since += dt; hits = hits.filter((q) => (q.age += dt) < 1.6);
    const E = Math.min(1, 0.24 + B * 0.26 + energy * 0.6);
    heart.style.setProperty("--s", (1 + B * 0.1 + push * 0.1).toFixed(4)); [0, 1, 2].forEach((i) => { const x = since - 0.14 - i * 0.15; heart.style.setProperty(`--n${i}`, (x < 0 ? 0 : Math.exp(-x * 2.1)).toFixed(3)); });

    for (const q of cells) { // the whole web gives a little as the big cell fills
      if (q.core) continue; q.hit *= Math.exp(-dt * 2.6); const dx = q.x - X, dy = q.y - Y, d = Math.hypot(dx, dy) || 1, give = (B * 9 + push * 12) * Math.exp(-d / 300);
      q.px = q.x + (dx / d) * give + Math.sin(t * 0.35 * q.v + q.p) * 5 * q.z; q.py = q.y + (dy / d) * give + Math.cos(t * 0.3 * q.v + q.p) * 5 * q.z; q.near = Math.max(0, 1 - Math.hypot(q.px - mouse.x, q.py - mouse.y) / 170);
    }
    for (const l of links) { const a = cells[l.a], b = cells[l.b], sway = l.bend + Math.sin(t * 0.5 + l.p) * 0.05; l.mx = (a.px + b.px) / 2 - (b.py - a.py) * sway; l.my = (a.py + b.py) / 2 + (b.px - a.px) * sway; if (l.root) l.dir = Math.atan2(l.my - Y, l.mx - X); else { const wave = 0.5 + 0.5 * Math.sin(t * 0.8 + l.p); c.globalAlpha = (0.13 + wave * 0.13 + Math.max(a.near, b.near) * 0.22) * Math.min(a.dim, b.dim); c.strokeStyle = ink; c.lineWidth = 0.7 + wave * 0.6; c.beginPath(); c.moveTo(a.px, a.py); c.quadraticCurveTo(l.mx, l.my, b.px, b.py); c.stroke(); } }

    for (const q of cells) { // the small cells: one tapering shape each
      if (q.core) continue; const k = 1 + 0.06 * Math.sin(t * q.v + q.p) + q.hit * 0.14, lit = q.hit > 0.04, e = q.size * 0.75, s = new Path2D();
      for (const m of q.arms) { const nx = -Math.sin(m.a) * e, ny = Math.cos(m.a) * e, mx = q.px + m.mid[0] * k, my = q.py + m.mid[1] * k; s.moveTo(q.px + nx, q.py + ny); s.quadraticCurveTo(mx, my, q.px + m.tip[0] * k, q.py + m.tip[1] * k); s.quadraticCurveTo(mx, my, q.px - nx, q.py - ny); s.closePath(); }
      const a = (0.13 + q.z * 0.16 + q.near * 0.25) * q.dim; c.strokeStyle = c.fillStyle = ink; c.lineWidth = 0.7 * q.z; c.globalAlpha = a * 0.75; c.beginPath(); for (const m of q.arms) { c.moveTo(q.px, q.py); c.quadraticCurveTo(q.px + m.mid[0] * k, q.py + m.mid[1] * k, q.px + m.tip[0] * k, q.py + m.tip[1] * k); } for (const m of q.arms) for (const g of m.ends) { c.moveTo(q.px + m.tip[0] * k, q.py + m.tip[1] * k); c.lineTo(q.px + g[0] * k, q.py + g[1] * k); } c.stroke(); c.globalAlpha = a; c.fill(s, "nonzero"); c.beginPath(); c.arc(q.px, q.py, q.size * 1.15, 0, TAU); c.fill();
      if (lit) { c.fillStyle = c.strokeStyle = hot; c.globalAlpha = q.hit * 0.85 * q.dim; c.fill(s); c.stroke(); c.beginPath(); c.arc(q.px, q.py, q.size * 1.2, 0, TAU); c.fill(); c.globalCompositeOperation = add; glow(q.px, q.py, 34 * q.z, q.hit * 0.55 * q.dim); c.globalCompositeOperation = "source-over"; }
    }

    // the big cell
    c.globalCompositeOperation = add; glow(X, Y, R * (2.5 + B * 0.35 + energy * 0.7), (light ? 0.3 : 0.24) + E * 0.55); c.globalCompositeOperation = "source-over";
    const shape = body(t, B), arms = roots.map(branch), D = light ? [[255, 205, 176], [255, 132, 72], [226, 150, 116], [170, 92, 62], [120, 112, 102]] : [[74, 28, 14], [255, 128, 66], [34, 16, 12], [176, 58, 20], [150, 142, 132]];
    const fill = c.createRadialGradient(X, Y, 0, X, Y, R * 3.6); fill.addColorStop(0, mix(D[0], D[1], E)); fill.addColorStop(0.27, mix(D[2], D[3], E)); fill.addColorStop(0.42, mix(D[2], D[3], E * 0.8)); fill.addColorStop(1, mix(D[4], D[3], energy * 0.5));
    c.globalAlpha = 1; c.strokeStyle = mix(light ? [150, 84, 58] : [120, 62, 42], light ? [194, 68, 26] : [255, 168, 112], E); c.lineWidth = 2; c.stroke(shape);
    for (const q of twigs) { const a = q.a + Math.sin(t * 0.7 + q.p) * 0.05, r0 = R * (0.98 + B * 0.125), x0 = X + Math.cos(a) * r0, y0 = Y + Math.sin(a) * r0, x1 = X + Math.cos(a + q.b * 0.12) * (r0 + q.l), y1 = Y + Math.sin(a + q.b * 0.12) * (r0 + q.l); c.globalAlpha = 0.55; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.lineWidth = 0.8; c.beginPath(); for (const s of [0.5, -0.45]) { c.moveTo(x1, y1); c.lineTo(x1 + Math.cos(a + s) * q.l * 0.45, y1 + Math.sin(a + s) * q.l * 0.45); } c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = fill; arms.forEach((p) => c.fill(p)); c.fill(shape);
    c.save(); c.clip(shape); // inside: light spreads from where a signal came in, and small grains drift
    c.globalCompositeOperation = light ? "source-over" : "lighter"; for (const q of hits) { const p = Math.min(1, q.age / 0.55), r = R * (1.02 - p * 0.9); glow(X + Math.cos(q.a) * r, Y + Math.sin(q.a) * r, R * (0.75 + p * 0.9), Math.exp(-q.age * 2.4) * 0.95); }
    c.globalCompositeOperation = "source-over"; c.fillStyle = light ? "#fff4ec" : "#ffc39c"; for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * (0.05 + (i % 4) * 0.018) * (i % 2 ? 1 : -1), r = R * (0.6 + 0.34 * ((i * 0.618) % 1) + Math.sin(t * 0.5 + i) * 0.02); c.globalAlpha = 0.16 + 0.3 * E * (0.5 + 0.5 * Math.sin(t * 1.1 + i * 1.7)); c.beginPath(); c.arc(X + Math.cos(a) * r, Y + Math.sin(a) * r, 0.7 + (i % 3) * 0.45, 0, TAU); c.fill(); }
    const core = c.createRadialGradient(X, Y, R * 0.3, X, Y, R * 0.82), dark = light ? "112,34,8" : "18,6,3"; core.addColorStop(0, `rgba(${dark},${light ? 0.92 : 0.72})`); core.addColorStop(0.72, `rgba(${dark},${light ? 0.8 : 0.5})`); core.addColorStop(1, `rgba(${dark},0)`); c.globalAlpha = 1; c.fillStyle = core; c.beginPath(); c.arc(X, Y, R * 0.82, 0, TAU); c.fill(); c.restore();

    for (const s of sparks) { // a signal: a streak of light that waits a moment at each cell before it jumps on
      const from = cells[s.at], to = cells[s.l.a === s.at ? s.l.b : s.l.a], a = [from.px, from.py], b = [to.px, to.py], m = [s.l.mx, s.l.my], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, stopAt = to.core ? 1 - (R * 0.9) / len : 1;
      if (s.hold > 0) { s.hold -= dt; continue; } s.u = Math.min(stopAt, s.u + (dt * (to.core ? 330 : 270)) / len); const dim = Math.min(from.dim, to.dim) < 1 ? 0.6 : 1;
      c.globalCompositeOperation = add; c.strokeStyle = hot; c.lineCap = "butt"; let p = bez(a, m, b, s.u); glow(p[0], p[1], 20, 0.8 * dim);
      for (let k = 1; k <= 12; k++) { const u = s.u - (k * 5) / len; if (u < 0) break; const q = bez(a, m, b, u); c.globalAlpha = (1 - k / 13) ** 1.4 * dim; c.lineWidth = 3.2 * (1 - k / 15); c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); p = q; } c.lineCap = "round"; c.globalCompositeOperation = "source-over";
      if (s.u >= stopAt) { if (to.core) { energy = Math.min(1, energy + 0.5); pull += 2.6; since = 0; hits.push({ a: s.l.dir, age: 0 }); s.done = true; } else { to.hit = 1; s.at = cells.indexOf(to); s.l = to.to; s.u = 0; s.hold = 0.09; } }
    }
    sparks = sparks.filter((s) => !s.done); c.globalAlpha = 1;
  };
  const again = () => { grow(); last = -99; paint(still.matches ? 0 : performance.now()); };
  new ResizeObserver(again).observe(canvas); canvas.addEventListener("contextrestored", again);
  return paint;
}
