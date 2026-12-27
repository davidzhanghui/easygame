<div align="center">
  <img src="docs/assets/app-icon.svg" width="112" height="112" alt="EasyGame App Icon" />
  <h1>EasyGame · 轻游</h1>
  <p><strong>30 classic mini-games &amp; ARPG adventures rebuilt with pure HTML + CSS + JavaScript — zero dependencies, playable out of the box, with a Tauri v2 desktop edition.</strong></p>

  <p>
    <a href="README.md"><strong>English</strong></a> &nbsp;·&nbsp;
    <a href="README_ZH.md">简体中文</a> &nbsp;·&nbsp;
    <a href="README.ja.md">日本語</a> &nbsp;·&nbsp;
    <a href="README.ko.md">한국어</a> &nbsp;·&nbsp;
    <a href="https://easygame.zkf15138.workers.dev/">Homepage &amp; Live Arcade (30 Games · 45s Film)</a> &nbsp;·&nbsp;
    <a href="https://easy-series.zkf15138.workers.dev/">Easy Series</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Games-30%20Built--in-22D3EE?style=flat-square" alt="30 Games" />
    <img src="https://img.shields.io/badge/Stack-Pure%20Vanilla%20JS-F59E0B?style=flat-square" alt="Pure Vanilla JS" />
    <img src="https://img.shields.io/badge/Desktop-macOS%20%7C%20Win%20%7C%20Linux-10B981?style=flat-square" alt="Tauri v2 Desktop" />
    <img src="https://img.shields.io/badge/Languages-ZH%20%7C%20EN%20%7C%20JA%20%7C%20KO-6366F1?style=flat-square" alt="4 Languages" />
    <img src="https://img.shields.io/badge/License-MIT-555555?style=flat-square" alt="MIT License" />
  </p>
</div>

---

## Why EasyGame?

Most web arcade sites are buried in ads, trackers, or bloated bundler pipelines. **EasyGame (轻游)** packs a complete 30-game arcade hall into clean, readable, zero-dependency front-end code that runs directly from `index.html` or as a native cross-platform desktop app:

- **Zero Dependencies & Out-of-the-Box**: Pure HTML + CSS + JavaScript with Canvas 2D and Three.js 3D experiences. Open `index.html` locally or launch any `games/<name>/` folder directly — zero npm install or build step required for web play.
- **Playable & Hackable Source**: Every game lives in its own isolated folder (`index.html` + `game.js`), sharing reusable UI, i18n (`zh/en/ja/ko`), WebAudio synthesizer (`assets/bgm.js`), and touch controls (`assets/kit.js`, `assets/touch.js`).
- **Offline Desktop Edition (`feat/tauri-desktop`)**: Cross-platform Tauri v2 desktop builds for **macOS (Apple Silicon & Intel)**, **Windows (NSIS & MSI)**, and **Ubuntu (AppImage & deb)** with built-in auto-updates.

---

## Screenshots & 45s Promo Film

<div align="center">
  <table>
    <tr>
      <td align="center" width="50%">
        <img src="docs/screenshots/hall-dark.png" width="480" alt="EasyGame Arcade Hall Dark" /><br />
        <sub><strong>Arcade Hall (Dark Theme)</strong> — Instant `/` search, 6 genre filters &amp; 4 languages</sub>
      </td>
      <td align="center" width="50%">
        <img src="docs/screenshots/game-raiden.png" width="480" alt="Raiden 2P Co-op" /><br />
        <sub><strong>Raiden 2P Co-op</strong> — 6 war zones, multi-phase bosses &amp; switchable weapons</sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="50%">
        <img src="docs/screenshots/game-spongebob.png" width="480" alt="SpongeBob vs Zombies" /><br />
        <sub><strong>SpongeBob vs. Zombies</strong> — 12 Bikini Bottom defenders &amp; 9 sea zombies</sub>
      </td>
      <td align="center" width="50%">
        <img src="docs/screenshots/game-sky-farm.png" width="480" alt="Sky Farm 3D" /><br />
        <sub><strong>Sky Farm 3D</strong> — Three.js isometric voxel island with day-night &amp; weather</sub>
      </td>
    </tr>
  </table>
</div>

> **45s Product Film & Live Arcade**: Visit **[easygame.zkf15138.workers.dev](https://easygame.zkf15138.workers.dev/)** to play all 30 games right away and watch the embedded 1080p promo video ([`docs/assets/easygame-promo.mp4`](docs/assets/easygame-promo.mp4)).

---

## Complete Game Catalog (30 Games)

| Game | Folder | Genre | Highlights |
|---|---|---|---|
| 🚀 Raiden | `games/raiden/` | Shooters | 6 zones, 2P co-op, graze boosts, kill chains and multi-phase bosses |
| 🍄 Super Mario Bros | `games/super-mario-bros/` | Pixel | 8 levels, power-ups, secret pipe rooms, flagpole & castle bosses |
| 🪖 Tank Battle | `games/tank-battle/` | Shooters | Last Light · 25 missions, 5 bosses, EMP, field upgrades, 2P co-op and map workshop |
| 🐝 Galaga | `games/galaga/` | Shooters | Formation dives, tractor beam capture & dual-fighter rescue, challenging stages |
| ♞ Chinese Chess | `games/chinese-chess/` | Board | Full rules, 3-level Web Worker AI, hints/undo, 12 endgame puzzles |
| 🃏 Dou Dizhu | `games/dou-dizhu/` | Board | Bid & steal, all combos, teamwork AI, card counter, bomb/rocket effects |
| ⚫ Gomoku | `games/gomoku/` | Board | 3-level AI, PvP, optional Renju forbidden moves, hints/undo |
| 🧱 Tetris | `games/tetris/` | Puzzle | Dig through 10 grey layers, play Marathon, sprint to 40 lines or race a two-minute clock. Queue rotations and holds during clears. |
| 🔢 2048 | `games/game-2048/` | Puzzle | 4 board sizes, undo, auto-save |
| 💣 Minesweeper | `games/minesweeper/` | Puzzle | 3 difficulties, safe first click, chording, hints |
| 🎯 Breakout | `games/breakout/` | Casual | Aim with the paddle. Break 12 bricks with the ball for a shield. Chain explosions across 10 stages with 8 power-ups. |
| 🫧 Bubble Dragon | `games/bubble-dragon/` | Puzzle | Preview the landing spot and matching group. Bank shots earn extra points in 12 levels and endless play. |
| 💎 Match 3 | `games/match3/` | Puzzle | Striped/bomb/rainbow gems, 15 levels + blitz |
| 🐤 Flappy Bird | `games/flappy-bird/` | Casual | 3 difficulties, moving pipes, ring streaks and shields |
| ✈️ Sky Talon | `games/sky-talon/` | Shooters | 3D jet combat, six sectors, five firepower levels, homing missiles and flagship battles |
| 🌾 Sky Farm | `games/sky-farm/` | Casual | 3D voxel island, dynamic weather, crops, hens, baking and airship orders |
| 🏎️ Turbo Drift Kart | `games/kart-racer/` | Casual | Three.js 3D kart racing, drift boosts, 5 items, solo or 2P split-screen |
| 🍄 Mengmeng Adventure | `games/mengmeng-rpg/` | Action RPG | Chibi Action RPG: 3 classes, 10 maps, gear enhancement, pets, auto-battle |
| 🐍 Snake | `games/snake/` | Casual | 3D island, jumps, 5× apple streaks and three game modes |
| 🃏 Memory Match | `games/memory/` | Puzzle | Classic card matching with 2P & family modes |
| 🐱 Talking Cat | `games/talking-cat/` | Casual | Interactive 3D pet, voice mimicry and 20-second ball challenge |
| 🌻 Plants vs. Zombies | `games/pvz/` | Casual | Classic tower defense with deck building & endless mode |
| 🍬 Moe Garden | `games/pvz-moe/` | Casual | Kawaii-styled tower defense with vibrant VFX |
| 🧽 SpongeBob vs. Zombies | `games/spongebob-vs-zombies/` | Casual | 12 Bikini Bottom defenders, 9 sea zombies, 12 stages + Endless Tide |
| 💎 Crystal Guardians | `games/tower-defense/` | Casual | Strategy TD with tower upgrades & boss waves |
| 🟡 Pac-Man | `games/pacman/` | Pixel | Chase separate records in Classic and Orbit mazes. Watch the power timer and look for the last 10 glowing dots. |
| 🍉 Watermelon Merge | `games/suika/` | Casual | Physics-based relaxing fruit merge puzzle |
| 🀄 Idiom Wordle | `games/idiom-guess/` | Puzzle | Daily Chinese idiom deduction with pinyin clues |
| 🥷 Fruit Ninja | `games/fruit-ninja/` | Casual | Swipe & slice combos with juicy particle splashes |
| 📦 Sokoban | `games/sokoban/` | Puzzle | 30 solver-verified levels with 3-star optimal step challenge |

---

## Architecture

```mermaid
flowchart TB
    subgraph Entry["Web & Desktop Entry"]
        Hall["index.html<br/>Search · Genre Filters · 4-Lang I18n · Theme Switcher"]
        Desktop["feat/tauri-desktop (Tauri v2)<br/>macOS DMG · Windows NSIS/MSI · Linux AppImage/deb"]
    end

    subgraph Shared["Zero-Build Shared Toolkit (assets/)"]
        UI["ui.css + theme.js + i18n.js<br/>Light/Dark Tokens · 4-Locale Switching"]
        Audio["bgm.js<br/>Procedural WebAudio Synth & SFX"]
        Input["kit.js + touch.js<br/>Mobile D-Pad & Responsive Framing"]
    end

    subgraph Games["30 Isolated Game Modules (games/*/)"]
        Canvas["2D Canvas & Physics<br/>Raiden · Tetris · PvZ · SpongeBob · Mario"]
        Three["Three.js 3D Worlds<br/>Sky Farm · Kart Racer · 3D Snake · Sky Talon"]
        Worker["Web Worker AI<br/>Chinese Chess · Gomoku · Dou Dizhu"]
    end

    subgraph Storage["Local Persistence"]
        LS[("Browser localStorage<br/>High Scores · Saves · Theme & Lang Prefs")]
    end

    Desktop --> Hall
    Hall --> Games
    Games --> Shared
    Games --> Storage
    Hall --> Storage
```

---

## Project Structure

```text
easygame/
├── index.html                          # Main 30-game arcade hall (zero-build entry)
├── favicon.svg                         # Arcade controller SVG icon
├── vercel.json                         # Vercel redirects & cache headers
├── robots.txt / sitemap.xml            # Search engine indexing configuration
├── assets/                             # Shared UI, i18n, WebAudio BGM, touch & fonts
│   ├── ui.css / game-page.css          # Unified arcade hall & in-game frame styles
│   ├── i18n.js / theme.js              # Multi-language & light/dark theme helpers
│   ├── bgm.js / kit.js / touch.js      # Procedural WebAudio engine & touch controls
│   └── fonts/                          # Self-hosted title fonts
├── games/                              # 30 independent game folders (index.html + game.js)
│   ├── raiden/
│   ├── spongebob-vs-zombies/
│   ├── sky-farm/
│   ├── chinese-chess/
│   └── ...
├── docs/                               # 45s promo video, screenshots, app icon & 3-ratio covers
│   ├── screenshots/                    # Real hall & gameplay captures
│   └── assets/                         # App icon, easygame-promo.mp4, poster & 3-ratio covers
├── README.md                           # English documentation
├── README_ZH.md                        # 简体中文文档
├── README.ja.md                        # 日本語ドキュメント
└── README.ko.md                        # 한국어 문서
```

---

## Quick Start

### 1. Play in Browser (Zero Build)

```bash
git clone https://github.com/davidzhanghui/easygame.git
cd easygame
python3 -m http.server 8000
# Open http://localhost:8000/ in your browser (press "/" to search games)
```

### 2. Desktop Edition (macOS / Windows / Linux)

Download prebuilt installers from [GitHub Releases](https://github.com/davidzhanghui/easygame/releases) (`feat/tauri-desktop` branch builds):
- **macOS (Apple Silicon & Intel)**: Open the `.dmg` and drag `EasyGame.app` into `Applications`. Since the app is not Apple-notarized, run once if Gatekeeper warns:
  ```bash
  xattr -dr com.apple.quarantine "/Applications/EasyGame.app"
  ```
- **Windows**: Run `-setup.exe` or `.msi` (click "More info → Run anyway" on first SmartScreen prompt).
- **Linux**: Use `.AppImage` or `.deb`.

---

## Contributing & License

Pull requests are welcome for bug fixes, gameplay polish, AI improvements, or new dependency-free mini-games.

- Original code in this repository is licensed under the [MIT License](LICENSE).
- Third-party music tracks in `games/kart-racer/music/` and `games/mengmeng-rpg/bgm/` follow their respective CC0 / CC BY / CC BY-SA licenses (see `CREDITS.md` in those folders).
- Classic game names and designs belong to their respective original copyright holders; this repository is a non-commercial educational tribute.

---

## Easy Series · [轻系列家族](https://easy-series.zkf15138.workers.dev/)

| App | 中文名 | Platform & Stack | Highlights | Repo | Landing Page |
|---|---|---|---|---|---|
| **EasyLib** | 轻阅 | iOS / iPadOS 17+ · SwiftUI / SwiftData | Zero-dependency e-book reader, RSS/AIHOT & 4-protocol AI companion | [davidzhanghui/easylib](https://github.com/davidzhanghui/easylib) | [easylib](https://easylib.zkf15138.workers.dev/) |
| **EasyBook** | 轻书 | Web · Static HTML | 42 classics, 777 question-driven deep book teardowns | [davidzhanghui/easybook](https://github.com/davidzhanghui/easybook) | [easybook](https://easybook.zkf15138.workers.dev/) |
| **EasyGame** | 轻游 | Web (Vanilla JS) & Tauri v2 | 30 dependency-free classic mini-games, zero-build & cross-platform | [davidzhanghui/easygame](https://github.com/davidzhanghui/easygame) | [easygame](https://easygame.zkf15138.workers.dev/) |
| **EasyMail** | 轻邮 | macOS 12+ · Rust + GPUI | Local-first multi-account email client, FTS5 search & CLI/MCP | [davidzhanghui/easymail](https://github.com/davidzhanghui/easymail) | [easymail](https://easymail.zkf15138.workers.dev/) |
| **EasyBar** | 轻吧 | macOS 15+ · Pure Swift | Selection floating toolbar, privacy-masked AI translate & 12-module Deck | [davidzhanghui/easybar](https://github.com/davidzhanghui/easybar) | [easybar](https://easybar.zkf15138.workers.dev/) |
| **EasyLark** | 轻雀 | macOS 12+ · Rust + GPUI | Local block document editor with boards, sketches, sheets & databases | [davidzhanghui/easylark](https://github.com/davidzhanghui/easylark) | [easylark](https://easylark.zkf15138.workers.dev/) |
