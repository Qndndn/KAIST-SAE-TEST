/* =========================================================
 * KAIST 새마을 RPG - 메인 / 캐릭터 도감 페이지 로직
 * window.characters, window.STATS 및 공통 계산 함수만 사용합니다.
 * 원본 window.characters 배열은 변경하지 않습니다.
 * ========================================================= */
(function () {
  "use strict";

  const characters = Array.isArray(window.characters) ? window.characters : [];
  const statsMeta = Array.isArray(window.STATS) ? window.STATS : [];
  const MAX_TOTAL = statsMeta.length * 100;
  const GRADES = ["S", "A", "B", "C", "D"];

  const JOB_EMOJI_MAP = {
    대마법사: "🧙‍♂️",
    마법사: "🧙",
    철인: "🦾",
    치유사: "🧝‍♀️",
    암살자: "🥷",
    도박사: "🎲",
    수호자: "🛡️",
    번개술사: "⚡",
    용사: "🗡️",
    연금술사: "⚗️",
    파일럿: "🚀",
    전사: "⚔️",
    궁수: "🏹",
  };

  const state = {
    query: "",
    job: "all",
    grade: "all",
    sort: "default",
  };

  const elHeroStats = document.getElementById("hero-stats");
  const elGrid = document.getElementById("roster-grid");
  const elCount = document.getElementById("result-count");
  const elSearch = document.getElementById("search-input");
  const elClear = document.getElementById("clear-search");
  const elJobFilter = document.getElementById("job-filter");
  const elSort = document.getElementById("sort-select");
  const elGradeChips = document.getElementById("grade-chips");
  const elEmpty = document.getElementById("empty-state");
  const elReset = document.getElementById("reset-filters");

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getNickname(c) {
    return c.nickname || c.title || "";
  }

  function getJob(c) {
    if (c.job) return c.job;
    const text = (c.title || "").trim();
    if (!text) return "모험가";
    if (text.includes("·")) {
      return text.split("·")[0].trim();
    }
    return text;
  }

  function getFallbackEmoji(c) {
    if (c.emoji) return c.emoji;
    const job = getJob(c);
    return JOB_EMOJI_MAP[job] || "⚔️";
  }

  function getCharacterGrade(c) {
    return window.getGrade(window.getTotalStat(c), MAX_TOTAL || 1);
  }

  function renderAvatar(c) {
    const emoji = escapeHtml(getFallbackEmoji(c));
    if (c.image) {
      const alt = escapeHtml(`${c.name} 프로필`);
      return `<img src="${escapeHtml(c.image)}" alt="${alt}" loading="lazy" data-fallback="${emoji}" />`;
    }
    return emoji;
  }

  function renderHeroStats() {
    if (!elHeroStats) return;
    const totalCount = characters.length;
    const topChar = characters.reduce((best, cur) => {
      if (!best) return cur;
      return window.getTotalStat(cur) > window.getTotalStat(best) ? cur : best;
    }, null);
    const avgTotal = totalCount
      ? Math.round(
          characters.reduce((sum, c) => sum + window.getTotalStat(c), 0) / totalCount
        )
      : 0;
    const topTotal = topChar ? window.getTotalStat(topChar) : 0;
    const topGrade = topChar ? getCharacterGrade(topChar) : "-";

    elHeroStats.innerHTML = `
      <div class="hero-stat">
        <strong>${totalCount}명</strong>
        <span>등록된 용사</span>
      </div>
      <div class="hero-stat">
        <strong>${MAX_TOTAL}점</strong>
        <span>능력치 만점 (${statsMeta.length}종)</span>
      </div>
      <div class="hero-stat">
        <strong>${avgTotal}점</strong>
        <span>평균 종합 능력치</span>
      </div>
      <div class="hero-stat">
        <strong>${topChar ? escapeHtml(topChar.name) : "-"}</strong>
        <span>${topChar ? `최강 ${topTotal}점 · ${escapeHtml(topGrade)}등급` : "데이터 없음"}</span>
      </div>
    `;
  }

  function initControls() {
    // 직업 드롭다운 옵션 구성
    const jobs = Array.from(new Set(characters.map(getJob)));
    jobs.forEach((job) => {
      const opt = document.createElement("option");
      opt.value = job;
      opt.textContent = job;
      elJobFilter.appendChild(opt);
    });

    // 능력치별 정렬 옵션 추가
    statsMeta.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = `stat:${s.key}`;
      opt.textContent = `${s.icon} ${s.label} 높은순`;
      elSort.appendChild(opt);
    });

    // 등급별 필터 칩 구성
    const gradeCounts = GRADES.reduce((acc, g) => {
      acc[g] = characters.filter((c) => getCharacterGrade(c) === g).length;
      return acc;
    }, {});

    const chipItems = [
      { value: "all", label: "전체", count: characters.length, cls: "" },
      ...GRADES.map((g) => ({
        value: g,
        label: `${g}등급`,
        count: gradeCounts[g],
        cls: `grade-${g}`,
      })),
    ];

    elGradeChips.innerHTML = chipItems
      .map(
        (item) => `
        <button
          type="button"
          class="chip ${item.cls}${item.value === state.grade ? " active" : ""}"
          data-grade="${escapeHtml(item.value)}"
          aria-pressed="${item.value === state.grade}"
        >
          <span>${escapeHtml(item.label)}</span>
          <span class="chip-count">${item.count}</span>
        </button>`
      )
      .join("");
  }

  function getFilteredAndSorted() {
    const q = state.query.trim().toLowerCase();

    const filtered = characters.filter((c) => {
      const nickname = getNickname(c);
      const job = getJob(c);
      const grade = getCharacterGrade(c);

      if (state.job !== "all" && job !== state.job) return false;
      if (state.grade !== "all" && grade !== state.grade) return false;

      if (q) {
        const haystack = `${c.name} ${nickname} ${job}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === "default") return filtered;

    const copy = filtered.slice();
    if (state.sort === "total") {
      copy.sort((a, b) => window.getTotalStat(b) - window.getTotalStat(a));
    } else if (state.sort === "avg") {
      copy.sort((a, b) => window.getAverageStat(b) - window.getAverageStat(a));
    } else if (state.sort === "name") {
      copy.sort((a, b) => a.name.localeCompare(b.name, "ko"));
    } else if (state.sort.startsWith("stat:")) {
      const key = state.sort.slice(5);
      copy.sort((a, b) => (b.stats[key] || 0) - (a.stats[key] || 0));
    }
    return copy;
  }

  function attachImageFallbacks() {
    elGrid.querySelectorAll("img[data-fallback]").forEach((img) => {
      img.addEventListener(
        "error",
        () => {
          const span = document.createElement("span");
          span.textContent = img.dataset.fallback || "⚔️";
          img.replaceWith(span);
        },
        { once: true }
      );
    });
  }

  function renderCards() {
    const list = getFilteredAndSorted();

    elCount.innerHTML = `전체 ${characters.length}명 중 <b>${list.length}명</b> 표시`;
    elClear.hidden = state.query.length === 0;

    if (list.length === 0) {
      elGrid.innerHTML = "";
      elEmpty.hidden = false;
      return;
    }

    elEmpty.hidden = true;
    elGrid.innerHTML = list
      .map((c, i) => {
        const total = window.getTotalStat(c);
        const avg = window.getAverageStat(c);
        const grade = getCharacterGrade(c);
        const nickname = getNickname(c);
        const job = getJob(c);

        const statsHtml = statsMeta
          .map((s) => {
            const val = Number(c.stats?.[s.key] ?? 0);
            const width = Math.max(0, Math.min(100, val));
            return `
            <div class="mini-stat">
              <span class="stat-label">${escapeHtml(s.icon)} ${escapeHtml(s.label)}</span>
              <span class="bar"><i style="width:${width}%;background:${escapeHtml(s.color)}"></i></span>
              <b>${val}</b>
            </div>`;
          })
          .join("");

        return `
        <a
          class="card grade-card-${escapeHtml(grade)}"
          href="battle.html?id=${encodeURIComponent(c.id)}"
          id="card-${escapeHtml(c.id)}"
          style="animation-delay:${Math.min(i, 12) * 0.04}s"
          aria-label="${escapeHtml(c.name)} 상세 보기 및 대결하기"
        >
          <div class="card-top">
            <div class="card-avatar">${renderAvatar(c)}</div>
            <div class="card-meta">
              <h3>${escapeHtml(c.name)}</h3>
              <span class="card-nickname">${escapeHtml(nickname)}</span>
              <span class="job-tag">${escapeHtml(job)}</span>
            </div>
            <div class="grade-badge grade-${escapeHtml(grade)}" title="${escapeHtml(grade)}등급">${escapeHtml(grade)}</div>
          </div>
          <div class="mini-stats">${statsHtml}</div>
          <div class="card-foot">
            <div class="total-wrap">
              <strong>종합 ${total} / ${MAX_TOTAL}</strong>
              <small>평균 ${avg}점</small>
            </div>
            <span class="battle-cta">상세·대결하기 ▸</span>
          </div>
        </a>`;
      })
      .join("");

    attachImageFallbacks();
  }

  function syncGradeChipUI() {
    elGradeChips.querySelectorAll(".chip").forEach((btn) => {
      const active = btn.dataset.grade === state.grade;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function resetAllFilters() {
    state.query = "";
    state.job = "all";
    state.grade = "all";
    state.sort = "default";
    elSearch.value = "";
    elJobFilter.value = "all";
    elSort.value = "default";
    syncGradeChipUI();
    renderCards();
    elSearch.focus();
  }

  function bindEvents() {
    elSearch.addEventListener("input", (e) => {
      state.query = e.target.value;
      renderCards();
    });

    elClear.addEventListener("click", () => {
      state.query = "";
      elSearch.value = "";
      renderCards();
      elSearch.focus();
    });

    elJobFilter.addEventListener("change", (e) => {
      state.job = e.target.value;
      renderCards();
    });

    elSort.addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderCards();
    });

    elGradeChips.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      state.grade = btn.dataset.grade || "all";
      syncGradeChipUI();
      renderCards();
    });

    elReset.addEventListener("click", resetAllFilters);
  }

  renderHeroStats();
  initControls();
  bindEvents();
  renderCards();
})();
