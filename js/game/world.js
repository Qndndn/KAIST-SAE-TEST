/* =========================================================
 * 새마을 RPG 원정 - 세계 데이터
 * 캐릭터 기본 능력치는 공용 js/data.js(window.characters)를 그대로 사용하고,
 * 여기에는 원정 전용 데이터(지역, 기술, 대사, 아이템)만 둡니다.
 *
 * [밸런스를 고치고 싶다면]
 *  - 능력치        : js/data.js
 *  - 상대 레벨     : HEROES[*].lv
 *  - 기술 위력/비용 : HEROES[*].skills[*].pow / sp
 * ========================================================= */
(function () {
  "use strict";
  const RPG = window.RPG;

  /* 기술 형식
   * type : phys(무력+근력) | mag(지능+운) | heal | buff
   * pow  : 1타 위력 배율, hits : 타수, sp : 기력 소모
   * qte  : ring(한 번) | multi(연타 타이밍) | mash(연타)
   * fx   : js/game/skills.js 의 연출 함수 이름
   * st   : [상태이상, 확률, 턴] / self : 자신에게 거는 효과 */
  const HEROES = {
    lsc: {
      region: "seoul", color: "#a274ff", lv: 17, role: "만능형",
      passive: { id: "philosopher", name: "철인의 사유", desc: "내 턴이 올 때마다 필살 게이지 +3, 체력 2% 회복" },
      skills: [
        { id: "nano", name: "나노미터 참격", type: "phys", pow: 0.45, hits: 3, sp: 2, qte: "multi", fx: "nanoSlash", desc: "3나노 공정으로 벼린 빛의 검. 3연격" },
        { id: "cogito", name: "코기토 에르고 숨", type: "buff", sp: 3, fx: "cogito", self: { atkUp: 3, heal: 0.12 }, desc: "나는 생각한다, 고로 이긴다. 공격력 상승 + 체력 12% 회복" },
        { id: "idea", name: "이데아의 빛", type: "mag", pow: 1.75, hits: 1, sp: 4, qte: "ring", fx: "ideaBeam", st: ["defDown", 1, 3], desc: "본질을 꿰뚫는 광선. 상대 방어력 하락" },
      ],
      ult: { id: "u", name: "특이점 : 사유의 우주", type: "mag", pow: 4.3, hits: 1, qte: "mash", fx: "ultUniverse", line: "우주는 이미, 내 사유 안에 있다." },
      say: {
        go: "서울부터 제주까지. 답은 이미 나와 있지만, 증명은 필요하지.",
        challenge: "증명을 시작하지.", win: "Q.E.D. 증명 끝.", lose: "이런 반례가… 존재하다니.",
        meet: ["여기까지 온 걸 보니 우연은 아니군.", "좋아. 존재의 이유를 걸고 겨뤄 보자. 봐주는 건 예의가 아니지."],
        beaten: "완벽한 논증이었다. 증표를 받아라. 네 다음 명제는 KAIST다.",
      },
    },
    khj: {
      region: "daegu", color: "#58c4f8", lv: 14, role: "빙결형",
      passive: { id: "multiverse", name: "멀티버스 동기화", desc: "공격 후 25% 확률로 평행세계의 분신이 추가타" },
      skills: [
        { id: "gaze", name: "빙점의 시선", type: "mag", pow: 1.1, hits: 1, sp: 2, qte: "ring", fx: "iceGaze", st: ["slow", 0.9, 3], desc: "눈이 마주친 순간 얼어붙는다. 상대 속도 하락" },
        { id: "fork", name: "fork( ) : 분신술", type: "phys", pow: 0.46, hits: 4, sp: 3, qte: "multi", fx: "forkClones", desc: "평행세계의 자신을 불러 동시에 4연격" },
        { id: "kill", name: "sudo kill -9", type: "mag", pow: 1.9, hits: 1, sp: 4, qte: "ring", fx: "killNine", exec: 0.6, desc: "강제 종료. 체력이 35% 이하인 상대에게 피해 +60%" },
      ],
      ult: { id: "u", name: "멀티버스 붕괴", type: "mag", pow: 4.5, hits: 1, qte: "mash", fx: "ultMultiverse", line: "모든 세계선에서, 결과는 같아." },
      say: {
        go: "모든 세계선을 확인했어. 이기는 쪽으로 갈게.",
        challenge: "시간 낭비는 싫어. 바로 끝낼게.", win: "예상한 결과야.", lose: "이 세계선은… 계산에 없었는데.",
        meet: ["대구의 더위보다 내 시선이 더 차가울 거야.", "다른 세계선의 너는 이미 졌어. 여기서는 어떨지 볼까."],
        beaten: "재미있네. 처음 보는 분기야. 증표는 가져가. 나도 같이 갈게.",
      },
    },
    csh: {
      region: "changwon", color: "#4a8cff", lv: 11, role: "치명타형",
      passive: { id: "yield", name: "수율 관리", desc: "치명타 확률 +10%, 치명타 피해 +20%" },
      skills: [
        { id: "wafer", name: "웨이퍼 커터", type: "phys", pow: 0.7, hits: 2, sp: 2, qte: "multi", fx: "waferCut", desc: "다이아 웨이퍼가 날아갔다 돌아오며 2회 절단" },
        { id: "clean", name: "클린룸 배리어", type: "buff", sp: 2, fx: "cleanRoom", self: { shield: 0.2, defUp: 3 }, desc: "먼지 하나 못 들어온다. 보호막 20% + 방어력 상승" },
        { id: "euv", name: "EUV 노광", type: "mag", pow: 1.85, hits: 1, sp: 4, qte: "ring", fx: "euvLaser", pierce: 0.4, desc: "13.5나노 극자외선. 상대 방어력의 40%를 무시" },
      ],
      ult: { id: "u", name: "수율 100% : 다이아몬드 노바", type: "phys", pow: 4.4, hits: 1, qte: "mash", fx: "ultDiamond", line: "불량률 0퍼센트. 이게 최고라는 거야." },
      say: {
        go: "카이스트 최고가 누군지, 전국에 알려 주고 올게.",
        challenge: "최고랑 붙는 거, 각오는 됐지?", win: "최고는 역시 최고지!", lose: "불량이… 났네.",
        meet: ["창원 벚꽃길에 온 걸 환영해. 구경은 여기까지야.", "카이스트 최고의 수율을 보여 줄게!"],
        beaten: "인정! 네가 오늘의 최고다. 증표 들고 가. 거위 잡을 때 꼭 불러.",
      },
    },
    ssh: {
      region: "incheon", color: "#3ecf8e", lv: 9, role: "상태이상형",
      passive: { id: "robot", name: "호위 로봇", desc: "행동을 마칠 때마다 로봇이 추가 사격" },
      skills: [
        { id: "potion", name: "수상한 시약", type: "mag", pow: 0.95, hits: 1, sp: 2, qte: "ring", fx: "potionToss", st: ["poison", 1, 3], desc: "성분은 비밀. 3턴 동안 중독" },
        { id: "synapse", name: "시냅스 쇼크", type: "mag", pow: 1.45, hits: 1, sp: 3, qte: "ring", fx: "synapse", st: ["stun", 0.4, 1], desc: "뇌에 직접 전기 신호. 40% 확률로 기절" },
        { id: "bots", name: "로봇 출격!", type: "phys", pow: 0.44, hits: 5, sp: 4, qte: "multi", fx: "robotRush", desc: "호위 로봇이 전속력으로 5연속 돌진" },
      ],
      ult: { id: "u", name: "7관왕 논문 : 메가 브레인 캐논", type: "mag", pow: 4.6, hits: 1, qte: "mash", fx: "ultMecha", line: "크하하! 이게 바로 여덟 번째 논문이다!" },
      say: {
        go: "실험 대상이 전국에 널렸군! 로봇, 가자!",
        challenge: "표본 확보! 움직이지 마, 금방 끝나!", win: "크하하! 실험 대성공!", lose: "재현성에… 문제가 있었나…",
        meet: ["크하하! 마침 임상 1상 지원자가 필요했는데!", "걱정 마. 내 로봇은 박사 과정보다 친절하니까!"],
        beaten: "훌륭한 데이터야! 증표를 줄 테니 나도 데려가. 거위의 뇌가 궁금하거든.",
      },
    },
    kjw: {
      region: "dongducheon", color: "#8ed04c", lv: 6, role: "역전형",
      passive: { id: "plot", name: "주인공 보정", desc: "전투마다 한 번, 쓰러질 공격을 받아도 체력 5%로 버티고 공격력 상승" },
      skills: [
        { id: "cram", name: "벼락치기", type: "phys", pow: 0.42, hits: 4, sp: 2, qte: "multi", fx: "cramRush", desc: "시험 전날의 집중력으로 4연타" },
        { id: "stew", name: "부대찌개 한 솥", type: "heal", sp: 3, fx: "stew", self: { heal: 0.34, cleanse: 1 }, desc: "체력 34% 회복, 해로운 효과 제거" },
        { id: "maple", name: "소요산 단풍 베기", type: "phys", pow: 1.75, hits: 1, sp: 3, qte: "ring", fx: "mapleSlash", st: ["burn", 1, 3], desc: "붉은 단풍의 일섬. 3턴 동안 화상" },
      ],
      ult: { id: "u", name: "평범함의 대각성", type: "phys", pow: 4.5, hits: 1, qte: "mash", fx: "ultAwaken", line: "평범한 게… 제일 강한 거야!" },
      say: {
        go: "저… 저도 할 수 있겠죠? 일단 가 볼게요.",
        challenge: "질 것 같지만, 해 볼게요!", win: "어… 이겼다? 이겼다!", lose: "역시 무리였나… 한 번만 더!",
        meet: ["어, 진짜로 싸우러 오신 거예요?", "저 그냥 평범한 사람인데… 그래도 동두천은 제가 지킬게요!"],
        beaten: "와, 진짜 세시네요. 증표 여기요. 저도 끼워 주시면 안 돼요?",
      },
    },
    jjh: {
      region: "gwangju", color: "#ff6472", lv: 5, role: "돌파형",
      passive: { id: "grit", name: "무등산의 뚝심", desc: "체력이 50% 이하면 받는 피해 -30%, 주는 피해 +25%" },
      skills: [
        { id: "fist", name: "무난한 정권", type: "phys", pow: 1.55, hits: 1, sp: 2, qte: "ring", fx: "plainFist", brk: 2.4, desc: "기본에 충실한 한 방. 자세를 크게 무너뜨림" },
        { id: "retake", name: "재수강의 분노", type: "buff", sp: 2, fx: "retake", self: { atkUp: 3, defUp: 3 }, desc: "이번엔 A+ 받는다. 공격력, 방어력 상승" },
        { id: "pillar", name: "무등산 주상절리", type: "phys", pow: 2.2, hits: 1, sp: 4, qte: "ring", fx: "pillars", st: ["defDown", 0.7, 3], desc: "땅에서 돌기둥이 솟구친다. 70% 확률로 방어력 하락" },
      ],
      ult: { id: "u", name: "빛고을 유성 러시", type: "phys", pow: 4.8, hits: 1, qte: "mash", fx: "ultMeteor", line: "출석은 빠져도, 승부는 안 빠져." },
      say: {
        go: "출석 체크하러 간다. 전국구로.",
        challenge: "특별할 건 없어. 그냥 이길 거야.", win: "무난하게 이겼네.", lose: "…재수강이다.",
        meet: ["왔어? 밥은 먹었고?", "광주까지 왔으면 그냥은 못 보내지. 가볍게 한 판 하자."],
        beaten: "잘하네. 증표 받아. 다음에 밥이나 먹자. 아니다, 그냥 같이 갈까?",
      },
    },
    oys: {
      region: "gangneung", color: "#ffbf4c", lv: 3, role: "속공형",
      passive: { id: "caffeine", name: "카페인 순환", desc: "속도 +8%, 내 턴이 올 때마다 기력 +1 추가 회복" },
      skills: [
        { id: "americano", name: "뜨거운 아메리카노", type: "mag", pow: 1.4, hits: 1, sp: 2, qte: "ring", fx: "hotCoffee", st: ["burn", 1, 3], desc: "얼죽아도 예외 없다. 3턴 동안 화상" },
        { id: "break", name: "안목 커피 브레이크", type: "heal", sp: 2, fx: "coffeeBreak", self: { heal: 0.28, spdUp: 3 }, desc: "체력 28% 회복 + 속도 상승" },
        { id: "wave", name: "경포 파도타기", type: "mag", pow: 2.2, hits: 1, sp: 4, qte: "ring", fx: "surfWave", st: ["slow", 0.6, 2], desc: "파도를 타고 돌진. 60% 확률로 속도 하락" },
      ],
      ult: { id: "u", name: "동해 대해일", type: "mag", pow: 4.8, hits: 1, qte: "mash", fx: "ultTsunami", line: "커피 식기 전에 끝낼게요." },
      say: {
        go: "커피 한 잔만 더 마시고… 아니다, 들고 가면 되지.",
        challenge: "커피 식기 전에 끝내요!", win: "아직 따뜻하다!", lose: "커피… 쏟았다…",
        meet: ["어서 오세요! 주문하시겠… 아, 결투요?", "강릉까지 오셨으니 서비스로 한 판 해 드릴게요!"],
        beaten: "완패예요. 증표랑 커피 한 잔 드릴게요. 저도 테이크아웃 되나요?",
      },
    },
    jhs: {
      region: "jeju", color: "#ff9a3c", lv: 4, role: "회복형",
      passive: { id: "island", name: "느긋한 섬사람", desc: "내 턴이 올 때마다 체력 4% 회복" },
      skills: [
        { id: "orange", name: "감귤 투척", type: "phys", pow: 0.55, hits: 3, sp: 2, qte: "multi", fx: "tangerines", desc: "비타민 가득한 감귤 3연발" },
        { id: "stone", name: "돌하르방 소환", type: "buff", sp: 3, fx: "harubang", self: { shield: 0.26, regen: 3 }, desc: "보호막 26% + 3턴 동안 체력 재생" },
        { id: "gale", name: "삼다도 강풍", type: "mag", pow: 1.95, hits: 1, sp: 4, qte: "ring", fx: "jejuGale", st: ["slow", 0.8, 3], desc: "바람 많은 섬의 돌풍. 80% 확률로 속도 하락" },
      ],
      ult: { id: "u", name: "한라산 대분화", type: "mag", pow: 4.8, hits: 1, qte: "mash", fx: "ultVolcano", line: "…슬슬 진심으로 할까." },
      say: {
        go: "음… 육지는 오랜만이네. 천천히 가자.",
        challenge: "…살살 할게.", win: "…끝났네. 귤 먹을래?", lose: "…졸리다.",
        meet: ["…왔구나. 귤 먹을래?", "…아, 싸우러 온 거구나. 그럼 먹고 하자. 아니, 하고 먹자."],
        beaten: "…세네. 증표 여기. 귤도 한 박스 가져가. …나도 갈까.",
      },
    },
  };

  /* ---------- 몬스터 ---------- */
  const mob = (name, stats, skills, o) => ({ name, stats, skills, ...o });
  const st = (i, p, pe, s, sta, l, a) => ({ intelligence: i, power: p, personality: pe, strength: s, stamina: sta, luck: l, agility: a });
  const MOBS = {
    slime: mob("커피 슬라임", st(40, 45, 50, 45, 50, 40, 40), [
      { id: "a", name: "몸통 박치기", type: "phys", pow: 0.95, hits: 1, fx: "mobTackle" },
      { id: "b", name: "뜨거운 거품", type: "mag", pow: 0.9, hits: 1, fx: "mobSpit", st: ["burn", 0.5, 2], col: "#fbeed8" }], { lv: 2, color: "#c07a44", gold: 34, line: "슬라임이 카페인 향을 풍기며 꿈틀거린다!" }),
    homework: mob("야생의 과제", st(55, 52, 20, 50, 48, 40, 55), [
      { id: "a", name: "마감 임박 펀치", type: "phys", pow: 0.55, hits: 2, fx: "mobTackle" },
      { id: "b", name: "추가 과제 투척", type: "mag", pow: 0.4, hits: 3, fx: "mobPapers" }], { lv: 4, color: "#e8283c", gold: 46, line: "야생의 과제가 나타났다! 마감은 오늘 23시 59분이다!" }),
    ghost: mob("밤샘 유령", st(62, 45, 40, 40, 45, 45, 66), [
      { id: "a", name: "수면 부족", type: "mag", pow: 0.95, hits: 1, fx: "mobHaunt", st: ["slow", 0.6, 2] },
      { id: "b", name: "새벽 4시의 비명", type: "mag", pow: 1.2, hits: 1, fx: "mobScream" }], { lv: 6, color: "#8088d0", gold: 58, line: "사흘째 못 잔 유령이 스르르 다가온다…" }),
    bug: mob("디버깅 안 된 버그", st(64, 58, 20, 60, 60, 70, 60), [
      { id: "a", name: "널 포인터 물기", type: "phys", pow: 1.1, hits: 1, fx: "mobTackle" },
      { id: "b", name: "무한 루프", type: "phys", pow: 0.38, hits: 4, fx: "mobFlurry" }], { lv: 8, color: "#4ce08a", gold: 72, line: "분명 어제는 됐는데… 버그가 튀어나왔다!" }),
    boar: mob("태백산 멧돼지", st(35, 74, 30, 78, 70, 45, 62), [
      { id: "a", name: "돌진", type: "phys", pow: 1.25, hits: 1, fx: "mobTackle" },
      { id: "b", name: "흙 뿌리기", type: "phys", pow: 0.8, hits: 1, fx: "mobSpit", st: ["defDown", 0.6, 2], col: "#a87250" }], { lv: 10, color: "#a87250", gold: 88, line: "산에서 멧돼지가 내려왔다! 엄청 화가 나 있다!" }),
    golem: mob("기말고사 골렘", st(75, 76, 30, 84, 86, 40, 38), [
      { id: "a", name: "마킹 실수", type: "phys", pow: 1.35, hits: 1, fx: "mobSlam" },
      { id: "b", name: "서술형 압박", type: "mag", pow: 0.5, hits: 3, fx: "mobPapers" }], { lv: 12, color: "#ffb02a", gold: 120, line: "학기의 끝을 지키는 거대한 골렘이 깨어났다!" }),
    goose: mob("거위 대왕", st(96, 98, 60, 96, 96, 90, 92), [
      { id: "a", name: "쪼기 연타", type: "phys", pow: 0.44, hits: 4, fx: "goosePeck" },
      { id: "b", name: "꽥!!!", type: "mag", pow: 1.35, hits: 1, fx: "gooseHonk", st: ["stun", 0.25, 1] },
      { id: "c", name: "깃털 폭풍", type: "mag", pow: 0.38, hits: 5, fx: "gooseFeather" },
      { id: "d", name: "날개 후려치기", type: "phys", pow: 1.5, hits: 1, fx: "gooseWing", st: ["defDown", 0.5, 2] }], {
      lv: 19, color: "#ffd34d", gold: 0, boss: true, final: true,
      ult: { id: "u", name: "학사경고", type: "mag", pow: 2.9, hits: 1, qte: "mash", fx: "ultFail", line: "꽥. 꽥꽥. 꽤애애애액!!!" },
    }),
  };

  /* ---------- 아이템 / 증표 ---------- */
  const ITEMS = {
    tteok:  { name: "소떡소떡", desc: "체력 45% 회복", price: 40, use: { heal: 0.45 } },
    walnut: { name: "호두과자", desc: "기력 +3", price: 45, use: { sp: 3 } },
    energy: { name: "고카페인 음료", desc: "필살 게이지 +45", price: 70, use: { gauge: 45 } },
    pill:   { name: "청심환", desc: "해로운 효과 제거 + 방어력 상승 3턴", price: 40, use: { cleanse: 1, defUp: 3 } },
    gukbap: { name: "한우 국밥", desc: "체력 완전 회복", price: 130, use: { heal: 1 } },
  };
  const RELICS = {
    seoul:       { name: "철인의 월계관", desc: "주는 피해 +10%", icon: "laurel" },
    daegu:       { name: "멀티버스 왕관", desc: "치명타 확률 +10%", icon: "crown" },
    changwon:    { name: "다이아 웨이퍼", desc: "받는 피해 -10%", icon: "wafer" },
    incheon:     { name: "수상한 시약병", desc: "내 턴마다 필살 게이지 +5", icon: "flask" },
    dongducheon: { name: "부대찌개 냄비", desc: "내 턴마다 체력 3% 회복", icon: "pot" },
    gwangju:     { name: "주상절리 조각", desc: "브레이크 위력 +35%", icon: "rock" },
    gangneung:   { name: "안목 텀블러", desc: "전투 시작 기력 +2", icon: "cup" },
    jeju:        { name: "황금 감귤", desc: "최대 체력 +12%", icon: "orange" },
  };

  /* ---------- 지역 ---------- */
  const REGIONS = {
    seoul:       { name: "서울", sub: "한강과 남산타워의 밤", stage: "seoul", hero: "lsc" },
    incheon:     { name: "인천", sub: "공항과 항구의 비밀 연구소", stage: "incheon", hero: "ssh" },
    dongducheon: { name: "동두천", sub: "단풍 물든 소요산", stage: "dongducheon", hero: "kjw" },
    gangneung:   { name: "강릉", sub: "안목해변 커피거리", stage: "gangneung", hero: "oys" },
    daegu:       { name: "대구", sub: "불타는 대프리카의 석양", stage: "daegu", hero: "khj" },
    changwon:    { name: "창원", sub: "벚꽃 흩날리는 진해", stage: "changwon", hero: "csh" },
    gwangju:     { name: "광주", sub: "무등산 주상절리", stage: "gwangju", hero: "jjh" },
    jeju:        { name: "제주", sub: "유채꽃 핀 한라산 자락", stage: "jeju", hero: "jhs" },
    daejeon:     { name: "대전 KAIST", sub: "결계에 갇힌 오리연못", stage: "kaist", hero: null },
  };

  /* ---------- 지도 노드 : [경도, 위도] ---------- */
  const NODES = {
    seoul:       { ll: [127.02, 37.52], kind: "city", region: "seoul", name: "서울" },
    incheon:     { ll: [126.58, 37.40], kind: "city", region: "incheon", name: "인천" },
    dongducheon: { ll: [127.10, 37.95], kind: "city", region: "dongducheon", name: "동두천" },
    gangneung:   { ll: [128.80, 37.73], kind: "city", region: "gangneung", name: "강릉" },
    daegu:       { ll: [128.60, 35.90], kind: "city", region: "daegu", name: "대구" },
    changwon:    { ll: [128.52, 35.28], kind: "city", region: "changwon", name: "창원" },
    gwangju:     { ll: [126.86, 35.17], kind: "city", region: "gwangju", name: "광주" },
    jeju:        { ll: [126.55, 33.42], kind: "city", region: "jeju", name: "제주" },
    daejeon:     { ll: [127.40, 36.34], kind: "final", region: "daejeon", name: "대전 KAIST" },

    suwon:    { ll: [127.10, 37.12], kind: "mob", mob: "homework", region: "seoul", name: "수원" },
    chuncheon:{ ll: [127.76, 37.86], kind: "mob", mob: "slime", region: "gangneung", name: "춘천" },
    hoengseong:{ ll: [128.02, 37.44], kind: "shop", region: "gangneung", name: "횡성 휴게소" },
    chungju:  { ll: [127.92, 36.95], kind: "mob", mob: "ghost", region: "daejeon", name: "충주" },
    cheonan:  { ll: [127.12, 36.74], kind: "shop", region: "daejeon", name: "천안 휴게소" },
    boryeong: { ll: [126.66, 36.36], kind: "mob", mob: "slime", region: "daejeon", name: "보령" },
    jeonju:   { ll: [127.12, 35.80], kind: "shop", region: "gwangju", name: "전주 한옥마을" },
    taebaek:  { ll: [128.96, 37.13], kind: "mob", mob: "boar", region: "gangneung", name: "태백" },
    andong:   { ll: [128.62, 36.56], kind: "chest", region: "daegu", name: "안동", loot: { gold: 150, item: "gukbap" } },
    pohang:   { ll: [129.30, 36.06], kind: "mob", mob: "bug", region: "daegu", name: "포항" },
    busan:    { ll: [129.06, 35.24], kind: "shop", region: "changwon", name: "부산 국제시장" },
    suncheon: { ll: [127.52, 34.98], kind: "mob", mob: "homework", region: "gwangju", name: "순천" },
    mokpo:    { ll: [126.48, 34.78], kind: "chest", region: "gwangju", name: "목포", loot: { gold: 120, item: "energy" } },
    gimcheon: { ll: [128.02, 36.10], kind: "mob", mob: "golem", region: "daegu", name: "추풍령" },
  };
  const EDGES = [
    ["seoul", "incheon"], ["seoul", "dongducheon"], ["seoul", "suwon"], ["seoul", "chuncheon"], ["incheon", "suwon"],
    ["dongducheon", "chuncheon"], ["chuncheon", "gangneung"], ["chuncheon", "hoengseong"], ["hoengseong", "gangneung"], ["suwon", "hoengseong"],
    ["suwon", "cheonan"], ["hoengseong", "chungju"], ["chungju", "cheonan"], ["cheonan", "boryeong"], ["cheonan", "daejeon"],
    ["boryeong", "jeonju"], ["daejeon", "jeonju"], ["daejeon", "gimcheon"], ["gimcheon", "daegu"], ["chungju", "gimcheon"],
    ["gangneung", "taebaek"], ["taebaek", "andong"], ["andong", "daegu"], ["chungju", "andong"], ["taebaek", "pohang"], ["pohang", "daegu"],
    ["pohang", "busan"], ["daegu", "changwon"], ["changwon", "busan"], ["changwon", "suncheon"], ["suncheon", "gwangju"], ["jeonju", "gwangju"],
    ["gwangju", "mokpo"], ["mokpo", "jeju", "sea"], ["busan", "jeju", "sea"],
  ];

  /* ---------- 이야기 ---------- */
  const STORY = {
    prologue: [
      "겨울 학기가 끝나 가던 어느 밤, 대전 KAIST.",
      "오리연못의 거위가 하늘에서 떨어진 별을 꿀꺽 삼켰다.",
      "거위는 스스로 왕이 되었고, 캠퍼스는 결계에 갇혔다. 모든 과제의 마감이 '오늘'로 바뀐 채로.",
      "결계를 여는 열쇠는 전국에 흩어진 새마을 용사들의 증표뿐.",
      "걸어라. 싸워라. 그리고 모아라. 대한민국 지도 위에서, 전설이 시작된다.",
    ],
    gate: [
      ["n", "일곱 증표가 빛나며 결계에 금이 간다!"],
      ["goose", "꽥?"],
      ["n", "대전 KAIST로 가는 길이 열렸다. 동료들이 뒤를 받치고 있다."],
    ],
    final: [
      ["goose", "꽥. (감히 짐의 연못에 발을 들이다니.)"],
      ["goose", "꽥꽥. (너희의 학점은 이미 나의 것이다.)"],
      ["p", "마감은 우리가 정해. 각오해라, 거위!"],
      ["goose", "꽤애애애액!!! (전원, 학사경고다!)"],
    ],
    ending: [
      "거위 대왕이 별을 뱉어 냈고, 결계는 눈처럼 흩어졌다.",
      "과제의 마감은 원래대로 돌아왔다. (그래서 다들 다시 과제를 하러 갔다.)",
      "거위는 오리연못으로 돌아가 평범한 거위가 되었다. 가끔 왕관을 그리워하며.",
      "그리고 여덟 명의 용사가 모인 잔디밭에, 사람들은 이름을 붙였다.",
      "새마을.",
    ],
  };

  const STATUS = {
    atkUp:   { name: "공격↑", good: true, color: "#ff8a4c" },
    defUp:   { name: "방어↑", good: true, color: "#5cc8ff" },
    spdUp:   { name: "속도↑", good: true, color: "#b4f05c" },
    regen:   { name: "재생", good: true, color: "#6ee7a8" },
    defDown: { name: "방어↓", good: false, color: "#a9a3cc" },
    slow:    { name: "둔화", good: false, color: "#8ac8ff" },
    burn:    { name: "화상", good: false, color: "#ff6a3c" },
    poison:  { name: "중독", good: false, color: "#b05cff" },
    stun:    { name: "기절", good: false, color: "#ffe27a" },
  };

  /** 능력치가 전투에서 하는 일 (캐릭터 선택/훈련 화면 설명) */
  const STAT_USE = {
    intelligence: "마법 기술 위력", power: "물리 기술 위력", personality: "마법 방어, 필살 게이지",
    strength: "물리 위력, 브레이크", stamina: "최대 체력, 물리 방어", luck: "치명타 확률", agility: "행동 순서, 패링 판정",
  };

  RPG.data = { HEROES, MOBS, ITEMS, RELICS, REGIONS, NODES, EDGES, STORY, STATUS, STAT_USE };
  RPG.ORDER = window.characters.map((c) => c.id).filter((id) => HEROES[id]);
  RPG.nameOf = (id) => (id === "goose" ? "거위 대왕" : MOBS[id] ? MOBS[id].name : (window.getCharacterById(id) || {}).name || id);
  /** 소개 문구의 별명 부분 : "소속 · 별명" → 별명 */
  RPG.epithetOf = (id) => ((window.getCharacterById(id) || {}).title || "").split(" · ").pop();
  RPG.colorOf = (id) => (HEROES[id] || MOBS[id] || {}).color || "#ffffff";
})();
