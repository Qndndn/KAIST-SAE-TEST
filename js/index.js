/* 메인 페이지: 캐릭터 로스터 렌더링 */
(function () {
  "use strict";
  const grid = document.getElementById("roster-grid");
  const pixels = window.sitePixels;

  grid.innerHTML = window.characters
    .map((c, i) => {
      const total = window.getTotalStat(c);
      const id = encodeURIComponent(c.id), face = pixels ? pixels.face(c.id) : "";
      const grade = window.getGrade(total, window.STATS.length * 100);
      const stats = window.STATS.map(
        (s) => `
        <div class="mini-stat">
          <span>${s.icon} ${s.label}</span>
          <span class="bar"><i style="width:${c.stats[s.key]}%;background:${s.color}"></i></span>
          <b>${c.stats[s.key]}</b>
        </div>`
      ).join("");
      return `
      <article class="card" id="card-${c.id}" style="animation-delay:${i * 0.05}s">
        <div class="card-top">
          <div class="card-emoji">${face ? `<img src="${face}" alt="" />` : c.emoji}</div>
          <div><h3>${c.name}</h3><small>${c.title.split(" · ").map((t) => `<span>${t}</span>`).join(" ")}</small></div>
          <div class="card-grade">${grade}</div>
        </div>
        <div class="mini-stats">${stats}</div>
        <div class="card-foot">
          <span>종합 ${total}</span>
          <a class="card-sub" href="battle.html?id=${id}" aria-label="${c.name} 능력치 대결">능력치 대결</a>
          <a class="card-go" href="game.html?hero=${id}" aria-label="${c.name} 캐릭터로 원정 출발">원정 출발 ▸</a>
        </div>
      </article>`;
    })
    .join("");

  // 첫 화면에 늘어선 픽셀 캐릭터. 누르면 그 캐릭터로 원정을 시작
  if (pixels && pixels.ready) {
    document.getElementById("lineup").innerHTML = window.characters
      .map((c) => `<a href="game.html?hero=${encodeURIComponent(c.id)}" data-pixel-host aria-label="${c.name} 캐릭터로 원정 출발"><span class="lineup-pix" data-pixel="${c.id}"></span><b>${c.name}</b></a>`)
      .join("");
    pixels.scan();
  }
})();
