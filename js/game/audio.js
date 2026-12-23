/* =========================================================
 * 새마을 RPG 원정 - 칩튠 사운드 (WebAudio, 음원 파일 없음)
 * 음악: 펄스 2채널 + 삼각파 베이스 + 노이즈 드럼 시퀀서
 * 지도/엔딩 테마는 전통 민요 '아리랑'(저작권 소멸)의 8비트 편곡, 나머지는 창작곡
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;
  let ac = null, master, music, sfx, noiseBuf, waves = {};
  const NOTE = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
  const freq = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const midi = (s) => { const m = /^([A-G]#?)(\d)$/.exec(s); return m ? NOTE[m[1]] + (+m[2] + 1) * 12 : null; };

  function pulse(duty) {
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) { re[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty) * 1; im[i] = 0; }
    return ac.createPeriodicWave(re, im);
  }
  function init() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    master = ac.createGain(); music = ac.createGain(); sfx = ac.createGain();
    music.gain.value = 0.34; sfx.gain.value = 0.55;
    music.connect(master); sfx.connect(master); master.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v; }
    waves = { p12: pulse(0.125), p25: pulse(0.25), p50: pulse(0.5) };
    applyVol();
    return true;
  }
  function applyVol() { if (ac) master.gain.setTargetAtTime(RPG.options.mute ? 0 : RPG.options.volume, ac.currentTime, 0.02); }

  /** 한 음. w: 파형, g: 음량, slide: 끝 주파수 */
  function tone(out, w, f, t, dur, g, o = {}) {
    const os = ac.createOscillator(), a = ac.createGain();
    if (waves[w]) os.setPeriodicWave(waves[w]); else os.type = w;
    os.frequency.setValueAtTime(f, t);
    if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + (o.slideT || dur));
    if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vibF || 6; lg.gain.value = f * o.vib; l.connect(lg); lg.connect(os.frequency); l.start(t + (o.vibD || 0)); l.stop(t + dur + 0.05); }
    const at = o.at || 0.004, rel = o.rel || 0.03;
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + at);
    if (o.decay) a.gain.exponentialRampToValueAtTime(Math.max(0.0008, g * o.decay), t + dur); else a.gain.setValueAtTime(g, t + Math.max(at, dur - rel));
    a.gain.linearRampToValueAtTime(0, t + dur + rel);
    os.connect(a); a.connect(out); os.start(t); os.stop(t + dur + rel + 0.02);
  }
  function noise(out, t, dur, g, f0, f1, type = "bandpass", q = 0.8) {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), a = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl); fl.connect(a); a.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  /* ---------- 곡 ---------- */
  const CH = { G: [55, 59, 62], D: [50, 54, 57], Em: [52, 55, 59], C: [48, 52, 55], Am: [57, 60, 64], F: [53, 57, 60], Dm: [50, 53, 57], E: [52, 56, 59], Bm: [47, 50, 54], A: [57, 61, 64], Gm: [55, 58, 62], Bb: [58, 62, 65], Cm: [48, 51, 55], Eb: [51, 55, 58], Fm: [53, 56, 60], B: [47, 51, 54] };
  /** 코드 진행 → 베이스/아르페지오 자동 생성. pat 의 숫자는 코드 구성음, '.'은 쉼, 한 글자 = 16분음표 */
  const seqFrom = (chords, pat, oct) => { const o = []; chords.forEach((c, i) => { const p = Array.isArray(pat) ? pat[i % pat.length] : pat, ch = CH[c]; for (let k = 0; k < p.length; k++) { let len = 1; if (p[k] === ".") { o.push([null, 1]); continue; } while (p[k + len] === "-") len++; const d = parseInt(p[k], 10); o.push([ch[d % 3] + 12 * (Math.floor(d / 3) + oct), len]); k += len - 1; } }); return o; };
  const seq = (s) => s.trim().split(/[\s|]+/).map((t) => { const [n, l] = t.split(":"); return [n === "r" ? null : midi(n), +l || 1]; });

  const ARI = "D4:6 E4:2 D4:2 E4:2 | G4:6 A4:2 G4:2 A4:2 | B4:4 A4:2 G4:2 E4:4 | D4:6 E4:2 D4:2 E4:2 | G4:6 A4:2 G4:2 A4:2 | B4:4 A4:2 G4:2 E4:2 D4:1 E4:1 | G4:6 A4:2 G4:4 | G4:12 | D5:8 D5:4 | D5:4 B4:4 A4:4 | B4:4 A4:2 G4:2 E4:4 | D4:6 E4:2 D4:2 E4:2 | G4:6 A4:2 G4:2 A4:2 | B4:4 A4:2 G4:2 E4:2 D4:1 E4:1 | G4:6 A4:2 G4:4 | G4:12";
  const ariCh = ["G", "G", "Em", "D", "G", "Em", "C", "G", "G", "Bm", "Em", "D", "G", "Em", "C", "G"];
  const SONGS = {
    title: { bpm: 104, tracks: [
      { w: "p25", g: 0.5, vib: 0.006, n: seq("D4:4 G4:4 A4:4 B4:8 A4:2 G4:2 | D5:16 B4:4 A4:4 | G4:4 A4:4 B4:4 E5:8 D5:4 | B4:20 r:4 | E5:8 D5:4 B4:8 A4:4 | G4:8 A4:4 B4:8 D5:4 | A4:8 B4:4 A4:4 G4:4 E4:4 | G4:20 r:4") },
      { w: "p12", g: 0.2, n: seqFrom(["G", "G", "D", "D", "Em", "C", "G", "G", "C", "D", "Em", "Em", "C", "D", "G", "G"], "012345432101", 1) },
      { w: "triangle", g: 0.75, n: seqFrom(["G", "G", "D", "D", "Em", "C", "G", "G", "C", "D", "Em", "Em", "C", "D", "G", "G"], "0---0---2---", -1) },
    ], drum: ["k.....h.....", "s.....h...h."], step: 12 },
    map: { bpm: 126, tracks: [
      { w: "p25", g: 0.46, vib: 0.007, n: seq(ARI) },
      { w: "p12", g: 0.17, n: seqFrom(ariCh, ["0.2.1.3.2.1.", "3.2.1.2.3.4."], 1) },
      { w: "triangle", g: 0.75, n: seqFrom(ariCh, ["0--.0-2-1-2-", "0--.2-1-0-2-"], -1) },
    ], drum: ["k...h.k.s.h.", "k...h.s.h.k."], step: 12 },
    select: { bpm: 116, tracks: [
      { w: "p50", g: 0.3, n: seq("E4:3 G4:3 A4:2 r:2 C5:2 B4:2 G4:2 | A4:6 E4:2 G4:4 r:4 | F4:3 A4:3 C5:2 r:2 E5:2 D5:2 C5:2 | D5:6 B4:2 G4:4 B4:4 | C5:3 B4:3 A4:2 r:2 E5:2 D5:2 C5:2 | B4:6 G4:2 E4:4 r:4 | F4:3 G4:3 A4:2 C5:4 A4:4 | B4:8 G#4:4 B4:4") },
      { w: "p12", g: 0.15, n: seqFrom(["Am", "Em", "F", "G", "Am", "Em", "F", "E"], "0.2.3.2.4.3.2.1.", 1) },
      { w: "triangle", g: 0.8, n: seqFrom(["Am", "Em", "F", "G", "Am", "Em", "F", "E"], "0-.0..2-0-.3..2.", -1) },
    ], drum: ["k..hs.h.k.khs.hh"], step: 16 },
    battle: { bpm: 158, tracks: [
      { w: "p25", g: 0.44, vib: 0.005, n: seq("A4:2 C5:2 E5:4 D5:2 C5:2 B4:4 | A4:2 C5:2 F5:4 E5:2 D5:2 C5:4 | B4:2 D5:2 G5:4 F5:2 E5:2 D5:4 | E5:6 D5:2 C5:2 B4:2 G#4:4 | A5:4 G5:2 E5:2 C5:4 E5:4 | F5:4 E5:2 C5:2 A4:4 C5:4 | D5:3 E5:3 F5:2 G5:4 A5:4 | G#5:8 B5:4 E5:4") },
      { w: "p12", g: 0.19, n: seqFrom(["Am", "F", "G", "E", "Am", "F", "Dm", "E"], "0123212301232123", 1) },
      { w: "triangle", g: 0.85, n: seqFrom(["Am", "F", "G", "E", "Am", "F", "Dm", "E"], "0.0.3.0.0.2.3.2.", -2) },
    ], drum: ["k.h.s.h.k.k.s.h.", "k.h.s.h.kkk.s.ss"], step: 16 },
    boss: { bpm: 172, tracks: [
      { w: "p25", g: 0.46, vib: 0.006, n: seq("E5:3 E5:3 G5:2 F#5:3 D5:3 B4:2 | C5:3 C5:3 E5:2 D5:4 B4:4 | A4:3 C5:3 E5:2 A5:4 G5:4 | F#5:6 D#5:2 B4:4 D#5:4 | E5:2 B4:2 E5:2 G5:2 B5:4 A5:4 | G5:3 F#5:3 E5:2 D5:4 G5:4 | C5:2 E5:2 G5:2 C5:2 A5:4 G5:4 | F#5:4 B5:4 D#5:4 F#5:4") },
      { w: "p50", g: 0.17, n: seqFrom(["Em", "C", "Am", "B", "Em", "G", "C", "B"], "0.0232.23.3214.2", 1) },
      { w: "triangle", g: 0.9, n: seqFrom(["Em", "C", "Am", "B", "Em", "G", "C", "B"], "00.0..00.0.03.2.", -1) },
    ], drum: ["k.hhs.hkk.h.s.hh", "k.hhs.hkk.k.sssh"], step: 16 },
    final: { bpm: 180, tracks: [
      { w: "p25", g: 0.48, vib: 0.008, n: seq("D5:6 F5:2 E5:4 C#5:4 | D5:4 A4:4 F4:4 A4:4 | A#4:6 D5:2 F5:4 D5:4 | E5:8 C#5:4 A4:4 | F5:3 E5:3 D5:2 A5:8 | A#5:3 A5:3 G5:2 F5:4 D5:4 | G5:3 F5:3 E5:2 D5:4 A#4:4 | C#5:4 E5:4 A5:4 C#5:4 | D5:2 F5:2 A5:2 D5:2 F5:2 A5:2 D5:2 F5:2 | C5:2 E5:2 G5:2 C5:2 E5:2 G5:2 C5:2 E5:2 | A#4:2 D5:2 F5:2 A#4:2 D5:2 F5:2 G5:2 A5:2 | C#5:4 E5:2 A5:2 G5:2 E5:2 C#5:4") },
      { w: "p12", g: 0.2, n: seqFrom(["Dm", "Dm", "Bb", "A", "Dm", "Gm", "Gm", "A", "Dm", "C", "Bb", "A"], "0123434321012343", 1) },
      { w: "triangle", g: 0.95, n: seqFrom(["Dm", "Dm", "Bb", "A", "Dm", "Gm", "Gm", "A", "Dm", "C", "Bb", "A"], "0.00.00.0.00.03.", -1) },
    ], drum: ["k.k.s.h.k.k.s.kk", "k.k.s.h.kkk.ssss"], step: 16 },
    win: { bpm: 150, once: true, tracks: [
      { w: "p25", g: 0.55, n: seq("G4:2 G4:2 G4:2 C5:6 G4:4 | C5:2 D5:2 E5:4 D5:2 E5:2 G5:12") }, { w: "p12", g: 0.3, n: seq("E4:2 E4:2 E4:2 E4:6 C4:4 | G4:2 G4:2 C5:4 B4:2 C5:2 E5:12") }, { w: "triangle", g: 0.8, n: seq("C3:6 C3:6 G2:4 | C3:4 E3:4 G3:4 C3:12") }] },
    lose: { bpm: 96, once: true, tracks: [{ w: "p25", g: 0.5, vib: 0.01, n: seq("E5:4 D#5:4 D5:4 C#5:10") }, { w: "triangle", g: 0.8, n: seq("A3:4 G#3:4 G3:4 F#3:10") }] },
    ending: { bpm: 84, tracks: [
      { w: "p50", g: 0.36, vib: 0.009, n: seq(ARI) }, { w: "p12", g: 0.16, n: seqFrom(ariCh, "0.1.2.3.4.5.", 1) }, { w: "triangle", g: 0.75, n: seqFrom(ariCh, "0-----2---1-", -1) },
    ], drum: ["............", "......h....."], step: 12 },
  };

  /* ---------- 시퀀서 ---------- */
  let cur = null, timer = 0, wanted = null;
  function play(name) {
    wanted = name;
    if (!ac || ac.state !== "running") return;
    if (cur && cur.name === name) return;
    stop(0.12);
    const s = SONGS[name]; if (!s) return;
    const bus = ac.createGain(); bus.gain.value = 1; bus.connect(music);
    const t0 = ac.currentTime + 0.12, sp = 60 / s.bpm / 4;
    cur = { name, s, bus, sp, tr: s.tracks.map((k) => ({ k, i: 0, t: t0 })), dt: t0, di: 0 };
    if (!timer) timer = setInterval(pump, 50);
    pump();
  }
  function pump() {
    if (!cur) return;
    const until = ac.currentTime + 0.28, { s, sp, bus } = cur;
    for (const tr of cur.tr) while (tr.t < until) {
      if (tr.i >= tr.k.n.length) { if (s.once) { tr.t = Infinity; break; } tr.i = 0; }
      const [n, l] = tr.k.n[tr.i++], d = l * sp;
      if (n !== null && tr.t > ac.currentTime - 0.05) tone(bus, tr.k.w, freq(n), tr.t, d * (tr.k.w === "triangle" ? 0.82 : 0.88), tr.k.g * 0.3, { decay: tr.k.w === "triangle" ? 0 : 0.35, vib: l >= 4 ? tr.k.vib : 0, vibD: 0.12 });
      tr.t += d;
    }
    if (s.drum) while (cur.dt < until) {
      const p = s.drum[Math.floor(cur.di / s.step) % s.drum.length], c = p[cur.di % s.step], t = Math.max(cur.dt, ac.currentTime);
      if (c === "k") { tone(bus, "triangle", 150, t, 0.09, 0.42, { slide: 45, decay: 0.05 }); noise(bus, t, 0.03, 0.1, 400, 100); }
      if (c === "s") { noise(bus, t, 0.12, 0.2, 2400, 1100, "highpass"); tone(bus, "triangle", 210, t, 0.06, 0.16, { slide: 120, decay: 0.1 }); }
      if (c === "h") noise(bus, t, 0.035, 0.07, 8000, 7000, "highpass");
      cur.dt += sp; cur.di++;
    }
  }
  function stop(fade = 0.3) { if (!cur) return; const b = cur.bus; b.gain.setTargetAtTime(0, ac.currentTime, fade / 3); setTimeout(() => b.disconnect(), fade * 1000 + 400); cur = null; }

  /* ---------- 효과음 ---------- */
  const T = () => ac.currentTime;
  const FX = {
    cursor() { tone(sfx, "p25", 880, T(), 0.03, 0.16); },
    ok() { tone(sfx, "p25", 660, T(), 0.05, 0.2); tone(sfx, "p25", 990, T() + 0.05, 0.08, 0.2, { decay: 0.1 }); },
    back() { tone(sfx, "p25", 520, T(), 0.05, 0.18); tone(sfx, "p25", 350, T() + 0.05, 0.08, 0.18, { decay: 0.1 }); },
    deny() { tone(sfx, "p50", 150, T(), 0.07, 0.24); tone(sfx, "p50", 130, T() + 0.09, 0.1, 0.24); },
    type() { tone(sfx, "p50", 420 + Math.random() * 60, T(), 0.018, 0.07); },
    step() { noise(sfx, T(), 0.03, 0.06, 900, 500); },
    hit() { noise(sfx, T(), 0.12, 0.5, 1800, 240); tone(sfx, "p50", 190, T(), 0.09, 0.3, { slide: 60, decay: 0.1 }); },
    heavy() { noise(sfx, T(), 0.3, 0.7, 900, 80, "lowpass"); tone(sfx, "triangle", 130, T(), 0.3, 0.8, { slide: 32, decay: 0.05 }); noise(sfx, T(), 0.06, 0.4, 4000, 1000); },
    crit() { FX.heavy(); tone(sfx, "p12", 1400, T(), 0.16, 0.22, { slide: 300, decay: 0.1 }); },
    slash() { noise(sfx, T(), 0.14, 0.4, 6500, 1400, "bandpass", 1.6); },
    parry() { for (const [f, d] of [[2093, 0], [2637, 0.015], [3136, 0.03]]) tone(sfx, "p12", f, T() + d, 0.28, 0.17, { decay: 0.02 }); noise(sfx, T(), 0.06, 0.4, 9000, 5000, "highpass"); tone(sfx, "triangle", 320, T(), 0.1, 0.4, { slide: 120, decay: 0.1 }); },
    guard() { tone(sfx, "p50", 260, T(), 0.08, 0.22, { slide: 180, decay: 0.2 }); noise(sfx, T(), 0.07, 0.25, 1500, 600); },
    perfect() { tone(sfx, "p12", 1318, T(), 0.05, 0.22); tone(sfx, "p12", 1976, T() + 0.045, 0.16, 0.24, { decay: 0.05 }); },
    good() { tone(sfx, "p12", 988, T(), 0.08, 0.18, { decay: 0.1 }); },
    miss() { tone(sfx, "p25", 240, T(), 0.12, 0.14, { slide: 120 }); },
    warn() { tone(sfx, "p12", 1760, T(), 0.05, 0.15); },
    heal() { [659, 784, 988, 1318].forEach((f, i) => tone(sfx, "triangle", f, T() + i * 0.06, 0.16, 0.4, { decay: 0.1 })); },
    buff() { [330, 440, 554, 660].forEach((f, i) => tone(sfx, "p25", f, T() + i * 0.045, 0.1, 0.18, { decay: 0.2 })); },
    debuff() { [440, 370, 311, 233].forEach((f, i) => tone(sfx, "p50", f, T() + i * 0.05, 0.1, 0.16, { decay: 0.2 })); },
    charge(d = 0.8) { tone(sfx, "sawtooth", 110, T(), d, 0.12, { slide: 880 }); noise(sfx, T(), d, 0.1, 400, 5000); },
    laser() { tone(sfx, "sawtooth", 1500, T(), 0.5, 0.22, { slide: 120, decay: 0.1 }); tone(sfx, "p25", 740, T(), 0.5, 0.18, { slide: 90, decay: 0.1 }); noise(sfx, T(), 0.45, 0.3, 5000, 700); },
    boom() { noise(sfx, T(), 1.1, 0.9, 700, 40, "lowpass"); tone(sfx, "triangle", 90, T(), 0.9, 0.9, { slide: 24, decay: 0.03 }); noise(sfx, T(), 0.2, 0.5, 3000, 400); },
    ice() { [2637, 3136, 2349, 3520, 2794].forEach((f, i) => tone(sfx, "triangle", f, T() + i * 0.04, 0.12, 0.22, { decay: 0.05 })); noise(sfx, T(), 0.3, 0.16, 9000, 5000, "highpass"); },
    zap() { for (let i = 0; i < 6; i++) tone(sfx, "sawtooth", 300 + Math.random() * 1800, T() + i * 0.035, 0.03, 0.2); noise(sfx, T(), 0.24, 0.36, 6000, 2000); },
    fire() { noise(sfx, T(), 0.5, 0.5, 500, 1600, "bandpass", 0.5); noise(sfx, T() + 0.1, 0.3, 0.3, 2000, 300); },
    wave() { noise(sfx, T(), 1.2, 0.5, 300, 1600, "bandpass", 0.4); noise(sfx, T() + 0.3, 0.9, 0.36, 2400, 400); },
    wind() { noise(sfx, T(), 1, 0.4, 500, 2600, "bandpass", 2.4); },
    throw() { tone(sfx, "p25", 420, T(), 0.14, 0.14, { slide: 900 }); },
    pop() { tone(sfx, "p50", 520, T(), 0.05, 0.24, { slide: 190 }); noise(sfx, T(), 0.05, 0.2, 2500, 900); },
    coin() { tone(sfx, "p25", 988, T(), 0.06, 0.2); tone(sfx, "p25", 1318, T() + 0.06, 0.24, 0.2, { decay: 0.05 }); },
    level() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(sfx, "p25", f, T() + i * 0.07, 0.14, 0.24, { decay: 0.3 })); },
    ult() { tone(sfx, "sawtooth", 80, T(), 0.9, 0.3, { slide: 640 }); [392, 523, 659, 784].forEach((f) => tone(sfx, "p25", f, T() + 0.5, 0.6, 0.15, { decay: 0.1 })); noise(sfx, T(), 0.7, 0.3, 200, 7000); },
    encounter() { for (let i = 0; i < 8; i++) tone(sfx, "p25", i % 2 ? 880 : 587, T() + i * 0.05, 0.045, 0.2); noise(sfx, T() + 0.4, 0.4, 0.4, 6000, 200); },
    honk(p = 1) { for (const [f, d] of [[310, 0], [290, 0.17]]) { tone(sfx, "sawtooth", f * p, T() + d, 0.13, 0.4, { slide: 210 * p, vib: 0.05, vibF: 38 }); tone(sfx, "p12", f * 2.02 * p, T() + d, 0.13, 0.26, { slide: 430 * p }); } },
    conquer() { [392, 523, 659, 784, 659, 784, 1046].forEach((f, i) => { tone(sfx, "p25", f, T() + i * 0.09, 0.16, 0.24, { decay: 0.4 }); tone(sfx, "triangle", f / 2, T() + i * 0.09, 0.16, 0.4); }); },
    breakG() { noise(sfx, T(), 0.4, 0.7, 5000, 300); [1200, 900, 600, 300].forEach((f, i) => tone(sfx, "p12", f, T() + i * 0.05, 0.08, 0.2)); },
  };

  RPG.audio = {
    /** 첫 사용자 입력에서 호출 (브라우저 자동재생 정책) */
    unlock() { if (!init()) return; const go = () => { if (wanted && (!cur || cur.name !== wanted)) play(wanted); }; if (ac.state !== "running") ac.resume().then(go, () => {}); else go(); },
    music: play,
    stop() { wanted = null; stop(0.3); },
    sfx(name, a) { if (!ac || ac.state !== "running" || RPG.options.mute || !FX[name]) return; FX[name](a); },
    toggleMute() { RPG.options.mute = !RPG.options.mute; RPG.saveOptions(); applyVol(); return RPG.options.mute; },
    refresh: applyVol,
    names: Object.keys(FX), songs: Object.keys(SONGS), _songs: SONGS,
  };
  document.addEventListener("pointerdown", () => RPG.audio.unlock(), { passive: true });
  document.addEventListener("visibilitychange", () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
})();
