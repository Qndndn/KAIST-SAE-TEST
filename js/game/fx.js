/* =========================================================
 * 새마을 RPG 원정 - 이펙트 엔진
 * 입자 / 도형 이펙트 / 화면 흔들림 / 섬광 / 확대 / 픽셀 글자
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { draw, hex } = RPG.px;
  const { clamp, lerp, rand, pick, canvas, ease } = RPG.util;

  /* ---------- 5x7 픽셀 글꼴 ---------- */
  const F = {
    A: "0E11111F111111", B: "1E11111E11111E", C: "0E11101010110E", D: "1E11111111111E", E: "1F10101E10101F", F: "1F10101E101010", G: "0E11101711110F", H: "1111111F111111", I: "0E04040404040E", J: "0702020202120C", K: "11121418141211", L: "1010101010101F", M: "111B1515111111", N: "11191513111111", O: "0E11111111110E", P: "1E11111E101010", Q: "0E11111115120D", R: "1E11111E141211", S: "0F10100E01011E", T: "1F040404040404", U: "1111111111110E", V: "11111111110A04", W: "11111115151B11", X: "11110A040A1111", Y: "11110A04040404", Z: "1F01020408101F",
    0: "0E11131519110E", 1: "040C040404040E", 2: "0E11010608101F", 3: "1F02040201110E", 4: "02060A121F0202", 5: "1F101E0101110E", 6: "0608101E11110E", 7: "1F010204080808", 8: "0E11110E11110E", 9: "0E11110F01020C",
    "!": "04040404040004", "+": "0004041F040400", "-": "0000001F000000", "%": "18190204081303", "?": "0E110102040004", ".": "00000000000C0C", ":": "00040400040400", "/": "01010204081010", "(": "02040808080402", ")": "08040202020408",
  };
  const glyph = {}; for (const k in F) glyph[k] = F[k].match(/../g).map((h) => parseInt(h, 16));
  const textCache = new Map();
  function text(str, col = "#ffffff", sc = 1, ol = "#1a0f2e", col2) {
    str = String(str).toUpperCase();
    const key = [str, col, sc, ol, col2].join("|"); if (textCache.has(key)) return textCache.get(key);
    const w = (str.length * 6 + 1) * sc + 2, h = 9 * sc + 2, c = canvas(w, h), x = c.getContext("2d");
    const put = (dx, dy, fn) => { for (let i = 0; i < str.length; i++) { const g = glyph[str[i]]; if (!g) continue; for (let j = 0; j < 7; j++) for (let b = 0; b < 5; b++) if (g[j] & (16 >> b)) { x.fillStyle = fn(j); x.fillRect(1 + dx + (i * 6 + b + 0.5) * sc - 0.5 * sc + sc * 0.5 | 0, 1 + dy + j * sc, sc, sc); } } };
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 2]]) put(dx, dy + 1, () => ol);
    put(0, 1, (j) => (col2 && j >= 3 ? col2 : col));
    if (textCache.size > 400) textCache.clear();
    textCache.set(key, c); return c;
  }

  const fx = (RPG.fx = {
    parts: [], objs: [], shakeA: 0, shakeT: 0, flashA: 0, flashC: "#ffffff", dim: 0, dimTo: 0, dimC: "#05030f", zoom: 1, zoomTo: 1, zx: 0, zy: 0, lines: 0, bars: 0, barsTo: 0, invert: 0, t: 0, text,
    reset() { this.parts = []; this.objs = []; Object.assign(this, { shakeA: 0, flashA: 0, dim: 0, dimTo: 0, zoom: 1, zoomTo: 1, lines: 0, bars: 0, barsTo: 0, invert: 0 }); },
    shake(a) { this.shakeA = Math.max(this.shakeA, RPG.reducedMotion ? a * 0.25 : a); },
    flash(c = "#ffffff", a = 0.8) { this.flashC = c; this.flashA = RPG.reducedMotion ? a * 0.3 : a; },
    camera(z, x, y) { this.zoomTo = RPG.reducedMotion ? 1 + (z - 1) * 0.3 : z; if (x !== undefined) { this.zx = x; this.zy = y; } },
    add(o) { o.t = 0; o.layer = o.layer || "front"; this.objs.push(o); return o; },

    update(dt) {
      this.t += dt;
      const k = dt / 16.67;
      this.shakeA *= Math.pow(0.86, k); if (this.shakeA < 0.2) this.shakeA = 0;
      this.flashA *= Math.pow(0.84, k); if (this.flashA < 0.02) this.flashA = 0;
      this.dim += (this.dimTo - this.dim) * Math.min(1, 0.12 * k); this.zoom += (this.zoomTo - this.zoom) * Math.min(1, 0.16 * k); this.bars += (this.barsTo - this.bars) * Math.min(1, 0.18 * k);
      if (this.invert > 0) this.invert -= dt;
      const ps = this.parts; let n = 0;
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i]; p.t += dt; if (p.t >= p.life) continue;
        if (p.t >= 0) {
          const dr = Math.pow(p.drag, k); p.vx *= dr; p.vy = p.vy * dr + p.g * k;
          if (p.to) { const q = clamp(p.t / p.life, 0, 1), s = q * q * 0.25 * k; p.x += (p.to[0] - p.x) * s; p.y += (p.to[1] - p.y) * s; }
          p.x += p.vx * k; p.y += p.vy * k;
          if (p.floor !== undefined && p.y > p.floor) { p.y = p.floor; p.vy *= -0.42; p.vx *= 0.7; }
        }
        ps[n++] = p;
      }
      ps.length = Math.min(n, 900);
      this.objs = this.objs.filter((o) => { o.t += dt; if (o.update) o.update(dt, o); return o.t < o.life && !o.dead; });
    },
    /** 입자 폭발 */
    burst(x, y, o = {}) {
      const n = o.n || 14, cols = o.cols || ["#ffffff", "#ffe27a", "#ff8a4c"];
      for (let i = 0; i < n; i++) {
        const a = o.dir !== undefined ? o.dir + (Math.random() - 0.5) * (o.spread || 1) : Math.random() * 6.283, v = (o.v || 3) * (0.3 + Math.random() * 0.9);
        this.parts.push({ x: x + (Math.random() - 0.5) * (o.w || 0), y: y + (Math.random() - 0.5) * (o.h || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.sq || 1), g: o.g === undefined ? 0.12 : o.g, drag: o.drag || 0.95, life: (o.life || 500) * (0.5 + Math.random() * 0.8), t: -(o.delay || 0) * Math.random(), size: o.size || 2, cols, kind: o.kind || "sq", floor: o.floor, to: o.to, layer: o.layer || "front" });
      }
    },
    /** 한 점으로 빨려드는 입자 */
    gather(x, y, o = {}) {
      const n = o.n || 16, r = o.r || 50;
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = r * (0.6 + Math.random() * 0.7); this.parts.push({ x: x + Math.cos(a) * q, y: y + Math.sin(a) * q, vx: Math.cos(a + 1.6) * 0.7, vy: Math.sin(a + 1.6) * 0.7, g: 0, drag: 0.97, life: (o.life || 600) * (0.6 + Math.random() * 0.6), t: -Math.random() * (o.delay || 200), size: o.size || 2, cols: o.cols || ["#ffffff"], kind: "sq", to: [x, y], layer: o.layer || "front" }); }
    },
    ring(x, y, r, col = "#ffffff", life = 380, th = 3, sq = 1, layer) { return this.add({ life, layer, draw(c, k) { const e = 1 - (1 - k) ** 3; draw.ring(c, x, y, r * e, Math.max(1, th * (1 - k)), col, sq); } }); },
    /** 초승달 모양 참격 */
    slash(x, y, o = {}) {
      const { a = -0.6, len = 40, w = 7, col = "#ffffff", col2 = "#8ad4ff", life = 220, flip = 1 } = o;
      return this.add({ life, layer: o.layer, draw(c, k) {
        const s = clamp(k * 2.6, 0, 1), e = clamp((k - 0.35) / 0.65, 0, 1), n = Math.round(len * 1.5);
        for (let i = 0; i <= n; i++) { const q = i / n; if (q > s || q < e) continue; const b = Math.sin(q * Math.PI), th = a + (q - 0.5) * 2.1 * flip, R = len * 0.8, px = x + Math.cos(th) * R - Math.cos(a) * R * 0.75, py = y + Math.sin(th) * R - Math.sin(a) * R * 0.75, ww = Math.max(1, w * b * (1 - e * 0.6)); c.fillStyle = col2; c.fillRect(Math.round(px - ww / 2 - 1), Math.round(py - ww / 2 - 1), Math.ceil(ww + 2), Math.ceil(ww + 2)); }
        for (let i = 0; i <= n; i++) { const q = i / n; if (q > s || q < e) continue; const b = Math.sin(q * Math.PI), th = a + (q - 0.5) * 2.1 * flip, R = len * 0.8, px = x + Math.cos(th) * R - Math.cos(a) * R * 0.75, py = y + Math.sin(th) * R - Math.sin(a) * R * 0.75, ww = Math.max(1, w * 0.55 * b * (1 - e * 0.6)); c.fillStyle = col; c.fillRect(Math.round(px - ww / 2), Math.round(py - ww / 2), Math.ceil(ww), Math.ceil(ww)); }
      } });
    },
    /** 직선 일섬 */
    cut(x, y, o = {}) {
      const { a = -0.5, len = 70, w = 4, col = "#ffffff", col2 = "#c8a0ff", life = 260 } = o, dx = Math.cos(a), dy = Math.sin(a);
      return this.add({ life, layer: o.layer, draw(c, k) { const e = 1 - (1 - Math.min(1, k * 3)) ** 3, ww = w * (1 - k), L = len * e; for (let i = -L; i <= L; i++) { const b = (1 - Math.abs(i) / (L + 1)) * ww; if (b < 0.3) continue; const px = x + dx * i, py = y + dy * i; c.fillStyle = col2; c.fillRect(Math.round(px - b), Math.round(py - b), Math.ceil(b * 2), Math.ceil(b * 2)); } for (let i = -L; i <= L; i++) { const b = (1 - Math.abs(i) / (L + 1)) * ww * 0.5; if (b < 0.2) continue; c.fillStyle = col; c.fillRect(Math.round(x + dx * i - b), Math.round(y + dy * i - b), Math.max(1, Math.ceil(b * 2)), Math.max(1, Math.ceil(b * 2))); } } });
    },
    /** 광선. cols: 바깥→안쪽 */
    beam(x0, y0, x1, y1, o = {}) {
      const cols = o.cols || ["#6a3cff", "#a88cff", "#ffffff"], w = o.w || 16, life = o.life || 700, L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
      return this.add({ life, layer: o.layer, draw(c, k, t) {
        const g = clamp(k * 6, 0, 1), f = k > 0.75 ? 1 - (k - 0.75) * 4 : 1, len = L * g;
        c.save(); c.translate(Math.round(x0), Math.round(y0)); c.rotate(a);
        cols.forEach((col, i) => { const ww = Math.max(1, w * (1 - i / (cols.length + 0.3)) * f * (0.9 + Math.sin(t / 28 + i * 2) * 0.12)); c.fillStyle = col; for (let q = 0; q < len; q += 4) { const h = ww * (q < 10 ? 0.5 + q / 20 : 1) + Math.sin(q / 6 - t / 22 + i) * 1.6 * f; c.fillRect(q, -h / 2, 4, h); } });
        c.restore(); draw.glow(c, x0, y0, w * 1.6, cols[0], f); draw.glow(c, x0 + (x1 - x0) * g, y0 + (y1 - y0) * g, w * 2, cols[1], f);
      } });
    },
    /** 번개 */
    bolt(x0, y0, x1, y1, o = {}) {
      const col = o.col || "#fff8c0", col2 = o.col2 || "#6ad0ff", life = o.life || 240; let seed = 0, pts = [];
      const make = () => { const n = 9; pts = []; for (let i = 0; i <= n; i++) { const k = i / n, q = i === 0 || i === n ? 0 : (Math.random() - 0.5) * (o.jag || 22); pts.push([lerp(x0, x1, k) + q, lerp(y0, y1, k) + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? 0 : q)]); } };
      return this.add({ life, layer: o.layer, draw(c, k, t) { const s = Math.floor(t / 45); if (s !== seed || !pts.length) { seed = s; make(); } for (let i = 0; i + 1 < pts.length; i++) draw.line(c, ...pts[i], ...pts[i + 1], col2, k > 0.7 ? 1 : 4); for (let i = 0; i + 1 < pts.length; i++) draw.line(c, ...pts[i], ...pts[i + 1], col, k > 0.7 ? 1 : 2); } });
    },
    /** 튀어오르는 글자 (피해량, 판정) */
    pop(x, y, str, o = {}) {
      const im = text(str, o.col || "#ffffff", o.sc || 1, o.ol, o.col2), vx = o.vx === undefined ? rand(-0.4, 0.4) : o.vx, up = o.up || 20;
      return this.add({ life: o.life || 900, layer: "top", draw(c, k) { const e = k < 0.25 ? ease.outBack(k / 0.25) : 1, yy = y - up * e - (k > 0.7 ? (k - 0.7) * 14 : 0), s = o.big && k < 0.12 ? 1 + (1 - k / 0.12) * 0.8 : 1; if (k > 0.86 && Math.floor(k * 90) % 2) return; const w = im.width * s, h = im.height * s; c.drawImage(im, Math.round(x + vx * k * 34 - w / 2), Math.round(yy - h / 2), Math.round(w), Math.round(h)); } });
    },
    /** 현재 화면을 유리처럼 깨뜨림 */
    shatter(life = 1100) {
      const s = RPG.screen, snap = canvas(s.W, s.H); snap.getContext("2d").drawImage(s.buf, 0, 0);
      const nx = 7, ny = 5, P = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push([clamp((i / nx) * s.W + (i % nx ? rand(-14, 14) : 0), 0, s.W), clamp((j / ny) * s.H + (j % ny ? rand(-12, 12) : 0), 0, s.H)]);
      const tri = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = P[j * (nx + 1) + i], b = P[j * (nx + 1) + i + 1], d = P[(j + 1) * (nx + 1) + i], e = P[(j + 1) * (nx + 1) + i + 1]; for (const p of [[a, b, d], [b, e, d]]) { const cx = (p[0][0] + p[1][0] + p[2][0]) / 3, cy = (p[0][1] + p[1][1] + p[2][1]) / 3; tri.push({ p, cx, cy, vx: (cx - s.W / 2) * 0.018 + rand(-1, 1), vy: (cy - s.H / 2) * 0.012 - rand(0, 2), r: rand(-0.02, 0.02) }); } }
      return this.add({ life, layer: "top", draw(c, k, t) { const q = Math.max(0, t - 180) / 16.7; for (const g of tri) { c.save(); c.translate(g.cx + g.vx * q, g.cy + g.vy * q + 0.09 * q * q); c.rotate(g.r * q); c.beginPath(); g.p.forEach((v, i) => c[i ? "lineTo" : "moveTo"](v[0] - g.cx, v[1] - g.cy)); c.closePath(); c.clip(); c.drawImage(snap, -g.cx, -g.cy); c.strokeStyle = "#ffffff"; c.globalAlpha = 0.7; c.lineWidth = 1; c.stroke(); c.restore(); } } });
    },

    drawLayer(c, layer) {
      for (const o of this.objs) if (o.layer === layer) o.draw(c, clamp(o.t / o.life, 0, 1), o.t);
      for (const p of this.parts) {
        if (p.layer !== layer || p.t < 0) continue;
        const k = p.t / p.life, col = p.cols[Math.min(p.cols.length - 1, (k * p.cols.length) | 0)], s = Math.max(1, Math.round(p.size * (1 - k * 0.6)));
        if (p.kind === "glow") draw.glow(c, p.x, p.y, p.size * 3 * (1 - k * 0.5), col, 1 - k);
        else if (p.kind === "spark") { const L = Math.max(1, Math.hypot(p.vx, p.vy) * 1.6); draw.line(c, p.x, p.y, p.x - (p.vx / (Math.hypot(p.vx, p.vy) || 1)) * L, p.y - (p.vy / (Math.hypot(p.vx, p.vy) || 1)) * L, col); }
        else if (p.kind === "petal") { c.fillStyle = col; c.fillRect(Math.round(p.x), Math.round(p.y), Math.sin(p.t / 60 + p.x) > 0 ? s + 1 : 1, s); }
        else if (p.kind === "smoke") { c.globalAlpha = 0.55 * (1 - k); draw.disc(c, p.x, p.y, p.size * (0.6 + k), col); c.globalAlpha = 1; }
        else { c.fillStyle = col; c.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s); }
      }
    },
    /** 집중선, 섬광, 레터박스 */
    drawScreen(c, W, H) {
      if (this.lines > 0.02) { c.fillStyle = "#ffffff"; const cx = this.zx || W / 2, cy = this.zy || H / 2, s = Math.floor(this.t / 40); for (let i = 0; i < 46; i++) { const a = ((i * 137.5 + s * 61) % 360) * 0.01745, r0 = Math.max(W, H) * (0.42 + ((i * 7 + s * 3) % 10) / 34), r1 = Math.max(W, H); c.globalAlpha = 0.55 * this.lines; draw.line(c, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, "#ffffff", i % 3 ? 1 : 2); } c.globalAlpha = 1; }
      if (this.invert > 0 && !RPG.reducedMotion) { c.globalCompositeOperation = "difference"; c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "source-over"; }
      if (this.flashA > 0) { c.globalAlpha = Math.min(1, this.flashA); c.fillStyle = this.flashC; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
      if (this.bars > 0.01) { const h = Math.round(H * 0.085 * this.bars); c.fillStyle = "#05030c"; c.fillRect(0, 0, W, h); c.fillRect(0, H - h, W, h); }
    },
  });
  fx.hex = hex; fx.pick = pick;
})();
