class Shop < ApplicationRecord
  has_many :products, dependent: :destroy
  has_many :faqs, dependent: :destroy
  has_many :conversations, dependent: :destroy

  validates :name, presence: true
end
