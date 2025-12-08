Rails.application.routes.draw do
  root "demo#chat"
  get "demo/chat", to: "demo#chat"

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
      post "text_to_speech", to: "text_to_speech#create"
    end
  end
end
