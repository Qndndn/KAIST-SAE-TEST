/* =========================================================
 * 새마을 RPG 원정 - 대한민국 지도 장면
 * 카메라 / 바다와 구름 / 길 따라 걷기 / 지역 정보 창 / 정복 연출 / 결계
 * 지도 그림과 길 데이터는 korea.js, 진행 상태는 scenes.js(RPG.game)
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { clamp, lerp, ease, rand, canvas, rng, makeNoise } = RPG.util;
  const { Grid } = RPG.px;
  const D = RPG.data, K = RPG.korea, UI = RPG.ui, S = RPG.screen, G = RPG.game, R = RPG.rules;
  const { HEROES, MOBS, ITEMS, RELICS, REGIONS, NODES, STORY } = D;
  const snd = (n, a) => RPG.audio.sfx(n, a);
  /** 전국 보기에서 서로 붙은 도시의 이름표를 비켜 놓음 (CSS px) */
  const NUDGE = { incheon: [-46, 6], seoul: [50, 0], dongducheon: [-64, -26], changwon: [-6, 6], daejeon: [0, 4], suwon: [16, -8], busan: [14, -6] };
  const P = K.nodePos, DEEP = "#1b4a80", CITY = Object.keys(NODES).filter((k) => NODES[k].kind === "city");

  /* ---------- 한 번만 굽는 그림 ---------- */
  const cache = {};
  let sea = null, foam = null, clouds = null;
  /** 바다 + 땅을 합친 지도 (영토 색이 바뀔 때만 다시 그림) */
  function baseMap(owner) {
    const key = JSON.stringify(owner);
    if (cache.key === key) return cache.v;
    if (!sea) sea = K.buildSea();
    const v = canvas(K.W, K.H), x = v.getContext("2d");
    x.drawImage(sea, 0, 0); x.drawImage(K.build(owner), 0, 0);
    // 북쪽 끝은 밤안개로 덮어 지도 가장자리를 감춤
    for (let y = 0; y < 90; y += 2) { x.fillStyle = `rgba(12,10,40,${(Math.pow(1 - y / 90, 1.5) * 0.96).toFixed(3)})`; x.fillRect(0, y, K.W, 2); }
    // 정수배가 아닌 배율에서도 또렷하도록 3배 확대본을 함께 둠
    const big = canvas(K.W * 3, K.H * 3), b = big.getContext("2d"); b.imageSmoothingEnabled = false; b.drawImage(v, 0, 0, K.W * 3, K.H * 3);
    cache.key = key; cache.v = { v, big };
    return cache.v;
  }
  RPG.prepareMap = (owner = {}) => baseMap(owner);
  function props() {
    if (foam) return;
    const pts = K.shore();
    foam = [0, 1, 2, 3].map((f) => { const c = canvas(K.W, K.H), x = c.getContext("2d"); pts.forEach(([px, py], i) => { const q = (((px * 3 + py * 5) >> 4) + f) & 3; if (q > 1) return; x.fillStyle = q ? "rgba(200,240,255,.35)" : "rgba(255,255,255,.75)"; x.fillRect(px, py, 2 + (i % 2), 1); }); return c; });
    const nz = makeNoise(77);
    clouds = [[74, 30, 1], [96, 34, 40], [58, 24, 90], [120, 38, 150]].map(([w, h, o]) => {
      const c = canvas(w, h), x = c.getContext("2d");
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = (i - w / 2) / (w / 2), dy = (j - h * 0.58) / (h * 0.5), v = nz(i / 13 + o, j / 9 + o, 3) - (dx * dx + dy * dy) * 0.62; if (v > 0.12) { x.fillStyle = v < 0.2 ? "#b8c8ec" : j > h * 0.66 ? "#d4e0f8" : "#ffffff"; x.fillRect(i, j, 1, 1); } }
      const s = canvas(w, h), y = s.getContext("2d"); y.drawImage(c, 0, 0); y.globalCompositeOperation = "source-in"; y.fillStyle = "#0a1238"; y.fillRect(0, 0, w, h);
      return { c, s, w, h };
    });
  }
  const WAVES = (() => { const r = rng(9), a = []; while (a.length < 150) a.push([-160 + r() * (K.W + 320), -40 + r() * (K.H + 120), r() * 6000, 2 + ((r() * 3) | 0)]); return a; })();

  RPG.scenes.map = async (o = {}) => {
    const s = G.S; if (!s) return RPG.go("title");
    S.setMode("free"); props(); RPG.audio.music("map");
    const me = RPG.colorOf(s.hero), won = o.conquered;
    // 정복 직후라면 정복 전 지도에서 시작해 번져 나가게 함
    const before = won ? (() => { const w = G.owner(); delete w[won]; return w; })() : G.owner();
    let base = baseMap(before), next = null, wipe = 0;
    let t = 0, sel = null, walking = false, busy = true, fast = false, over = false, enc = -1, wide = innerHeight * S.dpr > 1150, dome = s.gate ? 0 : 1, shakeT = 0;
    const cv = S.cv, hero = { x: P[s.node][0], y: P[s.node][1] + 6, f: 1, g: new Grid(60, 60), last: -99, boat: false };
    const cam = { x: hero.x, y: hero.y - 10, z: 0 }, aim = { x: hero.x, y: hero.y - 10, free: false };
    const minis = {}; const mini = (id) => minis[id] || (minis[id] = { g: new Grid(60, 60), last: -99, o: Math.random() * 900 });

    /* ---------- 화면 배율 ---------- */
    const panelShift = () => { if (!sel || !panel.classList.contains("on")) return [0, 0]; const r = panel.getBoundingClientRect(); return innerWidth > 820 ? [(r.width / 2) * S.dpr, 0] : [0, (r.height / 2) * S.dpr]; };
    const zClose = () => Math.max(1, Math.round(Math.max(S.dpr * (innerWidth > 820 ? 1.9 : 1.6), cv.width / 780)));
    const zWide = () => Math.min((cv.height - 96 * S.dpr) / 690, (cv.width - 8 * S.dpr) / 372);
    const goal = () => {
      const [sx, sy] = panelShift(), z = wide ? zWide() : zClose();
      if (wide) return { z, x: 297 + (innerWidth > 820 ? sx / z : 0), y: 437 - ((innerWidth > 820 ? 36 : 58) * S.dpr) / z + (innerWidth > 820 ? 0 : (sel ? clamp((P[sel][1] - 437) * 0.9, -260, 330) + sy / z : 0)) };
      return { z, x: clamp(aim.x, 60, K.W - 60) + sx / z, y: clamp(aim.y, 90, K.H - 40) + sy / z };
    };
    const toScreen = (x, y) => [(x - cam.x) * cam.z + cv.width / 2, (y - cam.y) * cam.z + cv.height / 2];
    const es = () => Math.max(cam.z, 1.3 * S.dpr);

    /* ---------- 화면 틀 ---------- */
    const root = UI.mount(`<div class="mp"><div class="pins"></div>
      <div class="mp-top"><button class="mp-me win-frame dark" data-k="status" aria-label="원정 수첩 열기">${UI.face(s.hero)}<span><b>${RPG.nameOf(s.hero)}</b><em></em><i class="bar exp"><i class="fill"></i></i><strong class="coin"></strong></span></button>
      <div class="mp-badge win-frame dark"></div>
      <div class="mp-btns"><button data-k="status" aria-label="원정 수첩">${UI.icon("book")}</button><button data-k="view" aria-label="지도 확대/축소">${UI.icon("zoom")}</button><button data-sys="mute" aria-label="소리 켜기/끄기">${UI.icon(RPG.options.mute ? "mute" : "sound")}</button><button data-sys="opt" aria-label="설정">${UI.icon("gear")}</button></div></div>
      <div class="mp-loc"><b></b><small></small></div><section class="mp-panel win-frame" aria-live="polite"></section><div class="mp-banner"></div></div>`);
    const $ = (q) => root.querySelector(q), panel = $(".mp-panel"), pins = {};
    Object.keys(NODES).forEach((k) => {
      const b = document.createElement("button"); b.className = "pin " + NODES[k].kind; b.tabIndex = -1; b.dataset.n = k; $(".pins").appendChild(b); pins[k] = { b, at: "" };
      b.onclick = (e) => { e.stopPropagation(); if (!drag.moved) select(k); };
    });
    const cityHero = (k) => REGIONS[NODES[k].region].hero;
    function refresh() {
      $(".mp-me em").textContent = "Lv." + s.lv; $(".mp-me .fill").style.width = (s.exp / R.needExp(s.lv)) * 100 + "%"; $(".mp-me .coin").innerHTML = UI.icon("coin", "s") + s.gold;
      $(".mp-badge").innerHTML = `<span>증표 <b>${G.badges()}</b>/${G.GOAL}</span><div>${CITY.filter((c) => c !== s.home).map((c) => { const has = s.relics.includes(c); return `<i class="${has ? "on" : ""}" title="${REGIONS[c].name}${has ? " : " + RELICS[c].name : ""}">${UI.icon(has ? RELICS[c].icon : "lock")}</i>`; }).join("")}</div>`;
      const N = NODES[s.node]; $(".mp-loc b").textContent = N.name; $(".mp-loc small").textContent = N.kind === "city" || N.kind === "final" ? REGIONS[N.region].sub : { mob: "야생의 적이 나타나는 길목", shop: "물건을 사고 특훈을 받을 수 있는 곳", chest: "보물이 숨겨진 고장" }[N.kind];
      for (const k in NODES) {
        const n = NODES[k], b = pins[k].b, e = G.enemyAt(k); b.classList.toggle("done", !e && (n.kind === "mob" || n.kind === "city")); b.classList.toggle("open", n.kind === "chest" && s.done[k] !== undefined); b.classList.toggle("pick", k === sel);
        if (n.kind === "city") { const h = cityHero(k), own = s.relics.includes(n.region); b.style.setProperty("--c", own ? me : HEROES[h].color); b.innerHTML = `<b>${own ? UI.icon("flag", "s") : ""}${n.name}</b><small>${k === s.home ? "나의 고향" : own ? RPG.nameOf(h) + " 합류" : `${RPG.nameOf(h)} Lv.${G.levelOf(k)}`}</small>`; }
        else if (n.kind === "final") { b.style.setProperty("--c", s.gate ? "#ffd34d" : "#c88cff"); b.innerHTML = `<b>${s.gate ? "" : UI.icon("lock", "s")}${n.name}</b><small>${s.clear ? "평화를 되찾은 연못" : s.gate ? "거위 대왕 Lv." + G.levelOf(k) : `증표 ${G.GOAL}개 필요`}</small>`; }
        else { b.innerHTML = `${UI.icon({ mob: "skull", shop: "shop", chest: "chest" }[n.kind], "s")}<b>${n.name}</b>${e ? `<small>Lv.${G.levelOf(k)}</small>` : ""}`; }
        b.setAttribute("aria-label", `${n.name} ${e ? RPG.nameOf(e) + " 레벨 " + G.levelOf(k) : ""}`);
      }
    }

    /* ---------- 길 찾기 ---------- */
    const blockedFor = (dest) => new Set(Object.keys(NODES).filter((k) => k !== dest && ((NODES[k].kind === "city" && G.enemyAt(k)) || (NODES[k].kind === "final" && !s.clear))));
    /** 목적지까지의 길. 용사가 지키는 도시를 꼭 지나야 하면 stop 에 그 도시가 담김 */
    function route(dest) {
      if (dest === s.node) return { p: [s.node] };
      const p = K.path(s.node, dest, blockedFor(dest)); if (p) return { p };
      const q = K.path(s.node, dest, new Set(["daejeon"])); if (!q) return { p: null };
      const i = q.findIndex((k, n) => n > 0 && k !== dest && NODES[k].kind === "city" && G.enemyAt(k)); return { p: i > 0 ? q.slice(0, i + 1) : q, stop: i > 0 ? q[i] : null };
    }

    /* ---------- 지역 정보 창 ---------- */
    let offMenu = () => {};
    const closePanel = () => { sel = null; offMenu(); panel.classList.remove("on"); aim.free = false; refresh(); };
    function select(k) {
      if (walking) { fast = true; return; } if (busy) return;
      snd("cursor"); sel = k; aim.x = P[k][0]; aim.y = P[k][1] - 8; aim.free = true; const N = NODES[k], Rg = REGIONS[N.region], here = k === s.node, rt = route(k), e = G.enemyAt(k); let body = "", acts = [];
      const foes = rt.p ? rt.p.slice(1, -1).filter((q) => NODES[q].kind === "mob" && G.enemyAt(q)).length : 0, way = here ? "" : rt.stop ? `<p class="way">${UI.icon("lock", "s")} ${NODES[rt.stop].name}의 용사를 먼저 이겨야 지나갈 수 있습니다.</p>` : `<p class="way">${UI.icon("boot", "s")} ${rt.p.length - 1}구간${rt.p.length > 2 ? `, ${rt.p.slice(1, -1).map((q) => NODES[q].name).join(" → ")} 경유` : ""}${foes ? `<br/>${UI.icon("skull", "s")} 가는 길에 적 ${foes}무리` : ""}</p>`;
      const foe = (id, lv, boss) => { const u = R.makeUnit(id, lv, { boss }), dg = G.danger(k), top = window.STATS.slice().sort((a, b) => u.stats[b.key] - u.stats[a.key]).slice(0, 2); return `<div class="pn-foe" style="--c:${RPG.colorOf(id)}">${UI.face(id, boss || id === "goose" ? "angry" : "", "big")}<div><h3>${RPG.nameOf(id)} <span class="lv">Lv.${lv}</span></h3><p class="muted">${HEROES[id] ? `${RPG.epithetOf(id)}, ${HEROES[id].role}` : id === "goose" ? "별을 삼킨 오리연못의 왕" : "야생의 적"}</p><p>체력 ${u.maxHp}, 강점 ${top.map((q) => q.label).join(", ")}</p>${dg ? `<p>위험도 <b style="color:${dg[1]}">${dg[0]}</b></p>` : ""}</div></div>`; };
      if (N.kind === "city") {
        const h = Rg.hero, r = RELICS[N.region];
        if (k === s.home) body = `<div class="pn-foe" style="--c:${me}">${UI.face(s.hero, "happy", "big")}<div><h3>나의 고향</h3><p class="muted">${Rg.sub}</p><p>${UI.icon(r.icon, "s")} ${r.name} : ${r.desc}</p></div></div>`;
        else if (e) { body = foe(h, G.levelOf(k), true) + `<p class="pn-say">“${HEROES[h].say.meet[0]}”</p><p class="pn-rw">${UI.icon(r.icon)}<span>승리 보상 <b>${r.name}</b><small>${r.desc}, ${RPG.nameOf(h)} 합류</small></span></p>`; acts.push([here ? "도전하기" : "이동해서 도전", "gold", "fight"]); }
        else { body = `<div class="pn-foe" style="--c:${RPG.colorOf(h)}">${UI.face(h, "happy", "big")}<div><h3>${RPG.nameOf(h)} <span class="tag" style="--c:${me}">동료</span></h3><p class="muted">${Rg.sub}</p><p>${UI.icon(r.icon, "s")} ${r.name} : ${r.desc}</p></div></div>`; acts.push(["친선전", "", "rematch"]); }
      } else if (N.kind === "final") {
        if (!s.gate) body = `<p class="pn-say">보랏빛 결계가 캠퍼스를 뒤덮고 있다. 전국의 증표 ${G.GOAL}개가 모여야 열린다.</p><p>지금까지 모은 증표 <b class="gold">${G.badges()}</b> / ${G.GOAL}</p>`;
        else { body = foe("goose", G.levelOf(k), false) + `<p class="pn-say">“꽥.”</p><p>동료 ${s.allies.length}명이 저마다 한 번씩 협공합니다.</p>`; acts.push([s.clear ? "거위 대왕과 재대결" : "최종 결전", "gold", "fight"]); }
      } else if (N.kind === "mob") { if (e) { body = foe(e, G.levelOf(k), false); acts.push([here ? "싸우기" : "이동해서 싸우기", "gold", "fight"]); } else body = '<p class="pn-say">지금은 조용하다. 증표를 두 개 더 모으면 적이 돌아온다.</p>'; }
      else if (N.kind === "shop") { body = `<p class="pn-say">체력을 채울 간식과 특훈 교관이 기다린다.</p><p class="coin">${UI.icon("coin", "s")} 가진 골드 ${s.gold}</p>`; acts.push([here ? "들어가기" : "이동해서 들어가기", "gold", "shop"]); }
      else if (N.kind === "chest") { const got = s.done[k] !== undefined; body = `<p class="pn-say">${got ? "이미 열어 본 보물 상자다." : "오래된 보물 상자가 숨겨져 있다고 한다."}</p>`; }
      if (!here && rt.p && !(N.kind === "final" && !s.gate) && !(e && N.kind !== "chest")) acts.push(["이동", acts.length ? "" : "gold", "go"]);
      if (rt.stop) acts = [[`${NODES[rt.stop].name} 보기`, "gold", "see"]];
      panel.innerHTML = `<header><h2>${N.name}</h2><button class="x" aria-label="닫기">X</button></header><div class="pn-body">${body}${N.kind === "final" && !s.gate ? "" : way}</div><div class="row end">${acts.map(([n, c, a]) => `<button class="btn-px ${c}" data-a="${a}">${n}</button>`).join("")}</div>`;
      panel.classList.add("on"); panel.querySelector(".x").onclick = () => { snd("back"); closePanel(); };
      panel.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => { const a = b.dataset.a; snd("ok"); if (a === "see") return select(rt.stop); closePanel(); travel(k, a); }));
      offMenu(); offMenu = UI.menu(panel, { onBack: closePanel, start: 1, noScroll: true }); refresh();
    }

    /* ---------- 이동 ---------- */
    async function travel(dest, act) {
      if (walking || busy) return; const rt = route(dest); if (!rt.p) return snd("deny"); const p = rt.p; walking = true; fast = false; aim.free = false;
      for (let i = 1; i < p.length; i++) {
        const { pts, type } = K.roadPts(p[i - 1], p[i]); let L = 0; const acc = [0]; for (let j = 1; j < pts.length; j++) { L += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); acc.push(L); }
        hero.boat = type === "sea"; let d = 0, j = 0, st = 0;
        while (d < L) { await RPG.wait(1); if (over) return; const dt = frameDt / 1000; d = Math.min(L, d + dt * (hero.boat ? 96 : 62) * (fast ? 3.2 : 1)); while (j < acc.length - 2 && acc[j + 1] < d) j++; const k = (d - acc[j]) / Math.max(0.01, acc[j + 1] - acc[j]), x = lerp(pts[j][0], pts[j + 1][0], k); if (Math.abs(x - hero.x) > 0.02) hero.f = x > hero.x ? 1 : -1; hero.x = x; hero.y = lerp(pts[j][1], pts[j + 1][1], k) + 6; st += dt; if (st > (fast ? 0.11 : 0.2)) { st = 0; snd(hero.boat ? "none" : "step"); } }
        hero.boat = false; hero.x = P[p[i]][0]; hero.y = P[p[i]][1] + 6; s.prev = p[i - 1]; s.node = p[i]; s.stats.steps++; G.save(); refresh(); const last = i === p.length - 1, N = NODES[p[i]];
        if (N.kind === "mob" && G.enemyAt(p[i])) { walking = false; return encounter(p[i], last ? null : { dest, act }); }
        if (N.kind === "chest" && s.done[p[i]] === undefined) await openChest(p[i]);
      }
      walking = false; arrive(dest, act);
    }
    function arrive(k, act) {
      const N = NODES[k]; hero.f = 1;
      if (act === "fight" && G.enemyAt(k)) return encounter(k); if (act === "rematch") return encounter(k, null, cityHero(k));
      if (act === "shop") return RPG.shop(k).then(refresh); if (act === "look" && (G.enemyAt(k) || N.kind === "shop")) return select(k);
    }
    async function openChest(k) {
      const { gold, item } = NODES[k].loot; s.done[k] = 1; s.gold += gold; s.bag[item] = (s.bag[item] || 0) + 1; G.save(); snd("conquer"); refresh();
      await UI.modal("보물 상자 발견!", (b, close) => { b.innerHTML = `<div class="relic"><div class="relic-i" style="--c:#ffd34d"><img src="${UI.iconURL("chest")}" alt="" /></div><p class="coin">${UI.icon("coin")} ${gold} 골드</p><p>${UI.icon(UI.ITEM_ICON[item])} ${ITEMS[item].name} 1개</p><div class="row end"><button class="btn-px gold">확인</button></div></div>`; b.querySelector("button").onclick = () => { snd("ok"); close(); }; }, { noClose: true, cls: "small" });
    }
    /** 전투 돌입 연출 */
    async function encounter(node, cont, rematch) { busy = true; closePanel(); root.classList.add("enc"); aim.x = P[node][0] + 6; aim.y = P[node][1] - 10; aim.free = true; snd("encounter"); enc = 0; await RPG.tween(760, (k) => (enc = k), ease.linear); if (over) return; over = true; RPG.go("battle", { node, cont, rematch }); }

    /* ---------- 정복 / 결계 해제 연출 ---------- */
    async function conquer(r) {
      aim.x = P[r][0]; aim.y = P[r][1]; aim.free = true; await RPG.wait(700); const T = baseMap(G.owner()); next = T; snd("conquer"); shakeT = 300; banner(`${REGIONS[r].name} 정복!`, `증표 ${G.badges()} / ${G.GOAL}`);
      await RPG.tween(1500, (k) => (wipe = k * 190), ease.out); base = T; next = null; await RPG.wait(700); aim.free = false;
    }
    async function openGate() {
      const was = wide; aim.x = P.daejeon[0]; aim.y = P.daejeon[1]; aim.free = true; wide = false; await RPG.wait(900); await UI.dialog([STORY.gate[0]]); snd("breakG"); shakeT = 900; await RPG.tween(1100, (k) => (dome = 1 - k)); await UI.dialog(STORY.gate.slice(1)); s.gate = true; G.save(); refresh(); banner("최종 결전", "대전 KAIST로 향하라"); snd("ult"); await RPG.wait(1300); wide = was; aim.free = false;
    }
    let bt = 0; const banner = (a, b) => { const e = $(".mp-banner"); e.innerHTML = `<b>${a}</b><small>${b}</small>`; e.classList.remove("on"); void e.offsetWidth; e.classList.add("on"); clearTimeout(bt); bt = setTimeout(() => e.classList.remove("on"), 2300); };

    /* ---------- 끌기 / 누르기 / 휠 ---------- */
    const drag = { on: false, moved: false };
    root.addEventListener("pointerdown", (e) => { if (e.target.closest(".mp-top,.mp-panel")) return; drag.on = true; drag.moved = false; drag.x = e.clientX; drag.y = e.clientY; drag.ax = cam.x; drag.ay = cam.y; });
    root.addEventListener("pointermove", (e) => { if (!drag.on) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 8) return; drag.moved = true; if (wide || walking || busy) return; const [sx, sy] = panelShift(); aim.free = true; aim.x = clamp(drag.ax - (dx * S.dpr) / cam.z - sx / cam.z, 60, K.W - 60); aim.y = clamp(drag.ay - (dy * S.dpr) / cam.z - sy / cam.z, 90, K.H - 40); cam.x = aim.x + sx / cam.z; cam.y = aim.y + sy / cam.z; });
    const up = () => { drag.on = false; }; root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up); root.addEventListener("pointerleave", up);
    root.addEventListener("click", (e) => {
      if (e.target.closest("button,.mp-panel")) return; if (drag.moved) return; if (walking) { fast = true; return; } let best = null, bd = 34 * S.dpr;
      for (const k in P) { const [x, y] = toScreen(P[k][0] + (NODES[k].kind === "city" ? 6 : 0), P[k][1] - 4), d = Math.hypot(x - e.clientX * S.dpr, y - e.clientY * S.dpr); if (d < bd) { bd = d; best = k; } }
      if (!best) { const x = (e.clientX * S.dpr - cv.width / 2) / cam.z + cam.x, y = (e.clientY * S.dpr - cv.height / 2) / cam.z + cam.y, r = K.regionAt(x, y); if (r && P[r]) best = r; }
      if (best) select(best); else if (sel) closePanel();
    });
    root.addEventListener("wheel", (e) => { if (e.target.closest(".mp-panel")) return; if (Math.abs(e.deltaY) > 12) setView(e.deltaY > 0); }, { passive: true });
    const setView = (w) => { if (w === wide || busy) return; wide = w; snd("cursor"); root.classList.toggle("wide", wide); };
    root.classList.toggle("wide", wide);
    root.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { if (busy || walking) return; if (b.dataset.k === "view") setView(!wide); else { snd("ok"); RPG.status().then(() => !over && refresh()); } }));
    RPG.input.on((a) => {
      if (a === "view") return setView(!wide), true; if (busy) return a !== "mute"; if (walking) { if (/^ok/.test(a)) fast = true; return a !== "mute"; }
      if (a === "bag") { snd("ok"); RPG.status().then(() => !over && refresh()); return true; }
      const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a];
      if (v) { let best = null, bs = 0.35; K.neighbors(s.node).forEach((n) => { const dx = P[n][0] - P[s.node][0], dy = P[n][1] - P[s.node][1], c = (dx * v[0] + dy * v[1]) / Math.hypot(dx, dy); if (c > bs) { bs = c; best = n; } }); if (!best) return snd("deny"), true; if (best === "daejeon" && !s.gate) return select(best), true; travel(best, "look"); return true; }
      if (a === "ok" || a === "ok2") return select(s.node), true; if (a === "back") { UI.confirm("타이틀로", "진행 상황은 자동으로 저장됩니다. 타이틀 화면으로 돌아갈까요?", "돌아가기", "계속하기").then((y) => y && !over && ((over = true), G.save(), RPG.go("title"))); return true; }
      return false;
    });

    /* ---------- 그리기 ---------- */
    let frameDt = 16;
    const drawMini = (c, id, x, y, f, pose, ex, sc, own) => { const m = own || mini(id); if (t - m.last > 90 || t < m.last) { m.last = t; m.g.clear(); RPG.sprite.drawHuman(m.g, RPG.designs[id], pose, 30, 55, 0.66, t + (m.o || 0), { ex }); m.g.bake(); } shadow(c, x, y, 8 * sc); c.save(); c.translate(x, y); c.scale(f * sc, sc); c.drawImage(m.g.cv, -30, -55); c.restore(); };
    const shadow = (c, x, y, w) => { c.fillStyle = "rgba(10,6,24,.32)"; c.fillRect(x - w, y - 1, w * 2, 2); c.fillRect(x - w * 0.7, y + 1, w * 1.4, 1); };
    const ring = (c, x, y, r, col, a) => { c.globalAlpha = a; c.fillStyle = col; const n = Math.max(12, Math.round(r * 3)); for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(q) * r), Math.round(y + Math.sin(q) * r * 0.45), 2, 1); } c.globalAlpha = 1; };
    const layer = (c, m, nearInt) => { if (nearInt || cam.z >= 3) { c.imageSmoothingEnabled = false; c.drawImage(m.v, 0, 0); } else { c.imageSmoothingEnabled = true; c.drawImage(m.big, 0, 0, K.W, K.H); c.imageSmoothingEnabled = false; } };

    RPG.scene = {
      update(dt, real) {
        t += dt; frameDt = dt || real; s.stats.time += real; shakeT = Math.max(0, shakeT - real); if (!aim.free) { aim.x = hero.x; aim.y = hero.y - 12; }
        const g = goal(), k = 1 - Math.exp(-real / (walking ? 160 : 190)); if (!cam.z) { Object.assign(cam, g); if (o.first) { cam.z = zWide(); cam.x = 297; cam.y = 420; } }
        if (!drag.on || !drag.moved || wide) { cam.x = lerp(cam.x, g.x, k); cam.y = lerp(cam.y, g.y, k); } cam.z = Math.abs(cam.z - g.z) < 0.012 ? g.z : lerp(cam.z, g.z, k * 0.7);
      },
      draw(c) {
        const W = cv.width, H = cv.height, z = cam.z || 1, sk = shakeT > 0 && !RPG.reducedMotion ? (shakeT / 300) * 2 : 0, ox = Math.round(W / 2 - cam.x * z + rand(-sk, sk) * z), oy = Math.round(H / 2 - cam.y * z + rand(-sk, sk) * z), q = es() / z, whole = Math.abs(z - Math.round(z)) < 0.001;
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = DEEP; c.fillRect(0, 0, W, H); c.setTransform(z, 0, 0, z, ox, oy); c.imageSmoothingEnabled = false;
        const vx0 = -ox / z - 8, vy0 = -oy / z - 8, vx1 = (W - ox) / z + 8, vy1 = (H - oy) / z + 8;
        // 먼바다 물결
        for (const [x, y, p, n] of WAVES) { if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue; const a = Math.sin((t + p) / 900); if (a < 0.1) continue; c.globalAlpha = a * 0.5; c.fillStyle = "#4a8cc4"; const dx = Math.round((t + p) / 260) % 6; for (let i = 0; i < n; i++) { c.fillRect(Math.round(x) + dx + i * 5, Math.round(y), 3, 1); c.fillRect(Math.round(x) + dx + i * 5 + 3, Math.round(y) - 1, 2, 1); } } c.globalAlpha = 1;
        c.fillStyle = "rgb(12,10,40)"; c.fillRect(vx0, vy0, vx1 - vx0, Math.max(0, -vy0)); layer(c, base, whole); for (const [gx, gw] of [[vx0, Math.max(0, -vx0)], [K.W, Math.max(0, vx1 - K.W)]]) if (gw > 0) for (let y = 0; y < 90; y += 6) { c.fillStyle = `rgba(12,10,40,${(Math.pow(1 - y / 90, 1.5) * 0.96).toFixed(2)})`; c.fillRect(gx, y, gw, 6); }
        if (next) { const [cx, cy] = P[won]; c.save(); c.beginPath(); c.arc(cx, cy, wipe, 0, 7); c.clip(); layer(c, next, whole); c.restore(); c.globalAlpha = clamp(1.4 - wipe / 150, 0, 1); for (let i = 0; i < 90; i++) { const a = i * 0.0698, r = wipe + Math.sin(i * 7) * 3; c.fillStyle = i % 3 ? me : "#ffffff"; c.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 3, 3); } c.globalAlpha = 1; }
        c.drawImage(foam[Math.floor(t / 420) & 3], 0, 0);
        // 제주 뱃길을 오가는 배와 동해의 고래
        const fr = K.roadPts("mokpo", "jeju").pts, f = (t / 26000) % 2, fi = Math.floor((f < 1 ? f : 2 - f) * (fr.length - 1)); boat(c, fr[fi][0], fr[fi][1], f < 1 ? -1 : 1, "#ffffff", "#e8384c");
        const wt = (t / 1000) % 14; if (wt < 5) { const x = 512, y = 330 - Math.sin((wt / 5) * Math.PI) * 6; c.fillStyle = "#24406c"; c.fillRect(x - 9, y, 18, 4); c.fillRect(x - 7, y - 2, 13, 2); c.fillRect(x + 8, y - 3, 4, 3); c.fillStyle = "#a8d8f4"; c.fillRect(x - 10, y + 4, 22, 1); if (wt > 1.6 && wt < 3.6) { c.fillStyle = "#e4f8ff"; for (let i = 0; i < 9; i++) c.fillRect(x - 5 + Math.sin(i * 2.4) * (i * 0.5), y - 4 - ((i * 1.7 + t / 60) % 12), 1, 2); } }
        // 고른 목적지까지의 길
        if (sel && !walking) { const rt = route(sel); if (rt.p) for (let i = 1; i < rt.p.length; i++) { const pts = K.roadPts(rt.p[i - 1], rt.p[i]).pts; for (let j = 0; j < pts.length; j++) if (((j - Math.floor(t / 60)) % 8 + 8) % 8 < 4) { c.fillStyle = "#0a0618"; c.fillRect(Math.round(pts[j][0]) - 1, Math.round(pts[j][1]) - 1, 3, 3); c.fillStyle = "#ffe27a"; c.fillRect(Math.round(pts[j][0]) - 1, Math.round(pts[j][1]) - 1, 2, 2); } } const [x, y] = P[sel]; ring(c, x, y + 6, 12 + Math.sin(t / 160) * 1.5, "#ffffff", 0.95); ring(c, x, y + 6, 15 + Math.sin(t / 160) * 1.5, "#ffd34d", 0.8); }
        // 인물과 적 (뒤에서 앞으로)
        const list = [];
        for (const k in NODES) {
          const N = NODES[k], [x, y] = P[k]; if (x < vx0 - 30 || x > vx1 + 30 || y < vy0 - 40 || y > vy1 + 40) continue; const e = G.enemyAt(k);
          if (N.kind === "city" && k !== s.home) { const h = cityHero(k), own = !e; list.push([y + 7, () => { drawMini(c, h, x + 13 * q, y + 7, -1, own ? RPG.POSE.stand : RPG.POSE.idle, own ? "happy" : "", q); if (own) flag(c, x - 11, y + 6, me); }]); }
          if (N.kind === "city" && k === s.home) list.push([y + 5, () => flag(c, x - 11, y + 6, me)]);
          if (N.kind === "mob" && e) list.push([y + 6, () => { const def = RPG.monsters[e], cvs = RPG.bakeSprite(def, t + x * 9, 0.44); shadow(c, x, y + 6, 9 * q); c.save(); c.translate(x, y + 6 - (def.fly ? 2 + Math.sin(t / 300 + x) * 1.5 : 0)); c.scale(-q, q); c.drawImage(cvs, -cvs.width / 2, -(cvs.height - 4)); c.restore(); }]);
          if (N.kind === "chest" && s.done[k] === undefined) list.push([y + 6, () => { const im = chestImg; if (im.complete) c.drawImage(im, x - 6 * q, y + 4 - 12 * q + Math.round(Math.abs(Math.sin(t / 380)) * -2), 12 * q, 12 * q); }]);
        }
        list.push([hero.y + 1.5, () => { const bob = hero.boat ? Math.sin(t / 200) : 0; if (hero.boat) boat(c, hero.x, hero.y + 2 + bob, hero.f, "#d8a860", "#8a5230", 1.5 * q); if (t - hero.last > 45 || t < hero.last) { hero.last = t; hero.g.clear(); RPG.sprite.drawHuman(hero.g, RPG.designs[s.hero], walking && !hero.boat ? RPG.walkPose(t / (fast ? 48 : 80)) : RPG.POSE.stand, 30, 55, 0.66, t, { vx: walking ? 0.6 : 0 }); hero.g.bake(); } if (!hero.boat) shadow(c, hero.x, hero.y, 8 * q); c.save(); c.translate(hero.x, hero.y - (hero.boat ? 3 : 0) + bob); c.scale(hero.f * q, q); c.drawImage(hero.g.cv, -30, -55); c.restore(); const ay = hero.y - 41 * q - (Math.sin(t / 220) > 0 ? 1 : 0); c.fillStyle = "#0a0618"; c.fillRect(hero.x - 4, ay - 1, 9, 3); c.fillRect(hero.x - 3, ay + 1, 7, 3); c.fillRect(hero.x - 1, ay + 3, 3, 3); c.fillStyle = me; c.fillRect(hero.x - 3, ay, 7, 1); c.fillRect(hero.x - 2, ay + 1, 5, 1); c.fillRect(hero.x - 1, ay + 2, 3, 1); c.fillRect(hero.x, ay + 3, 1, 1); }]);
        list.sort((a, b) => a[0] - b[0]).forEach((e) => e[1]());
        drawDome(c); drawSky(c, vx0, vx1, vy0, vy1);
        // 화면 가장자리 어둡게
        c.setTransform(1, 0, 0, 1, 0, 0); if (vig.w !== W || vig.h !== H) { vig.w = W; vig.h = H; vig.g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.56); vig.g.addColorStop(0, "rgba(8,4,32,0)"); vig.g.addColorStop(1, "rgba(8,4,32,.62)"); } c.fillStyle = vig.g; c.fillRect(0, 0, W, H);
        if (enc >= 0) { const n = 12, m = Math.ceil((n * H) / W), w = Math.ceil(W / n), h = Math.ceil(H / m); if (enc < 0.3 && Math.floor(enc * 26) % 2) { c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(0, 0, W, H); } c.fillStyle = "#05030f"; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const r = Math.hypot(i - n / 2 + 0.5, j - m / 2 + 0.5) / Math.hypot(n / 2, m / 2), v = clamp((enc - 0.28) * 2.6 - (1 - r) * 0.8, 0, 1); if (v > 0) c.fillRect(i * w + (w * (1 - v)) / 2, j * h + (h * (1 - v)) / 2, w * v + 1, h * v + 1); } }
        // 이름표 위치
        for (const k in pins) { const p = pins[k], b = k === "daejeon" ? 15 : 11, [x, y] = toScreen(P[k][0] + (NODES[k].kind === "city" && k !== s.home ? 5 * q : 0), P[k][1] + b), nd = NUDGE[k], nk = nd ? clamp((1.75 * S.dpr - cam.z) / (0.6 * S.dpr), 0, 1) : 0, at = `translate(${Math.round(wide && NODES[k].kind === "city" ? clamp(x / S.dpr + (nk ? nd[0] * nk : 0), 46, Math.max(46, S.cssW - 46)) : x / S.dpr + (nk ? nd[0] * nk : 0))}px,${Math.round(y / S.dpr + (nk ? nd[1] * nk : 0))}px) translateX(-50%)`; if (p.at !== at) { p.at = at; p.b.style.transform = at; } }
      },
      refresh,
    };
    const vig = {};
    function flag(c, x, y, col) { const w = Math.floor(t / 180) % 4; x = Math.round(x); y = Math.round(y); c.fillStyle = "#0a0618"; c.fillRect(x - 1, y - 20, 3, 21); c.fillStyle = "#e8eef8"; c.fillRect(x, y - 19, 1, 19); for (let i = 0; i < 10; i++) { const d = Math.round(Math.sin((i + w * 1.6) / 1.7) * 1); c.fillStyle = "#0a0618"; c.fillRect(x + 1 + i, y - 20 + d, 2, 9); c.fillStyle = i % 5 === 4 ? "#ffffff" : col; c.fillRect(x + 1 + i, y - 19 + d, 1, 7); } }
    function boat(c, x, y, f, hull, trim, k = 1) { c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(f * k, k); c.fillStyle = "#0a0618"; c.fillRect(-9, -4, 18, 6); c.fillStyle = hull; c.fillRect(-8, -3, 16, 2); c.fillStyle = trim; c.fillRect(-7, -1, 14, 2); if (k === 1) { c.fillStyle = "#ffffff"; c.fillRect(-4, -7, 7, 4); c.fillStyle = "#4aa0d8"; c.fillRect(-3, -6, 5, 1); } c.fillStyle = "rgba(220,245,255,.8)"; c.fillRect(-12 - (Math.floor(t / 160) % 3), 2, 7, 1); c.restore(); }
    /** 대전 결계 : 증표를 모두 모으기 전까지 빛나는 돔 */
    function drawDome(c) {
      const [x, y] = P.daejeon, r = 30; if (s.clear) return;
      if (dome <= 0) { for (let i = 0; i < 3; i++) ring(c, x, y + 4, 14 + ((t / 30 + i * 12) % 36), "#ffe27a", 0.7 * (1 - ((t / 30 + i * 12) % 36) / 36)); return; }
      const fl = 0.42 + Math.sin(t / 420) * 0.08; c.save(); c.globalAlpha = fl * dome; const R2 = r * (1 + (1 - dome) * 1.6); for (let j = -R2; j < 10; j++) { const w = j < 0 ? Math.sqrt(Math.max(0, R2 * R2 - j * j)) : R2 * Math.sqrt(Math.max(0, 1 - (j / 11) ** 2)); c.fillStyle = (Math.round(j) + Math.floor(t / 90)) % 7 === 0 ? "#e0a8ff" : j < -R2 * 0.5 ? "#a45cff" : "#6a34d0"; c.fillRect(Math.round(x - w), Math.round(y + j), Math.round(w * 2), 1); }
      c.globalAlpha = dome; c.fillStyle = "#f0d0ff"; for (let i = 0; i <= 60; i++) { const a = Math.PI + (i / 60) * Math.PI; c.fillRect(Math.round(x + Math.cos(a) * R2), Math.round(y + Math.sin(a) * R2), 1, 1); } for (let k = 0; k < 7; k++) { const a = t / 1600 + (k / 7) * Math.PI * 2, on = k < G.badges(); c.fillStyle = "#0a0618"; c.fillRect(Math.round(x + Math.cos(a) * (R2 + 4)) - 2, Math.round(y - 4 + Math.sin(a) * 13) - 2, 5, 5); c.fillStyle = on ? "#ffe27a" : "#54407c"; c.fillRect(Math.round(x + Math.cos(a) * (R2 + 4)) - 1, Math.round(y - 4 + Math.sin(a) * 13) - 1, 3, 3); }
      if (Math.sin(t / 170) + Math.sin(t / 410) > 1.35) { c.fillStyle = "#ffffff"; let bx = x + Math.sin(t) * 14, by = y - R2 + 4; for (let i = 0; i < 9; i++) { c.fillRect(Math.round(bx), Math.round(by), 1, 3); bx += rand(-3, 3); by += 3; } } c.restore();
    }
    function drawSky(c, x0, x1, y0, y1) {
      const sp = K.W + 420; for (let i = 0; i < 7; i++) { const q = clouds[i % 4], x = ((i * 173 + t * (0.0042 + (i % 3) * 0.0016)) % sp) - 200, y = 70 + ((i * 131) % 640); if (x > x1 || x + q.w < x0 || y > y1 || y + q.h < y0 - 20) continue; c.globalAlpha = 0.16; c.drawImage(q.s, Math.round(x + 9), Math.round(y + 26)); c.globalAlpha = 0.5; c.drawImage(q.c, Math.round(x), Math.round(y)); } c.globalAlpha = 1;
      // 갈매기
      for (let i = 0; i < 6; i++) { const a = t / (2600 + i * 300) + i * 1.3, bx = i < 3 ? 470 : 110, by = i < 3 ? 210 : 420, x = Math.round(bx + Math.cos(a) * (30 + i * 5)), y = Math.round(by + Math.sin(a) * 14 + i * 7), w = Math.floor(t / 130 + i) % 4 < 2 ? 0 : -1; c.fillStyle = "#ffffff"; c.fillRect(x, y, 2, 1); c.fillRect(x - 2, y - 1 - w, 2, 1); c.fillRect(x + 2, y - 1 - w, 2, 1); }
    }
    const chestImg = new Image(); chestImg.src = UI.iconURL("chest");

    /* ---------- 장면 시작 ---------- */
    refresh();
    (async () => {
      await RPG.wait(o.first ? 900 : 350);
      if (o.first) { await UI.dialog([["n", "대한민국 전도. 여덟 지역에 여덟 명의 용사가 있다."], ["n", `지역을 눌러 용사에게 도전하자. 이기면 증표를 얻고, 그 지역은 ${RPG.nameOf(s.hero)}의 색으로 물든다.`], ["n", `증표 ${G.GOAL}개를 모으면 대전 KAIST의 결계가 열린다.`]]); if (!matchMedia("(pointer: coarse)").matches) UI.toast("방향키로 이동, Space로 선택", 3200); }
      if (won) await conquer(won);
      if (!s.gate && G.badges() >= G.GOAL) await openGate();
      busy = false; if (o.fled) UI.toast(`${UI.icon("run")} 무사히 도망쳤다`, 1500);
      if (o.cont && s.node !== o.cont.dest) travel(o.cont.dest, o.cont.act); else if (o.cont) arrive(o.cont.dest, o.cont.act); else if (s.badTip !== 1 && s.stats.lose > 0) { s.badTip = 1; G.save(); UI.toast(`${UI.icon("shop")} 휴게소에서 특훈을 받으면 더 강해집니다`, 3600); }
    })();
  };
})();
