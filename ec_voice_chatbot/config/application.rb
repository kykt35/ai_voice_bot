require_relative "boot"

require "rails/all"

Bundler.require(*Rails.groups)

module EcVoiceChatbot
  class Application < Rails::Application
    config.load_defaults 7.1

    # タイムゾーンとロケールを日本向けに設定
    config.time_zone = "Tokyo"
    config.i18n.default_locale = :ja
  end
end
