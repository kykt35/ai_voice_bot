module Admin
  class FaqsController < ApplicationController
    before_action :set_faq, only: %i[show edit update destroy]

    def index
      @faqs = @current_shop.faqs.order(created_at: :desc)
    end

    def show; end

    def new
      @faq = @current_shop.faqs.build
    end

    def edit; end

    def create
      @faq = @current_shop.faqs.build(faq_params)
      if @faq.save
        redirect_to [:admin, @faq], notice: "FAQを作成しました。"
      else
        render :new, status: :unprocessable_entity
      end
    end

    def update
      if @faq.update(faq_params)
        redirect_to [:admin, @faq], notice: "FAQを更新しました。"
      else
        render :edit, status: :unprocessable_entity
      end
    end

    def destroy
      @faq.destroy
      redirect_to admin_faqs_url, notice: "FAQを削除しました。"
    end

    private

    def set_faq
      @faq = @current_shop.faqs.find(params[:id])
    end

    def faq_params
      params.require(:faq).permit(:question, :answer, :category)
    end
  end
end
