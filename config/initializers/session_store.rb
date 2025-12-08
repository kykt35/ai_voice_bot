# Be sure to restart your server when you modify this file.

# セッション設定
Rails.application.config.session_store :cookie_store,
  key: "_ec_voice_chatbot_session",
  expire_after: 8.hours,
  httponly: true,
  secure: Rails.env.production?,
  same_site: :lax

# セッション有効時間の定数
SESSION_DURATION = 8.hours
