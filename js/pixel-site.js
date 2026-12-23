/* 사이트 페이지에서 게임의 픽셀 캐릭터를 재사용하는 연결 코드
 * 쓰는 법: <div data-pixel="캐릭터ID">이모지</div> 를 그린 뒤 window.sitePixels.scan() 호출
 *  - data-flip      : 왼쪽을 보게 함
 *  - data-pixel-host: 이 속성이 있는 조상에 마우스를 올리면 기뻐함
 * 먼저 js/game/core.js, pixel.js, sprites.js 를 불러와야 하며, 없으면 이모지가 그대로 보입니다. */
(function () {
  "use strict";
  const RPG = window.RPG;
  const ok = !!(RPG && RPG.sprite && RPG.designs);
  const W = 72, H = 80, FOOT_X = 36, FOOT_Y = 76, FRAME = 90;
  const actors = new Set();
  let timer = 0;

  const seen = ok && window.IntersectionObserver
    ? new IntersectionObserver((list) => list.forEach((e) => { const a = e.target.pixelActor; if (a) a.visible = e.isIntersecting; }), { rootMargin: "80px" })
    : null;

  function draw(a, t) {
    const happy = a.happy && !RPG.reducedMotion;
    a.g.clear();
    RPG.sprite.drawHuman(a.g, RPG.designs[a.id], happy ? RPG.POSE.victory : RPG.POSE.idle, FOOT_X, FOOT_Y - (happy ? Math.abs(Math.sin(t / 130)) * 4 : 0), 1, t + a.phase, { ex: a.happy ? "happy" : "" });
    a.g.bake();
    a.ctx.clearRect(0, 0, W, H);
    a.ctx.drawImage(a.g.cv, 0, 0);
  }

  function tick() {
    const t = performance.now();
    actors.forEach((a) => {
      if (!a.el.isConnected) { actors.delete(a); if (seen) seen.unobserve(a.el); return; }
      if (a.visible && !document.hidden) draw(a, t);
    });
    if (!actors.size) { clearInterval(timer); timer = 0; }
  }

  function attach(el) {
    const id = el.dataset.pixel;
    if (el.pixelActor || !RPG.designs[id]) return;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H; cv.setAttribute("aria-hidden", "true");
    if ("flip" in el.dataset) cv.style.transform = "scaleX(-1)";
    const a = { el, id, ctx: cv.getContext("2d"), g: new RPG.px.Grid(W, H), phase: actors.size * 370, visible: true, happy: false };
    el.pixelActor = a; el.textContent = ""; el.append(cv); el.classList.add("pixel-on");
    const host = el.closest("[data-pixel-host]");
    if (host) {
      const set = (v) => () => { a.happy = v; draw(a, performance.now()); };
      host.addEventListener("pointerenter", set(true)); host.addEventListener("pointerleave", set(false));
      host.addEventListener("focusin", set(true)); host.addEventListener("focusout", set(false));
    }
    draw(a, 0);
    actors.add(a);
    if (seen) seen.observe(el);
    // 움직임 줄이기 설정이면 한 장만 그림
    if (!timer && !RPG.reducedMotion) timer = setInterval(tick, FRAME);
  }

  window.sitePixels = {
    ready: ok,
    scan(root = document) { if (ok) root.querySelectorAll("[data-pixel]").forEach(attach); },
    /** 얼굴 그림 주소. 준비되지 않았으면 빈 문자열 */
    face: (id, ex) => (ok && RPG.designs[id] ? RPG.portraitURL(id, ex || "") : ""),
  };
})();
