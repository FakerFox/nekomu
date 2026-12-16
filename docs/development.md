# 開発・構成ガイド

この資料は、`nekomu` のソース構成、ビルドとテストの仕組み、動作の改善手順、研究ノートや比較動画の更新・公開フローをまとめた開発者・エージェント向けの技術ドキュメントです。

- リポジトリ全体の作業原則・ドキュメント方針: [AGENTS.md](../AGENTS.md)
- UI・CSS・レスポンシブ設計ルール: [docs/ui-design.md](ui-design.md)
- 機能実装ロードマップと環境状態（`outside`）仕様: [docs/roadmap.md](roadmap.md)
- 公開用の観察・設計ノート: [docs/motion-notes.md](motion-notes.md)

---

## 1. ソースの構成とバンドルの仕組み

`src/*.js` の各ファイルは、シミュレーション時計（`t`）、乱数シード（`seed`）、Three.js のシーン、猫の状態配列（`cats`）などを同一スコープで共有します。

1. [scripts/bundle.mjs](../scripts/bundle.mjs) が `parts` 配列に並んだ初期化順で `src/*.js` を連結し、esbuild で Three.js とともに単一のプライベートスコープへバンドル・圧縮します。**新しい JS ファイルを追加・分割したときは、必ず `parts` の並びも更新してください。**
2. [scripts/build.mjs](../scripts/build.mjs) が `src/index.html`、`src/style.css`、バンドル済みスクリプト、`LICENSE` と Three.js のライセンス全文、バージョン番号、Git コミットハッシュ（未コミットの変更がある場合は「変更あり」ラベル付き）を埋め込み、オフラインでも単体で動作する `dist/nekomu.html` を生成します。

### ファイル一覧

| ファイル | 役割 |
| --- | --- |
| [src/scene.js](../src/scene.js)、[src/room.js](../src/room.js) | WebGL 2 レンダラー、照明、部屋と家具のジオメトリ生成 |
| [src/face.js](../src/face.js)、[src/shape.js](../src/shape.js)、[src/skin.js](../src/skin.js) | 顔（連続面の黒目と虹彩、口元、ひげ）、体形と骨格ボーン、毛色模様とガードヘア（`fuzz`） |
| [src/furfx.js](../src/furfx.js)、[src/shed.js](../src/shed.js) | なでたときの毛並みのたわみ・寝癖の頂点シェーダー変形、舞い散る抜け毛パーティクル |
| [src/cats.js](../src/cats.js) | 100匹の名前、性別、利き手、毛色、性格ごとの行動傾向と他猫への関心度 |
| [src/travel.js](../src/travel.js)、[src/jump.js](../src/jump.js)、[src/pose.js](../src/pose.js) | 四肢の接地保持と踏み替え、低い縁のまたぎ、跳躍・昇降軌道、全身の関節姿勢と後肢計算 |
| [src/rest.js](../src/rest.js)、[src/gaze.js](../src/gaze.js) | 聞き耳・寝返り・尻尾・香箱座り・片寄せ、視線追従・細い目・虚空凝視・フレーメン反応 |
| [src/needs.js](../src/needs.js)、[src/social.js](../src/social.js)、[src/behavior.js](../src/behavior.js) | 内部欲求（空腹・甘え・遊び・眠気・好奇心・高所／狭所）、対人／対猫の態度切り替え・相性・群がり、行動選択と状態遷移 |
| [src/door.js](../src/door.js)、[src/tower.js](../src/tower.js) | 猫用ドアの出入り、本棚・壁の階段・猫タワーの昇降と寝場所の取り合い |
| [src/pass.js](../src/pass.js)、[src/objects.js](../src/objects.js) | 猫同士のすれ違いと混雑回避、箱・ベッド・ボール・ネズミ・おやつ・ミルク・猫パンチ |
| [src/litter.js](../src/litter.js)、[src/nuisance.js](../src/nuisance.js) | 匂いスポット探索と猫砂トイレ、8の字すりすりと作業スペース（ノートPC）・視界への割り込み |
| [src/props.js](../src/props.js)、[src/claws.js](../src/claws.js)、[src/plush.js](../src/plush.js) | 本棚の小物（鉢植え・花瓶と水こぼれ・ひよこ・写真立て）の落下と復元、爪とぎ（場所選び・交互の前足動作・傷や破れと自動修復）、ぬいぐるみの運搬・引っぱり合い・破損・お気に入りの抱っこ寝と探索 |
| [src/wand.js](../src/wand.js)、[src/hand.js](../src/hand.js) | 猫じゃらしへの反応、人の手でなでる軌道と胸の前での片前足反応 |
| [src/audio.js](../src/audio.js) | Web Audio API による鳴き声・ゴロゴロ音・雨音・雷鳴のオフライン合成と口元の連動 |
| [src/sky.js](../src/sky.js)、[src/climate.js](../src/climate.js)、[src/window.js](../src/window.js) | 時刻・太陽と月相・天気・消灯（まっくら）モード、日だまり判定と寒さ・雷雨への反応、窓辺での小鳥・雨粒・夜空の観察 |
| [src/replay.js](../src/replay.js)、[src/ui.js](../src/ui.js) | 「動きを見る」のスロー再生・コマ送り・軌跡／足跡／後肢骨格表示、カメラ操作、UI イベント、更新ループ |
| [src/index.html](../src/index.html)、[src/style.css](../src/style.css) | シミュレーター画面、操作パネル、遊び方ダイアログ |
| [src/notes/index.html](../src/notes/index.html)、[src/notes/notes.css](../src/notes/notes.css)、[src/notes/notes.js](../src/notes/notes.js) | 公開サイトの「動きの研究ノート」テンプレート、紙面スタイル、比較動画プレイヤーと目次連動 |

---

## 2. ビルドとテスト

### コマンド一覧

- `npm run build`: 単体オフライン HTML（`dist/nekomu.html`）を生成します。
- `npm run build:pages`: `dist/nekomu.html` をビルドしたうえで [scripts/pages.mjs](../scripts/pages.mjs) を実行し、GitHub Pages 公開用の `dist/site/` を生成します。
- `npm test`: `build:pages` 実行後、以下の自動テストを実行します。
  - [test/build.test.mjs](../test/build.test.mjs): 単体 HTML に外部リソース参照（`src` / `href` 属性を持つ `<script>` / `<link>` / `<img>`）が混入していないこと、埋め込みスクリプトの構文、両ライセンス全文、UI 要素 ID の一意性、ガイドダイアログのバージョン表記、Markdown ドキュメント内の相対リンク解決を検査します。
  - [test/pages.test.mjs](../test/pages.test.mjs): `dist/site/` 内の全ページのタブアイコン共有、ノート内のリンク・アンカー・`?replay=` パラメーター・動画／画像ファイルの存在、`docs/films.json` の出典表記と各ノート見出しとの双方向リンクを検査します。
- `npm run test:browser`: `build:pages` 実行後、[test/browser.mjs](../test/browser.mjs) がインストール済みの Chrome をオフラインモードで起動して動作を検証します。Edge を使う場合は環境変数 `BROWSER_CHANNEL=msedge` を設定します。

### インバンドル検証ハーネス（`test/rest-rig.mjs`）

配布用の `dist/nekomu.html` にデバッグ用の内部状態やテスト関数を露出させないため、[test/rest-rig.mjs](../test/rest-rig.mjs) はテスト用のオフラインページ上で `bundle(extraSource)` を呼び出し、プライベートスコープの末尾に各検証関数を注入してシミュレーション時計を直接進めます。

| テストファイル | 主な検証対象 |
| --- | --- |
| [test/rest-rig.mjs](../test/rest-rig.mjs) | 起動時の抜け毛描画、全瞳孔幅・視線方向での虹彩メッシュの表裏（外積検査）、耳毛の左右耳ボーン（`40` / `41`）へのスキニング、聞き耳・寝返り・尾の関節動作、休息中の猫への威嚇と前足でのあしらい |
| [test/room.mjs](../test/room.mjs) | 部屋の家具・移動経路、壁際でのペア行動、混雑時のすれ違いとデッドロック回復 |
| [test/jump-steps.mjs](../test/jump-steps.mjs) | 急角度の棚ジャンプ、低いベッド縁のまたぎ移動 |
| [test/cats.mjs](../test/cats.mjs) | 壁の階段・猫タワーの一段ずつの降下と迂回、100匹のプロフィール設定 |
| [test/window.mjs](../test/window.mjs)、[test/climate.mjs](../test/climate.mjs) | 2026年12月の月相照合、日なた／日陰判定と日向ぼっこ、寒さによる場所選び、窓辺での小鳥・雨粒追従 |
| [test/reactions.mjs](../test/reactions.mjs) | なでる手に対するまぶた・顔の傾き・片前足反応、稲光と雷鳴での反応分岐、うずくまり姿勢での肘の床面貫通防止 |
| [test/social.mjs](../test/social.mjs) | 猫同士の相性（仲良しの寄り添い・相性の悪い相手の牽制・孤高タイプの独立性） |
| [test/plush.mjs](../test/plush.mjs)、[test/claws.mjs](../test/claws.mjs) | ぬいぐるみの運搬・引っぱり合い・破損・抱っこ寝・探索、おもちゃの落下と器の水平降下（`checkSkyDrops`）、各面での爪とぎ接触・中断・修復（`checkClaws`） |
| [test/sleep.mjs](../test/sleep.mjs)、[test/activity.mjs](../test/activity.mjs) | 床での睡眠前の位置決めと家具上での即時睡眠、性格別500試行の寝相分布・横向き下側手首の接地・最上段からの寝返り落下と空中姿勢回復・着地後の前足なめ（`checkSleepingPoses`）、部屋の活動量設定 |

### 主な定量検証の記録

研究ノート（[docs/motion-notes.md](motion-notes.md)）の読みやすさを保つため、詳細な回帰検証条件はここに記録します。

- **方向転換時の接地維持（`T01`）**: 旧実装（`2c3c1e7`）では歩行周期と方向転換が別々に次の一歩を要求していたため、「振り向く」（60 fps、先頭0コマ基準）で外側の後ろ足が52コマ目で着地した直後の54コマ目に浮いて約5 mm先へ置き直されたり、旋回終盤に左右の後肢が同時に浮く場面があった。前後肢ごとの踏み替え判定に改めた後、初速3条件（停止・0.38 m/s・0.54 m/s）× 目標角6方向（左右 90°・155°・179°）× 開始時刻3通り × 計算頻度2通り（60 Hz・120 Hz）の計108試行において、方向指示から2.65秒間、左右の前足または左右の後ろ足が同時に宙に浮く例が0件であることを確認した（疾走・跳躍は対象外）。
- **耳の輪郭とガードヘアの追従（`R01`）**: 耳を倒した際に三角形の輪郭が二重に残っていた不具合は、ガードヘア（`fuzz`）が頭部ボーンに固定されていたためだった。左右の耳毛を耳本体と同じボーン（`skinIndex` 40 / 41）に割り当て、顎下の閉鎖と床面に触れるひげ先の逃がしを合わせて修正した（Issues `#10`〜`#13`、初版記録 `#2`〜`#4`、睡眠前の位置決め `#15`、活動量 `#16`）。
- **雷鳴時のうずくまり姿勢（`R03`）**: 20匹で雷反応を反復した際、疾走停止時の足位置によっては体を伏せたときに肘が床下に潜るケースがあったため、足先位置を保持したまま手首を畳む姿勢計算へ修正し、`test/reactions.mjs` に肘の高さ検査を追加した。

---

## 3. 動作の改善フローと並行実装

### 動作改善の記録手順

1. 見たい動きや違和感ごとに [Issue を作成](https://github.com/espresso3389/nekomu/issues/new?template=motion.md)します（テンプレート: [.github/ISSUE_TEMPLATE/motion.md](../.github/ISSUE_TEMPLATE/motion.md)）。実写映像がある場合は撮影方向・該当秒数・観察できた事実を記載し、推測や演出上の判断は「仮説」として明確に分けます。
2. 現在の見え方と原因の見立て、変更案、確認方法（視点・再生速度・複数匹での挙動など）を Issue に残します。
3. 実装後は `npm test` と `npm run test:browser` を実行し、ブラウザー上で実際の見た目も確認します。確認結果と残る制約を Issue に記録し、今後も設計指針として参照したい観察や判断は [docs/motion-notes.md](motion-notes.md) に追記します。
4. コミット本文に `Closes #番号` を記載します。`main` へプッシュしたら、Issue の完了と GitHub Pages への反映を確認します。

### 並行作業時の競合防止

`src/*.js` を単一スコープに連結する構成のため、複数の機能や動作改善を並行して進める際は以下を守ります。

1. 各タスクは独立したブランチ（またはワークツリー）で進め、個別に `npm test` の通過を確認します。
2. 共有ファイル（`pose.js`、`behavior.js`、`ui.js`、`scripts/bundle.mjs` など）の編集箇所が重ならないよう事前に分担を決め、新しいロジックは可能な限り専用モジュールや独立したヘルパー関数に切り出して差し込み箇所を最小限にします。
3. 統合後に `npm test` と `npm run test:browser` を通し、全体の動作と見た目を確認します。

---

## 4. 研究ノート・比較動画の編集と GitHub Pages 公開

### 研究ノート（`docs/motion-notes.md`）の執筆指針

[docs/motion-notes.md](motion-notes.md) は、今後の実装・調整のための一次資料であると同時に、`npm run build:pages` によって公開サイトの「猫の動きの研究ノート」（`/nekomu/notes/`）としてそのまま配信される**人間向けの読み物**です。

- **文体と構成**: 公開ページの導入や動画キャプションと調和する落ち着いた「です・ます」調で記述します。「観察（実写や文献から確認できたこと）」「仮説（まだ確かめたい解釈）」「実装（シミュレーターで選んだ表現や演出値）」「見直し方・次の比較」の区別を保ちながら、人間が上から通読しても面白い文章にします。
- **エージェント・開発者向けの込み入った詳細は分離する**: コミットハッシュ、ボーン番号、自動テストの試行条件マトリクスなどの内部詳細は本ファイル（`docs/development.md`）など `docs/` 配下の技術資料に記録し、必要であれば研究ノートからリンクを張ります。
- **見出し番号（アンカー）の維持**: `## T01 タイトル` のように見出し先頭の番号を維持すれば、タイトル文言を推敲しても公開ページの URL アンカー（`#T01`）や動画チャプターからのリンクは変わりません。新しい番号付き見出しを追加した場合は、[scripts/pages.mjs](../scripts/pages.mjs) の `topics` に目次用の短い表示名（および対応するリプレイ名があればそのキー）を追加してください。
- **相対リンクの変換**: `docs/motion-notes.md` 内で `../` から始まるリンクや同階層の `.md` ファイルへのリンクは、`scripts/pages.mjs` によって GitHub リポジトリ上のファイル URL へ自動変換されます。

#### 新しい項目を書くときの構成メモ

新しい動きの節を追加するときは、以下の要素を自然な文章または見やすい表で盛り込みます（同じ動きの修正は既存の節へ反映します）。

- **最初の違和感**: どの角度・速度・場面で気になったか
- **観察と資料**: 実写のリンクと確認秒数・撮影方向、または参照した文献から読み取れたこと（見えない部位は断定しない）
- **仮説と実装**: まだ検証途中の解釈と、シミュレーター上でどう表現・演出したか
- **見直し方と次の比較**: シミュレーターでの確認手順（メニュー、再生速度、注目点）と、次にどんな実写や条件があれば判断を深められるか

### 比較動画の追加手順

1. [docs/films.json](films.json) に動画エントリを追加し、場面ごとの `[開始秒, 表示名, ノートの項目番号]`（`chapters`）、説明文（`caption`）、実写を使用した場合は撮影者・出典 URL（`sources`）とライセンス（Pexels 以外の場合は `license`）を記録します。
2. [docs/media/](media/) に編集済みの `<id>.mp4`、ポスター画像 `<id>.jpg`、一覧用サムネイル `<id>-thumb.jpg` を配置します。**実写の未編集元ファイルはリポジトリに含めません。**
3. 比較動画を作り直す際に過去の記録も残したい場合は、日付入りの別名で保管できるようにします。

### GitHub Pages への公開

- `main` ブランチにプッシュすると、[公開ワークフロー](../.github/workflows/pages.yml) が `npm ci` と `npm test`（内部で `npm run build:pages` を実行）を走らせ、成功すると `dist/site/` のシミュレーターと研究ノートをまとめて GitHub Pages に公開します。
- 公開状況は GitHub リポジトリの [Actions 実行履歴](https://github.com/espresso3389/nekomu/actions/workflows/pages.yml) で確認できます。手動で再公開する場合は同じ画面の「Run workflow」から `main` を選んで実行します。
