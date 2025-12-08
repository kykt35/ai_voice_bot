module Admin
  class ApplicationController < ::ApplicationController
    http_basic_authenticate_with(
      name: ENV["ADMIN_USER"] || "admin",
      password: ENV["ADMIN_PASSWORD"] || "password"
    )

    before_action :set_current_shop

    private

    # MVPでは常に1件のShopのみを利用する
    def set_current_shop
      @current_shop = Shop.first
    end
  end
end
