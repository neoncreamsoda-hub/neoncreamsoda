オーナーの評価を取り込みます。

評価の入手元:
- `gh issue list --label review --state open --json number,title,body` で「評価」ラベルの Issue を取得
- 加えて、ここに直接書かれた評価: $ARGUMENTS

手順:
1. 各評価を `feedback/scores.md` の表に追記（試作ID / 点数 / コメント / 日付）
2. curator サブエージェントで `taste/profile.md` を更新（言われたことは「確定」、推測は「仮説」）
3. 取り込んだ Issue は `gh issue close <番号> --comment "取り込み済み"` で閉じる
4. 次のラウンドの提案（深掘り候補3つ・冒険候補1つ）を短く報告
