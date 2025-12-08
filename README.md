ECサイト向け音声対話AIチャットボット MVP
===========================================

このディレクトリは Ruby on Rails 7 を前提としたアプリケーション `ec_voice_chatbot` のソースコードです。
環境の制約により `rails new` コマンドは実行していませんが、Rails 標準構成を前提としたファイル構成になっています。

## セットアップ手順（想定）

1. Ruby と Bundler を用意する（Ruby 3.2 以上を推奨）
2. このディレクトリで以下を実行

   ```bash
   bundle install
   bin/rails db:create db:migrate
   bin/rails db:seed
   bin/rails server
   ```

3. ブラウザで `http://localhost:3000` を開く

## 必要な環境変数

- `OPENAI_API_KEY` : OpenAI API キー
- `OPENAI_MODEL` : 使用するモデル名（例: `gpt-4.1-mini`。未指定時はデフォルトを利用）
- `ADMIN_USER`, `ADMIN_PASSWORD` : /admin 用 Basic 認証のユーザー名・パスワード
