require "faraday"
require "json"

class LlmClient
  OPENAI_API_URL = "https://api.openai.com/v1/chat/completions".freeze

  # system_prompt: String
  # messages: [{ role: "user"|"assistant", content: "..." }, ...]
  # 戻り値: アシスタントのテキスト（String）
  def self.chat(system_prompt:, messages:)
    api_key = ENV["OPENAI_API_KEY"]
    raise "OPENAI_API_KEY is not set" if api_key.blank?

    model = ENV["OPENAI_MODEL"].presence || "gpt-4.1-mini"

    request_messages = [
      { role: "system", content: system_prompt }
    ] + messages

    payload = {
      model: model,
      messages: request_messages,
      temperature: 0.3
    }

    response_body = post_json(api_key: api_key, payload: payload)
    parsed = JSON.parse(response_body)

    parsed.dig("choices", 0, "message", "content") || ""
  rescue StandardError => e
    Rails.logger.error("[LlmClient] error: #{e.class} #{e.message}")
    "申し訳ありません、現在AI応答でエラーが発生しています。しばらくしてからお試しください。"
  end

  def self.post_json(api_key:, payload:)
    conn = Faraday.new(url: OPENAI_API_URL) do |f|
      f.request :retry, max: 1, interval: 0.1
      f.request :json
      f.response :raise_error
      f.adapter Faraday.default_adapter
    end

    response = conn.post do |req|
      req.headers["Authorization"] = "Bearer #{api_key}"
      req.headers["Content-Type"] = "application/json"
      req.body = payload
    end

    response.body
  end
end
