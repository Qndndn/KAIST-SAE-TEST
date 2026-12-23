/* =========================================================
 * 새마을 RPG 원정 - 시작점
 * 주소로 바로 들어오기: game.html?hero=ID · game.html?mode=versus&a=ID&b=ID
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const q = new URLSearchParams(location.search);
  const known = (id) => (RPG.ORDER.includes(id) ? id : undefined);

  /** 픽셀 폰트를 잠깐 기다림. 늦거나 오프라인이면 기본 글꼴로 시작 */
  function fonts() {
    const link = document.getElementById("pixel-font");
    if (!link || !document.fonts || !document.fonts.load) return Promise.resolve();
    const css = new Promise((r) => { if (link.sheet) r(); else { link.addEventListener("load", r); link.addEventListener("error", r); } });
    const all = css.then(() => { link.media = "all"; return Promise.all(["16px Galmuri11", "700 16px Galmuri11", "20px Galmuri14"].map((f) => document.fonts.load(f, "새마을").catch(() => {}))); });
    return Promise.race([all, new Promise((r) => setTimeout(r, 1800))]);
  }

  async function boot() {
    RPG.screen.init(document.getElementById("screen"));
    await fonts();
    RPG.start();
    if (q.get("mode") === "versus") RPG.go("versus", { a: known(q.get("a")), b: known(q.get("b")) });
    else if (known(q.get("hero"))) RPG.go("select", { hero: q.get("hero") });
    else RPG.go("title");
    // 지도는 굽는 데 시간이 걸리므로 첫 화면이 뜬 뒤 한가할 때 미리 준비
    const saved = RPG.game.load(), idle = window.requestIdleCallback || ((f) => setTimeout(f, 700));
    setTimeout(() => idle(() => { if (saved) { RPG.game.S = RPG.game.S || saved; RPG.prepareMap(RPG.game.owner()); } }), 1200);
  }

  boot().catch((e) => {
    console.error(e);
    document.getElementById("ui").innerHTML = '<div class="noscript"><p>게임을 불러오지 못했습니다. 새로고침해 주세요.<br/><br/><a class="btn-px" href="index.html">사이트로 돌아가기</a></p></div>';
    document.querySelector(".fade").classList.remove("on");
  });
})();
