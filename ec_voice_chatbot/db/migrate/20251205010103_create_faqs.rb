class CreateFaqs < ActiveRecord::Migration[7.1]
  def change
    create_table :faqs do |t|
      t.references :shop, null: false, foreign_key: true
      t.text :question, null: false
      t.text :answer, null: false
      t.string :category

      t.timestamps
    end
  end
end
