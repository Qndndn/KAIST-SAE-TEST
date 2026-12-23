/* =========================================================
 * 새마을 RPG 원정 - 몬스터 / 소환물 스프라이트
 * draw(g, ox, oy, sc, t, o) : 발밑 중앙(ox, oy) 기준, 오른쪽을 봄
 *  o.act 0~1 공격 동작, o.hurt 피격, o.ko 0~1 쓰러짐, o.enrage 분노, o.ex 표정
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { C, ramp } = RPG.px;
  const { lerp, clamp } = RPG.util;
  const { GOLD, WHITE, TANG } = RPG.sprite;
  const M = (RPG.monsters = {});
  const S = Math.sin;

  /** 확대/회전/쓰러짐을 처리하는 좌표 변환기 */
  function frame(ox, oy, sc, o, sqx = 1, sqy = 1) {
    const r = (o.rot || 0) - (o.ko || 0) * 1.35, co = Math.cos(r), si = Math.sin(r);
    const f = (x, y) => { x *= sqx; y *= sqy; return [ox + (x * co - y * si) * sc, oy + (x * si + y * co) * sc]; };
    f.r = r;
    return f;
  }
  const P = (f, pts) => pts.map((p) => f(p[0], p[1]));

  /* ---------- 최종 보스 : KAIST 거위 대왕 ---------- */
  const GOOSE = ramp(["#5a5f8c", "#aab4dc", "#e6ecff", "#ffffff", "#ffffff"]);
  const GOOSE_RAGE = ramp(["#6a2410", "#e0861c", "#ffd34d", "#fff0a0", "#ffffff"]);
  const BEAK = ramp(["#7a2408", "#d8580c", "#ff8c1a", "#ffb84c", "#ffe6a0"]);
  M.goose = {
    name: "거위 대왕", size: [170, 150], center: 34, pscale: 1.15, portraitY: 1,
    draw(g, ox, oy, sc, t, o) {
      const f = frame(ox, oy, sc, o), a = o.act || 0, rage = o.enrage, b = rage ? GOOSE_RAGE : GOOSE;
      const br = S(t / 380) * 0.8, flap = o.flap !== undefined ? o.flap : a * 0.9 + (rage ? 0.35 + S(t / 130) * 0.25 : S(t / 600) * 0.05);
      const el = (x, y, rx, ry, rp, q = {}) => { const p = f(x, y); g.ellipse(p[0], p[1], rx * sc, ry * sc, rp, { ...q, rot: (q.rot || 0) + f.r }); };
      const cap = (x1, y1, x2, y2, r1, r2, rp, q) => g.capsule(...f(x1, y1), ...f(x2, y2), r1 * sc, r2 * sc, rp, q);
      // 먼 다리/가까운 다리
      for (const [lx, bias] of [[5, -0.3], [-5, 0]]) g.layer(() => { cap(lx, -14, lx + 1, -2, 1.9, 1.5, BEAK, { bias }); g.poly(P(f, [[lx - 2, -2.6], [lx + 9, 0.4], [lx + 6, 1], [lx - 3, 1]]), BEAK, bias ? 1 : 2); });
      // 먼 날개
      g.layer(() => { const w = -28 - flap * 26; g.poly(P(f, [[2, -36], [-6, -38], [-26 - flap * 6, w - 6], [-22, w + 4], [-24, w + 8], [-8, -22]]), b, 1); });
      // 망토
      g.layer(() => {
        const s = (k) => S(t / 240 + k * 2) * 2.4 * k;
        g.poly(P(f, [[9, -42], [2, -44], [-22 + s(0.5), -34], [-36 + s(1), -10], [-30 + s(1), -6], [-24 + s(0.8), -9], [-18 + s(0.7), -5], [-6, -16], [8, -34]]), ramp(["#3a0a24", "#7a1230", "#c01f3c", "#e8485a", "#ff9a90"]), (x, y) => (S((x + y * 0.6) / (3.2 * sc)) > 0.3 ? 2 : 1));
      });
      // 꼬리 + 몸통
      g.layer(() => { g.poly(P(f, [[-18, -30], [-34, -40], [-31, -33], [-36, -31], [-30, -27], [-32, -23], [-16, -18]]), b, 1); el(-3, -25 + br, 22, 14.5, b, { rot: -0.12 }); });
      // 목 (S자)
      const hx = lerp(17, 37, a) - (o.hurt ? 12 : 0), hy = lerp(-64, -42, a) + br * 1.6 + (o.hurt ? 6 : 0);
      g.layer(() => {
        for (let i = 0; i <= 14; i++) {
          const k = i / 14, x = lerp(lerp(8, 22, k), lerp(4, hx, k), k), y = lerp(lerp(-32, -40, k), lerp(-58, hy, k), k);
          el(x, y, lerp(8.4, 4.8, k), lerp(8.4, 4.8, k), b, { bias: -0.05 });
        }
      });
      // 모피 깃
      g.layer(() => { for (let i = 0; i < 6; i++) el(-3 + i * 3.4, -40 + i * 2.2 + S(i * 2) * 0.8, 3.4, 3, WHITE, {}); el(12.6, -29, 2.6, 2.6, GOLD); });
      // 머리
      const open = a * 0.5 + (o.ex === "shout" ? 0.45 : 0);
      g.layer(() => {
        g.poly(P(f, [[hx + 5, hy + 1], [hx + 15, hy + 3 + open * 9], [hx + 14, hy + 5 + open * 10], [hx + 3, hy + 5]]), BEAK, 1);
      });
      g.layer(() => { el(hx, hy, 8.4, 7.2, b); });
      g.layer(() => { g.poly(P(f, [[hx + 5, hy - 4], [hx + 10, hy - 3], [hx + 19, hy + 1 - open * 4], [hx + 18, hy + 3 - open * 4], [hx + 5, hy + 2.6]]), BEAK, (x, y) => (y < f(hx, hy - 1.5)[1] ? 3 : 2)); });
      const e = f(hx + 2.4, hy - 1.6), er = Math.max(1, 1.5 * sc), red = rage || o.ex === "angry" || o.ex === "shout";
      g.layer(() => {
        if (o.ko > 0.5 || o.hurt) { g.line(e[0] - er, e[1] - er, e[0] + er, e[1] + er, C("#1a1030")); g.line(e[0] + er, e[1] - er, e[0] - er, e[1] + er, C("#1a1030")); }
        else { g.ellipse(e[0], e[1], er * 1.5, er * 1.5, C(red ? "#ffffff" : "#1a1030")); g.ellipse(e[0] + er * 0.4, e[1], er * 0.9, er * 0.9, C(red ? "#ff2a3c" : "#1a1030")); g.rect(e[0] - er * 0.6, e[1] - er * 0.8, Math.max(1, er * 0.7), Math.max(1, er * 0.7), C("#ffffff")); }
        const q = f(hx - 2, hy - 6), w = f(hx + 6, hy - 2.6); for (let i = 0; i < Math.max(1, sc * 1.4); i++) g.line(q[0], q[1] + i, w[0], w[1] + i, C("#2a1030"));
      }, false);
      // 왕관
      g.layer(() => g.poly(P(f, [[hx - 7, hy - 5], [hx - 9, hy - 15], [hx - 4.6, hy - 10], [hx - 2, hy - 17], [hx + 1.4, hy - 10], [hx + 6, hy - 14], [hx + 4, hy - 5.4]]), GOLD, (x, y) => ((x + y) % 4 === 0 ? 4 : x % 5 === 0 ? 1 : 3)));
      g.layer(() => el(hx - 1.8, hy - 8, 1.5, 1.7, ramp("#ff4a6a")), false);
      // 가까운 날개
      g.layer(() => {
        const tipx = lerp(-25, -20, flap), tipy = lerp(-17, -64, flap);
        g.poly(P(f, [[7, -31], [3, -36], [-10, lerp(-36, -52, flap)], [tipx, tipy], [tipx + 1, tipy + 5], [tipx - 1, tipy + 8], [tipx + 5, tipy + 9], [tipx + 5, tipy + 12], [-11, lerp(-13, -30, flap)], [-7, lerp(-14, -24, flap)], [2, -18]]), b, (x, y) => (S((x * 0.7 - y * 1.1) / (2.1 * sc)) > 0.62 ? 1 : 3));
      });
    },
    portrait(g, size, ex) { this.draw(g, size * 0.2, size * 1.5, size / 58, 0, { ex: ex || "angry" }); },
  };

  /* ---------- 커피 슬라임 ---------- */
  M.slime = {
    name: "커피 슬라임", size: [70, 60], center: 13,
    draw(g, ox, oy, sc, t, o) {
      const a = o.act || 0, w = S(t / 260) * 0.07, sq = (1 + w) * (1 + a * 0.3) * (o.hurt ? 1.25 : 1), sy = (1 - w) * (1 - a * 0.12) * (o.hurt ? 0.72 : 1) * (1 - (o.ko || 0) * 0.75);
      const rp = ramp(["#2a0f0a", "#5a2a18", "#8c4a28", "#c07a44", "#ffd8a0"]), foam = ramp(["#7a5a48", "#d8b898", "#fbeed8", "#ffffff", "#ffffff"]);
      const f = frame(ox, oy, sc, { rot: 0 }, sq, sy);
      g.layer(() => g.poly(P(f, [[-17, 0], [-19, -5], [-16, -13], [-9, -21], [0, -24], [9, -21], [16, -13], [19, -5], [17, 0]]), rp, (x, y) => {
        const u = (x - ox) / (18 * sc * sq), v = (y - oy) / (24 * sc * sy);
        if (Math.hypot(u + 0.45, v + 0.62) < 0.16) return 4;
        const l = -u * 0.5 - (v + 0.5) * 0.8; return l > 0.28 ? 3 : l > -0.28 ? 2 : 1;
      }));
      g.layer(() => { for (let i = -2; i <= 2; i++) { const p = f(i * 5, -20 + Math.abs(i) * 3.4); g.ellipse(p[0], p[1], (4.6 - Math.abs(i) * 0.5) * sc, (3.4 - Math.abs(i) * 0.3) * sc, foam); } const p = f(-7, -13); g.ellipse(p[0], p[1], 1.7 * sc, 3.4 * sc, foam); });
      g.layer(() => {
        const K = C("#1a0c10"), W = C("#ffffff");
        for (const x of [2, 10]) { const p = f(x, -10); if (o.hurt || o.ko) { g.line(p[0] - 1.5 * sc, p[1] - 1.5 * sc, p[0] + 1.5 * sc, p[1] + 1.5 * sc, W); g.line(p[0] + 1.5 * sc, p[1] - 1.5 * sc, p[0] - 1.5 * sc, p[1] + 1.5 * sc, W); } else { g.ellipse(p[0], p[1], 2 * sc, 2.6 * sc, W); g.ellipse(p[0] + 0.6 * sc, p[1] + 0.3 * sc, 1.2 * sc, 1.6 * sc, K); } }
        const m = f(6, -4.6); g.ellipse(m[0], m[1], (1.6 + a * 2) * sc, (0.8 + a * 1.6) * sc, K);
      }, false);
    },
  };

  /* ---------- 야생의 과제 ---------- */
  M.homework = {
    name: "야생의 과제", size: [80, 80], center: 24,
    draw(g, ox, oy, sc, t, o) {
      const a = o.act || 0, by = Math.abs(S(t / 220)) * -2, f = frame(ox, oy, sc, { rot: S(t / 340) * 0.05 + a * 0.32 - (o.hurt ? 0.35 : 0), ko: o.ko });
      const paper = ramp(["#5a5478", "#b8b2cc", "#f4efe2", "#ffffff", "#ffffff"]), ink = C("#3a3a6a"), red = C("#e8283c");
      for (const x of [-6, 5]) g.layer(() => { g.capsule(...f(x, -9 + by), ...f(x + S(t / 160 + x) * 1.4, -1), 1.3 * sc, 1.2 * sc, ramp("#3a3a5a")); g.ellipse(...f(x + 1.5, -1), 2.8 * sc, 1.6 * sc, ramp("#e8283c")); });
      g.layer(() => g.poly(P(f, [[-15, -45 + by], [9, -46 + by], [15, -40 + by], [15, -10 + by], [-14, -8 + by]]), paper, (x, y) => (x < f(-12.6, -25)[0] ? 3 : x > f(12, -25)[0] ? 1 : 2)));
      g.layer(() => g.poly(P(f, [[9, -46 + by], [15, -40 + by], [9, -39.6 + by]]), paper, 1));
      g.layer(() => {
        for (const [y, w] of [[-41, 14], [-38, 18], [-14, 20], [-11.5, 15]]) g.line(...f(-11, y + by), ...f(-11 + w, y + by), ink);
        const K = C("#1c1030");
        for (const [x, s] of [[-5, 1], [6, -1]]) { const p = f(x, -28 + by); g.ellipse(p[0], p[1], 3.1 * sc, 3.6 * sc, C("#ffffff")); g.ellipse(p[0] + sc, p[1] + 0.4 * sc, 1.6 * sc, 2 * sc, o.hurt || o.ko ? red : K); g.line(...f(x - 4 * s, -34.5 + by), ...f(x + 3 * s, -31 + by), K); g.line(...f(x - 4 * s, -33.8 + by), ...f(x + 3 * s, -30.2 + by), K); }
        g.poly(P(f, [[-8, -21 + by], [9, -21.4 + by], [7, -16.5 + by + a * 3], [-6, -16 + by + a * 3]]), C("#5a1028"));
        for (let i = 0; i < 5; i++) g.poly(P(f, [[-7 + i * 3.2, -21 + by], [-4.4 + i * 3.2, -21 + by], [-5.8 + i * 3.2, -18.6 + by]]), C("#ffffff"));
        const F = f(4, -44.4 + by); g.stamp(F[0], F[1], ["RRRR", "R...", "RRR.", "R...", "R..."], { R: red });
      }, false);
      for (const [x, y, s] of [[-15, -24, -1], [15, -26, 1]]) g.layer(() => { const e = f(x + s * 5 + a * 9, y + by + (s < 0 ? 5 : -3 - a * 6)); g.capsule(...f(x, y + by), e[0], e[1], 1.2 * sc, 1.2 * sc, ramp("#3a3a5a")); g.ellipse(e[0], e[1], 2.2 * sc, 2.2 * sc, WHITE); });
    },
  };

  /* ---------- 밤샘 유령 ---------- */
  M.ghost = {
    name: "밤샘 유령", size: [80, 84], center: 30, fly: true,
    draw(g, ox, oy, sc, t, o) {
      const a = o.act || 0, by = S(t / 380) * 3 - 9 + (o.ko || 0) * 9, f = frame(ox, oy, sc, { rot: a * 0.35 - (o.hurt ? 0.3 : 0), ko: 0 });
      const rp = ramp(["#3a3a78", "#8088d0", "#c4d0ff", "#eef4ff", "#ffffff"]), cap = ramp("#5a48b0");
      const pts = [[-13, -26], [-11, -36], [-4, -42], [4, -42], [11, -36], [13, -26], [14, -10]];
      for (let i = 0; i <= 8; i++) pts.push([14 - i * 3.6 - 1, -4 + (i % 2 ? -5 : 0) + S(t / 170 + i) * 1.6]);
      pts.push([-15, -12]);
      g.layer(() => g.poly(P(f, pts.map((p) => [p[0], p[1] + by])), rp, (x, y) => { const u = (x - ox) / (14 * sc); return u < -0.45 ? 3 : u < 0.5 ? 2 : 1; }));
      g.layer(() => { g.poly(P(f, [[-12, -34 + by], [-8, -43 + by], [2, -48 + by], [-8, -52 + by], [-19 + S(t / 300) * 1.5, -42 + by], [-9, -44 + by], [11, -36 + by]]), cap, (x) => ((x | 0) % 4 < 2 ? 2 : 3)); g.ellipse(...f(-20 + S(t / 300) * 1.5, -40 + by), 2.6 * sc, 2.6 * sc, WHITE); });
      g.layer(() => { g.capsule(...f(-11, -35 + by), ...f(12, -35.6 + by), 2 * sc, 2 * sc, WHITE); });
      g.layer(() => {
        for (const x of [-2, 7]) { const p = f(x, -26 + by); g.ellipse(p[0], p[1] + 1.6 * sc, 3.6 * sc, 3.8 * sc, C("#6a64b0")); g.ellipse(p[0], p[1], 2.8 * sc, 3 * sc, C("#ffffff")); g.ellipse(p[0] + 0.7 * sc, p[1] + 0.6 * sc, 1.2 * sc, 1.4 * sc, C(o.hurt ? "#e8283c" : "#1a1030")); if (!a && !o.hurt) g.rect(p[0] - 3 * sc, p[1] - 3 * sc, 6 * sc, 2.4 * sc, rp[2]); }
        g.ellipse(...f(3, -17 + by), (1.6 + a * 1.8) * sc, (2 + a * 3) * sc, C("#2a1a58"));
      }, false);
      for (const [x, s] of [[-12, -1], [12, 1]]) g.layer(() => g.capsule(...f(x, -21 + by), ...f(x + s * 5 + a * 8, -15 + by - a * 8), 2.4 * sc, 1.8 * sc, rp));
    },
  };

  /* ---------- 디버깅 안 된 버그 ---------- */
  M.bug = {
    name: "디버깅 안 된 버그", size: [90, 64], center: 16,
    draw(g, ox, oy, sc, t, o) {
      const a = o.act || 0, gl = S(t / 90) > 0.93 ? 2 : 0, f = frame(ox + gl * sc, oy, sc, { rot: -a * 0.3 + (o.hurt ? 0.25 : 0), ko: (o.ko || 0) * 1.6 });
      const sh = ramp(["#06281c", "#0f5a38", "#1c9a5a", "#4ce08a", "#c8ffd8"]), dk = ramp("#2a2440");
      for (let i = 0; i < 3; i++) for (const s of [1, -1]) g.layer(() => { const x = -10 + i * 9, k = S(t / 90 + i * 2 + s) * 1.6; g.capsule(...f(x, -9), ...f(x + s * 2 + k, -5 - (s < 0 ? 3 : 0)), sc, sc, dk); g.capsule(...f(x + s * 2 + k, -5 - (s < 0 ? 3 : 0)), ...f(x + s * 3 + k, 0), sc, 0.8 * sc, dk); });
      g.layer(() => g.ellipse(...f(14, -13), 7.4 * sc, 7 * sc, dk, { rot: f.r }));
      g.layer(() => g.ellipse(...f(-4, -15), 17 * sc, 12.5 * sc, sh, { rot: f.r - 0.06, sh: (u, v, l) => (Math.abs(u * 0.9 - v * 0.3 - 0.06) < 0.05 ? 0 : l > 0.9 ? 4 : l > 0.62 ? 3 : l > 0.1 ? 2 : 1) }));
      g.layer(() => { const on = C("#d8ffe0"), D1 = [".1.", "11.", ".1.", "111"], D0 = ["111", "1.1", "1.1", "111"]; [[-15, -19, 0], [-9, -23, 1], [-10, -14, 0], [1, -21, 1], [2, -14, 0], [-4, -9, 1]].forEach(([x, y, d], i) => { if (S(t / 260 + i * 2) > -0.5) { const p = f(x, y); g.stamp(p[0], p[1], d ? D1 : D0, { 1: on }); } }); }, false);
      g.layer(() => { for (const x of [12.5, 18]) { const p = f(x, -14); g.ellipse(p[0], p[1], 2.6 * sc, 2.9 * sc, C("#ff3a4c")); g.rect(p[0] - sc, p[1] - 1.6 * sc, Math.max(1, sc), Math.max(1, sc), C("#ffffff")); } g.poly(P(f, [[17, -9], [23 + a * 3, -8], [19, -5.4]]), C("#f4ecd8")); }, false);
      for (const x of [14, 18]) g.layer(() => { const k = S(t / 200 + x) * 1.4; g.capsule(...f(x, -19), ...f(x + 5, -28 + k), 0.7 * sc, 0.7 * sc, dk); g.ellipse(...f(x + 5, -28 + k), 1.5 * sc, 1.5 * sc, sh); });
    },
  };

  /* ---------- 기말고사 골렘 ---------- */
  M.golem = {
    name: "기말고사 골렘", size: [110, 96], center: 32,
    draw(g, ox, oy, sc, t, o) {
      const a = o.act || 0, br = S(t / 500) * 0.8, f = frame(ox, oy, sc, { rot: a * 0.14 - (o.hurt ? 0.14 : 0), ko: o.ko });
      const st = ramp(["#2a2a40", "#54587a", "#8288a8", "#b4bcd4", "#e8f0ff"]), eye = C(o.hurt ? "#ffffff" : "#ffb02a");
      const rock = (x, y, rx, ry, q) => g.layer(() => { const p = f(x, y); g.ellipse(p[0], p[1], rx * sc, ry * sc, st, { rot: f.r + (q || 0), sh: (u, v, l) => { const n = S(u * 9 + x) * S(v * 8 + y); return clamp((l > 0.86 ? 3 : l > 0.5 ? 2 : l > 0 ? 1 : 0) + (n > 0.72 ? -1 : n < -0.8 ? 1 : 0), 0, 4); } }); });
      rock(16, -30 + br, 7, 8); rock(20 + a * 4, -16 + br - a * 14, 8, 9);
      rock(8, -6, 7.4, 6.6); rock(-9, -6, 8, 7);
      rock(0, -30 + br, 18, 18);
      g.layer(() => { // OMR 답안지 문양
        g.poly(P(f, [[-9, -34 + br], [11, -34 + br], [11, -17 + br], [-9, -17 + br]]), ramp("#f4efe2"), 2);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const p = f(-6.4 + c * 4.6, -31.5 + r * 4 + br), on = (r * 7 + c * 3) % 4 === 1; g.ellipse(p[0] + 0.5, p[1] + 0.5, 1.6 * sc, 1.4 * sc, C(on ? "#1c1838" : "#e89aa8")); }
      });
      rock(4, -53 + br, 11, 9.5);
      g.layer(() => { for (const x of [2, 10]) { const p = f(x, -53 + br); g.rect(p[0] - 1.6 * sc, p[1] - sc, 3.4 * sc, 2.4 * sc, eye); } g.line(...f(-1, -57.5 + br), ...f(5, -55 + br), st[0]); g.line(...f(13, -57.5 + br), ...f(8, -55 + br), st[0]); g.rect(f(4, -47)[0], f(4, -47.5 + br)[1], 6 * sc, Math.max(1, sc * (1 + a * 2)), st[0]); }, false);
      g.layer(() => { for (const [x, y] of [[-8, -47], [-5, -60], [-14, -40]]) { const p = f(x, y + br); g.ellipse(p[0], p[1], 2.6 * sc, 1.5 * sc, ramp("#4c9a5a")); } });
      rock(-19, -36 + br, 8, 8.5); rock(-21 + a * 34, -19 + br - a * 14, 9.5, 10.5);
    },
  };

  /* ---------- 태백산 멧돼지 ---------- */
  M.boar = {
    name: "태백산 멧돼지", size: [100, 70], center: 18,
    draw(g, ox, oy, sc, t, o) {
      const a = o.act || 0, br = S(t / 300) * 0.6, f = frame(ox, oy, sc, { rot: -a * 0.1 + (o.hurt ? -0.2 : 0), ko: o.ko });
      const fur = ramp(["#24120e", "#4c2a1e", "#7a4a34", "#a87250", "#dcae84"]), snout = ramp("#c88878");
      for (const [x, b] of [[12, -0.4], [-10, -0.4], [8, 0], [-14, 0]]) g.layer(() => { const k = S(t / 110 + x) * (a > 0.1 ? 3 : 0.3); g.capsule(...f(x, -12), ...f(x + k, -2), 3 * sc, 2.2 * sc, fur, { bias: b }); g.ellipse(...f(x + k + 0.6, -1), 2.6 * sc, 1.6 * sc, ramp("#241a28")); });
      g.layer(() => { g.ellipse(...f(-3, -20 + br), 20 * sc, 13 * sc, fur, { rot: f.r + 0.08 }); });
      g.layer(() => { const pts = []; for (let i = 0; i <= 9; i++) pts.push([-20 + i * 3.8, -30 - S((i / 9) * 3.1) * 4 - (i % 2 ? 4.6 : 0) + br]); g.poly(P(f, pts.concat([[14, -24], [-18, -24]])), fur, 1); });
      g.layer(() => g.ellipse(...f(17, -20 + br), 10.5 * sc, 9.6 * sc, fur, { rot: f.r + 0.25 }));
      g.layer(() => g.ellipse(...f(26, -16 + br), 4.8 * sc, 4.6 * sc, snout));
      g.layer(() => { for (const y of [-17.6, -14.8]) { const p = f(28, y + br); g.rect(p[0], p[1], 1.3 * sc, 1.3 * sc, C("#5a2430")); } }, false);
      g.layer(() => { g.poly(P(f, [[20, -11 + br], [24, -10 + br], [27, -19 + br], [23.6, -14 + br]]), WHITE, 3); });
      g.layer(() => { g.poly(P(f, [[8, -28 + br], [6, -36 + br], [14, -30 + br]]), fur, 1); });
      g.layer(() => { const p = f(19, -23 + br); g.ellipse(p[0], p[1], 1.9 * sc, 1.9 * sc, C("#ffffff")); g.ellipse(p[0] + 0.4 * sc, p[1], 1.1 * sc, 1.2 * sc, C(a ? "#ff2a3c" : "#1a0c14")); g.line(...f(15, -28 + br), ...f(22, -24.6 + br), C("#1a0c14")); g.line(...f(15, -27.2 + br), ...f(22, -23.8 + br), C("#1a0c14")); }, false);
    },
  };

  /* =========================================================
   * 소환물 (스킬 연출용)
   * ========================================================= */
  const PROP = (RPG.summons = {});
  /** 송수환의 호위 로봇 (소형) */
  PROP.robot = {
    size: [48, 48],
    draw(g, ox, oy, sc, t, o = {}) {
      const by = S(t / 260) * 1.5, f = frame(ox, oy, sc, o), m = ramp(["#2a3a58", "#7a90b8", "#c4d4ec", "#f2f8ff", "#ffffff"]), te = ramp("#2cc8b0");
      g.layer(() => { g.poly(P(f, [[-3, -8 + by], [3, -8 + by], [1.6, -3 + by + S(t / 40)], [-1.6, -3 + by + S(t / 40)]]), ramp("#ffb02a"), 3); }, false);
      g.layer(() => g.ellipse(...f(0, -14 + by), 6.4 * sc, 6 * sc, m));
      g.layer(() => { g.capsule(...f(-6, -15 + by), ...f(-10, -10 + by), 1.7 * sc, 2.2 * sc, te); g.capsule(...f(6, -15 + by), ...f(10 + (o.act || 0) * 8, -11 + by), 1.7 * sc, 2.4 * sc, te); });
      g.layer(() => g.ellipse(...f(0, -24 + by), 9 * sc, 7.4 * sc, m));
      g.layer(() => { const p = f(1.4, -24 + by); g.ellipse(p[0], p[1], 6.6 * sc, 4.8 * sc, C("#141c38")); const c = C("#5cffd8"); for (const x of [-1.6, 4]) { const e = f(x, -24.6 + by); g.rect(e[0], e[1] - sc, Math.max(1, 1.6 * sc), Math.max(1, 2.6 * sc), c); } });
      g.layer(() => { g.capsule(...f(0, -31 + by), ...f(-1, -36 + by), 0.8 * sc, 0.8 * sc, m); g.ellipse(...f(-1, -37 + by), 1.8 * sc, 1.8 * sc, ramp(S(t / 120) > 0 ? "#ff4a6a" : "#8a2030")); });
    },
  };
  /** 필살기용 초거대 로봇 */
  PROP.mecha = {
    size: [170, 170],
    draw(g, ox, oy, sc, t, o = {}) {
      const f = frame(ox, oy, sc, o), a = o.act || 0, br = S(t / 420) * 0.8;
      const m = ramp(["#1c2444", "#54688e", "#a4b8d8", "#e4f0ff", "#ffffff"]), te = ramp(["#06302c", "#107a6a", "#1cc8a8", "#7cffe0", "#e8fff8"]), pk = ramp("#e0409c"), dk = ramp("#30345a");
      const box = (x, y, w, h, rp, k = 2) => g.layer(() => g.poly(P(f, [[x + 2, y], [x + w - 2, y], [x + w, y + 2], [x + w, y + h - 2], [x + w - 2, y + h], [x + 2, y + h], [x, y + h - 2], [x, y + 2]]), rp, (px, py) => { const p = f(x + w * 0.22, y), q = f(x + w * 0.8, y + h * 0.75); return px < p[0] ? Math.min(4, k + 1) : px > q[0] || py > q[1] ? k - 1 : k; }));
      box(12, -92 + br, 22, 24, m); box(18, -70 + br, 13, 24, dk); // 먼 팔
      box(6, -44, 15, 26, dk); box(3, -20, 24, 20, m); box(-22, -44, 15, 26, dk); box(-27, -20, 25, 20, m);
      box(-15, -54, 30, 14, dk);
      box(-24, -96 + br, 48, 44, m);
      box(-17, -90 + br, 34, 20, te);
      g.layer(() => { const p = f(0, -80 + br); g.ellipse(p[0], p[1], 7.6 * sc, 7.6 * sc, pk, { sh: (u, v) => { const d = Math.hypot(u, v), w = S(t / 90 - d * 5); return d < 0.4 ? 4 : w > 0 ? 3 : 2; } }); });
      box(-12, -117 + br, 25, 21, m);
      g.layer(() => { g.poly(P(f, [[-8, -111 + br], [12, -111 + br], [12, -103 + br], [-6, -103 + br]]), C("#10182e")); const e = C(S(t / 200) > -0.9 ? "#5cffd8" : "#10182e"); g.poly(P(f, [[-3, -109 + br], [3, -107 + br], [3, -104.6 + br], [-3, -105 + br]]), e); g.poly(P(f, [[11, -109 + br], [6, -107 + br], [6, -104.6 + br], [11, -105 + br]]), e); }, false);
      g.layer(() => { g.poly(P(f, [[-8, -117 + br], [-15, -133 + br], [-3, -118 + br]]), GOLD, 3); g.poly(P(f, [[6, -117 + br], [15, -133 + br], [11, -117 + br]]), GOLD, 2); });
      const ax = lerp(-40, -4, a), ay = lerp(-72, -86, a); // 가까운 팔
      box(-42, -98 + br, 24, 22, te);
      box(ax, ay + br, 17 + a * 14, 22 - a * 6, dk); box(ax - 3 + a * 30, ay + 18 - a * 22 + br, 23, 21, m);
    },
  };
  /** 돌하르방 */
  PROP.harubang = {
    size: [70, 90],
    draw(g, ox, oy, sc, t, o = {}) {
      const f = frame(ox, oy, sc, o), st = ramp(["#1e2028", "#3e424e", "#686e7c", "#949cac", "#ccd4e0"]);
      const hole = (l, u, v) => { const n = S(u * 13 + v * 5) * S(v * 15 - u * 4); return clamp((l > 0.86 ? 3 : l > 0.5 ? 2 : l > 0.02 ? 1 : 0) + (n > 0.7 ? -1 : 0), 0, 4); };
      const e = (x, y, rx, ry) => g.layer(() => g.ellipse(...f(x, y), rx * sc, ry * sc, st, { sh: (u, v, l) => hole(l, u, v) }));
      e(0, -18, 17, 20); e(0, -47, 14, 16);
      g.layer(() => { g.ellipse(...f(0, -58), 17 * sc, 4 * sc, st); g.ellipse(...f(0, -64), 11.5 * sc, 7 * sc, st); });
      g.layer(() => { for (const x of [-4, 7]) { g.ellipse(...f(x, -48), 3.8 * sc, 4 * sc, st[3]); g.ellipse(...f(x + 0.6, -48), 2.2 * sc, 2.4 * sc, st[0]); } g.capsule(...f(2, -47), ...f(2.6, -40), 1.8 * sc, 2.8 * sc, st, { bias: 0.2 }); g.rect(...f(-3, -34.6), 10 * sc, Math.max(1, 1.4 * sc), st[0]); }, false);
      g.layer(() => { g.capsule(...f(-14, -24), ...f(3, -20), 3.6 * sc, 3.2 * sc, st); }); g.layer(() => { g.capsule(...f(14, -16), ...f(-1, -11), 3.6 * sc, 3.2 * sc, st); });
    },
  };
  PROP.tangerine = { size: [40, 40], draw(g, ox, oy, sc) { g.layer(() => g.ellipse(ox, oy - 8 * sc, 8 * sc, 7.4 * sc, TANG)); g.layer(() => g.ellipse(ox + 3 * sc, oy - 16 * sc, 3.4 * sc, 1.6 * sc, ramp("#3f9e4a"), { rot: -0.4 })); } };

  /** 소환물/몬스터를 캔버스로 바로 뽑기 (연출용 캐시) */
  const pool = new Map();
  RPG.bakeSprite = function (def, t, sc, o = {}, frames = 8) {
    const q = Math.round(t / 90) % 64, key = `${Object.keys(o).map((k) => k + (typeof o[k] === "number" ? o[k].toFixed(1) : o[k])).join()}|${q}|${sc}`;
    let m = pool.get(def);
    if (!m) pool.set(def, (m = new Map()));
    if (m.has(key)) return m.get(key);
    const [w, h] = def.size, g = new RPG.px.Grid(Math.ceil(w * sc) + 4, Math.ceil(h * sc) + 4);
    def.draw(g, g.w / 2, g.h - 4, sc, q * 90, o);
    g.bake();
    if (m.size > 90) m.clear();
    m.set(key, g.cv);
    return g.cv;
  };
})();
