# AGENTS.md

このリポジトリ（`nekomu`）で作業する際の基本方針です。

## ビルドとテスト

- 単体 HTML ビルド: `npm run build`（`dist/nekomu.html` を生成）
- GitHub Pages 用ビルド: `npm run build:pages`（`dist/site/` を生成）
- 自動テスト: `npm test`（ビルド結果・ID 重複・リンク・Pages 構成の検証）
- ブラウザーテスト: `npm run test:browser`（Playwright + Chrome でオフライン動作確認。Edge の場合は `BROWSER_CHANNEL=msedge`）

## 配布形態と構成の制約

- `dist/nekomu.html` は**オフラインでも単体で動作する自己完結 HTML** です。`src/index.html` に外部の `<script src>` / `<link href>` / `<img src>` を追加しないでください（`test/build.test.mjs` で検査しています）。
- 外部リソース（Web フォント等）を使う場合は、オフライン時にエラーを出さずシステムフォント等へフォールバックする形にします。
- `src/*.js` は [scripts/bundle.mjs](scripts/bundle.mjs) の `parts` 配列の順番で単一スコープに連結されます。ファイルを追加・分割したときは `parts` の並びも必ず更新してください。

## ドキュメントの役割分担と執筆指針

読者ごとにドキュメントの役割を明確に分けます。エージェント向けの指示や内部実装メモをエンドユーザー向けの文書に混ぜないでください。

- **[README.md](README.md)（エンドユーザー向けの案内）**:
  - 猫シミュレーターで遊ぶ人・眺める人向けの説明に徹します（部屋と猫たちの紹介、遊び方と操作、動きの観察モードと公開研究ノートの案内、手元でのオフライン起動、ライセンス）。
  - ソース構成、バンドル仕様、テストコマンド、Issue 運用、GitHub Pages 公開ワークフローなどの開発者・エージェント向け手順は書き込まず、`docs/` 側へ置き、必要なら控えめなリンクだけを添えます。
- **[docs/motion-notes.md](docs/motion-notes.md)（動きの研究ノート：実装指針・資料 兼 人間向けの読み物）**:
  - 実写の観察・仮説・シミュレーターでの表現・今後の比較課題を記録する設計指針であり、同時に `npm run build:pages` でそのまま公開ページ（`/notes/`）になる**人間向けの読み物**です。
  - 動画セクションと調和する落ち着いた「です・ます」調で、人間が通読して楽しめる文章に整えます。見出し先頭の項目番号（`J01`、`T01` 等）は公開アンカーや動画リンクと連動するため維持してください。
  - コミットハッシュ、ボーン番号、自動テストの試行条件マトリクス、編集用テンプレートなど、エージェント・開発者向けの込み入った詳細は `docs/` 配下の開発資料に分離します（ノートからリンクを張るのは構いません）。
- **`AGENTS.md` および `docs/` 配下の技術資料（開発者・エージェント向け）**:
  - [docs/development.md](docs/development.md): 全モジュールの構成、テストハーネス（`test/rest-rig.mjs`）と定量検証記録、Issue・並行開発フロー、研究ノート／比較動画の編集・公開手順
  - [docs/ui-design.md](docs/ui-design.md): タイポグラフィ、配色、ボタン幅・レイアウト崩れ防止ルール、レスポンシブ確認手順
  - [docs/roadmap.md](docs/roadmap.md): 実装ロードマップ、環境状態（`outside`）仕様、行動学・文献調査メモ

## UI・デザイン変更の方針

UI コンポーネントの追加・修正や CSS の調整を行うときは、事前に [docs/ui-design.md](docs/ui-design.md) を確認し、フォント設定・ボタン幅のルール・レスポンシブ検証手順に従ってください。

## 動きの調整と記録

猫の動作・姿勢を調整するときは、[docs/motion-notes.md](docs/motion-notes.md) で既存の観察・仮説・演出上の判断を確認し、検証手順や並行作業のルールは [docs/development.md](docs/development.md) に従ってください。
