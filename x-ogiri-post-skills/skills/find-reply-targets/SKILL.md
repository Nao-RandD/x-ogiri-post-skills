---
name: find-reply-targets
description: 過去2日以内の認証アカウントによる質問・大喜利投稿を検索し、リプライ案を作成してタイムスタンプフォルダにCSV出力する。X(Twitter)でのリプライ対象探しに便利。
---

# find-reply-targets

X（旧Twitter）上でリプライが送りやすい投稿（質問、大喜利など）を効率的に探し出し、AIが考えたリプライ文案とともにCSVファイルとして出力します。

## 使い方

以下のコマンドを実行して、リプライ対象を検索しCSVを出力します。

```bash
npx tsx x-ogiri-post-skills/skills/find-reply-targets/scripts/find_reply_targets.ts
```

特定のクエリを指定する場合：

```bash
npx tsx x-ogiri-post-skills/skills/find-reply-targets/scripts/find_reply_targets.ts --query "教えて OR 大喜利"
```

## 検索条件
- **対象**: ブルーバッジ（認証）アカウント
- **期間**: 過去2日以内
- **内容**: 質問募集、大喜利、選手権など

## 出力
`x-ogiri-post-skills/data/replies/YYYYMMDD_HHMMSS/targets.csv` に以下の形式で保存されます。

- 投稿日時
- 投稿内容
- Xの投稿リンク
- 回答例

## 注意事項
- `XAI_API_KEY` が環境変数または `.env` に設定されている必要があります。
- リプライ例は人間がコピペしてそのまま使える品質を目指していますが、送信前に必ず内容を確認してください。
