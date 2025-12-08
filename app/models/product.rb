class Product < ApplicationRecord
  belongs_to :shop

  validates :name, presence: true
  validates :price, presence: true, numericality: { greater_than_or_equal_to: 0 }
  validates :stock, numericality: { greater_than_or_equal_to: 0 }, allow_nil: true
end
