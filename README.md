# x-ogiri-post-skills

X (Twitter) 検索を活用して、リプライが送りやすい「大喜利」「質問募集」などの投稿を自動で収集し、AIによる回答案とともにCSV出力する Gemini CLI 向けスキルとスクリプトのセットです。

## 概要

このプロジェクトは、X上の認証アカウント（ブルーバッジ）による「大喜利」「質問」「選手権」などの投稿を効率的に探し出し、自然な会話のきっかけを作るためのツールです。

- **自動検索**: 過去2日以内の認証済みアカウントによる日本語投稿を検索。
- **AI生成**: 抽出した投稿に対し、人間味のある「回答例（リプライ案）」を生成。
- **CSV出力**: `投稿日時, 投稿内容, Xの投稿リンク, 回答例` のフォーマットで保存。

## ディレクトリ構成
```
x-ogiri-post-skills/
├── .env                  # APIキー設定（推奨）
├── data/
│   └── replies/          # 実行結果のCSV保存先
└── skills/
    └── find-reply-targets/
        ├── SKILL.md      # スキル定義（Gemini CLI用）
        └── scripts/
            └── find_reply_targets.ts  # 実行エンジン（TypeScript）
```

## セットアップ

### 前提条件
- Node.js (v18以上推奨)
- `tsx` (TypeScript 実行環境)
- xAI API Key (Grok)

### 環境変数の設定
`x-ogiri-post-skills/.env` を作成し、以下の情報を設定してください。
```
XAI_API_KEY=your_xai_api_key_here
XAI_MODEL=grok-4-1-fast-reasoning
```

## 使い方

### スクリプトを直接実行する
リポジトリのルートディレクトリで以下のコマンドを実行します。
```bash
npx tsx x-ogiri-post-skills/skills/find-reply-targets/scripts/find_reply_targets.ts
```

#### オプション
- `--query`: 検索キーワードを指定（デフォルト: 大喜利 OR 質問募集 OR お題 OR 教えて OR 選手権）
- `--days`: 遡る日数（デフォルト: 2）
- `--out-dir`: 出力先ディレクトリ（デフォルト: data/replies）

例:
```bash
npx tsx x-ogiri-post-skills/skills/find-reply-targets/scripts/find_reply_targets.ts --query "質問募集"
```

### Gemini CLI スキルとして利用する
スキルをインストールすることで、自然言語での指示が可能になります。

1. **スキルのインストール**
```bash
gemini skills install x-ogiri-post-skills/skills/find-reply-targets/ --scope workspace
```

2. **呼び出し例**
   Gemini CLI 上で以下のように指示してください：
   - 「大喜利投稿を探してリプライ案を作って」
   - 「最近の質問募集ポストを検索してCSVに出して」

## 出力結果
実行が成功すると、`data/replies/YYYYMMDD_HHMMSS/targets.csv` が生成されます。
CSVの内容：
1. **投稿日時**: 投稿された時刻
2. **投稿内容**: ポストの本文
3. **Xの投稿リンク**: 直接アクセス可能なURL
4. **回答例**: AIが考えたリプライ文案

## 注意事項
- このツールは XAI API の `x_search` ツールを使用します。APIの使用料金にご注意ください。
- 生成された回答案はあくまで「案」です。送信前に必ず人間が内容を確認し、適切に調整してください。
