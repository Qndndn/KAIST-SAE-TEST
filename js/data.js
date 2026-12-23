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

/** 캐릭터 목록 (능력치 0~100). title 형식: "소속(학과나 지역) · 꾸밈말 + 별명" */
window.characters = [
  { id: "lsc", name: "이승찬", title: "반도체시스템공학과 · 사유하는 철인", emoji: "🌌",
    stats: { intelligence: 100, power: 100, personality: 100, strength: 100, stamina: 100, luck: 100, agility: 100 } },
  { id: "khj", name: "권효진", title: "전산학부 · 얼음빛 전략가", emoji: "👑",
    stats: { intelligence: 99, power: 97, personality: 98, strength: 96, stamina: 97, luck: 99, agility: 98 } },
  { id: "csh", name: "최세현", title: "반도체시스템공학과 · 빈틈없는 승부사", emoji: "💎",
    stats: { intelligence: 92, power: 85, personality: 88, strength: 84, stamina: 86, luck: 85, agility: 87 } },
  { id: "ssh", name: "송수환", title: "바이오및뇌공학과 · 유쾌한 발명가", emoji: "🤖",
    stats: { intelligence: 97, power: 80, personality: 70, strength: 72, stamina: 82, luck: 78, agility: 75 } },
  { id: "kjw", name: "김지원", title: "동두천 · 끈질긴 도전자", emoji: "🙂",
    stats: { intelligence: 55, power: 48, personality: 60, strength: 50, stamina: 52, luck: 47, agility: 53 } },
  { id: "jjh", name: "정재홍", title: "광주 · 우직한 버팀목", emoji: "😐",
    stats: { intelligence: 52, power: 55, personality: 50, strength: 56, stamina: 49, luck: 51, agility: 48 } },
  { id: "oys", name: "오윤서", title: "강릉 · 활기찬 파도잡이", emoji: "🙂",
    stats: { intelligence: 54, power: 45, personality: 58, strength: 46, stamina: 55, luck: 53, agility: 56 } },
  { id: "jhs", name: "정희석", title: "제주 · 느긋한 바람지기", emoji: "😶",
    stats: { intelligence: 50, power: 52, personality: 54, strength: 53, stamina: 51, luck: 55, agility: 50 } },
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
