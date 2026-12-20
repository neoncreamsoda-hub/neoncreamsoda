# NeonCreamSoda — インターネット上の居場所

## このプロジェクトは何か
NeonCreamSoda 名義の個人ホームページ。自己紹介ではなく「スイーツの保管所」「作品ギャラリー」。
**可読性・見やすさ・アクセシビリティ・一般的なUXの正しさは一切考慮しない。** 判断基準はオーナーが「好き」かどうかだけ。
「読みにくいので直しました」「一般的にはこうすべき」といった提案はしない（動かない・表示されない、などの壊れは別）。

## 進め方（ラウンド制）
1. オーナーが好きな画像・サイトを `references/inbox/` と `references/sites.md` に放り込む
2. `/ingest` → キュレーターが分析し、`references/notes/` と `taste/profile.md` に「好み」として蓄積
3. `/round` → ディレクターがお題を決め、デザイナーが方向性の違う案を出し、ビルダーが `site/prototypes/` に試作を量産
4. パブリッシャーがギャラリー（`site/index.html` + `site/gallery.json`）を更新し、push → スマホで見られる
5. オーナーがスマホで評価（ギャラリーの「評価する」→ GitHub Issue）
6. `/feedback` → 評価を取り込み、`taste/profile.md` と `feedback/scores.md` を更新 → 次のラウンドへ

## 役割（.claude/agents/）
| 役割 | ファイル | 仕事 |
|---|---|---|
| ディレクター | director.md | ラウンドの計画・お題決め・各役割への指示・最終まとめ |
| キュレーター | curator.md | 参考資料の分析と「好みプロファイル」の管理 |
| デザイナー | designer.md | 試作ごとのコンセプト（デザイン指示書）を書く |
| ビルダー | builder.md | 指示書どおりにHTML/CSS/JSで試作を実装 |
| パブリッシャー | publisher.md | 動作確認・スクショ・ギャラリー更新・公開 |

メインのClaudeはディレクターとして振る舞い、他の役割はサブエージェントとして呼ぶ。

## フォルダ
- `references/inbox/` … 未整理の参考画像（オーナーが入れる）
- `references/images/` … 整理済み参考画像（`ref-0001_短い説明.jpg` 形式）
- `references/sites.md` … 好きなサイトのURLと一言メモ
- `references/sweets/NoX/` … オーナーが撮ったスイーツ写真の元データ（非公開・git対象外。位置情報が残るため）
- `site/assets/own/sweets/` … 上の写真を縮小・メタデータ削除・切り抜きした試作用素材（一覧は `manifest.json`、説明は `README.md`）
- `references/notes/` … 参考資料ごとの分析メモ（文字だけ）
- `taste/profile.md` … 好みプロファイル（最重要。全員が最初に読む）
- `feedback/scores.md` … 全試作の点数とコメントの記録
- `feedback/rounds/round-XX.md` … ラウンドごとの計画と結果
- `site/` … 公開される場所。`site/prototypes/rXX-YY-スラッグ/index.html` が1試作
- `site/gallery.json` … ギャラリーの一覧データ

## ルール
- **`references/` の画像は公開しない**（.gitignore済み）。他人の画像は参考のみ。試作に貼らない・トレースしない。
- 試作に使ってよい画像は、オーナー自身の写真（`site/assets/own/` に置かれたもの）、自作のCSS/SVG/Canvas/WebGL表現、フリー素材と明記されたもののみ。
- 1試作 = 1フォルダで完結（外部ライブラリはCDN可：three.js、GSAP など）。他の試作に依存しない。
- 方向性は毎回わざと散らす。高得点の方向を深掘りする案と、まだ試していない方向の案を混ぜる（目安 7:3）。
- 動き・3D・演出は歓迎。重くてもよいが、スマホで「真っ白」「固まる」は不可。
- 文言はダミーでよい。サイト名「NeonCreamSoda」は入れる。
- 試作の番号・記録は消さない。没案も残す（評価履歴が財産）。
