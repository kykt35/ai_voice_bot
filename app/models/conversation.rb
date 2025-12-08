class Conversation < ApplicationRecord
  belongs_to :shop
  has_many :messages, dependent: :destroy

  validates :shop, presence: true
end
