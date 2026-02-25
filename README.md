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

## AIエージェントでの利用手順 (Gemini CLI / Codex CLI)

このプロジェクトのスキルは、オープンスタンダードである「Agent Skills」形式に準拠しています。そのため、Gemini CLI や Codex CLI など、対応するAIエージェントに簡単に登録して利用できます。

### Gemini CLI での登録・利用手順

Gemini CLI では、コマンドを使ってローカルディレクトリから直接インストールするのが最も簡単です。（※古いバージョンのような `.skill` ファイルへの複雑な手動パッケージ化は不要です）

#### 1. スキルのインストール
リポジトリのルートディレクトリで以下のコマンドを実行します。

```bash
gemini skills install ./x-ogiri-post-skills/skills/find-reply-targets
```

#### 2. スキルの確認
Gemini CLI の対話セッションを起動し、スキルが認識されているか確認します。

```plaintext
/skills list
```
※一覧に表示されない場合は、 `/skills reload` を実行して再読み込みしてください。

#### 3. 呼び出し例
Gemini CLI 上で以下のように自然言語で指示することで、スキルが発動します。

- 「大喜利投稿を探してリプライ案を作って」
- 「最近の質問募集ポストを検索してCSVに出して」

### Codex CLI での登録・利用手順
Codex CLI も Agent Skills 標準をサポートしており、所定のディレクトリ（`.agents/skills/` など）にスキルフォルダを配置するだけで自動的に読み込まれます。

#### 1. スキルの配置（シンボリックリンクの作成）
Codex が認識できるように、プロジェクトローカルまたはグローバルのスキルディレクトリにリンクを作成します。

```bash
# プロジェクト単位で利用する場合（推奨）
mkdir -p .agents/skills
ln -s $(pwd)/x-ogiri-post-skills/skills/find-reply-targets .agents/skills/

# または、システム全体（グローバル）で利用する場合
mkdir -p ~/.agents/skills
ln -s $(pwd)/x-ogiri-post-skills/skills/find-reply-targets ~/.agents/skills/
```

#### 2. スキルの確認
Codex CLI を起動し、以下のコマンドで `find-reply-targets` が読み込まれているか確認します。

```plaintext
/skills
```

#### 3. 呼び出し例
タスク内容からの自動判定のほか、`$` 記号を使った明示的なスキルの呼び出しも可能です。

- 「$find-reply-targets を実行して、大喜利の投稿を集めて」
- 「最近の質問募集ポストを検索してCSVに出して」

---

## 出力結果
実行が成功すると、`data/replies/YYYYMMDD_HHMMSS/targets.csv` が生成されます。
CSVの内容：
1. **投稿日時**: 投稿された時刻
2. **投稿内容**: ポストの本文
3. **Xの投稿リンク**: 直接アクセス可能なURL
4. **回答例**: AIが考えたリプライ文案（回答例）

## 注意事項
- このツールは XAI API の `x_search` ツールを使用します。APIの使用料金にご注意ください。
- 生成された回答案はあくまで「案」です。送信前に必ず人間が内容を確認し、適切に調整してください。
