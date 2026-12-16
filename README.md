# nekomu

[シミュレーターを開く](https://espresso3389.github.io/nekomu/)　｜　[研究ノートと比較動画を見る](https://espresso3389.github.io/nekomu/notes/)

こむぎと仲間たちが自由に過ごす部屋を、ブラウザーで観察できる猫のシミュレーターです。最初は5匹で、1匹から20匹まで増減できます。猫の体、家具、小物は Three.js で生成しています。

「棚・タワー」から「壁の階段」を選ぶと、猫が棚を跳び移り、いちばん上で丸くなります。先に寝ている猫がいる「猫タワー」でも試してみてください。寝場所を取り合って、2匹とも足を滑らせることがあります。

すずとルナはごろごろが好きで、ゆきとおもちはよく眠ります。部屋を開いて2匹に減らし、すずが寝転んでいる間にこむぎを選んで「威嚇」を押してみてください。すずは寝たまま前足でこむぎを追い払い、またくつろぎます。

「動きを見る」で飛び乗りを選ぶと、前足と後ろ足の軌跡が表示されます。後ろ足がまだ床を押している間に、前足がどこまで上がるかをコマ送りで観察できます。[動きの研究ノート](docs/motion-notes.md)には、実写から読み取ったこと、検証中の仮説、実装上の判断を記録しています。

## 実写と見比べる

- [方向転換と踏み替え](https://espresso3389.github.io/nekomu/notes/#film-turn)で、前足が向きを変える間にどの後ろ足が床に残るかを追えます。
- [歩行と背中かき](https://espresso3389.github.io/nekomu/notes/#film-hind)で、膝と飛節の曲がり方を見比べられます。
- [聞き耳と寝返り](https://espresso3389.github.io/nekomu/notes/#film-rest)で、前足を畳むタイミングや耳の輪郭の修正前後を見比べられます。

動画下の場面名から途中再生できます。ノートの各項目から関連する映像に移動でき、対応する動きはシミュレーターでも再生できます。

## GitHub Pages への公開

`main` にプッシュすると、[公開ワークフロー](.github/workflows/pages.yml) が `npm ci` と `npm test` を実行します。成功すると `dist/site/` のシミュレーターと研究ノートをまとめて公開します。手元では `npm run build:pages` で同じサイトを生成できます。

研究ノートは [docs/motion-notes.md](docs/motion-notes.md) を編集します。見出しの `T01` などの番号を維持すれば、見出しを書き換えても公開ページのリンクは変わりません。動画を追加するときは [docs/films.json](docs/films.json) に場面ごとの開始秒、表示名、ノートの番号と、実写を使った場合は撮影者・出典を記録します。[docs/media](docs/media/) に編集済みの `<id>.mp4`、表紙の `<id>.jpg`、一覧用の `<id>-thumb.jpg` を置きます。実写の元ファイルは含めません。

公開状況は [Actions の実行履歴](https://github.com/espresso3389/nekomu/actions/workflows/pages.yml) で確認できます。手動で再公開するには同じ画面で「Run workflow」を開き、`main` を選びます。

## ローカルでの起動

Node.js 20 以上と npm を使います。

```sh
git clone https://github.com/espresso3389/nekomu.git
cd nekomu
npm ci
npm run build
```

生成された `dist/nekomu.html` を WebGL 2 対応の Chrome または Edge で開きます。ビルド後はこのファイルだけでオフラインでも動きます。ソースを編集したときは、もう一度 `npm run build` を実行してページを再読み込みしてください。

## 操作

| 操作 | 動作 |
| --- | --- |
| 右上の「？」 | 遊び方、研究ノート、GitHub へのリンク、バージョンとビルド時のコミットを表示。未コミットの編集があると「変更あり」と表示 |
| 上の ＋・− またはスライダー | 左の壁の小さなドアから、1匹ずつ出入りする。寝起きに伸びをする子もいれば、走って出ていく子もいる |
| 猫をクリック、またはタップ | 猫を選択。もう一度選ぶと追尾 |
| 床をクリック、またはタップ | 選んだ猫の行き先を指定 |
| 矢印キー・WASD、Shift | 選んだ猫を移動。Shift を押しながら走る |
| J、V | ジャンプ・飛び降り、全体表示・追尾の切り替え |
| 「棚・タワー」または家具をタップ | 手前の本棚、左の壁の階段、右の猫タワーを選んで登る。もう一度タップするか J キーで降りる |
| 「棚・タワー」→「猫パンチで落とす」 | 鉢植えや写真立ては落ちて壊れ、室内の時間で2分〜3分半後に光をまとって本棚に戻る。ひよこは弾んで転がる。「小物を元に戻す」でまとめて片付けられる |
| 「くつろぐ」 | 横になって聞き耳を立てる、ごろごろする、しっぽを揺らす。ごろごろでは寝返りの合間に前足を伸ばしたり、顔だけ上げたりする |
| 「猫じゃらし」 | 「頬をなでる」で羽根にすり寄る。「猫パンチ」では動く羽根を狙う。追尾中にドラッグして羽根を動かし、離すと自動で揺れる |
| B、または赤いベッドをタップ | 低い縁を歩いてまたぐ。ベッドにいるときは B で降りる |
| G、K | 自分の前足をなめる、片方の後ろ足で肩の後ろをかく |
| 「猫パンチ」 | 揺れるおもちゃにそっと触れ、上から叩く動きと横から払う動きを試す |
| ドラッグ、ホイール・ピンチ | 視点の変更、拡大・縮小 |
| 「動きを見る」 | 飛び乗り、飛び降り、幅跳び、すれ違いを繰り返し再生 |
| 「動きを見る」→「しぐさ」 | 振り向く、角を曲がる、歩く・走る、前足をなめる、背中をかく |
| 「足跡」 | 「振り向く」「角を曲がる」で、緑は前足、赤は後ろ足。● は接地、○ は空中。足跡だけを見たいときは「肩・腰」をオフにする |
| 「後ろ足の骨格」 | 股関節、膝（黄）、飛節（水色）、足先を結ぶ。1匹のときは膝と飛節の角度も表示。「歩く・走る」では接地中かどうかもわかる |
| 観察中の左右キー、Space、Esc | コマ送り、再生・停止、部屋に戻る |

## ソースの構成

| ファイル | 担当 |
| --- | --- |
| [scene.js](src/scene.js)、[room.js](src/room.js) | 描画、照明、家具 |
| [shape.js](src/shape.js)、[skin.js](src/skin.js)、[face.js](src/face.js) | 体形、骨格、毛色、顔 |
| [travel.js](src/travel.js)、[jump.js](src/jump.js)、[pose.js](src/pose.js) | 足の接地、跳躍、各関節の姿勢 |
| [rest.js](src/rest.js)、[props.js](src/props.js)、[wand.js](src/wand.js) | 寝転ぶ姿勢と尻尾、棚の小物と落下、猫じゃらしへの反応 |
| [behavior.js](src/behavior.js)、[pass.js](src/pass.js)、[objects.js](src/objects.js) | 行動の選択、方向転換、すれ違い、箱やおもちゃとの接触 |
| [door.js](src/door.js)、[tower.js](src/tower.js) | 猫用ドアの出入り、壁の階段と猫タワーの昇降、寝場所の取り合い |
| [replay.js](src/replay.js)、[ui.js](src/ui.js) | スロー再生、カメラ、操作、更新ループ |
| [index.html](src/index.html)、[style.css](src/style.css) | 画面と操作パネル |

JavaScript ファイルはシーン、時刻、猫の状態を共有します。[ビルドスクリプト](scripts/build.mjs) が初期化順に連結し、esbuild で Three.js と一緒にまとめて HTML に埋め込みます。ファイルを追加したときは `parts` の並びも更新してください。

## テスト

- `npm test` でビルド結果、操作パネル、ドキュメント内の相対リンクを検査します。
- `npm run test:browser` でインストール済みの Chrome を起動し、オフラインで動作を確認します。ジャンプや方向転換のコマ送り、後ろ足の骨格表示、前足なめと背中かき、すれ違い、猫の数の変更、スマートフォン幅の操作を確認します。Edge を使う場合は環境変数 `BROWSER_CHANNEL` を `msedge` に設定します。

## 動作の改善を記録する

1. 見たい動きごとに [Issue を作る](https://github.com/espresso3389/nekomu/issues/new?template=motion.md)。実写があれば撮影方向、該当する秒数、観察したことを書く。推測や演出上の判断は仮説として分けておく。
2. 現在の動きと原因の見立て、変更案、確認方法を Issue に残す。並行して作業するときは、共有する姿勢・行動の処理を誰が編集するか、先に決めておく。
3. 変更後は `npm test` と `npm run test:browser` を実行し、見た目も確認する。Issue に確認結果と残る制約を書き、今後も参照したい判断は[研究ノート](docs/motion-notes.md)に追記する。
4. 実装を終えた Issue の番号をコミット本文に `Closes #番号` の形で記載する。`main` にプッシュしたら、Issue の完了と GitHub Pages への反映を確認する。

## ライセンス

nekomu のソースコードは [MIT License](LICENSE) で公開しています。配布用 HTML には nekomu と Three.js の著作権表示とライセンス全文を収録しています。

研究ノート本文、動画、画像、歩行比較用のフレームデータは MIT ライセンスの対象外です。実写の撮影者と元映像へのリンクは[各動画の下](https://espresso3389.github.io/nekomu/notes/#videos)に掲載しています。「聞き耳と寝返り」の実写と表紙には [Nesnad の映像](https://commons.wikimedia.org/wiki/File:Tonkinese_cat_rolling_around_-_Japan_-_2025_mar_22.webm)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）を抜粋・縮小・消音し、モデルと並べて使用しています。ほかの実写素材は [Pexels License](https://www.pexels.com/license/) に従います。
