module Api
  module V1
    class ConversationsController < BaseController
      def create
        conversation = @current_shop.conversations.create!(
          user_identifier: params[:user_identifier]
        )

        render json: {
          id: conversation.id,
          created_at: conversation.created_at
        }
      end

      def show
        conversation = @current_shop.conversations.find(params[:id])
        render json: {
          id: conversation.id,
          user_identifier: conversation.user_identifier,
          created_at: conversation.created_at,
          updated_at: conversation.updated_at
        }
      end
    end
  end
end
