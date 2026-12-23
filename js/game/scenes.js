/* =========================================================
 * 새마을 RPG 원정 - 게임 진행과 장면
 * 진행 상태(RPG.game) / 타이틀 / 프롤로그 / 캐릭터 선택 / 전투와 보상 /
 * 상점 / 상태창 / 자유 대전 / 엔딩.  지도 장면은 map.js
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { clamp, lerp, ease, rand } = RPG.util;
  const { Grid, draw } = RPG.px;
  const D = RPG.data, R = RPG.rules, UI = RPG.ui, S = RPG.screen, fx = RPG.fx;
  const { HEROES, MOBS, ITEMS, RELICS, REGIONS, NODES, STORY } = D;
  const snd = (n, a) => RPG.audio.sfx(n, a);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const STATS = window.STATS;
  const Sc = (RPG.scenes = {});

  /* =========================================================
   * 진행 상태
   * ========================================================= */
  const GOAL = 7;
  const G = (RPG.game = {
    S: null, GOAL,
    fresh(hero) {
      const home = HEROES[hero].region;
      return { v: 1, hero, home, lv: 3, exp: 0, gold: 80, train: {}, bag: { tteok: 2, walnut: 1 }, relics: [home], allies: [], node: home, done: {}, stats: { win: 0, lose: 0, perfect: 0, parry: 0, max: 0, steps: 0, time: 0 }, gate: false, tut: false, clear: 0 };
    },
    save() { if (this.S) RPG.save.store(this.S); },
    load() { const s = RPG.save.load(); return s && s.v === 1 && HEROES[s.hero] && NODES[s.node] ? s : null; },
    /** 원정으로 모은 증표 수 (자기 고향 증표는 제외) */
    badges() { return this.S.relics.length - 1; },
    owner() { const o = {}; this.S.relics.forEach((r) => (o[r] = RPG.colorOf(this.S.hero))); if (this.S.clear) o.daejeon = RPG.colorOf(this.S.hero); return o; },
    /** 상대 레벨 : 모은 증표가 늘수록 함께 강해짐 (어느 지역부터 가도 됨) */
    levelOf(node) {
      const N = NODES[node], b = this.badges(), avg = window.getAverageStat(window.getCharacterById(this.S.hero)), up = avg >= 95 ? 2 : avg >= 78 ? 1 : 0; // 강한 용사로 시작하면 상대도 더 단련되어 있음
      if (N.kind === "final") return MOBS.goose.lv + up + (this.S.clear ? 4 : 0);
      if (N.kind === "city") return Math.round(3 + b * 1.9 + up * Math.min(1, b / 2) + ((HEROES[REGIONS[N.region].hero].lv - 3) / 14) * 4.4);
      return Math.round(2 + b * 1.8 + up * Math.min(1, b / 2) + ((MOBS[N.mob].lv - 2) / 10) * 2.6);
    },
    /** 이 노드에 아직 싸울 상대가 남아 있는가 */
    enemyAt(node) {
      const N = NODES[node];
      if (N.kind === "city") return this.S.relics.includes(N.region) ? null : REGIONS[N.region].hero;
      if (N.kind === "final") return "goose";
      if (N.kind === "mob") { const d = this.S.done[node]; return d === undefined || this.badges() - d >= 2 ? N.mob : null; }
      return null;
    },
    unit() { const s = this.S; return R.makeUnit(s.hero, s.lv, { train: s.train, relics: new Set(s.relics), side: -1 }); },
    /** 전투력 (난이도 표시용) */
    power(u) { return Math.round(((R.atkOf(u, "phys") + R.atkOf(u, "mag")) / 2 + (R.defOf(u, "phys") + R.defOf(u, "mag")) / 2) * R.lvF(u.lv) + u.maxHp * 0.16); },
    danger(node) { const e = this.enemyAt(node); if (!e) return null; const N = NODES[node], k = this.power(R.makeUnit(e, this.levelOf(node), { boss: N.kind === "city" })) / this.power(this.unit()) * (N.kind === "final" ? 0.72 : 1); return k < 1.02 ? ["여유", "#5ce08a"] : k < 1.2 ? ["해볼 만함", "#ffd34d"] : k < 1.38 ? ["강적", "#ff9a3c"] : ["매우 위험", "#ff5a6c"]; },
  });

  /* =========================================================
   * 장면 전환
   * ========================================================= */
  const fade = () => document.querySelector(".fade");
  let moving = false;
  RPG.go = async (name, ...args) => {
    if (moving) return; moving = true; fade().classList.add("on"); await sleep(300);
    if (RPG.battle) { RPG.battle.dead = true; RPG.battle.destroy(); RPG.battle = null; }
    RPG.clearTimers(); RPG.input.reset(); RPG.input.on((a) => { if (a === "mute") { toggleSound(); return true; } return false; });
    fx.reset(); UI.clear(); RPG.scene = null; moving = false;
    const p = Sc[name](...args); await sleep(60); fade().classList.remove("on"); return p;
  };
  function toggleSound() { const m = RPG.audio.toggleMute(); UI.toast(`${UI.icon(m ? "mute" : "sound")} 소리 ${m ? "끔" : "켬"}`, 1000); document.querySelectorAll('[data-sys="mute"] img').forEach((i) => (i.src = UI.iconURL(m ? "mute" : "sound"))); }
  RPG.toggleSound = toggleSound;
  RPG.sysButtons = () => `<div class="sys"><button data-sys="mute" aria-label="소리 켜기/끄기">${UI.icon(RPG.options.mute ? "mute" : "sound")}</button><button data-sys="opt" aria-label="설정">${UI.icon("gear")}</button></div>`;
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-sys]"); if (!b) return; e.stopPropagation(); if (b.dataset.sys === "mute") toggleSound(); else if (b.dataset.sys === "opt") RPG.settings(); });

  RPG.settings = () => UI.modal("설정", (b, close, re) => {
    const o = RPG.options;
    const draw2 = () => {
      b.innerHTML = `<div class="set"><div><b>소리</b><button class="btn-px" data-k="mute">${o.mute ? "꺼짐" : "켜짐"}</button></div><div><b>음량</b><div class="row">${[0.25, 0.5, 0.75, 1].map((v, i) => `<button class="btn-px ${Math.abs(o.volume - v * 0.9) < 0.13 ? "on" : ""}" data-v="${v}">${i + 1}</button>`).join("")}</div></div><div><b>타이밍 보정<small>공격과 패링 판정을 넉넉하게</small></b><button class="btn-px" data-k="assist">${o.assist ? "켜짐" : "꺼짐"}</button></div></div>
      <h3>조작</h3><table class="keys"><tr><th>방향키</th><td>이동, 메뉴 선택</td></tr><tr><th>Space / Enter</th><td>확인, 타이밍 입력, 패링</td></tr><tr><th>Esc</th><td>뒤로</td></tr><tr><th>V</th><td>지도 확대/전국 보기</td></tr><tr><th>B</th><td>가방과 상태</td></tr><tr><th>M</th><td>소리</td></tr></table><p class="muted">터치 화면에서는 탭만으로 모두 조작할 수 있습니다.</p>`;
      b.querySelectorAll("button").forEach((x) => (x.onclick = () => { snd("ok"); if (x.dataset.k === "mute") toggleSound(); if (x.dataset.k === "assist") { o.assist = !o.assist; RPG.saveOptions(); } if (x.dataset.v) { o.volume = x.dataset.v * 0.9; RPG.saveOptions(); RPG.audio.refresh(); } draw2(); re(); }));
    }; draw2();
  }, { cls: "small" });

  /* =========================================================
   * 타이틀
   * ========================================================= */
  const actorOf = (id, o = {}) => { const g = o.sc === 2 ? new Grid(230, 210) : new Grid(124, 104); return { id, g, sc: o.sc || 1, x: 0, y: 0, face: 1, pose: o.pose || "idle", ex: o.ex || "", t: Math.random() * 900, last: -99, walk: false }; };
  function drawActor(c, a, t) {
    if (t - a.last > 40 || t < a.last) {
      a.last = t; const g = a.g.clear(), ox = g.w >> 1, oy = g.h - 12 * a.sc; const P = a.walk ? RPG.walkPose((t + a.t) / 90) : a.mix ? RPG.mixPose(RPG.POSE[a.mix[0]], RPG.POSE[a.pose], ease.out(clamp((t - a.mix[1]) / 130, 0, 1))) : RPG.POSE[a.pose];
      RPG.sprite.drawHuman(g, RPG.designs[a.id], P, ox, oy, a.sc, t + a.t, { ex: a.ex, vx: a.walk ? 0.6 : 0 }); g.bake();
    }
    const w = 14 * a.sc; c.globalAlpha = 0.32; c.fillStyle = "#0a0618"; for (let j = -3; j <= 3; j++) { const q = Math.round(w * Math.sqrt(1 - (j / 3.6) ** 2)); c.fillRect(Math.round(a.x - q), Math.round(a.y + 1 + j), q * 2, 1); } c.globalAlpha = 1;
    c.save(); c.translate(Math.round(a.x), Math.round(a.y - (a.z || 0))); c.scale(a.face, 1); c.drawImage(a.g.cv, -(a.g.w >> 1), -(a.g.h - 12 * a.sc)); c.restore();
  }
  const setPose = (a, p, t) => { if (a.pose !== p) { a.mix = [a.pose, t]; a.pose = p; } };

  Sc.title = async () => {
    S.setMode("pixel"); RPG.audio.music("title"); const has = G.load(), H = RPG.ORDER.map((id) => actorOf(id)), goose = new Grid(170, 150); let t = 0;
    RPG.scene = {
      update(dt) { t += dt; fx.update(dt); },
      draw(c, W, Hh) {
        const gy = Math.round(Hh * 0.88), n = W < 300 ? 4 : 8; RPG.stage.draw(c, "kaist", W, Hh, gy, t);
        // 하늘을 가로지르는 거위 대왕
        const gx = W + 120 - ((t * 0.022) % (W + 300)), gyy = Hh * 0.3 + Math.sin(t / 600) * 8; if (((t * 0.022) / (W + 300) | 0) % 2 === 0) { goose.clear(); RPG.monsters.goose.draw(goose, 85, 140, 0.8, t, { flap: 0.5 + Math.sin(t / 130) * 0.5, act: 0.25 }); goose.bake(); c.save(); c.globalAlpha = 0.95; c.translate(Math.round(gx), Math.round(gyy)); c.scale(-1, 1); c.drawImage(goose.cv, -85, -90); c.restore(); c.globalAlpha = 1; }
        const row = Math.ceil(8 / n); H.forEach((a, i) => { const r = (i / n) | 0, k = i % n; a.x = W / 2 + (k - (n - 1) / 2) * Math.min(40, (W - 30) / n) + (r % 2 ? 8 : 0); a.y = gy + 6 - (row - 1 - r) * 22; a.face = a.x < W / 2 ? 1 : -1; a.z = Math.max(0, Math.sin(t / 260 - i * 0.55)) > 0.96 ? 3 : 0; });
        H.slice().sort((a, b) => a.y - b.y).forEach((a) => drawActor(c, a, t)); fx.drawLayer(c, "front");
      },
    };
    const u = UI.mount(`<div class="title">${RPG.sysButtons()}<div class="logo"><p>KAIST</p><h1>새마을 RPG</h1><h2>대한민국 전국 원정</h2></div><nav class="title-menu">${has ? `<button class="btn-px big gold" data-k="cont">${UI.face(has.hero)}이어하기<small>${RPG.nameOf(has.hero)} Lv.${has.lv}, 증표 ${has.relics.length - 1}/${GOAL}</small></button>` : ""}<button class="btn-px big ${has ? "" : "gold"}" data-k="new">새 원정 떠나기</button><button class="btn-px big" data-k="vs">자유 대전</button><a class="btn-px ghost" href="index.html">사이트로 돌아가기</a></nav><p class="press">방향키와 Space, 또는 터치로 조작</p></div>`);
    u.querySelectorAll("[data-k]").forEach((b) => (b.onclick = async () => { snd("ok"); const k = b.dataset.k; if (k === "cont") { G.S = has; RPG.go("map", {}); } if (k === "vs") RPG.go("versus"); if (k === "new") { if (has && !(await UI.confirm("새 원정", "진행 중인 원정이 있습니다. 새로 시작하면 지금 기록을 덮어씁니다.", "새로 시작", "취소"))) return; RPG.go("prologue"); } }));
    UI.menu(u, { focus: false });
  };

  /* =========================================================
   * 프롤로그 : 별을 삼킨 거위
   * ========================================================= */
  Sc.prologue = async () => {
    S.setMode("pixel"); RPG.audio.music("select"); let t = 0, star = null, size = 0.42, crown = false, dark = 0, rage = 0; const g = new Grid(170, 150), px = () => Math.round(S.W * 0.5), gy = () => Math.round(S.H * 0.66);
    RPG.scene = { update(dt) { t += dt; fx.update(dt); }, draw(c, W, H) {
      const z = fx.shakeA, sx = z ? rand(-z, z) : 0; c.save(); c.translate(Math.round(sx), 0); RPG.stage.draw(c, "kaist", W, H, gy(), t);
      if (dark) { c.globalAlpha = dark; c.fillStyle = "#1a0428"; c.fillRect(-10, 0, W + 20, H); c.globalAlpha = 1; for (let i = 0; i < 5; i++) draw.ring(c, px(), gy() + 6, 60 + i * 26 + Math.sin(t / 300 + i) * 4, 2, i % 2 ? "#a04cff" : "#ff5cb8", 0.34); }
      fx.drawLayer(c, "back"); g.clear(); RPG.monsters.goose.draw(g, 85, 145, size, t, { ex: crown ? "angry" : "", act: rage, enrage: false }); if (!crown) { /* 왕관이 생기기 전 : 머리 위 왕관을 지움 */ const k = 145 - 71 * size; for (let y = 0; y < k; y++) for (let x = 0; x < 170; x++) g.d[y * 170 + x] = 0; } g.bake(); c.save(); c.translate(px(), gy() + 8); c.scale(-1, 1); c.drawImage(g.cv, -85, -145); c.restore();
      if (star) { draw.glow(c, star[0], star[1], 26, "#ffe27a", 1); draw.disc(c, star[0], star[1], 4, "#ffffff"); fx.parts.push({ x: star[0], y: star[1], vx: rand(-0.4, 0.4), vy: rand(-0.4, 0.4), g: 0, drag: 0.97, life: 700, t: 0, size: 4, cols: ["#ffffff", "#ffe27a", "#ff9a3c", "#a04cff"], kind: "sq", layer: "back" }); }
      fx.drawLayer(c, "front"); c.restore(); fx.drawScreen(c, W, H);
    } };
    let stop = false; const acts = { 1: async () => { await RPG.tween(1300, (k) => { star = [lerp(S.W * 0.02, px() - 14, k), lerp(-10, gy() - 26, k * k)]; }, ease.linear); star = null; snd("pop"); snd("boom"); fx.flash("#fff4c0", 1); fx.shake(9); fx.burst(px(), gy() - 24, { n: 40, v: 6, cols: ["#ffffff", "#ffe27a", "#ff9a3c"], kind: "spark" }); }, 2: async () => { snd("honk", 1); await RPG.tween(260, (k) => (rage = k)); crown = true; snd("ult"); await RPG.tween(1300, (k) => { size = lerp(0.42, 1, k); fx.shake(3); }, ease.outBack); snd("honk", 0.7); fx.flash("#a04cff", 0.7); RPG.tween(900, (k) => (dark = k * 0.45)); fx.ring(px(), gy() - 20, 160, "#ffe27a", 900, 6); await RPG.tween(300, (k) => (rage = 1 - k)); } };
    const box = UI.mount(`<div class="pro"><button class="btn-px ghost dlg-skip">건너뛰기</button><p></p><i></i></div>`), p = box.querySelector("p"); let i = -1, full = "", n = 0, tm;
    const next = () => { if (n < full.length) { n = full.length; p.textContent = full; return; } if (++i >= STORY.prologue.length) return end(); full = STORY.prologue[i]; n = 0; p.textContent = ""; if (acts[i]) acts[i](); clearInterval(tm); tm = setInterval(() => { if (n < full.length) { n++; p.textContent = full.slice(0, n); if (n % 2) snd("type"); } }, 38); };
    const end = () => { if (stop) return; stop = true; clearInterval(tm); RPG.go("select"); }; box.onclick = next; box.querySelector(".dlg-skip").onclick = (e) => { e.stopPropagation(); end(); }; RPG.input.on((a) => { if (a === "back") return end(), true; if (/^(ok|ok2|right|p1)$/.test(a)) return next(), true; return false; }); next();
  };

  /* =========================================================
   * 캐릭터 선택
   * ========================================================= */
  /** 원정 난이도 : 모의 원정에서 진 횟수 순서 (rules.js 나 기술 수치를 바꾸면 함께 고칠 것) */
  const DIFFS = [["쉬움", 1, "#5ce08a"], ["보통", 2, "#ffd34d"], ["도전", 3, "#ff7a5c"]], DIFF_OF = { lsc: 0, khj: 0, csh: 0, jhs: 1, jjh: 1, ssh: 2, kjw: 2, oys: 2 };
  const DIFF = (id) => DIFFS[DIFF_OF[id] === undefined ? 1 : DIFF_OF[id]];
  const statBars = (stats, extra = {}) => STATS.map((s) => { const v = stats[s.key], e = extra[s.key] || 0; return `<div class="st" title="${D.STAT_USE[s.key]}">${UI.icon(UI.STAT_ICON[s.key])}<span>${s.label}<small>${D.STAT_USE[s.key]}</small></span><div class="st-bar"><i style="width:${Math.min(100, v)}%;background:${s.color}"></i>${e ? `<i class="ex" style="left:${Math.min(100, v)}%;width:${Math.min(100 - Math.min(100, v), e)}%"></i>` : ""}</div><b>${v + e}</b></div>`; }).join("");
  const TYPE = { phys: ["물리", "#ff9a5c"], mag: ["마법", "#a88cff"], heal: ["회복", "#5ce08a"], buff: ["강화", "#5cc8ff"] };
  const skillList = (id) => { const h = HEROES[id]; return `<div class="sk pas"><b>${h.passive.name}</b><em>패시브</em><p>${h.passive.desc}</p></div>` + h.skills.map((s) => `<div class="sk"><b>${s.name}</b><em style="color:${TYPE[s.type][1]}">${TYPE[s.type][0]}</em><span class="cost">${"<i></i>".repeat(s.sp)}</span><p>${s.desc}</p></div>`).join("") + `<div class="sk ult"><b>${h.ult.name}</b><em>필살기</em><p>“${h.ult.line}”</p></div>`; };

  Sc.select = async (o = {}) => {
    S.setMode("pixel"); RPG.audio.music("select"); let idx = Math.max(0, RPG.ORDER.indexOf(o.hero || "")), t = 0, act = null, tab = "stat"; const cast = {}; const cur = () => RPG.ORDER[idx], A = () => cast[cur()] || (cast[cur()] = actorOf(cur(), { sc: 2 })); let slide = 1;
    const low = () => innerHeight <= 520 && innerWidth > innerHeight, narrow = () => !low() && (innerWidth < 900 || innerHeight > innerWidth);
    RPG.scene = { update(dt) { t += dt; fx.update(dt); slide = Math.min(1, slide + dt / 260); if (!act && t > (this.nx || 2600)) { this.nx = t + 3400; const a = A(); setPose(a, ["ready", "strike", "cast", "victory", "kick"][(t / 100 | 0) % 5], t); a.ex = "angry"; const w = t; act = { end: t + 900, w }; } if (act && t > act.end) { setPose(A(), "idle", t); A().ex = ""; act = null; } },
      draw(c, W, H) {
        const nr = narrow(), h = HEROES[cur()], gy = nr ? Math.round(Math.min(H * 0.42, S.toBuf(innerHeight * 0.4))) : Math.round(H * 0.72), x = nr ? W / 2 : Math.round(W * (low() ? 0.22 : 0.27)); RPG.stage.draw(c, REGIONS[h.region].stage, W, H, gy - 8, t); c.globalAlpha = 0.25; c.fillStyle = "#05030f"; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
        const a = A(); a.x = Math.round(x - (1 - ease.out(slide)) * 90); a.y = gy + 10; c.globalAlpha = 0.9; for (let i = 0; i < 3; i++) draw.ring(c, x, gy + 12, 48 + i * 9 + Math.sin(t / 260 + i) * 2, 2, i === 1 ? "#ffffff" : h.color, 0.3); c.globalAlpha = 1; draw.glow(c, x, gy - 44, 76, h.color, 0.55);
        if (Math.random() < 0.35) fx.parts.push({ x: x + rand(-50, 50), y: gy + 14, vx: 0, vy: rand(-1.6, -0.6), g: 0, drag: 1, life: 1100, t: 0, size: 2, cols: ["#ffffff", h.color, h.color], kind: "sq", layer: "back" });
        fx.drawLayer(c, "back"); c.globalAlpha = ease.out(slide); drawActor(c, a, t); c.globalAlpha = 1; fx.drawLayer(c, "front"); fx.drawScreen(c, W, H);
      } };
    const u = UI.mount(`<div class="sel">${RPG.sysButtons()}<button class="btn-px ghost sel-back">뒤로</button><h1>원정을 떠날 용사는?</h1><section class="sel-info win-frame"></section><div class="sel-foot"><div class="sel-strip">${RPG.ORDER.map((id, i) => `<button data-i="${i}" style="--c:${RPG.colorOf(id)}" aria-label="${RPG.nameOf(id)}">${UI.face(id)}</button>`).join("")}</div><button class="btn-px big gold sel-go">이 용사로 출발</button></div></div>`), info = u.querySelector(".sel-info");
    const show = () => {
      const id = cur(), ch = window.getCharacterById(id), h = HEROES[id], df = DIFF(id); u.style.setProperty("--c", h.color);
      info.innerHTML = `<header><h2>${ch.name}</h2><span class="tag" style="--c:${h.color}">${h.role}</span></header><p class="sel-title">${ch.title}</p><p class="sel-meta">${UI.icon("flag", "s")} ${REGIONS[h.region].name} 출신 <span class="diff" style="color:${df[2]}">난이도 ${df[0]} ${UI.icon("skull", "s").repeat(df[1])}</span></p><div class="tabs"><button data-t="stat" class="${tab === "stat" ? "on" : ""}">능력치</button><button data-t="skill" class="${tab === "skill" ? "on" : ""}">기술</button></div><div class="sel-body">${tab === "stat" ? statBars(ch.stats) : skillList(id)}</div>`;
      info.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => { snd("cursor"); tab = b.dataset.t; show(); })); u.querySelectorAll(".sel-strip button").forEach((b, i) => b.classList.toggle("on", i === idx));
    };
    const set = (i) => { i = (i + 8) % 8; if (i === idx) return; idx = i; slide = 0; act = null; const a = A(); a.pose = "idle"; a.mix = null; a.ex = ""; snd("cursor"); show(); };
    u.querySelectorAll(".sel-strip button").forEach((b) => (b.onclick = () => set(+b.dataset.i)));
    let busy = false; const go = async () => { if (busy) return; busy = true; const id = cur(); snd("ult"); const a = A(); act = { end: 1e12 }; setPose(a, "victory", t); a.ex = "shout"; fx.flash(HEROES[id].color, 0.7); fx.burst(a.x, a.y - 50, { n: 50, v: 6, g: 0, cols: ["#ffffff", HEROES[id].color], kind: "spark", life: 800 }); await UI.dialog([[id, HEROES[id].say.go]]); G.S = G.fresh(id); G.save(); RPG.go("map", { first: true }); };
    u.querySelector(".sel-go").onclick = go; const back = () => { snd("back"); RPG.go("title"); }; u.querySelector(".sel-back").onclick = back;
    RPG.input.on((a) => { if (busy) return false; if (a === "left") return set(idx - 1), true; if (a === "right") return set(idx + 1), true; if (a === "up" || a === "down") { tab = tab === "stat" ? "skill" : "stat"; snd("cursor"); show(); return true; } if (a === "ok" || a === "ok2") return go(), true; if (a === "back") return back(), true; return false; }); show();
  };

  /* =========================================================
   * 전투 실행 + 보상
   * ========================================================= */
  const grade = (r, L) => { const s = (L.hp / L.maxHp) * 45 + Math.min(30, r.perfect * 5) + Math.min(30, r.parry * 6) + Math.min(10, r.counter * 5) + (r.turns < 14 ? 8 : 0); return s >= 78 ? "S" : s >= 58 ? "A" : s >= 38 ? "B" : "C"; };
  /** o: { node, cont(이어서 걸어갈 목적지) } */
  Sc.battle = async (o) => {
    const s = G.S, N = NODES[o.node], id = o.rematch || G.enemyAt(o.node), boss = N.kind === "city", fin = N.kind === "final", lv = o.rematch ? s.lv : G.levelOf(o.node), bag0 = { ...s.bag }, L = G.unit(), E = R.makeUnit(id, lv, { boss }), H = HEROES[id];
    if (o.weak) { E.maxHp = Math.round(E.maxHp * o.weak); E.hp = E.maxHp; }
    const others = s.allies.filter((a) => a !== id); let intro = null;
    if (fin) intro = STORY.final.map(([w, t]) => [w === "p" ? s.hero : w, t, w === "p" ? "angry" : "shout"]); else if (boss && !o.retry && !o.rematch) intro = [[id, H.say.meet[0]], [id, H.say.meet[1], "angry"], [s.hero, HEROES[s.hero].say.challenge, "angry"]];
    const B = (RPG.battle = new RPG.Battle({ left: L, right: E, ctrl: ["human", "cpu"], stage: RPG.stageOf(o.node), assists: others, assistMax: fin ? 7 : 1, items: s.bag, canFlee: !boss && !fin, intro: o.retry ? null : intro, openLine: !boss && !fin && MOBS[id] ? MOBS[id].line : null, tutorial: !s.tut, music: fin ? "boss" : boss ? "boss" : "battle" }));
    s.tut = true; const r = await B.run(); if (!r || B.dead) return;
    s.stats.perfect += r.rec.perfect; s.stats.parry += r.rec.parry; s.stats.max = Math.max(s.stats.max, r.rec.max);
    if (r.fled) { if (s.prev) s.node = s.prev; G.save(); return RPG.go("map", { fled: true }); }
    if (!r.win) {
      s.stats.lose++; s.bag = bag0; if (s.prev && N.kind === "mob") s.node = s.prev; G.save(); if (boss || fin) await UI.dialog([[s.hero, HEROES[s.hero].say.lose, "hurt"], [id, fin ? "꽥꽥꽥! (재수강이다!)" : H.say.win, "happy"]]);
      const n = (o.fails || 0) + 1, help = n >= 2, k = await UI.modal("패배…", (b, close) => { b.innerHTML = `<p class="modal-text">잃은 것은 없습니다. 사용한 아이템도 돌아왔습니다.<br/>${n >= 2 ? "상대가 조금 지쳐 보입니다. 다시 도전하면 상대 체력이 줄어든 채로 시작합니다." : "패링은 파란 고리가 작은 원과 겹치는 순간입니다. 필살기는 게이지가 찼을 때 아끼지 마세요."}</p><div class="row end"><button class="btn-px gold" data-v="retry">다시 도전</button><button class="btn-px" data-v="map">지도로</button></div>`; b.querySelectorAll("button").forEach((x) => (x.onclick = () => { snd("ok"); close(x.dataset.v); })); }, { noClose: true, cls: "small" });
      return k === "retry" ? RPG.go("battle", { ...o, retry: true, fails: n, weak: help ? Math.max(0.7, 1 - 0.1 * (n - 1)) : 1 }) : RPG.go("map", {});
    }
    // 승리
    s.node = o.node; s.stats.win++; const g = grade(r.rec, L), gm = { S: 1.5, A: 1.25, B: 1.1, C: 1 }[g]; let exp = fin ? 0 : R.expOf(id, lv, boss), gold = fin ? 0 : Math.round((boss ? 90 + lv * 9 : MOBS[id] ? MOBS[id].gold + lv * 2 : 40) * gm); if (o.rematch) { exp = Math.round(exp * 0.35); gold = Math.round(gold * 0.3); }
    if (boss && !o.rematch) await UI.dialog([[id, H.say.beaten, "hurt"]]); if (fin) { s.clear++; s.cleared = s.cleared || Date.now(); G.save(); return RPG.go("ending"); }
    await reward(s, { exp, gold, g, rec: r.rec, drop: !boss && !o.rematch && Math.random() < 0.3 ? "tteok" : null }); if (boss && !o.rematch) { s.relics.push(N.region); s.allies.push(id); } else if (!boss) s.done[o.node] = G.badges(); G.save();
    if (boss && !o.rematch) await relicGet(N.region, id);
    RPG.go("map", { conquered: boss && !o.rematch ? N.region : null, cont: o.cont });
  };

  /** 경험치와 골드 획득 창 */
  function reward(s, o) {
    return UI.modal("전투 결과", async (b, close) => {
      s.gold += o.gold; if (o.drop) s.bag[o.drop] = (s.bag[o.drop] || 0) + 1;
      b.innerHTML = `<div class="res"><div class="res-g g-${o.g}"><small>평가</small><b>${o.g}</b></div><div class="res-m"><div class="res-lv">${UI.face(s.hero, "happy")}<div><b>${RPG.nameOf(s.hero)}</b> <span class="lv">Lv.<i>${s.lv}</i></span><div class="bar exp"><i class="fill" style="width:${(s.exp / R.needExp(s.lv)) * 100}%"></i></div></div></div><p>경험치 <b>+${o.exp}</b></p><p>골드 <b class="coin">${UI.icon("coin", "s")}+${o.gold}</b>${o.drop ? ` , ${ITEMS[o.drop].name} 1개` : ""}</p></div></div><ul class="res-s"><li>PERFECT<b>${o.rec.perfect}</b></li><li>패링<b>${o.rec.parry}</b></li><li>반격<b>${o.rec.counter}</b></li><li>최대 피해<b>${o.rec.max}</b></li></ul><div class="lvup"></div><div class="row end"><button class="btn-px gold" disabled>확인</button></div>`;
      const btn = b.querySelector("button"), bar = b.querySelector(".exp .fill"), lvE = b.querySelector(".lv i"), up = b.querySelector(".lvup"); btn.onclick = () => { snd("ok"); close(); };
      const u0 = G.unit(), from = s.lv; let left = o.exp, plan = []; while (left > 0 && s.lv < R.MAX_LV) { const need = R.needExp(s.lv) - s.exp; if (left >= need) { left -= need; s.lv++; s.exp = 0; plan.push([100, s.lv]); } else { s.exp += left; left = 0; plan.push([(s.exp / R.needExp(s.lv)) * 100, s.lv]); } }
      setTimeout(async () => { for (const [w, lv] of plan) { bar.style.width = w + "%"; snd("coin"); await sleep(520); if (w === 100) { bar.style.transition = "none"; bar.style.width = "0"; void bar.offsetWidth; bar.style.transition = ""; lvE.textContent = lv; snd("level"); await sleep(260); } } if (s.lv > from) { const u1 = G.unit(); up.innerHTML = `<b>LEVEL UP!</b> Lv.${from} → Lv.${s.lv}<span>최대 체력 ${u0.maxHp} → <b>${u1.maxHp}</b></span><span>전투력 ${G.power(u0)} → <b>${G.power(u1)}</b></span>`; up.classList.add("on"); } btn.disabled = false; btn.focus(); }, 350);
    }, { noClose: true });
  }
  function relicGet(region, id) {
    const r = RELICS[region]; snd("conquer");
    return UI.modal("증표 획득!", (b, close) => { b.innerHTML = `<div class="relic"><div class="relic-i" style="--c:${RPG.colorOf(id)}"><img src="${UI.iconURL(r.icon)}" alt="" /></div><h3>${r.name}</h3><p>${r.desc}</p><p class="ally">${UI.face(id, "happy")}<span><b style="color:${RPG.colorOf(id)}">${RPG.nameOf(id)}</b> 합류!<br/><small>전투마다 한 번 협공을 부를 수 있습니다.</small></span></p><div class="row end"><button class="btn-px gold">확인</button></div></div>`; b.querySelector("button").onclick = () => { snd("ok"); close(); }; }, { noClose: true, cls: "small" });
  }

  /* =========================================================
   * 상점 / 상자 / 상태창
   * ========================================================= */
  RPG.shop = (node) => UI.modal(NODES[node].name, (b, close, re) => {
    const s = G.S; let tab = "item";
    const show = (keep) => {
      const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
      const rows = tab === "item" ? Object.keys(ITEMS).map((k) => { const I = ITEMS[k]; return `<button class="shop-r" data-k="${k}" ${s.gold < I.price || (s.bag[k] || 0) >= 9 ? "disabled" : ""}>${UI.icon(UI.ITEM_ICON[k])}<span><b>${I.name}</b><small>${I.desc}</small></span><em>보유 ${s.bag[k] || 0}</em><strong class="coin">${UI.icon("coin", "s")}${I.price}</strong></button>`; }) : STATS.map((q) => { const n = (s.train[q.key] || 0) / 3, c = R.trainCost(n), v = window.getCharacterById(s.hero).stats[q.key] + n * 3; return `<button class="shop-r" data-k="${q.key}" ${s.gold < c || n >= 10 ? "disabled" : ""}>${UI.icon(UI.STAT_ICON[q.key])}<span><b>${q.label} +3</b><small>${D.STAT_USE[q.key]}</small></span><em>${v} → ${v + 3}</em><strong class="coin">${UI.icon("coin", "s")}${c}</strong></button>`; });
      b.innerHTML = `<div class="shop-h"><div class="tabs"><button data-t="item" class="${tab === "item" ? "on" : ""}">물건 사기</button><button data-t="train" class="${tab === "train" ? "on" : ""}">특훈 받기</button></div><strong class="coin">${UI.icon("coin")}${s.gold}</strong></div><div class="shop-l">${rows.join("")}</div>`;
      b.querySelectorAll("[data-t]").forEach((x) => (x.onclick = () => { snd("cursor"); tab = x.dataset.t; show(); }));
      b.querySelectorAll("[data-k]").forEach((x) => (x.onclick = () => { const k = x.dataset.k; if (tab === "item") { s.gold -= ITEMS[k].price; s.bag[k] = (s.bag[k] || 0) + 1; snd("coin"); } else { const n = (s.train[k] || 0) / 3; s.gold -= R.trainCost(n); s.train[k] = (s.train[k] || 0) + 3; snd("level"); } G.save(); show(true); if (RPG.scene && RPG.scene.refresh) RPG.scene.refresh(); }));
      re(); if (keep && f) { const x = b.querySelector(`[data-k="${f}"]`); if (x && !x.disabled) requestAnimationFrame(() => x.focus()); }
    }; show();
  });
  RPG.status = () => UI.modal("원정 수첩", (b, close, re) => {
    const s = G.S, ch = window.getCharacterById(s.hero), u = G.unit(); let tab = "me";
    const T = {
      me: () => `<div class="me">${UI.face(s.hero, "", "big")}<div><h3>${ch.name} <span class="lv">Lv.${s.lv}</span></h3><p class="muted">${ch.title}</p><p>최대 체력 <b>${u.maxHp}</b>, 전투력 <b>${G.power(u)}</b></p><div class="bar exp"><i class="fill" style="width:${(s.exp / R.needExp(s.lv)) * 100}%"></i></div><small class="muted">다음 레벨까지 ${R.needExp(s.lv) - s.exp}</small></div></div>${statBars(ch.stats, s.train)}`,
      skill: () => skillList(s.hero),
      bag: () => `<h3>가방</h3><div class="grid2">${Object.keys(ITEMS).map((k) => `<div class="it ${s.bag[k] ? "" : "no"}">${UI.icon(UI.ITEM_ICON[k])}<span><b>${ITEMS[k].name}</b><small>${ITEMS[k].desc}</small></span><em>x${s.bag[k] || 0}</em></div>`).join("")}</div><h3>증표</h3><div class="grid2">${Object.keys(RELICS).map((k) => { const has = s.relics.includes(k); return `<div class="it ${has ? "" : "no"}">${UI.icon(has ? RELICS[k].icon : "lock")}<span><b>${has ? RELICS[k].name : REGIONS[k].name + "의 증표"}</b><small>${has ? RELICS[k].desc : REGIONS[k].hero ? RPG.nameOf(REGIONS[k].hero) + "에게 승리하면 획득" : ""}</small></span></div>`; }).join("")}</div>`,
      ally: () => `<div class="grid2">${s.allies.length ? s.allies.map((id) => { const k = RPG.bestSkill(id); return `<div class="it">${UI.face(id)}<span><b>${RPG.nameOf(id)}</b><small>협공 : ${k.name}</small></span></div>`; }).join("") : '<p class="muted">아직 동료가 없습니다. 지역 용사를 이기면 합류합니다.</p>'}</div><h3>기록</h3><ul class="res-s"><li>승리<b>${s.stats.win}</b></li><li>PERFECT<b>${s.stats.perfect}</b></li><li>패링<b>${s.stats.parry}</b></li><li>최대 피해<b>${s.stats.max}</b></li></ul><div class="row end"><button class="btn-px" data-sys="opt">설정</button><button class="btn-px ghost" data-q>타이틀로</button></div>`,
    };
    const show = () => { b.innerHTML = `<div class="tabs">${[["me", "능력"], ["skill", "기술"], ["bag", "가방, 증표"], ["ally", "동료"]].map(([k, n]) => `<button data-t="${k}" class="${tab === k ? "on" : ""}">${n}</button>`).join("")}</div><div class="st-body">${T[tab]()}</div>`; b.querySelectorAll("[data-t]").forEach((x) => (x.onclick = () => { snd("cursor"); tab = x.dataset.t; show(); })); const q = b.querySelector("[data-q]"); if (q) q.onclick = () => { snd("ok"); G.save(); close(); RPG.go("title"); }; re(); }; show();
  });

  /* =========================================================
   * 자유 대전
   * ========================================================= */
  Sc.versus = async (o = {}) => {
    S.setMode("pixel"); RPG.audio.music("select"); const P = [o.a || "lsc", o.b || "khj"], st = Object.keys(REGIONS).map((r) => [REGIONS[r].stage, REGIONS[r].name]); let mode = o.mode || "cpu", si = o.si === undefined ? 0 : o.si, turn = 0, t = 0; const cast = [null, null]; const act = (i) => { if (!cast[i] || cast[i].id !== P[i]) { cast[i] = actorOf(P[i], { sc: S.W > 300 ? 2 : 1 }); cast[i].face = i ? -1 : 1; } return cast[i]; };
    RPG.scene = { update(dt) { t += dt; fx.update(dt); }, draw(c, W, H) { const gy = Math.round(innerWidth < 700 ? H * 0.4 : H * 0.56); RPG.stage.draw(c, st[si][0], W, H, gy, t); [0, 1].forEach((i) => { const a = act(i), x = i ? W * 0.76 : W * 0.24; a.x = x; a.y = gy + 10; draw.glow(c, x, gy - 30, 60, RPG.colorOf(P[i]), 0.5); if (i === turn) for (let k = 0; k < 2; k++) draw.ring(c, x, gy + 12, 34 + k * 8 + Math.sin(t / 200) * 2, 2, k ? "#ffffff" : RPG.colorOf(P[i]), 0.3); drawActor(c, a, t); }); fx.drawLayer(c, "front"); } };
    const u = UI.mount(`<div class="vs">${RPG.sysButtons()}<button class="btn-px ghost sel-back">뒤로</button><h1>자유 대전</h1><div class="vs-n"><button data-p="0"></button><i>VS</i><button data-p="1"></button></div><div class="vs-foot win-frame"><div class="vs-g">${RPG.ORDER.map((id) => `<button data-id="${id}" style="--c:${RPG.colorOf(id)}">${UI.face(id)}<span>${RPG.nameOf(id)}</span></button>`).join("")}</div><div class="vs-o"><button class="btn-px" data-k="mode"></button><button class="btn-px" data-k="stage"></button><button class="btn-px gold" data-k="go">대전 시작</button></div><p class="muted vs-h"></p></div></div>`);
    const show = () => { [0, 1].forEach((i) => { const b = u.querySelector(`[data-p="${i}"]`); b.innerHTML = `<small>${mode === "2p" ? i + 1 + "P" : i ? "CPU" : "나"}</small>${RPG.nameOf(P[i])}`; b.classList.toggle("on", i === turn); b.style.setProperty("--c", RPG.colorOf(P[i])); }); u.querySelectorAll("[data-id]").forEach((b) => { b.classList.toggle("p1", b.dataset.id === P[0]); b.classList.toggle("p2", b.dataset.id === P[1]); }); u.querySelector('[data-k="mode"]').textContent = mode === "cpu" ? "컴퓨터와 대전" : "둘이서 대전"; u.querySelector('[data-k="stage"]').textContent = "무대 : " + st[si][1]; u.querySelector(".vs-h").innerHTML = mode === "2p" ? "1P는 <b>Space</b> 또는 화면 왼쪽, 2P는 <b>Enter</b> 또는 화면 오른쪽으로 타이밍을 입력합니다." : "같은 레벨로 공평하게 겨룹니다. 이름을 누르면 바꿀 쪽을 고를 수 있습니다."; };
    u.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { snd("cursor"); turn = +b.dataset.p; show(); })); u.querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => { snd("ok"); P[turn] = b.dataset.id; turn = 1 - turn; show(); }));
    u.querySelector('[data-k="mode"]').onclick = () => { snd("cursor"); mode = mode === "cpu" ? "2p" : "cpu"; show(); }; u.querySelector('[data-k="stage"]').onclick = () => { snd("cursor"); si = (si + 1) % st.length; show(); }; u.querySelector('[data-k="go"]').onclick = () => { snd("ult"); RPG.go("vsBattle", { a: P[0], b: P[1], mode, si }); };
    const back = () => { snd("back"); RPG.go("title"); }; u.querySelector(".sel-back").onclick = back; UI.menu(u, { onBack: back, focus: false }); show();
  };
  Sc.vsBattle = async (o) => {
    const st = Object.keys(REGIONS).map((r) => REGIONS[r].stage), L = R.makeUnit(o.a, 15, { side: -1 }), E = R.makeUnit(o.b, 15, { side: 1 }); if (o.a === o.b) { L.name += " (1P)"; E.name += " (2P)"; } const B = (RPG.battle = new RPG.Battle({ left: L, right: E, ctrl: ["human", o.mode === "2p" ? "human" : "cpu"], stage: st[o.si || 0], versus: true, music: "boss", openLine: `${L.name} 대 ${E.name}` })); const r = await B.run(); if (!r || B.dead) return;
    const k = await UI.modal(`${r.win ? L.name : E.name} 승리!`, (b, close) => { const w = r.win ? o.a : o.b; b.innerHTML = `<div class="relic">${UI.face(w, "happy", "big")}<p>“${HEROES[w].say.win}”</p><div class="row end"><button class="btn-px gold" data-v="re">다시 대결</button><button class="btn-px" data-v="pick">용사 바꾸기</button><button class="btn-px ghost" data-v="title">타이틀</button></div></div>`; b.querySelectorAll("button").forEach((x) => (x.onclick = () => { snd("ok"); close(x.dataset.v); })); }, { noClose: true, cls: "small" }); RPG.go(k === "re" ? "vsBattle" : k === "pick" ? "versus" : "title", k === "title" ? undefined : o);
  };

  /* =========================================================
   * 엔딩
   * ========================================================= */
  Sc.ending = async () => {
    const s = G.S; S.setMode("pixel"); RPG.audio.music("ending"); let t = 0; const team = [s.hero, ...RPG.ORDER.filter((x) => x !== s.hero)].map((id) => actorOf(id, { ex: "happy" })), g = new Grid(80, 70); let party = false;
    RPG.scene = { update(dt) { t += dt; fx.update(dt); if (party && Math.random() < 0.05) { const x = rand(S.W * 0.1, S.W * 0.9), y = rand(S.H * 0.08, S.H * 0.4), col = RPG.colorOf(RPG.util.pick(RPG.ORDER)); snd("pop"); fx.burst(x, y, { n: 40, v: 4, g: 0.05, cols: ["#ffffff", col, col], life: 1200, kind: "spark" }); fx.ring(x, y, 26, col, 500, 2); } }, draw(c, W, H) {
      const gy = Math.round(H * 0.62), n = W < 300 ? 4 : 8; RPG.stage.draw(c, "kaist", W, H, gy, t); c.globalAlpha = 0.16; c.fillStyle = "#ffcf7a"; c.fillRect(0, 0, W, H); c.globalAlpha = 1; fx.drawLayer(c, "front");
      team.forEach((a, i) => { const k = i % n, r = (i / n) | 0; a.x = W / 2 + (k - (n - 1) / 2) * Math.min(42, (W - 30) / n); a.y = gy + 10 + r * 20; a.face = a.x < W / 2 ? 1 : -1; setPose(a, party ? "victory" : "stand", t); a.z = party ? Math.max(0, Math.sin(t / 150 - i * 0.7)) * 9 : 0; }); team.forEach((a) => drawActor(c, a, t));
      g.clear(); RPG.monsters.goose.draw(g, 38, 66, 0.4, t, {}); for (let y = 0; y < 66 - 28.6; y++) for (let x = 0; x < 80; x++) g.d[y * 80 + x] = 0; g.bake(); c.save(); const q = (t * 0.012) % (W + 120); c.translate(Math.round(q - 60), gy - 4); c.drawImage(g.cv, -38, -66); c.restore(); fx.drawScreen(c, W, H);
    } };
    await sleep(500); for (let i = 0; i < STORY.ending.length; i++) { if (i === 3) party = true; await UI.dialog([["n", STORY.ending[i]]]); } party = true; const m = s.stats, u = UI.mount(`<div class="fin"><h1>THE END</h1><h2>${RPG.nameOf(s.hero)}의 전국 원정, 완료</h2><ul class="res-s"><li>레벨<b>${s.lv}</b></li><li>승리<b>${m.win}</b></li><li>패배<b>${m.lose}</b></li><li>PERFECT<b>${m.perfect}</b></li><li>패링<b>${m.parry}</b></li><li>최대 피해<b>${m.max}</b></li></ul><div class="roll"><div><h3>출연</h3>${RPG.ORDER.map((id) => `<p><b style="color:${RPG.colorOf(id)}">${RPG.nameOf(id)}</b> ${RPG.epithetOf(id)}</p>`).join("")}<p><b>거위 대왕</b> KAIST 오리연못</p><h3>만든 사람들</h3><p>KAIST 새마을 RPG Team</p><h3>그리고</h3><p>플레이해 준 당신에게 감사합니다</p></div></div><div class="row"><button class="btn-px gold" data-k="map">원정 계속하기</button><button class="btn-px" data-k="title">타이틀로</button></div></div>`);
    u.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { snd("ok"); G.save(); RPG.go(b.dataset.k, {}); })); UI.menu(u, { focus: false });
  };

  RPG.drawActor = drawActor; RPG.actorOf = actorOf; RPG.statBars = statBars;
})();
