/* =========================================================
 * KAIST 새마을 RPG - 공통 데이터 & 계산 함수
 * 모든 페이지에서 공유합니다. (window 전역)
 * ========================================================= */

/** 능력치 키 → 표시 정보 */
window.STATS = [
  { key: "intelligence", label: "지능",   icon: "🧠", color: "#5cc8ff" },
  { key: "power",        label: "무력",   icon: "⚔️", color: "#ff5c7a" },
  { key: "personality",  label: "인성",   icon: "💖", color: "#ff9ee0" },
  { key: "strength",     label: "근력",   icon: "💪", color: "#ffa24c" },
  { key: "stamina",      label: "지구력", icon: "🛡️", color: "#6ee7a8" },
  { key: "luck",         label: "운",     icon: "🍀", color: "#b4f05c" },
  { key: "agility",      label: "민첩성", icon: "⚡", color: "#c79bff" },
];

/** 캐릭터 목록 (능력치 0~100) */
window.characters = [
  { id: "c01", name: "김카이", title: "전산학부 대마법사", emoji: "🧙‍♂️",
    stats: { intelligence: 98, power: 42, personality: 75, strength: 38, stamina: 60, luck: 70, agility: 55 } },
  { id: "c02", name: "이새마", title: "기계공학 철인",     emoji: "🦾",
    stats: { intelligence: 72, power: 88, personality: 66, strength: 95, stamina: 90, luck: 45, agility: 60 } },
  { id: "c03", name: "박을동", title: "생명과학 치유사",   emoji: "🧝‍♀️",
    stats: { intelligence: 85, power: 35, personality: 97, strength: 40, stamina: 72, luck: 80, agility: 65 } },
  { id: "c04", name: "최도전", title: "산업디자인 암살자", emoji: "🥷",
    stats: { intelligence: 70, power: 82, personality: 58, strength: 64, stamina: 68, luck: 62, agility: 97 } },
  { id: "c05", name: "정행운", title: "수리과학 도박사",   emoji: "🎲",
    stats: { intelligence: 90, power: 40, personality: 70, strength: 45, stamina: 55, luck: 99, agility: 72 } },
  { id: "c06", name: "한철벽", title: "건설환경 수호자",   emoji: "🛡️",
    stats: { intelligence: 60, power: 75, personality: 85, strength: 88, stamina: 98, luck: 50, agility: 42 } },
  { id: "c07", name: "윤번개", title: "전기전자 번개술사", emoji: "⚡",
    stats: { intelligence: 88, power: 70, personality: 62, strength: 50, stamina: 64, luck: 66, agility: 92 } },
  { id: "c08", name: "강용사", title: "물리학과 용사",     emoji: "🗡️",
    stats: { intelligence: 82, power: 90, personality: 80, strength: 78, stamina: 76, luck: 58, agility: 74 } },
  { id: "c09", name: "서미소", title: "화학과 연금술사",   emoji: "⚗️",
    stats: { intelligence: 92, power: 48, personality: 88, strength: 42, stamina: 58, luck: 75, agility: 60 } },
  { id: "c10", name: "오근성", title: "항공우주 파일럿",   emoji: "🚀",
    stats: { intelligence: 86, power: 66, personality: 70, strength: 70, stamina: 80, luck: 62, agility: 88 } },
];

/** 능력치 합계 */
window.getTotalStat = function (character) {
  return window.STATS.reduce((sum, s) => sum + (character.stats[s.key] || 0), 0);
};

/** 능력치 평균 (소수 1자리) */
window.getAverageStat = function (character) {
  return Math.round((window.getTotalStat(character) / window.STATS.length) * 10) / 10;
};

/** id로 캐릭터 찾기 */
window.getCharacterById = function (id) {
  return window.characters.find((c) => c.id === id) || null;
};

/** 점수 → 등급 */
window.getGrade = function (value, max = 100) {
  const r = value / max;
  if (r >= 0.9) return "S";
  if (r >= 0.8) return "A";
  if (r >= 0.7) return "B";
  if (r >= 0.6) return "C";
  return "D";
};
