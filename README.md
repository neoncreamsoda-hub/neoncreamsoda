# NeonCreamSoda ハーネス — セットアップと使い方

## 1. 置き場所を決めて展開
zip を展開して、たとえば `C:\Users\AMQ\claude-video\neoncreamsoda` に置く。

## 2. GitHub に載せる（スマホで見るため）
PowerShell で:
```powershell
cd C:\Users\AMQ\claude-video\neoncreamsoda
git init -b main
git add .
git commit -m "harness"
gh repo create neoncreamsoda --public --source . --push
```
- GitHub のリポジトリ → Settings → Pages → Source を **GitHub Actions** にする
- `site/gallery.json` の `YOUR_GITHUB_NAME` を自分のGitHub名に書き換えて push
- 数分後 `https://自分の名前.github.io/neoncreamsoda/` がギャラリーになる（スマホのホーム画面に追加すると便利）

※ 無料プランで GitHub Pages を使うにはリポジトリを公開（public）にする必要があります。
　参考画像（`references/images`, `references/inbox`）は `.gitignore` で除外済みなので公開されません。
　非公開にしたい場合は、有料プランにするか、Cloudflare Pages / Netlify で `site` フォルダだけ公開する方法があります。

## 3. 日々の流れ
| やること | どこで | どうやる |
|---|---|---|
| 好きな画像を入れる | PC | `references/inbox/` に放り込む |
| 好きなサイトを入れる | PC / スマホ | `references/sites.md` にURLを1行追加（スマホならGitHubアプリで編集） |
| 取り込み・分析 | PC | Claude Code で `/ingest` |
| 試作を作る | PC | `/round`（例: `/round 8 r01-03を深掘り`） |
| 見る・評価する | スマホ | ギャラリーを開き、数字ボタン → 開いたIssueにコメントを書いて送信 |
| 評価を反映 | PC | `/feedback` |

## 4. 外出中・仕事中に
- **見るだけ**: ギャラリーURLをスマホで開く。試作は push のたびに自動更新
- **評価する**: ギャラリーの 1〜5 ボタン（GitHub Issue が下書き済みで開く）
- **進捗の通知**: GitHub アプリでこのリポジトリを Watch すると、push や Issue が通知される
- **スマホから作業を進める**: リポジトリが GitHub にあるので、Claude アプリ / Web版の Claude Code からこのリポジトリを開いて `/round` などを実行できる。
  クラウド側には参考画像は届かないが、分析メモ（`references/notes/`）と `taste/profile.md` は届くので、それをもとに試作できる

## 5. 役割
| 役割 | 仕事 |
|---|---|
| ディレクター | ラウンドの計画とお題決め、全体の取りまとめ |
| キュレーター | 参考資料を分析し「好み」を言語化して蓄積 |
| デザイナー | 試作ごとの指示書（spec.md） |
| ビルダー | 試作の実装 |
| パブリッシャー | 動作確認・ギャラリー更新・公開 |

中身は `.claude/agents/` の各ファイル。口調や方針を変えたいときはそこを直接書き換えればOK。

## 6. 最初の一歩
1. 好きな画像を 10〜20 枚 `references/inbox/` へ
2. `/ingest`
3. `/round`
4. スマホで評価 → `/feedback` → `/round` …の繰り返し

`site/prototypes/r00-01-soda-test` は動作確認用のサンプル。不要になったら消して `gallery.json` からも外してください。
