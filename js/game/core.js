/* =========================================================
 * 새마을 RPG 원정 - 코어
 * 유틸 / 게임 시계(코루틴) / 화면 스케일러 / 입력 / 저장
 * 모든 게임 모듈은 window.RPG 네임스페이스를 공유합니다.
 * ========================================================= */
(function () {
  "use strict";
  const RPG = (window.RPG = window.RPG || {});

  /* ---------- 유틸 ---------- */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = {
    linear: (k) => k,
    in: (k) => k * k,
    out: (k) => 1 - (1 - k) * (1 - k),
    inOut: (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2),
    outCubic: (k) => 1 - Math.pow(1 - k, 3),
    outBack: (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2),
    outExpo: (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)),
  };
  /** 시드 고정 난수 (지도/배경처럼 매번 같아야 하는 그림용) */
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** 값 노이즈 (0~1) */
  function makeNoise(seed) {
    const h = (x, y) => {
      let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2147483647);
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    const base = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      let fx = x - xi, fy = y - yi;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      return lerp(lerp(h(xi, yi), h(xi + 1, yi), fx), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), fx), fy);
    };
    return (x, y, oct = 3) => {
      let v = 0, a = 0.5, sum = 0;
      for (let i = 0; i < oct; i++) { v += base(x, y) * a; sum += a; a *= 0.5; x *= 2; y *= 2; }
      return v / sum;
    };
  }
  const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  RPG.util = { clamp, lerp, ease, rng, makeNoise, rand, pick, canvas, el };

  RPG.reducedMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ---------- 게임 시계 : 모든 연출은 이 시계 위에서 await 로 진행 ---------- */
  const clock = {
    now: 0,          // 게임 시간(ms)
    scale: 1,        // 슬로모션/배속
    freeze: 0,       // 히트스톱 남은 시간(실시간 ms)
    timers: [],
    tweens: [],
    gen: 0,
  };
  RPG.clock = clock;
  RPG.wait = (ms) => new Promise((r) => clock.timers.push({ at: clock.now + ms, r }));
  RPG.tween = (ms, fn, e = ease.inOut) =>
    new Promise((r) => { fn(0); clock.tweens.push({ t0: clock.now, ms: Math.max(1, ms), fn, e, r }); });
  /** 진행 중인 연출을 모두 버림 (장면 전환용) */
  RPG.clearTimers = () => { clock.timers.length = 0; clock.tweens.length = 0; clock.freeze = 0; clock.scale = 1; };
  RPG.hitstop = (ms) => { clock.freeze = Math.max(clock.freeze, ms); };

  function tickClock(dt) {
    if (clock.freeze > 0) { clock.freeze -= dt; return 0; }
    dt *= clock.scale;
    clock.now += dt;
    if (clock.tweens.length) {
      const list = clock.tweens;
      clock.tweens = [];
      const done = [];
      for (const w of list) {
        const k = clamp((clock.now - w.t0) / w.ms, 0, 1);
        w.fn(w.e(k));
        if (k >= 1) done.push(w.r); else clock.tweens.push(w);
      }
      done.forEach((r) => r());
    }
    if (clock.timers.length) {
      const due = clock.timers.filter((t) => t.at <= clock.now);
      if (due.length) {
        clock.timers = clock.timers.filter((t) => t.at > clock.now);
        due.sort((a, b) => a.at - b.at).forEach((t) => t.r());
      }
    }
    return dt;
  }

  /* ---------- 화면 : 저해상도 버퍼 → 정수배 확대 ---------- */
  const screen = {
    cv: null, ctx: null, buf: null, b: null,
    W: 320, H: 200, s: 1, dpr: 1, cssW: 0, cssH: 0, mode: "pixel",
    init(cv) {
      this.cv = cv;
      this.ctx = cv.getContext("2d");
      this.buf = canvas(320, 200);
      this.b = this.buf.getContext("2d");
      const ro = () => this.resize();
      window.addEventListener("resize", ro);
      if (window.ResizeObserver) new ResizeObserver(ro).observe(cv.parentElement);
      this.resize();
    },
    /** pixel: 저해상도 버퍼에 그림 / free: 실제 해상도에 직접 그림(지도) */
    setMode(m) { this.mode = m; this.resize(); },
    resize() {
      const host = this.cv.parentElement;
      const w = Math.max(200, host.clientWidth), h = Math.max(200, host.clientHeight);
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const dw = Math.round(w * dpr), dh = Math.round(h * dpr);
      if (this.cv.width !== dw || this.cv.height !== dh) { this.cv.width = dw; this.cv.height = dh; }
      this.cssW = w; this.cssH = h; this.dpr = dpr;
      this.s = Math.max(1, Math.floor(Math.min(dh / 212, dw / 232)));
      this.W = Math.ceil(dw / this.s);
      this.H = Math.ceil(dh / this.s);
      if (this.buf.width !== this.W || this.buf.height !== this.H) { this.buf.width = this.W; this.buf.height = this.H; }
      this.b.imageSmoothingEnabled = false;
      this.ctx.imageSmoothingEnabled = false;
    },
    /** CSS 픽셀 → 버퍼 픽셀 */
    toBuf(px) { return (px * this.dpr) / this.s; },
    toCss(px) { return (px * this.s) / this.dpr; },
    present() {
      if (this.mode !== "pixel") return;
      this.ctx.imageSmoothingEnabled = false;
      this.ctx.drawImage(this.buf, 0, 0, this.W * this.s, this.H * this.s);
    },
  };
  RPG.screen = screen;

  /* ---------- 입력 ---------- */
  const input = {
    handlers: [],
    /** 눌림 이벤트를 받는 함수 등록. 해제 함수를 돌려줌. handler(action, event) → true 면 소비 */
    on(fn) { this.handlers.push(fn); return () => { this.handlers = this.handlers.filter((h) => h !== fn); }; },
    emit(action, ev) {
      for (let i = this.handlers.length - 1; i >= 0; i--) if (this.handlers[i](action, ev)) return true;
      return false;
    },
    reset() { this.handlers = []; },
  };
  RPG.input = input;
  const KEYMAP = {
    Space: "ok", Enter: "ok2", NumpadEnter: "ok2", KeyZ: "ok", KeyJ: "ok",
    KeyF: "p1", KeyL: "p2",
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right",
    Escape: "back", Backspace: "back", KeyX: "back",
    KeyM: "mute", KeyV: "view", KeyB: "bag", KeyI: "bag", Digit1: "n1", Digit2: "n2", Digit3: "n3", Digit4: "n4", Digit5: "n5", Digit6: "n6",
  };
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || "")) return;
    const a = KEYMAP[e.code];
    if (!a) return;
    if (e.repeat && (a === "ok" || a === "ok2" || a === "p1" || a === "p2")) { e.preventDefault(); return; }
    if (RPG.audio) RPG.audio.unlock();
    if (input.emit(a, e)) e.preventDefault();
  });

  /* ---------- 저장 ---------- */
  const KEY = "kaist-saemaeul-rpg-save-v1";
  const OPT = "kaist-saemaeul-rpg-option-v1";
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  RPG.save = {
    load: () => read(KEY),
    store: (d) => write(KEY, d),
    clear: () => { try { localStorage.removeItem(KEY); } catch (_) { /* 저장소 사용 불가 */ } },
  };
  RPG.options = Object.assign({ mute: false, assist: false, volume: 0.6 }, read(OPT) || {});
  RPG.saveOptions = () => write(OPT, RPG.options);

  /* ---------- 메인 루프 ---------- */
  RPG.scene = null;
  let last = 0;
  function frame(ts) {
    const real = clamp(ts - last, 0, 50);
    last = ts;
    RPG.step(real);
    requestAnimationFrame(frame);
  }
  /** 한 프레임 진행 (테스트에서 직접 호출할 수도 있음) */
  RPG.step = function (real) {
    const dt = tickClock(real);
    const sc = RPG.scene;
    if (sc) {
      if (sc.update) sc.update(dt, real);
      if (sc.draw) sc.draw(screen.mode === "pixel" ? screen.b : screen.ctx, screen.W, screen.H, dt);
      screen.present();
    }
  };
  RPG.start = () => requestAnimationFrame((ts) => { last = ts; frame(ts); });
})();
