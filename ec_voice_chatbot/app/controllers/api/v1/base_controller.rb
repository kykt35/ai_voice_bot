module Api
  module V1
    class BaseController < ActionController::API
      before_action :set_current_shop

       rescue_from ActiveRecord::RecordNotFound do
        render json: { error: "Not found" }, status: :not_found
      end

      private

      def set_current_shop
        @current_shop = Shop.first
      end
    end
  end
end
