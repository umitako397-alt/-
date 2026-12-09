# AIごみ分別ナビ（全体ふりがなON/OFF対応・Cloudflare Workers版）

全国47都道府県・自治体対応の「AIごみ分別ナビ＆子ども向け分別ゲーム」です。
画面上部の「ふりがな ON / OFF」スイッチにより、ゲームだけでなく**アプリ全体（ヘッダー・カメラ判定・品目検索・施設マップ・分別ゲーム・履歴・ルール案内）**のふりがなを一括で切り替えられます。

## ディレクトリ構成

```text
.
├── public/
│   └── index.html      # アプリ本体（全体ふりがなON/OFF機能搭載）
├── worker.js           # Cloudflare Workers APIプロキシ＆静的ファイル配信
├── wrangler.toml       # Cloudflare Workers 設定ファイル
├── package.json        # プロジェクト設定・Wranglerスクリプト
└── README.md           # セットアップ手順書
```

## GitHub へのアップロード＆Cloudflare Workers デプロイ手順

1. **GitHub リポジトリへアップロード**
   - 既存のリポジトリを開く（または新規作成）
   - `worker.js`、`wrangler.toml`、`package.json`、`README.md`、および `public` フォルダ（中の `index.html`）をアップロードして `Commit changes` を押します。
2. **Cloudflare Workers での環境変数（シークレット）設定**
   - Cloudflare ダッシュボードの「Workers & Pages」→ 対象プロジェクト →「Settings」→「Variables and Secrets」で以下を追加します（未設定でもオフライン辞書・マップフォールバックで動作します）。
     - `GEMINI_API_KEY` : Google Gemini API キー
     - `GOOGLE_MAPS_API_KEY` : Google Maps JavaScript API / Routes API キー
3. **ローカル開発・コマンドデプロイする場合**
   ```bash
   npm install
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put GOOGLE_MAPS_API_KEY
   npm run deploy
   ```
