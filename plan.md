ECサイト向け音声対話AIチャットボット MVP

以下の要件に従って、Ruby on Rails を使った Web アプリケーションを実装してください。

1. プロジェクト概要

アプリ名（仮）：ec_voice_chatbot

フレームワーク：Ruby on Rails（7 以降想定。最新安定版を使用）

データベース：PostgreSQL または SQLite（開発環境は SQLite 可）

言語：サーバーサイド・フロントエンドともに日本語コメントで記述してよい

目的：

EC サイトに埋め込んで使える 音声対応 AI チャットボット の MVP を実装する

初期バージョンでは テキストチャット＋ブラウザの音声入出力（Web Speech API, speechSynthesis） を利用する

LLM には外部 API（例：OpenAI API）を使うことを前提とする

2. 機能要件
2.1 ユーザー向け（ECサイトの訪問者）

チャットウィジェット

ページ右下に、丸いボタン（チャット・マイクアイコン）を表示する

クリックすると、画面右下に小さなチャットウィンドウが開く

チャットウィンドウ内には：

会話ログ一覧（ユーザー発話とボット応答）

テキスト入力欄

「送信」ボタン

「マイク」ボタン（音声入力開始/停止）

初期表示メッセージ例：「ご質問があれば話しかけてください！」

テキストチャット

ユーザーがテキストを入力して送信すると、バックエンドの API にリクエストが飛び、LLMからの応答を返す

応答はチャットログに表示される

音声入力（STT）

ブラウザ側で Web Speech API を使って音声をテキストに変換する

マイクボタンを押すと録音開始、もう一度押すと停止

取得したテキストをそのままチャット送信欄にセットし、自動送信するか、「送信」ボタンで送れるようにする

音声出力（TTS）

ボットからのテキスト応答を、ブラウザの speechSynthesis API で読み上げる

チャットウィンドウ内に「音声で再生」オン/オフのトグルを用意する（デフォルトONでよい）

会話履歴

1つのブラウザセッションにつき、conversation_id を払い出し、それに紐づく会話履歴をサーバー側に保存する

再読み込みしたときに同じ会話を復元するかどうかは MVP では必須ではない（保存はしておく）

2.2 管理者向け（EC事業者）

FAQ 管理

/admin/faqs で FAQ の一覧・作成・編集・削除ができる

FAQ には以下の情報を持つ：

question（質問）

answer（回答）

category（任意。配送 / 支払い / 返品 など）

商品データ管理

/admin/products で商品データの一覧・作成・編集・削除ができる

商品には以下の情報を持つ：

name

description

price（整数 or decimal）

category

stock（在庫数。MVPでは単純な整数）

会話ログ閲覧

/admin/conversations で会話一覧

各会話の詳細ページ /admin/conversations/:id で messages を時系列で確認可能

これ以上の分析機能は不要（最小限でOK）

認証は MVP では簡易でよい（Basic 認証や単純な管理用パスワードでよい）

3. ドメインモデル設計

以下のモデルを作成してください。

3.1 Shop（将来のマルチテナント用、MVPでは1件前提）
class Shop < ApplicationRecord
  has_many :products, dependent: :destroy
  has_many :faqs, dependent: :destroy
  has_many :conversations, dependent: :destroy
end


カラム例：

name:string

code:string (ショップ識別子。MVPでは不要でもよい)

MVPでは常に 1つの Shop を利用して良いが、構造としては shop 単位に紐付けられる設計にする。

3.2 Product
class Product < ApplicationRecord
  belongs_to :shop

  # name:string
  # description:text
  # price:integer or decimal
  # category:string
  # stock:integer
end

3.3 Faq
class Faq < ApplicationRecord
  belongs_to :shop

  # question:text
  # answer:text
  # category:string
end

3.4 Conversation
class Conversation < ApplicationRecord
  belongs_to :shop
  has_many :messages, dependent: :destroy

  # user_identifier:string (任意。CookieやセッションID紐付け用)
end

3.5 Message
class Message < ApplicationRecord
  belongs_to :conversation

  enum role: { user: 0, assistant: 1, system: 2 }

  # content:text
end

4. API 設計（フロントから叩くエンドポイント）

API は JSON ベースで実装してください。名前空間 Api::V1 を用います。

4.1 会話開始

URL: POST /api/v1/conversations

Request body (JSON):

何もなくて良い。もしくは shop_id を指定可能にする（MVPでは固定）

Response (JSON):

id: conversation_id

created_at

4.2 メッセージ送信（ユーザー発話）

URL: POST /api/v1/conversations/:conversation_id/messages

Request body (JSON):

{
  "content": "黒いスニーカーで1万円以下の商品はありますか？"
}


処理フロー:

Message（role: user）を作成

FAQ と Product を検索し、関連しそうなレコードを取得する

検索は、シンプルに LIKE の全文検索でよい

FAQ は、question に対して問い合わせテキストを LIKE 検索する

Product は、name と description に対して検索する

各々上位 N 件（例: 5件）まで取得

LLM 用のプロンプトを構成し、外部 API を叩く

system プロンプトで「あなたは EC サイトのサポートボット」などの役割を指定

コンテキストとして、取得した FAQ と Product のリストを与える

会話履歴の一部（直近数件）を messages に含める

LLM の応答テキストを Message（role: assistant）として保存

レスポンスとして、assistant のメッセージ内容を返す

Response (JSON) 例：

{
  "assistant_message": {
    "id": 123,
    "content": "黒いスニーカーで1万円以下の商品としては、以下があります: ...",
    "created_at": "..."
  }
}

4.3 会話履歴取得（必要なら）

URL: GET /api/v1/conversations/:conversation_id/messages

会話の全メッセージを JSON で返す（最低限）

5. LLM クライアント実装

外部の LLM（例：OpenAI Chat Completions API）を叩くサービスクラスを実装してください。

5.1 サービスクラス例
# app/services/llm_client.rb
class LlmClient
  def self.chat(system_prompt:, messages:)
    # OpenAI API などを叩いて、応答テキストを返す
  end
end


環境変数から API キーを読むようにする：

例: ENV["OPENAI_API_KEY"]

実際の HTTP リクエスト部分は Faraday または Net::HTTP など、標準的な方法を用いる

5.2 プロンプト構成方針

system_prompt のサンプル：

あなたはECサイトのカスタマーサポートボットです。
ユーザーの質問に対して、以下のFAQと商品情報をもとに日本語で丁寧に回答してください。
情報が不十分な場合は、推測しすぎず「わからない」旨を伝えてください。

user / assistant messages には、会話履歴（最後の 3〜5 メッセージ）を含める

FAQ / Product 情報は assistant か system のメッセージとして、構造化テキストで渡してもよい（例：Markdownリスト）

6. フロントエンド実装（チャットウィジェット）

Rails アプリ内で完結する形で実装してください。Stimulus + 少量の JS で構いません。

6.1 要求事項

どのページにも埋め込めるチャットウィジェットを用意する

レイアウトに <div id="ec-voice-chatbot-root"></div> を置く

Stimulus / JS でそこにチャットボタン＆ウィンドウを描画する

ユーザーがページを開いたとき：

POST /api/v1/conversations を叩いて conversation_id を取得し、ブラウザ側で保持する

会話中は同じ conversation_id を使い続ける

テキスト送信処理：

入力欄のテキストを POST /api/v1/conversations/:id/messages に送信

返ってきた assistant_message.content をチャットに表示

表示後、speechSynthesis で読み上げ（音声ONのときのみ）

音声入力処理（Web Speech API）：

マイクボタン押下で録音開始、ボタン見た目も変える（録音中であることが分かる）

録音停止時にテキスト化された結果をチャット入力欄にセットし、自動送信するか、送信ボタンを押させる

Web Speech API 未対応ブラウザではマイクボタンを無効化 or 非表示にする

音声出力処理（speechSynthesis）：

新規 assistant メッセージ受信時、音声出力ONなら speechSynthesis.speak で読み上げ

別のメッセージを再生するときは前の再生をキャンセルしてよい

UI の見た目：

シンプルでよい（CSS は最低限）

右下に丸いボタン → チャットウィンドウ（幅 350px, 高さ 500px 程度）を想定

7. 管理画面実装方針

パスプレフィックス：/admin

認証：

簡易に http_basic_authenticate_with などを使って Basic 認証を掛ける

認証情報は環境変数から読み込む（例：ADMIN_USER, ADMIN_PASSWORD）

必要な画面：

FAQ 一覧 / 編集 / 作成 / 削除

Product 一覧 / 編集 / 作成 / 削除

Conversation 一覧

Conversation 詳細（Message の一覧）

CRUD は Rails の標準的な scaffold を利用して構築して構いません。
デザインはシンプルでよく、Bootstrap などは必須ではありません。

8. 環境設定

環境変数

OPENAI_API_KEY：LLM 用 API キー

ADMIN_USER, ADMIN_PASSWORD：Basic 認証

.env や Rails Credentials を使うことを前提にし、ソースコードにキーをハードコードしない

9. 実装順序（Codexへの推奨ステップ）

Rails プロジェクト作成

モデル（Shop, Product, Faq, Conversation, Message）の作成とマイグレーション

Admin 用コントローラとビュー（CRUD）の作成

LLM クライアント LlmClient の実装（ダミー or 実API）

Api::V1::ConversationsController と Api::V1::MessagesController の実装

チャットウィジェット用のフロントエンド（Stimulus/JS）実装

Web Speech API / speechSynthesis の組み込み

最低限のスタイル調整

10. コードスタイル

Ruby スタイルは RuboCop の標準に近い書き方を意識する

コメントは日本語で分かりやすく説明して良い

メソッド・クラスは可能な範囲で小さく保ち、責務が分かりやすい構成にする

以上の要件に基づいて、Rails アプリケーション一式と関連コードを生成してください。