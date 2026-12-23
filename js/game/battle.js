/* =========================================================
 * 새마을 RPG 원정 - 전투 장면
 * 턴제 + 실시간 타이밍. 공격할 때는 고리가 겹치는 순간 눌러 위력을 올리고,
 * 맞을 때는 같은 순간에 눌러 패링합니다.
 * 규칙 계산은 rules.js, 기술 연출은 skills.js 가 담당합니다.
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { Grid, draw } = RPG.px;
  const { clamp, lerp, ease, rand } = RPG.util;
  const { STATUS, ITEMS } = RPG.data;
  const R = RPG.rules, fx = RPG.fx, UI = RPG.ui, S = RPG.screen;
  const snd = (n, a) => RPG.audio.sfx(n, a);
  const wait = RPG.wait;

  /* =========================================================
   * 화면 위의 배우
   * ========================================================= */
  class Actor {
    constructor(id, side, o = {}) {
      this.id = id; this.side = side; this.face = side < 0 ? 1 : -1;
      this.design = RPG.designs[id]; this.mon = RPG.monsters[id];
      this.ox = o.ox || 0; this.z = 0; this.lane = o.lane || 0; this.sc = o.sc || 1; this.alpha = 1; this.vis = true;
      this.pose = RPG.mixPose(RPG.POSE.idle, RPG.POSE.idle, 0); this.poseName = "idle"; this.pf = null;
      this.act = 0; this.ko = 0; this.hurt = 0; this.ex = ""; this.tint = [255, 255, 255, 0]; this.vx = 0; this.prop = false; this.walk = 0; this.enrage = false; this.aura = null; this.trail = false;
      this.ghosts = []; this.jit = 0; this.t = Math.random() * 900; this.rt = 99;
      const [w, h] = this.mon ? this.mon.size : [124, 104];
      this.g = new Grid(w, h); this.fx = Math.round(w / 2); this.fy = h - (this.mon ? 4 : 12);
      this.cen = this.mon ? this.mon.center : this.design.body.leg + this.design.body.torso * 0.62;
      this.head = this.mon ? this.mon.center * 1.9 : this.design.body.leg + this.design.body.torso + this.design.body.R * 1.7;
    }
    get home() { return Math.round(S.W / 2 + this.side * RPG.battleSpread()); }
    get x() { return this.home + this.ox; }
    get y() { return RPG.battleGround() + this.lane - this.z; }
    get cx() { return this.x; }
    get cy() { return this.y - this.cen * this.sc; }
    setPose(name, ms = 90, ex) {
      if (ex !== undefined) this.ex = ex;
      if (this.poseName === name) return; this.poseName = name; this.walk = 0;
      this.pf = { from: RPG.mixPose(this.pose, this.pose, 0), to: RPG.POSE[name] || RPG.POSE.idle, t: 0, ms: Math.max(1, ms) };
    }
    flash(c = [255, 255, 255], k = 0.9) { this.tint = [c[0], c[1], c[2], k]; }
    update(dt) {
      this.t += dt; this.rt += dt;
      if (this.pf) { this.pf.t += dt; const k = clamp(this.pf.t / this.pf.ms, 0, 1); this.pose = RPG.mixPose(this.pf.from, this.pf.to, ease.out(k)); if (k >= 1) this.pf = null; }
      if (this.walk) this.pose = RPG.walkPose(this.t / 85);
      this.tint[3] = Math.max(0, this.tint[3] - dt / 190); if (this.hurt > 0) this.hurt -= dt; if (this.jit > 0) this.jit -= dt;
      const v = (this.ox - (this.lx === undefined ? this.ox : this.lx)) * this.face; this.lx = this.ox; this.vx = lerp(this.vx, clamp(v / 4, -1.2, 1.6), 0.3);
      this.ghosts.forEach((g) => (g.t += dt)); this.ghosts = this.ghosts.filter((g) => g.t < g.life);
      if (this.trail && this.rt > 20) { this.gt = (this.gt || 0) + dt; if (this.gt > 34) { this.gt = 0; this.ghost(); } }
    }
    ghost(col, life = 220) { const c = RPG.util.canvas(this.g.w, this.g.h), x = c.getContext("2d"); x.drawImage(this.g.cv, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = col || RPG.colorOf(this.id); x.globalAlpha = 0.75; x.fillRect(0, 0, c.width, c.height); this.ghosts.push({ c, x: this.x, y: this.y, face: this.face, t: 0, life }); }
    render() {
      if (this.rt < 30 && !this.dirty) return; this.rt = 0;
      const g = this.g.clear();
      if (this.mon) this.mon.draw(g, this.fx, this.fy, 1, this.t, { act: this.act, hurt: this.hurt > 0, ko: this.ko, enrage: this.enrage, ex: this.ex, flap: this.flap });
      else RPG.sprite.drawHuman(g, this.design, this.pose, this.fx, this.fy, 1, this.t, { ex: this.hurt > 0 && this.ex !== "ko" ? "hurt" : this.ex, vx: this.vx, prop: this.prop });
      g.bake(this.tint);
    }
    draw(c) {
      if (!this.vis) return;
      this.render();
      const x = Math.round(this.x + (this.jit > 0 ? Math.sin(this.t / 11) * 2.4 : 0)), y = Math.round(this.y), gy = RPG.battleGround() + this.lane;
      const w = (this.mon ? this.mon.size[0] * 0.22 : 13) * this.sc * clamp(1 - this.z / 160, 0.35, 1);
      c.globalAlpha = 0.34 * this.alpha; c.fillStyle = "#0a0618"; for (let j = -3; j <= 3; j++) { const q = Math.round(w * Math.sqrt(1 - (j / 3.6) ** 2)); c.fillRect(x - q, gy + 1 + j, q * 2, 1); } c.globalAlpha = 1;
      for (const g of this.ghosts) { c.globalAlpha = 0.5 * (1 - g.t / g.life) * this.alpha; c.save(); c.translate(Math.round(g.x), Math.round(g.y)); c.scale(g.face * this.sc, this.sc); c.drawImage(g.c, -this.fx, -this.fy); c.restore(); }
      if (this.aura) { const a = this.aura, k = 0.75 + Math.sin(this.t / 90) * 0.25; draw.glow(c, x, this.cy, 40 * this.sc, a, k); if (Math.random() < 0.6) fx.parts.push({ x: x + rand(-15, 15), y: y - rand(0, 12), vx: rand(-0.2, 0.2), vy: rand(-2.4, -1), g: -0.03, drag: 0.98, life: 520, t: 0, size: 2, cols: ["#ffffff", a, a], kind: "sq", layer: "back" }); }
      c.globalAlpha = this.alpha; c.save(); c.translate(x, y); c.scale(this.face * this.sc, this.sc); c.drawImage(this.g.cv, -this.fx, -this.fy); c.restore(); c.globalAlpha = 1;
    }
  }
  RPG.Actor = Actor;

  /* 화면 배치 : 명령창 높이를 피해 땅 높이를 정함 */
  let panelH = 150, hudH = 70;
  RPG.battleGround = () => { const free = S.H - S.toBuf(panelH), top = S.toBuf(hudH) + 74; return Math.round(clamp(Math.min(free - 16, S.H * 0.74), Math.min(top, S.H - 30), S.H - 24)); };
  RPG.battleSpread = () => Math.round(clamp(S.W * 0.25, 52, 104));

  /* =========================================================
   * 전투
   * ========================================================= */
  class Battle {
    /**
     * o: { left, right (유닛), ctrl:[왼쪽,오른쪽] 'human'|'cpu', stage, assists:[id], assistMax,
     *      items:{id:개수}, canFlee, intro:대사, tutorial, music, versus }
     */
    constructor(o) {
      this.o = o; this.L = o.left; this.R = o.right; this.L.side = -1; this.R.side = 1; this.units = [this.L, this.R];
      this.L.a = new Actor(this.L.id, -1); this.R.a = new Actor(this.R.id, 1); this.extra = [];
      this.stage = o.stage || "road"; this.t = 0; this.over = false; this.rec = { perfect: 0, parry: 0, dealt: 0, max: 0, turns: 0, counter: 0, brk: 0, ult: 0 };
      this.assists = (o.assists || []).slice(); this.assistLeft = o.assistMax === undefined ? 1 : o.assistMax; this.items = o.items || {};
      this.lag = [1, 1]; fx.reset(); S.setMode("pixel");
    }
    human(u) { return this.o.ctrl[u.side < 0 ? 0 : 1] === "human"; }
    foe(u) { return u.side < 0 ? this.R : this.L; }

    /* ---------- 그리기 ---------- */
    update(dt) { this.t += dt; for (const a of this.actors()) a.update(dt); fx.update(dt); this.hudTick(); }
    actors() { return [this.L.a, this.R.a, ...this.extra]; }
    draw(c, W, H) {
      const gy = RPG.battleGround(), sh = fx.shakeA, sx = sh ? Math.round(rand(-sh, sh)) : 0, sy = sh ? Math.round(rand(-sh, sh) * 0.7) : 0, z = fx.zoom;
      c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.save();
      if (z > 1.01) { const fxx = clamp(fx.zx, W / (2 * z), W - W / (2 * z)), fy = clamp(fx.zy, H / (2 * z), H - H / (2 * z)); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-Math.round(fxx), -Math.round(fy)); }
      RPG.stage.draw(c, this.stage, W, H, gy, this.t, sx); c.translate(sx, sy);
      fx.drawLayer(c, "bg");
      if (fx.dim > 0.01) { c.globalAlpha = fx.dim; c.fillStyle = fx.dimC; c.fillRect(-30, -30, W + 60, H + 60); c.globalAlpha = 1; }
      fx.drawLayer(c, "back"); this.actors().sort((a, b) => a.lane - b.lane).forEach((a) => a.draw(c)); fx.drawLayer(c, "front"); fx.drawLayer(c, "top");
      c.restore(); fx.drawScreen(c, W, H); fx.drawLayer(c, "over");
    }

    /* ---------- HUD ---------- */
    buildUI() {
      UI.clear();
      const hud = (u, cls) => `<section class="hud win-frame ${cls}" style="--c:${RPG.colorOf(u.id)}"><div class="hud-face">${UI.face(u.id)}</div><div class="hud-main"><div class="hud-top"><b>${u.name}</b><span class="lv">Lv.${u.lv}</span></div><div class="bar hp"><i class="lag"></i><i class="fill"></i><i class="sh"></i><em></em></div><div class="bar brk"><i class="fill"></i></div><div class="hud-row"><div class="sp"></div><div class="bar ug"><i class="fill"></i></div></div><div class="chips"></div></div></section>`;
      this.ui = UI.mount(`<div class="bt"><div class="bt-top">${hud(this.L, "l")}<ol class="bt-order" aria-label="행동 순서"></ol>${hud(this.R, "r")}</div><div class="bt-msg" role="status"></div><div class="bt-big" aria-hidden="true"></div><div class="bt-panel"></div></div>`);
      const q = (s) => this.ui.querySelector(s); this.hud = [q(".hud.l"), q(".hud.r")].map((h) => ({ h, hp: h.querySelector(".hp .fill"), lag: h.querySelector(".lag"), sh: h.querySelector(".sh"), n: h.querySelector(".hp em"), brk: h.querySelector(".brk .fill"), ug: h.querySelector(".ug .fill"), ugb: h.querySelector(".ug"), sp: h.querySelector(".sp"), chips: h.querySelector(".chips"), face: h.querySelector(".hud-face") }));
      this.panel = q(".bt-panel"); this.msgEl = q(".bt-msg"); this.bigEl = q(".bt-big"); this.orderEl = q(".bt-order");
      const fit = () => { if (!this.ui.isConnected) return; panelH = this.panel.offsetHeight || 150; hudH = q(".bt-top").offsetHeight || 70; }; this.fit = fit; if (window.ResizeObserver) { this.ro = new ResizeObserver(fit); this.ro.observe(this.panel); this.ro.observe(q(".bt-top")); } this.sync(); this.idlePanel(); fit();
      // 타이밍 입력 : 화면 아무 곳이나 탭 (2인용은 좌우로 나눔)
      this.onTap = (e) => { if (e.target.closest("button,a")) return; const r = this.ui.getBoundingClientRect(); this.press(this.o.versus && this.o.ctrl[1] === "human" && this.o.ctrl[0] === "human" ? (e.clientX - r.left < r.width / 2 ? -1 : 1) : 0); };
      this.ui.addEventListener("pointerdown", this.onTap);
      this.offKey = RPG.input.on((a) => { const two = this.o.versus && this.o.ctrl[0] === "human" && this.o.ctrl[1] === "human"; if (a === "ok" || a === "p1") return this.press(two ? -1 : 0); if (a === "ok2" || a === "p2") return this.press(two ? 1 : 0); return false; });
    }
    destroy() { if (this.ro) this.ro.disconnect(); if (this.offKey) this.offKey(); fx.reset(); }
    sync() {
      this.units.forEach((u, i) => { const h = this.hud[i]; if (!h) return; const k = u.hp / u.maxHp; h.hp.style.width = k * 100 + "%"; h.hp.dataset.s = k < 0.25 ? "low" : k < 0.5 ? "mid" : ""; h.sh.style.width = Math.min(100, (u.shield / u.maxHp) * 100) + "%"; h.n.textContent = `${u.hp} / ${u.maxHp}`; h.brk.style.width = (u.brk / u.maxBrk) * 100 + "%"; h.h.classList.toggle("broken", u.broken); h.ug.style.width = u.gauge + "%"; h.ugb.classList.toggle("full", u.gauge >= 100); h.ugb.style.visibility = u.ult ? "" : "hidden"; h.sp.innerHTML = u.mob || u.final ? "" : Array.from({ length: R.MAX_SP }, (_, j) => `<i class="${j < u.sp ? "on" : ""}"></i>`).join(""); h.chips.innerHTML = Object.keys(u.status).map((s) => `<span class="chip" style="--c:${STATUS[s].color}">${STATUS[s].name}<b>${u.status[s]}</b></span>`).join("") + (u.shield > 0 ? '<span class="chip" style="--c:#8ae4ff">보호막</span>' : "") + (u.broken ? '<span class="chip" style="--c:#ffd34d">브레이크</span>' : ""); });
    }
    hudTick() { if (!this.hud) return; this.units.forEach((u, i) => { const k = u.hp / u.maxHp; if (this.lag[i] > k) this.lag[i] = Math.max(k, this.lag[i] - 0.006); else this.lag[i] = k; const w = (this.lag[i] * 100).toFixed(1) + "%"; if (this.hud[i].lag.style.width !== w) this.hud[i].lag.style.width = w; }); }
    order(now) { this.orderEl.innerHTML = [now, ...R.preview(this.units, 5)].map((u, i) => `<li class="${i ? "" : "now"}" style="--c:${RPG.colorOf(u.id)}">${UI.face(u.id)}</li>`).join(""); }
    msg(t, ms = 0) { this.msgEl.textContent = t || ""; this.msgEl.classList.toggle("on", !!t); clearTimeout(this.mt); if (ms) this.mt = setTimeout(() => this.msgEl.classList.remove("on"), ms); }
    async big(t, cls = "", ms = 900) { this.bigEl.className = "bt-big " + cls; this.bigEl.textContent = t; void this.bigEl.offsetWidth; this.bigEl.classList.add("on"); await wait(ms); this.bigEl.classList.remove("on"); }
    shakeHud(u) { const h = this.hud[u.side < 0 ? 0 : 1].h; h.classList.remove("hit"); void h.offsetWidth; h.classList.add("hit"); }

    /* ---------- 배우 조작 도우미 (skills.js 에서 사용) ---------- */
    pose(u, n, ms, ex) { u.a.setPose(n, ms, ex); }
    act(u, to, ms = 120) { const a = u.a, f = a.act; return RPG.tween(ms, (k) => (a.act = lerp(f, to, k)), ease.out); }
    after(ms, fn) { wait(ms).then(() => !this.dead && fn()); }
    move(a, ox, ms, e = ease.out, arc = 0) { const f = a.ox, z0 = a.z; return RPG.tween(ms, (k) => { a.ox = lerp(f, ox, e(k)); if (arc) a.z = lerp(z0, 0, k) + Math.sin(k * Math.PI) * arc; }, ease.linear); }
    rise(a, z, ms, e = ease.out) { const f = a.z; return RPG.tween(ms, (k) => (a.z = lerp(f, z, k)), e); }
    /** 상대 앞까지 돌진 */
    async dash(u, t, gap = 27, ms = 170) { const a = u.a; a.trail = true; if (a.mon) this.act(u, 0.4, ms); else a.setPose("strike", 80, "angry"); snd("slash"); fx.burst(a.x, a.y - 2, { n: 8, v: 2.2, dir: a.face > 0 ? 3.4 : -0.2, spread: 0.9, g: 0.02, cols: ["#ffffff", "#d8d0e8", "#a8a0c0"], life: 380, layer: "back" }); const gg = gap + (t.a.mon ? t.a.mon.size[0] * 0.14 : 0) + (a.mon ? a.mon.size[0] * 0.16 : 0); await this.move(a, t.a.x - a.face * gg - a.home, ms, ease.inOut); a.trail = false; }
    async back(u) { const a = u.a; if (Math.abs(a.ox) < 1 && a.z < 1) { if (a.ko < 0.5) a.setPose("idle", 160, ""); return; } if (u.hp <= 0) return; a.setPose("jump", 70, ""); if (a.mon) this.act(u, 0, 120); await this.move(a, 0, 250, ease.inOut, 22); a.setPose("idle", 140, ""); fx.burst(a.x, a.y, { n: 5, v: 1.4, sq: 0.3, g: 0, cols: ["#e0d8f0"], life: 260, layer: "back" }); }
    /** 투사체. d(c,x,y,k,t) */
    proj(x0, y0, x1, y1, ms, d, o = {}) { return new Promise((r) => { let px = x0, py = y0; fx.add({ life: ms, layer: o.layer || "front", draw: (c, k, t) => { const q = (o.ease || ease.linear)(k), x = lerp(x0, x1, q), y = lerp(y0, y1, q) - Math.sin(k * Math.PI) * (o.arc || 0); if (o.trail && Math.random() < 0.9) fx.parts.push({ x, y, vx: (px - x) * 0.05, vy: (py - y) * 0.05, g: 0, drag: 0.95, life: 260, t: 0, size: o.ts || 3, cols: o.trail, kind: "sq", layer: "front" }); px = x; py = y; d(c, x, y, k, t); } }); wait(ms).then(r); }); }

    /* ---------- 타이밍 ---------- */
    press(who) { const q = this.clashing; if (!q) return false; const now = RPG.clock.now; let used = false; if (q.aH && q.pa === null && (who === 0 || who === q.u.side)) { q.pa = now; used = true; } if (q.dH && q.pd === null && (who === 0 || who === q.t.side)) { q.pd = now; used = true; } if (q.mash && (who === 0 || who === q.u.side)) { q.count++; q.onMash(); used = true; } if (used && !q.mash) { q.pressed = now; } return used || !!q; }
    /**
     * 공격 1타의 타이밍. ms 뒤에 타격이 들어감
     * → { q: 공격 판정, d: 방어 판정 }
     */
    async clash(u, t, ms, o = {}) {
      const tu = this.unitOf(u), aH = !o.noAtk && tu.human, dH = this.human(t) && t.hp > 0, at = RPG.clock.now + ms, q = { u: tu, t, at, aH, dH, pa: null, pd: null };
      this.clashing = q; const win = R.parryWindow(t), as = RPG.options.assist ? 1.6 : 1, PW = 66 * as, GW = 155 * as;
      if (aH || dH) { const T = t.a, r0 = 38, rT = 11, colT = dH ? "#5cc8ff" : "#ffd34d";
        if (dH && !aH) { snd("warn"); fx.pop(u.a.x, u.a.y - u.a.head - 6, "!", { col: "#ff4a5c", sc: 2, up: 8, life: 420, vx: 0 }); }
        fx.add({ life: ms + 90, layer: "top", draw: (c, k, tt) => { const l = at - RPG.clock.now, r = rT + (r0 - rT) * clamp(l / ms, 0, 1), hot = Math.abs(l) < (dH ? win : PW), pr = q.pressed; const x = T.cx, y = T.cy; draw.ring(c, x, y, rT + 1, 3, "#140c26"); draw.ring(c, x, y, rT, 1, "#ffffff"); if (!pr) { draw.ring(c, x, y, r + 1, 4, "#140c26"); draw.ring(c, x, y, r, 2, hot ? "#ffffff" : colT); if (hot) draw.glow(c, x, y, 20, colT, 0.8); } else { const k2 = clamp((RPG.clock.now - pr) / 140, 0, 1); draw.ring(c, x, y, rT + k2 * 9, 2 * (1 - k2), "#ffffff"); } } }); }
      const strike = o.pose === undefined ? "strike" : o.pose; if (strike || o.pre) this.after(Math.max(0, ms - 75), () => { if (strike) { if (u.a.mon) this.act(u, 1, 75); else u.a.setPose(strike, 65, o.ex || "angry"); } if (o.pre) o.pre(); });
      await wait(ms + 40); this.clashing = null;
      const res = { q: "auto", d: "none" };
      if (aH) { const e = q.pa === null ? 1e9 : Math.abs(q.pa - at); res.q = e <= PW ? "perfect" : e <= GW ? "good" : "miss"; if (res.q === "perfect") { this.rec.perfect++; snd("perfect"); } else if (res.q === "good") snd("good"); if (tu.side < 0 || this.o.versus) fx.pop(t.a.cx, t.a.y - t.a.head - 12, res.q === "miss" ? "MISS" : res.q, { col: res.q === "perfect" ? "#ffe27a" : res.q === "good" ? "#a8f0ff" : "#a8a0c0", col2: res.q === "perfect" ? "#ff9a3c" : undefined, up: 24, life: 480, vx: 0 }); }
      else if (!o.noAtk) res.q = Math.random() < 0.16 + u.lv * 0.008 ? "perfect" : Math.random() < 0.6 ? "good" : "auto";
      if (dH) { const l = q.pd === null ? 1e9 : at - q.pd; res.d = l <= win && l >= -45 ? "parry" : l <= win + 160 && l > 0 ? "guard" : "none"; }
      else if (this.o.versus && tu.human) { const k = Math.random(); res.d = k < 0.05 ? "parry" : k < 0.22 ? "guard" : "none"; }
      return res;
    }
    /** 소환된 동료는 부른 사람의 손을 빌림 */
    unitOf(u) { return u.owner ? { side: u.owner.side, human: this.human(u.owner) } : { side: u.side, human: this.human(u) }; }

    /** 필살기 연타 → 위력 배율 1.0 ~ 1.5 */
    async mash(u, ms = 1500) {
      const hu = this.human(u); if (!hu) { await wait(ms * 0.55); return 1.12 + Math.random() * 0.2; }
      const goal = RPG.options.assist ? 6 : 11, q = { u, t: u, mash: true, count: 0, onMash: () => { snd("charge", 0.09); fx.shake(1.6); fx.burst(u.a.cx, u.a.cy, { n: 7, v: 4, g: 0, cols: ["#ffffff", RPG.colorOf(u.id)], life: 380, kind: "spark" }); u.a.flash([255, 255, 255], 0.5); } };
      this.clashing = q; const col = RPG.colorOf(u.id);
      fx.add({ life: ms, layer: "over", draw: (c, k) => { const w = Math.min(150, S.W - 60), x = Math.round(S.W / 2 - w / 2), y = Math.round(RPG.battleGround() + 12), f = clamp(q.count / goal, 0, 1); c.fillStyle = "#140c26"; c.fillRect(x - 2, y - 2, w + 4, 12); c.fillStyle = "#3a2e5c"; c.fillRect(x, y, w, 8); c.fillStyle = f >= 1 ? "#ffffff" : col; c.fillRect(x, y, w * f, 8); c.fillStyle = "#ffffff"; c.fillRect(x, y + 9, w * (1 - k), 1); } });
      this.msg(matchMedia("(pointer:coarse)").matches ? "화면을 연타해 힘을 모으세요!" : "Space 연타로 힘을 모으세요!");
      await wait(ms); this.clashing = null; this.msg(""); const f = clamp(q.count / goal, 0, 1); if (f >= 1) { fx.pop(u.a.cx, u.a.y - u.a.head - 10, "MAX POWER", { col: "#ffe27a", col2: "#ff8a3c", up: 16, vx: 0 }); snd("perfect"); }
      return 1 + f * 0.5;
    }

    /** 1타 명중 처리 : 계산 + 숫자 + 반응 */
    hit(u, t, s, r, o = {}) {
      const { dmg, crit } = R.damage(u, t, s, { q: r.q, d: r.d, mul: o.mul, ult: o.ult }), res = R.applyDamage(u.owner ? null : u, t, dmg, s, { q: r.q, d: r.d, first: !o.i }), T = t.a, x = T.cx + (o.dx || 0), y = T.cy + (o.dy || 0), dir = u.a.face, last = o.last !== false;
      const mine = (u.owner || u).side < 0; if (mine) { this.rec.dealt += dmg; this.rec.max = Math.max(this.rec.max, dmg); }
      if (r.d === "parry" && !o.ult) {
        snd("parry"); RPG.hitstop(85); fx.flash("#bfe8ff", 0.35); fx.ring(x + dir * -9, y, 30, "#ffffff", 300, 4); fx.ring(x + dir * -9, y, 20, "#5cc8ff", 380, 3); fx.burst(x - dir * 9, y, { n: 16, v: 5, g: 0.04, cols: ["#ffffff", "#a8f0ff", "#5cc8ff"], kind: "spark", life: 380 }); T.setPose("parry", 40, "angry"); this.after(260, () => t.hp > 0 && T.poseName === "parry" && T.setPose("idle", 160, "")); fx.pop(x, T.y - T.head - 8, "PARRY!", { col: "#ffffff", col2: "#5cc8ff", sc: 1, up: 18, big: true, vx: 0 }); if (this.human(t)) { this.rec.parry++; this.parried = (this.parried || 0) + 1; } if (res.broke) this.showBreak(u);
      } else {
        this.unparried = true; const hv = crit || o.ult || s.pow >= 1.4;
        snd(r.d === "guard" ? "guard" : crit ? "crit" : hv ? "heavy" : "hit"); RPG.hitstop(o.ult ? 160 : crit ? 110 : hv ? 80 : 48); fx.shake(o.ult ? 13 : crit ? 7 : hv ? 5 : 2.6); T.flash([255, 255, 255], 1); T.hurt = 300; T.jit = 180;
        if (r.d === "guard") { T.setPose("guard", 40); fx.pop(x, T.y - T.head - 8, "GUARD", { col: "#a8c8f0", up: 14, vx: 0 }); } else if (T.poseName !== "ko") T.setPose("hurt", 45);
        const kb = (r.d === "guard" ? 4 : hv ? 11 : 6) * dir, f = T.ox; RPG.tween(120, (k) => (T.ox = lerp(f, f + kb, k)), ease.out);
        fx.burst(x, y, { n: hv ? 22 : 11, v: hv ? 5.4 : 3.6, cols: o.cols || (s.type === "mag" ? ["#ffffff", "#c8b0ff", "#8a5cff"] : ["#ffffff", "#ffe27a", "#ff7a3c"]), kind: "spark", life: 420 }); fx.burst(x, y, { n: hv ? 12 : 6, v: 3, cols: o.cols || ["#ffffff", "#ffd070"], life: 460, floor: T.y }); fx.ring(x, y, hv ? 34 : 20, "#ffffff", 240, 3);
        const n = String(dmg); fx.pop(x + ((o.i || 0) % 3) * 15 * (o.i % 2 ? 1 : -1), y - 8, n, { col: crit ? "#ffe45c" : "#ffffff", col2: crit ? "#ff5a3c" : "#ffd8c0", sc: o.ult ? 3 : crit || hv ? 2 : 1, big: true, up: 24 + (o.i || 0) * 3, life: 950 }); if (crit) { if (!o.i) fx.pop(x, y - 36, "CRITICAL", { col: "#ff8a4c", col2: "#ff3c5c", up: 22, vx: 0, life: 700 }); fx.flash("#fff4d0", 0.3); }
        if (res.absorbed) fx.ring(x, y, 26, "#8ae4ff", 320, 2);
        this.shakeHud(t); if (last || res.ko) this.after(320, () => { if (t.hp > 0 && (T.poseName === "hurt" || T.poseName === "guard")) { T.setPose("idle", 180, ""); if (Math.abs(T.ox) > 1) this.move(T, 0, 220); } });
        if (last && t.hp > 0 && s.st) { const k = R.applyStatus(t, s.st); if (k) this.after(240, () => { fx.pop(x, T.y - T.head, "", {}); this.tag(t, k); }); }
        if (res.plot) this.after(200, () => { snd("ult"); fx.flash("#fff0a0", 0.9); fx.ring(T.cx, T.cy, 60, "#ffd34d", 700, 5); this.big("주인공 보정!", "gold", 1100); });
        if (res.broke) this.showBreak(t);
      }
      this.sync(); return res;
    }
    showBreak(t) { const T = t.a; this.rec.brk++; this.after(120, () => { snd("breakG"); fx.shake(9); fx.flash("#ffd34d", 0.55); fx.ring(T.cx, T.cy, 52, "#ffd34d", 520, 5); fx.burst(T.cx, T.cy, { n: 26, v: 6, cols: ["#ffffff", "#ffe27a", "#ff9a3c"], floor: T.y }); fx.pop(T.cx, T.cy - 26, "BREAK!!", { col: "#fff6c0", col2: "#ff9a2c", sc: 2, big: true, up: 26, vx: 0, life: 1200 }); this.sync(); }); }
    /** 상태 이름표 (한글은 DOM으로) */
    tag(u, k, txt) { const s = STATUS[k]; snd(s && s.good ? "buff" : "debuff"); const n = UI.mount(`<span class="bt-tag" style="--c:${s ? s.color : "#fff"}">${txt || s.name}</span>`, this.ui); n.style.left = S.toCss(u.a.x) + "px"; n.style.top = S.toCss(u.a.y - u.a.head - 14) + "px"; setTimeout(() => n.remove(), 1100); this.sync(); }
    healPop(u, v) { if (v <= 0) return; snd("heal"); const a = u.a; fx.pop(a.cx, a.cy - 6, "+" + v, { col: "#b8ffc8", col2: "#4ce08a", sc: 1, up: 26, big: true }); fx.burst(a.cx, a.y - 4, { n: 20, v: 1.6, w: 26, h: 8, g: -0.09, dir: -1.57, spread: 0.7, cols: ["#ffffff", "#a8ffc0", "#4ce08a"], life: 900 }); a.flash([140, 255, 180], 0.6); this.sync(); }

    /* ---------- 필살기 컷인 ---------- */
    async cutin(u, s) {
      const d = u.side < 0 ? 1 : -1, col = RPG.colorOf(u.id), W = () => S.W, y = Math.round(S.H * 0.24), h = Math.min(96, Math.round(S.H * 0.42)), im = RPG.portrait(u.id, u.final ? "shout" : "angry", 128), life = 1750;
      snd("ult"); fx.dimTo = 0.72; fx.barsTo = 1; fx.camera(1.35, u.a.cx, u.a.cy); fx.flash(col, 0.7); u.a.aura = col; if (!u.a.mon) u.a.setPose("cast", 160, "shout"); await wait(260);
      fx.add({ life, layer: "over", draw: (c, k, t) => { const o = k < 0.1 ? ease.outExpo(k / 0.1) : k > 0.9 ? 1 - ease.in((k - 0.9) / 0.1) : 1, hh = Math.round(h * o), yy = Math.round(y + (h - hh) / 2); if (hh < 2) return; const w = W(); c.save(); c.beginPath(); c.moveTo(0, yy + 10 * d); c.lineTo(w, yy - 10 * d); c.lineTo(w, yy + hh - 10 * d); c.lineTo(0, yy + hh + 10 * d); c.closePath(); c.clip(); c.fillStyle = "#140a2c"; c.fillRect(0, yy - 12, w, hh + 24); c.globalAlpha = 0.55; c.fillStyle = col; c.fillRect(0, yy - 12, w, hh + 24); c.globalAlpha = 1; for (let i = 0; i < 34; i++) { const ly = yy - 10 + ((i * 37) % (hh + 20)), sp = 0.5 + (i % 5) * 0.22, L = 30 + (i % 7) * 14, x = ((i * 91 - t * sp * d) % (w + L * 2) + w + L * 2) % (w + L * 2) - L; c.fillStyle = i % 3 ? "rgba(255,255,255,.35)" : "#ffffff"; c.fillRect(x, ly, L, i % 4 ? 1 : 2); } const sc = Math.max(1, Math.round((h * 1.5) / 128 * 2) / 2), pw = 128 * sc, slide = (k < 0.16 ? (1 - ease.outExpo(k / 0.16)) * -w * 0.7 : k > 0.88 ? ease.in((k - 0.88) / 0.12) * w * 0.8 : (k - 0.16) * 12) * d; c.translate(Math.round((d > 0 ? w * 0.25 : w * 0.75) + slide), Math.round(yy + hh / 2)); c.scale(d, 1); c.drawImage(im, Math.round(-pw / 2), Math.round(-pw * 0.47), pw, pw); c.restore(); const ed = (yo) => { for (let i = 0; i < w; i += 2) { c.fillStyle = "#ffffff"; c.fillRect(i, Math.round(yo + (0.5 - i / w) * 20 * d) - 1, 2, 2); } }; ed(yy); ed(yy + hh); } });
      const n = UI.mount(`<div class="cutin ${d > 0 ? "r" : "l"}" style="--c:${col}"><small>${s.line || ""}</small><strong>${s.name}</strong></div>`, this.ui); n.style.top = S.toCss(y) + "px"; n.style.height = S.toCss(h) + "px";
      await wait(life - 60); n.remove(); fx.camera(1); fx.flash("#ffffff", 0.6);
    }

    /* =========================================================
     * 진행
     * ========================================================= */
    async run() {
      this.buildUI(); RPG.scene = this; RPG.audio.music(this.o.music || "battle");
      const { L, R: E } = this; L.a.ox = -90; E.a.ox = 90; L.a.walk = 1; if (E.a.mon) this.after(0, () => {}); else E.a.walk = 1;
      await Promise.all([this.move(L.a, 0, 640, ease.out), this.move(E.a, 0, 640, ease.out)]); L.a.walk = E.a.walk = 0; L.a.poseName = E.a.poseName = ""; L.a.setPose("idle", 120); E.a.setPose("idle", 120);
      if (this.o.intro && this.o.intro.length) await UI.dialog(this.o.intro, { right: E.id });
      if (this.o.openLine) { this.msg(this.o.openLine, 1900); await wait(900); }
      if (this.o.tutorial) await this.tutorial();
      snd("ok"); await this.big("FIGHT!", "red", 700); if (Math.random() < 0.5) L.av = 12;
      while (!this.over) {
        const u = R.nextTurn(this.units); this.order(u); await this.turn(u); if (this.dead) return null; if (this.checkEnd()) break;
      }
      return this.finish();
    }
    checkEnd() { if (this.fled) { this.over = true; return true; } if (this.L.hp <= 0 || this.R.hp <= 0) { this.over = true; return true; } return false; }

    async turn(u) {
      const t = this.foe(u), a = u.a; this.rec.turns++; if (u.turns > 0) u.sp = Math.min(R.MAX_SP, u.sp + 1);
      const { ev, skip } = R.startTurn(u);
      for (const e of ev) { if (e.type === "heal") this.healPop(u, e.value); else { snd("fire"); a.flash(e.type === "burn" ? [255, 110, 50] : [170, 80, 255], 0.9); fx.pop(a.cx, a.cy, e.value, { col: e.type === "burn" ? "#ffb05c" : "#d09cff", up: 20 }); fx.burst(a.cx, a.cy, { n: 14, v: 2, g: -0.05, cols: e.type === "burn" ? ["#ffe27a", "#ff8a3c", "#c83c2c"] : ["#e0b0ff", "#a04cff", "#5c1cb0"] }); } this.sync(); await wait(300); }
      if (u.final && !u.enraged && u.hp / u.maxHp <= 0.5) await this.enrage(u);
      if (skip) { a.setPose("hurt", 100, "hurt"); this.msg(skip === "broken" ? `${u.name}, 자세가 무너져 움직일 수 없다!` : `${u.name}, 기절해서 움직일 수 없다!`, 1100); for (let i = 0; i < 3; i++) fx.add({ life: 900, layer: "top", draw: (c, k, tt) => { const q = tt / 160 + i * 2.1; draw.disc(c, a.cx + Math.cos(q) * 13, a.y - a.head - 3 + Math.sin(q) * 3, 2, "#ffe27a"); } }); await wait(1000); a.setPose("idle", 160, ""); this.sync(); return; }
      this.sync();
      let c;
      if (this.human(u)) { fx.camera(1.0); c = await this.command(u); if (this.dead) return; } else { await wait(330); c = R.chooseAI(u, t); }
      await this.perform(u, t, c); if (this.dead) return; this.sync(); await wait(this.human(u) ? 180 : 260);
    }

    async perform(u, t, c) {
      const s = c.skill; this.parried = 0; this.unparried = false;
      if (c.kind === "flee") { u.a.face *= -1; u.a.walk = 1; this.msg("재빨리 도망쳤다!", 1200); snd("throw"); await this.move(u.a, u.side * 150, 620, ease.in); this.fled = true; return; }
      if (c.kind === "guard") { u.guarding = true; u.sp = Math.min(R.MAX_SP, u.sp + 1); R.addGauge(u, 8); u.a.setPose("guard", 90); snd("guard"); fx.ring(u.a.cx, u.a.cy, 28, "#5cc8ff", 420, 3); this.tag(u, "defUp", "방어 태세"); await wait(620); u.a.setPose("idle", 160); return; }
      if (c.kind === "item") { const I = ITEMS[c.id]; this.items[c.id]--; this.msg(`${u.name}, ${I.name} 사용!`, 1100); u.a.setPose("drink", 120, "happy"); snd("pop"); await wait(380); const h = R.applySelf(u, I.use); if (h) this.healPop(u, h); else { snd("buff"); fx.ring(u.a.cx, u.a.cy, 30, "#ffd34d", 450, 3); u.a.flash([255, 230, 140], 0.7); } this.sync(); await wait(620); u.a.setPose("idle", 160, ""); return; }
      if (c.kind === "ult") { u.gauge = 0; if (u.side < 0) this.rec.ult++; this.sync(); await this.cutin(u, s); await RPG.skillFx[s.fx](this, u, t, s); u.a.aura = null; fx.dimTo = 0; fx.barsTo = 0; fx.lines = 0; fx.camera(1); await this.back(u); this.settle(t); return; }
      if (c.kind === "skill" && !c.free) u.sp -= s.sp;
      if (s.basic) u.sp = Math.min(R.MAX_SP, u.sp + 1);
      this.sync(); if (!s.basic) { this.msg(s.name, 1500); fx.barsTo = 1; }
      R.addGauge(u, s.basic ? 8 : 11);
      const f = RPG.skillFx[s.fx || "basic"] || RPG.skillFx.basic; await f(this, u, t, s); if (this.dead) return;
      if (s.self) { const h = R.applySelf(u, s.self); if (h) this.healPop(u, h); for (const k of ["atkUp", "defUp", "spdUp", "regen"]) if (s.self[k]) { this.tag(u, k); await wait(180); } this.sync(); }
      fx.barsTo = 0; fx.dimTo = 0; fx.camera(1); await this.back(u); this.settle(t);
      // 전부 패링했다면 반격
      if (this.parried && !this.unparried && u.hp > 0 && t.hp > 0 && this.human(t)) await this.counter(t, u);
      // 지속 패시브
      if (u.hp > 0 && t.hp > 0 && (s.type === "phys" || s.type === "mag") && !s.basicOnly) { if (u.passive === "robot") await RPG.skillFx.robotShot(this, u, t); else if (u.passive === "multiverse" && Math.random() < R.CLONE_P) await RPG.skillFx.cloneStrike(this, u, t); }
      this.settle(t);
    }
    settle(t) { const T = t.a; if (t.hp > 0) { if (T.poseName !== "idle") T.setPose("idle", 180, ""); if (Math.abs(T.ox) > 1) this.move(T, 0, 200); } else if (!T.down) { T.down = true; this.knockout(t); } }
    async counter(u, t) { this.rec.counter++; fx.pop(u.a.cx, u.a.y - u.a.head - 10, "COUNTER!", { col: "#ffffff", col2: "#ffd34d", sc: 1, up: 20, big: true, vx: 0 }); snd("slash"); fx.camera(1.25, (u.a.cx + t.a.cx) / 2, u.a.cy); await this.dash(u, t, 26, 120); fx.cut(t.a.cx, t.a.cy, { a: -0.5 * u.a.face, len: 60, w: 6, col2: RPG.colorOf(u.id) }); this.hit(u, t, { type: "phys", pow: 0.85, brk: 1.3 }, { q: "perfect", d: "none" }); await wait(300); fx.camera(1); await this.back(u); this.settle(t); }
    knockout(t) { const T = t.a, dir = -T.face; snd("boom"); RPG.clock.scale = 0.35; setTimeout(() => (RPG.clock.scale = 1), 620); fx.flash("#ffffff", 0.9); fx.shake(12); fx.burst(T.cx, T.cy, { n: 40, v: 7, cols: ["#ffffff", "#ffe27a", "#ff7a3c"], kind: "spark", life: 700 }); T.setPose("ko", 340, "ko"); RPG.tween(420, (k) => (T.ko = k)); const f = T.ox; RPG.tween(460, (k) => { T.ox = f + dir * 26 * k; T.z = Math.sin(k * Math.PI) * 20; }, ease.linear); }
    async enrage(u) { u.enraged = true; const a = u.a; RPG.audio.stop(); fx.dimTo = 0.6; this.msg("거위 대왕이 별의 힘을 해방한다!", 2200); snd("charge", 1.4); fx.camera(1.35, a.cx, a.cy - 10); for (let i = 0; i < 5; i++) { fx.gather(a.cx, a.cy, { n: 16, r: 80, cols: ["#ffffff", "#ffe27a", "#ffd34d"] }); fx.shake(3 + i); await wait(260); } a.enrage = true; a.ex = "shout"; snd("honk", 0.7); snd("boom"); fx.flash("#ffd34d", 1); fx.ring(a.cx, a.cy, 130, "#ffe27a", 900, 7); fx.ring(a.cx, a.cy, 80, "#ffffff", 700, 5); fx.shake(16); a.aura = "#ffb02c"; for (const k of ["burn", "poison", "slow", "defDown"]) delete u.status[k]; u.gauge = Math.max(u.gauge, 60); RPG.audio.music("final"); await wait(1000); a.ex = ""; fx.dimTo = 0; fx.camera(1); this.sync(); }

    /* ---------- 명령 선택 ---------- */
    idlePanel() { this.panel.innerHTML = `<div class="bt-hint win-frame">${matchMedia("(pointer:coarse)").matches ? "고리가 겹치는 순간 <b>화면을 탭</b>" : "고리가 겹치는 순간 <b>Space</b>"} : 공격은 강해지고, 방어는 패링이 됩니다</div>`; }
    command(u) {
      return new Promise((res) => {
        const p = this.panel, t = this.foe(u), two = this.o.versus && this.o.ctrl[0] === "human" && this.o.ctrl[1] === "human"; let off = () => {};
        const pickCmd = (c) => { off(); this.idlePanel(); this.fit(); res(c); };
        const foot = (h) => `<p class="bt-desc">${h}</p>`;
        const main = (start = 0) => {
          off(); const nIt = Object.values(this.items).reduce((a, b) => a + b, 0);
          const B = [["attack", "sword", "공격", "기본 공격. 기력 +1", 0], ["skill", "skill", "스킬", "기력을 써서 기술을 사용", 0], ["ult", "ult", "필살기", u.gauge >= 100 ? u.ult.name : `게이지 ${Math.floor(u.gauge)}%. 때리고, 맞고, 패링하면 차오름`, u.gauge < 100], ["guard", "guard", "방어", "다음 내 턴까지 받는 피해 -45%, 기력 +1", 0]];
          if (!this.o.versus) { B.push(["item", "bag", "아이템", nIt ? "가방을 연다" : "가방이 비어 있음", !nIt]); if (this.assists.length) B.push(["ally", "ally", "동료", this.assistLeft > 0 ? `동료를 불러 협공 (남은 횟수 ${this.assistLeft}, 턴 소모 없음)` : "이번 전투의 협공을 모두 사용함", this.assistLeft <= 0 || this.assisted]); if (this.o.canFlee) B.push(["flee", "run", "도망", "전투에서 벗어난다", 0]); }
          p.innerHTML = `<div class="bt-cmd win-frame" style="--c:${RPG.colorOf(u.id)}"><div class="bt-who">${two ? (u.side < 0 ? "1P " : "2P ") : ""}${u.name}의 턴</div><div class="bt-btns main">${B.map(([k, ic, n, d, dis]) => `<button data-k="${k}" data-d="${d}" class="${k === "ult" && !dis ? "glow" : ""}" ${dis ? "disabled" : ""}>${UI.icon(ic)}<span>${n}</span></button>`).join("")}</div>${foot(B[0][3])}</div>`;
          bind({ start, onFocus: (b) => (p.querySelector(".bt-desc").textContent = b.dataset.d || "") }, (k, i) => { snd("ok"); if (k === "attack") pickCmd({ kind: "attack", skill: R.BASIC }); if (k === "guard") pickCmd({ kind: "guard" }); if (k === "ult") pickCmd({ kind: "ult", skill: u.ult }); if (k === "flee") pickCmd({ kind: "flee" }); if (k === "skill") skills(i); if (k === "item") items(i); if (k === "ally") allies(i); });
        };
        const bind = (o, fn) => { this.fit(); const box = p.querySelector(".bt-btns"); box.querySelectorAll("button").forEach((b, i) => { b.onclick = () => fn(b.dataset.k, i); }); off = UI.menu(box, { noScroll: true, ...o }); };
        const sub = (rows, back, fn, title) => { off(); p.innerHTML = `<div class="bt-cmd win-frame" style="--c:${RPG.colorOf(u.id)}"><div class="bt-who"><button class="bt-back">뒤로</button>${title}</div><div class="bt-btns sub">${rows}</div>${foot("")}</div>`; p.querySelector(".bt-back").onclick = () => { snd("back"); main(back); }; bind({ onBack: () => main(back), onFocus: (b) => (p.querySelector(".bt-desc").textContent = b.dataset.d || "") }, fn); };
        const skills = (bk) => sub(u.skills.map((s) => `<button data-k="${s.id}" data-d="${s.desc}" ${s.sp > u.sp ? "disabled" : ""}><span>${s.name}</span><small class="cost">${"<i></i>".repeat(s.sp)}</small></button>`).join(""), bk, (k) => { snd("ok"); pickCmd({ kind: "skill", skill: u.skills.find((s) => s.id === k) }); }, "스킬 선택");
        const items = (bk) => sub(Object.keys(ITEMS).filter((k) => this.items[k] > 0).map((k) => `<button data-k="${k}" data-d="${ITEMS[k].desc}">${UI.icon(UI.ITEM_ICON[k])}<span>${ITEMS[k].name}</span><small>x${this.items[k]}</small></button>`).join(""), bk, (k) => { snd("ok"); pickCmd({ kind: "item", id: k }); }, "아이템 선택");
        const allies = (bk) => sub(this.assists.map((id) => `<button data-k="${id}" data-d="${bestSkill(id).name} : ${bestSkill(id).desc}">${UI.face(id)}<span>${RPG.nameOf(id)}</span></button>`).join(""), bk, async (k) => { snd("ok"); off(); this.idlePanel(); this.assistLeft--; this.assists = this.assists.filter((x) => x !== k); this.assisted = true; await this.assist(u, t, k); if (this.dead) return; if (t.hp <= 0) { this.assisted = false; res({ kind: "none", skill: { basicOnly: 1 } }); return; } main(0); }, "누구를 부를까?");
        this.assisted = false; u.a.setPose("ready", 160); main(0); const r0 = res; res = (c) => { u.a.setPose("idle", 120); this.assisted = false; r0(c); };
      }).then(async (c) => { if (c.kind === "none") return { kind: "skill", free: true, skill: { name: "", fx: "noop", type: "none" } }; return c; });
    }
    /** 동료 협공 : 화면 밖에서 뛰어들어 대표 기술을 쓰고 퇴장 */
    async assist(u, t, id) {
      const s = bestSkill(id), k = R.makeUnit(id, u.lv, { side: u.side }), a = new Actor(id, u.side, { ox: u.side * 130, lane: -5 }); k.a = a; k.owner = u; this.extra.push(a);
      this.msg(`${RPG.nameOf(id)}, 협공! ${s.name}`, 1600); snd("throw"); fx.barsTo = 1; a.setPose("jump", 50); await this.move(a, u.side * -14, 330, ease.out, 46); a.setPose("ready", 90, "angry"); fx.ring(a.cx, a.y, 26, RPG.colorOf(id), 340, 3, 0.4); u.a.alpha = 0.6; await wait(120);
      await RPG.skillFx[s.fx](this, k, t, { ...s, pow: s.pow * 0.8 }); fx.barsTo = 0; fx.dimTo = 0; fx.camera(1); a.setPose("victory", 90, "happy"); this.settle(t); await wait(260); a.setPose("jump", 60); await this.move(a, u.side * 150, 340, ease.in, 50); this.extra = this.extra.filter((x) => x !== a); u.a.alpha = 1; this.sync();
    }
    async tutorial() {
      const tap = matchMedia("(pointer:coarse)").matches;
      await UI.dialog([["n", `전투는 번갈아 행동합니다. 공격할 때 노란 고리가 작은 원과 겹치는 순간 ${tap ? "화면을 탭" : "Space를 누르"}${tap ? "하면" : "면"} 위력이 올라갑니다.`], ["n", "상대가 공격할 때는 파란 고리가 나타납니다. 겹치는 순간 누르면 패링! 피해가 0이 되고, 모든 타격을 패링하면 반격까지 합니다."], ["n", "노란 브레이크 막대를 가득 채우면 상대가 한 턴 동안 무너집니다. 자, 시작해 볼까요?"]]);
    }

    /* ---------- 마무리 ---------- */
    async finish() {
      if (this.fled) return { win: false, fled: true, rec: this.rec };
      const win = this.L.hp > 0, w = win ? this.L : this.R, l = win ? this.R : this.L; if (!l.a.down) { l.a.down = true; this.knockout(l); }
      fx.dimTo = 0; fx.barsTo = 1; this.panel.innerHTML = ""; this.msg(""); await wait(900); RPG.clock.scale = 1; RPG.audio.music(win || this.o.versus ? "win" : "lose"); w.a.setPose("victory", 160, "happy"); fx.camera(1.3, w.a.cx, w.a.cy);
      if (w.hero) { const say = RPG.data.HEROES[w.id].say; this.msg(`${w.name} : “${say.win}”`, 2400); } await this.big(this.o.versus ? `${w.name} 승리!` : win ? "VICTORY" : "DEFEAT", win || this.o.versus ? "gold" : "red", 1700); fx.camera(1); fx.barsTo = 0;
      return { win, fled: false, rec: this.rec };
    }
  }
  const bestSkill = (id) => RPG.data.HEROES[id].skills.filter((s) => s.pow).sort((a, b) => b.pow * b.hits - a.pow * a.hits)[0];
  RPG.bestSkill = bestSkill; RPG.Battle = Battle;
})();
