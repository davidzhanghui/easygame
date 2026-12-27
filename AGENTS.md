# EasyGame · 轻游 — 开发约定

## Web 开发和部署

本项目仅维护 Web 版。游戏、大厅和共享资源统一在 `main` 上修改。完成缓存版本更新和浏览器回归测试后，提交并推送 `main`，检查静态站点部署结果。

## 目录结构

```
index.html / favicon.svg / sitemap.xml / robots.txt   # 落地页与站点文件
assets/      # 共享 ui.css、theme.js、i18n.js、kit.js、bgm.js、touch.js、字体
games/<name>/  # 所有游戏，一款一个目录（index.html + game.js + styles.css …）
```

- **新增游戏**：建 `games/<name>/`；页面内引用共享资源用 `../../assets/...`；
  `index.html` 的游戏数据数组加 `{dir:"<name>", ...}`（卡片链接自动拼成 `games/<dir>/index.html`）；
  canonical / hreflang / og:url / JSON-LD 用 `https://easygame.zkf15138.workers.dev/games/<name>/`；
  `sitemap.xml` 加对应条目；README 四语言的游戏表（目录列写 `games/<name>/`）与数量同步。
- 返回首页链接由 `assets/i18n.js` 注入（`../../?lang=`）。

## 静态资源版本号与缓存

- 静态资源 URL 带 `?v=<内容hash>` 版本号：文件内容不变 → URL 不变；内容一变 → hash 变，浏览器不会拿到旧缓存。
- **改了任何 js/css 后，提交前运行** `.venv/bin/python scripts/bump-versions.py`（新增游戏同理），否则用户会拿到旧缓存。
- 新游戏页的存储统一用 `KIT.store` / `KIT.ls`（不抛异常）；实时类游戏切后台要自动暂停（`KIT.onHide` 或 `visibilitychange`）。

## 浏览器验收

- 启动本地静态预览后，运行 `NODE_PATH="$(npm root -g)" node scripts/test-lobby.cjs` 检查大厅、四语言布局与游戏入口。
- 使用浏览器检查游戏能从大厅进入、开始游玩并返回。修改玩法时运行对应的 `scripts/test-*.cjs`。
- 部署后检查 [线上大厅](https://easygame.zkf15138.workers.dev/) 的资源版本和游戏链接。

## 本地环境

- 不用 Docker；Python 必须用 `.venv`（已存在）。
- 本地预览前检查端口：`lsof -iTCP:8000 -sTCP:LISTEN`，有则先 kill。

## 质量门禁（三层校验）

克隆仓库后执行一次即可启用本地 Git Hooks：

```bash
git config core.hooksPath .githooks
```

| 层级 | 文件 | 职责 |
|---|---|---|
| `pre-commit` | `.githooks/pre-commit` | 秒级：仅检查暂存区（`scripts/static-check.py --staged`）；改动 `assets/` 或 `games/` 下的 `.js`/`.css` 时全量校验 HTML `?v=` hash |
| `pre-push` | `.githooks/pre-push` | 全量静态检查 + 按变更路径增量执行单测与浏览器测试（随机端口启停预览服务；`test-sky-talon.cjs` 默认跳过，设 `RUN_SLOW_TESTS=1` 强制运行） |
| GitHub Actions CI | `.github/workflows/ci.yml` | 推送/PR 到 `main` 时全量执行静态检查、单元测试与 4 分片并行 Playwright 浏览器回归（含 `test-sky-talon.cjs`） |

手动运行全量静态检查：`.venv/bin/python scripts/static-check.py --all`。

## UI 设计系统

- 共享样式 `assets/ui.css` + 主题脚本 `assets/theme.js`（暖色「游戏大厅」主题，明/暖黑两套变量）。
- 新游戏页接入方式：`<link rel="stylesheet" href="../assets/ui.css" />` + `<script src="../assets/theme.js"></script>`（放在游戏自身样式之后）。
- 标题字体：`assets/fonts/zcool-qkhy-subset.woff2`（ZCOOL 青客黄油体子集）。
