class Faq < ApplicationRecord
  belongs_to :shop

  validates :question, presence: true
  validates :answer, presence: true
end
