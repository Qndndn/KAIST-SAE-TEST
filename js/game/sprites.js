/* =========================================================
 * 새마을 RPG 원정 - 캐릭터 스프라이트
 * 이미지 파일 없이 뼈대(관절) + 픽셀 래스터라이저로 매 프레임을 그립니다.
 * 같은 설계도로 지도용 미니(0.6배) / 전투용(1배) / 초상화(3배)를 모두 뽑습니다.
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { Grid, C, ramp, INK } = RPG.px;
  const { clamp, lerp } = RPG.util;

  const SKIN = ramp(["#6b3040", "#d88e78", "#f6c6a0", "#ffe0c2", "#fff3e2"]);
  const SKIN_FAIR = ramp(["#6b3448", "#dc9a90", "#fbd6bd", "#ffeadb", "#fffaf2"]);
  const SKIN_TAN = ramp(["#5a2a30", "#c07a5a", "#e8ae82", "#f8cca2", "#ffe6c8"]);
  const GOLD = ramp(["#6a3512", "#c47a1c", "#f5bd3a", "#ffe27a", "#fffbd6"]);
  const WHITE = ramp(["#4b4a78", "#a9abd6", "#e3e6fa", "#ffffff", "#ffffff"]);
  const DARK = ramp(["#0d0a1e", "#1d1838", "#322b58", "#4d4580", "#7a70b4"]);

  /* ---------- 자세 (단위: 1배 기준 픽셀, 오른쪽을 봄) ----------
   * hip: 골반 이동 / lean: 상체 기울기 / head: 머리 이동 / hr: 머리 회전
   * nf, ff: 가까운/먼 발  · nh, fh: 어깨 기준 가까운/먼 손 · rot: 전신 회전 */
  const POSE = {
    idle:    { hip: [0, 1], lean: 0.06, head: [0, 0], hr: 0, nf: [-6, 0], ff: [6, 0], nh: [6, 8], fh: [5, 5], rot: 0 },
    stand:   { hip: [0, 0], lean: 0, head: [0, 0], hr: 0, nf: [-3, 0], ff: [4, 0], nh: [-2, 11], fh: [2, 11], rot: 0 },
    ready:   { hip: [-2, 3], lean: 0.14, head: [1, 1], hr: 0.04, nf: [-9, 0], ff: [7, 0], nh: [2, 7], fh: [8, 3], rot: 0 },
    windup:  { hip: [-4, 3], lean: -0.22, head: [-1, 1], hr: -0.06, nf: [-9, 0], ff: [7, 0], nh: [-10, -1], fh: [7, 3], rot: 0 },
    strike:  { hip: [5, 4], lean: 0.42, head: [2, 1], hr: 0.1, nf: [-10, 0], ff: [13, 0], nh: [15, 5], fh: [-3, 6], rot: 0 },
    upper:  { hip: [3, 0], lean: -0.1, head: [0, -1], hr: -0.16, nf: [-7, 0], ff: [8, 0], nh: [10, -11], fh: [-4, 6], rot: 0 },
    kick:    { hip: [2, 0], lean: -0.34, head: [-1, 0], hr: 0, nf: [-3, 0], ff: [17, -13], nh: [-6, 5], fh: [5, 2], rot: 0 },
    cast:    { hip: [0, 0], lean: -0.05, head: [0, -1], hr: -0.12, nf: [-6, 0], ff: [6, 0], nh: [-6, -13], fh: [9, -10], rot: 0 },
    channel: { hip: [0, 3], lean: 0.1, head: [0, 1], hr: 0.1, nf: [-8, 0], ff: [8, 0], nh: [10, 3], fh: [8, 1], rot: 0 },
    throwA:  { hip: [-3, 2], lean: -0.26, head: [-1, 0], hr: -0.08, nf: [-8, 0], ff: [7, -2], nh: [-9, -8], fh: [8, -1], rot: 0 },
    throwB:  { hip: [4, 3], lean: 0.36, head: [2, 1], hr: 0.08, nf: [-9, -1], ff: [10, 0], nh: [14, 3], fh: [-4, 5], rot: 0 },
    guard:   { hip: [-3, 4], lean: -0.02, head: [-1, 2], hr: 0.1, nf: [-10, 0], ff: [6, 0], nh: [8, -2], fh: [6, -3], rot: 0 },
    parry:   { hip: [-1, 3], lean: 0.05, head: [0, 1], hr: 0, nf: [-10, 0], ff: [8, 0], nh: [13, -5], fh: [-2, 5], rot: 0 },
    hurt:    { hip: [-5, 2], lean: -0.42, head: [-3, 1], hr: -0.24, nf: [-8, 0], ff: [4, -1], nh: [6, -6], fh: [9, -2], rot: 0 },
    victory: { hip: [0, 0], lean: -0.04, head: [0, -1], hr: -0.08, nf: [-5, 0], ff: [5, 0], nh: [-5, -14], fh: [4, 6], rot: 0 },
    drink:   { hip: [0, 1], lean: -0.12, head: [-1, 0], hr: -0.2, nf: [-5, 0], ff: [5, 0], nh: [7, -7], fh: [2, 9], rot: 0 },
    think:   { hip: [0, 1], lean: 0.04, head: [1, 1], hr: 0.08, nf: [-5, 0], ff: [5, 0], nh: [8, -3], fh: [5, 7], rot: 0 },
    crouch:  { hip: [0, 8], lean: 0.3, head: [1, 1], hr: 0.12, nf: [-8, 0], ff: [8, 0], nh: [5, 9], fh: [7, 7], rot: 0 },
    jump:    { hip: [0, -2], lean: 0.12, head: [0, 0], hr: 0, nf: [-6, -7], ff: [5, -10], nh: [-8, 2], fh: [8, -4], rot: 0 },
    ko:      { hip: [0, 0], lean: -0.05, head: [-1, 0], hr: -0.1, nf: [-4, 1], ff: [5, -1], nh: [-6, 9], fh: [7, 7], rot: -1.5 },
  };
  RPG.POSE = POSE;
  const mixPose = (a, b, k) => {
    const o = {};
    for (const key in POSE.idle) {
      const p = a[key], q = b[key];
      o[key] = Array.isArray(p) ? [lerp(p[0], q[0], k), lerp(p[1], q[1], k)] : lerp(p, q, k);
    }
    return o;
  };
  RPG.mixPose = mixPose;
  function walkPose(ph) {
    const s = Math.sin(ph), c = Math.cos(ph);
    return {
      hip: [0, 0.6 + Math.abs(c) * -1.2], lean: 0.1, head: [0.5, 0], hr: 0.02,
      nf: [s * 6.5, Math.min(0, -Math.max(0, c) * 4)], ff: [-s * 6.5, Math.min(0, -Math.max(0, -c) * 4)],
      nh: [-s * 7, 9.5 - Math.abs(s) * 1.5], fh: [s * 7, 9.5 - Math.abs(s) * 1.5], rot: 0,
    };
  }
  RPG.walkPose = walkPose;

  function ik(ax, ay, bx, by, l1, l2, dir) {
    let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.001;
    const mx = (l1 + l2) * 0.998;
    if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; }
    const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const base = Math.atan2(dy, dx) + a * dir;
    return { k: [ax + Math.cos(base) * l1, ay + Math.sin(base) * l1], e: [ax + dx, ay + dy] };
  }

  /* =========================================================
   * 머리 : 단위 좌표(머리 반지름 = 1)로 설계
   * ========================================================= */
  const FACE = [[-0.82, -0.3], [-0.8, 0.22], [-0.6, 0.6], [-0.1, 0.93], [0.26, 0.98], [0.62, 0.7], [0.8, 0.3], [0.86, -0.3], [0.5, -0.85], [-0.4, -0.85]];

  function eyeBig(g, T, R, cx, cy, w, h, D, ex, far) {
    const iris = D.eye, lash = C(D.lash || "#1c1430");
    const pt = (x, y) => T(cx + x * w, cy + y * h);
    if (ex === "shut" || ex === "ko" || ex === "happy") {
      const up = ex === "happy" ? -1 : 1;
      for (let i = -10; i <= 10; i++) { const u = i / 10, p = pt(u, 0.25 * up * (1 - u * u) + 0.1); g.rect(p[0], p[1], 2, 2, lash); }
      return;
    }
    const lid = D.lid || 0; // 0 = 또렷, 0.45 = 반쯤 감음
    const top = -1 + lid + (ex === "angry" ? 0.22 : 0);
    const inside = (nx, ny) => ny > top + (ex === "angry" ? nx * 0.22 : 0) + Math.abs(nx) ** 3 * 0.55;
    const c0 = T(cx, cy), rx = w * R, ry = h * R;
    for (let y = Math.floor(c0[1] - ry); y <= c0[1] + ry; y++) for (let x = Math.floor(c0[0] - rx); x <= c0[0] + rx; x++) {
      const nx = (x + 0.5 - c0[0]) / rx, ny = (y + 0.5 - c0[1]) / ry;
      if (nx * nx + Math.abs(ny) ** 2.6 > 1 || !inside(nx, ny)) continue;
      const ix = (nx - 0.1) / 0.74, iy = (ny + 0.02) / 0.96, q = ix * ix + iy * iy;
      let col = ny < top + 0.42 ? C("#b9bede") : C("#ffffff");
      if (q < 1) {
        col = q > 0.74 ? iris[0] : iy < -0.25 ? iris[1] : iy < 0.3 ? iris[2] : iris[3];
        if (Math.hypot(ix, iy * 1.05) < 0.4) col = iris[0];
      }
      g.px(x, y, col);
    }
    if (ex === "angry" || ex !== "dead") {
      const hx = pt(-0.22, -0.32 + lid * 0.6), hs = Math.max(2, R * 0.075);
      g.rect(hx[0] - hs / 2, hx[1] - hs / 2, Math.round(hs), Math.round(hs), C("#ffffff"));
      const h2 = pt(0.36, 0.42); g.rect(h2[0], h2[1], 2, 2, iris[4]);
    }
    // 윗속눈썹
    const seg = [];
    for (let i = 0; i <= 12; i++) { const u = -1.08 + (i / 12) * 2.16; seg.push([u, top + (ex === "angry" ? u * 0.22 : 0) + Math.abs(u) ** 3 * 0.5]); }
    const th = D.lashW || 0.24;
    const up = seg.map(([u, v]) => pt(u, v - th * (1.05 - Math.abs(u) * 0.4))), dn = seg.map(([u, v]) => pt(u, v + 0.1)).reverse();
    g.poly(up.concat(dn), lash);
    if (D.wing) { const s = far ? 1 : -1; g.poly([pt(s * 0.8, top + 0.2), pt(s * 1.5, top - 0.1), pt(s * 1.02, top + 0.55)], lash); }
    // 아랫선
    for (let i = -5; i <= 5; i++) { const p = pt(i / 8, 0.99 - (i / 8) ** 2 * 0.3); g.px(p[0], p[1], SKIN[0]); }
  }

  function browBig(g, T, cx, cy, w, D, ex, far) {
    const col = D.brow || D.hair[0], th = D.browW || 0.07, s = far ? 1 : -1;
    const tilt = ex === "angry" ? -0.13 : ex === "sad" || ex === "hurt" ? 0.12 : D.browTilt || -0.02;
    const inn = cy - tilt, out = cy + tilt * 0.4;
    g.poly([T(cx - s * w, inn - th), T(cx + s * w * 0.2, (inn + out) / 2 - th * 1.7), T(cx + s * w, out), T(cx + s * w * 0.2, (inn + out) / 2 + th * 0.2), T(cx - s * w, inn + th)], col);
  }

  function drawFace(g, D, T, R, ex) {
    const big = R > 18;
    const mouthC = C("#8c3547");
    if (big) {
      const ey = 0.2 + (D.eyeY || 0), eh = D.eyeH || 0.27;
      eyeBig(g, T, R, -0.06, ey, 0.23, eh, D, ex, false);
      eyeBig(g, T, R, 0.6, ey, 0.17, eh, D, ex, true);
      browBig(g, T, -0.06, ey - eh - 0.17, 0.27, D, ex, false);
      browBig(g, T, 0.6, ey - eh - 0.17, 0.2, D, ex, true);
      // 코, 볼, 입
      const n = T(0.43, 0.5); g.rect(n[0], n[1], 2, 1, SKIN[1]); g.px(n[0] + 1, n[1] - 1, SKIN[1]);
      if (D.blush !== 0) for (const [bx, bw] of [[-0.3, 4], [0.7, 2]]) { const b = T(bx, 0.5); for (let i = 0; i < bw; i++) { g.over(b[0] + i * 2, b[1], C("#f2937f")); g.over(b[0] + i * 2 - 1, b[1] + 1, C("#f2937f")); } }
      const m = T(0.3, 0.71);
      if (ex === "angry" || ex === "shout") {
        g.poly([T(0.14, 0.64), T(0.5, 0.62), T(0.44, 0.83), T(0.22, 0.84)], mouthC);
        g.poly([T(0.17, 0.65), T(0.48, 0.63), T(0.46, 0.68), T(0.18, 0.7)], C("#ffffff"));
      } else if (ex === "hurt") { g.poly([T(0.2, 0.7), T(0.42, 0.68), T(0.4, 0.82), T(0.22, 0.82)], mouthC); }
      else if (ex === "happy" || D.mouth === "grin") {
        g.poly([T(0.08, 0.63), T(0.54, 0.61), T(0.46, 0.8), T(0.28, 0.86), T(0.15, 0.78)], mouthC);
        g.poly([T(0.11, 0.645), T(0.52, 0.625), T(0.49, 0.7), T(0.14, 0.715)], C("#ffffff"));
      } else if (D.mouth === "flat") g.rect(m[0] - 3, m[1], 8, 1, mouthC);
      else if (D.mouth === "smirk") { g.line(...T(0.14, 0.73), ...T(0.36, 0.735), mouthC); g.line(...T(0.36, 0.735), ...T(0.52, 0.67), mouthC); }
      else { g.line(...T(0.16, 0.7), ...T(0.26, 0.74), mouthC); g.line(...T(0.26, 0.74), ...T(0.38, 0.74), mouthC); g.line(...T(0.38, 0.74), ...T(0.48, 0.69), mouthC); }
      return;
    }
    const K = C(D.lash || "#1c1430"), W = C("#ffffff"), I = D.eye[2], I2 = D.eye[3];
    if (R < 8) { // 지도용 미니
      const a = T(0.0, 0.18), b = T(0.62, 0.18);
      const shut = ex === "happy" || ex === "ko";
      g.rect(a[0], a[1], shut ? 2 : 1, shut ? 1 : 2, K); g.rect(b[0], b[1], 1, shut ? 1 : 2, K);
      return;
    }
    const a = T(-0.13, 0.13), b = T(0.5, 0.13), m = T(0.28, 0.68);
    const pal = { K, W, I, J: I2, B: D.brow || D.hair[0] };
    if (ex === "ko" || ex === "shut") { g.stamp(a[0], a[1] + 1, ["K..", ".KK"], pal); g.stamp(b[0], b[1] + 1, ["KK"], pal); }
    else if (ex === "happy") { g.stamp(a[0], a[1] + 1, [".K.", "K.K"], pal); g.stamp(b[0], b[1] + 1, [".K", "K."], pal); }
    else if (ex === "hurt") { g.stamp(a[0], a[1], ["K..", ".KK", "K.."], pal); g.stamp(b[0], b[1], [".K", "K.", ".K"], pal); }
    else if (D.lid > 0.3 && ex !== "angry") { g.stamp(a[0], a[1] + 1, ["KKK", "WIK"], pal); g.stamp(b[0], b[1] + 1, ["KK", "IK"], pal); }
    else {
      g.stamp(a[0], a[1], ["KKK", "WKK", "WIJ"], pal); g.stamp(b[0], b[1], ["KK", "KK", "IJ"], pal);
      if (ex === "angry" || ex === "shout") { g.stamp(a[0], a[1] - 2, ["BB..", "..BB"], pal); g.stamp(b[0], b[1] - 1, [".BB"], pal); }
    }
    if (ex === "shout" || ex === "angry") g.rect(m[0], m[1] - 1, 3, 2, mouthC);
    else if (ex === "hurt") g.rect(m[0], m[1], 2, 2, mouthC);
    else if (ex === "happy" || D.mouth === "grin") { g.rect(m[0] - 1, m[1] - 1, 4, 1, W); g.rect(m[0], m[1], 2, 1, mouthC); }
    else g.rect(m[0], m[1], 2, 1, SKIN[1]);
  }

  /** 머리카락 명암 : 윗머리 광택 띠 + 가닥 */
  function hairShade(inv, R, D) {
    const big = R > 18, f = D.strand || 3.2, ring = D.ring === undefined ? -0.62 : D.ring;
    return (x, y) => {
      const [u, v] = inv(x + 0.5, y + 0.5);
      const w = v + 0.34 * u * u - 0.12 * u;
      let k = v > 0.34 - Math.abs(Math.sin(u * 11)) * 0.16 || u > 0.78 - v * 0.12 ? 1 : 2;
      if (u < -0.92 + (v - 0.1) * 0.16 && v > -0.3) k = 1;
      const wave = Math.sin(u * f * 4.4 + 1.3) * 0.055 + Math.sin(u * f * 9 + v * 2) * (big ? 0.03 : 0);
      if (w > ring - 0.1 + wave && w < ring + 0.1 + wave) k = u < 0.15 ? 4 : 3;
      else if (w > ring - 0.24 + wave && w < ring + 0.2 + wave) k = Math.max(k, 3);
      if (big) { const s = Math.abs(((u * f + v * (D.sweep || 0.5) + 50) % 1) - 0.5); if (s < 0.05 && v > -0.75) k = Math.max(0, k - 1); }
      return k;
    };
  }

  function drawHead(g, D, hx, hy, R, rot, ex, t, small) {
    const co = Math.cos(rot), si = Math.sin(rot);
    const T = (u, v) => [hx + (u * co - v * si) * R, hy + (u * si + v * co) * R];
    const inv = (x, y) => { const dx = (x - hx) / R, dy = (y - hy) / R; return [dx * co + dy * si, -dx * si + dy * co]; };
    const P = (arr) => arr.map((p) => T(p[0], p[1]));
    const hs = hairShade(inv, R, D), hood = R > 18;
    if (D.headBack) g.layer(() => D.headBack(g, P, T, hs, R, t));
    // 얼굴
    g.layer(() => {
      const sk = D.skin || SKIN;
      g.poly(P(FACE), sk, (x, y) => {
        const [u, v] = inv(x + 0.5, y + 0.5);
        const bang = D.bangY === undefined ? -0.02 : D.bangY;
        if (v < bang + (hood ? Math.sin(u * 9) * 0.05 : 0)) return 1;
        if (u < -0.6 || v > 0.86 - Math.abs(u - 0.2) * 0.25) return 1;
        return v < 0.62 && u > -0.25 && v > 0.36 && hood ? 3 : 2;
      });
      drawFace(g, D, T, R, ex);
    });
    // 귀
    if (!D.noEar) g.layer(() => { const e = T(-0.6, 0.24); g.ellipse(e[0], e[1], Math.max(1.4, R * 0.15), Math.max(1.8, R * 0.2), D.skin || SKIN); if (D.earring) { const q = T(-0.6, 0.5); g.rect(q[0] - R * 0.04, q[1], Math.max(1, R * 0.1), Math.max(2, R * 0.16), D.earring); } });
    g.layer(() => D.hairTop.forEach((h) => g.poly(P(h), D.hair, hs)));
    if (D.headTop) g.layer(() => D.headTop(g, P, T, hs, R, t, small));
    if (D.headTop2) g.layer(() => D.headTop2(g, P, T, hs, R, t, small));
  }

  /* =========================================================
   * 전신
   * ========================================================= */
  function drawHuman(g, D, pose, ox, oy, sc, t, o = {}) {
    const B = D.body, small = sc < 0.8, rot = pose.rot || 0, co = Math.cos(rot), si = Math.sin(rot);
    const py = -9; // 회전 중심
    const W = (x, y) => { const yy = y - py; return [ox + (x * co - yy * si) * sc, oy + (x * si + yy * co + py * (1 - Math.min(1, Math.abs(rot) / 1.5) * 0.35)) * sc]; };
    const breathe = o.still ? 0 : Math.sin(t / 420) * 0.5;
    const L = pose.lean, H = [pose.hip[0], -B.leg * 0.97 + pose.hip[1]];
    const dir = [Math.sin(L), -Math.cos(L)], nrm = [Math.cos(L), Math.sin(L)];
    const N = [H[0] + dir[0] * B.torso, H[1] + dir[1] * B.torso - breathe * 0.6];
    const tp = (u, v) => { // u: -1..1 (폭), v: 0 목 ~ 1 골반
      const w = lerp(B.sw, B.hw, clamp(v, 0, 1)), c = [lerp(N[0], H[0], v), lerp(N[1], H[1], v)];
      return W(c[0] + nrm[0] * u * w, c[1] + nrm[1] * u * w);
    };
    const R = B.R, hrot = L * 0.45 + pose.hr;
    const hc = [N[0] + dir[0] * R * 0.84 + pose.head[0] + 0.8, N[1] + dir[1] * R * 0.84 + pose.head[1] - breathe * 0.4];
    const nS = [N[0] - nrm[0] * (B.sw - 1.2), N[1] - nrm[1] * (B.sw - 1.2) + 2.2], fS = [N[0] + nrm[0] * (B.sw - 1.4), N[1] + nrm[1] * (B.sw - 1.4) + 2.2];
    const nA = ik(nS[0], nS[1], nS[0] + pose.nh[0], nS[1] + pose.nh[1] - breathe * 0.5, B.arm / 2, B.arm / 2, 1);
    const fA = ik(fS[0], fS[1], fS[0] + pose.fh[0], fS[1] + pose.fh[1] - breathe * 0.5, B.arm / 2, B.arm / 2, 1);
    const nH = [H[0] - B.hw * 0.5, H[1]], fH = [H[0] + B.hw * 0.5, H[1]];
    const nL = ik(nH[0], nH[1], pose.nf[0], pose.nf[1] - 1.6, B.leg / 2, B.leg / 2, -1);
    const fL = ik(fH[0], fH[1], pose.ff[0], pose.ff[1] - 1.6, B.leg / 2, B.leg / 2, -1);
    const J = { W, tp, N, H, hc, R, nS, fS, nA, fA, nL, fL, sc, t, small, sway: (o.vx || 0), R1: R * sc, hrot: hrot + rot };
    const wv = J.wave = (k, ph = 0) => Math.sin(t / 260 + ph + k * 2.4) * k * 2 - (o.vx || 0) * k * 9;
    const cap = (a, b, r1, r2, rp, op) => { const p = W(...a), q = W(...b); g.capsule(p[0], p[1], q[0], q[1], Math.max(1, r1 * sc), Math.max(1, r2 * sc), rp, op); };
    J.cap = cap;

    if (D.behind && !o.noFx) D.behind(g, J, wv);
    // 먼 팔
    const far = { bias: -0.28 };
    const slv = D.sleeve || D.top;
    g.layer(() => {
      cap(fS, fA.k, B.ar, B.ar * 0.95, slv, { ...far, sh: D.sleeveSh && D.sleeveSh(far.bias, 0) });
      cap(fA.k, fA.e, B.ar * 0.95, B.ar * 0.86, slv, { ...far, sh: D.sleeveSh && D.sleeveSh(far.bias, 1) });
    });
    g.layer(() => { const h = W(...fA.e); g.ellipse(h[0], h[1], B.hand * sc, B.hand * sc, D.glove || D.skin || SKIN, far); });
    // 다리
    const leg = (q, hip, near) => {
      const op = near ? {} : far;
      g.layer(() => { cap(hip, q.k, B.lr, B.lr * 0.88, D.pants, op); cap(q.k, q.e, B.lr * 0.88, B.lr * 0.74, D.pants, op); });
      const fr = Math.atan2(q.e[1] - q.k[1], q.e[0] - q.k[0]) - Math.PI / 2;
      const tilt = q.e[1] < -4 ? fr : 0;
      g.layer(() => {
        const a = [q.e[0] - 0.8, q.e[1] - 0.2], b = [q.e[0] + 2.6 * Math.cos(tilt), q.e[1] + 0.5 + 2.6 * Math.sin(tilt)];
        cap(a, b, 1.9, 1.7, D.shoes, op);
        if (D.sole && !small) { const p = W(q.e[0] - 2.4, q.e[1] + 1.7), r = W(q.e[0] + 4, q.e[1] + 1.7); if (!tilt && !rot) g.line(p[0], p[1], r[0], r[1], D.sole); }
      });
    };
    leg(fL, fH, false);
    if (D.midCoat) D.midCoat(g, J, wv);
    leg(nL, nH, true);
    // 몸통
    g.layer(() => {
      const c0 = tp(0, 0.5);
      g.poly([tp(-0.72, -0.04), tp(-1.02, 0.12), tp(-1, 0.5), tp(-1.05, 1.06), tp(1.05, 1.06), tp(1, 0.5), tp(1.02, 0.12), tp(0.72, -0.04)], D.top, (x) => {
        const u = (x + 0.5 - c0[0]) / (B.sw * sc);
        return u < -0.5 ? 3 : u < 0.5 ? 2 : 1;
      });
      if (D.torso) D.torso(g, J);
    });
    if (D.overTorso) D.overTorso(g, J, wv);
    // 목 + 머리
    g.layer(() => cap([N[0], N[1] + 1], [N[0] + dir[0] * 2 + 0.4, N[1] + dir[1] * 2], 1.9, 1.9, D.skin || SKIN, { bias: -0.6 }));
    if (D.collar) g.layer(() => D.collar(g, J));
    const hp = W(...hc);
    drawHead(g, D, hp[0], hp[1], R * sc, hrot + rot, o.ex || "", t, small);
    // 가까운 팔
    g.layer(() => {
      cap(nS, nA.k, B.ar, B.ar * 0.95, slv, { sh: D.sleeveSh && D.sleeveSh(0, 0) });
      cap(nA.k, nA.e, B.ar * 0.95, B.ar * 0.86, slv, { sh: D.sleeveSh && D.sleeveSh(0, 1) });
    });
    const nhp = W(...nA.e);
    if (o.prop && D.prop) g.layer(() => D.prop(g, nhp[0], nhp[1], sc, t));
    g.layer(() => g.ellipse(nhp[0], nhp[1], B.hand * sc, B.hand * sc, D.glove || D.skin || SKIN));
    if (D.front) D.front(g, J, wv);
    J.hand = nhp; J.handF = W(...fA.e); J.headPx = hp;
    return J;
  }

  /* =========================================================
   * 8명의 설계도
   * ========================================================= */
  const BODY = { R: 10.6, torso: 12, sw: 5.6, hw: 4.1, leg: 15, arm: 13, ar: 2.5, lr: 2.9, hand: 2.2 };
  const cape = (g, J, wv, rp, len, w0, w1, trim) => {
    const { tp, sc } = J, a = tp(-0.95, 0.02), b = tp(0.8, 0.02), base = tp(0, 0);
    const pts = [], pts2 = [];
    for (let i = 0; i <= 6; i++) {
      const k = i / 6, y = base[1] + len * k * sc, s = wv(k) * sc - k * 5 * sc;
      pts.push([lerp(a[0], base[0] - w0 * sc, Math.min(1, k * 2)) + s - k * w1 * sc, y]);
      pts2.push([lerp(b[0], base[0] + w0 * 0.55 * sc, Math.min(1, k * 2)) + s * 0.9, y - k * 1.5 * sc]);
    }
    g.layer(() => {
      g.poly(pts.concat(pts2.slice().reverse()), rp, (x, y) => {
        const f = Math.sin((x - base[0]) / (1.5 * sc) + (y - base[1]) / (9 * sc));
        return f > 0.55 ? 2 : f > -0.4 ? 1 : 0;
      });
      if (trim) for (let i = 0; i < 6; i++) g.line(pts[6][0] + ((pts2[6][0] - pts[6][0]) * i) / 6, pts[6][1] - (i * 1.5 * sc) / 6 - 1, pts[6][0] + ((pts2[6][0] - pts[6][0]) * (i + 1)) / 6, pts[6][1] - ((i + 1) * 1.5 * sc) / 6 - 1, trim);
      if (J.sparkle && !J.small) for (let i = 0; i < 14; i++) {
        const k = (i * 0.37 + 0.13) % 1, q = (i * 0.61 + 0.2) % 1, n = Math.min(5, (k * 6) | 0);
        const x = lerp(pts[n][0], pts2[n][0], q), y = pts[n][1] + 2;
        if (Math.sin(J.t / 300 + i * 1.7) > -0.2) g.over(x, y, i % 3 ? C("#cbb6ff") : C("#ffffff"));
      }
    });
  };
  const longCoat = (g, J, wv, rp, len, trim, open = 0.2) => {
    const { tp, sc } = J, a = tp(-1.08, 0.78), m = tp(-open, 0.8), n = tp(open + 0.2, 0.8), b = tp(1.08, 0.78);
    const s1 = wv(0.7) * sc, s2 = wv(0.7, 0.7) * sc, L = len * sc;
    g.layer(() => {
      g.poly([a, m, [m[0] - 1.5 * sc + s1 * 0.6, m[1] + L * 0.96], [a[0] - 3.4 * sc + s1, a[1] + L]], rp, (x) => (x < a[0] - 0.5 * sc ? 3 : 2));
      if (trim) { g.line(m[0] - 1, m[1], m[0] - 1.5 * sc + s1 * 0.6 - 1, m[1] + L * 0.95, trim); g.line(a[0] - 3.4 * sc + s1, a[1] + L - 1, m[0] - 1.5 * sc + s1 * 0.6, m[1] + L * 0.95 - 1, trim); }
    });
    return () => g.layer(() => { g.poly([n, b, [b[0] + 2.4 * sc + s2 * 0.6, b[1] + L * 0.94], [n[0] + 1.4 * sc + s2 * 0.5, n[1] + L * 0.9]], rp, 1); if (trim) g.line(n[0], n[1], n[0] + 1.4 * sc + s2 * 0.5, n[1] + L * 0.9, trim); });
  };
  /** 소매 줄무늬/커프스 */
  const sleeveStripe = (main, stripeIdx) => (bias, part) => (k, e, l) => {
    const v = l + bias;
    if (part === 1 && k > 0.86) return stripeIdx;
    return v > 0.9 ? 4 : v > 0.62 ? 3 : v > 0.12 ? 2 : v > -0.35 ? 1 : 0;
  };

  const D = (RPG.designs = {});

  /* --- 이승찬 : 철인왕. 월계관 + 은하 망토 + 후광 --- */
  D.lsc = {
    body: { ...BODY, torso: 12.6, leg: 16 },
    skin: SKIN_FAIR, hair: ramp(["#0b0820", "#1c1746", "#332b78", "#5a4fc0", "#a99cff"]), eye: ramp(["#5a2408", "#c06a10", "#f7b52c", "#ffe98a", "#ffffff"]),
    top: ramp("#f3f0ff", { cool: "#5b50a0" }), sleeve: ramp("#f3f0ff", { cool: "#5b50a0" }), pants: ramp("#3a2f7a"), shoes: GOLD, glove: null,
    wing: true, browTilt: -0.07, mouth: "smirk", ring: -0.66, sweep: 0.9, bangY: -0.05, lashW: 0.26,
    hairTop: [[[0.94, 0.02], [1.02, -0.5], [0.84, -0.98], [0.42, -1.26], [-0.1, -1.34], [-0.62, -1.2], [-1.02, -0.82], [-1.16, -0.3], [-1.1, 0.2], [-0.94, 0.62], [-0.72, 0.8], [-0.7, 0.4], [-0.5, 0.36], [-0.42, 0.02], [-0.3, -0.18], [-0.12, 0.06], [0.0, -0.14], [0.22, 0.08], [0.36, -0.2], [0.62, 0.0], [0.72, -0.28], [0.86, 0.12]],
      [[-0.2, -1.2], [0.16, -1.52], [0.3, -1.22]], [[-0.75, -1.08], [-0.7, -1.42], [-0.3, -1.22]]],
    headTop(g, P, T, hs, R, t, small) { // 월계관
      for (let i = 0; i < 7; i++) {
        const k = i / 6, u = lerp(-1.02, 0.98, k), v = -0.36 - Math.sin(k * Math.PI) * 0.3;
        const p = T(u, v), a = lerp(-1.1, 0.9, k);
        g.ellipse(p[0], p[1], Math.max(1.3, R * 0.2), Math.max(0.9, R * 0.085), GOLD, { rot: a - 0.5 });
        if (!small) g.ellipse(p[0] + R * 0.04, p[1] - R * 0.12, Math.max(1.2, R * 0.17), Math.max(0.8, R * 0.075), GOLD, { rot: a + 0.7 });
      }
    },
    behind(g, J, wv) {
      const h = J.W(...J.hc), r = J.R1 * 1.62, col = GOLD;
      g.layer(() => { // 후광
        const n = Math.round(r * 7);
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.px(h[0] + Math.cos(a) * r, h[1] + Math.sin(a) * r, Math.sin(a * 3 + J.t / 240) > 0.2 ? col[4] : col[2]); }
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + J.t / 3200, r2 = r * (i % 3 ? 1.12 : 1.24); g.line(h[0] + Math.cos(a) * r * 1.06, h[1] + Math.sin(a) * r * 1.06, h[0] + Math.cos(a) * r2, h[1] + Math.sin(a) * r2, col[3]); }
      }, false);
      J.sparkle = true;
      cape(g, J, wv, ramp(["#120a38", "#2a1670", "#4a2ab0", "#7a50e8", "#c8a8ff"]), 25, 6.4, 3.4, GOLD[2]);
    },
    torso(g, J) { // 토가 사선 + 벨트
      const { tp } = J;
      g.poly([tp(-1, 0.02), tp(-0.45, -0.04), tp(1.05, 0.62), tp(1.05, 0.98)], ramp("#7a5cf0"), (x, y) => (y % 3 === 0 ? 1 : 2));
      g.line(...tp(-0.45, -0.02), ...tp(1, 0.6), GOLD[3]); g.line(...tp(-1, 0.06), ...tp(1, 0.98), GOLD[2]);
      const b = tp(-0.55, 0.12); g.ellipse(b[0], b[1], Math.max(1.4, 1.7 * J.sc), Math.max(1.4, 1.7 * J.sc), GOLD);
    },
    midCoat(g, J, wv) { this._f = longCoat(g, J, wv, ramp("#f3f0ff", { cool: "#5b50a0" }), 7.5, GOLD[2], 0.1); this._f(); },
    sleeveSh: sleeveStripe(null, 3),
    front(g, J) { // 손목 황금 팔찌
      const a = J.W(...J.nA.k), b = J.hand || J.W(...J.nA.e), k = 0.72, x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k);
      g.layer(() => g.ellipse(x, y, Math.max(1.6, 2.4 * J.sc), Math.max(1.2, 1.7 * J.sc), GOLD), false);
    },
  };

  /* --- 권효진 : 얼음빛 전략가. 긴 흑발 + 왕관 + 롱코트 --- */
  const khjHair = ramp(["#070a1c", "#131a3c", "#222c62", "#4462b8", "#a8d4ff"]);
  D.khj = {
    body: { ...BODY, torso: 14.2, leg: 21, arm: 15, sw: 5.2, hw: 3.7, R: 10.2, lr: 2.6, ar: 2.3 },
    skin: SKIN_FAIR, hair: khjHair, eye: ramp(["#0c2a5a", "#1f6ac0", "#58c4f8", "#b8f4ff", "#ffffff"]),
    top: ramp("#e8f0ff"), sleeve: ramp(["#0a0a1c", "#1a1b3c", "#2c2f60", "#48508e", "#7f8cd0"]), pants: ramp("#1c1d3c"), shoes: ramp("#14142c"), glove: null,
    wing: true, lid: 0.16, mouth: "flat", browTilt: -0.04, blush: 0, ring: -0.6, strand: 2.4, sweep: 0.12, eyeH: 0.24, lashW: 0.3, bangY: -0.12, noEar: true,
    hairTop: [[[0.98, 0.7], [1.04, 0.0], [1.02, -0.5], [0.84, -0.96], [0.44, -1.2], [-0.1, -1.28], [-0.62, -1.16], [-1.02, -0.8], [-1.16, -0.3], [-1.18, 0.4], [-1.1, 1.05], [-0.8, 1.2], [-0.62, 0.9], [-0.5, 0.3], [-0.36, -0.12], [0.0, -0.5], [0.32, -0.78], [0.46, -0.5], [0.72, -0.2], [0.82, 0.24]]],
    headTop(g, P, T, hs, R, t, small) { // 왕관
      const y0 = -1.02, pts = [[-0.46, y0 + 0.1], [-0.56, y0 - 0.42], [-0.3, y0 - 0.12], [-0.02, y0 - 0.64], [0.24, y0 - 0.12], [0.52, y0 - 0.4], [0.46, y0 + 0.12], [0, y0 + 0.02]];
      g.poly(P(pts), GOLD, (x, y) => ((x + y) % 5 === 0 ? 4 : x % 4 === 0 ? 1 : 3));
      const j = T(-0.02, y0 - 0.2); g.ellipse(j[0], j[1], Math.max(0.9, R * 0.11), Math.max(0.9, R * 0.13), ramp("#48d8ff"));
    },
    behind(g, J, wv) { // 허리까지 오는 머리
      const h = J.W(...J.hc), sc = J.sc, R = J.R1, len = 31 * sc, l = [], r = [];
      for (let i = 0; i <= 8; i++) { const k = i / 8, s = wv(k * 0.9, 0.5) * sc - k * 4 * sc; l.push([h[0] - R * (1.02 + 0.22 * Math.sin(k * 2.6)) + s, h[1] - R * 0.2 + len * k]); r.push([h[0] + R * lerp(0.75, 0.12, k) + s, h[1] - R * 0.2 + len * k * 0.97]); }
      g.layer(() => g.poly(l.concat(r.reverse()), khjHair, (x, y) => { const s = Math.sin((x - h[0]) / (1.35 * sc) + (y - h[1]) / (22 * sc)); const b = Math.abs(((y - h[1]) / len) - 0.42 + Math.sin(x / sc) * 0.03) < 0.05; return b ? 4 : s > 0.6 ? 3 : s > -0.5 ? 2 : 1; }));
    },
    midCoat(g, J, wv) { longCoat(g, J, wv, ramp(["#0a0a1c", "#1a1b3c", "#2c2f60", "#48508e", "#7f8cd0"]), 16, C("#58e0ff"), 0.15)(); },
    torso(g, J) {
      const { tp } = J, coat = ramp(["#0a0a1c", "#1a1b3c", "#2c2f60", "#48508e", "#7f8cd0"]), cy = C("#58e0ff");
      g.poly([tp(-0.76, -0.06), tp(-1.06, 0.12), tp(-1.05, 1.08), tp(-0.25, 1.08), tp(-0.05, 0.5), tp(-0.35, -0.04)], coat, 2);
      g.poly([tp(0.76, -0.06), tp(1.06, 0.12), tp(1.05, 1.08), tp(0.42, 1.08), tp(0.3, 0.5), tp(0.45, -0.04)], coat, 1);
      g.line(...tp(-0.35, 0), ...tp(-0.05, 0.5), cy); g.line(...tp(-0.05, 0.5), ...tp(-0.25, 1.05), cy);
      g.line(...tp(0.45, 0), ...tp(0.3, 0.5), cy);
      const a = tp(0.12, 0.1), b = tp(0.12, 0.62); g.line(a[0], a[1], b[0], b[1], C("#2c62c8"));
    },
    sleeveSh: (bias, part) => (k, e, l) => (part === 1 && k > 0.8 && k < 0.9 ? 4 : l + bias > 0.62 ? 3 : l + bias > 0.12 ? 2 : l + bias > -0.35 ? 1 : 0),
  };

  /* --- 최세현 : 카이스트 최고. 금발 + 네이비 야구점퍼 + 다이아 --- */
  D.csh = {
    body: { ...BODY, leg: 16.4, torso: 12.4 },
    skin: SKIN, hair: ramp(["#5a2c10", "#b0701c", "#eab03c", "#ffd970", "#fff8cc"]), eye: ramp(["#0a2a6a", "#1c5ad0", "#4aa0ff", "#a8e2ff", "#ffffff"]),
    top: ramp("#2456c8"), sleeve: WHITE, pants: ramp("#2c3350"), shoes: WHITE, sole: C("#4aa0ff"),
    mouth: "smirk", browTilt: -0.05, ring: -0.7, sweep: 1.2, strand: 2.8, bangY: -0.1, earring: C("#a8f4ff"),
    hairTop: [[[0.98, -0.12], [1.12, -0.5], [0.98, -0.98], [0.62, -1.3], [0.1, -1.44], [-0.44, -1.34], [-0.9, -1.04], [-1.16, -0.5], [-1.12, 0.05], [-0.98, 0.5], [-0.74, 0.66], [-0.72, 0.3], [-0.52, 0.3], [-0.46, -0.08], [-0.34, -0.34], [0.0, -0.36], [0.32, -0.12], [0.5, -0.3], [0.78, 0.02], [0.8, -0.32]],
      [[-1.0, -0.7], [-1.36, -0.72], [-1.1, -0.3]], [[-0.5, -1.25], [-0.62, -1.56], [0.0, -1.36]], [[0.4, -1.3], [0.7, -1.56], [0.86, -1.0]]],
    behind(g, J) { // 점퍼 후드/깃 뒤
      const a = J.tp(-0.7, 0.02); g.layer(() => g.ellipse(a[0], a[1], 3 * J.sc, 2.2 * J.sc, ramp("#2456c8")));
    },
    torso(g, J) {
      const { tp, sc } = J, w = C("#ffffff"), y = C("#ffd34d");
      g.poly([tp(-0.2, -0.04), tp(0.5, -0.04), tp(0.32, 0.4), tp(0.1, 0.95), tp(-0.02, 0.4)], WHITE, 2);
      g.line(...tp(-0.2, 0), ...tp(-0.04, 0.45), w); g.line(...tp(-0.04, 0.45), ...tp(0.04, 1), w);
      g.line(...tp(0.5, 0), ...tp(0.28, 0.45), w);
      g.line(...tp(-1, 0.9), ...tp(1, 0.9), w); g.line(...tp(-1, 1), ...tp(1, 1), y);
      const k = tp(-0.68, 0.36); // K 패치
      if (sc > 2) g.stamp(k[0] - 3, k[1] - 3, ["YY..YY", "YY.YY.", "YYYY..", "YYY...", "YYYY..", "YY.YY.", "YY..YY"], { Y: y });
      else if (sc > 0.8) g.stamp(k[0] - 1, k[1] - 1, ["Y.Y", "YY.", "Y.Y"], { Y: y });
    },
    sleeveSh: (bias, part) => (k, e, l) => (part === 1 && k > 0.78 && k < 0.92 ? 1 : l + bias > 0.62 ? 3 : l + bias > 0.02 ? 2 : 1),
    prop(g, x, y, sc) { // 다이아 웨이퍼
      const p = ramp("#8fe4ff"); g.ellipse(x + 3 * sc, y - 3 * sc, 4.6 * sc, 4.6 * sc, p, { sh: (a, b) => (Math.abs((a * 3 + 9) % 1) < 0.2 || Math.abs((b * 3 + 9) % 1) < 0.2 ? 4 : a + b > 0.2 ? 2 : 3) });
    },
  };

  /* --- 송수환 : 유쾌한 발명가. 산발 녹발 + 고글 + 실험복 --- */
  const COAT = ramp(["#4a5478", "#a8b4d6", "#e4ebfa", "#ffffff", "#ffffff"]);
  D.ssh = {
    body: { ...BODY, sw: 5.8 },
    skin: SKIN_FAIR, hair: ramp(["#0c3a34", "#1c7a5c", "#3ecf8e", "#8cf5b4", "#e2ffe0"]), eye: ramp(["#4a0a4a", "#a01c90", "#f04cc8", "#ffa8ea", "#ffffff"]),
    top: ramp("#4b3a78"), sleeve: COAT, pants: ramp("#38305a"), shoes: ramp("#2a2440"), glove: ramp("#8a4cf0"),
    mouth: "grin", browTilt: -0.12, ring: -0.5, strand: 4, sweep: 0.8, bangY: -0.12, eyeH: 0.25,
    hairTop: [[[1.0, -0.04], [1.36, -0.38], [1.06, -0.58], [1.42, -1.02], [0.92, -1.02], [0.92, -1.56], [0.46, -1.24], [0.16, -1.74], [-0.14, -1.3], [-0.62, -1.68], [-0.66, -1.18], [-1.24, -1.3], [-1.04, -0.8], [-1.56, -0.62], [-1.14, -0.34], [-1.5, 0.04], [-1.1, 0.12], [-1.24, 0.56], [-0.82, 0.66], [-0.7, 0.32], [-0.52, 0.3], [-0.5, -0.1], [-0.2, -0.24], [0.1, -0.12], [0.3, -0.28], [0.62, -0.12], [0.8, -0.26]]],
    headTop(g, P, T, hs, R, t, small) { // 고글
      const band = ramp("#5a3a2a"), rim = ramp("#c8902c"), lens = ramp(["#7a1c10", "#e0581c", "#ff9a2c", "#ffd868", "#fffbe0"]);
      g.poly(P([[-1.1, -0.62], [1.02, -0.66], [1.02, -0.4], [-1.12, -0.36]]), band, 2);
      for (const [u, r] of [[-0.12, 0.3], [0.6, 0.25]]) { const p = T(u, -0.52); g.ellipse(p[0], p[1], Math.max(2.2, R * r), Math.max(2, R * r * 0.94), rim); g.ellipse(p[0], p[1], Math.max(1.3, R * r * 0.7), Math.max(1.2, R * r * 0.66), lens, { sh: (a, b) => (a + b < -0.5 ? 4 : a + b < 0.1 ? 3 : 2) }); }
    },
    midCoat(g, J, wv) { longCoat(g, J, wv, COAT, 13, null, 0.12)(); },
    torso(g, J) {
      const { tp } = J;
      g.poly([tp(-0.76, -0.06), tp(-1.08, 0.12), tp(-1.08, 1.08), tp(-0.2, 1.08), tp(-0.1, 0.4), tp(-0.4, -0.04)], COAT, (x) => (x < tp(-0.7, 0.5)[0] ? 3 : 2));
      g.poly([tp(0.76, -0.06), tp(1.08, 0.12), tp(1.08, 1.08), tp(0.36, 1.08), tp(0.24, 0.4), tp(0.5, -0.04)], COAT, 1);
      const p = tp(-0.66, 0.36); g.rect(p[0], p[1], Math.max(1, J.sc * 1.2), Math.max(2, J.sc * 2.2), C("#f04cc8")); g.rect(p[0] + Math.max(1, J.sc * 1.4), p[1], Math.max(1, J.sc * 0.8), Math.max(2, J.sc * 2.2), C("#3ecf8e"));
      const t2 = tp(0.08, 0.08); g.rect(t2[0], t2[1], Math.max(1, 1.4 * J.sc), 5 * J.sc, C("#3ecf8e"));
    },
    prop(g, x, y, sc, t) { // 시약병
      const gl = ramp("#7cf0a0"); g.capsule(x + 1 * sc, y - 6 * sc, x + 1 * sc, y - 3 * sc, 1.1 * sc, 1.1 * sc, WHITE); g.ellipse(x + 1 * sc, y - 1.5 * sc, 3.2 * sc, 3 * sc, gl, { sh: (a, b, l) => (b < -0.2 + Math.sin(t / 200 + a * 3) * 0.1 ? 4 : l > 0.5 ? 3 : 2) });
    },
  };

  /* --- 김지원 : 동두천의 끈질긴 도전자. 버섯머리 + 초록 후드 + 배낭 --- */
  const HOOD_G = ramp("#3f9e5c");
  D.kjw = {
    body: { ...BODY, torso: 11.6, leg: 14.4 },
    skin: SKIN, hair: ramp(["#2a1410", "#4e2a1c", "#7c472c", "#ad7048", "#e0ac78"]), eye: ramp(["#2a1410", "#5a3420", "#8a5a34", "#caa06c", "#ffffff"]),
    top: HOOD_G, sleeve: HOOD_G, pants: ramp("#3f5a94"), shoes: ramp("#d85a4a"), sole: C("#ffffff"),
    ring: -0.6, strand: 3.4, sweep: 0.15, bangY: 0.04, browTilt: 0.04,
    hairTop: [[[1.0, 0.1], [1.08, -0.4], [0.9, -0.92], [0.46, -1.24], [-0.1, -1.32], [-0.64, -1.18], [-1.04, -0.8], [-1.18, -0.24], [-1.12, 0.3], [-0.9, 0.52], [-0.66, 0.46], [-0.6, 0.12], [-0.42, 0.06], [-0.36, -0.04], [-0.16, 0.05], [-0.04, -0.06], [0.18, 0.05], [0.32, -0.06], [0.56, 0.05], [0.7, -0.06], [0.88, 0.12]]],
    behind(g, J) { // 배낭
      const a = J.tp(-1.05, 0.45), s = J.sc; g.layer(() => g.ellipse(a[0] - 1.6 * s, a[1], 4 * s, 6 * s, ramp("#e08a2c")));
      g.layer(() => g.ellipse(a[0] - 2.8 * s, a[1] + 2 * s, 2.4 * s, 2.6 * s, ramp("#b8641c")));
    },
    collar(g, J) { const a = J.tp(-0.1, -0.04); g.ellipse(a[0], a[1], 5.4 * J.sc, 2.3 * J.sc, HOOD_G); },
    torso(g, J) {
      const { tp } = J, w = C("#f4f4e8");
      g.poly([tp(-0.6, 0.62), tp(0.6, 0.62), tp(0.85, 0.94), tp(-0.85, 0.94)], HOOD_G, 1);
      g.line(...tp(0.02, 0.1), ...tp(-0.04, 0.42), w); g.line(...tp(0.4, 0.1), ...tp(0.42, 0.38), w);
      g.line(...tp(-0.78, 0.0), ...tp(-0.74, 0.96), C("#b8641c"));
    },
    prop(g, x, y, sc) { g.rect(x - 1 * sc, y - 3 * sc, 7 * sc, 4 * sc, C("#e8e2d0")); g.rect(x - 1 * sc, y - 4 * sc, 7 * sc, 1.4 * sc, C("#d8483c")); },
  };

  /* --- 정재홍 : 광주의 우직한 버팀목. 짧은 머리 + 빨간 트랙탑 --- */
  D.jjh = {
    body: { ...BODY, sw: 6.1, ar: 2.7 },
    skin: SKIN_TAN, hair: ramp(["#0e0c14", "#1f1b28", "#383244", "#5e566e", "#9a92aa"]), eye: ramp(["#1a1018", "#3c2a2c", "#6a4a40", "#a88470", "#ffffff"]),
    top: ramp("#d63a48"), sleeve: ramp("#d63a48"), pants: ramp("#252638"), shoes: WHITE, sole: C("#d63a48"),
    mouth: "flat", browW: 0.11, browTilt: -0.02, ring: -0.78, strand: 5, sweep: 0.3, bangY: -0.26, eyeH: 0.23,
    hairTop: [[[0.94, -0.12], [1.04, -0.5], [0.98, -0.92], [0.78, -1.06], [0.7, -1.3], [0.44, -1.2], [0.24, -1.42], [0.02, -1.24], [-0.26, -1.44], [-0.42, -1.2], [-0.74, -1.26], [-0.82, -0.98], [-1.08, -0.88], [-1.1, -0.3], [-1.04, 0.16], [-0.86, 0.36], [-0.72, 0.3], [-0.62, 0.0], [-0.46, -0.06], [-0.44, -0.4], [-0.16, -0.32], [0.06, -0.44], [0.3, -0.34], [0.52, -0.46], [0.76, -0.34], [0.82, -0.1]]],
    collar(g, J) { g.poly([J.tp(-0.62, -0.16), J.tp(0.62, -0.16), J.tp(0.5, 0.14), J.tp(-0.5, 0.14)], ramp("#d63a48"), 1); },
    torso(g, J) {
      const { tp } = J, w = C("#ffffff");
      g.line(...tp(0.2, 0.05), ...tp(0.2, 1), C("#ffe27a")); g.poly([tp(-1, 0.24), tp(1, 0.24), tp(1, 0.38), tp(-1, 0.38)], WHITE, 3);
      g.line(...tp(-1, 1), ...tp(1, 1), w);
    },
    sleeveSh: (bias, part) => (k, e, l) => (Math.abs(e + 0.05) < 0.24 ? 4 : l + bias > 0.62 ? 3 : l + bias > 0.12 ? 2 : l + bias > -0.35 ? 1 : 0),
    prop(g, x, y, sc) { g.rect(x, y - 5 * sc, 5 * sc, 6 * sc, C("#ffffff")); g.rect(x + sc, y - 4 * sc, 3 * sc, Math.max(1, sc), C("#d63a48")); g.rect(x + sc, y - 2 * sc, 3 * sc, Math.max(1, sc), C("#8a8aa0")); },
  };

  /* --- 오윤서 : 강릉의 활기찬 파도잡이. 단발 + 노란 가디건 + 커피 --- */
  D.oys = {
    body: { ...BODY, torso: 11.6, leg: 14.8, sw: 5.2 },
    skin: SKIN_FAIR, hair: ramp(["#2c100e", "#5e261c", "#99482c", "#d07a48", "#ffbe88"]), eye: ramp(["#3a1a10", "#7a3c1c", "#b86c30", "#f0b46c", "#ffffff"]),
    top: ramp("#fbf4e4"), sleeve: ramp("#f0b83c"), pants: ramp("#4a7ab8"), shoes: ramp("#8a5a3c"), sole: C("#fff4d8"),
    ring: -0.58, strand: 3, sweep: 0.2, bangY: 0.02, noEar: true, eyeH: 0.28,
    hairTop: [[[1.02, 0.62], [1.12, 0.1], [1.06, -0.44], [0.88, -0.94], [0.44, -1.24], [-0.1, -1.32], [-0.64, -1.18], [-1.06, -0.8], [-1.22, -0.2], [-1.26, 0.4], [-1.14, 0.9], [-0.84, 1.0], [-0.56, 0.84], [-0.56, 0.3], [-0.44, 0.0], [-0.24, 0.06], [-0.06, -0.18], [0.14, 0.05], [0.34, -0.14], [0.54, 0.02], [0.68, -0.16], [0.84, 0.1], [0.86, 0.5]]],
    headTop(g, P, T, hs, R) { const p = T(-0.5, -0.5); g.rect(p[0] - R * 0.14, p[1], Math.max(2, R * 0.34), Math.max(1, R * 0.1), C("#58c8f0")); },
    torso(g, J) {
      const { tp } = J, y = ramp("#f0b83c");
      g.poly([tp(-0.76, -0.06), tp(-1.06, 0.12), tp(-1.06, 1.08), tp(-0.12, 1.08), tp(-0.06, 0.5), tp(-0.36, -0.04)], y, 2);
      g.poly([tp(0.76, -0.06), tp(1.06, 0.12), tp(1.06, 1.08), tp(0.36, 1.08), tp(0.3, 0.5), tp(0.46, -0.04)], y, 1);
      for (const v of [0.5, 0.75]) { const b = tp(-0.22, v); g.rect(b[0], b[1], Math.max(1, J.sc * 0.8), Math.max(1, J.sc * 0.8), C("#8a4a1c")); }
    },
    prop(g, x, y, sc) { g.poly([[x - 2 * sc, y - 6 * sc], [x + 5 * sc, y - 6 * sc], [x + 4 * sc, y + 2 * sc], [x - 1 * sc, y + 2 * sc]], ramp("#fff4e0"), 3); g.rect(x - 2 * sc, y - 7 * sc, 7 * sc, 1.6 * sc, C("#6a3a20")); g.rect(x - 1.4 * sc, y - 3.4 * sc, 6 * sc, 2 * sc, C("#8a5a34")); },
  };

  /* --- 정희석 : 제주의 느긋한 바람지기. 감귤 모자 + 카키 점퍼 --- */
  const TANG = ramp(["#7a2a08", "#d8601a", "#ff9a2e", "#ffc466", "#fff0b8"]);
  D.jhs = {
    body: { ...BODY, torso: 11.8, sw: 5.9 },
    skin: SKIN, hair: ramp(["#14141c", "#2a2c38", "#484c5c", "#747a8e", "#b4bccc"]), eye: ramp(["#14201c", "#2c4a3c", "#4c7a5c", "#8cbc94", "#ffffff"]),
    top: ramp("#7d8a58"), sleeve: ramp("#7d8a58"), pants: ramp("#5a4a40"), shoes: ramp("#4a3a34"), sole: C("#d8c8a8"),
    mouth: "flat", lid: 0.44, ring: -9, strand: 3.2, bangY: 0.02, browTilt: 0.03,
    hairTop: [[[0.94, 0.12], [1.0, -0.3], [0.8, -0.8], [-0.8, -0.9], [-1.1, -0.4], [-1.1, 0.3], [-0.92, 0.6], [-0.68, 0.5], [-0.58, 0.1], [-0.36, 0.08], [-0.2, -0.08], [0.02, 0.1], [0.2, -0.08], [0.46, 0.08], [0.62, -0.1], [0.84, 0.14]]],
    headTop(g, P, T, hs, R) { const c = T(-0.02, -0.66); g.ellipse(c[0], c[1], R * 1.2, R * 0.72, TANG, { sh: (a, b, l) => (b > 0.62 ? 1 : Math.sin(a * 23 + b * 17) > 0.93 ? 1 : l > 0.94 ? 4 : l > 0.66 ? 3 : l > 0.05 ? 2 : 1) }); },
    headTop2(g, P, T, hs, R) { const c = T(0.0, -1.4), lf = ramp("#3f9e4a"); g.ellipse(c[0] + R * 0.28, c[1] - R * 0.02, R * 0.32, Math.max(1, R * 0.15), lf, { rot: -0.4 }); g.rect(c[0] - R * 0.06, c[1] - R * 0.12, Math.max(1, R * 0.13), Math.max(2, R * 0.26), C("#6a4a24")); },
    collar(g, J) { g.poly([J.tp(-0.66, -0.12), J.tp(0.66, -0.12), J.tp(0.4, 0.16), J.tp(-0.4, 0.16)], ramp("#efe6d0"), 2); },
    torso(g, J) {
      const { tp } = J;
      g.line(...tp(0.16, 0.05), ...tp(0.16, 1), C("#d8c8a8"));
      g.poly([tp(-0.86, 0.6), tp(-0.2, 0.6), tp(-0.2, 0.9), tp(-0.86, 0.9)], ramp("#66734a"), 1);
      const p = tp(-0.6, 0.32); g.ellipse(p[0], p[1], Math.max(1, 1.3 * J.sc), Math.max(1, 1.3 * J.sc), TANG);
    },
    prop(g, x, y, sc) { g.ellipse(x + 2 * sc, y - 2 * sc, 3.4 * sc, 3.2 * sc, TANG); g.rect(x + 2 * sc, y - 6 * sc, Math.max(1, sc), Math.max(1, sc), C("#3f9e4a")); },
  };

  RPG.sprite = { drawHuman, drawHead, ik, SKIN, GOLD, WHITE, DARK, COAT, TANG };

  /* ---------- 정지 그림 캐시 : 초상화 / 미니 ---------- */
  const cache = new Map();
  /** 초상화 캔버스 (기본 96x96). ex: 표정 */
  RPG.portrait = function (id, ex = "", size = 96, zoom = 1) {
    const key = `${id}|${ex}|${size}|${zoom}`;
    if (cache.has(key)) return cache.get(key);
    const g = new Grid(size, size);
    if (RPG.monsters && RPG.monsters[id]) {
      const m = RPG.monsters[id];
      m.portrait ? m.portrait(g, size, ex) : m.draw(g, size / 2, size * 0.86, (size / 96) * (m.pscale || 1.6), 0, { ex });
    } else {
      const DD = D[id], sc = ((size * 0.335) / DD.body.R) * zoom;
      const pose = { ...POSE.stand, nh: [2, 11], fh: [3, 11] };
      const headY = -DD.body.leg * 0.97 - DD.body.torso - DD.body.R * 0.84;
      drawHuman(g, DD, pose, size * 0.47, size * 0.53 - headY * sc, sc, 0, { ex, still: true });
    }
    g.bake();
    const c = RPG.util.canvas(size, size);
    c.getContext("2d").drawImage(g.cv, 0, 0);
    cache.set(key, c);
    return c;
  };
  /** 초상화를 <img>/<canvas> 로 붙일 때 쓰는 data URL */
  const urls = new Map();
  RPG.portraitURL = function (id, ex = "", size = 96, zoom = 1) {
    const key = `${id}|${ex}|${size}|${zoom}`;
    if (!urls.has(key)) urls.set(key, RPG.portrait(id, ex, size, zoom).toDataURL());
    return urls.get(key);
  };
})();
