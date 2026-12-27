# 🎮 EasyGame · 轻游 · クラシックミニゲーム集

30 種類のクラシックミニゲームをピュア HTML + CSS + JS で再実装——ゼロ依存、開いてすぐ遊べます。

[English](README.md) | [简体中文](README_ZH.md) | [한국어](README.ko.md) | [ホームページ & オンラインゲーム](https://easygame.zkf15138.workers.dev/)

## 遊び方

ビルド不要。`index.html` をダブルクリックするか、ローカルサーバーで起動：

```bash
cd easygame
python3 -m http.server 8000
# ブラウザで http://localhost:8000/ を開く
```

ホームページで `/` キーを押すとゲームを検索できます。

## ゲーム一覧（30本）

| ゲーム | フォルダ | 特徴 |
|---|---|---|
| 🚀 雷電 RAIDEN | `games/raiden/` | 6戦域、2人協力、かすり強化、連続撃破と多段階ボス |
| 🍄 スーパーマリオ | `games/super-mario-bros/` | 全8コース、パワーアップ、隠し土管部屋、ゴールポールと城ボス |
| 🪖 戦車バトル | `games/tank-battle/` | 残照の防衛線 · 25戦場、5体のボス、パルスと改造、2人協力、マップ工房 |
| 🐝 ギャラガ Galaga | `games/galaga/` | 編隊急降下、トラクタービーム捕獲と救出合体、チャレンジングステージ |
| ♞ 中国将棋 | `games/chinese-chess/` | 完全ルール、3段階Worker AI、待った・ヒント、詰め象棋12問 |
| 🃏 闘地主 Dou Dizhu | `games/dou-dizhu/` | コール＆奪取、全役対応、協力AI、カウンター、爆弾演出 |
| ⚫ 五目並べ | `games/gomoku/` | 3段階AI + 2人対局、連珠の禁手ルール、待った・ヒント |
| 🧱 テトリス | `games/tetris/` | 灰色の10層を掘る新モードやマラソン、40ライン、2分間に挑戦。消去中に回転とホールドを先行入力。 |
| 🔢 2048 | `games/game-2048/` | 4種の盤面、戻す、自動セーブ |
| 💣 マインスイーパ | `games/minesweeper/` | 3難易度、初手安全、一括オープン、ヒント |
| 🎯 ブロック崩し | `games/breakout/` | パドルで狙い、ボールで12個壊してシールドを獲得。全10面、8種のアイテムと連鎖爆発。 |
| 🫧 バブルドラゴン | `games/bubble-dragon/` | 着地点と消える泡を確認し、反射ボーナスを狙おう。全12面とエンドレスモード。 |
| 💎 マッチ3 | `games/match3/` | ストライプ/ボム/レインボー、15ステージ＋タイムアタック |
| 🐤 Flappy Bird | `games/flappy-bird/` | 3難易度、動く土管、連続リングとシールド |
| ✈️ Sky Talon | `games/sky-talon/` | 3D空中戦 · 6つの戦域、5段階の火力、誘導ミサイルと旗艦戦 |
| 🌾 Sky Farm | `games/sky-farm/` | 3D浮島農業 · 天候変化、栽培、養鶏、パン作りと飛行船の注文 |
| 🏎️ Turbo Drift Kart | `games/kart-racer/` | 3Dカートレース · Three.js 3D、ドリフトブースト、5種のアイテム、1人 / 2人画面分割 |
| 🍄 Mengmeng Adventure | `games/mengmeng-rpg/` | ちびキャラアクションRPG · 3職業、10マップ、装備強化、ペット、オート戦闘（ゲーム内テキストは現在中国語のみ） |
| 🐍 Snake | `games/snake/` | 3D浮島 · ジャンプ、最大5倍の連続ボーナス |
| 🃏 Memory Match | `games/memory/` | ペア探し · 記憶、2人、親子 |
| 🐱 Talking Cat | `games/talking-cat/` | 3Dペット育成、声まね、20秒のリフティング |
| 🌻 Plants vs. Zombies | `games/pvz/` | タワーディフェンス · タワーディフェンス、デッキ、エンドレス |
| 🍬 Moe Garden | `games/pvz-moe/` | もえタワーディフェンス · タワーディフェンス、もえ、演出 |
| 🧽 スポンジ・ボブ vs ゾンビ | `games/spongebob-vs-zombies/` | 海底タワーディフェンス · 12人の仲間、9種の海底ゾンビ、全12ステージ＋エンドレス |
| 💎 Crystal Guardians | `games/tower-defense/` | 戦略タワーディフェンス · TD、強化、ボス |
| 🟡 Pac-Man | `games/pacman/` | クラシックと星の環で別々の記録に挑戦。パワー残り時間を確認し、最後の10粒は光を目印に集めよう。 |
| 🍉 Watermelon Merge | `games/suika/` | 物理合体 · 合体、物理、癒し |
| 🀄 Idiom Wordle | `games/idiom-guess/` | ことばパズル · 成語、デイリー、ピンイン |
| 🥷 Fruit Ninja | `games/fruit-ninja/` | スワイプ斬り · 斬る、コンボ、爽快 |
| 📦 Sokoban | `games/sokoban/` | 頭脳パズル · 倉庫番、ステージ、アンドゥ |

## 技術的特徴

- 🖼️ ネイティブ Canvas 2D 描画、フレーム単位の精密制御
- 🔊 WebAudio 合成の効果音＆BGM、外部音声ファイル不要
- 💾 `localStorage` にハイスコア・進行状況・設定を保存
- 📱 モバイルのタッチ操作に対応
- ⚡ ゼロ依存——各ゲームは `index.html` + `game.js` の1フォルダ完結

## ディレクトリ構成

```
easygame/
├── index.html          # ホーム（検索 + フィルタ + ゲームカード）
├── favicon.svg
├── assets/             # 共通 UI / 多言語 / 音声 / タッチ用スクリプト
└── games/              # すべてのゲーム（1本につき1フォルダ）
    ├── raiden/         # 各ゲーム: index.html + game.js（+ styles.css）
    │   ├── index.html
    │   ├── game.js
    │   └── ...
    ├── tetris/
    └── ...
```

各ゲームフォルダはそのゲーム本体のみで、共通のスタイルとスクリプトは `assets/` から読み込みます。リポジトリのルートでサーバーを起動し、`games/<name>/` を開いてください。

## コントリビューション

PR歓迎：バグ修正、新ゲーム追加、AI・操作性の改善。条件は依存ライブラリなしを保つこと。

## ライセンスと免責

- 本リポジトリのコードはオリジナル実装であり、[MITライセンス](LICENSE)のもとで公開されています。
- `games/kart-racer/music/` と `games/mengmeng-rpg/bgm/` のBGMは第三者の音楽家による作品で、MITの対象外です。各曲の CC0 / CC BY / CC BY-SA ライセンスに従って使用しており、クレジットは各フォルダの `CREDITS.md` を参照してください。
- ゲーム名・デザイン・ルールは各原権利者に帰属します（例：テトリス、スーパーマリオ、雷電、ギャラガ、戦車バトル）。本プロジェクトは学習目的の非商用ファントリビュートです。公式版の応援をお願いします。
