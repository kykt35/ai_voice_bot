module Api
  module V1
    class MessagesController < BaseController
      before_action :set_conversation

      def index
        messages = @conversation.messages.order(:created_at)
        render json: messages.map { |m| serialize_message(m) }
      end

      def create
        content = params.require(:content)

        user_message = @conversation.messages.create!(
          role: :user,
          content: content
        )

        faqs = search_faqs(content)
        products = search_products(content)

        system_prompt = <<~PROMPT
          あなたはECサイトのカスタマーサポートボットです。
          ユーザーの質問に対して、以下のFAQと商品情報をもとに日本語で丁寧に回答してください。
          情報が不十分な場合は、推測しすぎず「わからない」旨を伝えてください。
        PROMPT

        context_text = build_context_text(faqs, products)

        history_messages = @conversation.messages.order(:created_at).last(5).map do |m|
          { role: m.role, content: m.content }
        end

        llm_messages = history_messages + [
          { role: "assistant", content: context_text }
        ]

        assistant_content = LlmClient.chat(
          system_prompt: system_prompt,
          messages: llm_messages
        )

        assistant_message = @conversation.messages.create!(
          role: :assistant,
          content: assistant_content
        )

        render json: {
          assistant_message: serialize_message(assistant_message)
        }
      rescue ActionController::ParameterMissing => e
        render json: { error: e.message }, status: :bad_request
      end

      private

      def set_conversation
        @conversation = @current_shop.conversations.find(params[:conversation_id])
      end

      def search_faqs(query)
        return Faq.none if query.blank?

        pattern = "%#{query}%"
        @current_shop.faqs.where("question LIKE ?", pattern).limit(5)
      end

      def search_products(query)
        return Product.none if query.blank?

        pattern = "%#{query}%"
        @current_shop.products.where(
          "name LIKE :q OR description LIKE :q",
          q: pattern
        ).limit(5)
      end

      def build_context_text(faqs, products)
        lines = []
        lines << "【FAQ情報】" if faqs.any?
        faqs.each do |faq|
          lines << "- 質問: #{faq.question}"
          lines << "  回答: #{faq.answer}"
          lines << "  カテゴリ: #{faq.category}" if faq.category.present?
        end

        lines << "【商品情報】" if products.any?
        products.each do |product|
          lines << "- 商品名: #{product.name}"
          lines << "  説明: #{product.description}" if product.description.present?
          lines << "  カテゴリ: #{product.category}" if product.category.present?
          lines << "  価格: #{product.price}円"
          lines << "  在庫数: #{product.stock}"
        end

        if lines.empty?
          "関連するFAQや商品情報は見つかりませんでした。一般的な知識の範囲で回答してください。"
        else
          lines.join("\n")
        end
      end

      def serialize_message(message)
        {
          id: message.id,
          role: message.role,
          content: message.content,
          created_at: message.created_at
        }
      end
    end
  end
end
