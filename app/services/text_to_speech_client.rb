require "faraday"
require "json"
require "base64"

class TextToSpeechClient
  OPENAI_API_URL = "https://api.openai.com/v1/audio/speech".freeze
  DEFAULT_MODEL = "gpt-4o-mini-tts".freeze
  DEFAULT_VOICE = "alloy".freeze

  # text: String
  # 戻り値: base64エンコードされた音声データ（成功時）または nil（失敗時）
  def self.synthesize(text:)
    api_key = ENV["OPENAI_API_KEY"]
    raise "OPENAI_API_KEY is not set" if api_key.blank?

    model = ENV["OPENAI_TTS_MODEL"].presence || DEFAULT_MODEL
    voice = ENV["OPENAI_TTS_VOICE"].presence || DEFAULT_VOICE

    conn = Faraday.new(url: OPENAI_API_URL) do |f|
      f.request :json
      f.response :raise_error
      f.adapter Faraday.default_adapter
    end

    response = conn.post do |req|
      req.headers["Authorization"] = "Bearer #{api_key}"
      req.headers["Content-Type"] = "application/json"
      req.headers["Accept"] = "audio/mpeg"
      req.body = {
        model: model,
        voice: voice,
        input: text
      }
    end

    Base64.strict_encode64(response.body)
  rescue StandardError => e
    Rails.logger.error("[TextToSpeechClient] error: #{e.class} #{e.message}")
    nil
  end
end
