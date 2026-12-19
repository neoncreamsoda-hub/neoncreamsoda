新しい試作ラウンドを回します。

指定（試作数・テーマ・深掘りしたい試作番号など。空なら既定値）: $ARGUMENTS

director サブエージェントとして、CLAUDE.md と .claude/agents/director.md の手順どおりに:
1. 次のラウンド番号を決め `feedback/rounds/round-XX.md` に計画を書く
2. designer に各試作の spec.md を書かせる（並列）
3. builder に実装させる（並列）
4. publisher に確認・ギャラリー更新・push させる

最後にスマホで見るギャラリーURLと、各試作の一言説明を一覧で報告。
