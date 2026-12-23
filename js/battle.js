/* 대결 페이지: 능력치별 7라운드 비교, 많이 이긴 쪽 승리 */
(function () {
  "use strict";
  const chars = window.characters;
  const selA = document.getElementById("select-a");
  const selB = document.getElementById("select-b");
  const fA = document.getElementById("fighter-a");
  const fB = document.getElementById("fighter-b");
  const btn = document.getElementById("fight-btn");
  const log = document.getElementById("battle-log");
  const pixelLink = document.getElementById("pixel-link");

  const options = chars.map((c) => `<option value="${c.id}">${c.emoji} ${c.name}</option>`).join("");
  selA.innerHTML = options;
  selB.innerHTML = options;

  const paramId = new URLSearchParams(location.search).get("id");
  const first = window.getCharacterById(paramId) || chars[0];
  selA.value = first.id;
  selB.value = (chars.find((c) => c.id !== first.id) || first).id;

  function renderFighter(el, c) {
    el.classList.remove("winner", "loser");
    el.querySelector(".f-body").innerHTML = `
      <div class="f-emoji" data-pixel="${c.id}" ${el === fB ? "data-flip" : ""}>${c.emoji}</div>
      <h2>${c.name}</h2>
      <div class="f-title">${c.title} · 종합 ${window.getTotalStat(c)}</div>
      <div class="f-stats">${window.STATS.map((s) => `
        <div class="f-stat"><span>${s.icon} ${s.label}</span>
          <span class="bar"><i style="width:${c.stats[s.key]}%;background:${s.color}"></i></span>
          <b>${c.stats[s.key]}</b></div>`).join("")}
      </div>`;
  }

  function refresh() {
    renderFighter(fA, window.getCharacterById(selA.value));
    renderFighter(fB, window.getCharacterById(selB.value));
    pixelLink.href = `game.html?mode=versus&a=${encodeURIComponent(selA.value)}&b=${encodeURIComponent(selB.value)}`;
    if (window.sitePixels) window.sitePixels.scan();
    log.hidden = true;
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function fight() {
    const a = window.getCharacterById(selA.value);
    const b = window.getCharacterById(selB.value);
    refresh();
    btn.disabled = true;
    log.hidden = false;
    log.innerHTML = "";
    let wa = 0, wb = 0;

    for (const s of window.STATS) {
      const va = a.stats[s.key], vb = b.stats[s.key];
      if (va > vb) { wa++; fB.classList.add("hit"); }
      else if (vb > va) { wb++; fA.classList.add("hit"); }
      log.insertAdjacentHTML("beforeend", `
        <div class="log-row">
          <span class="${va > vb ? "win" : ""}">${va}</span>
          <span>${s.icon} ${s.label}</span>
          <span class="${vb > va ? "win" : ""}">${vb}</span>
        </div>`);
      await wait(380);
      fA.classList.remove("hit"); fB.classList.remove("hit");
    }

    let result;
    if (wa === wb) {
      const ta = window.getTotalStat(a), tb = window.getTotalStat(b);
      if (ta !== tb) ta > tb ? wa++ : wb++;
    }
    if (wa > wb) { result = `🏆 ${a.name} 승리! (${wa} : ${wb})`; fA.classList.add("winner"); fB.classList.add("loser"); }
    else if (wb > wa) { result = `🏆 ${b.name} 승리! (${wa} : ${wb})`; fB.classList.add("winner"); fA.classList.add("loser"); }
    else result = "🤝 무승부!";
    log.insertAdjacentHTML("beforeend", `<div class="log-result">${result}</div>`);
    btn.disabled = false;
  }

  selA.addEventListener("change", refresh);
  selB.addEventListener("change", refresh);
  btn.addEventListener("click", fight);
  refresh();
})();
