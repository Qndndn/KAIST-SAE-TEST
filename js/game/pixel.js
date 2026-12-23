/* =========================================================
 * 새마을 RPG 원정 - 픽셀 래스터라이저
 * 도형(타원/캡슐/다각형)을 안티앨리어싱 없이 찍고,
 * 색 램프로 명암을 넣고, 파츠마다 외곽선을 둘러 픽셀아트를 만듭니다.
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { clamp } = RPG.util;

  /* ---------- 색 ---------- */
  const pack = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  const hex = (h) => {
    const n = parseInt(h.slice(1), 16);
    return h.length === 4
      ? [((n >> 8) & 15) * 17, ((n >> 4) & 15) * 17, (n & 15) * 17]
      : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const C = (h) => { const [r, g, b] = hex(h); return pack(r, g, b); };
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const toHex = (c) => "#" + c.map((v) => clamp(v, 0, 255).toString(16).padStart(2, "0")).join("");
  const mixHex = (a, b, k) => toHex(mix(hex(a), hex(b), k));
  /** 기준색 하나로 5단계 램프 생성 (그림자는 보라 쪽, 하이라이트는 노랑 쪽으로 색상 이동) */
  function ramp(base, opt = {}) {
    if (Array.isArray(base)) return base.map(C);
    const b = hex(base);
    const cool = hex(opt.cool || "#1b1240"), warm = hex(opt.warm || "#fff6d8");
    // 어두운 색일수록 하이라이트를 차갑고 약하게 (검은 바지가 누렇게 뜨지 않도록)
    const lum = (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11) / 255, q = clamp(lum * 1.7, 0.28, 1);
    const hi = mix(hex("#b8bcff"), warm, clamp(lum * 2 - 0.3, 0, 1));
    return [mix(b, cool, 0.66), mix(b, cool, 0.34), b, mix(b, hi, 0.3 * q), mix(b, hi, 0.62 * q)].map((c) => pack(...c));
  }
  const INK = C("#160f2b");
  /** 외곽선 색 : 안쪽 색을 어둡게 눌러서 사용 (selective outline) */
  const outlineOf = (c) => {
    const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
    return pack((r * 0.26 + 14) | 0, (g * 0.22 + 8) | 0, (b * 0.3 + 24) | 0);
  };

  const LX = -0.46, LY = -0.68, LZ = 0.57; // 광원 : 왼쪽 위
  const tone = (l) => (l > 0.9 ? 4 : l > 0.62 ? 3 : l > 0.12 ? 2 : l > -0.35 ? 1 : 0);

  class Grid {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.d = new Uint32Array(w * h);
      this.t = new Uint32Array(w * h);
      this.cv = RPG.util.canvas(w, h);
      this.cx = this.cv.getContext("2d");
      this.img = this.cx.createImageData(w, h);
      this.out = new Uint32Array(this.img.data.buffer);
      this._box();
    }
    _box() { this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1; this.y1 = -1; }
    clear() { this.d.fill(0); this.t.fill(0); this._box(); return this; }
    px(x, y, c) {
      x |= 0; y |= 0;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      this.t[y * this.w + x] = c;
      if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x;
      if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y;
    }
    rect(x, y, w, h, c) {
      x = Math.round(x); y = Math.round(y);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
    }
    line(x0, y0, x1, y1, c) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let e = dx + dy;
      for (let n = 0; n < 600; n++) {
        this.px(x0, y0, c);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * e;
        if (e2 >= dy) { e += dy; x0 += sx; }
        if (e2 <= dx) { e += dx; y0 += sy; }
      }
    }
    /** 명암이 들어간 타원. sh: (nx,ny,l)=>tone 로 덮어쓰기 가능 */
    ellipse(cx, cy, rx, ry, rp, o = {}) {
      const rot = o.rot || 0, co = Math.cos(rot), si = Math.sin(rot), m = Math.max(rx, ry) + 1;
      const xa = Math.floor(cx - m), xb = Math.ceil(cx + m), ya = Math.floor(cy - m), yb = Math.ceil(cy + m);
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const nx = (dx * co + dy * si) / rx, ny = (-dx * si + dy * co) / ry;
        const q = nx * nx + ny * ny;
        if (q > 1) continue;
        let k;
        if (typeof rp === "number") { this.px(x, y, rp); continue; }
        const l = nx * LX + ny * LY + Math.sqrt(1 - q) * LZ + (o.bias || 0);
        k = o.sh ? o.sh(nx, ny, l) : tone(l);
        if (k < 0) continue;
        this.px(x, y, rp[k]);
      }
    }
    /** 굵기가 변하는 팔다리용 캡슐 */
    capsule(x1, y1, x2, y2, r1, r2, rp, o = {}) {
      const m = Math.max(r1, r2) + 1;
      const xa = Math.floor(Math.min(x1, x2) - m), xb = Math.ceil(Math.max(x1, x2) + m);
      const ya = Math.floor(Math.min(y1, y2) - m), yb = Math.ceil(Math.max(y1, y2) + m);
      const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1e-6;
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const px = x + 0.5, py = y + 0.5;
        const k = clamp(((px - x1) * dx + (py - y1) * dy) / L2, 0, 1);
        const r = r1 + (r2 - r1) * k, ex = px - (x1 + dx * k), ey = py - (y1 + dy * k);
        const q = (ex * ex + ey * ey) / (r * r);
        if (q > 1) continue;
        if (typeof rp === "number") { this.px(x, y, rp); continue; }
        const l = (ex / r) * LX + (ey / r) * LY + Math.sqrt(1 - q) * LZ + (o.bias || 0);
        const tn = o.sh ? o.sh(k, ex / r, l) : tone(l);
        if (tn < 0) continue;
        this.px(x, y, rp[tn]);
      }
    }
    /** 다각형. sh: (x,y)=>tone 또는 고정 tone 숫자 */
    poly(pts, rp, sh = 2) {
      let ya = 1e9, yb = -1e9;
      for (const p of pts) { if (p[1] < ya) ya = p[1]; if (p[1] > yb) yb = p[1]; }
      ya = Math.max(0, Math.floor(ya)); yb = Math.min(this.h - 1, Math.ceil(yb));
      const flat = typeof rp === "number";
      for (let y = ya; y <= yb; y++) {
        const yy = y + 0.5, xs = [];
        for (let i = 0, n = pts.length; i < n; i++) {
          const a = pts[i], b = pts[(i + 1) % n];
          if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
        xs.sort((p, q) => p - q);
        for (let i = 0; i + 1 < xs.length; i += 2)
          for (let x = Math.ceil(xs[i] - 0.5); x < xs[i + 1] - 0.5; x++) {
            if (flat) { this.px(x, y, rp); continue; }
            const k = typeof sh === "number" ? sh : sh(x, y);
            if (k >= 0) this.px(x, y, rp[clamp(k, 0, 4)]);
          }
      }
    }
    /** 문자열 스탬프. pal: { 문자: 색 }, '.'과 공백은 투명 */
    stamp(x, y, rows, pal) {
      x = Math.round(x); y = Math.round(y);
      rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = pal[row[i]]; if (c) this.px(x + i, y + j, c); } });
    }
    /** 이미 그려진 임시 레이어 위에만 색칠 (무늬/그림자용) */
    over(x, y, c) {
      x |= 0; y |= 0;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      if (this.t[y * this.w + x]) this.t[y * this.w + x] = c;
    }
    /** 임시 레이어를 외곽선과 함께 본판에 합성 */
    flush(ol = true, under = false) {
      if (this.x1 < 0) return;
      const { w, h, t, d } = this;
      const xa = Math.max(0, this.x0 - 1), xb = Math.min(w - 1, this.x1 + 1);
      const ya = Math.max(0, this.y0 - 1), yb = Math.min(h - 1, this.y1 + 1);
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const i = y * w + x;
        let c = t[i];
        if (!c && ol) {
          const n = (y < h - 1 && t[i + w]) || (x > 0 && t[i - 1]) || (x < w - 1 && t[i + 1]) || (y > 0 && t[i - w]);
          if (n) c = outlineOf(n);
        }
        if (c && !(under && d[i])) d[i] = c;
      }
      for (let y = ya; y <= yb; y++) t.fill(0, y * w + xa, y * w + xb + 1);
      this._box();
    }
    layer(fn, ol = true, under = false) { fn(this); this.flush(ol, under); return this; }
    /** 캔버스로 굽기. tint: [r,g,b,세기] / alpha */
    bake(tint) {
      const { d, out } = this;
      if (tint && tint[3] > 0) {
        const k = tint[3], q = 1 - k, tr = tint[0] * k, tg = tint[1] * k, tb = tint[2] * k;
        for (let i = 0; i < d.length; i++) {
          const c = d[i];
          out[i] = c ? pack(((c & 255) * q + tr) | 0, (((c >> 8) & 255) * q + tg) | 0, (((c >> 16) & 255) * q + tb) | 0) : 0;
        }
      } else out.set(d);
      this.cx.putImageData(this.img, 0, 0);
      return this.cv;
    }
  }

  /* ---------- 저해상도 캔버스 그리기 도우미 ---------- */
  const draw = {
    disc(c, x, y, r, col) {
      if (r <= 0) return;
      c.fillStyle = col; x = Math.round(x); y = Math.round(y);
      const R = Math.floor(r);
      for (let j = -R; j <= R; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); c.fillRect(x - w, y + j, w * 2 + 1, 1); }
    },
    ring(c, x, y, r, th, col, sq = 1) {
      if (r <= 0) return;
      c.fillStyle = col; x = Math.round(x); y = Math.round(y);
      const ri = Math.max(0, r - th), Ry = Math.floor(r * sq);
      for (let j = -Ry; j <= Ry; j++) {
        const v = j / sq, wo = Math.floor(Math.sqrt(Math.max(0, r * r - v * v)));
        const wi = Math.abs(v) < ri ? Math.floor(Math.sqrt(ri * ri - v * v)) : -1;
        if (wi < 0) c.fillRect(x - wo, y + j, wo * 2 + 1, 1);
        else { c.fillRect(x - wo, y + j, wo - wi, 1); c.fillRect(x + wi + 1, y + j, wo - wi, 1); }
      }
    },
    line(c, x0, y0, x1, y1, col, w = 1) {
      c.fillStyle = col;
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), o = (w - 1) / 2;
      for (let i = 0; i <= n; i++) { const k = i / n; c.fillRect(Math.round(x0 + (x1 - x0) * k - o), Math.round(y0 + (y1 - y0) * k - o), w, w); }
    },
    /** 디더링된 글로우 스프라이트 (캐시) */
    glow(c, x, y, r, col, a = 1) {
      r = Math.max(2, Math.round(r));
      const key = r + col;
      let g = glowCache.get(key);
      if (!g) {
        g = RPG.util.canvas(r * 2 + 1, r * 2 + 1);
        const gx = g.getContext("2d"), im = gx.createImageData(g.width, g.height), [R, G, B] = hex(col);
        for (let j = 0; j < g.height; j++) for (let i = 0; i < g.width; i++) {
          const q = 1 - Math.hypot(i - r, j - r) / r;
          if (q <= 0) continue;
          const lv = Math.floor(q * q * 6 + BAYER[(j & 3) * 4 + (i & 3)] / 16);
          if (lv <= 0) continue;
          const p = (j * g.width + i) * 4;
          im.data[p] = R; im.data[p + 1] = G; im.data[p + 2] = B; im.data[p + 3] = Math.min(255, lv * 38);
        }
        gx.putImageData(im, 0, 0);
        if (glowCache.size > 240) glowCache.clear();
        glowCache.set(key, g);
      }
      const pa = c.globalAlpha, pc = c.globalCompositeOperation;
      c.globalAlpha = pa * a; c.globalCompositeOperation = "lighter";
      c.drawImage(g, Math.round(x - r), Math.round(y - r));
      c.globalAlpha = pa; c.globalCompositeOperation = pc;
    },
    /** 세로 그라데이션 하늘 (디더 밴드) */
    bands(c, x, y, w, h, cols) {
      const n = cols.length - 1;
      for (let j = 0; j < h; j++) {
        const f = (j / Math.max(1, h - 1)) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
        for (let i2 = 0; i2 < 4; i2++) {
          c.fillStyle = k > BAYER[(j & 3) * 4 + i2] / 16 + 0.03 ? cols[i + 1] : cols[i];
          for (let xx = i2; xx < w; xx += 4) c.fillRect(x + xx, y + j, 1, 1);
        }
      }
    },
  };
  const glowCache = new Map();
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  RPG.px = { Grid, C, hex, pack, ramp, mixHex, INK, draw, BAYER, tone };
})();
