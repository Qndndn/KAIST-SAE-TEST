/* =========================================================
 * 새마을 RPG 원정 - 전투 배경 (지역별 픽셀 풍경)
 * paint(c, W, H, gy) : 화면 크기에 맞춰 한 번만 그려 캐시
 * anim(c, W, H, gy, t) : 물결/불빛/꽃잎 같은 움직임
 * gy = 땅(발바닥) 높이
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { draw, mixHex, BAYER } = RPG.px;
  const { rng, makeNoise, lerp, clamp, canvas } = RPG.util;
  const PAD = 20;

  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  /** 노이즈 능선 */
  function hills(c, W, base, amp, freq, seed, cols, o = {}) {
    const n = makeNoise(seed), [lo, mid, hi] = cols, top = [];
    for (let x = 0; x < W; x++) {
      let v = n(x * freq + 10, 0.5, o.oct || 3);
      if (o.sharp) v = 1 - Math.abs(v - 0.5) * 2;
      const y = Math.round(base - amp * v); top.push(y);
      R(c, x, y, 1, (o.bottom || base + 200) - y, mid); R(c, x, y, 1, o.rim || 1, hi);
      for (let k = 2; k < amp * 1.6; k++) { const b = BAYER[((y + k) & 3) * 4 + (x & 3)] / 16; if (k / (amp * 1.5) > b * 0.9 + 0.12) R(c, x, y + k, 1, 1, lo); }
      if (o.snow && v > o.snow) { const s = (v - o.snow) * amp * 1.1 + ((x * 7) % 3); R(c, x, y, 1, s, (x * 3 + y) % 7 < 2 ? "#c8d8f0" : "#f4faff"); }
    }
    return top;
  }
  function tufts(c, W, y0, y1, seed, cols, n, len = 3) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) { const y = lerp(y0, y1, r() * r()), x = r() * W, s = 1 + ((y - y0) / Math.max(1, y1 - y0)) * 1.4, h = Math.ceil(len * s * (0.5 + r())); R(c, x, y - h, 1, h, cols[(r() * cols.length) | 0]); if (r() > 0.5) R(c, x + 1, y - h + 1, 1, h - 1, cols[(r() * cols.length) | 0]); }
  }
  /** 바닥 : 위에서 아래로 어두워지는 디더 */
  function ground(c, W, H, y, cols, seed = 3, spec = 260) {
    draw.bands(c, 0, y, W, Math.min(120, H - y), cols); if (H > y + 120) R(c, 0, y + 120, W, H - y - 120, cols[cols.length - 1]);
    const r = rng(seed); for (let i = 0; i < spec; i++) { const yy = y + 2 + r() * r() * (H - y), w = 1 + r() * (2 + (yy - y) / 14); R(c, r() * W, yy, w, 1, r() > 0.5 ? cols[0] : cols[cols.length - 1]); }
  }
  function tower(c, x, y, w, h, col, seed, lit = "#ffe08a", dens = 0.45) {
    const r = rng(seed); R(c, x, y - h, w, h, col); R(c, x, y - h, 1, h, mixHex(col, "#ffffff", 0.18)); R(c, x + w - 2, y - h, 2, h, mixHex(col, "#000020", 0.3));
    for (let j = y - h + 3; j < y - 2; j += 4) for (let i = x + 2; i < x + w - 3; i += 3) if (r() < dens) R(c, i, j, 2, 2, r() > 0.2 ? lit : "#a8e4ff");
  }
  function pineTree(c, x, y, h, cols) { for (let k = 0; k < h; k++) { const w = Math.round(((k % (h / 3.4)) / (h / 3.4)) * h * 0.13 + (k / h) * h * 0.2) + 1; R(c, x - w, y - h + k, w, 1, cols[1]); R(c, x, y - h + k, w, 1, cols[0]); } R(c, x - 1, y, 2, 4, "#3a2418"); }
  function blob(c, x, y, r, cols, seed) { const q = rng(seed); for (let i = 0; i < 9; i++) { const a = q() * 6.28, d = q() * r * 0.7; draw.disc(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 + 1, r * 0.55, cols[0]); } for (let i = 0; i < 9; i++) { const a = q() * 6.28, d = q() * r * 0.6; draw.disc(c, x + Math.cos(a) * d - 1, y + Math.sin(a) * d * 0.6 - 1, r * 0.42, cols[1]); } for (let i = 0; i < 12; i++) { const a = q() * 6.28, d = q() * r * 0.6; draw.disc(c, x + Math.cos(a) * d - r * 0.15, y + Math.sin(a) * d * 0.5 - r * 0.25, r * 0.2, cols[2]); } }
  function trunk(c, x, y, h, w, col) { for (let k = 0; k < h; k++) { const s = Math.sin(k / 9) * 2, ww = w * (0.6 + 0.6 * (k / h) ** 2); R(c, x + s - ww / 2, y - h + k, ww, 1, col); R(c, x + s - ww / 2, y - h + k, 1, 1, mixHex(col, "#ffffff", 0.2)); } }
  function clouds(c, W, y0, y1, seed, cols, n) { const r = rng(seed); for (let i = 0; i < n; i++) { const x = r() * W, y = lerp(y0, y1, r()), s = 5 + r() * 9; for (let k = 0; k < 6; k++) draw.disc(c, x + (k - 2.5) * s * 0.8, y + Math.abs(k - 2.5) * 1.6, s * (0.9 - Math.abs(k - 2.5) * 0.2), cols[0]); for (let k = 0; k < 5; k++) draw.disc(c, x + (k - 2.3) * s * 0.75 - 1, y - 2 + Math.abs(k - 2) * 1.4, s * (0.68 - Math.abs(k - 2) * 0.16), cols[1]); } }
  function stars(c, W, h, seed, n) { const r = rng(seed); for (let i = 0; i < n; i++) R(c, r() * W, r() * h, 1, 1, ["#ffffff", "#a8b4ff", "#ffe8b0", "#6a70c0"][(r() * 4) | 0]); }
  function water(c, x, y, w, h, t, cols, dens = 0.16) { for (let j = 0; j < h; j += 2) { const s = 1 + j / 14; for (let i = 0; i < w * dens / s; i++) { const q = Math.sin(i * 91.7 + j * 13.3) * 0.5 + 0.5, xx = x + ((q * w + t * 0.004 * (1 + j * 0.05) * (j % 4 ? 1 : -1)) % w + w) % w; if (Math.sin(t / 500 + i * 2 + j) > -0.2) R(c, xx, y + j, 2 + s * 2.4, 1, cols[(i + j) % cols.length]); } } }
  function reflect(c, x, y, w, col, h, t) { for (let j = 0; j < h; j += 2) R(c, x + Math.sin(t / 300 + j * 0.8) * 1.5, y + j, w * (1 - j / h * 0.4), 1, col); }

  const S = {};

  /* ---------- 서울 : 한강 야경 ---------- */
  S.seoul = {
    light: "#b8a0ff",
    paint(c, W, H, gy) {
      const hz = gy - 42; draw.bands(c, 0, 0, W, hz, ["#080618", "#140e38", "#2c1a62", "#5a2c86", "#a8488c", "#f0887c"]); stars(c, W, hz * 0.6, 5, W / 4);
      draw.disc(c, W * 0.18, hz - 118, 15, "#fff4d0"); draw.disc(c, W * 0.18 + 6, hz - 122, 12, "#2a1860");
      const r = rng(11); for (let x = -8; x < W; x += 11 + r() * 8) tower(c, x, hz, 10 + r() * 9, 20 + r() * 40, "#2a1f58", (x * 7) | 0, "#ffb86c", 0.25);
      hills(c, W, hz + 2, 30, 0.017, 21, ["#120c30", "#1a1240", "#3a2a78"], { bottom: hz + 4 });
      const nx = W * 0.5; hills(c, W, hz + 4, 8, 0.05, 23, ["#120c30", "#1e1548", "#3a2a78"], { bottom: hz + 6 });
      for (let k = 0; k < 40; k++) { const w = Math.sqrt(k) * 11; R(c, nx - w, hz - 34 + k, w * 2, 1, "#181038"); } // 남산
      R(c, nx - 2, hz - 78, 4, 46, "#d8dcf4"); R(c, nx + 1, hz - 78, 1, 46, "#8a8cc0"); R(c, nx - 7, hz - 84, 14, 9, "#c8ccec"); R(c, nx - 8, hz - 81, 16, 2, "#5cc8ff"); R(c, nx - 4, hz - 88, 8, 4, "#a8acd8"); R(c, nx - 1, hz - 112, 2, 24, "#e8485a"); // 남산타워
      const lx = W * 0.8; for (let k = 0; k < 118; k++) { const w = 3 + 6.5 * Math.min(1, k / 90); R(c, lx - w, hz - 118 + k, w, 1, "#5a6cb8"); R(c, lx, hz - 118 + k, w, 1, "#2c3478"); if (k % 4 === 0 && k > 8) R(c, lx - w + 1, hz - 118 + k, w * 1.6, 1, k % 12 === 0 ? "#fff0b0" : "#8ab8ff"); } // 롯데월드타워
      for (let x = -4; x < W; x += 13 + r() * 9) tower(c, x, hz + 3, 11 + r() * 8, 9 + r() * 22, "#181040", (x * 3 + 5) | 0, "#ffd878", 0.5);
      R(c, 0, hz, W, 30, "#1c1850"); draw.bands(c, 0, hz, W, 30, ["#7a3a86", "#3a2470", "#1a1450", "#141040"]);
      R(c, 0, hz + 10, W, 3, "#4a4684"); R(c, 0, hz + 10, W, 1, "#8a86c8"); for (let x = 6; x < W; x += 26) { R(c, x, hz + 13, 4, 14, "#38346c"); R(c, x + 12, hz + 5, 1, 5, "#c8c4f0"); } // 다리
      ground(c, W, H, gy - 14, ["#4a4470", "#37325c", "#262148", "#191534"]); R(c, 0, gy - 16, W, 2, "#8a84c0"); for (let x = 0; x < W; x += 9) R(c, x, gy - 24, 1, 8, "#6a649c"); R(c, 0, gy - 24, W, 1, "#a8a2dc");
      for (let x = 4; x < W; x += 46) R(c, x, gy + 16, 22, 2, "#6a6494");
    },
    anim(c, W, H, gy, t) {
      const hz = gy - 42; for (let x = 18; x < W; x += 26) { reflect(c, x - 1, hz + 14, 2, "#ffd878", 14, t + x * 20); draw.glow(c, x, hz + 5, 5, "#ffcf70", 0.7); }
      if (Math.sin(t / 400) > 0) draw.glow(c, W * 0.5, hz - 112, 6, "#ff4a5c"); draw.glow(c, W * 0.8, hz - 119, 8, "#8ab8ff", 0.6 + Math.sin(t / 700) * 0.3);
      for (let i = 0; i < 6; i++) { const x = (i * 97 + t * 0.03 * (i % 2 ? 1 : -1) + 9999) % (W + 20) - 10; R(c, x, hz + 9, 3, 1, i % 2 ? "#ff5a6c" : "#fff0c0"); }
    },
  };

  /* ---------- 대구 : 대프리카 석양 ---------- */
  S.daegu = {
    light: "#ffb070",
    paint(c, W, H, gy) {
      const hz = gy - 30; draw.bands(c, 0, 0, W, hz, ["#3a0c38", "#7c1c44", "#c83a3c", "#f4702c", "#ffb43c", "#ffe890"]);
      const sx = W * 0.5, sy = hz - 40; draw.disc(c, sx, sy, 44, "#ffd85c"); draw.disc(c, sx, sy, 38, "#fff0a0"); for (let k = 0; k < 6; k++) R(c, sx - 50, sy + 8 + k * 7, 100, 1 + k * 0.7, "#ff9a3c");
      clouds(c, W, hz * 0.2, hz * 0.55, 8, ["#8c2448", "#e85a44"], 7);
      hills(c, W, hz + 4, 46, 0.012, 31, ["#5a1c3c", "#7a2a44", "#d8583c"], { bottom: hz + 6, sharp: true }); hills(c, W, hz + 5, 22, 0.02, 32, ["#3a1430", "#4e1c38", "#a83c3c"], { bottom: hz + 6 });
      const tx = W * 0.76; for (let k = 0; k < 92; k++) { const w = 3 + (k / 92) ** 2 * 7; R(c, tx - w, hz - 92 + k, w * 2, 1, "#3a1838"); R(c, tx - w, hz - 92 + k, 1, 1, "#ff9a5c"); } draw.disc(c, tx, hz - 96, 11, "#3a1838"); R(c, tx - 15, hz - 98, 30, 5, "#4e2244"); R(c, tx - 15, hz - 98, 30, 1, "#ff9a5c"); R(c, tx - 12, hz - 96, 24, 1, "#ffe08a"); R(c, tx - 1, hz - 134, 2, 30, "#3a1838"); // 83타워
      const r = rng(5); for (let x = -5; x < W; x += 12 + r() * 9) tower(c, x, hz + 6, 10 + r() * 8, 9 + r() * 20, "#2c1230", (x * 5) | 0, "#ffc060", 0.4);
      ground(c, W, H, gy - 26, ["#c8744c", "#a85840", "#7a3a38", "#4c2030"], 9, 340); R(c, 0, gy - 27, W, 1, "#ffc080");
      for (let i = 0; i < 26; i++) { let x = r() * W, y = gy - 20 + r() * (H - gy); for (let k = 0; k < 9; k++) { R(c, x, y, 2, 1, "#5a2a30"); x += r() * 5 - 1; y += r() * 3 - 1; } } // 갈라진 땅
    },
    anim(c, W, H, gy, t) { // 아지랑이
      const b = RPG.screen.buf; if (c.canvas !== b) return; const y0 = gy - 62;
      for (let j = 0; j < 34; j += 1) { const s = Math.round(Math.sin(t / 170 + j * 0.7) * 1.2); if (s) c.drawImage(b, 0, y0 + j, W, 1, s, y0 + j, W, 1); }
      for (let i = 0; i < 14; i++) { const q = (t * 0.018 + i * 61) % 150; R(c, (i * 83 + Math.sin(t / 600 + i) * 9 + W) % W, gy + 30 - q, 1, 1, i % 2 ? "#ffd070" : "#ff8a4c"); }
    },
  };

  /* ---------- 창원 : 진해 벚꽃 ---------- */
  S.changwon = {
    light: "#ffd8ea", petals: ["#ffc4dc", "#ff9ec4", "#ffffff"],
    paint(c, W, H, gy) {
      const hz = gy - 34; draw.bands(c, 0, 0, W, hz, ["#4a86d8", "#7ab4ec", "#b4dcf8", "#e8f0fc", "#ffe4ee"]); clouds(c, W, hz * 0.15, hz * 0.5, 17, ["#d8e8fa", "#ffffff"], 6);
      hills(c, W, hz + 2, 40, 0.013, 41, ["#5a8ab0", "#6c9cc0", "#a8ccE0".toLowerCase()], { bottom: hz + 4 });
      R(c, 0, hz - 6, W, 10, "#5aa0d0"); for (const x of [W * 0.12, W * 0.82]) { R(c, x, hz - 58, 4, 54, "#e86a4c"); R(c, x - 26, hz - 58, 62, 4, "#e86a4c"); R(c, x - 26, hz - 54, 62, 1, "#a03c34"); R(c, x + 22, hz - 54, 1, 26, "#5a5a70"); R(c, x + 18, hz - 30, 9, 6, "#4a8ae0"); for (let k = 0; k < 20; k++) R(c, x + 2 - k, hz - 78 + k, 1, 1, "#e86a4c"); R(c, x + 1, hz - 78, 2, 20, "#e86a4c"); } // 조선소 크레인
      hills(c, W, hz + 8, 12, 0.03, 43, ["#5a9a5c", "#78b468", "#b0d888"], { bottom: gy });
      for (let i = 0; i < 9; i++) { const x = ((i + 0.3) / 9) * W, s = 12 + (i * 7) % 6; trunk(c, x, gy - 14, 24, 4, "#5a3a40"); blob(c, x, gy - 44, s * 1.35, ["#c8689c", "#f49cc0", "#ffd0e2"], i + 60); }
      ground(c, W, H, gy - 18, ["#c0d890", "#98c070", "#6c9c58", "#426e48"], 13); tufts(c, W, gy - 16, H, 14, ["#7ab05c", "#a8d078", "#ffc4dc", "#ffb0d0"], 260);
      const r = rng(3); for (let i = 0; i < 240; i++) { const y = gy - 14 + r() * r() * (H - gy + 10); R(c, r() * W, y, 2, 1, ["#ffd8e8", "#ffb8d4", "#ff9cc0"][(r() * 3) | 0]); }
      trunk(c, 10, gy + 2, 82, 10, "#4a2e38"); trunk(c, W - 10, gy + 2, 88, 11, "#4a2e38"); blob(c, 8, gy - 92, 42, ["#b85890", "#f090ba", "#ffcce0"], 71); blob(c, W - 6, gy - 98, 46, ["#b85890", "#f090ba", "#ffcce0"], 72);
    },
  };

  /* ---------- 인천 : 항구와 공항 ---------- */
  S.incheon = {
    light: "#a8f0e0",
    paint(c, W, H, gy) {
      const hz = gy - 48; draw.bands(c, 0, 0, W, hz, ["#0c2a44", "#16506a", "#2c8a8c", "#7cc8a8", "#f4e8a8"]); clouds(c, W, hz * 0.2, hz * 0.7, 27, ["#2a7a84", "#6cbcac"], 6);
      draw.bands(c, 0, hz, W, 34, ["#8cd4b8", "#3a9a9c", "#1c6a80", "#14506a"]);
      const bx = W * 0.42; R(c, 0, hz + 2, W, 2, "#dcece4"); for (const x of [bx - 46, bx + 46]) { R(c, x - 1, hz - 58, 3, 62, "#ecf6f0"); R(c, x + 1, hz - 58, 1, 62, "#8ab4b4"); for (let k = 1; k < 9; k++) { draw.line(c, x, hz - 56 + k * 3, x - k * 7, hz + 2, "#b8d8d0"); draw.line(c, x, hz - 56 + k * 3, x + k * 7, hz + 2, "#b8d8d0"); } } // 인천대교
      const sx = W * 0.8; R(c, sx - 44, hz + 12, 88, 10, "#8c2c3c"); R(c, sx - 40, hz + 20, 80, 4, "#5a1c30"); R(c, sx - 44, hz + 11, 88, 1, "#e8707c"); const cs = ["#f0903c", "#3c8ad8", "#4cb86a", "#e8c84c", "#c84a5a", "#b8c4d4"], r = rng(4); for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) if (j < 2 || r() > 0.3) { const q = cs[(r() * 6) | 0]; R(c, sx - 38 + i * 9, hz + 5 - j * 6, 8, 5, q); R(c, sx - 38 + i * 9, hz + 5 - j * 6, 8, 1, mixHex(q, "#ffffff", 0.35)); } R(c, sx + 34, hz - 14, 8, 26, "#e8f0ec"); R(c, sx + 34, hz - 11, 8, 2, "#1c3a4c");
      ground(c, W, H, gy - 16, ["#7a94a0", "#5a7484", "#3c5264", "#263848"], 19); R(c, 0, gy - 18, W, 3, "#e8c84c"); for (let x = 0; x < W; x += 12) R(c, x, gy - 18, 6, 3, "#2a2e3c");
      for (const [x, k] of [[6, 0], [W - 40, 1]]) for (let j = 0; j < 3; j++) { const q = cs[(j * 2 + k * 3) % 6]; R(c, x, gy - 30 - j * 14, 34, 13, q); R(c, x, gy - 30 - j * 14, 34, 1, mixHex(q, "#ffffff", 0.4)); for (let i = 3; i < 34; i += 4) R(c, x + i, gy - 28 - j * 14, 1, 10, mixHex(q, "#000020", 0.25)); }
    },
    anim(c, W, H, gy, t) {
      const hz = gy - 48; water(c, 0, hz + 5, W, 26, t, ["#c8f4dc", "#5cc0b8", "#2c8090"]); const x = (t * 0.022) % (W + 200) - 60, y = hz - 92 - x * 0.12;
      R(c, x, y, 26, 4, "#f4faff"); R(c, x + 26, y + 1, 3, 2, "#c8dcec"); R(c, x - 2, y - 5, 4, 6, "#e8485a"); R(c, x + 8, y + 3, 8, 2, "#a8c0d4"); R(c, x + 4, y + 5, 8, 1, "#8aa4bc"); R(c, x + 4, y + 1, 20, 1, "#3c6a9c"); // 비행기
      for (let i = 0; i < 5; i++) { const gx = (i * 77 + t * 0.03) % (W + 30) - 15, yy = hz - 40 - i * 9 + Math.sin(t / 400 + i) * 4, f = Math.sin(t / 120 + i) > 0 ? -2 : 1; R(c, gx - 3, yy + f, 3, 1, "#ffffff"); R(c, gx, yy, 2, 1, "#ffffff"); R(c, gx + 2, yy + f, 3, 1, "#ffffff"); }
    },
  };

  /* ---------- 동두천 : 소요산 단풍 ---------- */
  S.dongducheon = {
    light: "#ffd08a", petals: ["#e8482c", "#ff9a2c", "#ffd04c"],
    paint(c, W, H, gy) {
      const hz = gy - 26; draw.bands(c, 0, 0, W, hz, ["#4c7ab8", "#88b0d4", "#d8dcc8", "#ffe0a0", "#ffc878"]); clouds(c, W, hz * 0.15, hz * 0.45, 37, ["#e0d8c8", "#fff8e8"], 5);
      hills(c, W, hz, 88, 0.011, 51, ["#8a5a6c", "#a87078", "#e8b090"], { sharp: true, bottom: hz + 4 }); hills(c, W, hz + 2, 58, 0.017, 52, ["#8c3c2c", "#b8582c", "#f49a3c"], { sharp: true, bottom: hz + 6 }); hills(c, W, hz + 8, 26, 0.03, 53, ["#7a3024", "#a84a28", "#e88a34"], { bottom: gy });
      const wx = W * 0.62; for (let k = 0; k < 40; k++) R(c, wx + Math.sin(k / 5), hz - 34 + k, 4, 1, k % 3 ? "#d8f0fc" : "#a8d4ec"); // 폭포
      const px = W * 0.3, py = gy - 16; R(c, px - 24, py - 20, 48, 20, "#a83c30"); for (let i = 0; i < 6; i++) R(c, px - 24 + i * 9, py - 20, 3, 20, "#7a2424"); R(c, px - 14, py - 14, 28, 14, "#e8d0a0"); for (let k = 0; k < 13; k++) R(c, px - 34 + k * 0.8 - (k > 10 ? 3 : 0), py - 34 + k, 68 - k * 1.6 + (k > 10 ? 6 : 0) + k * 1.0, 1, k % 3 ? "#3c5a5c" : "#5c7c78"); R(c, px - 26, py - 36, 52, 2, "#6c8c88"); R(c, px - 36, py - 22, 72, 2, "#4c9a6c"); // 자재암
      ground(c, W, H, gy - 18, ["#d8a454", "#b87c40", "#8a5434", "#54302c"], 23); tufts(c, W, gy - 16, H, 24, ["#e8b04c", "#c87838", "#e85c2c"], 220);
      const r = rng(6); for (let i = 0; i < 300; i++) R(c, r() * W, gy - 14 + r() * r() * (H - gy + 12), 2, 1, ["#e8482c", "#ff8a2c", "#ffc83c", "#b8341c"][(r() * 4) | 0]);
      trunk(c, 14, gy + 2, 78, 9, "#4a2a24"); trunk(c, W - 16, gy, 84, 10, "#4a2a24"); blob(c, 10, gy - 88, 40, ["#a82c1c", "#e8502c", "#ff8a3c"], 81); blob(c, W - 12, gy - 94, 44, ["#b8541c", "#f0902c", "#ffc84c"], 82); blob(c, W * 0.86, gy - 60, 20, ["#a82c1c", "#d8442c", "#ff7a3c"], 83);
    },
  };

  /* ---------- 강릉 : 동해 일출 ---------- */
  S.gangneung = {
    light: "#ffe0b0",
    paint(c, W, H, gy) {
      const hz = gy - 56; draw.bands(c, 0, 0, W, hz, ["#2c4a9c", "#5a7cc8", "#a89cd8", "#f0a8b8", "#ffc890", "#fff0b0"]); clouds(c, W, hz * 0.3, hz * 0.8, 47, ["#c890b8", "#ffc4b4"], 8);
      draw.disc(c, W * 0.5, hz - 4, 25, "#ffe27a"); draw.disc(c, W * 0.5, hz - 4, 21, "#fff8d0");
      draw.bands(c, 0, hz, W, 36, ["#ffd8a0", "#7ab0d0", "#3a80c0", "#2460a4"]); R(c, 0, hz, W, 1, "#fff4c8");
      const lx = W * 0.86; for (let k = 0; k < 18; k++) R(c, lx - 14 - k, hz + 8 + k * 0.5, 28 + k * 2, 1, k % 3 ? "#5a5a78" : "#7a7a98"); for (let k = 0; k < 38; k++) { const w = 4 + k * 0.06; R(c, lx - w, hz - 30 + k, w * 2, 1, Math.floor(k / 8) % 2 ? "#ffffff" : "#e8485a"); R(c, lx + w - 2, hz - 30 + k, 2, 1, Math.floor(k / 8) % 2 ? "#c8c8dc" : "#a82c44"); } R(c, lx - 6, hz - 39, 12, 8, "#3a3a58"); R(c, lx - 4, hz - 38, 8, 6, "#fff0a0"); R(c, lx - 7, hz - 42, 14, 3, "#e8485a"); // 등대
      ground(c, W, H, gy - 22, ["#fff0c8", "#f0d498", "#d4ac70", "#a47c54"], 29, 420); R(c, 0, gy - 24, W, 2, "#ffffff"); R(c, 0, gy - 22, W, 2, "#d8b888");
      for (const [x, h] of [[8, 96], [26, 78], [W - 12, 104]]) { trunk(c, x, gy - 4, h, 5, "#6a4430"); for (const [dx, dy, s] of [[0, 0, 15], [-10, 10, 10], [11, 8, 11], [3, -9, 10]]) blob(c, x + dx, gy - 6 - h + dy, s, ["#1c4a3c", "#2c6a4c", "#4c9464"], x + dx + 50); } // 해송
      const cx = W * 0.2; R(c, cx, gy - 48, 46, 34, "#fff4e0"); R(c, cx, gy - 48, 2, 34, "#ffffff"); R(c, cx + 42, gy - 48, 4, 34, "#d8bc9c"); R(c, cx - 4, gy - 54, 54, 7, "#8a4c30"); for (let i = 0; i < 9; i++) R(c, cx - 3 + i * 6, gy - 47, 4, 5, i % 2 ? "#e8785a" : "#ffffff"); R(c, cx + 6, gy - 36, 14, 12, "#5ca4c4"); R(c, cx + 7, gy - 35, 5, 10, "#a8dcec"); R(c, cx + 27, gy - 38, 10, 24, "#6a3a28"); R(c, cx + 14, gy - 68, 16, 13, "#fff4e0"); R(c, cx + 16, gy - 65, 10, 7, "#7a4428"); R(c, cx + 29, gy - 64, 3, 5, "#fff4e0"); // 카페
      const ux = W * 0.68; R(c, ux, gy - 40, 2, 28, "#f4f4f4"); for (let k = 0; k < 9; k++) for (let i = -20; i < 22; i++) if (Math.abs(i) < 6 + k * 1.8) R(c, ux + i, gy - 48 + k, 1, 1, Math.floor((i + 40) / 7) % 2 ? "#5cb8e8" : "#ffffff");
    },
    anim(c, W, H, gy, t) {
      const hz = gy - 56; water(c, 0, hz + 2, W, 30, t, ["#fff0c0", "#8cc8e4", "#4c94d0"], 0.2); for (let j = 0; j < 30; j += 2) R(c, W * 0.5 - 12 + Math.sin(t / 300 + j) * 3 + j * 0.2, hz + j, 24 - j * 0.4, 1, "#fff0b0");
      const s = Math.sin(t / 1100) * 4; for (let x = 0; x < W; x += 2) R(c, x, gy - 26 + s + Math.sin(x / 13 + t / 700) * 2, 2, 2, "#ffffff"); draw.glow(c, W * 0.86, hz - 35, 12, "#fff0a0", 0.6 + Math.sin(t / 500) * 0.4);
      const sx = W * 0.2 + 20; for (let i = 0; i < 3; i++) { const q = (t / 26 + i * 12) % 34; R(c, sx + Math.sin(q / 5 + i) * 2, gy - 70 - q, 1, 2, q < 22 ? "#ffffff" : "#ffe4d8"); }
    },
  };

  /* ---------- 광주 : 무등산 주상절리 ---------- */
  S.gwangju = {
    light: "#ffe4c0",
    paint(c, W, H, gy) {
      const hz = gy - 24; draw.bands(c, 0, 0, W, hz, ["#2c5aa8", "#5c94d4", "#a4ccec", "#f0e4d0"]); clouds(c, W, hz * 0.15, hz * 0.6, 57, ["#c4d8ec", "#ffffff"], 7);
      hills(c, W, hz + 2, 62, 0.012, 61, ["#4a7a7c", "#5c9088", "#9cc8a8"], { bottom: hz + 4 }); hills(c, W, hz + 6, 30, 0.02, 62, ["#3c6a48", "#54864c", "#9cbc60"], { bottom: gy });
      const n = makeNoise(9), cols = ["#4c4654", "#6e6672", "#948c92", "#bcb4b0"]; for (let x = -4; x < W; x += 9) { const k = Math.abs(x / W - 0.5) * 2, h = 34 + n(x / 22, 3, 2) * 70 * (0.45 + k * 0.75), w = 8, y = gy - 14 - h; R(c, x, y, w, h, cols[1]); R(c, x, y, 3, h, cols[2]); R(c, x + 6, y, 2, h, cols[0]); R(c, x + 1, y - 1, 6, 1, cols[3]); R(c, x, y, w, 1, cols[3]); for (let j = 12; j < h; j += 13 + (x % 5)) R(c, x, y + j, w, 1, cols[0]); if (n(x, 9, 1) > 0.55) R(c, x + 1, y - 3, 5, 2, "#7a9c4c"); }
      ground(c, W, H, gy - 15, ["#a8b86c", "#849a54", "#5c7444", "#384c38"], 33); tufts(c, W, gy - 13, H, 34, ["#b8c870", "#7c9c4c", "#e8dcb0", "#d8c890"], 420, 6); // 억새
      for (let i = 0; i < 9; i++) { const r = rng(i + 90), x = r() * W, y = gy + 8 + r() * 26, s = 3 + r() * 5; draw.disc(c, x, y, s, "#6e6672"); draw.disc(c, x - 1, y - 1, s * 0.7, "#948c92"); }
    },
    anim(c, W, H, gy, t) { for (let i = 0; i < 26; i++) { const x = (i * 53 + t * 0.03) % (W + 10), y = gy - 30 - ((i * 29) % 90) + Math.sin(t / 500 + i) * 6; R(c, x, y, 1, 1, "#fff8e0"); } },
  };

  /* ---------- 제주 : 유채꽃과 한라산 ---------- */
  S.jeju = {
    light: "#fff0b8", petals: ["#ffe04c", "#fff4a0", "#ffc82c"],
    paint(c, W, H, gy) {
      const hz = gy - 40; draw.bands(c, 0, 0, W, hz, ["#1c7ad0", "#4ca8ec", "#94d4f8", "#dcf4fc"]); clouds(c, W, hz * 0.15, hz * 0.7, 67, ["#c8e4f8", "#ffffff"], 7);
      const mx = W * 0.5; for (let k = 0; k < 92; k++) { const w = 16 + (k / 92) ** 1.7 * W * 0.44, j = Math.sin(k * 1.3) * 2; R(c, mx - w + j, hz - 92 + k, w * 2, 1, k < 17 + (k % 3) ? "#f0f8ff" : "#4a8a78"); R(c, mx + w * 0.2 + j, hz - 92 + k, w * 0.8, 1, k < 17 + (k % 3) ? "#b8d0e8" : "#356c64"); if (k > 16) for (let i = 0; i < 5; i++) R(c, mx - w + ((k * 37 + i * 91) % (w * 2)), hz - 92 + k, 3, 1, "#6cac84"); } R(c, mx - 12, hz - 93, 24, 2, "#3c7a94"); // 한라산
      hills(c, W, hz + 4, 12, 0.02, 72, ["#3c7c4c", "#5a9c4c", "#a4cc5c"], { bottom: gy }); R(c, 0, hz + 2, W * 0.16, 7, "#3c9cd8"); R(c, W * 0.86, hz + 2, W * 0.14, 7, "#3c9cd8");
      const wx = W * 0.84; for (let k = 0; k < 62; k++) R(c, wx - 1, hz - 58 + k, 2 + k * 0.03, 1, "#ffffff"); // 풍력발전기 기둥
      draw.bands(c, 0, gy - 34, W, 20, ["#b8c83c", "#f4d83c", "#ffe45c"]); const r = rng(8); for (let i = 0; i < W * 2.4; i++) R(c, r() * W, gy - 36 + r() * 22, 1 + r() * 2, 1, ["#fff080", "#ffd82c", "#e8b81c", "#8cb03c"][(r() * 4) | 0]); // 유채꽃밭
      for (let x = -3; x < W; x += 8) for (let j = 0; j < 3; j++) { const q = ((x * 7 + j * 5) % 5) - 2; R(c, x + (j % 2) * 4, gy - 22 + j * 5, 8, 5, "#2c2c38"); R(c, x + (j % 2) * 4, gy - 22 + j * 5, 7, 4, ["#4c4e5c", "#5c5e6c", "#444654"][(q + 5) % 3]); R(c, x + (j % 2) * 4, gy - 22 + j * 5, 6, 1, "#7c8090"); } // 돌담
      ground(c, W, H, gy - 7, ["#8cc05c", "#68a04c", "#447c44", "#2c543c"], 43); tufts(c, W, gy - 5, H, 44, ["#a8d468", "#5c9c48", "#ffe04c", "#ffd02c"], 300);
      const h = RPG.bakeSprite(RPG.summons.harubang, 0, 0.8); c.drawImage(h, 2, gy - h.height + 4); c.save(); c.translate(W - 2, 0); c.scale(-1, 1); c.drawImage(h, 0, gy - h.height + 4); c.restore();
    },
    anim(c, W, H, gy, t) { const hz = gy - 40, wx = W * 0.84, wy = hz - 58; for (let i = 0; i < 3; i++) { const a = t / 900 + i * 2.094; draw.line(c, wx, wy, wx + Math.cos(a) * 28, wy + Math.sin(a) * 28, "#ffffff", 2); } R(c, wx - 1, wy - 1, 3, 3, "#c8d8e8"); },
  };

  /* ---------- 대전 KAIST : 최종 결전 ---------- */
  S.kaist = {
    light: "#c8a0ff",
    paint(c, W, H, gy) {
      const hz = gy - 38; draw.bands(c, 0, 0, W, hz, ["#05030f", "#12082c", "#2a0f52", "#5a1a78", "#a02c7c"]); stars(c, W, hz * 0.8, 77, W / 2);
      hills(c, W, hz + 2, 34, 0.015, 81, ["#0c0620", "#160a34", "#4a2070"], { bottom: hz + 4 });
      const bx = W * 0.16; R(c, bx - 40, hz - 40, 80, 44, "#241848"); for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) R(c, bx - 37 + i * 6.4, hz - 36 + j * 10, 4, 5, (i * 3 + j * 5) % 4 ? "#3a2a6c" : "#ffd878"); R(c, bx - 42, hz - 43, 84, 3, "#4a3884"); // 본관
      const lx = W * 0.84; R(c, lx - 34, hz - 30, 68, 34, "#20143e"); for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) R(c, lx - 31 + i * 6.4, hz - 27 + j * 10, 4, 6, (i * 5 + j * 3) % 5 ? "#34245e" : "#ffc860"); R(c, lx - 36, hz - 33, 72, 3, "#46327c");
      const tx = W * 0.5; for (let k = 0; k < 96; k++) { const w = 3 + (k / 96) ** 1.6 * 15; R(c, tx - w, hz - 96 + k, w, 1, k % 9 < 1 ? "#7a6cc0" : "#cfc4f4"); R(c, tx, hz - 96 + k, w, 1, k % 9 < 1 ? "#4a3c8c" : "#8c7cc8"); } R(c, tx - 9, hz - 104, 18, 8, "#ffd34d"); R(c, tx - 9, hz - 104, 18, 2, "#fff4b0"); R(c, tx - 1, hz - 130, 2, 26, "#e8e0ff"); // 한빛탑
      R(c, W * 0.1, hz + 6, W * 0.8, 22, "#1c1048"); draw.bands(c, W * 0.06, hz + 8, W * 0.88, 18, ["#5a2c8c", "#2c1c6c", "#1a1250"]); for (let x = 0; x < W; x += 5) { const y = hz + 5 + Math.sin(x / 11) * 1.5; draw.disc(c, x, y + 23, 3 + (x % 3), "#3c3458"); draw.disc(c, x - 1, y + 22, 2, "#5c5280"); } // 오리연못
      ground(c, W, H, gy - 12, ["#4a3c84", "#362a68", "#241a4c", "#160f32"], 53); tufts(c, W, gy - 10, H, 54, ["#5c4ca0", "#3c2e74", "#8c6ce0"], 260);
      const cx = W * 0.5, cy = gy + 12; for (let i = 0; i < 220; i++) { const a = (i / 220) * 6.283; R(c, cx + Math.cos(a) * W * 0.4, cy + Math.sin(a) * 15, 2, 1, "#c88cff"); R(c, cx + Math.cos(a) * W * 0.34, cy + Math.sin(a) * 12, 1, 1, "#8c5ce0"); }
    },
    anim(c, W, H, gy, t) {
      const hz = gy - 38; for (let k = 0; k < 5; k++) for (let x = 0; x < W; x += 3) { const y = hz * 0.28 + k * 7 + Math.sin(x / 38 + t / 1400 + k) * 13 + Math.sin(x / 15 - t / 900) * 4, a = Math.sin(x / 26 + t / 1100 + k * 2); if (a > 0) { c.globalAlpha = 0.10 + a * 0.13; R(c, x, y, 3, 26 + a * 20, ["#5cffc0", "#5cc8ff", "#b05cff", "#ff5cc0", "#5cffd8"][k]); } } c.globalAlpha = 1; // 오로라
      water(c, W * 0.08, hz + 9, W * 0.84, 16, t, ["#c88cff", "#7c5ce0", "#5c3cb0"], 0.14); draw.glow(c, W * 0.5, hz - 100, 26, "#ffd34d", 0.5 + Math.sin(t / 420) * 0.3);
      for (let i = 0; i < 18; i++) { const q = (t * 0.02 + i * 47) % 170; R(c, (i * 71) % W, gy + 40 - q, 1, 2, i % 2 ? "#c88cff" : "#8ce8ff"); }
    },
  };

  /* ---------- 길 위 : 논밭 국도 ---------- */
  S.road = {
    light: "#ffffff",
    paint(c, W, H, gy) {
      const hz = gy - 30; draw.bands(c, 0, 0, W, hz, ["#3c8ce0", "#74b8f0", "#b8e0f8", "#f0f8e8"]); clouds(c, W, hz * 0.1, hz * 0.7, 87, ["#c4e0f4", "#ffffff"], 8);
      hills(c, W, hz + 2, 50, 0.012, 91, ["#5c98a0", "#74b0a8", "#b0d8b8"], { bottom: hz + 4 }); hills(c, W, hz + 4, 24, 0.022, 92, ["#4c8c54", "#68a858", "#a8d070"], { bottom: gy });
      for (let k = 0; k < 4; k++) R(c, 0, gy - 26 + k * 3, W, 2, k % 2 ? "#d8cc54" : "#8cb84c"); for (let x = 20; x < W; x += 78) { R(c, x, gy - 66, 3, 50, "#6a5a5c"); R(c, x - 9, gy - 62, 21, 2, "#6a5a5c"); for (let i = 0; i < 78; i++) R(c, x + i, gy - 60 + Math.sin((i / 78) * 3.14) * 6, 1, 1, "#3c3c4c"); } // 전봇대
      ground(c, W, H, gy - 14, ["#b0cc6c", "#88b050", "#5c8844", "#3a6038"], 63); tufts(c, W, gy - 12, H, 64, ["#a8d060", "#6c9c44", "#ffffff", "#ffd84c"], 280); R(c, 0, gy + 2, W, 26, "#8c8494"); R(c, 0, gy + 2, W, 2, "#b8b0bc"); R(c, 0, gy + 26, W, 2, "#5c5468"); for (let x = 0; x < W; x += 34) R(c, x, gy + 14, 18, 2, "#ffe48c");
    },
  };

  /* ---------- 밤 숲 ---------- */
  S.forest = {
    light: "#90b0ff",
    paint(c, W, H, gy) {
      const hz = gy - 20; draw.bands(c, 0, 0, W, hz, ["#060a1c", "#0e1838", "#1a3058", "#345c7c"]); stars(c, W, hz * 0.6, 97, W / 4); draw.disc(c, W * 0.68, hz - 100, 17, "#f4f8d8"); draw.disc(c, W * 0.68 + 5, hz - 104, 4, "#d0d8b8"); draw.disc(c, W * 0.68 - 6, hz - 95, 3, "#d0d8b8");
      const r = rng(12); for (const [n, h, cs] of [[26, 74, ["#152c48", "#1c3858"]], [18, 98, ["#0c1e34", "#142c44"]], [9, 128, ["#060f20", "#0c1c30"]]]) for (let i = 0; i < n; i++) pineTree(c, (i + r() * 0.8) * (W / n), gy - 10, h * (0.7 + r() * 0.4), cs);
      ground(c, W, H, gy - 13, ["#2c4c5c", "#1e384c", "#12263a", "#0a1626"], 73); tufts(c, W, gy - 11, H, 74, ["#3c6470", "#1c3c4c", "#5c8c8c"], 300, 4);
    },
    anim(c, W, H, gy, t) { for (let i = 0; i < 14; i++) { const x = (i * 67 + Math.sin(t / 900 + i) * 20 + W) % W, y = gy - 10 - ((i * 37) % 70) + Math.sin(t / 600 + i * 2) * 8; if (Math.sin(t / 380 + i * 1.7) > 0) { draw.glow(c, x, y, 5, "#c8ff7c", 0.8); R(c, x, y, 1, 1, "#ffffc0"); } } },
  };

  /* ---------- 태백 설산 ---------- */
  S.snow = {
    light: "#e0f0ff", petals: ["#ffffff", "#e0f0ff", "#c8e0ff"],
    paint(c, W, H, gy) {
      const hz = gy - 24; draw.bands(c, 0, 0, W, hz, ["#4c6ca8", "#88a8d4", "#c4d8ec", "#f0f4fa"]); hills(c, W, hz, 96, 0.014, 101, ["#5c7ca4", "#7c9cc0", "#ffffff"], { sharp: true, snow: 0.45, bottom: hz + 4 }); hills(c, W, hz + 4, 50, 0.02, 102, ["#4c6888", "#68889c", "#ffffff"], { sharp: true, snow: 0.6, bottom: gy });
      const r = rng(14); for (let i = 0; i < 22; i++) { const x = (i + r()) * (W / 22), h = 34 + r() * 40; pineTree(c, x, gy - 10, h, ["#1c4450", "#2c6060"]); for (let k = 0; k < h; k += 4) R(c, x - k * 0.14, gy - 10 - h + k, k * 0.2 + 2, 1, "#f4faff"); }
      ground(c, W, H, gy - 14, ["#ffffff", "#dceaf8", "#b0c8e4", "#7c98c0"], 83, 160);
    },
  };

  /* ---------- 공용 API ---------- */
  const NODE_STAGE = { suwon: "road", chuncheon: "road", chungju: "forest", boryeong: "gangneung", taebaek: "snow", pohang: "incheon", suncheon: "road", gimcheon: "gwangju" };
  RPG.stageOf = (node) => { const N = RPG.data.NODES[node]; return NODE_STAGE[node] || (N && RPG.data.REGIONS[N.region].stage) || "road"; };
  let cache = { key: "" };
  RPG.stage = {
    list: S,
    /** 배경 그리기. ox: 좌우 흔들림 */
    draw(c, id, W, H, gy, t, ox = 0) {
      const s = S[id] || S.road, key = `${id}|${W}|${H}|${gy}`;
      if (cache.key !== key) {
        const cv = canvas(W + PAD * 2, H + PAD), x = cv.getContext("2d"); x.imageSmoothingEnabled = false;
        s.paint(x, W + PAD * 2, H + PAD, gy); cache = { key, cv };
      }
      c.drawImage(cache.cv, Math.round(clamp(ox, -PAD, PAD)) - PAD, 0);
      c.save(); c.translate(Math.round(clamp(ox, -PAD, PAD)) - PAD, 0); if (s.anim) s.anim(c, W + PAD * 2, H, gy, t); c.restore();
      if (s.petals) for (let i = 0; i < 34; i++) { const sp = 0.012 + (i % 5) * 0.004, y = (i * 47 + t * sp * 1.4) % (gy + 34), x = ((i * 73 - t * sp * 2 + Math.sin(t / 700 + i) * 12) % W + W) % W; R(c, x, y, i % 3 ? 2 : 1, Math.sin(t / 200 + i) > 0 ? 1 : 2, s.petals[i % s.petals.length]); }
    },
    light: (id) => (S[id] || S.road).light,
  };
})();
