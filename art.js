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

/* ---------- opening screen: a LangGraph-style graph. Solid lines are normal edges, dashed lines are conditional edges. ---------- */
const NODES = ["about", "education", "experience", "projects", "skills", "contact"];
function graphArt(phone) {
  const step = phone ? 41 : 38, h = phone ? 31 : 29, mid = (step * 5 + h) / 2 + 1, H = step * 5 + h + 2;
  // [x, y centre, width, height]
  const B = phone
    ? { start: [0, mid - 78, 76, 26], classify: [0, mid, 82, 48], answer: [286, mid, 74, 34], end: [290, mid + 78, 66, 26] }
    : { start: [1, mid, 88, 30], classify: [136, mid, 104, 50], answer: [540, mid, 92, 36], end: [680, mid, 78, 30] };
  const nx = phone ? 132 : 338, nw = phone ? 106 : 124;
  const right = (k) => [B[k][0] + B[k][2], B[k][1]], left = (k) => [B[k][0], B[k][1]];
  const curve = ([x0, y0], [x1, y1]) => { const m = (x0 + x1) / 2; return y0 === y1 ? `M${x0} ${y0}H${x1}` : `M${x0} ${y0}C${m} ${y0} ${m} ${y1} ${x1} ${y1}`; };
  const down = (p, q) => `M${B[q][0] + B[q][2] / 2} ${B[p][1] + B[p][3] / 2}V${B[q][1] - B[q][3] / 2 - 7}`;
  const edges = [["in", phone ? down("start", "classify") : curve(right("start"), [B.classify[0] - 7, mid])], ["out", phone ? down("answer", "end") : curve(right("answer"), [B.end[0] - 7, mid])]];
  NODES.forEach((n, i) => { const y = i * step + h / 2 + 1; edges.push([`to-${n}`, curve(right("classify"), [nx - 7, y]), 1], [`from-${n}`, curve([nx + nw, y], [B.answer[0] - 7, mid])]); });
  const text = (x, y, t, c = "g-name") => `<text class="${c}" x="${x}" y="${y}" text-anchor="middle">${t}</text>`;
  const node = (k, t, sub) => { const [x, y, w, hh] = B[k], end = k === "start" || k === "end"; return `<g class="g-node${end ? " g-end" : ""}" data-n="${k}"><rect x="${x}" y="${y - hh / 2}" width="${w}" height="${hh}" rx="${end ? hh / 2 : 7}"/>${text(x + w / 2, y + (sub ? -2 : 4.5), t)}${sub ? text(x + w / 2, y + 14, sub, "g-sub") : ""}</g>`; };
  return `<svg viewBox="0 0 ${phone ? 360 : 760} ${H}"><defs><marker id="g-tip" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0l8 4-8 4z"/></marker></defs>
    ${edges.map(([, d, cond]) => `<path class="g-edge${cond ? " g-cond" : ""}" d="${d}" marker-end="url(#g-tip)"/>`).join("")}${edges.map(([k, d]) => `<path class="g-run" data-e="${k}" pathLength="1" d="${d}"/>`).join("")}
    ${node("start", "__start__")}${node("classify", "classify", "JEV step")}${node("answer", "answer")}${node("end", "__end__")}
    ${NODES.map((n, i) => `<g class="g-node g-pick" data-n="${n}" data-ask="${n}" role="button" tabindex="0" aria-label="Ask about ${n}"><rect x="${nx}" y="${i * step + 1}" width="${nw}" height="${h}" rx="7"/>${text(nx + nw / 2, i * step + h / 2 + 5.5, n)}</g>`).join("")}</svg>`;
}

/* ---------- isometric drawings ---------- */
function chipArt() {
  const s = 19, pins = Array.from({ length: 9 }, (_, i) => { const a = i * 0.8 - 3.2; return [[a, 3.6, a, 4.5], [5.2, a * 0.8, 6.1, a * 0.8]].map(([x, y, X, Y]) => { const p = iso(x, y, -0.5, s), q = iso(X, Y, -0.5, s); return `<path class="pin" d="M${p}L${q}"/>`; }).join(""); }).join("");
  let cells = "";
  for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) cells += `<g class="cell" data-x="${x}" data-y="${y}">${box(-4.3 + x * 1.48, -2.9 + y * 1.48, 0, 1.18, 1.18, 0.5, s, x === 1 && y === 1 ? "hot" : "")}</g>`;
  return pins + box(-5, -3.5, -0.6, 10, 7, 0.6, s, "slab") + cells;
}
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
function wingsArt() {
  const half = (m) => Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = m * (165 - t * 92), y = -52 + t * 92 + Math.sin(t * 3) * 6; return `<path pathLength="1" style="--i:${i}" d="M${m * 40} ${-14 + t * 32}C${m * 78} ${-34 + t * 40} ${m * (120 - t * 40)} ${-30 + t * 70} ${x.toFixed(1)} ${y.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${3.4 - t * 1.4}"/>`; }).join("");
  return `<g class="wing lft">${half(-1)}</g><g class="wing rgt">${half(1)}</g><circle class="orb" r="38"/><circle class="orb in" r="31"/><use href="#logo" x="-17" y="-17" width="34" height="34"/>`;
}

/* ---------- contact: rotating solids drawn with rings, dots and plus signs ---------- */
function neurons(canvas) { // a quiet web of nerve cells: links breathe, and now and then a signal crosses one
  const c = canvas.getContext("2d"), mouse = { x: -999, y: -999 }; let w, h, cells = [], links = [];
  canvas.parentElement.addEventListener("pointermove", (e) => { const b = canvas.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; });
  canvas.parentElement.addEventListener("pointerleave", () => { mouse.x = -999; });
  function grow() {
    const d = Math.min(2, devicePixelRatio); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * d; canvas.height = h * d; c.setTransform(d, 0, 0, d, 0, 0);
    const r = rand(29), gap = w < 760 ? 92 : 128; cells = []; links = [];
    for (let n = 0; n < 900; n++) {
      const x = -20 + r() * (w + 40), y = -10 + r() * (h + 20); if (cells.some((q) => Math.hypot(q.x - x, q.y - y) < gap)) continue;
      const size = 2.6 + r() * 2.6, arms = Array.from({ length: 5 + Math.floor(r() * 3) }, (_, i, all) => { const a = (i / 6) * 6.283 + r() * 0.8, l = 17 + r() * 20, bend = (r() - 0.5) * 0.9, tip = [Math.cos(a + bend) * l, Math.sin(a + bend) * l]; return { a, l, tip, mid: [Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.55], twigs: [0.55, -0.5].map((s) => { const b = a + bend + s + (r() - 0.5) * 0.4, m = 7 + r() * 9; return [tip[0] + Math.cos(b) * m, tip[1] + Math.sin(b) * m]; }) }; });
      cells.push({ x, y, size, arms, p: r() * 6.283, v: 0.5 + r() * 0.5, hot: r() < 0.2, px: 0, py: 0 });
    }
    cells.forEach((a, i) => cells.map((b, j) => [Math.hypot(a.x - b.x, a.y - b.y), j]).filter(([, j]) => j !== i).sort((p, q) => p[0] - q[0]).slice(0, 3).forEach(([len, j]) => { if (len < gap * 1.9 && !links.some((l) => (l.a === i && l.b === j) || (l.a === j && l.b === i))) links.push({ a: i, b: j, bend: (r() - 0.5) * 0.5, p: r() * 6.283, v: 0.35 + r() * 0.45, every: 5 + r() * 9, off: r() * 14 }); }));
  }
  grow(); let last = -99;
  const paint = (now) => {
    if (now - last < 32 && now > last && now) return; last = now; c.clearRect(0, 0, w, h); c.lineCap = "round";
    const t = now / 1000, light = document.documentElement.dataset.theme === "light", ink = light ? "#4b4843" : "#c9c5bb", hot = light ? "#a83510" : "#ff7d4d";
    for (const q of cells) { q.px = q.x + Math.sin(t * 0.35 * q.v + q.p) * 5; q.py = q.y + Math.cos(t * 0.3 * q.v + q.p) * 5; q.near = Math.max(0, 1 - Math.hypot(q.px - mouse.x, q.py - mouse.y) / 170); }
    for (const l of links) {
      const a = cells[l.a], b = cells[l.b], dx = b.px - a.px, dy = b.py - a.py, breath = 0.5 + 0.5 * Math.sin(t * l.v * 2 + l.p), sway = l.bend + Math.sin(t * 0.5 + l.p) * 0.05, mx = (a.px + b.px) / 2 - dy * sway, my = (a.py + b.py) / 2 + dx * sway;
      c.globalAlpha = 0.1 + breath * 0.2 + Math.max(a.near, b.near) * 0.22; c.strokeStyle = ink; c.lineWidth = 0.6 + breath * 0.9; c.beginPath(); c.moveTo(a.px, a.py); c.quadraticCurveTo(mx, my, b.px, b.py); c.stroke();
      const s = ((t + l.off) % l.every) / 1.5; if (s < 1 && now) for (let k = 0; k < 7; k++) { const u = s - k * 0.018; if (u < 0) break; const v = 1 - u; c.globalAlpha = 0.6 * Math.sin(Math.PI * s) * (1 - k / 7); c.fillStyle = hot; c.beginPath(); c.arc(v * v * a.px + 2 * v * u * mx + u * u * b.px, v * v * a.py + 2 * v * u * my + u * u * b.py, 1.9 - k * 0.2, 0, 7); c.fill(); }
    }
    for (const q of cells) {
      const breath = 0.5 + 0.5 * Math.sin(t * q.v + q.p), k = 1 + breath * 0.07; c.strokeStyle = c.fillStyle = q.hot ? hot : ink;
      for (const m of q.arms) { const X = (v) => q.px + v[0] * k, Y = (v) => q.py + v[1] * k; c.globalAlpha = 0.16 + breath * 0.12 + q.near * 0.25; c.lineWidth = 1.5; c.beginPath(); c.moveTo(q.px, q.py); c.lineTo(X(m.mid), Y(m.mid)); c.stroke(); c.lineWidth = 0.8; c.beginPath(); c.moveTo(X(m.mid), Y(m.mid)); c.lineTo(X(m.tip), Y(m.tip)); for (const g of m.twigs) { c.moveTo(X(m.tip), Y(m.tip)); c.lineTo(X(g), Y(g)); } c.stroke(); }
      c.globalAlpha = 0.07 + breath * 0.06; c.beginPath(); c.arc(q.px, q.py, q.size * 3.2, 0, 7); c.fill(); c.globalAlpha = 0.42 + breath * 0.2 + q.near * 0.2; c.beginPath(); c.arc(q.px, q.py, q.size, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  };
  new ResizeObserver(() => { grow(); last = -99; paint(performance.now()); }).observe(canvas);
  return paint;
}
