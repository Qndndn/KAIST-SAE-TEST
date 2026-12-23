# ⚔️ KAIST 새마을 RPG

KAIST 학생 캐릭터들의 능력치를 보고, 순위를 매기고, 대한민국 지도 위에서 픽셀 전투를 벌이는 웹사이트입니다.
HTML / CSS / Vanilla JavaScript 만 사용합니다.

## 📁 구조

```
index.html        # 메인 (캐릭터 목록)
game.html         # 전국 원정 (픽셀 RPG). ?hero=ID, ?mode=versus&a=ID&b=ID 로 바로 진입
ranking.html      # 능력치 랭킹
battle.html       # 캐릭터 상세/대결 (battle.html?id=캐릭터ID)
css/common.css    # 공통 디자인 토큰 + 네비게이션
css/ranking.css   # 랭킹 페이지 전용
js/data.js        # 공통 캐릭터 데이터 + 계산 함수
js/ranking.js     # 랭킹 페이지 로직
js/pixel-site.js  # 메인/대결 페이지에서 픽셀 캐릭터를 그리는 연결 코드
css/game.css      # 전국 원정 전용
js/game/          # 전국 원정 (아래 표 참고)
```

## 🗺️ 전국 원정 (game.html)

캐릭터를 고르고 지도에서 지역을 눌러 그곳의 캐릭터와 싸웁니다. 증표 7개를 모으면 대전 KAIST의 결계가 풀립니다.

| 지역 | 캐릭터 | 지역 | 캐릭터 |
|---|---|---|---|
| 서울 | 이승찬 | 동두천 | 김지원 |
| 대구 | 권효진 | 광주 | 정재홍 |
| 창원 | 최세현 | 강릉 | 오윤서 |
| 인천 | 송수환 | 제주 | 정희석 |

조작: 방향키와 Space, 또는 터치. 고리가 겹치는 순간 누르면 공격이 강해지고, 방어할 때는 패링이 됩니다. 진행 상황은 브라우저(localStorage)에 저장됩니다.

| 파일 | 내용 |
|---|---|
| `core.js` | 시계, 화면, 입력, 저장 |
| `pixel.js` `sprites.js` `monsters.js` | 픽셀 그리기, 캐릭터, 몬스터 |
| `world.js` | 지역 배치, 기술, 대사, 아이템 데이터 |
| `korea.js` `map.js` | 지도 그림, 지도 화면 |
| `stages.js` `fx.js` `skills.js` | 전투 배경, 효과, 기술 연출 |
| `rules.js` `battle.js` | 전투 계산, 전투 진행 |
| `ui.js` `audio.js` `scenes.js` `main.js` | 창과 메뉴, 소리, 나머지 화면, 시작점 |

밸런스 조정: 캐릭터별 기술은 `world.js`의 `HEROES`, 능력치 격차는 `rules.js`의 `eff`, 원정 난이도는 `rules.js`의 `FOE`에서 바꿉니다. 글꼴은 [Galmuri](https://github.com/quiple/galmuri)(SIL OFL)를 CDN으로 불러옵니다.

## 🧩 공통 데이터 (js/data.js)

| 이름 | 설명 |
|---|---|
| `window.characters` | 캐릭터 배열 `{ id, name, title, emoji, stats }` |
| `window.STATS` | 능력치 목록 `{ key, label, icon, color }` |
| `getTotalStat(c)` | 능력치 합계 |
| `getAverageStat(c)` | 능력치 평균 |
| `getCharacterById(id)` | id로 캐릭터 조회 |
| `getGrade(v, max)` | S/A/B/C/D 등급 |

능력치 키: `intelligence`(지능), `power`(무력), `personality`(인성), `strength`(근력), `stamina`(지구력), `luck`(운), `agility`(민첩성)

## 🤝 협업 규칙

- 각자 담당 페이지 파일만 수정합니다.
- `common.css`, `data.js` 수정은 팀원과 상의 후 진행합니다.
- 모든 페이지는 `common.css` → 페이지 CSS, `data.js` → 페이지 JS 순서로 불러옵니다.
- 공통 네비게이션(`.site-nav`) 마크업을 동일하게 유지합니다.
