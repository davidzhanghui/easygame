<div align="center">
  <img src="docs/assets/app-icon.svg" width="112" height="112" alt="轻游 EasyGame 图标" />
  <h1>轻游 · EasyGame</h1>
  <p><strong>30 款零依赖纯原生 HTML + CSS + JS 经典小游戏与 ARPG 合集，网页开箱即玩，同时提供跨平台 Tauri v2 桌面端</strong></p>

  <p>
    <a href="README.md">English</a> &nbsp;·&nbsp;
    <a href="README_ZH.md"><strong>简体中文</strong></a> &nbsp;·&nbsp;
    <a href="README.ja.md">日本語</a> &nbsp;·&nbsp;
    <a href="README.ko.md">한국어</a> &nbsp;·&nbsp;
    <a href="https://easygame.zkf15138.workers.dev/">产品主页与在线游戏大厅（30 款 · 含 45s 宣传片）</a> &nbsp;·&nbsp;
    <a href="https://easy-series.zkf15138.workers.dev/">轻系列主页</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/游戏数量-30%20款原生游戏-22D3EE?style=flat-square" alt="30款原生游戏" />
    <img src="https://img.shields.io/badge/技术栈-纯原生%20HTML%2BCSS%2BJS-F59E0B?style=flat-square" alt="纯原生JS" />
    <img src="https://img.shields.io/badge/桌面端-macOS%20%7C%20Win%20%7C%20Linux-10B981?style=flat-square" alt="Tauri v2 桌面端" />
    <img src="https://img.shields.io/badge/语言-中%20%7C%20英%20%7C%20日%20%7C%20韩-6366F1?style=flat-square" alt="四语言自适应" />
    <img src="https://img.shields.io/badge/License-MIT-555555?style=flat-square" alt="MIT License" />
  </p>
</div>

---

## 为什么做「轻游」？

很多在线小游戏网站充斥着弹窗广告与追踪脚本，前端工程也越来越重。**轻游（EasyGame）** 希望把整间记忆里的街机厅装进极简、纯净、源码可读的纯原生网页里：

- **零依赖开箱即玩**：纯 HTML + CSS + JS（部分 3D 作品采用程序化 Three.js 场景），无需打包构建步骤，起一个静态服务或直接点开即可开玩，所有存档与最高分只保留在本地 `localStorage`。
- **源码即教程**：每款游戏独立一个目录（`index.html` + `game.js`），共享 `assets/` 下的主题、四语言字典、WebAudio 程序化合成音序（`bgm.js`）以及移动端触控适配（`kit.js` / `touch.js`），非常适合学习 Canvas 2D、状态机与游戏 AI。
- **跨平台桌面端（`feat/tauri-desktop`）**：基于 Tauri v2 打包 **macOS（Apple Silicon & Intel）**、**Windows（NSIS & MSI）** 与 **Ubuntu（AppImage & deb）** 安装包，支持自动检查更新与离线畅玩。

---

## 实机预览与 45 秒宣传片

<div align="center">
  <table>
    <tr>
      <td align="center" width="50%">
        <img src="docs/screenshots/hall-dark.png" width="480" alt="轻游暗夜街机大厅" /><br />
        <sub><strong>街机大厅（暗夜主题）</strong> — 按 <code>/</code> 秒搜、六大品类筛选与中英日韩切换</sub>
      </td>
      <td align="center" width="50%">
        <img src="docs/screenshots/game-raiden.png" width="480" alt="雷电双人街机" /><br />
        <sub><strong>雷电 RAIDEN</strong> — 六大战区、多阶段 Boss 与双人同屏联机</sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="50%">
        <img src="docs/screenshots/game-spongebob.png" width="480" alt="海绵宝宝大战僵尸" /><br />
        <sub><strong>海绵宝宝大战僵尸</strong> — 12 位比奇堡伙伴与 9 种海底僵尸</sub>
      </td>
      <td align="center" width="50%">
        <img src="docs/screenshots/game-sky-farm.png" width="480" alt="浮岛农场 3D" /><br />
        <sub><strong>浮岛农场 Sky Farm</strong> — Three.js 像素 3D 等距种田与昼夜天气</sub>
      </td>
    </tr>
  </table>
</div>

> **统一主页与 45 秒产品宣传片**：访问 **[easygame.zkf15138.workers.dev](https://easygame.zkf15138.workers.dev/)** 可直接畅玩全部 30 款游戏、下载三平台桌面版并观看内置 1080p 宣传片（[`docs/assets/easygame-promo.mp4`](docs/assets/easygame-promo.mp4)）。

---

## 完整游戏列表（30 款）

| 游戏 | 目录 | 品类 | 特色亮点 |
|---|---|---|---|
| 🚀 雷电 RAIDEN | `games/raiden/` | 射击街机 | 六大战区，双人协作、擦弹超载、连杀倍率与多阶段 Boss |
| 🍄 超级马里奥 | `games/super-mario-bros/` | 像素冒险 | 8 个关卡，蘑菇火花无敌星，隐藏水管房间，旗杆与魔王城 |
| 🪖 坦克大战 | `games/tank-battle/` | 射击街机 | 余晖防线 · 5 章 25 关、5 台首领、脉冲与战车改装、双人合作、地图工坊 |
| 🐝 小蜜蜂 Galaga | `games/galaga/` | 射击街机 | 编队俯冲，牵引光束俘虏与双机合体，挑战关 |
| ♞ 中国象棋 | `games/chinese-chess/` | 棋牌桌游 | 完整规则，三档 Web Worker AI，悔棋提示，12 道残局 |
| 🃏 斗地主 | `games/dou-dizhu/` | 棋牌桌游 | 叫地主抢地主，全牌型，队友配合 AI，记牌器，炸弹王炸特效 |
| ⚫ 五子棋 | `games/gomoku/` | 棋牌桌游 | 三档 AI + 双人，可选连珠禁手，悔棋提示 |
| 🧱 俄罗斯方块 | `games/tetris/` | 益智解谜 | 在挖掘赛中清掉 10 层灰砖，也能挑战马拉松、40 行冲刺和 2 分钟限时。消行时可提前旋转或暂存下一块。 |
| 🔢 2048 | `games/game-2048/` | 益智解谜 | 四种棋盘尺寸、撤销与本地自动存档 |
| 💣 扫雷 | `games/minesweeper/` | 益智解谜 | 三档难度，首击安全，一键展开，智能提示 |
| 🎯 打砖块 | `games/breakout/` | 敏捷休闲 | 移动球拍瞄准发球，击碎 12 块砖充满一次护盾。挑战 10 关，利用 8 种道具打出连锁爆炸。 |
| 🫧 泡泡龙 | `games/bubble-dragon/` | 益智解谜 | 预览反弹落点和消除范围，借墙反弹拿额外分数。12 关和无尽模式都能用彩虹泡泡消除大片色团。 |
| 💎 宝石消除 | `games/match3/` | 益智解谜 | 条纹/炸弹/彩虹宝石，15 关 + 限时挑战 |
| 🐤 Flappy Bird | `games/flappy-bird/` | 敏捷休闲 | 三档难度，移动水管，连续穿环解锁护盾 |
| ✈️ 星隼突击 | `games/sky-talon/` | 射击街机 | 3D 飞行射击、六大战区、五级火力、追踪导弹与旗舰战 |
| 🌾 浮岛农场 | `games/sky-farm/` | 敏捷休闲 | 3D 像素浮岛、昼夜天气、批量耕作、养鸡烘焙与飞艇订单 |
| 🏎️ 疾风卡丁车 | `games/kart-racer/` | 敏捷休闲 | Three.js 3D 卡丁车竞速、漂移集气、五种道具、单人 / 双人分屏 |
| 🍄 萌萌大陆冒险记 | `games/mengmeng-rpg/` | 动作角色扮演 | Q 版动作 RPG：三职业、10 张地图、装备强化、宠物、自动战斗 |
| 🐍 贪吃蛇 | `games/snake/` | 敏捷休闲 | 3D 浮岛、跳跃越障、五倍连吃，经典 / 穿墙 / 迷宫 |
| 🃏 记忆翻牌 | `games/memory/` | 益智解谜 | 益智记忆配对，支持双人轮流与亲子模式 |
| 🐱 汤姆猫 | `games/talking-cat/` | 敏捷休闲 | 3D 宠物养成、语音学舌、20 秒颠球挑战 |
| 🌻 植物大战僵尸 | `games/pvz/` | 敏捷休闲 | 经典植物塔防、自由组卡与无尽模式 |
| 🍬 萌可花园 | `games/pvz-moe/` | 敏捷休闲 | 萌系画风塔防与绚丽粒子特效 |
| 🧽 海绵宝宝大战僵尸 | `games/spongebob-vs-zombies/` | 敏捷休闲 | 12 位比奇堡伙伴、9 种海底僵尸、12 大海底关卡 + 无尽潮汐 |
| 💎 水晶守卫 | `games/tower-defense/` | 敏捷休闲 | 策略防御塔升级、索敌优先级与 Boss 战 |
| 🟡 吃豆人 | `games/pacman/` | 像素冒险 | 在经典和星环两张迷宫中分别挑战最高分。观察追击状态，抓住能量倒计时反击，最后 10 颗豆子会发光。 |
| 🍉 合成大西瓜 | `games/suika/` | 敏捷休闲 | 物理碰撞合成水果解压玩法 |
| 🀄 猜成语 | `games/idiom-guess/` | 益智解谜 | 每日一题四字成语推理与拼音声调提示 |
| 🥷 水果忍者 | `games/fruit-ninja/` | 敏捷休闲 | 划屏切水果连击与果汁飞溅特效 |
| 📦 推箱子 | `games/sokoban/` | 益智解谜 | 30 道求解器验证关卡与三星最优步数挑战 |

---

## 技术架构

```mermaid
flowchart TB
    subgraph Entry["网页大厅与桌面端入口"]
        Hall["index.html<br/>即时搜索 · 品类筛选 · 四语言切换 · 深浅主题"]
        Desktop["feat/tauri-desktop (Tauri v2)<br/>macOS DMG · Windows NSIS/MSI · Linux AppImage/deb"]
    end

    subgraph Shared["零构建共享套件（assets/）"]
        UI["ui.css + theme.js + i18n.js<br/>明暗设计令牌 · 中英日韩实时切换"]
        Audio["bgm.js<br/>WebAudio 程序化芯片音乐与音效合成"]
        Input["kit.js + touch.js<br/>移动端虚拟方向键与自适应画框"]
    end

    subgraph Games["30 款独立游戏模块（games/*/）"]
        Canvas["原生 2D Canvas & 物理引擎<br/>雷电 · 俄罗斯方块 · 海绵宝宝 · 马里奥"]
        Three["Three.js 3D 场景<br/>浮岛农场 · 疾风卡丁车 · 3D 贪吃蛇 · 星隼突击"]
        Worker["Web Worker 对弈 AI<br/>中国象棋 · 五子棋 · 斗地主"]
    end

    subgraph Storage["本地持久化"]
        LS[("浏览器 localStorage<br/>最高分 · 关卡进度 · 主题与语言偏好")]
    end

    Desktop --> Hall
    Hall --> Games
    Games --> Shared
    Games --> Storage
    Hall --> Storage
```

---

## 目录结构

```text
easygame/
├── index.html                          # 30 款游戏主页大厅（搜索 + 分类 + 游戏卡片）
├── favicon.svg                         # 街机手柄 SVG 品牌图标
├── vercel.json                         # Vercel 重定向与静态缓存配置
├── robots.txt / sitemap.xml            # 搜索引擎索引配置
├── assets/                             # 公共 UI / 四语言 / WebAudio 音频 / 触控脚本
│   ├── ui.css / game-page.css          # 大厅与游戏内框统一视觉样式
│   ├── i18n.js / theme.js              # 多语言字典与明暗主题切换逻辑
│   ├── bgm.js / kit.js / touch.js      # 程序化音序合成与移动端触控面板
│   └── fonts/                          # 自托管标题字体子集
├── games/                              # 30 款独立游戏目录（每款含 index.html + game.js）
│   ├── raiden/
│   ├── spongebob-vs-zombies/
│   ├── sky-farm/
│   ├── chinese-chess/
│   └── ...
├── docs/                               # 实机截图、45s 宣传视频与三比例社交封面
│   ├── screenshots/                    # 大厅与游戏实机截图
│   └── assets/                         # 品牌图标、easygame-promo.mp4、海报与三比例封面
├── README.md                           # 英文完整文档
├── README_ZH.md                        # 简体中文完整文档
├── README.ja.md                        # 日本語文档
└── README.ko.md                        # 한국어文档
```

---

## 快速开始

### 1. 网页端直接运行（零构建）

```bash
git clone https://github.com/davidzhanghui/easygame.git
cd easygame
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000/，按 "/" 可快速搜索游戏
```

### 2. 安装跨平台桌面版

前往 [GitHub Releases](https://github.com/davidzhanghui/easygame/releases) 下载对应系统安装包（基于 `feat/tauri-desktop` 分支自动构建）：
- **macOS（Apple Silicon / Intel）**：打开 `.dmg` 将 `EasyGame.app` 拖入「应用程序」。本应用未经 Apple 公证，首次提示“已损坏”请在终端执行：
  ```bash
  xattr -dr com.apple.quarantine "/Applications/EasyGame.app"
  ```
- **Windows**：运行 `-setup.exe` 或 `.msi` 安装包（首次如遇 SmartScreen 提示，点「更多信息 → 仍要运行」）。
- **Linux**：提供 `.AppImage` 与 `.deb` 安装包。

---

## 参与贡献与开源协议

欢迎提交 Issue 或 Pull Request：修 Bug、加新游戏、优化 AI 与手感，唯一原则是保持**零外部构建依赖**。

- 本仓库原创代码基于 [MIT License](LICENSE) 开源。
- `games/kart-racer/music/` 与 `games/mengmeng-rpg/bgm/` 下的第三方背景音乐分别遵循 CC0 / CC BY / CC BY-SA 协议，署名见各自目录中的 `CREDITS.md`。
- 经典游戏名称与原始玩法版权归各自原版权方所有；本项目仅作非商业学习交流与致敬，请支持正版。

---

## 「轻」系列家族 · [Easy Series](https://easy-series.zkf15138.workers.dev/)

| 应用 | 英文名 | 平台与技术栈 | 核心定位 | 仓库 | 落地页 |
|---|---|---|---|---|---|
| **轻阅** | EasyLib | iOS / iPadOS 17+ · SwiftUI / SwiftData | 零第三方 Swift 依赖的本地阅读、RSS/AIHOT 与四协议 AI 伴读工作台 | [davidzhanghui/easylib](https://github.com/davidzhanghui/easylib) | [easylib](https://easylib.zkf15138.workers.dev/) |
| **轻书** | EasyBook | Web · 自包含静态 HTML | 42 本经典共 777 篇问题导向深度拆书文库 | [davidzhanghui/easybook](https://github.com/davidzhanghui/easybook) | [easybook](https://easybook.zkf15138.workers.dev/) |
| **轻游** | EasyGame | Web (原生 JS) & Tauri v2 | 30 款零依赖经典小游戏合集，网页直玩与跨平台桌面版 | [davidzhanghui/easygame](https://github.com/davidzhanghui/easygame) | [easygame](https://easygame.zkf15138.workers.dev/) |
| **轻邮** | EasyMail | macOS 12+ · Rust + GPUI | 本地优先的多账号邮件客户端、FTS5 检索与 CLI/MCP 归档 | [davidzhanghui/easymail](https://github.com/davidzhanghui/easymail) | [easymail](https://easymail.zkf15138.workers.dev/) |
| **轻吧** | EasyBar | macOS 15+ · 纯 Swift | 划词即出工具条、隐私脱敏 AI 翻译与 12 模块 Deck 效率台 | [davidzhanghui/easybar](https://github.com/davidzhanghui/easybar) | [easybar](https://easybar.zkf15138.workers.dev/) |
| **轻雀** | EasyLark | macOS 12+ · Rust + GPUI | 纯本地块级文档编辑器，集成画板、草图、电子表格与多维表 | [davidzhanghui/easylark](https://github.com/davidzhanghui/easylark) | [easylark](https://easylark.zkf15138.workers.dev/) |
