# Xserver VPS クイズアプリ デプロイ手順書（Ubuntu / PM2 / Nginx）

この手順書は、Next.js + Prisma (SQLite) + PM2 + Nginx の構成で、Xserver VPS 上の Ubuntu に安定デプロイするための手順です。

特に次の2点を事故りにくくしています。

- 管理者権限が反映されない
- SQLite の参照先がずれて別DBを見てしまう

## 1. システムの準備

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl build-essential nginx
```

## 2. Node.js のインストール

2026-10-21のセキュリティ修正を含む **22.23.4以上の22系** を使用してください。
既存の22系サーバーは同じメジャー内で更新します。24系の場合は24.22.1以上、26系の場合は26.12.1以上が必要です。
ローカル開発の検証バージョンは `.nvmrc` に記録しています。

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

node -v
npm -v
```

## 3. プロジェクトの配置

```bash
sudo mkdir -p /var/www
cd /var/www
sudo git clone <あなたのリポジトリURL> quiz-app
sudo chown -R $USER:$USER /var/www/quiz-app
cd /var/www/quiz-app

npm install
sudo npm install -g pm2
```

## 4. 環境変数の設定

```bash
nano .env
```

`.env` の例:

```dotenv
DATABASE_URL="file:/var/www/quiz-app/prisma/dev.db"

NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxx...
CLERK_SECRET_KEY=sk_live_xxxx...
CLERK_WEBHOOK_SECRET=whsec_xxxx...

ADMIN_EMAILS="admin@example.com,owner@example.com"

GEMINI_API_KEY=AIzaSy...
OPENAI_API_KEY=sk-...

# AI画像生成を有効にする場合
ENABLE_AI_IMAGE_GENERATION=true

NODE_ENV=production
PORT=3000
```

補足:

- `DATABASE_URL` は絶対パス推奨です
- `ADMIN_EMAILS` に入れたメールアドレスは、Clerk 同期時に自動で `ADMIN` 扱いになります
- `CLERK_WEBHOOK_SECRET` が無いと Prisma 側のユーザー同期に失敗します
- `GEMINI_API_KEY` と `OPENAI_API_KEY` の両方を設定すると、管理画面で Gemini / OpenAI を選択でき、クイズ生成時は利用可能な別プロバイダーへフォールバックできます
- `ENABLE_AI_IMAGE_GENERATION=true` は Gemini / OpenAI 共通の画像生成フラグです。未設定時は従来の `ENABLE_GEMINI_IMAGE_GENERATION` も参照します

## 5. Clerk Webhook の設定

Clerk Dashboard で Webhook を作成してください。

- Endpoint URL: `https://あなたのドメイン/api/webhooks/clerk`
- Events:
  - `user.created`
  - `user.updated`
  - `user.deleted`

発行された Signing Secret を `.env` の `CLERK_WEBHOOK_SECRET` に設定します。

この設定が無いと、ログインしても DB にユーザーが作られず、管理者権限も反映されません。

## 6. Prisma 初期化とビルド

このリポジトリには `prisma/migrations` ディレクトリが無いため、初期反映は `migrate deploy` ではなく `db push` を使います。

```bash
npx prisma generate
npx prisma db push
rm -rf .next
npm run build
```

## 7. 初期データ投入

```bash
npx tsx scripts/seed-categories.ts
```

## 8. 最初の管理者ユーザーを有効化

1. `ADMIN_EMAILS` に設定したメールアドレスでアプリにログインします。
2. Clerk Webhook が成功すると、Prisma の `User.role` が `ADMIN` になります。
3. 反映確認が必要なら次を実行します。

```bash
npx prisma studio
```

確認ポイント:

- `User.email` が `ADMIN_EMAILS` に含まれている
- `User.role` が `ADMIN` になっている

Webhook 設定前に作成されたユーザーは、Clerk 側でプロフィール更新を1回行うか、Prisma Studio で `role` を直接 `ADMIN` に変更してください。

## 9. PM2 で常駐起動

```bash
pm2 start ecosystem.config.js
pm2 startup
pm2 save
```

`ecosystem.config.js` では `cwd` をプロジェクトルートに固定しているため、`.env` と SQLite を安定して参照できます。

## 10. Nginx の設定

```bash
sudo rm /etc/nginx/sites-enabled/default
sudo nano /etc/nginx/sites-available/quiz-app
```

設定内容:

```nginx
server {
    listen 80;
    server_name 85.131.252.183;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

反映:

```bash
sudo ln -s /etc/nginx/sites-available/quiz-app /etc/nginx/sites-enabled/quiz-app
sudo nginx -t
sudo systemctl restart nginx
```

## 11. Xserver パケットフィルター設定

Xserver VPS 管理パネルで以下を許可してください。

- Web (80/443)

## 12. 動作確認

```bash
pm2 logs quiz-app
curl -I http://127.0.0.1:3000
```

確認ポイント:

- `/api/webhooks/clerk` に Clerk から 200 が返る
- ログイン後に `User` テーブルへ対象ユーザーが作成される
- `ADMIN_EMAILS` に含まれるユーザーが `ADMIN` になる
- `/admin` にアクセスでき、管理APIが 403 にならない

## 13. 運用自動化

サーバーで毎回同じ手順を再現できるよう、以下のスクリプトを用意しています。

```bash
cd /var/www/quiz-app

# デプロイ
npm run ops:deploy

# バックアップ作成
npm run ops:backup

# バックアップから復元
npm run ops:restore -- ./backups/quiz-app-backup-YYYYMMDD-HHMMSS.tar.gz
```

補足:

- `ops:deploy` は、サーバーに未コミット変更があれば自動で `git stash` してから `main` を取得し、必要なら `npm install`、その後 `build` と `pm2 restart quiz-app --update-env` を実行します。
- `ops:backup` は、SQLite DB、`.env`、`ecosystem.config.js`、`package.json`、Gitリビジョン情報を `backups/` にまとめて保存します。
- `ops:restore` は、復元前に現在の状態を自動バックアップしてから DB と `.env` を戻し、再ビルドして PM2 を再起動します。
