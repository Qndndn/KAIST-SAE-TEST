/* =========================================================
 * 새마을 RPG 원정 - UI 도구
 * 픽셀 아이콘 / 키보드 메뉴 / 대화창 / 알림 / 모달
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { el, canvas } = RPG.util;
  const A = () => RPG.audio;

  /* ---------- 12x12 픽셀 아이콘 ---------- */
  const PAL = { k: "#1a1030", w: "#ffffff", s: "#c8d0ec", g: "#7c86b0", y: "#ffd34d", o: "#ff8a3c", r: "#ff4a5c", d: "#b02a48", b: "#4aa0ff", c: "#7ce8ff", n: "#5ad07c", m: "#2c8a54", p: "#a274ff", v: "#6a3cc8", t: "#8a5230", a: "#c88a50", i: "#ffb8d0" };
  const IC = {
    sword: ["..........ww", ".........wsw", "........wsw.", ".......wsw..", "......wsw...", ".yy..wsw....", "..yywsw.....", "...yyw......", "..tyyy......", ".tt..yy.....", "tt....y.....", "t..........."],
    skill: [".....y......", ".....yy.....", "....yyy.....", "yyyyywyyyyy.", ".yyywwwyyy..", "..yywwwyy...", "..yyywyyy...", ".yyyyyyyyy..", ".yyy...yyy..", "yyy.....yyy.", "y.........y.", "............"],
    ult: ["......ppp...", "....ppwwp...", "...pwwwp....", "..pwwwp.....", ".pwwwwpppp..", ".ppppwwwwp..", "....pwwwp...", "...pwwwp....", "...pwwp.....", "..pwwp......", "..pwp.......", "..pp........"],
    bag: ["....tttt....", "...t....t...", "...t....t...", "..aaaaaaaa..", ".aaaaaaaaaa.", ".aattaattaa.", ".aaaaaaaaaa.", ".aaayyyyaaa.", ".aaayttyaaa.", ".aaayyyyaaa.", ".tttttttttt.", "............"],
    guard: [".bbbbbbbbbb.", ".bccwwbbbbb.", ".bccwwbbbbb.", ".bccwwbbbbb.", ".bccwwbbbbb.", ".bccwwbbbbb.", ".bbcwwbbbbb.", "..bcwwbbbb..", "...bwwbbb...", "....bwbb....", ".....bb.....", "............"],
    ally: ["............", "..tt...tt...", ".tttt.tttt..", ".tiit.tiit..", ".tiit.tiit..", "..ii...ii...", ".rrrr.bbbb..", "rrrrrbbbbbb.", "rrrrrbbbbbb.", "rrrrrbbbbbb.", ".rr.rb.bbb..", "............"],
    run: ["......tt....", "......ii....", "....nnn.....", "...nnnnn....", "..n.nnn.n...", "....nnn..n..", "....bbb.....", "...bb.bb....", "..bb...bb...", ".bb.....b...", ".t......tt..", "............"],
    heart: ["............", "..rr...rr...", ".rwwr.rrrr..", "rwwrrrrrrrr.", "rwrrrrrrrrr.", "rrrrrrrrrrr.", ".rrrrrrrrr..", "..rrrrrrr...", "...rrrrr....", "....rrr.....", ".....r......", "............"],
    coin: ["...yyyyy....", "..yywwyyy...", ".yywyyyyoy..", ".ywyyooyyo..", ".ywyoyyyyo..", ".yyyoyyyyo..", ".yyyyooyyo..", ".yyyyyyyoo..", "..yyyyyoo...", "...ooooo....", "............", "............"],
    lock: ["...gggg.....", "..gg..gg....", "..g....g....", "..g....g....", ".yyyyyyyy...", ".ywyyyyyo...", ".yyykkyyo...", ".yyykkyyo...", ".yyyykyyo...", ".yyyyyyyo...", ".oooooooo...", "............"],
    map: ["............", "nn..aann..aa", "nnnnaannnnaa", "nnynaanrrnaa", "nyynaarnrnaa", "nyynaanrrnaa", "nnynaannnnaa", "nnnnaannynaa", "nn.naan.nnaa", "....aa....aa", "............", "............"],
    flag: [".t..........", ".trrrrrr....", ".trrwwrrrr..", ".trwwwwrrrr.", ".trrwwrrrr..", ".trrrrrr....", ".trr........", ".t..........", ".t..........", ".t..........", "ttt.........", "............"],
    star: [".....y......", ".....y......", "....yyy.....", "....ywy.....", "yyyyywyyyyy.", ".yyywwwyyy..", "...ywwwy....", "...yywyy....", "..yyyyyyy...", "..yy...yy...", ".y.......y..", "............"],
    crown: ["............", "y....y....y.", "yy..yyy..yy.", "yyy.ywy.yyy.", "yywyywyywyy.", "yyyyyyyyyyy.", "yyryybyyryy.", "yyyyyyyyyyy.", "ooooooooooo.", "............", "............", "............"],
    laurel: ["..n......n..", ".nn......nn.", "nn.n....n.nn", "n.nn....nn.n", ".nn......nn.", "nn.n....n.nn", "..nn....nn..", ".nn.n..n.nn.", "...nnnnnn...", "....nyyn....", ".....yy.....", "............"],
    wafer: ["...cccccc...", "..cwwccbcc..", ".cwcbccbccc.", "cwcbbbbbbbcc", "cccbccbccbcc", "cbbbbbbbbbbc", "cccbccbccbcc", "ccbbbbbbbbcc", ".ccbccbccbc.", "..ccccbccc..", "...cccccc...", "............"],
    flask: ["....www.....", "....sws.....", "....s.s.....", "....s.s.....", "...s...s....", "...snnns....", "..snnnnns...", "..snwnnns...", ".snnwnnnns..", ".snnnnnnns..", "..sssssss...", "............"],
    pot: ["............", "...w..w.....", "..w..w......", "...w..w.....", ".gggggggggg.", "grrryrrnrrrg", ".ggggggggg..", ".gsgggggg...", ".gsgggggg...", "..ggggggg...", "...ggggg....", "............"],
    rock: ["....gg......", "...gsgg.gg..", "...gsggsgg..", ".gggsggsgg..", ".gsgsggsgggg", ".gsgsggsggsg", ".gsgsggsggsg", ".gsgsggsggsg", ".gsgsggsggsg", ".gggggggggg.", "............", "............"],
    cup: ["...w..w.....", "..w..w......", "...w..w.....", "............", ".wwwwwwww...", ".wttttttwww.", ".wwwwwwww.w.", ".waaaaaaw.w.", ".waaaaaawww.", ".wwwwwwww...", "..wwwwww....", "............"],
    orange: ["......nn....", ".....tnnn...", "...ooooo....", "..owwoooo...", ".owwoooooo..", ".owooooooo..", ".ooooooooo..", ".oooooooao..", "..oooooaa...", "...ooaaa....", "............", "............"],
    brain: ["....iii.....", "..iiwiiiii..", ".iiwiidiiii.", ".iidiiidiii.", "iiiiddiiidii", "iidiiiddiiii", ".iiiidiiidi.", ".idiiiiidii.", "..iiidiiii..", "....iiid....", "......dd....", "............"],
    fist: ["............", "..aaaaaaa...", ".awawawawa..", ".aaaaaaaaa..", ".atatatataa.", ".aaaaaaaaaa.", "..aaaaaaaaa.", "..aaaaaaaa..", "...aaaaaa...", "...rrrrrr...", "...rwwrrr...", "............"],
    boot: ["...bbb......", "...bwb......", "...bwb......", "...bbb......", "...bwbb.....", "..bbwbbbb...", ".bbbbbbbbbb.", ".bwwbbbbbbb.", ".kkkkkkkkkk.", "y..y..y.....", "............", "............"],
    clover: ["....nnn.....", "...nnnnn....", "...nmnmn....", ".nn.nnn.nn..", "nnnnnmnnnnn.", "nnmnmmmnmnn.", "nnnnnmnnnnn.", ".nn.nmn.nn..", ".....m......", "......mm....", "............", "............"],
    shield2: ["...ssssss...", "..swwggggs..", ".swwggggggs.", ".swggnnggns.", ".swgnnnnngs.", ".swgnnnnngs.", ".ssggnnnggs.", "..sgggnggs..", "...sggggs...", "....sggs....", ".....ss.....", "............"],
    muscle: ["............", "...aaa......", "..awwaa.....", "..awaaa.....", "...aa.aa....", "..aa..aaaa..", "..aa.awaaaa.", "..aaaaaaaaa.", "...aaaaaaa..", ".....aaaa...", "............", "............"],
    skull: ["...wwwww....", "..wwwwwww...", ".wwwwwwwww..", ".wkkwwwkkw..", ".wkkwwwkkw..", ".wwwwkwwww..", "..wwwwwww...", "...wkwkw....", "...wkwkw....", "............", "............", "............"],
    sound: ["............", "....ww......", "...www..w...", ".wwwww...w..", ".wwwww.w..w.", ".wwwww..w.w.", ".wwwww..w.w.", ".wwwww.w..w.", ".wwwww...w..", "...www..w...", "....ww......", "............"],
    mute: ["............", "....gg......", "...ggg......", ".ggggg.r...r", ".ggggg..r.r.", ".ggggg...r..", ".ggggg...r..", ".ggggg..r.r.", ".ggggg.r...r", "...ggg......", "....gg......", "............"],
    book: ["............", ".pppppppppp.", ".pwwwwpwwwp.", ".pwggwpwggp.", ".pwwwwpwwwp.", ".pwggwpwggp.", ".pwwwwpwwwp.", ".pwggwpwggp.", ".pwwwwpwwwp.", ".vvvvvvvvvv.", "............", "............"],
    chest: ["............", "..tttttttt..", ".taaaaaaaat.", ".taaaaaaaat.", ".tttttttttt.", ".yyyykkyyyy.", ".taaayyaaat.", ".taaayyaaat.", ".taaaaaaaat.", ".tttttttttt.", "............", "............"],
    shop: ["............", ".rrwwrrwwrr.", ".rrwwrrwwrr.", ".rrwwrrwwrr.", "..wwwwwwww..", "..wccwwttw..", "..wccwwttw..", "..wwwwwtyw..", "..wwwwwttw..", ".gggggggggg.", "............", "............"],
    gear: [".....ss.....", "..s.ssss.s..", ".ssssssssss.", "..ssswwsss..", "..sswggwss..", "ssswg..gwsss", "ssswg..gwsss", "..sswggwss..", "..ssswwsss..", ".ssssssssss.", "..s.ssss.s..", ".....ss....."],
    zoom: ["...wwww.....", "..w....w....", ".w..cc..w...", ".w.c....w...", ".w......w...", ".w......w...", "..w....ww...", "...wwwwwww..", "........www.", ".........ww.", "............", "............"],
  };
  const urls = {};
  /** 아이콘 data URL */
  function iconURL(name) {
    if (urls[name]) return urls[name];
    const rows = IC[name] || IC.star, c = canvas(12, 12), x = c.getContext("2d");
    rows.forEach((r, j) => { for (let i = 0; i < 12; i++) if (PAL[r[i]]) { x.fillStyle = PAL[r[i]]; x.fillRect(i, j, 1, 1); } });
    return (urls[name] = c.toDataURL());
  }
  const icon = (name, cls = "") => `<img class="ic ${cls}" src="${iconURL(name)}" alt="" />`;
  const STAT_ICON = { intelligence: "brain", power: "sword", personality: "heart", strength: "muscle", stamina: "shield2", luck: "clover", agility: "boot" };
  const ITEM_ICON = { tteok: "heart", walnut: "star", energy: "ult", pill: "guard", gukbap: "pot" };
  const face = (id, ex = "", cls = "") => `<img class="face ${cls}" src="${RPG.portraitURL(id, ex)}" alt="" />`;

  /* ---------- 픽셀 창틀 (9조각 border-image) 을 CSS 변수로 등록 ---------- */
  function frame9(ol, bd, lo, sh, fill, fill2) {
    const n = 24, c = canvas(n, n), x = c.getContext("2d");
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const cx = Math.min(i, n - 1 - i), cy = Math.min(j, n - 1 - j), v = Math.min(cx, cy, cx + cy - 2); if (v < 0) continue;
      const dark = i > n - 1 - i + (j < n / 2 ? 99 : 0) || j > n / 2 + 8;
      x.fillStyle = v === 0 ? ol : v === 1 ? (dark ? lo : bd) : v === 2 ? sh : j > n / 2 ? fill2 || fill : fill; x.fillRect(i, j, 1, 1);
    }
    return `url(${c.toDataURL()})`;
  }
  const vars = {
    "--f-win": frame9("#0a0618", "#f2efff", "#8f88c8", "#0a0618", "#1a1440"),
    "--f-dark": frame9("#0a0618", "#5c549c", "#3a3470", "#0a0618", "#120d30"),
    "--f-btn": frame9("#0a0618", "#8f88e0", "#4a4298", "#2e2768", "#352d78", "#2c2566"),
    "--f-on": frame9("#0a0618", "#fff6c8", "#e0862c", "#ffd34d", "#ffc23c", "#ffab2c"),
    "--f-gold": frame9("#0a0618", "#fff0a8", "#b86a1c", "#7a3c10", "#c8741c", "#a8580f"),
    "--f-red": frame9("#0a0618", "#ffb0b8", "#8a1c3c", "#5c1028", "#d83050", "#b8244a"),
  };
  for (const k in vars) document.documentElement.style.setProperty(k, vars[k]);

  const root = () => document.getElementById("ui");
  function clear() { root().innerHTML = ""; }
  function mount(html, parent) { const n = typeof html === "string" ? el(html) : html; (parent || root()).appendChild(n); return n; }

  /**
   * 버튼 묶음을 방향키로 움직이고 확인/취소할 수 있게 함
   * o: { cols, onBack, start, onFocus } → 해제 함수
   */
  function menu(box, o = {}) {
    const list = () => [...box.querySelectorAll("button:not([disabled]),a[href]")].filter((b) => b.offsetParent !== null);
    let i = Math.max(0, o.start || 0);
    const focus = (n, quiet) => { const L = list(); if (!L.length) return; i = (n + L.length) % L.length; L[i].focus({ preventScroll: !!o.noScroll }); if (!quiet && A()) A().sfx("cursor"); if (o.onFocus) o.onFocus(L[i]); };
    const move = (dx, dy) => { // 화면 위치 기준으로 가장 가까운 버튼을 찾음
      const L = list(), cur = L.indexOf(document.activeElement) >= 0 ? document.activeElement : L[i]; if (!cur) return focus(0);
      const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best = null, bs = Infinity;
      for (const b of L) { if (b === cur) continue; const q = b.getBoundingClientRect(), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy, along = x * dx + y * dy, side = Math.abs(x * dy) + Math.abs(y * dx); if (along < 4) continue; const s = along + side * 2.4; if (s < bs) { bs = s; best = b; } }
      if (best) focus(L.indexOf(best));
    };
    const onOver = (e) => { const b = e.target.closest("button,a"); if (b && box.contains(b) && !b.disabled && document.activeElement !== b) { i = list().indexOf(b); if (o.onFocus) o.onFocus(b); } };
    box.addEventListener("pointerover", onOver);
    const off = RPG.input.on((a) => {
      if (!box.isConnected) { off(); return false; }
      if (a === "up") return move(0, -1), true; if (a === "down") return move(0, 1), true; if (a === "left") return move(-1, 0), true; if (a === "right") return move(1, 0), true;
      if (/^n[1-6]$/.test(a) && o.numbers !== false) { const L = list(), n = +a[1] - 1; if (L[n]) { L[n].focus(); L[n].click(); } return true; }
      if (a === "ok" || a === "ok2" || (a === "p1" && !o.versus) || (a === "p2" && !o.versus)) { const L = list(), b = L.includes(document.activeElement) ? document.activeElement : L[i]; if (b) b.click(); return true; }
      if (a === "back" && o.onBack) { if (A()) A().sfx("back"); o.onBack(); return true; }
      return false;
    });
    if (o.focus !== false) requestAnimationFrame(() => box.isConnected && focus(i, true));
    return () => { off(); box.removeEventListener("pointerover", onOver); };
  }

  /** 짧은 알림 */
  function toast(html, ms = 2200) {
    let w = document.querySelector(".toasts"); if (!w) w = mount('<div class="toasts" role="status"></div>', document.getElementById("game"));
    const t = mount(`<div class="toast win-frame">${html}</div>`, w); setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, ms);
  }

  /** 모달 창. build(box, close) 로 내용 구성 */
  function modal(title, build, o = {}) {
    return new Promise((res) => {
      const m = mount(`<div class="modal" role="dialog" aria-modal="true" aria-label="${title}"><div class="modal-box win-frame ${o.cls || ""}"><header><h2>${title}</h2>${o.noClose ? "" : '<button class="x" aria-label="닫기">X</button>'}</header><div class="modal-body"></div></div></div>`);
      let off = () => {};
      const close = (v) => { off(); m.remove(); res(v); };
      const x = m.querySelector(".x"); if (x) x.onclick = () => { A().sfx("back"); close(); };
      const re = () => { off(); off = menu(m.querySelector(".modal-box"), { onBack: o.noClose ? null : () => close(), ...(o.menu || {}) }); };
      build(m.querySelector(".modal-body"), close, re); re();
    });
  }
  const confirm = (title, text, yes = "예", no = "아니요") => modal(title, (b, close) => { b.innerHTML = `<p class="modal-text">${text}</p><div class="row end"><button class="btn-px" data-v="1">${yes}</button><button class="btn-px ghost" data-v="">${no}</button></div>`; b.querySelectorAll("button").forEach((k) => (k.onclick = () => { A().sfx(k.dataset.v ? "ok" : "back"); close(!!k.dataset.v); })); }, { noClose: true, cls: "small" });

  /**
   * 대화창. lines: [[화자, 문장, 표정], ...]  화자: 'n' 내레이션 / 캐릭터 id
   * 스킵 버튼으로 전체 넘기기 가능
   */
  function dialog(lines, o = {}) {
    return new Promise((res) => {
      const box = mount(`<div class="dlg"><button class="dlg-skip btn-px ghost">건너뛰기</button><div class="dlg-in"><div class="dlg-face"></div><div class="dlg-box win-frame"><b class="dlg-name"></b><p></p><i class="dlg-next" aria-hidden="true"></i></div></div></div>`);
      const p = box.querySelector("p"), nm = box.querySelector(".dlg-name"), fc = box.querySelector(".dlg-face"); let i = -1, full = "", n = 0, tm = 0, done = false;
      const end = () => { if (done) return; done = true; clearInterval(tm); off(); box.remove(); res(); };
      const show = () => {
        if (++i >= lines.length) return end();
        const [who, tx, ex] = lines[i]; full = tx; n = 0; p.textContent = ""; box.classList.remove("ready");
        box.classList.toggle("narr", who === "n"); box.classList.toggle("right", !!o.right && o.right === who);
        nm.textContent = who === "n" ? "" : RPG.nameOf(who); nm.style.color = who === "n" ? "" : RPG.colorOf(who); fc.innerHTML = who === "n" ? "" : face(who, ex || "");
        if (o.onLine) o.onLine(i, who);
        clearInterval(tm); tm = setInterval(() => { n++; p.textContent = full.slice(0, n); if (n % 2 && full[n - 1] !== " ") A().sfx(who === "goose" ? "type" : "type"); if (n >= full.length) { clearInterval(tm); box.classList.add("ready"); } }, 26);
        if (who === "goose") A().sfx("honk", 0.9 + Math.random() * 0.3);
      };
      const next = () => { if (n < full.length) { clearInterval(tm); n = full.length; p.textContent = full; box.classList.add("ready"); } else show(); };
      const off = RPG.input.on((a) => { if (a === "back") return end(), true; if (/^(ok|ok2|p1|p2|right|down)$/.test(a)) return next(), true; return a !== "mute"; });
      box.querySelector(".dlg-skip").onclick = (e) => { e.stopPropagation(); A().sfx("back"); end(); };
      box.onclick = next; show();
    });
  }

  RPG.ui = { icon, iconURL, face, STAT_ICON, ITEM_ICON, menu, mount, clear, root, toast, modal, confirm, dialog };
})();
