module Admin
  class ConversationsController < ApplicationController
    before_action :set_conversation, only: %i[show]

    def index
      @conversations = @current_shop.conversations.order(created_at: :desc)
    end

    def show
      @messages = @conversation.messages.order(:created_at)
    end

    private

    def set_conversation
      @conversation = @current_shop.conversations.find(params[:id])
    end
  end
end
