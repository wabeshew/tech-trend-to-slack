# Tech Trend to Slack

RSSフィードからテック記事を取得してSlackに自動投稿するツールです。GitHub Actionsで平日毎朝定期実行され、最新のテックトレンドをチームに共有できます。

## 機能

- 複数のRSSフィード（Zenn、GitHub Trendingなど）から記事を取得
- キーワードフィルタリング機能（オプション）
- Slack Webhookへの自動投稿
- フィード取得のタイムアウト処理・エラーハンドリング
- GitHub Actionsによる平日定期実行（JST 9:00）

## セットアップ

### 1. リポジトリのクローン

```bash
git clone <your-repository-url>
cd tech-trend-to-slack
```

### 2. 依存関係のインストール

```bash
npm install
```

### 3. Slack Webhook URLの取得

1. Slackワークスペースで[Incoming Webhooks](https://api.slack.com/messaging/webhooks)を設定
2. 投稿先チャンネルを選択してWebhook URLを取得

### 4. 環境変数の設定

#### ローカル実行の場合

`.env`ファイルを作成し、Slack Webhook URLを設定:

```env
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

#### GitHub Actionsの場合

リポジトリの Settings > Secrets and variables > Actions で以下のシークレットを追加:

- `SLACK_WEBHOOK_URL`: Slack Webhook URL

## 設定

[config.mjs](config.mjs)で以下の設定をカスタマイズできます:

```javascript
// 監視するRSSフィード
export const FEEDS = [
    { name: "Zenn Trend", url: "https://zenn.dev/feed" },
    { name: "Zenn TypeScript", url: "https://zenn.dev/topics/typescript/feed" },
    // ...
];

// 各フィードから取得する記事数
export const TAKE_PER_FEED = 3;

// キーワードフィルタリング（空配列の場合はフィルタリングなし）
export const KEYWORDS = [
    // "react",
    // "typescript",
    // ...
];
```

## 使い方

### ローカルで実行

```bash
npm start
```

### GitHub Actionsで自動実行

デフォルトでは平日（月〜金）の JST 9:00 に自動実行されます。

スケジュールを変更する場合は、[.github/workflows/trend.yml](.github/workflows/trend.yml)の`cron`設定を編集してください:

```yaml
schedule:
  - cron: "0 0 * * 1-5"  # UTC 0:00 = JST 9:00, 月〜金
```

### 手動実行

GitHub リポジトリの Actions タブから `workflow_dispatch` で手動実行できます。

## 技術スタック

- Node.js (ES Modules)
- [rss-parser](https://github.com/rbren/rss-parser) - RSSフィード解析
- [dotenv](https://github.com/motdotla/dotenv) - 環境変数管理
- [Biome](https://biomejs.dev/) - コードフォーマット・リント（開発用）

## ライセンス

MIT
