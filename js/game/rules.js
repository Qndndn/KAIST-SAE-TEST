/* =========================================================
 * 새마을 RPG 원정 - 전투 규칙 (화면과 무관한 순수 계산)
 * 7개 능력치가 모두 전투에서 쓰입니다. (world.js 의 STAT_USE 참고)
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  const { HEROES, MOBS } = RPG.data;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const MAX_SP = 6;
  /** 원정 상대 보정 : 체력 배율과 지역 주인, 최종 보스의 피해 배율 (자유 대전에는 적용 안 됨) */
  const FOE = { mobHp: 0.55, bossHp: 1.6, finalHp: 4.4, atk: 1.18 };
  /** 패시브 수치 : 호위 로봇의 추가 사격 위력, 멀티버스 분신이 나올 확률 */
  const ROBOT_POW = 0.38, CLONE_P = 0.25;
  /**
   * 능력치 → 전투 환산값. 50 → 87.5, 100 → 100 (비율 1.14배)
   * 공격, 체력, 속도, 브레이크가 모두 능력치를 쓰므로 격차가 여러 번 곱해진다. 그래서 한 번의 격차는 작게 잡는다.
   * 특훈으로 올린 몫은 깎지 않아서, 능력치가 낮은 캐릭터도 키우면 따라잡는다.
   */
  const eff = (base, train = 0) => 75 + 0.25 * base + 0.55 * train;
  const lvF = (lv) => 1 + 0.085 * (lv - 1);

  /**
   * 전투 유닛 생성
   * o: { boss, train:{능력치:+n}, relics:Set, side }
   */
  function makeUnit(id, lv, o = {}) {
    const H = HEROES[id], M = MOBS[id], base = H ? window.getCharacterById(id).stats : M.stats, stats = {}, p = {};
    for (const k in base) { const n = (o.train && o.train[k]) || 0; stats[k] = base[k] + n; p[k] = eff(base[k], n); }
    const relics = o.relics || new Set(), mob = !!M && !M.boss;
    let hp = (150 + 2.6 * p.stamina) * lvF(lv);
    hp *= M && M.final ? FOE.finalHp : o.boss ? FOE.bossHp : mob ? FOE.mobHp : 1;
    if (relics.has("jeju")) hp *= 1.12;
    return {
      id, lv, stats, p, side: o.side || 0, relics, mob, boss: !!o.boss || !!(M && M.boss), final: !!(M && M.final), hero: !!H,
      name: RPG.nameOf(id), maxHp: Math.round(hp), hp: Math.round(hp),
      sp: Math.min(MAX_SP, 3 + (relics.has("gangneung") ? 2 : 0)), gauge: 0,
      brk: 0, maxBrk: (mob ? 42 : M && M.final ? 130 : 78), broken: false,
      status: {}, shield: 0, passive: H ? H.passive.id : null, skills: (H || M).skills, ult: (H || M).ult || null,
      av: 0, turns: 0, plotUsed: false, enraged: false,
    };
  }

  const atkOf = (u, type) => (type === "mag" ? 0.8 * u.p.intelligence + 0.2 * u.p.luck : 0.65 * u.p.power + 0.35 * u.p.strength);
  const defOf = (u, type) => (type === "mag" ? 0.6 * u.p.personality + 0.4 * u.p.intelligence : 0.65 * u.p.stamina + 0.35 * u.p.strength);
  const critOf = (u) => clamp(0.04 + u.stats.luck * 0.0016 + (u.passive === "yield" ? 0.1 : 0) + (u.relics.has("daegu") ? 0.1 : 0), 0, 0.75);
  const speedOf = (u) => (12 + u.p.agility + u.lv * 0.6) * (u.status.slow ? 0.68 : 1) * (u.status.spdUp ? 1.35 : 1) * (u.enraged ? 1.12 : 1) * (u.passive === "caffeine" ? 1.08 : 1);
  /** 패링 판정 폭(ms) : 민첩성이 높을수록 넓음 */
  const parryWindow = (u) => (74 + u.p.agility * 0.46) * (RPG.options && RPG.options.assist ? 1.7 : 1);

  /**
   * 1타 피해 계산
   * o.q: 공격 판정(perfect/good/miss/auto) · o.d: 방어 판정(parry/guard/none) · o.mul · o.rnd
   */
  function damage(a, t, s, o = {}) {
    const rnd = o.rnd || Math.random, lA = lvF(a.lv), lT = lvF(t.lv);
    let A = atkOf(a, s.type) * lA, D = defOf(t, s.type) * lT;
    if (a.status.atkUp) A *= 1.28; if (a.enraged) A *= 1.12;
    if (t.status.defUp) D *= 1.4; if (t.status.defDown) D *= 0.66;
    if (s.pierce) D *= 1 - s.pierce;
    let v = 0.42 * A * s.pow * ((2 * A) / (A + D));
    const crit = o.q === "perfect" ? rnd() < critOf(a) * 1.6 + 0.05 : rnd() < critOf(a);
    if (crit) v *= 1.55 + (a.passive === "yield" ? 0.2 : 0);
    v *= o.q === "perfect" ? 1.3 : o.q === "good" ? 1.12 : o.q === "miss" ? 0.86 : 1;
    if (s.exec && t.hp / t.maxHp <= 0.35) v *= 1 + s.exec;
    if (a.passive === "grit" && a.hp / a.maxHp <= 0.5) v *= 1.25;
    if (t.passive === "grit" && t.hp / t.maxHp <= 0.5) v *= 0.7;
    if (a.relics.has("seoul")) v *= 1.1; if (t.relics.has("changwon")) v *= 0.9;
    if (a.boss) v *= FOE.atk;
    if (t.broken) v *= 1.4; if (t.guarding) v *= 0.55;
    if (o.d === "guard") v *= o.ult ? 0.72 : 0.5;
    if (o.d === "parry") v *= o.ult ? 0.4 : 0;
    v *= (o.mul || 1) * (0.94 + rnd() * 0.12);
    return { dmg: o.d === "parry" && !o.ult ? 0 : Math.max(1, Math.round(v)), crit: crit && o.d !== "parry" };
  }

  /** 피해 적용. 돌려주는 값: { hp, shield, ko, plot, broke } */
  function applyDamage(a, t, dmg, s, o = {}) {
    const r = { dmg, absorbed: 0, ko: false, plot: false, broke: false };
    if (t.shield > 0 && dmg > 0) { r.absorbed = Math.min(t.shield, dmg); t.shield -= r.absorbed; dmg -= r.absorbed; }
    if (dmg >= t.hp) {
      if (t.passive === "plot" && !t.plotUsed) { t.plotUsed = true; r.plot = true; t.hp = Math.max(1, Math.round(t.maxHp * 0.05)); t.status.atkUp = 4; }
      else { t.hp = 0; r.ko = true; }
    } else t.hp -= dmg;
    if (o.d === "parry") { addGauge(t, 12); t.sp = Math.min(MAX_SP, t.sp + (o.first ? 1 : 0)); if (a && a.hp > 0) r.broke = addBreak(a, 9, t); }
    else { addGauge(t, 6 + Math.min(14, (dmg / t.maxHp) * 60)); if (!r.ko && a) r.broke = addBreak(t, 13 * Math.sqrt(s.pow || 1) * (s.brk || 1) * (o.q === "perfect" ? 1.45 : 1) * (o.d === "guard" ? 0.6 : 1), a); }
    return r;
  }
  function addBreak(t, v, a) {
    if (t.broken) return false;
    t.brk += v * (0.6 + ((a && a.p.strength) || 90) / 160) * (a && a.relics.has("gwangju") ? 1.35 : 1);
    if (t.brk >= t.maxBrk) { t.brk = t.maxBrk; t.broken = true; return true; }
    return false;
  }
  function addGauge(u, v) { if (!u.ult) return; u.gauge = clamp(u.gauge + v * (0.75 + u.stats.personality / 260), 0, 100); }

  /** 자신에게 거는 효과. 돌려주는 값: 회복량 */
  function applySelf(u, self) {
    let healed = 0;
    if (self.cleanse) for (const k of ["burn", "poison", "slow", "defDown", "stun"]) delete u.status[k];
    if (self.heal) { const v = Math.round(u.maxHp * self.heal * (0.85 + u.stats.personality / 500)); healed = Math.min(v, u.maxHp - u.hp); u.hp += healed; }
    if (self.shield) u.shield = Math.max(u.shield, Math.round(u.maxHp * self.shield));
    for (const k of ["atkUp", "defUp", "spdUp", "regen"]) if (self[k]) u.status[k] = Math.max(u.status[k] || 0, self[k] + 1);
    if (self.sp) u.sp = Math.min(MAX_SP, u.sp + self.sp);
    if (self.gauge) u.gauge = clamp(u.gauge + self.gauge, 0, 100);
    return healed;
  }
  function applyStatus(t, st, rnd = Math.random) {
    if (!st || t.hp <= 0) return null;
    let [k, p, n] = st;
    if (t.boss && k === "stun") p *= 0.55;
    if (rnd() > p * (1.12 - t.stats.personality / 800)) return null;
    t.status[k] = Math.max(t.status[k] || 0, n + (k === "stun" ? 0 : 1));
    return k;
  }

  /** 턴 시작 처리. 돌려주는 값: [{type, value}] / skip 여부 */
  function startTurn(u) {
    const ev = []; let skip = false;
    u.guarding = false; u.turns++;
    const heal = (r) => { const v = Math.min(Math.round(u.maxHp * r), u.maxHp - u.hp); if (v > 0) { u.hp += v; ev.push({ type: "heal", value: v }); } };
    const dot = (k, r) => { const v = Math.max(1, Math.min(u.hp - 1, Math.round(u.maxHp * r))); if (u.hp > 1) { u.hp -= v; ev.push({ type: k, value: v }); } };
    if (u.status.burn) dot("burn", u.boss ? 0.035 : 0.055);
    if (u.status.poison) dot("poison", u.boss ? 0.04 : 0.06);
    if (u.status.regen) heal(0.08);
    if (u.passive === "philosopher") { heal(0.02); addGauge(u, 3); }
    if (u.passive === "island") heal(0.04);
    if (u.relics.has("dongducheon")) heal(0.03);
    if (u.relics.has("incheon")) u.gauge = clamp(u.gauge + 5, 0, 100);
    if (u.passive === "caffeine") u.sp = Math.min(MAX_SP, u.sp + 1);
    if (u.broken) { skip = "broken"; u.broken = false; u.brk = 0; }
    else if (u.status.stun) { skip = "stun"; }
    for (const k in u.status) { u.status[k]--; if (u.status[k] <= 0) delete u.status[k]; }
    return { ev, skip };
  }

  /* ---------- 행동 순서 : 속도만큼 게이지가 차서 100에 먼저 닿는 쪽 ---------- */
  function nextTurn(units) {
    const alive = units.filter((u) => u.hp > 0);
    let best = null, bt = Infinity;
    for (const u of alive) { const t = (100 - u.av) / speedOf(u); if (t < bt) { bt = t; best = u; } }
    for (const u of alive) u.av += speedOf(u) * bt;
    best.av = 0;
    return best;
  }
  function preview(units, n = 6) {
    const s = units.filter((u) => u.hp > 0).map((u) => ({ u, av: u.av, v: speedOf(u) })), out = [];
    for (let i = 0; i < n && s.length; i++) { let b = s[0], bt = Infinity; for (const q of s) { const t = (100 - q.av) / q.v; if (t < bt) { bt = t; b = q; } } s.forEach((q) => (q.av += q.v * bt)); b.av = 0; out.push(b.u); }
    return out;
  }

  /* ---------- 상대 AI ---------- */
  const BASIC = { id: "basic", name: "공격", type: "phys", pow: 0.92, hits: 1, qte: "ring", basic: true };
  function chooseAI(u, foe, rnd = Math.random) {
    if (u.ult && u.gauge >= 100) return { kind: "ult", skill: u.ult };
    if (u.mob || u.final) { const s = u.skills[(rnd() * u.skills.length) | 0]; return { kind: "skill", skill: s, free: true }; }
    const can = u.skills.filter((s) => s.sp <= u.sp), hp = u.hp / u.maxHp;
    const heal = can.find((s) => s.self && s.self.heal >= 0.2); if (heal && hp < 0.42 && rnd() < 0.7) return { kind: "skill", skill: heal };
    const buff = can.find((s) => s.self && ((s.self.atkUp && !u.status.atkUp) || (s.self.shield && u.shield <= 0))); if (buff && rnd() < 0.34) return { kind: "skill", skill: buff };
    const atk = can.filter((s) => s.type === "phys" || s.type === "mag");
    if (atk.length && rnd() < 0.72) { atk.sort((a, b) => b.pow * b.hits - a.pow * a.hits); return { kind: "skill", skill: rnd() < 0.62 ? atk[0] : atk[(rnd() * atk.length) | 0] }; }
    return { kind: "attack", skill: BASIC };
  }

  /* ---------- 성장 ---------- */
  const needExp = (lv) => 46 + 24 * (lv - 1);
  const expOf = (id, lv, boss) => Math.round(boss ? 84 + 34 * lv : 26 + 13 * lv);
  const MAX_LV = 30, trainCost = (n) => 40 + 25 * n;

  RPG.rules = { MAX_SP, FOE, ROBOT_POW, CLONE_P, BASIC, makeUnit, damage, applyDamage, applySelf, applyStatus, addGauge, addBreak, startTurn, nextTurn, preview, chooseAI, atkOf, defOf, critOf, speedOf, parryWindow, needExp, expOf, MAX_LV, trainCost, lvF };
})();
