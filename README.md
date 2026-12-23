# ⚔️ KAIST 새마을 RPG

KAIST 학생 캐릭터들의 능력치를 보고, 순위를 매기고, 대결시키는 웹사이트입니다.
HTML / CSS / Vanilla JavaScript 만 사용합니다.

## 📁 구조

```
index.html        # 메인 (캐릭터 목록)
ranking.html      # 능력치 랭킹
battle.html       # 캐릭터 상세/대결 (battle.html?id=캐릭터ID)
css/common.css    # 공통 디자인 토큰 + 네비게이션
css/ranking.css   # 랭킹 페이지 전용
js/data.js        # 공통 캐릭터 데이터 + 계산 함수
js/ranking.js     # 랭킹 페이지 로직
```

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
