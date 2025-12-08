Rails.application.routes.draw do
  namespace :admin do
    resources :faqs
    resources :products
    resources :conversations, only: %i[index show]
  end

  namespace :api do
    namespace :v1 do
      resources :conversations, only: %i[create show] do
        resources :messages, only: %i[index create]
      end
    end
  end
end
