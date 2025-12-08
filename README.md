音声対話AIチャットボット MVP
==============================

このリポジトリは、Webサイトに埋め込んで使える音声対応チャットウィジェットと管理画面を備えた `ec_voice_chatbot` の Rails 実装です。バックエンドでは OpenAI などの LLM API による応答を作成し、フロントでは Stimulus＋ブラウザの Web Speech API / speechSynthesis を使って音声でのやり取りを制御しています。

主な特徴
--------

- 音声入力（Web Speech API）・音声出力（speechSynthesis）に対応したチャットウィジェット
- 会話履歴・FAQ・商品情報をもとに LLM を叩く `Api::V1::ConversationsController` / `Api::V1::MessagesController`
- FAQ・商品・会話ログを Basic 認証付きで管理できる `/admin` 画面
- `Shop` を中心としたドメインモデル（`Product`, `Faq`, `Conversation`, `Message`）

セットアップ（開発環境想定）
------------------------

1. Ruby 3.2 以上と Bundler を用意
2. プロジェクトルートで以下を実行

   ```bash
   bundle install
   bin/rails db:create db:migrate
   bin/rails db:seed
   bin/rails server
   ```

3. `http://localhost:3000` を開いてチャットウィジェットを確認

管理画面（/admin）
-----------------

- `/admin/faqs`：FAQ の一覧・作成・更新・削除
- `/admin/products`：商品データの CRUD
- `/admin/conversations`：会話一覧、詳細ページで紐づくメッセージを時系列表示
- `http_basic_authenticate_with` による Basic 認証（`ADMIN_USER`, `ADMIN_PASSWORD`）

API
---

- `POST /api/v1/conversations`：会話を作成し `conversation_id` を返す
- `POST /api/v1/conversations/:conversation_id/messages`：ユーザー発話を送信し、LLM 応答を保存して返す
- `GET /api/v1/conversations/:conversation_id/messages`：会話履歴を取得

環境変数
--------

- `OPENAI_API_KEY`：LLM API キー
- `OPENAI_MODEL`：利用モデル名（未設定時はデフォルト）
- `ADMIN_USER`, `ADMIN_PASSWORD`：管理画面の Basic 認証情報

フロントエンドの動作概要
--------------------

1. 初回読み込みで `POST /api/v1/conversations` を叩いて `conversation_id` を取得
2. チャット送信または音声入力から `POST /api/v1/conversations/:id/messages` でメッセージを送信
3. 返却された assistant の応答を表示し、音声出力 ON のとき `speechSynthesis.speak` で読み上げ

主なディレクトリ
------------

- `app/controllers/api/v1/`：JSON API コントローラ
- `app/javascript/controllers/chat_widget_controller.js`：Stimulus によるチャットウィジェット制御
- `app/services/llm_client.rb`：LLM への HTTP クライアント
- `app/views/admin/`：FAQ/Product/Conversation 管理画面

備考
----

`.env` や Rails Credentials で環境変数を管理し、API キーや認証情報をソースコードに含めないようにしてください。
