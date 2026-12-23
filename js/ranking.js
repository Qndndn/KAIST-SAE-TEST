/* =========================================================
 * 랭킹 페이지 로직
 * - window.characters 원본은 절대 변경하지 않음 (복사 후 정렬)
 * - 동점자는 공동 순위 (1, 1, 3 방식)
 * ========================================================= */
(function () {
  "use strict";

  const TOTAL = { key: "total", label: "종합", icon: "👑", color: "#ffd34d" };
  const TABS = [TOTAL, ...window.STATS];

  const tabsEl = document.getElementById("rank-tabs");
  const podiumEl = document.getElementById("podium");
  const listEl = document.getElementById("rank-list");

  /** 탭 기준 점수 */
  function getScore(character, key) {
    return key === "total" ? window.getTotalStat(character) : character.stats[key] || 0;
  }

  /** 점수의 최대값 (게이지/등급용) */
  function getMax(key) {
    return key === "total" ? window.STATS.length * 100 : 100;
  }

  /** 정렬 + 공동 순위 계산 (원본 불변) */
  function buildRanking(key) {
    const sorted = window.characters
      .map((c) => ({ character: c, score: getScore(c, key) }))
      .sort((a, b) => b.score - a.score || a.character.name.localeCompare(b.character.name, "ko"));

    let prevScore = null;
    let prevRank = 0;
    return sorted.map((entry, i) => {
      const rank = entry.score === prevScore ? prevRank : i + 1;
      prevScore = entry.score;
      prevRank = rank;
      return { ...entry, rank };
    });
  }

  function battleUrl(id) {
    return "battle.html?id=" + encodeURIComponent(id);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])
    );
  }

  function isTied(ranking, entry) {
    return ranking.filter((e) => e.rank === entry.rank).length > 1;
  }

  /* ---------- 렌더링 ---------- */
  function renderTabs(activeKey) {
    tabsEl.innerHTML = TABS.map(
      (t) => `
      <button class="rank-tab${t.key === activeKey ? " active" : ""}"
              id="tab-${t.key}" role="tab" data-key="${t.key}"
              aria-selected="${t.key === activeKey}"
              style="--tab-color:${t.color}">
        <span class="tab-icon">${t.icon}</span><span>${t.label}</span>
      </button>`
    ).join("");
  }

  function renderPodium(ranking, tab) {
    // 시상대 자리: 상위 3개 항목 (공동순위여도 메달 색은 순위 기준)
    const top = ranking.slice(0, 3);
    const max = getMax(tab.key);
    const medal = (rank) => (rank === 1 ? "gold" : rank === 2 ? "silver" : "bronze");
    const order = [1, 0, 2]; // 2위 - 1위 - 3위 배치

    podiumEl.innerHTML = order
      .filter((i) => top[i])
      .map((i) => {
        const e = top[i];
        const c = e.character;
        const m = medal(e.rank);
        return `
        <a class="podium-spot ${m} place-${i + 1}" href="${battleUrl(c.id)}"
           id="podium-${c.id}" style="animation-delay:${0.1 + (2 - i) * 0.12}s"
           aria-label="${e.rank}위 ${escapeHtml(c.name)} 대결 페이지로 이동">
          ${e.rank === 1 ? '<div class="crown">👑</div>' : ""}
          <div class="avatar"><span>${c.emoji}</span></div>
          <div class="p-name">${escapeHtml(c.name)}</div>
          <div class="p-title">${escapeHtml(c.title)}</div>
          <div class="p-score">${tab.icon} ${e.score}<small> / ${max}</small></div>
          <div class="pedestal">
            <span class="p-rank">${e.rank}</span>
            ${isTied(ranking, e) ? '<span class="tie">공동</span>' : ""}
          </div>
        </a>`;
      })
      .join("");
  }

  function renderList(ranking, tab) {
    const max = getMax(tab.key);
    const rest = ranking.slice(3);
    listEl.innerHTML = rest
      .map((e, idx) => {
        const c = e.character;
        const pct = Math.round((e.score / max) * 100);
        const grade = window.getGrade(e.score, max);
        return `
        <li class="rank-row" style="animation-delay:${0.35 + idx * 0.05}s">
          <a href="${battleUrl(c.id)}" id="row-${c.id}">
            <span class="r-rank">${e.rank}${isTied(ranking, e) ? '<em>공동</em>' : ""}</span>
            <span class="r-char">
              <span class="r-avatar">${c.emoji}</span>
              <span class="r-info">
                <strong>${escapeHtml(c.name)}</strong>
                <small>${escapeHtml(c.title)}</small>
              </span>
            </span>
            <span class="r-score">
              <span class="bar"><i style="width:${pct}%;background:${tab.color}"></i></span>
              <b>${e.score}</b>
              <span class="grade g-${grade}">${grade}</span>
            </span>
          </a>
        </li>`;
      })
      .join("") || '<li class="empty">표시할 순위가 없습니다.</li>';
  }

  function select(key) {
    const tab = TABS.find((t) => t.key === key) || TOTAL;
    const ranking = buildRanking(tab.key);
    document.body.style.setProperty("--theme", tab.color);
    renderTabs(tab.key);
    renderPodium(ranking, tab);
    renderList(ranking, tab);
    history.replaceState(null, "", "#" + tab.key);
  }

  tabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".rank-tab");
    if (btn) select(btn.dataset.key);
  });

  select(location.hash.slice(1) || "total");
})();
