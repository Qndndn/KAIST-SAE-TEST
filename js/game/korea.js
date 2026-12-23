/* =========================================================
 * 새마을 RPG 원정 - 대한민국 픽셀 지도
 * 위경도 좌표의 해안선을 픽셀로 찍고 산맥/강/숲/도로/랜드마크를 얹습니다.
 * (게임용으로 단순화한 지도이며, 울릉도/독도는 화면에 들어오도록 당겨 그렸습니다)
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { Grid, C, ramp, hex, pack, BAYER } = RPG.px;
  const { clamp, lerp, rng, makeNoise } = RPG.util;
  const { NODES, EDGES, REGIONS, HEROES } = RPG.data;

  const W = 600, H = 850, LON0 = 124.98, LAT0 = 39.02, KX = 103, KY = 128;
  const proj = (lon, lat) => [(lon - LON0) * KX, (LAT0 - lat) * KY];

  /* ---------- 해안선 (경도, 위도) ---------- */
  const MAIN = [
    [128.36, 38.61], [128.42, 38.52], [128.5, 38.39], [128.59, 38.21], [128.65, 38.07], [128.79, 37.91], [128.93, 37.78], [129.05, 37.67], [129.13, 37.52], [129.21, 37.43], [129.32, 37.28], [129.37, 37.1], [129.42, 36.97], [129.44, 36.78], [129.43, 36.6], [129.43, 36.4], [129.39, 36.22],
    [129.38, 36.08], [129.42, 36.01], [129.5, 36.02], [129.57, 36.08], [129.55, 35.95], [129.51, 35.8], [129.46, 35.65], [129.44, 35.5], [129.37, 35.47], [129.35, 35.35], [129.28, 35.23], [129.2, 35.15], [129.1, 35.08], [129.02, 35.05], [128.92, 35.04], [128.82, 35.08], [128.7, 35.11], [128.6, 35.2], [128.57, 35.1],
    [128.47, 35.05], [128.44, 34.93], [128.44, 34.82], [128.35, 34.86], [128.25, 34.92], [128.09, 34.92], [128.05, 35.03], [128.0, 34.96], [127.93, 34.97], [127.8, 34.97], [127.72, 34.92], [127.77, 34.83], [127.75, 34.73], [127.65, 34.7], [127.58, 34.82], [127.5, 34.86], [127.42, 34.78], [127.51, 34.64], [127.48, 34.52], [127.32, 34.47],
    [127.15, 34.52], [127.22, 34.65], [127.28, 34.75], [127.12, 34.73], [126.98, 34.62], [126.95, 34.49], [126.82, 34.44], [126.8, 34.58], [126.75, 34.45], [126.65, 34.35], [126.53, 34.29], [126.46, 34.42], [126.32, 34.54], [126.28, 34.68], [126.42, 34.72], [126.37, 34.8], [126.29, 34.9], [126.38, 35.0], [126.3, 35.08],
    [126.35, 35.17], [126.41, 35.27], [126.42, 35.38], [126.48, 35.5], [126.65, 35.57], [126.47, 35.62], [126.55, 35.72], [126.7, 35.77], [126.68, 35.86], [126.6, 35.97], [126.68, 36.02], [126.53, 36.1], [126.5, 36.28], [126.5, 36.42], [126.46, 36.55], [126.48, 36.63], [126.41, 36.6], [126.4, 36.44], [126.34, 36.42], [126.32, 36.58],
    [126.16, 36.7], [126.17, 36.87], [126.3, 36.92], [126.37, 36.84], [126.45, 36.97], [126.6, 37.02], [126.75, 36.96], [126.85, 36.92], [126.83, 37.02], [126.72, 37.1], [126.66, 37.18], [126.73, 37.27], [126.64, 37.33], [126.62, 37.42], [126.59, 37.52], [126.62, 37.6], [126.55, 37.7], [126.55, 37.77], [126.68, 37.83],
  ];
  const DMZ = [[126.68, 37.95], [126.82, 38.02], [126.95, 38.12], [127.1, 38.25], [127.25, 38.32], [127.55, 38.33], [127.8, 38.32], [128.02, 38.32], [128.2, 38.4], [128.28, 38.5], [128.36, 38.61]];
  const NORTH = [[126.66, 37.84], [126.5, 37.83], [126.3, 37.86], [126.1, 37.8], [125.95, 37.72], [125.75, 37.8], [125.6, 37.72], [125.4, 37.68], [125.3, 37.82], [125.22, 37.86], [125.12, 37.95], [125.14, 38.2], [125.3, 38.6], [125.16, 39.4], [127.7, 39.4], [127.5, 39.18], [127.75, 39.1], [128.0, 38.92], [128.2, 38.74], [128.36, 38.61]].concat(DMZ.slice().reverse());
  const ISLES = [
    [[126.37, 37.8], [126.5, 37.82], [126.53, 37.68], [126.5, 37.61], [126.41, 37.6], [126.37, 37.7]],                              // 강화도
    [[126.38, 37.5], [126.5, 37.53], [126.54, 37.49], [126.44, 37.43], [126.37, 37.46]],                                            // 영종도
    [[128.5, 34.87], [128.6, 35.02], [128.72, 35.0], [128.73, 34.87], [128.66, 34.73], [128.57, 34.77]],                            // 거제도
    [[127.82, 34.92], [127.94, 34.93], [128.04, 34.83], [128.0, 34.72], [127.88, 34.71], [127.82, 34.8]],                           // 남해도
    [[126.13, 34.53], [126.28, 34.57], [126.35, 34.47], [126.29, 34.38], [126.12, 34.4]],                                           // 진도
    [[126.66, 34.27], [126.76, 34.26], [126.75, 34.18], [126.66, 34.19]],                                                           // 완도
    [[126.05, 34.86], [126.17, 34.9], [126.19, 34.8], [126.08, 34.78]], [[125.92, 34.78], [126.0, 34.8], [126.0, 34.72], [125.93, 34.71]], [[126.02, 35.05], [126.12, 35.08], [126.12, 34.99], [126.03, 34.98]], // 신안
    [[125.4, 34.7], [125.47, 34.71], [125.46, 34.65], [125.4, 34.64]],                                                              // 흑산도
    [[126.16, 33.3], [126.2, 33.4], [126.35, 33.49], [126.53, 33.53], [126.72, 33.56], [126.9, 33.52], [126.95, 33.45], [126.86, 33.33], [126.65, 33.25], [126.45, 33.22], [126.28, 33.19], [126.17, 33.24]], // 제주도
    [[126.24, 33.12], [126.29, 33.13], [126.28, 33.09], [126.24, 33.09]],                                                           // 마라도 쪽
  ];
  // 울릉도/독도 (당겨 그림)
  const ULLEUNG = [505, 200], DOKDO = [548, 236];

  /* ---------- 산맥, 강 ---------- */
  const RIDGES = [
    { p: [[128.32, 38.45], [128.45, 38.1], [128.6, 37.78], [128.92, 37.15], [129.08, 36.9], [129.2, 36.5], [129.15, 36.15], [129.05, 35.6]], h: 1.0, w: 24 },
    { p: [[128.92, 37.08], [128.5, 36.95], [128.1, 36.75], [127.87, 36.45], [127.8, 36.1], [127.72, 35.85], [127.66, 35.55], [127.68, 35.33]], h: 0.9, w: 17 },
    { p: [[127.35, 38.2], [127.5, 38.0]], h: 0.6, w: 16 }, { p: [[128.0, 38.1], [128.2, 37.8], [128.3, 37.5]], h: 0.8, w: 26 },
    { p: [[127.05, 35.1], [127.0, 35.4]], h: 0.6, w: 12 }, { p: [[126.55, 33.36], [126.53, 33.36]], h: 1.1, w: 14 },
    { p: [[127.1, 38.06], [127.0, 37.98]], h: 0.4, w: 9 }, { p: [[126.72, 34.7], [126.75, 34.8]], h: 0.5, w: 8 }, { p: [[127.6, 35.05], [127.4, 35.2]], h: 0.5, w: 12 },
    { p: [[126.85, 36.55], [126.75, 36.3]], h: 0.5, w: 10 }, { p: [[128.55, 35.6], [128.95, 35.55]], h: 0.5, w: 12 },
  ];
  const RIVERS = [
    { w: 2.3, p: [[128.9, 37.22], [128.55, 37.25], [128.42, 37.05], [128.1, 37.02], [127.86, 37.08], [127.66, 37.3], [127.45, 37.5], [127.3, 37.55], [127.12, 37.545], [126.98, 37.53], [126.85, 37.58], [126.68, 37.68], [126.54, 37.77]] },
    { w: 1.6, p: [[127.95, 38.28], [127.85, 38.08], [127.7, 37.92], [127.55, 37.75], [127.4, 37.56]] },
    { w: 2.2, p: [[129.0, 37.05], [128.92, 36.75], [128.65, 36.6], [128.3, 36.5], [128.25, 36.3], [128.4, 36.1], [128.42, 35.85], [128.36, 35.6], [128.42, 35.42], [128.75, 35.38], [128.95, 35.25], [128.96, 35.05]] },
    { w: 1.8, p: [[127.55, 35.75], [127.62, 36.05], [127.6, 36.28], [127.45, 36.48], [127.15, 36.47], [126.95, 36.28], [126.85, 36.1], [126.68, 36.0]] },
    { w: 1.6, p: [[126.98, 35.35], [126.8, 35.12], [126.68, 34.98], [126.52, 34.86], [126.4, 34.76]] },
    { w: 1.3, p: [[127.35, 35.65], [127.3, 35.35], [127.52, 35.18], [127.72, 34.98]] },
  ];
  /* 지역 경계 : 여러 기준점까지의 거리로 나눔 */
  const ANCHORS = {
    seoul: [[127.0, 37.55], [127.1, 37.25], [127.4, 37.25], [127.25, 37.05], [127.05, 37.08]],
    incheon: [[126.66, 37.45], [126.45, 37.7], [126.45, 37.48], [126.82, 37.3]],
    dongducheon: [[127.06, 37.95], [126.85, 37.85], [127.25, 37.95], [127.3, 38.1], [127.45, 37.8], [126.95, 38.0]],
    gangneung: [[128.85, 37.73], [127.8, 37.88], [128.0, 37.45], [128.5, 38.15], [128.1, 38.1], [127.75, 38.15], [128.45, 37.3], [128.95, 37.2], [129.15, 37.35], [127.45, 38.2], [128.4, 37.7]],
    daejeon: [[127.4, 36.35], [127.15, 36.8], [126.5, 36.8], [126.65, 36.4], [127.1, 36.3], [127.5, 36.65], [127.9, 36.95], [128.2, 37.05], [127.75, 36.3], [127.15, 36.1], [126.75, 36.65], [127.75, 36.6]],
    daegu: [[128.6, 35.9], [128.7, 36.55], [129.3, 36.05], [129.2, 35.85], [128.3, 36.15], [128.15, 36.45], [128.2, 36.65], [128.7, 36.85], [129.35, 36.85], [129.3, 36.45], [128.95, 36.4], [128.1, 36.05], [128.35, 35.85]],
    changwon: [[128.65, 35.25], [129.05, 35.2], [129.25, 35.5], [128.1, 35.2], [127.95, 35.65], [128.2, 35.55], [128.75, 35.5], [128.4, 34.9], [127.85, 35.1], [127.88, 35.4], [128.6, 34.88], [127.92, 34.82]],
    gwangju: [[126.86, 35.17], [127.12, 35.82], [126.75, 35.95], [127.4, 35.4], [126.45, 34.8], [127.5, 34.95], [127.65, 34.8], [126.6, 34.55], [126.9, 35.55], [127.65, 35.95], [126.6, 35.4], [127.4, 34.6], [127.45, 35.2], [127.5, 35.65], [126.1, 34.85], [126.2, 34.5]],
    jeju: [[126.55, 33.38]],
  };
  const RID = Object.keys(REGIONS);
  const BIOME = { // 지역마다 풀색이 조금씩 다름
    seoul: ["#4f8f52", "#67ab5a", "#88c468"], incheon: ["#4a9068", "#62ad74", "#86c886"], dongducheon: ["#8c7c3a", "#b0953e", "#d0b24c"],
    gangneung: ["#3f7f5c", "#549a66", "#74b676"], daejeon: ["#5d9a48", "#7ab450", "#9cce62"], daegu: ["#94964a", "#b4ae52", "#d2c868"],
    changwon: ["#5a9a62", "#7ab66e", "#a4d084"], gwangju: ["#6a9c3e", "#8cb848", "#b4d25c"], jeju: ["#4f9c4a", "#74b84c", "#b0d254"],
  };

  /* ---------- 폴리곤 → 마스크 ---------- */
  function fractal(pts, rnd, rough, depth, open) {
    let a = pts.slice();
    for (let d = 0; d < depth; d++) {
      const o = [];
      for (let i = 0; i < a.length; i++) {
        const p = a[i], q = a[(i + 1) % a.length], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
        o.push(p);
        if (L > 3.4 && !(open && i === a.length - 1)) { const k = (rnd() - 0.5) * rough * Math.min(L, 22); o.push([(p[0] + q[0]) / 2 - (dy / L) * k, (p[1] + q[1]) / 2 + (dx / L) * k]); }
      }
      a = o;
    }
    return a;
  }
  function fillMask(mask, pts, v) {
    for (let y = 0; y < H; y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yy) !== (b[1] <= yy)) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - 0.5)); x < Math.min(W, xs[i + 1] - 0.5); x++) mask[y * W + x] = v;
    }
  }
  /** 두 단계 거리 변환 (체스보드 근사) */
  function distance(mask, test) {
    const d = new Float32Array(W * H).fill(999);
    for (let i = 0; i < d.length; i++) if (test(mask[i])) d[i] = 0;
    const r = (i, j, k) => { if (d[j] + k < d[i]) d[i] = d[j] + k; };
    for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; r(i, i - 1, 1); r(i, i - W, 1); r(i, i - W - 1, 1.41); r(i, i - W + 1, 1.41); }
    for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; r(i, i + 1, 1); r(i, i + W, 1); r(i, i + W + 1, 1.41); r(i, i + W - 1, 1.41); }
    return d;
  }
  const segDist = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - a[0] - dx * k, py - a[1] - dy * k); };

  /* ---------- 지형 계산 (한 번만) ---------- */
  let geo = null;
  function geography() {
    if (geo) return geo;
    const rnd = rng(20261224), nz = makeNoise(7), nz2 = makeNoise(99);
    const mask = new Uint8Array(W * H); // 0 바다 1 남 2 북
    const P = (a) => a.map((p) => proj(p[0], p[1]));
    fillMask(mask, fractal(P(NORTH), rnd, 0.36, 3), 2);
    // 휴전선 쪽은 거칠기를 줄이기 위해 남쪽을 나중에 덮음
    fillMask(mask, fractal(P(MAIN), rnd, 0.3, 3, true).concat(P(DMZ)), 1);
    ISLES.forEach((s) => fillMask(mask, fractal(P(s), rnd, 0.3, 2), 1));
    const disc = (cx, cy, r, sq) => { const a = []; for (let i = 0; i < 14; i++) { const t = (i / 14) * 6.283, q = r * (0.85 + rnd() * 0.3); a.push([cx + Math.cos(t) * q, cy + Math.sin(t) * q * sq]); } fillMask(mask, a, 1); };
    disc(ULLEUNG[0], ULLEUNG[1], 11, 0.85); disc(DOKDO[0] - 3, DOKDO[1], 3, 0.9); disc(DOKDO[0] + 4, DOKDO[1] + 1, 2.6, 0.9);
    const toLand = distance(mask, (v) => v > 0), toSea = distance(mask, (v) => v === 0);
    // 고도
    const elev = new Float32Array(W * H), rp = RIDGES.map((r) => ({ ...r, q: P(r.p) }));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!mask[i]) continue;
      let e = 0;
      for (const r of rp) { let d = 1e9; for (let k = 0; k + 1 < r.q.length; k++) d = Math.min(d, segDist(x, y, r.q[k], r.q[k + 1])); e = Math.max(e, r.h * Math.exp(-(d * d) / (2 * r.w * r.w))); }
      e = e * 0.8 + (nz(x / 34, y / 34, 4) - 0.45) * 0.62;
      if (mask[i] === 2) e = e * 0.7 + 0.32;
      elev[i] = e * clamp(toSea[i] / 9, 0.15, 1);
    }
    // 지역 배정
    const reg = new Uint8Array(W * H).fill(255), anc = [];
    RID.forEach((r, ri) => (ANCHORS[r] || []).forEach((a) => { const p = proj(a[0], a[1]); anc.push([p[0], p[1], ri]); }));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (mask[i] !== 1) continue;
      const wx = x + (nz2(x / 16, y / 16, 3) - 0.5) * 17, wy = y + (nz2(x / 16 + 50, y / 16, 3) - 0.5) * 17;
      let b = 1e9, bi = 0; for (const a of anc) { const d = (a[0] - wx) ** 2 + (a[1] - wy) ** 2; if (d < b) { b = d; bi = a[2]; } }
      if (y > 640) bi = RID.indexOf("jeju");
      reg[i] = bi;
    }
    return (geo = { mask, toLand, toSea, elev, reg, nz, nz2 });
  }

  /* ---------- 도로 곡선 ---------- */
  const nodePos = {};
  for (const k in NODES) { const p = proj(NODES[k].ll[0], NODES[k].ll[1]); nodePos[k] = [Math.round(p[0]), Math.round(p[1])]; }
  const roads = EDGES.map(([a, b, type], i) => {
    const p = nodePos[a], q = nodePos[b], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
    let bend = ((i * 37) % 11 - 5) / 5 * 0.12;
    if (type === "sea") bend = a === "mokpo" ? 0.12 : -0.34;
    const mx = (p[0] + q[0]) / 2 - dy * bend, my = (p[1] + q[1]) / 2 + dx * bend, pts = [], n = Math.ceil(L / 2);
    for (let t = 0; t <= n; t++) { const k = t / n, u = 1 - k; pts.push([u * u * p[0] + 2 * u * k * mx + k * k * q[0], u * u * p[1] + 2 * u * k * my + k * k * q[1]]); }
    return { a, b, type: type || "road", pts, len: L };
  });

  /* ---------- 작은 건물 그리기 ---------- */
  function builders(g) {
    const win = C("#ffe9a0"), B = {};
    B.block = (x, y, w, h, col, lit = 1) => g.layer(() => {
      const r = ramp(col); g.rect(x, y - h, w, h, r[2]); g.rect(x, y - h, Math.max(1, w * 0.3), h, r[3]); g.rect(x + w - Math.max(1, Math.round(w * 0.25)), y - h, Math.max(1, Math.round(w * 0.25)), h, r[1]);
      if (lit) for (let j = y - h + 2; j < y - 1; j += 3) for (let i = x + 1; i < x + w - 1; i += 2) if ((i * 7 + j * 3) % 5 !== 0) g.px(i, j, win);
    });
    B.hanok = (x, y, w = 14, col = "#3f5a78") => g.layer(() => {
      const r = ramp(col); g.rect(x - w / 2 + 2, y - 5, w - 4, 5, C("#f0e2c4")); g.rect(x - w / 2 + 3, y - 4, 2, 4, C("#8a5230")); g.rect(x - 1, y - 4, 3, 4, C("#6a3a20")); g.rect(x + w / 2 - 5, y - 4, 2, 4, C("#8a5230"));
      g.poly([[x - w / 2 - 2, y - 6], [x - w / 2 + 2, y - 8], [x - w / 2 + 4, y - 11], [x + w / 2 - 4, y - 11], [x + w / 2 - 2, y - 8], [x + w / 2 + 2, y - 6], [x + w / 2 - 1, y - 5], [x - w / 2 + 1, y - 5]], r, (px, py) => (px % 3 === 0 ? 1 : py < y - 9 ? 3 : 2));
    });
    B.tree = (x, y, s = 1, col = "#3f8a4c") => g.layer(() => { const r = ramp(col); g.rect(x - 0.5, y - 2, 1, 2, C("#5a3a28")); g.ellipse(x, y - 3.5 * s, 3 * s, 2.8 * s, r); });
    B.pine = (x, y, s = 1, col = "#2f6e50") => g.layer(() => { const r = ramp(col); g.rect(x - 0.5, y - 1, 1, 1, C("#4a3024")); for (let i = 0; i < 3; i++) g.poly([[x - (3.4 - i) * s, y - 1 - i * 2 * s], [x + 0.5, y - 5 * s - i * 1.8 * s], [x + (4.2 - i) * s, y - 1 - i * 2 * s]], r, (px) => (px < x ? 3 : 1)); });
    B.peak = (x, y, w, h, rp, snow) => g.layer(() => {
      const tip = [x + w * 0.04, y - h];
      g.poly([[x - w / 2, y], [x - w * 0.26, y - h * 0.52], [x - w * 0.12, y - h * 0.7], tip, [x + w * 0.16, y - h * 0.68], [x + w * 0.3, y - h * 0.42], [x + w / 2, y]], rp, (px, py) => {
        const ridge = tip[0] + Math.sin(py * 0.9 + x) * w * 0.05 + (py - tip[1]) * 0.12, k = (y - py) / h;
        if (snow && k > 0.66 + Math.sin(px * 1.9) * 0.07) return px < ridge ? -1 : -1;
        if (k < 0.16) return px < ridge ? 2 : 1;
        return px < ridge ? ((px + py * 2) % 7 === 0 ? 2 : 3) : (px - py) % 6 === 0 ? 0 : 1;
      });
      if (snow) g.poly([[x - w * 0.17, y - h * 0.63], tip, [x + w * 0.19, y - h * 0.62], [x + w * 0.1, y - h * 0.7], [x + w * 0.02, y - h * 0.58], [x - w * 0.08, y - h * 0.68]], ramp(["#7a86b0", "#b8c6e8", "#e8f0ff", "#ffffff", "#ffffff"]), (px) => (px < tip[0] ? 3 : 1));
    });
    return B;
  }

  /* 지역별 랜드마크 */
  const LANDMARK = {
    seoul(g, B, x, y) {
      B.block(x - 22, y - 1, 6, 15, "#7a8ab8"); B.block(x - 15, y, 5, 10, "#b89a8a"); B.block(x + 17, y, 6, 12, "#8a9ac0");
      g.layer(() => { g.poly([[x + 9, y], [x + 10, y - 30], [x + 11.5, y - 37], [x + 13, y - 30], [x + 15, y]], ramp("#9fc4e8"), (px, py) => (px < x + 11.6 ? 3 : 1)); }); // 롯데월드타워
      g.layer(() => g.poly([[x - 11, y + 1], [x - 5, y - 6], [x + 3, y - 7], [x + 9, y + 1]], ramp("#3f8a4c"), (px) => (px < x ? 3 : 1)));
      g.layer(() => { g.rect(x - 2, y - 21, 2, 15, C("#e8eef8")); g.rect(x - 4, y - 22, 6, 4, C("#c8d4ec")); g.rect(x - 4, y - 20, 6, 1, C("#4a5a8a")); g.rect(x - 1, y - 31, 1, 9, C("#e8485a")); }); // 남산타워
    },
    incheon(g, B, x, y) {
      B.block(x + 8, y - 4, 6, 12, "#9ab8c8"); B.block(x + 15, y - 3, 5, 8, "#c8a890");
      g.layer(() => { g.rect(x - 1, y - 20, 3, 17, C("#e8eef8")); g.rect(x - 3, y - 23, 7, 4, C("#5cd8c8")); g.rect(x - 4, y - 24, 9, 1, C("#e8eef8")); g.rect(x, y - 28, 1, 4, C("#e8485a")); }); // 관제탑
      g.layer(() => { g.poly([[x - 19, y + 2], [x - 2, y + 2], [x - 4, y + 7], [x - 17, y + 7]], ramp("#c8485a"), 2); g.rect(x - 16, y - 2, 3, 4, C("#ffb84c")); g.rect(x - 12, y - 2, 3, 4, C("#5cc8f0")); g.rect(x - 8, y - 2, 3, 4, C("#8ed04c")); }); // 컨테이너선
    },
    dongducheon(g, B, x, y) {
      B.peak(x + 4, y + 1, 30, 24, ramp(["#4a2030", "#8c3c2c", "#c8602c", "#f09a3c", "#ffd070"]));
      B.tree(x - 13, y + 2, 1.2, "#d8482c"); B.tree(x - 8, y + 3, 1, "#f0902c"); B.tree(x + 17, y + 2, 1.2, "#e8b02c"); B.hanok(x + 5, y + 4, 12, "#4a6a5c");
    },
    gangneung(g, B, x, y) {
      B.pine(x - 14, y + 1, 1.3); B.pine(x - 9, y + 2, 1.1);
      g.layer(() => { g.rect(x - 4, y - 7, 11, 7, C("#fbf0dc")); g.rect(x - 5, y - 9, 13, 2, C("#c8784a")); g.rect(x - 2, y - 5, 3, 5, C("#6a3a20")); g.rect(x + 3, y - 5, 3, 3, C("#8ad4f0")); }); // 카페
      g.layer(() => { g.poly([[x - 1, y - 18], [x + 7, y - 18], [x + 6, y - 10], [x, y - 10]], ramp("#fff4e0"), 3); g.rect(x - 2, y - 19, 10, 2, C("#6a3a20")); g.rect(x, y - 15, 7, 2, C("#b87848")); g.rect(x + 7, y - 16, 2, 1, C("#fff4e0")); }); // 커피 간판
      g.layer(() => { g.rect(x + 15, y - 11, 4, 11, C("#e8485a")); g.rect(x + 14, y - 14, 6, 3, C("#ffffff")); g.rect(x + 15, y - 7, 4, 2, C("#ffffff")); }); // 등대
    },
    daegu(g, B, x, y) {
      B.block(x - 18, y, 6, 11, "#c89a7a"); B.block(x + 12, y, 7, 9, "#b88a8a");
      g.layer(() => { g.poly([[x - 3, y], [x - 1, y - 20], [x + 1, y - 20], [x + 3, y]], ramp("#e8e0d8"), (px) => (px < x ? 3 : 1)); g.ellipse(x, y - 22, 6, 3.4, ramp("#ff8a4c")); g.rect(x - 1, y - 26, 2, 2, C("#e8e0d8")); g.rect(x, y - 33, 1, 8, C("#e8485a")); }); // 83타워
      g.layer(() => { g.ellipse(x + 8, y - 1, 3.4, 3.2, ramp("#e8384c")); g.rect(x + 8, y - 6, 1, 2, C("#4a8a3c")); }); g.layer(() => g.ellipse(x - 8, y, 3, 2.8, ramp("#e8384c"))); // 사과
    },
    changwon(g, B, x, y) {
      B.block(x + 9, y, 9, 8, "#8a98b8"); g.layer(() => { g.rect(x + 11, y - 17, 2, 9, C("#d8dcec")); g.rect(x + 15, y - 15, 2, 7, C("#d8dcec")); g.rect(x + 11, y - 15, 2, 1, C("#e8485a")); g.rect(x + 15, y - 13, 2, 1, C("#e8485a")); });
      for (const [dx, dy, s] of [[-14, 1, 1.5], [-6, -1, 1.9], [2, 2, 1.5], [-10, 4, 1.2]]) g.layer(() => { g.rect(x + dx - 0.5, y + dy - 3, 2, 3, C("#5a3a34")); g.ellipse(x + dx, y + dy - 3 - 3 * s, 4 * s, 3.4 * s, ramp(["#8a3a6a", "#e088b0", "#ffb8d4", "#ffdcea", "#ffffff"])); });
    },
    gwangju(g, B, x, y) {
      for (let i = 0; i < 9; i++) { const h = 9 + Math.round(Math.sin(i * 1.3 + 1) * 4 + (i > 2 && i < 7 ? 8 : 0)); g.layer(() => { const r = ramp("#8a8896"); g.rect(x - 14 + i * 3, y - h, 3, h, r[2]); g.rect(x - 14 + i * 3, y - h, 1, h, r[3]); g.rect(x - 14 + i * 3, y - h, 3, 1, r[4]); }); } // 주상절리
      B.tree(x - 16, y + 2, 1.1, "#5a9a3c"); B.tree(x + 15, y + 2, 1.3, "#5a9a3c"); B.hanok(x + 3, y + 5, 12, "#7a3c3c");
    },
    jeju(g, B, x, y) {
      B.peak(x + 8, y - 4, 54, 27, ramp(["#22443c", "#3a6e4c", "#5a9a54", "#8cc466", "#c8e890"]), true);
      g.layer(() => g.ellipse(x + 10, y - 30, 4, 1.4, ramp("#4aa0d8")), false);
      B.tree(x - 24, y + 3, 1.1, "#3f8a3c"); B.tree(x + 25, y + 2, 1.1, "#3f8a3c");
      for (const [a, b] of [[-25, -1], [-22, 1], [24, -2], [27, 0]]) g.rect(x + a, y + b, 1, 1, C("#ff9a2e"));
      g.layer(() => { const s = ramp("#7a8090"); g.rect(x - 14, y - 5, 7, 9, s[2]); g.rect(x - 14, y - 5, 2, 9, s[3]); g.rect(x - 15, y - 7, 9, 2, s[1]); g.rect(x - 13, y - 9, 5, 2, s[2]); g.px(x - 12, y - 3, s[0]); g.px(x - 9, y - 3, s[0]); g.rect(x - 11, y - 2, 1, 2, s[3]); g.rect(x - 13, y + 1, 4, 1, s[1]); });
      for (let i = 0; i < 26; i++) g.rect(x + 2 + ((i * 7) % 19), y + 1 + ((i * 5) % 6), 1, 1, C(i % 3 ? "#ffe04c" : "#ffb82c")); // 유채꽃
    },
    daejeon(g, B, x, y) {
      B.block(x - 20, y, 13, 10, "#c8b8a8"); B.block(x + 9, y, 12, 9, "#b8c0d0");
      g.layer(() => { g.poly([[x - 5, y - 1], [x - 1, y - 24], [x + 1, y - 24], [x + 5, y - 1]], ramp("#e8ecf8"), (px, py) => (py % 5 === 0 ? 1 : px < x ? 3 : 2)); g.ellipse(x, y - 25, 4.4, 2.6, ramp("#ffd34d")); g.rect(x, y - 34, 1, 8, C("#ffffff")); }); // 한빛탑
      g.layer(() => g.ellipse(x + 2, y + 6, 14, 4, ramp(["#1c4a7a", "#2c78b0", "#48a8d8", "#8ad8f4", "#e0faff"])));   // 오리연못
      g.layer(() => { g.ellipse(x + 6, y + 5, 2.4, 1.6, C("#ffffff")); g.rect(x + 8, y + 2, 1, 3, C("#ffffff")); g.px(x + 9, y + 2, C("#ff8c1a")); });
    },
    busan(g, B, x, y) {
      g.layer(() => { const w = C("#e8eef8"), d = C("#8a9ac0"); g.rect(x - 13, y + 5, 27, 1, w); for (const q of [-7, 7]) g.rect(x + q, y - 5, 2, 13, w); for (let i = -13; i <= 13; i++) { const k = Math.abs(Math.abs(i) - 7) / 7; g.px(x + i, y - 5 + Math.round((1 - (1 - k) * (1 - k)) * 8), d); } });
      B.block(x - 6, y - 5, 5, 14, "#8aa8d0"); B.block(x, y - 5, 5, 18, "#7a98c8"); B.block(x + 6, y - 4, 4, 11, "#a0b8d8");
    },
    pohang(g, B, x, y) { g.layer(() => { const r = ramp("#a8785a"); g.rect(x + 9, y - 3, 6, 6, r[2]); for (let i = 0; i < 4; i++) g.rect(x + 8 + i * 2, y - 9 + (i === 0 || i === 3 ? 2 : 0), 1, 7, r[3]); g.rect(x + 15, y - 5, 1, 4, r[1]); }); B.block(x - 12, y - 1, 6, 7, "#8a8fa8"); },
    jeonju(g, B, x, y) { B.hanok(x - 9, y - 1, 15); B.hanok(x + 9, y, 15, "#4a5468"); B.hanok(x, y + 5, 16, "#38506c"); },
    andong(g, B, x, y) { B.hanok(x - 6, y, 15, "#55493c"); g.layer(() => { g.ellipse(x + 10, y - 4, 4.6, 5.6, ramp("#d89048")); g.rect(x + 7, y - 5, 2, 1, C("#3a1c10")); g.rect(x + 11, y - 5, 2, 1, C("#3a1c10")); g.rect(x + 8, y - 1, 4, 1, C("#8c2030")); }); },
    mokpo(g, B, x, y) { g.layer(() => { g.rect(x + 7, y - 11, 4, 11, C("#ffffff")); g.rect(x + 6, y - 13, 6, 3, C("#e8485a")); }); B.block(x - 12, y, 7, 6, "#c8a890"); },
    rest(g, B, x, y, c) { g.layer(() => { g.rect(x - 10, y - 7, 20, 7, C("#f4ecd8")); g.rect(x - 11, y - 9, 22, 3, C(c)); for (let i = 0; i < 4; i++) g.rect(x - 9 + i * 5, y - 5, 3, 3, C("#8ad4f0")); g.rect(x + 12, y - 14, 1, 14, C("#8a8fa8")); g.rect(x + 9, y - 18, 7, 5, C("#3f7a4c")); g.rect(x + 11, y - 16, 3, 1, C("#ffffff")); }); },
    small(g, B, x, y) { B.block(x - 9, y, 5, 7, "#b8a090"); B.hanok(x + 5, y, 11, "#6a4a40"); },
  };

  /* ---------- 지도 굽기 ---------- */
  function build(owner = {}) {
    const G = geography(), g = new Grid(W, H), d = g.d, rnd = rng(4242);
    const cc = {}; const col = (h) => cc[h] || (cc[h] = hex(h));
    const mixp = (a, b, k) => pack((a[0] + (b[0] - a[0]) * k) | 0, (a[1] + (b[1] - a[1]) * k) | 0, (a[2] + (b[2] - a[2]) * k) | 0);
    const ownCol = RID.map((r) => col(owner[r] || (REGIONS[r].hero ? HEROES[REGIONS[r].hero].color : "#6a5a8a")));
    const own = RID.map((r) => !!owner[r]), lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
    // 1) 땅 바탕
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, m = G.mask[i]; if (!m) continue;
      const by = BAYER[(y & 3) * 4 + (x & 3)] / 16, e = G.elev[i], n = G.nz(x / 11 + 90, y / 11, 2);
      if (m === 2) { const v = e + (by - 0.5) * 0.2; const base = v > 0.62 ? "#4a4668" : v > 0.42 ? "#3e3a5c" : "#332f50"; d[i] = C(base); if (G.toSea[i] < 2) d[i] = C("#5a5478"); continue; }
      const r = G.reg[i], pal = BIOME[RID[r]], v = n * 0.75 + (0.35 - e * 0.55) + (by - 0.5) * 0.34;
      let c = col(pal[v > 0.72 ? 2 : v > 0.42 ? 1 : 0]);
      if (e > 0.52 + (by - 0.5) * 0.12) c = col(e > 0.72 ? "#5c7a5a" : "#5a8450");
      if (G.toSea[i] < 1.5) c = col("#f4dfa4"); else if (G.toSea[i] < 2.8 && by > 0.35) c = col("#e0c884");
      // 영토 색
      if (own[r] && G.toSea[i] >= 1.5) { // 정복한 땅 : 풀밭의 밝기는 유지하고 색상만 내 색으로
        const q = ownCol[r], L = lum(c) / lum(q), k = (x + y) % 6 === 0 ? 0.85 : 0.6;
        d[i] = mixp(c, [Math.min(255, q[0] * L * 1.06), Math.min(255, q[1] * L * 1.06), Math.min(255, q[2] * L * 1.06)], k);
      } else d[i] = mixp(c, ownCol[r], G.toSea[i] < 1.5 ? 0.1 : 0.06);
    }
    // 2) 경계선
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, r = G.reg[i]; if (r === 255) continue;
      const a = G.reg[i + 1], b = G.reg[i + W];
      if ((a !== r && a !== 255) || (b !== r && b !== 255)) { if (((x + y) >> 1) % 3 !== 0) d[i] = mixp(ownCol[r], [255, 255, 255], 0.35); }
      else { const a2 = G.reg[i - 1], b2 = G.reg[i - W], a3 = x > 1 ? G.reg[i - 2] : r; if ((a2 !== r && a2 !== 255) || (b2 !== r && b2 !== 255) || (a3 !== r && a3 !== 255)) d[i] = mixp([d[i] & 255, (d[i] >> 8) & 255, (d[i] >> 16) & 255], ownCol[r], own[r] ? 0.75 : 0.4); }
    }
    // 3) 해안 절벽 (입체감)
    for (let y = H - 2; y > 0; y--) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (G.mask[i]) continue;
      if (G.mask[i - W]) d[i] = C(G.mask[i - W] === 2 ? "#221e38" : "#a8825a"); else if (y > 1 && G.mask[i - 2 * W]) d[i] = C(G.mask[i - 2 * W] === 2 ? "#1a1730" : "#6e5048"); else if (y > 2 && G.mask[i - 3 * W]) d[i] = C("#123a68");
    }
    // 4) 강
    const wob = makeNoise(31);
    for (const rv of RIVERS) {
      const q = rv.p.map((p) => proj(p[0], p[1]));
      for (let k = 0; k + 1 < q.length; k++) {
        const a = q[k], b = q[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 0; s <= L; s += 0.5) {
          const t = s / L, w = rv.w * lerp(0.6, 1.15, (k + t) / (q.length - 1)), fade = Math.min(1, Math.min(s, L - s) / 6);
          const x = lerp(a[0], b[0], t) + (wob(a[0] + s / 9, k * 9, 2) - 0.5) * 9 * fade, y = lerp(a[1], b[1], t) + (wob(a[1] + s / 9 + 70, k * 9, 2) - 0.5) * 9 * fade;
          for (let j = -2; j <= 2; j++) for (let ii = -2; ii <= 2; ii++) { const h = Math.hypot(ii, j); const X = Math.round(x) + ii, Y = Math.round(y) + j, I = Y * W + X; if (G.mask[I] !== 1) continue; if (h <= w * 0.62) d[I] = C((X + Y * 2) % 9 === 0 ? "#9fe4f8" : "#46a4dc"); else if (h <= w * 0.62 + 0.9 && d[I] !== C("#46a4dc") && d[I] !== C("#9fe4f8")) d[I] = C("#2f6e86"); }
        }
      }
    }
    // 5) 도로 / 뱃길
    for (const r of roads) {
      if (r.type === "sea") { r.pts.forEach((p, i) => { const I = Math.round(p[1]) * W + Math.round(p[0]); if (i % 5 < 2 && !G.mask[I]) { d[I] = C("#d8f4ff"); d[I + 1] = C("#d8f4ff"); } }); continue; }
      for (const p of r.pts) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.hypot(i, j) < 1.9) { const I = Math.round(p[1] + j) * W + Math.round(p[0] + i); if (d[I]) d[I] = C("#6e5038"); }
    }
    for (const r of roads) if (r.type !== "sea") r.pts.forEach((p, k) => { for (let j = -1; j <= 0; j++) for (let i = -1; i <= 0; i++) { const I = Math.round(p[1] + j) * W + Math.round(p[0] + i); if (d[I]) d[I] = C(k % 6 < 1 ? "#c8a070" : "#ecd09a"); } });
    // 6) 산, 나무, 논밭 (뒤에서 앞으로)
    const B = builders(g), near = (x, y, m) => { for (const k in nodePos) { const big = NODES[k].kind === "city" || NODES[k].kind === "final" ? 1.5 : 1; if (Math.abs(nodePos[k][0] - x) < 17 * big * m && y - nodePos[k][1] < 15 * m && nodePos[k][1] - y < 24 * big * m) return true; } return false; };
    const onRoad = (x, y, m) => roads.some((r) => r.type !== "sea" && r.pts.some((p, i) => i % 2 === 0 && Math.abs(p[0] - x) < m && y - p[1] > -2 && y - p[1] < m * 1.6));
    const things = [];
    for (let y = 14; y < H - 8; y += 9) for (let x = 6; x < W - 6; x += 12) {
      const jx = x + rnd() * 8 - 4, jy = y + rnd() * 6 - 3, I = Math.round(jy) * W + Math.round(jx), m = G.mask[I]; if (!m || G.toSea[I] < 5) continue;
      const e = G.elev[I];
      if (e > 0.4) { const h = clamp(8 + (e - 0.4) * 30, 8, 21) * (0.85 + rnd() * 0.3); if (m === 1 && (near(jx, jy, 1) || onRoad(jx, jy, h * 0.5))) continue; things.push({ y: jy, k: "peak", x: jx, w: h * 1.35, h, north: m === 2, reg: RID[G.reg[I]], snow: e > 0.7 && jy < 330 }); }
    }
    for (let n = 0; n < 2300; n++) {
      const x = rnd() * W, y = rnd() * H, I = (y | 0) * W + (x | 0); if (G.mask[I] !== 1 || G.toSea[I] < 4) continue;
      const e = G.elev[I], den = G.nz2(x / 24, y / 24, 2); if (e > 0.52 || den + e * 0.5 < 0.58) continue;
      if (near(x, y, 0.85) || onRoad(x, y, 5)) continue;
      things.push({ y, k: "tree", x, s: 0.7 + rnd() * 0.4, reg: RID[G.reg[I]], q: rnd() });
    }
    const TREE = { dongducheon: ["#d8582c", "#e8942c", "#b8743a"], changwon: ["#f0a0c4", "#4c9a5a", "#f4b8d0"], gangneung: ["#2f6e50", "#2a6248", "#3a7a58"], jeju: ["#3f8a3c", "#58a03c", "#3f8a3c"], daegu: ["#7a9a3c", "#a8a03c", "#5c8a40"] };
    const ROCK = { base: ramp(["#1c3830", "#336048", "#548a56", "#88b86c", "#cfe4a0"]), gangneung: ramp(["#1f3444", "#3a5c60", "#5c8a7a", "#94bc9c", "#e4f4e0"]), dongducheon: ramp(["#3c2430", "#74443c", "#a86a40", "#d89c58", "#f8d898"]), daegu: ramp(["#3a3038", "#6a5a50", "#988464", "#c4b080", "#f0e4b8"]), north: ramp(["#191630", "#2c2848", "#444064", "#5e5a80", "#7e7aa0"]) };
    things.sort((a, b) => a.y - b.y);
    for (const t of things) {
      if (t.k === "peak") B.peak(t.x, t.y, t.w, t.h, t.north ? ROCK.north : ROCK[t.reg] || ROCK.base, t.snow && !t.north);
      else { const a = TREE[t.reg] || ["#3f8a4c", "#4c9a50", "#34784a"], c = a[(t.q * 3) | 0]; t.reg === "gangneung" ? B.pine(t.x, t.y, t.s * 0.8, c) : B.tree(t.x, t.y, t.s, c); }
    }
    // 논밭
    for (let n = 0; n < 60; n++) { const x = (rnd() * W) | 0, y = (rnd() * H) | 0; let ok = true; for (let j = 0; j < 7 && ok; j++) for (let i = 0; i < 11; i++) { const I = (y + j) * W + x + i; if (G.mask[I] !== 1 || G.toSea[I] < 6 || G.elev[I] > 0.26) { ok = false; break; } } if (!ok || near(x + 5, y + 5, 1) || onRoad(x + 5, y + 3, 9)) continue; const cs = rnd() > 0.5 ? ["#c8b84c", "#e4d468"] : ["#5c9a48", "#8cc458"]; for (let j = 0; j < 7; j++) for (let i = 0; i < 11; i++) d[(y + j) * W + x + i] = j === 0 || i === 0 || j === 6 || i === 10 ? C("#6e7a3c") : C(cs[j & 1]); }
    // 7) 랜드마크
    Object.keys(nodePos).sort((a, b) => nodePos[a][1] - nodePos[b][1]).forEach((k) => {
      const [x, y] = nodePos[k], N = NODES[k];
      if (LANDMARK[k]) LANDMARK[k](g, B, x - (N.kind === "city" ? 6 : 0), y - (N.kind === "city" ? 6 : 4));
      else if (N.kind === "shop") LANDMARK.rest(g, B, x, y - 4, k === "cheonan" ? "#c8785a" : "#d84a4a");
      else LANDMARK.small(g, B, x, y - 4);
    });
    // 울릉도 / 독도
    B.peak(ULLEUNG[0], ULLEUNG[1] + 4, 18, 14, ROCK.gangneung); B.tree(ULLEUNG[0] - 6, ULLEUNG[1] + 5, 0.8); B.peak(DOKDO[0] - 3, DOKDO[1] + 1, 7, 8, ROCK.base); B.peak(DOKDO[0] + 4, DOKDO[1] + 2, 6, 6, ROCK.base);
    g.layer(() => { g.rect(DOKDO[0] - 3, DOKDO[1] - 13, 1, 6, C("#e8eef8")); g.rect(DOKDO[0] - 2, DOKDO[1] - 13, 5, 3, C("#ffffff")); g.px(DOKDO[0], DOKDO[1] - 12, C("#e8384c")); g.px(DOKDO[0] + 1, DOKDO[1] - 12, C("#2c62c8")); }, false);
    // 8) 노드 발판
    for (const k in nodePos) { const [x, y] = nodePos[k], big = NODES[k].kind === "city" || NODES[k].kind === "final"; g.layer(() => { g.ellipse(x + 0.5, y + 6.5, big ? 8 : 6, big ? 3.6 : 2.8, C("#fff2cc")); g.ellipse(x + 0.5, y + 6.5, big ? 6 : 4.2, big ? 2.4 : 1.7, own[RID.indexOf(NODES[k].region)] ? pack(...hex(owner[NODES[k].region])) : C("#c89a64")); }); }
    // 휴전선 철책
    const dz = DMZ.map((p) => proj(p[0], p[1]));
    for (let k = 0; k + 1 < dz.length; k++) { const L = Math.hypot(dz[k + 1][0] - dz[k][0], dz[k + 1][1] - dz[k][1]); for (let s = 0; s < L; s++) { const x = lerp(dz[k][0], dz[k + 1][0], s / L), y = lerp(dz[k][1], dz[k + 1][1], s / L); d[Math.round(y) * W + Math.round(x)] = C(s % 4 < 2 ? "#ff7a8a" : "#5a2438"); if (s % 7 < 1) for (let j = 1; j < 4; j++) d[(Math.round(y) - j) * W + Math.round(x)] = C("#c8b8d0"); } }
    const cv = RPG.util.canvas(W, H); g.bake(); cv.getContext("2d").drawImage(g.cv, 0, 0);
    return cv;
  }

  /** 얕은 바다 띠 + 물거품 (정지) */
  function buildSea() {
    const G = geography(), cv = RPG.util.canvas(W, H), x2 = cv.getContext("2d"), im = x2.createImageData(W, H), o = new Uint32Array(im.data.buffer);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (G.mask[i]) continue;
      const by = BAYER[(y & 3) * 4 + (x & 3)] / 16, D = G.toLand[i] + (G.nz(x / 15, y / 15, 3) - 0.5) * 22 + Math.max(0, 44 - Math.min(x, W - 1 - x, H - 1 - y)) * 1.4, v = D + by * 9;
      o[i] = v < 9 ? C("#3f9ecb") : v < 19 ? C("#2f82ba") : v < 34 ? C("#2768a4") : v < 58 ? C("#20548e") : 0;
    }
    x2.putImageData(im, 0, 0);
    return cv;
  }
  const regionAt = (x, y) => { const G = geography(); x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return null; const r = G.reg[y * W + x]; return r === 255 ? null : RID[r]; };
  const isSea = (x, y) => { const G = geography(); x |= 0; y |= 0; return x < 0 || y < 0 || x >= W || y >= H || !G.mask[y * W + x]; };
  /** 해안 물거품 위치 (파도 애니메이션용) */
  function shore() { const G = geography(), a = []; for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x; if (!G.mask[i] && G.toLand[i] >= 3 && G.toLand[i] < 4.2 && (x * 7 + y * 13) % 5 < 2) a.push([x, y]); } return a; }

  /** a → b 최단 경로 (노드 배열). blocked: 지나갈 수 없는 노드 집합 */
  function path(a, b, blocked = new Set()) {
    if (a === b) return [a];
    const prev = { [a]: null }, dist = { [a]: 0 }, open = [a];
    while (open.length) {
      open.sort((p, q) => dist[p] - dist[q]);
      const c = open.shift(); if (c === b) break;
      if (c !== a && blocked.has(c)) continue;
      for (const r of roads) { const n = r.a === c ? r.b : r.b === c ? r.a : null; if (!n) continue; const nd = dist[c] + r.len * (r.type === "sea" ? 1.2 : 1); if (dist[n] === undefined || nd < dist[n]) { dist[n] = nd; prev[n] = c; if (!open.includes(n)) open.push(n); } }
    }
    if (prev[b] === undefined) return null;
    const out = [b]; while (prev[out[0]]) out.unshift(prev[out[0]]);
    return out;
  }
  function roadPts(a, b) { for (const r of roads) { if (r.a === a && r.b === b) return { pts: r.pts, type: r.type }; if (r.b === a && r.a === b) return { pts: r.pts.slice().reverse(), type: r.type }; } return null; }
  const neighbors = (a) => roads.filter((r) => r.a === a || r.b === a).map((r) => (r.a === a ? r.b : r.a));

  RPG.korea = { W, H, proj, build, buildSea, nodePos, roads, regionAt, isSea, shore, path, roadPts, neighbors, ULLEUNG, DOKDO, RID };
})();
