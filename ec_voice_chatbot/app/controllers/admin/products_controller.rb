module Admin
  class ProductsController < ApplicationController
    before_action :set_product, only: %i[show edit update destroy]

    def index
      @products = @current_shop.products.order(created_at: :desc)
    end

    def show; end

    def new
      @product = @current_shop.products.build
    end

    def edit; end

    def create
      @product = @current_shop.products.build(product_params)
      if @product.save
        redirect_to [:admin, @product], notice: "商品を作成しました。"
      else
        render :new, status: :unprocessable_entity
      end
    end

    def update
      if @product.update(product_params)
        redirect_to [:admin, @product], notice: "商品を更新しました。"
      else
        render :edit, status: :unprocessable_entity
      end
    end

    def destroy
      @product.destroy
      redirect_to admin_products_url, notice: "商品を削除しました。"
    end

    private

    def set_product
      @product = @current_shop.products.find(params[:id])
    end

    def product_params
      params.require(:product).permit(:name, :description, :price, :category, :stock)
    end
  end
end
