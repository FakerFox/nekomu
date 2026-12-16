# AGENTS.md

このリポジトリ（`nekomu`）で作業する際の基本方針です。

## ビルドとテスト

- 単体 HTML ビルド: `npm run build`（`dist/nekomu.html` を生成）
- GitHub Pages 用ビルド: `npm run build:pages`（`dist/site/` を生成）
- 自動テスト: `npm test`（ビルド結果・ID 重複・リンク・Pages 構成の検証）
- ブラウザーテスト: `npm run test:browser`（Playwright + Chrome でオフライン動作確認）

## 配布形態の制約

- `dist/nekomu.html` は**オフラインでも単体で動作する自己完結 HTML** です。`src/index.html` に外部の `<script src>` / `<link href>` / `<img src>` を追加しないでください（`test/build.test.mjs` で検査しています）。
- 外部リソース（Web フォント等）を使う場合は、オフライン時にエラーを出さずシステムフォント等へフォールバックする形にします。

## UI・デザイン変更の方針

UI コンポーネントの追加・修正や CSS の調整を行うときは、事前に [docs/ui-design.md](docs/ui-design.md) を確認し、フォント設定・ボタン幅のルール・レスポンシブ検証手順に従ってください。

## 動きの調整と記録

猫の動作・姿勢に関する設計判断や検証記録は [docs/motion-notes.md](docs/motion-notes.md) と [README.md](README.md) を参照してください。
