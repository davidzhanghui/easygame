# 🎮 EasyGame · 轻游 · 클래식 미니게임 모음

순수 HTML + CSS + JS로 재구현한 클래식 미니게임 30종 — 의존성 제로, 열자마자 바로 플레이.

[English](README.md) | [简体中文](README_ZH.md) | [日本語](README.ja.md) | [홈페이지 & 온라인 아케이드](https://easygame.zkf15138.workers.dev/)

## 플레이 방법

빌드 불필요. `index.html`을 더블클릭하거나 로컬 서버로 실행:

```bash
cd easygame
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/ 열기
```

홈페이지에서 `/` 키를 누르면 게임을 검색할 수 있습니다.

## 게임 목록 (30종)

| 게임 | 폴더 | 특징 |
|---|---|---|
| 🚀 라이덴 RAIDEN | `games/raiden/` | 6개 전장, 2인 협동, 스치기 강화, 연속 격추와 다단계 보스 |
| 🍄 슈퍼 마리오 | `games/super-mario-bros/` | 8개 코스, 파워업, 비밀 파이프 방, 깃대와 성 보스 |
| 🪖 탱크 배틀 | `games/tank-battle/` | 황혼의 방어선 · 25개 전장, 5개 보스, 펄스와 개조, 2인 협동, 맵 공방 |
| 🐝 갤러그 Galaga | `games/galaga/` | 편대 급강하, 견인 광선 포획과 구출 합체, 챌린지 스테이지 |
| ♞ 중국 장기 | `games/chinese-chess/` | 완전한 규칙, 3단계 Worker AI, 무르기·힌트, 박보 12문제 |
| 🃏 도우 디주 Dou Dizhu | `games/dou-dizhu/` | 지주 선언·빼앗기, 전 족보, 협력 AI, 카드 카운터, 폭탄 연출 |
| ⚫ 오목 | `games/gomoku/` | 3단계 AI + 2인 대국, 렌주 금수 규칙, 무르기·힌트 |
| 🧱 테트리스 | `games/tetris/` | 회색 10층 굴착, 마라톤, 40줄, 2분 모드에 도전하세요. 줄 삭제 중 홀드와 회전을 예약할 수 있어요. |
| 🔢 2048 | `games/game-2048/` | 4가지 보드, 되돌리기, 자동 저장 |
| 💣 지뢰찾기 | `games/minesweeper/` | 3단계 난이도, 첫 클릭 안전, 일괄 열기, 힌트 |
| 🎯 벽돌깨기 | `games/breakout/` | 패들로 조준하고 벽돌 12개를 깨면 보호막을 얻어요. 10개 스테이지와 8종 아이템, 연쇄 폭발. |
| 🫧 버블 드래곤 | `games/bubble-dragon/` | 착지점과 터질 버블을 미리 보고 반사 보너스를 노려 보세요. 12개 스테이지와 무한 모드. |
| 💎 매치3 | `games/match3/` | 줄무늬/폭탄/무지개 보석, 15스테이지 + 타임어택 |
| 🐤 Flappy Bird | `games/flappy-bird/` | 3단계 난이도, 움직이는 파이프, 연속 통과와 보호막 |
| ✈️ Sky Talon | `games/sky-talon/` | 3D 공중전 · 6개 지역, 5단계 화력, 유도 미사일과 기함 전투 |
| 🌾 Sky Farm | `games/sky-farm/` | 3D 하늘섬 농장 · 날씨 변화, 재배, 양계, 제빵 및 비행선 주문 |
| 🏎️ Turbo Drift Kart | `games/kart-racer/` | 3D 카트 레이싱 · Three.js 3D, 드리프트 부스트, 아이템 5종, 싱글 / 2인 화면 분할 |
| 🍄 Mengmeng Adventure | `games/mengmeng-rpg/` | SD 액션 RPG · 3직업, 맵 10개, 장비 강화, 펫, 자동 전투 (게임 내 텍스트는 현재 중국어만 지원) |
| 🐍 Snake | `games/snake/` | 3D 섬 · 점프, 최대 5배 연속 보너스 |
| 🃏 Memory Match | `games/memory/` | 짝 맞추기 · 기억력, 2인, 가족 |
| 🐱 Talking Cat | `games/talking-cat/` | 3D 펫 키우기, 목소리 따라하기, 20초 공놀이 |
| 🌻 Plants vs. Zombies | `games/pvz/` | 타워 디펜스 · 디펜스, 덱, 무한 |
| 🍬 Moe Garden | `games/pvz-moe/` | 모에 타워 디펜스 · 디펜스, 모에, 이펙트 |
| 🧽 스폰지밥 vs 좀비 | `games/spongebob-vs-zombies/` | 해저 타워 디펜스 · 12명 친구들, 9종 해저 좀비, 12스테이지 + 무한 조류 |
| 💎 Crystal Guardians | `games/tower-defense/` | 전략 타워 디펜스 · TD, 강화, 보스 |
| 🟡 Pac-Man | `games/pacman/` | 클래식과 별의 고리에서 각자 최고 기록에 도전하세요. 파워 남은 시간과 마지막 10개 점이 표시됩니다. |
| 🍉 Watermelon Merge | `games/suika/` | 물리 합성 · 합성, 물리, 힐링 |
| 🀄 Idiom Wordle | `games/idiom-guess/` | 단어 퍼즐 · 성어, 데일리, 병음 |
| 🥷 Fruit Ninja | `games/fruit-ninja/` | 스와이프 베기 · 베기, 콤보, 시원함 |
| 📦 Sokoban | `games/sokoban/` | 두뇌 퍼즐 · 밀기, 스테이지, 되돌리기 |

## 기술 특징

- 🖼️ 네이티브 Canvas 2D 렌더링, 프레임 단위 정밀 제어
- 🔊 WebAudio 합성 효과음·BGM, 외부 오디오 파일 없음
- 💾 `localStorage`에 최고 기록·진행 상황·설정 저장
- 📱 모바일 터치 조작 지원
- ⚡ 의존성 제로 — 각 게임은 `index.html` + `game.js` 폴더 하나로 완결

## 디렉토리 구조

```
easygame/
├── index.html          # 홈(검색 + 필터 + 게임 카드)
├── favicon.svg
├── assets/             # 공용 UI / 다국어 / 오디오 / 터치 스크립트
└── games/              # 모든 게임 (게임당 폴더 하나)
    ├── raiden/         # 각 게임: index.html + game.js (+ styles.css)
    │   ├── index.html
    │   ├── game.js
    │   └── ...
    ├── tetris/
    └── ...
```

각 게임 폴더에는 해당 게임만 있고, 공용 스타일과 스크립트는 `assets/`에서 불러옵니다. 저장소 루트에서 서버를 띄우고 `games/<name>/`을 여세요.

## 기여하기

PR 환영: 버그 수정, 새 게임 추가, AI·조작감 개선. 유일한 조건은 의존성 없이 유지하는 것입니다.

## 라이선스 및 고지

- 본 저장소의 코드는 오리지널 구현이며 [MIT 라이선스](LICENSE)로 공개됩니다.
- `games/kart-racer/music/` 및 `games/mengmeng-rpg/bgm/`의 배경 음악은 제3자 음악가의 작품으로 MIT 적용 대상이 아닙니다. 각 곡의 CC0 / CC BY / CC BY-SA 라이선스에 따라 사용하며, 저작자 표시는 각 폴더의 `CREDITS.md`를 참고하세요.
- 게임 이름·디자인·규칙은 각 원권리자에게 귀속됩니다(예: 테트리스, 슈퍼 마리오, 라이덴, 갤러그, 탱크 배틀). 본 프로젝트는 학습 목적의 비상업 팬 트리뷰트이며, 정식 버전을 응원해 주세요.
