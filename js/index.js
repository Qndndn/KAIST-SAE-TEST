/* 메인 페이지: 캐릭터 로스터 렌더링 */
(function () {
  "use strict";
  const grid = document.getElementById("roster-grid");

  grid.innerHTML = window.characters
    .map((c, i) => {
      const total = window.getTotalStat(c);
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
      <a class="card" href="battle.html?id=${encodeURIComponent(c.id)}" id="card-${c.id}" style="animation-delay:${i * 0.05}s">
        <div class="card-top">
          <div class="card-emoji">${c.emoji}</div>
          <div><h3>${c.name}</h3><small>${c.title}</small></div>
          <div class="card-grade">${grade}</div>
        </div>
        <div class="mini-stats">${stats}</div>
        <div class="card-foot"><span>종합 ${total}</span><span>대결하기 ▸</span></div>
      </a>`;
    })
    .join("");
})();
