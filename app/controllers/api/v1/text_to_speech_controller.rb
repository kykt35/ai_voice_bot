module Api
  module V1
    class TextToSpeechController < BaseController
      def create
        content = params.require(:content)

        audio_base64 = TextToSpeechClient.synthesize(text: content)

        if audio_base64
          render json: { audio_base64: audio_base64 }
        else
          render json: { error: "音声の生成に失敗しました" }, status: :service_unavailable
        end
      rescue ActionController::ParameterMissing => e
        render json: { error: e.message }, status: :bad_request
      end
    end
  end
end
